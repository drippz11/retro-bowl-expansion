/* Per-save gameplay and league settings.
   Allow different rules for different franchises.
   Adapted from Vitrilx mod architecture (settings). */
(function(root){
 'use strict';
 if(root.RBUPerSaveSettings)return;
 const KEY='rb_expansion_per_save_settings_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_pss_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function get(){return load()||{enabled:true,gameplay:{},league:{},rules:{}};}
 function set(v){if(!v||typeof v!=='object')return {ok:false,error:'invalid'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 function getSetting(category,key){const s=get();return s[category]&&s[category][key];}
 function setSetting(category,key,value){const s=get();if(!s[category])s[category]={};s[category][key]=value;return save(s);}
 root.RBUPerSaveSettings={get,set,clear,getSetting,setSetting};
})(window);