/* QB kneeling and victory formations.
   A kneeling QB is a ball down, not a sack. Clock runoff after a kneel stops on timeout. */
(function(root){
 'use strict';
 if(root.RBUQbKneel)return;
 const KEY='rb_expansion_qb_kneel_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_qk_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function get(){return load()||{enabled:true,kneelOnVictory:true,clockRunoff:true,timeoutStops:true};}
 function set(v){if(!v||typeof v!=='object')return {ok:false,error:'invalid'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 function shouldKneel(scoreDiff,secondsLeft){return scoreDiff>0&&secondsLeft<=120;}
 function clockRunoff(seconds){return Math.min(seconds,40);}
 root.RBUQbKneel={get,set,clear,shouldKneel,clockRunoff};
})(window);