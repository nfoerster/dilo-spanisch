/* Passive listening only. Guided speaking uses the same recorder and feedback as the course. */
(function(D){
'use strict';
const {ui,e,es,ic,ib,btn,art,modal,progress}=D;
const meanings={
 'A Sevilla.':'Nach Sevilla.', 'A Valencia.':'Nach Valencia.', 'Venimos de Madrid.':'Wir kommen aus Madrid.', 'Es roja.':'Er ist rot.',
 'Una tostada con tomate, por favor.':'Einen Toast mit Tomate, bitte.',
 'Un bocadillo, por favor.':'Ein belegtes Baguette, bitte.',
 'Tres, por favor.':'Drei, bitte.', 'Doce euros.':'Zwölf Euro.',
 'Para seis personas.':'Für sechs Personen.', 'Somos ocho.':'Wir sind zu acht.',
 'Dieciocho euros.':'Achtzehn Euro.', 'Sí, gracias.':'Ja, danke.',
 'La primera calle a la izquierda.':'Die erste Straße links.', 'Seis, gracias.':'Sechs, danke.',
 'De acuerdo. Me lo llevo.':'Einverstanden. Ich nehme es.',
 'Me llamo Norman. Soy de Alemania.':'Ich heiße Norman. Ich komme aus Deutschland.',
 'Todo recto y luego a la izquierda.':'Immer geradeaus und dann nach links.',
 'Para mí, la paella y agua sin gas.':'Für mich die Paella und stilles Wasser.',
 'Cuatro, por favor.':'Vier, bitte.', 'Veinte euros.':'Zwanzig Euro.',
 'Para cinco personas.':'Für fünf Personen.', 'Somos tres.':'Wir sind zu dritt.',
 'Quince euros.':'Fünfzehn Euro.', 'Dentro, por favor.':'Drinnen, bitte.',
 'Un zumo de naranja y agua con gas.':'Einen Orangensaft und Sprudelwasser.',
 'La primera calle a la derecha.':'Die erste Straße rechts.',
 'Un billete a Valencia, por favor.':'Eine Fahrkarte nach Valencia, bitte.',
 'Nueve, gracias.':'Neun, danke.', 'Para tres noches.':'Für drei Nächte.',
 'Cuatro naranjas, por favor.':'Vier Orangen, bitte.', 'No, gracias.':'Nein, danke.',
 'Me quedo dos semanas.':'Ich bleibe zwei Wochen.',
 'Todo recto y luego a la derecha.':'Immer geradeaus und dann nach rechts.',
 'Una paella y una cerveza, por favor.':'Eine Paella und ein Bier, bitte.'
};
let timer=0,player=null,list=[],at=0,playing=false,translated=false,slow=false,completed=false;
const speed=()=>slow?Math.min(.77,ui.s.prefs.speed*.8):ui.s.prefs.speed;
function stopPreview(pause=false){
 clearTimeout(timer);
 if(player){player.onended=null;player.onerror=null;player.pause();player.removeAttribute('src');player.load();player=null}
 playing=false;
 if(pause&&ui.modal==='preview')draw();
}
function draw(){
 const pane=D.$('#audition');
 if(!pane||ui.modal!=='preview'||!list.length)return;
 const item=list[at];
 const talker=ui.sceneId==='final'?(at<4?'Rezeption':at<8?'Alba':'Kellnerin'):D.byScene[ui.sceneId].role;
 const label=item.role==='a'?'Deine Rolle':talker;
 pane.innerHTML=`
 <div class="split"><span class="eyebrow">${ic(item.role==='a'?'UserRound':'MessageCircle',16)}${e(label)}</span><small>${at+1} / ${list.length}</small></div>
 <div class="audition-words" aria-live="polite">
 <h3 lang="es">${e(item.text)}</h3>${translated?'<p>'+e(item.de)+'</p>':''}</div>
 ${progress((at+1)*100/list.length)}
 <div class="preview-controls">
  ${ib('preview-nav','prev','ChevronLeft','Voriger Satz','iconbtn bordered')}
  ${ib('preview-nav','play',completed?'RotateCcw':playing?'Pause':'Play',completed?'Noch einmal':playing?'Anhalten':'Abspielen','iconbtn preview-play',24)}
  ${ib('preview-nav','next','ChevronRight','Nächster Satz','iconbtn bordered')}
 </div>
 <div class="preview-options">
 ${btn('preview-nav','translation',ic('Languages',16)+(translated?'Deutsch ausblenden':'Deutsch zeigen'),'link')}
 ${btn('preview-nav','tempo',ic('Turtle',16)+(slow?'Normales Tempo':'Langsamer'),'link')}</div>
 `;
}
function startPreview(){
 const sc=D.sceneFor(ui.sceneId,ui.alt);D.device.silence();stopPreview();
 list=sc.turns.flatMap(t=>{
   const match=D.cards.find(c=>c.es===t.answer);
   return [{text:t.say,role:'b',de:t.meaning},{text:t.answer,role:'a',de:match?.de||meanings[t.answer]||t.cue,cue:t.cue}];
 });
 list.push({text:sc.ending[0],role:'b',de:sc.ending[1]});
 at=0;slow=false;translated=false;completed=false;
 modal(sc.title,`<div class="modal-illustration audition-img">${art(sc.image)}</div>
 <div id="audition"></div>
 <p class="footnote">Beim Mitsprechen prüft Dilo deine Antworten mit dem Mikrofon. <span data-mic-route>${e(D.mic.label())}</span></p>
 <div class="split section-space">${btn('preview-nav','back',ic('ChevronLeft',15)+'Zurück','link')}${btn('start','scene:'+sc.id,ic('Mic',17)+'Mitsprechen','btn primary')}</div>`,'','preview');
 playLine();
}
async function playLine(){
 stopPreview();
 if(ui.modal!=='preview')return;
 const item=list[at];
 completed=false;
 const stem=D.voiceMap[item.role][item.text],a=player=new Audio();
 if(D.pack){
   try{a.src=await D.pack.clip(stem)}
   catch{if(player===a){stopPreview();draw();D.toast('Lade den Offlinekurs, um diesen Dialog ohne Internet zu hören.')}return}
   if(player!==a)return;
 }else a.src=D.asset('voices/'+stem+'.mp3');
 a.playbackRate=speed();
 a.preservesPitch=true;playing=true;draw();
 a.onended=()=>{
   if(player!==a)return;
   if(at===list.length-1){stopPreview();completed=true;draw();return}
   timer=setTimeout(()=>{if(player===a){at++;playLine()}},slow?900:500);
 };
 a.play().catch(()=>{if(player===a){stopPreview();draw();D.$('#audition .audition-words').textContent='Der Ton konnte nicht abgespielt werden. Probiere es noch einmal.'}});
}
function controlPreview(action){
 if(action==='back'){stopPreview();D.sceneModal(ui.sceneId,ui.alt);return}
 if(action==='translation'){translated=!translated;draw();return}
 if(action==='tempo'){slow=!slow;if(player)player.playbackRate=speed();draw();return}
 if(action==='play'&&playing){stopPreview();draw();return}
 if(action==='prev'){at=Math.max(0,at-1)}
 else if(action==='next'){at=Math.min(list.length-1,at+1)}
 else if(completed)at=0;
 playLine();
}
Object.assign(D,{startPreview,stopPreview,controlPreview});
})(Dilo);
