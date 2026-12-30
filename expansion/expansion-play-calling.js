/* Play calling: offensive play selection and tendencies. */
(function(root){
 'use strict';
 if(root.RBUPlayCalling)return;
 const KEY='rb_expansion_play_calling_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_pc_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const PLAYS=['run','pass','play-action','screen','draw','trick','punt','field-goal'];
 function get(){return load()||{enabled:true,plays:PLAYS.slice(),tendencies:true};}
 function set(v){if(!v||typeof v!=='object')return {ok:false,error:'invalid'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 root.RBUPlayCalling={get,set,clear,plays:()=>PLAYS.slice()};
})(window);