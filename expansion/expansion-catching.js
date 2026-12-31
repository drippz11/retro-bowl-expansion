/* Catching: receiver catching mechanics and contested catches. */
(function(root){
 'use strict';
 if(root.RBUCatching)return;
 const KEY='rb_expansion_catching_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_ct_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function get(){return load()||{enabled:true,hands:true,contestedCatches:true,yac:true};}
 function set(v){if(!v||typeof v!=='object')return {ok:false,error:'invalid'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 function catchChance(receiverRating,defenseRating,contested){const base=contested?0.3:0.7;const diff=(receiverRating-defenseRating)/100;return Math.max(0.05,Math.min(0.98,base+diff*0.25));}
 let installed=false;
 function install(){
  if(installed)return true;
  const a=root.RBC27,d=root.RBDefense;
  if(typeof a?.hook!=='function'||typeof d?.receiverRead!=='function')return false;
  let ok=false;
  try{
   ok=a.hook('RBDefense.receiverRead','expansion/catching',native=>function(){
    let read=native.apply(this,arguments);
    try{
     const s=get();
     if(!read||!s.enabled)return read;
     if(typeof a.online==='function'&&a.online())return read;
     const player=read.player;
     if(s.hands&&player&&Number.isFinite(Number(player.gmlskill))){
      const skill=Math.max(1,Math.min(10,Number(player.gmlskill)));
      read.quality=(Number(read.quality)||0)+(skill-5)*0.6;
     }
     if(s.contestedCatches&&Number.isFinite(Number(read.projectedSeparation))){
      read.quality=(Number(read.quality)||0)+Math.min(2,Math.max(0,Number(read.projectedSeparation))*0.02);
     }
     const mods=a.modifiers?.('receiverRead');
     if(mods&&typeof mods.apply==='function'){
      const adjusted=mods.apply(read,{player:arguments[0],defenders:arguments[1],qb:arguments[2],cont:arguments[3]});
      if(adjusted!==undefined)read=adjusted;
     }
    }catch(_){}
    return read;
   });
  }catch(_){ok=false;}
  installed=!!ok;return installed;
 }
 root.RBUCatching={get,set,clear,catchChance,install,status:()=>installed?'connected':'waiting-for-engine'};
 if(!install()&&typeof root.setInterval==='function'){
  let tries=0;
  const timer=root.setInterval(()=>{if(install()||++tries>=80)root.clearInterval(timer);},250);
 }
})(window);