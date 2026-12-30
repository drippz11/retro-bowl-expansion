/* Postgame interviews: connect answers to morale and reputation.
   Adapted from Vitrilx mod architecture (dilemmas). */
(function(root){
 'use strict';
 if(root.RBUPostgameInterviews)return;
 const KEY='rb_expansion_postgame_interviews_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_pi_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const QUESTIONS=['How do you feel about the team?','What went wrong?','Thoughts on the opponent?','Future outlook?'];
 const ANSWERS=['Positive','Neutral','Negative'];
 const EFFECTS={
  'Positive':{morale:+0.05,reputation:+0.03},
  'Neutral':{morale:0,reputation:0},
  'Negative':{morale:-0.03,reputation:-0.02}
 };
 function get(){return load()||{enabled:true,questions:QUESTIONS.slice()};}
 function set(v){if(!v||typeof v!=='object')return {ok:false,error:'invalid'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 function effect(answer){return clone(EFFECTS[answer]||{morale:0,reputation:0});}
 root.RBUPostgameInterviews={get,set,clear,effect,questions:()=>QUESTIONS.slice(),answers:()=>ANSWERS.slice()};
})(window);