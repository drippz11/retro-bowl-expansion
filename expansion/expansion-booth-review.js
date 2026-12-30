/* Booth review: automatic replay reviews on scoring plays, turnovers and
   reviewable flags inside the final minutes of a half. Uses the shared replay
   review engine for settings and decisions. */
(function(root){
 'use strict';
 if(root.RBUBoothReview)return;
 const KEY='rb_expansion_booth_review_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_br_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clean(v){
  const rr=root.RBUReplayReview?.get?.()||{};
  const x=v&&typeof v==='object'?v:{};
  return {enabled:x.enabled!==false&&rr.enabled!==false,
   autoReviewScoring:x.autoReviewScoring!==false,
   autoReviewTurnovers:x.autoReviewTurnovers!==false,
   boothReviews:(x.boothReviews??rr.boothReviews)!==false,
   boothFinalMinutes:Number(rr.boothFinalMinutes)||2,
   reviewDelay:Number(rr.reviewDelay)||3};
 }
 const REVIEWABLE=['touchdown','fumble','interception','completion','out-of-bounds','safety'];
 function get(){return load()?clean(load()):clean({});}
 function set(v){if(!v||typeof v!=='object'||Array.isArray(v))return {ok:false,error:'invalid'};if(root.RBUReplayReview?.set)return root.RBUReplayReview.set(v);const next=clean(Object.assign({},get(),v));if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:next};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 function isReviewable(type){return REVIEWABLE.indexOf(String(type||''))>=0;}
 function shouldReview(c,event,snapshot){
  if(!c||!event)return null;
  const cfg=get(),rr=root.RBUReplayReview;
  if(!cfg.enabled||!cfg.boothReviews)return null;
  if(!rr||typeof rr.reviewable!=='function'||!rr.reviewable(event.id))return null;
  if(event.overturned||event.declined)return null;
  const snap=snapshot&&typeof snapshot==='object'?snapshot:{};
  const q=Number(Number.isFinite(Number(snap.quarter))?snap.quarter:c.gmlquarter)||1;
  const seconds=Number.isFinite(Number(snap.seconds))?Number(snap.seconds):(Number(c.gmlminutes||0)*60+Number(c.gmlseconds||0));
  if((q===2||q===4||q>=5)&&seconds<=cfg.boothFinalMinutes*60)return {reason:'final-two-minutes',label:'FINAL '+cfg.boothFinalMinutes+' MINUTES'};
  const before=Array.isArray(snap.score)?snap.score:null,now=Array.isArray(c.gmlteam_score)?c.gmlteam_score:null;
  if(cfg.autoReviewScoring&&before&&now&&(Number(before[0])!==Number(now[0])||Number(before[1])!==Number(now[1])))return {reason:'scoring-play',label:'SCORING PLAY'};
  if(cfg.autoReviewTurnovers&&Number.isFinite(Number(snap.possession))&&Number.isFinite(Number(c.gmlpossession))&&Number(snap.possession)!==Number(c.gmlpossession))return {reason:'turnover',label:'TURNOVER'};
  return null;
 }
 function review(c,event,opts={}){
  const rr=root.RBUReplayReview;
  if(!rr||typeof rr.review!=='function')return {ok:false,error:'review-engine-unavailable',kind:'booth'};
  return rr.review(c,event,Object.assign({},opts,{kind:'booth'}));
 }
 root.RBUBoothReview={get,set,clear,isReviewable,reviewable:()=>REVIEWABLE.slice(),shouldReview,review};
})(window);
