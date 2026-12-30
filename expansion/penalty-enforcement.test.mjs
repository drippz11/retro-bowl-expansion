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
