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
 root.RBUTackling={get,set,clear,tackleChance};
})(window);