/* Box scores: track consistent player statistics.
   Adapted from Vitrilx mod architecture (box-score). */
(function(root){
 'use strict';
 if(root.RBUBoxScore)return;
 const KEY='rb_expansion_box_score_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_bs_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function get(){return load()||{enabled:true,trackPassing:true,trackRushing:true,trackReceiving:true,trackDefense:true};}
 function set(v){if(!v||typeof v!=='object')return {ok:false,error:'invalid'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 const STATS=['passing','rushing','receiving','defense','special'];
 function createBoxScore(){return {passing:{},rushing:{},receiving:{},defense:{},special:{}};}
 function addStat(bs,category,playerId,stat,value){if(!bs[category])bs[category]={};if(!bs[category][playerId])bs[category][playerId]={};bs[category][playerId][stat]=(bs[category][playerId][stat]||0)+value;return bs;}
 root.RBUBoxScore={get,set,clear,createBoxScore,addStat,stats:()=>STATS.slice()};
})(window);