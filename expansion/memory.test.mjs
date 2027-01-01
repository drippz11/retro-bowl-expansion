import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=f=>readFileSync(new URL('./'+f,import.meta.url),'utf8');

test('memory guard detects weak devices, clears probe keys and releases caches',()=>{
 const data=new Map([['__rbe_sc2_probe','1'],['__rbe_hof_probe','1'],['keep','1']]);
 const removed=[];
 let cacheCleared=0,badgesCleared=0,cleanupRan=0;
 const root={
  navigator:{deviceMemory:2,hardwareConcurrency:4},
  RBC27PerfMode:{on:()=>false},
  RBC27StadiumBuilder:{clearCache(){cacheCleared++;}},
  RBC27Logos:{clearBadges(){badgesCleared++;}},
  localStorage:{get length(){return data.size;},key:i=>[...data.keys()][i]??null,removeItem(k){removed.push(k);data.delete(k);}},
  addEventListener(){},document:{hidden:false,addEventListener(){}}
 };
 root.window=root;
 runInNewContext(read('expansion-perf.js'),{window:root,console});
 assert.equal(root.RBUPerf.memory.lowMemory(),true);
 root.RBUPerf.memory.register(()=>{cleanupRan++;});
 const out=root.RBUPerf.memory.cleanup();
 assert.equal(out.removedProbes,2);
 assert.deepEqual(Array.from(data.keys()),['keep']);
 assert.equal(cacheCleared,1);assert.equal(badgesCleared,1);assert.equal(cleanupRan,1);
 root.navigator.deviceMemory=8;root.navigator.hardwareConcurrency=8;
 root.RBC27PerfMode.on=()=>true;assert.equal(root.RBUPerf.memory.lowMemory(),true);
 root.RBC27PerfMode.on=()=>false;assert.equal(root.RBUPerf.memory.lowMemory(),false);
});

test('club badge canvases use bounded resolution and can be cleared',()=>{
 const root={navigator:{deviceMemory:8,hardwareConcurrency:8},RBC27PerfMode:{on:()=>false},document:{createElement(){}}};
 root.window=root;
 runInNewContext(read('logos.js'),{window:root,console});
 assert.equal(root.RBC27Logos.canvasCap(),384,'normal devices no longer retain 512px canvases');
 root.navigator.deviceMemory=2;
 assert.equal(root.RBC27Logos.canvasCap(),160,'weak devices retain much smaller canvases');
 assert.equal(typeof root.RBC27Logos.clearBadges,'function');
});

test('world view load removes its stale localStorage duplicate and writes through the save field',()=>{
 const legacy='rbe-world-view-v1';
 const storage=new Map([[legacy,JSON.stringify({version:1,settings:{campusView:true,cityView:false},layouts:{}})]]);
 const removed=[];let written=null,field=null;
 const root={
  RBC27:{saveFields:{add:(k,v)=>{field=v;},writeNow:fn=>{fn({string:(k,v)=>{if(v)written=v;}});return true;}},master:()=>({gmlco_mode:true,gmlqb_mode:0,gmlyear:1}),online:()=>false},
  localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>{removed.push(k);storage.delete(k);}},
  setTimeout:fn=>{fn();return 1;}
 };
 root.window=root;
 runInNewContext(read('world-view.js'),{window:root,console});
 assert.ok(field);
 const io=text=>({string(k,v){return v?text:(text||'');}});
 field.load(io(JSON.stringify({version:1,settings:{campusView:true,cityView:false},layouts:{}})));
 assert.ok(removed.includes(legacy),'stale device copy is removed after save-field load');
 assert.equal(root.RBEWorldView.get().settings.campusView,true);
 root.RBEWorldView.settings({cityView:true});
 assert.ok(written&&written.includes('"cityView":true'),'persist writes through saveFields.writeNow');
 assert.equal(storage.has(legacy),false,'no duplicate localStorage copy is recreated');
 const nfl=read('nfl-franchise.js');
 for(const marker of ["LEGACY_KEY='rbu-franchise-prefs-v1'","localStorage?.removeItem?.(LEGACY_KEY)","writeNow"])assert.ok(nfl.includes(marker),marker);
});
