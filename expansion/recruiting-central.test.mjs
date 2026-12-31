import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=f=>readFileSync(new URL('./'+f,import.meta.url),'utf8');
function setup(){
 const schools=[
  {uid:10,name:'Test University',tla:'TU',open:5,prestige:72,conference:1},
  {uid:20,name:'Rival University',tla:'RU',open:4,prestige:80,conference:1},
  {uid:30,name:'Third College',tla:'TC',open:3,prestige:55,conference:2}
 ];
 const pool={v:1,year:3,seed:9,week:4,stage:'season',user:{uid:10,spent:80,bank:0,alloc:{},visits:[1]},prospects:[
  {id:1,name:'Alpha Recruit',pos:'QB',stars:5,bars:[7,6,8,7],pots:[9,8,9,8],dev:2,st:'OH',prefs:['prestige','playing'],status:0,to:-1,user:80,suitors:[[20,60],[30,40]],visit:4,board:1,scout:2},
  {id:2,name:'Beta Commit',pos:'WR',stars:4,bars:[5,5,6,5],pots:[8,8,9,8],dev:1,st:'TX',prefs:['home','winning'],status:1,to:20,user:10,suitors:[[20,85]],visit:0,board:0,scout:0},
  {id:3,name:'Gamma Transfer',pos:'DL',stars:3,bars:[4,5,4,4],pots:[7,8,7,7],dev:1,st:'FL',prefs:['playing','atmosphere'],status:0,to:-1,user:45,suitors:[[20,50]],visit:0,board:0,scout:1,kind:'T',from:20,age:20,ref:'p3'},
  {id:4,name:'Delta Kicker',pos:'K',stars:2,bars:[3,3,4,3],pots:[5,6,6,5],dev:0,st:'CA',prefs:['home','stability'],status:2,to:10,user:100,suitors:[[30,20]],visit:0,board:0,scout:2}
 ]};
 let opened=null;
 const root={
  RBC27:{master:()=>({gmlco_mode:true,gmlqb_mode:0,gmlyear:3,gmlweek:4})},
  RBC27Recruiting:{active:()=>true,pool:()=>pool,schools:()=>schools,seasonHours:()=>({left:120,total:200}),homeGames:()=>[{week:5,opp:'RIV'}],portalOn:()=>true,needs:()=>[{pos:'QB',start:1,depth:1,leaving:2,have:3,signed:1}]},
  RBC27RecruitCore:{classScore:list=>list.reduce((n,p)=>n+p.stars*10,0),scouted:p=>p.scout>=2?p.pots.map(v=>[v,v]):null,PREF_LABEL:{prestige:'PRESTIGE',playing:'PLAYING TIME',home:'CLOSE TO HOME',winning:'WINNING',atmosphere:'GAME DAY',stability:'COACH STABILITY'}},
  RBC27RecruitScreen:{open:mode=>{opened=mode;return true;}}
 };
 runInNewContext(read('recruiting-central.js'),{window:root,console});
 return {root,R:root.RBURecruitingCentral,pool,schools,getOpened:()=>opened};
}
test('recruiting central reads the shared native pool, ranks, needs and visits',()=>{
 const {R,pool}=setup();
 assert.equal(R.active(),true);assert.equal(R.canOpen(),false);assert.equal(R.open(),false);
 const s=R.snapshot();
 assert.equal(s.year,3);assert.equal(s.week,4);assert.equal(s.stageLabel,'IN SEASON');assert.equal(s.team.name,'Test University');assert.equal(s.team.open,5);
 assert.equal(s.hours.left,120);assert.equal(s.hours.total,200);assert.equal(s.prospects.length,4);
 const a=s.prospects.find(p=>p.name==='Alpha Recruit'),b=s.prospects.find(p=>p.name==='Beta Commit'),g=s.prospects.find(p=>p.name==='Gamma Transfer'),d=s.prospects.find(p=>p.name==='Delta Kicker');
 assert.equal(a.natRank,1);assert.equal(a.posRank,1);assert.equal(a.stateRank,1);assert.equal(a.interest,80);assert.equal(a.board,true);assert.equal(a.statusLabel,'OPEN');
 assert.equal(a.topRival,undefined);assert.deepEqual(Array.from(a.suitors,s2=>s2.short),['TU','RU','TC']);assert.equal(a.suitors[0].interest,80);assert.equal(a.chance.pct,77);assert.equal(a.chance.range,12);assert.ok(a.chance.label.includes('ESTIMATE 77% (+/-12)'));
 assert.deepEqual(Array.from(a.bars),[7,6,8,7]);assert.deepEqual(Array.from(a.pots),[9,8,9,8]);assert.equal(a.scout,2);
 assert.equal(b.pots,null);assert.equal(b.statusLabel,'COMMITTED');assert.equal(b.toName,'Rival University');assert.equal(b.isUser,false);
 assert.equal(g.kind,'TRANSFER');assert.equal(g.fromName,'Rival University');assert.equal(g.region,'SOUTH');assert.equal(g.chance.pct,42);
 assert.equal(d.statusLabel,'SIGNED');assert.equal(d.isUser,true);assert.equal(d.chance.pct,100);assert.equal(d.chance.range,0);
 assert.equal(R.regionOf('OH'),'MIDWEST');assert.equal(R.regionOf('TX'),'SOUTH');assert.equal(R.regionOf('ON'),'INTERNATIONAL');
 assert.deepEqual(Array.from(s.visits,p=>p.name),['Alpha Recruit']);assert.equal(s.needs[0].pos,'QB');assert.equal(s.userRank.uid,10);assert.equal(s.rankings[0].short,'RU');assert.equal(s.rankings[0].natRank,1);assert.equal(s.rankings[0].confRank,1);
 assert.equal(s.rankings.find(x=>x.uid===10).commits,1);assert.equal(s.rankings.find(x=>x.uid===10).blueChips,0);
 assert.equal(pool.prospects.length,4);
});
test('recruiting filters, state map and rankings use real pool values',()=>{
 const {R}=setup(),s=R.snapshot();
 assert.deepEqual(Array.from(R.filterProspects(s.prospects,{tab:'NATIONAL'}),p=>p.name),['Alpha Recruit','Beta Commit','Delta Kicker']);
 assert.deepEqual(Array.from(R.filterProspects(s.prospects,{tab:'PORTAL'}),p=>p.name),['Gamma Transfer']);
 assert.deepEqual(Array.from(R.filterProspects(s.prospects,{stars:'5'}),p=>p.name),['Alpha Recruit']);
 assert.deepEqual(Array.from(R.filterProspects(s.prospects,{pos:'K'}),p=>p.name),['Delta Kicker']);
 assert.deepEqual(Array.from(R.filterProspects(s.prospects,{state:'OH'}),p=>p.name),['Alpha Recruit']);
 assert.deepEqual(Array.from(R.filterProspects(s.prospects,{region:'SOUTH'}),p=>p.name),['Beta Commit','Gamma Transfer']);
 assert.deepEqual(Array.from(R.filterProspects(s.prospects,{status:'COMMITTED'}),p=>p.name),['Beta Commit']);
 assert.deepEqual(Array.from(R.filterProspects(s.prospects,{sort:'name'}),p=>p.name),['Alpha Recruit','Beta Commit','Delta Kicker','Gamma Transfer']);
 assert.deepEqual(Array.from(R.filterProspects(s.prospects,{sort:'interest'}),p=>p.name),['Delta Kicker','Alpha Recruit','Gamma Transfer','Beta Commit']);
 const rg=R.regions(s.prospects);assert.equal(rg.find(r=>r.region==='MIDWEST').prospects,1);assert.equal(rg.find(r=>r.region==='SOUTH').prospects,2);assert.equal(rg.find(r=>r.region==='WEST').prospects,1);
 const idx=R.stateIndex(s.prospects);assert.equal(idx.OH.prospects,1);assert.equal(idx.TX.committed,1);assert.equal(idx.CA.prospects,1);
 assert.deepEqual(Array.from(R.rankings(),r=>r.short),['RU','TU']);
 assert.equal(R.needs().length,1);assert.deepEqual(Array.from(R.POS).length,12);assert.equal(R.STATE_CODES.length,51);
});
test('recruiting central opens the native recruiting actions and has pixel UI wiring',()=>{
 const {root,R,pool}=setup();
 assert.equal(R.openNative(),true);assert.equal(root.RBURecruitingCentral.openNative(),true);
 let opened=null;root.RBC27RecruitScreen={open:m=>{opened=m;return true;}};
 assert.equal(R.openNative(),true);assert.equal(opened,'season');
 pool.stage='signing';assert.equal(R.openNative(),true);assert.equal(opened,'offseason');
 root.RBC27.master=()=>({gmlco_mode:true,gmlqb_mode:1});assert.equal(R.active(),false);assert.equal(R.canOpen(),false);
 const src=read('recruiting-central.js'),patch=read('patch-broadcast-settings.mjs'),pages=readFileSync(new URL('../.github/workflows/pages.yml',import.meta.url),'utf8');
 for(const m of ['RBUBoot,monospace','image-rendering:pixelated','border-radius:0!important','data-rbu-recruiting','aria-pressed','RECRUITING CENTRAL','US RECRUITING MAP','TRANSFER PORTAL','RBC27RecruitScreen','RBC27Recruiting','RBC27RecruitCore','SCHOLARSHIPS','TEAM RECRUITING RANKINGS','OPEN RECRUITING ACTIONS','prefers-reduced-motion'])assert.ok(src.includes(m),m);
 assert.match(src,/role.*status/);assert.match(src,/setAttribute\('aria-label'/);assert.match(src,/dialog.rbu-recruiting-pixel/);
 assert.match(src,/\.rc-item/);assert.match(src,/\.rc-map/);
 assert.doesNotMatch(patch,/slot: "RecruitingCentral"/);const nav=read("coach-dashboard.js");assert.match(nav,/RBURecruitingCentral\?\.open/);assert.match(nav,/RBURecruitingCentral\?\.canOpen/);
 assert.ok(pages.includes('js/expansion-recruiting-central.js"></script>'),'workflow loads recruiting central script');
});
test('recruiting central reads recruiting 2.0 state and wires real actions',()=>{
 const {root,R,pool}=setup();
 const era={year:2026,portal:true,nil:true,earlySigning:true,officialVisitLimit:5,signingLabel:'EARLY SIGNING PERIOD',signingDayLabel:'EARLY SIGNING DAY',portalLabel:'TRANSFER PORTAL',restrictions:[]};
 const view={homeRegion:'MIDWEST',era,
  pipelines:[{region:'MIDWEST',tier:2,points:24,nextAt:48,commits:0,signings:0,visits:0,isHome:true,weeklyBonus:1}],
  nil:{allowed:true,year:3,total:1200000,used:50000,available:1150000,engaged:true,ledger:[{id:1,key:'1',name:'Alpha Recruit',pos:'QB',amount:50000,status:'active',year:3,week:4}],steps:[50000,150000,300000]},
  scholarships:{open:5,used:1,left:4},
  signingDay:{era,label:'EARLY SIGNING DAY',period:'EARLY SIGNING PERIOD',canRun:false,commits:2,unsigned:1,signed:1,availableSpots:4,latest:null,history:[]},
  prospects:{
   '1':{offerStatus:'PENDING',offer:{id:1,status:'pending'},nilAmount:50000,nil:{amount:50000,status:'active'},scout:{level:1,label:'REGIONAL REPORT',accuracy:40,potential:[[7,9],[6,8],[7,9],[6,8]],starsRange:[3,5],gem:null},pipeline:{region:'MIDWEST',tier:2,points:24,nextAt:48,isHome:true,weeklyBonus:1},priority:'HIGH',stability:null,visit:{status:'booked',week:5,gain:0}},
   '4':{offerStatus:'ACCEPTED',offer:{id:4,status:'accepted'},nilAmount:0,nil:null,scout:{level:3,label:'VERIFIED REPORT',accuracy:100,potential:[[5,5],[6,6],[6,6],[5,5]],starsRange:[2,2],trueStars:2,gem:null},pipeline:{region:'WEST',tier:1,points:10,nextAt:24,isHome:false,weeklyBonus:0.4},priority:null,stability:76,visit:null}
  },
  events:[{t:'offer',label:'SCHOLARSHIP OFFERED',name:'Alpha Recruit',year:3,week:4}]};
 root.RBURecruitingV2={view:()=>view};
 const s=R.snapshot();
 assert.equal(s.v2Connected,true);assert.equal(s.homeRegion,'MIDWEST');assert.equal(s.era.signingLabel,'EARLY SIGNING PERIOD');
 assert.equal(s.nil.total,1200000);assert.equal(s.nil.available,1150000);assert.equal(s.pipelines[0].region,'MIDWEST');assert.equal(s.signingDay.label,'EARLY SIGNING DAY');assert.equal(s.team.scholarships.left,4);
 const a=s.prospects.find(p=>p.name==='Alpha Recruit'),d=s.prospects.find(p=>p.name==='Delta Kicker');
 assert.equal(a.offerStatus,'PENDING');assert.equal(a.nilAmount,50000);assert.equal(a.scoutAccuracy,40);assert.equal(a.pipeline.region,'MIDWEST');assert.equal(a.priority,'HIGH');assert.equal(a.visitState.status,'booked');
 assert.equal(d.offerStatus,'ACCEPTED');assert.equal(d.scoutAccuracy,100);assert.equal(d.stability,76);assert.equal(d.pipeline.region,'WEST');
 view.prospects['1'].offerStatus='ACCEPTED';view.nil.available=1100000;view.nil.used=100000;
 const s2=R.snapshot();assert.equal(s2.prospects.find(p=>p.name==='Alpha Recruit').offerStatus,'ACCEPTED');assert.equal(s2.nil.used,100000);
 const src=read('recruiting-central.js'),pages=readFileSync(new URL('../.github/workflows/pages.yml',import.meta.url),'utf8');
 for(const m of ['PIPELINES','NIL BUDGET','SIGNING DAY','REGIONAL PIPELINES','SIGNING DAY COMPLETE','RUN ','setBoard','offerScholarship','revokeOffer','nilOffer','withdrawNil','scoutProspect','bookVisit','cancelVisit','decommitProspect','runSigningDay','Hidden star grade','Commitment stability','NIL offers are off','OFFER DAY: make your offer choices in the native signing screen','SIGNING DAY IS COMPLETE. RECRUITING ACTIONS ARE CLOSED UNTIL THE NEXT CLASS.'])assert.ok(src.includes(m),m);
 assert.ok(pages.includes('<script src="js/expansion-recruiting-v2.js"></script><script src="js/expansion-recruiting-central.js"></script>'),'recruiting 2.0 loads before recruiting central');
 assert.ok(pages.includes('RBU_GAME_DIR=site/retro-bowl-ultimate/game node --test expansion/recruiting-v2-native.test.mjs'));
 assert.ok(pages.includes('node --test expansion/recruiting-v2.test.mjs expansion/recruiting-central.test.mjs'));
 assert.ok(pages.includes("EXPANSION_RELEASE: '0.18.0'"));
 const regression=readFileSync(new URL('../.github/workflows/expansion-tests.yml',import.meta.url),'utf8');
 assert.ok(regression.includes('node --test expansion/recruiting-v2.test.mjs expansion/recruiting-central.test.mjs'),'regression workflow runs Recruiting 2.0 tests');
});
