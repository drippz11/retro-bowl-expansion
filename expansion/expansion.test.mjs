import test from 'node:test';
import assert from 'node:assert/strict';
import {START_YEARS, offseason, validateStart, coachingDestinations} from './season-timeline.mjs';
import {PLAYOFF_DIVISIONS, createBracket, recordWinner, nextRound} from './playoffs.mjs';
import {validateClass, classForOffseason, mergeDraftClass} from './historical-classes.mjs';
for (const year of START_YEARS) {
 test('historical offseason '+year, ()=>{
  assert.equal(validateStart(year),year);
  assert.deepEqual(offseason(year),{season:year+1,recruitingClass:year+1,draftClass:year+1});
  for(const kind of ['recruiting','draft']) {
   assert.equal(classForOffseason([],kind,year).year,year+1);
   assert.equal(classForOffseason([],kind,year).missingHistoricalData,true);
  }
 });
}
for(const division of PLAYOFF_DIVISIONS) for(const size of [24,32,40,64]){
 test(division+' '+size+' team bracket',()=>{
  const seeds=Array.from({length:size},(_,i)=>division+'-'+(i+1));
  let b=createBracket(seeds,size), played=0;
  const byes=b.games.filter(g=>g.winner).map(g=>g.winner);
  assert.equal(byes.length,2**Math.ceil(Math.log2(size))-size);
  assert.ok(seeds.slice(0,byes.length).every(x=>byes.includes(x)));
  while(!b.champion){for(const g of b.games)if(!g.winner){b=recordWinner(b,g.id,g.a);played++}b=nextRound(b)}
  assert.equal(played,size-1);assert.equal(b.champion,seeds[0]);
 });
}
test('draft imports preserve identity and reject duplicates',()=>{
 const p={id:'test-1',name:'Fictional Player',position:'QB',classYear:2012,origin:'generated'};
 const pack={kind:'draft',year:2012,coverage:'generated',players:[p]};
 assert.throws(()=>validateClass({...pack,players:[p,p]}));
 assert.equal(mergeDraftClass(pack,[{...p,team:'Alternate team'}]).players.length,1);
 assert.equal(classForOffseason([pack],'draft',2011),pack);
});
test('middle school is opt-in',()=>{
 assert.ok(!coachingDestinations('high-school').includes('middle-school'));
 assert.ok(coachingDestinations('high-school',{middleSchool:true}).includes('middle-school'));
});

import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
test('classic broadcast reads native scores and restores original canvas',()=>{
 function el(){return {style:{},hidden:false,children:[],setAttribute(k,v){this[k]=v},replaceChildren(...v){this.children=v},remove(){this.removed=true},getBoundingClientRect(){return {left:0,bottom:400,width:600,height:60}}}}
 const native=el(),body=el();body.appendChild=x=>body.children.push(x);
 let online=false,visible=true,fn;
 const game={away:{code:'NYG',color:'#123456'},home:{code:'DAL',color:'#654321'},awayScore:14,homeScore:7,quarterText:'2nd',clock:'3:05',down:'2nd & 8',downPossession:0};
 const root={RBC27:{online:()=>online},RBCScorebug:{inspect:()=>({visible,game})},innerWidth:800,innerHeight:450,document:{body,createElement:el,querySelector:()=>native},setInterval:f=>{fn=f;return 1},clearInterval(){},addEventListener(){}};
 runInNewContext(readFileSync(new URL('./classic-broadcast.js',import.meta.url),'utf8'),{window:root});
 assert.equal(root.RBUClassicBroadcast.setStyle('bad'),false);
 assert.equal(root.RBUClassicBroadcast.setStyle('classic-1990s'),true);
 fn();const panel=body.children[0];
 assert.equal(native.style.opacity,'0');assert.equal(panel.hidden,false);
 assert.equal(panel.children[1].textContent,'14');
 game.awayScore=21;fn();assert.equal(panel.children[1].textContent,'21');
 online=true;fn();assert.equal(native.style.opacity,undefined);assert.equal(panel.style.display,'none');
 online=false;fn();assert.equal(native.style.opacity,'0');
 visible=false;fn();assert.equal(panel.style.display,'none');
 visible=true;fn();root.RBUClassicBroadcast.setStyle('native');assert.equal(panel.style.display,'none');
 root.RBUClassicBroadcast.destroy();assert.equal(panel.removed,true);
});

test('pregame spotlight reads genuine season stats and skips absent totals',()=>{
 const map=(fields)=>fields;
 const root={RBC27:{},ds_map_exists:(m,k)=>!!m&&Object.hasOwn(m,k),ds_map_find_value:(m,k)=>m[k],setInterval:()=>1,clearInterval(){},addEventListener(){},RBC27FaceScans:{nativeId:()=> '142:natefrazier'}};
 runInNewContext(readFileSync(new URL('./pregame.js',import.meta.url),'utf8'),{window:root});
 const api=root.RBUPregame;
 const p=map({fname:'Nate',lname:'Frazier',position:2,season_rush_yards:1200,season_rush_attempts:240,season_rush_touchdowns:13,skin:0,face_x:3,face_y:2,face_set:1});
 const l=api.leader([p]);
 assert.equal(l.n,'Nate Frazier');assert.equal(l.fields[0][1],1200);assert.equal(l.fields[1][1],'5.0');assert.equal(l.fields[2][1],13);
 assert.deepEqual(JSON.parse(JSON.stringify(l.appearance)),{skin:0,face:3,row:2,set:1});assert.equal(api.leader([{fname:'No',lname:'Stats',position:2}]),null);
 assert.equal(api.records({wins:11,losses:0,ties:0}),'11-0');
 const d=api.defense([{fname:'Test',lname:'Defender',position:7,season_tackles:85,season_sacks:8,season_int:2}]);
 assert.equal(d.fields[0][1],85);assert.equal(d.fields[1][1],8);assert.equal(d.fields[2][1],2);
});

test('historical roster imports have complete unique 24-player lineups',()=>{
 const root={};runInNewContext(readFileSync(new URL('./historical-rosters.js',import.meta.url),'utf8'),{window:root});
 runInNewContext(readFileSync(new URL('./historical-exhibition.js',import.meta.url),'utf8'),{window:root});
 const api=root.RBUHistoricalExhibition,packs=root.RBUHistoricalPacks;
 // Keep the known catalog as a minimum, not a fixed total: adding verified
 // season packs should not break deployment, but removing existing packs must.
 const required=['141:2008','144:2019','142:2021','38:2001','142:all-time','33:2018','138:2020','142:2022','97:2020'];
 const keys=packs.map(p=>p.teamUid+':'+p.year);
 assert.equal(new Set(keys).size,keys.length,'Duplicate team/year roster packs');
 for(const key of required)assert.ok(keys.includes(key),'Missing roster pack '+key);
 for(const pack of packs){
  const x=api.validate(pack);
  assert.equal(x.players.length,24);
  assert.equal(new Set(x.players.map(p=>p.id)).size,24);
 }
 api.select(0,packs.find(p=>p.teamUid===141&&p.year===2008));api.select(1,packs.find(p=>p.teamUid===144&&p.year===2019));assert.equal(api.summary(0).year,2008);assert.equal(api.summary(1).year,2019);assert.notEqual(api.signature(),'0:0');api.clear(0);api.clear(1);assert.equal(api.signature(),'0:0');
 assert.ok(packs.some(p=>p.year===2018&&p.teamName==='Clemson'));assert.ok(packs.some(p=>p.year===2020&&p.teamName==='Alabama'));
 const legends=packs.find(p=>p.year==='all-time');assert.equal(api.select(0,legends).year,'all-time');assert.ok(api.validate(legends).players.some(p=>p.name==='Herschel Walker'));api.clear(0);
 const broken=JSON.parse(JSON.stringify(packs[0]));broken.players.pop();assert.throws(()=>api.validate(broken));
});

test('historical FBS era boundaries and completeness guard',()=>{
 const root={};runInNewContext(readFileSync(new URL('./coach-eras.js',import.meta.url),'utf8'),{window:root});
 const a=root.RBUCoachEras;
 for(let y=1998;y<=2026;y++){const p=a.profile(y);assert.equal(p.nextRecruitingClass,y+1);assert.equal(p.nextDraftClass,y+1);assert.equal(a.readiness(y).ready,y===2026);}
 assert.equal(a.profile(1998).postseason,'BCS');assert.equal(a.profile(2014).postseason,'4-team CFP');assert.equal(a.profile(2024).postseason,'12-team CFP');
 assert.equal(a.profile(2018).alternatingTwoPointFrom,null);assert.equal(a.profile(2019).alternatingTwoPointFrom,5);assert.equal(a.profile(2021).alternatingTwoPointFrom,3);assert.equal(a.profile(2021).mandatoryTwoPointFrom,2);
 assert.equal(a.profile(2022).firstDownStopsClock,'all');assert.equal(a.profile(2023).firstDownStopsClock,'last-two-minutes');assert.equal(a.profile(2024).twoMinuteTimeout,true);
 assert.throws(()=>a.profile(1997));assert.equal(a.readiness(2008,{openingRosters:true}).ready,false);
});

test('college era overtime and postseason formats are complete for every supported year',()=>{
 const root={};runInNewContext(readFileSync(new URL('./coach-eras.js',import.meta.url),'utf8'),{window:root});
 const a=root.RBUCoachEras;
 for(let y=1998;y<=2026;y++){
  const p=a.profile(y);
  assert.ok(p.overtime&&p.postseasonFormat&&p.fcsPlayoffFormat&&p.d2PlayoffFormat,'Missing college format '+y);
  assert.ok(p.overtime.summary&&p.postseasonFormat.summary&&p.fcsPlayoffFormat.summary&&p.d2PlayoffFormat.summary,'Missing format summary '+y);
 }
 assert.equal(a.profile(2018).overtime.patChoiceThroughRound,2);
 assert.equal(a.profile(2018).overtime.mandatoryTwoPointFrom,3);
 assert.equal(a.profile(2018).overtime.alternatingTwoPointFrom,null);
 assert.equal(a.profile(2019).overtime.mandatoryTwoPointFrom,3);
 assert.equal(a.profile(2019).overtime.alternatingTwoPointFrom,5);
 assert.equal(a.profile(2021).overtime.patChoiceThroughRound,1);
 assert.equal(a.profile(2021).overtime.mandatoryTwoPointFrom,2);
 assert.equal(a.profile(2021).overtime.alternatingTwoPointFrom,3);
 assert.equal(a.profile(2026).overtime.alternatingTwoPointFrom,3);
 assert.deepEqual([a.profile(2005).postseasonFormat.id,a.profile(2005).postseasonFormat.teams,a.profile(2005).postseasonFormat.games],['bcs',8,4]);
 assert.deepEqual([a.profile(2006).postseasonFormat.id,a.profile(2006).postseasonFormat.teams,a.profile(2006).postseasonFormat.games],['bcs',10,5]);
 assert.match(a.profile(2005).postseasonFormat.championshipGame,/one of the four/);
 assert.match(a.profile(2006).postseasonFormat.championshipGame,/Standalone/);
 assert.deepEqual([a.profile(2014).postseasonFormat.id,a.profile(2014).postseasonFormat.teams,a.profile(2014).postseasonFormat.games],['cfp4',4,3]);
 assert.deepEqual([a.profile(2024).postseasonFormat.id,a.profile(2024).postseasonFormat.teams,a.profile(2024).postseasonFormat.games],['cfp12',12,11]);
 assert.match(a.profile(2024).postseasonFormat.byeRule,/conference champions/);
 assert.match(a.profile(2025).postseasonFormat.byeRule,/Top four ranked teams/);
 assert.equal(a.profile(2009).fcsPlayoffFormat.teams,16);
 assert.equal(a.profile(2010).fcsPlayoffFormat.teams,20);assert.equal(a.profile(2010).fcsPlayoffFormat.byes,12);
 assert.equal(a.profile(2013).fcsPlayoffFormat.teams,24);assert.equal(a.profile(2013).fcsPlayoffFormat.byes,8);
 assert.equal(a.profile(2020).fcsPlayoffFormat.teams,16);
 assert.equal(a.profile(2021).fcsPlayoffFormat.teams,24);
 assert.equal(a.profile(2003).d2PlayoffFormat.teams,16);
 assert.equal(a.profile(2004).d2PlayoffFormat.teams,24);
 assert.equal(a.profile(2014).d2PlayoffFormat.teams,24);
 assert.equal(a.profile(2015).d2PlayoffFormat.teams,28);
 assert.equal(a.profile(2024).d2PlayoffFormat.teams,28);
 assert.equal(a.profile(2025).d2PlayoffFormat.teams,32);
 for(let y=2009;y<=2025;y++){const r=a.readiness(y,{openingRosters:true,overtimeRules:true});assert.equal(r.ready,false);assert.ok(r.missing.length>0);}
});
test('pregame record derives completed games and ignores future fixtures',()=>{
 const root={RBC27:{},ds_map_exists:(m,k)=>!!m&&Object.hasOwn(m,k),ds_map_find_value:(m,k)=>m[k],ds_exists:Array.isArray,ds_list_size:a=>a.length,ds_list_find_value:(a,i)=>a[i],setInterval:()=>1,clearInterval(){},addEventListener(){}};
 runInNewContext(readFileSync(new URL('./pregame.js',import.meta.url),'utf8'),{window:root});
 const teams=[{uid:142},{uid:36}];
 const schedule=Array.from({length:11},(_,i)=>({away_team:i%2?142:36,home_team:i%2?36:142,away_score:i%2?35:10,home_score:i%2?10:35}));
 schedule.push({away_team:142,home_team:36,away_score:-1,home_score:-1});
 const f=root.RBUPregame.fixtures({gmlteamlist:teams,gmlschedule:schedule},teams[0]);
 assert.equal(root.RBUPregame.recordText(f),'11-0');assert.equal(f.pointsAgainst/f.played,10);assert.equal(f.played,11);
});

test('pregame historical era labels and native team color normalization',()=>{
 const root={RBC27:{},setInterval:()=>1,clearInterval(){},addEventListener(){}};
 runInNewContext(readFileSync(new URL('./pregame.js',import.meta.url),'utf8'),{window:root});
 const a=root.RBUPregame;
 assert.equal(a.eraLabel({era:'all-time'}),'ALL-TIME');
 assert.equal(a.eraLabel({era:2018}),'2018');
 assert.equal(a.eraLabel({era:null}),'');
 assert.equal(a.teamColor('$ba0c2f'),'#ba0c2f');
 assert.equal(a.teamColor(0x2f0cba),'#ba0c2f');
 assert.equal(a.teamColor('#0021a5'),'#0021a5');
});


test('dynamic result calls protect named interceptions from routine native audio',()=>{
 const calls=[];
 const root={
  speechSynthesis:{getVoices:()=>[{name:'Natural Test male voice',lang:'en-US',localService:true}],speak:u=>calls.push(u),cancel:()=>calls.push('cancel')},
  SpeechSynthesisUtterance:class{constructor(text){this.text=text}},
  performance:{now:()=>10000},ds_map_find_value:(m,k)=>m[k],addEventListener(){}
 };
 runInNewContext(readFileSync(new URL('./stat-commentary.js',import.meta.url),'utf8'),{window:root});
 const api=root.RBUStatCommentary;
 const c={gmlpossession:0,gmldown:2,gmlkicking:0,gmlteam:[{name:'Giants'},{name:'Dallas'}],gmlteam_score:[7,7],gmlquarter:4,gmlx_scrim:100,gmldrivedir:1};
 const b={x:500,gmlstate:9},holder={gmlpmap:{fname:'Test',lname:'Defender'},gmloffense:false},S={};
 const stop=()=>api.interrupt();
 assert.equal(api.nativeCall(['intercepted'],c,b,holder,S,stop,3),true);
 assert.match(calls[0].text,/Intercepted by Test Defender/);
 assert.equal(api.nativeCall(['backtothrow'],c,b,holder,S,stop,1),true);
 assert.equal(api.nativeCall(['lead'],c,b,holder,S,stop,3),true);
 assert.equal(calls.length,1);
 calls[0].onend();
 assert.equal(api.nativeCall(['lead'],c,b,holder,S,stop,3),false);
 assert.equal(api.nativeCall(['backtothrow'],c,b,holder,{cur:{pri:3}},stop,1),false);
 root.speechSynthesis.getVoices=()=>[];
 assert.equal(api.nativeCall(['intercepted'],c,b,holder,S,stop,3),false);
});


test('scoring snapshots carry actual names, kick distance, and two point results independently of audio',()=>{
 const root={performance:{now:()=>10000},ds_map_find_value:(m,k)=>m[k],gml_Script_s_get_player_by_position_from_roster:(_a,_b,pos,_n,r)=>r.find(x=>x.position===pos),addEventListener(){}};
 runInNewContext(readFileSync(new URL('./stat-commentary.js',import.meta.url),'utf8'),{window:root});
 const api=root.RBUStatCommentary;
 const qb={gmlpmap:{fname:'Gunner',lname:'Stockton'},gmloffense:1,gmlposition:1};
 const te={gmlpmap:{fname:'Lawson',lname:'Luckie'},gmloffense:1,gmlposition:3};
 const kicker={fname:'Peyton',lname:'Woodring',position:10};
 const c={gmlpossession:0,gmldown:2,gmlkicking:0,gmlx_scrim:2240,gmldrivedir:1,gmlteam_roster:[[kicker],[]]};
 const ev=(state,holder,x)=>api.nativeEvent(c,{gmlstate:state,x},state,-1,holder,{});
 ev(0,null,2240);ev(5,qb,2160);ev(3,null,2180);ev(5,te,2290);ev(6,null,2300);
 assert.equal(api.scoringPlay(c,0).name,'Lawson Luckie');assert.equal(api.scoringPlay(c,0).yards,3);assert.equal(api.scoringPlay(c,0).kind,'catch');assert.equal(api.scoringPlay(c,1),null);
 c.gmldown=6;ev(0,null,2260);ev(5,te,2280);ev(6,null,2300);assert.equal(api.scoringPlay(c,0).kind,'conversion');
 c.gmldown=4;c.gmlkicking=1;c.gmlscrimmage=16;ev(0,null,1620);ev(2,null,1540);ev(3,null,1540);ev(14,null,2500);
 assert.equal(api.scoringPlay(c,0).name,'Peyton Woodring');assert.equal(api.scoringPlay(c,0).yards,48);assert.equal(api.scoringPlay(c,0).kind,'field-goal');
 assert.equal(api.scoringPlay({},0),null);
});

test('broadcast graphics distinguish real scoring results and avoid inventing a conversion or kicker',()=>{
 const root={setInterval:()=>1,clearInterval(){},addEventListener(){},ds_exists:x=>!!x,ds_list_size:x=>x.length,ds_list_find_value:(x,i)=>x[i],ds_map_exists:(x,k)=>Object.hasOwn(x,k),ds_map_find_value:(x,k)=>x[k]};
 runInNewContext(readFileSync(new URL('./broadcast-presentation.js',import.meta.url),'utf8'),{window:root});
 const a=root.RBUBroadcastPresentation,g={away:{name:'Georgia',code:'UGA',color:'#ba0c2f'},home:{name:'BYU',code:'BYU',color:'#002255'},awayScore:10,homeScore:0};
 const play={side:0,name:'Peyton Woodring',kind:'field-goal',yards:48};
 assert.equal(a.scoreEvent([7,0],[10,0],play).kind,'field-goal');
 assert.equal(a.message('field-goal',g,0,play).detail,'48-YARD FIELD GOAL');
 assert.equal(a.message('field-goal',g,0,play).name,'Peyton Woodring');
 assert.equal(a.message('field-goal',g,1,play).name,'BYU');
 assert.equal(a.scoreEvent([0,0],[2,0],null),null);
 assert.equal(a.scoreEvent([6,0],[8,0],{side:0,kind:'conversion'}).kind,'conversion');
 assert.equal(a.scoreEvent([0,0],[6,0],null).kind,'td');
 assert.equal(a.scoreEvent([7,0],[8,0],null),null);
 assert.equal(new Set(['nbc','fox','espn','classic-1990s'].map(a.family)).size,4);
 const p={fname:'Actual',lname:'Player',condition:90},c={gmlteam_roster:[[p],[]]},known=new Map();
 assert.equal(a.scanInjuries(c,known),null);p.condition=-2;
 assert.equal(a.scanInjuries(c,known).name,'Actual Player');assert.equal(a.scanInjuries(c,known),null);
 assert.equal(a.message('injury',g,0,{side:0,kind:'injury',name:'Actual Player'}).name,'Actual Player');
});

test('year picker resolves the real team UID and shows only available historical roster choices',()=>{
 const team={uid:142,name:'Georgia'},away=[],home=[];
 const g={gmlexh_fix:{away_team:12,home_team:19},gmlexh_roster_p0:away,gmlexh_roster_p1:home,gmlexhibition:1,rbCollegeExhibition:1};
 const root={global:g,RBC27:{online:()=>false,master:()=>({}),hook(){}},ds_exists:(v,t)=>t===2?Array.isArray(v):!!v&&!Array.isArray(v),ds_map_find_value:(m,k)=>m?.[k],ds_list_size:l=>l.length,ds_list_find_value:(l,i)=>l[i],gml_Script_s_get_team_by_id:(_a,_b,id)=>id===12?team:{uid:97,name:'BYU'},setInterval:()=>1,rb_college_exh_rosters(){away.push({fname:'Current'});home.push({fname:'Current'});}};
 for(const file of ['historical-rosters.js','historical-exhibition.js','exhibition-year-ui.js'])runInNewContext(readFileSync(new URL('./'+file,import.meta.url),'utf8'),{window:root});
 const ui=root.RBUExhibitionYearUI;
 assert.deepEqual(Array.from(ui.available(0),p=>p.year),[2022,2021,2017,'all-time']);
 assert.deepEqual(Array.from(ui.available(1),p=>p.year),[2020]);assert.equal(ui.ready(),true);
 // An invalid or fictional authored all-time pack must not appear as an option.
 const ga=root.RBUHistoricalPacks.find(p=>p.teamUid===142&&p.year==='all-time');
 const originalPacks=root.RBUHistoricalPacks;
 root.RBUHistoricalPacks=originalPacks.map(p=>p===ga?{...p,coverage:'mixed'}:p);
 assert.deepEqual(Array.from(ui.available(0),p=>p.year),[2022,2021,2017]);root.RBUHistoricalPacks=originalPacks;
 assert.equal(ui.loadSelected().ok,true);
 // A leftover historical map from a previous choice cannot be silently called current.
 away[0].rb_expansion_historical_key=123;assert.equal(ui.loadSelected().ok,false);
});


test('native commentary names field goal attempts and conversions without confusing extra points',()=>{
 const calls=[];const root={performance:{now:()=>10000},ds_map_find_value:(m,k)=>m?.[k],gml_Script_s_get_player_by_position_from_roster:(_a,_b,pos,_n,r)=>r.find(x=>x.position===pos),speechSynthesis:{getVoices:()=>[{name:'Natural Test male voice',lang:'en-US',localService:true}],speak:u=>calls.push(u),cancel(){}},SpeechSynthesisUtterance:class{constructor(text){this.text=text}},addEventListener(){}};
 runInNewContext(readFileSync(new URL('./stat-commentary.js',import.meta.url),'utf8'),{window:root});
 const a=root.RBUStatCommentary,k={fname:'Peyton',lname:'Woodring',position:10},c={gmlpossession:0,gmldown:4,gmlkicking:1,gmlscrimmage:16,gmlteam_roster:[[k],[]],gmlteam:[{name:'Georgia'},{name:'BYU'}],gmlteam_score:[7,0],gmlx_scrim:2240,gmldrivedir:1};
 const b={x:2300,gmlstate:0},ev=(st,holder=null)=>{b.gmlstate=st;a.nativeEvent(c,b,st,-1,holder,{})},call=k=>a.nativeCall([k],c,b,null,{},()=>a.interrupt(),3);
 ev(0);ev(3);ev(14);assert.equal(call('good'),true);assert.match(calls.at(-1).text,/Peyton Woodring makes a 48-yard field goal/);calls.at(-1).onend();
 ev(0);ev(3);ev(15);assert.equal(call('nogood'),true);assert.match(calls.at(-1).text,/(?:Peyton )?Woodring misses the 48-yard attempt/);calls.at(-1).onend();
 c.gmldown=6;c.gmlkicking=0;ev(0);ev(5,{gmlpmap:{fname:'Lawson',lname:'Luckie'},gmloffense:1,gmlposition:3});ev(6);assert.equal(call('good'),true);assert.match(calls.at(-1).text,/Lawson Luckie gets in! The two-point conversion/);calls.at(-1).onend();
 c.gmlkicking=1;ev(0);ev(14);assert.equal(call('xpgood'),false);
});


test('2020 BYU uses the native team UID and official roster player identities',()=>{
 const root={};for(const file of ['historical-rosters.js','historical-exhibition.js'])runInNewContext(readFileSync(new URL('./'+file,import.meta.url),'utf8'),{window:root});
 const p=root.RBUHistoricalPacks.find(p=>p.teamUid===97&&p.year===2020), x=root.RBUHistoricalExhibition.validate(p);
 assert.equal(x.players.length,24);assert.equal(x.players.find(v=>v.pos==='QB').name,'Zach Wilson');assert.equal(x.players.find(v=>v.pos==='RB').name,'Tyler Allgeier');assert.equal(x.players.find(v=>v.pos==='K').name,'Jake Oldroyd');
});

test('stadium atmosphere reacts to native down, score and independent crowd settings',()=>{
 const storage=new Map([['rbu-broadcast-settings-v1',JSON.stringify({style:'espn',presentation:true,analyst:false,crowd:true,crowdVolume:40})]]);
 const root={
  localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},
  document:{hidden:false},
  performance:{now:()=>10000},
  setInterval:()=>1,clearInterval(){},addEventListener(){},
  ds_map_find_value:(m,k)=>m?.[k],
  RBC27:{online:()=>false,controller:()=>({gmlhuman_team:1,gmlpossession:1,gmldown:3,gmlquarter:4,gmlteam_score:[14,17],gmlteam:[{capacity:80000,rivalry:1},{capacity:80000,rivalry:1}]})}
 };
 runInNewContext(readFileSync(new URL('./stadium-atmosphere.js',import.meta.url),'utf8'),{window:root});
 const a=root.RBUStadiumAtmosphere;
 const c={gmlhuman_team:1,gmlpossession:1,gmldown:3,gmlquarter:4,gmlteam_score:[14,17],gmlteam:[{capacity:80000,rivalry:1},{capacity:80000,rivalry:1}],gmlplayoffs:true};
 const base=a.atmosphere(c);
 assert.equal(base.capacity,80000);assert.equal(base.home,1);assert.equal(base.playoff,true);
 assert.ok(base.crowd>a.atmosphere({...c,gmldown:1,gmlquarter:2,gmlplayoffs:false}).crowd);
 assert.ok(a.atmosphere({...c,gmlteam_score:[21,17]}).crowd<a.atmosphere({...c,gmlteam_score:[14,17]}).crowd);
 assert.equal(a.get().enabled,true);assert.equal(a.get().volume,40);
 a.setEnabled(false);assert.equal(a.get().enabled,false);
 a.setEnabled(true);a.setVolume(100);assert.equal(a.get().volume,100);
 assert.equal(a.validate({enabled:false,crowdVolume:500}).volume,100);
});

test('crowd ambience never loops or replays spoken commentary clips',()=>{
 let timer,now=1000,created=0,started=0,htmlAudio=[];
 const automated=[];
 class FakeAudioContext{
  constructor(){created++;this.sampleRate=1000;this.currentTime=1;this.state='running';this.destination={};}
  createBuffer(_channels,length){const data=new Float32Array(length);return {getChannelData:()=>data};}
  createBiquadFilter(){return {frequency:{value:0},Q:{value:0},connect(){}};}
  createGain(){const param={value:0,cancelScheduledValues(){},setTargetAtTime(v){automated.push(v);},setValueAtTime(v){automated.push(v);},linearRampToValueAtTime(v){automated.push(v);}};return {gain:param,connect(){}};}
  createBufferSource(){return {connect(){},start(){started++;},stop(){},set buffer(v){this._buffer=v;},get buffer(){return this._buffer;},loop:false};}
  close(){this.state='closed';}
  resume(){this.state='running';return Promise.resolve();}
 }
 const controller={gmlhuman_team:1,gmlpossession:1,gmldown:1,gmlquarter:2,gmlteam_score:[0,0],gmlteam:[{capacity:40000},{capacity:40000}]};
 const root={
  localStorage:{getItem:()=>null,setItem(){}},document:{hidden:false},performance:{now:()=>now},
  AudioContext:FakeAudioContext,Audio:class{constructor(path){htmlAudio.push(path);}},
  setInterval:fn=>{timer=fn;return 1;},clearInterval(){},addEventListener(){},removeEventListener(){},
  RBC27:{online:()=>false,controller:()=>controller},RBDefense:{ball:()=>({gmlstate:0})}
 };
 runInNewContext(readFileSync(new URL('./stadium-atmosphere.js',import.meta.url),'utf8'),{window:root});
 timer();
 controller.gmlteam_score[1]=7;now+=1000;timer();
 assert.equal(created,1);assert.equal(started,1);
 assert.deepEqual(htmlAudio,[]);
 assert.ok(automated.some(v=>v>0),'scoring reactions should raise the synthesized crowd bed');
});

test('galaxy treatment follows all native options rooms and leaves gameplay alone',()=>{
 let timer,room='rm_home',active=false;
 const body={classList:{toggle:(name,on)=>{assert.equal(name,'rbu-options-galaxy');active=on;}}};
 const root={document:{body},room_get_name:()=>room,g_pBuiltIn:{get_current_room:()=>18},setInterval:fn=>{timer=fn;return 1;},clearInterval(){},addEventListener(){}};
 runInNewContext(readFileSync(new URL('./galaxy-options.js',import.meta.url),'utf8'),{window:root});
 assert.equal(active,false);
 room='rm_options';timer();assert.equal(active,true);
 room='rm_options2';timer();assert.equal(active,true);
 room='rm_options_exh';timer();assert.equal(active,true);
 room='rm_match';timer();assert.equal(active,false);
});

test('Exhibition skins live room controls, preserves their actions and leaves other rooms alone',()=>{
 const buttons=[100785,100790,100791,100792,100793,100794,100796,100797,100798,100799,100802,100803,100804,109904,109905,109906];
 const calls=[],labels=[],stars=[],instances=new Map();
 const native=inst=>calls.push(inst.id);
 const controller={pName:'obj_rm_exhibition',DrawGUI:native};
 const objects=[controller,{DrawGUI:native},{DrawGUI:native},{DrawGUI:native}];
 const pInstances=[];
 const click=()=>true;
 function add(id,index){
  const width=id===100790?74:id===100796||id===100785?33:65;
  const item={id,x:id===100785?8:id===100796?48:0,y:id===100785||id===100796?232:0,visible:id!==100802,gmltext:'Test',gmltitle:'Ball 1',gmlactive:true,
   image_xscale:1,get sprite_width(){return width*this.image_xscale;},sprite_height:33,gmlonClickAction:click};
  instances.set(id,item);pInstances.push({id,index});
 }
 buttons.forEach(id=>add(id,1));
 Object.assign(instances.get(109904),{gmltext:'Stadium#Rose Bowl G.',rbeStadiumName:'Rose Bowl Game'});
 for(const id of [100786,100787])add(id,2);
 for(const id of [100784,100788,100789,100800,100801])add(id,3);
 const scene={gmlteam0:{name:'Georgia'},gmlteam1:{name:'Georgia Tech'},gmloffense:[8,6],gmldefense:[9,5]};
 let online=true;
 const root={
  JSON_game:{GMRooms:[{pName:'rm_exhibition',pInstances}],GMObjects:objects},
  RBC27:{online:()=>online,master:()=>({})},global:{gmlexhibition:true,rbCollegeExhibition:true},
  yyInst:(_a,_b,id)=>instances.get(id),YYASSET_REF:id=>id,ds_map_find_value:(map,k)=>map[k],
  draw_rectangle_color(){},draw_set_font(){},draw_set_halign(){},draw_set_valign(){},
  gml_Script_s_str:(_a,_b,s)=>s.slice(3),gml_Script_string_hd_width:(_a,_b,s)=>s.length*8,
  gml_Script_draw_hd_text_transformed_color:(_a,_b,x,y,s)=>labels.push([s,x,y]),
  draw_sprite_ext:(_a,sprite,value)=>{if(sprite===0x01000073)stars.push(value);},
  gml_Script_s_get_team_offense_exh:()=>4,gml_Script_s_get_team_defense_exh:()=>7
 };
 runInNewContext(readFileSync(new URL('./exhibition-matchup.js',import.meta.url),'utf8'),{window:root});
 controller.DrawGUIBegin(scene,scene);
 assert.equal(instances.get(100799).x,0);
 online=false;
 controller.DrawGUIBegin(scene,scene);controller.DrawGUI(scene,scene);
 for(const {id,index} of pInstances)if(instances.get(id).visible)objects[index].DrawGUI(instances.get(id));
 assert.deepEqual(calls,[100786,100787],'uniform sprites must still draw through the native shader');
 objects[1].DrawGUI({id:100799});
 assert.equal(calls.at(-1),100799,'a different room instance must keep its own draw event');
 assert.deepEqual(stars,[8,9,6,5]);
 assert.ok(labels.some(([s])=>s==='ROSE BOWL GAME'));
 assert.ok(labels.some(([s])=>s==='VS')&&labels.some(([s])=>s==='PLAY'));
 assert.ok(labels.filter(([s])=>s==='DEFENSE'||s==='OFFENSE').every(([,x,y])=>y>185&&y<220));
 const live=buttons.map(id=>instances.get(id)).filter(item=>item.visible);
 for(const a of live){
  assert.equal(a.gmlonClickAction,click);
  assert.ok(a.x>=0 && a.y>=0 && a.x+a.sprite_width<=480 && a.y+a.sprite_height<=270);
  for(const b of live)if(a!==b)assert.ok(a.x+a.sprite_width<=b.x||b.x+b.sprite_width<=a.x||
   a.y+a.sprite_height<=b.y||b.y+b.sprite_height<=a.y,'Overlapping controls '+a.id+' and '+b.id);
 }
 root.RBUExhibitionMatchup.refreshRatings();
 assert.deepEqual(scene.gmloffense,[4,4]);assert.deepEqual(scene.gmldefense,[7,7]);
});

test('Season controls track the canvas and keep the unchanged team through navigation',()=>{
 const rect={left:82,top:0,width:1744,height:981};
 let tick,room='rm_exhibition',resize;
 function element(){
  return {style:{},children:[],setAttribute(){},addEventListener(){},querySelector(){return null;},
   appendChild(child){this.children.push(child);},replaceChildren(){this.children=[];}};
 }
 const fixture={away_team:142,home_team:97};
 const body=element(),g={gmlexh_fix:fixture,gmlexhibition:true,rbCollegeExhibition:true,rbCollegeExhibitionSnapshot:{}};
 const selected=[null,null];
 const root={global:g,RBC27:{online:()=>false,master:()=>({}),hook(){}},
  RBUHistoricalExhibition:{
   summary:i=>selected[i],select:(i,p)=>selected[i]=p,clear:i=>selected[i]=null,verifyLoaded:()=>({ok:true})},
  g_pBuiltIn:{get_current_room:()=>room},room_get_name:r=>r,
  ds_map_find_value:(m,k)=>m[k],ds_exists:()=>true,
  gml_Script_s_get_team_by_id:(_a,_b,uid)=>({uid,name:'Team '+uid}),
  rb_college_exh_rosters(){},
  setInterval(fn){tick=fn;},addEventListener(k,fn){if(k==='resize')resize=fn;},
  document:{createElement:element,body,documentElement:{classList:{toggle(){}}},
   getElementById:()=>({getBoundingClientRect:()=>rect})}};
 root.parent=root;
 for(const file of ['historical-rosters.js','exhibition-year-ui.js'])
  runInNewContext(readFileSync(new URL('./'+file,import.meta.url),'utf8'),{window:root});
 tick();
 const panel=body.children[0], [bar,picker]=panel.children;
 assert.equal(bar.style.left,'82px');assert.equal(bar.style.width,'1744px');
 Object.assign(rect,{left:0,top:60,width:1920,height:1080});resize();
 assert.equal(bar.style.top,'60px');assert.equal(bar.style.width,'1920px');
 function click(box,text){
  const find=node=>node.textContent===text?node:node.children.map(find).find(Boolean);
  const button=find(box);assert.ok(button,'Missing '+text);button.onclick();
 }
 function choose(i,year){
  bar.children[i].onclick();assert.ok(bar.inert);
  click(picker,String(year));
  const grouped=picker.children[2].children[1].children.find(n=>n.className==='rbe-depth');
  assert.deepEqual(grouped.children.map(n=>n.children[0].textContent),['OFFENSE','DEFENSE','SPECIAL TEAMS']);
  const names=grouped.children.flatMap(group=>group.children.slice(1).map(row=>row.children[1].textContent));
  assert.equal(new Set(names).size,24);
  if(year===2022)assert.ok(names.includes('Marcus Rosemy-Jacksaint'));
  click(picker,'USE '+year+' ROSTER');assert.ok(!bar.inert);
 }
 choose(0,2022);choose(1,2020);tick();
 const years=()=>Array.from(root.RBUExhibitionYearUI.years());
 assert.deepEqual(years(),[2022,2020]);
 room='rm_options_exh';tick();assert.equal(panel.style.display,'none');
 room='rm_exhibition';tick();assert.deepEqual(years(),[2022,2020]);
 fixture.away_team=36;tick();assert.deepEqual(years(),[2026,2020]);
 assert.equal(selected[0],null);assert.equal(selected[1].year,2020);
 g.rbCollegeExhibitionSnapshot={};tick();assert.deepEqual(years(),[2026,2026]);
 assert.deepEqual(selected,[null,null]);
});

test('Past seasons and all-time teams have 24 distinct portraits with stable returning players',()=>{
 const root={};
 for(const file of ['historical-rosters.js','historical-exhibition.js'])
  runInNewContext(readFileSync(new URL('./'+file,import.meta.url),'utf8'),{window:root});
 const {validate}=root.RBUHistoricalExhibition;
 const faces=new Map();
 // Two native row numbers draw the same frames. Count visible sprites, not IDs.
 const rows=[[0,1,2,3,4,5,5,6,7],[8],[9,10,11]];
 function face(p){
  const sprite=rows[p.skin]?.[p.face_y];
  assert.ok(Number.isInteger(sprite)&&Number.isInteger(p.face_x)&&p.face_x>=0&&p.face_x<8,p.name);
  return sprite*8+p.face_x;
 }
 for(const pack of root.RBUHistoricalPacks){
  const players=validate(pack).players;
  assert.equal(new Set(players.map(face)).size,24,pack.teamName+' '+pack.year);
  for(const player of players){
   const key=pack.teamUid+' '+player.name;
   if(faces.has(key))assert.equal(face(player),faces.get(key),key);
   faces.set(key,face(player));
  }
  assert.deepEqual(Array.from(validate({...pack,players:[...pack.players].reverse()}).players,face).reverse(),Array.from(players,face));
 }
 const pack=JSON.parse(JSON.stringify(root.RBUHistoricalPacks.find(p=>p.players.every(v=>Number.isInteger(v.portrait)))));
 pack.players[1].portrait=pack.players[0].portrait;
 assert.throws(()=>validate(pack),/repeated portrait/);
 pack.players.forEach(p=>{delete p.portrait;});
 const first=validate(pack).players.map(face);
 assert.equal(new Set(first).size,24);
 pack.players.reverse();
 assert.deepEqual(validate(pack).players.map(face).reverse(),first);
});

test('broadcast native result graphics classify transitions without repeated calls or false kicks',()=>{
 const root={setInterval:()=>1,clearInterval(){},addEventListener(){}};
 runInNewContext(readFileSync(new URL('./broadcast-presentation.js',import.meta.url),'utf8'),{window:root});
 const a=root.RBUBroadcastPresentation;
 for(const [state,kind] of [[7,'incomplete'],[9,'interception'],[11,'sack'],[12,'safety'],[13,'fumble']]){
  const e=a.resultEvent(state,3,2,false,0,'');
  assert.equal(e.kind,kind);
  assert.equal(e.side,[9,12].includes(state)?1:0);
  assert.equal(a.resultEvent(state,state,2,false,0,''),null);
 }
 assert.equal(a.resultEvent(15,3,4,true,1,'').kind,'field-goal-missed');
 assert.equal(a.resultEvent(15,3,4,false,1,''),null);
 assert.equal(a.resultEvent(14,3,6,true,0,'').kind,'extra-point');
 assert.equal(a.resultEvent(14,3,6,false,0,''),null);
 assert.equal(a.resultEvent(15,3,6,false,0,''),null);
 assert.equal(a.resultEvent(15,3,6,true,0,'').kind,'extra-point-missed');
 assert.equal(a.resultEvent(7,3,2,false,-1,''),null);
 const g={away:{name:'Georgia'},home:{name:'BYU'},awayScore:0,homeScore:0};
 assert.equal(a.message('interception',g,1,a.resultEvent(9,3,2,false,0,'Actual Defender')).name,'Actual Defender');
 assert.equal(a.message('incomplete',g,0,null).detail,'PASS NOT COMPLETED');
});

test('native presentation replaces touchdown at play end and never repeats it at score update',()=>{
 const body={children:[],appendChild(n){this.children.push(n)}};
 const element=()=>({children:[],style:{},hidden:true,setAttribute(){},appendChild(n){this.children.push(n)},replaceChildren(){this.children=[]},animate(){}});
 const g={away:{name:'Georgia',code:'UGA'},home:{name:'BYU',code:'BYU'},awayScore:0,homeScore:0,scorebug:'espn'};
 const c={gmldown:1,gmlpossession:0,gmlstate:2};
 let tick;
 const root={document:{body,createElement:element},RBC27:{online:()=>false,controller:()=>c},RBCScorebug:{inspect:()=>({game:g})},RBUStatCommentary:{scoringPlay:()=>({kind:'run',side:0,name:'Actual Runner',yards:12})},setInterval(fn){tick=fn;return 1},clearInterval(){},addEventListener(){},matchMedia:()=>({matches:true})};
 runInNewContext(readFileSync(new URL('./broadcast-presentation.js',import.meta.url),'utf8'),{window:root});
 const a=root.RBUBroadcastPresentation;
 const content=n=>[n.textContent,...(n.children||[]).flatMap(content)].filter(Boolean);
 tick();
 assert.equal(a.nativeAnnouncement(6,'Touchdown!','',c),true);
 const layer=body.children[0];
 assert.ok(content(layer).includes('TOUCHDOWN'));
 assert.equal(g.awayScore,0,'touchdown graphic precedes score mutation');
 assert.equal(a.nativeAnnouncement(8,'Out of bounds','',c),true);
 assert.ok(content(layer).includes('OUT OF BOUNDS'));
 assert.equal(layer.style.width,'min(55vw,400px)');
 g.awayScore=6;tick();
 // The score transition must not replace the later result with a second TD.
 assert.ok(content(layer).includes('OUT OF BOUNDS'));
 c.gmldown=6;
 assert.equal(a.nativeAnnouncement(6,'2 point conversion','Good',c),true);
 assert.ok(content(layer).includes('2-POINT CONVERSION'));
 assert.equal(a.nativeKind(7,'Incomplete','',6),'conversion-missed');
 assert.equal(a.nativeKind(14,'Extra point','Good',6),'extra-point');
 assert.equal(a.nativeKind(14,'Field goal','Good',4),'field-goal');
 assert.equal(a.nativeKind(8,'Out of bounds','',1),'out-of-bounds');
 assert.equal(a.nativeKind(0,'First down!','',1),'first-down');
 a.setEnabled(false);
 assert.equal(a.nativeAnnouncement(6,'Touchdown','',c),true,'disabled graphics still suppress the old native banner');
 assert.equal(layer.hidden,true);
});

test('college package docks score events above the persistent live scorebug at desktop and narrow widths',()=>{
 for(const width of [1280,480]){
  const el=()=>({style:{},hidden:false,children:[],textContent:'',setAttribute(k,v){this[k]=v},appendChild(n){this.children.push(n)},replaceChildren(...v){this.children=v},remove(){},animate(){this.animated=true}});
  const body=el(),native=el();native.getBoundingClientRect=()=>({left:width*.1,width:width*.8,height:60,bottom:width===1280?680:300});
  const g={away:{code:'UGA',name:'Georgia',color:'#ba0c2f'},home:{code:'GT',name:'Georgia Tech',color:'#9c844a'},awayScore:14,homeScore:10,quarterText:'3rd',clock:'4:18',down:'1st & 10',downPossession:0,scorebug:'espn'};
  const c={gmldown:1,gmlpossession:0,gmlstate:2};const ticks=[];
  const root={innerWidth:width,innerHeight:width===1280?720:320,RBC27:{online:()=>false,controller:()=>c},RBCScorebug:{inspect:()=>({visible:true,game:g})},RBUStatCommentary:{scoringPlay:()=>({side:0,kind:'run',name:'Nate Frazier',yards:42})},document:{body,querySelector:()=>native,createElement:el},setInterval:f=>{ticks.push(f);return ticks.length},clearInterval(){},addEventListener(){},matchMedia:()=>({matches:false})};
  for(const file of ['broadcast-presentation.js','classic-broadcast.js'])runInNewContext(readFileSync(new URL('./'+file,import.meta.url),'utf8'),{window:root});
  ticks.forEach(f=>f());
  const bug=body.children.find(n=>n.id==='rbu-classic-scorebug');
  assert.equal(native.style.opacity,'0');assert.equal(bug.children[1].textContent,'14');assert.equal(bug.children[3].textContent,'10');
  assert.equal(root.RBUBroadcastPresentation.nativeAnnouncement(6,'Touchdown','',c),true);
  const rail=body.children.find(n=>n.id==='rbu-broadcast-presentation');
  const text=n=>[n.textContent,...n.children.flatMap(text)].filter(Boolean).join(' ');
  assert.match(text(rail),/TOUCHDOWN/);assert.match(text(rail),/NATE FRAZIER/);assert.match(text(rail),/42-YARD RUN/);assert.match(text(rail),/\+6/);
  assert.ok(parseFloat(rail.style.top)+parseFloat(rail.style.height)<=parseFloat(bug.style.top));
  assert.ok(parseFloat(rail.style.left)+parseFloat(rail.style.width)<=width);assert.ok(rail.animated);
  assert.equal(root.RBUBroadcastPresentation.current().kind,'td');
  g.awayScore=20;ticks.forEach(f=>f());assert.equal(bug.children[1].textContent,'20');assert.equal(bug.children[3].textContent,'10');
  assert.equal(root.RBUBroadcastPresentation.nativeAnnouncement(8,'Out of bounds','',c),true);assert.match(text(rail),/OUT OF BOUNDS/);assert.ok(parseFloat(rail.style.height)<40);
  root.RBUBroadcastPresentation.setEnabled(false);assert.equal(rail.hidden,true);
  root.RBUClassicBroadcast.setStyle('classic-1990s');ticks.forEach(f=>f());assert.equal(bug.children[1].textContent,'20');
 }
});
test('college pregame selects actual roster players without fabricated historical statistics',()=>{
 const root={RBC27:{},ds_map_exists:(m,k)=>!!m&&Object.hasOwn(m,k),ds_map_find_value:(m,k)=>m[k],setInterval:()=>1,clearInterval(){},addEventListener(){}};
 runInNewContext(readFileSync(new URL('./pregame.js',import.meta.url),'utf8'),{window:root});
 const qb={fname:'Actual',lname:'Quarterback',position:1,face_x:4},rb={fname:'Actual',lname:'Runner',position:2},db={fname:'Actual',lname:'Defender',position:8};
 const api=root.RBUPregame;
 assert.equal(api.featured([rb,qb,db]).n,'Actual Quarterback');
 assert.equal(api.featured([rb,qb,db]).fields[0][0],'POSITION');
 assert.equal(api.featured([]),null);
 assert.deepEqual(Array.from(api.personnel([db,qb,rb],false),p=>p.name),['Actual Quarterback','Actual Runner']);
 assert.deepEqual(Array.from(api.personnel([db,qb,rb],true),p=>p.name),['Actual Defender']);
});

test('verified pregame records select returning players and preserve mode and season boundaries',()=>{
 const root={RBC27:{},ds_map_exists:(m,k)=>!!m&&Object.hasOwn(m,k),ds_map_find_value:(m,k)=>m[k],setInterval:()=>1,clearInterval(){},addEventListener(){}};
 runInNewContext(readFileSync(new URL('./pregame.js',import.meta.url),'utf8'),{window:root});
 const a=root.RBUPregame;
 const player=(fname,lname,position,extra={})=>({fname,lname,position,...extra});
 const gunner=player('Gunner','Stockton',1),mendoza=player('Alberto','Mendoza',1),hosley=player('Malachi','Hosley',2),tebow=player('Tim','Tebow',1),walker=player('Herschel','Walker',2);
 const ga=a.selectFeature([gunner],{exhibit:true,school:'Georgia',year:2026});
 assert.equal(ga.season,2025);assert.equal(ga.fields[0][1],2894);assert.match(ga.speech,/24 passing touchdowns/);
 const gt=a.selectFeature([mendoza,hosley],{exhibit:true,school:'Georgia Tech',year:2026});
 assert.equal(gt.n,'Malachi Hosley');assert.equal(gt.fields[1][1],697);assert.match(gt.speech,/7 rushing touchdowns/);
 assert.equal(a.historicFeature([mendoza],'Georgia Tech',2026),null);
 assert.equal(a.historicFeature([gunner],'Florida',2026),null);
 assert.equal(a.historicFeature([gunner],'Georgia',2027),null);
 assert.equal(a.historicFeature([tebow],'Florida',2009).fields[0][1],2746);
 assert.equal(a.historicFeature([tebow],'Florida','all-time').season,2007);
 assert.equal(a.historicFeature([walker,gunner],'Georgia','all-time').n,'Herschel Walker');
 const simulated=player('Generated','Runner',2,{season_rush_yards:301,season_rush_attempts:40,season_rush_touchdowns:4});
 assert.equal(a.selectFeature([gunner,simulated],{school:'Georgia',year:2026,played:true}).n,'Generated Runner');
 assert.equal(a.selectFeature([gunner],{school:'Georgia',year:2026,played:false}).season,2025);
 assert.equal(a.palette('Georgia','#ffffff'),'#ba0c2f');assert.equal(a.palette('Georgia Tech','#eeeeee'),'#a88b49');
});
test('live network switch changes booth selection and full-name calls alternate without guessing names',()=>{
 let profile='cbs',now=10000;const calls=[];
 const voices=['David','Ryan','Eric','Guy','Brian','Daniel','George','Aaron','Tony','Jason','James','Lee','Mark','Andre'].map(name=>({name:'Natural English '+name,lang:'en-US',localService:true}));
 const root={RBUClassicBroadcast:{getStyle:()=>profile},performance:{now:()=>now},ds_map_find_value:(m,k)=>m?.[k],speechSynthesis:{getVoices:()=>voices,speak:u=>calls.push(u),cancel(){}},SpeechSynthesisUtterance:class{constructor(text){this.text=text}},addEventListener(){}};
 runInNewContext(readFileSync(new URL('./stat-commentary.js',import.meta.url),'utf8'),{window:root});
 const a=root.RBUStatCommentary,c={gmlpossession:0,gmldown:1,gmlkicking:0,gmlteam:[{name:'Georgia'},{name:'GT'}],gmlteam_score:[0,0],gmlquarter:1,gmlx_scrim:100,gmldrivedir:1},b={gmlstate:5,x:120},holder={gmlpmap:{fname:'Gunner',lname:'Stockton'},gmloffense:1,gmlposition:1};
 const fire=()=>a.nativeCall(['backtothrow'],c,b,holder,{},()=>a.interrupt(),2);
 a.setEnabled(false);assert.equal(fire(),true);assert.match(calls[0].text,/Gunner Stockton/);
 now+=1000;profile='espn';assert.equal(fire(),true);assert.match(calls[1].text,/^Stockton/);assert.notEqual(calls[0].voice.name,calls[1].voice.name);assert.notEqual(calls[0].rate,calls[1].rate);assert.notEqual(calls[0].pitch,calls[1].pitch);
 now+=1000;profile='fox';assert.equal(fire(),true);assert.notEqual(calls[1].voice.name,calls[2].voice.name);
 assert.equal(a.activeNetwork(),'fox');
 root.RBUPregame={active:()=>true};assert.ok(a.pregame('Gunner Stockton recorded 2894 passing yards in 2025.','fox'));
 const intro=calls.at(-1);a.interrupt();a.observe(c,null,{},false);
 assert.equal(calls.at(-1),intro);assert.match(intro.text,/2894 passing yards/);
});

test('pregame uses recognized male speech instead of unaudited studio recordings',()=>{
 const calls=[],clips=[];
 const root={RBUClassicBroadcast:{getStyle:()=> 'espn'},performance:{now:()=>10000},speechSynthesis:{getVoices:()=>[{name:'Natural English David',lang:'en-US'},{name:'Natural English Ryan',lang:'en-US'}],speak:u=>calls.push(u),cancel(){}},SpeechSynthesisUtterance:class{constructor(text){this.text=text}},Audio:class{constructor(path){clips.push(path)}play(){return Promise.resolve()}pause(){}},addEventListener(){}};
 runInNewContext(readFileSync(new URL('./stat-commentary.js',import.meta.url),'utf8'),{window:root});
 const a=root.RBUStatCommentary;
 assert.equal(a.pregame('verified story','espn','stockton-2025'),true);
 assert.equal(clips.length,0);assert.equal(calls[0].text,'verified story');
 assert.equal(a.pregame('new dynamic story','cbs','stockton-2025'),true);
 assert.equal(calls.at(-1).text,'new dynamic story');
 assert.equal(clips.length,0);
 assert.match(calls[0].voice.name,/David|Ryan/);
 assert.equal(a.pregame('different verified story','espn','stockton-2025'),true);
 assert.equal(calls.at(-1).text,'different verified story');assert.equal(clips.length,0);
 root.rbuCommentary={cur:{pri:2}};assert.equal(a.pregame('must not overlap','espn'),false);
});

test('studio chooses a natural voice and does not pick basic robotic system voices',()=>{
 const root={setInterval:()=>1,addEventListener(){},speechSynthesis:{getVoices:()=>[]}};
 runInNewContext(readFileSync(new URL('./stat-commentary.js',import.meta.url),'utf8'),{window:root});
 const a=root.RBUStatCommentary;
 const basic={name:'English David',lang:'en-US',localService:true},natural={name:'Natural English David',lang:'en-US',localService:false},female={name:'Natural English Maya',lang:'en-US',localService:false},unknown={name:'Google US English',lang:'en-US',localService:false};
 assert.equal(a.selectVoice('espn',[basic],true,true),null);
 assert.equal(a.selectVoice('espn',[basic,natural],false,true),natural);
 assert.equal(a.selectVoice('espn',[basic],true,false),null);
 assert.equal(a.selectVoice('espn',[female,unknown,basic],true,false),null);
 assert.equal(a.selectVoice('espn',[female,unknown],false,true),null);
 assert.equal(a.selectVoice('espn',[female,unknown,natural],true,false),natural);
});

test('modern network variants have distinct score geometry, live scores and native restoration',()=>{
 const el=()=>({style:{},hidden:false,children:[],textContent:'',setAttribute(k,v){this[k]=v},appendChild(n){this.children.push(n)},replaceChildren(...v){this.children=v},remove(){},animate(){}});
 const body=el(),native=el();native.getBoundingClientRect=()=>({left:100,width:700,height:50,bottom:640});
 const g={away:{code:'UGA',name:'Georgia',color:'#ba0c2f'},home:{code:'GT',name:'Georgia Tech',color:'#9c844a'},awayScore:14,homeScore:10,quarterText:'3rd',clock:'4:18',down:'1st & 10',downPossession:0,scorebug:'espn'};
 const ticks=[],root={innerWidth:1000,innerHeight:700,RBC27:{online:()=>false},RBCScorebug:{inspect:()=>({visible:true,game:g})},document:{body,querySelector:()=>native,createElement:el},setInterval:f=>{ticks.push(f);return ticks.length},clearInterval(){},addEventListener(){},matchMedia:()=>({matches:true})};
 for(const file of ['broadcast-presentation.js','classic-broadcast.js'])runInNewContext(readFileSync(new URL('./'+file,import.meta.url),'utf8'),{window:root});
 const paint=()=>ticks.forEach(f=>f());paint();
 const bug=body.children.find(n=>n.id==='rbu-classic-scorebug');
 assert.equal(bug.style.gridTemplateRows,'32% 54% 14%');const old=bug.style.borderTop;g.downPossession=1;paint();assert.notEqual(bug.style.borderTop,old);
 for(const style of ['espn','fox','cbs','nbc','nfltnf','tnt','cw','abc','cfp','sec-style','big-ten-style','acc-style','nflespn','nflfox','nflnbc','nflnetflix','usa','flosports','swactv','classic-1990s','classic-2000s','classic-2010s']){
  root.RBUClassicBroadcast.setStyle(style);paint();assert.equal(bug.children[1].textContent,'14');assert.equal(bug.children[3].textContent,'10');assert.equal(native.style.opacity,'0');
  if(style==='fox')assert.equal(bug.style.gridTemplateRows,'68% 32%');
  if(style==='nfltnf')assert.match(bug.style.clipPath,/polygon/);
  if(style==='cw'){assert.equal(bug['data-layout'],'cw-condensed');assert.equal(bug.children[6].textContent,'CW');assert.equal(bug.children[6].style.color,'#ff5a12');}
  if(style==='tnt')assert.equal(bug.style.borderRadius,'30px');
  if(style==='espn'){assert.equal(bug['data-layout'],'espn-blitz');assert.equal(bug.children[1].style.color,'#0b0c10');assert.match(bug.style.background,/linear-gradient/);}
  if(style==='abc'){assert.equal(bug['data-layout'],'abc-blitz');assert.equal(bug.children[1].style.color,'#fff');}
  if(style==='sec-style'){assert.equal(bug['data-layout'],'sec-style-blitz');assert.match(bug.style.border,/ffce45/);}
  if(style==='cfp')assert.equal(bug['data-layout'],'cfp-blitz');
  if(style==='cbs'){assert.equal(bug['data-layout'],'cbs-sport');assert.equal(bug.children[6].textContent,'CBS');}
  if(style==='nbc')assert.equal(bug['data-layout'],'nbc-center-clock');
  if(style==='big-ten-style')assert.equal(bug['data-layout'],'big-ten');
  if(style==='acc-style')assert.equal(bug['data-layout'],'acc-style-blitz');
  if(style==='usa')assert.equal(bug.children[1].style.color,'#10233b');
  if(style==='flosports')assert.equal(bug.children[6].textContent,'FLO');
  if(style==='swactv')assert.equal(bug.children[6].textContent,'SWAC');
 }
});

test('original broadcast renderer remains visible for native supported networks',()=>{
 const el=()=>({style:{},hidden:false,children:[],setAttribute(){},appendChild(n){this.children.push(n)},replaceChildren(...v){this.children=v}});
 const native=el(),body=el(),ticks=[];native.getBoundingClientRect=()=>({left:0,width:800,height:60,bottom:600});
 const g={away:{code:'UGA'},home:{code:'GT'},scorebug:'cw'};
 const upstream={build:'rbu-college-nbc-20261222',forced:'',inspect:()=>({visible:true,game:g}),force(s){this.forced=s;g.scorebug=s},clearForce(){this.forced='';g.scorebug='cw'}};
 const root={RBC27:{online:()=>false},RBCScorebug:upstream,document:{body,querySelector:()=>native,createElement:el},setInterval:f=>{ticks.push(f);return 1},addEventListener(){}};
 runInNewContext(readFileSync(new URL('./classic-broadcast.js',import.meta.url),'utf8'),{window:root});
 ticks[0]();assert.notEqual(native.style.opacity,'0');assert.equal(body.children.length,0);
 root.RBUClassicBroadcast.setStyle('espn');ticks[0]();assert.equal(upstream.forced,'espn');assert.notEqual(native.style.opacity,'0');
 root.RBUClassicBroadcast.setStyle('native');ticks[0]();assert.equal(upstream.forced,'');assert.notEqual(native.style.opacity,'0');
});

test('imported NCAA season records are matched by school, name and year',()=>{
 const player={fname:'Test',lname:'Runner',position:2};
 const root={RBC27:{},ds_map_exists:(m,k)=>!!m&&Object.hasOwn(m,k),ds_map_find_value:(m,k)=>m[k],setInterval:()=>1,clearInterval(){},addEventListener(){},RBUCollegeSeasonStats:[['Example D3','Test Runner',2025,'RB',[['RUSH YDS',123],['RUSH TD',2]],'source',false]]};
 runInNewContext(readFileSync(new URL('./pregame.js',import.meta.url),'utf8'),{window:root});
 const a=root.RBUPregame;
 assert.equal(a.historicFeature([player],'Example D3',2026).fields[0][1],123);
 assert.equal(a.historicFeature([player],'Another school',2026),null);
 assert.equal(a.historicFeature([player],'Example D3',2024),null);
});

test('all modern network scoring packages render verified result text without obscuring the native scoreboard',()=>{
 const mk=()=>({style:{},hidden:false,children:[],textContent:'',setAttribute(k,v){this[k]=v},appendChild(n){this.children.push(n)},replaceChildren(...v){this.children=v},animate(){return {cancel(){}}}});
 const native=mk(),body=mk();native.getBoundingClientRect=()=>({left:100,right:900,top:530,bottom:590,width:800,height:60});
 const g={away:{code:'UGA',name:'Georgia',color:'#ba0c2f'},home:{code:'GT',name:'Georgia Tech',color:'#a88b49'},awayScore:7,homeScore:3,quarterText:'1st',clock:'2:30',down:'1st & 10',downPossession:0,scorebug:'cw'};
 const c={gmldown:1,gmlpossession:0,gmlstate:2};
 const root={innerWidth:1000,innerHeight:650,RBC27:{online:()=>false,controller:()=>c},RBCScorebug:{build:'native',inspect:()=>({visible:true,game:g})},RBUStatCommentary:{scoringPlay:()=>({side:0,kind:'run',name:'Nate Frazier',yards:42})},document:{body,querySelector:()=>native,createElement:mk},setInterval:()=>1,clearInterval(){},addEventListener(){},matchMedia:()=>({matches:true})};
 runInNewContext(readFileSync(new URL('./broadcast-presentation.js',import.meta.url),'utf8'),{window:root});
 const a=root.RBUBroadcastPresentation;
 const text=n=>[n.textContent,...n.children.flatMap(text)].join(' ');
 for(const id of a.profiles.filter(v=>!v.startsWith('classic-'))){
  g.scorebug=id;assert.ok(a.scoringLayout(id),id);
  assert.equal(a.nativeAnnouncement(6,'Touchdown','',c),true,id);
  const layer=body.children.find(n=>n.id==='rbu-broadcast-presentation');
  assert.match(text(layer),/TOUCHDOWN/,id);assert.match(text(layer),/NATE FRAZIER/,id);
  assert.ok(parseFloat(layer.style.top)+parseFloat(layer.style.height)<=530,id);
  assert.ok(parseFloat(layer.style.left)+parseFloat(layer.style.width)<=1000,id);
  assert.equal(a.current().profile,id);assert.equal(a.current().points,6);
 }
 assert.equal(a.scoringLayout('fox')[0],a.scoringLayout('big-ten-style')[0]);
 assert.notEqual(a.scoringLayout('fox')[0],a.scoringLayout('nflfox')[0]);
});

test('1998 historical selections represent I-A, I-AA and Division II',()=>{
 const root={};runInNewContext(readFileSync(new URL('./historical-rosters.js',import.meta.url),'utf8'),{window:root});
 runInNewContext(readFileSync(new URL('./historical-exhibition.js',import.meta.url),'utf8'),{window:root});
 const early=root.RBUHistoricalPacks.filter(p=>p.year===1998);
 for(const [uid,division,qb] of [[149,'I-A','Tee Martin'],[173,'I-AA','Brian Ah Yat'],[419,'II','Mac Hurley']]){
  const pack=early.find(p=>p.teamUid===uid);assert.ok(pack);assert.equal(pack.historicalDivision,division);
  const validated=root.RBUHistoricalExhibition.validate(pack);
  assert.equal(validated.players.length,24);assert.equal(validated.players[0].name,qb);
  assert.equal(new Set(validated.players.map(p=>[p.skin,p.face_y,p.face_x].join(':'))).size,24);
 }
});
