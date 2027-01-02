import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
function load(name, extra={}) {
  const store=new Map();
  const window={...extra,localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)}};
  vm.runInNewContext(readFileSync(new URL(name,import.meta.url),'utf8'),{window});
  return window;
}
test('penalty settings preserve zero and merge partial changes',()=>{
  const p=load('./expansion-penalty-system.js').RBUPenaltySystem;
  assert.equal(p.set({frequency:0,sliders:{'false-start':12}}).ok,true);
  p.set({enabled:false,sliders:{'offside':25}});
  assert.equal(p.get().frequency,0);
  assert.equal(p.get().enabled,false);
  assert.equal(p.get().sliders['false-start'],12);
  assert.equal(p.get().sliders.offside,25);
});
test('holding risk increases for weaker blockers against stronger rushers',()=>{
  const p=load('./expansion-intelligent-penalties.js').RBUIntelligentPenalties;
  const risk=(blocking,passRush)=>p.calculateRisk('offensive-holding',{playerAttrs:{blocking,strength:blocking},opponentAttrs:{passRush,strength:passRush}});
  assert.ok(risk(55,90)>risk(75,90));
  assert.ok(risk(55,90)>risk(55,60));
});
test('awareness and aggression affect appropriate fouls',()=>{
  const p=load('./expansion-intelligent-penalties.js').RBUIntelligentPenalties;
  assert.ok(p.calculateRisk('false-start',{playerAttrs:{awareness:20}})>p.calculateRisk('false-start',{playerAttrs:{awareness:90}}));
  assert.ok(p.calculateRisk('roughing-the-passer',{playerAttrs:{aggression:90}})>p.calculateRisk('roughing-the-passer',{playerAttrs:{aggression:20}}));
});
test('default penalty risk weights match real NFL per-game ordering',()=>{
  const p=load('./expansion-intelligent-penalties.js').RBUIntelligentPenalties;
  const base=id=>p.calculateRisk(id,{});
  assert.ok(base('false-start')>base('offensive-holding'));
  assert.ok(base('offensive-holding')>base('defensive-pass-interference'));
  assert.ok(base('defensive-pass-interference')>base('defensive-holding'));
  assert.ok(base('illegal-formation')>0);assert.ok(base('encroachment')>0);assert.ok(base('neutral-zone-infractions')>0);
  assert.ok(base('illegal-contact')>base('roughing-the-passer'));
  assert.ok(base('offensive-pass-interference')>base('intentional-grounding'));
});
test('intelligent penalty configuration keeps disabled and zero values',()=>{
  const p=load('./expansion-intelligent-penalties.js').RBUIntelligentPenalties;
  p.set({enabled:false});p.set({baseFrequency:0});
  assert.equal(p.get().enabled,false);assert.equal(p.get().baseFrequency,0);
});

test('CPU reads favor separation and the sticks, with a bounded adjustment',()=>{
  const p=load('./expansion-passing.js').RBUPassing;
  const c={gmldown:3,gmlyards:8};
  const tight={projectedSeparation:15,frontThreat:0.7,dangerous:true,depth:12,open:false};
  const open={projectedSeparation:75,frontThreat:0,dangerous:false,depth:12,open:true};
  assert.ok(p.scoreAdjustment(open,c)>p.scoreAdjustment(tight,c));
  assert.ok(p.scoreAdjustment(open,c)>p.scoreAdjustment({...open,depth:3},c));
  assert.equal(p.scoreAdjustment(tight,c,0),0);
  assert.equal(p.scoreAdjustment({},c),0);
  assert.ok(p.scoreAdjustment(tight,{...c,gmldown:4})>=p.scoreAdjustment(tight,c));
  assert.ok(p.scoreAdjustment(tight,c,100)>=-36);
});
test('native CPU read layer is registered once and respects gameplay mode',()=>{
  let online=false,realism=true,registrations=0,calls=0;
  const original=function(){calls++;return 100;};
  const defense={passReadScore:original};
  const w=load('./expansion-passing.js',{
    RBDefense:defense,
    RBC27:{online:()=>online,layer:(name,id,prev)=>{
      assert.equal(name,'RBDefense.passReadScore');
      assert.equal(prev,original);
      assert.notEqual(defense.passReadScore,original);
      registrations++;return true;
    }},
    RBC27Realism:{active:()=>realism}
  });
  const p=w.RBUPassing,read={projectedSeparation:15,frontThreat:1,dangerous:true,depth:7,open:false};
  const cont={gmldown:2,gmlyards:10,gmlpossession:1,gmlhuman_team:0};
  assert.equal(p.status(),'connected');
  assert.ok(defense.passReadScore(read,cont)<100);
  assert.equal(defense.passReadScore(read,{...cont,gmlpossession:0}),100);
  online=true;assert.equal(defense.passReadScore(read,cont),100);
  online=false;realism=false;assert.equal(defense.passReadScore(read,cont),100);
  realism=true;p.set({decisionMaking:false});assert.equal(defense.passReadScore(read,cont),100);
  p.set({accuracy:false});assert.equal(p.get().decisionMaking,false);
  p.clear();assert.ok(defense.passReadScore(read,cont)<100);
  p.install();assert.equal(registrations,1);assert.equal(calls,6);
});
test('a failed hook registration leaves the native passing engine intact',()=>{
  const original=()=>100;
  const defense={passReadScore:original};
  const w=load('./expansion-passing.js',{RBDefense:defense,RBC27:{layer:()=>false}});
  assert.equal(defense.passReadScore,original);
  assert.equal(w.RBUPassing.status(),'waiting-for-engine');
});

test('intelligent penalties is a risk-only library with no duplicate enforcement hook',()=>{
  const p=load('./expansion-intelligent-penalties.js').RBUIntelligentPenalties;
  assert.equal(p.enforcePenalty,undefined);assert.equal(p.rollPenalty,undefined);assert.equal(p.install,undefined);
  assert.equal(p.status(),'risk-model-only');
  assert.equal(typeof p.calculateRisk('face-mask',{playerAttrs:{tackling:40,technique:40}}),'number');
});


test('playbook installs a layer over native passChance and uses the playbook call',()=>{
  let layerName=null;
  const defense={passChance:()=>0.5};
  const w=load('./playbook-system.js',{RBDefense:defense,RBC27:{layer:(name)=>{layerName=name;return true;},controller:()=>({gmlpossession:0,gmlquarter:1,gmlminutes:5,gmlseconds:0,gmlteam_score:[0,0]}),online:()=>false}});
  const p=w.RBUPlaybooks;
  assert.equal(layerName,'RBDefense.passChance');
  assert.equal(p.status(),'connected');
  const c={gmlpossession:0,gmlquarter:1,gmlminutes:5,gmlseconds:0,gmlteam_score:[0,0]};
  p.setOffense('air-raid');
  assert.ok(Math.abs(defense.passChance(1,10)-p.situation(c,1,10).passChance)<1e-9);
});

test('gameplay modules register real hooks on native methods',()=>{
  const defense={passReadScore:()=>1,tackleStrengthBonus:()=>1,receiverRead:()=>({quality:0,projectedSeparation:10}),applyOffenseBalance:()=>{},offenseRole:()=> 'blocker'};
  const hooked=[];
  function hook(name,owner,make){hooked.push(name);const key=name.split('.')[1];defense[key]=make(defense[key]);return true;}
  const rootRBC27={layer:(n)=>true,hook,online:()=>false,controller:()=>null};
  const c=load('./expansion-catching.js',{RBDefense:defense,RBC27:rootRBC27});
  assert.ok(hooked.includes('RBDefense.receiverRead'));
  assert.equal(c.RBUCatching.status(),'connected');
  let read=defense.receiverRead({gmlskill:8},[],[],{});
  assert.ok(read.quality>0);
  let hooked2=[];
  const rootRBC272={hook:(n,o,make)=>{hooked2.push(n);const key=n.split('.')[1];defense[key]=make(defense[key]);return true;},online:()=>false};
  const b=load('./expansion-blocking.js',{RBDefense:defense,RBC27:rootRBC272});
  assert.ok(hooked2.includes('RBDefense.applyOffenseBalance'));
  assert.equal(b.RBUBlocking.status(),'connected');
  const t=load('./expansion-tackling.js',{RBDefense:defense,RBC27:rootRBC27});
  assert.equal(t.RBUTackling.status(),'connected');
  assert.equal(defense.tackleStrengthBonus({gmlstrength:5},{gmlstrength:5},null,{}),1);
  const a=load('./expansion-passing.js',{RBDefense:defense,RBC27:rootRBC27});
  assert.equal(a.RBUPassing.status(),'connected');
});

function realignFixture(){
  const maps=[
    {uid:11,name:'North',conference:1},
    {uid:12,name:'South',conference:2},
    {uid:13,name:'East',conference:1},
    {uid:14,name:'West',conference:2},
    {uid:15,name:'Other tier',conference:3}
  ];
  const conferences=[{gmluid:1,gmltla:'A',gmlname:'A',gmltier:1},{gmluid:2,gmltla:'B',gmlname:'B',gmltier:1},{gmluid:3,gmltla:'C',gmlname:'C',gmltier:2}];
  const master={gmlco_mode:true,gmlteamlist:maps,gmlconferences:conferences,gmlmyteam_id:11,gmlyear:4};
  const window={RBC27:{master:()=>master},RBC27RealignmentCore:{SPECIAL:[]}};
  const flags={fail:false,saves:0};
  const document={createElement:()=>({}),head:{appendChild:()=>{}},body:{classList:{remove:()=>{}}}};
  vm.runInNewContext(readFileSync(new URL('./realign.js',import.meta.url),'utf8'),{
    window,document,setInterval:()=>{},console:{warn:()=>{}},
    ds_map_find_value:(m,k)=>m[k],ds_map_exists:(m,k)=>Object.hasOwn(m,k),ds_map_set:(m,k,v)=>{m[k]=v;},ds_map_delete:(m,k)=>{delete m[k];},
    ds_exists:(v,t)=>t===2?Array.isArray(v):!!v&&!Array.isArray(v),
    ds_list_size:l=>l.length,ds_list_find_value:(l,i)=>l[i],array_length:l=>l.length,yyInst:(_m,_o,v)=>v,
    gml_Script_s_savegame:()=>{flags.saves++;if(flags.fail)throw Error('test failure');}
  });
  return {api:window.RBC27Realign,length:window.RBC27SeasonLength,maps,flags,master};
}
test('native conference swaps save paired next-season moves and reject incompatible tiers',()=>{
  const f=realignFixture(),[a,b,c,d,e]=f.api.schools();
  assert.equal(f.api.swap(a,e),false);
  assert.equal(f.api.swap(a,b),true);
  assert.equal(f.flags.saves,1);
  const m=JSON.parse(f.maps[0].rb_conference_move)[0],n=JSON.parse(f.maps[1].rb_conference_move)[0];
  assert.equal(m.season,5);assert.equal(m.from,1);assert.equal(m.to,2);assert.equal(n.to,1);assert.equal(m.swap,n.swap);
  assert.equal(f.api.swap(a,d),false);
  assert.equal(f.api.swap(c,d),true);
  assert.equal(f.api.pending().length,2);
  assert.equal(f.api.cancel(m.swap),true);
  assert.equal(f.api.pending().length,1);
});
test('failed save rolls back both conference changes and cancellation',()=>{
  const f=realignFixture(),[a,b]=f.api.schools();
  f.flags.fail=true;assert.equal(f.api.swap(a,b),false);
  assert.equal(Object.hasOwn(f.maps[0],'rb_conference_move'),false);
  assert.equal(Object.hasOwn(f.maps[1],'rb_conference_move'),false);
  f.flags.fail=false;assert.equal(f.api.swap(a,b),true);
  const saved=f.maps.map(m=>m.rb_conference_move);
  f.flags.fail=true;assert.equal(f.api.cancel(f.api.pending()[0].tag),false);
  assert.deepEqual(f.maps.map(m=>m.rb_conference_move),saved);
  assert.equal(f.length.set(10),false);assert.equal(Object.hasOwn(f.maps[0],'rb_season_games'),false);
});
test('season length accepts only supported values and persists per-save',()=>{
  const f=realignFixture();
  assert.equal(f.length.set(7),false);
  assert.equal(f.length.set(10),true);assert.equal(f.length.get(),10);
  assert.equal(f.length.set(8),true);assert.equal(f.length.get(),8);
});
