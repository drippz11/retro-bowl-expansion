import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {menuDOM} from './menu-dom-fixture.mjs';
const read=f=>readFileSync(new URL('./'+f,import.meta.url),'utf8');
const run=(file,root)=>runInNewContext(read(file),{window:root,console});
function setup(side='college',year=2009){
 const dom=menuDOM(),master={gmlco_mode:true,gmlyear:1};let fields;
 const root={...dom,global:{},RBC27:{master:()=>master,online:()=>false,saveFields:{add:(_,f)=>fields=f}},RBC27CoachMode:{saved:()=>({side,year}),historicalYear:()=>year}};
 run('coach-eras.js',root);run('dynasty-rules.js',root);run('historical-moments.js',root);run('feature-hub.js',root);
 return {root,fields,hub:root.RBEFeatureHub,body:root.document.body,rules:root.RBUDynastyRules,master};
}
test('mandatory new coach rules use actual saved year and can opt out of historical adapters',()=>{
 const {root,hub,body,rules,fields,master}=setup();assert.equal(rules.needsSetup(),false);
 fields.fresh();assert.equal(rules.needsSetup(),true);assert.equal(hub.setup('college'),true);
 assert.ok(body.find(e=>e.textContent==='CHOOSE YOUR RULES'));assert.ok(body.find(e=>e.textContent==='BCS'));
 body.find(e=>e.textContent==='SELECT NATIVE RULES').click();body.find(e=>e.textContent==='START COACH MODE').click();
 assert.equal(rules.needsSetup(),false);assert.equal(rules.state().collegePolicy,'modern');assert.equal(rules.collegeOvertime(),null);assert.equal(body.children.length,0);
 run('historical-postseason.js',root);master.gmlyear=10;assert.equal(root.RBUHistoricalPostseason.sizeFor(master),null);
 let value='';const io={string:(k,v)=>v!==''?(value=v):value};fields.save(io);fields.fresh();fields.load(io);assert.equal(rules.state().collegePolicy,'modern');assert.equal(rules.needsSetup(),false);
});
test('NFL new-save era choices apply overtime policy; year labels remain valid after 2026',()=>{
 const {hub,body,rules,fields,master}=setup('nfl',2012);fields.fresh();assert.equal(hub.setup('nfl'),true);body.find(e=>e.textContent==='START COACH MODE').click();
 assert.equal(rules.state().mode,'yearly');assert.equal(rules.nflOT(false).minutes,15);assert.equal(rules.nflOT(false).possession,'modified');
 master.gmlyear=25;assert.ok(hub.overview('college',2036,'era').length);
});
test('feature guide and historical catalog browse without pretending exact moments are playable',()=>{
 const {hub,body}=setup();assert.equal(hub.guide(),true);assert.ok(body.find(e=>e.textContent==='HISTORIC MOMENTS'));
 body.find(e=>e.textContent==='BROWSE MOMENTS').click();assert.ok(body.find(e=>e.textContent==='HISTORIC MOMENTS'));
 assert.ok(body.find(e=>e.textContent==='The Minneapolis Miracle'));assert.ok(body.find(e=>e.textContent==='OPEN EXHIBITION SETUP'));
 assert.ok(body.find(e=>typeof e.textContent==='string'&&e.textContent.includes('not yet wired')));
 const filter=body.find(e=>e.attrs['aria-label']==='Filter historical moments');filter.value='college';filter.onchange();assert.equal(body.find(e=>e.textContent==='The Minneapolis Miracle'),null);assert.ok(body.find(e=>e.textContent?.includes('Rose Bowl')));
 hub.close();assert.equal(body.children.length,0);
});
test('production workflow ships and tests feature hub',()=>{
 const pages=readFileSync(new URL('../.github/workflows/pages.yml',import.meta.url),'utf8');
 assert.match(pages,/cp expansion\/feature-hub.js/);assert.match(pages,/js\/expansion-feature-hub.js/);assert.match(pages,/node --test expansion\/feature-hub.test.mjs/);
 const patch=read('patch-coach-year.mjs');assert.match(patch,/RBUDynastyRules\?\.markSetup/);
});

test('standalone practice uses a temporary fixture and consumes exactly one sandbox launch',()=>{
 const g={},m={},ticks=[];let plays=0;
 const teams=[{uid:142},{uid:36}],fix={away_team:142,home_team:36};
 const root={global:g,RBC27:{master:()=>m,online:()=>false},
  document:{getElementById:()=>({querySelector:()=>({click(){Object.assign(g,{gmlexhibition:true,rbCollegeExhibition:true,gmlexh_fix:fix});}})})},
  setInterval:f=>{ticks.push(f);return 1},ds_map_find_value:(map,k)=>map?.[k],
  room_get_name:()=> 'rm_exhibition',g_pBuiltIn:{get_current_room:()=>1},
  gml_Script_s_set_up_uniforms_exhibition:()=>{m.gmlteam=teams;},
  gml_Script_btn_click_Exhibition_Play:()=>{plays++;},
  RBUExhibitionYearUI:{cancelMoment(){},loadSelected:()=>({ok:true})}};
 run('practice-mode.js',root);const api=root.RBEPracticeMode;
 assert.equal(api.launchSandbox(),true);ticks[0]();assert.equal(plays,1);assert.equal(api.venueActive(),true);
 const c={gmlteam:teams};
 assert.equal(api.beginSandbox(c),true);assert.equal(c.gmlscrimmage,-25);assert.equal(c.gmldown,1);assert.equal(c.gmlyards,10);assert.equal(c.rbExpansionSandbox,true);
 assert.equal(api.beginSandbox(c),false);assert.equal(api.sessions(),1);
 root.RBC27.controller=()=>c;assert.equal(api.active(),true);assert.equal(api.venueActive(),true);
 let formations=0,exits=0;
 root.gml_Script_s_set_up_play=(controller,other,forced)=>{assert.equal(controller,c);assert.equal(forced,true);formations++;};
 root.gml_Script_btn_response_quit_exhibition_confirm=(controller)=>{assert.equal(controller,c);exits++;g.gmlexhibition=false;};
 const settings={down:3,distance:7,ballPosition:88,possession:1,quarter:4,minutes:3,seconds:10,scoreAway:21,scoreHome:14,timeouts:2};
 root.RBUPracticeSettings={validateSettings:x=>x,get:()=>settings,set:()=>{}};
 c.gmlrunning_play=true;assert.equal(api.applySituation(settings).ok,false);assert.equal(formations,0);
 c.gmlrunning_play=false;assert.equal(api.applySituation(settings).ok,true);assert.equal(c.gmlscrimmage,38);assert.equal(c.gmldown,3);assert.equal(formations,1);
 root.RBC27.online=()=>true;assert.equal(api.exitPractice().ok,false);assert.equal(exits,0);
 root.RBC27.online=()=>false;assert.equal(api.exitPractice().ok,true);assert.equal(exits,1);
 assert.equal(api.active(),false);assert.equal(api.venueActive(),false);
});

test('NFL roster archive opens from Explore Features and shows an all-time lineup',async()=>{
 const {root,hub,body}=setup();
 const fetches=[];
 root.fetch=async path=>{
  fetches.push(path);
  return {ok:true,json:async()=>path.endsWith('-index.json')?{'1967':25}:{
   season:1967,teams:[{id:'LAR',name:'Los Angeles Rams',players:[[1,'Roman Gabriel','QB',70,null]]}]
  }};
 };
 root.RBUAllTime={
  async loadTeamPool(ref){assert.equal(ref,'nfl:LA');},
  build(ref,method){assert.equal(ref,'nfl:LA');assert.equal(method,'best-season');return {
   players:[{first:'Roman',last:'Gabriel',pos:'QB',season:1967}]
  };}
 };
 hub.guide();
 body.find(e=>e.textContent==='OPEN NFL ROSTER ARCHIVE').click();
 const shell=body.find(e=>e.className==='fh-shell');
 shell.isConnected=true;
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(fetches,['js/nfl-roster-archive-index.json','js/nfl-roster-archive-1967.json']);
 assert.ok(body.find(e=>e.textContent==='Roman Gabriel'));
 body.find(e=>e.textContent==='VIEW ALL-TIME LINEUP').click();
 await new Promise(resolve=>setImmediate(resolve));
 assert.ok(body.find(e=>e.textContent==='QB · 1967'));
});

test('coaching staff tool opens from Explore Features only in an active Coach Mode dynasty',()=>{
 const {root,hub,body}=setup();
 let opened=0;root.RBUCoachingStaff={open(){opened++;return true;}};
 hub.guide();
 const card=body.find(e=>e.textContent==='OPEN COACHING STAFF');assert.ok(card);
 card.click();assert.equal(opened,1);assert.equal(body.children.length,0);
 root.RBUCoachingStaff={open(){opened++;return false;}};
 hub.guide();body.find(e=>e.textContent==='OPEN COACHING STAFF').click();
 assert.equal(opened,2);
 assert.ok(body.find(e=>e.textContent==='Coaching Staff is available in an active Coach Mode dynasty.'));
 assert.ok(body.find(e=>e.className==='rbe-feature-hub').open);
 hub.close();
});

test('stadium builder opens from Explore Features only in an active Coach Mode dynasty',()=>{
 const {root,hub,body}=setup();
 let opened=0;root.RBC27StadiumBuilder={open(){opened++;return true;}};
 hub.guide();
 const card=body.find(e=>e.textContent==='OPEN STADIUM BUILDER');assert.ok(card);
 card.click();assert.equal(opened,1);assert.equal(body.children.length,0);
 root.RBC27StadiumBuilder={open(){opened++;return false;}};
 hub.guide();body.find(e=>e.textContent==='OPEN STADIUM BUILDER').click();
 assert.equal(opened,2);
 assert.ok(body.find(e=>e.textContent==='Stadium Builder is available in an active Coach Mode dynasty.'));
 assert.ok(body.find(e=>e.className==='rbe-feature-hub').open);
 hub.close();
});

test('penalty settings are reachable from Explore Features',()=>{
 const {root,hub,body}=setup();
 let opened=0;root.RBUPenaltySystem={show(){opened++;}};
 hub.guide();body.find(e=>e.textContent==='OPEN PENALTIES').click();
 assert.equal(opened,1);assert.equal(body.children.length,0);
});

test('coach tools stay out of home categories',()=>{
 const {hub,body}=setup();
 hub.guide('HISTORY');
 for(const label of ['OPEN COLLEGE GAMEDAY','OPEN GAME STUDIO','OPEN UNIFORM DESIGNER']){
  assert.ok(!body.find(e=>e.textContent===label));
 }
 assert.ok(body.find(e=>e.textContent==='OPEN NFL HISTORY ARCHIVE'));
 hub.close();
});

test('real penalty settings dialog opens from the modal feature guide and closes cleanly',()=>{
 const {root,hub,body}=setup();run('expansion-penalty-system.js',root);
 hub.guide();body.find(e=>e.textContent==='OPEN PENALTIES').click();
 const dialog=body.find(e=>e.id==='rbps-overlay');
 assert.ok(dialog);assert.equal(dialog.tagName,'dialog');assert.equal(dialog.open,true);
 assert.equal(body.find(e=>e.className==='rbe-feature-hub'),null);
 assert.ok(dialog.find(e=>e.textContent==='Play clock enabled'));
 assert.ok(dialog.find(e=>e.textContent==='All penalty types (off = delay of game only)'));
 assert.ok(dialog.find(e=>e.textContent==='Referee signal on penalty card'));
 dialog.find(e=>e.textContent==='CLOSE').click();
 assert.equal(body.children.length,0);
});

test('failed penalty opening leaves the feature guide visible with retry feedback',()=>{
 const {root,hub,body}=setup();root.RBUPenaltySystem={show:()=>false};
 hub.guide();body.find(e=>e.textContent==='OPEN PENALTIES').click();
 assert.ok(body.find(e=>e.textContent==='Could not open penalty settings. Please retry.'));
 assert.ok(body.find(e=>e.className==='rbe-feature-hub').open);
});
