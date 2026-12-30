/* Career job ladder: progression between football levels.
   Adapted from Vitrilx mod architecture (career). */
(function(root){
 'use strict';
 if(root.RBUJobLadder)return;
 const KEY='rb_expansion_job_ladder_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_jl_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const LEVELS=['high-school','college','minor-league','professional','elite'];
 function get(){return load()||{enabled:true,levels:LEVELS.slice(),progression:true};}
 function set(v){if(!v||typeof v!=='object')return {ok:false,error:'invalid'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 function nextLevel(current){const idx=LEVELS.indexOf(current);return idx>=0&&idx<LEVELS.length-1?LEVELS[idx+1]:null;}
 root.RBUJobLadder={get,set,clear,nextLevel,levels:()=>LEVELS.slice()};
})(window);