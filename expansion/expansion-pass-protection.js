/* Pass protection adjustments: blocking assignments and blitz pickup. */
(function(root){
 'use strict';
 if(root.RBUPassProtection)return;
 const KEY='rb_expansion_pass_protection_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_pp_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const SCHEMES=['max-protect','standard','empty','slide-left','slide-right'];
 function get(){return load()||{enabled:true,schemes:SCHEMES.slice(),blitzPickup:true};}
 function set(v){if(!v||typeof v!=='object')return {ok:false,error:'invalid'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 function blockersForScheme(scheme){const map={'max-protect':8,'standard':6,'empty':5,'slide-left':6,'slide-right':6};return map[scheme]||6;}
 root.RBUPassProtection={get,set,clear,blockersForScheme,schemes:()=>SCHEMES.slice()};
})(window);