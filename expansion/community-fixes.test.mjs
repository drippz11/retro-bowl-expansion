import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {menuDOM} from './menu-dom-fixture.mjs';
const run=(name,root)=>runInNewContext(readFileSync(new URL('./'+name,import.meta.url),'utf8'),{window:root,console});
test('practice uses valid menu selector, waits for its fixture, and clears on exit',()=>{
 const dom=menuDOM(),g={},fix={};let clicks=0,selector,tick;
 const menu=dom.document.createElement('div');menu.id='rbm';dom.document.body.appendChild(menu);
 menu.querySelector=s=>{selector=s;return s==='[data-row="3"]'?{click(){clicks++;}}:null;};
 const root={...dom,global:g,RBC27:{online:()=>false,controller:()=>null},setInterval:f=>{tick=f;return 1;}};
 run('practice-mode.js',root);const api=root.RBEPracticeMode;
 assert.equal(api.open(),true);dom.document.body.find(x=>x.textContent==='FREE PRACTICE (EXHIBITION)').click();
 assert.equal(selector,'[data-row="3"]');assert.equal(clicks,1);assert.equal(api.active(),false);
 Object.assign(g,{gmlexhibition:true,rbCollegeExhibition:true,gmlexh_fix:fix});
 tick();assert.equal(api.active(),true);
 g.gmlexhibition=false;tick();assert.equal(api.active(),false);
});
test('unavailable exhibition leaves practice inactive and shows error',()=>{
 const dom=menuDOM(),root={...dom,global:{},RBC27:{online:()=>false}};
 run('practice-mode.js',root);const api=root.RBEPracticeMode;api.open();
 dom.document.body.find(x=>x.textContent==='FREE PRACTICE (EXHIBITION)').click();
 assert.equal(api.active(),false);assert.equal(api.sessions(),0);
 assert.ok(dom.document.body.find(x=>x.textContent?.includes('Exhibition is not available')));
});
test('low lag overrides optional extras and restores the original preferences',()=>{
 const data=new Map(),effective={};
 const root={localStorage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)},RBUClassicBroadcast:{setStyle(){}},
 RBUBroadcastPresentation:{setEnabled:v=>effective.presentation=v},RBUPregame:{setEnabled:v=>effective.intro=v},
 RBUStatCommentary:{setEnabled:v=>effective.analyst=v},RBUStadiumAtmosphere:{setEnabled:v=>effective.crowd=v,setVolume(){}}};
 run('broadcast-settings.js',root);const settings=root.RBUBroadcastSettings;
 settings.setLowLag(true);assert.deepEqual(effective,{presentation:false,intro:false,analyst:false,crowd:false});
 assert.equal(settings.get().presentation,true);assert.equal(settings.get().lowLag,true);
 settings.setLowLag(false);assert.deepEqual(effective,{presentation:true,intro:true,analyst:true,crowd:true});
 settings.setLowLag(true);delete root.RBUBroadcastSettings;run('broadcast-settings.js',root);assert.equal(root.RBUBroadcastSettings.get().lowLag,true);assert.equal(effective.crowd,false);
});
test('packaged script paths ignore cache-busting suffixes',()=>{
 const workflow=readFileSync(new URL('../.github/workflows/pages.yml',import.meta.url),'utf8');
 assert.match(workflow,/urlsplit\(dict\(attrs\).get\("src", ""\)\).path/);
});
