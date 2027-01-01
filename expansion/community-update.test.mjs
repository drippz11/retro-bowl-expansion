import test from 'node:test';
import assert from 'node:assert/strict';
import {menuDOM} from './menu-dom-fixture.mjs';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
function boot(store=new Map()){
 const window=menuDOM(),body=window.document.body;
 window.localStorage={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k),removeItem:k=>store.delete(k)};
 for(const name of ['historical-moments','expansion-league-creator','feature-hub'])
  runInNewContext(readFileSync(new URL(name+'.js',import.meta.url),'utf8'),{window});
 return {window,body,hub:window.RBEFeatureHub,click:t=>body.find(e=>e.textContent===t).click()};
}
test('local JUCO league and low effects survive reload',()=>{
 const store=new Map(),{hub,click,body}=boot(store);
 hub.guide();click('OPEN PERFORMANCE');click('LOW EFFECTS • OFF');click('BACK');
 hub.guide();click('OPEN CUSTOM LEAGUES');
 const level=body.find(e=>e.tagName==='select');level.value='Community college';level.onchange();
 const grid=body.find(e=>e.className==='club-grid');
 for(const team of grid.children.slice(0,4)) team.click();
 assert.equal(body.find(e=>e.tagName==='strong'&&e.textContent==='4 / 16')?.textContent,'4 / 16');
 body.find(e=>e.tagName==='input').value='Kansas';click('CREATE LEAGUE');
 for(let i=0;i<6;i++)body.find(e=>e.textContent?.startsWith('SIM •')).click();
 const reload=boot(store);
 assert(reload.hub.lowEffects);
 const l=reload.window.RBULeagueCreator.list()[0];
 assert.equal(l.games.length,6);assert.equal(l.clubs[0].name,'Butler Community College');
});
test('drive challenges inject, track a lost drive and open the next picker',()=>{
 const {window,body,hub,click}=boot(),api=window.RBUHistoricalMoments;
 const menu=body.appendChild(window.document.createElement('div'));menu.id='rbm';
 menu.getClientRects=()=>[];
 assert.equal(api.driveChallenges().length,8);
 for(const sc of api.driveChallenges()){
  const c={gmlteam_score:[0,0]};
  assert(api.injectController(c,api.getCatalogScenario(sc.id)));
  hub.trackMoment(c,sc);c.gmlpossession=1;hub.update();
 }
 menu.getClientRects=()=>[{}];hub.update();
 assert(body.find(e=>e.textContent==='YOU FAILED'));
 click('TRY A NEW MOMENT');assert(body.find(e=>e.textContent==='HISTORIC MOMENTS'));
});
test('throwback selection never uses a future upload',()=>{
 const api=boot().window.RBULeagueCreator;
 const old='data:image/png;base64,YQ==',current='data:image/png;base64,Yg==';
 api.add({id:'hs',name:'Test',level:'High school',clubs:[{name:'Mays',logos:{2009:old,2025:current}},{name:'Therrell',logos:{}}]});
 assert.equal(api.logoFor('Mays',2008),null);
 assert.equal(api.logoFor('MAYS',2011),old);
 assert.equal(api.logoFor('Mays',2026),current);
 assert.equal(api.logoFor('Mays',2026,'NFL'),null);
});
test('Practice waits for the engine and uses native Exhibition when the menu tile is missing',()=>{
 const {window,body,click}=boot(),ticks=[];
 window.setInterval=f=>ticks.push(f);
 window.RBC27Home={state:{ready:false}};
 window.global={};let calls=0;
 const button=body.appendChild(window.document.createElement('button'));
 button.id='rbh-play-exhibition';
 button.onclick=()=>{calls++;Object.assign(window.global,{gmlexhibition:true,rbCollegeExhibition:true,gmlexh_fix:{}});};
 runInNewContext(readFileSync(new URL('practice-mode.js',import.meta.url),'utf8'),{window});
 window.RBEPracticeMode.open();click('FREE PRACTICE (EXHIBITION)');
 assert.equal(calls,0);window.RBC27Home.state.ready=true;
 for(let i=0;i<3;i++)ticks.forEach(f=>f());
 assert.equal(calls,1);assert.equal(window.RBEPracticeMode.active(),true);
});
test('historic finish recovers when the controller disappears without returning home',()=>{
 const window=menuDOM();let time=1000,reloads=0,queued=null;
 window.location={reload(){reloads++;}};
 window.sessionStorage={getItem:()=>null,removeItem(){},setItem:(k,v)=>queued=JSON.parse(v)};
 for(const file of ['historical-moments','feature-hub'])
  runInNewContext(readFileSync(new URL(file+'.js',import.meta.url),'utf8'),{window,Date:class extends Date{static now(){return time;}}});
 const sc=window.RBUHistoricalMoments.driveChallenges()[0],c={gmlteam_score:[0,0]};
 window.RBUHistoricalMoments.injectController(c,sc);
 let live=c;window.RBC27={controller:()=>live};
 const hub=window.RBEFeatureHub;hub.trackMoment(c,sc);hub.update();
 c.gmlseconds=0;live=null;hub.update();time+=6100;hub.update();
 const body=window.document.body;
 assert(body.find(e=>e.textContent==='YOU FAILED'));
 body.find(e=>e.textContent==='TRY AGAIN').click();
 assert.equal(reloads,1);assert.equal(queued.id,sc.id);
});
