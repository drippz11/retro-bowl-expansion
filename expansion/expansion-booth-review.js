/* Booth review: automatic replay reviews on scoring plays, turnovers and
   reviewable flags inside the final minutes of a half. Settings and decisions
   are owned by the shared replay review engine so both modules stay in sync. */
(function(root){
 'use strict';
 if(root.RBUBoothReview)return;
 const REVIEWABLE=['touchdown','fumble','interception','completion','out-of-bounds','safety'];
 function engine(){return root.RBUReplayReview||null;}
 function get(){
  const s=engine()?.get?.()||{};
  return {enabled:s.enabled!==false&&s.boothReviews!==false,
   autoReviewScoring:s.autoReviewScoring!==false,
   autoReviewTurnovers:s.autoReviewTurnovers!==false,
   boothReviews:s.boothReviews!==false,
   boothFinalMinutes:Number(s.boothFinalMinutes)||2,
   reviewDelay:Number(s.reviewDelay)||3};
 }
 function set(v){
  if(!v||typeof v!=='object'||Array.isArray(v))return {ok:false,error:'invalid'};
  const eng=engine();if(!eng?.set)return {ok:false,error:'review-engine-unavailable'};
  return eng.set(v);
 }
 function clear(){const eng=engine();if(!eng?.clear)return {ok:false,error:'review-engine-unavailable'};return eng.clear();}
 function isReviewable(type){return REVIEWABLE.indexOf(String(type||''))>=0;}
 function shouldReview(c,event,snapshot){
  if(!c||!event)return null;
  const cfg=get(),eng=engine();
  if(!cfg.enabled||!cfg.boothReviews)return null;
  if(!eng||typeof eng.reviewable!=='function'||!eng.reviewable(event.id))return null;
  if(event.overturned||event.declined)return null;
  const snap=snapshot&&typeof snapshot==='object'?snapshot:{};
  const q=Number(Number.isFinite(Number(snap.quarter))?snap.quarter:c.gmlquarter)||1;
  const seconds=Number.isFinite(Number(snap.seconds))?Number(snap.seconds):(Number(c.gmlminutes||0)*60+Number(c.gmlseconds||0));
  if((q===2||q===4||q>=5)&&seconds<=cfg.boothFinalMinutes*60)return {reason:'final-minutes',label:'FINAL '+cfg.boothFinalMinutes+' MINUTES'};
  const before=Array.isArray(snap.score)?snap.score:null,now=Array.isArray(c.gmlteam_score)?c.gmlteam_score:null;
  if(cfg.autoReviewScoring&&before&&now&&(Number(before[0])!==Number(now[0])||Number(before[1])!==Number(now[1])))return {reason:'scoring-play',label:'SCORING PLAY'};
  if(cfg.autoReviewTurnovers&&Number.isFinite(Number(snap.possession))&&Number.isFinite(Number(c.gmlpossession))&&Number(snap.possession)!==Number(c.gmlpossession))return {reason:'turnover',label:'TURNOVER'};
  return null;
 }
 function review(c,event,opts={}){
  const eng=engine();
  if(!eng||typeof eng.review!=='function')return {ok:false,error:'review-engine-unavailable',kind:'booth'};
  return eng.review(c,event,Object.assign({},opts,{kind:'booth'}));
 }
 root.RBUBoothReview={get,set,clear,isReviewable,reviewable:()=>REVIEWABLE.slice(),shouldReview,review};
})(window);
