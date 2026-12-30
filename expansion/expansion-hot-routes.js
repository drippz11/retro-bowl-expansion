/* Hot routes: audibles and route adjustments at the line of scrimmage. */
(function(root){
 'use strict';
 if(root.RBUHotRoutes)return;
 const KEY='rb_expansion_hot_routes_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_hr_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const ROUTES=['slant','hitch','curl','go','out','dig','post','corner'];
 function get(){return load()||{enabled:true,routes:ROUTES.slice(),audibles:true};}
 function set(v){if(!v||typeof v!=='object')return {ok:false,error:'invalid'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 function adjustRoute(playerId,route){if(ROUTES.indexOf(route)<0)return {ok:false,error:'invalid-route'};return {ok:true,playerId:playerId,route:route};}
 root.RBUHotRoutes={get,set,clear,adjustRoute,routes:()=>ROUTES.slice()};
})(window);