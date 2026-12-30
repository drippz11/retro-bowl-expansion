/* Night games and weather: improve atmosphere.
   Adapted from Vitrilx mod architecture (gameday). */
(function(root){
 'use strict';
 if(root.RBUNightGamesWeather)return;
 const KEY='rb_expansion_night_games_weather_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_ngw_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const WEATHER=['clear','rain','snow','wind','fog'];
 const TIMES=['day','night','twilight'];
 function get(){return load()||{enabled:true,weather:WEATHER, times:TIMES,nightGames:true};}
 function set(v){if(!v||typeof v!=='object')return {ok:false,error:'invalid'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 function weatherEffect(w){const e={'clear':{},'rain':{passing:-0.05,visibility:-0.1},'snow':{passing:-0.1,rushing:+0.05},'wind':{passing:-0.08,kicking:-0.1},'fog':{visibility:-0.15}};return clone(e[w]||{});}
 root.RBUNightGamesWeather={get,set,clear,weatherEffect,weather:()=>WEATHER.slice(),times:()=>TIMES.slice()};
})(window);