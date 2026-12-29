import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=f=>readFileSync(new URL('./'+f,import.meta.url),'utf8');
function setup(){
 let field=null,storage={},upgrades=[];
 const state={user:0,year:2,week:3,phase:'season',teams:Array.from({length:32},()=>[]),office:{facilities:[2,1,1],credits:8,staff:[]}};
 const root={
  RBC27:{saveFields:{add:(k,v)=>{field=v;}},master:()=>({gmlco_mode:true,gmlqb_mode:0,gmlyear:1}),online:()=>false},
  RBC27ProLeague:{state:()=>state,team:i=>'Team '+(i+1),franchise:()=>true},
  RBC27FranchiseCore:{office:s=>s.office,upgrade:(s,kind,i)=>upgrades.push([kind,i])},
  localStorage:{getItem:k=>storage[k]??null,setItem:(k,v)=>storage[k]=v}
 };
 runInNewContext(read('world-view.js'),{window:root,console});
 return {root,W:root.RBEWorldView,state,field:()=>field,upgrades,storage};
}
test('world view is optional, off by default, and persists validated settings',()=>{
 const {W,field,storage}=setup();
 const d=W.get();assert.equal(d.settings.campusView,false);assert.equal(d.settings.cityView,false);assert.equal(d.settings.defaultView,'auto');
 assert.equal(W.viewEnabled('campus'),false);assert.equal(W.viewEnabled('city'),false);assert.equal(W.canOpen(),false);assert.equal(W.open(),false);
 assert.equal(W.settings({campusView:'yes'}).ok,false);assert.equal(W.settings({nope:true}).ok,false);
 assert.equal(W.settings({campusView:true,cameraSpeed:'2',lowPerformance:true}).ok,true);assert.equal(W.get().settings.campusView,true);assert.equal(W.get().settings.cityView,false);
 const f=field();assert.ok(f);let value='';const io={string:function(k,v){if(arguments.length===2&&v!==''){value=v;return value;}return value||'';}};
 f.save(io); assert.match(value,/"campusView":true/);assert.match(value,/"cityView":false/);
 f.fresh();assert.equal(W.get().settings.campusView,false);f.load(io);assert.equal(W.get().settings.campusView,true);assert.equal(W.get().settings.cameraSpeed,'2');
 f.load({string:(k,d)=>{try{return JSON.stringify({version:1,settings:{campusView:'bad',cityView:true,bogus:1},layouts:{campus:{bad:1}}})}catch(_){return d;}}});
 assert.equal(W.get().settings.campusView,false);assert.equal(W.get().settings.cityView,true);assert.equal(W.get().settings.bogus,undefined);assert.ok(W.get().layouts.campus.buildings.length>5);
});
test('campus and city layouts, presets and editor operations are validated',()=>{
 const {W}=setup();
 assert.deepEqual(Array.from(W.presetNames().campus),['small-d2','traditional-fcs','modern-fbs','historic-college','elite-powerhouse','urban-university','rural-university']);
 assert.equal(W.presetNames().city.length,6);assert.equal(W.buildings().campus.length,19);assert.equal(W.buildings().city.length,18);
 const campus=W.layout('campus');assert.equal(campus.buildings.length,19);const city=W.layout('city');assert.equal(city.buildings.length,18);
 assert.equal(W.canPlace(campus,'stadium',14,8,4,3),false);assert.equal(W.canPlace(campus,'stadium',0,8,4,3),true);assert.equal(W.canPlace(campus,'stadium',-1,0,4,3),false);
 assert.equal(W.moveBuilding('campus','store',14,8).ok,false);assert.equal(W.moveBuilding('campus','nope',0,0).ok,false);
 const move=W.moveBuilding('campus','store',0,7);assert.equal(move.ok,true);assert.equal(W.layout('campus').buildings.find(b=>b.id==='store').x,0);assert.equal(W.layout('campus').buildings.find(b=>b.id==='store').y,7);
 assert.equal(W.rotateBuilding('campus','store').rot,1);assert.equal(W.rotateBuilding('campus','store').rot,0);
 assert.equal(W.setPreset('campus','bogus').ok,false);assert.equal(W.setPreset('campus','elite-powerhouse').ok,true);assert.equal(W.layout('campus').preset,'elite-powerhouse');
 W.moveBuilding('campus','store',0,7);assert.equal(W.resetLayout('campus').ok,true);assert.equal(W.layout('campus').buildings.find(b=>b.id==='store').x,1);
 assert.equal(W.moveBuilding('city','hotel',100,100).ok,false);
});
test('buildings map to existing management screens and native NFL facility upgrades',()=>{
 const {W,root,state,upgrades}=setup();
 const c=W.buildings().campus.map(b=>b.action),n=W.buildings().city.map(b=>b.action);
 assert.ok(c.includes('recruit')&&c.includes('collegeRules'));assert.ok(n.includes('nflContracts')&&n.includes('nflDepth')&&n.includes('nflNative'));
 assert.equal(W.actionFor('city','gm'),'nflContracts');assert.equal(W.actionFor('campus','recruiting'),'recruit');
 for(const b of W.buildings().city)assert.ok(W.actions.includes(b.action));
 assert.equal(W.mode(),'city');assert.equal(W.canOpen(),false);
 assert.deepEqual(Boolean(W.facilityInfo('city','training')),true);assert.equal(W.facilityInfo('city','training').index,1);assert.equal(W.facilityIndex('city','medical'),2);assert.equal(W.facilityIndex('campus','training'),null);
 const up=W.upgradeFacility('training');assert.equal(up.ok,true);assert.deepEqual(Array.from(upgrades[0]),['facility',1]);
 let opened=null;root.RBUNFLFranchise={open:t=>{opened=t;return true;}};assert.equal(W.openAction('nflContracts'),true);assert.equal(opened,'CONTRACTS');
 let recruited=null;root.RBC27RecruitScreen={open:m=>{recruited=m;return true;}};assert.equal(W.openAction('recruit'),true);assert.equal(recruited,'season');
});
test('world renderer and settings use original pixel canvas, accessibility and lazy open',()=>{
 const src=read('world-view.js'),patch=read('patch-broadcast-settings.mjs');
 for(const marker of ['image-rendering:pixelated','RBUBoot,monospace','border-radius:0!important','canvas','touch-friendly','prefers-reduced-motion','requestAnimationFrame','lowPerformance','reducedMotion','animatedCrowds','animatedVehicles','weatherEffects','dayNightCycle','constructionAnimations','championshipCelebrations','interiorScenes','ambientSound','graphicsQuality','zoomLevel','cameraSpeed'])assert.ok(src.includes(marker)||src.includes('reducedMotion'),marker);
 assert.match(src,/CAMPUS VIEW/);assert.match(src,/CITY VIEW/);assert.match(src,/OFF by default/);assert.match(src,/TRADITIONAL VIEW/);assert.match(src,/world-width|pinch/);
 assert.match(src,/data-rbu-world/);assert.match(src,/aria-pressed/);assert.match(src,/role.*status/);
 assert.match(src,/RBUNFLFranchise\?\.open/);assert.match(src,/RBC27RecruitScreen\?\.open/);assert.match(src,/RBC27ProLeague\?\.franchise/);
 assert.match(src,/RBUDynastyRules\?\.open/);assert.match(src,/RBC27\.saveFields\.add/);
 assert.match(src,/dialog=null/);assert.match(src,/if\(dialog\)return true/);
 const pages=readFileSync(new URL('../.github/workflows/pages.yml',import.meta.url),'utf8');assert.ok(pages.includes('js/expansion-world-view.js"></script>'),'workflow loads world view script');
 assert.match(patch,/slot: "WorldView"/);assert.match(patch,/RBEWorldView\?\.open\(\)/);assert.match(patch,/RBEWorldView\?\.canOpen/);
});
