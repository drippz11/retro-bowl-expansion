/* Replay review and coach challenges.
   Real decisions for reviewable live flags: challenges spend a challenge and,
   when the call stands, a timeout. Successful challenges do not lose a timeout,
   and two successful challenges award one extra challenge. Booth reviews never
   cost a team a challenge or timeout. */
(function(root){
 'use strict';
 if(root.RBUReplayReview)return;
 const KEY='rb_expansion_replay_review_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_rr_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const int=(v,lo,hi,d)=>Number.isFinite(Number(v))?clamp(Math.round(Number(v)),lo,hi):d;
 const CHALLENGE_TYPES=['offensive-pass-interference','defensive-pass-interference','roughing-the-passer','illegal-block-in-back','defensive-holding'];
 const DEFAULTS={enabled:true,challengesPerGame:2,autoReviewScoring:true,autoReviewTurnovers:true,boothReviews:true,boothFinalMinutes:2,reviewDelay:3};
 const CHANCE={'offensive-pass-interference':0.34,'defensive-pass-interference':0.38,'roughing-the-passer':0.44,'illegal-block-in-back':0.30,'defensive-holding':0.26};
 function normalize(v){
  const x=v&&typeof v==='object'&&!Array.isArray(v)?v:{};
  return {enabled:x.enabled!==false,
   challengesPerGame:int(x.challengesPerGame,0,3,DEFAULTS.challengesPerGame),
   autoReviewScoring:x.autoReviewScoring!==false,
   autoReviewTurnovers:x.autoReviewTurnovers!==false,
   boothReviews:x.boothReviews!==false,
   boothFinalMinutes:int(x.boothFinalMinutes,1,4,DEFAULTS.boothFinalMinutes),
   reviewDelay:int(x.reviewDelay,1,8,DEFAULTS.reviewDelay)};
 }
 function get(){const saved=load();return Object.assign({},DEFAULTS,normalize(saved||{}));}
 function set(v){if(!v||typeof v!=='object'||Array.isArray(v))return {ok:false,error:'invalid'};const next=normalize(Object.assign({},get(),v));if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(next)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 function reviewable(type){const id=typeof type==='string'?type:String(type&&type.id||'');return CHALLENGE_TYPES.indexOf(id)>=0;}
 function humanTimeouts(c){
  const human=Number(c&&c.gmlhuman_team);
  if(human===1&&c.gmltimeouts_p2!=null)return Math.max(0,Math.floor(Number(c.gmltimeouts_p2)||0));
  return Math.max(0,Math.floor(Number(c&&c.gmltimeouts)||0));
 }
 function spendTimeout(c){
  const human=Number(c&&c.gmlhuman_team);
  if(human===1&&c.gmltimeouts_p2!=null)c.gmltimeouts_p2=Math.max(0,Number(c.gmltimeouts_p2||0)-1);
  else c.gmltimeouts=Math.max(0,Number(c.gmltimeouts||0)-1);
  return humanTimeouts(c);
 }
 const games=new WeakMap();
 function halfOf(q){q=Number(q)||1;return q<=2?'first':q<=4?'second':'ot';}
 function gameState(c){
  if(!c||(typeof c!=='object'&&typeof c!=='function'))return null;
  const q=Number(c.gmlquarter)||1,half=halfOf(q),cfg=get();
  let s=games.get(c);
  if(!s||s.half!==half||q<s.quarter){
   s={half:half,quarter:q,challengesRemaining:cfg.challengesPerGame,successes:0,failed:0,bonusAwarded:false};
   games.set(c,s);
  }
  s.quarter=q;return s;
 }
 function remaining(c){const s=gameState(c),cfg=get();return {challenges:s?s.challengesRemaining:cfg.challengesPerGame,timeouts:humanTimeouts(c),half:s?s.half:null};}
 function reset(c){games.delete(c);return {ok:true};}
 function penalizedSide(c,event){
  const snapPossession=Number(event&&event.possession);
  const offense=Number.isFinite(snapPossession)?snapPossession:Number(c&&c.gmlpossession),human=Number(c&&c.gmlhuman_team);
  if(![0,1].includes(offense)||![0,1].includes(human)||!event)return null;
  return event.offensive?offense:1-offense;
 }
 function canChallenge(c,event,opts={}){
  const cfg=get(),s=gameState(c);
  if(!cfg.enabled||cfg.challengesPerGame<=0||!s||!event||event.live===false||!reviewable(event.id))return false;
  if(event.overturned||event.declined)return false;
  if(penalizedSide(c,event)!==Number(c.gmlhuman_team))return false;
  if(s.challengesRemaining<=0)return false;
  if(opts.ignoreTimeouts)return true;
  return humanTimeouts(c)>0;
 }
 function chance(event,kind,context={}){
  const id=typeof event==='string'?event:String(event&&event.id||'');
  let p=CHANCE[id];if(p==null)return 0;
  if(kind==='booth')p+=0.04;
  if(kind==='challenge')p-=0.02;
  const crew=Number(context.crewAccuracy);
  if(Number.isFinite(crew))p+=(clamp(crew,0,1)-0.5)*0.10;
  return clamp(Math.round(p*1000)/1000,0.05,0.75);
 }
 function review(c,event,opts={}){
  const kind=opts.kind==='booth'?'booth':'challenge',cfg=get();
  if(!cfg.enabled)return {ok:false,error:'reviews-disabled',kind};
  if(!event||!reviewable(event.id))return {ok:false,error:'not-reviewable',kind};
  const s=gameState(c);
  if(kind==='challenge'&&!canChallenge(c,event,opts))return {ok:false,error:s&&s.challengesRemaining<=0?'no-challenges':'challenge-unavailable',kind};
  const rng=typeof opts.rng==='function'?opts.rng:Math.random;
  let draw=Number(rng());if(!Number.isFinite(draw))draw=1;else draw=clamp(draw,0,0.999999);
  const probability=chance(event,kind,opts.context);
  const overturned=draw<probability;
  let timeoutLost=false,bonusChallenge=false,before=s?s.challengesRemaining:0;
  if(kind==='challenge'&&s){
   s.challengesRemaining=Math.max(0,s.challengesRemaining-1);
   if(overturned){
    s.successes++;
    if(s.successes>=2&&!s.bonusAwarded){s.bonusAwarded=true;s.challengesRemaining++;bonusChallenge=true;}
   }else{
    s.failed++;timeoutLost=true;spendTimeout(c);
   }
  }
  const result={ok:true,kind,overturned,ruling:overturned?'CALL OVERTURNED':(kind==='booth'?'CALL CONFIRMED':'CALL STANDS'),
   eventId:event.id,label:event.label||event.id,probability,draw,
   challengesBefore:before,challengesRemaining:s?s.challengesRemaining:null,
   timeouts:humanTimeouts(c),timeoutLost,bonusChallenge};
  last=result;return result;
 }
 let last=null;
 root.RBUReplayReview={KEY,get,set,clear,validate:v=>normalize(v||{}),canChallenge,reviewable,types:()=>CHALLENGE_TYPES.slice(),
  chance,review,remaining,reset,penalizedSide,humanTimeouts,
  status:()=>'connected',last:()=>last?clone(last):null};
})(window);
