import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

test('situational playbooks change native pass-call probabilities without replacing engine logic',()=>{
 const storage=new Map();
 const root={localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},addEventListener(){}};
 runInNewContext(readFileSync(new URL('./playbook-system.js',import.meta.url),'utf8'),{window:root});
 const api=root.RBUPlaybooks;
 assert.equal(api.nativeChance(1,10),.78);
 assert.equal(api.nativeChance(3,1),.29);
 assert.equal(api.nativeChance(4,10),.95);
 assert.equal(api.recommendFormation(4,1,'balanced'),'goal-line');
 assert.equal(api.recommendFormation(3,12,'west-coast'),'trips');
 assert.equal(api.setOffense('air-raid'),true);
 assert.equal(api.setDefense('blitz'),true);
 const c={gmlpossession:0,gmlquarter:4,gmlteam_score:[7,21]};
 const rush=api.situation(c,2,3);
 assert.ok(rush.passChance<.97&&rush.passChance>=.10);
 assert.equal(rush.coverage,'man');
 assert.ok(api.situation(c,4,10).passChance>rush.passChance);
 assert.equal(api.setOffense('not-real'),false);
 assert.equal(api.setDefense('not-real'),false);
 assert.equal(api.situation(c,4,1).formation,'goal-line');
});
