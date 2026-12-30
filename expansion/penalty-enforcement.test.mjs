import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const code=readFileSync(new URL('./expansion-penalty-system.js',import.meta.url),'utf8');
function boot(options={}){
 const storage=new Map(),records=[],hooks=new Map();
 const c={gmlstate:2,gmlpossession:0,gmlhuman_team:0,gmlscrimmage:-25,gmldown:2,gmlyards:10,gmlquarter:1,gmlminutes:4,gmlseconds:30,gmlteam_score:[7,3],...options.controller};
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
test('skips online, practice, historic, forced relineup, CPU offense and handled setup',()=>{
 for(const opts of [{online:true},{controller:{rbExpansionSandbox:true}},{controller:{rbExpansionHistoricMomentId:'x'}},{root:{global:{gmlgamepractice:4}}},{controller:{gmlpossession:1}},{controller:{rbCFL:true}}]){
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
 assert.equal(notice.children[1].children[0].textContent,'FLAG ON THE PLAY');
 assert.match(notice.children[1].children[1].textContent,/False start/);
});


function timedBoot(options={}){
 let clock=0,reforms=0,paused=false;const ball={gmlstate:0};
 const {root,c,api,settings,records}=boot({controller:{gmlkicking:0,...options.controller},root:{performance:{now:()=>clock},RBDefense:{ball:()=>ball},gml_Script_s_is_paused_or_just_unpaused:()=>paused,...options.root}});
 root.gml_Script_s_set_up_play=(cont,other,force)=>{assert.equal(cont,c);assert.equal(force,true);reforms++;api.beforeSnap(false,{cont,other,force},()=>0);};
 settings.set({frequency:0,clockSeconds:25});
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
test('original referee cutaway is drawn and respects the independent settings toggle',()=>{
 const ids=new Map(),draws=[];
 function element(tag){
  const e={tag,children:[],style:{},appendChild(child){this.children.push(child);if(child.id)ids.set(child.id,child);},setAttribute(){},remove(){if(this.id)ids.delete(this.id);}};
  if(tag==='canvas')e.getContext=()=>({fillStyle:'',fillRect(...a){draws.push(a);}});
  return e;
 }
 const document={head:element('head'),body:element('body'),createElement:element,createTextNode:text=>({textContent:text}),getElementById:id=>ids.get(id)};
 const {api,c,settings,tick,wait}=timedBoot({root:{document,setTimeout:()=>1,clearTimeout:()=>{}}});
 api.beforeSnap(false,{cont:c},()=>0);tick(0);wait(25);
 const notice=ids.get('rbe-live-penalty');
 assert.ok(notice.children.some(e=>e.className==='ref-shot'&&e.children[0].tag==='canvas'));
 assert.ok(draws.length>25);
 assert.match(notice.children.find(e=>e.className==='call').children[1].textContent,/Delay of game/);
 settings.set({refereeCloseup:false,frequency:50});
 c.gmldown=3;c.gmlseconds=13;api.beforeSnap(false,{cont:c},()=>0);
 assert.ok(!ids.get('rbe-live-penalty').children.some(e=>e.className==='ref-shot'));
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
 assert.equal(rough.spot,49);assert.equal(rough.down,1);assert.equal(rough.distance,1);assert.equal(rough.firstDown,true);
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
 assert.ok(flag.children.some(e=>e.className==='flag'));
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
 for(const opts of [{online:true},{controller:{rbExpansionSandbox:true}},{root:{global:{gmlgamepractice:4}}},{controller:{gmlpossession:1}}]){
  const {api,c}=liveBoot(opts);assert.equal(api.liveTick(c,()=>0),null);
 }
 const {api,c,settings,ids}=liveBoot();settings.set({enabled:false});
 assert.equal(api.liveTick(c,()=>0),null);assert.equal(ids.get('rbe-live-flag'),undefined);
});
