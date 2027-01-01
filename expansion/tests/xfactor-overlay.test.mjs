import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const abilitySource=readFileSync(new URL('../expansion-player-abilities.js',import.meta.url),'utf8');
const overlaySource=readFileSync(new URL('../expansion-xfactor-overlay.js',import.meta.url),'utf8');

function abilitySetup({off=[],def=[],practiceAbilities=false,settings={}}={}){
 const data=new Map(),mods=new Map();let online=false,practice=false,controller=null,seq=0;
 const abilitySettings=Object.assign({enabled:true,indicators:true,gamebreakers:true,physical:true,practiceAbilities},settings);
 const offPlayers=[],defPlayers=[];
 const root={
  localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},
  ds_exists:m=>!!m&&!!m.data,
  ds_map_find_value:(m,k)=>m&&m.data?m.data.get(k):undefined,
  ds_map_set:(m,k,v)=>{if(m&&m.data)m.data.set(k,v);},
  ds_map_find_first:m=>{if(!m||!m.data)return -4;const r=m.data.keys().next();return r.done?-4:r.value;},
  ds_map_find_next:(m,k)=>{if(!m||!m.data)return -4;const keys=[...m.data.keys()],i=keys.indexOf(k);return i<0||i===keys.length-1?-4:keys[i+1];},
  GetWithArray:a=>a===0x6c?offPlayers:a===0x6d?defPlayers:[],
  YYASSET_REF:a=>a,
  performance:{now:()=>Date.now()},
  RBDefense:{passTarget:null},
  document:{addEventListener(){}},
  RBEPracticeMode:{active:()=>practice},
  RBUAbilitySettings:{get:()=>Object.assign({},abilitySettings)},
  RBC27:{online:()=>online,controller:()=>controller,modifiers:name=>{if(!mods.has(name))mods.set(name,new Map());const m=mods.get(name);return {add:(id,fn)=>{m.set(id,fn);return true;}};}}
 };
 vm.runInNewContext(abilitySource,{window:root});
 let pid=100;
 function makePlayer(side,fields){
  const map={data:new Map(Object.entries(fields))};
  return {gmlpmap:map,id:++pid,gmloffense:side==='off',gmlposition:fields.position,gmlinum:fields.number??1,gmldead:false,x:fields.x??200,y:fields.y??200};
 }
 for(const f of off)offPlayers.push(makePlayer('off',f));
 for(const f of def)defPlayers.push(makePlayer('def',f));
 function apply(name,value,ctx){let v=value;for(const fn of mods.get(name)?.values()||[])v=fn(v,ctx);return v;}
 const c={id:900,gmlsnaps:1,gmldown:1,gmlquarter:1,gmlteam_score:[0,0],gmlpossession:0,gmlhuman_team:0,gmlstate:2};
 controller=c;
 return {api:root.RBUPlayerAbilities,root,c,apply,mods,off:offPlayers,def:defPlayers,settings:abilitySettings,player:(side,fields)=>makePlayer(side,fields),setController:v=>{controller=v;},setOnline:v=>{online=v;},setPractice:v=>{practice=v;}};
}

const LOW={skill:5,speed:5,strength:5,stamina:5,randnum:9,teamid:1};

test('X-Factor lineup picks the best real players at QB, WR, RB, EDGE and CB and equips them',()=>{
 const s=abilitySetup({
  off:[
   {fname:'Starter',lname:'Quarterback',position:1,randnum:1,teamid:1,skill:9,speed:6,strength:5,stamina:7,number:1},
   {fname:'Backup',lname:'Quarterback',position:1,randnum:2,teamid:1,skill:5,speed:5,strength:5,stamina:5,number:12},
   {fname:'Fast',lname:'Receiver',position:4,randnum:3,teamid:1,skill:8,speed:9,strength:5,stamina:6,number:11},
   {fname:'Slot',lname:'Receiver',position:4,randnum:4,teamid:1,skill:7,speed:6,strength:5,stamina:6,number:5},
   {fname:'Starting',lname:'Runningback',position:2,randnum:5,teamid:1,skill:7,speed:9,strength:8,stamina:7,number:2},
   {fname:'Backup',lname:'Runningback',position:2,randnum:6,teamid:1,skill:5,speed:5,strength:5,stamina:5,number:22}
  ],
  def:[
   {fname:'Best',lname:'Edge',position:6,randnum:7,teamid:2,skill:8,speed:9,strength:9,stamina:7,number:8},
   {fname:'Other',lname:'Edge',position:6,randnum:8,teamid:2,skill:5,speed:5,strength:5,stamina:5,number:90},
   {fname:'Best',lname:'Corner',position:8,randnum:11,teamid:2,skill:9,speed:9,strength:5,stamina:7,number:4},
   {fname:'Other',lname:'Corner',position:8,randnum:12,teamid:2,skill:5,speed:5,strength:5,stamina:5,number:24}
  ]
 });
 const cards=Array.from(s.api.xFactorLineup(s.c));
 assert.equal(cards.length,5);
 assert.deepEqual(Array.from(cards,c=>c.slot),['QB','WR','RB','EDGE','CB']);
 assert.deepEqual(Array.from(cards,c=>c.side),['offense','offense','offense','defense','defense']);
 const bySlot=Object.fromEntries(cards.map(c=>[c.slot,c]));
 assert.equal(bySlot.QB.name,'Starter Quarterback');
 assert.equal(bySlot.WR.name,'Fast Receiver');
 assert.equal(bySlot.RB.name,'Starting Runningback');
 assert.equal(bySlot.EDGE.name,'Best Edge');
 assert.equal(bySlot.CB.name,'Best Corner');
 assert.equal(bySlot.QB.title,'Field General');assert.equal(bySlot.QB.icon,'star');assert.equal(bySlot.QB.ability,'field-general');
 assert.equal(bySlot.WR.title,'Unstoppable');assert.equal(bySlot.WR.icon,'wings');assert.equal(bySlot.WR.ability,'unstoppable');
 assert.equal(bySlot.RB.title,'Freight Train');assert.equal(bySlot.RB.icon,'truck');assert.equal(bySlot.RB.ability,'freight-train');
 assert.equal(bySlot.EDGE.title,'Unstoppable Force');assert.equal(bySlot.EDGE.icon,'force');assert.equal(bySlot.EDGE.ability,'shutdown');
 assert.equal(bySlot.CB.title,'Shutdown');assert.equal(bySlot.CB.icon,'eye');assert.equal(bySlot.CB.ability,'shutdown');
 assert.equal(String(bySlot.QB.number),'1');assert.equal(String(bySlot.EDGE.number),'8');
 for(const card of cards){
  assert.equal(s.api.xFactorRole(card.playerId),card.role);
  assert.equal(s.api.xFactorState(card.playerId).ability,card.ability);
  assert.equal(card.active,false);
  assert.equal(card.progress,0);
  assert.ok(card.target>=1);
  assert.ok(card.requirement.length>0);
  assert.ok(card.effect.length>0);
  assert.ok(card.activeEffect.length>0);
 }
 assert.equal(s.api.xFactorRoles().QB.title,'Field General');
 assert.equal(s.api.xFactorInfo('CB').icon,'eye');
 assert.equal(s.api.xFactorInfo('nope'),null);
});

test('X-Factor lineup falls back to TE, LB and S when the primary positions are absent',()=>{
 const s=abilitySetup({
  off:[
   {fname:'Tight',lname:'End',position:3,randnum:31,teamid:1,skill:8,speed:8,strength:7,stamina:7,number:88},
   {fname:'Tight',lname:'Backup',position:3,randnum:32,teamid:1,skill:5,speed:5,strength:5,stamina:5,number:85},
   {fname:'Speed',lname:'Back',position:2,randnum:33,teamid:1,skill:6,speed:8,strength:7,stamina:6,number:20},
   {fname:'Passer',lname:'One',position:1,randnum:34,teamid:1,skill:8,speed:5,strength:5,stamina:6,number:10}
  ],
  def:[
   {fname:'Line',lname:'Backer',position:7,randnum:35,teamid:2,skill:8,speed:8,strength:8,stamina:7,number:7},
   {fname:'Safe',lname:'Ty',position:9,randnum:36,teamid:2,skill:8,speed:8,strength:6,stamina:7,number:3}
  ]
 });
 const cards=Array.from(s.api.xFactorLineup(s.c));
 assert.equal(cards.length,5);
 const bySlot=Object.fromEntries(cards.map(c=>[c.slot,c]));
 assert.equal(bySlot.WR.name,'Tight End');
 assert.equal(bySlot.WR.role,'WR');
 assert.equal(bySlot.EDGE.name,'Line Backer');
 assert.equal(bySlot.EDGE.role,'EDGE');
 assert.equal(bySlot.CB.name,'Safe Ty');
 assert.equal(bySlot.CB.role,'CB');
});

test('X-Factor lineup and equipXFactor respect online, practice, invalid and existing Gamebreakers',()=>{
 const s=abilitySetup({off:[{...LOW,fname:'Low',lname:'Qb',position:1,randnum:41}],def:[{...LOW,fname:'Low',lname:'Cb',position:8,randnum:42}]});
 assert.equal(s.api.xFactorLineup(s.c).length,2);
 s.setOnline(true);
 assert.equal(s.api.xFactorLineup(s.c).length,0);
 s.setOnline(false);
 s.setPractice(true);
 assert.equal(s.api.xFactorLineup(s.c).length,0);
 s.setPractice(false);
 assert.equal(s.api.xFactorLineup(s.c).length,2);

 const s2=abilitySetup();
 const p=s2.player('off',{...LOW,fname:'Existing',lname:'Breaker',position:1,randnum:43});
 const id=s2.api.nativePlayerId(p);
 s2.api.beginMatch('m-existing');
 assert.equal(s2.api.equipXFactor(id,'not-an-ability','QB'),false);
 assert.equal(s2.api.equipGamebreaker(id,'unstoppable'),true);
 assert.equal(s2.api.equipXFactor(id,'field-general','QB'),false);
 assert.equal(s2.api.gamebreakerState(id).ability,'unstoppable');
 assert.equal(s2.api.xFactorRole(id),null);
 assert.equal(s2.api.equipXFactor(id,'unstoppable','WR'),true);
 assert.equal(s2.api.xFactorRole(id),'WR');
 assert.equal(s2.api.gamebreakerState(id).ability,'unstoppable');
});

test('X-Factor roster is match-owned: fills late roles, keeps cards through dead players and special-teams lists',()=>{
 const s=abilitySetup({
  off:[
   {fname:'Wide',lname:'Receiver',position:4,randnum:71,teamid:1,skill:8,speed:9,strength:5,stamina:6,number:11},
   {fname:'Running',lname:'Back',position:2,randnum:72,teamid:1,skill:7,speed:9,strength:8,stamina:7,number:2}
  ],
  def:[
   {fname:'Edge',lname:'Rusher',position:6,randnum:73,teamid:2,skill:8,speed:9,strength:9,stamina:7,number:8},
   {fname:'Corner',lname:'Back',position:8,randnum:74,teamid:2,skill:9,speed:9,strength:5,stamina:7,number:4}
  ]
 });
 const first=Array.from(s.api.xFactorLineup(s.c));
 assert.equal(first.length,4);
 assert.deepEqual(Array.from(first,c=>c.slot),['WR','RB','EDGE','CB']);
 const wrId=first.find(c=>c.slot==='WR').playerId,mid=s.api.matchId();
 s.api.recordGamebreakerEvent({matchId:mid,playerId:wrId,playId:'xf-stable-1',kind:'reception',yards:18});
 assert.equal(s.api.gamebreakerState(wrId).progress,1);
 // A normal formation fills the missing QB role without replacing existing cards.
 const qb=s.player('off',{fname:'Late',lname:'Quarterback',position:1,randnum:75,teamid:1,skill:9,speed:6,strength:5,stamina:7,number:1});
 s.off.push(qb);
 const full=Array.from(s.api.xFactorLineup(s.c));
 assert.equal(full.length,5);
 assert.deepEqual(Array.from(full,c=>c.slot),['QB','WR','RB','EDGE','CB']);
 assert.equal(full.find(c=>c.slot==='QB').name,'Late Quarterback');
 assert.equal(full.find(c=>c.slot==='WR').name,'Wide Receiver');
 assert.equal(full.find(c=>c.slot==='WR').playerId,wrId);
 assert.equal(full.find(c=>c.slot==='WR').progress,1);
 // Dead players and special-teams-only lists keep the match-owned cards and progress.
 s.off[0].gmldead=true;
 s.off.length=0;s.def.length=0;
 s.off.push(s.player('off',{fname:'Kick',lname:'Returner',position:13,randnum:76,teamid:1,skill:5,speed:8,strength:5,stamina:6,number:23}));
 s.def.push(s.player('def',{fname:'Kick',lname:'Coverage',position:12,randnum:77,teamid:2,skill:5,speed:8,strength:5,stamina:6,number:45}));
 const later=Array.from(s.api.xFactorLineup(s.c));
 assert.equal(later.length,5);
 assert.deepEqual(Array.from(later,c=>c.slot),['QB','WR','RB','EDGE','CB']);
 assert.equal(later.find(c=>c.slot==='WR').name,'Wide Receiver');
 assert.equal(later.find(c=>c.slot==='WR').progress,1);
 assert.equal(s.api.xFactorRole(wrId),'WR');
});

test('X-Factor modifiers work without indicators and when physical abilities are off',()=>{
 const s=abilitySetup({settings:{indicators:false,physical:false}});
 const qb=s.player('off',{...LOW,fname:'Quiet',lname:'Qb',position:1,randnum:80});
 const wr=s.player('off',{...LOW,fname:'Quiet',lname:'Wr',position:4,randnum:81});
 const id=s.api.nativePlayerId(qb);
 s.api.startMatchForController(s.c);const mid=s.api.matchId();
 const before=s.apply('pass.cpuAccuracy',0.5,{qb});
 s.off.push(qb,wr);
 const base=s.apply('pass.cpuAccuracy',0.5,{qb});
 assert.ok(base>before,'X-Factor baseline must apply with indicators off and physical off');
 assert.equal(s.api.xFactorRole(id),'QB');
 const cards=Array.from(s.api.xFactorLineup(s.c));
 assert.equal(cards.length,2);
 assert.equal(cards[0].slot,'QB');
 for(let i=0;i<3;i++)s.api.recordGamebreakerEvent({matchId:mid,playerId:id,playId:'quiet-'+i,kind:'completion',yards:12});
 assert.equal(s.api.xFactorActive(id),true);
 assert.ok(s.apply('pass.cpuAccuracy',0.5,{qb})>base,'X-Factor active bonus must apply with physical off');
});

test('X-Factor selection skips players with a different existing Gamebreaker',()=>{
 const s=abilitySetup();
 const stars=s.player('off',{...LOW,fname:'Ice',lname:'Starter',position:1,randnum:90,skill:9,speed:6,strength:5,stamina:7});
 const next=s.player('off',{...LOW,fname:'Next',lname:'Quarterback',position:1,randnum:91,skill:6,speed:5,strength:5,stamina:5});
 const starId=s.api.nativePlayerId(stars),nextId=s.api.nativePlayerId(next);
 s.api.startMatchForController(s.c);
 assert.equal(s.api.equipGamebreaker(starId,'ice-in-his-veins'),true);
 s.off.push(stars,next);
 const cards=Array.from(s.api.xFactorLineup(s.c));
 assert.equal(cards.length,1);
 assert.equal(cards[0].slot,'QB');
 assert.equal(cards[0].name,'Next Quarterback');
 assert.equal(s.api.xFactorRole(starId),null);
 assert.equal(s.api.xFactorRole(nextId),'QB');
 assert.equal(s.api.gamebreakerState(starId).ability,'ice-in-his-veins');
 assert.equal(s.api.xFactorState(starId),null);
 // Only a mismatched candidate leaves the role empty instead of showing a wrong card.
 const t=abilitySetup();
 const only=t.player('off',{...LOW,fname:'Only',lname:'Quarterback',position:1,randnum:92,skill:9,speed:6,strength:5,stamina:7});
 const onlyId=t.api.nativePlayerId(only);
 t.api.startMatchForController(t.c);
 assert.equal(t.api.equipGamebreaker(onlyId,'ice-in-his-veins'),true);
 t.off.push(only);
 assert.equal(t.api.xFactorLineup(t.c).length,0);
 assert.equal(t.api.xFactorRole(onlyId),null);
});

test('X-Factor baseline and active modifiers change gameplay for QB, WR, RB, EDGE and CB',()=>{
 // QB: Field General improves accuracy and receiver read quality.
 {
  const s=abilitySetup();
  const qb=s.player('off',{...LOW,fname:'Low',lname:'Qb',position:1,randnum:51});
  const wr=s.player('off',{...LOW,fname:'Low',lname:'Wr',position:4,randnum:52});
  const id=s.api.nativePlayerId(qb);
  s.api.startMatchForController(s.c);const mid=s.api.matchId();
  const beforeAcc=s.apply('pass.cpuAccuracy',0.5,{qb});
  const beforeRead=s.apply('receiverRead',{quality:5,player:wr},{player:wr,defenders:[],qb}).quality;
  s.off.push(qb,wr);
  assert.equal(s.api.xFactorActive(id),false);
  const baseAcc=s.apply('pass.cpuAccuracy',0.5,{qb});
  assert.equal(s.api.xFactorRole(id),'QB');
  const baseRead=s.apply('receiverRead',{quality:5,player:wr},{player:wr,defenders:[],qb}).quality;
  assert.ok(baseAcc>beforeAcc,'QB baseline accuracy must increase');
  assert.ok(baseRead>beforeRead,'QB baseline read must increase');
  for(let i=0;i<3;i++)s.api.recordGamebreakerEvent({matchId:mid,playerId:id,playId:'qb-'+i,kind:'completion',yards:12});
  assert.equal(s.api.xFactorActive(id),true);
  const activeAcc=s.apply('pass.cpuAccuracy',0.5,{qb});
  const activeRead=s.apply('receiverRead',{quality:5,player:wr},{player:wr,defenders:[],qb}).quality;
  assert.ok(activeAcc>baseAcc,'QB active accuracy must beat baseline');
  assert.ok(activeRead>baseRead,'QB active read must beat baseline');
  s.setOnline(true);
  assert.equal(s.apply('pass.cpuAccuracy',0.5,{qb}),beforeAcc);
  assert.equal(s.api.xFactorActive(id),false);
  s.setOnline(false);s.setPractice(true);
  assert.equal(s.apply('pass.cpuAccuracy',0.5,{qb}),beforeAcc);
  s.setPractice(false);
  assert.ok(s.apply('pass.cpuAccuracy',0.5,{qb})>baseAcc);
 }
 // WR: Unstoppable improves catch reach and read quality.
 {
  const s=abilitySetup();
  const qb=s.player('off',{...LOW,fname:'Low',lname:'Qb',position:1,randnum:53});
  const wr=s.player('off',{...LOW,fname:'Low',lname:'Wr',position:4,randnum:54});
  const id=s.api.nativePlayerId(wr);
  const mid=s.api.startMatchForController(s.c);
  const beforeReach=s.apply('catch.reach',10,{player:wr});
  const beforeRead=s.apply('receiverRead',{quality:5,player:wr},{player:wr,defenders:[],qb}).quality;
  s.off.push(wr);
  assert.equal(s.api.xFactorRole(id),'WR');
  const baseReach=s.apply('catch.reach',10,{player:wr});
  const baseRead=s.apply('receiverRead',{quality:5,player:wr},{player:wr,defenders:[],qb}).quality;
  assert.ok(baseReach>beforeReach,'WR baseline reach must increase');
  assert.ok(baseRead>beforeRead,'WR baseline read must increase');
  for(let i=0;i<3;i++)s.api.recordGamebreakerEvent({matchId:mid,playerId:id,playId:'wr-'+i,kind:'reception',yards:16});
  assert.equal(s.api.xFactorActive(id),true);
  assert.ok(s.apply('catch.reach',10,{player:wr})>baseReach,'WR active reach must beat baseline');
  assert.ok(s.apply('receiverRead',{quality:5,player:wr},{player:wr,defenders:[],qb}).quality>baseRead,'WR active read must beat baseline');
 }
 // RB: Freight Train lowers tackle strength against the back.
 {
  const s=abilitySetup();
  const rb=s.player('off',{...LOW,fname:'Low',lname:'Rb',position:2,randnum:55});
  const dl=s.player('def',{...LOW,fname:'Low',lname:'Dl',position:6,randnum:56});
  const id=s.api.nativePlayerId(rb);
  const mid=s.api.startMatchForController(s.c);
  const before=s.apply('tackle.strength',1,{attacker:dl,target:rb});
  s.off.push(rb);
  const base=s.apply('tackle.strength',1,{attacker:dl,target:rb});
  assert.equal(s.api.xFactorRole(id),'RB');
  assert.ok(base<before,'RB baseline must lower tackle strength');
  for(let i=0;i<3;i++)s.api.recordGamebreakerEvent({matchId:mid,playerId:id,playId:'rb-'+i,kind:'rush',yards:11});
  assert.equal(s.api.xFactorActive(id),true);
  const active=s.apply('tackle.strength',1,{attacker:dl,target:rb});
  assert.ok(active<base,'RB active must lower tackle strength further');
  assert.ok(active>=0.6);
 }
 // EDGE: Unstoppable Force improves read delay, catch reach and tackle reach.
 {
  const s=abilitySetup();
  const edge=s.player('def',{...LOW,fname:'Low',lname:'Edge',position:6,randnum:58});
  const id=s.api.nativePlayerId(edge);
  const mid=s.api.startMatchForController(s.c);
  const beforeDelay=s.apply('run.readDelay',12,{player:edge});
  const beforeReach=s.apply('catch.reach',10,{player:edge});
  const beforeTackleReach=s.apply('tackle.reach',10,{player:edge});
  s.def.push(edge);
  assert.equal(s.api.xFactorRole(id),'EDGE');
  const baseDelay=s.apply('run.readDelay',12,{player:edge});
  const baseReach=s.apply('catch.reach',10,{player:edge});
  const baseTackleReach=s.apply('tackle.reach',10,{player:edge});
  assert.ok(baseDelay<beforeDelay,'EDGE baseline read delay must drop');
  assert.ok(baseReach>beforeReach,'EDGE baseline catch reach must rise');
  assert.ok(baseTackleReach>beforeTackleReach,'EDGE baseline tackle reach must rise');
  for(let i=0;i<2;i++)s.api.recordGamebreakerEvent({matchId:mid,playerId:id,playId:'edge-'+i,kind:'coverage-stop'});
  assert.equal(s.api.xFactorActive(id),true);
  assert.ok(s.apply('run.readDelay',12,{player:edge})<baseDelay,'EDGE active read delay must beat baseline');
  assert.ok(s.apply('catch.reach',10,{player:edge})>baseReach,'EDGE active catch reach must beat baseline');
  assert.ok(s.apply('tackle.reach',10,{player:edge})>baseTackleReach,'EDGE active tackle reach must beat baseline');
 }
 // CB: Shutdown improves catch reach, tackle reach and read delay.
 {
  const s=abilitySetup();
  const cb=s.player('def',{...LOW,fname:'Low',lname:'Cb',position:8,randnum:60});
  const id=s.api.nativePlayerId(cb);
  const mid=s.api.startMatchForController(s.c);
  const beforeDelay=s.apply('run.readDelay',12,{player:cb});
  const beforeReach=s.apply('catch.reach',10,{player:cb});
  const beforeTackleReach=s.apply('tackle.reach',10,{player:cb});
  s.def.push(cb);
  assert.equal(s.api.xFactorRole(id),'CB');
  const baseDelay=s.apply('run.readDelay',12,{player:cb});
  const baseReach=s.apply('catch.reach',10,{player:cb});
  const baseTackleReach=s.apply('tackle.reach',10,{player:cb});
  assert.ok(baseDelay<beforeDelay,'CB baseline read delay must drop');
  assert.ok(baseReach>beforeReach,'CB baseline catch reach must rise');
  assert.ok(baseTackleReach>beforeTackleReach,'CB baseline tackle reach must rise');
  for(let i=0;i<2;i++)s.api.recordGamebreakerEvent({matchId:mid,playerId:id,playId:'cb-'+i,kind:'coverage-stop'});
  assert.equal(s.api.xFactorActive(id),true);
  assert.ok(s.apply('run.readDelay',12,{player:cb})<baseDelay,'CB active read delay must beat baseline');
  assert.ok(s.apply('catch.reach',10,{player:cb})>baseReach,'CB active catch reach must beat baseline');
  assert.ok(s.apply('tackle.reach',10,{player:cb})>baseTackleReach,'CB active tackle reach must beat baseline');
 }
});

test('EDGE X-Factor earns one stop per play from tackles and activates after two stops',()=>{
 const s=abilitySetup({off:[{...LOW,fname:'Low',lname:'Rb',position:2,randnum:61}],def:[{...LOW,fname:'Low',lname:'Edge',position:6,randnum:62}]});
 const rb=s.off[0],edge=s.def[0],id=s.api.nativePlayerId(edge);
 s.api.startMatchForController(s.c);
 assert.equal(s.api.equipXFactor(id,'shutdown','EDGE'),true);
 assert.equal(s.api.gamebreakerState(id).progress,0);
 s.apply('tackle.strength',1,{attacker:edge,target:rb});
 assert.equal(s.api.gamebreakerState(id).progress,1);
 s.apply('tackle.strength',1,{attacker:edge,target:rb});
 assert.equal(s.api.gamebreakerState(id).progress,1,'same play must count once');
 s.c.gmlsnaps=2;
 s.apply('tackle.strength',1,{attacker:edge,target:rb});
 const state=s.api.gamebreakerState(id);
 assert.equal(state.progress,2);
 assert.equal(state.active,true);
 assert.equal(s.api.xFactorActive(id),true);
 assert.match(s.api.xFactorLineup(s.c).find(c=>c.slot==='EDGE').requirement,/tackles/i);
 s.c.gmlsnaps=3;s.setOnline(true);
 s.apply('tackle.strength',1,{attacker:edge,target:rb});
 assert.equal(s.api.gamebreakerState(id).progress,2);
 s.setOnline(false);
 assert.equal(s.api.xFactorActive(id),true);
});

function overlaySetup(){
 const clock={t:0},winEvents={};
 class ClassList{
  constructor(){this.set=new Set();}
  add(...names){for(const n of names)if(n)this.set.add(n);}
  remove(...names){for(const n of names)this.set.delete(n);}
  toggle(name,force){const on=force===undefined?!this.set.has(name):!!force;if(on)this.set.add(name);else this.set.delete(name);return on;}
  contains(name){return this.set.has(name);}
  get value(){return [...this.set].join(' ');}
  set value(v){this.set=new Set(String(v||'').split(/\s+/).filter(Boolean));}
 }
 class El{
  constructor(tag,ns=null){
   this.tagName=String(tag).toUpperCase();this.localName=String(tag);this.namespace=ns;this.children=[];this.parent=null;
   this.attrs={};this.events={};this.id='';this.title='';this.open=false;this._text='';this._rect=null;
   this.classList=new ClassList();this.style={setProperty:(k,v)=>{this.style[k]=String(v);}};
  }
  get className(){return this.classList.value;}
  set className(v){this.classList.value=v;}
  get textContent(){return this.children.length?this.children.map(c=>c.textContent).join(''):this._text;}
  set textContent(v){for(const c of this.children)c.parent=null;this.children=[];this._text=String(v);}
  appendChild(e){if(e.parent)e.remove();this.children.push(e);e.parent=this;return e;}
  append(...nodes){for(const n of nodes)this.appendChild(n);}
  remove(){if(!this.parent)return;const p=this.parent;this.parent=null;p.children=p.children.filter(c=>c!==this);}
  replaceChildren(...nodes){for(const c of this.children)c.parent=null;this.children=[];this.append(...nodes);}
  setAttribute(k,v){const s=String(v);if(k==='id')this.id=s;else if(k==='class')this.className=s;else this.attrs[k]=s;}
  getAttribute(k){if(k==='id')return this.id;if(k==='class')return this.className;return Object.hasOwn(this.attrs,k)?this.attrs[k]:null;}
  addEventListener(type,fn){(this.events[type]??=[]).push(fn);}
  dispatch(type,data={}){
   const ev={type,target:this,cancelable:true,defaultPrevented:false,preventDefault(){this.defaultPrevented=true;},...data};
   for(const fn of [...(this.events[type]||[])])fn(ev);
   return ev;
  }
  querySelectorAll(sel){const out=[];walk(this,e=>{if(e!==this&&matches(e,sel))out.push(e);});return out;}
  querySelector(sel){return this.querySelectorAll(sel)[0]||null;}
  getBoundingClientRect(){
   if(this._rect)return {left:this._rect.left,top:this._rect.top,width:this._rect.width,height:this._rect.height,right:this._rect.left+this._rect.width,bottom:this._rect.top+this._rect.height,x:this._rect.left,y:this._rect.top};
   return {left:0,top:0,width:0,height:0,right:0,bottom:0,x:0,y:0};
  }
 }
 function walk(node,fn){for(const c of node.children||[]){fn(c);walk(c,fn);}}
 function matches(el,sel){
  if(!sel)return false;
  if(sel==='dialog[open]')return el.tagName==='DIALOG'&&!!el.open;
  const m=/^([a-z]+)?(?:#([\w-]+))?(?:\.([\w-]+))?(?:\[([\w-]+)\])?$/i.exec(sel);
  if(!m)return false;
  if(m[1]&&el.localName.toLowerCase()!==m[1].toLowerCase())return false;
  if(m[2]&&el.id!==m[2])return false;
  if(m[3]&&!el.classList.contains(m[3]))return false;
  if(m[4]&&!Object.hasOwn(el.attrs,m[4]))return false;
  return true;
 }
 function find(node,pred){for(const c of node.children){if(pred(c))return c;const sub=find(c,pred);if(sub)return sub;}return null;}
 const head=new El('head'),body=new El('body');
 const canvas=new El('canvas');canvas.id='canvas';canvas._rect={left:0,top:0,width:960,height:540};body.appendChild(canvas);
 const scorebug=new El('canvas');scorebug.id='rbc-scorebug';scorebug._rect={left:44,top:460,width:872,height:60};body.appendChild(scorebug);
 const document={
  head,body,
  createElement:tag=>new El(tag),
  createElementNS:(ns,tag)=>new El(tag,ns),
  getElementById:id=>find(head,e=>e.id===id)||find(body,e=>e.id===id),
  querySelector:sel=>sel==='dialog[open]'?find(body,e=>e.tagName==='DIALOG'&&e.open):null,
  addEventListener(){}
 };
 const mainView={x:0,y:0,w:960,h:540};
 const built={room:17,view_camera:[mainView],view_current:0};
 const settings={enabled:true,indicators:true,gamebreakers:true,practiceAbilities:false};
 let online=false,practice=false;
 const controller={gmlstate:2,gmlkicking:0},ball={gmlstate:0};
 function player(x,y){return {x,y,gmldead:false,gmlpmap:{data:new Map([['skin',1]])}};}
 function baseCards(){
  return [
   {side:'offense',slot:'QB',role:'QB',playerId:'p-qb',ability:'field-general',title:'Field General',icon:'star',name:'Gunner Stockton',shortName:'Stockton',number:'1',progress:0,target:3,active:false,requirement:'3 completions of 10+ yards',lossText:'1 interception or sack',effect:'Reads the defense and throws with better accuracy.',activeEffect:'Active: sharper reads and stronger accuracy.',player:player(300,200)},
   {side:'offense',slot:'WR',role:'WR',playerId:'p-wr',ability:'unstoppable',title:'Unstoppable',icon:'wings',name:'Talyn Taylor',shortName:'Taylor',number:'11',progress:1,target:3,active:false,requirement:'3 receptions of 15+ yards',lossText:'2 failed targets',effect:'Gets open and wins contested catches.',activeEffect:'Active: wider separation and stronger catch reach.',player:player(420,220)},
   {side:'offense',slot:'RB',role:'RB',playerId:'p-rb',ability:'freight-train',title:'Freight Train',icon:'truck',name:'Nate Fraizer',shortName:'Fraizer',number:'2',progress:2,target:3,active:false,requirement:'3 rushes of 10+ yards',lossText:'1 tackle for loss',effect:'Breaks tackles and shrugs off dives.',activeEffect:'Active: dominant contact balance and stiff-arms.',player:player(250,260)},
   {side:'defense',slot:'EDGE',role:'EDGE',playerId:'p-edge',ability:'shutdown',title:'Unstoppable Force',icon:'force',name:'Tawfiq Thomas',shortName:'Thomas',number:'8',progress:1,target:2,active:false,requirement:'2 defensive stops (tackles, tips or breakups)',lossText:'Stays active for the match',effect:'Wins pass-rush and tackle reps. Tackles count as stops.',activeEffect:'Active: more tackle power, reach and pursuit.',player:player(480,300)},
   {side:'defense',slot:'CB',role:'CB',playerId:'p-cb',ability:'shutdown',title:'Shutdown',icon:'eye',name:'Jaylen Mbakwe',shortName:'Mbakwe',number:'4',progress:0,target:2,active:false,requirement:'2 pass breakups or coverage stops',lossText:'1 coverage big play',effect:'Sticks in coverage and contests throws.',activeEffect:'Active: stronger coverage reach and tackling.',player:player(520,210)}
  ];
 }
 const lineup=baseCards(),liveOff=[],liveDef=[];
 for(const c of lineup)(c.side==='offense'?liveOff:liveDef).push(c.player);
 let nativeIdCalls=0;
 const root={
  YYASSET_REF:id=>id,GetWithArray:id=>id===0x6f?[ball]:id===0x6c?liveOff:id===0x6d?liveDef:[],
  document,performance:{now:()=>++clock.t},
  getComputedStyle:el=>({display:el.style.display||'block'}),
  addEventListener:(type,fn)=>{(winEvents[type]??=[]).push(fn);},
  removeEventListener:(type,fn)=>{winEvents[type]=(winEvents[type]||[]).filter(f=>f!==fn);},requestAnimationFrame(){return 1;},cancelAnimationFrame(){},
  ds_map_find_value:(m,k)=>m?.data?.get(k),
  RBUAbilitySettings:{get:()=>settings},
  RBC27:{online:()=>online,controller:()=>controller,modifiers:()=>({add(){return true;}})},
  g_pBuiltIn:built,
  camera_get_view_x:vc=>vc?.x??0,camera_get_view_y:vc=>vc?.y??0,camera_get_view_width:vc=>vc?.w??960,camera_get_view_height:vc=>vc?.h??540,
  RBEPracticeMode:{active:()=>practice},RBUPregame:{active:()=>false},
  RBUPlayerAbilities:{xFactorLineup:()=>lineup,nativePlayerId:p=>{nativeIdCalls++;return p?.playerId??null;}}
 };
 root.window=root;
 vm.runInNewContext(overlaySource,{window:root});
 function fire(type,ev){for(const fn of winEvents[type]||[])fn({type,preventDefault(){},...ev});}
 return {root,document,El,api:root.RBUXFactorOverlay,settings,lineup,built,mainView,controller,ball,liveOff,liveDef,
  setOnline:v=>{online=v;},setPractice:v=>{practice=v;},fire,nativeIdCalls:()=>nativeIdCalls,
  replaceLive:(side,oldPlayer,nextPlayer)=>{const arr=side==='offense'?liveOff:liveDef,i=arr.indexOf(oldPlayer);if(i>=0)arr[i]=nextPlayer;else arr.push(nextPlayer);return nextPlayer;},
  el:()=>document.getElementById('rbuxf-root'),
  cards:()=>document.getElementById('rbuxf-root').querySelectorAll('.rbuxf-card')};
}

test('X-Factor overlay renders five cards, emblems, pips, markers and curved lines in a live match',()=>{
 const s=overlaySetup();
 assert.equal(s.api.status(),'installed');
 s.api.refresh();
 const root=s.el();
 assert.ok(root);
 assert.equal(root.style.display,'block');
 assert.ok(root.classList.contains('rbuxf-on'));
 assert.equal(root.classList.contains('rbuxf-vision-on'),false);
 assert.equal(root.style.width,'960px');
 assert.equal(root.style.height,'540px');
 assert.equal(root.style['--rbuxf-vw'],'9.600px');
 assert.equal(root.style['--rbuxf-vh'],'5.400px');
 assert.equal(root.classList.contains('rbuxf-narrow'),false);
 assert.equal(root.classList.contains('rbuxf-short'),false);
 const artifacts=s.root.document.getElementById('rbuxf-css');
 assert.ok(artifacts&&artifacts.textContent.includes('#rbuxf-root'));
 const panels=root.querySelectorAll('.rbuxf-panel');
 assert.equal(panels.length,2);
 const offense=panels.find(p=>p.classList.contains('offense')),defense=panels.find(p=>p.classList.contains('defense'));
 assert.equal(offense.style.display,'flex');assert.equal(defense.style.display,'flex');
 assert.equal(offense.style.bottom,'88px');assert.equal(defense.style.bottom,'88px');
 assert.equal(offense.querySelector('.rbuxf-head-title').textContent,'OFFENSE X-FACTORS');
 assert.equal(defense.querySelector('.rbuxf-head-title').textContent,'DEFENSE X-FACTORS');
 const cards=s.cards();
 assert.equal(cards.length,5);
 assert.deepEqual(Array.from(cards,c=>c.querySelector('.rbuxf-title').textContent),['Field General','Unstoppable','Freight Train','Unstoppable Force','Shutdown']);
 assert.deepEqual(Array.from(cards,c=>c.querySelector('.rbuxf-slot').textContent),['QB','WR','RB','EDGE','CB']);
 assert.equal(cards[0].querySelectorAll('.rbuxf-pip').length,3);
 assert.equal(cards[0].querySelectorAll('.rbuxf-pip').filter(p=>p.classList.contains('on')).length,0);
 assert.equal(cards[1].querySelectorAll('.rbuxf-pip').filter(p=>p.classList.contains('on')).length,1);
 assert.equal(cards[2].querySelectorAll('.rbuxf-pip').filter(p=>p.classList.contains('on')).length,2);
 assert.equal(cards[3].querySelectorAll('.rbuxf-pip').length,2);
 assert.ok(cards.every(c=>c.querySelector('.rbuxf-emblem').children.some(ch=>ch.localName==='svg')));
 assert.ok(cards.every(c=>c.querySelector('.rbuxf-portrait').children.some(ch=>ch.localName==='svg')));
 assert.equal(cards[0].querySelector('.rbuxf-player').textContent,'#1 Stockton');
 assert.match(cards[3].title,/Tawfiq Thomas - 1\/2 - 2 defensive stops/);
 const hint=root.querySelector('#rbuxf-hint');
 assert.ok(hint);
 assert.match(hint.textContent,/HOLD FOR X-FACTOR VISIONV/);
 assert.ok(Math.abs(parseFloat(hint.style.top)-540*.197)<1e-6);
 const markers=root.querySelectorAll('.rbuxf-marker');
 assert.equal(markers.length,5);
 const qb=markers.find(m=>m.getAttribute('data-slot')==='QB');
 assert.ok(qb&&qb.classList.contains('offense'));
 assert.equal(qb.style.display,'grid');
 assert.equal(qb.style.transform,'translate(300.0px,209.0px) translate(-50%,-50%)');
 assert.ok(qb.querySelector('.rbuxf-ring'));
 assert.ok(qb.querySelector('.rbuxf-x'));
 assert.equal(markers.find(m=>m.getAttribute('data-slot')==='CB').getAttribute('data-slot'),'CB');
 const lines=root.querySelectorAll('.rbuxf-line');
 assert.equal(lines.length,5);
 assert.ok(lines.every(l=>l.style.display==='none'),'connector lines stay hidden until X-Factor Vision is held');
 s.api.openVision();
 assert.equal(s.api.isVision(),true);
 assert.ok(lines.every(l=>l.style.display==='block'));
 assert.ok(lines.every(l=>String(l.getAttribute('d')).startsWith('M ')&&String(l.getAttribute('d')).includes(' C ')));
 s.api.closeVision();
 assert.ok(lines.every(l=>l.style.display==='none'));
 const snap=s.api.snapshot();
 assert.equal(snap.installed,true);assert.equal(snap.visible,true);assert.equal(snap.vision,false);assert.equal(snap.cards.length,5);
 assert.equal(snap.cards[0].title,'Field General');assert.equal(snap.cards[1].progress,1);
 assert.equal(s.api.isLive(),true);
 assert.equal(s.root.RBUXFactorOverlay.isVision(),false);
});

test('X-Factor portraits use native roster tones for every team',()=>{
 const s=overlaySetup();
 const cases=[
  {slot:'QB',team:36,name:'Alberto Mendonza',skin:2,color:'#eec39a'},
  {slot:'WR',team:36,name:'Jordan Allen',skin:0,color:'#5d3324'},
  {slot:'RB',team:142,name:'Nate Frazier',skin:'1',color:'#ba8857'},
  {slot:'EDGE',team:142,name:'Gabe Harris Jr',skin:0,color:'#5d3324'},
  {slot:'CB',team:32,name:'Zachary Tobe',skin:null,color:'#eec39a'}
 ];
 for(const c of cases){
  const card=s.lineup.find(x=>x.slot===c.slot);
  card.name=c.name;card.shortName=c.name.split(' ').pop();
  card.player.gmlpmap.data.set('teamid',c.team);
  if(c.skin==null)card.player.gmlpmap.data.delete('skin');
  else card.player.gmlpmap.data.set('skin',c.skin);
 }
 s.api.refresh();
 function portraitFills(slot){
  const card=s.cards().find(el=>el.getAttribute('data-slot')===slot);
  const svg=card.querySelector('.rbuxf-portrait').children.find(ch=>ch.localName==='svg');
  const out=[];
  (function walk(node){for(const ch of node.children||[]){if(ch.attrs&&ch.attrs.fill)out.push(ch.attrs.fill);walk(ch);}})(svg);
  return out;
 }
 for(const c of cases){
  const fills=portraitFills(c.slot);
  assert.ok(fills.includes(c.color),c.name+' must use native tone '+String(c.skin));
  for(const other of ['#5d3324','#ba8857','#eec39a'])if(other!==c.color)assert.equal(fills.includes(other),false,c.name+' must not use another tone');
 }
 // A later map change (for example an appearance correction) refreshes the portrait.
 const qb=s.lineup.find(x=>x.slot==='QB');
 qb.player.gmlpmap.data.set('skin',0);
 s.api.refresh();
 assert.ok(portraitFills('QB').includes('#5d3324'));
 // Negative, invalid and missing tones use the same light fallback as native.
 for(const bad of [-1,3,1.5,'','dark',null]){
  qb.player.gmlpmap.data.set('skin',bad);s.api.refresh();
  assert.ok(portraitFills('QB').includes('#eec39a'),'tone '+String(bad)+' must use native fallback');
 }
 qb.player.gmlpmap=-4;s.api.refresh();
 assert.ok(portraitFills('QB').includes('#eec39a'));
});

test('X-Factor overlay sizes panels and type from the canvas rect, not the full viewport',()=>{
 const s=overlaySetup();
 const canvas=s.root.document.getElementById('canvas');
 canvas._rect={left:2,top:100,width:500,height:280};
 s.api.refresh();
 const root=s.el();
 assert.equal(root.style.left,'2px');assert.equal(root.style.top,'100px');
 assert.equal(root.style.width,'500px');assert.equal(root.style.height,'280px');
 assert.equal(root.style['--rbuxf-vw'],'5.000px');
 assert.equal(root.style['--rbuxf-vh'],'2.800px');
 assert.equal(root.classList.contains('rbuxf-narrow'),true);
 assert.equal(root.classList.contains('rbuxf-short'),true);
 assert.equal(root.querySelectorAll('.rbuxf-panel')[0].style.bottom,'8px');
});

test('X-Factor Vision opens while V is held or the pill is held and shows requirements, effects and active text',()=>{
 const s=overlaySetup();
 s.api.refresh();
 const root=s.el(),hint=root.querySelector('#rbuxf-hint');
 s.fire('keydown',{key:'v'});
 assert.equal(s.api.isVision(),true);
 assert.ok(root.classList.contains('rbuxf-vision-on'));
 let boxes=root.querySelectorAll('.rbuxf-vision');
 assert.equal(boxes.length,2);
 let rows=boxes.flatMap(b=>b.querySelectorAll('.rbuxf-vision-row'));
 assert.equal(rows.length,5);
 assert.match(rows[0].textContent,/Field General/i);
 assert.match(rows[0].textContent,/0\/3/);
 assert.match(rows[0].textContent,/NEXT: 3 completions of 10\+ yards/);
 assert.match(rows[0].textContent,/LOSS: 1 interception or sack/);
 assert.match(rows[3].textContent,/Unstoppable Force/i);
 assert.match(rows[3].textContent,/1\/2/);
 s.fire('keyup',{key:'v'});
 assert.equal(s.api.isVision(),false);
 assert.equal(root.classList.contains('rbuxf-vision-on'),false);
 // Repeat, modified keys and typing in an input do not open Vision.
 s.fire('keydown',{key:'v',repeat:true});assert.equal(s.api.isVision(),false);
 s.fire('keydown',{key:'v',ctrlKey:true});assert.equal(s.api.isVision(),false);
 s.fire('keydown',{key:'v',target:{tagName:'INPUT'}});assert.equal(s.api.isVision(),false);
 s.fire('keydown',{key:'x'});assert.equal(s.api.isVision(),false);
 // Holding the pill works with pointer events and releases on pointerup/cancel/leave.
 hint.dispatch('pointerdown',{pointerId:1,cancelable:true});
 assert.equal(s.api.isVision(),true);
 hint.dispatch('pointerup',{pointerId:1});
 assert.equal(s.api.isVision(),false);
 hint.dispatch('pointerdown',{pointerId:2});
 assert.equal(s.api.isVision(),true);
 hint.dispatch('pointerleave',{pointerId:2});
 assert.equal(s.api.isVision(),false);
 s.api.openVision();assert.equal(s.api.isVision(),true);
 s.api.closeVision();assert.equal(s.api.isVision(),false);
 // Active cards show ACTIVE instead of NEXT and use the active effect text.
 s.lineup[0].active=true;s.lineup[0].progress=3;
 s.api.refresh();s.api.openVision();
 rows=root.querySelectorAll('.rbuxf-vision-row');
 assert.match(rows[0].textContent,/ACTIVE/);
 assert.match(rows[0].textContent,/Active: sharper reads and stronger accuracy/);
 assert.doesNotMatch(rows[0].textContent,/NEXT:/);
 s.api.closeVision();
});

test('X-Factor overlay reflects active state on cards, pips, markers and tooltips',()=>{
 const s=overlaySetup();
 s.api.refresh();
 const root=s.el();
 s.lineup[0].active=true;s.lineup[0].progress=3;
 s.lineup[4].active=true;s.lineup[4].progress=2;
 s.api.refresh();
 const cards=s.cards();
 assert.ok(cards[0].classList.contains('active'));
 assert.ok(cards[4].classList.contains('active'));
 assert.equal(cards[0].querySelectorAll('.rbuxf-pip').filter(p=>p.classList.contains('on')).length,3);
 assert.equal(cards[4].querySelectorAll('.rbuxf-pip').filter(p=>p.classList.contains('on')).length,2);
 assert.equal(cards[0].querySelector('.rbuxf-active-badge').textContent,'ACTIVE');
 assert.ok(cards[0].querySelector('.rbuxf-active-badge'));
 const qbMarker=root.querySelectorAll('.rbuxf-marker').find(m=>m.getAttribute('data-slot')==='QB');
 const cbMarker=root.querySelectorAll('.rbuxf-marker').find(m=>m.getAttribute('data-slot')==='CB');
 assert.ok(qbMarker.classList.contains('active'));
 assert.ok(cbMarker.classList.contains('active'));
 const qbLine=root.querySelectorAll('.rbuxf-line').find(l=>l.classList.contains('active'));
 assert.ok(qbLine);
 assert.match(cards[0].title,/Gunner Stockton - ACTIVE/);
 const snap=s.api.snapshot();
 assert.equal(snap.cards[0].active,true);assert.equal(snap.cards[4].active,true);
 s.lineup[0].active=false;s.lineup[0].progress=0;s.lineup[4].active=false;s.lineup[4].progress=0;
 s.api.refresh();
 assert.equal(s.cards()[0].classList.contains('active'),false);
 assert.equal(root.querySelectorAll('.rbuxf-marker').find(m=>m.getAttribute('data-slot')==='QB').classList.contains('active'),false);
});

test('X-Factor overlay hides in online, practice, pregame, non-match rooms, disabled settings and open modals',()=>{
 const s=overlaySetup();
 s.api.refresh();
 const root=s.el();
 const visible=()=>root.style.display==='block'&&s.api.isLive();
 assert.equal(visible(),true);
 assert.equal(s.api.represents(s.lineup[0].player),true);
 assert.equal(s.api.represents({gmlpmap:{data:new Map()}}),false);
 assert.equal(root.querySelectorAll('.rbuxf-marker').every(m=>m.style.display==='grid'),true);
 s.setOnline(true);s.api.refresh();
 assert.equal(visible(),false);assert.equal(root.style.display,'none');assert.equal(s.api.snapshot().visible,false);
 assert.equal(s.api.represents(s.lineup[0].player),false);
 s.setOnline(false);s.api.refresh();assert.equal(visible(),true);
 assert.equal(s.api.represents(s.lineup[0].player),true);
 s.setPractice(true);s.api.refresh();assert.equal(visible(),false);
 s.settings.practiceAbilities=true;s.api.refresh();assert.equal(visible(),true);
 s.settings.practiceAbilities=false;s.setPractice(false);s.api.refresh();assert.equal(visible(),true);
 s.built.room=16;s.api.refresh();assert.equal(visible(),false);
 s.built.room=17;s.api.refresh();assert.equal(visible(),true);
 s.settings.indicators=false;s.api.refresh();assert.equal(visible(),false);
 s.settings.indicators=true;s.api.refresh();assert.equal(visible(),true);
 s.settings.gamebreakers=false;s.api.refresh();assert.equal(visible(),false);
 s.settings.gamebreakers=true;s.api.refresh();assert.equal(visible(),true);
 s.settings.enabled=false;s.api.refresh();assert.equal(visible(),false);
 s.settings.enabled=true;s.api.refresh();assert.equal(visible(),true);
 // Open modal dialog and the ability editor overlay hide the HUD.
 const dialog=new s.El('dialog');dialog.open=true;s.document.body.appendChild(dialog);
 s.api.refresh();assert.equal(visible(),false);
 dialog.remove();s.api.refresh();assert.equal(visible(),true);
 // Vision closes when the overlay hides.
 s.api.openVision();assert.equal(s.api.isVision(),true);
 s.root.RBUPregame={active:()=>true};s.api.refresh();
 assert.equal(visible(),false);assert.equal(s.api.isVision(),false);
 s.root.RBUPregame={active:()=>false};s.api.refresh();assert.equal(visible(),true);
});

test('X-Factor overlay hides markers for dead or off-screen players and handles empty or missing lineups',()=>{
 const s=overlaySetup();
 s.api.refresh();
 const root=s.el();
 s.lineup[0].player.gmldead=true;
 s.lineup[1].player.x=2000;
 s.api.refresh();
 let markers=root.querySelectorAll('.rbuxf-marker');
 assert.equal(markers.find(m=>m.getAttribute('data-slot')==='QB').style.display,'none');
 assert.equal(markers.find(m=>m.getAttribute('data-slot')==='WR').style.display,'none');
 assert.equal(markers.find(m=>m.getAttribute('data-slot')==='RB').style.display,'grid');
 const lines=root.querySelectorAll('.rbuxf-line');
 s.api.openVision();
 assert.equal(lines[0].style.display,'none');
 assert.equal(lines[1].style.display,'none');
 assert.equal(lines[2].style.display,'block');
 s.api.closeVision();
 s.lineup[0].player.gmldead=false;s.lineup[1].player.x=420;
 s.api.refresh();
 assert.equal(root.querySelectorAll('.rbuxf-marker').find(m=>m.getAttribute('data-slot')==='QB').style.display,'grid');
 // Empty lineup hides the overlay and all markers.
 const saved=s.lineup.splice(0,s.lineup.length);
 s.api.refresh();
 assert.equal(root.style.display,'none');
 assert.equal(s.api.snapshot().cards.length,0);
 assert.equal(root.querySelectorAll('.rbuxf-marker').every(m=>m.style.display==='none'),true);
 s.lineup.push(...saved);s.api.refresh();
 assert.equal(root.style.display,'block');
 // No canvas means no overlay.
 const canvas=s.root.document.getElementById('canvas');canvas._rect=null;
 s.api.refresh();
 assert.equal(root.style.display,'none');
 assert.equal(s.api.isLive(),false);
});

test('X-Factor overlay install, destroy and reinstall lifecycle',()=>{
 const s=overlaySetup();
 assert.equal(s.api.install(),true);
 assert.equal(s.api.status(),'installed');
 assert.ok(s.el());
 assert.equal(s.api.represents(s.lineup[0].player),true);
 assert.equal(s.api.represents({gmlpmap:{data:new Map()}}),false);
 s.api.openVision();assert.equal(s.api.isVision(),true);
 s.api.destroy();
 assert.equal(s.api.status(),'waiting-for-dom');
 assert.equal(s.root.document.getElementById('rbuxf-root'),null);
 assert.equal(s.api.isLive(),false);
 assert.equal(s.api.isVision(),false);
 assert.equal(s.api.represents(s.lineup[0].player),false);
 s.fire('keydown',{key:'v'});
 assert.equal(s.api.isVision(),false,'destroy must remove window key listeners');
 assert.equal(s.api.install(),true);
 s.api.refresh();
 assert.ok(s.el());
 assert.equal(s.api.snapshot().cards.length,5);
 s.fire('keydown',{key:'v'});
 assert.equal(s.api.isVision(),true);
 s.fire('keyup',{key:'v'});
 assert.equal(s.api.isVision(),false);
 const hint=s.el().querySelector('#rbuxf-hint');
 hint.dispatch('pointerdown',{pointerId:1,cancelable:true});assert.equal(s.api.isVision(),true);
 hint.dispatch('pointerup',{pointerId:1});assert.equal(s.api.isVision(),false);
 // pagehide closes Vision but keeps the overlay installed for bfcache restore.
 s.api.openVision();s.fire('pagehide',{});
 assert.equal(s.api.isVision(),false);
 assert.equal(s.api.status(),'installed');
 assert.equal(s.api.isLive(),true);
});

test('Snap clears rings, lines and Vision and releases native foot markers until the next formation',()=>{
 const s=overlaySetup();
 s.api.openVision();
 assert.equal(s.api.isVision(),true);
 s.ball.gmlstate=1;
 for(const card of s.lineup)assert.equal(s.api.represents(card.player),false);
 assert.equal(s.api.refresh().visible,false);
 assert.equal(s.el().style.display,'none');
 for(const cls of ['.rbuxf-marker','.rbuxf-line']){
  const nodes=s.el().querySelectorAll(cls);
  assert.equal(nodes.length,5);
  assert.ok(nodes.every(n=>n.style.display==='none'));
 }
 s.fire('keydown',{key:'v'});
 assert.equal(s.api.isVision(),false);
 s.controller.gmlstate=3;
 s.ball.gmlstate=0;
 assert.equal(s.api.refresh().visible,false);
 s.controller.gmlstate=2;
 assert.equal(s.api.refresh().visible,true);
 assert.ok(s.lineup.every(card=>s.api.represents(card.player)));
 s.root.GetWithArray=()=>[];
 assert.equal(s.api.refresh().visible,false);
});

test('X-Factor rings anchor to live player feet on offense and defense, not the stale lineup snapshot',()=>{
 const s=overlaySetup();
 s.api.refresh();
 const root=s.el();
 const marker=slot=>root.querySelectorAll('.rbuxf-marker').find(m=>m.getAttribute('data-slot')===slot);
 // The match snapshot keeps the players from the first formation. In High
 // School the live instances move to new world positions with the same map ID.
 const storedQb=s.lineup.find(c=>c.slot==='QB').player;
 const liveQb=s.replaceLive('offense',storedQb,{x:520,y:260,gmldead:false,gmlpmap:storedQb.gmlpmap});
 const storedCb=s.lineup.find(c=>c.slot==='CB').player;
 const liveCb=s.replaceLive('defense',storedCb,{x:180,y:120,gmldead:false,gmlpmap:storedCb.gmlpmap});
 s.api.refresh();
 assert.equal(marker('QB').style.transform,'translate(520.0px,269.0px) translate(-50%,-50%)','offense ring must follow live feet');
 assert.equal(marker('CB').style.transform,'translate(180.0px,129.0px) translate(-50%,-50%)','defense ring must follow live feet');
 assert.equal(s.api.represents(liveQb),true);
 assert.equal(s.api.represents(storedQb),true);
 // Identity fallback: a live instance whose map handle changed still resolves by native player ID.
 const qbById=s.replaceLive('offense',liveQb,{x:530,y:270,gmldead:false,playerId:'p-qb'});
 s.api.refresh();
 assert.equal(marker('QB').style.transform,'translate(530.0px,279.0px) translate(-50%,-50%)');
 assert.equal(s.api.represents(qbById),true);
 assert.equal(s.api.represents({gmlpmap:{data:new Map()},playerId:'p-other'}),false);
 assert.equal(marker('QB').style.display,'grid');
 assert.equal(marker('CB').style.display,'grid');
});

test('X-Factor projection handles camera pan, zoom, canvas scaling, array view fallback and both directions',()=>{
 const s=overlaySetup();
 const canvas=s.root.document.getElementById('canvas');
 canvas._rect={left:12,top:30,width:640,height:360};
 s.mainView.x=100;s.mainView.y=50;s.mainView.w=480;s.mainView.h=270;
 const qb=s.lineup.find(c=>c.slot==='QB').player;
 qb.x=220;qb.y=130;
 s.api.refresh();
 const root=s.el();
 const marker=slot=>root.querySelectorAll('.rbuxf-marker').find(m=>m.getAttribute('data-slot')===slot);
 // (220-100)*640/480=160 ; ((130+9)-50)*360/270=118.7
 assert.equal(marker('QB').style.transform,'translate(160.0px,118.7px) translate(-50%,-50%)');
 assert.equal(root.style.left,'12px');assert.equal(root.style.top,'30px');
 // view_current may be an array, and slot 0 may be empty. Select the active view.
 const alt={x:100,y:50,w:480,h:270};
 s.built.view_camera=[null,alt];s.built.view_current=[0,1];
 s.api.refresh();
 assert.equal(marker('QB').style.transform,'translate(160.0px,118.7px) translate(-50%,-50%)');
 // Same projection works when the offense drives the other way: camera and
 // players sit on the opposite side of the field, and both teams stay anchored.
 s.mainView.x=0;s.mainView.y=0;s.mainView.w=640;s.mainView.h=360;
 s.built.view_camera=[s.mainView];s.built.view_current=0;
 qb.x=140;qb.y=100; // left-side drive, feet 109 -> (140,109)
 s.api.refresh();
 assert.equal(marker('QB').style.transform,'translate(140.0px,109.0px) translate(-50%,-50%)');
 qb.x=560;qb.y=260; // right-side drive, feet 269
 s.api.refresh();
 assert.equal(marker('QB').style.transform,'translate(560.0px,269.0px) translate(-50%,-50%)');
});

test('X-Factor rings and connectors hide instead of clipping at edges or when the live player is unresolved',()=>{
 const s=overlaySetup();
 s.api.refresh();
 const root=s.el(),marker=slot=>root.querySelectorAll('.rbuxf-marker').find(m=>m.getAttribute('data-slot')===slot),line=slot=>{const i=['QB','WR','RB','EDGE','CB'].indexOf(slot);return root.querySelectorAll('.rbuxf-line')[i];};
 const qb=s.lineup.find(c=>c.slot==='QB').player,wr=s.lineup.find(c=>c.slot==='WR').player;
 // Default 960x540 canvas, marker radius margin is about 38px. A player 30px
 // from the edge would clip the ring and must be hidden, never clamped.
 qb.x=30;qb.y=200;
 s.api.refresh();
 assert.equal(marker('QB').style.display,'none');
 assert.ok(marker('QB').style.transform!=='translate(38.3px,209.0px) translate(-50%,-50%)','ring must not clamp to the edge');
 s.api.openVision();
 assert.equal(line('QB').style.display,'none');
 s.api.closeVision();
 // Right edge, bottom edge, top edge and fully off-screen all hide.
 for(const pos of [[930,200],[500,520],[-80,200],[500,-80],[60,20]]){
  qb.x=pos[0];qb.y=pos[1];s.api.refresh();
  assert.equal(marker('QB').style.display,'none','edge position '+pos.join(',')+' must hide the ring');
 }
 // A player fully inside the safe area is shown.
 qb.x=500;qb.y=450;wr.x=300;wr.y=200;
 s.api.refresh();
 assert.equal(marker('QB').style.display,'grid');
 assert.equal(marker('QB').style.transform,'translate(500.0px,459.0px) translate(-50%,-50%)');
 // Connector lines appear only while Vision is held, and only for visible rings.
 s.api.openVision();
 assert.equal(line('QB').style.display,'block');assert.equal(line('WR').style.display,'block');
 qb.x=940;s.api.refresh();
 assert.equal(marker('QB').style.display,'none');assert.equal(line('QB').style.display,'none');
 assert.equal(marker('WR').style.display,'grid');assert.equal(line('WR').style.display,'block');
 s.api.closeVision();
 // A dead or missing live player hides both ring and connector even if the
 // stored card player still has coordinates on the field.
 qb.x=500;qb.y=450;wr.x=300;wr.y=200;s.api.refresh();
 s.api.openVision();
 const liveQb=s.liveOff.find(p=>p.gmlpmap===s.lineup.find(c=>c.slot==='QB').player.gmlpmap);
 liveQb.gmldead=true;s.api.refresh();
 assert.equal(marker('QB').style.display,'none');assert.equal(line('QB').style.display,'none');
 assert.equal(marker('WR').style.display,'grid');
 liveQb.gmldead=false;
 const liveWr=s.liveOff.find(p=>p.gmlpmap===s.lineup.find(c=>c.slot==='WR').player.gmlpmap);
 s.liveOff.splice(s.liveOff.indexOf(liveWr),1);s.api.refresh();
 assert.equal(marker('WR').style.display,'none');assert.equal(line('WR').style.display,'none');
 assert.equal(s.api.represents(s.lineup.find(c=>c.slot==='WR').player),false);
});

test('Snap immediately hides cards, rings, lines and the Vision prompt even while Vision is held, then restores the next formation',()=>{
 const s=overlaySetup();
 s.api.refresh();
 const root=s.el(),hint=root.querySelector('#rbuxf-hint');
 const markers=()=>root.querySelectorAll('.rbuxf-marker'),lines=()=>root.querySelectorAll('.rbuxf-line');
 s.api.openVision();
 assert.ok(root.classList.contains('rbuxf-vision-on'));
 assert.ok(lines().every(l=>l.style.display==='block'));
 // Human holds V through the snap.
 s.fire('keydown',{key:'v'});
 assert.equal(s.api.isVision(),true);
 s.ball.gmlstate=1;
 for(const card of s.lineup)assert.equal(s.api.represents(card.player),false,'native markers release on the snap frame');
 assert.equal(s.api.refresh().visible,false);
 assert.equal(root.style.display,'none');
 assert.equal(hint.style.display,'none');
 assert.equal(s.api.isVision(),false);
 assert.equal(root.classList.contains('rbuxf-vision-on'),false);
 assert.ok(markers().every(m=>m.style.display==='none'));
 assert.ok(lines().every(l=>l.style.display==='none'));
 // Held key repeat while live must not reopen Vision.
 s.fire('keydown',{key:'v',repeat:true});
 assert.equal(s.api.isVision(),false);
 // Next formation restores cards, rings and the prompt, with connectors still hidden.
 s.ball.gmlstate=0;
 const next=s.api.refresh();
 assert.equal(next.visible,true);
 assert.equal(root.style.display,'block');
 assert.equal(hint.style.display,'');
 assert.equal(root.classList.contains('rbuxf-vision-on'),false);
 assert.ok(markers().every(m=>m.style.display==='grid'));
 assert.ok(lines().every(l=>l.style.display==='none'),'lines stay hidden until Vision is held again');
 assert.equal(next.cards.length,5);
 s.fire('keydown',{key:'v'});
 assert.equal(s.api.isVision(),true);
 assert.ok(lines().every(l=>l.style.display==='block'));
 s.fire('keyup',{key:'v'});
 assert.ok(lines().every(l=>l.style.display==='none'));
 // Holding the pointer pill through a snap behaves the same way.
 hint.dispatch('pointerdown',{pointerId:5,cancelable:true});
 assert.equal(s.api.isVision(),true);
 s.ball.gmlstate=2;s.api.refresh();
 assert.equal(root.style.display,'none');assert.equal(s.api.isVision(),false);
 s.ball.gmlstate=0;s.api.refresh();
 assert.equal(root.classList.contains('rbuxf-vision-on'),false);
 assert.ok(lines().every(l=>l.style.display==='none'));
 hint.dispatch('pointerup',{pointerId:5});
});

test('X-Factor overlay hides on touchdown, two-point choice and paused prompt states and returns for a formation',()=>{
 const s=overlaySetup();
 s.api.refresh();
 const root=s.el();
 assert.equal(s.api.isLive(),true);
 s.controller.gmldown=6;
 assert.equal(s.api.refresh().visible,false,'two-point/touchdown prompt must not show the overlay');
 assert.equal(root.style.display,'none');
 assert.ok(root.querySelectorAll('.rbuxf-marker').every(m=>m.style.display==='none'));
 s.controller.gmldown=1;
 // Offense pre-snap keeps gmlcomm_proceed=false while the formation is live:
 // this is not a pause prompt and the pre-snap overlay must remain visible.
 s.controller.gmlcomm_proceed=false;
 assert.equal(s.api.refresh().visible,true,'offense pre-snap formation must show the overlay');
 assert.ok(root.querySelectorAll('.rbuxf-marker').every(m=>m.style.display==='grid'));
 // Real pause/prompt states still hide it.
 s.controller.gmlis_paused=true;
 assert.equal(s.api.refresh().visible,false,'paused state must hide the overlay');
 assert.equal(root.querySelector('#rbuxf-hint').style.display,'none');
 s.controller.gmlis_paused=false;
 s.controller.gmltap_msg='Flag on the play';
 assert.equal(s.api.refresh().visible,false,'prompt text must hide the overlay');
 s.controller.gmltap_msg='';
 assert.equal(s.api.refresh().visible,true);
 assert.ok(root.querySelectorAll('.rbuxf-marker').every(m=>m.style.display==='grid'));
});

test('X-Factor live identity fallback is cached per formation and resolves cards across both live units',()=>{
 const s=overlaySetup();
 const storedQb=s.lineup.find(c=>c.slot==='QB').player;
 s.replaceLive('offense',storedQb,{x:500,y:250,gmldead:false,playerId:'p-qb'});
 s.api.refresh();
 const marker=slot=>s.el().querySelectorAll('.rbuxf-marker').find(m=>m.getAttribute('data-slot')===slot);
 assert.equal(marker('QB').style.transform,'translate(500.0px,259.0px) translate(-50%,-50%)');
 const calls=s.nativeIdCalls();
 s.api.refresh();s.api.refresh();
 assert.equal(s.nativeIdCalls(),calls,'nativePlayerId must not run again for an unchanged live formation');
 // A card can still resolve when its live player moves to the other side list.
 const storedEdge=s.lineup.find(c=>c.slot==='EDGE').player;
 const i=s.liveDef.indexOf(storedEdge);if(i>=0)s.liveDef.splice(i,1);
 const moved={x:700,y:300,gmldead:false,gmlpmap:storedEdge.gmlpmap};
 s.liveOff.push(moved);s.api.refresh();
 assert.equal(marker('EDGE').style.display,'grid');
 assert.equal(marker('EDGE').style.transform,'translate(700.0px,309.0px) translate(-50%,-50%)');
});

test('X-Factor overlay yields to the live penalty card and returns when the card clears',()=>{
 const s=overlaySetup();
 s.api.refresh();
 const root=s.el();
 assert.equal(s.api.isLive(),true);
 const pen=new s.El('div');pen.id='rbe-live-penalty';pen._rect={left:100,top:96,width:400,height:90};
 s.document.body.appendChild(pen);
 const hidden=s.api.refresh();
 assert.equal(hidden.visible,false);assert.equal(root.style.display,'none');assert.equal(s.api.isVision(),false);
 assert.ok(root.querySelectorAll('.rbuxf-marker').every(m=>m.style.display==='none'));
 pen.remove();
 assert.equal(s.api.refresh().visible,true);
 assert.equal(root.style.display,'block');
});

test('X-Factor markers use native view_camera[0] and recalculate with camera and player movement every frame',()=>{
 const s=overlaySetup();
 const alt={x:500,y:200,w:400,h:300};
 // view_current points at the secondary view; native gameplay and the overlay
 // must use view_camera[0] so markers stay on the real field.
 s.built.view_camera=[s.mainView,alt];s.built.view_current=1;
 s.api.refresh();
 const root=s.el(),qb=s.lineup.find(c=>c.slot==='QB').player;
 const marker=()=>root.querySelectorAll('.rbuxf-marker').find(m=>m.getAttribute('data-slot')==='QB');
 const line=()=>root.querySelectorAll('.rbuxf-line')[0];
 assert.equal(marker().style.transform,'translate(300.0px,209.0px) translate(-50%,-50%)');
 assert.equal(s.api.represents(qb),true);
 s.api.openVision();
 const before=line().getAttribute('d');assert.ok(before);
 // Camera pans 25 world px: icon and its connector both follow the player.
 s.mainView.x=25;s.api.refresh();
 assert.equal(marker().style.transform,'translate(275.0px,209.0px) translate(-50%,-50%)');
 const moved=line().getAttribute('d');assert.notEqual(moved,before);assert.match(moved,/275\.0 209\.0$/);
 // Player moves: icon stays attached to his feet and the connector updates.
 qb.x=350;qb.y=220;s.api.refresh();
 assert.equal(marker().style.transform,'translate(325.0px,229.0px) translate(-50%,-50%)');
 assert.match(line().getAttribute('d'),/325\.0 229\.0$/);
 // Zoom/scale changes use the live camera width and height.
 s.built.view_camera=[{x:0,y:0,w:480,h:270},alt];s.built.view_current=1;s.api.refresh();
 assert.equal(marker().style.transform,'translate(700.0px,458.0px) translate(-50%,-50%)');
 // Player leaves the field view: marker and connector are hidden, never drawn outside.
 qb.x=2000;s.api.refresh();
 assert.equal(marker().style.display,'none');assert.equal(line().style.display,'none');
 // No duplicate markers are created across repeated refreshes with camera changes.
 const count=root.querySelectorAll('.rbuxf-marker').length;
 s.built.view_camera=[s.mainView,alt];s.api.refresh();s.api.refresh();
 assert.equal(root.querySelectorAll('.rbuxf-marker').length,count);
 assert.equal(root.querySelectorAll('.rbuxf-marker').filter(m=>m.getAttribute('data-slot')==='QB').length,1);
});

test('X-Factor panels stay above both the live weekly ticker and the broadcast scorebug',()=>{
 const s=overlaySetup();
 const ticker=new s.El('div');ticker.id='rbe-weekly-ticker';
 ticker._rect={left:0,top:430,width:960,height:24};
 s.document.body.appendChild(ticker);
 assert.equal(s.api.refresh().visible,true);
 const root=s.el();
 const panels=()=>root.querySelectorAll('.rbuxf-panel');
 assert.ok(panels().length>=2);
 // Canvas bottom is 540; ticker top 430 => inset 118px keeps an 8px gap above the ticker.
 assert.ok(panels().every(p=>p.style.bottom==='118px'));
 const rect={left:0,top:0,width:960,height:540};
 assert.equal(s.api.bottomInset(rect,[{top:460,width:872,height:60}]),88);
 assert.equal(s.api.bottomInset(rect,[{top:460,width:872,height:60},{top:430,width:960,height:24}]),118);
 // Hiding the ticker lets panels sit above the scorebug alone, still separate.
 ticker.hidden=true;s.api.refresh();
 assert.ok(panels().every(p=>p.style.bottom==='88px'));
});
