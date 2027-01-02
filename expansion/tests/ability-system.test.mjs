import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {menuDOM} from '../menu-dom-fixture.mjs';

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const POSNUM={QB:1,RB:2,TE:3,WR:4,OL:5,DL:6,LB:7,DB:8,K:10,P:11};

function setup(options={}){
 const data=new Map(Object.entries(options.storage||{}));
 const mods=new Map();let online=!!options.online,controller=options.controller||null,seq=0;
 const dom=options.dom||menuDOM();
 const speech=[];
 const root={
  ...dom,
  localStorage:{getItem:k=>data.has(k)?data.get(k):null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)},
  ds_exists:m=>!!m&&!!m.data,
  ds_map_find_value:(m,k)=>m&&m.data?m.data.get(k):undefined,
  ds_map_set:(m,k,v)=>{if(m&&m.data)m.data.set(k,v);},
  ds_map_find_first:m=>{if(!m||!m.data)return -4;const r=m.data.keys().next();return r.done?-4:r.value;},
  ds_map_find_next:(m,k)=>{if(!m||!m.data)return -4;const ks=[...m.data.keys()],i=ks.indexOf(k);return i<0||i===ks.length-1?-4:ks[i+1];},
  ds_list_size:l=>Array.isArray(l)?l.length:0,
  ds_list_find_value:(l,i)=>Array.isArray(l)?l[i]:undefined,
  performance:{now:(()=>{let t=0;return()=>++t;})()},
  RBDefense:{passTarget:null},
  speechSynthesis:{speak:u=>speech.push(u.text),getVoices:()=>[]},
  SpeechSynthesisUtterance:function(text){this.text=text;},
  RBUBroadcastEvents:{recordCall:c=>{(root.__calls??=[]).push(c);}},
  RBEPracticeMode:{active:()=>!!options.practice},
  RBC27:{online:()=>online,controller:()=>controller,modifiers:name=>{if(!mods.has(name))mods.set(name,new Map());const m=mods.get(name);return {add:(id,fn)=>{m.set(id,fn);return true;}};}}
 };
 if(options.practice)root.RBC27CareerStart={practice:()=>true};
 if(options.attributeHook){
  root.gml_Script_s_get_attribute=(inst,other,map,attribute)=>Number(map?.data?.get(attribute)??5);
  root.RBC27.hook=(name,owner,fn)=>{if(name==='s_get_attribute')root.gml_Script_s_get_attribute=fn(root.gml_Script_s_get_attribute);return true;};
 }
 if(!root.document.addEventListener)root.document.addEventListener=()=>{};
 for(const f of ['ability-registry.js','ability-settings.js','expansion-player-abilities.js','stat-commentary.js','ability-editor.js']){
  if(f.includes('stat-commentary')&&options.noCommentary)continue;
  vm.runInNewContext(read(f),{window:root,console});
 }
 const api=root.RBUPlayerAbilities,reg=root.RBUAbilityRegistry,settings=root.RBUAbilitySettings,commentary=root.RBUStatCommentary;
 function player(pos,fields={},handle){
  const m=handle||{data:new Map()};
  const pn=typeof pos==='number'?pos:POSNUM[pos]||1;
  const defaults={fname:'Test',lname:'Player'+(++seq),position:pn,gmlposition:pn,randnum:seq,teamid:1,skill:5,speed:5,strength:5,stamina:5};
  for(const [k,v] of Object.entries({...defaults,...fields,...(typeof pos==='number'?{position:pos}:{})}))m.data.set(k,v);
  return {gmlpmap:m,id:seq,gmloffense:pn!==8&&pn!==9,gmlposition:pn};
 }
 function apply(name,value,ctx){let v=value;for(const fn of mods.get(name)?.values()||[])v=fn(v,ctx);return v;}
 function add(playerId,ability,tier='platinum',rating=99){const info=reg.info?reg.get(ability):null;const res=api.add({id:'t:'+playerId+':'+ability,name:info?.name||ability,playerId:String(playerId),ability,tier,rating});assert.equal(res.ok,true,res.error);}
 const c={id:900,gmlsnaps:1,gmldown:1,gmlx_scrim:-20,gmldrivedir:1,gmlpossession:0,gmlquarter:1,gmlkicking:0,gmlteam_score:[0,0],gmlstate:2,gmlhuman_team:0};
 controller=controller||c;
 function send(st,holder=null,opts={}){
  const ball={gmlstate:st,x:opts.deadX??0,gmlxdead:opts.deadX??0};
  root.RBDefense.passTarget=opts.target||null;
  commentary.nativeEvent(c,ball,st,-1,holder,{});
 }
 function newPlay(){c.gmlsnaps++;c.gmlpossession=0;c.gmlx_scrim=-20;c.gmldrivedir=1;c.gmldown=1;send(0);}
 const getAttribute=(map,attribute)=>root.gml_Script_s_get_attribute(null,null,map,attribute);
 return {root,data,mods,api,reg,settings,commentary,player,apply,add,send,newPlay,c,getAttribute,setController:x=>{controller=x;},setOnline:v=>{online=v;},setPractice:v=>{options.practice=v;},speech};
}

test('registry has five tiers, a full position catalog, original tendencies, dev traits, personalities, coaching abilities, historical players and presets',()=>{
 const s=setup();const reg=s.reg;
 assert.deepEqual(Object.keys(reg.tiers()),['bronze','silver','gold','platinum','gamebreaker']);
 assert.equal(reg.tier('gamebreaker').rank,5);
 const all=reg.all();assert.ok(all.length>=100);assert.equal(new Set(all.map(a=>a.id)).size,all.length);
 const positions=new Set(all.flatMap(a=>a.positions));
 for(const p of ['QB','RB','WR','TE','OL','DL','LB','DB','K','P'])assert.ok(positions.has(p),'missing position '+p);
 assert.ok(reg.isMental('leadership'));assert.equal(reg.isMental('gunslinger'),false);
 assert.ok(reg.all().some(a=>a.category==='mental'));assert.ok(reg.all().some(a=>a.category==='physical'));
 for(const g of ['QB','RB','WR','DEF'])assert.ok(reg.tendencies(g).length>=5,g);
 assert.deepEqual(Array.from(reg.devTraitIds()),['normal','impact','star','superstar','generational']);
 assert.equal(reg.personalities().length,9);
 assert.equal(reg.coachingAbilities().length,10);
 assert.equal(reg.historicalNames().length,15);
 assert.equal(reg.historicalFor('Michael Vick','QB').tendency,'scrambler');
 assert.equal(reg.historicalFor('Michael Vick','WR'),null);
 const presets=reg.presets();assert.deepEqual(Object.keys(presets),['classic','arcade','balanced','realistic','hardcore']);
 assert.equal(reg.defaultSettings().enabled,true);assert.equal(reg.defaultSettings().effectStrength,1);
 assert.equal(reg.presets().classic.settings.enabled,false);
 assert.ok(reg.gamebreakers()['ice-in-his-veins']);assert.ok(reg.gamebreakers()['clutch-kicker']);assert.ok(reg.gamebreakers()['ice-in-his-veins'].effect,'registry Gamebreakers expose card effect text');
});

test('native attribute hook makes kicker attribute abilities effective outside College Dynasty recruit gems',()=>{
 const s=setup({attributeHook:true});
 const kicker=s.player('K',{skill:5}),kid=s.api.nativePlayerId(kicker),plain=s.player('K',{skill:5});
 s.add(kid,'leg-cannon','platinum',99);
 const base=s.getAttribute(plain.gmlpmap,'skill');assert.ok(s.getAttribute(kicker.gmlpmap,'skill')>base,'leg-cannon must raise kicker skill without recruit gems');
 s.settings.set({enabled:false});assert.equal(s.getAttribute(kicker.gmlpmap,'skill'),base);
});

test('every registry ability changes a gameplay modifier against an identical player without that ability',()=>{
 const s=setup();const reg=s.reg;const verified=new Set();
 const fixedDbAtt=s.player('DB',{fname:'Fixed',lname:'Tackler'});fixedDbAtt.gmloffense=false;
 const fixedLbAtt=s.player('LB',{fname:'Fixed',lname:'Backer'});fixedLbAtt.gmloffense=false;
 const fixedRbTarget=s.player('RB',{fname:'Fixed',lname:'Runner'});
 const fixedWr=s.player('WR',{fname:'Fixed',lname:'Receiver'});
 const fixedQb=s.player('QB',{fname:'Fixed',lname:'Passer'});
 function compare(ability,run,lower){
  const def=reg.get(ability);const pos=(def.positions[0]==='ALL'?(['discipline','resilience','team-player','quick-learner','film-room-expert','football-iq'].includes(ability)?'QB':ability==='awareness'?'DB':'QB'):def.positions[0]);
  // Measure one native player before and after assigning the ability, so
  // identity, ratings, tendency and personality are identical.
  const p=pos==='K'||pos==='P'?s.player(pos,{skill:5,strength:5}):s.player(pos);const id=s.api.nativePlayerId(p);
  const before=run(p,p,id);
  s.add(id,ability);
  const after=run(p,p,id);
  s.api.resetPlayer(id);
  const pick=(out,key)=>{if(out&&typeof out==='object'&&key in out)return Number(out[key]?.quality??out[key]);return Number(out);};
  const baseVal=pick(before,'boosted'),boostVal=pick(after,'boosted');
  assert.ok(Number.isFinite(baseVal)&&Number.isFinite(boostVal),ability+' finite values');
  if(lower)assert.ok(boostVal<baseVal,ability+' expected lower effect ('+baseVal+' -> '+boostVal+')');
  else assert.ok(boostVal>baseVal,ability+' expected higher effect ('+baseVal+' -> '+boostVal+')');
  verified.add(ability);
 }
 const late={...s.c,gmlquarter:4,gmlteam_score:[7,3],gmlkicking:0,gmlpossession:0};s.setController(late);
 const useQb=(modifier,value=0.5,ctxExtra={})=>(base,boosted,aid)=>({base:s.apply(modifier,value,{qb:base,ball:{},...ctxExtra}),boosted:s.apply(modifier,value,{qb:boosted,ball:{},...ctxExtra})});
 const qbPass={'deep-accuracy':useQb('pass.cpuAccuracy',0.5),'pocket-awareness':useQb('pass.cpuAccuracy',0.5),'gunslinger':useQb('pass.flightPace',1),'quick-draw':useQb('pass.flightPace',1),'dashing-deadeye':useQb('pass.cpuAccuracy',0.5),'sideline-specialist':useQb('pass.cpuAccuracy',0.5),'pressure-proof':useQb('pass.cpuAccuracy',0.5),'off-platform-thrower':useQb('pass.cpuAccuracy',0.5),'pocket-presence':useQb('pass.cpuAccuracy',0.5),'play-action-master':useQb('pass.cpuAccuracy',0.5),'two-minute-general':useQb('pass.cpuAccuracy',0.5),'field-general':useQb('pass.cpuAccuracy',0.5),'ice-in-his-veins':useQb('pass.cpuAccuracy',0.5),'deep-ball-specialist':(base,boosted,aid)=>({base:s.apply('receiverRead',{quality:5},{player:fixedWr,qb:base}),boosted:s.apply('receiverRead',{quality:5},{player:fixedWr,qb:boosted})}),'composure':useQb('pass.cpuAccuracy',0.5),'clutch':useQb('pass.cpuAccuracy',0.5),'leadership':useQb('pass.cpuAccuracy',0.5),'road-warrior':useQb('pass.cpuAccuracy',0.5),'big-game-performer':useQb('pass.cpuAccuracy',0.5),'rivalry-performer':useQb('pass.cpuAccuracy',0.5)};
 for(const [id,fn] of Object.entries(qbPass)){
  compare(id,(b,bo)=>{const x=fn(b,bo);return {base:x.base.quality??x.base,boosted:x.boosted.quality??x.boosted};});
 }
 compare('escape-artist',(b,bo)=>({base:s.apply('ratings.scrambleBurst',undefined,{player:b})?.factor??1,boosted:s.apply('ratings.scrambleBurst',undefined,{player:bo})?.factor??1}));
 compare('scramble-specialist',(b,bo)=>({base:s.apply('ratings.scrambleBurst',undefined,{player:b})?.factor??1,boosted:s.apply('ratings.scrambleBurst',undefined,{player:bo})?.factor??1}));
 // Receiver, tight end and receiving-back modifiers.
 const catchAbilities=['route-running','contested-catching','deep-threat','route-technician','slot-specialist','red-zone-threat','security-blanket','catch-in-traffic','sure-hands','release-artist','yac-machine','jump-ball-specialist','possession-receiver','mossed','receiving-back'];
 for(const id of catchAbilities)compare(id,(b,bo)=>({base:s.apply('catch.reach',10,{player:b}),boosted:s.apply('catch.reach',10,{player:bo})}));
 compare('run-block-specialist',(b,bo)=>({base:s.apply('blocking.resistance',10,{player:b,run:true}),boosted:s.apply('blocking.resistance',10,{player:bo,run:true})}));
 compare('human-joystick',(b,bo)=>({base:s.apply('ratings.releaseBurst',1,{player:b}),boosted:s.apply('ratings.releaseBurst',1,{player:bo})}));
 compare('ankle-breaker',(b,bo)=>({base:-s.apply('tackle.strength',1,{target:b,attacker:fixedDbAtt}),boosted:-s.apply('tackle.strength',1,{target:bo,attacker:fixedDbAtt})}));
 // Running back and contact abilities.
 const rbAbilities=['power-running','breakaway-speed','bulldozer','workhorse','elusive-runner','goal-line-specialist','outside-zone-specialist','inside-zone-specialist','ball-security'];
 for(const id of rbAbilities)compare(id,(b,bo)=>({base:-s.apply('tackle.strength',1,{target:b,attacker:fixedLbAtt}),boosted:-s.apply('tackle.strength',1,{target:bo,attacker:fixedLbAtt})}));
 compare('backfield-master',(b,bo)=>({base:s.apply('ratings.matchAttribute',5,{map:b.gmlpmap,attribute:'skill'}),boosted:s.apply('ratings.matchAttribute',5,{map:bo.gmlpmap,attribute:'skill'})}));
 compare('pass-protector',(b,bo)=>({base:s.apply('blocking.resistance',10,{player:b,run:false}),boosted:s.apply('blocking.resistance',10,{player:bo,run:false})}));
 // Offensive line abilities.
 const passOl=['brick-wall','pocket-protector','edge-protector','interior-protector','pass-protection-anchor','pass-protection','screen-specialist'];
 for(const id of passOl)compare(id,(b,bo)=>({base:s.apply('blocking.resistance',10,{player:b,run:false}),boosted:s.apply('blocking.resistance',10,{player:bo,run:false})}));
 for(const id of ['run-mauler','pancake-artist','pulling-specialist','second-level-blocker'])compare(id,(b,bo)=>({base:s.apply('blocking.resistance',10,{player:b,run:true}),boosted:s.apply('blocking.resistance',10,{player:bo,run:true})}));
 // Defense: coverage, rushing, tackling, pursuit and reads.
 const coverDef=['coverage','ball-hawking','shutdown','zone-specialist','man-coverage-specialist','press-specialist','pick-artist','sideline-defender','lurker','ball-hawk'];
 for(const id of coverDef)compare(id,(b,bo)=>{b.gmloffense=false;bo.gmloffense=false;return {base:s.apply('catch.reach',10,{player:b}),boosted:s.apply('catch.reach',10,{player:bo})};});
 const rushDef=['edge-rushing','run-stopping','edge-threat','unstoppable-force','run-destroyer','inside-disruptor','speed-rusher','power-rusher','block-shedder','tackle-machine','hit-stick','strip-specialist','pursuit-specialist','kick-block-specialist'];
 for(const id of rushDef)compare(id,(b,bo)=>{b.gmloffense=false;bo.gmloffense=false;return {base:s.apply('tackle.strength',1,{attacker:b,target:fixedRbTarget}),boosted:s.apply('tackle.strength',1,{attacker:bo,target:fixedRbTarget})};});
 compare('qb-spy',(b,bo)=>{b.gmloffense=false;bo.gmloffense=false;return {base:1000-s.apply('run.readDelay',30,{player:b,cont:late}),boosted:1000-s.apply('run.readDelay',30,{player:bo,cont:late})};});
 // Special teams.
 for(const id of ['leg-cannon','accurate-kicker','wind-specialist','coffin-corner','hang-time'])compare(id,(b,bo)=>({base:s.apply('ratings.matchAttribute',5,{map:b.gmlpmap,attribute:'skill'}),boosted:s.apply('ratings.matchAttribute',5,{map:bo.gmlpmap,attribute:'skill'})}));
 compare('clutch-kicker',(b,bo)=>({base:1000-s.apply('kick.cpuDifficultyDistance',40,{kicker:b,cont:late}),boosted:1000-s.apply('kick.cpuDifficultyDistance',40,{kicker:bo,cont:late})}));
 compare('return-specialist',(b,bo)=>({base:s.apply('ratings.releaseBurst',1,{player:b}),boosted:s.apply('ratings.releaseBurst',1,{player:bo})}));
 // Mental abilities: consistency, confidence and development.
 for(const id of ['discipline','resilience']){
  compare(id,(b,bo)=>{const bid=s.api.nativePlayerId(b),aid=s.api.nativePlayerId(bo);const runOne=(id,mid)=>{s.api.beginMatch(mid);s.api.recordConfidence(id,-10);const v=s.api.recordConfidence(id,-10);s.api.endMatch();return v;};return {base:runOne(bid,'conf-b-'+id),boosted:runOne(aid,'conf-a-'+id)};});
 }
 compare('team-player',(b,bo)=>{const bid=s.api.nativePlayerId(b),aid=s.api.nativePlayerId(bo);const runOne=(id,mid)=>{s.api.beginMatch(mid);s.api.recordConfidence(id,10);const v=s.api.recordConfidence(id,10);s.api.endMatch();return v;};return {base:runOne(bid,'tp-b'),boosted:runOne(aid,'tp-a')};});
 for(const id of ['quick-learner','film-room-expert','football-iq']){
  compare(id,(b,bo)=>({base:s.apply('development.matchXp',100,{player:b.gmlpmap,played:true}),boosted:s.apply('development.matchXp',100,{player:bo.gmlpmap,played:true})}));
 }
 compare('awareness',(b,bo)=>{b.gmloffense=false;bo.gmloffense=false;return {base:1000-s.apply('run.readDelay',30,{player:b,cont:late}),boosted:1000-s.apply('run.readDelay',30,{player:bo,cont:late})};});
 compare('run-and-gun',qb=>Number(s.api.perfectThrow(qb,true)));
 compare('first-one-free',rb=>Number(s.api.onContact(fixedDbAtt,rb,{gmlholder:rb.id,gmlstate:5},late)==='break'));
 compare('avalanche',d=>Number(s.api.onContact({...d,hspeed:-2},fixedRbTarget,{gmlholder:fixedRbTarget.id,gmlstate:5},late)==='fumble'));
 const missing=Array.from(reg.abilityIds()).filter(id=>!verified.has(id));
 assert.deepEqual(missing,[],'abilities with no verified functional comparison');
 assert.equal(verified.size,reg.abilityIds().length);
});

test('ability settings persist, validate, scale effects, drive presets, CPU strength, indicators and practice exclusion',()=>{
 const s=setup();const {api,settings}=s;
 assert.equal(settings.get().enabled,true);assert.equal(settings.get().activationDifficulty,'normal');
 const wr=s.player('WR',{fname:'Base',lname:'Receiver'}),wrId=api.nativePlayerId(wr);
 const other=s.player('WR');other.gmloffense=true;
 assert.equal(settings.set({effectStrength:0.5}).ok,true);
 s.add(wrId,'route-running','platinum',99);
 const scaled=api.receiverBonus({id:wrId},api.list());
 settings.reset();const normal=api.receiverBonus({id:wrId},api.list());
 assert.ok(normal>scaled&&scaled>0);
 assert.equal(settings.applyPreset('classic').ok,true);assert.equal(settings.get().enabled,false);
 assert.equal(api.receiverBonus({id:wrId},api.list()),0);
 assert.equal(s.apply('receiverRead',{quality:5},{player:wr,defenders:[],qb:other}).quality,5);
 settings.applyPreset('arcade');assert.equal(settings.get().effectStrength,1.3);
 assert.equal(settings.applyPreset('unknown').ok,false);
 assert.equal(settings.applyPreset('balanced').ok,true);
 settings.set({physical:false});assert.equal(api.receiverBonus({id:wrId},api.list()),0);
 settings.set({physical:true,mental:false});s.add(wrId,'leadership','platinum',99);
 assert.equal(api.receiverBonus({id:wrId},api.list())>0,true);
 settings.set({mental:true});
 // Indicator off hides markers, defaults show them.
 const ctx={save(){},restore(){},translate(){},scale(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},stroke(){},fill(){},fillRect(){},set lineWidth(v){},set strokeStyle(v){},set fillStyle(v){},set lineCap(v){}};
 settings.set({indicators:false});assert.equal(api.drawPlayerMarker(ctx,wrId,100,100,1),false);
 settings.set({indicators:true});assert.equal(api.drawPlayerMarker(ctx,wrId,100,100,1),true);
 // Persist across a fresh module instance.
 assert.equal(settings.set({effectStrength:1.4,activationDifficulty:'easy'}).ok,true);
 const saved=Object.fromEntries(s.data);const s2=setup({storage:saved});
 assert.equal(s2.settings.get().effectStrength,1.4);assert.equal(s2.settings.get().activationDifficulty,'easy');
 assert.equal(s2.settings.set({effectStrength:99,enabled:'yes',activationDifficulty:'impossible'}).ok,true);
 assert.equal(s2.settings.get().effectStrength,2);assert.equal(typeof s2.settings.get().enabled,'boolean');assert.equal(s2.settings.get().activationDifficulty,'easy');
 // CPU ability strength only scales the CPU actor.
 const humanQb=s.player('QB',{gmloffense:false});const cpuDef=s.player('DB',{gmloffense:false});
 const cHuman={...s.c,gmlpossession:0,gmlhuman_team:0};s.setController(cHuman);
 const did=api.nativePlayerId(cpuDef);s.add(did,'run-stopping');
 const rb=s.player('RB',{gmloffense:true});
 s.settings.set({effectStrength:1,cpuStrength:1});const v1=s.apply('tackle.strength',1,{attacker:cpuDef,target:rb});
 s.settings.set({cpuStrength:1.3});const v2=s.apply('tackle.strength',1,{attacker:cpuDef,target:rb});
 assert.ok(v2>v1);
 // Activation difficulty changes target and Gamebreaker off blocks progress.
 s.settings.reset();s.api.beginMatch('diff');s.api.equipGamebreaker('p1','unstoppable');assert.equal(s.api.gamebreakerState('p1').target,3);
 s.settings.set({activationDifficulty:'easy'});s.api.beginMatch('diff2');s.api.equipGamebreaker('p1','unstoppable');assert.equal(s.api.gamebreakerState('p1').target,2);
 s.settings.set({activationDifficulty:'hard'});s.api.beginMatch('diff3');s.api.equipGamebreaker('p1','unstoppable');assert.equal(s.api.gamebreakerState('p1').target,4);
 s.settings.set({gamebreakers:false});assert.equal(s.api.equipGamebreaker('p2','unstoppable'),false);
 s.settings.reset();
 // Practice excludes abilities by default and allows match-scoped testing when enabled.
 const practice=s.player('WR',{fname:'Practice',lname:'Star'});const pid=s.api.nativePlayerId(practice);s.add(pid,'route-running');
 s.setPractice(true);assert.equal(s.apply('receiverRead',{quality:5},{player:practice,defenders:[],qb:other}).quality,5);
 s.settings.set({practiceAbilities:true});
 assert.ok(s.apply('receiverRead',{quality:5},{player:practice,defenders:[],qb:other}).quality>5);
 // Gamebreaker progress must work through the real play-by-play path in practice.
 const practiceQb=s.player('QB',{fname:'Practice',lname:'Passer'});
 assert.ok(s.api.startMatchForController(s.c),'practice testing should start a match when allowed');
 s.api.equipGamebreaker(pid,'unstoppable');
 s.newPlay();s.send(5,practiceQb);s.send(3,practiceQb,{target:practice});s.send(5,practice);s.send(4,practice,{deadX:380});
 assert.equal(s.api.gamebreakerState(pid).progress,1,'real practice completions advance Gamebreakers when testing is enabled');
 s.api.endMatch();assert.equal(s.api.gamebreakerState(pid),null);
 s.setOnline(true);assert.equal(s.apply('receiverRead',{quality:5},{player:practice,defenders:[],qb:other}).quality,5);
});

test('Ice in His Veins activates only on late close-game completions and deactivates on an interception',()=>{
 const s=setup();const {api,commentary,reg}=s;const qb=s.player('QB',{fname:'Ice',lname:'Quarterback',skill:9,speed:7,strength:8,stamina:8});const wr=s.player('WR',{fname:'Late',lname:'Target',skill:8,speed:9,strength:8,stamina:8});
 const qid=api.nativePlayerId(qb);s.add(qid,'ice-in-his-veins','platinum',99);
 const c=s.c;c.gmlquarter=1;c.gmlteam_score=[0,0];api.startMatchForController(c);api.equipAssignedGamebreaker(qid);
 for(let i=0;i<3;i++){s.newPlay();s.send(5,qb);s.send(3,qb,{target:wr});s.send(5,wr);s.send(4,wr,{deadX:260});}
 assert.equal(api.gamebreakerState(qid).progress,0,'first-quarter completions do not count as clutch');
 c.gmlquarter=4;c.gmlteam_score=[10,13];
 for(let i=0;i<3;i++){s.newPlay();s.send(5,qb);s.send(3,qb,{target:wr});s.send(5,wr);s.send(4,wr,{deadX:260});}
 assert.equal(api.gamebreakerState(qid).progress,3);assert.equal(api.gamebreakerState(qid).active,true);
 assert.ok(commentary.gamebreakerCalls().some(x=>x.active&&x.label==='ICE IN HIS VEINS'));
 s.newPlay();s.send(5,qb);s.send(3,qb,{target:wr});s.send(9,null);
 assert.equal(api.gamebreakerState(qid).active,false);assert.equal(api.gamebreakerState(qid).progress,0);
 assert.ok(commentary.gamebreakerCalls().some(x=>!x.active&&x.label==='ICE IN HIS VEINS'));
 // Ending the game deactivates and clears the Gamebreaker, with a shutdown call.
 c.gmlteam_score=[10,13];
 for(let i=0;i<3;i++){s.newPlay();s.send(5,qb);s.send(3,qb,{target:wr});s.send(5,wr);s.send(4,wr,{deadX:260});}
 assert.equal(api.gamebreakerState(qid).active,true);
 const beforeEnd=commentary.gamebreakerCalls().length;api.endMatch();
 const calls=commentary.gamebreakerCalls();assert.ok(calls.length>beforeEnd);assert.equal(calls[calls.length-1].label,'ICE IN HIS VEINS');assert.equal(calls[calls.length-1].active,false);
 // No progress carries into the next match.
 api.startMatchForController(c);assert.equal(api.gamebreakerState(qid),null);
});

test('Clutch Kicker activates on late close field goals, and missed field goals end it',()=>{
 const s=setup();const {api,commentary}=s;const kicker=s.player('K',{fname:'Clutch',lname:'Leg',skill:9,speed:5,strength:9,stamina:8});
 const kid=api.nativePlayerId(kicker);s.add(kid,'clutch-kicker','platinum',99);
 const c=s.c;c.gmlquarter=4;c.gmlteam_score=[14,14];c.gmlkicking=1;c.gmldown=1;c.gmlpossession=0;
 api.startMatchForController(c);api.equipAssignedGamebreaker(kid);
 function kick(state){c.gmlsnaps++;c.gmlkicking=1;c.gmlpossession=0;c.gmldown=1;c.gmlx_scrim=-15;c.gmlteam_roster=[null,null];s.send(0);s.send(5,kicker);s.send(state,kicker);}
 kick(14);assert.equal(api.gamebreakerState(kid).kind,undefined);assert.equal(api.gamebreakerState(kid).progress,1);
 kick(14);assert.equal(api.gamebreakerState(kid).active,true);
 assert.ok(commentary.gamebreakerCalls().some(x=>x.active&&x.label==='CLUTCH KICKER'));
 kick(15);assert.equal(api.gamebreakerState(kid).active,false);assert.equal(api.gamebreakerState(kid).progress,0);
});

test('computers get distinct tendencies at identical ratings, and tendencies change their decisions and movement',()=>{
 const s=setup();const reg=s.reg;
 const qbs=[];for(let i=0;i<40;i++){const q=s.player('QB',{fname:'Same',lname:'Rating'+i,skill:9,speed:8,strength:8,stamina:8});const id=s.api.nativePlayerId(q);qbs.push({q,info:s.api.identityFor(id,{name:'Same Rating'+i,position:'QB',overall:90}),tendency:s.api.identityFor(id,{name:'Same Rating'+i,position:'QB',overall:90}).tendency});}
 const names=new Set(qbs.map(x=>x.info.tendencyName));assert.ok(names.size>=3,'expected several deterministic QB tendencies');
 const scrambler=qbs.find(x=>x.tendency==='scrambler'),pocket=qbs.find(x=>x.tendency==='pocket-passer');
 assert.ok(scrambler&&pocket,'expected deterministic scrambler and pocket passers');
 const sc=s.apply('ratings.scrambleBurst',undefined,{player:scrambler.q});
 const pk=s.apply('ratings.scrambleBurst',undefined,{player:pocket.q});
 assert.ok(sc&&sc.factor>1);assert.equal(pk,undefined);
 // Same-name historical players keep their documented archetype, and a generic copy is different.
 const manning=s.player('QB',{fname:'Peyton',lname:'Manning',skill:9,speed:5,strength:7,stamina:8});
 const vick=s.player('QB',{fname:'Michael',lname:'Vick',skill:8,speed:10,strength:8,stamina:8});
 const mp=s.api.nativeProfile(manning),vp=s.api.nativeProfile(vick);
 assert.equal(mp.identity.tendency,'pocket-passer');assert.equal(vp.identity.tendency,'scrambler');
 assert.notEqual(mp.identity.archetype,vp.identity.archetype);
});

test('historical player presets assign season-style abilities, tiers, traits and Gamebreakers without duplicates',()=>{
 const s=setup();const {api}=s;
 const devTraits={'Michael Vick':'superstar','Tim Tebow':'impact','Johnny Manziel':'impact'};
 const expected={
  'Michael Vick':{pos:'QB',tendency:'scrambler',abilities:['escape-artist','scramble-specialist','gunslinger'],gb:null},
  'Peyton Manning':{pos:'QB',tendency:'pocket-passer',abilities:['field-general','football-iq'],gb:'field-general'},
  'Tom Brady':{pos:'QB',tendency:'pocket-passer',abilities:['ice-in-his-veins','two-minute-general'],gb:'ice-in-his-veins'},
  'Randy Moss':{pos:'WR',tendency:'deep-threat',abilities:['deep-threat','mossed'],gb:'unstoppable'},
  'Jerry Rice':{pos:'WR',tendency:'route-runner',abilities:['route-technician','sure-hands'],gb:'unstoppable'},
  'Barry Sanders':{pos:'RB',tendency:'elusive-back',abilities:['breakaway-speed','human-joystick','ankle-breaker'],gb:'freight-train'},
  'Adrian Peterson':{pos:'RB',tendency:'power-back',abilities:['power-running','bulldozer'],gb:'freight-train'},
  'Lawrence Taylor':{pos:'LB',tendency:'speed-rusher',abilities:['edge-rushing','hit-stick'],gb:'shutdown'},
  'Deion Sanders':{pos:'DB',tendency:'physical-cornerback',abilities:['coverage','shutdown','pick-artist'],gb:'shutdown'},
  'Ed Reed':{pos:'DB',tendency:'ball-hawking-safety',abilities:['ball-hawking','pick-artist'],gb:'shutdown'},
  'Aaron Donald':{pos:'DL',tendency:'speed-rusher',abilities:['edge-threat','run-destroyer'],gb:'shutdown'},
  'Tim Tebow':{pos:'QB',tendency:'dual-threat',abilities:['power-running','leadership'],gb:null},
  'Cam Newton':{pos:'QB',tendency:'dual-threat',abilities:['leadership','gunslinger'],gb:null},
  'Johnny Manziel':{pos:'QB',tendency:'improviser',abilities:['escape-artist','off-platform-thrower'],gb:null},
  'Derrick Henry':{pos:'RB',tendency:'power-back',abilities:['power-running','workhorse'],gb:'freight-train'}
 };
 for(const [name,e] of Object.entries(expected)){
  const [first,last]=name.split(' ');const p=s.player(e.pos,{fname:first,lname:last,skill:9,speed:9,strength:9,stamina:8});
  const id=api.nativePlayerId(p);const prof=api.nativeProfile(p);
  assert.equal(prof.identity.tendency,e.tendency,name+' tendency');
  assert.equal(prof.identity.devTrait,devTraits[name]||'star',name+' dev trait');assert.ok(prof.identity.personality,name+' personality');
  for(const ab of e.abilities)assert.ok(prof.abilities.some(a=>a.ability===ab),name+' missing '+ab);
  assert.ok(prof.abilities.every(a=>['bronze','silver','gold','platinum'].includes(a.tier)),name+' tiers');
  assert.equal(prof.gamebreaker?.ability??null,e.gb,name+' gamebreaker');
  const before=api.list().length;api.nativeProfile(p);assert.equal(api.list().length,before,name+' idempotent');
  assert.equal(api.profileAbilities(id).abilities.filter(a=>a.ability===e.abilities[0]).length,1);
 }
 // Unknown prospect gets no historical assignment.
 const generic=s.player('QB',{fname:'Walk',lname:'On',skill:6,speed:6,strength:6,stamina:6});
 const gp=api.nativeProfile(generic);assert.equal(gp.identity.historical,false);assert.equal(gp.abilities.length,0);
});

test('development traits, caps and mental abilities change growth without handing every player 99 overall',()=>{
 const s=setup();const {api,reg}=s;
 const ids=[];for(let i=0;i<80;i++)ids.push('prospect-'+i);
 const traits=new Set();let notMax=0;
 for(const id of ids){const inf=api.identityFor(id,{position:'WR',name:'Prospect '+id,overall:70});traits.add(inf.devTrait);assert.ok(inf.overallCap<=reg.devTrait(inf.devTrait).cap);assert.ok(inf.overallCap>=inf.overall);if(inf.overallCap<99)notMax++;assert.ok(inf.physical.every(a=>a.cap>=a.value&&a.cap<=reg.devTrait(inf.devTrait).cap));assert.ok(inf.mental.length>0);}
 assert.ok(traits.size>=3,'development traits should vary');assert.ok(notMax>70,'most players should have a cap below 99');
 const base=s.player('WR',{fname:'Dev',lname:'Prospect',skill:7,speed:8,strength:7,stamina:7});
 const baseId=api.nativePlayerId(base),otherId='prospect-'+ids.findIndex((_,i)=>api.identityFor('prospect-'+i,{position:'WR',overall:70}).devTrait==='generational');
 // Compare a normal/impact player with a generational one at the same base XP.
 let slowId=null;for(let i=0;i<200&&!slowId;i++){const id='slow-'+i;if(api.identityFor(id,{position:'WR',overall:70}).devTrait==='normal')slowId=id;}
 assert.ok(slowId);const slow=api.identityFor(slowId,{position:'WR',overall:70}),gen=api.identityFor(otherId,{position:'WR',overall:70});
 assert.equal(slow.devTrait,'normal');assert.equal(gen.devTrait,'generational');
 // Match XP uses the player's native map and is boosted by Quick Learner.
 s.add(baseId,'quick-learner','platinum',99);
 const xpBoost=s.apply('development.matchXp',100,{player:base.gmlpmap,played:true});
 const fresh=s.player('WR',{fname:'No',lname:'Trait',skill:7,speed:8,strength:7,stamina:7});
 const xpBase=s.apply('development.matchXp',100,{player:fresh.gmlpmap,played:true});
 assert.ok(xpBoost>xpBase);
 assert.ok(gen.devTraitGrowth>slow.devTraitGrowth&&gen.overallCap>=slow.overallCap);
});

test('wear, confidence and momentum change modifiers, are clamped, and can be disabled',()=>{
 const s=setup();const {api}=s;
 const wr=s.player('WR',{fname:'Wear',lname:'Tester'}),wrId=api.nativePlayerId(wr);s.add(wrId,'route-running','platinum',99);
 s.api.beginMatch('wear');s.settings.reset();
 const fresh=api.receiverBonus({id:wrId},api.list());
 for(let i=0;i<25;i++)api.noteWorkload(wrId,'reception');
 assert.ok(api.fatigueFactor(wrId)<1);const tired=api.receiverBonus({id:wrId},api.list());assert.ok(tired<fresh);
 const wr2=s.player('WR',{fname:'Work',lname:'Horse'}),wr2Id=api.nativePlayerId(wr2);s.add(wr2Id,'workhorse','platinum',99);s.add(wr2Id,'route-running','platinum',99);
 for(let i=0;i<25;i++)api.noteWorkload(wr2Id,'reception');assert.ok(api.fatigueFactor(wr2Id)>api.fatigueFactor(wrId));
 // Real play-by-play receptions accumulate workload without direct API calls.
 const real=s.player('WR',{fname:'Real',lname:'Wear'}),realId=api.nativePlayerId(real);s.add(realId,'route-running','platinum',99);
 const qbR=s.player('QB',{fname:'Real',lname:'Passer'});
 for(let i=0;i<20;i++){s.newPlay();s.send(5,qbR);s.send(3,qbR,{target:real});s.send(5,real);s.send(4,real,{deadX:60});}
 assert.ok(api.fatigueFactor(realId)<1,'real receptions must accumulate wear');
 s.settings.set({wearAndTear:false});assert.equal(api.fatigueFactor(wrId),1);s.settings.set({wearAndTear:true});
 // Confidence changes consistency and is affected by Discipline.
 const q=s.player('QB'),qid=api.nativePlayerId(q);s.add(qid,'discipline','platinum',99);
 const qb2=s.player('QB'),qid2=api.nativePlayerId(qb2);
 s.settings.set({confidence:true});api.recordConfidence(qid2,-10);api.recordConfidence(qid,-10);
 const low=api.recordConfidence(qid2,-10), calm=api.recordConfidence(qid,-10);
 assert.ok(calm>low);assert.ok(api.recordConfidence(qid,100)<=99);assert.ok(api.recordConfidence(qid,-999)>=20);
 s.settings.set({confidence:false});assert.equal(api.recordConfidence(qid,-10),70);s.settings.set({confidence:true});
 // Momentum moves with match events and composure softens negative momentum.
 s.settings.set({momentum:true});api.beginMatch('mom');s.setController({...s.c,gmlpossession:0,gmlhuman_team:0});api.recordMomentum(0,4);
 const o=s.player('WR');o.gmloffense=true;const positive=api.momentumBonus(o);assert.ok(positive>0);
 api.recordMomentum(0,-12);const neutral=api.momentumBonus(o);assert.ok(neutral<0);
 s.api.endMatch();s.api.beginMatch('mom2');s.setController({...s.c,gmlpossession:0,gmlhuman_team:0});s.api.recordMomentum(0,-6);
 const noMental=api.momentumBonus(o);const comp=s.player('WR');const cid=api.nativePlayerId(comp);comp.gmloffense=true;s.add(cid,'composure','platinum',99);
 api.noteWorkload(cid,'reception');const withMental=api.momentumBonus(comp);assert.ok(withMental>noMental);
 s.settings.set({momentum:false});assert.equal(api.momentumBonus(o),0);
});

test('export/import validates packs, rejects unsafe or malformed data, and reset restores a player to defaults',()=>{
 const s=setup();const {api}=s;
 const wr=s.player('WR');const id=api.nativePlayerId(wr);s.add(id,'route-running','silver',84);
 const pack=api.exportPack();assert.equal(pack.v,1);assert.equal(pack.abilities.length,1);assert.equal(pack.abilities[0].tier,'silver');
 const text=JSON.stringify(pack);assert.equal(api.clear().cleared,true);assert.equal(api.list().length,0);
 const imported=api.importPack(text);assert.equal(imported.ok,true);assert.equal(imported.imported,1);assert.equal(api.list()[0].ability,'route-running');
 const before=JSON.stringify(api.list());
 for(const bad of ['{not json','{"v":1,"abilities":[{"id":"x","name":"X","ability":"fake-ability","tier":"bronze"}]}','{"v":1,"abilities":[{"id":"x","name":"X","ability":"route-running","tier":"mythic"}]}','{"v":1,"abilities":[{"id":"x","name":"X","ability":"route-running","tier":"bronze","rating":120}]}','{"v":1,"abilities":[{"id":"x","name":"X","ability":"route-running","tier":"bronze"},{"id":"x","name":"Y","ability":"coverage","tier":"bronze"}]}','{"v":1,"abilities":[{"id":"x","name":"X","ability":"route-running","tier":"bronze","__proto__":{"polluted":true}}]}','{"v":1,"abilities":[{"id":"x","name":"X","ability":"route-running","tier":"bronze","eval":"alert(1)"}]}']){
  const r=api.importPack(bad);assert.equal(r.ok,false,'should reject '+bad);assert.equal(JSON.stringify(api.list()),before,'failed import must not change saves');
 }
 assert.equal(api.update(api.list()[0].id,{tier:'gold'}).ok,true);assert.equal(api.list()[0].tier,'gold');
 assert.equal(api.update(api.list()[0].id,{tier:'mythic'}).ok,false);assert.equal(api.list()[0].tier,'gold');
 const removed=api.resetPlayer(id);assert.equal(removed.ok,true);assert.ok(removed.removed>=1);assert.equal(api.list().filter(a=>a.playerId===id).length,0);
 assert.equal(api.importPack(JSON.stringify({v:99,abilities:[]})).ok,false);
 // Editor renders, loads a player, assigns an ability through validated APIs and resets progress.
 const dom=menuDOM();const e=setup({dom});const editor=e.root.RBUAbilityEditor;
 assert.equal(editor.show(),true);assert.equal(editor.loadPlayer(id),true);
 const body=e.root.document.body;
 const tab=body.find(x=>x.tagName==='button'&&x.textContent==='EDITOR');assert.ok(tab);tab.click();
 const abilitySelect=body.find(x=>x.attrs?.['aria-label']==='Ability');const tierSelect=body.find(x=>x.attrs?.['aria-label']==='Tier');const ratingInput=body.find(x=>x.attrs?.['aria-label']==='Rating');
 assert.ok(abilitySelect&&tierSelect&&ratingInput);
 abilitySelect.value='deep-threat';tierSelect.value='gamebreaker';ratingInput.value='95';
 body.find(x=>x.tagName==='button'&&x.textContent==='ASSIGN ABILITY').click();
 const saved=e.api.list().find(a=>a.ability==='deep-threat'&&a.playerId===id);
 assert.ok(saved);assert.equal(saved.tier,'gamebreaker');assert.equal(saved.rating,95);
 assert.equal(editor.close(),true);
});

test('feature hub exposes the abilities editor and options patch exposes abilities settings',()=>{
 const s=setup();const dom=s.root.document;
 const root={...s.root,...dom,RBC27:{...s.root.RBC27,master:()=>({gmlco_mode:true,gmlyear:1})},RBC27CoachMode:{saved:()=>({side:'college',year:2024}),historicalYear:()=>2024},global:{}};
 for(const f of ['coach-eras.js','dynasty-rules.js','historical-moments.js','feature-hub.js'])vm.runInNewContext(read(f),{window:root,console});
 assert.equal(root.RBEFeatureHub.guide(),true);
 const btn=root.document.body.find(e=>e.textContent==='OPEN ABILITIES & GAMEBREAKERS');assert.ok(btn);btn.click();
 assert.ok(root.document.body.find(e=>e.id==='rbe-ability-editor'));
 const patch=read('patch-broadcast-settings.mjs');
 assert.match(patch,/slot: "Abilities"/);assert.match(patch,/RBUAbilitySettings\?\.show/);
 assert.match(patch,/slot: "Abilities"[^\n]*x: LEFT_X, y: ROW_Y\[3\], page: 1/);
 assert.doesNotMatch(patch,/slot: "Abilities"[^\n]*x: RIGHT_X, y: ROW_Y\[1\]/);
 const playerPatch=read('patch-player-stat-strip.mjs');
 assert.match(playerPatch,/RBUAbilitySettings\?\.get/);assert.match(playerPatch,/indicators!==false/);
 const practice=read('practice-mode.js');
 assert.match(practice,/practiceAbilities/);assert.match(practice,/RESET GAMEBREAKER PROGRESS/);
});


test('X-Factor roster picker reveals an elite native player without entering IDs',()=>{
 const {root,player,settings}=setup(),qb=player('QB',{skill:10});
 root.RBC27.master=()=>({gmlroster:[qb.gmlpmap]});
 settings.set({indicators:false});
 root.RBUAbilityEditor.show();
 const find=t=>root.document.body.find(e=>e.textContent===t);
 const pick=root.document.body.find(e=>e.attrs?.['aria-label']==='X-Factor • Test Player1');
 assert.equal(pick.attrs['aria-pressed'],'true');
 assert.equal(root.RBUAbilityEditor.playerId(),root.RBUPlayerAbilities.nativePlayerId(qb));
 assert(find('Test Player1'));
 find('ENABLE X-FACTORS & MARKERS').click();
 assert.equal(settings.get().indicators,true);
 find('CHOOSE ABILITIES').click();
 assert.equal(root.RBUAbilityEditor.tab(),'abilities');
 assert.equal(root.RBUAbilityEditor.playerId(),root.RBUPlayerAbilities.nativePlayerId(qb));
});

test('FOX strip shows X-Factor progress, respects indicators and yields to narrow native HUD',()=>{
 const {root,player,settings}=setup(),qb=player('QB',{skill:10});
 const d=root.document;
 function rect(id,bounds){
  const e=d.createElement('div');e.id=id;e.getBoundingClientRect=()=>bounds;d.body.appendChild(e);
 }
 rect('canvas',{left:0,right:1800});
 rect('rbc-scorebug',{left:200,right:500,width:300,height:50,bottom:400});
 Object.assign(root,{innerWidth:1800,innerHeight:500,setInterval:()=>1,RBCScorebug:{inspect:()=>({visible:true})}});
 vm.runInNewContext(read('player-stat-strip.js'),{window:root});
 const run=()=>root.RBUPlayerStats.capture({gmlscorebug:'nflfox'},qb,'QB','10 YDS',false);
 assert.equal(run(),true);
 const label=d.body.children.at(-1);
 assert.match(label.textContent,/X-FACTOR/);
 settings.set({indicators:false});assert.equal(run(),true);assert.doesNotMatch(label.textContent,/X-FACTOR/);
 // Mobile/narrow screens keep the readable top strip instead of hiding it.
 root.innerWidth=600;assert.equal(run(),true);assert.equal(label.style.display,'flex');
 assert.ok(Number.parseFloat(label.style.width)<=Math.ceil(600*.54));
});

test('injected field draw supports map zero, practice opt-in and fallback line renderer',()=>{
 const patch=read('patch-player-stat-strip.mjs');
 const body=patch.split('s=s.replace(playerDraw,playerDraw+`')[1].split('`);')[0];
 const lines=[];let color=123,enabled=false;
 const env={_inst:{gmlpmap:0,x:100,y:80},global:{gmlmaster_ball:-4},GetWithArray:()=>[{gmlstate:0}],yyInst:()=>({gmlstate:2}),YYASSET_REF:x=>x,window:{
  RBUAbilitySettings:{get:()=>({practiceAbilities:enabled})},
  RBC27:{online:()=>false},RBC27CareerStart:{practice:()=>true},
  RBUPlayerAbilities:{nativeProfile:()=>({gamebreaker:{active:true}})}
 },draw_get_color:()=>color,draw_set_alpha:()=>{},draw_set_color:v=>color=v,draw_line_width:()=>lines.push(color)};
 vm.runInNewContext(body,env);assert.equal(lines.length,0);
 enabled=true;vm.runInNewContext(body,env);
 assert.equal(lines.length,4);assert.equal(lines.at(-1),255);assert.equal(color,123);
});

test('native markers stay under players: feet follow jump height and enabled roster stars are suppressed',()=>{
 const patch=read('patch-player-stat-strip.mjs');
 assert.match(patch,/var ax=_inst\.x, ay=_inst\.y-\(Number\(_inst\.gmlz\)\|\|0\)\+9;/);
 assert.match(patch,/rbFootDrawn=true;/);
 assert.match(patch,/if \(!\(typeof rbFootDrawn!=="undefined" && rbFootDrawn\) && !window\.RBUXFactorOverlay\?\.represents\?\.\(_inst\)\) rbDrawRosterStar/);
 const match=patch.match(/function rbDrawRosterStar\([\s\S]*?\n\}/);
 assert.ok(match,'roster star helper must exist');
 const drawn=[];
 const ctx={draw_sprite_ext:(...args)=>drawn.push(args)};
 vm.runInNewContext(match[0],ctx);
 ctx.rbDrawRosterStar({y:10,gmlz:0},1,0,20,true,50);
 assert.equal(drawn.length,0,'enabled indicators must suppress native roster stars completely (no overhead or foot duplicate)');
 ctx.rbDrawRosterStar({y:10,gmlz:0},1,0,20,false,50);
 assert.equal(drawn.length,1);
 assert.equal(drawn[0][4],50,'with indicators disabled the native overhead star stays unchanged');
});

test('saved NFL selection restores release aim only while moving',()=>{
 const init=setup(),id=init.api.proId(1,'Josh Allen');
 assert.ok(init.api.choose(id,'QB','run-and-gun').ok);
 const s=setup({storage:Object.fromEntries(init.data)});
 const qb=s.player('QB',{fname:'Josh',lname:'Allen',rb_franchise_id:1});
 assert.equal(s.api.nativePlayerId(qb),id);
 const ball={};
 function release(speed){
  qb.hspeed=speed;ball.gmldirec=32;
  s.apply('pass.prepare',undefined,{ball,qb});
  ball.gmldirec+=7;
  s.apply('pass.flightPace',1,{ball,qb});
  return ball.gmldirec;
 }
 assert.equal(release(1),32);
 assert.equal(release(0),39);
 s.setOnline(true);
 assert.equal(release(1),39);
});

test('contact priority, snap reset, held ball, downhill direction and online isolation',()=>{
 const s=setup(),rb=s.player('RB'),db=s.player('DB');
 for(const [p,pos,skill] of [[rb,'RB','first-one-free'],[db,'DB','avalanche']])
  assert.ok(s.api.choose(s.api.nativePlayerId(p),pos,skill).ok);
 const ball={gmlholder:{value:rb.id},gmlstate:5};
 function hit(x,y=0){db.hspeed=x;db.vspeed=y;return s.api.onContact(db,rb,ball,s.c);}
 assert.equal(hit(-2),'break');
 assert.equal(hit(-2),'fumble');
 assert.equal(hit(-1,2),'');
 assert.equal(hit(2),'');
 s.c.gmldrivedir=-1;
 assert.equal(hit(2),'fumble');
 s.c.gmlsnaps++;
 ball.gmlholder=-4;
 assert.equal(hit(2),'');
 ball.gmlholder=rb;
 assert.equal(hit(2),'break');
 s.setOnline(true);
 assert.equal(hit(2),'');
});
