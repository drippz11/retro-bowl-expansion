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
test('real modifier registration, no arbitrary formation flag, pre-snap flags need real movement',()=>{
 const {api,c,records,hooks}=boot();
 assert.equal(api.status(),'pre-snap-connected');
 assert.equal(hooks.size,1);assert.equal(api.install(),true);assert.equal(hooks.size,1);
 // Setting up a formation alone cannot draw a random flag.
 assert.equal(api.beforeSnap(false,{cont:c},()=>0),false);
 assert.equal(c.gmlscrimmage,-25);assert.equal(c.gmlyards,10);assert.equal(c.gmldown,2);assert.equal(records.length,0);
 assert.equal(c.gmlminutes,4);assert.equal(c.gmlseconds,30);assert.deepEqual(c.gmlteam_score,[7,3]);
 // A real false start (lineman moving forward) is detected from formation state.
 const env=eventBoot({ball:{gmlstate:0}});
 assert.equal(settlePreSnap(env),null);
 env.ol[0].x+=14;
 const ev=env.api.liveTick(env.c,()=>0,900);
 assert.ok(ev);assert.equal(ev.id,'false-start');
 assert.equal(env.c.gmlscrimmage,-30);assert.equal(env.c.gmlyards,15);assert.equal(env.c.gmldown,2);
 assert.equal(env.c.gmlminutes,4);assert.equal(env.c.gmlseconds,30);assert.deepEqual(env.c.gmlteam_score,[7,3]);
 assert.equal(env.records.length,1);assert.equal(env.records[0].kind,'penalty');assert.equal(env.api.history(env.c).length,1);
 // Cooldown prevents re-flagging the same stopped formation.
 assert.equal(env.api.liveTick(env.c,()=>0,1000),null);assert.equal(env.records.length,1);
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
 api.beforeSnap(false,{cont:c},()=>0);assert.equal(c.gmlscrimmage,-25);
 settings.set({realisticRules:false});assert.equal(settings.get().realisticRules,false);
 assert.equal(api.chance('false-start',settings.get(),{risk:10}),0);
 assert.equal(api.chance('offensive-holding',settings.get(),{risk:10}),0);
 assert.equal(api.selectLive({spot:-25,down:2,distance:10,possession:0},settings.get(),{},()=>0),null);
 c.gmlseconds=20;api.beforeSnap(false,{cont:c},()=>0);assert.equal(c.gmlscrimmage,-25);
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
 const env=eventBoot({ball:{gmlstate:0}});
 settlePreSnap(env);
 env.ol[0].x+=14;
 const ev=env.api.liveTick(env.c,()=>0,900);
 assert.ok(ev);assert.equal(ev.id,'false-start');
 const notice=env.ids.get('rbe-live-penalty');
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
test('delay of game reform near the goal line never flags a legal defensive back aligned 12px off the line',()=>{
 let clock=0,reforms=0;
 const env=eventBoot({ball:{gmlstate:0},controller:{gmlpossession:0,gmlhuman_team:0,gmldown:2,gmlyards:10,gmlscrimmage:-25,gmlsnaps:1,gmlkicking:0},root:{performance:{now:()=>clock}}});
 const {root,c,api,db,dl}=env;
 let placedLineX=800;
 root.gml_Script_s_set_up_play=(cont,other,force)=>{
  assert.equal(cont,c);assert.equal(force,true);reforms++;
  const lineX=1300+Number(c.gmlscrimmage)*20,delta=lineX-placedLineX;placedLineX=lineX;
  for(const p of env.off.concat(env.def))p.x+=delta;
  for(const d of dl)d.x=lineX+20;db.x=lineX+12;
  api.beforeSnap(false,{cont,other,force},()=>0);
 };
 const step=ms=>{clock+=ms;return api.tick(clock);};
 api.beforeSnap(false,{cont:c,other:c},()=>0);assert.equal(step(0),25);
 for(let i=0;i<24;i++)step(1000);
 assert.equal(api.history(c).length,0);
 step(1000);
 assert.equal(reforms,1);assert.equal(c.gmlscrimmage,-30);
 assert.equal(Math.round(db.x-(1300+c.gmlscrimmage*20)),12);
 for(let i=0;i<44;i++)step(100);
 const flags=api.history(c);
 assert.equal(flags.length,1);assert.equal(flags[0].id,'delay-of-game');
 assert.equal(api.clockStatus(c),23);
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
 // Compact signal can be hidden independently on a real pre-snap foul.
 const env=eventBoot({ball:{gmlstate:0}});env.settings.set({refereeCloseup:false});
 settlePreSnap(env);env.ol[0].x+=14;
 const ev=env.api.liveTick(env.c,()=>0,900);assert.ok(ev);assert.equal(ev.id,'false-start');
 const notice2=env.ids.get('rbe-live-penalty');assert.ok(notice2);
 assert.ok(!notice2.children.some(e=>e.className==='ref-signal'));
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
 const roster=makeRoster();
 function element(tag){
  const e={tag,children:[],style:{},className:'',id:'',appendChild(child){this.children.push(child);if(child.id)ids.set(child.id,child);},setAttribute(){},remove(){if(this.id)ids.delete(this.id);}};
  if(tag==='canvas')e.getContext=()=>({fillStyle:'',fillRect(){}});
  return e;
 }
 const document={head:element('head'),body:element('body'),createElement:element,createTextNode:text=>({textContent:text}),getElementById:id=>ids.get(id)};
 const {root,c,api,settings,records}=boot({...options,controller:{gmlsnaps:1,gmlkicking:0,gmlrunning_play:false,...options.controller},
  root:{document,setTimeout:()=>1,clearTimeout:()=>{},RBDefense:{ball:()=>ball},YYASSET_REF:id=>id,
   GetWithArray:key=>key===0x6c?roster.off:key===0x6d?roster.def:[],...options.root}});
 root.gml_Script_s_set_up_play=(cont,other,force)=>{assert.equal(cont,c);assert.equal(force,true);reforms++;};
 return {root,c,api,settings,ball,ids,records,reforms:()=>reforms,...roster};
}
const pre={spot:-25,down:2,distance:10,possession:0};
// Real-geometry roster for event-driven live/pre-snap tests. The line of
// scrimmage is at world x 800 (spot -25, drive right). Seven offensive players
// are on the line, all defenders are legally onside, and the target receiver is
// closely covered by CB1 while the pass is in the air.
function makeRoster(){
 const mk=(id,pos,x,y,off,extra={})=>({id,gmlposition:pos,gmlpmap:{},x,y,gmloffense:off,...extra});
 const qb=mk(1,1,790,300,true),rb=mk(2,2,740,300,true),wr=mk(3,4,1100,200,true),wr2=mk(4,4,796,120,true),te=mk(5,3,795,440,true),wr3=mk(20,4,760,480,true);
 const ol=[mk(6,5,790,250,true),mk(7,5,790,270,true),mk(8,5,790,290,true),mk(9,5,790,330,true),mk(10,5,790,350,true)];
 const dl=[mk(11,6,830,240,false),mk(12,6,830,270,false),mk(13,6,830,330,false),mk(14,6,830,360,false)];
 const db=mk(16,8,1088,200,false);
 const def=dl.concat([mk(15,7,880,250,false),mk(17,8,1088,120,false),db,mk(18,9,1200,300,false),mk(19,7,880,350,false)]);
 for(const d of def)d.gmloffense=0;
 const off=[qb,rb,wr,wr2,te,wr3,...ol];
 return {off,def,qb,rb,wr,wr2,te,wr3,ol,dl,db};
}
function eventBoot(opts={}){
 const roster=makeRoster(),ball={gmlstate:5,gmlholder:roster.qb.id,...opts.ball};
 const oldRoot=opts.root||{};
 const env=liveBoot({...opts,ball,root:{...oldRoot,YYASSET_REF:id=>id,GetWithArray:key=>key===0x6c?roster.off:key===0x6d?roster.def:[],...oldRoot}});
 return Object.assign(env,roster,{ball:env.ball});
}
function only(api,settings,ids,extra={}){
 const sliders={};for(const r of api.liveRules())sliders[r.id]=0;
 for(const id of ids)sliders[id]=100;
 settings.set({enabled:true,frequency:100,league:'nfl',realisticRules:true,sliders,...extra});
}
// Evidence helpers for the realistic, event-gated penalty engine.
function holdingContact(env){
 // Defender has beaten the blocker and is closer to the QB; the blocker is
 // still engaged from behind. A normal block in front is not holding.
 env.ol[0].x=830;env.ol[0].y=300;
 env.dl[0].x=816;env.dl[0].y=300;
}
function coverageContact(env,beyond,step){
 // Active tight coverage where the defender closes on the receiver.
 env.wr.y=200;env.db.y=200;
 if(step===0){env.wr.x=beyond?1100:870;env.db.x=beyond?1088:862;}
 else{env.wr.x=(beyond?1100:870)+2;env.db.x=(beyond?1088:862)+4;}
}
function returnEvidence(env){
 // On a return, the defender has beaten a blocker and is chasing the returner.
 env.ol[0].x=790;env.ol[0].y=300;env.dl[0].x=780;env.dl[0].y=300;
 Object.assign(env.ball,{gmlstate:4,x:740,y:300,gmlxdead:740,gmlydead:300,gmlholder:env.rb.id});
}
function withIntelligent(env){
 // Load the real risk library into this test root so default rates match production.
 vm.runInNewContext(readFileSync(new URL('./expansion-intelligent-penalties.js',import.meta.url),'utf8'),{window:env.root});
 return env;
}
function withReplay(env){
 // Load the real review engine so own-team reviewable flags offer the challenge prompt.
 vm.runInNewContext(readFileSync(new URL('./expansion-replay-review.js',import.meta.url),'utf8'),{window:env.root});
 return env;
}
function primeKickerContact(env){
 // Let liveTick observe the kick and a defender within a yard of the kicker.
 env.qb.x=790;env.qb.y=300;env.dl[0].x=800;env.dl[0].y=300;
 Object.assign(env.ball,{gmlstate:3,gmlholder:-4,x:790,y:300,gmlxthrow:790,gmlythrow:300});
 env.api.liveTick(env.c,()=>0.99,0);
 env.api.liveTick(env.c,()=>0.99,100);
}
function setFlight(ball,over={}){
 Object.assign(ball,{gmlstate:3,gmlholder:-4,gmlxthrow:790,gmlythrow:300,gmlvelocity:25,gmldirec:-18,gmlheight:10,x:980,y:239,...over});
}
// Let a pre-snap formation settle (native formations animate into place after
// a play) and return the first static-alignment check tick.
function settlePreSnap(env,start=0){
 const t=at=>env.api.liveTick(env.c,()=>0,at);
 t(start);t(start+500);t(start+520);t(start+840);
 return t(start+850);
}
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
test('live-ball flags require a real event, frequency gates them and an event is never rolled twice',()=>{
 const {api}=liveBoot();
 assert.equal(api.selectLive(pre,{enabled:false,frequency:100},{},()=>0),null);
 assert.equal(api.selectLive(pre,{enabled:true,frequency:0},{},()=>0),null);
 assert.ok(api.selectLive(pre,{enabled:100,frequency:100},{},()=>0));
 // A clean dropback with no contact cannot draw a flag, even with draw 0.
 const env=eventBoot();only(env.api,env.settings,['offensive-holding']);
 assert.equal(env.api.liveTick(env.c,()=>0,0),null);
 assert.equal(env.api.liveTick(env.c,()=>0,200),null);
 assert.equal(env.api.liveTick(env.c,()=>0,400),null);
 // With real blocker-defender contact but frequency 0, nothing is called.
 const muted=eventBoot();only(muted.api,muted.settings,['offensive-holding']);
 muted.settings.set({frequency:0});
 holdingContact(muted);
 assert.equal(muted.api.liveTick(muted.c,()=>0,0),null);
 assert.equal(muted.api.liveTick(muted.c,()=>0,200),null);
 // Real sustained contact + enabled rule triggers once, then the pending foul
 // is not rolled again on later ticks of the same snap.
 const hit=eventBoot();only(hit.api,hit.settings,['offensive-holding']);
 holdingContact(hit);
 assert.equal(hit.api.liveTick(hit.c,()=>0,0),null);
 const first=hit.api.liveTick(hit.c,()=>0,200);assert.ok(first);assert.equal(first.id,'offensive-holding');
 assert.equal(hit.api.liveTick(hit.c,()=>0,300),null);
 // A missed weighted draw on real contact is not re-rolled for that snap.
 const miss=eventBoot();only(miss.api,miss.settings,['offensive-holding']);
 holdingContact(miss);
 assert.equal(miss.api.liveTick(miss.c,()=>0.999,0),null);
 assert.equal(miss.api.liveTick(miss.c,()=>0.999,200),null);
 assert.equal(miss.api.liveTick(miss.c,()=>0,400),null);
 // A normal block with the defender still in front of the blocker is not holding.
 const clean=eventBoot();only(clean.api,clean.settings,['offensive-holding']);
 clean.dl[0].x=804;clean.dl[0].y=clean.ol[0].y;
 for(const at of [0,200,400])assert.equal(clean.api.liveTick(clean.c,()=>0,at),null);
});

test('holding by the human offense is enforced by the CPU at the whistle',()=>{
 const env=eventBoot();const {api,c,ball,ids,records,reforms}=env;
 only(api,env.settings,['offensive-holding']);
 holdingContact(env);
 assert.equal(api.liveTick(c,()=>0,0),null); // first contact sample
 const event=api.liveTick(c,()=>0,200);
 assert.ok(event);assert.equal(event.id,'offensive-holding');
 const flag=ids.get('rbe-live-flag');assert.ok(flag);
 assert.ok(flag.children.some(e=>e.className==='flag'&&e.style.left&&e.style.top));
 const ref=flag.children.find(e=>e.className==='ref official');assert.ok(ref);
 assert.match(ref.innerHTML,/throw-arm/);assert.ok(ref.style.left&&ref.style.width);
 assert.match(flag.children.find(e=>e.className==='call').children[1].textContent,/Offensive holding/);
 assert.equal(ids.get('rbe-penalty-decision'),undefined);
 ball.gmlstate=4; // play ends at the whistle
 assert.equal(api.liveTick(c,()=>0.99,300).id,event.id);
 assert.equal(ids.get('rbe-penalty-decision'),undefined);
 assert.equal(ids.get('rbe-penalty-decline'),undefined);
 assert.equal(records.at(-1).data.automatic,true);
 assert.equal(c.gmlscrimmage,-35);assert.equal(c.gmlyards,20);assert.equal(c.gmldown,2);
 assert.equal(reforms(),1);assert.equal(ids.get('rbe-penalty-decision'),undefined);
 assert.equal(records.at(-1).kind,'penalty');assert.equal(records.at(-1).data.accepted,true);
 assert.equal(api.history(c).length,1);assert.equal(api.livePending(c),false);
});

test('defensive live foul accept awards an automatic first down and decline keeps the play',()=>{
 const env=eventBoot();only(env.api,env.settings,['illegal-contact']);
 coverageContact(env,true,0);
 assert.equal(env.api.liveTick(env.c,()=>0,0),null); // first contact sample with QB holding
 coverageContact(env,true,200);
 const event=env.api.liveTick(env.c,()=>0,200);
 assert.ok(event);assert.equal(event.id,'illegal-contact');assert.equal(event.offensive,false);
 assert.equal(event.automaticFirstDown,true);assert.equal(event.firstDown,true);assert.equal(event.down,1);
 env.ball.gmlstate=4;
 assert.equal(env.api.liveTick(env.c,()=>0.99,300).id,'illegal-contact');
 env.ids.get('rbe-penalty-accept').onclick();
 assert.equal(env.c.gmlscrimmage,-20);assert.equal(env.c.gmldown,1);assert.equal(env.c.gmlyards,10);
 assert.equal(env.reforms(),1);
 // Decline on a fresh snap keeps the play result untouched.
 const off=eventBoot();only(off.api,off.settings,['illegal-contact']);
 coverageContact(off,true,0);
 assert.equal(off.api.liveTick(off.c,()=>0,0),null);
 coverageContact(off,true,200);
 const e2=off.api.liveTick(off.c,()=>0,200);assert.ok(e2);
 off.ball.gmlstate=4;
 assert.ok(off.api.liveTick(off.c,()=>0.99,300));
 const before={spot:off.c.gmlscrimmage,down:off.c.gmldown,yards:off.c.gmlyards};
 off.ids.get('rbe-penalty-decline').onclick();
 assert.equal(off.reforms(),0);assert.equal(off.c.gmlscrimmage,before.spot);
 assert.equal(off.c.gmldown,before.down);assert.equal(off.c.gmlyards,before.yards);
 assert.equal(off.records.at(-1).data.declined,true);assert.match(off.records.at(-1).detail,/declined/);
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

test('penalty rates publish real NFL and college comparisons',()=>{
 const {api}=liveBoot();
 const nfl=api.realRates('nfl'),ncaa=api.realRates('ncaa');
 assert.equal(nfl.label,'NFL');assert.equal(nfl.games,272);assert.equal(nfl.penaltiesPerGame,12.7);assert.equal(nfl.yardsPerGame,102.5);
 assert.equal(nfl.perGame['false-start'],2.42);assert.equal(nfl.perGame['offensive-holding'],2.27);assert.equal(nfl.perGame['defensive-pass-interference'],1.03);
 assert.equal(nfl.perGame['defensive-holding'],0.86);assert.equal(nfl.perGame['roughing-the-passer'],0.33);
 assert.equal(ncaa.label,'NCAA FBS');assert.equal(ncaa.games,1478);assert.equal(ncaa.penaltiesPerGame,11.91);assert.equal(ncaa.foulsCalledPerGame,14.3);
 assert.equal(ncaa.shares['offensive-holding'],0.174);assert.equal(ncaa.shares['false-start'],0.162);assert.equal(ncaa.shares['defensive-pass-interference'],0.085);assert.equal(ncaa.shares['offside'],0.077);
 assert.equal(api.realRates('unknown').label,'NFL');
 // The real-rate ordering: false start and holding lead, then DPI and defensive holding.
 const p=nfl.perGame;assert.ok(p['false-start']>p['offensive-holding']&&p['offensive-holding']>p['defensive-pass-interference']&&p['defensive-pass-interference']>p['defensive-holding']);
});

test('auto era follows real calendar year, not the franchise season index',()=>{
 const {api,root}=liveBoot();
 // Year 2 of a dynasty that started in 2025 is calendar 2026: NCAA OPI is 10 yards.
 root.RBC27ProLeague={state:()=>({year:2,rbHistoricalStartYear:2025})};
 assert.equal(api.ruleFor('offensive-pass-interference',{enabled:true,league:'ncaa',eraYear:'auto'},'live').yards,10);
 root.RBC27ProLeague={state:()=>({year:1,rbHistoricalStartYear:2025})};
 assert.equal(api.ruleFor('offensive-pass-interference',{enabled:true,league:'ncaa',eraYear:'auto'},'live').yards,15);
 // A plain season counter (3) is never clamped to 2002 and does not hide NFL targeting.
 root.RBC27ProLeague={state:()=>({year:3})};
 root.RBUDynastyRules={year:()=>3};
 assert.ok(api.ruleFor('targeting',{enabled:true,league:'nfl',eraYear:'auto'},'live'));
});

test('offsetting penalties cancel, replay the down once, restore a score and do not ask for a decision',()=>{
 const env=eventBoot();const {api,c,ball,ids,records,reforms}=env;
 only(api,env.settings,['offensive-holding','illegal-contact']);
 holdingContact(env);coverageContact(env,true,0);
 assert.equal(api.liveTick(c,()=>0,0),null); // both contacts start
 coverageContact(env,true,200);
 const event=api.liveTick(c,()=>0,200);
 assert.ok(event&&event.offsetting);
 assert.equal(event.offense.id,'offensive-holding');assert.equal(event.defense.id,'illegal-contact');
 assert.equal(event.accept.spot,-25);assert.equal(event.accept.down,2);assert.equal(event.accept.distance,10);
 const flag=ids.get('rbe-live-flag');assert.ok(flag);
 assert.match(flag.children.find(e=>e.className==='call').children[1].textContent,/Offensive holding \+ Illegal contact/);
 assert.equal(ids.get('rbe-penalty-decision'),undefined);
 c.gmlteam_score=[14,3];ball.gmlstate=4;
 const dead=api.liveTick(c,()=>0.99,300);
 assert.ok(dead&&dead.offsetting);
 assert.equal(reforms(),1);assert.equal(c.gmlscrimmage,-25);assert.equal(c.gmldown,2);assert.equal(c.gmlyards,10);
 assert.equal(c.gmlpossession,0);assert.deepEqual(c.gmlteam_score,[7,3]);
 assert.equal(ids.get('rbe-penalty-decision'),undefined);assert.equal(ids.get('rbe-live-flag'),undefined);
 const rec=records.at(-1);assert.equal(rec.kind,'penalty');assert.equal(rec.data.offsetting,true);assert.equal(rec.data.accepted,true);assert.equal(rec.data.nullifiedScore,true);
 assert.match(rec.detail,/Offsetting penalties/);assert.match(rec.detail,/Touchdown nullified/);
 const hist=api.history(c);assert.equal(hist.at(-1).id,'offsetting');
 assert.equal(hist.at(-1).offense.label,'Offensive holding');assert.equal(hist.at(-1).defense.label,'Illegal contact');
 assert.equal(api.livePending(c),false);
 const count=records.length;
 assert.equal(api.liveTick(c,()=>0.99,400),null);assert.equal(api.resolveLive(c,true),null);
 assert.equal(reforms(),1);assert.equal(records.length,count);assert.deepEqual(c.gmlteam_score,[7,3]);
});

test('accepted live penalty nullifies a touchdown, restores clock and player stats, and cannot duplicate the score',()=>{
 const env=eventBoot();const {api,c,ball,ids,records,reforms,qb,wr,db}=env;
 qb.gmlpmap={stat_attempts:10,stat_complete:7,stat_yards:100,stat_touchdowns:2};
 wr.gmlpmap={stat_attempts:4,stat_complete:3,stat_yards:80,stat_touchdowns:1};
 db.gmlpmap={stat_tackles:4,stat_int:0};
 only(api,env.settings,['offensive-holding']);
 holdingContact(env);
 api.liveTick(c,()=>0,0);
 const flag=api.liveTick(c,()=>0,200);assert.ok(flag);assert.equal(flag.id,'offensive-holding');
 // Simulate the native play result: touchdown, clock runoff and stat updates.
 c.gmlteam_score=[14,3];c.gmlminutes=3;c.gmlseconds=12;
 qb.gmlpmap.stat_attempts=11;qb.gmlpmap.stat_complete=8;qb.gmlpmap.stat_yards=140;qb.gmlpmap.stat_touchdowns=3;qb.gmlpmap.stat_rush_yards=12;qb.gmlpmap.stat_rush_touchdowns=1;
 wr.gmlpmap.stat_attempts=5;wr.gmlpmap.stat_complete=4;wr.gmlpmap.stat_yards=140;wr.gmlpmap.stat_touchdowns=2;db.gmlpmap.stat_tackles=6;db.gmlpmap.stat_int=1;
 ball.gmlstate=4;
 assert.equal(api.liveTick(c,()=>0.99,300).id,'offensive-holding');
 assert.equal(ids.get('rbe-penalty-accept'),undefined);
 assert.deepEqual(c.gmlteam_score,[7,3]);assert.equal(c.gmlminutes,4);assert.equal(c.gmlseconds,30);assert.equal(c.gmlquarter,1);
 assert.equal(c.gmlscrimmage,-35);assert.equal(c.gmlyards,20);assert.equal(c.gmldown,2);assert.equal(c.gmlpossession,0);
 assert.equal(qb.gmlpmap.stat_attempts,10);assert.equal(qb.gmlpmap.stat_complete,7);assert.equal(qb.gmlpmap.stat_yards,100);assert.equal(qb.gmlpmap.stat_touchdowns,2);
 assert.equal('stat_rush_yards' in qb.gmlpmap,false);assert.equal('stat_rush_touchdowns' in qb.gmlpmap,false);
 assert.equal(wr.gmlpmap.stat_attempts,4);assert.equal(wr.gmlpmap.stat_complete,3);assert.equal(wr.gmlpmap.stat_yards,80);assert.equal(wr.gmlpmap.stat_touchdowns,1);
 assert.equal(db.gmlpmap.stat_tackles,4);assert.equal(db.gmlpmap.stat_int,0);
 assert.equal(reforms(),1);
 const rec=records.at(-1);assert.equal(rec.data.accepted,true);assert.equal(rec.data.nullifiedScore,true);assert.equal(rec.data.statsRestored,true);assert.match(rec.detail,/Touchdown nullified/);
 const h=api.history(c).at(-1);assert.equal(h.nullifiedScore,true);assert.equal(h.statsRestored,true);assert.equal(h.clockRestored,true);assert.ok(h.statsRestoredCount>=6);
 const count=records.length;
 assert.equal(api.resolveLive(c,true),null);assert.equal(api.liveTick(c,()=>0.99,400),null);assert.equal(reforms(),1);assert.equal(records.length,count);
 assert.deepEqual(c.gmlteam_score,[7,3]);assert.equal(qb.gmlpmap.stat_yards,100);
});

test('clean snaps do not read player stat maps; a flagged snap snapshots them once',()=>{
 let reads=0;
 const ds={
  ds_map_exists:(m,k)=>{reads++;return Object.prototype.hasOwnProperty.call(m,k);},
  ds_map_find_value:(m,k)=>{reads++;return m[k];},
  ds_map_set:(m,k,v)=>{m[k]=v;},
  ds_map_delete:(m,k)=>{delete m[k];}
 };
 const clean=eventBoot({root:ds});only(clean.api,clean.settings,['offensive-holding']);
 assert.equal(clean.api.liveTick(clean.c,()=>0.999,0),null);
 assert.equal(clean.api.liveTick(clean.c,()=>0.999,200),null);
 assert.equal(reads,0); // no flag: stat maps were never read
 reads=0;
 const flagged=eventBoot({root:ds});only(flagged.api,flagged.settings,['offensive-holding']);
 holdingContact(flagged);
 assert.equal(flagged.api.liveTick(flagged.c,()=>0,0),null);
 const flag=flagged.api.liveTick(flagged.c,()=>0,200);
 assert.ok(flag);assert.equal(flag.id,'offensive-holding');assert.ok(reads>0); // captured only when the flag is thrown
 const after=reads;
 assert.equal(flagged.api.liveTick(flagged.c,()=>0,300),null);assert.equal(reads,after); // no second roll or snapshot on the same snap
 assert.ok(flagged.ids.get('rbe-live-flag'));
});

test('end-of-run and pass-interference spot enforcement use actual play spots when the whistle blows',()=>{
 const {api}=liveBoot();
 const face=api.enforceLive('face-mask',{spot:-25,down:2,distance:10,possession:0},{endSpot:5});
 assert.equal(face.spot,20);assert.equal(face.yards,45);assert.equal(face.halfDistance,false);assert.equal(face.firstDown,true);
 const behind=api.enforceLive('face-mask',{spot:-25,down:2,distance:10,possession:0},{endSpot:-40});
 assert.equal(behind.spot,-10);assert.equal(behind.yards,15);
 // Live DPI uses the actual contact spot while the catchable pass is airborne,
 // and that spot survives the dead-ball refresh and penalty acceptance.
 const env=eventBoot();only(env.api,env.settings,['defensive-pass-interference']);
 setFlight(env.ball);
 const event=env.api.liveTick(env.c,()=>0,100);
 assert.ok(event);assert.equal(event.id,'defensive-pass-interference');
 const spot=(1088-1300)/20; // CB1 contact spot
 assert.ok(Math.abs(event.spot-spot)<1e-9);assert.equal(event.firstDown,true);assert.equal(event.automaticFirstDown,true);
 assert.ok(Math.abs(event.yards-(spot+25))<1e-9);
 Object.assign(env.ball,{gmlstate:4,gmlholder:-4,gmlxdead:1400,gmlydead:200,gmlis_dead:true});
 const dead=env.api.liveTick(env.c,()=>0.99,300);
 assert.ok(dead);assert.equal(dead.id,'defensive-pass-interference');assert.ok(Math.abs(dead.spot-spot)<1e-9);
 assert.equal(dead.down,1);assert.equal(dead.distance,10);assert.ok(env.ids.get('rbe-penalty-decision'));
 env.ids.get('rbe-penalty-accept').onclick();
 assert.ok(Math.abs(env.c.gmlscrimmage-spot)<1e-9);assert.equal(env.c.gmldown,1);assert.equal(env.c.gmlyards,10);assert.equal(env.reforms(),1);
 assert.ok(Math.abs(env.api.history(env.c).at(-1).spot-spot)<1e-9);
 // A routine tackle with static contact is not evidence of a face mask:
 // no phantom personal foul rolls on legal contact.
 const fm=eventBoot();only(fm.api,fm.settings,['face-mask']);
 fm.dl[0].x=800;fm.dl[0].y=300; // defender in contact with the QB ball carrier
 assert.equal(fm.api.liveTick(fm.c,()=>0,0),null);
 Object.assign(fm.ball,{gmlstate:4,gmlholder:fm.qb.id,gmlxdead:1400,gmlydead:300});
 assert.equal(fm.api.liveTick(fm.c,()=>0,300),null);
 assert.equal(fm.api.history(fm.c).length,0);assert.equal(fm.records.length,0);
});

test('pre-snap and recorded fouls throw a field flag first, then clear the banner when the card appears',()=>{
 const env=eventBoot({ball:{gmlstate:0}});
 const timers=[];let next=1;
 env.root.setTimeout=(fn,ms)=>{const id=next++;timers.push({id,fn,ms,cleared:false});return id;};
 env.root.clearTimeout=id=>{const t=timers.find(x=>x.id===id);if(t)t.cleared=true;};
 const run=ms=>{for(const t of timers.slice().sort((a,b)=>a.ms-b.ms)){if(!t.cleared&&t.ms<=ms){t.cleared=true;t.fn();}}};
 settlePreSnap(env);env.ol[0].x+=14;
 const pre=env.api.liveTick(env.c,()=>0,900);assert.ok(pre);assert.equal(pre.id,'false-start');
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

test('CPU possession pre-snap snaps enforce once from real movement and never start the human play clock',()=>{
 const env=eventBoot({controller:{gmlpossession:1,gmlhuman_team:0,gmlscrimmage:-25,gmlyards:10,gmldown:2},ball:{gmlstate:0}});
 const {api,c,records}=env;
 assert.equal(settlePreSnap(env),null);
 env.ol[0].x+=14;
 const ev=api.liveTick(c,()=>0,900);
 assert.ok(ev);assert.equal(ev.id,'false-start');
 assert.equal(c.gmlscrimmage,-30);assert.equal(c.gmlyards,15);assert.equal(c.gmldown,2);assert.equal(c.gmlpossession,1);
 assert.equal(records.length,1);assert.equal(records[0].kind,'penalty');assert.equal(api.history(c).at(-1).id,'false-start');
 assert.equal(api.tick(0),null);assert.equal(api.clockStatus(c),null);
 assert.equal(api.liveTick(c,()=>0,1000),null);assert.equal(c.gmlscrimmage,-30);assert.equal(records.length,1);
});

test('human defense can accept holding against CPU offense and erase a touchdown',()=>{
 const env=eventBoot({controller:{gmlpossession:1,gmlhuman_team:0,gmlteam_score:[7,10],gmldown:2,gmlyards:10,gmlscrimmage:-25,gmlsnaps:8}});
 const {api,c,ball,ids,records,reforms}=env;only(api,env.settings,['offensive-holding']);
 holdingContact(env);
 assert.equal(api.liveTick(c,()=>0,0),null);
 const event=api.liveTick(c,()=>0,200);
 assert.ok(event);assert.equal(event.id,'offensive-holding');assert.equal(event.side,1);
 assert.equal(ids.get('rbe-penalty-decision'),undefined);
 // Simulate the native CPU play result before the dead-ball tick.
 c.gmlteam_score=[7,16];c.gmlminutes=3;c.gmlseconds=10;ball.gmlstate=4;
 const flagEl=ids.get('rbe-live-flag');assert.ok(flagEl);
 const resolved=api.liveTick(c,()=>0.99,300);
 assert.ok(resolved);assert.equal(resolved.id,'offensive-holding');
 assert.equal(reforms(),0);ids.get('rbe-penalty-accept').onclick();
 assert.equal(reforms(),1);assert.equal(c.gmlscrimmage,-35);assert.equal(c.gmlyards,20);assert.equal(c.gmldown,2);assert.equal(c.gmlpossession,1);
 assert.deepEqual(c.gmlteam_score,[7,10]);assert.equal(c.gmlminutes,4);assert.equal(c.gmlseconds,30);
 assert.equal(ids.get('rbe-penalty-decision'),undefined);assert.equal(api.livePending(c),false);
 const rec=records.at(-1);assert.equal(rec.kind,'penalty');assert.equal(rec.data.accepted,true);assert.equal(rec.data.automatic,false);assert.equal(rec.data.nullifiedScore,true);
 const count=records.length;
 assert.equal(api.liveTick(c,()=>0.99,400),null);assert.equal(api.resolveLive(c,true),null);
 assert.equal(reforms(),1);assert.equal(records.length,count);
});

test('live punt special-teams draw enforces roughing the kicker once and cleans up the punt before setup',()=>{
 const env=eventBoot({controller:{gmlpossession:0,gmlhuman_team:0,gmldown:4,gmlscrimmage:-25,gmlsnaps:12}});
 const {api,c,settings,records,reforms,ids}=env;
 specialConfig(api,settings,'roughing-the-kicker');
 const pv={spot:-25,down:4,distance:10,possession:0};
 c.rbLivePunt={started:101};c.gmldown=99;
 primeKickerContact(env);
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
 const env=eventBoot({controller:{gmlpossession:0,gmlhuman_team:0,gmldown:4,gmlscrimmage:-25,gmlsnaps:12}});
 const {api,c,settings}=env;
 const pv={spot:-25,down:4,distance:10,possession:0};
 specialConfig(api,settings,'kickoff-out-of-bounds');
 let result=api.resolveSpecialTeams(c,{kind:'punt',previous:pv,key:'punt:filter-oob',random:()=>0});
 assert.equal(result.handled,false);assert.equal(result.event,null);
 specialConfig(api,settings,'fair-catch-interference');
 result=api.resolveSpecialTeams(c,{kind:'kick-return',previous:{spot:-20,down:1,distance:10,possession:1},key:'return:filter-fc',random:()=>0});
 assert.equal(result.handled,false);assert.equal(result.event,null);
 specialConfig(api,settings,'holding-st');
 returnEvidence(env);
 result=api.resolveSpecialTeams(c,{kind:'punt',previous:pv,key:'punt:filter-hold',random:()=>0});
 assert.equal(result.handled,true);assert.equal(result.event.id,'holding-st');
 assert.equal(c.gmlscrimmage,-35);assert.equal(c.gmldown,4);assert.equal(c.gmlyards,20);assert.equal(c.gmlpossession,0);
});

test('live field-goal special-teams draw enforces without awarding points or double rolling',()=>{
 const env=eventBoot({controller:{gmlpossession:0,gmlhuman_team:0,gmldown:4,gmlscrimmage:-25,gmlyards:5,gmlsnaps:3,gmlkicking:1},ball:{gmlstate:2}});
 const {api,c,settings,records,reforms,ids}=env;
 specialConfig(api,settings,'roughing-the-kicker');
 const pv={spot:-25,down:4,distance:5,possession:0};
 const scoreBefore=[...c.gmlteam_score],clockBefore=[c.gmlminutes,c.gmlseconds];
 let calls=0;const rng=()=>{calls++;return 0;};
 // A live kick must not be rolled by liveTick; only the special-teams resolver rolls it.
 assert.equal(api.liveTick(c,rng),null);assert.equal(calls,0);
 primeKickerContact(env);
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
 const env=eventBoot({controller:{gmlpossession:1,gmlhuman_team:0,gmldown:4,gmlscrimmage:-25,gmlyards:10,gmlsnaps:4,gmlkicking:1}});
 const {api,c,settings,records,reforms}=env;
 specialConfig(api,settings,'running-into-kicker');
 primeKickerContact(env);
 const res=api.resolveSpecialTeams(c,{kind:'field-goal',previous:{spot:-25,down:4,distance:10,possession:1},key:'fg:running',random:()=>0,beforeApply(cont){cont.gmlkicking=0;}});
 assert.equal(res.handled,true);assert.equal(res.event.id,'running-into-kicker');assert.equal(res.event.automaticFirstDown,false);assert.equal(res.event.firstDown,false);
 assert.equal(c.gmlscrimmage,-20);assert.equal(c.gmldown,4);assert.equal(c.gmlyards,5);assert.equal(c.gmlpossession,1);
 assert.equal(reforms(),1);assert.equal(records.at(-1).data.accepted,true);assert.equal(api.history(c).at(-1).id,'running-into-kicker');
});

test('leaping on a field goal is not auto-called without evidence but stays enforceable manually',()=>{
 const {api,c,settings,reforms}=liveBoot({controller:{gmlpossession:0,gmlhuman_team:0,gmldown:4,gmlscrimmage:-25,gmlyards:5,gmlsnaps:5,gmlkicking:1},ball:{gmlstate:2}});
 specialConfig(api,settings,'leaping');
 let calls=0,cleaned=0;
 const res=api.resolveSpecialTeams(c,{kind:'field-goal',previous:{spot:-25,down:4,distance:5,possession:0},key:'fg:leaping',random:()=>{calls++;return 0;},beforeApply(){cleaned++;}});
 assert.equal(res.handled,false);assert.equal(res.rolled,false);assert.equal(res.reason,'no-evidence');assert.equal(calls,0);assert.equal(cleaned,0);assert.equal(reforms(),0);
 const manual=api.enforceLive('leaping',{spot:-25,down:4,distance:5,possession:0},{specialTeams:true});
 assert.equal(manual.id,'leaping');assert.equal(manual.yards,15);assert.equal(manual.firstDown,true);assert.equal(manual.specialTeams,true);
});

test('special-teams evidence multiplier makes contact calls reachable at default frequency',()=>{
 const config={enabled:true,frequency:15,league:'nfl',realisticRules:true};
 // Default frequency: roughing the kicker after observed contact is about 18%, not 1 in 6,667.
 let env=withIntelligent(eventBoot({controller:{gmlpossession:0,gmlhuman_team:0,gmldown:4,gmlscrimmage:-25,gmlsnaps:12}}));
 env.settings.set(config);env.c.rbLivePunt={started:301};env.c.gmldown=99;primeKickerContact(env);
 let calls=0;
 let res=env.api.resolveSpecialTeams(env.c,{kind:'punt',previous:{spot:-25,down:4,distance:10,possession:0},key:'punt:prob-hit',random:()=>{calls++;return 0.1;}});
 assert.equal(res.handled,true);assert.equal(res.event.id,'roughing-the-kicker');assert.equal(calls,2);
 // A draw above the weighted evidence probability still misses cleanly.
 env=withIntelligent(eventBoot({controller:{gmlpossession:0,gmlhuman_team:0,gmldown:4,gmlscrimmage:-25,gmlsnaps:12}}));
 env.settings.set(config);env.c.rbLivePunt={started:302};env.c.gmldown=99;primeKickerContact(env);
 calls=0;
 res=env.api.resolveSpecialTeams(env.c,{kind:'punt',previous:{spot:-25,down:4,distance:10,possession:0},key:'punt:prob-miss',random:()=>{calls++;return 0.5;}});
 assert.equal(res.handled,false);assert.equal(res.rolled,true);assert.equal(res.event,null);assert.equal(calls,2);
 // Frequency 0 still disables the special-teams evidence gate.
 env=withIntelligent(eventBoot({controller:{gmlpossession:0,gmlhuman_team:0,gmldown:4,gmlscrimmage:-25,gmlsnaps:12}}));
 env.settings.set({...config,frequency:0});env.c.rbLivePunt={started:303};env.c.gmldown=99;primeKickerContact(env);
 calls=0;
 res=env.api.resolveSpecialTeams(env.c,{kind:'punt',previous:{spot:-25,down:4,distance:10,possession:0},key:'punt:prob-zero',random:()=>{calls++;return 0;}});
 assert.equal(res.handled,false);assert.equal(res.event,null);assert.ok(calls<=2);
});

test('kick-return special-teams draw enforces holding from the return spot once',()=>{
 const env=eventBoot({controller:{gmlpossession:1,gmlhuman_team:0,gmldown:1,gmlscrimmage:-20,gmlyards:10,gmlsnaps:15,gmlkicking:0}});
 const {api,c,settings,records,reforms,ids}=env;
 specialConfig(api,settings,'holding-st');
 returnEvidence(env);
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
 assert.equal(engine.handled,false);assert.equal(engine.event,null);assert.equal(calls,0); // no evidence, never rolls
 assert.equal(c.gmlscrimmage,before.spot);assert.equal(c.gmldown,before.down);assert.equal(c.gmlyards,before.yards);assert.equal(reforms(),0);assert.equal(records.length,0);
 const bridge=api.recordSpecialTeamsFoul('kickoff-out-of-bounds',c,{fieldSpot:-15,down:1,distance:10,possession:1,resultText:'Kickoff out of bounds. Receiving team awarded the ball at its own 35.'});
 assert.ok(bridge);assert.equal(bridge.recordedOnly,true);assert.equal(records.length,1);assert.equal(records[0].data.specialTeams,true);assert.equal(records[0].data.recordedOnly,true);
 assert.equal(api.history(c).at(-1).id,'kickoff-out-of-bounds');assert.equal(reforms(),0);assert.ok(ids.get('rbe-live-flag'));
 assert.equal(c.gmlscrimmage,before.spot);assert.equal(c.gmldown,before.down);assert.equal(c.gmlyards,before.yards);
});

test('goal-line and touchdown-spot kick returns normalize distance and can enforce',()=>{
 const env=eventBoot({controller:{gmlpossession:1,gmlhuman_team:0,gmlscrimmage:45,gmldown:1,gmlyards:5,gmlsnaps:16,gmlkicking:0}});
 const {api,c,settings,reforms}=env;
 specialConfig(api,settings,'holding-st');
 returnEvidence(env);
 let res=api.resolveSpecialTeams(c,{kind:'kick-return',previous:{spot:45,down:1,distance:10,possession:1},key:'return-goal-45',random:()=>0,beforeApply(cont){cont.gmlkicking=0;}});
 assert.equal(res.handled,true);assert.equal(res.event.id,'holding-st');
 assert.equal(c.gmlscrimmage,35);assert.equal(c.gmlyards,15);assert.equal(c.gmldown,1);assert.equal(c.gmlpossession,1);assert.equal(reforms(),1);
 const b=eventBoot({controller:{gmlpossession:1,gmlhuman_team:0,gmlscrimmage:49,gmldown:1,gmlyards:1,gmlsnaps:17,gmlkicking:0}});
 specialConfig(b.api,b.settings,'holding-st');
 returnEvidence(b);
 res=b.api.resolveSpecialTeams(b.c,{kind:'kick-return',previous:{spot:49,down:1,distance:10,possession:1},key:'return-td-49',random:()=>0});
 assert.equal(res.handled,true);assert.equal(res.event.id,'holding-st');
 assert.equal(b.c.gmlscrimmage,39);assert.equal(b.c.gmlyards,11);assert.equal(b.c.gmldown,1);assert.equal(b.c.gmlpossession,1);assert.equal(b.reforms(),1);
});

test('special-teams accepted penalty restores player stats credited during the kick',()=>{
 const player={gmlpmap:{stat_return_attempts:0,stat_return_yards:0,stat_return_longest:0,stat_tackles:2}};
 const ds={ds_map_exists:(m,k)=>Object.prototype.hasOwnProperty.call(m,k),ds_map_find_value:(m,k)=>m[k],
  ds_map_set:(m,k,v)=>{m[k]=v;},ds_map_delete:(m,k)=>{delete m[k];}};
 const env=liveBoot({controller:{gmlpossession:0,gmlhuman_team:0,gmldown:4,gmlscrimmage:-25,gmlyards:10,gmlsnaps:22,gmlkicking:0},
  root:{YYASSET_REF:id=>id,...ds}});
 const {api,c,settings,ball,reforms,root,off,def}=env;
 root.GetWithArray=key=>key===0x6c?[player,...off]:key===0x6d?def:[];
 specialConfig(api,settings,'roughing-the-kicker');
 const tx={started:555,kickingTeam:0,receivingTeam:1,spot:-25};
 c.rbLivePunt=tx;c.gmldown=99;ball.gmlstate=3;
 assert.equal(api.liveTick(c,()=>0.99),null); // observes the kick start and snapshots stats; no penalty roll
 primeKickerContact(env);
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

test('CPU offense live flags reach the human defense for OPI, illegal forward pass and ineligible downfield',()=>{
 // Offensive pass interference on the CPU offense (human defense, human_team 0).
 const opi=eventBoot({controller:{gmlpossession:1,gmlhuman_team:0,gmlsnaps:8}});
 only(opi.api,opi.settings,['offensive-pass-interference']);
 opi.wr.x=1090;opi.wr.y=200;opi.db.x=1100;opi.db.y=200;setFlight(opi.ball,{x:980,y:239});
 assert.equal(opi.api.liveTick(opi.c,()=>0,100),null); // flight tick records receiver/defender marks
 opi.wr.x=1098;opi.db.x=1110;
 const opiEv=opi.api.liveTick(opi.c,()=>0,130);
 assert.ok(opiEv);assert.equal(opiEv.id,'offensive-pass-interference');assert.equal(opiEv.side,1);
 assert.ok(opi.ids.get('rbe-live-flag'));
 opi.ball.gmlstate=4;opi.ball.gmlholder=-4;
 assert.equal(opi.api.liveTick(opi.c,()=>0.99,200).id,'offensive-pass-interference');
 const opiPrompt=opi.ids.get('rbe-penalty-decision');assert.ok(opiPrompt);
 assert.match(opiPrompt.children[0].children[1].textContent,/Against your opponent/);
 assert.match(opiPrompt.children[0].children[1].textContent,/Offensive pass interference/);
 opi.ids.get('rbe-penalty-accept').onclick();
 assert.equal(opi.c.gmlscrimmage,-35);assert.equal(opi.c.gmlyards,20);assert.equal(opi.c.gmldown,2);assert.equal(opi.c.gmlpossession,1);
 assert.equal(opi.reforms(),1);assert.equal(opi.records.at(-1).data.accepted,true);assert.equal(opi.records.at(-1).data.automatic,false);
 // Illegal forward pass beyond the line, accepted by the human defense.
 const pass=eventBoot({controller:{gmlpossession:1,gmlhuman_team:0,gmlsnaps:8}});
 only(pass.api,pass.settings,['illegal-forward-pass']);setFlight(pass.ball,{gmlxthrow:850});
 const passEv=pass.api.liveTick(pass.c,()=>0,100);
 assert.ok(passEv);assert.equal(passEv.id,'illegal-forward-pass');assert.equal(passEv.lossOfDown,true);assert.ok(pass.ids.get('rbe-live-flag'));
 pass.ball.gmlstate=4;pass.ball.gmlholder=-4;
 assert.equal(pass.api.liveTick(pass.c,()=>0.99,200).id,'illegal-forward-pass');
 assert.ok(pass.ids.get('rbe-penalty-decision'));
 pass.ids.get('rbe-penalty-accept').onclick();
 assert.equal(pass.c.gmlscrimmage,-30);assert.equal(pass.c.gmlyards,15);assert.equal(pass.c.gmldown,3);assert.equal(pass.c.gmlpossession,1);assert.equal(pass.reforms(),1);
 // Ineligible receiver downfield on the other team side (human_team 1); the
 // human defense can decline and keep the play result.
 const inel=eventBoot({controller:{gmlpossession:0,gmlhuman_team:1,gmlsnaps:8}});
 only(inel.api,inel.settings,['ineligible-receiver-downfield']);inel.ol[0].x=920;setFlight(inel.ball);
 const inEv=inel.api.liveTick(inel.c,()=>0,100);
 assert.ok(inEv);assert.equal(inEv.id,'ineligible-receiver-downfield');assert.equal(inEv.side,0);assert.ok(inel.ids.get('rbe-live-flag'));
 inel.ball.gmlstate=4;inel.ball.gmlholder=-4;
 assert.equal(inel.api.liveTick(inel.c,()=>0.99,200).id,'ineligible-receiver-downfield');
 assert.ok(inel.ids.get('rbe-penalty-decision'));
 inel.ids.get('rbe-penalty-decline').onclick();
 assert.equal(inel.c.gmlscrimmage,-25);assert.equal(inel.c.gmlyards,10);assert.equal(inel.c.gmldown,2);assert.equal(inel.c.gmlpossession,0);
 assert.equal(inel.reforms(),0);assert.equal(inel.records.at(-1).data.declined,true);
});

test('human defense fouls on a CPU possession flag, offer only a challenge, and let the CPU accept',()=>{
 // Defensive pass interference by the human defense against CPU offense.
 const dpi=withReplay(eventBoot({controller:{gmlpossession:1,gmlhuman_team:0,gmlsnaps:8,gmltimeouts:3}}));
 only(dpi.api,dpi.settings,['defensive-pass-interference']);
 setFlight(dpi.ball);
 const dpiEv=dpi.api.liveTick(dpi.c,()=>0,100);
 assert.ok(dpiEv);assert.equal(dpiEv.id,'defensive-pass-interference');assert.equal(dpiEv.side,0);assert.equal(dpiEv.offensive,false);
 assert.ok(dpi.ids.get('rbe-live-flag'));
 dpi.ball.gmlstate=4;dpi.ball.gmlholder=-4;
 assert.equal(dpi.api.liveTick(dpi.c,()=>0.99,200).id,'defensive-pass-interference');
 assert.ok(dpi.ids.get('rbe-penalty-challenge'));assert.ok(dpi.ids.get('rbe-penalty-continue'));
 assert.equal(dpi.ids.get('rbe-penalty-accept'),undefined);assert.equal(dpi.ids.get('rbe-penalty-decline'),undefined);
 dpi.ids.get('rbe-penalty-continue').onclick();
 assert.equal(dpi.c.gmlpossession,1);assert.equal(dpi.c.gmldown,1);assert.equal(dpi.reforms(),1);
 assert.equal(dpi.records.at(-1).data.automatic,true);assert.equal(dpi.records.at(-1).data.accepted,true);
 // Roughing the passer by the human defense on the other team side.
 const rtp=withReplay(eventBoot({controller:{gmlpossession:0,gmlhuman_team:1,gmlsnaps:8,gmltimeouts_p2:3}}));
 only(rtp.api,rtp.settings,['roughing-the-passer']);
 rtp.dl[0].x=800;rtp.dl[0].y=300;setFlight(rtp.ball);
 const rtpEv=rtp.api.liveTick(rtp.c,()=>0,100);
 assert.ok(rtpEv);assert.equal(rtpEv.id,'roughing-the-passer');assert.equal(rtpEv.side,1);assert.equal(rtpEv.offensive,false);
 assert.ok(rtp.ids.get('rbe-live-flag'));
 rtp.ball.gmlstate=4;rtp.ball.gmlholder=-4;
 assert.equal(rtp.api.liveTick(rtp.c,()=>0.99,200).id,'roughing-the-passer');
 assert.ok(rtp.ids.get('rbe-penalty-challenge'));assert.equal(rtp.ids.get('rbe-penalty-accept'),undefined);
 rtp.ids.get('rbe-penalty-continue').onclick();
 assert.equal(rtp.c.gmlpossession,0);assert.equal(rtp.c.gmlscrimmage,-10);assert.equal(rtp.c.gmldown,1);assert.equal(rtp.c.gmlyards,10);assert.equal(rtp.reforms(),1);
 assert.equal(rtp.records.at(-1).data.automatic,true);
});

test('CPU live reform failure clears pending state so the next snap can flag once again',()=>{
 const env=eventBoot({controller:{gmlpossession:1,gmlhuman_team:1,gmlsnaps:30}});
 const {api,c,root,ball,ids,records}=env;only(api,env.settings,['offensive-holding']);
 holdingContact(env);
 assert.equal(api.liveTick(c,()=>0,0),null);
 let event=api.liveTick(c,()=>0,200);assert.ok(event);assert.equal(event.id,'offensive-holding');
 const setup=root.gml_Script_s_set_up_play;root.gml_Script_s_set_up_play=()=>{throw new Error('setup failed');};
 ball.gmlstate=4;
 assert.ok(api.liveTick(c,()=>0.99,300)); // automatic attempt fails: no prompt, state cleared
 assert.equal(api.livePending(c),false);assert.equal(ids.get('rbe-penalty-decision'),undefined);assert.equal(records.length,0);
 root.gml_Script_s_set_up_play=setup;
 c.gmlsnaps=31;c.gmlteam_score=[7,3];c.gmlminutes=4;c.gmlseconds=30;
 Object.assign(ball,{gmlstate:5,gmlholder:env.qb.id});
 const next=api.liveTick(c,()=>0,500);assert.equal(next,null); // first contact sample on the new snap
 const flagged=api.liveTick(c,()=>0,700);assert.ok(flagged);assert.equal(flagged.id,'offensive-holding');
 assert.equal(api.livePending(c),true);
});

test('special teams do not invent personal fouls on clean returns',()=>{
 const {api,c,settings}=liveBoot({controller:{gmlpossession:1,gmlhuman_team:0,gmlscrimmage:-20,gmldown:1,gmlyards:10,gmlsnaps:40,gmlkicking:0}});
 specialConfig(api,settings,'face-mask');
 let calls=0;
 const res=api.resolveSpecialTeams(c,{kind:'kick-return',previous:{spot:-20,down:1,distance:10,possession:1},key:'return-facemask',random:()=>{calls++;return 0;}});
 assert.equal(res.handled,false);assert.equal(res.rolled,false);assert.equal(res.reason,'no-evidence');assert.equal(calls,0);
 assert.equal(c.gmlscrimmage,-20);assert.equal(c.gmldown,1);assert.equal(c.gmlyards,10);assert.equal(c.gmlpossession,1);
 const manual=api.enforceLive('face-mask',{spot:-20,down:1,distance:10,possession:1},{specialTeams:true});
 assert.equal(manual.id,'face-mask');assert.equal(manual.yards,15);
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

test('OPI requires a real push-off: a receiver running into a stationary defender is not flagged',()=>{
 const setup=()=>{const env=eventBoot();only(env.api,env.settings,['offensive-pass-interference']);env.wr.x=1090;env.wr.y=200;env.db.x=1100;env.db.y=200;setFlight(env.ball,{x:980,y:239});return env;};
 // First flight tick records the receiver and defender positions.
 const still=setup();assert.equal(still.api.liveTick(still.c,()=>0,100),null);
 still.wr.x=1098; // receiver runs into a stationary defender
 assert.equal(still.api.liveTick(still.c,()=>0,130),null);
 // The same contact is OPI only when the defender is pushed away from the receiver.
 const push=setup();assert.equal(push.api.liveTick(push.c,()=>0,100),null);
 push.wr.x=1098;push.db.x=1110;
 const ev=push.api.liveTick(push.c,()=>0,130);
 assert.ok(ev);assert.equal(ev.id,'offensive-pass-interference');assert.equal(ev.pushOff,true);
});
test('DPI regression: never before a legal forward pass, only while a catchable pass is airborne',()=>{
 // 1. Pre-snap formations and play selection: no live state, no DPI.
 const pre=eventBoot({ball:{gmlstate:0}});only(pre.api,pre.settings,['defensive-pass-interference']);
 for(const at of [0,500,600,700])assert.equal(pre.api.liveTick(pre.c,()=>0,at),null);
 assert.equal(pre.records.length,0);assert.equal(pre.ids.get('rbe-live-flag'),undefined);
 // 2. Quarterback dropback before the throw, with the defender draped on the receiver.
 const drop=eventBoot();only(drop.api,drop.settings,['defensive-pass-interference']);
 for(const at of [0,200,400])assert.equal(drop.api.liveTick(drop.c,()=>0,at),null);
 assert.equal(drop.api.history(drop.c).length,0);
 // 3. Handoff / running play: defender contact with a receiver is not DPI.
 const run=eventBoot();only(run.api,run.settings,['defensive-pass-interference']);
 Object.assign(run.ball,{gmlstate:5,gmlholder:run.rb.id});
 for(const at of [0,200,400])assert.equal(run.api.liveTick(run.c,()=>0,at),null);
 // 4. Sack / dead-ball situation: no DPI.
 const sack=eventBoot();only(sack.api,sack.settings,['defensive-pass-interference']);
 sack.api.liveTick(sack.c,()=>0,0);
 Object.assign(sack.ball,{gmlstate:4,gmlholder:sack.qb.id,gmlxdead:780,gmlydead:300});
 assert.equal(sack.api.liveTick(sack.c,()=>0,300),null);
 // 5. Release beyond the line of scrimmage is not a legal forward pass.
 const illegal=eventBoot();only(illegal.api,illegal.settings,['defensive-pass-interference']);
 setFlight(illegal.ball,{gmlxthrow:850});
 assert.equal(illegal.api.liveTick(illegal.c,()=>0,100),null);
 // The illegal pass itself is detected as its own event when enabled.
 const ip=eventBoot();only(ip.api,ip.settings,['illegal-forward-pass']);
 setFlight(ip.ball,{gmlxthrow:850});
 const ipEv=ip.api.liveTick(ip.c,()=>0,100);
 assert.ok(ipEv);assert.equal(ipEv.id,'illegal-forward-pass');assert.equal(ipEv.lossOfDown,true);assert.equal(ipEv.spot,-30);assert.equal(ipEv.down,3);
 // 6. An airborne pass whose trajectory cannot reach any eligible receiver is uncatchable.
 const air=eventBoot();only(air.api,air.settings,['defensive-pass-interference']);
 setFlight(air.ball,{gmldirec:90,x:980,y:400});
 assert.equal(air.api.liveTick(air.c,()=>0,100),null);
 // 7. Legal coverage: defender playing the ball is not interference.
 const legal=eventBoot();only(legal.api,legal.settings,['defensive-pass-interference']);
 legal.db.x=980;legal.db.y=239;setFlight(legal.ball);
 assert.equal(legal.api.liveTick(legal.c,()=>0,100),null);
 // 8. Legal forward pass, ball airborne, catchable, defender restricting receiver -> DPI.
 const hit=eventBoot();only(hit.api,hit.settings,['defensive-pass-interference']);
 setFlight(hit.ball);
 const ev=hit.api.liveTick(hit.c,()=>0,100);
 assert.ok(ev);assert.equal(ev.id,'defensive-pass-interference');assert.equal(ev.offensive,false);
 assert.equal(ev.catchable,true);assert.equal(ev.restrictedReceiver,3);assert.equal(ev.automaticFirstDown,true);
 assert.equal(hit.records.length,0);assert.ok(hit.ids.get('rbe-live-flag')); // pending decision, recorded on resolution
 // 9. Weighted draw miss and frequency 0 suppress the call even on real contact.
 const miss=eventBoot();only(miss.api,miss.settings,['defensive-pass-interference']);setFlight(miss.ball);
 assert.equal(miss.api.liveTick(miss.c,()=>0.999,100),null);
 const zero=eventBoot();only(zero.api,zero.settings,['defensive-pass-interference']);
 zero.settings.set({frequency:0});setFlight(zero.ball);
 assert.equal(zero.api.liveTick(zero.c,()=>0,100),null);
 // 10. League rule: high school DPI is 15 yards from the previous spot with no automatic first down.
 const hs=eventBoot({controller:{gmlyards:20}});only(hs.api,hs.settings,['defensive-pass-interference'],{league:'highschool',eraYear:2024});
 setFlight(hs.ball);
 const hsEv=hs.api.liveTick(hs.c,()=>0,100);
 assert.ok(hsEv);assert.equal(hsEv.id,'defensive-pass-interference');assert.equal(hsEv.yards,15);assert.equal(hsEv.spot,-10);
 assert.equal(hsEv.automaticFirstDown,false);assert.equal(hsEv.firstDown,false);assert.equal(hsEv.down,2);assert.equal(hsEv.distance,5);
 // 11. Pass interference must be evaluated against a legal throw while the
 // ball is still in flight; after the catch (holder changes) it cannot start.
 const caught=eventBoot();only(caught.api,caught.settings,['defensive-pass-interference']);
 caught.api.liveTick(caught.c,()=>0,50); // pre-throw dropback, no contact rule enabled
 setFlight(caught.ball);
 Object.assign(caught.ball,{gmlstate:5,gmlholder:caught.wr.id,gmlxdead:1100,gmlydead:200});
 assert.equal(caught.api.liveTick(caught.c,()=>0,200),null);
});

test('pre-snap audit: alignment, movement and player-count fouls come from real formation state',()=>{
 const setup=(ball={gmlstate:0})=>eventBoot({ball});
 // Offside: defender settles inside the neutral zone (past the line) before the snap.
 let env=setup();env.dl[0].x=796;
 let ev=settlePreSnap(env);assert.ok(ev);assert.equal(ev.id,'offside');assert.equal(ev.spot,-20);assert.equal(ev.yards,5);assert.equal(ev.firstDown,false);
 // A defender half a yard off the ball (inside 10px) is legally onside.
 env=setup();env.dl[0].x=808;assert.equal(settlePreSnap(env),null);
 // Neutral zone infraction: defender onside at the ready, then jumps across the line.
 env=setup();env.dl[0].x=820;assert.equal(settlePreSnap(env),null);env.dl[0].x=796;
 ev=env.api.liveTick(env.c,()=>0,900);assert.ok(ev);assert.equal(ev.id,'neutral-zone-infractions');assert.equal(ev.spot,-20);assert.equal(ev.yards,5);
 // Encroachment: defender crosses the line before the snap.
 env=setup();env.dl[0].x=780;
 ev=settlePreSnap(env);assert.ok(ev);assert.equal(ev.id,'encroachment');assert.equal(ev.spot,-20);assert.equal(ev.yards,5);
 // Illegal formation: fewer than seven offensive players on the line.
 env=setup();env.wr2.x=740;env.te.x=740;
 ev=settlePreSnap(env);assert.ok(ev);assert.equal(ev.id,'illegal-formation');assert.equal(ev.spot,-30);assert.equal(ev.yards,5);
 // Legal pre-snap lateral movement/shift is not a penalty by itself.
 env=setup();assert.equal(settlePreSnap(env),null);env.rb.y+=20;env.te.y+=20;
 assert.equal(env.api.liveTick(env.c,()=>0,900),null);
 env=setup();assert.equal(settlePreSnap(env),null);env.wr2.y+=20;
 assert.equal(env.api.liveTick(env.c,()=>0,900),null);
 // A lineman moving clearly forward is still a false start.
 env=setup();assert.equal(settlePreSnap(env),null);env.ol[0].x+=8;
 ev=env.api.liveTick(env.c,()=>0,900);assert.ok(ev);assert.equal(ev.id,'false-start');assert.equal(ev.spot,-30);
 // A missed draw does not waive the violation while the illegal geometry remains.
 env=setup();assert.equal(settlePreSnap(env),null);env.ol[0].x+=8;
 assert.equal(env.api.liveTick(env.c,()=>0.99,900),null);
 ev=env.api.liveTick(env.c,()=>0,1100);assert.ok(ev);assert.equal(ev.id,'false-start');
 // A missed neutral-zone draw stays a neutral zone infraction, never offside.
 env=setup();env.dl[0].x=820;assert.equal(settlePreSnap(env),null);env.dl[0].x=796;
 assert.equal(env.api.liveTick(env.c,()=>0.99,900),null);
 ev=env.api.liveTick(env.c,()=>0,1100);assert.ok(ev);assert.equal(ev.id,'neutral-zone-infractions');
 // Too many players: 12 on offense or 12 on defense.
 env=setup();env.off.push({id:90,gmlposition:4,x:760,y:300,gmloffense:true,gmlpmap:{}});
 ev=settlePreSnap(env);assert.ok(ev);assert.equal(ev.id,'too-many-players');assert.equal(ev.offensive,true);assert.equal(ev.spot,-30);
 env=setup();for(let i=0;i<3;i++)env.def.push({id:91+i,gmlposition:7,x:900+i*10,y:300+i*15,gmloffense:0,gmlpmap:{}});
 ev=settlePreSnap(env);assert.ok(ev);assert.equal(ev.id,'too-many-players');assert.equal(ev.offensive,false);assert.equal(ev.spot,-20);assert.equal(ev.firstDown,true);
 // A clean legal formation produces no pre-snap flag at all.
 env=setup();assert.equal(settlePreSnap(env),null);assert.equal(env.api.liveTick(env.c,()=>0,900),null);assert.equal(env.api.liveTick(env.c,()=>0,1000),null);assert.equal(env.records.length,0);
});

test('formation transition does not call offside while players animate back into alignment',()=>{
 const env=eventBoot({ball:{gmlstate:0}});only(env.api,env.settings,['offside','encroachment','neutral-zone-infractions']);
 // Previous play ends with a defender near the new line of scrimmage. The
 // native formation then moves him back to his legal alignment over ~0.4s.
 for(let t=0;t<=760;t+=16){env.dl[0].x=Math.max(808,Math.min(830,808+Math.max(0,t-430)*0.066));env.api.liveTick(env.c,()=>0,t);}
 for(let t=780;t<=1300;t+=20){env.dl[0].x=830;env.api.liveTick(env.c,()=>0,t);}
 assert.equal(env.records.length,0,'transitional near-LOS positioning must not be offside');
 assert.equal(env.api.history(env.c).length,0);
 // Once settled, a real defender jump across the line is still called.
 env.dl[0].x=796;
 const ev=env.api.liveTick(env.c,()=>0,1320);
 assert.ok(ev);assert.equal(ev.id,'neutral-zone-infractions');
});
test('live penalty audit: holding, illegal contact, roughing the passer and post-play fouls need contact events',()=>{
 // Defensive holding within five yards: active restriction, defender closing on the receiver.
 let env=eventBoot();only(env.api,env.settings,['defensive-holding']);
 coverageContact(env,false,0);
 assert.equal(env.api.liveTick(env.c,()=>0,0),null);
 coverageContact(env,false,200);
 let ev=env.api.liveTick(env.c,()=>0,200);assert.ok(ev);assert.equal(ev.id,'defensive-holding');assert.equal(ev.offensive,false);
 assert.equal(ev.automaticFirstDown,true);assert.equal(ev.spot,-20);assert.equal(ev.down,1);
 // Static tight coverage is legal and never rolled as defensive holding.
 env=eventBoot();only(env.api,env.settings,['defensive-holding']);
 env.wr.x=870;env.db.x=862;env.db.y=200;
 assert.equal(env.api.liveTick(env.c,()=>0,0),null);assert.equal(env.api.liveTick(env.c,()=>0,200),null);
 // Illegal contact beyond five yards before the throw.
 env=eventBoot();only(env.api,env.settings,['illegal-contact']);
 coverageContact(env,true,0);
 assert.equal(env.api.liveTick(env.c,()=>0,0),null);
 coverageContact(env,true,200);
 ev=env.api.liveTick(env.c,()=>0,200);assert.ok(ev);assert.equal(ev.id,'illegal-contact');assert.equal(ev.spot,-20);assert.equal(ev.firstDown,true);
 // NCAA has no illegal-contact foul; downfield restriction is 10-yard defensive holding with an automatic first down.
 env=eventBoot({controller:{gmlyards:20}});only(env.api,env.settings,['defensive-holding'],{league:'ncaa',eraYear:2024});
 coverageContact(env,true,0);
 assert.equal(env.api.liveTick(env.c,()=>0,0),null);
 coverageContact(env,true,200);
 ev=env.api.liveTick(env.c,()=>0,200);assert.ok(ev);assert.equal(ev.id,'defensive-holding');assert.equal(ev.spot,-15);assert.equal(ev.yards,10);assert.equal(ev.firstDown,true);assert.equal(ev.automaticFirstDown,true);
 // High school downfield restriction is 10-yard defensive holding without an automatic first down.
 env=eventBoot({controller:{gmlyards:20}});only(env.api,env.settings,['defensive-holding'],{league:'highschool',eraYear:2024});
 coverageContact(env,true,0);
 assert.equal(env.api.liveTick(env.c,()=>0,0),null);
 coverageContact(env,true,200);
 ev=env.api.liveTick(env.c,()=>0,200);assert.ok(ev);assert.equal(ev.id,'defensive-holding');assert.equal(ev.spot,-15);assert.equal(ev.yards,10);assert.equal(ev.firstDown,false);assert.equal(ev.automaticFirstDown,false);assert.equal(ev.down,2);
 // No contact (defender well off the receiver) -> no defensive holding or illegal contact.
 env=eventBoot();only(env.api,env.settings,['defensive-holding','illegal-contact']);
 env.db.x=1350;env.db.y=420;
 for(const at of [0,200,400])assert.equal(env.api.liveTick(env.c,()=>0,at),null);
 // Roughing the passer: defender in contact with the QB as the legal pass is released.
 env=eventBoot();only(env.api,env.settings,['roughing-the-passer']);
 env.dl[0].x=800;env.dl[0].y=300;setFlight(env.ball);
 ev=env.api.liveTick(env.c,()=>0,100);assert.ok(ev);assert.equal(ev.id,'roughing-the-passer');assert.equal(ev.hitAfterThrow,true);
 assert.equal(ev.automaticFirstDown,true);assert.equal(ev.spot,-10);assert.equal(ev.yards,15);
 // Roughing is not called when no defender is near the passer.
 env=eventBoot();only(env.api,env.settings,['roughing-the-passer']);setFlight(env.ball);
 assert.equal(env.api.liveTick(env.c,()=>0,100),null);
 // Post-play late hit: defender was outside contact on the last live tick and
 // drove into the carrier after the ball became dead.
 env=eventBoot();only(env.api,env.settings,['unnecessary-roughness']);
 env.dl[0].x=850;env.dl[0].y=300;
 env.api.liveTick(env.c,()=>0,0);
 env.dl[0].x=796; // defender drives 54px into the carrier on the dead-ball tick
 Object.assign(env.ball,{gmlstate:4,gmlholder:env.qb.id,gmlxdead:1400,gmlydead:300});
 ev=env.api.liveTick(env.c,()=>0,300);assert.ok(ev);assert.equal(ev.id,'unnecessary-roughness');assert.equal(ev.postPlay,true);assert.equal(ev.subtype,'late-hit');
 assert.equal(env.api.history(env.c).length,0); // pending decision, not enforced yet
 // A normal tackle already in contact and closing at the whistle is not a late hit.
 env=eventBoot();only(env.api,env.settings,['unnecessary-roughness']);
 env.dl[0].x=800;env.dl[0].y=300;
 env.api.liveTick(env.c,()=>0,0);
 env.dl[0].x=796;
 Object.assign(env.ball,{gmlstate:4,gmlholder:env.qb.id,gmlxdead:1400,gmlydead:300});
 assert.equal(env.api.liveTick(env.c,()=>0,300),null);
 // No tackle contact -> no post-play roughness.
 env=eventBoot();only(env.api,env.settings,['unnecessary-roughness']);
 env.api.liveTick(env.c,()=>0,0);
 Object.assign(env.ball,{gmlstate:4,gmlholder:env.qb.id,gmlxdead:1400,gmlydead:300});
 assert.equal(env.api.liveTick(env.c,()=>0,300),null);
 // A score alone with no exposed celebration evidence never rolls USC.
 env=eventBoot();only(env.api,env.settings,['unsportsmanlike-conduct']);
 env.api.liveTick(env.c,()=>0,0);
 env.c.gmlteam_score=[14,3];env.ball.gmlstate=4;
 assert.equal(env.api.liveTick(env.c,()=>0,300),null);
});

test('an unresolved penalty never carries into an unrelated next play',()=>{
 const env=eventBoot();const {api,c,ball,ids,records}=env;only(api,env.settings,['offensive-holding']);
 holdingContact(env);
 api.liveTick(c,()=>0,0);
 const old=api.liveTick(c,()=>0,200);assert.ok(old);assert.equal(old.id,'offensive-holding');
 assert.equal(api.livePending(c),true);assert.ok(ids.get('rbe-live-flag'));
 // Next play begins with a fresh formation (pre-snap): the pending flag,
 // prompt and live state are discarded rather than carried over.
 c.gmlsnaps=2;c.gmlscrimmage=-25;c.gmldown=2;c.gmlyards=10;ball.gmlstate=0;ball.gmlholder=-4;
 assert.equal(api.liveTick(c,()=>0,1000),null);
 assert.equal(api.livePending(c),false);assert.equal(ids.get('rbe-live-flag'),undefined);assert.equal(ids.get('rbe-penalty-decision'),undefined);
 assert.equal(api.resolveLive(c,true),null);assert.equal(records.length,0);assert.equal(api.history(c).length,0);
 // The new play is clean (no contact) and cannot inherit the old holding foul.
 env.dl[0].x=830;env.dl[0].y=240;ball.gmlstate=5;ball.gmlholder=env.qb.id;
 assert.equal(api.liveTick(c,()=>0,1100),null);assert.equal(api.liveTick(c,()=>0,1300),null);
 // A real new-play DPI event is reported as DPI, never as the old holding flag.
 only(api,env.settings,['defensive-pass-interference']);env.dl[0].x=800;env.dl[0].y=300; // move DL off the receiver
 setFlight(ball);
 const next=api.liveTick(c,()=>0,1400);assert.ok(next);assert.equal(next.id,'defensive-pass-interference');
 assert.equal(next.offensive,false);assert.equal(next.id==='offensive-holding',false);
});

test('drive-left mirror: pre-snap and DPI geometry follow gmldrivedir=-1',()=>{
 const mirror=env=>{for(const p of env.off.concat(env.def))p.x=2600-Number(p.x);env.c.gmldrivedir=-1;return env;};
 // Mirrored roster keeps seven on the line and all defenders legally onside.
 const os=mirror(eventBoot({ball:{gmlstate:0}}));only(os.api,os.settings,['offside','neutral-zone-infractions']);
 assert.equal(settlePreSnap(os),null);
 os.dl[0].x=1804; // cross the mirrored line of scrimmage at world x=1800
 const oev=os.api.liveTick(os.c,()=>0,900);assert.ok(oev);assert.equal(oev.id,'neutral-zone-infractions');
 // False start moving toward the line (left) on a left-going drive.
 const fs=mirror(eventBoot({ball:{gmlstate:0}}));only(fs.api,fs.settings,['false-start']);
 assert.equal(settlePreSnap(fs),null);fs.ol[0].x-=14;
 const fev=fs.api.liveTick(fs.c,()=>0,900);assert.ok(fev);assert.equal(fev.id,'false-start');
 // Dropback before the throw never calls DPI, even with tight contact.
 const drop=mirror(eventBoot());only(drop.api,drop.settings,['defensive-pass-interference']);
 drop.db.x=1512;drop.wr.x=1500;for(const at of [0,200,400])assert.equal(drop.api.liveTick(drop.c,()=>0,at),null);
 // Legal left-going forward pass: release point 1810 is behind LOS 1800,
 // trajectory reaches the mirrored target and contact spot is downfield.
 const env=mirror(eventBoot());only(env.api,env.settings,['defensive-pass-interference']);
 Object.assign(env.ball,{gmlstate:3,gmlholder:-4,gmlxthrow:1810,gmlythrow:300,gmlvelocity:25,gmldirec:-162,gmlheight:10,x:1620,y:239});
 const ev=env.api.liveTick(env.c,()=>0,100);
 assert.ok(ev);assert.equal(ev.id,'defensive-pass-interference');assert.equal(ev.offensive,false);
 assert.equal(ev.catchable,true);assert.equal(ev.automaticFirstDown,true);
 assert.ok(Math.abs(ev.foulSpot-(-10.6))<0.01,'foul spot must be the mirrored contact spot, got '+ev.foulSpot);
 assert.ok(Math.abs(ev.spot-(-10.6))<0.05,'enforced spot must move toward the defense goal line, got '+ev.spot);
 assert.ok(ev.yards>13&&ev.yards<16,'spot foul distance follows the contact spot, got '+ev.yards);
});

test('only the opposing team gets a choice for holding or illegal contact, even after a turnover',()=>{
 for(const human of [0,1])for(const possession of [0,1])for(const foul of ['offensive-holding','illegal-contact']){
  const env=eventBoot({controller:{gmlpossession:possession,gmlhuman_team:human}});
  const {api,settings,c,ball,ids,reforms}=env;
  only(api,settings,[foul]);
  if(foul==='offensive-holding')holdingContact(env);else coverageContact(env,true,0);
  api.liveTick(c,()=>0,0);
  if(foul==='illegal-contact')coverageContact(env,true,200);
  const flag=api.liveTick(c,()=>0,200);
  assert.equal(flag.id,foul);
  c.gmlpossession=1-possession;ball.gmlstate=4;
  api.liveTick(c,()=>.99,300);
  const mine=(foul==='offensive-holding'?possession:1-possession)===human;
  assert.equal(ids.has('rbe-penalty-accept'),!mine);
  assert.equal(ids.has('rbe-penalty-decline'),!mine);
  if(!mine)ids.get('rbe-penalty-decline').onclick();
  assert.equal(api.history(c).at(-1).declined,!mine);
  assert.equal(reforms(),mine?1:0);
  assert.equal(api.livePending(c),false);
 }
});
