import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';
const source = readFileSync(new URL('./cfl-mode.js',import.meta.url),'utf8')
 .replace('open: open,','create, load, play, open: open,');
const slots = 'QB RB WR WR WR TE OL OL OL OL OL DL DL DL DL OLB OLB MLB DB DB S S K P'.split(' ');
function fixture() {
 const teams = Array.from({length:32},(_,i)=>slots.concat(slots).map((pos,j)=>({
  id:i*100+j,pos,ovr:90-j,name:'Wrong roster',age:24
 })));
 const saves = new Map();
 const window = {requestAnimationFrame(){}, RBC27FranchiseCore:{
  ensureRosters:async()=>{},create:user=>({user,teams})
 }};
 vm.runInNewContext(source,{window,setInterval(){},document:{createElement:()=>({}),head:{appendChild(){}}},
  localStorage:{getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)}});
 return {window,teams,saves,cfl:window.RBC27CFL,ufl:window.RBC27UFL};
}
test('all Canadian clubs get distinct starters and real backups, isolated from UFL',async()=>{
 const {cfl,ufl}=fixture();
 await cfl.create(0);
 const names=new Set();
 for(const [i,qb] of ['Nathan Rourke','Vernon Adams','Cody Fajardo','Trevor Harris','Zach Collaros','Tre Ford','Chad Kelly','Jake Maier','Davis Alexander'].entries()){
  const team=cfl.state().teams[i];
  assert.equal(team[0].name,qb);
  assert.deepEqual(Array.from(team.slice(0,24),p=>p.pos),slots);
  for(const p of team){
   assert.ok(Number.isInteger(p.number));
   assert.ok(!names.has(p.name));
   names.add(p.name);
  }
 }
 await ufl.create(0);
 assert.equal(ufl.state().cflRosterVersion,undefined);
 assert.equal(ufl.state().teams[8].length,0);
});
test('legacy career keeps player, progress, IDs and subsequent changes',()=>{
 const {teams,saves,cfl}=fixture();
 teams[2][0].name='Custom QB';
 saves.set('career',JSON.stringify({user:2,teams,me:{id:200},week:8,year:3}));
 cfl.load('career');
 const s=cfl.state();
 assert.equal(s.teams[2][0].name,'Custom QB');
 assert.equal(s.teams[0][0].name,'Nathan Rourke');
 assert.equal(s.week,8);
 assert.equal(s.year,3);
 s.teams[0][0].name='Edited';
 saves.set('career',JSON.stringify(s));
 cfl.load('career');
 assert.equal(cfl.state().teams[0][0].name,'Edited');
});
test('CFL score follows the fixture for every club and releases the NFL display after exit',async()=>{
 const {window,cfl}=fixture();
 const native={away:{code:'NYG'},home:{code:'DAL'},awayScore:17,homeScore:21,clock:'1:44',down:'2 & 3'};
 const codes=['BC','CGY','EDM','SSK','WPG','HAM','TOR','OTT','MTL'];
 let finish;
 window.RBC27FranchiseMatch={play(s,clubs,cb){finish=cb;}};
 await cfl.create(0);
 for(let i=0;i<9;i++){
  const state=cfl.state();
  state.user=i;
  state.weeks[0]=[{away:i,home:(i+1)%9}];
  cfl.play();
  const view=cfl.scoreboard(native);
  assert.equal(view.away.code,codes[i]);
  assert.equal(view.home.code,codes[(i+1)%9]);
  assert.equal(view.awayScore,17);
  assert.equal(view.homeScore,21);
  assert.equal(view.clock,native.clock);
  assert.equal(view.down,native.down);
  finish(null,'exit');
  assert.equal(cfl.scoreboard(native),native);
 }
});
