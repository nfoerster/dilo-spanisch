import { env } from "cloudflare:workers";
import { getChatGPTUser } from "../../chatgpt-auth";
import { z } from "zod";

export const dynamic = "force-dynamic";
const id = z.string().regex(/^[0-9a-f]{32}$/);
const base64 = z.string().min(24).max(675000).regex(/^[A-Za-z0-9+/]+={0,2}$/);
// Only bounded counters and course references belong in a speaking profile.
// The relay transports encrypted turns separately and never reads this field.
const counter = z.number().int().min(0).max(1000000);
const card = z.string().regex(/^[a-z]{2,18}-[1-6]$/);
const conversation = z.object({
  id, scene: z.string().regex(/^[a-z]{2,18}$/), at: z.number().int().min(0).max(1e15),
  rev: counter, variant: z.number().int().min(0).max(5), level: z.enum(["basic","normal","plus"]),
  free: counter, guided: counter, errors: counter, short: counter.optional(), help: counter,
  used: z.array(card).max(10), aided: z.array(card).max(10), target: card, fixed: z.boolean(),
  focus: z.enum(["","booking","article","verb","quantity","takeaway","intro","place","digits","form"])
}).strict();
const isProgress = z.object({
  app: z.literal("Dilo"), version: z.literal(1),
  updated: z.number().int().nonnegative(), prefs: z.record(z.unknown()),
  marks: z.array(z.string()), days: z.record(z.unknown()), terms: z.record(z.unknown()),
  done: z.record(z.unknown()), pending: z.record(z.unknown()), recent: z.array(z.unknown()).max(40),
  speaking: z.array(conversation).max(216).optional()
}).passthrough();
const actions = z.discriminatedUnion("op", [
  z.object({op: z.literal("save"), rev: z.number().int().nonnegative(), change: id, snapshot: isProgress}),
  z.object({op: z.literal("ask"), job: id, session: id, envelope: base64}),
  z.object({op: z.literal("clear"), job: id}),
  z.object({op: z.literal("poll"), session: id, pub: base64.refine(s => s.length < 950), caps: z.array(z.enum(["whisper","codex","phones","coach","adaptive"])).max(5).optional(), phase: z.enum(["start","ready","busy"])}),
  z.object({op: z.literal("finish"), session: id, job: id, envelope: z.string().min(24).max(240000).regex(/^[A-Za-z0-9+/]+={0,2}$/).nullable()}),
  z.object({op: z.literal("stop"), session: id})
]);
type Action = z.infer<typeof actions>;
type Slot = {owner: string|null, session: string, seen: number, pub: string, job: string|null,
  expires: number|null, stage: string|null, envelope: string|null};
const expiresAfter = 45000;
const clean = "job=NULL,stage=NULL,envelope=NULL,expires=NULL";
const allowed = (row: Slot, me: string) => !row.owner || row.owner === me;
const offline = {online: false};
function reply(data: object, status = 200) {
  return Response.json(data, {status, headers: {
    "cache-control": "private, no-store, max-age=0", "x-content-type-options": "nosniff", "vary": "Cookie"
  }});
}
const err = (error: string, status = 400) => reply({error},status);
const db = () => {
  if (!env.DB) throw new Error("Missing D1 binding");
  return env.DB;
};
async function digest(text: string){
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
  return Array.from(hash,b=>b.toString(16).padStart(2,"0")).join("");
}
async function scope(){
  const user = await getChatGPTUser();
  return user ? await digest("dilo/" + user.userId) : null;
}
async function relayOK(req: Request) {
  const b = req.headers.get("x-dilo-relay");
  const expected = env.DILO_BRIDGE_SHA256;
  if (!b || !expected || !/^[0-9a-f]{64}$/.test(b) || !/^[0-9a-f]{64}$/.test(expected)) return false;
  const got = await digest(b);
  let diff=0;
  for (let i=0;i<64;i++) diff |= got.charCodeAt(i)^expected.charCodeAt(i);
  return diff===0;
}
async function current(me: string, known: string|null=null, status=200) {
  const row=await db().prepare("SELECT revision,change_id,saved,snapshot FROM progress WHERE owner=?")
    .bind(me).first<{revision:number, change_id:string, saved:number, snapshot:string}>();
  const rev=row?.revision || 0;
  const same=Boolean(row && known===String(rev));
  return reply({scope:me, rev, saved:row?.saved||0, change:row?.change_id||null, same,
    ...(same?{}:{snapshot:row?JSON.parse(row.snapshot):null})},status);
}
async function save(me: string, a: Extract<Action,{op:"save"}>){
  const payload=JSON.stringify(a.snapshot);
  if(new TextEncoder().encode(payload).length>600000) return err("too_large",413);
  const now=Date.now();
  // Compare-and-swap also makes retries of a lost response idempotent.
  const result=await (a.rev===0 ?
    db().prepare("INSERT INTO progress (owner,revision,change_id,saved,snapshot) VALUES (?,1,?,?,?) ON CONFLICT(owner) DO NOTHING")
      .bind(me,a.change,now,payload) :
    db().prepare("UPDATE progress SET revision=revision+1,change_id=?,saved=?,snapshot=? WHERE owner=? AND revision=?")
      .bind(a.change,now,payload,me,a.rev)).run();
  if (result.meta.changes) return reply({scope:me,rev:a.rev+1,saved:now,change:a.change});
  const found=await db().prepare("SELECT revision,change_id,saved FROM progress WHERE owner=?")
    .bind(me).first<{revision:number,change_id:string,saved:number}>();
  if(found?.change_id===a.change) return reply({scope:me,rev:found.revision,saved:found.saved,change:a.change});
  return current(me,null,409);
}
async function slot(){
  return db().prepare("SELECT * FROM tutor WHERE slot=1").first<Slot>();
}
function statusOf(row: Slot|null, me:string, now:number) {
  if(!row || row.seen<now-expiresAfter || !allowed(row,me))return offline;
  const [pub,caps=""]=row.pub.split(".");
  return {online:true, session:row.session, pub, caps:caps.split(",").filter(Boolean),
    busy:Boolean(row.job && (row.expires||0)>now && (row.stage==="active" || row.stage==="wait"))};
}

export async function GET(req: Request) {
  try {
    const me=await scope();
    if(!me)return err("sign_in",401);
    const query=new URL(req.url).searchParams;
    const what=query.get("what")||"state";
    if(what==="state")return await current(me,query.get("rev"));
    const now=Date.now(), row=await slot();
    if(what==="tutor")return reply(statusOf(row,me,now));
    const job=query.get("job");
    if(what!=="result" || !id.safeParse(job).success)return err("request");
    if(!row || row.owner!==me || row.job!==job || (row.expires||0)<now)return err("expired",410);
    return reply({stage:row.stage,envelope:row.stage==="ready"?row.envelope:null});
  } catch {return err("temporarily_unavailable",503)}
}

async function relay(a: Extract<Action,{op:"poll"|"finish"|"stop"}>){
  const now=Date.now(), conn=db();
  if (a.op==="stop") {
    await conn.prepare("UPDATE tutor SET seen=0,pub='',"+clean+" WHERE slot=1 AND session=?").bind(a.session).run();
    return reply({ok:true});
  }
  if(a.op==="finish") {
    const result=await conn.prepare("UPDATE tutor SET stage=?,envelope=?,seen=?,expires=? WHERE slot=1 AND session=? AND job=? AND stage='active' AND expires>?")
      .bind(a.envelope?"ready":"failed",a.envelope,now,now+60000,a.session,a.job,now).run();
    return reply({ok:!!result.meta.changes});
  }
  let row=await slot();
  // A dot cannot occur in base64. Existing tutors still publish just the key.
  const pub=a.pub+(a.caps?.length?"."+a.caps.join(","):"");
  if(!row || row.session!==a.session || row.pub!==pub) {
    if(row && row.seen>now-expiresAfter && row.session!==a.session)return err("already_running",409);
    const result=await conn.prepare("INSERT INTO tutor(slot,session,pub,seen) VALUES(1,?,?,?) ON CONFLICT(slot) DO UPDATE SET session=excluded.session,pub=excluded.pub,seen=excluded.seen,"+clean+" WHERE tutor.seen<? OR tutor.session=excluded.session")
      .bind(a.session,pub,now,now-expiresAfter).run();
    if(!result.meta.changes)return err("already_running",409);
    row=await slot();
  }
  if(!row || row.session!==a.session)return err("stale",409);
  if(row.expires && row.expires<now){
    await conn.prepare("UPDATE tutor SET seen=?,"+clean+" WHERE slot=1 AND session=? AND expires<?").bind(now,a.session,now).run();
    return reply({ok:true});
  }
  if(row.stage==="wait" && a.phase==="ready"){
    const claimed=await conn.prepare("UPDATE tutor SET stage='active',envelope=NULL,seen=? WHERE slot=1 AND session=? AND job=? AND stage='wait' AND expires>?")
      .bind(now,a.session,row.job,now).run();
    if(claimed.meta.changes)return reply({job:row.job,envelope:row.envelope});
  }
  if(row.seen<now-18000){
    await conn.prepare("UPDATE tutor SET seen=? WHERE slot=1 AND session=?").bind(now,a.session).run();
  }
  return reply({ok:true});
}

export async function POST(req: Request) {
  try {
    if(!req.headers.get("content-type")?.startsWith("application/json"))return err("json",415);
    if(Number(req.headers.get("content-length"))>690000)return err("too_large",413);
    const isRelay=req.headers.has("x-dilo-relay");
    if(isRelay && !await relayOK(req))return err("denied",403);
    if(!isRelay && (req.headers.get("x-dilo-app")!=="1" || req.headers.get("sec-fetch-site")==="cross-site"))return err("denied",403);
    const me=isRelay?null:await scope();
    if(!isRelay && !me)return err("sign_in",401);
    const raw=await req.text();
    if(raw.length>690000)return err("too_large",413);
    let parsed;
    try{parsed=actions.safeParse(JSON.parse(raw))}catch{return err("request")}
    if(!parsed.success)return err("request");
    const a=parsed.data;
    if(a.op==="poll" || a.op==="finish" || a.op==="stop")return isRelay?await relay(a):err("denied",403);
    if(!me || req.headers.get("x-dilo-scope")!==me)return err("account_changed",403);
    if(a.op==="save")return await save(me,a);
    if(a.op==="clear"){
      await db().prepare("UPDATE tutor SET "+clean+" WHERE slot=1 AND owner=? AND job=?").bind(me,a.job).run();
      return reply({ok:true});
    }
    const now=Date.now();
    const res=await db().prepare("UPDATE tutor SET owner=?,job=?,stage='wait',expires=?,envelope=? WHERE slot=1 AND (owner IS NULL OR owner=?) AND session=? AND seen>? AND (job IS NULL OR expires<?)")
      .bind(me,a.job,now+135000,a.envelope,me,a.session,now-expiresAfter,now).run();
    if(res.meta.changes)return reply({ok:true});
    const row=await slot();
    if(row && row.owner===me && row.job===a.job)return reply({ok:true});
    return err("busy_or_offline",409);
  } catch {return err("temporarily_unavailable",503)}
}
