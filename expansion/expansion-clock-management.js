/* Clock management: game clock, timeouts and two-minute drill. */
(function(root){
 'use strict';
 if(root.RBUClockManagement)return;
 const KEY='rb_expansion_clock_management_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_cm_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function get(){return load()||{enabled:true,twoMinuteDrill:true,timeoutManagement:true,clockRunning:true};}
 function set(v){if(!v||typeof v!=='object')return {ok:false,error:'invalid'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 function isTwoMinuteDrill(secondsLeft){return secondsLeft<=120;}
 root.RBUClockManagement={get,set,clear,isTwoMinuteDrill};
})(window);