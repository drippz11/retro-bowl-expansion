import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createContext,runInContext} from 'node:vm';
import {fileURLToPath} from 'node:url';

const ROOT=resolve(fileURLToPath(new URL('../',import.meta.url)));
const gameDir=process.env.RBU_GAME_DIR?resolve(ROOT,process.env.RBU_GAME_DIR):'';
const jsDir=gameDir?join(gameDir,'js'):'';
const KNOWN_CORE='pa765a981e5f2c1e2c8a0f1f06b9b1897ecf3d9c4ad76bd6e51c7eead9d2a82a4.js';
function findCoreSource(){
 if(!jsDir||!existsSync(jsDir))return null;
 const known=join(jsDir,KNOWN_CORE);
 if(existsSync(known)){const s=readFileSync(known,'utf8');if(s.includes('RBC27RecruitCore = api'))return s;}
 for(const f of readdirSync(jsDir)){if(!f.endsWith('.js'))continue;const s=readFileSync(join(jsDir,f),'utf8');if(s.includes('RBC27RecruitCore = api'))return s;}
 return null;
}
const CORE_SRC=findCoreSource();
const V2_SRC=readFileSync(new URL('./recruiting-v2.js',import.meta.url),'utf8');

function makeSchools(){
 const states=['OH','TX','FL','CA','PA','GA','MI','IL','NY','AZ','WA','TN'];
 return states.map((st,i)=>({uid:i===0?10:i+11,name:'School '+(i+1),tla:'S'+(i+1),state:st,open:8,prestige:45+i*4,success:0.5,conference:1,needs:{QB:1,RB:1,WR:2,TE:1,OL:3,DL:3,LB:2,CB:2,S:2,K:1,P:1}}));
}

function boot({calendarYear=2026,pool=null}={}){
 const schools=makeSchools();
 const master={gmlco_mode:true,gmlqb_mode:0,gmlyear:calendarYear,gmlweek:4,gmlschedule_seed:9,gmlmyteam_id:10};
 const listeners={};let saveHandler=null;
 const sandbox={console};sandbox.window=sandbox;
 sandbox.RBC27={master:()=>master,online:()=>false,saveFields:{add(name,h){saveHandler=h;}},week:{listen(id,h){listeners[id]=h;}}};
 const coreContext=createContext(sandbox);
 runInContext(CORE_SRC,coreContext,{filename:'native-recruit-core.js'});
 const Core=sandbox.RBC27RecruitCore;
 let cur=pool;
 if(!cur){
  cur=Core.generate({seed:9,year:1,schools,userUid:10,options:Core.options({})});
  cur.prospects=cur.prospects.slice(0,30);
 }
 const homeGamesNow=m=>[{week:5,opp:'S2',oppName:'School 2'},{week:7,opp:'S3',oppName:'School 3'}].filter(g=>g.week>=(Number(m.gmlweek)||0));
 const R={
  active:()=>true,pool:()=>cur,schools:()=>schools,options:()=>Core.options({}),budget:()=>900,
  available:()=>Math.max(0,900-(Number(cur.user?.spent)||0)),seasonHours:()=>({left:Math.max(0,900-(Number(cur.user?.spent)||0)),total:1000}),
  homeGames:homeGamesNow,portalOn:()=>true,portalOpen:()=>1,
  runWeek:m=>Core.week(cur,{week:Number(m.gmlweek)||0,schools,budget:900,options:Core.options({}),game:{played:true,home:true,win:true,pulse:.8},auto:false,split:null}),
  round:(m,n)=>Core.offerRound(cur,{schools,budget:900,options:Core.options({recruitingOffers:false}),auto:false,split:null},n),
  signingDay:(m,plan)=>Core.signingDay(cur,{schools,options:Core.options({recruitingOffers:!!plan}),plan:plan||{ids:[]},split:null}),
  portalWeek:(m,n)=>Core.portalWeek(cur,{schools,budget:900,options:Core.options({}),auto:false,split:null},n)
 };
 sandbox.RBC27Recruiting=R;sandbox.RBC27RecruitCore=Core;
 const sb={console};sb.window=sb;sb.RBC27=sandbox.RBC27;sb.RBC27Recruiting=R;sb.RBC27RecruitCore=Core;
 const v2Context=createContext(sb);
 runInContext(V2_SRC,v2Context,{filename:'recruiting-v2.js'});
 const V2=sb.RBURecruitingV2;
 function load(text){if(saveHandler&&saveHandler.load)saveHandler.load({string(k,d){return k==='rb_recruiting_v2'&&text!=null?text:(d??'');}});}
 function save(){let out='';if(saveHandler&&saveHandler.save)saveHandler.save({string(k,v){if(arguments.length>1){if(k==='rb_recruiting_v2')out=String(v??'');return out;}return out;}});return out;}
 return {sandbox,V2,Core,R,pool:cur,schools,master,listeners,load,save,getSaveHandler:()=>saveHandler};
}

if(!CORE_SRC){
 test('recruiting 2.0 native core integration',{skip:'RBU_GAME_DIR is not set or native recruit core is missing'},()=>{});
}else{
 test('recruiting 2.0 drives the real native core pool, scout, visits, save field and signing day',()=>{
  const e=boot({calendarYear:2026});
  const {V2,Core,pool,master}=e;
  assert.equal(V2.status(),'recruiting-v2-connected');
  const view0=V2.view();
  assert.equal(view0.year,1);assert.equal(view0.calendarYear,2026);assert.equal(view0.homeRegion,'MIDWEST');
  assert.equal(view0.pipelines.find(p=>p.isHome).tier,2);assert.equal(view0.era.earlySigning,true);assert.equal(view0.era.nil,true);
  assert.ok(view0.nil.total>=500000&&view0.nil.total<=5000000);
  const open=pool.prospects.filter(p=>p.status===0);
  assert.ok(open.length>=4);
  const pOffer=open[0];pOffer.user=20;pOffer.suiters=[[16,60],[14,55],[12,50]];
  const pVisit=open[1];pVisit.user=95;pVisit.suiters=[[16,40],[14,35],[12,30]];
  pOffer.name='Native Offer Test';pVisit.name='Native Visit Test';

  // Board priority and a real pending scholarship offer.
  assert.equal(V2.setBoard(pOffer.id,true,'HIGH').ok,true);assert.equal(pOffer.board,1);
  assert.equal(V2.setPriority(pOffer.id,'NORMAL').ok,true);assert.equal(V2.view().prospects[String(pOffer.id)].priority,'NORMAL');
  const offered=V2.offerScholarship(pOffer.id);assert.equal(offered.ok,true);assert.equal(offered.committed,false);assert.equal(pOffer.status,0);
  assert.equal(V2.state().offers[String(pOffer.id)].status,'pending');assert.equal(pOffer.board,1);

  // Scouting accuracy levels spend native recruiting hours and change p.scout at verified level.
  const spent0=Number(pool.user.spent)||0;
  const s1=V2.scoutProspect(pOffer.id);assert.equal(s1.ok,true);assert.equal(s1.level,1);assert.equal(s1.accuracy,40);assert.equal(pOffer.scout,1);assert.equal(pool.user.spent,spent0+5);
  const s2=V2.scoutProspect(pOffer.id);assert.equal(s2.ok,true);assert.equal(s2.level,2);assert.equal(s2.accuracy,75);assert.equal(pOffer.scout,1);
  const s3=V2.scoutProspect(pOffer.id);assert.equal(s3.ok,true);assert.equal(s3.level,3);assert.equal(s3.accuracy,100);assert.equal(pOffer.scout,2);assert.equal(pool.user.spent,spent0+15);
  const expected=V2.ratingOf(pOffer);assert.equal(s3.report.trueStars,expected.trueStars);assert.equal(JSON.stringify(s3.report.potential),JSON.stringify(expected.pots.map(v=>[v,v])));
  const report=V2.scoutingReport(pOffer.id);assert.equal(report.accuracy,100);assert.ok(report.expectedNil>0);

  // NIL budget reserves, releases and reserves again in the native-era year.
  const n1=V2.nilOffer(pOffer.id,150000);assert.equal(n1.ok,true);assert.equal(V2.nilBudget().used,150000);assert.equal(V2.nilBudget().available,V2.nilBudget().total-150000);
  const n0=V2.withdrawNil(pOffer.id);assert.equal(n0.ok,true);assert.equal(V2.nilBudget().used,0);assert.equal(V2.state().nil.ledger[String(pOffer.id)].status,'released');
  const n2=V2.nilOffer(pOffer.id,120000);assert.equal(n2.ok,true);assert.equal(V2.nilBudget().used,120000);

  // Official visit books into the native visit plan and resolves through a real Core.week rollover.
  const region=V2.regionOf(pVisit.st);const beforePts=V2.state().pipelines[region]?.points||0;
  const booked=V2.bookVisit(pVisit.id,5);assert.equal(booked.ok,true,booked.reason||'');assert.ok(pool.user.visits.includes(pVisit.id));assert.equal(pool.user.visitWk[pVisit.id],5);
  master.gmlweek=5;const weekReport=e.R.runWeek(master);master.gmlweek=6;
  e.listeners['recruiting-v2'].after({master,week:5,year:1});
  assert.ok(weekReport.visits.some(v=>v.id===pVisit.id));
  const vRec=V2.state().visits[String(pVisit.id)];assert.equal(vRec.status,'completed');assert.ok(vRec.gain>0);assert.equal(vRec.awarded,true);assert.ok(pool.prospects.find(p=>p.id===pVisit.id).visit===5);
  assert.ok((V2.state().pipelines[region]?.points||0)>=beforePts+3);
  assert.equal(V2.state().lastAdvance.kind,'week');assert.equal(V2.state().lastAdvance.visits,weekReport.visits.length);
  const evBefore=JSON.stringify(V2.state().lastAdvance);e.listeners['recruiting-v2'].after({master,week:5,year:1});assert.equal(JSON.stringify(V2.state().lastAdvance),evBefore);

  // Close the offer into a real commitment and sign the class through the real core.
  pOffer.user=95;assert.equal(V2.commitProspect(pOffer.id).ok,true);assert.equal(pOffer.status,1);assert.equal(pOffer.to,10);
  assert.equal(V2.runSigningDay().ok,false);
  pool.stage='offerday';
  const signed=V2.runSigningDay();assert.equal(signed.ok,true,signed.reason||'');
  const userSigned=pool.prospects.filter(p=>p.status===2&&p.to===10);
  assert.ok(userSigned.length>=1);assert.equal(pOffer.status,2);assert.equal(pOffer.to,10);
  const hist=V2.state().history.at(-1);assert.equal(hist.year,1);assert.equal(hist.classSize,userSigned.length);assert.ok(hist.signees.some(x=>x.id===pOffer.id));
  assert.equal(V2.state().nil.ledger[String(pOffer.id)].status,'signed');assert.equal(V2.state().offers[String(pOffer.id)].signed,true);
  assert.ok((V2.state().pipelines[V2.regionOf(pOffer.st)].points)>24);
  assert.equal(V2.runSigningDay().reason,'CLASS ALREADY SIGNED');
  const realScore=Core.classScore(userSigned);assert.equal(hist.score,realScore);

  // Save field round trip keeps V2 state and the native pool identity.
  const savedText=e.save();assert.ok(savedText.length>50);
  const pool2=Core.decode(Core.encode(pool));
  const e2=boot({calendarYear:2026,pool:pool2});e2.load(savedText);
  const st=e2.V2.state();const v2View=e2.V2.view();
  assert.equal(e2.V2.status(),'recruiting-v2-connected');
  assert.equal(st.board[String(pOffer.id)].priority,'HIGH');assert.equal(st.offers[String(pOffer.id)].status,'accepted');
  assert.equal(st.scouts[String(pOffer.id)].level,3);assert.equal(st.nil.ledger[String(pOffer.id)].status,'signed');
  assert.equal(st.history.length,1);assert.equal(st.history[0].classSize,hist.classSize);
  assert.equal(v2View.prospects[String(pOffer.id)].scout.accuracy,100);assert.equal(pool2.prospects.find(p=>p.id===pOffer.id).scout,2);
 });

 test('recruiting 2.0 era rules clamp native options and block portal and NIL before their eras',()=>{
  const e=boot({calendarYear:2014});const {V2,pool,Core}=e;
  const era=V2.eraRules(2014);assert.equal(era.portal,false);assert.equal(era.nil,false);assert.equal(era.earlySigning,false);assert.equal(era.signingDayLabel,'FEBRUARY SIGNING DAY');
  assert.ok(era.restrictions.length>=3);assert.equal(V2.eraRules(2017).earlySigning,true);assert.equal(V2.eraRules(2018).portal,true);assert.equal(V2.eraRules(2021).nil,true);
  const v=V2.view();assert.equal(v.era.year,2014);assert.equal(v.nil.allowed,false);assert.equal(v.nil.total,0);assert.equal(v.signingDay.label,'FEBRUARY SIGNING DAY');
  assert.equal(Core.options({}).visitCap,5);
  const p=pool.prospects.find(x=>x.status===0&&x.kind!=='T');
  assert.equal(V2.nilOffer(p.id,50000).reason,'NIL OFFERS ARE OFF BEFORE 2021');
  const tr=pool.prospects.find(x=>x.status===0&&x.kind==='T')||pool.prospects[2];
  if(tr.kind!=='T'){tr.kind='T';tr.from=16;}
  assert.equal(V2.offerScholarship(tr.id).reason,'TRANSFER PORTAL IS OFF BEFORE 2018');
  assert.equal(e.R.portalOn(e.master),false);
  assert.equal(e.R.portalOpen(e.master),0);
  pool.stage='offerday';
  const signed=V2.runSigningDay();assert.equal(signed.ok,true,signed.reason||'');
  assert.equal(V2.view().signingDay.label,'FEBRUARY SIGNING DAY');
 });
}
