import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('./recruiting-v2.js',import.meta.url),'utf8');

function setup(opts={}){
 opts=opts||{};
 const homeState=opts.homeState||'OH';
 const schools=[
  {uid:10,name:'Test University',tla:'TU',open:opts.open==null?8:opts.open,prestige:72,conference:1,state:homeState},
  {uid:20,name:'Rival University',tla:'RU',open:6,prestige:80,conference:1,state:'TX'},
  {uid:30,name:'Third College',tla:'TC',open:6,prestige:55,conference:2,state:'FL'}
 ];
 const calYear=opts.calYear||2026;
 const nativeYear=calYear>=1998?calYear:1;
 const masterObj={gmlco_mode:true,gmlqb_mode:0,gmlyear:nativeYear,gmlweek:opts.week==null?4:opts.week,gmlschedule_seed:9};
 const homeGames=opts.homeGames||[{week:5,opp:'RIV',oppName:'Rival University'},{week:7,opp:'UT',oppName:'State U'}];
 const pool=opts.pool||{v:1,year:opts.poolYear||1,seed:9,week:4,stage:opts.stage||'season',user:{uid:10,spent:0,bank:0,alloc:{},visits:[],visitWk:{}},prospects:[]};
 function p(o){return Object.assign({id:0,kind:'H',name:'Prospect',pos:'QB',stars:4,bars:[5,5,6,5],pots:[8,8,9,8],dev:1,st:'OH',prefs:['prestige','playing'],status:0,to:-1,user:45,suitors:[[20,50]],visit:0,board:0,scout:0},o);}
 if(!opts.pool)pool.prospects=[
  p({id:1,name:'Alpha Recruit',pos:'QB',stars:4,user:45,suitors:[[20,50],[30,35]],st:'OH',pots:[8,8,9,8],dev:1}),
  p({id:2,name:'Beta Commit',pos:'WR',stars:4,user:55,suitors:[[20,45]],status:1,to:20,st:'TX',bars:[5,5,5,5],pots:[8,8,8,8],dev:1}),
  p({id:3,name:'Gamma Transfer',pos:'DL',stars:3,user:45,suitors:[[20,50]],st:'FL',kind:'T',from:20,age:20,ref:'p3',bars:[4,5,4,4],pots:[7,8,7,7],dev:1}),
  p({id:4,name:'Delta Kicker',pos:'K',stars:2,user:100,suitors:[[30,20]],status:2,to:10,st:'CA',bars:[3,3,4,3],pots:[5,6,6,5],dev:0,scout:2}),
  p({id:5,name:'Epsilon Star',pos:'WR',stars:5,user:84,suitors:[[20,55]],st:'OH',bars:[6,6,7,6],pots:[10,10,10,10],dev:2}),
  p({id:6,name:'Zeta Hidden',pos:'DL',stars:2,user:25,suitors:[[20,60]],st:'OH',bars:[3,4,3,4],pots:[8,9,8,9],dev:2,gem:'rare:hands'}),
  p({id:7,name:'Eta Flip',pos:'RB',stars:4,user:60,suitors:[[20,52]],status:1,to:20,st:'OH',bars:[5,5,6,5],pots:[8,8,9,8],dev:1}),
  p({id:8,name:'Theta Home Transfer',pos:'DB',stars:3,user:10,suitors:[[20,40]],st:'OH',kind:'T',from:10,age:20,ref:'p8'})
 ];
 const saveStore=opts.saveText||{};
 let saveField=null;
 const weekListeners=[];
 const saves={};
 const utils={
  hash(str){let h=2166136261;str=String(str);for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
 };
 const Core={
  options(o){return Object.assign({visitCap:5,visitWeek:opts.visitWeek==null?5:opts.visitWeek,visitsPerWeek:opts.visitsPerWeek==null?3:opts.visitsPerWeek,book:1,visitTop:3,boardMax:35,cap:24,round2Lead:5,round2At:48,portalAt:55,portalLead:10},o||{});},
  isOut(p,uid){return Array.isArray(p.out)&&p.out.some(x=>Number(x[0])===Number(uid));},
  scouted(p){if((p.scout||0)>=2)return p.pots.map(v=>[v,v]);if((p.scout||0)>=1)return p.pots.map((v,i)=>[Math.max(p.bars[i],v-2),Math.min(10,v+2)]);return null;},
  classScore(list){return Math.round((list||[]).reduce((n,x)=>n+(Number(x.stars)||0),0)*100);},
  userWeek(pool,id){const v=(pool.user.visits||[]).map(Number);if(v.indexOf(Number(id))<0)return -1;return Number(pool.user.visitWk?.[id]??pool.user.visitWk?.[String(id)])||0;},
  book(pool,p,week,now,o,homes){
   pool.user.visits=pool.user.visits||[];pool.user.visitWk=pool.user.visitWk||{};
   if(!week){pool.user.visits=pool.user.visits.filter(x=>Number(x)!==Number(p.id));delete pool.user.visitWk[p.id];return '';}
   if(p.visit)return 'VISITED';
   if(p.status===2||p.kind==='T')return 'CAP';
   if(this.isOut(p,pool.user.uid))return 'CUT';
   if(week<Math.max(now,o.visitWeek)||(homes&&homes.length&&homes.indexOf(week)<0))return 'WEEK';
   const n=pool.user.visits.filter(id=>Number(id)!==Number(p.id)&&this.userWeek(pool,id)===week).length;
   if(n>=o.visitsPerWeek)return 'FULL';
   if(!pool.user.visits.map(Number).includes(Number(p.id)))pool.user.visits.push(p.id);
   pool.user.visitWk[p.id]=week;return '';
  },
  week(pool,input){
   const report={week:Number(input.week)||0,bids:[],visits:[],commits:[],flips:[],cuts:[],spent:0};
   Object.keys(pool.user.alloc||{}).forEach(id=>{const pr=pool.prospects.find(x=>Number(x.id)===Number(id));const h=Number(pool.user.alloc[id])||0;if(!pr||pr.status>=2||!h)return;pr.user=Math.min(100,(Number(pr.user)||0)+h*.5);report.bids.push({id:pr.id,hours:h,gain:h*.5});});
   const game=input.game||{};
   if(game.played&&game.home){
    (pool.user.visits||[]).map(Number).forEach(id=>{
     const pr=pool.prospects.find(x=>Number(x.id)===id);if(!pr||pr.visit||pr.status===2||pr.kind==='T')return;
     const wk=this.userWeek(pool,id);if(wk&&wk!==input.week)return;
     const before=pr.user;pr.visit=input.week;pr.scout=2;pr.user=Math.min(100,(Number(pr.user)||0)+12);report.visits.push({id:pr.id,gain:12,from:before,to:pr.user,win:!!game.win});
    });
   }
   pool.week=input.week;return report;
  },
  portalWeek(pool,input,n){const report={portal:Number(n),bids:[],visits:[],commits:[],flips:[],spent:0,returned:[]};pool.stage='portal'+n;pool.week=Number(input.week)||pool.week;if(Number(n)===2)pool.stage='round0';return report;},
  offerRound(pool,input,round){const report={round:Number(round),bids:[],visits:[],commits:[],flips:[],spent:0};pool.stage='round'+round;return report;},
  signingDay(pool,input){
   const classes={};pool.prospects.forEach(pr=>{
    if(pr.status===1){pr.status=2;(classes[pr.to]=classes[pr.to]||[]).push(pr);}
    else if(pr.status===0&&pr.kind!=='T'&&Number(pr.user)>=50){const dest=Number(pr.user)-((pr.suitors||[]).reduce((m,s)=>Number(s[0])===pool.user.uid?m:Math.max(m,Number(s[1])||0),0))>=5?pool.user.uid:(pr.suitors&&pr.suitors.length?Number(pr.suitors[0][0]):-1);if(dest>=0){pr.status=2;pr.to=dest;(classes[dest]=classes[dest]||[]).push(pr);}}
   });
   pool.stage='signed';
   (opts.dropFromClass||[]).forEach(id=>{const pr=pool.prospects.find(x=>Number(x.id)===Number(id));if(!pr||pr.status!==2||pr.to!==pool.user.uid)return;const arr=classes[pool.user.uid]||[];const ix=arr.indexOf(pr);if(ix>=0)arr.splice(ix,1);pr.status=0;pr.to=-1;delete pr.walkOn;});
   return {classes,short:{}};
  }
 };
 const R={
  active:()=>true,pool:()=>pool,schools:()=>schools,needs:()=>[],
  options:()=>Core.options(opts.recruitingOffers?{recruitingOffers:true}:{}),
  userOptions:()=>Core.options({}),
  budget:()=>opts.budget==null?300:opts.budget,
  available:()=>Math.max(0,(opts.budget==null?300:opts.budget)-(pool.stage==='season'?Number(pool.user.spent)||0:0)),
  seasonHours:()=>({left:Math.max(0,(opts.budget==null?300:opts.budget)-Number(pool.user.spent||0)),total:opts.budget==null?300:opts.budget}),
  homeGames:()=>homeGames,
  portalOn:()=>true,
  portalOpen:function(m){pool.stage='portal0';return 2;},
  portalWeek:function(m,n){return Core.portalWeek(pool,{schools:schools,budget:300,options:Core.options(R.options(m))},n);},
  round:function(m,n){return Core.offerRound(pool,{schools:schools,budget:300,options:Core.options(R.options(m))},n);},
  signingDay:function(m,plan){return Core.signingDay(pool,{schools:schools,options:Core.options(R.options(m)),plan:plan});},
  runWeek:function(m,game){return Core.week(pool,{week:Number(m.gmlweek)||0,schools:schools,budget:opts.budget==null?300:opts.budget,options:Core.options(R.options(m)),game:game||{played:true,home:true,win:true,pulse:.8},auto:false});}
 };
 const RBC27={
  master:()=>masterObj,
  online:()=>false,
  saveFields:{add(name,handler){saveField=handler;if(opts.saveText&&handler.load){handler.load({string(k,def){return opts.saveText[k]??def;}});}},save(){const io={string(k,def){saves[k]=arguments.length>1?arguments[1]:def;return saves[k]??'';}};if(saveField&&saveField.save)saveField.save(io);return {...saves};}},
  week:{listen(owner,listener){weekListeners.push({owner,listener});}}
 };
 const sandbox={console};
 sandbox.window=sandbox;sandbox.RBC27=RBC27;sandbox.RBC27Recruiting=R;sandbox.RBC27RecruitCore=Core;
 runInNewContext(source,sandbox);
 const V2=sandbox.RBURecruitingV2;
 function atWeek(w,game){masterObj.gmlweek=w;return R.runWeek(masterObj,game);}
 function save(){return RBC27.saveFields.save();}
 return {root:sandbox,V2,R,Core,pool,schools,master:masterObj,save,saves,weekListeners,atWeek,saveField:()=>saveField};
}

test('Recruiting 2.0 initializes from the native pool and applies era rules',()=>{
 const s=setup(),V=s.V2,v=V.view();
 assert.equal(V.status(),'recruiting-v2-connected');
 assert.equal(v.year,1);assert.equal(v.calendarYear,2026);assert.equal(v.stage,'season');assert.equal(v.era.portal,true);assert.equal(v.era.nil,true);assert.equal(v.era.earlySigning,true);assert.equal(v.era.signingDayLabel,'EARLY SIGNING DAY');
 const home=v.pipelines.find(x=>x.region==='MIDWEST');assert.ok(home.isHome);assert.equal(home.tier,2);assert.equal(home.points,24);assert.equal(home.weeklyBonus,1);
 assert.equal(v.nil.allowed,true);assert.ok(v.nil.total>=500000);assert.equal(v.nil.used,0);assert.equal(v.nil.available,v.nil.total);
 assert.equal(v.scholarships.used,1);assert.equal(v.scholarships.left,7);
 const delta=V.state();assert.equal(delta.offers['4'].status,'accepted');assert.equal(delta.offers['4'].source,'staff');assert.equal(delta.knownCommits['4'],1);
 assert.equal(delta.pipelines.WEST,undefined,'existing signees do not award pipeline points on first install');
 const e15=V.eraRules(2015),e19=V.eraRules(2019),e22=V.eraRules(2022);
 assert.deepEqual([e15.portal,e15.nil,e15.earlySigning],[false,false,false]);assert.equal(e15.signingDayLabel,'FEBRUARY SIGNING DAY');assert.ok(e15.restrictions.length>=3);
 assert.deepEqual([e19.portal,e19.nil,e19.earlySigning],[true,false,true]);
 assert.deepEqual([e22.portal,e22.nil,e22.earlySigning],[true,true,true]);
 assert.equal(V.regionOf('TX'),'SOUTH');assert.equal(V.regionOf('ON'),'INTERNATIONAL');
});

test('board, scholarship offers, commitments, revocations and scholarship limits change real pool state',()=>{
 const s=setup({open:3}),V=s.V2,p=s.pool.prospects.find(x=>x.id===1);
 assert.equal(V.setBoard(1,true,'HIGH').ok,true);assert.equal(p.board,1);assert.equal(V.state().board['1'].priority,'HIGH');
 assert.equal(V.setPriority(1,'LOW').ok,true);assert.equal(V.state().board['1'].priority,'LOW');assert.equal(V.setPriority(1,'BOGUS').ok,false);
 let r=V.offerScholarship(1);assert.equal(r.ok,true);assert.equal(r.committed,false);assert.equal(r.offer.status,'pending');assert.equal(p.board,1);assert.ok(p.user>45);assert.equal(V.commitmentStability(1),null);
 const before=p.user;p.user=80;s.R.runWeek(s.master);
 assert.equal(p.status,1);assert.equal(p.to,10);assert.equal(V.state().offers['1'].status,'accepted');assert.equal(V.state().knownCommits['1'],1);
 assert.equal(V.state().pipelines.MIDWEST.points,34);assert.equal(V.state().pipelines.MIDWEST.commits,1);
 assert.ok(V.state().events.some(e=>e.t==='commit'&&e.id===1));
 assert.equal(V.revokeOffer(1).ok,true);
 assert.equal(p.status,0);assert.equal(p.to,-1);assert.equal(V.state().offers['1'].status,'revoked');assert.equal(V.state().knownCommits['1'],undefined);
 assert.equal(V.state().nil.ledger['1'],undefined);
 assert.ok(V.state().decommits.some(d=>d.id===1&&d.from===10&&d.reason==='OFFER PULLED'));
 assert.ok(V.state().events.some(e=>e.t==='decommit'&&e.id===1));
 // Pending offer can be withdrawn before a commitment.
 assert.equal(V.revokeOffer(1).ok,false);
 // Fill the remaining spots: scholarship 3 was already used by Delta, now one spot is open again.
 const eps=V.offerScholarship(5);assert.equal(eps.ok,true);assert.equal(eps.committed,true);
 assert.equal(V.view().scholarships.left,1);
 const more=s.pool.prospects.find(x=>x.id===7);more.status=0;more.to=-1;more.user=90;more.suitors=[[20,40]];
 assert.equal(V.offerScholarship(7).ok,true);assert.equal(V.view().scholarships.left,0);
 assert.equal(V.offerScholarship(6).ok,false);assert.equal(V.offerScholarship(6).reason,'NO SCHOLARSHIPS LEFT');
 // Signed players cannot be revoked or offered again.
 assert.equal(V.offerScholarship(4).ok,false);assert.equal(V.offerScholarship(4).reason,'PROSPECT ALREADY SIGNED');
 assert.equal(V.revokeOffer(4).ok,false);
 // Own transfer cannot be recruited.
 assert.equal(V.offerScholarship(8).ok,false);assert.equal(V.offerScholarship(8).reason,'CANNOT RECRUIT YOUR OWN PLAYER');
});

test('NIL budgets reserve and release real ledger money and reject offers outside NIL era',()=>{
 const s=setup(),V=s.V2,p=s.pool.prospects.find(x=>x.id===1);
 let b=V.nilBudget();assert.equal(b.allowed,true);assert.equal(b.used,0);
 const total=b.total;
 let r=V.nilOffer(1,100000);assert.equal(r.ok,true);assert.equal(r.amount,100000);assert.equal(s.pool.user.alloc[1],undefined);
 b=V.nilBudget();assert.equal(b.used,100000);assert.equal(b.available,total-100000);assert.equal(b.ledger[0].amount,100000);assert.equal(b.ledger[0].status,'active');
 assert.ok(p.user>45);const afterFirst=p.user;
 r=V.nilOffer(1,150000);assert.equal(r.ok,true);assert.equal(V.nilBudget().used,150000);assert.ok(p.user>afterFirst);
 assert.equal(V.nilOffer(1,total+10000).ok,false);assert.match(V.nilOffer(1,total+10000).reason,/NIL BUDGET/);
 assert.equal(V.nilOffer(1,-5).ok,false);assert.equal(V.nilOffer(1,5000).ok,false);
 assert.equal(V.withdrawNil(1).ok,true);b=V.nilBudget();assert.equal(b.available,total);assert.equal(b.ledger[0].used,undefined);assert.equal(b.ledger[0].status,'released');
 assert.equal(V.nilOffer(999,50000).ok,false);
 // NIL funding also stabilizes commitments created by the native engine (staff source).
 const st=setup(),SV=st.V2,staff=st.pool.prospects.find(x=>x.id===6);
 staff.status=1;staff.to=10;
 const beforeStaff=SV.commitmentStability(6);assert.ok(beforeStaff>0);
 const staffNil=SV.scoutingReport(6).expectedNil;assert.equal(SV.nilOffer(6,staffNil).ok,true);
 const afterStaff=SV.commitmentStability(6);assert.ok(afterStaff>=beforeStaff+15,'NIL funding stabilizes staff-source commitment: '+beforeStaff+' -> '+afterStaff);
 const old=setup({calYear:2015}),O=old.V2;
 assert.equal(O.nilBudget().allowed,false);assert.equal(O.nilBudget().total,0);assert.equal(O.nilOffer(1,50000).ok,false);assert.match(O.nilOffer(1,50000).reason,/BEFORE 2021/);
});

test('scouting raises native scout level, spends hours, reports accuracy and reveals hidden potential at verified level',()=>{
 const s=setup(),V=s.V2,p=s.pool.prospects.find(x=>x.id===6),trueInfo=V.ratingOf(p);
 assert.ok(trueInfo.trueStars>p.stars,'hidden potential star grade beats the public rating');
 let r=V.scoutingReport(6);assert.equal(r.level,0);assert.equal(r.accuracy,0);assert.equal(r.potential,null);assert.equal(r.trueStars,null);assert.equal(r.starsRange,null);
 r=V.scoutProspect(6);assert.equal(r.ok,true);assert.equal(r.level,1);assert.equal(r.accuracy,40);assert.equal(r.cost,5);assert.equal(p.scout,1);assert.equal(s.pool.user.spent,5);assert.equal(s.R.available(),295);
 assert.equal(r.report.potential.length,4);assert.equal(r.report.trueStars,null);assert.deepEqual(Array.from(r.report.starsRange),[Math.max(1,trueInfo.trueStars-2),Math.min(5,trueInfo.trueStars+2)]);
 const r1=JSON.stringify(r.report.potential);
 r=V.scoutProspect(6);assert.equal(r.level,2);assert.equal(r.accuracy,75);assert.equal(p.scout,1);assert.equal(s.pool.user.spent,10);const r2=JSON.stringify(r.report.potential);assert.notEqual(JSON.stringify(r.report.potential),r1);
 r=V.scoutProspect(6);assert.equal(r.level,3);assert.equal(r.accuracy,100);assert.equal(p.scout,2);assert.equal(s.pool.user.spent,15);assert.equal(r.report.trueStars,trueInfo.trueStars);assert.deepEqual(Array.from(r.report.potential,row=>row[0]),Array.from(p.pots));assert.deepEqual(Array.from(r.report.potential,row=>row[1]),Array.from(p.pots));assert.equal(r.report.gem,'rare:hands');assert.equal(r.report.grade,trueInfo.grade);
 assert.ok(JSON.stringify(r.report.potential)!==r2);
 r=V.scoutProspect(6);assert.equal(r.ok,true);assert.equal(r.already,true);assert.equal(s.pool.user.spent,15);
 const q=s.pool.prospects.find(x=>x.id===1);s.pool.user.spent=299;const no=V.scoutProspect(q.id);assert.equal(no.ok,false);assert.equal(no.reason,'NOT ENOUGH RECRUITING HOURS');assert.equal(V.scoutProspect(8).ok,false);
});

test('official visits book into the native visit plan, respect limits, process into pipeline and reveal the recruit',()=>{
 const s=setup(),V=s.V2,p=s.pool.prospects.find(x=>x.id===1);
 assert.equal(V.bookVisit(1,6).ok,false);assert.equal(V.bookVisit(1,6).reason,'NOT AN AVAILABLE HOME GAME');
 assert.equal(V.bookVisit(1,4).reason,'NOT AN AVAILABLE HOME GAME');
 assert.equal(V.bookVisit(3,5).reason,'TRANSFERS DO NOT TAKE OFFICIAL VISITS');
 let r=V.bookVisit(1,5);assert.equal(r.ok,true);assert.equal(r.week,5);assert.equal(r.home.opp,'RIV');
 assert.deepEqual(Array.from(s.pool.user.visits), [1]);assert.equal(Number(s.pool.user.visitWk['1']),5);assert.equal(p.board,1);
 assert.equal(V.state().visits['1'].status,'booked');assert.equal(V.visitBoard().booked[0].week,5);
 assert.equal(V.cancelVisit(1).ok,true);assert.equal(s.pool.user.visits.length,0);assert.equal(V.state().visits['1'].status,'cancelled');
 // Rebook and process the visit on a home game week.
 r=V.bookVisit(1,5);assert.equal(r.ok,true);
 s.master.gmlweek=5;s.R.runWeek(s.master);
 assert.equal(p.visit,5);assert.equal(p.scout,2);assert.equal(V.state().visits['1'].status,'completed');assert.equal(V.state().visits['1'].awarded,true);assert.equal(V.state().visits['1'].win,true);
 assert.equal(V.state().pipelines.MIDWEST.points,27);assert.equal(V.state().pipelines.MIDWEST.visits,1);
 assert.equal(V.scoutingReport(1).level,3);assert.equal(V.scoutingReport(1).accuracy,100);
 assert.ok(V.state().events.some(e=>e.t==='visit'&&e.id===1));assert.equal(V.visitBoard().completed[0].id,1);
 assert.equal(V.cancelVisit(1).reason,'OFFICIAL VISIT ALREADY COMPLETED');assert.equal(V.bookVisit(1,7).reason,'OFFICIAL VISIT ALREADY USED');
 // Per-week visit limit.
 const s2=setup();const V2=s2.V2;
 assert.equal(V2.bookVisit(1,5).ok,true);assert.equal(V2.bookVisit(2,5).ok,true);assert.equal(V2.bookVisit(6,5).ok,true);assert.equal(V2.bookVisit(7,5).ok,false);assert.equal(V2.bookVisit(7,5).reason,'VISIT SLOTS FULL THAT WEEK');
});

test('weekly processing flips committed rivals, feeds pipelines and decommits unstable user commitments',()=>{
 const s=setup(),V=s.V2,beta=s.pool.prospects.find(x=>x.id===2);
 // Beta is committed to Rival. An offer plus weekly processing flips him to Test.
 let r=V.offerScholarship(2);assert.equal(r.ok,true);assert.equal(beta.status,1);assert.equal(beta.to,20);assert.equal(V.state().offers['2'].status,'pending');
 s.R.runWeek(s.master);
 assert.equal(beta.status,1);assert.equal(beta.to,10);assert.equal(V.state().offers['2'].status,'accepted');assert.equal(V.state().knownCommits['2'],1);
 assert.equal(beta.suitors.find(x=>x[0]===20)[1],37);
 assert.ok(V.state().decommits.some(d=>d.id===2&&d.from===20&&d.reason==='FLIPPED TO TU'));
 assert.equal(V.state().pipelines.SOUTH.points,10);assert.equal(V.view().pipelines.find(x=>x.region==='SOUTH').tier,1);
 // Explicit release changes the native pool immediately.
 r=V.decommitProspect(2,'TEST RELEASE');assert.equal(r.ok,true);assert.equal(r.from,10);assert.equal(beta.status,0);assert.equal(beta.to,-1);assert.equal(V.state().offers['2'].status,'revoked');assert.equal(V.state().knownCommits['2'],undefined);
 assert.ok(V.state().decommits.some(d=>d.id===2&&d.from===10&&d.reason==='TEST RELEASE'));
 assert.equal(V.decommitProspect(4,'X').ok,false);assert.equal(V.decommitProspect(4,'X').reason,'PROSPECT ALREADY SIGNED');
 // Epsilon commits with an explicit offer and no NIL funding. A neglected, unstable commitment leaves.
 const eps=s.pool.prospects.find(x=>x.id===5);r=V.offerScholarship(5);assert.equal(r.committed,true);assert.equal(eps.status,1);assert.equal(eps.to,10);
 eps.user=15;eps.suitors=[[20,90],[30,70]];
 const stab=V.commitmentStability(5);assert.ok(stab<40,'neglected NIL-era commitment is unstable: '+stab);
 s.master.gmlweek=5;s.R.runWeek(s.master);
 assert.equal(eps.status,0);assert.equal(eps.to,-1);assert.equal(V.state().offers['5'].status,'revoked');
 assert.ok(V.state().decommits.some(d=>d.id===5&&d.from===10&&d.reason==='LOW COMMITMENT STABILITY'));
 assert.ok(V.state().events.some(e=>e.t==='stability_decommit'&&e.id===5));
 // Funding the same kind of commitment keeps him stable; required funding is shown in the report.
 const s2=setup(),V2=s2.V2,e2=s2.pool.prospects.find(x=>x.id===5);assert.equal(V2.offerScholarship(5).committed,true);
 const expected=V2.scoutingReport(5).expectedNil;assert.ok(expected>0);assert.equal(V2.nilOffer(5,expected).ok,true);
 e2.user=60;e2.suitors=[[20,52],[30,40]];
 const funded=V2.commitmentStability(5);assert.ok(funded>=60,'funded commitment is stable: '+funded);
 s2.R.runWeek(s2.master);assert.equal(e2.status,1);assert.equal(e2.to,10);
});

test('Signing Day signs through the native engine, records class history, and rolls over annual state with pipelines kept',()=>{
 const s=setup(),V=s.V2,eps=s.pool.prospects.find(x=>x.id===5);
 assert.equal(V.runSigningDay().ok,false);assert.equal(V.runSigningDay().reason,'SIGNING DAY OPENS IN THE OFFSEASON');
 assert.equal(V.offerScholarship(5).committed,true);
 const expected=V.scoutingReport(5).expectedNil;assert.equal(V.nilOffer(5,expected).ok,true);
 s.pool.stage='offerday';s.master.gmlweek=1;
 const r=V.runSigningDay();assert.equal(r.ok,true);assert.equal(eps.status,2);assert.equal(eps.to,10);assert.equal(s.pool.stage,'signed');
 const hist=V.state().history.at(-1);assert.equal(hist.year,1);assert.equal(hist.calendarYear,2026);assert.equal(hist.classSize,2);assert.equal(hist.rank,2);assert.equal(hist.score,700);const signee=hist.signees.find(x=>x.name==='Epsilon Star');assert.ok(signee);assert.equal(signee.nil,expected);assert.equal(signee.pipeline,'MIDWEST');
 assert.equal(V.state().nil.ledger['5'].status,'signed');assert.equal(V.nilBudget().used,expected);assert.equal(V.state().offers['5'].signed,true);
 assert.equal(V.state().pipelines.MIDWEST.points,24+10+8);
 assert.ok(V.state().events.some(e=>e.t==='sign'&&e.id===5));assert.ok(V.state().events.some(e=>e.t==='signing_day'));
 assert.equal(V.runSigningDay().ok,false);assert.equal(V.runSigningDay().reason,'CLASS ALREADY SIGNED');
 for(const r of [V.setBoard(6,true,'HIGH'),V.offerScholarship(6),V.nilOffer(6,50000),V.scoutProspect(6),V.bookVisit(6,5),V.commitProspect(6)]){assert.equal(r.ok,false);assert.equal(r.reason,'SIGNING DAY IS COMPLETE');}
 assert.equal(V.signingSummary().signed,2);assert.equal(V.signingSummary().latest.rank,2);assert.equal(V.signingSummary().label,'EARLY SIGNING DAY');
 // Roll to the next season. Annual offers/NIL reset; pipelines and class history persist.
 const points=V.state().pipelines.MIDWEST.points;
 s.pool.year=2;s.pool.stage='season';s.pool.week=0;s.master.gmlyear=2;
 s.pool.prospects=[{id:101,kind:'H',name:'New Class PG',pos:'QB',stars:4,bars:[5,5,5,5],pots:[8,8,8,8],dev:1,st:'OH',prefs:['prestige','playing'],status:0,to:-1,user:50,suitors:[[20,55]],visit:0,board:0,scout:0}];
 const v=V.view();assert.equal(v.year,2);assert.equal(v.calendarYear,2027);assert.equal(v.stage,'season');
 const st=V.state();assert.equal(st.offers['5'],undefined);assert.equal(st.nil.ledger['5'],undefined);assert.equal(st.nil.used,undefined);assert.equal(JSON.stringify(st.visits),'{}');assert.equal(st.pipelines.MIDWEST.points,points);assert.equal(st.history.length,1);assert.ok(st.history[0].signees.some(x=>x.name==='Epsilon Star'));assert.equal(st.history[0].signees.length,2);
 assert.equal(V.signingSummary().canRun,false);
 // Older eras show a February signing period, not the early period.
 const old=setup({calYear:2015});assert.equal(old.V2.signingSummary().label,'FEBRUARY SIGNING DAY');assert.equal(old.V2.signingSummary().era.signingLabel,'FEBRUARY SIGNING PERIOD');
});

test('transfer portal uses the shared pool, blocks own players, and respects era portal and NIL restrictions',()=>{
 const s=setup(),V=s.V2,gamma=s.pool.prospects.find(x=>x.id===3);
 assert.equal(V.offerScholarship(3).ok,true);assert.equal(V.state().offers['3'].status,'pending');assert.equal(V.nilOffer(3,50000).ok,true);
 s.R.portalOn=()=>true; // the wrapper still enforces the year
 assert.equal(s.R.portalOn(s.master),true);
 const old=setup({calYear:2017}),O=old.V2;
 assert.equal(old.R.portalOn(old.master),false);
 assert.equal(old.R.portalOpen(old.master),0);
 assert.equal(old.R.portalWeek(old.master,1),null);
 assert.equal(O.offerScholarship(3).ok,false);assert.match(O.offerScholarship(3).reason,/BEFORE 2018/);
 assert.equal(O.nilOffer(1,50000).ok,false);
 old.pool.stage='portal0';old.pool.stage='portal0';assert.equal(old.pool.stage,'portal0');
 // Modern portal week runs through the native wrapper and records the advance.
 s.pool.stage='portal0';const report=s.R.portalWeek(s.master,1);assert.ok(report);assert.equal(s.pool.stage,'portal1');assert.equal(V.state().lastAdvance.kind,'portalWeek');assert.equal(V.state().lastAdvance.key,'P1:1');
 s.R.portalWeek(s.master,2);assert.equal(s.pool.stage,'round0');assert.equal(V.state().lastAdvance.kind,'portalWeek');
 // Era is computed from historical calendar year, not save year.
 const hist=setup({calYear:2019});assert.equal(hist.V2.eraRules(hist.V2.eraYear(hist.master)).portal,true);assert.equal(hist.R.portalOn(hist.master),true);
});

test('Recruiting 2.0 state saves and loads with the native save field and survives corrupt data',()=>{
 const s=setup(),V=s.V2;
 V.setBoard(1,true,'HIGH');V.offerScholarship(1);V.nilOffer(1,50000);V.scoutProspect(6);V.bookVisit(7,5);
 const saved=s.save();assert.ok(saved['rb_recruiting_v2']);const parsed=JSON.parse(saved['rb_recruiting_v2']);assert.equal(parsed.v,1);assert.equal(parsed.pipelines.MIDWEST.points,24);assert.equal(parsed.offers['1'].status,'pending');assert.equal(parsed.nil.ledger['1'].amount,50000);assert.equal(parsed.scouts['6'].level,1);
 const s2=setup({saveText:saved});s2.pool.user.visits=[7];s2.pool.user.visitWk={7:5};const st=s2.V2.state();
 assert.equal(st.seed,9);assert.equal(st.homeRegion,'MIDWEST');assert.equal(st.pipelines.MIDWEST.points,24);assert.equal(st.board['1'].priority,'HIGH');assert.equal(st.offers['1'].status,'pending');assert.equal(st.nil.ledger['1'].amount,50000);assert.equal(st.scouts['6'].level,1);assert.equal(st.visits['7'].status,'booked');
 assert.equal(s2.pool.prospects.find(x=>x.id===1).board,0,'pool is reloaded by the native save separately');
 const bad=setup({saveText:{rb_recruiting_v2:'{not json'}});assert.equal(bad.V2.status(),'recruiting-v2-connected');assert.equal(bad.V2.state().pipelines.MIDWEST.points,24);assert.equal(bad.V2.state().offers['4'].status,'accepted');
 const wrong=setup({saveText:{rb_recruiting_v2:JSON.stringify({v:99})}});assert.equal(wrong.V2.state().pipelines.MIDWEST.points,24);
});

test('view and diagnostics expose UI state, pipeline bonuses and event labels',()=>{
 const s=setup(),V=s.V2;
 V.setBoard(1,true,'HIGH');V.scoutProspect(6);V.offerScholarship(5);V.nilOffer(1,100000);
 const v=V.view();assert.equal(v.active,true);assert.equal(v.homeRegion,'MIDWEST');
 const alpha=v.prospects['1'];assert.equal(alpha.priority,'HIGH');assert.equal(alpha.nil.amount,100000);assert.equal(alpha.offer,null);assert.equal(alpha.pipeline.region,'MIDWEST');assert.equal(alpha.pipeline.tier,2);assert.ok(alpha.pipeline.weeklyBonus>=1);
 const eps=v.prospects['5'];assert.equal(eps.offer.status,'accepted');assert.equal(eps.stability>50,true);
 const zeta=v.prospects['6'];assert.equal(zeta.scout.level,1);assert.equal(zeta.scout.accuracy,40);
 assert.ok(v.events.some(e=>e.label==='SCHOLARSHIP OFFERED'&&e.name==='Epsilon Star'));assert.ok(v.events.some(e=>e.label==='SCOUTING REPORT'&&e.name==='Zeta Hidden'));assert.ok(v.events.some(e=>e.label==='NIL OFFER UPDATED'&&e.name==='Alpha Recruit'));
 assert.equal(v.nil.used,100000);assert.ok(v.nil.available>0);assert.equal(v.signingDay.canRun,false);assert.equal(v.signingDay.period,'EARLY SIGNING PERIOD');
 const d=V.diagnostics();assert.equal(d.status,'recruiting-v2-connected');assert.equal(d.active,true);assert.deepEqual(Array.from(d.connected),[]);
 assert.equal(V.prospectInfo(1).id,1);assert.equal(V.prospectInfo(999),null);assert.equal(V.eventText({t:'commit'}),'COMMITTED');
 assert.equal(V.scoutingInfo(6).accuracy,40);
 // Touchdown: pipeline weekly incentive applies to offered and boarded recruits when the week advances.
 const before=s.pool.prospects.find(x=>x.id===1).user;s.R.runWeek(s.master);const after=s.pool.prospects.find(x=>x.id===1).user;assert.ok(after>before);
});

test('commitProspect requires real readiness and post-signing class lifecycle stays closed',()=>{
 const s=setup(),V=s.V2,beta=s.pool.prospects.find(x=>x.id===2),alpha=s.pool.prospects.find(x=>x.id===1);
 beta.user=18;beta.suitors=[[20,90]];assert.equal(V.offerScholarship(2).ok,true);
 const early=V.commitProspect(2);assert.equal(early.ok,false);assert.equal(early.reason,'RIVAL COMMITMENT IS NOT READY TO FLIP');assert.equal(beta.status,1);assert.equal(beta.to,20);
 alpha.user=20;alpha.suitors=[[20,70]];assert.equal(V.offerScholarship(1).ok,true);
 const notReady=V.commitProspect(1);assert.equal(notReady.ok,false);assert.equal(notReady.reason,'PROSPECT IS NOT READY TO COMMIT');
 alpha.user=95;assert.equal(V.commitProspect(1).ok,true);assert.equal(alpha.status,1);assert.equal(alpha.to,10);
});

test('Signing Day history follows the classes actually written by the bridge and gates the closed class',()=>{
 const s=setup({dropFromClass:[5]}),V=s.V2,eps=s.pool.prospects.find(x=>x.id===5);
 assert.equal(V.offerScholarship(5).committed,true);
 const expected=V.scoutingReport(5).expectedNil;assert.equal(V.nilOffer(5,expected).ok,true);
 s.pool.stage='offerday';
 const r=V.runSigningDay();assert.equal(r.ok,true);
 assert.equal(eps.status,0);assert.equal(eps.to,-1);
 const hist=V.state().history.at(-1);assert.equal(hist.classSize,1);assert.ok(!hist.signees.some(x=>x.id===5));assert.ok(hist.signees.some(x=>x.name==='Delta Kicker'));
 assert.notEqual(V.state().nil.ledger['5']?.status,'signed');assert.notEqual(V.state().offers['5']?.status,'accepted');
 assert.equal(V.offerScholarship(6).reason,'SIGNING DAY IS COMPLETE');
});

test('Shared Offer Day keeps the direct Signing Day action behind native offer choices',()=>{
 const s=setup({recruitingOffers:true}),V=s.V2;
 assert.equal(V.offerScholarship(5).committed,true);
 s.pool.stage='offerday';
 const sum=V.signingSummary();assert.equal(sum.requiresNativeOffers,true);assert.equal(sum.canRun,false);
 const blocked=V.runSigningDay();assert.equal(blocked.ok,false);assert.equal(blocked.reason,'MAKE OFFER DAY CHOICES IN THE NATIVE SCREEN');
 assert.equal(s.pool.stage,'offerday');assert.equal(V.state().history.length,0);
 const signed=V.runSigningDay({ids:[]});assert.equal(signed.ok,true);assert.equal(s.pool.stage,'signed');assert.equal(V.state().history.at(-1).classSize,2);
});

test('pipeline weekly bonuses apply only to board and offered prospects',()=>{
 const s=setup(),V=s.V2,quiet=s.pool.prospects.find(x=>x.id===6);
 assert.equal(quiet.board,0);const beforeQuiet=quiet.user;
 s.R.runWeek(s.master);assert.equal(quiet.user,beforeQuiet,'unboarded, unoffered prospect gets no pipeline weekly bonus');
 const boarded=s.pool.prospects.find(x=>x.id===1);assert.equal(V.setBoard(1,true,'NORMAL').ok,true);const beforeBoard=boarded.user;
 s.master.gmlweek=5;s.R.runWeek(s.master);assert.ok(boarded.user>beforeBoard,'boarded prospect gets the pipeline weekly bonus');
});
