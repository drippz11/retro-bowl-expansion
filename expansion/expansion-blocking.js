/* Blocking: offensive and defensive line blocking mechanics. */
(function(root){
 'use strict';
 if(root.RBUBlocking)return;
 const KEY='rb_expansion_blocking_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_bl_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function get(){return load()||{enabled:true,passBlocking:true,runBlocking:true,pocketCollapse:true};}
 function set(v){if(!v||typeof v!=='object')return {ok:false,error:'invalid'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 function blockChance(blockerRating,defenderRating){const base=0.5;const diff=(blockerRating-defenderRating)/100;return Math.max(0.1,Math.min(0.95,base+diff*0.3));}
 let installed=false;
 function install(){
  if(installed)return true;
  const a=root.RBC27,d=root.RBDefense;
  if(typeof a?.hook!=='function'||typeof d?.applyOffenseBalance!=='function')return false;
  let ok=false;
  try{
   ok=a.hook('RBDefense.applyOffenseBalance','expansion/blocking',native=>function(p,cont){
    const result=native.apply(this,arguments);
    try{
     const s=get();
     if(!s.enabled||!p||!p.gmloffense)return result;
     if(typeof a.online==='function'&&a.online())return result;
     const role=typeof d.offenseRole==='function'?d.offenseRole(p):(Number(p.gmlposition)===5?'blocker':null);
     if(role!=='blocker')return result;
     const running=!!cont&&cont.gmlrunning_play===true;
     if((running&&!s.runBlocking)||(!running&&!s.passBlocking))return result;
     const strength=Number(p.gmlstrength);
     const snap=cont&&cont.gmlsnaps;
     if(Number.isFinite(strength)&&p.rbBlockingBoostSnap!==snap){p.rbBlockingBoostSnap=snap;p.gmlstrength=strength*1.05;}
    }catch(_){}
    return result;
   });
  }catch(_){ok=false;}
  installed=!!ok;return installed;
 }
 root.RBUBlocking={get,set,clear,blockChance,install,status:()=>installed?'connected':'waiting-for-engine'};
 if(!install()&&typeof root.setInterval==='function'){
  let tries=0;
  const timer=root.setInterval(()=>{if(install()||++tries>=80)root.clearInterval(timer);},250);
 }
})(window);