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
 root.RBUCatching={get,set,clear,catchChance};
})(window);