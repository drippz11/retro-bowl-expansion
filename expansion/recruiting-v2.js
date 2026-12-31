/* Recruiting 2.0. Real state layer over the native RBC27Recruiting pool.
   It adds regional pipelines, official visit scheduling, scholarship offers,
   hidden-potential scouting accuracy, NIL budgets, commitments/decommitments,
   Signing Day history and era restrictions. The native pool stays the single
   source of truth for prospect identity, interest, stars, commitments and
   rosters; Recruiting 2.0 state lives in the native save as rb_recruiting_v2. */
(function(root){
 'use strict';
 if(!root||root.RBURecruitingV2)return;
 const KEY='rb_recruiting_v2', OWNER='recruiting-v2', VERSION=1;
 const REGION_OF={WA:'WEST',OR:'WEST',CA:'WEST',NV:'WEST',ID:'WEST',MT:'WEST',WY:'WEST',UT:'WEST',AZ:'SOUTHWEST',NM:'SOUTHWEST',CO:'SOUTHWEST',AK:'WEST',HI:'WEST',ND:'MIDWEST',SD:'MIDWEST',NE:'MIDWEST',KS:'MIDWEST',MN:'MIDWEST',IA:'MIDWEST',MO:'MIDWEST',WI:'MIDWEST',IL:'MIDWEST',MI:'MIDWEST',IN:'MIDWEST',OH:'MIDWEST',OK:'SOUTH',TX:'SOUTH',AR:'SOUTH',LA:'SOUTH',MS:'SOUTH',AL:'SOUTH',TN:'SOUTH',KY:'SOUTH',WV:'SOUTH',VA:'SOUTH',NC:'SOUTH',SC:'SOUTH',GA:'SOUTH',FL:'SOUTH',MD:'NORTHEAST',DE:'NORTHEAST',PA:'NORTHEAST',NJ:'NORTHEAST',NY:'NORTHEAST',CT:'NORTHEAST',RI:'NORTHEAST',MA:'NORTHEAST',VT:'NORTHEAST',NH:'NORTHEAST',ME:'NORTHEAST',DC:'NORTHEAST'};
 const REGION_ORDER=['NORTHEAST','SOUTH','MIDWEST','SOUTHWEST','WEST','INTERNATIONAL'];
 const PIPELINE_TIERS=[0,8,24,48,80,120];
 const ACCURACY=[0,40,75,100];
 const SCOUT_LABEL=['UNKNOWN','REGIONAL REPORT','DEEP REPORT','VERIFIED REPORT'];
 const SCOUT_COST=5;
 const NIL_STEPS=[50000,150000,300000];
 const MAX_EVENTS=60, MAX_DECOMMITS=40, MAX_HISTORY=8, MAX_TICKS=36;
 const VISIT_ERRORS={VISITED:'OFFICIAL VISIT ALREADY USED',CAP:'OFFICIAL VISIT LIMIT REACHED',CUT:'PROSPECT CUT YOUR SCHOOL',WEEK:'NOT AN AVAILABLE HOME GAME',TOP:'NOT IN PROSPECT TOP SCHOOLS',TAKEN:'ANOTHER SCHOOL BOOKED THAT WEEK',FULL:'VISIT SLOTS FULL THAT WEEK'};
 const ORIG={};
 let saved=null, connectErrors=[];

 function clamp(v,lo,hi){v=Number(v);if(!Number.isFinite(v))v=lo;return Math.max(lo,Math.min(hi,v));}
 function round1(v){return Math.round(Number(v)*10)/10;}
 function warn(e){try{console.warn('[Recruiting 2.0]',e&&e.message||e);}catch(_){}}
 function R(){return root.RBC27Recruiting||null;}
 function C(){return root.RBC27RecruitCore||null;}
 function master(){try{return root.RBC27?.master?.()||null;}catch(_){return null;}}
 function online(){try{return !!root.RBC27?.online?.();}catch(_){return false;}}
 function regionOf(code){if(!code)return 'UNKNOWN';const c=String(code).toUpperCase();return REGION_OF[c]||'INTERNATIONAL';}
 function homeRegionOf(c){if(!c)return 'MIDWEST';return c.homeState?(REGION_OF[c.homeState]||'INTERNATIONAL'):'MIDWEST';}
 function poolFrom(r){try{return r&&typeof r.pool==='function'?r.pool():null;}catch(_){return null;}}
 function hash(str){let h=2166136261;str=String(str);for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
 function rng01(seed,key){return hash(String(seed)+':'+key)/4294967296;}
 function tierOf(points){let t=0;for(let i=1;i<PIPELINE_TIERS.length;i++)if(Number(points)>=PIPELINE_TIERS[i])t=i;return t;}
 function nextTier(points){for(let i=0;i<PIPELINE_TIERS.length;i++)if(PIPELINE_TIERS[i]>Number(points))return PIPELINE_TIERS[i];return 160;}
 function trimLen(a,n){while(a.length>n)a.shift();}
 function trimTicks(s){const keys=Object.keys(s.ticks||{});while(keys.length>MAX_TICKS){delete s.ticks[keys.shift()];}}

 function calendarYear(m){
  try{const y=Number(root.RBUDynastyRules?.year?.('college'));if(Number.isFinite(y)&&y>=1998)return Math.floor(y);}catch(_){}
  let start=2026;try{const h=Number(root.RBC27CoachMode?.historicalYear?.());if(Number.isFinite(h)&&h>=1998)start=Math.floor(h);}catch(_){}
  const n=Number(m?.gmlyear);
  if(Number.isFinite(n)&&n>=1998)return Math.floor(n);
  return start+Math.max(0,(Number.isFinite(n)&&n>=1?Math.floor(n):1)-1);
}
 function eraRules(year){
  const y=Math.floor(clamp(year,1998,2100));
  const portal=y>=2018, nil=y>=2021, earlySigning=y>=2017, restrictions=[];
  if(!portal)restrictions.push('Transfer portal is off before 2018');
  if(!nil)restrictions.push('NIL offers are off before 2021');
  if(!earlySigning)restrictions.push('No early signing period before 2017');
  return {year:y,portal,nil,earlySigning,officialVisitLimit:5,signingLabel:earlySigning?'EARLY SIGNING PERIOD':'FEBRUARY SIGNING PERIOD',signingDayLabel:earlySigning?'EARLY SIGNING DAY':'FEBRUARY SIGNING DAY',portalLabel:portal?'TRANSFER PORTAL':'NO TRANSFER PORTAL',restrictions};
 }

 function blank(seed,school,home){
  return {v:VERSION,seed:Number(seed)||1,school:Number(school)||0,homeRegion:home||'MIDWEST',year:0,calendarYear:0,pipelines:{},board:{},offers:{},nil:{year:0,total:0,ledger:{},engaged:false},scouts:{},visits:{},events:[],decommits:[],history:[],knownCommits:{},ticks:{},lastAdvance:null,signing:null};
 }
 function validState(raw){
  if(!raw||typeof raw!=='object'||raw.v!==VERSION)return null;
  const s=blank(raw.seed,raw.school,raw.homeRegion);
  s.year=Number(raw.year)||0; s.calendarYear=Number(raw.calendarYear)||0;
  if(raw.pipelines&&typeof raw.pipelines==='object'&&!Array.isArray(raw.pipelines))for(const k of Object.keys(raw.pipelines)){
   if(!REGION_ORDER.includes(k))continue;const p=raw.pipelines[k]||{};
   s.pipelines[k]={points:clamp(p.points,0,160),commits:clamp(Math.round(p.commits||0),0,999),signings:clamp(Math.round(p.signings||0),0,999),visits:clamp(Math.round(p.visits||0),0,999)};
  }
  if(raw.board&&typeof raw.board==='object'&&!Array.isArray(raw.board))for(const k of Object.keys(raw.board)){
   const p=raw.board[k];if(!p)continue;s.board[k]={priority:['HIGH','NORMAL','LOW'].includes(p.priority)?p.priority:'NORMAL'};
  }
  if(raw.offers&&typeof raw.offers==='object'&&!Array.isArray(raw.offers))for(const k of Object.keys(raw.offers)){
   const o=raw.offers[k];if(!o||!Number.isFinite(Number(o.id)))continue;
   s.offers[k]={id:Number(o.id),type:'full',status:['pending','accepted','revoked','lost'].includes(o.status)?o.status:'pending',year:Number(o.year)||0,week:Number(o.week)||0,source:o.source==='staff'?'staff':'user',acceptedWeek:o.acceptedWeek==null?null:Number(o.acceptedWeek)||0,signed:!!o.signed};
  }
  if(raw.nil&&typeof raw.nil==='object'){
   s.nil.year=Number(raw.nil.year)||0;s.nil.total=clamp(raw.nil.total,0,100000000);s.nil.engaged=!!raw.nil.engaged;
   if(raw.nil.ledger&&typeof raw.nil.ledger==='object'&&!Array.isArray(raw.nil.ledger))for(const k of Object.keys(raw.nil.ledger)){
    const e=raw.nil.ledger[k];if(!e)continue;const amt=clamp(e.amount,0,100000000);if(!amt)continue;
    s.nil.ledger[k]={id:Number(e.id)||Number(k)||0,amount:amt,status:['active','released','signed'].includes(e.status)?e.status:'active',year:Number(e.year)||0,week:Number(e.week)||0};
   }
  }
  if(raw.scouts&&typeof raw.scouts==='object'&&!Array.isArray(raw.scouts))for(const k of Object.keys(raw.scouts)){
   const e=raw.scouts[k];if(!e)continue;const lvl=clamp(Math.round(e.level),0,3);if(lvl>=1)s.scouts[k]={level:lvl,spent:clamp(e.spent,0,50)};
  }
  if(raw.visits&&typeof raw.visits==='object'&&!Array.isArray(raw.visits))for(const k of Object.keys(raw.visits)){
   const e=raw.visits[k];if(!e)continue;
   s.visits[k]={id:Number(e.id)||Number(k)||0,week:Number(e.week)||0,year:Number(e.year)||0,status:['booked','completed','cancelled'].includes(e.status)?e.status:'booked',bookedWeek:Number(e.bookedWeek)||0,gain:Number(e.gain)||0,win:!!e.win,awarded:!!e.awarded,evented:!!e.evented};
  }
  if(Array.isArray(raw.events))s.events=raw.events.filter(e=>e&&typeof e==='object'&&typeof e.t==='string').slice(-MAX_EVENTS).map(e=>Object.assign({},e));
  if(Array.isArray(raw.decommits))s.decommits=raw.decommits.filter(e=>e&&typeof e==='object').slice(-MAX_DECOMMITS).map(e=>Object.assign({},e));
  if(Array.isArray(raw.history))s.history=raw.history.filter(e=>e&&typeof e==='object').slice(-MAX_HISTORY).map(e=>({
   year:Number(e.year)||0,calendarYear:Number(e.calendarYear)||0,score:Number(e.score)||0,rank:Number(e.rank)||0,classSize:Number(e.classSize)||0,stars:Number(e.stars)||0,blueChips:Number(e.blueChips)||0,transfers:Number(e.transfers)||0,
   signees:Array.isArray(e.signees)?e.signees.slice(0,30).map(x=>({id:Number(x.id)||0,name:String(x.name||''),pos:String(x.pos||''),stars:Number(x.stars)||0,kind:x.kind==='TRANSFER'?'TRANSFER':'HIGH SCHOOL',nil:Number(x.nil)||0,pipeline:String(x.pipeline||'')})):[]
  }));
  if(raw.knownCommits&&typeof raw.knownCommits==='object'&&!Array.isArray(raw.knownCommits))for(const k of Object.keys(raw.knownCommits))if(raw.knownCommits[k])s.knownCommits[k]=1;
  if(raw.ticks&&typeof raw.ticks==='object'&&!Array.isArray(raw.ticks))for(const k of Object.keys(raw.ticks))if(raw.ticks[k])s.ticks[k]=1;
  if(raw.lastAdvance&&typeof raw.lastAdvance==='object')s.lastAdvance=Object.assign({},raw.lastAdvance);
  if(raw.signing&&typeof raw.signing==='object')s.signing={year:Number(raw.signing.year)||0,calendarYear:Number(raw.signing.calendarYear)||0,score:Number(raw.signing.score)||0,rank:Number(raw.signing.rank)||0,classSize:Number(raw.signing.classSize)||0};
  trimTicks(s);
  return s;
 }
 if(root.RBC27?.saveFields?.add){
  try{root.RBC27.saveFields.add('recruitingV2',{fresh(){saved=null;},save(io){try{io.string(KEY,saved?JSON.stringify(saved):'');}catch(_){}},load(io){let raw=null;try{const text=io.string(KEY,'');if(text)raw=JSON.parse(text);}catch(_){raw=null;}saved=validState(raw);}});}catch(e){warn(e);}
 }

 function active(m){
  try{const r=R();if(!r||online())return false;m=m||master();if(!m)return false;if(typeof r.active==='function')return !!r.active(m);return !!poolFrom(r);}catch(_){return false;}
 }
 function rawOptions(c,m){
  let base={};try{base=R()?.options?.(m)||{};}catch(_){}
  try{return ORIG.options?Object.assign({},ORIG.options.call(c,base)):Object.assign({},base);}catch(_){return Object.assign({},base);}
 }
 function eraOptions(c,o,era){
  const out=Object.assign({},o||{});const lim=era?.officialVisitLimit||5;const current=Number(out.visitCap);
  out.visitCap=Number.isFinite(current)&&current>0?Math.min(current,lim):lim;
  return out;
 }
 function makeCtx(poolOverride){
  const m=master(),r=R(),c=C();if(!m||!r)return null;
  const p=poolOverride||poolFrom(r);if(!p||!Array.isArray(p.prospects))return null;
  if(typeof r.active==='function'){try{if(!r.active(m))return null;}catch(_){return null;}}
  const schools=(()=>{try{return r.schools?r.schools(m,p.stage==='season')||[]:[];}catch(_){return [];}})();
  const userUid=Number(p.user?.uid);
  const me=schools.find(s=>Number(s.uid)===userUid)||{uid:userUid,name:'YOUR PROGRAM',tla:'YOU',open:10,prestige:50,conference:0,state:''};
  const seed=Number(p.seed)||Number(m.gmlschedule_seed)||1;
  const year=Number(p.year)||Number(m.gmlyear)||1;
  const cal=calendarYear(m),era=eraRules(cal),options=eraOptions(c,rawOptions(c,m),era);
  const currentWeek=Number(m.gmlweek)||0;
  let homeGames=[];try{homeGames=r.homeGames?r.homeGames(m)||[]:[];}catch(_){}
  let available=0;try{available=r.available?Number(r.available(m))||0:Number(r.seasonHours?.(m)?.left)||0;}catch(_){}
  let userBudget=0;try{userBudget=Number(r.budget?.(m))||0;}catch(_){}
  const homeState=String(me.state||'').toUpperCase();
  return {m,r,c,p,schools,userUid,me,seed,year,cal,era,options,currentWeek,homeGames,available,userBudget,prestige:Number(me.prestige)||50,homeState,homeRegion:homeState?(REGION_OF[homeState]||'INTERNATIONAL'):'MIDWEST',weekly:0};
 }
 function context(){try{if(!active())return null;return makeCtx();}catch(e){warn(e);return null;}}
 function findProspect(c,id){const n=Number(id);return (c.p.prospects||[]).find(p=>Number(p.id)===n)||null;}
 function schoolName(c,uid){const s=(c.schools||[]).find(x=>Number(x.uid)===Number(uid));return s?String(s.name||s.tla||('SCHOOL '+uid)):('SCHOOL #'+uid);}
 function shortSchool(c,uid){const s=(c.schools||[]).find(x=>Number(x.uid)===Number(uid));return s?String(s.tla||s.name||('#'+uid)):('#'+uid);}
 function nilTotalFor(c){return Math.round(clamp(350000+c.prestige*12000+(Number(c.userBudget)||0)*800,500000,5000000)/10000)*10000;}
 function nilExpected(p){
  const stars=Math.round(clamp(Number(p.stars)||0,1,5));
  const base=[0,35000,45000,80000,160000,260000][stars];
  return Math.round(base*(p.kind==='T'?1.2:1)/5000)*5000;
 }
 function freshPipelines(s,home){
  if(!s.pipelines)return;
  if(home&&!s.pipelines[home])s.pipelines[home]={points:24,commits:0,signings:0,visits:0};
 }
 function releaseNilEntry(s,id,status){
  const k=String(id),e=s.nil?.ledger?.[k];if(!e)return 0;if(e.status==='released')return 0;
  e.status=status==='signed'?'signed':'released';return e.amount;
 }
 function fundedNil(s,id){const e=s.nil?.ledger?.[String(id)];return e&&e.status==='active'?Number(e.amount)||0:0;}
 function nilUsed(s){let n=0;const l=s.nil?.ledger||{};for(const k of Object.keys(l)){const e=l[k];if(e&&(e.status==='active'||e.status==='signed'))n+=Number(e.amount)||0;}return n;}
 function addEvent(c,t,data){if(!saved)return;saved.events.push(Object.assign({t,year:c?.year||0,week:c?.currentWeek||0,cal:c?.cal||0},data||{}));trimLen(saved.events,MAX_EVENTS);}
 function awardPipeline(c,p,why,s){
  s=s||saved;if(!s||!s.pipelines)return null;
  const region=regionOf(p.st);let rec=s.pipelines[region];if(!rec)rec=s.pipelines[region]={points:0,commits:0,signings:0,visits:0};
  let add=0;
  if(why==='commit'){add=6+(Number(p.stars)>=4?4:0);rec.commits++;}
  else if(why==='sign'){add=4+(Number(p.stars)>=4?4:0);rec.signings++;}
  else if(why==='visit'){add=3;rec.visits++;}
  if(!add)return null;
  const before=tierOf(rec.points);rec.points=Math.min(160,rec.points+add);
  return {region,add,from:before,to:tierOf(rec.points)};
 }
 function pruneMap(map,ids){if(!map||typeof map!=='object')return;for(const k of Object.keys(map))if(!ids.has(Number(k)))delete map[k];}
 function userCommitCount(c){let n=0;(c.p.prospects||[]).forEach(p=>{if(Number(p.to)===c.userUid&&(p.status===1||p.status===2))n++;});return n;}
 function scholarshipsLeft(c){return Math.max(0,(Number(c.me.open)||0)-userCommitCount(c));}
 function bestRival(c,p){let m=0;(p.suitors||[]).forEach(s=>{if(Number(s[0])===c.userUid)return;const v=Number(s[1])||0;if(v>m)m=v;});return m;}
 function interestOfSchool(c,p,uid){if(Number(uid)===c.userUid)return Number(p.user)||0;const s=(p.suitors||[]).find(x=>Number(x[0])===Number(uid));return s?Number(s[1])||0:0;}
 function isOut(c,p,uid){
  uid=uid==null?c.userUid:uid;
  try{if(c.c&&typeof c.c.isOut==='function')return !!c.c.isOut(p,uid);}catch(_){}
  return Array.isArray(p.out)&&p.out.some(o=>Array.isArray(o)&&Number(o[0])===Number(uid));
 }
 function annualReset(s,c){
  s.year=c.year;s.calendarYear=c.cal;s.board={};s.offers={};s.scouts={};s.visits={};s.knownCommits={};s.ticks={};s.lastAdvance=null;s.signing=null;s.freshFlag=true;
  s.nil={year:c.year,total:c.era.nil?nilTotalFor(c):0,ledger:{},engaged:false};
 }
 function reconcileCommits(c,s){
  const uid=c.userUid,fresh=!!s.freshFlag;
  (c.p.prospects||[]).forEach(p=>{
   const key=String(p.id),isUser=Number(p.to)===uid&&(p.status===1||p.status===2);
   if(isUser){
    const wasKnown=!!s.knownCommits[key];let offer=s.offers[key];
    if(!offer||offer.status!=='accepted'){
     if(offer&&offer.status==='pending'){
      offer.status='accepted';offer.acceptedWeek=offer.acceptedWeek==null?c.currentWeek:offer.acceptedWeek;offer.id=p.id;
      if(!fresh){addEvent(c,'commit',{id:p.id,to:uid,source:'offer',reason:'COMMITTED'});awardPipeline(c,p,'commit',s);}
     }else{
      offer=s.offers[key]={id:p.id,type:'full',status:'accepted',year:c.year,week:c.currentWeek,source:'staff',acceptedWeek:c.currentWeek,signed:p.status===2};
      if(!fresh){addEvent(c,'commit',{id:p.id,to:uid,source:'staff',reason:'COMMITTED'});awardPipeline(c,p,'commit',s);}
     }
     s.knownCommits[key]=1;
    }else if(!wasKnown){s.knownCommits[key]=1;if(!fresh)awardPipeline(c,p,'commit',s);}
   }else if(s.knownCommits[key]){
    delete s.knownCommits[key];
    const offer=s.offers[key];if(offer&&offer.status==='accepted')offer.status='lost';
    releaseNilEntry(s,p.id,'released');
    if(!fresh){
     const to=Number.isFinite(Number(p.to))&&Number(p.to)>=0?Number(p.to):null;
     s.decommits.push({id:p.id,from:uid,to,reason:'FLIPPED',year:c.year,week:c.currentWeek,cal:c.cal});trimLen(s.decommits,MAX_DECOMMITS);
     addEvent(c,'decommit',{id:p.id,from:uid,to,reason:'FLIPPED'});
    }
   }
  });
 }
 function reconcileVisits(c,s){
  const fresh=!!s.freshFlag,uid=c.userUid;
  (c.p.user?.visits||[]).forEach(id=>{
   const key=String(Number(id)),p=findProspect(c,id);if(!p)return;
   if(p.visit)return;
   let wk=0;try{wk=Number(c.p.user?.visitWk?.[id]??c.p.user?.visitWk?.[key])||0;}catch(_){}
   if(!s.visits[key]||s.visits[key].status==='cancelled')s.visits[key]={id:p.id,week:wk,year:c.year,status:'booked',bookedWeek:c.currentWeek,gain:0,win:false,awarded:false,evented:false};
   else if(s.visits[key].status==='booked'&&wk)s.visits[key].week=wk;
  });
  Object.keys(s.visits).forEach(key=>{
   const rec=s.visits[key],p=findProspect(c,rec.id);if(!p){delete s.visits[key];return;}
   const inPool=(c.p.user?.visits||[]).map(Number).includes(Number(p.id));
   if(p.visit&&rec.status==='booked'){
    rec.status='completed';rec.week=Number(p.visit)||rec.week||0;
    if(!rec.awarded){if(!fresh&&!(Number(p.to)===uid&&p.status>=1))awardPipeline(c,p,'visit',s);rec.awarded=true;}
   }else if(rec.status==='booked'&&!inPool&&!p.visit){rec.status='cancelled';}
  });
 }
 function sync(c){
  if(!c)return null;const p=c.p;if(!p||!Array.isArray(p.prospects))return null;
  const home=homeRegionOf(c);
  let fresh=false;
  if(!saved||saved.seed!==c.seed){saved=blank(c.seed,c.userUid,home);saved.year=c.year;saved.calendarYear=c.cal;saved.freshFlag=true;fresh=true;}
  let s=saved;s.freshFlag=false;
  if(fresh){s.freshFlag=true;}
  if(s.school!==c.userUid){
   const old=s.school;
   if(old){for(const k of Object.keys(s.pipelines)){const rec=s.pipelines[k];rec.points=Math.floor((Number(rec.points)||0)*0.5);rec.commits=0;rec.signings=0;rec.visits=0;}}
   s.school=c.userUid;s.board={};s.offers={};s.scouts={};s.visits={};s.knownCommits={};s.ticks={};s.nil={year:0,total:0,ledger:{},engaged:false};s.freshFlag=true;
  }
  const reset=s.year!==c.year||s.calendarYear!==c.cal;
  if(reset)annualReset(s,c);
  fresh=!!s.freshFlag;
  freshPipelines(s,home);s.homeRegion=home;
  const ids=new Set((p.prospects||[]).map(x=>Number(x.id)));
  pruneMap(s.board,ids);pruneMap(s.offers,ids);pruneMap(s.scouts,ids);pruneMap(s.visits,ids);pruneMap(s.nil.ledger,ids);pruneMap(s.knownCommits,ids);
  if(c.era.nil){
   if(!s.nil||s.nil.year!==c.year||!s.nil.total){const hadLedger=s.nil?.ledger||{};s.nil={year:c.year,total:nilTotalFor(c),ledger:hadLedger,engaged:false};}
  }else{s.nil={year:c.year,total:0,ledger:{},engaged:false};}
  (p.prospects||[]).forEach(pr=>{
   const key=String(pr.id);
   if((Number(pr.scout)||0)>=2&&s.scouts[key]&&s.scouts[key].level<3)s.scouts[key].level=3;
   if(!s.visits[key]&&pr.visit&&(c.p.user?.visits||[]).map(Number).includes(Number(pr.id))){s.visits[key]={id:pr.id,week:Number(pr.visit),year:c.year,status:'completed',bookedWeek:c.currentWeek,gain:0,win:false,awarded:false,evented:false};}
  });
  reconcileCommits(c,s);
  reconcileVisits(c,s);
  s.freshFlag=false;
  return s;
 }
 function scoutLevel(c,p,s){const key=String(p.id),rec=s.scouts[key];const nat=(Number(p.scout)||0)>=2?3:(Number(p.scout)||0)>=1?1:0;return Math.max(nat,rec?Number(rec.level)||0:0);}
 function ratingOf(p){
  const bars=[0,1,2,3].map(i=>clamp(p.bars?.[i],0,10)),pots=[0,1,2,3].map(i=>clamp(p.pots?.[i]??bars[i],0,10)),dev=clamp(p.dev,0,3);
  const avg=a=>a.reduce((x,y)=>x+y,0)/4;
  const grade=Math.round(clamp(avg(bars)*5+avg(pots)*4+dev*3,0,100));
  const trueStars=grade>=75?5:grade>=62?4:grade>=50?3:grade>=38?2:1;
  return {bars,pots,dev,grade,trueStars};
 }
 function scoutInfo(c,p,s,lvl){
  lvl=lvl==null?scoutLevel(c,p,s):lvl;
  const r=ratingOf(p),accuracy=ACCURACY[lvl];
  let potential=null,starsRange=null,trueStars=null,gem='',grade=null;
  if(lvl>=3){potential=r.pots.map(v=>[v,v]);trueStars=r.trueStars;starsRange=[trueStars,trueStars];gem=String(p.gem||'');grade=r.grade;}
  else if(lvl===2){potential=r.pots.map((v,i)=>{const lo=Math.max(r.bars[i],v-1);const hi=Math.min(10,lo+2);return [lo,Math.max(hi,v)];});starsRange=[Math.max(1,r.trueStars-1),Math.min(5,r.trueStars+1)];grade=Math.round(r.grade/5)*5;}
  else if(lvl===1){potential=r.pots.map((v,i)=>{const lo=Math.max(r.bars[i],v-2);const hi=Math.min(10,lo+4);return [lo,Math.max(hi,v)];});starsRange=[Math.max(1,r.trueStars-2),Math.min(5,r.trueStars+2)];grade=Math.round(r.grade/10)*10;}
  return {level:lvl,accuracy,label:SCOUT_LABEL[lvl],potential,starsRange,trueStars,gem,grade,native:Number(p.scout)||0};
 }
 function pipelineInfo(c,p,s){const region=regionOf(p.st),rec=s.pipelines[region]||{points:0,commits:0,signings:0,visits:0};const t=tierOf(rec.points);const home=region===c.homeRegion;return {region,tier:t,points:rec.points,nextAt:nextTier(rec.points),isHome:home,weeklyBonus:round1(t*0.4+(home?0.2:0))};}
 function commitBar(p){return p.kind==='T'?{at:58,lead:5}:{at:68,lead:7};}
 function acceptCheck(c,p){
  if(p.status!==0)return {ok:false,reason:'NOT OPEN'};
  if(Number(p.from)===c.userUid)return {ok:false,reason:'OWN PLAYER'};
  if(isOut(c,p))return {ok:false,reason:'PROSPECT CUT YOUR SCHOOL'};
  if(scholarshipsLeft(c)<=0)return {ok:false,reason:'NO SCHOLARSHIPS LEFT'};
  const bar=commitBar(p),interest=Number(p.user)||0,rival=bestRival(c,p);
  return {ok:interest>=bar.at&&interest-rival>=bar.lead,interest,rival,at:bar.at,lead:bar.lead};
 }
 function commitmentStability(c,p,s){
  let score=44;const key=String(p.id),offer=s.offers[key];
  if(offer&&offer.status==='accepted')score+=18;
  if(c.era.nil&&offer&&offer.source==='user'&&offer.status==='accepted'){
   const exp=nilExpected(p),funded=fundedNil(s,p.id),ratio=clamp(funded/Math.max(1,exp),0,1.5);
   score+=-22+Math.min(36,ratio*30);
  }else if(c.era.nil){
   const exp=nilExpected(p),funded=fundedNil(s,p.id),ratio=clamp(funded/Math.max(1,exp),0,1.5);
   score+=ratio>0?Math.min(24,ratio*24):4;
  }else score+=4;
  const tier=tierOf(s.pipelines[regionOf(p.st)]?.points);score+=tier*2;
  if(p.visit)score+=5;
  if(s.board[key]?.priority==='HIGH')score+=2;
  const lead=(Number(p.user)||0)-bestRival(c,p);score+=clamp(lead*0.4,-8,8);
  if(p.kind==='T')score+=2;
  return Math.round(clamp(score,5,98));
 }
 function freeFromSchool(c,p,old,reason,s){
  s=s||saved;const key=String(p.id),uid=c.userUid,oldUid=Number(old);
  p.status=0;p.to=-1;delete p.ready;delete p.leadWeeks;delete p.offerResult;
  if(oldUid===uid){
   p.user=round1(clamp((Number(p.user)||0)-8,0,100));delete s.knownCommits[key];releaseNilEntry(s,p.id,'released');
   const o=s.offers[key];if(o&&o.status==='accepted')o.status='pending';
  }else{
   const su=(p.suitors||[]).find(x=>Number(x[0])===oldUid);if(su)su[1]=round1(clamp((Number(su[1])||0)-8,0,100));
  }
  s.decommits.push({id:p.id,from:oldUid,to:null,reason:reason||'DECOMMITTED',year:c.year,week:c.currentWeek,cal:c.cal});trimLen(s.decommits,MAX_DECOMMITS);
  addEvent(c,'decommit',{id:p.id,from:oldUid,reason:reason||'DECOMMITTED'});
 }
 function commitProspect(id){
  const c=context();if(!c)return fail('NO RECRUITING');
  if(classClosed(c))return fail('SIGNING DAY IS COMPLETE');
  const s=sync(c),p=findProspect(c,id);if(!p)return fail('PROSPECT NOT FOUND');
  if(p.status===2)return fail('PROSPECT ALREADY SIGNED');
  const offer=s.offers[String(p.id)];
  if(!offer||offer.status==='revoked'||(offer.status!=='pending'&&offer.status!=='accepted'))return fail('OFFER A SCHOLARSHIP FIRST');
  if(p.status===1&&Number(p.to)===c.userUid)return {ok:true,already:true};
  if(p.status===0){const chk=acceptCheck(c,p);if(!chk.ok)return fail('PROSPECT IS NOT READY TO COMMIT',chk);}
  else if(p.status===1){const chk=flipCheck(c,p,s);if(!chk.ok)return fail('RIVAL COMMITMENT IS NOT READY TO FLIP',chk);}
  else return fail('PROSPECT IS NOT OPEN');
  return commitToUser(c,p,'COACH CLOSED');
 }
 function commitToUser(c,p,reason){
  const s=saved,key=String(p.id);
  if(Number(p.to)===c.userUid&&p.status===1)return {ok:true,committed:true,already:true,offer:s.offers[key]||null};
  if(scholarshipsLeft(c)<=0)return {ok:false,reason:'NO SCHOLARSHIPS LEFT'};
  const wasTo=Number.isFinite(Number(p.to))&&Number(p.to)>=0?Number(p.to):-1;
  if(p.status===1&&wasTo!==c.userUid&&wasTo>=0)freeFromSchool(c,p,wasTo,'FLIPPED TO '+shortSchool(c,c.userUid),s);
  let offer=s.offers[key];
  if(!offer)offer=s.offers[key]={id:p.id,type:'full',status:'pending',year:c.year,week:c.currentWeek,source:'user'};
  p.status=1;p.to=c.userUid;delete p.ready;delete p.leadWeeks;delete p.offerResult;
  offer.id=p.id;offer.status='accepted';offer.acceptedWeek=c.currentWeek;
  s.knownCommits[key]=1;
  const pip=awardPipeline(c,p,'commit',s);
  addEvent(c,'commit',{id:p.id,to:c.userUid,from:wasTo>=0&&wasTo!==c.userUid?wasTo:null,reason:reason||'COMMITTED',pipeline:pip?pip.add:0});
  return {ok:true,committed:true,offer};
 }
 function applyWeeklyIncentives(c,keyLabel){
  const s=saved;if(!s||!c||!c.p)return 0;
  if(s.ticks['bonus:'+keyLabel])return 0;
  let touched=0;
  (c.p.prospects||[]).forEach(p=>{
   if(p.status>=2||Number(p.from)===c.userUid)return;
   if(Number(p.to)===c.userUid&&p.status===1)return;
   const key=String(p.id),offer=s.offers[key],nil=s.nil.ledger[key];
   const offered=offer&&(offer.status==='pending'||offer.status==='accepted');
   if(!p.board&&!offered)return;
   const tier=tierOf(s.pipelines[regionOf(p.st)]?.points);
   let add=tier*0.4;
   if(offered&&offer.status==='pending')add+=0.6;
   if(s.board[key]?.priority==='HIGH')add+=0.3;
   if(c.era.nil&&nil&&nil.status==='active')add+=Math.min(1.2,(Number(nil.amount)||0)/300000);
   if(p.kind==='T')add*=0.6;
   if(add>0){p.user=round1(clamp((Number(p.user)||0)+add,0,100));touched++;}
  });
  s.ticks['bonus:'+keyLabel]=1;trimTicks(s);
  return touched;
 }
 function evaluateOffers(c,s){
  const uid=c.userUid;
  (c.p.prospects||[]).slice().forEach(p=>{
   const key=String(p.id),offer=s.offers[key];if(!offer||offer.status!=='pending')return;
   if(Number(p.from)===uid)return;
   if(p.status===0){
    if(isOut(c,p))return;
    const chk=acceptCheck(c,p);if(chk.ok)commitToUser(c,p,'OFFER ACCEPTED');
   }else if(p.status===1&&Number(p.to)!==uid){
    if(flipCheck(c,p,s).ok)commitToUser(c,p,'FLIPPED FROM '+shortSchool(c,Number(p.to)));
   }
  });
 }
 function processDecommits(c,s){
  const uid=c.userUid;
  (c.p.prospects||[]).slice().forEach(p=>{
   if(p.status!==1||Number(p.to)!==uid)return;
   const key=String(p.id),offer=s.offers[key];if(!offer||offer.status!=='accepted')return;
   const stab=commitmentStability(c,p,s);let chance=0;
   if(stab<40)chance=1;else if(stab<52)chance=(52-stab)/70+0.04;
   if(!chance)return;
   const roll=rng01(c.seed,'decommit:'+c.year+':'+c.currentWeek+':'+key);
   if(roll<chance){
    freeFromSchool(c,p,uid,'LOW COMMITMENT STABILITY',s);
    offer.status='revoked';p.user=round1(clamp((Number(p.user)||0)-4,0,100));
    addEvent(c,'stability_decommit',{id:p.id,stability:stab,chance:round1(chance*100)});
   }
  });
 }
 function flushVisitEvents(c,s){
  Object.keys(s.visits).forEach(key=>{
   const rec=s.visits[key],p=findProspect(c,rec.id);if(!p||!rec)return;
   if(rec.status==='completed'&&!rec.evented){
    rec.evented=true;addEvent(c,'visit',{id:p.id,week:Number(p.visit)||rec.week||0,gain:Number(rec.gain)||0,win:!!rec.win});
   }
  });
 }

 function afterAdvance(c,name,result,keyLabel,meta){
  if(!c||!saved)return;const s=saved;
  if(s.ticks['done:'+keyLabel])return;
  if(name==='signingDay'){finalizeSigning(c,result,keyLabel);return;}
  sync(c);
  if(result&&Array.isArray(result.visits)){
   result.visits.forEach(v=>{
    const key=String(Number(v.id)),p=findProspect(c,v.id);if(!p)return;
    let rec=s.visits[key];
    if(!rec){rec=s.visits[key]={id:p.id,week:Number(p.visit)||Number(meta&&meta.week)||0,year:c.year,status:'completed',bookedWeek:c.currentWeek,gain:0,win:false,awarded:false,evented:false};}
    if(rec.status==='booked'){
     rec.status='completed';rec.week=Number(p.visit)||Number(meta&&meta.week)||rec.week||0;
     if(!rec.awarded){awardPipeline(c,p,'visit',s);rec.awarded=true;}
    }
    rec.gain=Number(v.gain)||0;rec.win=!!v.win;
   });
  }
  evaluateOffers(c,s);
  processDecommits(c,s);
  sync(c);
  flushVisitEvents(c,s);
  s.lastAdvance={kind:name,key:keyLabel,year:c.year,week:c.currentWeek,commits:(result&&result.commits?result.commits.length:0),flips:(result&&result.flips?result.flips.length:0),visits:(result&&result.visits?result.visits.length:0),spent:Number(result&&result.spent)||0};
  s.ticks['done:'+keyLabel]=1;trimTicks(s);
 }
 function finalizeSigning(c,result,keyLabel){
  if(!c||!saved)return null;const s=saved,uid=c.userUid,seasonKey='signing:'+c.year;
  if(s.ticks[seasonKey])return s.signing||(s.history.length?s.history[s.history.length-1]:null);
  sync(c);
  const mine=(c.p.prospects||[]).filter(p=>p.status===2&&Number(p.to)===uid);
  mine.forEach(p=>{
   const key=String(p.id);let offer=s.offers[key];
   if(!offer)offer=s.offers[key]={id:p.id,type:'full',status:'accepted',year:c.year,week:c.currentWeek,source:'staff',acceptedWeek:c.currentWeek,signed:true};
   offer.id=p.id;offer.status='accepted';offer.signed=true;
   const ne=s.nil.ledger[key];if(ne&&(ne.status==='active'||ne.status==='signed'))ne.status='signed';
   const pip=awardPipeline(c,p,'sign',s);
   addEvent(c,'sign',{id:p.id,stars:Number(p.stars)||0,kind:p.kind==='T'?'TRANSFER':'HIGH SCHOOL',pipeline:pip?pip.add:0});
  });
  const classes=result&&result.classes&&typeof result.classes==='object'?result.classes:null;
  const all={};
  if(classes){Object.keys(classes).forEach(u=>{(classes[u]||[]).forEach(p=>{(all[Number(u)]=all[Number(u)]||[]).push(p);});});}
  else{(c.p.prospects||[]).forEach(p=>{if(p.status===2)(all[Number(p.to)]=all[Number(p.to)]||[]).push(p);});}
  const scoreFn=c.c&&typeof c.c.classScore==='function'?c.c.classScore:list=>Math.round((list||[]).reduce((n,x)=>n+(Number(x.stars)||0),0)*10);
  const scoreFor=list=>{try{const v=Number(scoreFn(list));return Number.isFinite(v)?v:0;}catch(_){return 0;}};
  const ranked=Object.keys(all).map(u=>({uid:Number(u),score:scoreFor(all[u])})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.uid-b.uid);
  const rank=ranked.findIndex(x=>x.uid===uid)+1;
  const classScore=scoreFor(mine);
  const hist={year:c.year,calendarYear:c.cal,score:classScore,rank:mine.length?rank:0,classSize:mine.length,stars:mine.reduce((n,p)=>n+(Number(p.stars)||0),0),blueChips:mine.filter(p=>Number(p.stars)>=4).length,transfers:mine.filter(p=>p.kind==='T').length,signees:mine.map(p=>({id:Number(p.id),name:String(p.name||('PROSPECT '+p.id)),pos:String(p.pos||''),stars:Number(p.stars)||0,kind:p.kind==='T'?'TRANSFER':'HIGH SCHOOL',nil:Number(s.nil.ledger[String(p.id)]?.amount)||0,pipeline:regionOf(p.st)}))};
  if(s.history.length&&s.history[s.history.length-1].year===c.year)s.history[s.history.length-1]=hist;else s.history.push(hist);
  trimLen(s.history,MAX_HISTORY);
  s.signing={year:c.year,calendarYear:c.cal,score:classScore,rank:hist.rank,classSize:mine.length};
  addEvent(c,'signing_day',{classSize:mine.length,score:classScore,rank:hist.rank});
  s.ticks[seasonKey]=1;s.ticks['done:'+keyLabel]=1;trimTicks(s);
  return hist;
 }

 /* ---- Actions ------------------------------------------------------------ */
 function fail(reason,extra){return Object.assign({ok:false,reason},extra||{});}
 function classClosed(c){return !!(c&&c.p&&c.p.stage==='signed');}
 function sharedOfferDay(c){try{const o=c&&c.r&&typeof c.r.options==='function'?c.r.options(c.m):null;return !!(o&&o.recruitingOffers);}catch(_){return false;}}
 function flipCheck(c,p,s){
  const key=String(p.id),offer=s.offers[key];if(!offer||(offer.status!=='pending'&&offer.status!=='accepted'))return {ok:false,reason:'OFFER A SCHOLARSHIP FIRST'};
  if(scholarshipsLeft(c)<=0)return {ok:false,reason:'NO SCHOLARSHIPS LEFT'};
  const rival=interestOfSchool(c,p,Number(p.to))||bestRival(c,p);
  const interest=Number(p.user)||0,edge=interest-rival;
  const tier=tierOf(s.pipelines[regionOf(p.st)]?.points),nil=s.nil.ledger[key];
  const strong=interest>=(p.kind==='T'?56:62)&&edge>=4&&(offer.source==='user'||(nil&&nil.status==='active')||p.visit||tier>=3||s.board[key]?.priority==='HIGH');
  return {ok:strong,reason:strong?'':'RIVAL COMMITMENT IS NOT READY TO FLIP',interest,rival,edge};
 }
 function setBoard(id,on,priority){
  const c=context();if(!c)return fail('NO RECRUITING');
  if(classClosed(c))return fail('SIGNING DAY IS COMPLETE');
  const s=sync(c),p=findProspect(c,id);if(!p)return fail('PROSPECT NOT FOUND');
  const key=String(p.id);on=on!==false;
  if(on){
   const max=Number(c.options.boardMax)||35;
   if(!p.board&&(c.p.prospects||[]).filter(x=>x.board).length>=max)return fail('YOUR BOARD IS FULL');
   p.board=1;s.board[key]={priority:['HIGH','NORMAL','LOW'].includes(priority)?priority:(s.board[key]?.priority||'NORMAL')};
  }else{p.board=0;delete s.board[key];}
  return {ok:true,board:!!p.board,priority:s.board[key]?.priority||null};
 }
 function setPriority(id,priority){
  const c=context();if(!c)return fail('NO RECRUITING');
  if(classClosed(c))return fail('SIGNING DAY IS COMPLETE');
  const s=sync(c),p=findProspect(c,id);if(!p)return fail('PROSPECT NOT FOUND');
  const level=String(priority||'').toUpperCase();if(!['HIGH','NORMAL','LOW'].includes(level))return fail('INVALID PRIORITY');
  p.board=1;s.board[String(p.id)]={priority:level};return {ok:true,priority:level};
 }
 function offerScholarship(id){
  const c=context();if(!c)return fail('NO RECRUITING');
  if(classClosed(c))return fail('SIGNING DAY IS COMPLETE');
  const s=sync(c),p=findProspect(c,id);if(!p)return fail('PROSPECT NOT FOUND');
  const key=String(p.id);
  if(p.kind==='T'&&!c.era.portal)return fail('TRANSFER PORTAL IS OFF BEFORE 2018');
  if(Number(p.from)===c.userUid)return fail('CANNOT RECRUIT YOUR OWN PLAYER');
  if(p.status===2)return fail('PROSPECT ALREADY SIGNED');
  const existing=s.offers[key];
  if(existing&&(existing.status==='pending'||existing.status==='accepted'))return {ok:true,already:true,committed:p.status===1&&Number(p.to)===c.userUid,offer:existing};
  if(scholarshipsLeft(c)<=0)return fail('NO SCHOLARSHIPS LEFT');
  if(isOut(c,p))return fail('PROSPECT CUT YOUR SCHOOL');
  p.board=1;s.board[key]={priority:'HIGH'};
  const offer={id:p.id,type:'full',status:'pending',year:c.year,week:c.currentWeek,source:'user',acceptedWeek:null,signed:false};
  s.offers[key]=offer;
  const pip=pipelineInfo(c,p,s);
  const boost=round1(5+(Number(p.stars)||0)*0.9+pip.tier*0.4);
  p.user=round1(clamp((Number(p.user)||0)+boost,0,100));
  addEvent(c,'offer',{id:p.id,boost});
  if(p.status===0){
   const chk=acceptCheck(c,p);
   if(chk.ok){commitToUser(c,p,'OFFER ACCEPTED');return {ok:true,committed:true,offer:s.offers[key],boost};}
  }
  return {ok:true,committed:false,offer,boost,interest:Number(p.user)||0};
 }
 function revokeOffer(id){
  const c=context();if(!c)return fail('NO RECRUITING');
  if(classClosed(c))return fail('SIGNING DAY IS COMPLETE');
  const s=sync(c),p=findProspect(c,id);if(!p)return fail('PROSPECT NOT FOUND');
  const key=String(p.id),offer=s.offers[key];
  if(!offer||(offer.status!=='pending'&&offer.status!=='accepted'))return fail('NO ACTIVE OFFER');
  if(p.status===2)return fail('PROSPECT ALREADY SIGNED');
  let decommitted=false;
  if(p.status===1&&Number(p.to)===c.userUid){freeFromSchool(c,p,c.userUid,'OFFER PULLED',s);offer.status='revoked';decommitted=true;}
  else if(p.status===1){offer.status='revoked';p.user=round1(clamp((Number(p.user)||0)-3,0,100));}
  else{offer.status='revoked';p.user=round1(clamp((Number(p.user)||0)-3,0,100));}
  releaseNilEntry(s,p.id,'released');
  addEvent(c,'offer_revoked',{id:p.id,decommitted});
  return {ok:true,decommitted,offer};
 }
 function decommitProspect(id,reason){
  const c=context();if(!c)return fail('NO RECRUITING');
  if(classClosed(c))return fail('SIGNING DAY IS COMPLETE');
  const s=sync(c),p=findProspect(c,id);if(!p)return fail('PROSPECT NOT FOUND');
  if(p.status===2)return fail('PROSPECT ALREADY SIGNED');
  if(p.status!==1)return fail('PROSPECT IS NOT COMMITTED');
  const key=String(p.id),old=Number(p.to);
  freeFromSchool(c,p,old,reason||'COACH RELEASE',s);
  if(old===c.userUid){const o=s.offers[key];if(o)o.status='revoked';}
  addEvent(c,'release',{id:p.id,from:old,reason:reason||'COACH RELEASE'});
  return {ok:true,from:old,id:p.id};
 }
 function nilBudget(){
  const c=context();if(!c)return null;const s=sync(c),used=nilUsed(s),journal=Object.keys(s.nil.ledger).map(k=>{const e=s.nil.ledger[k],p=findProspect(c,e.id);return {id:e.id,key:k,name:p?String(p.name||''):'PROSPECT '+e.id,pos:p?String(p.pos||''):'',amount:e.amount,status:e.status,year:e.year,week:e.week};}).sort((a,b)=>b.amount-a.amount);
  return {allowed:c.era.nil,year:c.year,calendarYear:c.cal,total:s.nil.total,used,available:Math.max(0,s.nil.total-used),engaged:s.nil.engaged,ledger:journal,steps:NIL_STEPS.slice(),era:c.era};
 }
 function nilOffer(id,amount){
  const c=context();if(!c)return fail('NO RECRUITING');
  if(classClosed(c))return fail('SIGNING DAY IS COMPLETE');
  if(!c.era.nil)return fail('NIL OFFERS ARE OFF BEFORE 2021');
  const s=sync(c),p=findProspect(c,id);if(!p)return fail('PROSPECT NOT FOUND');
  if(Number(p.from)===c.userUid)return fail('CANNOT RECRUIT YOUR OWN PLAYER');
  if(p.status===2)return fail('PROSPECT ALREADY SIGNED');
  const raw=Number(amount);if(!Number.isFinite(raw)||raw<0)return fail('INVALID NIL AMOUNT');
  if(raw>0&&raw<10000)return fail('MINIMUM NIL OFFER IS $10,000');
  const amt=Math.round(raw/10000)*10000,key=String(p.id),prev=s.nil.ledger[key];
  const prevActive=prev&&(prev.status==='active'||prev.status==='signed')?Number(prev.amount)||0:0;
  const usedOther=nilUsed(s)-prevActive;
  const maxHere=Math.max(0,s.nil.total-usedOther);
  if(amt>maxHere)return fail('NIL BUDGET ONLY HAS $'+maxHere.toLocaleString('en-US')+' AVAILABLE',{available:maxHere});
  if(amt<=0){
   if(prev&&prev.status!=='released'){prev.status='released';addEvent(c,'nil_withdrawn',{id:p.id,amount:prevActive});}
   return {ok:true,amount:0,available:Math.max(0,s.nil.total-nilUsed(s)),budget:nilBudget()};
  }
  if(amt<10000)return fail('MINIMUM NIL OFFER IS $10,000');
  s.nil.ledger[key]={id:p.id,amount:amt,status:'active',year:c.year,week:c.currentWeek};
  s.nil.engaged=true;p.board=1;if(!s.board[key])s.board[key]={priority:'HIGH'};
  const diff=amt-prevActive;
  if(diff>0){const boost=round1(Math.min(8,Math.max(1,diff/85000)));p.user=round1(clamp((Number(p.user)||0)+boost,0,100));}
  addEvent(c,'nil',{id:p.id,amount:amt,previous:prevActive});
  const offer=s.offers[key];
  if(p.status===0&&offer&&offer.status==='pending'&&acceptCheck(c,p).ok)commitToUser(c,p,'NIL OFFER ACCEPTED');
  return {ok:true,amount:amt,available:Math.max(0,s.nil.total-nilUsed(s)),budget:nilBudget()};
 }
 function withdrawNil(id){return nilOffer(id,0);}
 function scoutProspect(id){
  const c=context();if(!c)return fail('NO RECRUITING');
  if(classClosed(c))return fail('SIGNING DAY IS COMPLETE');
  const s=sync(c),p=findProspect(c,id);if(!p)return fail('PROSPECT NOT FOUND');
  if(Number(p.from)===c.userUid)return fail('CANNOT SCOUT YOUR OWN PLAYER');
  const key=String(p.id),lvl=scoutLevel(c,p,s);
  if(lvl>=3)return {ok:true,already:true,level:3,accuracy:100,report:scoutInfo(c,p,s,3)};
  const cost=c.p.stage==='season'?SCOUT_COST:0;
  if(cost>0&&c.available<cost)return fail('NOT ENOUGH RECRUITING HOURS',{cost,hours:c.available});
  if(cost>0)c.p.user.spent=(Number(c.p.user.spent)||0)+cost;
  const rec=s.scouts[key]||{level:lvl,spent:0};rec.level=Math.min(3,lvl+1);rec.spent=(Number(rec.spent)||0)+cost;s.scouts[key]=rec;
  if(rec.level===1)p.scout=Math.max(Number(p.scout)||0,1);
  else if(rec.level===2)p.scout=Math.max(Number(p.scout)||0,1);
  else if(rec.level>=3)p.scout=2;
  p.user=round1(clamp((Number(p.user)||0)+1,0,100));
  addEvent(c,'scout',{id:p.id,level:rec.level,cost,accuracy:ACCURACY[rec.level]});
  return {ok:true,level:rec.level,accuracy:ACCURACY[rec.level],cost,report:scoutInfo(c,p,s,rec.level)};
 }
 function scoutingReport(id){
  const c=context();if(!c)return null;const s=sync(c),p=findProspect(c,id);if(!p)return null;
  const info=scoutInfo(c,p,s),r=ratingOf(p);
  return Object.assign({id:p.id,name:String(p.name||''),expectedNil:nilExpected(p),publicStars:Number(p.stars)||0},info);
 }
 function bookVisit(id,week){
  const c=context();if(!c)return fail('NO RECRUITING');
  if(classClosed(c))return fail('SIGNING DAY IS COMPLETE');
  const s=sync(c),p=findProspect(c,id);if(!p)return fail('PROSPECT NOT FOUND');
  week=Number(week);
  if(p.kind==='T')return fail('TRANSFERS DO NOT TAKE OFFICIAL VISITS');
  if(Number(p.from)===c.userUid)return fail('CANNOT HOST YOUR OWN PLAYER');
  if(p.status===2)return fail('PROSPECT ALREADY SIGNED');
  if(p.visit)return fail(VISIT_ERRORS.VISITED);
  if(!Number.isFinite(week)||week<Math.max(c.currentWeek,Number(c.options.visitWeek)||5))return fail(VISIT_ERRORS.WEEK);
  const homes=(c.homeGames||[]).map(g=>Number(g.week));
  if(homes.length&&homes.indexOf(week)<0)return fail(VISIT_ERRORS.WEEK);
  const before=JSON.stringify({v:c.p.user?.visits||[],w:c.p.user?.visitWk||{}});
  let err='';
  if(c.c&&typeof c.c.book==='function'){
   try{err=c.c.book(c.p,p,week,c.currentWeek,c.options,homes)||'';}catch(e){warn(e);err='ERROR';}
   if(err&&err!=='')return fail(VISIT_ERRORS[err]||('VISIT UNAVAILABLE: '+err),{code:err});
  }else{
   c.p.user=c.p.user||{};const u=c.p.user;u.visits=Array.isArray(u.visits)?u.visits:[];u.visitWk=u.visitWk||{};
   if(isOut(c,p))return fail(VISIT_ERRORS.CUT);
   const taken=(p.visit?1:0)+(Array.isArray(p.cpuVisit)?p.cpuVisit.length:0);
   const limit=c.era.officialVisitLimit||5;
   if(taken>=limit)return fail(VISIT_ERRORS.CAP);
   const perWeek=Number(c.options.visitsPerWeek)||3;
   const count=u.visits.filter(x=>Number(x)!==Number(p.id)&&Number(u.visitWk[x])===week).length;
   if(count>=perWeek)return fail(VISIT_ERRORS.FULL);
   if(u.visits.map(Number).indexOf(Number(p.id))<0)u.visits.push(p.id);
   u.visitWk[p.id]=week;
  }
  p.board=1;if(!s.board[String(p.id)])s.board[String(p.id)]={priority:'HIGH'};
  s.visits[String(p.id)]={id:p.id,week,year:c.year,status:'booked',bookedWeek:c.currentWeek,gain:0,win:false,awarded:false,evented:false};
  addEvent(c,'visit_booked',{id:p.id,week});
  const home=(c.homeGames||[]).find(g=>Number(g.week)===week)||null;
  return {ok:true,week,home:home?{week:Number(home.week),opp:String(home.opp||''),oppName:String(home.oppName||'')}:null,changed:before!==JSON.stringify({v:c.p.user?.visits||[],w:c.p.user?.visitWk||{}})};
 }
 function cancelVisit(id){
  const c=context();if(!c)return fail('NO RECRUITING');
  if(classClosed(c))return fail('SIGNING DAY IS COMPLETE');
  const s=sync(c),p=findProspect(c,id);if(!p)return fail('PROSPECT NOT FOUND');
  const key=String(p.id),rec=s.visits[key];
  if(p.status===2)return fail('PROSPECT ALREADY SIGNED');
  if(p.visit)return fail('OFFICIAL VISIT ALREADY COMPLETED');
  if(c.c&&typeof c.c.book==='function'){try{c.c.book(c.p,p,0,c.currentWeek,c.options,(c.homeGames||[]).map(g=>Number(g.week)));}catch(e){warn(e);}}
  else{const u=c.p.user||{};if(Array.isArray(u.visits))u.visits=u.visits.filter(x=>Number(x)!==Number(p.id));if(u.visitWk)delete u.visitWk[p.id];}
  if(rec&&rec.status==='booked')rec.status='cancelled';
  addEvent(c,'visit_cancelled',{id:p.id});
  return {ok:true,id:p.id};
 }
 function runSigningDay(plan){
  const c=context();if(!c)return fail('NO RECRUITING');
  sync(c);
  if(c.p.stage==='signed')return fail('CLASS ALREADY SIGNED');
  if(c.p.stage==='season')return fail('SIGNING DAY OPENS IN THE OFFSEASON');
  if(/^portal/.test(String(c.p.stage||'')))return fail('FINISH THE TRANSFER PORTAL FIRST');
  if(c.p.stage!=='offerday'&&c.p.stage!=='round2')return fail('FINISH THE PORTAL AND OFFER ROUNDS FIRST');
  if(c.p.stage==='offerday'&&sharedOfferDay(c)&&!plan)return fail('MAKE OFFER DAY CHOICES IN THE NATIVE SCREEN');
  if(typeof c.r.signingDay==='function'){
   const pass=plan||(c.p.stage==='round2'?{ids:[]}:null);
   let res=null;try{res=pass?c.r.signingDay(c.m,pass):c.r.signingDay(c.m);}catch(e){warn(e);return fail('SIGNING DAY FAILED: '+(e&&e.message||e));}
   if(!res)return fail('SIGNING DAY NOT AVAILABLE');
   sync(c);
   return {ok:true,result:res,summary:signingSummary(c,saved)};
  }
  return fail('SIGNING DAY NOT AVAILABLE');
 }
 function signingSummary(c,s){
  s=s||saved;
  const commits=(c.p.prospects||[]).filter(p=>Number(p.to)===c.userUid&&p.status===1);
  const signed=(c.p.prospects||[]).filter(p=>Number(p.to)===c.userUid&&p.status===2);
  const latest=s&&s.history&&s.history.length?s.history[s.history.length-1]:null;
  const requiresNativeOffers=c.p.stage==='offerday'&&sharedOfferDay(c);
  const canRun=c.p.stage==='round2'||(c.p.stage==='offerday'&&!requiresNativeOffers);
  return {era:c.era,label:c.era.signingDayLabel,period:c.era.signingLabel,canRun,requiresNativeOffers,commits:commits.length+signed.length,unsigned:commits.length,signed:signed.length,availableSpots:scholarshipsLeft(c),latest,history:s&&s.history?s.history.slice():[]};
 }
 function visitBoard(){
  const c=context();if(!c)return null;const s=sync(c),upcoming=[],completed=[];
  (c.p.prospects||[]).forEach(p=>{
   const rec=s.visits[String(p.id)];if(!rec)return;
   const item={id:p.id,name:String(p.name||''),pos:String(p.pos||''),stars:Number(p.stars)||0,week:rec.week,status:rec.status,gain:rec.gain,win:rec.win};
   if(rec.status==='booked')upcoming.push(item);else if(rec.status==='completed')completed.push(item);
  });
  upcoming.sort((a,b)=>a.week-b.week);
  return {era:c.era,homeGames:(c.homeGames||[]).map(g=>({week:Number(g.week),opp:String(g.opp||''),oppName:String(g.oppName||'')})),booked:upcoming,completed,limit:c.options.visitCap||c.era.officialVisitLimit};
 }
 function signingEventText(e){
  const t=String(e&&e.t||'');
  const map={commit:'COMMITTED',decommit:'DECOMMITTED',offer:'SCHOLARSHIP OFFERED',offer_revoked:'OFFER REVOKED',nil:'NIL OFFER UPDATED',nil_withdrawn:'NIL OFFER WITHDRAWN',scout:'SCOUTING REPORT',visit_booked:'OFFICIAL VISIT BOOKED',visit_cancelled:'OFFICIAL VISIT CANCELLED',visit:'OFFICIAL VISIT COMPLETED',sign:'SIGNED',signing_day:'SIGNING DAY',release:'RELEASED',stability_decommit:'DECOMMITTED'};
  return map[t]||t.toUpperCase();
 }
 function decorate(c,s,p){
  if(!p)return null;const key=String(p.id),offer=s.offers[key]||null,nilRec=s.nil.ledger[key]||null,lvl=scoutLevel(c,p,s),si=scoutInfo(c,p,s,lvl);
  return {id:p.id,priority:s.board[key]?.priority||null,offer:offer?{type:offer.type,status:offer.status,source:offer.source,year:offer.year}:null,offerStatus:offer?String(offer.status).toUpperCase():'NONE',nil:nilRec&&nilRec.status!=='released'?{amount:nilRec.amount,status:nilRec.status}:null,nilAmount:nilRec&&nilRec.status!=='released'?nilRec.amount:0,scout:si,pipeline:pipelineInfo(c,p,s),stability:p.status===1&&Number(p.to)===c.userUid?commitmentStability(c,p,s):null,visit:s.visits[key]?{week:s.visits[key].week,status:s.visits[key].status,gain:s.visits[key].gain||0,win:!!s.visits[key].win}:null};
 }
 function view(){
  const c=context();if(!c)return null;const s=sync(c);
  const prospects={};
  (c.p.prospects||[]).forEach(p=>{prospects[String(p.id)]=decorate(c,s,p);});
  const pipelines=REGION_ORDER.map(region=>{
   const rec=s.pipelines[region]||{points:0,commits:0,signings:0,visits:0};const t=tierOf(rec.points),home=region===c.homeRegion;
   return {region,tier:t,points:rec.points,nextAt:nextTier(rec.points),commits:rec.commits,signings:rec.signings,visits:rec.visits,isHome:home,weeklyBonus:round1(t*0.4+(home?0.2:0))};
  });
  const used=nilUsed(s);
  const ledger=Object.keys(s.nil.ledger).map(k=>{const e=s.nil.ledger[k],p=findProspect(c,e.id);return {id:e.id,key:k,name:p?String(p.name||''):'PROSPECT '+e.id,pos:p?String(p.pos||''):'',amount:e.amount,status:e.status,year:e.year,week:e.week};}).sort((a,b)=>b.amount-a.amount);
  const events=s.events.slice(-10).reverse().map(e=>{const p=findProspect(c,e.id);return Object.assign({},e,{name:p?String(p.name||('PROSPECT '+e.id)):('PROSPECT '+e.id),pos:p?String(p.pos||''):'',label:signingEventText(e)});});
  return {active:true,status:'recruiting-v2-connected',year:c.year,calendarYear:c.cal,week:c.currentWeek,stage:c.p.stage,era:c.era,homeRegion:c.homeRegion,pipelines,prospects,
   nil:{allowed:c.era.nil,year:s.nil.year,total:s.nil.total,used,available:Math.max(0,s.nil.total-used),engaged:s.nil.engaged,ledger,steps:NIL_STEPS.slice()},
   offers:Object.keys(s.offers).map(k=>Object.assign({prospect:findProspect(c,s.offers[k].id)||null},s.offers[k])),scouts:Object.keys(s.scouts).length,
   scholarships:{open:Number(c.me.open)||0,used:userCommitCount(c),left:scholarshipsLeft(c)},signingDay:signingSummary(c,s),events,history:s.history.slice(),decommits:s.decommits.slice(-10).reverse(),lastAdvance:s.lastAdvance};
 }
 function state(){
  const c=context();if(!c)return null;const s=sync(c);const copy=JSON.parse(JSON.stringify(s));delete copy.freshFlag;return copy;
 }
 function prospectInfo(id){const v=view();return v?v.prospects[String(Number(id))]||null:null;}
 function status(){return context()?'recruiting-v2-connected':'recruiting-v2-idle';}
 function diagnostics(){const c=context();if(!c)return {status:'recruiting-v2-idle',active:false,connected:connectErrors.slice()};const s=sync(c);return {status:'recruiting-v2-connected',active:true,seed:c.seed,year:c.year,calendarYear:c.cal,stage:c.p.stage,era:c.era,homeRegion:c.homeRegion,pipelines:Object.keys(s.pipelines).length,offers:Object.keys(s.offers).length,nilTotal:s.nil.total,nilUsed:nilUsed(s),events:s.events.length,connected:connectErrors.slice()};}

 /* ---- Connect to the native engine without replacing it ------------------ */
 function wrapCore(){
  const c=C();if(!c||c.__rbv2Wrapped)return;
  try{Object.defineProperty(c,'__rbv2Wrapped',{value:true,configurable:true});}catch(_){c.__rbv2Wrapped=true;}
  if(typeof c.options==='function'){
   ORIG.options=c.options;
   c.options=function(o){
    const out=ORIG.options.apply(this,arguments)||{};
    try{out.visitCap=eraOptions(null,out,eraRules(calendarYear(master()))).visitCap;}catch(_){}
    return out;
   };
  }
  if(typeof c.week==='function'){
   const orig=c.week;
   c.week=function(pool,input){
    let c0=null,key='';input=input||{};
    try{c0=makeCtx(pool);if(c0){sync(c0);key='W'+c0.year+':'+(Number(input.week)||0);applyWeeklyIncentives(c0,key);if(input.options)input.options=eraOptions(c0,input.options,c0.era);}}catch(e){warn(e);}
    let res;
    try{res=orig.apply(this,arguments);}catch(e){throw e;}
    try{if(c0){c0.p=pool;afterAdvance(c0,'week',res,key,{week:Number(input.week)||0});}}catch(e){warn(e);}
    return res;
   };
  }
  if(typeof c.portalWeek==='function'){
   const orig=c.portalWeek;
   c.portalWeek=function(pool,input,n){
    let c0=null,key='';
    try{c0=makeCtx(pool);if(c0){if(!c0.era.portal)return null;sync(c0);key='P'+c0.year+':'+(Number(n)||0);applyWeeklyIncentives(c0,key);if(input&&input.options)input.options=eraOptions(c0,input.options,c0.era);}}catch(e){warn(e);}
    let res;
    try{res=orig.apply(this,arguments);}catch(e){throw e;}
    try{if(c0){c0.p=pool;afterAdvance(c0,'portalWeek',res,key,{});}}catch(e){warn(e);}
    return res;
   };
  }
  if(typeof c.offerRound==='function'){
   const orig=c.offerRound;
   c.offerRound=function(pool,input,round){
    let c0=null,key='';
    try{c0=makeCtx(pool);if(c0){sync(c0);key='R'+c0.year+':'+(Number(round)||0);applyWeeklyIncentives(c0,key);if(input&&input.options)input.options=eraOptions(c0,input.options,c0.era);}}catch(e){warn(e);}
    let res;
    try{res=orig.apply(this,arguments);}catch(e){throw e;}
    try{if(c0){c0.p=pool;afterAdvance(c0,'offerRound',res,key,{});}}catch(e){warn(e);}
    return res;
   };
  }
  if(typeof c.signingDay==='function'){
   const orig=c.signingDay;
   c.signingDay=function(pool,input){
    let c0=null,key='';
    try{c0=makeCtx(pool);if(c0){sync(c0);key='S'+c0.year;}}catch(e){warn(e);}
    const res=orig.apply(this,arguments);
    try{
     if(c0){c0.p=pool;const rr=R();const defer=!!(rr&&rr.__rbv2BridgeWrapped&&typeof rr.signingDay==='function');if(!defer)finalizeSigning(c0,res,key);}
    }catch(e){warn(e);}
    return res;
   };
  }
 }
 function wrapBridge(){
  const r=R();if(!r||r.__rbv2BridgeWrapped)return;
  try{Object.defineProperty(r,'__rbv2BridgeWrapped',{value:true,configurable:true});}catch(_){r.__rbv2BridgeWrapped=true;}
  const ORIGINAL={portalOn:r.portalOn,portalOpen:r.portalOpen,portalWeek:r.portalWeek,signingDay:r.signingDay};
  if(typeof ORIGINAL.portalOn==='function'){
   r.portalOn=function(m){const on=ORIGINAL.portalOn.apply(this,arguments);try{return !!on&&eraRules(calendarYear(m||master())).portal;}catch(_){return !!on;}};
  }
  if(typeof ORIGINAL.portalOpen==='function'){
   r.portalOpen=function(m){try{if(!eraRules(calendarYear(m||master())).portal)return 0;return ORIGINAL.portalOpen.apply(this,arguments);}catch(_){return 0;}};
  }
  if(typeof ORIGINAL.portalWeek==='function'){
   r.portalWeek=function(m,n){try{if(!eraRules(calendarYear(m||master())).portal)return null;return ORIGINAL.portalWeek.apply(this,arguments);}catch(e){warn(e);return null;}};
  }
  if(typeof ORIGINAL.signingDay==='function'){
   r.signingDay=function(m,plan){
    const res=ORIGINAL.signingDay.apply(this,arguments);
    try{if(res){const c0=makeCtx();if(c0){sync(c0);const key='S'+c0.year;finalizeSigning(c0,res,key);}}}catch(e){warn(e);}
    return res;
   };
  }
 }
 function wrapWeek(){
  try{
   const week=root.RBC27?.week;if(!week||typeof week.listen!=='function'||week.__rbv2){return;}
   try{Object.defineProperty(week,'__rbv2',{value:true,configurable:true});}catch(_){week.__rbv2=true;}
   week.listen(OWNER,{after:function(wctx){
    try{
     const m=(wctx&&(wctx.master||wctx.m))||master();if(!m||!active(m))return;
     const c0=makeCtx();if(!c0||c0.p.stage!=='season')return;
     const s=sync(c0);const wk=Number(wctx&&wctx.week);const weekNo=Number.isFinite(wk)&&wk>0?wk:c0.currentWeek;
     const key='W'+c0.year+':'+weekNo;
     if(s.ticks['done:'+key])return;
     /* Normally the native bridge already ran Core.week earlier in this rollover and the
        Core wrapper recorded the week. This fallback covers rollovers where it did not. */
     applyWeeklyIncentives(c0,key);evaluateOffers(c0,s);processDecommits(c0,s);sync(c0);flushVisitEvents(c0,s);
     s.lastAdvance={kind:'week',key,year:c0.year,week:weekNo,commits:0,flips:0,visits:0,spent:0};
     s.ticks['done:'+key]=1;trimTicks(s);
    }catch(e){warn(e);}
   }});
  }catch(e){connectErrors.push(String(e&&e.message||e));}
 }
 function install(){connectErrors=[];try{wrapCore();}catch(e){connectErrors.push(String(e&&e.message||e));warn(e);}try{wrapBridge();}catch(e){connectErrors.push(String(e&&e.message||e));warn(e);}try{wrapWeek();}catch(e){connectErrors.push(String(e&&e.message||e));warn(e);}return status();}
 install();

 root.RBURecruitingV2={KEY,VERSION,REGION_OF,REGION_ORDER,PIPELINE_TIERS,NIL_STEPS,ACCURACY,SCOUT_COST,install,connect:install,active,status,diagnostics,eraRules,eraYear:calendarYear,regionOf,ratingOf,scoutingReport,scoutingInfo:scoutingReport,nilExpected,
  view,state,prospectInfo,setBoard,setPriority,toggleBoard:(id)=>{const c=context();if(!c)return fail('NO RECRUITING');const p=findProspect(c,id);return setBoard(id,!(p&&p.board),'NORMAL');},offerScholarship,offer:offerScholarship,revokeOffer,pullOffer:revokeOffer,commitProspect,
  decommitProspect,decommit:decommitProspect,scoutProspect,scout:scoutProspect,bookVisit,scheduleVisit:bookVisit,cancelVisit,visitBoard,visits:visitBoard,nilBudget,nilOffer,setNil:nilOffer,withdrawNil,clearNil:withdrawNil,runSigningDay,signingDay:runSigningDay,signingSummary:()=>{const c=context();return c?signingSummary(c,sync(c)):null;},eventText:signingEventText,commitmentStability:(id)=>{const c=context();if(!c)return null;const s=sync(c),p=findProspect(c,id);return p&&p.status===1?commitmentStability(c,p,s):null;}};
})(window);
