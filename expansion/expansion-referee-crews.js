/* Referee crews: different officiating styles and tendencies. */
(function(root){
 'use strict';
 if(root.RBURefereeCrews)return;
 const KEY='rb_expansion_referee_crews_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_rc_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const CREWS=['strict','lenient','home-friendly','balanced'];
 const TENDENCIES={
  'strict':{penaltyRate:1.3,holding:1.4,passInterference:1.3},
  'lenient':{penaltyRate:0.7,holding:0.6,passInterference:0.7},
  'home-friendly':{penaltyRate:1.0,homeBias:0.15},
  'balanced':{penaltyRate:1.0,holding:1.0,passInterference:1.0}
 };
 function get(){return load()||{enabled:true,crews:CREWS.slice(),current:'balanced'};}
 function set(v){if(!v||typeof v!=='object')return {ok:false,error:'invalid'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 function tendency(crew,stat){return (TENDENCIES[crew]&&TENDENCIES[crew][stat])||1.0;}
 root.RBURefereeCrews={get,set,clear,tendency,crews:()=>CREWS.slice()};
})(window);