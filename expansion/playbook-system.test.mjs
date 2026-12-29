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

test('every coaching philosophy is selectable and legacy saved values still work',()=>{
 const storage=new Map();
 const root={localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)}};
 runInNewContext(readFileSync(new URL('./playbook-system.js',import.meta.url),'utf8'),{window:root});
 const api=root.RBUPlaybooks;
 const off=api.offensive.map(x=>x.id),def=api.defensive.map(x=>x.id);
 for(const id of ['air-raid','spread','west-coast','pro-style','triple-option','power-run','pistol','run-and-shoot','rpo','balanced'])assert.ok(off.includes(id),id);
 for(const id of ['4-3','3-4','4-2-5','3-3-5','multiple','aggressive-blitz','tampa-2','bend-dont-break'])assert.ok(def.includes(id),id);
 assert.equal(off.length,10);assert.equal(def.length,8);
 assert.equal(api.setOffense('run-heavy'),true);assert.equal(api.get().offense,'power-run');
 assert.equal(api.setDefense('prevent'),true);assert.equal(api.get().defense,'bend-dont-break');
 assert.equal(api.setDefense('tampa-2'),true);assert.equal(api.situation(null,3,8).coverage,'cover2');
 assert.equal(api.setDefense('3-4'),true);assert.equal(api.situation(null,1,10).front,'3-4');
});

test('situational football uses score, clock, timeouts, field position and overtime',()=>{
 const storage=new Map();
 const root={localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)}};
 runInNewContext(readFileSync(new URL('./playbook-system.js',import.meta.url),'utf8'),{window:root});
 const api=root.RBUPlaybooks;
 assert.equal(api.setOffense('balanced'),true);assert.equal(api.setDefense('4-3'),true);
 const base={gmlpossession:0,gmlquarter:4,gmlteam_score:[14,14],gmlminutes:5,gmlseconds:0,gmlscrimmage:20,gmltimeouts:3,gmltimeouts_p2:3};
 const normal=api.situation(base,1,10);
 const trailing={...base,gmlminutes:1,gmlseconds:30,gmlteam_score:[14,21],gmltimeouts:0};
 const hurry=api.situation(trailing,1,10);
 const leading={...base,gmlminutes:1,gmlseconds:30,gmlteam_score:[21,14]};
 const protect=api.situation(leading,1,10);
 assert.ok(hurry.twoMinute&&hurry.tags.includes('two-minute'));assert.ok(hurry.passChance>normal.passChance);assert.ok(hurry.passChance>protect.passChance);
 assert.ok(protect.passChance<normal.passChance);
 const four={...base,gmlminutes:3,gmlseconds:0,gmlteam_score:[21,14]};
 assert.ok(api.situation(four,2,5).fourMinute);assert.ok(api.situation(four,2,5).passChance<normal.passChance);
 const red=api.situation({...base,gmlscrimmage:38},2,4);assert.ok(red.redZone&&red.tags.includes('red-zone'));
 const goal=api.situation({...base,gmlscrimmage:47},1,1);assert.ok(goal.goalLine);assert.equal(goal.formation,'goal-line');
 const fourth=api.situation(base,4,1);assert.ok(fourth.tags.includes('fourth-short'));assert.ok(fourth.passChance<api.situation(base,4,10).passChance);
 const twoPoint=api.situation(base,6,3);assert.ok(twoPoint.tags.includes('two-point'));assert.ok(twoPoint.passChance>=.20&&twoPoint.passChance<=.85);
 const ot=api.situation({...base,gmlquarter:5,gmlminutes:0,gmlseconds:25,gmlteam_score:[21,21]},2,8);assert.ok(ot.overtime);
 const hail=api.situation({...base,gmlquarter:2,gmlminutes:0,gmlseconds:5,gmlscrimmage:30},3,20);assert.ok(hail.hailMary);assert.equal(hail.passChance,.97);
 assert.equal(api.setOffense('triple-option'),true);assert.ok(api.situation(base,1,2).passChance<api.situation(trailing,1,2).passChance+.30);
 const info=api.readSituation({...base,gmlquarter:4,gmlminutes:0,gmlseconds:0},1,10);assert.equal(info.seconds,0);assert.equal(info.label,'normal');
});
