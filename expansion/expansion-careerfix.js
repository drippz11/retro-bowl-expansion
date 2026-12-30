/* Career fix: prevent career players from accidentally becoming coaches.
   Deduplicate roster clones. Adapted from Vitrilx careerfix.js (MIT licensed). */
(function(root){
 'use strict';
 if(root.RBUCareerFix)return;
 const KEY='rb_expansion_careerfix_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_cf_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const FIELDS=['fname','lname','position','rb_depth_pos','age','skill','strength','speed','stamina','potential','xp_level','signed_year','face_x','face_y','skin','randnum'];
 function fingerprint(q){const parts=[];for(const f of FIELDS){let v=q&&q[f];if(typeof v==='number')v=Math.round(v*100)/100;parts.push(v==null?'':String(v));}return parts.join('|');}
 function isClone(a,b){return fingerprint(a)===fingerprint(b)&&a&&b&&a.fname&&a.lname&&a.position;}
 function dedupe(roster){
  if(!Array.isArray(roster))return {ok:false,error:'invalid-roster'};
  const kept=new Map();const kill=[];
  for(let i=0;i<roster.length;i++){
   const q=roster[i];
   if(!q||!q.fname||!q.lname||!q.position)continue;
   const key=fingerprint(q);
   const prev=kept.get(key);
   if(prev===undefined){kept.set(key,i);continue;}
   const prevMap=roster[prev];
   const qCareer=!!q.rb_career;const prevCareer=!!(prevMap&&prevMap.rb_career);
   if(qCareer&&!prevCareer){kill.push(prev);kept.set(key,i);}
   else kill.push(i);
  }
  if(kill.length>roster.length/4)return {ok:false,error:'too-many-deletions',count:kill.length};
  const survivors=roster.filter((_,i)=>kill.indexOf(i)<0);
  return {ok:true,survivors:survivors,removed:kill.length};
 }
 function get(){return load()||{enabled:true,blockCoachMoves:true,dedupeRosters:true};}
 function set(v){if(!v||typeof v!=='object')return {ok:false,error:'invalid'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 root.RBUCareerFix={get,set,clear,fingerprint,isClone,dedupe};
})(window);