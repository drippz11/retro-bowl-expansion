/* Kicking: field goals and extra points mechanics. */
(function(root){
 'use strict';
 if(root.RBUKicking)return;
 const KEY='rb_expansion_kicking_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_kk_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function get(){return load()||{enabled:true,fieldGoals:true,extraPoints:true,kickoff:true};}
 function set(v){if(!v||typeof v!=='object')return {ok:false,error:'invalid'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 function fgChance(kickerRating,distance,wind){const base=0.8;const distPenalty=distance/100*0.3;const windPenalty=Math.abs(wind||0)*0.05;return Math.max(0.05,Math.min(0.99,base-distPenalty-windPenalty+(kickerRating/100)*0.15));}
 root.RBUKicking={get,set,clear,fgChance};
})(window);