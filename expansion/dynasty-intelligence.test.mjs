import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=f=>readFileSync(new URL('./'+f,import.meta.url),'utf8');
const SLOTS='QB RB WR WR WR TE OL OL OL OL OL DL DL DL DL OLB OLB MLB DB DB S S K P'.split(' ');
function fakeCore(){
 const counts=()=>{const m={};SLOTS.forEach(p=>m[p]=(m[p]||0)+1);return m;};
 return {
  starters(roster){const active=roster.filter(p=>p&&!p.retired&&p.years>0),need=counts(),out=[];for(const pos of SLOTS){if(!need[pos])continue;need[pos]--;const list=active.filter(p=>p.pos===pos).sort((a,b)=>b.ovr-a.ovr);if(!list.length)return [];out.push(list[0]);}return out;},
  needs(roster){const need=counts(),have={};for(const p of roster||[])if(p&&!p.retired&&p.years>0)have[p.pos]=(have[p.pos]||0)+1;const out=[];for(const pos of SLOTS)if((have[pos]||0)<need[pos])for(let i=have[pos]||0;i<need[pos];i++)out.push(pos);return out;},
  payroll(roster){return (roster||[]).filter(p=>p&&!p.retired&&p.years>0).reduce((n,p)=>n+(Number(p.salary)||0),0);},
  ceiling(){return 250;},
  fill(s,roster){const need=this.needs(roster);let id=s.nextId||9000;for(const pos of need){roster.push({id:id++,name:'Replacement '+pos+' '+id,pos,age:23,ovr:62,salary:2,years:2,retired:false});}s.nextId=id;},
  freeAgent(s,p){return p;},
  table(s){const rows=Array.from({length:32},()=>({w:0,l:0,t:0,diff:0}));for(const week of s.weeks||[])for(const g of week||[]){if(!g||g.h==null||g.a==null)continue;const hi=rows[g.home],ai=rows[g.away];hi.diff+=g.h-g.a;ai.diff+=g.a-g.h;if(g.h>g.a){hi.w++;ai.l++;}else if(g.a>g.h){ai.w++;hi.l++;}else{hi.t++;ai.t++;}}return rows;}
 };
}
function makeState(){
 const teams=Array.from({length:32},(_,t)=>SLOTS.map((pos,i)=>({id:1000+t*100+i,name:'P'+t+'-'+pos+'-'+i,pos,age:22+(i*3+t)%14,ovr:68+(i*7+t*3)%27,salary:2+(i%5),years:1+(i%3),retired:false})));
 teams.forEach((r,t)=>{r.push({id:1000+t*100+50,name:'Reserve WR '+t,pos:'WR',age:23,ovr:70+(t%6),salary:1,years:2,retired:false});r.push({id:1000+t*100+51,name:'Reserve QB '+t,pos:'QB',age:24,ovr:73+(t%5),salary:2,years:2,retired:false});});
 const weeks=Array.from({length:18},(_,w)=>{
  if(w<2)return Array.from({length:16},(_,i)=>{const home=(i*2+w*3)%32,away=(i*2+w*3+16)%32;return {home,away,h:(home%7)+14+w,a:(away%7)+10};});
  return [];
 });
 return {seed:12345,user:0,year:2,week:3,phase:'season',teams,weeks,history:[],picks:[],rbPickTrades:[],market:[]};
}
function fakeDom(){
 const nodes=new Map();
 const make=tag=>{const e={tag,children:[],attrs:{},style:{},events:{},textContent:'',className:'',id:'',open:false,hidden:false,
  setAttribute(k,v){this.attrs[k]=String(v);if(k==='id')this.id=String(v);},getAttribute(k){return this.attrs[k];},
  appendChild(c){c.parent=this;this.children.push(c);if(c.id)nodes.set(c.id,c);return c;},removeChild(c){const i=this.children.indexOf(c);if(i>=0)this.children.splice(i,1);c.parent=null;return c;},remove(){if(this.parent)this.parent.removeChild(this);nodes.delete(this.id);},replaceChildren(...xs){this.children=xs;},
  addEventListener(k,f){this.events[k]=f;},showModal(){this.open=true;},close(){this.open=false;},getClientRects(){return [{}];}};
  return e;};
 const body=make('body'),head=make('head');
 const find=q=>{const out=[];const walk=e=>{for(const c of e.children||[]){if(q.includes('dialog.rbu-dyn-pixel')&&c.tag==='dialog'&&c.className.includes('rbu-dyn-pixel'))out.push(c);walk(c);}};walk(body);return out;};
 const document={body,head,createElement:make,getElementById:id=>nodes.get(id),querySelector:q=>find(q)[0]||null,querySelectorAll:find};
 return {document,body,head,nodes};
}
function setup(){
 const dom=fakeDom(),league=makeState(),core=fakeCore(),mods={};
 const root={document:dom.document,console,setInterval,clearInterval,RBC27:{online:()=>false,modifiers:name=>mods[name]||(mods[name]={add:(owner,fn)=>{mods[name].fn=fn;}})},RBC27ProLeague:{state:()=>league,team:i=>'Club '+(i+1),code:i=>'T'+(i+1)},RBC27FranchiseCore:core};
 runInNewContext(read('front-office.js'),{window:root,console,Date,Math,JSON,Map,Set,Number,String,Array,Object,Boolean});
 runInNewContext(read('dynasty-intelligence.js'),{window:root,console,Date,Math,JSON,Map,Set,Number,String,Array,Object,Boolean});
 return {root,I:root.RBC27DynastyIntel,FO:root.RBC27FrontOfficeCore,league,core,dom,mods};
}
test('Dynasty Intelligence loads with real state, installs hooks and opens the pixel dashboard',()=>{
 const x=setup(),{I,root,league,dom}=x;
 assert.ok(I);assert.equal(root.RBUDynastyIntel,I);assert.equal(typeof I.afterWeek,'function');
 assert.equal(root.RBC27DynastyIntel.canOpen(),true);
 assert.ok(I.sync());assert.ok(league.rbDynastyIntel);const stamp=I.sync().week;assert.equal(stamp,league.week);
 const ok=I.open();assert.equal(ok,true);const panels=dom.document.querySelectorAll('dialog.rbu-dyn-pixel');assert.equal(panels.length,1);
 const shell=panels[0].children[0];assert.equal(shell.className,'rbu-dyn-shell rbu-dyn-pixel');
 const nav=shell.children.find(c=>c.tag==='nav'); assert.deepEqual(nav.children.map(b=>b.textContent),['POWER','STORYLINES','CPU MOVES','COACHES','HISTORY','FRONT OFFICE']);
 const main=shell.children.find(c=>c.tag==='main');assert.ok(main.children.length>0);
 nav.children[1].onclick();assert.match(JSON.stringify(main.children.map(c=>c.textContent)),/STORYLINES/);
 nav.children[4].onclick();assert.match(JSON.stringify(main.children.map(c=>c.textContent)),/DYNASTY HISTORY/);
 assert.equal(I.close(),true);assert.equal(dom.document.querySelectorAll('dialog.rbu-dyn-pixel').length,0);
 assert.equal(I.open(),true);assert.equal(I.toggle(),true);assert.equal(dom.document.querySelectorAll('dialog.rbu-dyn-pixel').length,0); // toggle closes an open panel
 assert.ok(!read('dynasty-intelligence.js').includes('innerHTML'));
});
test('repairRosters fills missing slots, prevents accumulation and enforces the cap on CPU clubs only',()=>{
 const x=setup(),{I,league,core}=x;
 const userBefore=league.teams[0].map(p=>p.id).join(',');
 // CPU team 1 loses its QB and has too many extra receivers; CPU team 2 has expensive veterans.
 league.teams[1]=league.teams[1].filter(p=>p.pos!=='QB'||p.id===1000+100+23);
 const cutQB=league.teams[1][0];if(cutQB.pos==='QB')league.teams[1].shift();
 league.teams[1]=league.teams[1].filter(p=>!(p.pos==='QB'&&p.id!==1000+100+23)).slice(0,0).concat(league.teams[1]);
 // ensure no QB
 league.teams[1]=league.teams[1].filter(p=>p.pos!=='QB');
 for(let i=0;i<8;i++)league.teams[1].push({id:80000+i,name:'Extra '+i,pos:'WR',age:24,ovr:60,salary:1,years:2,retired:false});
 league.teams[2].forEach(p=>p.salary=11);
 const result=I.repairRosters(league,I.ensure(league));
 assert.ok(result.filled>=1);assert.ok(result.trimmed>=1);assert.ok(result.capCuts>=1);
 assert.equal(core.needs(league.teams[1].filter(p=>!p.retired&&p.years>0)).length,0);
 assert.ok(league.teams[1].filter(p=>!p.retired&&p.years>0).length<=30);
 assert.ok(core.payroll(league.teams[2].filter(p=>!p.retired&&p.years>0))<=250+0.01||league.teams[2].filter(p=>!p.retired&&p.years>0).length===24);
 assert.equal(league.teams[0].map(p=>p.id).join(','),userBefore);
 assert.ok(I.transactions().some(t=>t.type==='sign'));
});
test('CPU injuries and poor performance change the actual lineup, and rebuilding clubs play young reserves',()=>{
 const x=setup(),{I,league}=x;
 const state=league,Ist=I.ensure(state);Ist.seasonYear=state.year;
 const qbs=state.teams[1].filter(p=>p.pos==='QB').sort((a,b)=>b.ovr-a.ovr);
 const qb=qbs[0],backup=qbs[1];
 qb.ovr=85;backup.ovr=74;
 Ist.injuries[1]={[qb.id]:{weeks:2,pos:'QB',name:qb.name}};Ist.planWeek='';
 state.week=4;Ist.injuryWeek=''; // avoid decrement collision
 const evals=I.evaluateAll(state);
 const plan=I.planCpuDepth(state,1,Ist,evals);
 assert.ok(plan.moves.some(m=>m.type==='injury'&&m.outId===qb.id));
 const lineup=I.lineupFor(state,1);assert.equal(lineup.length,24);assert.ok(!lineup.some(p=>p.id===qb.id));assert.ok(lineup.includes(backup));
 assert.equal(I.lineupFor(state,0),null); // user depth chart stays untouched
 // Remove the injury and force a cold veteran at QB on a rebuilding team with a close young backup.
 Ist.injuries[1]={};qb.age=33;qb.ovr=76;backup.age=23;backup.ovr=74;
 const young={...backup,id:77001,name:'Young QB',age:22,ovr:74};state.teams[1].push(young);
 const evals2=I.evaluateAll(state);const rebuild=evals2[1];rebuild.tier='rebuild';I.computeRankings(state,Ist,evals2);
 const plan2=I.planCpuDepth(state,1,Ist,evals2);
 const ids=plan2.lineup.map(p=>p.id);
 assert.ok(ids.includes(young.id)||ids.includes(backup.id));
 assert.ok(Ist.depthMoves.some(m=>['injury','youth','performance'].includes(m.type)));
});
test('CPU trades move a real veteran and next-year pick, with rumors and front-office news',()=>{
 const x=setup(),{I,league}=x;
 const state=league,Ist=I.ensure(state);
 state.week=6;Ist.tradeWeek='';Ist.rumorWeek='';
 // Buyer 1 is a contender with a weak QB; seller 2 is rebuilding with an old star QB and a young backup.
 const buyer=state.teams[1].find(p=>p.pos==='QB');buyer.ovr=74;
 state.teams[1].filter(p=>p.pos==='QB'&&p.id!==buyer.id).forEach(p=>p.ovr=70);
 const sellerQBs=state.teams[2].filter(p=>p.pos==='QB');sellerQBs[0].ovr=90;sellerQBs[0].age=31;
 const vet=sellerQBs[0];const young=sellerQBs.find(p=>p.id!==vet.id);young.age=23;young.ovr=84;
 state.teams[2].forEach(p=>{if(p.id!==vet.id&&p.pos!=='QB')p.ovr=Math.min(p.ovr,76);});
 // Make seller clearly rebuilding and buyer clearly contending.
 state.weeks[0].push({home:2,away:3,h:10,a:31});state.weeks[1].push({home:2,away:4,h:7,a:28});state.weeks[2].push({home:1,away:5,h:31,a:10});state.weeks[3].push({home:1,away:6,h:28,a:14});
 const evals=I.evaluateAll(state);
 const candidates=I.tradeCandidates(state,evals,[1],[2]);
 assert.ok(candidates.length>0);assert.equal(candidates[0].vet.id,vet.id);assert.equal(candidates[0].round>=2,true);
 const trade=I.executeCpuTrade(state,Ist,candidates[0]);
 assert.ok(trade);assert.ok(state.teams[1].some(p=>p.id===vet.id));assert.ok(!state.teams[2].some(p=>p.id===vet.id));
 assert.ok(candidates[0].year>=state.year+1);assert.ok(state.rbPickTrades.some(t=>t.club===1&&t.owner===2&&t.year===candidates[0].year&&t.round===candidates[0].round));
 assert.ok(Ist.trades.length===1);assert.ok(Ist.transactions.some(t=>t.type==='trade'));assert.ok(I.news('trades').some(n=>n.headline.includes(vet.name)));
 assert.equal(I.executeCpuTrade(state,Ist,{buyer:1,seller:2,vet,under:young,round:2,year:state.year+1}),null); // cannot duplicate the same deal
 const before=JSON.stringify(state.teams[2].map(p=>p.id))+JSON.stringify(state.rbPickTrades);
 assert.equal(I.executeCpuTrade(state,Ist,{buyer:2,seller:2,vet:young,under:young,round:2,year:state.year+1}),null);
 assert.equal(I.executeCpuTrade(state,Ist,{buyer:1,seller:2,vet:vet,round:9,year:state.year+1}),null);
 assert.equal(I.executeCpuTrade(state,Ist,{buyer:1,seller:2,vet:vet,under:null,round:2,year:state.year}),null);
 assert.equal(JSON.stringify(state.teams[2].map(p=>p.id))+JSON.stringify(state.rbPickTrades),before,'bad trade requests do not mutate state');
 const st2=I.ensure(state);st2.seasonYear=state.year;I.planCpuDepth(state,1,st2,I.evaluateAll(state));assert.ok(I.lineupFor(state,1));
 st2.seasonYear=state.year-1;assert.equal(I.lineupFor(state,1),null,'stale-season depth is ignored until refreshed');
});
test('weekly news, power rankings, staff tracking and hot seats reflect the actual league state',()=>{
 const x=setup(),{I,league,root}=x;
 const state=league;state.week=6;state.weeks[2]=Array.from({length:16},(_,i)=>{const home=(i*2+6)%32,away=(i*2+22)%32;return {home,away,h:(i%4===0&&home===1)?42:14,a:10};});
 state.rbStaff={0:{OC:{n:'Old OC'}},1:{OC:{n:'New OC'},DC:{n:'DC One'}}};
 state.rbCoaches={1:[{n:'Coach One'}],2:[{n:'Coach Two'}]};
 const res=I.afterWeek({state});assert.ok(res);
 state.rbStaff[0].OC.n='Promoted OC';
 state.week=7;I.afterWeek({state});
 assert.ok(I.news('coaching').some(n=>n.headline.includes('Promoted OC')));
 assert.ok(I.news().some(n=>n.year===state.year&&n.week===7));
 const board=I.computeRankings(state,I.ensure(state),I.evaluateAll(state));
 assert.equal(board.length,32);assert.equal(board[0].rank,1);assert.ok(board.every((r,i)=>i===0||board[i-1].power>=r.power));
 const ids=I.identities();assert.ok(Object.keys(ids).length===32);assert.ok(ids[0].label&&ids[0].tier);
 const hot=I.hotSeats();assert.ok(Array.isArray(hot));
});
test('season finalization records champions, awards Hall of Fame and prevents duplicate induction',()=>{
 const x=setup(),{I,league}=x;
 const state=league;state.phase='renew';state.week=22;state.history=[{year:state.year,home:4,away:5,a:17,h:24,champ:4}];
 state.teams[7][0].retired=true;state.teams[7][0].age=34;state.teams[7][0].ovr=92;state.teams[7][0].name='Legend Player';
 state.teams[8][0].retired=true;state.teams[8][0].age=35;state.teams[8][0].ovr=68;state.teams[8][0].name='Low Rated Backup';
 state.history=[{year:state.year,home:4,away:5,a:17,h:24,champ:4}];
 const first=I.afterWeek({state});assert.ok(first.finalized);assert.ok(first.finalized===true||first.finalized===state.year||first.finalized>0);
 const Ist=I.ensure(state);assert.ok(Ist.finalized[state.year]);assert.ok(Ist.seasons.some(s=>s.year===state.year&&s.champion===4));
 assert.equal(Ist.records.championships[4],1);assert.ok(Ist.hof.some(h=>h.name==='Legend Player'));
 assert.ok(!Ist.hof.some(h=>h.name==='Low Rated Backup'),'low-rated retired backups do not enter the Hall of Fame');
 assert.ok(I.news('championship').some(n=>n.year===state.year));assert.ok(I.news('awards').some(n=>n.headline.includes('Legend Player')));
 const hofCount=Ist.hof.length,seasonCount=Ist.seasons.length,newsCount=Ist.news.length;
 I.afterWeek({state});const Ist2=I.ensure(state);
 assert.equal(Ist2.hof.length,hofCount);assert.equal(Ist2.seasons.length,seasonCount);assert.equal(Ist2.news.length,newsCount);
});
test('embedded dashboard renders all tabs in a container and uses textContent only',()=>{
 const x=setup(),{I,dom}=x;
 const container=dom.document.createElement('div');dom.body.appendChild(container);
 assert.equal(I.renderInto(container),true);assert.equal(container.children.length,1);
 const shell=container.children[0];const nav=shell.children.find(c=>c.tag==='nav');const main=shell.children.find(c=>c.tag==='main');
 for(const b of nav.children){b.onclick();assert.ok(main.children.length>0);}
 assert.equal(I.renderInto(null),true);
});

test('deployment builds patch CPU depth, loads the module before franchise UI and runs the 20-season simulation',()=>{
 const wf=readFileSync(new URL('../.github/workflows/pages.yml',import.meta.url),'utf8'),patch=read('patch-cpu-depth.mjs'),foPatch=read('patch-front-office.mjs');
 assert.match(patch,/RBC27DynastyIntel\.lineupFor/);assert.match(patch,/already applied/);
 assert.match(foPatch,/RBC27DynastyIntel\.draftClock/);assert.match(foPatch,/RBC27DynastyIntel\.beforeDraftPick/);assert.match(foPatch,/RBC27DynastyIntel\.draftReserveExtra/);assert.match(foPatch,/already applied/);
 assert.match(wf,/node expansion\/patch-cpu-depth\.mjs site\/retro-bowl-ultimate\/game/);
 assert.match(wf,/node expansion\/patch-front-office\.mjs site\/retro-bowl-ultimate\/game/);
 assert.match(wf,/cp expansion\/front-office\.js site\/retro-bowl-ultimate\/game\/js\/expansion-front-office\.js/);
 assert.match(wf,/cp expansion\/dynasty-intelligence\.js site\/retro-bowl-ultimate\/game\/js\/expansion-dynasty-intelligence\.js/);
 assert.match(wf,/expansion-front-office\.js"><\/script><script src="js\/expansion-dynasty-intelligence\.js"/);
 assert.match(wf,/expansion-dynasty-intelligence\.js"><\/script><script src="js\/expansion-nfl-franchise\.js/);
 assert.match(wf,/RBU_GAME_DIR=site\/retro-bowl-ultimate\/game node --test expansion\/dynasty-simulation\.test\.mjs/);
 assert.match(wf,/expansion-dynasty-intelligence\.js/);
 assert.doesNotMatch(read('front-office.js'),/innerHTML/);assert.doesNotMatch(read('dynasty-intelligence.js'),/innerHTML/);
});

test('repair uses active players for native fill, enforces the cap at 24 players and keeps user clubs untouched',()=>{
 const x=setup(),{I,league,core}=x;
 // Native C.fill() counts expired/retired players still on the roster. The module must pass a filtered work list.
 const removedQbs=league.teams[3].filter(p=>p.pos==='QB');
 league.teams[3]=league.teams[3].filter(p=>p.pos!=='QB');
 const expired=removedQbs[0];expired.years=0;expired.retired=false;league.teams[3].push(expired);
 let fillSawExpired=false;const nativeFill=core.fill;
 core.fill=function(s,roster){if((roster||[]).some(p=>p.years<=0||p.retired))fillSawExpired=true;return nativeFill.call(this,s,roster);};
 // Team 4: 24 needed players, all expensive.
 league.teams[4]=SLOTS.map((pos,i)=>({id:90000+i,name:'Costly '+pos+i,pos,age:28,ovr:82,salary:11,years:2,retired:false}));
 const res=I.repairRosters(league,I.ensure(league));
 assert.ok(res.filled>=1,'filled the active hole');
 assert.equal(fillSawExpired,false,'C.fill receives only active players');
 assert.equal(core.needs(league.teams[3].filter(p=>!p.retired&&p.years>0)).length,0);
 assert.ok(core.payroll(league.teams[4].filter(p=>!p.retired&&p.years>0))<=250+0.01,'24-man over-cap roster is fixed by a cap swap');
 assert.equal(core.needs(league.teams[4].filter(p=>!p.retired&&p.years>0)).length,0,'cap swap keeps all 24 positions filled');
 assert.ok(I.transactions().some(t=>t.text.includes('CAP SWAP')));
});

test('CPU clubs use one-year franchise tags on expiring stars when cap room allows, without touching the user club',()=>{
 const x=setup(),{I,league}=x;
 const state=league;state.phase='renew';state.week=22;
 const star=state.teams[5].slice().sort((a,b)=>b.ovr-a.ovr)[0];star.ovr=90;star.age=28;star.years=0;star.salary=6;
 state.teams[5].forEach(p=>{if(p!==star)p.salary=1;});
 const userStar=state.teams[0][0];userStar.ovr=91;userStar.years=0;userStar.salary=6;
 const res=I.afterWeek({state});assert.ok(res.tagged>=1);
 assert.equal(star.years,1);assert.ok(star.salary>=12);assert.equal(star.rbTagged,true);
 assert.equal(userStar.years,0,'user contracts stay under user control');
 assert.ok(I.transactions().some(t=>t.type==='tag'));assert.ok(I.news('frontoffice').some(n=>n.headline.includes(star.name)));
 const st=I.ensure(state);const before=JSON.stringify(star);
 assert.equal(I.manageCpuTags(state,st),0,'tags run once per offseason');
 assert.equal(JSON.stringify(star),before);
});

test('fifth-year options and transition tags change real contracts on CPU clubs while user options wait for a decision',()=>{
 const x=setup(),{I,league}=x;
 const state=league;state.phase='renew';state.week=22;
 // CPU first-round picks in their option window (after three seasons, one year left).
 const cpuStar=state.teams[1].slice().sort((a,b)=>b.ovr-a.ovr)[0];cpuStar.ovr=88;cpuStar.age=25;cpuStar.years=1;cpuStar.salary=3;cpuStar.rbDraftRound=1;cpuStar.rbDraftOverall=3;cpuStar.rbRookieSeason=state.year-2;cpuStar.rbDraftClub=1;
 state.teams[1].forEach(p=>{if(p!==cpuStar)p.salary=1;});
 const cpuBust=state.teams[2].slice().sort((a,b)=>b.ovr-a.ovr)[0];cpuBust.ovr=70;cpuBust.age=25;cpuBust.years=1;cpuBust.salary=2;cpuBust.rbDraftRound=1;cpuBust.rbDraftOverall=12;cpuBust.rbRookieSeason=state.year-2;cpuBust.rbDraftClub=2;
 state.teams[2].forEach(p=>{if(p!==cpuBust)p.salary=1;});
 // User first-round pick: option must stay a user decision.
 const userPick=state.teams[0].slice().sort((a,b)=>b.ovr-a.ovr)[0];userPick.ovr=89;userPick.age=25;userPick.years=1;userPick.salary=3;userPick.rbDraftRound=1;userPick.rbDraftOverall=2;userPick.rbRookieSeason=state.year-2;userPick.rbDraftClub=0;
 // Team 3 has two expiring stars: best gets the franchise tag, next gets the transition tag.
 const order3=state.teams[3].slice().sort((a,b)=>b.ovr-a.ovr);const franchise=order3[0],transition=order3[1];
 franchise.ovr=92;franchise.age=27;franchise.years=0;franchise.salary=4;transition.ovr=83;transition.age=27;transition.years=0;transition.salary=3;
 state.teams[3].forEach(p=>{p.salary=1;});franchise.salary=4;transition.salary=3;
 // User expiring star stays untouched by CPU tags.
 const userStar=state.teams[0].find(p=>p!==userPick);userStar.ovr=91;userStar.years=0;userStar.salary=4;
 const res=I.afterWeek({state});assert.ok(res);assert.ok(res.tagged>=2);
 assert.equal(cpuStar.years,2,'CPU first-round pick exercised the fifth-year option');assert.ok(cpuStar.salary>=14);assert.equal(cpuStar.rbFifthYearOption,true);
 assert.equal(cpuBust.years,1,'low-rated CPU first-round pick declined');assert.equal(cpuBust.rbOptionDeclined,true);
 assert.equal(userPick.years,1,'user option waits for user decision');assert.equal(userPick.rbOptionYear,undefined);
 assert.equal(franchise.rbTagged,true);assert.equal(franchise.rbTagType,'franchise');assert.equal(franchise.years,1);
 assert.equal(transition.rbTransitionTagged,true);assert.equal(transition.rbTagType,'transition');assert.equal(transition.years,1);
 assert.ok(transition.salary<franchise.salary,'transition tender pays less than the franchise tender');
 assert.equal(userStar.years,0,'user expiring contract is not tagged');
 assert.ok(I.ensure(state).tagLog.some(t=>t.type==='transition'));assert.ok(I.transactions().some(t=>t.type==='option'));assert.ok(I.transactions().some(t=>t.type==='tag'));
 const pending=I.fifthYearOptions(state);assert.ok(pending.some(o=>o.user&&o.player.id===userPick.id&&!o.decided));
 const before=JSON.stringify(userPick);const exercised=I.exerciseFifthYearOption(state,0,userPick.id,true);assert.ok(exercised.ok);assert.equal(userPick.years,2);assert.equal(userPick.rbFifthYearOption,true);
 assert.equal(I.exerciseFifthYearOption(state,0,userPick.id,false).reason,'not-eligible','decided options cannot be changed');
 // Invalid or non-eligible requests do not mutate the player.
 const bad=JSON.stringify(cpuBust);assert.equal(I.exerciseFifthYearOption(state,2,cpuBust.id,true).reason,'not-eligible');assert.equal(JSON.stringify(cpuBust),bad);
 assert.equal(I.applyTransitionTag(state,1,cpuStar.id).reason,'not-expiring');
});

test('practice squads store real players, allow promotion and demotion, and create injury replacements without touching the user club',()=>{
 const x=setup(),{I,league}=x;
 const state=league;state.phase='season';state.week=4;
 const ps=state.market.length;state.market.push({id:81001,name:'Young PS WR',pos:'WR',age:23,ovr:71,salary:2,years:2,retired:false});
 const signed=I.signPracticeSquad(state,1,81001);assert.ok(signed.ok);
 const Ist=I.ensure(state);
 assert.ok(!state.market.some(p=>p.id===81001));assert.ok(!state.teams[1].some(p=>p.id===81001));assert.ok((Ist.practiceSquad[1]||[]).some(p=>p.id===81001));assert.equal(I.signPracticeSquad(state,1,81001).ok,false);
 assert.equal(I.demoteToPracticeSquad(state,0,x.core.starters(state.teams[0])[0].id).reason,'starter-cannot-be-demoted');
 // Promote into an open active spot.
 const before=state.teams[1].length;const promoted=I.promotePracticeSquad(state,1,81001);assert.ok(promoted.ok);assert.equal(state.teams[1].length,before+1);assert.ok(state.teams[1].some(p=>p.id===81001));assert.ok(!(Ist.practiceSquad[1]||[]).some(p=>p.id===81001));assert.ok(state.teams[1].find(p=>p.id===81001).salary>=1);
 // A young reserve can be demoted; a full active roster needs a reserve release to promote.
 const reserve={id:80900,name:'Young Reserve WR',pos:'WR',age:23,ovr:72,salary:1,years:2,retired:false};state.teams[3].push(reserve);
 const demoted=I.demoteToPracticeSquad(state,3,reserve.id);assert.ok(demoted.ok,'demote young reserve: '+JSON.stringify(demoted));assert.ok((Ist.practiceSquad[3]||[]).some(p=>p.id===reserve.id));
 state.market.push({id:81002,name:'PS Claim WR',pos:'WR',age:24,ovr:73,salary:2,years:2,retired:false});assert.ok(I.signPracticeSquad(state,3,81002).ok);
 while(state.teams[3].filter(p=>!p.retired&&p.years>0).length<30)state.teams[3].push({id:82000+state.teams[3].length,name:'Extra 3',pos:'WR',age:24,ovr:60,salary:1,years:2,retired:false});
 assert.equal(I.promotePracticeSquad(state,3,81002).reason,'roster-full');
 const reserve3=state.teams[3].find(p=>p.id!==81002&&!x.core.starters(state.teams[3]).some(q=>q.id===p.id));assert.ok(reserve3);
 assert.ok(I.promotePracticeSquad(state,3,81002,{releaseId:reserve3.id}).ok);assert.ok(state.teams[3].some(p=>p.id===81002));assert.ok(!state.teams[3].some(p=>p.id===reserve3.id));
 // CPU clubs sign practice players from the market only, never for the user.
 for(let i=0;i<6;i++)state.market.push({id:81100+i,name:'PS Prospect '+i,pos:['WR','RB','DB','DL','TE','OLB'][i],age:22,ovr:68+(i%3),salary:1,years:2,retired:false});
 const filled=I.manageCpuPracticeSquads(state);assert.ok(filled>0,'CPU clubs filled practice squads from the market');
 assert.ok(!(Ist.practiceSquad[0]||[]).length,'user practice squad stays under user control');
 // A practice kicker replaces an injured starter with no healthy backup.
 const kicker=state.teams[4].find(p=>p.pos==='K');state.market.push({id:81200,name:'PS Kicker',pos:'K',age:24,ovr:72,salary:1,years:2,retired:false});assert.ok(I.signPracticeSquad(state,4,81200).ok);
 Ist.injuries[4]={[kicker.id]:{weeks:2,pos:'K',name:kicker.name}};
 const promotedN=I.promotePracticeSquadPlayers(state);assert.ok(promotedN>=1);assert.ok(state.teams[4].some(p=>p.id===81200));
 assert.ok(I.transactions().some(t=>t.type==='practice'));assert.ok(I.ensure(state).practiceMoves.length>0);
});

test('waiver claims follow reverse standings, need or upgrade, cap room and a one-week clearing window',()=>{
 const x=setup(),{I,league}=x;
 const state=league;state.phase='season';state.week=5;const Ist=I.ensure(state);
 const target=state.teams[1].find(p=>p.pos==='WR'&&Number(p.years)>0);target.age=25;
 // Team 2 is first in line and weak at receiver, so it should claim him.
 state.teams.forEach(r=>r.filter(p=>p.pos==='WR'&&p.id!==target.id).forEach(p=>{p.ovr=Math.min(p.ovr,70);}));target.ovr=82;
 state.order=Array.from({length:32},(_,i)=>i===0?2:i===1?1:i);
 const placed=I.placeOnWaivers(state,1,target,'TEST RELEASE');assert.ok(placed);assert.ok(!state.teams[1].some(p=>p.id===target.id));assert.ok(!state.market.some(p=>p.id===target.id));assert.equal(Ist.waiverWire.length,1);
 const claims=I.processWaivers(state);assert.ok(claims>=1);assert.ok(state.teams[2].some(p=>p.id===target.id),'first eligible club claimed him');assert.equal(Ist.waiverWire.length,0);assert.ok(I.transactions().some(t=>t.type==='claim'));
 // An unwanted older player clears after the one-sync window and reaches the market.
 const old=state.teams[3].find(p=>p.pos==='OL');old.age=39;old.ovr=58;old.id=83001;old.years=1;old.salary=8;
 state.teams.forEach(r=>r.filter(p=>p.pos==='OL').forEach(p=>{p.ovr=90;}));
 assert.ok(I.placeOnWaivers(state,3,old,'TEST OLD'));
 assert.equal(I.processWaivers(state),0);assert.equal(Ist.waiverWire.length,1,'waivers last one sync');
 state.week=6;assert.equal(I.processWaivers(state),0);assert.ok(state.market.some(p=>p.id===83001),'unclaimed player became a free agent');assert.equal(Ist.waiverWire.length,0);
 // User claim works when the user has waiver priority and roster/cap room.
 const userTarget=state.teams[5].find(p=>p.pos==='WR');userTarget.id=83002;userTarget.ovr=85;userTarget.age=24;state.teams[0].forEach(p=>{if(p.pos==='WR')p.ovr=70;});
 state.order=Array.from({length:32},(_,i)=>i===0?0:i);
 assert.ok(I.placeOnWaivers(state,5,userTarget,'USER TARGET'));
 const got=I.claimWaiver(state,83002);assert.ok(got.ok);assert.ok(state.teams[0].some(p=>p.id===83002));
 // A higher-priority CPU club blocks the user claim.
 const blocked=state.teams[6].find(p=>p.pos==='WR');blocked.id=83003;blocked.ovr=85;blocked.age=24;state.teams[0].forEach(p=>{if(p.pos==='WR')p.ovr=60;});
 state.order=Array.from({length:32},(_,i)=>i===0?7:i===1?0:i);
 assert.ok(I.placeOnWaivers(state,6,blocked,'BLOCKED TARGET'));
 assert.equal(I.claimWaiver(state,83003).reason,'higher-waiver-priority');assert.ok(Ist.waiverWire.some(w=>w.player.id===83003));
 // CPU roster trim uses the waiver wire instead of dumping straight into the market.
 const beforeWire=Ist.waiverWire.length;for(let i=0;i<6;i++)state.teams[8].push({id:84000+i,name:'Extra 8 '+i,pos:'WR',age:28,ovr:55,salary:1,years:2,retired:false});
 const repaired=I.repairRosters(state,Ist);assert.ok(repaired.trimmed>=1);assert.ok(Ist.waiverWire.length>beforeWire);
});

test('free-agency bidding signs real market players, records the move and awards compensatory picks used by the draft clock',()=>{
 const x=setup(),{I,league}=x;
 const state=league;state.phase='season';state.week=4;const Ist=I.ensure(state);
 // Signing a player who left another club creates a compensatory-pick ledger entry.
 const star={id:85001,name:'Star QB Market',pos:'QB',age:26,ovr:90,salary:8,years:2,retired:false,rbLastClub:1};
 state.market.push(star);
 assert.equal(I.executeFreeAgencySigning(state,0,star,{years:3,salary:12}).ok,true);assert.ok(state.teams[0].some(p=>p.id===85001));assert.ok(!state.market.some(p=>p.id===85001));
 assert.ok(Ist.compLedger.some(e=>e.from===1&&e.to===0&&e.playerId===85001));assert.ok(Ist.faLog.some(e=>e.playerId===85001&&e.to===0));
 const beforePicks=Ist.compPicks.length;const awarded=I.computeCompPicks(state);assert.ok(awarded.length>=1);assert.ok(Ist.compPicks.some(c=>c.club===1&&c.year===state.year));
 assert.equal(I.computeCompPicks(state).length,awarded.length,'compensatory picks are awarded only once per draft');
 // Draft schedule inserts awarded picks after their round.
 state.phase='draft';state.order=Array.from({length:32},(_,i)=>i);state.rbPickTrades=[];
 const expected=224+Ist.compPicks.filter(c=>c.year===state.year).length;assert.equal(I.draftPickCount(state),expected);
 const comp=Ist.compPicks.find(c=>c.year===state.year);assert.ok(comp);const roundStart=(comp.round-1)*32+Ist.compPicks.filter(c=>c.year===state.year&&c.round<comp.round).length;
 let seenComp=false;for(let i=0;i<expected;i++){if(i>=roundStart&&I.draftSchedule(state)[i].type==='comp'&&I.draftClock(state,i)===comp.club)seenComp=true;}
 assert.ok(seenComp,'compensatory pick appears at the end of its round');assert.equal(I.draftRoundFor(state,I.draftSchedule(state).findIndex(s=>s.type==='comp')),I.draftSchedule(state).find(s=>s.type==='comp').round);
 // Automated CPU bidding signs free agents from the native market and respects one roll per week.
 state.phase='season';delete state.order;state.market=[];Ist.faWeek='';
 state.market.push({id:85101,name:'Bid WR One',pos:'WR',age:25,ovr:84,salary:5,years:2,retired:false,rbLastClub:4});
 state.market.push({id:85102,name:'Bid DL Two',pos:'DL',age:24,ovr:83,salary:5,years:2,retired:false,rbLastClub:5});
 const signed=I.maybeCpuFreeAgency(state);assert.ok(signed>=1);assert.equal(I.maybeCpuFreeAgency(state),0,'weekly free-agency roll is idempotent');
 for(const id of [85101,85102]){const found=state.teams.findIndex(r=>r.some(p=>p.id===id));assert.ok(found>=1,'CPU club signed market player '+id);assert.notEqual(found,0);}
 assert.ok(I.ensure(state).faLog.some(e=>e.playerId===85101||e.playerId===85102));assert.ok(I.transactions().some(t=>t.type==='fa'));
 assert.equal(beforePicks+1<=Ist.compPicks.length,true);
});

test('CPU live draft-day trades move the on-clock pick and future picks across multiple years without touching the user club',()=>{
 const x=setup(),{I,league}=x;
 const state=league;state.phase='draft';state.year=5;state.week=1;state.pick=0;state.picks=[];state.rbPickTrades=[];state.board=[];
 state.order=[1,2];for(let i=3;i<32;i++)state.order.push(i);state.order.push(0);
 // Seller 1 has a strong QB and no need. Buyer 2 is the only club with a weak QB and a later pick.
 state.teams.forEach((r,t)=>{const qbs=r.filter(p=>p.pos==='QB');qbs.forEach((p,i)=>{p.ovr=t===2?60:95;p.years=2;});});
 const prospect={id:86001,name:'Franchise QB Prospect',pos:'QB',age:21,ovr:93,salary:1,years:4,retired:false};
 state.board.push(prospect);for(let i=0;i<230;i++)state.board.push({id:86100+i,name:'Prospect '+i,pos:'WR',age:21,ovr:70-(i%8),salary:1,years:4,retired:false});
 const Ist=I.ensure(state);
 const sellerQb=state.teams[1].find(p=>p.pos==='QB');assert.ok(sellerQb.ovr>=95);
 // Bad requests are rejected without changing the native pick state.
 const before=JSON.stringify(state.rbPickTrades);
 assert.equal(I.executeDraftTrade(state,{pickIndex:0,seller:1,buyer:0,buyerPick:{year:5,round:1,club:2}}).ok,false,'user clubs cannot be CPU trade partners');
 assert.equal(I.executeDraftTrade(state,{pickIndex:0,seller:2,buyer:1,buyerPick:{year:5,round:1,club:2}}).ok,false);
 assert.equal(JSON.stringify(state.rbPickTrades),before);
 const trade=I.draftDayCpuTrades(state,true);assert.ok(trade);assert.equal(trade.seller,1);assert.equal(trade.buyer,2);assert.equal(trade.prospect.id,prospect.id);
 assert.equal(I.draftClock(state,0),2,'buyer now owns the on-clock pick');assert.equal(I.draftClock(state,1),1,'seller received the buyer swap pick');
 assert.ok(trade.futurePicks.length>=1);assert.ok(trade.futurePicks.some(p=>p.year>=state.year+2),'future picks span multiple years');
 assert.ok(state.rbPickTrades.some(t=>t.year===state.year+2&&t.round===trade.futurePicks[0].round&&t.club===trade.futurePicks[0].club&&t.owner===1));
 assert.ok(new Set([trade.currentPick.year,trade.swapPick.year].concat(trade.futurePicks.map(p=>p.year))).size>=2);
 assert.ok(Ist.draftTrades.length===1);assert.ok(Ist.foCounts.draftTrades===1);assert.ok(Ist.foCounts.multiYearDraftTrades>=1);assert.ok(I.transactions().some(t=>t.type==='draft-trade'));assert.ok(I.news('trades').some(n=>n.headline.includes('DRAFT TRADE')));
 assert.equal(I.draftDayCpuTrades(state,true),null,'a pick is traded only once');
 // Future-year trade rows survive to next year and the seller owns them.
 assert.equal(I.executeDraftTrade(state,{pickIndex:0,seller:2,buyer:2,buyerPick:{year:5,round:1,club:2}}).reason,'bad-clubs');
});

test('compensatory picks are added to the draft schedule without disturbing regular pick ownership',()=>{
 const x=setup(),{I,league}=x;const state=league;state.phase='draft';state.year=6;state.pick=0;state.order=Array.from({length:32},(_,i)=>(i+5)%32);state.rbPickTrades=[];
 const Ist=I.ensure(state);Ist.compPicks=[{year:6,round:3,club:7,playerId:1,name:'Lost Player',ovr:82,reason:'lost Lost Player',awarded:true},{year:6,round:5,club:9,playerId:2,name:'Lost Player 2',ovr:78,reason:'lost Lost Player 2',awarded:true}];
 assert.equal(I.draftPickCount(state),226);assert.equal(I.draftClock(state,0),state.order[0]);
 assert.equal(I.draftClock(state,96),7);assert.equal(I.draftRoundFor(state,96),3);assert.equal(I.draftClock(state,97),state.order[0],'round four starts after the round-three compensatory pick');
 assert.equal(I.draftClock(state,161),9);assert.equal(I.draftRoundFor(state,161),5);assert.equal(I.draftRoundFor(state,225),7);
 assert.equal(I.draftSchedule(state).filter(s=>s.type==='comp').length,2);
});

test('front-office integrity rejects invalid free agents, protects waivers and counts only true free-agent losses',()=>{
 const x=setup(),{I,league}=x;const state=league;state.phase='season';state.week=4;const Ist=I.ensure(state);
 Ist.compLedger=[];Ist.compPicks=[];
 // Retired, expired and below-minimum market players cannot be signed through the public API.
 for(const bad of [{id:87010,name:'Retired QB',pos:'QB',age:30,ovr:80,salary:5,years:2,retired:true},{id:87011,name:'Expired QB',pos:'QB',age:28,ovr:80,salary:5,years:0,retired:false}])state.market.push(bad);
 assert.equal(I.executeFreeAgencySigning(state,0,state.market.find(p=>p.id===87010),{years:2,salary:8}).reason,'retired');
 assert.equal(I.executeFreeAgencySigning(state,0,state.market.find(p=>p.id===87011),{years:2,salary:8}).reason,'expired-free-agent');
 const low={id:87012,name:'Underpaid Star',pos:'QB',age:26,ovr:92,salary:8,years:2,retired:false,rbLastClub:1};state.market.push(low);
 assert.equal(I.executeFreeAgencySigning(state,0,low,{years:3,salary:2}).reason,'below-minimum');
 assert.ok(state.market.some(p=>p.id===87012)&&!state.teams[0].some(p=>p.id===87012));
 assert.equal(Ist.compLedger.length,0);
 // A waived player who clears and signs elsewhere does not earn his old club a compensatory pick.
 const cut=state.teams[1].find(p=>p.pos==='WR'&&p.id!==87010);cut.id=87002;cut.ovr=86;cut.age=25;cut.years=2;cut.salary=6;
 assert.ok(I.placeOnWaivers(state,1,cut,'CUT TEST'));
 state.teams.forEach(r=>r.filter(p=>p.pos==='WR').forEach(p=>{if(p.id!==cut.id)p.ovr=99;}));
 state.week=5;assert.equal(I.processWaivers(state),0);
 const cleared=state.market.find(p=>p.id===87002);assert.ok(cleared&&cleared.rbWasWaived,'unclaimed waived player reaches the market with a waiver flag');
 assert.ok(I.executeFreeAgencySigning(state,0,cleared,{years:2,salary:10}).ok);
 assert.ok(!Ist.compLedger.some(e=>e.playerId===87002),'waived player is not a compensatory-pick loss');
 assert.ok(!state.teams[0].some(p=>p.id===87010||p.id===87011));
 // A practice-squad release is not a compensatory-pick loss either.
 state.market.push({id:87003,name:'PS Eligible WR',pos:'WR',age:23,ovr:72,salary:2,years:2,retired:false});
 assert.ok(I.signPracticeSquad(state,2,87003).ok);
 I.ensure(state).practiceSquad[2].find(p=>p.id===87003).rbPSCareerYears=1;
 assert.ok(I.agePracticeSquads(state)>=1);
 const psFree=state.market.find(p=>p.id===87003);assert.ok(psFree&&psFree.rbFromPracticeSquad===true);
 assert.ok(I.executeFreeAgencySigning(state,0,psFree,{years:2,salary:8}).ok);
 assert.ok(!Ist.compLedger.some(e=>e.playerId===87003),'practice-squad release is not a compensatory-pick loss');
 // A user cannot claim his own waived player even when first in waiver order.
 state.order=Array.from({length:32},(_,i)=>i===0?0:i);
 const own=state.teams[0].find(p=>p.pos==='TE');own.id=87004;own.years=2;own.salary=2;
 assert.ok(I.placeOnWaivers(state,0,own,'OWN TEST'));
 assert.equal(I.claimWaiver(state,87004).reason,'own-club');assert.ok(Ist.waiverWire.some(w=>w.player.id===87004));
 // Duplicate placement attempts never remove a player who is already on the wire.
 const dupPlayer={id:87005,name:'Duplicate Wire WR',pos:'WR',age:24,ovr:74,salary:2,years:2,retired:false};
 state.teams[8].push(dupPlayer);assert.ok(I.placeOnWaivers(state,8,dupPlayer,'FIRST'));
 const wireCopy=Ist.waiverWire.find(w=>w.player.id===87005).player;state.teams[8].push(wireCopy);
 assert.equal(I.placeOnWaivers(state,8,wireCopy,'SECOND'),null);
 assert.ok(state.teams[8].some(p=>p.id===87005),'duplicate request leaves roster untouched');assert.ok(Ist.waiverWire.some(w=>w.player.id===87005));
 // Waiver overflow clears the oldest entry to the market instead of deleting the player record.
 Ist.waiverWire=[];const overflow=[];
 for(let i=0;i<41;i++){const p={id:88000+i,name:'Overflow '+i,pos:'WR',age:25,ovr:60,salary:1,years:2,retired:false};state.teams[8].push(p);overflow.push(p);assert.ok(I.placeOnWaivers(state,8,p,'OVERFLOW'));}
 assert.equal(Ist.waiverWire.length,40);assert.ok(state.market.some(p=>p.id===88000),'oldest waived player moved to market');
 for(const p of overflow)assert.ok(Ist.waiverWire.some(w=>w.player.id===p.id)||state.market.some(m=>m.id===p.id),'no overflow player disappears');
 // Compensatory picks increase the scaled draft reserve for the owning club only.
 Ist.compPicks=[{year:state.year,round:3,club:7,playerId:1,ovr:82,awarded:true}];
 assert.ok(I.draftReserveExtra(state,7)>0);assert.equal(I.draftReserveExtra(state,8),0);
});
