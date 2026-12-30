/* Passing: quarterback passing mechanics and accuracy. */
(function(root){
 'use strict';
 if(root.RBUPassing)return;
 const KEY='rb_expansion_passing_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_ps_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function get(){const old=load();return Object.assign({enabled:true,accuracy:true,armStrength:true,decisionMaking:true},old||{});}
 function set(v){if(!v||typeof v!=='object')return {ok:false,error:'invalid'};const merged=get();for(const key of ['enabled','accuracy','armStrength','decisionMaking'])if(typeof v[key]==='boolean')merged[key]=v[key];if(!save(merged))return {ok:false,error:'storage-unavailable'};cachedOptions=null;return {ok:true,settings:clone(merged)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);cachedOptions=null;return {ok:true};}
 function completionChance(qbRating,receiverRating,defenseRating){const base=0.5;const diff=(qbRating+receiverRating-defenseRating*2)/200;return Math.max(0.1,Math.min(0.95,base+diff*0.3));}
 // Expansion's own CPU read-ranking layer. Uses native projected separation
 // and down/distance; it does not change throw eligibility, release deadlines,
 // ball physics, or the stock final pass safety checks.
 function clamp(v,lo,hi){return Math.max(lo,Math.min(hi,v));}
 function scoreAdjustment(read,cont,intelligence=50){
  if(!read||!cont||read.projectedSeparation==null||!Number.isFinite(Number(read.projectedSeparation)))return 0;
  const separation=Math.max(0,Number(read.projectedSeparation));
  const scale=clamp(Number.isFinite(Number(intelligence))?Number(intelligence):50,0,100)/100;
  if(scale===0)return 0;
  const down=Number(cont.gmldown), yards=Math.max(1,Number(cont.gmlyards)||10);
  // Three game-world yards of separation give a comfortable passing window.
  // Squaring the deficit favors real separation rather than fixed risk bands.
  const crowd=clamp(1-separation/60,0,1);
  const threat=Number.isFinite(Number(read.frontThreat))?clamp(Number(read.frontThreat),0,1):0;
  let cost=20*crowd*crowd+8*threat+(read.dangerous?10:0);
  // A desperation fourth-down throw can be preferable to a safe short catch.
  if(down===4)cost*=0.70;
  let bonus=0;
  const depth=Number(read.depth);
  if(down>=3&&Number.isFinite(depth)&&depth>=yards&&read.open&&!read.dangerous)bonus=5*(1-crowd);
  return scale*clamp(bonus-cost,-36,5);
 }
 let cachedOptions=null, cachedAt=0;
 function decisionOptions(){
  const now=Date.now();
  if(!cachedOptions||now-cachedAt>=500){
   const cfg=get();
   let slider=50;
   try{slider=root.RBUGameplaySliders?.get?.()?.['cpu-intelligence']??50;}catch(_){}
   cachedOptions={enabled:cfg.enabled&&cfg.decisionMaking,intelligence:slider};
   cachedAt=now;
  }
  return cachedOptions;
 }
 function enabledFor(cont){
  if(!cont||!decisionOptions().enabled)return false;
  const a=root.RBC27, realism=root.RBC27Realism;
  if(typeof a?.online!=='function'||typeof realism?.active!=='function')return false;
  try{
   if(a.online()||!realism.active(cont))return false;
   if(cont.gmlpossession==null||cont.gmlhuman_team==null)return false;
   const possession=Number(cont.gmlpossession),human=Number(cont.gmlhuman_team);
   return [0,1].includes(possession)&&[0,1].includes(human)&&possession!==human;
  }catch(_){return false;}
 }
 let installed=false,installedAccuracy=false;
 function install(){
  if(installed)return true;
  const a=root.RBC27,d=root.RBDefense;
  if(typeof a?.layer!=='function'||typeof d?.passReadScore!=='function')return false;
  // QB accuracy follows the real rating: passAccuracyTarget is the native
  // clean-throw chance. Scale it slightly when the player has accuracy on.
  function installAccuracy(){
   if(installedAccuracy||typeof d.passAccuracyTarget!=='function')return;
   const prevAccuracy=d.passAccuracyTarget;
   const wrappedAccuracy=function(rating){
    const nativeAccuracy=prevAccuracy.apply(this,arguments);
    try{
     if(!Number.isFinite(nativeAccuracy)||!get().accuracy)return nativeAccuracy;
     const r=Math.max(1,Math.min(10,Number(rating)||5));
     return Math.max(0.5,Math.min(0.98,nativeAccuracy+(r-5.5)*0.006));
    }catch(_){return nativeAccuracy;}
   };
   d.passAccuracyTarget=wrappedAccuracy;
   try{
    if(!a.layer('RBDefense.passAccuracyTarget','expansion/passing-accuracy',prevAccuracy)){d.passAccuracyTarget=prevAccuracy;return;}
   }catch(_){d.passAccuracyTarget=prevAccuracy;return;}
   installedAccuracy=true;
  }
  const previous=d.passReadScore;
  const wrapped=function(read,cont){
   const native=previous.apply(this,arguments);
   if(!Number.isFinite(native)||!enabledFor(cont))return native;
   try{
    return native+scoreAdjustment(read,cont,decisionOptions().intelligence);
   }catch(_){return native;}
  };
  d.passReadScore=wrapped;
  try{
   if(!a.layer('RBDefense.passReadScore','expansion/cpu-window-ranking',previous)){
    d.passReadScore=previous;return false;
   }
  }catch(_){d.passReadScore=previous;return false;}
  installAccuracy();
  installed=true;
  return true;
 }
 root.RBUPassing={get,set,clear,completionChance,scoreAdjustment,install,status:()=>installed?'connected':'waiting-for-engine'};
 if(!install()&&typeof root.setInterval==='function'){
  let tries=0;
  const timer=root.setInterval(()=>{if(install()||++tries>=80)root.clearInterval(timer);},250);
 }
})(window);