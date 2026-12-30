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
 runInNewContext(read('dynasty-intelligence.js'),{window:root,console,Date,Math,JSON,Map,Set,Number,String,Array,Object,Boolean});
 return {root,I:root.RBC27DynastyIntel,league,core,dom,mods};
}
test('Dynasty Intelligence loads with real state, installs hooks and opens the pixel dashboard',()=>{
 const x=setup(),{I,root,league,dom}=x;
 assert.ok(I);assert.equal(root.RBUDynastyIntel,I);assert.equal(typeof I.afterWeek,'function');
 assert.equal(root.RBC27DynastyIntel.canOpen(),true);
 assert.ok(I.sync());assert.ok(league.rbDynastyIntel);const stamp=I.sync().week;assert.equal(stamp,league.week);
 const ok=I.open();assert.equal(ok,true);const panels=dom.document.querySelectorAll('dialog.rbu-dyn-pixel');assert.equal(panels.length,1);
 const shell=panels[0].children[0];assert.equal(shell.className,'rbu-dyn-shell rbu-dyn-pixel');
 const nav=shell.children.find(c=>c.tag==='nav');assert.deepEqual(nav.children.map(b=>b.textContent),['POWER','STORYLINES','CPU MOVES','COACHES','HISTORY']);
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
 const wf=readFileSync(new URL('../.github/workflows/pages.yml',import.meta.url),'utf8'),patch=read('patch-cpu-depth.mjs');
 assert.match(patch,/RBC27DynastyIntel\.lineupFor/);assert.match(patch,/already applied/);
 assert.match(wf,/node expansion\/patch-cpu-depth\.mjs site\/retro-bowl-ultimate\/game/);
 assert.match(wf,/cp expansion\/dynasty-intelligence\.js site\/retro-bowl-ultimate\/game\/js\/expansion-dynasty-intelligence\.js/);
 assert.match(wf,/expansion-dynasty-intelligence\.js"><\/script><script src="js\/expansion-nfl-franchise\.js/);
 assert.match(wf,/RBU_GAME_DIR=site\/retro-bowl-ultimate\/game node --test expansion\/dynasty-simulation\.test\.mjs/);
 assert.match(wf,/expansion-dynasty-intelligence\.js/);
 assert.doesNotMatch(read('dynasty-intelligence.js'),/innerHTML/);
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
