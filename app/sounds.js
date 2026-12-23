/* Per-word alignment. Neither speech-to-phone model receives the answer.
   A hint requires agreement on the same sound at the same position in both paths. */
(function(D){
'use strict';
const tokenize=t=>String(t||'').normalize('NFC').toLowerCase().match(/[a-záéíóúüñ]+/gu)||[];
const simple=s=>s.replace(/[áéíóúü]/g,c=>'aeiouu'['áéíóúü'.indexOf(c)]);
const letters=/^[a-záéíóúüñ]{1,28}$/;
const vowels='aeiou';
const skip=new Set(['s','m','check','out','wifi','iva','norman','leo','lucía','marta','ana']);
function spelling(word){
 const s=simple(word),out=[];
 for(let i=0;i<s.length;i++){
   const ch=s[i],next=s[i+1]||'',pair=s.slice(i,i+2);
   const more=/[ei]/.test(s[i+2]||'');
   let code=ch,n=1;
   if(pair==='ll'||pair==='ch'||pair==='rr'){code={ll:'Y',ch:'C',rr:'R'}[pair];n=2}
   else if(pair==='qu'&&more){code='k';n=2}
   else if(pair==='gu'&&more&&word[i+1]!=='ü'){code='g';n=2}
   else if(ch==='h')continue;
   else if(ch==='c')code=/[ei]/.test(next)?'z':'k';
   else if(ch==='j'||ch==='g'&&/[ei]/.test(next))code='x';
   else if(ch==='v')code='b';
   else if(ch==='y')code=next?'Y':'i';
   else if(ch==='r'&&(!i||/[lns]/.test(s[i-1])))code='R';
   else if(ch==='x')code=i?'ks':'s';
   for(const p of code)out.push({p,from:i,to:i+n,letters:word.slice(i,i+n)});
   i+=n-1;
 }
 return out;
}
const phones={
  'a':'a','ɐ':'a','ɑ':'a','æ':'a','e':'e','ɛ':'e','e̞':'e','i':'i','ɪ':'i','o':'o','ɔ':'o','ʊ':'u','u':'u',
  'b':'b','β':'b','v':'b','ð':'d','θ':'z','s':'s','z':'s','ɡ':'g','ɣ':'g','q':'k','ɲ':'ñ','ŋ':'n',
  'ɾ':'r','r':'R','ɹ':'r','ʎ':'Y','ʝ':'Y','ʒ':'Y','j':'Y','dʒ':'Y','w':'u','ʃ':'S',
  'χ':'x','ç':'x','t͡ʃ':'C','tʃ':'C','ts':'C','tɕ':'C','aɪ':'ai','eɪ':'e','aʊ':'au','oʊ':'o',
  'ai':'ai','ei':'ei','oi':'oi','au':'au','eu':'eu','ou':'ou','wa':'ua','we':'ue','wi':'ui','wo':'uo'
};
function observed(data){
 const arr=[];
 for(const item of data||[]){
   const [key,confidence,ms]=item;
   const symbol=key.replace(/[ːʲˈˌ]/gu,'');
   const code=Object.hasOwn(phones,symbol)?phones[symbol]:/^[a-z]$/.test(symbol)?symbol:'?';
   for(const p of code){
     const prev=arr.at(-1);
     if(prev?.p==='t'&&'sSz'.includes(p)){prev.p='C';prev.confidence=Math.min(confidence,prev.confidence);continue}
     if(prev?.p==='n'&&p==='ñ'){prev.p=p;continue}
     arr.push({p,confidence,ms});
   }
 }
 return arr;
}
// Spanish regional variants, allophones and nearby glide readings.
function cost(a,b){
 if(a===b)return 0;
 if(a==='z'&&b==='s'||a==='s'&&b==='z'||a==='Y'&&b==='i'||a==='i'&&b==='Y'||a==='x'&&b==='h'||a==='Y'&&b==='S')return .02;
 if(a==='r'&&b==='R'||a==='R'&&b==='r')return .08;
 if(a==='n'&&b==='m'||a==='m'&&b==='n'||a==='s'&&b==='h'||a==='C'&&b==='S')return .12;
 if(b==='?')return .78;
 return 1.18;
}
function align(expected,track){
 const heard=observed(track),n=expected.length,m=heard.length;
 const rows=Array.from({length:n+1},()=>new Float32Array(m+1));
 const path=Array.from({length:n+1},()=>new Uint8Array(m+1));
 for(let j=1;j<=m;j++)rows[0][j]=j;
 for(let i=1;i<=n;i++){
   rows[i][0]=i;
   for(let j=1;j<=m;j++){
     const sub=rows[i-1][j-1]+cost(expected[i-1].p,heard[j-1].p);
     const del=rows[i-1][j]+1,ins=rows[i][j-1]+1;
     const min=rows[i][j]=Math.min(sub,del,ins);
     path[i][j]=min===sub?1:min===del?2:3;
   }
 }
 const pairs=new Array(n).fill(null),added=new Array(n+1).fill(0),insertions=new Array(n+1);
 let i=n,j=m;
 while(i||j){
   if(i&&j&&path[i][j]===1){pairs[--i]=heard[--j];continue}
   if(!j||i&&path[i][j]===2)i--;
   else {added[i]++;insertions[i]=heard[--j]}
 }
 const good=pairs.map((h,k)=>!!h&&cost(expected[k].p,h.p)<.2);
 const accuracy=1-rows[n][m]/Math.max(n,m,1);
 return {pairs,added,insertions,good,accuracy,count:m};
}
function reliableTrack(t){
 return Array.isArray(t)&&t.length>0&&t.length<=800&&t.every(x=>
   Array.isArray(x)&&typeof x[0]==='string'&&x[0].length<=12&&Number.isFinite(x[1])&&x[1]>=0&&x[1]<=100);
}
function segment(track,first,last){
 const times=track.pairs.map(v=>v?.ms),span=times.slice(first,last).filter(Number.isFinite);
 if(span.length<2||span.length<(last-first)*.55)return null;
 const a=span[0],b=span.at(-1);
 if(b-a<55||b-a>2600)return null;
 const prev=times[first-1],next=times[last];
 const start=Math.max(0,Number.isFinite(prev)?Math.max(a-145,(prev+a)/2-45):a-150);
 const end=Number.isFinite(next)?Math.min(b+190,(b+next)/2+62):b+210;
 return [Math.floor(start),Math.ceil(end)];
}
// A written h has no slot in the Spanish target sounds. Both paths must add a
// fricative at the same boundary. A preceding aspirated s belongs to the previous word.
function audibleH(track,k){
 const v=track.insertions[k];
 return track.added[k]===1&&v&&(v.p==='x'||v.p==='h')?v.confidence:0;
}
function silentH(expected,es,ctc,first,last,live){
 const n=last-first;
 if(n<3||first&&'szx'.includes(expected[first-1].p))return null;
 const a=audibleH(es,first),b=audibleH(ctc,first);
 if(a<(live?83:64)||b<(live?82:75)||a+b<(live?171:150))return null;
 if(![es,ctc].every(t=>t.accuracy>=(live ? .76 : .64)&&(!first||t.good[first-1])&&
   t.good[first]&&t.good[first+1]&&t.good.slice(first,last).filter(Boolean).length>=Math.ceil(n*.75)))return null;
 return {from:0,to:1,letters:'h',p:'silent',heard:'h',rank:a+b};
}
function issue(expected,es,ctc,first,last,live,unit){
 const length=last-first;
 if(length<3||es.accuracy<(live ? .78 : .51)||ctc.accuracy<(live ? .67 : .43))return null;
 const threshold=live ? .75 : .57;
 // In an isolated word a weak final vowel from a single decoder is common.
 // It cannot justify a hint, but need not hide a clear consonant immediately before it.
 const stable=k=>es.good[k]&&ctc.good[k]||unit&&k===last-1&&vowels.includes(expected[k].p)&&
     es.good[k]&&es.pairs[k].confidence>=55&&ctc.pairs[k]?.confidence<45&&vowels.includes(ctc.pairs[k].p);
 const good=t=>t.good.slice(first,last).filter((ok,i)=>ok||stable(first+i)).length;
 if(Math.min(good(es),good(ctc))<Math.min(length-1,Math.ceil(length*threshold)))return null;
 let found=null;
 for(let k=first;k<last;k++){
   const sound=expected[k],a=es.pairs[k],b=ctc.pairs[k],target=sound.p;
   const edge=k===first||k===last-1;
   if(es.added[k]||es.added[k+1]||ctc.added[k]||ctc.added[k+1])continue;
   // Missing sounds are ambiguous at word boundaries or in commonly reduced speech.
   if(!a&&!b&&!edge&&!live&&length>=4&&'flkpñtC'.includes(target)&&
      [es,ctc].every(h=>h.good[k-1]&&h.good[k+1]&&h.pairs[k-1].confidence>=80&&h.pairs[k+1].confidence>=75)){
     return {...sound,heard:'',rank:130};
   }
   if(!a||!b||a.p!==b.p||!name[a.p]||!name[target])continue;
   const trill=target==='R'&&a.p==='r'&&sound.letters==='rr';
   if(!trill&&(es.good[k]||ctc.good[k]))continue;
   // A tap and weak dental stops are especially easy to confuse. Keep these out of the advice.
   if(target==='r'&&'dtn'.includes(a.p)||target==='d'&&'rl'.includes(a.p))continue;
   // A stop after a nasal can be masked by the transition. Verify it in isolation instead.
   if(k===first&&k>0&&'mn'.includes(expected[k-1].p)&&'bdgptk'.includes(target)&&'bdgptk'.includes(a.p))continue;
   if(k>first&&!stable(k-1)||k+1<last&&!stable(k+1))continue;
   if(k===first&&Math.min(a.confidence,b.confidence)<86)continue;
   const vowelChange=vowels.includes(target)&&vowels.includes(a.p);
   const vowelNext=k+1<last&&vowels.includes(expected[k+1].p);
   if(vowelChange&&vowelNext&&'iu'.includes(target))continue;
   // A second unstable vowel in the same word makes a vowel substitution ambiguous.
   if(vowelChange&&[es,ctc].some(t=>t.good.slice(first,last).filter(Boolean).length<length-1))continue;
   const clear=live&&!edge&&!vowelChange&&b.confidence>=90&&es.accuracy>.84&&ctc.accuracy>.84;
   if(a.confidence<(clear?67:live?85:unit?59:edge&&!vowelChange?81:66)||
      b.confidence<(live?78:edge&&!vowelChange?72:unit?51:58))continue;
   if(a.confidence+b.confidence<(clear?158:live?169:unit?124:130))continue;
   // Never diagnose an R from a final consonant, or a full missing word from surrounding speech.
   if(k===last-1&&'rdns'.includes(target)||k===first&&'nd'.includes(target)&&a.p==='m')continue;
   const rank=a.confidence+b.confidence;
   if(!found||rank>found.rank)found={...sound,heard:a.p,rank};
 }
 return found;
}
const name={a:'a',e:'e',i:'i',o:'o',u:'u',b:'b',d:'d',f:'f',g:'g',k:'k',l:'l',m:'m',n:'n',ñ:'nj',
 p:'p',r:'kurzes r',R:'gerolltes r',s:'s',z:'th',t:'t',C:'tsch',S:'sch',Y:'j',x:'ch wie in Bach'};
const help={
 a:'Öffne den Mund für ein klares a, wie in „Mama“.',e:'Sprich ein klares e, wie am Anfang von „Esel“. Halte den Laut kurz.',
 i:'Sprich ein klares i wie in „Kino“.',o:'Runde die Lippen für ein klares o wie in „Ofen“.',u:'Runde die Lippen wie beim u in „gut“.',
 b:'Schließe die Lippen kurz und öffne sie weich. Spanisches b und v klingen gleich.',
 d:'Berühre die oberen Schneidezähne leicht mit der Zungenspitze. Lass den Laut weich ausklingen.',
 f:'Lege die oberen Schneidezähne sanft an die Unterlippe und lass Luft ausströmen.',
 g:'Sprich das g wie in „gut“. Zwischen Vokalen wird es weicher.',k:'Setze mit einem kurzen k ein, wie in „Kino“.',
 l:'Berühre mit der Zungenspitze den Bereich direkt hinter den oberen Zähnen.',
 m:'Schließe die Lippen für ein m und lass den Ton durch die Nase klingen.',
 n:'Setze die Zungenspitze für das n direkt hinter die oberen Zähne.',
 ñ:'Sprich „ñ“ wie das „nj“ in „Anja“ in einem Zug.',
 p:'Schließe kurz die Lippen für ein p. Lass dabei nur wenig Luft entweichen.',
 r:'Tippe mit der Zungenspitze einmal kurz hinter die oberen Schneidezähne.',
 R:'Halte die Zungenspitze locker hinter den oberen Schneidezähnen. Lass sie mit dem Luftstrom vibrieren.',
 s:'Lass die Luft wie beim „ss“ in „Tasse“ durch die Zähne strömen.',
 z:'In Spanien hörst du oft ein englisches „th“ wie in „think“. Ein klares s ist ebenfalls üblich.',
 t:'Setze die Zungenspitze für ein kurzes t direkt an die oberen Zähne.',
 C:'Sprich „ch“ wie das „tsch“ in „Tschüss“. Beginne mit einem kurzen t.',
 Y:'Für diese Variante kannst du den Laut wie das j in „ja“ sprechen.',
 x:'Sprich hier ein raues „ch“ wie in „Bach“. In manchen Regionen klingt es auch weicher.'
};
function guide(word,focus){
 if(focus){
   if(focus.p==='silent')return 'Beim „h“ höre ich noch einen Laut. Lass das h stumm und beginne direkt mit „'+word[1]+'“.';
   const label='„'+focus.letters+'“';
   const message=!focus.heard?'Ich höre '+label+' noch nicht deutlich. ':
     'Bei '+label+' höre ich eher „'+name[focus.heard]+'“. ';
   return message+help[focus.p];
 }
 if(word.startsWith('h'))return 'Das h am Anfang bleibt stumm. Beginne direkt mit dem nächsten Laut.';
 const special=spelling(word).find(x=>'CñRYx'.includes(x.p)||x.letters==='qu'||x.letters==='v');
 if(special)return help[special.p];
 const stress=word.match(/[áéíóú]/);
 if(stress)return 'Betone die Silbe mit „'+stress[0]+'“. '+help[simple(stress[0])];
 if(word.includes('r'))return help.r;
 return 'Hör erst das Vorbild und sprich dann nur dieses Wort nach.';
}
function inspect(text,sounds,{live=false,unit=false}={}){
 const words=tokenize(text).filter(w=>letters.test(w)).slice(0,48).map(word=>({word,parts:spelling(word)}));
 const indices=words.map((_,i)=>i);
 const expected=words.flatMap(w=>w.parts);
 const empty={words,checked:false,index:-1,grade:'unknown'};
 if(!expected.length||expected.length>360||!reliableTrack(sounds?.es)||!reliableTrack(sounds?.ctc))return empty;
 const es=align(expected,sounds.es),ctc=align(expected,sounds.ctc);
 if(es.count>expected.length*2.5+3||ctc.count>expected.length*2.5+3)return empty;
 let at=0;
 for(const w of words){
   const end=at+w.parts.length;
   if(!skip.has(w.word)){
     const onset=w.word.startsWith('h')&&silentH(expected,es,ctc,at,end,live);
     w.focus=onset||issue(expected,es,ctc,at,end,live,unit);
   }
   if(words.length>1&&ctc.accuracy>.5)w.span=segment(ctc,at,end);
   at=end;
 }
 const flagged=indices.filter(i=>words[i].focus).sort((a,b)=>words[b].focus.rank-words[a].focus.rank);
 let grade='unknown';
 if(flagged.length)grade='adjust';
 else if(unit){
   const n=expected.length;
   const [x,y]=[es.accuracy,ctc.accuracy].sort((a,b)=>b-a);
   const convincing=[es,ctc].some(t=>t.pairs.filter((p,k)=>p?.confidence>=60&&t.good[k]).length>=Math.ceil(n*.55));
   const uncertainH=words[0].word.startsWith('h')&&Math.max(audibleH(es,0),audibleH(ctc,0))>=70;
   const conflict=uncertainH||expected.some((s,k)=>{
     const p=es.pairs[k],q=ctc.pairs[k];
     if(!p||!q)return false;
     const doubt=s.p==='R'&&s.letters==='rr'&&(p.p==='r'||q.p==='r'&&q.confidence>70);
     return doubt||!es.good[k]&&p.confidence>=86||!ctc.good[k]&&q.confidence>=72;
   });
   if(convincing&&!conflict&&x>=.91&&y>=(n<=2 ? .84 : .55))grade='good';
   else if(x<.55&&Math.min(es.count,ctc.count)>=2)grade='different';
 }
 return {words,index:flagged[0]??-1,checked:true,grade,fit:[es.accuracy,ctc.accuracy]};
}
D.sounds={tokenize,spelling,inspect,guide};
})(Dilo);
