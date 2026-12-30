/* Return game: kick and punt return mechanics. */
(function(root){
 'use strict';
 if(root.RBUReturnGame)return;
 const KEY='rb_expansion_return_game_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_rg_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function get(){return load()||{enabled:true,kickReturns:true,puntReturns:true,blocking:true};}
 function set(v){if(!v||typeof v!=='object')return {ok:false,error:'invalid'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 function returnYards(returnerRating,blockingRating,coverageRating){const base=20;const diff=(returnerRating+blockingRating-coverageRating*2)/100;return Math.max(0,Math.min(100,base+diff*25));}
 root.RBUReturnGame={get,set,clear,returnYards};
})(window);