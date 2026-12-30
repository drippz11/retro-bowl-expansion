/* Option routes: receiver option routes based on coverage. */
(function(root){
 'use strict';
 if(root.RBUOptionRoutes)return;
 const KEY='rb_expansion_option_routes_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_or_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const ROUTES=['slant-flat','hitch-curl','go-post','out-corner','dig-post'];
 function get(){return load()||{enabled:true,routes:ROUTES.slice()};}
 function set(v){if(!v||typeof v!=='object')return {ok:false,error:'invalid'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 function selectRoute(coverage){const map={'man':'go-post','zone':'slant-flat','cover3':'hitch-curl','cover2':'out-corner','blitz':'dig-post'};return map[coverage]||'slant-flat';}
 root.RBUOptionRoutes={get,set,clear,selectRoute,routes:()=>ROUTES.slice()};
})(window);