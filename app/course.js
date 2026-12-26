/* Dilo · Reisekurs Spanisch. Stable IDs are used in progress exports.
   Each lesson has phrases, one rule, a real-world reading and two oral turns. */
(function () {
  'use strict';
  const chapters = [], lessons = [], cards = [], scenarios = [];
  const byLesson = {}, byCard = {}, byScene = {};
  const rows = text => text.trim().split(/\n/).map(x => x.trim().split('|').map(v => v.trim()));
  function chapter(title, goal, icon, place, image=chapters.length+1, altImage=image+8) {
    chapters.push({id:chapters.length + 1, title, goal, icon, place, image, altImage, lessons:[], scenes:[]});
  }
  function lesson(id, title, intro, phrases, rule, reading, conversation) {
    const ch = chapters.at(-1), l = {id, title, intro, chapter:ch.id, number:ch.lessons.length+1, index:lessons.length, cards:[]};
    rows(phrases).forEach(([es,de,tip],i) => {
      const c={id:id+'-'+(i+1), lesson:id, chapter:ch.id, es, de, tip};
      cards.push(c); l.cards.push(c); byCard[c.id]=c;
    });
    const [name,body,es,de,gap,answer,wrong1,wrong2,why] = rule;
    l.rule = {name,body,es,de,gap,options:[answer,wrong1,wrong2],why};
    l.read = {es:reading[0],de:reading[1],question:reading[2],options:reading.slice(3)};
    l.turns = rows(conversation).map(([say,meaning,idx,cue,also])=>({
      say, meaning, cue, card:l.cards[+idx-1].id, answer:l.cards[+idx-1].es, also:also?.split('~')||[]
    }));
    ch.lessons.push(l); lessons.push(l); byLesson[id]=l;
  }
  function scene(chapter, id, title, intro, role, text, ending, level) {
    const ch=chapters[chapter-1], variant=ch.scenes.length;
    const turns=rows(text).map(([say,meaning,cue,answer,also,hint])=>{
      const c=cards.find(v=>v.es===answer);
      return {say,meaning,cue,answer,also:also?.split('~')||[],hint,card:c?.id};
    });
    const image=id==='final'?17:variant?ch.altImage:ch.image;
    const s={id,chapter,title,intro,role,turns,ending,variant,image,level:level||(variant?'Vertiefung':'Basis')};
    ch.scenes.push(s); scenarios.push(s); byScene[id]=s;
  }
  // The standalone HTML uses the same course and resolves bundled media locally.
  const media=documentMedia();
  function documentMedia(){
    const node=globalThis.document?.getElementById('dilo-media');
    if(!node)return null;
    const packed=JSON.parse(node.textContent);node.remove();return packed;
  }
  function asset(path){return media?.[path]||path}
  globalThis.Dilo = {chapters,lessons,cards,scenarios,byCard,byLesson,byScene,chapter,lesson,scene,asset};
})();
