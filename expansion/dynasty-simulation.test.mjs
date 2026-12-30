import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {join} from 'node:path';
import {createContext, runInContext} from 'node:vm';

const CORE_FILE='pb7bd4e3a3472db13b75d214aa17f53f420e711eb70e6bb3d8d9df99cff424289.js';
const SLOTS='QB RB WR WR WR TE OL OL OL OL OL DL DL DL DL OLB OLB MLB DB DB S S K P'.split(' ');
const gameDir=process.env.RBU_GAME_DIR||'';
const corePath=gameDir?join(gameDir,'js',CORE_FILE):'';
const available=!!corePath&&existsSync(corePath);

function rosterCsv(){
 let seed=99;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 const lines=['Team,First Name,Last Name,Age,Position,Skill1,Skill2,Speed,Stamina,PotSkill1,PotSkill2,PotSpeed,PotStamina,Tone,Team UID'];
 for(let t=0;t<32;t++)for(let i=0;i<24;i++){
  const pos=SLOTS[i],base=[3+Math.floor(rnd()*5),3+Math.floor(rnd()*5),3+Math.floor(rnd()*5),3+Math.floor(rnd()*5)],pot=base.map(v=>Math.min(10,v+Math.floor(rnd()*4))),age=21+Math.floor(rnd()*13);
  lines.push(['Team'+t,'First'+t+'_'+i,'Last'+t+'_'+i,age,pos,...base,...pot,Math.floor(rnd()*3),900000+t].join(','));
 }
 return lines.join('\n');
}
test('20-season native franchise simulation keeps schedules, rosters, cap, drafts, playoffs and history healthy with Dynasty Intelligence',{skip:!available,timeout:300000},()=>{
 const coreCode=readFileSync(corePath,'utf8');
 assert.ok(coreCode.includes('RBC27DynastyIntel.lineupFor'),'Build must run patch-cpu-depth.mjs before the simulation test');
 assert.ok(coreCode.includes('RBC27DynastyIntel.beforeDraftPick'),'Build must run patch-front-office.mjs before the simulation test');
 assert.ok(coreCode.includes('RBC27DynastyIntel.draftReserveExtra'),'Build must run the current patch-front-office.mjs before the simulation test');
 const mods={};let S=null;
 const root={console,setInterval,clearInterval,Date,Math,JSON,RBC27:{online:()=>false,modifiers:name=>mods[name]||(mods[name]={add:(owner,fn)=>{mods[name].fn=fn;}})},RBC27ProLeague:{state:()=>S,team:i=>'Club '+(i+1),code:i=>'T'+(i+1)}};
 root.window=root;createContext(root);runInContext(coreCode,root);
 const C=root.RBC27FranchiseCore;assert.ok(C);
 runInContext(readFileSync(new URL('./front-office.js',import.meta.url),'utf8'),root);
 runInContext(readFileSync(new URL('./dynasty-intelligence.js',import.meta.url),'utf8'),root);
 const I=root.RBC27DynastyIntel;assert.ok(I);assert.equal(typeof mods['proLeague.advanced']?.fn,'function');
 const active=r=>r.filter(p=>p&&!p.retired&&p.years>0);
 const stat=(s,id)=>{const r=active(s.teams[id]);return {count:r.length,payroll:C.payroll(r),cap:C.ceiling(s,id)};};
 function validateSave(stage){
  assert.doesNotThrow(()=>C.validate(S),'validate at '+stage);
  const seen=new Set();
  for(let c=0;c<32;c++){
   const a=active(S.teams[c]);assert.ok(a.length>=24&&a.length<=30,stage+' club '+c+' active '+a.length);
   for(const p of S.teams[c]){assert.ok(!seen.has(p.id),stage+' duplicate player '+p.id);seen.add(p.id);}
  }
  for(const p of S.market||[])assert.ok(typeof p.id==='number','market player id');
  const ovrs=S.teams.flatMap(r=>active(r).map(p=>p.ovr));const avg=ovrs.reduce((n,v)=>n+v,0)/ovrs.length;const max=Math.max(...ovrs);
  assert.ok(avg>=66&&avg<=88,stage+' league average OVR '+avg.toFixed(1));
  assert.ok(max<=99,stage+' max OVR '+max);
  for(let c=0;c<32;c++){const x=stat(S,c);assert.ok(x.payroll<=x.cap+0.01,stage+' cap over club '+c+' '+x.payroll+'>'+x.cap);}
  // Every scheduled regular-season week is coherent, and every club has 17 games: 6 division and 12 conference.
  for(const week of S.weeks.slice(0,18)){
   assert.ok(week.length===12||week.length===16,'regular week game count '+week.length);
   const ids=new Set();for(const g of week){assert.ok(Number.isInteger(g.home)&&Number.isInteger(g.away)&&g.home!==g.away&&g.home>=0&&g.home<32&&g.away>=0&&g.away<32,'game teams');assert.ok(!ids.has(g.home)&&!ids.has(g.away),'club plays twice in one week');ids.add(g.home);ids.add(g.away);}
  }
  for(let id=0;id<32;id++){
   let total=0,div=0,conf=0;const vsDiv={};
   for(const week of S.weeks.slice(0,18))for(const g of week){if(g.home!==id&&g.away!==id)continue;const o=g.home===id?g.away:g.home;total++;if(Math.floor(o/4)===Math.floor(id/4)){div++;vsDiv[o]=(vsDiv[o]||0)+1;}if(Math.floor(o/16)===Math.floor(id/16))conf++;}
   assert.equal(total,17,'club '+id+' regular games');assert.equal(div,6,'club '+id+' division games');assert.equal(conf,12,'club '+id+' conference games');
   const rivals=[0,1,2,3].map(x=>Math.floor(id/4)*4+x).filter(x=>x!==id);for(const r of rivals)assert.equal(vsDiv[r]||0,2,'club '+id+' vs division rival '+r);
  }
  return {avg,max};
 }
 C.loadRosterCsv(rosterCsv());S=C.create(0,'Sim Coach',20261230,2,0);
 I.afterWeek({state:S});
 const seasonStats=[];let depthChecks=0,depthDiffs=0,totalPicks=0,postSeasonSyncMs=0,postSeasonSyncMax=0,draftStories=0,champStories=0,compDraftSlots=0,maxPickLog=0,multiYearDraftTrades=0,draftTradesWithFuturePicks=0,waiverClaimsSeen=0,psPromotionsSeen=0;
 for(let season=1;season<=20;season++){
  assert.equal(S.phase,'season');assert.equal(S.week,1);assert.equal(S.year,season);
  const start=validateSave('season '+season+' start');
  assert.equal(S.weeks.length,18,'week list at start');
  let seeds=null,regularWeeks=0,playoffShape=null;
  while(S.phase==='season'){
   C.advance(S);
   assert.equal(typeof mods['proLeague.advanced'].fn,'function');mods['proLeague.advanced'].fn(null,{state:S});
   if(S.phase==='season'&&S.week>=2&&S.week<=18){
    regularWeeks++;
    for(let c=0;c<32;c++){const a=active(S.teams[c]);assert.ok(a.length>=24&&a.length<=30,'week '+S.week+' club '+c+' roster '+a.length);}
    const st=I.ensure(S);
    for(let c=1;c<32;c++){
     if(!st.depth[c])continue;
     const forced=I.lineupFor(S,c);if(!forced)continue;
     const native=C.lineup(S,c);assert.equal(native.length,24);
     assert.deepEqual(native.map(p=>p.id),forced.map(p=>p.id),'native lineup uses Dynasty depth override');
     depthChecks++;
     const base=C.starters(active(S.teams[c])).map(p=>p.id);
     if(base.join(',')!==forced.map(p=>p.id).join(','))depthDiffs++;
    }
    validateSave('season '+season+' week '+S.week);
   }
   if(S.week===19&&S.phase==='season'){
    assert.ok(Array.isArray(S.seeds)&&S.seeds.length===2,'seeds set at week 19');
    for(let conf=0;conf<2;conf++){
     assert.equal(S.seeds[conf].length,7,'seven seeds per conference');
     assert.equal(new Set(S.seeds[conf]).size,7,'unique seeds');
     for(const id of S.seeds[conf]){assert.ok(id>=conf*16&&id<conf*16+16,'seed stays in conference');}
     const divisions=new Set(S.seeds[conf].slice(0,4).map(id=>Math.floor(id/4)));
     assert.equal(divisions.size,4,'four division winners seeded first');
    }
    seeds=S.seeds.map(x=>x.slice());
   }
   if(S.phase==='renew'){
    assert.equal(S.week,22);
    playoffShape=Array.from(S.weeks.slice(18),w=>w.length);
    assert.deepEqual(playoffShape,[6,4,2,1],'wild card, divisional, conference, final');
    const pool=new Set(S.seeds.flat());
    for(const week of S.weeks.slice(18))for(const g of week){assert.ok(pool.has(g.home)&&pool.has(g.away),'playoff team qualified');}
    const hist=S.history[S.history.length-1];assert.equal(hist.year,season);assert.ok(pool.has(hist.champ),'champion came from qualified seeds');
    assert.ok(I.ensure(S).finalized[season],'season finalized');
    assert.ok(I.ensure(S).seasons.some(x=>x.year===season&&x.champion===hist.champ),'season history recorded');
    assert.ok(I.news('championship').some(n=>n.year===season),'championship story for season '+season);champStories++;
   }
  }
  assert.equal(regularWeeks,17,'17 regular-season advances per season');assert.ok(seeds,'seeds captured');
  // Draft class of 260, all regular plus compensatory slots resolved, user picks legally, picks logged once each.
  const preDraft=I.ensure(S),compBefore=(preDraft.compPicks||[]).filter(c=>Number(c.year)===Number(S.year));compDraftSlots+=compBefore.length;
  C.draft(S);
  assert.equal(S.phase,'draft');assert.equal(S.board.length+S.pick,260,'draft class has 260 prospects');
  let guard=0;
  while(S.phase==='draft'){
   if(!C.draftRound(S)){C.continueDraft(S);if(S.phase!=='draft')break;}
   else{
    const p=S.board[0],opt=C.draftOption(S,p,S.user);assert.ok(opt,'draft option exists');
    C.select(S,p.id,opt.release?opt.release.id:null);
   }
   assert.ok(++guard<100,'draft loop guard');
  }
  const picks=S.picks||[],pickIdx=new Set(),pickPlayers=new Set();
  assert.ok(picks.length>=150&&picks.length<=224+32,'draft picks made '+picks.length);
  for(const row of picks){assert.ok(row.length===3);assert.ok(row[0]>=0&&row[0]<224+32&&!pickIdx.has(row[0]),'pick slot unique');assert.ok(row[1]>=0&&row[1]<32,'pick club');assert.ok(!pickPlayers.has(row[2]),'drafted player unique');pickIdx.add(row[0]);pickPlayers.add(row[2]);}
  assert.ok(picks.some(r=>r[1]===0),'user club drafted players');totalPicks+=picks.length;maxPickLog=Math.max(maxPickLog,picks.length);
  const postDraft=I.ensure(S),newDraftTrades=(postDraft.draftTrades||[]).filter(t=>Number(t.year)===Number(season));
  for(const tr of newDraftTrades){if(tr.futurePicks&&tr.futurePicks.length)draftTradesWithFuturePicks++;const ys=new Set([tr.currentPick.year,tr.swapPick.year].concat((tr.futurePicks||[]).map(p=>p.year)));if(ys.size>=2)multiYearDraftTrades++;}
  assert.equal(S.year,season+1);assert.equal(S.phase,'season');assert.equal(S.week,1);
  assert.equal(S.seeds.length,0,'seeds reset for next season');
  const t0=Date.now();I.afterWeek({state:S});const ms=Date.now()-t0;postSeasonSyncMs+=ms;if(ms>postSeasonSyncMax)postSeasonSyncMax=ms;
  assert.ok(I.news('draft').some(n=>n.year===season+1),'draft story for season '+(season+1));draftStories++;
  const after=validateSave('season '+(season+1)+' start');
  const st=I.ensure(S);
  seasonStats.push({year:season,avg:after.avg,max:after.max,minRoster:Math.min(...S.teams.map(r=>active(r).length)),maxRoster:Math.max(...S.teams.map(r=>active(r).length)),picks:picks.length,hof:st.hof.length,trades:st.trades.length,tx:st.transactions.length,news:st.news.length,kb:Math.round(JSON.stringify(S).length/1024)});
 }
 assert.equal(S.history.length,20);assert.equal(S.year,21);
 const st=I.ensure(S);
 assert.equal(st.seasons.length,20);assert.ok(st.hof.length>0&&st.hof.length<=80,'Hall of Fame has inductees and stays bounded');
 assert.equal(new Set(st.hof.map(h=>h.playerId)).size,st.hof.length,'unique Hall of Fame players');
 assert.ok(st.hof.every(h=>h.year>=1&&h.year<=20,'HOF induction year'));
 assert.ok(st.hof.every(h=>h.ovr>=72&&h.pos&&h.team),'HOF entries carry player facts');
 assert.ok(st.news.length<=120,'news capped');assert.ok(st.hof.length<=80);assert.ok(st.trades.length<=40&&st.transactions.length<=80&&st.depthMoves.length<=80);
 assert.ok(st.depthMoves.length>0,'CPU depth moves happened');assert.ok(depthChecks>0,'patched native lineup used depth overrides');assert.ok(depthDiffs>0,'depth overrides differed from raw starters');
 assert.ok(st.transactions.length>0,'front-office moves logged');assert.ok(st.trades.length>0,'CPU trades executed');
 assert.ok(st.depthMoves.some(m=>m.type==='youth'||m.type==='performance'||m.type==='injury'),'depth decisions came from real events');
 assert.equal(draftStories,20,'draft stories generated every season');assert.equal(champStories,20,'championship stories generated every season');
 assert.ok(I.news('draft').length>0&&I.news('championship').length>0,'recent draft and title stories retained');
 assert.ok(I.news('rankings').length>0&&I.news('awards').length>0,'rankings and awards stories generated');
 const champs=new Set(st.seasons.map(x=>x.champion).filter(x=>x!=null));assert.ok(champs.size>=2,'multiple champions in 20 seasons');
 const tiers=new Set();for(const arr of Object.values(st.teamHistory))for(const x of arr)tiers.add(x.tier);assert.ok(tiers.size>=3,'teams move through contention and rebuild tiers');
 assert.ok(st.teamHistory.every(arr=>arr.length===20),'20 seasons of team history per club');
 assert.ok(totalPicks>=3000&&totalPicks<=20*224,'total drafted players across 20 classes');
 const first=seasonStats[0],last=seasonStats[19];
 assert.ok(last.kb<700,'save file growth bounded: '+last.kb+'KB');
 assert.ok(last.kb-seasonStats[9].kb<90,'save growth slows after early seasons');
 for(const row of seasonStats){assert.ok(row.minRoster>=24&&row.maxRoster<=30,'season-start roster bounds '+row.year);assert.ok(row.avg>=66&&row.avg<=88,'average rating bound '+row.year);}
 assert.ok(Math.abs(last.avg-seasonStats[9].avg)<=4&&last.max<=99,'no runaway rating inflation '+seasonStats.map(x=>x.avg.toFixed(1)).join(','));
 assert.ok(postSeasonSyncMs<20000,'CPU management cost per season is bounded ('+Math.round(postSeasonSyncMs)+'ms total, max '+postSeasonSyncMax+'ms)');
 const fo=st.foCounts||{},practiceClubs=Object.keys(st.practiceSquad||{}).length;
 assert.ok((fo.faSignings||0)>=50,'CPU free-agency signings happened');assert.ok((fo.practiceSignings||0)>=50,'CPU clubs signed practice-squad players');assert.ok((fo.practicePromotions||0)>=5,'practice-squad players were promoted to active rosters');
 assert.ok((fo.waiversPlaced||0)>=20&&(fo.waiverClaims||0)>=5,'waiver wire produced real claims');assert.ok(st.waiverWire.length<=40,'waiver wire stays bounded');assert.ok(practiceClubs>0&&st.practiceMoves.length<=80,'practice squads persist and move logs stay bounded');
 assert.ok((fo.fifthYearExercised||0)>0&&(fo.fifthYearDeclined||0)>0,'fifth-year options were both exercised and declined');assert.ok((fo.transitionTags||0)>0&&st.tagLog.length>0&&st.optionLog.length>0,'transition tags and option decisions were logged');
 assert.ok((fo.compPicksAwarded||0)>=5&&compDraftSlots>0,'compensatory picks were awarded for free-agent losses');assert.ok(maxPickLog>224,'at least one draft included compensatory selections');
 assert.ok(multiYearDraftTrades>0&&draftTradesWithFuturePicks>0&&(fo.draftTrades||0)>0,'CPU live draft-day trades used multi-year picks');assert.ok(st.draftTrades.every(t=>t.seller!==S.user&&t.buyer!==S.user&&t.futurePicks.length>0),'CPU draft-day trades never involve the user club and carry future picks');
 assert.ok((fo.draftTradePicks||0)>=(fo.draftTrades||0),'draft-day trades moved current and future picks');assert.ok((fo.waiverClaims||0)>0,'waiver claims recorded');
});
