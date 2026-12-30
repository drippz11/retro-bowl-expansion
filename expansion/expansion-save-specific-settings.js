/* Save-specific settings: allow different rules for different franchises. */
(function(root){
 'use strict';
 if(root.RBUSaveSpecificSettings)return;
 const KEY='rb_expansion_save_specific_settings_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_sss_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function get(){return load()||{enabled:true,settings:{}};}
 function set(v){if(!v||typeof v!=='object')return {ok:false,error:'invalid'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 function getForSave(saveId){const s=get();return (s.settings&&s.settings[saveId])||{};}
 function setForSave(saveId,settings){const s=get();if(!s.settings)s.settings={};s.settings[saveId]=settings;return save(s);}
 root.RBUSaveSpecificSettings={get,set,clear,getForSave,setForSave};
})(window);