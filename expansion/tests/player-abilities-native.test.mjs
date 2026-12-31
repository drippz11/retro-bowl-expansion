import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../expansion-player-abilities.js',import.meta.url),'utf8');

function nativeSetup(){
 const data=new Map();let online=false;let controller=null;
 const mods=new Map();
 const root={
  localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},
  ds_exists:m=>!!m&&!!m.data,
  ds_map_find_value:(m,k)=>m&&m.data?m.data.get(k):undefined,
  ds_map_set:(m,k,v)=>{if(m&&m.data)m.data.set(k,v);},
  ds_map_find_first:m=>{if(!m||!m.data)return -4;const it=m.data.keys();const r=it.next();return r.done?-4:r.value;},
  ds_map_find_next:(m,k)=>{if(!m||!m.data)return -4;const keys=[...m.data.keys()];const i=keys.indexOf(k);return i<0||i===keys.length-1?-4:keys[i+1];},
  RBC27:{online:()=>online,controller:()=>controller,modifiers:name=>{if(!mods.has(name))mods.set(name,new Map());const m=mods.get(name);return {add:(id,fn)=>{m.set(id,fn);return true;}};}},
  document:{createElement:tag=>({tag,className:'',textContent:'',children:[],appendChild(c){this.children.push(c);}}),addEventListener(){}}
 };
 vm.runInNewContext(source,{window:root});
 let seq=0;
 function player(fields,handle){
  const m=handle||{data:new Map()};
  for(const [k,v] of Object.entries(fields))m.data.set(k,v);
  return {gmlpmap:m,id:++seq,gmloffense:fields.position!==8&&fields.position!==9,gmlposition:fields.gmlposition??fields.position};
 }
 function apply(name,value,ctx){let v=value;for(const fn of mods.get(name)?.values()||[])v=fn(v,ctx);return v;}
 return {api:root.RBUPlayerAbilities,root,player,apply,mods,setController:c=>{controller=c;},online:v=>{online=v;},data};
}

test('native identity resolves the same player across handles and teams and drops stale recycled maps',()=>{
 const s=nativeSetup();
 const fields={fname:'Kj',lname:'Bolden',position:8,randnum:17,teamid:3,skin:2,face_x:1,face_y:2,skill:10,speed:10,strength:6,stamina:8};
 const p=s.player(fields);
 const id=s.api.nativePlayerId(p);
 assert.match(id,/^native:/);
 assert.equal(p.gmlpmap.data.get('rb_ability_id'),id);
 // A roster/profile handle for the same native map resolves to the same ID.
 assert.equal(s.api.nativePlayerId({gmlpmap:p.gmlpmap}),id);
 // Team moves do not split identity.
 p.gmlpmap.data.set('teamid',9);
 assert.equal(s.api.nativePlayerId(p),id);
 // Same name at another position or with another face/randnum is not the same player.
 assert.notEqual(s.api.nativePlayerId(s.player({...fields,position:4,teamid:9})),id);
 assert.notEqual(s.api.nativePlayerId(s.player({...fields,randnum:18,teamid:9})),id);
 // Native roster loaders recycle a map handle for the next team or historical
 // roster. The cached id must follow the current occupant, not the old one.
 const old=s.api.nativeProfile(p);
 assert.ok(old.abilities.length>0);
 for(const [k,v] of Object.entries({fname:'New',lname:'Corner',position:8,randnum:999,teamid:4,skin:5,face_x:2,face_y:3,skill:4,speed:5,strength:4,stamina:5}))p.gmlpmap.data.set(k,v);
 const id2=s.api.nativePlayerId(p);
 assert.notEqual(id2,id);
 assert.equal(p.gmlpmap.data.get('rb_ability_id'),id2);
 const next=s.api.nativeProfile(p);
 assert.equal(next.abilities.length,0);
 assert.equal(next.designation,null);
 assert.equal(s.api.list().filter(a=>a.playerId===id).length,0);
 // Non-player sentinels never resolve.
 assert.equal(s.api.nativePlayerId(null),null);
 assert.equal(s.api.nativePlayerId({gmlpmap:-4}),null);
});

test('abilities auto-assign from native ratings into bronze, gold and platinum tiers',()=>{
 const s=nativeSetup();
 const qb=s.player({fname:'Gunner',lname:'Stockton',position:1,randnum:520,skill:9,speed:8,strength:9,stamina:8});
 const db=s.player({fname:'Kj',lname:'Bolden',position:8,randnum:17,skill:8,speed:10,strength:6,stamina:8});
 const ol=s.player({fname:'Drew',lname:'Bobo',position:5,randnum:237,skill:8,speed:6,strength:9,stamina:7});
 const q=s.api.nativeProfile(qb),d=s.api.nativeProfile(db),o=s.api.nativeProfile(ol);
 assert.equal(q.designation,'SUPERSTAR');
 assert.equal(q.gamebreaker,null);
 assert.equal(JSON.stringify(q.abilities.map(a=>[a.ability,a.tier,a.rating])),JSON.stringify([['deep-accuracy','gold',90],['pocket-awareness','gold',90]]));
 assert.equal(d.designation,'GAMEBREAKER');
 assert.equal(d.gamebreaker.ability,'shutdown');
 assert.equal(d.gamebreaker.progress,0);
 assert.equal(d.gamebreaker.target,2);
 assert.match(d.gamebreaker.requirement,/2 pass breakups/);
 assert.equal(d.abilities.find(a=>a.ability==='coverage').tier,'platinum');
 assert.equal(d.abilities.find(a=>a.ability==='ball-hawking').tier,'bronze');
 assert.equal(d.abilities.find(a=>a.ability==='ball-hawking').rating,80);
 assert.equal(o.designation,'SUPERSTAR');
 assert.equal(o.abilities[0].ability,'pass-protection');
 // Repeated reads are idempotent and do not duplicate stored assignments.
 const before=s.api.list().length;
 s.api.nativeProfile(qb);s.api.nativeProfile(db);
 assert.equal(s.api.list().length,before);
 // Updating a native rating updates the auto assignment rather than stacking another.
 qb.gmlpmap.data.set('skill',8);
 const q2=s.api.nativeProfile(qb);
 assert.equal(q2.abilities.find(a=>a.ability==='deep-accuracy').tier,'bronze');
 assert.equal(q2.abilities.find(a=>a.ability==='deep-accuracy').rating,80);
 assert.equal(s.api.list().filter(a=>a.ability==='deep-accuracy').length,1);
 // Dropping below the auto-assignment threshold removes the stale auto entry.
 qb.gmlpmap.data.set('skill',6);
 const q3=s.api.nativeProfile(qb);
 assert.equal(q3.designation,null);
 assert.equal(s.api.list().filter(a=>a.ability==='deep-accuracy').length,0);
});

test('native modifiers register once, change gameplay values for human and CPU players, and disable online',()=>{
 const s=nativeSetup();
 const qb=s.player({fname:'Gunner',lname:'Stockton',position:1,randnum:520,skill:9,speed:8,strength:9,stamina:8});
 const wr=s.player({fname:'Talyn',lname:'Taylor',position:4,randnum:774,skill:8,speed:9,strength:8,stamina:8,gmlposition:4});
 const db=s.player({fname:'Kj',lname:'Bolden',position:8,randnum:17,skill:6,speed:10,strength:6,stamina:8,gmlposition:8});
 s.api.nativeProfile(qb);s.api.nativeProfile(wr);s.api.nativeProfile(db);
 // Offline QB/WR read quality is boosted by their native-rating abilities.
 const read={player:wr,quality:5};
 const boosted=s.apply('receiverRead',read,{player:wr,defenders:[db],qb});
 assert.ok(boosted.quality>5);
 // A generic receiver and generic quarterback stay unchanged.
 const plain=s.player({fname:'Walk',lname:'On',position:4,randnum:1,skill:4,speed:4,strength:4,stamina:4,gmlposition:4});
 const plainQb=s.player({fname:'Bench',lname:'Passer',position:1,randnum:2,skill:4,speed:4,strength:4,stamina:4});
 assert.equal(s.apply('receiverRead',{player:plain,quality:5},{player:plain,defenders:[],qb:plainQb}).quality,5);
 // Defender catch reach and tackle strength are affected by their abilities.
 assert.ok(s.apply('catch.reach',10,{player:db,ball:{}}) > 10);
 assert.ok(s.apply('tackle.strength',1,{attacker:db,target:wr}) > 1);
 // Every expected shared modifier has exactly one ability owner.
 for(const name of ['receiverRead','catch.reach','catch.canSaveBobble','catch.breakup','catch.tipped','tackle.strength','tackle.reach','tackle.canStiffArmDive','pass.prepare','pass.cpuAccuracy']){
  assert.deepEqual([...s.mods.get(name).keys()],['expansion/player-abilities']);
 }
 s.online(true);
 assert.equal(s.apply('receiverRead',{player:wr,quality:5},{player:wr,defenders:[db],qb}).quality,5);
 assert.equal(s.apply('catch.reach',10,{player:db,ball:{}}),10);
 s.online(false);
 // Practice mode excludes every ability modifier, marker and progress event.
 s.root.RBEPracticeMode={active:()=>true};
 assert.equal(s.apply('receiverRead',{player:wr,quality:5},{player:wr,defenders:[db],qb}).quality,5);
 assert.equal(s.apply('catch.reach',10,{player:db,ball:{}}),10);
 assert.equal(s.apply('tackle.strength',1,{attacker:db,target:wr}),1);
 s.root.RBEPracticeMode={active:()=>false};
 assert.ok(s.apply('receiverRead',{player:wr,quality:5},{player:wr,defenders:[db],qb}).quality>5);
});

test('Gamebreaker progress is match-scoped, tracks coverage stops once per play, activates and resets between games',()=>{
 const s=nativeSetup();
 const db=s.player({fname:'Kj',lname:'Bolden',position:8,randnum:17,skill:6,speed:10,strength:6,stamina:8,gmlposition:8});
 const id=s.api.nativePlayerId(db);
 s.api.nativeProfile(db);
 const c1={id:100270,gmlsnaps:1,gmldown:1,gmlminutes:5,gmlseconds:30};
 s.setController(c1);
 const mid=s.api.startMatchForController(c1);
 s.api.equipGamebreaker(id,'shutdown');
 assert.match(mid,/^engine:1:/);
 const prof=()=>s.api.profileAbilities(id);
 assert.equal(prof().gamebreaker.progress,0);
 // Two distinct plays activate Shutdown; duplicate coverage events in one play only count once.
 const p1='coverage:1';
 assert.equal(s.api.recordGamebreakerEvent({matchId:mid,playerId:id,playId:p1,kind:'coverage-stop'}).progress,1);
 assert.equal(s.api.recordGamebreakerEvent({matchId:mid,playerId:id,playId:p1,kind:'coverage-stop'}).progress,1);
 const p2='coverage:2';
 const active=s.api.recordGamebreakerEvent({matchId:mid,playerId:id,playId:p2,kind:'coverage-stop'});
 assert.equal(active.active,true);
 assert.equal(prof().gamebreaker.active,true);
 // Active state is shown by the marker; an interception/sack resets Field General, a big play resets Shutdown.
 assert.equal(s.api.activeReceiverBonus(id,mid),0);
 s.api.recordGamebreakerEvent({matchId:mid,playerId:id,playId:'coverage:3',kind:'coverage-big-play'});
 assert.equal(prof().gamebreaker.active,false);
 assert.equal(prof().gamebreaker.progress,0);
 // Leaving the match clears state; a new match starts at zero and cannot accept old events.
 s.api.startMatchForController(null);
 assert.equal(prof().gamebreaker.progress,0);
 const c2={id:200001,gmlsnaps:1};
 s.setController(c2);
 const mid2=s.api.startMatchForController(c2);
 s.api.equipAssignedGamebreaker(id);
 assert.notEqual(mid2,mid);
 assert.equal(s.api.recordGamebreakerEvent({matchId:mid,playerId:id,playId:'old',kind:'coverage-stop'}),null);
 assert.equal(s.api.recordGamebreakerEvent({matchId:mid2,playerId:id,playId:'new',kind:'coverage-stop'}).progress,1);
 // Switching controller objects also starts a fresh unrelated match.
 const c3={id:200002,gmlsnaps:1};
 const mid3=s.api.startMatchForController(c3);
 assert.notEqual(mid3,mid2);
 assert.equal(s.api.profileAbilities(id).gamebreaker.progress,0);
});

test('QB Gamebreaker progress records completions and deactivates on interception or sack',()=>{
 const s=nativeSetup();
 const qb=s.player({fname:'Gunner',lname:'Stockton',position:1,randnum:520,skill:9,speed:8,strength:9,stamina:8});
 const id=s.api.nativePlayerId(qb);
 s.setController({id:5,gmlsnaps:1});
 const mid=s.api.startMatchForController({id:5,gmlsnaps:1});
 s.api.equipGamebreaker(id,'field-general');
 for(const p of ['1','2','3'])s.api.recordGamebreakerEvent({matchId:mid,playerId:id,playId:p,kind:'completion',yards:12});
 assert.equal(s.api.profileAbilities(id).gamebreaker.active,true);
 s.api.recordGamebreakerEvent({matchId:mid,playerId:id,playId:'4',kind:'interception'});
 assert.equal(s.api.profileAbilities(id).gamebreaker.active,false);
 assert.equal(s.api.profileAbilities(id).gamebreaker.progress,0);
});

test('marker draws a white X or gold star and turns the X red while active',()=>{
 const s=nativeSetup();
 const qb=s.player({fname:'Gunner',lname:'Stockton',position:1,randnum:520,skill:9,speed:8,strength:9,stamina:8});
 const db=s.player({fname:'Kj',lname:'Bolden',position:8,randnum:17,skill:6,speed:10,strength:6,stamina:8});
 const qid=s.api.nativePlayerId(qb),did=s.api.nativePlayerId(db);
 s.api.nativeProfile(qb);s.api.nativeProfile(db);
 const calls=[];
 const ctx={save(){},restore(){},translate(){},scale(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},stroke(){calls.push({op:'stroke',style:this.strokeStyle});},fill(){calls.push({op:'fill',style:this.fillStyle});},fillRect(){calls.push({op:'fillRect',style:this.fillStyle});},set lineWidth(v){},get lineWidth(){return 2;}};
 assert.equal(s.api.drawPlayerMarker(ctx,qid,10,10),true);
 assert.ok(calls.some(c=>c.op==='fill'&&c.style==='#f5c84c'));
 calls.length=0;
 s.api.beginMatch('m');s.api.equipGamebreaker(did,'shutdown');
 assert.equal(s.api.drawPlayerMarker(ctx,did,10,10),true);
 assert.ok(calls.some(c=>c.op==='stroke'&&c.style==='#ffffff'));
 assert.ok(!calls.some(c=>c.style==='#ff343f'));
 calls.length=0;
 for(const p of ['1','2'])s.api.recordGamebreakerEvent({matchId:'m',playerId:did,playId:p,kind:'coverage-stop'});
 assert.equal(s.api.drawPlayerMarker(ctx,did,10,10),true);
 assert.ok(calls.some(c=>c.op==='stroke'&&c.style==='#ff343f'));
});

test('profile output includes ability names, descriptions, activation requirements and live progress',()=>{
 const s=nativeSetup();
 const db=s.player({fname:'Kj',lname:'Bolden',position:8,randnum:17,skill:8,speed:10,strength:6,stamina:8});
 const id=s.api.nativePlayerId(db);
 s.api.nativeProfile(db);
 const rows=[];
 const container={replaceChildren(){rows.length=0;},appendChild(el){rows.push(el.textContent);}};
 s.api.beginMatch('m');s.api.equipGamebreaker(id,'shutdown');
 s.api.recordGamebreakerEvent({matchId:'m',playerId:id,playId:'1',kind:'coverage-stop'});
 assert.equal(s.api.renderProfile(container,id),true);
 const text=rows.join('\n');
 assert.match(text,/COVERAGE/);
 assert.match(text,/BALL HAWKING/);
 assert.match(text,/Sticks with receivers/);
 assert.match(text,/SHUTDOWN/);
 assert.match(text,/1\/2/);
 assert.match(text,/Activate: 2 pass breakups or coverage stops/);
 assert.match(text,/Deactivate: 1 coverage big play/);
});
