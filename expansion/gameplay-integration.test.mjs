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
