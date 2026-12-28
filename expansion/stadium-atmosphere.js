/* Stadium atmosphere: reads native game snapshots and uses licensed/upstream
 * browser audio only. It never mutates scores, saves, formations or rules.
 */
(function(root){
 'use strict';
 if(root.RBUStadiumAtmosphere)return;
 const KEY='rbu-stadium-atmosphere-v1';
 const defaults={enabled:true,volume:65};
 let state=defaults,controller=null,previousScores=null,previousDown=null;
 let cheer=null,react=null,lastReaction=0,lastBaseline=-1;
 try{
  let saved=JSON.parse(root.localStorage.getItem(KEY));
  if(!saved){
   const broadcast=JSON.parse(root.localStorage.getItem('rbu-broadcast-settings-v1'));
   if(broadcast)saved={enabled:broadcast.crowd,volume:broadcast.crowdVolume};
  }
  state={enabled:typeof saved?.enabled==='boolean'?saved.enabled:defaults.enabled,volume:Number.isFinite(saved?.volume)?Math.max(0,Math.min(100,Math.round(saved.volume))):defaults.volume};
 }catch(_){}
 function validate(v){const volume=v?.volume??v?.crowdVolume;return {enabled:typeof v?.enabled==='boolean'?v.enabled:defaults.enabled,volume:Number.isFinite(volume)?Math.max(0,Math.min(100,Math.round(volume))):defaults.volume};}
 function change(patch){state=validate({...state,...patch});try{root.localStorage.setItem(KEY,JSON.stringify(state));}catch(_){}apply();}
 function read(map,key){
  if(!map||map===-4)return null;
  try{if(root.ds_map_find_value)return root.ds_map_find_value(map,key);}catch(_){}
  return map[key];
 }
 function number(v,fallback){
  const n=Number(v);return Number.isFinite(n)?n:fallback;
 }
 function homeTeam(c){
  const human=number(c?.gmlhuman_team,-1);
  if(human===0||human===1)return human;
  return number(c?.gmlexhibition?c.gmlpossession:c.gmlhuman_team,1);
 }
 function capacity(c){
  let value=null;
  for(let i=0;i<2;i++)value=value||read(c?.gmlteam?.[i],'capacity')||read(c?.gmlteam?.[i],'stadium_capacity');
  return number(value,65000);
 }
 function atmosphere(c){
  if(!c)return null;
  const human=number(c.gmlhuman_team,-1),possession=number(c.gmlpossession,-1);
  const home=homeTeam(c),away=1-home;
  const score=Array.isArray(c.gmlteam_score)?c.gmlteam_score:[0,0];
  const margin=Math.abs(number(score[0],0)-number(score[1],0));
  const down=number(c.gmldown,0),q=number(c.gmlquarter,1);
  const playoff=!!(c.gmlplayoffs||c.gmlpostseason||read(c.gmlteam?.[home],'playoff')||read(c.gmlteam?.[home],'in_playoffs'));
  const rivalry=number(read(c.gmlteam?.[home],'rivalry')||read(c.gmlteam?.[home],'rivalry_rating'),0);
  const capacityValue=capacity(c);
  let crowd=.34+(Math.max(0,Math.min(110000,capacityValue))/110000)*.28;
  crowd+=Math.max(0,Math.min(1,rivalry))* .12;
  crowd+=playoff?.16:0;
  crowd+=q>=4&&margin<=8?.12:0;
  if(number(score[away],0)>number(score[home],0))crowd-=.14;
  if(number(score[home],0)>number(score[away],0))crowd+=.05;
  if([3,4].includes(down)&&possession===home)crowd+=down===4?.14:.1;
  if([3,4].includes(down)&&possession===away)crowd-=.05;
  return {capacity:capacityValue,rivalry:Math.max(0,Math.min(1,rivalry)),playoff,crowd:Math.max(.12,Math.min(1,crowd)),human,home,away,score:score.slice(),down,quarter:q,margin};
 }
 function volume(a,reaction=0){
  if(!state.enabled||root.document?.hidden)return 0;
  return Math.max(0,Math.min(1,(state.volume/100)*a.crowd*(1+reaction)));
 }
 function audio(path,loop=false){
  if(typeof root.Audio!=='function')return null;
  try{const a=new root.Audio(path);a.loop=loop;a.preload='auto';return a;}catch(_){return null;}
 }
 function startAmbient(a){
  if(!state.enabled||!a)return;
  if(!cheer)cheer=audio('commentary/cheer.mp3',true);
  if(!cheer)return;
  try{cheer.volume=volume(a,.02);const promise=cheer.play();if(promise&&promise.catch)promise.catch(()=>{});}catch(_){}
 }
 function stopAmbient(){
  if(cheer)try{cheer.pause();cheer.currentTime=0;}catch(_){}
 }
 function reaction(kind,a){
  if(!state.enabled||root.performance.now()-lastReaction<700)return;
  lastReaction=root.performance.now();
  if(!react)react=audio('commentary/crowdloving.mp3',false);
  if(!react){startAmbient(a);return;}
  try{react.pause();react.currentTime=0;react.volume=volume(a,kind==='touchdown'||kind==='interception'||kind==='sack'?.32:.18);const promise=react.play();if(promise&&promise.catch)promise.catch(()=>startAmbient(a));}catch(_){startAmbient(a);}
 }
 function apply(){
  if(!state.enabled){stopAmbient();if(react)try{react.pause();}catch(_){};return;}
  if(controller){const a=atmosphere(controller);if(a){if(cheer)try{cheer.volume=volume(a);}catch(_){}startAmbient(a);}}
 }
 function tick(){
  try{
   if(root.RBC27?.online?.()||root.RBC27CareerStart?.practice?.())return;
   const c=root.RBC27?.controller?.();
   if(!c||typeof c!=='object'){controller=null;previousScores=null;stopAmbient();return;}
   if(controller!==c){controller=c;previousScores=Array.isArray(c.gmlteam_score)?c.gmlteam_score.slice():null;previousDown=null;}
   const a=atmosphere(c);if(!a)return;
   const ambient=volume(a);
   if(ambient>0)startAmbient(a);else stopAmbient();
   if(cheer)try{cheer.volume=ambient;}catch(_){}
   if(previousScores&&Array.isArray(c.gmlteam_score)){
    for(let side=0;side<2;side++){
     const delta=number(c.gmlteam_score[side],0)-number(previousScores[side],0);
     if(delta>=6){
      reaction(side===a.home?'touchdown':'touchdown',a);
     }else if(delta===3){
      reaction('field-goal',a);
     }else if(delta===2){
      reaction('conversion',a);
     }
    }
   }
   const ball=root.RBDefense?.ball?.(),stateValue=number(ball?.gmlstate,-1);
   if(stateValue===9)reaction('interception',a);
   previousScores=Array.isArray(c.gmlteam_score)?c.gmlteam_score.slice():previousScores;
   previousDown=a.down;
  }catch(_){stopAmbient();}
 }
 root.RBUStadiumAtmosphere={atmosphere,validate,get:()=>({...state}),setEnabled(v){change({enabled:!!v});},setVolume(v){change({volume:Number(v)});},apply,reaction};
 const timer=root.setInterval(tick,200);
 const unlock=()=>{apply();root.removeEventListener?.('pointerdown',unlock);root.removeEventListener?.('keydown',unlock);};
 root.addEventListener?.('pointerdown',unlock);
 root.addEventListener?.('keydown',unlock);
 root.addEventListener?.('pagehide',()=>{root.clearInterval(timer);stopAmbient();});
 apply();
})(window);
