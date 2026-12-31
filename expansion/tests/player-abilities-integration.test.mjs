import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const abilitySource=readFileSync(new URL('../expansion-player-abilities.js',import.meta.url),'utf8');
const commentarySource=readFileSync(new URL('../stat-commentary.js',import.meta.url),'utf8');

function setup(){
 const data=new Map(),mods=new Map();let online=false,controller=null,clock=0;
 const root={
  localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},
  ds_exists:m=>!!m&&!!m.data,
  ds_map_find_value:(m,k)=>m&&m.data?m.data.get(k):undefined,
  ds_map_set:(m,k,v)=>{if(m&&m.data)m.data.set(k,v);},
  performance:{now:()=>++clock},
  RBDefense:{passTarget:null},
  document:{addEventListener(){}},
  RBC27:{online:()=>online,controller:()=>controller,modifiers:name=>{if(!mods.has(name))mods.set(name,new Map());const m=mods.get(name);return {add:(id,fn)=>{m.set(id,fn);return true;}};}}
 };
 vm.runInNewContext(abilitySource,{window:root});
 vm.runInNewContext(commentarySource,{window:root});
 const api=root.RBUPlayerAbilities,commentary=root.RBUStatCommentary;
 let seq=0;
 function player(fields){
  const data=new Map(Object.entries(fields));
  const m={data};
  return {gmlpmap:m,id:++seq,gmloffense:fields.position!==8&&fields.position!==9,gmlposition:fields.position};
 }
 const c={id:900,gmlsnaps:1,gmldown:1,gmlx_scrim:-20,gmldrivedir:1,gmlpossession:0,gmlquarter:1,gmlkicking:0,gmlteam_score:[0,0],gmlstate:2,gmlhuman_team:0};
 controller=c;
 const ball={gmlstate:0,x:0};
 function send(st,holder=null,opts={}){
  ball.gmlstate=st;
  if(opts.deadX!=null){ball.gmlxdead=opts.deadX;ball.x=opts.deadX;}
  root.RBDefense.passTarget=opts.target||null;
  commentary.nativeEvent(c,ball,st,-1,holder,{});
 }
 function newPlay(){c.gmlsnaps++;c.gmlpossession=0;c.gmlx_scrim=-20;c.gmldrivedir=1;c.gmldown=1;send(0);}
 function apply(name,value,ctx){let v=value;for(const fn of mods.get(name)?.values()||[])v=fn(v,ctx);return v;}
 return {api,commentary,root,c,player,send,newPlay,apply,setOnline:v=>{online=v;}};
}

test('normal completions and touchdowns advance receiver and QB Gamebreakers on native terminal states',()=>{
 const s=setup();
 const qb=s.player({fname:'Gunner',lname:'Stockton',position:1,randnum:520,skill:10,speed:8,strength:9,stamina:8});
 const wr=s.player({fname:'Talyn',lname:'Taylor',position:4,randnum:774,skill:9,speed:10,strength:8,stamina:8});
 const qid=s.api.nativePlayerId(qb),wid=s.api.nativePlayerId(wr);
 s.api.startMatchForController(s.c);
 s.api.equipGamebreaker(qid,'field-general');s.api.equipGamebreaker(wid,'unstoppable');
 // 20-yard completion ending in BALL_DOWN (4), the normal end-of-play state.
 s.newPlay();s.send(5,qb);s.send(3,qb,{target:wr});s.send(5,wr);s.send(4,wr,{deadX:380});
 assert.equal(s.api.gamebreakerState(wid).progress,1);
 assert.equal(s.api.gamebreakerState(qid).progress,1);
 // 12-yard completion ending in BALL_DOWN: QB gains, receiver's 15+ rule does not.
 s.newPlay();s.send(5,qb);s.send(3,qb,{target:wr});s.send(5,wr);s.send(4,wr,{deadX:220});
 assert.equal(s.api.gamebreakerState(wid).progress,1);
 assert.equal(s.api.gamebreakerState(qid).progress,2);
 // 16-yard touchdown ending in BALL_TOUCHDOWN (6) counts for both and activates the QB.
 s.newPlay();s.send(5,qb);s.send(3,qb,{target:wr});s.send(5,wr);s.send(6,wr,{deadX:300});
 assert.equal(s.api.gamebreakerState(qid).progress,3);
 assert.equal(s.api.gamebreakerState(qid).active,true);
 assert.equal(s.api.gamebreakerState(wid).progress,2);
 // 15-yard catch out of bounds (8) activates the receiver.
 s.newPlay();s.send(5,qb);s.send(3,qb,{target:wr});s.send(5,wr);s.send(8,wr,{deadX:280});
 assert.equal(s.api.gamebreakerState(wid).progress,3);
 assert.equal(s.api.gamebreakerState(wid).active,true);
});

test('runs, sacks and interceptions close and reset Gamebreakers on ordinary plays',()=>{
 const s=setup();
 const qb=s.player({fname:'Gunner',lname:'Stockton',position:1,randnum:520,skill:10,speed:8,strength:9,stamina:8});
 const rb=s.player({fname:'Nate',lname:'Fraizer',position:2,randnum:697,skill:6,speed:10,strength:9,stamina:8});
 const qid=s.api.nativePlayerId(qb),rid=s.api.nativePlayerId(rb);
 const mid=s.api.startMatchForController(s.c);
 s.api.equipGamebreaker(qid,'field-general');s.api.equipGamebreaker(rid,'freight-train');
 // Three 10+ yard runs in normal BALL_DOWN plays activate Freight Train.
 for(let i=0;i<3;i++){
  s.newPlay();s.send(5,qb);s.send(5,rb);s.send(4,rb,{deadX:220});
 }
 assert.equal(s.api.gamebreakerState(rid).active,true);
 assert.equal(s.api.gamebreakerState(rid).progress,3);
 // A tackle for loss ends Freight Train immediately.
 s.newPlay();s.send(5,qb);s.send(5,rb);s.send(4,rb,{deadX:-220});
 assert.equal(s.api.gamebreakerState(rid).active,false);
 assert.equal(s.api.gamebreakerState(rid).progress,0);
 // Activate Field General, then a native sack (11) ends it.
 for(const playId of ['a1','a2','a3'])s.api.recordGamebreakerEvent({matchId:mid,playerId:qid,playId,kind:'completion',yards:12});
 assert.equal(s.api.gamebreakerState(qid).active,true);
 s.newPlay();s.send(5,qb);s.send(11,qb,{deadX:-180});
 assert.equal(s.api.gamebreakerState(qid).active,false);
 assert.equal(s.api.gamebreakerState(qid).progress,0);
 // Activate Field General again, then an interception (9) ends it.
 for(const playId of ['b1','b2','b3'])s.api.recordGamebreakerEvent({matchId:mid,playerId:qid,playId,kind:'completion',yards:12});
 assert.equal(s.api.gamebreakerState(qid).active,true);
 s.newPlay();s.send(5,qb);s.send(3,qb,{target:rb});s.send(9,null);
 assert.equal(s.api.gamebreakerState(qid).active,false);
});

test('failed targets end Unstoppable after two incompletions or interceptions',()=>{
 const s=setup();
 const qb=s.player({fname:'Gunner',lname:'Stockton',position:1,randnum:520,skill:9,speed:8,strength:9,stamina:8});
 const wr=s.player({fname:'Talyn',lname:'Taylor',position:4,randnum:774,skill:8,speed:10,strength:8,stamina:8});
 const qid=s.api.nativePlayerId(qb),wid=s.api.nativePlayerId(wr);
 const mid=s.api.startMatchForController(s.c);
 s.api.equipGamebreaker(qid,'field-general');s.api.equipGamebreaker(wid,'unstoppable');
 for(const playId of ['c1','c2','c3'])s.api.recordGamebreakerEvent({matchId:mid,playerId:wid,playId,kind:'reception',yards:20});
 assert.equal(s.api.gamebreakerState(wid).active,true);
 s.newPlay();s.send(5,qb);s.send(3,qb,{target:wr});s.send(7,null);
 assert.equal(s.api.gamebreakerState(wid).active,true);
 assert.equal(s.api.gamebreakerState(wid).failures,1);
 s.newPlay();s.send(5,qb);s.send(3,qb,{target:wr});s.send(7,null);
 assert.equal(s.api.gamebreakerState(wid).active,false);
 assert.equal(s.api.gamebreakerState(wid).progress,0);
 // An interception also counts as a failed target for the intended receiver.
 for(const playId of ['d1','d2','d3'])s.api.recordGamebreakerEvent({matchId:mid,playerId:wid,playId,kind:'reception',yards:20});
 s.newPlay();s.send(5,qb);s.send(3,qb,{target:wr});s.send(9,null);
 assert.equal(s.api.gamebreakerState(wid).failures,1);
 assert.equal(s.api.gamebreakerState(wid).active,true);
});

test('a long catch ends an active Shutdown defender through the coverage-read cache',()=>{
 const s=setup();
 const qb=s.player({fname:'Gunner',lname:'Stockton',position:1,randnum:520,skill:9,speed:8,strength:9,stamina:8});
 const wr=s.player({fname:'Talyn',lname:'Taylor',position:4,randnum:774,skill:8,speed:9,strength:8,stamina:8});
 const db=s.player({fname:'Kj',lname:'Bolden',position:8,randnum:17,skill:10,speed:10,strength:6,stamina:8});
 const wid=s.api.nativePlayerId(wr),did=s.api.nativePlayerId(db);
 wr.x=100;wr.y=100;db.x=112;db.y=102;
 s.api.nativeProfile(qb);s.api.nativeProfile(wr);s.api.nativeProfile(db);
 const mid=s.api.startMatchForController(s.c);
 s.api.equipAssignedGamebreaker(did);
 assert.equal(s.api.gamebreakerState(did).ability,'shutdown');
 for(const playId of ['e1','e2'])s.api.recordGamebreakerEvent({matchId:mid,playerId:did,playId,kind:'coverage-stop'});
 assert.equal(s.api.gamebreakerState(did).active,true);
 s.newPlay();
 // Native receiver read runs the shared modifier and records which defender covers the target.
 const read=s.apply('receiverRead',{player:wr,quality:5},{player:wr,defenders:[db],qb});
 assert.ok(read.quality>5);
 s.send(5,qb);s.send(3,qb,{target:wr});s.send(5,wr);s.send(4,wr,{deadX:600});
 assert.equal(s.api.gamebreakerState(did).active,false);
 assert.equal(s.api.gamebreakerState(did).progress,0);
});

test('play events and modifiers stop updating in online and practice modes and resume after',()=>{
 const s=setup();
 const qb=s.player({fname:'Gunner',lname:'Stockton',position:1,randnum:520,skill:9,speed:8,strength:9,stamina:8});
 const wr=s.player({fname:'Talyn',lname:'Taylor',position:4,randnum:774,skill:8,speed:10,strength:8,stamina:8});
 const wid=s.api.nativePlayerId(wr);
 const mid=s.api.startMatchForController(s.c);
 s.api.equipGamebreaker(wid,'unstoppable');
 s.root.RBEPracticeMode={active:()=>true};
 s.newPlay();s.send(5,qb);s.send(3,qb,{target:wr});s.send(5,wr);s.send(4,wr,{deadX:400});
 assert.equal(s.api.gamebreakerSnapshot(),null);
 assert.equal(s.apply('receiverRead',{player:wr,quality:5},{player:wr,defenders:[],qb}).quality,5);
 s.root.RBEPracticeMode={active:()=>false};
 s.setOnline(true);
 s.newPlay();s.send(5,qb);s.send(3,qb,{target:wr});s.send(5,wr);s.send(4,wr,{deadX:400});
 assert.equal(s.api.gamebreakerSnapshot(),null);
 s.setOnline(false);
 const mid2=s.api.startMatchForController(s.c);
 assert.notEqual(mid2,mid);
 s.api.equipGamebreaker(wid,'unstoppable');
 s.newPlay();s.send(5,qb);s.send(3,qb,{target:wr});s.send(5,wr);s.send(4,wr,{deadX:400});
 assert.equal(s.api.gamebreakerState(wid).progress,1);
});
