/* Stadium Pulse: make crowds react dynamically.
   Adapted from Vitrilx mod architecture (gameday). */
(function(root){
 'use strict';
 if(root.RBUStadiumPulse)return;
 const KEY='rb_expansion_stadium_pulse_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_sp_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function get(){return load()||{enabled:true,crowdNoise:true,momentum:true,homeAdvantage:0.05};}
 function set(v){if(!v||typeof v!=='object')return {ok:false,error:'invalid'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 function crowdLevel(momentum,home){const base=50;const m=momentum||0;const h=home?get().homeAdvantage*100:0;return Math.max(0,Math.min(100,base+m+h));}
 root.RBUStadiumPulse={get,set,clear,crowdLevel};
})(window);