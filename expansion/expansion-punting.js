/* Punting: punt mechanics and coverage. */
(function(root){
 'use strict';
 if(root.RBUPunting)return;
 const KEY='rb_expansion_punting_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_pu_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function get(){return load()||{enabled:true,punting:true,coverage:true,coffinCorner:true};}
 function set(v){if(!v||typeof v!=='object')return {ok:false,error:'invalid'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 function puntDistance(punterRating,wind){const base=40;const windEffect=(wind||0)*2;return Math.max(20,Math.min(70,base+(punterRating/100)*15+windEffect));}
 root.RBUPunting={get,set,clear,puntDistance};
})(window);