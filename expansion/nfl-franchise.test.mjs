import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=f=>readFileSync(new URL('./'+f,import.meta.url),'utf8');
const SLOTS='QB RB WR WR WR TE OL OL OL OL OL DL DL DL DL OLB OLB MLB DB DB S S K P'.split(' ');
function setup(){
 let savedField=null,storage={};
 const core={
  table:s=>Array.from({length:32},(_,i)=>({w:i===0?2:1,l:i===0?0:1,t:0,div:i===0?1:0,conf:i===0?2:0,diff:i===0?14:-2})),
  lineup:(s,id)=>s.teams[id].slice(0,24),
  starters:r=>r.slice(0,24),
  needs:r=>r.length>=24?[]:SLOTS.slice(r.length),
  payroll:r=>r.reduce((n,p)=>n+(p.years>0?p.salary:0),0),
  ceiling:()=>250,draftReserve:()=>7,room:()=>37,
  teamRatings:()=>[7,8],
  canBench:()=>true,bench:()=>{},canSetStarter:()=>true,toggleStarter:()=>{}
 };
 const teams=Array.from({length:32},(_,t)=>SLOTS.map((pos,i)=>({id:t*100+i+1,name:'Player '+t+'-'+pos+'-'+i,pos,age:22+i%10,ovr:70+i%15,salary:2+i%7,years:1+i%4,retired:false})));
 const league={user:0,year:2,week:5,phase:'season',teams,weeks:Array.from({length:18},(_,w)=>w<4?[{home:0,away:1,a:w,h:w+1}]:[{home:0,away:2,a:null,h:null}])};
 const root={
  RBC27:{saveFields:{add:(k,v)=>{savedField=v;}},master:()=>({gmlco_mode:true,gmlqb_mode:0,gmlyear:1}),online:()=>false},
  RBC27ProLeague:{state:()=>league,team:i=>'Team '+(i+1),code:i=>'T'+(i+1)},
  RBC27FranchiseCore:core,
  localStorage:{getItem:k=>storage[k]??null,setItem:(k,v)=>storage[k]=v},
  document:{body:{},getElementById:()=>null,createElement:()=>({setAttribute(){},appendChild(){},addEventListener(){},style:{}})},
  setInterval:()=>1,clearInterval:()=>{}
 };
 runInNewContext(read('nfl-franchise.js'),{window:root,console});
 return {root,F:root.RBUNFLFranchise,league,saved:()=>savedField};
}
test('franchise roles, presets, delegation and save fields are validated',()=>{
 const {root,F,league,saved}=setup();
 assert.deepEqual(Array.from(F.roles(),r=>r.id),['head-coach','offensive-coordinator','defensive-coordinator','general-manager','team-owner','owner-gm','historical-coach','custom-coach']);
 assert.equal(Object.keys(F.presets()).length,8);
 assert.equal(F.configure({role:'offensive-coordinator'}).ok,true);
 assert.equal(F.can('depthChart'),true);assert.equal(F.can('trades'),false);
 assert.equal(F.configure({delegated:['depthCharts']}).ok,true);assert.equal(F.can('depthChart'),false);
 assert.equal(F.configure({role:'general-manager',delegated:[]}).ok,true);assert.equal(F.can('trades'),true);assert.equal(F.can('depthChart'),false);
 assert.equal(F.configure({preset:'sandbox'}).ok,true);assert.equal(F.get().settings.salaryCap,'off');assert.equal(F.get().settings.expansion,true);
 assert.equal(F.configure({preset:'historical'}).ok,true);assert.equal(F.get().settings.historicalRules,'historical');assert.equal(F.get().settings.eraProgression,'authentic');
 assert.equal(F.configure({preset:'owner'}).ok,true);assert.equal(F.get().settings.financialManagement,true);
 assert.equal(F.configure({settings:{tradeDifficulty:'crazy'}}).ok,false);
 assert.equal(F.configure({role:'superfan'}).ok,false);
 assert.equal(F.configure({delegated:['moon']}).ok,false);
 const field=saved();assert.ok(field);let value='';
 const io={string:function(k,v){if(arguments.length===2&&v!==''){value=v;return value;}return value||'';}};
 field.save(io);assert.match(value,/"role":"general-manager"/);field.fresh();assert.equal(F.get().role,'head-coach');field.load(io);assert.equal(F.get().role,'general-manager');
 assert.equal(F.canOpen(),true);
});
test('franchise views compute records, schedule, contracts, cap and depth from native state',()=>{
 const {F,league}=setup();
 const r=F.record(league,0);assert.equal(r.w,2);assert.equal(r.l,0);assert.equal(F.recordText(r),'2-0');
 const table=F.standings(league);assert.equal(table[0].id,0);assert.equal(table[0].w,2);assert.equal(table[0].pct,1);
 const sch=F.schedule(league,0);assert.equal(sch.length,18);assert.equal(sch[0].result,'W');assert.equal(sch[1].result,'W');assert.equal(sch[4].played,false);assert.equal(F.nextGame(league,0).opponent,'Team 3');
 const roster=F.roster(league,0);assert.equal(roster.length,24);assert.equal(roster[0].starter,true);assert.equal(roster[0].status,'Active');
 const contracts=F.contracts(league,0);assert.equal(contracts.length,24);assert.equal(contracts[0].guaranteed,null);assert.equal(contracts[0].deadCap,null);assert.equal(contracts[0].remainingTotal,contracts[0].years*contracts[0].salary);
 const cap=F.capSheet(league,0);assert.equal(cap.cap,250);assert.equal(cap.payroll,F.core().payroll(league.teams[0]));assert.equal(cap.draftReserve,7);assert.equal(cap.deadMoney,null);assert.ok(cap.future.length>=1);assert.equal(cap.future[0].salary,cap.payroll);assert.ok(cap.future.some(x=>x.offset>1));
 const dc=F.depthChart(league,0);assert.equal(dc.length,3);assert.equal(dc[0].slots[0].pos,'QB');assert.ok(dc[0].slots[0].starter);
 const sum=F.summary(league,0);assert.equal(sum.recordText,'2-0');assert.equal(sum.unitRatings[0],7);assert.equal(sum.rosterCount,24);
});
test('franchise dashboard has pixel Scorebug UI, real tabs and native options entry',()=>{
 const {F}=setup(),src=read('nfl-franchise.js'),patch=read('patch-broadcast-settings.mjs');
 for(const tab of ['HOME','SCHEDULE','STANDINGS','ROSTER','DEPTH CHART','CONTRACTS','SALARY CAP','DYNASTY','FRANCHISE SETUP'])assert.match(src,new RegExp("'"+tab+"'"));
 assert.match(src,/RBC27DynastyIntel\.renderInto\(main\)/);
 assert.match(src,/RBUBoot,monospace/);assert.match(src,/image-rendering:pixelated/);assert.match(src,/border-radius:0!important/);assert.match(src,/rbu-galaxy/);
 assert.match(src,/data-rbu-franchise','central'/);assert.match(src,/C\.toggleStarter\(s,p\.id,nr\)/);assert.match(src,/C\.bench\(s,p\.id,nr\)/);
 assert.doesNotMatch(patch,/slot: "NflFranchise"/);const nav=read("coach-dashboard.js");assert.match(nav,/RBUNFLFranchise\?\.open/);assert.match(nav,/RBUNFLFranchise\?\.canOpen/);
 const root={};runInNewContext(read('nfl-franchise.js'),{window:root,console});
 assert.equal(root.RBUNFLFranchise.open(),false);
});
