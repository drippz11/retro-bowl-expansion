import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const load=(file,root)=>runInNewContext(readFileSync(new URL('./'+file,import.meta.url),'utf8'),{window:root});
test('historical rules boundary and save-scoped switch',()=>{
 let fields,year=1,storage={};const root={RBC27:{online:()=>false,master:()=>({gmlyear:year,gmlco_mode:true}),saveFields:{add:(_,v)=>fields=v}},RBC27CoachMode:{saved:()=>({year:2009}),historicalYear:()=>2009}};
 load('dynasty-rules.js',root);const a=root.RBUDynastyRules;
 assert.equal(a.timeline(2009).college.postseason,'BCS');assert.equal(a.timeline(2020).college.nil,false);assert.equal(a.timeline(2021).college.nil,true);
 assert.equal(a.timeline(2012).nfl.regularPossession,'modified');assert.equal(a.timeline(2022).nfl.postseasonPossession,'both');assert.equal(a.timeline(2025).nfl.regularPossession,'both');
 assert.equal(a.nflOT(false),null);assert.equal(a.set({version:1,mode:'yearly'}),true);assert.equal(a.nflOT(false).minutes,15);assert.equal(a.nflOT(false).possession,'sudden');year=9;assert.equal(a.nflOT(false).minutes,10);
 const io={string(k,v){if(arguments.length===2&&v!==''){storage[k]=v;return v;}return storage[k]||'';}};
 a.set({version:1,mode:'custom',custom:{regularOT:7,regularPossession:'both'}});assert.equal(a.nflOT(false).minutes,7);fields.save(io);fields.fresh();assert.equal(a.nflOT(false),null);fields.load(io);assert.equal(a.nflOT(false).minutes,7);
 root.RBC27.online=()=>true;assert.equal(a.nflOT(false),null);assert.equal(a.set({version:1,mode:'yearly'}),false);
});
test('historical college Coach Mode chooses overtime rules by season year',()=>{
 const master={gmlyear:1,gmlco_mode:true};let savedYear=2018,side='college';
 const root={global:{},RBC27:{online:()=>false,master:()=>master,saveFields:{add:()=>{}}},RBC27CoachMode:{saved:()=>({side,year:savedYear}),historicalYear:()=>savedYear}};
 load('coach-eras.js',root);load('dynasty-rules.js',root);const a=root.RBUDynastyRules;
 assert.equal(a.timeline(2024).college.postseasonFormat.id,'cfp12');
 assert.equal(a.timeline(2024).college.overtime.alternatingTwoPointFrom,3);
 assert.equal(a.timeline(2024).college.fcsPlayoffFormat.teams,24);
 assert.equal(a.timeline(2024).college.d2PlayoffFormat.teams,28);
 assert.equal(a.timeline(2009).college.postseason,'BCS');
 // 2018: PAT choice through OT 2, forced two from OT 3, no shootout.
 assert.equal(a.collegeOvertime().year,2018);
 assert.equal(a.collegeOtPatChoice(2),true);assert.equal(a.collegeOtPatChoice(3),false);
 assert.equal(a.collegeOtForcedTwo(2),false);assert.equal(a.collegeOtForcedTwo(3),true);
 assert.equal(a.collegeOtShootout(4),false);assert.equal(a.collegeOtShootout(5),false);
 // 2019-2020: shootout starts at OT 5.
 savedYear=2019;assert.equal(a.collegeOtShootout(4),false);assert.equal(a.collegeOtShootout(5),true);
 // 2021+: forced two from OT 2, shootout starts at OT 3.
 savedYear=2021;assert.equal(a.collegeOtPatChoice(1),true);assert.equal(a.collegeOtPatChoice(2),false);
 assert.equal(a.collegeOtForcedTwo(2),true);assert.equal(a.collegeOtShootout(2),false);assert.equal(a.collegeOtShootout(3),true);
 // A 2018 start advances with the dynasty season: season 4 is 2021.
 savedYear=2018;master.gmlyear=4;assert.equal(a.collegeOvertime().year,2021);assert.equal(a.collegeOtShootout(3),true);
 master.gmlyear=1;
 // Modern starts, exhibition games, NFL side and high school mode keep native rules.
 savedYear=2026;assert.equal(a.collegeOvertime(),null);assert.equal(a.collegeOtShootout(3),undefined);assert.equal(a.collegeOtPatChoice(2),undefined);
 savedYear=2021;root.global.gmlexhibition=true;assert.equal(a.collegeOvertime(),null);
 root.global.gmlexhibition=false;root.global.rbCollegeExhibition=true;assert.equal(a.collegeOvertime(),null);
 root.global.rbCollegeExhibition=false;side='nfl';assert.equal(a.collegeOvertime(),null);
 side='college';master.rbHS=true;assert.equal(a.collegeOvertime(),null);
});
test('NFL historical opening rejects incomplete or duplicate players',()=>{
 const teams=Array.from({length:32},(_,t)=>Array.from({length:24},(_,i)=>[t+':'+i,'Player '+t+' '+i,'Player',25]));
 const root={RBUNFLRosterIndex:{2009:teams}};load('nfl-history.js',root);
 assert.equal(root.RBUNFLHistory.years()[0],2009);assert.equal(root.RBUNFLHistory.opening(2009)[31].length,24);
 teams[1][0]=teams[0][0];assert.equal(root.RBUNFLHistory.opening(2009),null);
});

test('league rules entry is available only in active Coach Mode options, not the home overlay',()=>{
 let room='rm_options',home=null,saved={side:'college',year:2017};
 const master={gmlco_mode:true,gmlyear:1};
 const root={RBC27:{online:()=>false,master:()=>master},RBC27CoachMode:{saved:()=>saved,historicalYear:()=>2017},
  g_pBuiltIn:{get_current_room:()=>1},room_get_name:()=>room,
  document:{getElementById:id=>id==='rbc-home'?home:null},getComputedStyle:e=>({visibility:e.visibility||'visible'})};
 load('dynasty-rules.js',root);const a=root.RBUDynastyRules;
 assert.equal(a.canOpen(),true);
 room='rm_options_2';assert.equal(a.canOpen(),true);
 home={hidden:false,getClientRects:()=>[{}]};assert.equal(a.canOpen(),false);assert.equal(a.open(),false);
 home.hidden=true;assert.equal(a.canOpen(),true);
 home.hidden=false;home.visibility='hidden';assert.equal(a.canOpen(),true);
 home=null;room='rm_game';assert.equal(a.canOpen(),false);
 room='rm_options';master.gmlqb_mode=1;assert.equal(a.canOpen(),false);
 master.gmlqb_mode=0;root.global={gmlexhibition:true};assert.equal(a.canOpen(),false);
 root.global={};root.RBC27.online=()=>true;assert.equal(a.canOpen(),false);
 root.RBC27.online=()=>false;saved=null;assert.equal(a.canOpen(),false);
});
test('league rules uses the native settings row, not a floating launcher',()=>{
 const patch=readFileSync(new URL('./patch-broadcast-settings.mjs',import.meta.url),'utf8');
 const script=readFileSync(new URL('./dynasty-rules.js',import.meta.url),'utf8');
 assert.match(patch,/slot: "DynastyRules"/);
 assert.match(patch,/x: RIGHT_X, y: DAY_Y\[4\]/);
 assert.match(patch,/RBUDynastyRules\?\.canOpen\(\)/);
 assert.doesNotMatch(script,/button\.textContent='DYNASTY RULES'/);
});

test('2009 SEC preset restores twelve members and queues only the four Big 12 departures',()=>{
 const root={RBC27:{online:()=>false,master:()=>({gmlco_mode:true,gmlyear:1})},RBC27CoachMode:{saved:()=>({side:'college',year:2009}),historicalYear:()=>2009}};
 load('dynasty-rules.js',root);const a=root.RBUDynastyRules;
 const rows=[[138,'Alabama'],[139,'Arkansas'],[140,'Auburn'],[141,'Florida'],[142,'Georgia'],[143,'Kentucky'],[144,'LSU'],[145,'Mississippi State'],[147,'Ole Miss'],[148,'South Carolina'],[149,'Tennessee'],[151,'Vanderbilt'],[61,'Oklahoma'],[64,'Texas'],[146,'Missouri'],[150,'Texas A&M']];
 const choices={teams:rows.map(([id,name])=>({id,name,conference:17})),conferences:[{id:17,name:'Southeastern Conference',tier:1},{id:4,name:'Big 12 Conference',tier:1}]};
 const plan=a.alignmentPlan('sec2009',choices);
 assert.equal(plan.ok,true);assert.equal(plan.memberCount,12);
 assert.deepEqual(Array.from(plan.moves,x=>x.id).sort((a,b)=>a-b),[61,64,146,150]);
 assert.ok(plan.moves.every(x=>x.to===4));
 const pending=new Set();let rejected=146;
 const api={manualChoices:()=>choices,manualMove(id,to){if(id===rejected)return {ok:false,reason:'test rejection'};pending.add(id);return {ok:true};},manualCancel(id){return pending.delete(id);}};
 assert.equal(a.queueAlignmentPreset('sec2009',api).ok,false);
 a.set({version:1,mode:'custom'});assert.equal(a.queueAlignmentPreset('sec2009',api).ok,false);assert.equal(pending.size,0);
 rejected=-1;assert.equal(a.queueAlignmentPreset('sec2009',api).count,4);assert.equal(pending.size,4);
 choices.teams[0].pending={to:4};assert.equal(a.alignmentPlan('sec2009',choices).ok,false);delete choices.teams[0].pending;
 choices.teams.push({id:999,name:'Unexpected school',conference:17});assert.equal(a.alignmentPlan('sec2009',choices).ok,false);
});
test('classic Pac-12 preset projects exactly twelve members, with correct departure destinations',()=>{
 const root={};load('dynasty-rules.js',root);
 const old=[[126,'Arizona'],[127,'Arizona State'],[128,'California'],[129,'Colorado'],[130,'Oregon'],[131,'Oregon State'],[132,'Stanford'],[133,'UCLA'],[134,'USC'],[135,'Utah'],[136,'Washington'],[137,'Washington State']];
 const leaving=[[115,'Boise State'],[116,'Colorado State'],[117,'Fresno State'],[121,'San Diego State'],[124,'Utah State'],[160,'Texas State']];
 const choices={teams:[...old.map(([id,name])=>({id,name,conference:[131,137].includes(id)?10:4})),...leaving.map(([id,name])=>({id,name,conference:10}))],conferences:[[10,'Pac-12 Conference'],[13,'Mountain West Conference'],[12,'Sun Belt Conference'],[4,'Big 12 Conference']].map(([id,name])=>({id,name,tier:1}))};
 const plan=root.RBUDynastyRules.alignmentPlan('pac2023',choices);assert.equal(plan.ok,true);assert.equal(plan.moves.length,16);
 const projected=new Map(choices.teams.map(t=>[t.id,t.conference]));for(const m of plan.moves)projected.set(m.id,m.to);
 assert.deepEqual([...projected].filter(([,c])=>c===10).map(([id])=>id).sort((a,b)=>a-b),old.map(([id])=>id));
 assert.equal(projected.get(160),12);assert.equal(projected.get(115),13);
 choices.conferences=choices.conferences.filter(c=>c.id!==13);assert.equal(root.RBUDynastyRules.alignmentPlan('pac2023',choices).ok,false);
});

test('league rules menu uses the Coach Mode Scorebug pixel treatment',()=>{
 const script=readFileSync(new URL('./dynasty-rules.js',import.meta.url),'utf8');
 assert.match(script,/dialog\.rbu-league-pixel/);
 assert.match(script,/font-family:RBUBoot,monospace/);
 assert.match(script,/image-rendering:pixelated/);
 assert.match(script,/border-radius:0!important/);
 assert.match(script,/frame\.className='rbu-league-pixel'/);
 assert.match(script,/data-rbu-pixel-menu','scorebug'/);
});
