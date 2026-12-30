/* Replay review and challenge system.
   Coaches can challenge plays; instant replays with broadcast transitions. */
(function(root){
 'use strict';
 if(root.RBUReplayReview)return;
 const KEY='rb_expansion_replay_review_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_rr_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const CHALLENGE_TYPES=['pass-complete','fumble','touchdown','out-of-bounds','interception','roughing-passer'];
 function get(){return load()||{enabled:true,challengesPerGame:2,autoReviewScoring:true,reviewDelay:3};}
 function set(v){if(!v||typeof v!=='object')return {ok:false,error:'invalid'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 function canChallenge(remaining){return remaining>0;}
 function reviewable(type){return CHALLENGE_TYPES.indexOf(type)>=0;}
 root.RBUReplayReview={get,set,clear,canChallenge,reviewable,types:()=>CHALLENGE_TYPES.slice()};
})(window);