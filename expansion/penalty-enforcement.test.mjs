import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const code=readFileSync(new URL('./expansion-penalty-system.js',import.meta.url),'utf8');
function boot(options={}){
 const storage=new Map(),records=[],hooks=new Map();
 const c={gmlstate:2,gmlpossession:0,gmlhuman_team:0,gmlscrimmage:-25,gmldown:2,gmlyards:10,gmlquarter:1,gmlminutes:4,gmlseconds:30,gmlteam_score:[7,3],...options.controller};
 if(options.legacy)storage.set('rb_expansion_penalty_system_v1',JSON.stringify(options.legacy));
 else if(!options.delayOnly)storage.set('rb_expansion_penalty_system_v1',JSON.stringify({realisticRules:true,frequency:50,version:2}));
 const root={console,global:{},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
  RBC27:{online:()=>!!options.online,controller:()=>c,modifiers:name=>({add:(id,fn)=>hooks.set(name+':'+id,fn)})},
  RBUBroadcastEvents:{recordPresentation:e=>records.push(e)},...options.root};
 vm.runInNewContext(code,{window:root,console});
 return {root,c,records,hooks,api:root.RBULivePenalties,settings:root.RBUPenaltySystem};
}
const state={spot:-25,down:2,distance:10,possession:0};
test('offensive dead-ball foul moves the actual line back and repeats down',()=>{
 const {api}=boot(),e=api.enforce('false-start',state);
 assert.equal(e.spot,-30);assert.equal(e.distance,15);assert.equal(e.down,2);assert.equal(e.yards,5);assert.equal(e.side,0);
});
test('defensive dead-ball foul advances the actual line and can earn first down',()=>{
 const {api}=boot(),e=api.enforce('encroachment',{...state,distance:3,possession:1});
 assert.equal(e.spot,-20);assert.equal(e.distance,10);assert.equal(e.down,1);assert.equal(e.firstDown,true);assert.equal(e.side,0);
});
test('half-distance and goal-to-go are correct in either direction',()=>{
 const {api}=boot();
 const a=api.enforce('false-start',{spot:-48,down:4,distance:6,possession:0});
 assert.equal(a.yards,1);assert.equal(a.spot,-49);assert.equal(a.distance,7);assert.equal(a.down,4);
 const b=api.enforce('encroachment',{spot:48,down:2,distance:2,possession:1});
 assert.equal(b.yards,1);assert.equal(b.spot,49);assert.equal(b.distance,1);assert.equal(b.down,2);
 const g=api.enforce('encroachment',{spot:44,down:3,distance:2,possession:1});
 assert.equal(g.firstDown,true);assert.equal(g.distance,3);
});
test('rejects unknown, live-ball, malformed and conversion situations',()=>{
 const {api}=boot();
 assert.equal(api.enforce('offensive-holding',state),null);
 assert.equal(api.enforce('false-start',{...state,down:6}),null);
 assert.equal(api.enforce('false-start',{...state,distance:NaN}),null);
 assert.equal(api.enforce('false-start',{...state,spot:50}),null);
});
test('real modifier registration, one enforcement per formation and no score or clock mutation',()=>{
 const {api,c,records,hooks}=boot();
 assert.equal(api.status(),'pre-snap-connected');
 assert.equal(hooks.size,1);assert.equal(api.install(),true);assert.equal(hooks.size,1);
 assert.equal(api.beforeSnap(false,{cont:c},()=>0),false);
 assert.equal(c.gmlscrimmage,-30);assert.equal(c.gmlyards,15);assert.equal(c.gmldown,2);
 assert.equal(c.gmlminutes,4);assert.equal(c.gmlseconds,30);assert.deepEqual(c.gmlteam_score,[7,3]);
 assert.equal(records.length,1);assert.equal(records[0].kind,'penalty');assert.equal(api.history(c).length,1);
 api.beforeSnap(false,{cont:c},()=>0);assert.equal(c.gmlscrimmage,-30);assert.equal(records.length,1);
 c.gmlseconds=18;c.gmldown=3;
 api.beforeSnap(false,{cont:c},()=>0.02);assert.equal(c.gmlscrimmage,-25);assert.equal(records.length,2);
});
test('settings, per-foul slider, global slider and referee toggle independent of gameplay',()=>{
 const {api,c,settings}=boot();
 settings.set({frequency:0});api.beforeSnap(false,{cont:c},()=>0);assert.equal(c.gmlscrimmage,-25);
 assert.equal(api.chance('false-start',{enabled:true,frequency:50,sliders:{'false-start':0}}),0);
 assert.equal(api.chance('encroachment',{enabled:true,frequency:50},{globalFrequency:0}),0);
 assert.equal(api.chance('encroachment',{enabled:true,frequency:50},{intelligence:{enabled:false}}),0);
 assert.equal(api.chance('false-start',{enabled:true,frequency:50},{risk:1.5}),0.015);
});
test('all penalty types and the 25-second play clock are on by default, and delay-only mode is still available',()=>{
 const {api,c,settings}=boot({delayOnly:true});
 const cfg=settings.get();
 assert.equal(cfg.enabled,true);assert.equal(cfg.realisticRules,true);assert.equal(cfg.playClock,true);assert.equal(cfg.clockSeconds,25);assert.equal(cfg.frequency,15);assert.equal(cfg.version,2);
 for(const id of ['false-start','offensive-holding','defensive-holding','tripping','chop-block','blindside-block','leaping'])assert.ok(api.chance(id,cfg,{risk:10})>0,id);
 const pre=api.select({spot:-25,down:2,distance:10,possession:0},cfg,{},()=>0);assert.equal(pre.id,'false-start');
 const live=api.selectLive({spot:-25,down:2,distance:10,possession:0},cfg,{},()=>0);assert.equal(live.id,'offensive-holding');
 api.beforeSnap(false,{cont:c},()=>0);assert.equal(c.gmlscrimmage,-30);
 settings.set({realisticRules:false});assert.equal(settings.get().realisticRules,false);
 assert.equal(api.chance('false-start',settings.get(),{risk:10}),0);
 assert.equal(api.chance('offensive-holding',settings.get(),{risk:10}),0);
 assert.equal(api.selectLive({spot:-25,down:2,distance:10,possession:0},settings.get(),{},()=>0),null);
 c.gmlseconds=20;api.beforeSnap(false,{cont:c},()=>0);assert.equal(c.gmlscrimmage,-30);
 const delay=api.enforce('delay-of-game',{spot:-25,down:2,distance:10,possession:0},{config:cfg});
 assert.equal(delay.yards,5);assert.equal(delay.replayDown,true);
});
test('legacy saved penalty settings migrate, while new settings stay explicit',()=>{
 let env=boot({legacy:{frequency:50,clockSeconds:40,realisticRules:false}});
 let cfg=env.settings.get();
 assert.equal(cfg.realisticRules,true);assert.equal(cfg.clockSeconds,25);assert.equal(cfg.frequency,15);assert.equal(cfg.version,2);
 env=boot({delayOnly:true});
 assert.equal(env.settings.set({realisticRules:false,clockSeconds:40,frequency:50}).ok,true);
 cfg=env.settings.get();
 assert.equal(cfg.realisticRules,false);assert.equal(cfg.clockSeconds,40);assert.equal(cfg.frequency,50);assert.equal(cfg.version,2);
 assert.equal(env.settings.set({clockSeconds:20}).ok,true);assert.equal(env.settings.get().clockSeconds,20);
 assert.equal(env.settings.set({clockSeconds:15}).ok,false);
});

test('skips online, practice, historic, forced relineup, invalid possession and handled setup',()=>{
 for(const opts of [{online:true},{controller:{rbExpansionSandbox:true}},{controller:{rbExpansionHistoricMomentId:'x'}},{root:{global:{gmlgamepractice:4}}},{controller:{gmlpossession:2}},{controller:{rbCFL:true}}]){
  const {api,c}=boot(opts);api.beforeSnap(false,{cont:c},()=>0);assert.equal(c.gmlscrimmage,-25);
 }
 const {api,c}=boot();assert.equal(api.beforeSnap(true,{cont:c},()=>0),true);
 api.beforeSnap(false,{cont:c,force:true},()=>0);assert.equal(c.gmlscrimmage,-25);
});
test('visible flag and announcement produced by an enforced foul, and can be hidden separately',()=>{
 const ids=new Map();
 function element(tag){return {tag,children:[],appendChild(child){this.children.push(child);if(child.id)ids.set(child.id,child);},setAttribute(){},remove(){if(this.id)ids.delete(this.id);}};}
 const document={head:element('head'),body:element('body'),createElement:element,createTextNode:text=>({textContent:text}),getElementById:id=>ids.get(id)};
 const {api,c}=boot({root:{document,setTimeout:()=>1,clearTimeout:()=>{}}});
 api.beforeSnap(false,{cont:c},()=>0);
 const notice=ids.get('rbe-live-penalty');
 assert.ok(notice);assert.equal(notice.children[0].className,'flag');
 const copy=notice.children.find(e=>e.className==='copy');
 assert.equal(copy.children[0].textContent,'PENALTY');assert.equal(copy.children[1].textContent,'False start');
 assert.match(copy.children[2].textContent,/False start/);
 assert.ok(notice.children.some(e=>e.className==='ref-signal'));
});


function timedBoot(options={}){
 let clock=0,reforms=0,paused=false;const ball={gmlstate:0};
 const {root,c,api,settings,records}=boot({controller:{gmlkicking:0,...options.controller},root:{performance:{now:()=>clock},RBDefense:{ball:()=>ball},gml_Script_s_is_paused_or_just_unpaused:()=>paused,...options.root}});
 root.gml_Script_s_set_up_play=(cont,other,force)=>{assert.equal(cont,c);assert.equal(force,true);reforms++;api.beforeSnap(false,{cont,other,force},()=>0);};
 settings.set({frequency:0,clockSeconds:options.clockSeconds||25});
 const tick=ms=>{clock+=ms;return api.tick(clock);};
 const wait=seconds=>{for(let i=0;i<seconds;i++)tick(1000);};
 return {root,c,api,settings,records,ball,tick,wait,paused:v=>paused=v,reforms:()=>reforms};
}
test('delay of game is deterministic, moves the live line back, repeats the down and reforms exactly once',()=>{
 const {api,c,tick,wait,reforms,records}=timedBoot();
 api.beforeSnap(false,{cont:c,other:c},()=>0);
 assert.equal(tick(0),25);wait(24);assert.equal(api.clockStatus(c),1);assert.equal(reforms(),0);
 wait(1);assert.equal(reforms(),1);assert.equal(c.gmlscrimmage,-30);assert.equal(c.gmlyards,15);assert.equal(c.gmldown,2);
 assert.equal(c.gmlseconds,30);assert.equal(records.at(-1).kind,'penalty');assert.match(records.at(-1).detail,/Delay of game/);
 assert.equal(api.clockStatus(c),25);wait(2);assert.equal(reforms(),1);
});
test('clock pauses in native pause, stops on snap and ignores play-call relineups',()=>{
 const {api,c,tick,wait,ball,paused,reforms}=timedBoot();
 api.beforeSnap(false,{cont:c},()=>0);tick(0);wait(5);
 assert.equal(api.clockStatus(c),20);
 api.beforeSnap(false,{cont:c,force:true},()=>0);wait(1);assert.equal(api.clockStatus(c),19);
 paused(true);wait(20);assert.equal(api.clockStatus(c),19);
 paused(false);tick(0);ball.gmlstate=3;wait(30);assert.equal(reforms(),0);
 c.gmldown=3;ball.gmlstate=0;api.beforeSnap(false,{cont:c},()=>0);assert.equal(tick(0),25);
});
test('20-second and 40-second play clocks count down, trigger delay of game and reset to the chosen length',()=>{
 for(const len of [20,40]){
  const {api,c,tick,wait,reforms}=timedBoot({clockSeconds:len});
  api.beforeSnap(false,{cont:c,other:c},()=>0);
  assert.equal(tick(0),len);
  wait(len-1);assert.equal(api.clockStatus(c),1);assert.equal(reforms(),0);
  wait(1);assert.equal(reforms(),1);assert.equal(api.clockStatus(c),len);
  assert.equal(api.liveTick(c,()=>0.99),null);
 }
});
test('disabled play clock and unsupported contexts never enforce a delay penalty',()=>{
 const {api,c,settings,tick,wait,reforms}=timedBoot();
 settings.set({playClock:false});api.beforeSnap(false,{cont:c},()=>0);assert.equal(tick(0),null);wait(30);assert.equal(reforms(),0);
 settings.set({playClock:true});c.rbExpansionSandbox=true;api.beforeSnap(false,{cont:c},()=>0);wait(30);assert.equal(reforms(),0);
 assert.equal(api.chance('delay-of-game',{enabled:true,frequency:100}),0);
});
test('delay of game uses half distance at the goal line',()=>{
 const {api}=boot(),e=api.enforce('delay-of-game',{spot:-48,down:3,distance:5,possession:0});
 assert.equal(e.spot,-49);assert.equal(e.distance,6);assert.equal(e.down,3);assert.equal(e.halfDistance,true);
});
test('penalty card shows a compact referee signal instead of the old full-screen cutaway',()=>{
 const ids=new Map();
 function element(tag){
  const e={tag,children:[],style:{},appendChild(child){this.children.push(child);if(child.id)ids.set(child.id,child);},setAttribute(){},remove(){if(this.id)ids.delete(this.id);}};
  if(tag==='canvas')e.getContext=()=>({fillStyle:'',fillRect(){}});
  return e;
 }
 const document={head:element('head'),body:element('body'),createElement:element,createTextNode:text=>({textContent:text}),getElementById:id=>ids.get(id)};
 const {api,c,settings,tick,wait}=timedBoot({root:{document,setTimeout:()=>1,clearTimeout:()=>{}}});
 api.beforeSnap(false,{cont:c},()=>0);tick(0);wait(25);
 const notice=ids.get('rbe-live-penalty');
 assert.ok(notice.children.some(e=>e.className==='flag'));
 const signal=notice.children.find(e=>e.className==='ref-signal');
 assert.ok(signal);assert.match(signal.innerHTML,/<svg/);
 assert.ok(!notice.children.some(e=>e.className==='ref-shot'||e.tag==='canvas'));
 const copy=notice.children.find(e=>e.className==='copy');
 assert.equal(copy.children[0].textContent,'PENALTY');assert.equal(copy.children[1].textContent,'Delay of game');
 assert.match(copy.children[2].textContent,/Delay of game/);
 settings.set({refereeCloseup:false,frequency:50});
 c.gmldown=3;c.gmlseconds=13;api.beforeSnap(false,{cont:c},()=>0);
 assert.ok(!ids.get('rbe-live-penalty').children.some(e=>e.className==='ref-signal'));
});

test('tripping, chop block, blindside block and leaping enforce with the correct yardage',()=>{
 const {root,api}=liveBoot();
 const trip=api.enforceLive('tripping',pre);
 assert.equal(trip.offensive,true);assert.equal(trip.yards,10);assert.equal(trip.spot,-35);assert.equal(trip.down,2);
 const dtrip=api.enforceLive('tripping',pre,{side:'defense'});
 assert.equal(dtrip.offensive,false);assert.equal(dtrip.yards,10);assert.equal(dtrip.spot,-15);assert.equal(dtrip.firstDown,true);assert.equal(dtrip.down,1);
 const from15={...pre,spot:-15};
 const chop=api.enforceLive('chop-block',from15);assert.equal(chop.yards,15);assert.equal(chop.spot,-30);assert.equal(chop.down,2);
 const blind=api.enforceLive('blindside-block',from15);assert.equal(blind.yards,15);assert.equal(blind.spot,-30);
 const leap=api.enforceLive('leaping',{...pre,distance:12},{specialTeams:true});
 assert.equal(leap.offensive,false);assert.equal(leap.yards,15);assert.equal(leap.firstDown,true);assert.equal(leap.specialTeams,true);
 assert.ok(root.RBUPenaltySystem.offensive().includes('chop-block'));
 assert.ok(root.RBUPenaltySystem.defensive().includes('leaping'));
 assert.ok(api.liveRules().some(r=>r.id==='tripping'&&r.bothSides));
});

function liveBoot(options={}){
 const ids=new Map();let reforms=0;const ball={gmlstate:2,...options.ball};
 function element(tag){
  const e={tag,children:[],style:{},className:'',id:'',appendChild(child){this.children.push(child);if(child.id)ids.set(child.id,child);},setAttribute(){},remove(){if(this.id)ids.delete(this.id);}};
  if(tag==='canvas')e.getContext=()=>({fillStyle:'',fillRect(){}});
  return e;
 }
 const document={head:element('head'),body:element('body'),createElement:element,createTextNode:text=>({textContent:text}),getElementById:id=>ids.get(id)};
 const {root,c,api,settings,records}=boot({...options,controller:{gmlsnaps:1,gmlkicking:0,gmlrunning_play:false,...options.controller},
  root:{document,setTimeout:()=>1,clearTimeout:()=>{},RBDefense:{ball:()=>ball},...options.root}});
 root.gml_Script_s_set_up_play=(cont,other,force)=>{assert.equal(cont,c);assert.equal(force,true);reforms++;};
 return {root,c,api,settings,ball,ids,records,reforms:()=>reforms};
}
const pre={spot:-25,down:2,distance:10,possession:0};
test('live-ball enforcement covers holding, pass interference, roughing and illegal formation',()=>{
 const {api}=liveBoot();
 const hold=api.enforceLive('offensive-holding',pre);
 assert.equal(hold.spot,-35);assert.equal(hold.distance,20);assert.equal(hold.down,2);assert.equal(hold.replayDown,true);assert.equal(hold.offensive,true);
 const illegal=api.enforceLive('illegal-formation',pre);
 assert.equal(illegal.spot,-30);assert.equal(illegal.distance,15);assert.equal(illegal.down,2);
 const dhold=api.enforceLive('defensive-holding',pre);
 assert.equal(dhold.spot,-20);assert.equal(dhold.down,1);assert.equal(dhold.distance,10);assert.equal(dhold.firstDown,true);assert.equal(dhold.automaticFirstDown,true);
 const dpi=api.enforceLive('defensive-pass-interference',{spot:20,down:3,distance:12,possession:0},{foulSpot:31});
 assert.equal(dpi.spot,31);assert.equal(dpi.down,1);assert.equal(dpi.distance,10);assert.equal(dpi.firstDown,true);assert.equal(dpi.yards,11);
 const rough=api.enforceLive('roughing-the-passer',{spot:40,down:3,distance:8,possession:1});
 assert.equal(rough.spot,45);assert.equal(rough.yards,5);assert.equal(rough.halfDistance,true);
 assert.equal(rough.down,1);assert.equal(rough.distance,5);assert.equal(rough.firstDown,true);
 assert.equal(api.enforceLive('offensive-holding',{...pre,down:6}),null);
 assert.equal(api.enforceLive('unknown',pre),null);
});
test('live-ball frequency follows settings and contextual risk, one roll per snap',()=>{
 const {api,c,ball}=liveBoot();
 assert.equal(api.selectLive(pre,{enabled:false,frequency:100},{},()=>0),null);
 assert.equal(api.selectLive(pre,{enabled:true,frequency:0},{},()=>0),null);
 assert.ok(api.selectLive(pre,{enabled:100,frequency:100},{},()=>0));
 const first=api.liveTick(c,()=>0);assert.ok(first&&first.live);assert.equal(ball.gmlstate,2);
 assert.equal(api.liveTick(c,()=>0),null); // one roll per snap
 const {api:api2,c:c2}=liveBoot();
 assert.equal(api2.liveTick(c2,()=>0.99),null); // high draw misses the weighted table
 assert.equal(api2.liveTick(c2,()=>0),null); // still the same snap, no second roll
});
test('live flag appears during the play, then accept applies enforcement and reforms once',()=>{
 const {api,c,ball,ids,records,reforms}=liveBoot();
 const event=api.liveTick(c,()=>0);
 assert.ok(event);assert.equal(event.id,'offensive-holding');
 const flag=ids.get('rbe-live-flag');assert.ok(flag);
 assert.ok(flag.children.some(e=>e.className==='flag'&&e.style.left&&e.style.top));
 const ref=flag.children.find(e=>e.className==='ref official');assert.ok(ref);
 assert.match(ref.innerHTML,/throw-arm/);assert.ok(ref.style.left&&ref.style.width);
 assert.match(flag.children.find(e=>e.className==='call').children[1].textContent,/Offensive holding/);
 assert.equal(ids.get('rbe-penalty-decision'),undefined);
 ball.gmlstate=4; // play ends at the whistle
 assert.equal(api.liveTick(c,()=>0.99).id,event.id);
 const prompt=ids.get('rbe-penalty-decision');assert.ok(prompt);
 const accept=ids.get('rbe-penalty-accept');assert.equal(accept.textContent,'ACCEPT PENALTY');
 accept.onclick();
 assert.equal(c.gmlscrimmage,-35);assert.equal(c.gmlyards,20);assert.equal(c.gmldown,2);
 assert.equal(reforms(),1);assert.equal(ids.get('rbe-penalty-decision'),undefined);
 assert.equal(records.at(-1).kind,'penalty');assert.equal(records.at(-1).data.accepted,true);
 assert.equal(api.history(c).length,1);assert.equal(api.livePending(c),false);
});
test('defensive live foul accept awards an automatic first down and decline keeps the play',()=>{
 const {api,c,ids,records,reforms}=liveBoot({controller:{gmlsnaps:3},ball:{gmlstate:2}});
 c.gmldown=2;c.gmlyards=10;c.gmlscrimmage=-30;c.gmlsnaps=3;
 // Pick a defensive foul directly by drawing into the defensive part of the weighted table.
 const event=api.liveTick(c,()=>0.075);
 assert.ok(event);assert.equal(event.offensive,false);
 assert.equal(event.automaticFirstDown,true);
 c.gmlsnaps=4;c.gmlscrimmage=-30;c.gmldown=2;c.gmlyards=10;
 const {api:a2,c:c2,ids:i2,reforms:r2,records:rec2,ball:b2}=liveBoot({controller:{gmlsnaps:5},ball:{gmlstate:2}});
 c2.gmlscrimmage=-30;c2.gmldown=2;c2.gmlyards=10;
 const e2=a2.liveTick(c2,()=>0.075);assert.ok(e2);
 i2.get('rbe-live-flag'); // flag exists
 b2.gmlstate=4;assert.ok(a2.liveTick(c2,()=>0.99));
 const before={spot:c2.gmlscrimmage,down:c2.gmldown,yards:c2.gmlyards};
 i2.get('rbe-penalty-decline').onclick();
 assert.equal(r2(),0);assert.equal(c2.gmlscrimmage,before.spot);assert.equal(c2.gmldown,before.down);assert.equal(c2.gmlyards,before.yards);
 assert.equal(rec2.at(-1).data.declined,true);assert.match(rec2.at(-1).detail,/declined/);
});
test('live flags do not run online, in practice, or when penalties are disabled',()=>{
 for(const opts of [{online:true},{controller:{rbExpansionSandbox:true}},{root:{global:{gmlgamepractice:4}}},{controller:{gmlpossession:2}}]){
  const {api,c}=liveBoot(opts);assert.equal(api.liveTick(c,()=>0),null);
 }
 const {api,c,settings,ids}=liveBoot();settings.set({enabled:false});
 assert.equal(api.liveTick(c,()=>0),null);assert.equal(ids.get('rbe-live-flag'),undefined);
});

test('every remaining pre-snap and live penalty family resolves through real enforcement',()=>{
 const {api}=liveBoot();
 const pre={spot:-25,down:2,distance:10,possession:0};
 const offside=api.enforce('offside',{...pre,distance:5,possession:1});
 assert.equal(offside.spot,-20);assert.equal(offside.down,1);assert.equal(offside.firstDown,true);assert.equal(offside.side,0);
 const nz=api.enforce('neutral-zone-infractions',{...pre,possession:1});assert.equal(nz.spot,-20);assert.equal(nz.firstDown,false);
 assert.equal(nz.offensive,false);
 assert.equal(api.enforce('illegal-motion',pre).spot,-30);assert.equal(api.enforce('illegal-shift',pre).spot,-30);assert.equal(api.enforce('illegal-formation',pre).spot,-30);
 const tooMany=api.enforce('too-many-players',pre);
 assert.equal(tooMany.spot,-20);assert.equal(tooMany.firstDown,true);assert.equal(tooMany.down,1);assert.equal(tooMany.distance,10);
 // Offensive live fouls, including loss-of-down rules.
 const hands=api.enforceLive('illegal-use-of-hands',pre);assert.equal(hands.spot,-35);assert.equal(hands.down,2);assert.equal(hands.distance,20);
 const inelig=api.enforceLive('ineligible-receiver-downfield',pre);assert.equal(inelig.spot,-30);assert.equal(inelig.down,2);
 const illegalPass=api.enforceLive('illegal-forward-pass',pre);
 assert.equal(illegalPass.spot,-30);assert.equal(illegalPass.down,3);assert.equal(illegalPass.distance,15);assert.equal(illegalPass.lossOfDown,true);
 const fourthPass=api.enforceLive('illegal-forward-pass',{spot:-25,down:4,distance:8,possession:0});
 assert.equal(fourthPass.turnoverOnDowns,true);assert.equal(fourthPass.possession,1);assert.equal(fourthPass.spot,30);assert.equal(fourthPass.down,1);
 const touching=api.enforceLive('illegal-touching',{...pre,down:3});assert.equal(touching.down,4);assert.equal(touching.lossOfDown,true);assert.equal(touching.spot,-30);
 // Defensive live fouls and personal fouls.
 const contact=api.enforceLive('illegal-contact',pre);assert.equal(contact.spot,-20);assert.equal(contact.firstDown,true);assert.equal(contact.automaticFirstDown,true);
 const dhands=api.enforceLive('illegal-hands-to-face',pre);assert.equal(dhands.spot,-20);assert.equal(dhands.automaticFirstDown,true);
 const rk=api.enforceLive('roughing-the-kicker',pre);assert.equal(rk.spot,-10);assert.equal(rk.down,1);assert.equal(rk.yards,15);assert.equal(rk.automaticFirstDown,true);
 // Running into the kicker is 5 yards without an automatic first down.
 const running=api.enforceLive('running-into-kicker',pre);
 assert.equal(running.spot,-20);assert.equal(running.yards,5);assert.equal(running.firstDown,false);
 assert.equal(running.automaticFirstDown,false);assert.equal(running.down,2);assert.equal(running.distance,5);
 const fm=api.enforceLive('face-mask',pre);assert.equal(fm.spot,-10);assert.equal(fm.yards,15);assert.equal(fm.automaticFirstDown,true);
 const hc=api.enforceLive('horse-collar',pre);assert.equal(hc.spot,-10);assert.equal(hc.yards,15);assert.equal(hc.automaticFirstDown,true);
 const tgt=api.enforceLive('targeting',pre);assert.equal(tgt.spot,-10);assert.equal(tgt.ejection,false); // NFL targeting is 15, not an ejection
 const ur=api.enforceLive('unnecessary-roughness',pre);assert.equal(ur.spot,-10);assert.equal(ur.automaticFirstDown,true);
 const uscDef=api.enforceLive('unsportsmanlike-conduct',pre);assert.equal(uscDef.spot,-10);assert.equal(uscDef.automaticFirstDown,true);
 const uscOff=api.enforceLive('unsportsmanlike-conduct',pre,{side:'offense'});
 assert.equal(uscOff.spot,-37.5);assert.equal(uscOff.yards,12.5);assert.equal(uscOff.halfDistance,true);
 assert.equal(uscOff.down,2);assert.equal(uscOff.possession,0);assert.equal(uscOff.automaticFirstDown,false);
 // Special-teams rules enforce too, and are gated from normal scrimmage draws.
 const fc=api.enforceLive('fair-catch-interference',pre);assert.equal(fc.spot,-10);assert.equal(fc.yards,15);assert.equal(fc.automaticFirstDown,true);
 const ko=api.enforceLive('kickoff-out-of-bounds',pre);assert.equal(ko.spot,-30);assert.equal(ko.down,2);assert.equal(ko.offensive,true);
 assert.equal(api.enforceLive('holding-st',pre).spot,-35);assert.equal(api.enforceLive('illegal-block',pre).spot,-35);
 assert.equal(api.enforceLive('illegal-touching-st',pre).spot,-30);assert.equal(api.enforceLive('kickoff-formation',pre).spot,-30);
 const ids=api.liveRules().map(r=>r.id);
 for(const id of ['illegal-contact','illegal-hands-to-face','roughing-the-kicker','running-into-kicker','fair-catch-interference','kickoff-out-of-bounds','illegal-block','holding-st','illegal-touching-st','kickoff-formation','face-mask','horse-collar','targeting','unnecessary-roughness','unsportsmanlike-conduct','illegal-forward-pass','illegal-use-of-hands','ineligible-receiver-downfield','illegal-touching'])assert.ok(ids.includes(id),id);
 const sliders={};for(const r of api.liveRules())sliders[r.id]=0;sliders['fair-catch-interference']=100;
 const cfg={enabled:true,frequency:100,league:'nfl',sliders};
 assert.equal(api.selectLive(pre,cfg,{},()=>0),null); // special teams never leak into a normal scrimmage snap
 const special=api.selectLiveSide(pre,cfg,{},0,'defense',{specialTeams:true});
 assert.ok(special);assert.equal(special.id,'fair-catch-interference');
});

test('league and era profiles change yardage, spot fouls, caps, automatic first downs and availability',()=>{
 const {api,settings}=liveBoot();
 const cfg=()=>settings.get();
 // NFL DPI is a true spot foul.
 const nflDpi=api.enforceLive('defensive-pass-interference',{spot:20,down:2,distance:20,possession:0},{foulSpot:45});
 assert.equal(nflDpi.spot,45);assert.equal(nflDpi.yards,25);assert.equal(nflDpi.firstDown,true);
 // NCAA defensive holding: 10 yards; automatic first down only from 2022.
 settings.set({league:'ncaa',eraYear:2021});
 const ncaaHoldOld=api.enforceLive('defensive-holding',{spot:-25,down:2,distance:15,possession:0});
 assert.equal(ncaaHoldOld.spot,-15);assert.equal(ncaaHoldOld.yards,10);assert.equal(ncaaHoldOld.firstDown,false);assert.equal(ncaaHoldOld.down,2);assert.equal(ncaaHoldOld.distance,5);
 settings.set({league:'ncaa',eraYear:2024});
 const ncaaHoldNew=api.enforceLive('defensive-holding',{spot:-25,down:2,distance:15,possession:0});
 assert.equal(ncaaHoldNew.spot,-15);assert.equal(ncaaHoldNew.yards,10);assert.equal(ncaaHoldNew.firstDown,true);assert.equal(ncaaHoldNew.down,1);assert.equal(ncaaHoldNew.distance,10);
 // NCAA DPI is a spot foul capped 15 yards beyond the previous spot.
 const ncaaShort=api.enforceLive('defensive-pass-interference',{spot:20,down:2,distance:12,possession:0},{foulSpot:31});
 assert.equal(ncaaShort.spot,31);assert.equal(ncaaShort.yards,11);assert.equal(ncaaShort.firstDown,true);
 const ncaaLong=api.enforceLive('defensive-pass-interference',{spot:20,down:2,distance:12,possession:0},{foulSpot:45});
 assert.equal(ncaaLong.spot,35);assert.equal(ncaaLong.yards,15);assert.equal(ncaaLong.firstDown,true);
 assert.equal(api.enforceLive('illegal-contact',{spot:-25,down:2,distance:10,possession:0}),null);
 // NCAA 2026 OPI is 10 yards; previous seasons were 15.
 settings.set({league:'ncaa',eraYear:2026});
 assert.equal(api.enforceLive('offensive-pass-interference',{spot:0,down:2,distance:10,possession:0}).yards,10);
 settings.set({league:'ncaa',eraYear:2025});
 assert.equal(api.enforceLive('offensive-pass-interference',{spot:0,down:2,distance:10,possession:0}).yards,15);
 // High school: only roughing passer/kicker carry an automatic first down;
 // DPI is 15 from the previous spot, defensive holding is 10, and offside /
 // illegal contact are not separate high-school fouls.
 settings.set({league:'highschool',eraYear:2026});
 const hsHold=api.enforceLive('defensive-holding',{spot:-25,down:2,distance:15,possession:0});
 assert.equal(hsHold.spot,-15);assert.equal(hsHold.yards,10);assert.equal(hsHold.firstDown,false);assert.equal(hsHold.down,2);
 const hsDpi=api.enforceLive('defensive-pass-interference',{spot:20,down:3,distance:25,possession:0},{foulSpot:45});
 assert.equal(hsDpi.spot,35);assert.equal(hsDpi.yards,15);assert.equal(hsDpi.firstDown,false);assert.equal(hsDpi.down,3);assert.equal(hsDpi.distance,10);
 const hsRough=api.enforceLive('roughing-the-passer',{spot:-25,down:2,distance:10,possession:0});
 assert.equal(hsRough.firstDown,true);assert.equal(hsRough.automaticFirstDown,true);
 assert.equal(api.enforceLive('illegal-contact',{spot:-25,down:2,distance:10,possession:0}),null);
 assert.equal(api.enforce('offside',{spot:-25,down:2,distance:10,possession:0}),null);
 assert.equal(api.enforce('neutral-zone-infractions',{spot:-25,down:2,distance:10,possession:0}),null);
 assert.equal(api.enforce('too-many-players',{spot:-25,down:2,distance:10,possession:0}).firstDown,false);
 // Historical availability: NFL horse collar 2005, NCAA 2008, high school 2009.
 settings.set({league:'nfl',eraYear:2004});assert.equal(api.enforceLive('horse-collar',{spot:-25,down:2,distance:10,possession:0}),null);
 settings.set({league:'nfl',eraYear:2005});assert.equal(api.enforceLive('horse-collar',{spot:-25,down:2,distance:10,possession:0}).yards,15);
 settings.set({league:'ncaa',eraYear:2007});assert.equal(api.enforceLive('horse-collar',{spot:-25,down:2,distance:10,possession:0}),null);
 settings.set({league:'ncaa',eraYear:2008});assert.equal(api.enforceLive('horse-collar',{spot:-25,down:2,distance:10,possession:0}).yards,15);
 settings.set({league:'ncaa',eraYear:2007});assert.equal(api.enforceLive('targeting',{spot:-25,down:2,distance:10,possession:0}),null);
 settings.set({league:'ncaa',eraYear:2012});
 assert.equal(api.enforceLive('targeting',{spot:-25,down:2,distance:10,possession:0}).ejection,false);
 settings.set({league:'ncaa',eraYear:2013});
 const ncaaTarget=api.enforceLive('targeting',{spot:-25,down:2,distance:10,possession:0});
 assert.equal(ncaaTarget.ejection,true);assert.equal(ncaaTarget.yards,15);
 settings.set({league:'ncaa',eraYear:2009});
 assert.equal(api.enforceLive('targeting',{spot:-25,down:2,distance:10,possession:0}).ejection,false);
 settings.set({league:'highschool',eraYear:2008});assert.equal(api.enforceLive('horse-collar',{spot:-25,down:2,distance:10,possession:0}),null);
 settings.set({league:'highschool',eraYear:2009});assert.equal(api.enforceLive('horse-collar',{spot:-25,down:2,distance:10,possession:0}).yards,15);
 settings.set({league:'highschool',eraYear:2013});assert.equal(api.enforceLive('targeting',{spot:-25,down:2,distance:10,possession:0}),null);
 settings.set({league:'highschool',eraYear:2014});
 const hsTarget=api.enforceLive('targeting',{spot:-25,down:2,distance:10,possession:0});assert.equal(hsTarget.ejection,false);
 // UFL uses its own profile; CFL is intentionally disabled until field-adapted.
 settings.set({league:'ufl',eraYear:2004});assert.equal(api.enforceLive('horse-collar',{spot:-25,down:2,distance:10,possession:0}),null);
 settings.set({league:'ufl',eraYear:2026});assert.equal(api.enforceLive('horse-collar',{spot:-25,down:2,distance:10,possession:0}).yards,15);
 settings.set({league:'cfl',eraYear:2026});assert.equal(api.enforceLive('offensive-holding',{spot:-25,down:2,distance:10,possession:0}),null);
 assert.equal(cfg().league,'cfl');
 // Era year is retained and settings clear back to auto.
 settings.set({league:'nfl',eraYear:'auto'});assert.equal(settings.get().eraYear,null);
});

test('offsetting penalties cancel, replay the down once, restore a score and do not ask for a decision',()=>{
 const {api,c,ball,ids,records,reforms,settings}=liveBoot({controller:{gmlsnaps:2}});
 let calls=0;const rng=()=>{calls++;return calls===1?0.02:calls===2?0:0.99;};
 c.gmlsnaps=2;
 const event=api.liveTick(c,rng);
 assert.ok(event&&event.offsetting);assert.equal(event.offense.id,'offensive-pass-interference');assert.equal(event.defense.id,'defensive-holding');
 assert.equal(event.accept.spot,-25);assert.equal(event.accept.down,2);assert.equal(event.accept.distance,10);
 const flag=ids.get('rbe-live-flag');assert.ok(flag);
 assert.match(flag.children.find(e=>e.className==='call').children[1].textContent,/Offensive pass interference \+ Defensive holding/);
 assert.equal(ids.get('rbe-penalty-decision'),undefined);
 c.gmlteam_score=[14,3];ball.gmlstate=4;
 const dead=api.liveTick(c,()=>0.99);
 assert.ok(dead&&dead.offsetting);
 assert.equal(reforms(),1);assert.equal(c.gmlscrimmage,-25);assert.equal(c.gmldown,2);assert.equal(c.gmlyards,10);
 assert.equal(c.gmlpossession,0);assert.deepEqual(c.gmlteam_score,[7,3]);
 assert.equal(ids.get('rbe-penalty-decision'),undefined);assert.equal(ids.get('rbe-live-flag'),undefined);
 const rec=records.at(-1);assert.equal(rec.kind,'penalty');assert.equal(rec.data.offsetting,true);assert.equal(rec.data.accepted,true);assert.equal(rec.data.nullifiedScore,true);
 assert.match(rec.detail,/Offsetting penalties/);assert.match(rec.detail,/Touchdown nullified/);
 const hist=api.history(c);assert.equal(hist.at(-1).id,'offsetting');assert.equal(hist.at(-1).offense.label,'Offensive pass interference');assert.equal(hist.at(-1).defense.label,'Defensive holding');
 assert.equal(api.livePending(c),false);
 // A duplicate dead tick or resolve cannot reform, score or log twice.
 const count=records.length;
 assert.equal(api.liveTick(c,()=>0.99),null);assert.equal(api.resolveLive(c,true),null);
 assert.equal(reforms(),1);assert.equal(records.length,count);assert.deepEqual(c.gmlteam_score,[7,3]);
 assert.equal(settings.get().league,'nfl');
});

test('accepted live penalty nullifies a touchdown, restores clock and player stats, and cannot duplicate the score',()=>{
 const qb={gmlposition:1,x:740,y:300,gmloffense:true,gmlpmap:{stat_attempts:10,stat_complete:7,stat_yards:100,stat_touchdowns:2}};
 const wr={gmlposition:3,x:600,y:150,gmloffense:true,gmlpmap:{stat_attempts:4,stat_complete:3,stat_yards:80,stat_touchdowns:1}};
 const db={gmlposition:9,x:780,y:300,gmloffense:0,gmlpmap:{stat_tackles:4,stat_int:0}};
 const {api,c,ball,ids,records,reforms}=liveBoot({root:{YYASSET_REF:id=>id,GetWithArray:key=>key===0x6c?[qb,wr]:key===0x6d?[db]:[]}});
 const flag=api.liveTick(c,()=>0);assert.ok(flag);assert.equal(flag.id,'offensive-holding');
 // Simulate the native play result: touchdown, clock runoff and stat updates.
 c.gmlteam_score=[14,3];c.gmlminutes=3;c.gmlseconds=12;
 qb.gmlpmap.stat_attempts=11;qb.gmlpmap.stat_complete=8;qb.gmlpmap.stat_yards=140;qb.gmlpmap.stat_touchdowns=3;qb.gmlpmap.stat_rush_yards=12;qb.gmlpmap.stat_rush_touchdowns=1;
 wr.gmlpmap.stat_attempts=5;wr.gmlpmap.stat_complete=4;wr.gmlpmap.stat_yards=140;wr.gmlpmap.stat_touchdowns=2;db.gmlpmap.stat_tackles=6;db.gmlpmap.stat_int=1;
 ball.gmlstate=4;
 assert.equal(api.liveTick(c,()=>0.99).id,'offensive-holding');
 assert.ok(ids.get('rbe-penalty-accept'));
 ids.get('rbe-penalty-accept').onclick();
 assert.deepEqual(c.gmlteam_score,[7,3]);assert.equal(c.gmlminutes,4);assert.equal(c.gmlseconds,30);assert.equal(c.gmlquarter,1);
 assert.equal(c.gmlscrimmage,-35);assert.equal(c.gmlyards,20);assert.equal(c.gmldown,2);assert.equal(c.gmlpossession,0);
 assert.equal(qb.gmlpmap.stat_attempts,10);assert.equal(qb.gmlpmap.stat_complete,7);assert.equal(qb.gmlpmap.stat_yards,100);assert.equal(qb.gmlpmap.stat_touchdowns,2);
 assert.equal('stat_rush_yards' in qb.gmlpmap,false);assert.equal('stat_rush_touchdowns' in qb.gmlpmap,false);
 assert.equal(wr.gmlpmap.stat_attempts,4);assert.equal(wr.gmlpmap.stat_complete,3);assert.equal(wr.gmlpmap.stat_yards,80);assert.equal(wr.gmlpmap.stat_touchdowns,1);
 assert.equal(db.gmlpmap.stat_tackles,4);assert.equal(db.gmlpmap.stat_int,0);
 assert.equal(reforms(),1);
 const rec=records.at(-1);assert.equal(rec.data.accepted,true);assert.equal(rec.data.nullifiedScore,true);assert.equal(rec.data.statsRestored,true);assert.match(rec.detail,/Touchdown nullified/);
 const h=api.history(c).at(-1);assert.equal(h.nullifiedScore,true);assert.equal(h.statsRestored,true);assert.equal(h.clockRestored,true);assert.ok(h.statsRestoredCount>=6);
 // Duplicate accept / dead ticks are idempotent: no extra score, reform or record.
 const count=records.length;
 assert.equal(api.resolveLive(c,true),null);assert.equal(api.liveTick(c,()=>0.99),null);assert.equal(reforms(),1);assert.equal(records.length,count);
 assert.deepEqual(c.gmlteam_score,[7,3]);assert.equal(qb.gmlpmap.stat_yards,100);
});

test('clean snaps do not read player stat maps; a flagged snap snapshots them once',()=>{
 let reads=0;
 const player={gmlpmap:{stat_attempts:5,stat_complete:4}};
 const ds={
  ds_map_exists:(m,k)=>{reads++;return Object.prototype.hasOwnProperty.call(m,k);},
  ds_map_find_value:(m,k)=>{reads++;return m[k];},
  ds_map_set:(m,k,v)=>{m[k]=v;},
  ds_map_delete:(m,k)=>{delete m[k];}
 };
 const {api,c,ids}=liveBoot({controller:{gmlsnaps:1},root:{YYASSET_REF:id=>id,GetWithArray:key=>key===0x6c?[player]:[],...ds}});
 assert.equal(api.liveTick(c,()=>0.99),null);
 assert.equal(reads,0); // clean snap: no stat map reads at all
 c.gmlsnaps=2;
 const flag=api.liveTick(c,()=>0);
 assert.ok(flag);assert.equal(flag.id,'offensive-holding');assert.ok(reads>0); // captured only when the flag is thrown
 const after=reads;
 assert.equal(api.liveTick(c,()=>0),null);assert.equal(reads,after); // no second roll or snapshot on the same snap
 assert.ok(ids.get('rbe-live-flag'));
});

test('end-of-run and pass-interference spot enforcement use actual play spots when the whistle blows',()=>{
 const {api}=liveBoot();
 const face=api.enforceLive('face-mask',{spot:-25,down:2,distance:10,possession:0},{endSpot:5});
 assert.equal(face.spot,20);assert.equal(face.yards,45);assert.equal(face.halfDistance,false);assert.equal(face.firstDown,true);
 const behind=api.enforceLive('face-mask',{spot:-25,down:2,distance:10,possession:0},{endSpot:-40});
 assert.equal(behind.spot,-10);assert.equal(behind.yards,15);
 // Live DPI uses the tracked throw target as the foul spot, not just 15 yards.
 const {api:a2,c,ball,ids,reforms}=liveBoot({controller:{gmlsnaps:7}});
 let calls=0;const rng=()=>{calls++;return calls===1?0.99:calls===2?0.025:0.99;};
 c.gmlsnaps=7;
 const event=a2.liveTick(c,rng);
 assert.ok(event);assert.equal(event.id,'defensive-pass-interference');assert.equal(event.spot,-10); // pre-whistle fallback is previous spot + 15
 Object.assign(ball,{gmlstate:3,gmlholder:-4,gmlxthrow:1400,gmlythrow:300}); // target at +5 yard line
 assert.equal(a2.liveTick(c,rng),null);
 Object.assign(ball,{gmlstate:4,gmlholder:-4,gmlxdead:1400,gmlydead:300,gmlis_dead:true});
 const dead=a2.liveTick(c,rng);
 assert.equal(dead.id,'defensive-pass-interference');assert.equal(dead.spot,5);assert.equal(dead.yards,30);assert.equal(dead.down,1);assert.equal(dead.distance,10);
 assert.ok(ids.get('rbe-penalty-decision'));
 ids.get('rbe-penalty-accept').onclick();
 assert.equal(c.gmlscrimmage,5);assert.equal(c.gmldown,1);assert.equal(c.gmlyards,10);assert.equal(reforms(),1);
 assert.equal(a2.history(c).at(-1).spot,5);
});

test('pre-snap and recorded fouls throw a field flag first, then clear the banner when the card appears',()=>{
 const env=liveBoot();
 const timers=[];let next=1;
 env.root.setTimeout=(fn,ms)=>{const id=next++;timers.push({id,fn,ms,cleared:false});return id;};
 env.root.clearTimeout=id=>{const t=timers.find(x=>x.id===id);if(t)t.cleared=true;};
 const run=ms=>{for(const t of timers.slice().sort((a,b)=>a.ms-b.ms)){if(!t.cleared&&t.ms<=ms){t.cleared=true;t.fn();}}};
 env.api.beforeSnap(false,{cont:env.c},()=>0);
 const flag=env.ids.get('rbe-live-flag');assert.ok(flag);assert.ok(flag.children.some(e=>e.className==='ref official'));
 const card=env.ids.get('rbe-live-penalty');assert.ok(card);assert.equal(card.className,'after-flag');
 run(1100);assert.equal(env.ids.get('rbe-live-flag'),undefined);assert.ok(env.ids.get('rbe-live-penalty'));
 run(4200);assert.equal(env.ids.get('rbe-live-penalty'),undefined);
 timers.length=0;next=1;
 const ev=env.api.recordSpecialTeamsFoul('kickoff-out-of-bounds',env.c,{fieldSpot:-15,down:1,distance:10,possession:1});
 assert.ok(ev);assert.ok(env.ids.get('rbe-live-flag'));assert.equal(env.ids.get('rbe-live-penalty')?.className,'after-flag');
 run(1100);assert.equal(env.ids.get('rbe-live-flag'),undefined);assert.ok(env.ids.get('rbe-live-penalty'));
 run(4200);assert.equal(env.ids.get('rbe-live-penalty'),undefined);assert.equal(env.ids.get('rbe-live-flag'),undefined);
});

test('special-teams bridge records a native kickoff out-of-bounds result without double-enforcing it',()=>{
 const {api,c,ids,records,reforms,settings}=liveBoot();
 const before={spot:c.gmlscrimmage,down:c.gmldown,yards:c.gmlyards,score:[...c.gmlteam_score]};
 const event=api.recordSpecialTeamsFoul('kickoff-out-of-bounds',c,{fieldSpot:-15,down:1,distance:10,possession:1,resultText:'Kickoff out of bounds. Receiving team awarded the ball at its own 35.'});
 assert.ok(event);assert.equal(event.id,'kickoff-out-of-bounds');assert.equal(event.specialTeams,true);assert.equal(event.recordedOnly,true);
 assert.equal(c.gmlscrimmage,before.spot);assert.equal(c.gmldown,before.down);assert.equal(c.gmlyards,before.yards);assert.deepEqual(c.gmlteam_score,before.score);
 assert.equal(reforms(),0);
 assert.ok(ids.get('rbe-live-flag'));assert.match(ids.get('rbe-live-flag').children.find(e=>e.className==='call').children[1].textContent,/Kickoff out of bounds · Special teams/);
 assert.equal(records.at(-1).kind,'penalty');assert.equal(records.at(-1).data.specialTeams,true);assert.equal(records.at(-1).data.recordedOnly,true);
 assert.equal(records.at(-1).detail,'Kickoff out of bounds. Receiving team awarded the ball at its own 35.');
 assert.equal(api.history(c).at(-1).id,'kickoff-out-of-bounds');assert.equal(api.history(c).at(-1).specialTeams,true);
 // Unknown, non-special-teams, disabled and CFL calls never record a flag.
 assert.equal(api.recordSpecialTeamsFoul('not-a-foul',c,{}),null);
 assert.equal(api.recordSpecialTeamsFoul('offensive-holding',c,{}),null);
 settings.set({enabled:false});assert.equal(api.recordSpecialTeamsFoul('kickoff-out-of-bounds',c,{}),null);
 settings.set({enabled:true,league:'cfl'});assert.equal(api.recordSpecialTeamsFoul('kickoff-out-of-bounds',c,{}),null);
});

function specialConfig(api,settings,target,extra={}){
 const sliders={};for(const r of api.liveRules())sliders[r.id]=0;
 if(target)sliders[target]=100;
 settings.set({enabled:true,frequency:100,league:'nfl',realisticRules:true,sliders,...extra});
}

test('CPU possession pre-snap snaps enforce once and never start the human play clock',()=>{
 const {api,c,records}=boot({controller:{gmlpossession:1,gmlhuman_team:0}});
 assert.equal(api.beforeSnap(false,{cont:c},()=>0),false);
 assert.equal(c.gmlscrimmage,-30);assert.equal(c.gmlscrimmage,-30);assert.equal(c.gmlyards,15);assert.equal(c.gmldown,2);assert.equal(c.gmlpossession,1);
 assert.equal(records.length,1);assert.equal(records[0].kind,'penalty');assert.equal(api.history(c).at(-1).id,'false-start');
 assert.equal(api.tick(0),null);assert.equal(api.clockStatus(c),null);
 api.beforeSnap(false,{cont:c},()=>0);assert.equal(c.gmlscrimmage,-30);assert.equal(records.length,1);
});

test('CPU possession live fouls auto-accept atomically without a prompt or a second roll',()=>{
 const {api,c,ball,ids,records,reforms}=liveBoot({controller:{gmlpossession:1,gmlhuman_team:0,gmlsnaps:8},ball:{gmlstate:2}});
 c.gmlteam_score=[7,10];
 let calls=0;const rng=()=>{calls++;return 0;};
 const event=api.liveTick(c,rng);
 assert.ok(event);assert.equal(event.id,'offensive-holding');assert.equal(event.side,1);assert.equal(calls,2);
 assert.equal(ids.get('rbe-penalty-decision'),undefined);
 // Simulate the native CPU play result before the dead-ball tick.
 c.gmlteam_score=[7,16];c.gmlminutes=3;c.gmlseconds=10;ball.gmlstate=4;
 const callsBefore=calls;
 const resolved=api.liveTick(c,rng);
 assert.ok(resolved);assert.equal(calls,callsBefore); // no second roll for the same snap
 assert.equal(reforms(),1);assert.equal(c.gmlscrimmage,-35);assert.equal(c.gmlyards,20);assert.equal(c.gmldown,2);assert.equal(c.gmlpossession,1);
 assert.deepEqual(c.gmlteam_score,[7,10]);assert.equal(c.gmlminutes,4);assert.equal(c.gmlseconds,30);
 assert.equal(ids.get('rbe-penalty-decision'),undefined);assert.equal(api.livePending(c),false);
 const rec=records.at(-1);assert.equal(rec.kind,'penalty');assert.equal(rec.data.accepted,true);assert.equal(rec.data.automatic,true);assert.equal(rec.data.nullifiedScore,true);
 const count=records.length;
 assert.equal(api.liveTick(c,rng),null);assert.equal(api.resolveLive(c,true),null);
 assert.equal(calls,callsBefore);assert.equal(reforms(),1);assert.equal(records.length,count);
});

test('live punt special-teams draw enforces roughing the kicker once and cleans up the punt before setup',()=>{
 const {api,c,settings,records,reforms,ids}=liveBoot({controller:{gmlpossession:0,gmlhuman_team:0,gmldown:4,gmlscrimmage:-25,gmlsnaps:12}});
 specialConfig(api,settings,'roughing-the-kicker');
 const pv={spot:-25,down:4,distance:10,possession:0};
 c.rbLivePunt={started:101};c.gmldown=99;
 let calls=0,cleaned=0;const rng=()=>{calls++;return 0;};
 const res=api.resolveSpecialTeams(c,{kind:'punt',previous:pv,key:'punt:101',random:rng,beforeApply(cont,event){
  cleaned++;assert.equal(event.id,'roughing-the-kicker');assert.equal(cont.rbLivePunt.started,101);cont.rbLivePunt=null;cont.gmlkicking=0;
 }});
 assert.equal(res.handled,true);assert.equal(res.rolled,true);assert.equal(res.event.id,'roughing-the-kicker');assert.equal(res.event.specialTeams,true);
 assert.equal(calls,2);assert.equal(cleaned,1);
 assert.equal(c.gmlscrimmage,-10);assert.equal(c.gmldown,1);assert.equal(c.gmlyards,10);assert.equal(c.gmlpossession,0);assert.equal(c.rbLivePunt,null);assert.equal(c.gmlkicking,0);
 assert.equal(reforms(),1);assert.equal(ids.get('rbe-penalty-decision'),undefined);
 const rec=records.at(-1);assert.equal(rec.kind,'penalty');assert.equal(rec.data.specialTeams,true);assert.equal(rec.data.accepted,true);assert.equal(rec.data.automatic,true);
 const h=api.history(c).at(-1);assert.equal(h.id,'roughing-the-kicker');assert.equal(h.specialTeams,true);assert.equal(h.accepted,true);
 // Same play key cannot roll again or enforce twice.
 const count=records.length,beforeCalls=calls;
 const dup=api.resolveSpecialTeams(c,{kind:'punt',previous:pv,key:'punt:101',random:rng});
 assert.equal(dup.handled,false);assert.equal(dup.duplicate,true);assert.equal(calls,beforeCalls);assert.equal(reforms(),1);assert.equal(records.length,count);
});

test('punt and field-goal rule filters keep each phase to its own special-teams fouls',()=>{
 const {api,c,settings}=liveBoot({controller:{gmlpossession:0,gmlhuman_team:0,gmldown:4,gmlscrimmage:-25,gmlsnaps:12}});
 const pv={spot:-25,down:4,distance:10,possession:0};
 specialConfig(api,settings,'kickoff-out-of-bounds');
 let result=api.resolveSpecialTeams(c,{kind:'punt',previous:pv,key:'punt:filter-oob',random:()=>0});
 assert.equal(result.handled,false);assert.equal(result.event,null);
 specialConfig(api,settings,'fair-catch-interference');
 result=api.resolveSpecialTeams(c,{kind:'kick-return',previous:{spot:-20,down:1,distance:10,possession:1},key:'return:filter-fc',random:()=>0});
 assert.equal(result.handled,false);assert.equal(result.event,null);
 specialConfig(api,settings,'holding-st');
 result=api.resolveSpecialTeams(c,{kind:'punt',previous:pv,key:'punt:filter-hold',random:()=>0});
 assert.equal(result.handled,true);assert.equal(result.event.id,'holding-st');
 assert.equal(c.gmlscrimmage,-35);assert.equal(c.gmldown,4);assert.equal(c.gmlyards,20);assert.equal(c.gmlpossession,0);
});

test('live field-goal special-teams draw enforces without awarding points or double rolling',()=>{
 const {api,c,settings,records,reforms,ids}=liveBoot({controller:{gmlpossession:0,gmlhuman_team:0,gmldown:4,gmlscrimmage:-25,gmlyards:5,gmlsnaps:3,gmlkicking:1},ball:{gmlstate:2}});
 specialConfig(api,settings,'roughing-the-kicker');
 const pv={spot:-25,down:4,distance:5,possession:0};
 const scoreBefore=[...c.gmlteam_score],clockBefore=[c.gmlminutes,c.gmlseconds];
 let calls=0;const rng=()=>{calls++;return 0;};
 // A live kick must not be rolled by liveTick; only the special-teams resolver rolls it.
 assert.equal(api.liveTick(c,rng),null);assert.equal(calls,0);
 let cleaned=0;
 const res=api.resolveSpecialTeams(c,{kind:'field-goal',previous:pv,key:'fg:1',random:rng,beforeApply(cont){cleaned++;cont.gmlkicking=0;}});
 assert.equal(res.handled,true);assert.equal(res.event.id,'roughing-the-kicker');assert.equal(calls,2);assert.equal(cleaned,1);
 assert.equal(c.gmlscrimmage,-10);assert.equal(c.gmldown,1);assert.equal(c.gmlyards,10);assert.equal(c.gmlpossession,0);assert.equal(c.gmlkicking,0);
 assert.deepEqual(c.gmlteam_score,scoreBefore);assert.deepEqual([c.gmlminutes,c.gmlseconds],clockBefore);
 assert.equal(reforms(),1);assert.equal(ids.get('rbe-penalty-decision'),undefined);
 const rec=records.at(-1);assert.equal(rec.data.specialTeams,true);assert.equal(rec.data.accepted,true);assert.equal(rec.data.automatic,true);
 assert.equal(api.history(c).at(-1).id,'roughing-the-kicker');
});

test('running into the kicker on a field goal enforces five yards without an automatic first down',()=>{
 const {api,c,settings,records,reforms}=liveBoot({controller:{gmlpossession:1,gmlhuman_team:0,gmldown:4,gmlscrimmage:-25,gmlyards:10,gmlsnaps:4,gmlkicking:1}});
 specialConfig(api,settings,'running-into-kicker');
 const res=api.resolveSpecialTeams(c,{kind:'field-goal',previous:{spot:-25,down:4,distance:10,possession:1},key:'fg:running',random:()=>0,beforeApply(cont){cont.gmlkicking=0;}});
 assert.equal(res.handled,true);assert.equal(res.event.id,'running-into-kicker');assert.equal(res.event.automaticFirstDown,false);assert.equal(res.event.firstDown,false);
 assert.equal(c.gmlscrimmage,-20);assert.equal(c.gmldown,4);assert.equal(c.gmlyards,5);assert.equal(c.gmlpossession,1);
 assert.equal(reforms(),1);assert.equal(records.at(-1).data.accepted,true);assert.equal(api.history(c).at(-1).id,'running-into-kicker');
});

test('leaping on a field goal enforces fifteen yards and an automatic first down',()=>{
 const {api,c,settings,reforms}=liveBoot({controller:{gmlpossession:0,gmlhuman_team:0,gmldown:4,gmlscrimmage:-25,gmlyards:5,gmlsnaps:5,gmlkicking:1},ball:{gmlstate:2}});
 specialConfig(api,settings,'leaping');
 const res=api.resolveSpecialTeams(c,{kind:'field-goal',previous:{spot:-25,down:4,distance:5,possession:0},key:'fg:leaping',random:()=>0,beforeApply(cont){cont.gmlkicking=0;}});
 assert.equal(res.handled,true);assert.equal(res.event.id,'leaping');assert.equal(res.event.specialTeams,true);
 assert.equal(res.event.yards,15);assert.equal(res.event.firstDown,true);assert.equal(res.event.automaticFirstDown,true);
 assert.equal(c.gmlscrimmage,-10);assert.equal(c.gmlyards,10);assert.equal(c.gmldown,1);assert.equal(c.gmlpossession,0);assert.equal(reforms(),1);
 assert.equal(api.history(c).at(-1).id,'leaping');
});

test('kick-return special-teams draw enforces holding from the return spot once',()=>{
 const {api,c,settings,records,reforms,ids}=liveBoot({controller:{gmlpossession:1,gmlhuman_team:0,gmldown:1,gmlscrimmage:-20,gmlyards:10,gmlsnaps:15,gmlkicking:0}});
 specialConfig(api,settings,'holding-st');
 const pv={spot:-20,down:1,distance:10,possession:1};
 let calls=0,cleaned=0;const rng=()=>{calls++;return 0;};
 const res=api.resolveSpecialTeams(c,{kind:'kick-return',previous:pv,key:'return:1',random:rng,beforeApply(cont){cleaned++;cont.gmlkicking=0;}});
 assert.equal(res.handled,true);assert.equal(res.event.id,'holding-st');assert.equal(res.event.specialTeams,true);assert.equal(calls,2);assert.equal(cleaned,1);
 assert.equal(c.gmlscrimmage,-30);assert.equal(c.gmldown,1);assert.equal(c.gmlyards,20);assert.equal(c.gmlpossession,1);assert.equal(c.gmlkicking,0);
 assert.equal(reforms(),1);assert.equal(ids.get('rbe-penalty-decision'),undefined);
 const rec=records.at(-1);assert.equal(rec.data.specialTeams,true);assert.equal(rec.data.accepted,true);assert.equal(rec.data.automatic,true);
 assert.equal(api.history(c).at(-1).id,'holding-st');
 const before=records.length,callsBefore=calls;
 const dup=api.resolveSpecialTeams(c,{kind:'kick-return',previous:pv,key:'return:1',random:rng});
 assert.equal(dup.duplicate,true);assert.equal(calls,callsBefore);assert.equal(reforms(),1);assert.equal(records.length,before);
});

test('special-teams resolver is skipped online, disabled, in practice and for CFL without rolling',()=>{
 for(const opts of [{online:true},{controller:{rbExpansionSandbox:true}},{root:{global:{gmlgamepractice:4}}},{controller:{rbCFL:true}}]){
  const {api,c,settings}=liveBoot(opts);specialConfig(api,settings,'roughing-the-kicker');
  let calls=0;const res=api.resolveSpecialTeams(c,{kind:'field-goal',previous:{spot:-25,down:4,distance:5,possession:0},key:'skip:'+Math.random(),random:()=>{calls++;return 0;}});
  assert.equal(res.handled,false);assert.equal(calls,0);assert.equal(c.gmlscrimmage,-25);
 }
 const {api,c,reforms,settings}=liveBoot();settings.set({enabled:false});let calls=0;
 const res=api.resolveSpecialTeams(c,{kind:'punt',previous:{spot:-25,down:4,distance:10,possession:0},key:'disabled',random:()=>{calls++;return 0;}});
 assert.equal(res.handled,false);assert.equal(calls,0);assert.equal(reforms(),0);
});

test('kickoff out-of-bounds bridge still records without engine enforcement or double roll',()=>{
 const {api,c,settings,records,reforms,ids}=liveBoot({controller:{gmlpossession:0,gmlhuman_team:0,gmldown:99,gmlkicking:3,gmlscrimmage:-15},ball:{gmlstate:8}});
 specialConfig(api,settings,'kickoff-out-of-bounds');
 const before={spot:c.gmlscrimmage,down:c.gmldown,yards:c.gmlyards,score:[...c.gmlteam_score]};
 let calls=0;const rng=()=>{calls++;return 0;};
 const engine=api.resolveSpecialTeams(c,{kind:'kick-return',previous:{spot:-15,down:1,distance:10,possession:0},key:'kickoff:oob-bridge',random:rng});
 assert.equal(engine.handled,false);assert.equal(engine.event,null);assert.equal(calls,2); // rolled once, no eligible rule
 assert.equal(c.gmlscrimmage,before.spot);assert.equal(c.gmldown,before.down);assert.equal(c.gmlyards,before.yards);assert.equal(reforms(),0);assert.equal(records.length,0);
 const bridge=api.recordSpecialTeamsFoul('kickoff-out-of-bounds',c,{fieldSpot:-15,down:1,distance:10,possession:1,resultText:'Kickoff out of bounds. Receiving team awarded the ball at its own 35.'});
 assert.ok(bridge);assert.equal(bridge.recordedOnly,true);assert.equal(records.length,1);assert.equal(records[0].data.specialTeams,true);assert.equal(records[0].data.recordedOnly,true);
 assert.equal(api.history(c).at(-1).id,'kickoff-out-of-bounds');assert.equal(reforms(),0);assert.ok(ids.get('rbe-live-flag'));
 assert.equal(c.gmlscrimmage,before.spot);assert.equal(c.gmldown,before.down);assert.equal(c.gmlyards,before.yards);
});

test('goal-line and touchdown-spot kick returns normalize distance and can enforce',()=>{
 const {api,c,settings,reforms}=liveBoot({controller:{gmlpossession:1,gmlhuman_team:0,gmlscrimmage:45,gmldown:1,gmlyards:5,gmlsnaps:16,gmlkicking:0}});
 specialConfig(api,settings,'holding-st');
 let res=api.resolveSpecialTeams(c,{kind:'kick-return',previous:{spot:45,down:1,distance:10,possession:1},key:'return-goal-45',random:()=>0,beforeApply(cont){cont.gmlkicking=0;}});
 assert.equal(res.handled,true);assert.equal(res.event.id,'holding-st');
 assert.equal(c.gmlscrimmage,35);assert.equal(c.gmlyards,15);assert.equal(c.gmldown,1);assert.equal(c.gmlpossession,1);assert.equal(reforms(),1);
 const b=liveBoot({controller:{gmlpossession:1,gmlhuman_team:0,gmlscrimmage:49,gmldown:1,gmlyards:1,gmlsnaps:17,gmlkicking:0}});
 specialConfig(b.api,b.settings,'holding-st');
 res=b.api.resolveSpecialTeams(b.c,{kind:'kick-return',previous:{spot:49,down:1,distance:10,possession:1},key:'return-td-49',random:()=>0});
 assert.equal(res.handled,true);assert.equal(res.event.id,'holding-st');
 assert.equal(b.c.gmlscrimmage,39);assert.equal(b.c.gmlyards,11);assert.equal(b.c.gmldown,1);assert.equal(b.c.gmlpossession,1);assert.equal(b.reforms(),1);
});

test('special-teams accepted penalty restores player stats credited during the kick',()=>{
 const player={gmlpmap:{stat_return_attempts:0,stat_return_yards:0,stat_return_longest:0,stat_tackles:2}};
 const ds={ds_map_exists:(m,k)=>Object.prototype.hasOwnProperty.call(m,k),ds_map_find_value:(m,k)=>m[k],
  ds_map_set:(m,k,v)=>{m[k]=v;},ds_map_delete:(m,k)=>{delete m[k];}};
 const {api,c,settings,ball,reforms}=liveBoot({controller:{gmlpossession:0,gmlhuman_team:0,gmldown:4,gmlscrimmage:-25,gmlyards:10,gmlsnaps:22,gmlkicking:0},
  root:{YYASSET_REF:id=>id,GetWithArray:key=>key===0x6c?[player]:[],...ds}});
 specialConfig(api,settings,'roughing-the-kicker');
 const tx={started:555,kickingTeam:0,receivingTeam:1,spot:-25};
 c.rbLivePunt=tx;c.gmldown=99;ball.gmlstate=3;
 assert.equal(api.liveTick(c,()=>0.99),null); // observes the kick start and snapshots stats; no penalty roll
 player.gmlpmap.stat_return_attempts=1;player.gmlpmap.stat_return_yards=20;player.gmlpmap.stat_return_longest=20;player.gmlpmap.stat_tackles=3;
 const res=api.resolveSpecialTeams(c,{kind:'punt',previous:{spot:-25,down:4,distance:10,possession:0},key:'punt:555:0:-25',random:()=>0,beforeApply(cont){cont.rbLivePunt=null;}});
 assert.equal(res.handled,true);assert.equal(res.event.id,'roughing-the-kicker');
 assert.equal(player.gmlpmap.stat_return_attempts,0);assert.equal(player.gmlpmap.stat_return_yards,0);assert.equal(player.gmlpmap.stat_return_longest,0);assert.equal(player.gmlpmap.stat_tackles,2);
 assert.equal(res.record.statsRestored,true);assert.equal(reforms(),1);
});

test('special-teams resolver checks support before rolling or native cleanup',()=>{
 const {api,c,settings}=liveBoot({controller:{gmlpossession:0,gmlhuman_team:0,gmldown:4,gmlscrimmage:-25,gmlsnaps:23,gmlkicking:1,rbCpuTwoPointLive:true}});
 specialConfig(api,settings,'roughing-the-kicker');
 let calls=0,cleaned=0;
 let res=api.resolveSpecialTeams(c,{kind:'field-goal',previous:{spot:-25,down:4,distance:5,possession:0},key:'cpu-two-point',random:()=>{calls++;return 0;},beforeApply(){cleaned++;}});
 assert.equal(res.handled,false);assert.equal(res.rolled,false);assert.equal(calls,0);assert.equal(cleaned,0);assert.equal(c.gmlscrimmage,-25);
 const b=liveBoot({controller:{gmlpossession:0,gmlhuman_team:0,gmldown:4,gmlscrimmage:-25,gmlsnaps:24,gmlkicking:1}});
 specialConfig(b.api,b.settings,'roughing-the-kicker');delete b.root.gml_Script_s_set_up_play;
 res=b.api.resolveSpecialTeams(b.c,{kind:'field-goal',previous:{spot:-25,down:4,distance:5,possession:0},key:'no-setup',random:()=>{calls++;return 0;},beforeApply(){cleaned++;}});
 assert.equal(res.handled,false);assert.equal(res.rolled,false);assert.equal(calls,0);assert.equal(cleaned,0);assert.equal(b.c.gmlscrimmage,-25);
});

test('CPU live reform failure clears pending state so the next snap can roll once',()=>{
 const {api,c,root,ball,ids,records}=liveBoot({controller:{gmlpossession:1,gmlhuman_team:0,gmlsnaps:30},ball:{gmlstate:2}});
 let calls=0;const rng=()=>{calls++;return 0;};
 let event=api.liveTick(c,rng);assert.ok(event);assert.equal(calls,2);
 const setup=root.gml_Script_s_set_up_play;root.gml_Script_s_set_up_play=()=>{throw new Error('setup failed');};
 ball.gmlstate=4;
 assert.ok(api.liveTick(c,rng)); // automatic attempt fails: no prompt, state cleared
 assert.equal(api.livePending(c),false);assert.equal(ids.get('rbe-penalty-decision'),undefined);assert.equal(records.length,0);
 root.gml_Script_s_set_up_play=setup;
 c.gmlsnaps=31;c.gmlscrimmage=-30;c.gmldown=2;c.gmlyards=10;c.gmlteam_score=[7,3];c.gmlminutes=4;c.gmlseconds=30;ball.gmlstate=2;
 const next=api.liveTick(c,rng);assert.ok(next);assert.equal(next.id,'offensive-holding');assert.equal(calls,4);assert.equal(api.livePending(c),true);
});

test('special teams can draw common personal fouls on returns',()=>{
 const {api,c,settings}=liveBoot({controller:{gmlpossession:1,gmlhuman_team:0,gmlscrimmage:-20,gmldown:1,gmlyards:10,gmlsnaps:40,gmlkicking:0}});
 specialConfig(api,settings,'face-mask');
 const res=api.resolveSpecialTeams(c,{kind:'kick-return',previous:{spot:-20,down:1,distance:10,possession:1},key:'return-facemask',random:()=>0});
 assert.equal(res.handled,true);assert.equal(res.event.id,'face-mask');assert.equal(res.event.specialTeams,true);
 assert.equal(c.gmlscrimmage,-5);assert.equal(c.gmldown,1);assert.equal(c.gmlyards,10);assert.equal(c.gmlpossession,1);
});

test('live special-teams patch markers and kickoff OOB bridge are present in the built game',{skip:!process.env.RBU_GAME_DIR},()=>{
 const dir=process.env.RBU_GAME_DIR+'/js/';
 const core=readFileSync(dir+'p797e7dd6b3258113143cb5c05b855c3a5586fbffad568d4c4b0789d99ab3fc98.js','utf8');
 const punt=readFileSync(dir+'p5db43cb599862baefc23c14f5ba7bc8545bb50c9791e17f59071330acc49a23e.js','utf8');
 const kick=readFileSync(dir+'p506fdb843a6599f0ac55b881f155bf25102065ab0ea61919fb99367b165fc48f.js','utf8');
 assert.equal((core.match(/RBU special teams: atomic/g)||[]).length,3);
 assert.equal((punt.match(/RBU special teams: atomic/g)||[]).length,1);
 assert.match(core,/kind:'field-goal'/);assert.match(core,/kind:'kick-return'/);
 assert.match(core,/distance:Math\.min\(10,Math\.max\(1,50-rbKickSpot\)\)/);
 assert.match(core,/distance:Math\.min\(10,Math\.max\(1,50-rbKrtSpot\)\)/);
 assert.match(core,/rbKickBallState !== 8 && rbKickBallState !== 20/);
 assert.match(punt,/kind:'punt'/);assert.match(punt,/rbFairCatch && !tx.rbFairCatchDone/);
 assert.match(kick,/recordSpecialTeamsFoul\('kickoff-out-of-bounds'/);
});
