/* Tackling: defensive tackling mechanics and pursuit. */
(function(root){
 'use strict';
 if(root.RBUTackling)return;
 const KEY='rb_expansion_tackling_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_tk_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function get(){return load()||{enabled:true,tackleRating:true,pursuit:true,stripBall:true};}
 function set(v){if(!v||typeof v!=='object')return {ok:false,error:'invalid'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 function tackleChance(tacklerRating,ballCarrierRating){const base=0.5;const diff=(tacklerRating-ballCarrierRating)/100;return Math.max(0.1,Math.min(0.95,base+diff*0.3));}
 let installed=false;
 function install(){
  if(installed)return true;
  const a=root.RBC27,d=root.RBDefense;
  if(typeof a?.layer!=='function'||typeof d?.tackleStrengthBonus!=='function')return false;
  const previous=d.tackleStrengthBonus;
  const wrapped=function(defender,target,ball,cont){
   const native=previous.apply(this,arguments);
   try{
    const s=get();
    if(!s.enabled||!s.tackleRating||!Number.isFinite(native))return native;
    if(typeof a.online==='function'&&a.online())return native;
    const defStr=Number(defender&&defender.gmlstrength),carStr=Number(target&&target.gmlstrength);
    if(!Number.isFinite(defStr)||!Number.isFinite(carStr))return native;
    const edge=Math.max(-1,Math.min(1,(defStr-carStr)/Math.max(1,Math.abs(carStr))));
    return native*(1+edge*0.08);
   }catch(_){return native;}
  };
  d.tackleStrengthBonus=wrapped;
  try{
   if(!a.layer('RBDefense.tackleStrengthBonus','expansion/tackling',previous)){d.tackleStrengthBonus=previous;return false;}
  }catch(_){d.tackleStrengthBonus=previous;return false;}
  installed=true;return true;
 }
 root.RBUTackling={get,set,clear,tackleChance,install,status:()=>installed?'connected':'waiting-for-engine'};
 if(!install()&&typeof root.setInterval==='function'){
  let tries=0;
  const timer=root.setInterval(()=>{if(install()||++tries>=80)root.clearInterval(timer);},250);
 }
})(window);