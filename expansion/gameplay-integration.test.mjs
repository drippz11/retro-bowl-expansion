import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
function load(name) {
  const store=new Map();
  const window={localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)}};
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
