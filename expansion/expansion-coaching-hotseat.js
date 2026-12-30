/* Coaching hot seat: job security and firing pressure.
   Adapted from Vitrilx mod architecture (job-security). */
(function(root){
 'use strict';
 if(root.RBUCoachingHotseat)return;
 const KEY='rb_expansion_coaching_hotseat_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_ch_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function get(){return load()||{enabled:true,hotSeatThreshold:0.3,fireAfterSeasons:2,pressureModifier:1.0};}
 function set(v){if(!v||typeof v!=='object')return {ok:false,error:'invalid'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 function pressure(wins,losses,expectations){const total=wins+losses;if(total===0)return 0;const pct=wins/total;return Math.max(0,Math.min(1,(expectations-pct)*get().pressureModifier));}
 function isHotSeat(pressureVal){return pressureVal>=get().hotSeatThreshold;}
 root.RBUCoachingHotseat={get,set,clear,pressure,isHotSeat};
})(window);