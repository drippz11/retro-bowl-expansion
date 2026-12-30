/* CPU timeout management for late-game clock management.
   CPU calls timeouts to stop clock in critical situations. */
(function(root){
 'use strict';
 if(root.RBUCpuTimeouts)return;
 const KEY='rb_expansion_cpu_timeouts_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_ct_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function get(){return load()||{enabled:true,useTimeouts:true,maxTimeouts:3,lateGameThreshold:120};}
 function set(v){if(!v||typeof v!=='object')return {ok:false,error:'invalid'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 function shouldCallTimeout(scoreDiff,secondsLeft,down,distance,hasTimeouts){
  if(!hasTimeouts)return false;
  if(secondsLeft>get().lateGameThreshold)return false;
  if(scoreDiff<0&&down>=3&&distance>5)return true;
  if(secondsLeft<=30&&scoreDiff<=0)return true;
  return false;
 }
 root.RBUCpuTimeouts={get,set,clear,shouldCallTimeout};
})(window);