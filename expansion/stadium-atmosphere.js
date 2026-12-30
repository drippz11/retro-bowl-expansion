/* Stadium atmosphere: reads native game snapshots and uses licensed/upstream
 * browser audio only. It never mutates scores, saves, formations or rules.
 */
(function(root){
 'use strict';
 if(root.RBUStadiumAtmosphere)return;
 const KEY='rbu-stadium-atmosphere-v1';
 const defaults={enabled:true,volume:65};
 let state=defaults,controller=null,previousScores=null,previousDown=null;
 let context=null,source=null,level=null,eventLevel=null,lastReaction=0,previousBallState=-1;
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
  return Math.max(0,Math.min(.18,(state.volume/100)*a.crowd*.14*(1+reaction)));
 }
 function ensureAudio(){
  const AudioContext=root.AudioContext||root.webkitAudioContext;
  if(!context&&AudioContext)try{context=new AudioContext();}catch(_){}
  if(!context||context.state==='closed')return false;
  if(!source){
   const length=Math.floor(context.sampleRate*2),buffer=context.createBuffer(1,length,context.sampleRate),data=buffer.getChannelData(0);
   let smooth=0;
   for(let i=0;i<length;i++){smooth=smooth*.94+(Math.random()*2-1)*.06;data[i]=smooth*8;}
   const filter=context.createBiquadFilter();filter.type='bandpass';filter.frequency.value=720;filter.Q.value=.7;
   level=context.createGain();level.gain.value=0;
   source=context.createBufferSource();source.buffer=buffer;source.loop=true;source.connect(filter);filter.connect(level);level.connect(context.destination);source.start();
   const eventFilter=context.createBiquadFilter();eventFilter.type='highpass';eventFilter.frequency.value=950;
   eventLevel=context.createGain();eventLevel.gain.value=0;
   source.connect(eventFilter);eventFilter.connect(eventLevel);eventLevel.connect(context.destination);
  }
  if(context.state==='suspended')Promise.resolve(context.resume()).catch(()=>{});
  return true;
 }
 function setAmbient(a){
  if(!state.enabled||!a||root.document?.hidden){stopAmbient();return;}
  if(!ensureAudio())return;
  const now=context.currentTime;level.gain.cancelScheduledValues(now);level.gain.setTargetAtTime(volume(a),now,.55);
 }
 function stopAmbient(){
  if(!context)return;
  const now=context.currentTime;
  try{level?.gain.cancelScheduledValues(now);level?.gain.setTargetAtTime(0,now,.25);eventLevel?.gain.cancelScheduledValues(now);eventLevel?.gain.setTargetAtTime(0,now,.12);}catch(_){}
 }
 function reaction(kind,a){
  if(!state.enabled||root.performance.now()-lastReaction<700)return;
  lastReaction=root.performance.now();
  if(!a||!ensureAudio())return;
  const now=context.currentTime,boost=kind==='away-touchdown'?.004:kind==='kick-anticipation'?.012:.035;
  eventLevel.gain.cancelScheduledValues(now);eventLevel.gain.setValueAtTime(0,now);
  eventLevel.gain.linearRampToValueAtTime(Math.min(.06,boost*(state.volume/100)*a.crowd),now+.16);
  eventLevel.gain.setTargetAtTime(0,now+.22,.6);
 }
 function apply(){
  if(!state.enabled){stopAmbient();return;}
  if(controller)setAmbient(atmosphere(controller));
 }
 // Cosmetic polling must not query engine state until the native loading overlay has finished.
 function booting(){
  const boot=root.document?.getElementById?.('rbu-boot');
  if(boot?.id!=='rbu-boot'||boot.hidden||boot.getAttribute?.('aria-hidden')==='true')return false;
  const css=root.getComputedStyle?.(boot);
  return !css||(css.display!=='none'&&css.visibility!=='hidden'&&css.opacity!=='0');
 }

 function tick(){
  if(booting())return;
  if(!state.enabled||root.document?.hidden){stopAmbient();return;}
  try{
   if(root.RBC27?.online?.()||root.RBC27CareerStart?.practice?.() || root.RBEPracticeMode?.active?.() || root.sessionStorage?.getItem?.('rbe_practice_mode') === '1'){stopAmbient();return;}
   const c=root.RBC27?.controller?.();
   if(!c||typeof c!=='object'){controller=null;previousScores=null;previousBallState=-1;stopAmbient();return;}
   if(controller!==c){controller=c;previousScores=Array.isArray(c.gmlteam_score)?c.gmlteam_score.slice():null;previousBallState=-1;}
   const a=atmosphere(c);if(!a)return;
   setAmbient(a);
   if(previousScores&&Array.isArray(c.gmlteam_score)){
    for(let side=0;side<2;side++){
     const delta=number(c.gmlteam_score[side],0)-number(previousScores[side],0);
     if(delta>=6){
      reaction(side===a.home?'touchdown':'away-touchdown',a);
     }else if(delta===3){
      reaction('field-goal',a);
     }else if(delta===2){
      reaction('conversion',a);
     }
    }
   }
   const ball=root.RBDefense?.ball?.(),stateValue=number(ball?.gmlstate,-1);
   if(stateValue===9&&previousBallState!==9)reaction('interception',a);
   if(Number(c.gmlkicking)&&Number(c.gmldown)===4&&previousDown!==4)reaction('kick-anticipation',a);
   previousScores=Array.isArray(c.gmlteam_score)?c.gmlteam_score.slice():previousScores;
   previousDown=a.down;
   previousBallState=stateValue;
  }catch(_){stopAmbient();}
 }
 root.RBUStadiumAtmosphere={atmosphere,validate,get:()=>({...state}),setEnabled(v){change({enabled:!!v});},setVolume(v){change({volume:Number(v)});},apply,reaction};
 const timer=root.setInterval(tick,200);
 const unlock=()=>{ensureAudio();if(context&&context.state==='suspended')Promise.resolve(context.resume()).catch(()=>{});apply();root.removeEventListener?.('pointerdown',unlock);root.removeEventListener?.('keydown',unlock);};
 root.addEventListener?.('pointerdown',unlock);
 root.addEventListener?.('keydown',unlock);
 root.addEventListener?.('pagehide',()=>{root.clearInterval(timer);stopAmbient();try{source?.stop();context?.close();}catch(_){}});
 apply();
})(window);
