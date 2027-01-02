import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('./expansion-college-gameday.js',import.meta.url),'utf8');
function storage(){const data=new Map();return {getItem(k){return data.has(k)?data.get(k):null;},setItem(k,v){data.set(k,String(v));},removeItem(k){data.delete(k);}};}
function boot(extra={}){
 const root={localStorage:extra.storage||storage(),navigator:{},global:{},...extra.root};
 runInNewContext(source,{window:root,console});
 return {root,api:root.RBUCollegeGameDay};
}
const CONF={SEC:'Southeastern Conference',B1G:'Big Ten Conference',BIG12:'Big 12 Conference',ACC:'Atlantic Coast Conference',BIGSKY:'Big Sky Conference',MVC:'Missouri Valley Football Conference',GLIAC:'Great Lakes Intercollegiate Athletic Conference',NSIC:'Northern Intercollegiate Conference'};
function makeMeta(names,opts={}){
 const league=opts.league||'FBS';
 return names.map((name,i)=>({sport:'college',league,nativeUid:i+1,name,names:[name],
  abbreviations:[(opts.abbr&&opts.abbr[i])||name.split(/\s+/).map(w=>w[0]).join('').toUpperCase().slice(0,4)],
  espnTeamId:opts.espn&&opts.espn[i]!==undefined?opts.espn[i]:null,
  nativeState:(opts.states&&opts.states[i])||'TX',
  colors:{shirt:(opts.colors&&opts.colors[i])||['#ba122b','#1b3d7a','#0d5c3a','#5b2a86','#c2410c','#0f766e','#7f1d1d','#1e3a8a'][i%8],helmet:'#f2f2f2',pants:'#1b3d7a',tertiary:'#ffd35c'},
  rivalNativeUid:opts.rivals&&opts.rivals[i]?opts.rivals[i]:null,
  conferenceByYear:opts.conferenceByYear&&opts.conferenceByYear[name]?opts.conferenceByYear[name]:(()=>{const c=(opts.conferences&&opts.conferences[i])||CONF.B1G;const m={};for(let y=1998;y<=2026;y++)m[String(y)]=c;return m;})(),
  divisionByYear:opts.divisionByYear&&opts.divisionByYear[name]?opts.divisionByYear[name]:(()=>{const m={};for(let y=1998;y<=2026;y++)m[String(y)]=league;return m;})()
 }));
}
function roundRobin(teams,weeks=12){
 const list=[];const n=teams.length,half=Math.floor(n/2);
 for(let w=1;w<=weeks;w++){
  for(let i=0;i<half;i++){
   const a=teams[i],b=teams[half+((i+w)%half)];
   if(a.uid===b.uid)continue;
   list.push({week:w,away_team:a.uid,home_team:b.uid});
  }
 }
 return list;
}
function masterFor(teams,sched,week,userUid,extra={}){return {gmlco_mode:true,gmlweek:week,gmlyear:2026,gmlmyteam_id:userUid,gmlteamlist:teams,gmlschedule:sched,...extra};}
function nativeTeams(meta,opts={}){
 return meta.map((m,i)=>({uid:m.nativeUid,name:m.name,colshirt:m.colors.shirt,colhelmet:m.colors.helmet,colpants:m.colors.pants,coltertiary:m.colors.tertiary,offense:opts.offense?opts.offense[i]:4+(i%6),defense:opts.defense?opts.defense[i]:4+((i*3)%6),conference:m.conferenceByYear['2026']}));
}
const ROSTER=[
 {fname:'Jalen',lname:'Stone',position:1,condition:96,skill:90,stars:5,year:3,number:7,season_yards:2410,season_touchdowns:24,season_int:4,season_complete:188,season_attempts:265},
 {fname:'Andre',lname:'Cole',position:2,condition:61,skill:84,stars:4,year:2,number:22,season_rush_yards:980,season_rush_attempts:170,season_rush_touchdowns:11},
 {fname:'Miles',lname:'Hale',position:3,condition:-1,skill:80,stars:4,year:4,number:11,season_yards:760,season_complete:54,season_touchdowns:8}
];
function build(api,master,meta,opts={}){
 return api.showData({master,metaTeams:meta,year:opts.year??2026,week:opts.week??master.gmlweek,userUid:opts.userUid??master.gmlmyteam_id,division:opts.division,forceManual:opts.forceManual,matchup:opts.matchup,weather:opts.weather,featureGameId:opts.featureGameId});
}
function completeWeek(sched,week,seed=1){
 for(const f of sched){if(f.week!==week)continue;const h=((week*7+f.away_team*3+f.home_team*5+seed)%29);f.away_score=10+((h+f.away_team)%17);f.home_score=10+((h+f.home_team*2)%17);if(f.away_score===f.home_score)f.home_score++;}
}

test('broadcast model has all 14 segments, ordered beats and data-driven lines',()=>{
 const names=['Texas','Oklahoma','Ohio State','Michigan','Alabama','Georgia','Oregon','USC','Clemson','Notre Dame'];
 const meta=makeMeta(names,{espn:[251,201,194,130,333,61,248,30,228,87],conferences:[CONF.BIG12,CONF.BIG12,CONF.B1G,CONF.B1G,CONF.SEC,CONF.SEC,'Pac-12 Conference','Pac-12 Conference',CONF.ACC,'FBS Independents'],rivals:{3:4,4:3}});
 const teams=nativeTeams(meta);const sched=roundRobin(teams);completeWeek(sched,1);completeWeek(sched,2);completeWeek(sched,3);completeWeek(sched,4);
 const master=masterFor(teams,sched,5,1,{gmlroster:ROSTER});
 const {root,api}=boot();
 const model=build(api,master,meta,{week:5});
 const order=['opening','welcome','last-week','top25','feature-player','heisman','playoffs','upset-alerts','rivalries','game-of-week','guest-picker','predictions','headgear','closing'];
 assert.deepEqual(Object.keys(model.plan.segments),order);
 assert.equal(api.showSegments().length,14);
 let allTexts=[];let total=0;
 for(const id of order){
  const seg=model.plan.segments[id];assert.ok(seg.duration>2500,id+' duration');assert.ok(seg.steps.length>=1,id+' steps');
  let last=-1;for(const s of seg.steps){assert.ok(s.at>=last,id+' beats ordered');last=s.at;assert.ok(s.text&&s.text.length>8,id+' text');assert.ok(s.dur>1000,id+' beat duration');allTexts.push(s.text);}
  assert.ok(seg.duration>seg.steps[seg.steps.length-1].at);
  total+=seg.duration;
 }
 assert.equal(new Set(allTexts).size,allTexts.length,'no duplicate step text in one show');
 assert.ok(total>300000,'full show runs several minutes');
 const joined=allTexts.join(' ');
 assert.ok(joined.includes(model.host.university),'host campus named');
 assert.ok(joined.includes(model.host.stadium),'stadium named');
 assert.ok(joined.includes('Jalen Stone'),'featured player recognized');
 assert.ok(joined.includes('Miles Hale'),'injury recognized');
 assert.ok(joined.includes('Jalen Stone has 2410 passing yards'),'player stats spoken');
 assert.ok(joined.includes('71% completion percentage'));
 assert.ok(joined.includes(model.rankings[0].team.name),'No. 1 team discussed');
 assert.ok(joined.includes(model.featuredGame.away.name)&&joined.includes(model.featuredGame.home.name),'game of week discussed');
 assert.ok(joined.includes(model.guest.name),'guest picker named');
 assert.ok(joined.includes(model.headgear.team.name),'headgear pick named');
 assert.ok(model.storylines.length>=5);
 assert.ok(model.ticker.length>=8);
 for(const text of ['FEATURED MATCHUPS','TOP 25 GAMES','RIVALRIES','CONFERENCE GAMES','MY TEAM','ALL GAMES'])assert.ok(source.includes(text),text);
 assert.ok(!source.includes('Game 1/'),'no Game 1/174 counter');
 assert.ok(!source.includes('Game 1 of'));
});

test('game categories cover every scheduled matchup and put my team first',()=>{
 const names=['Texas','Oklahoma','Ohio State','Michigan','Alabama','Georgia','Oregon','USC'];
 const meta=makeMeta(names,{rivals:{1:2,2:1}});const teams=nativeTeams(meta);const sched=roundRobin(teams);
 const master=masterFor(teams,sched,4,1);
 const {api}=boot();const model=build(api,master,meta,{week:4});
 assert.deepEqual(Object.keys(model.categories),['featured','top25','rivalries','conference','myTeam','all']);
 const ids=new Set(model.seasonGames.map(g=>g.id));
 assert.equal(model.categories.all.length,ids.size,'all scheduled games accessible');
 assert.ok(model.categories.all.every(g=>ids.has(g.id)));
 assert.ok(model.categories.myTeam.length>0);
 assert.ok(model.categories.myTeam.every(g=>g.user&&(g.awayUid===1||g.homeUid===1)));
 assert.ok(model.categories.featured.length<=8&&model.categories.featured.length>0);
 assert.ok(model.categories.featured.every(g=>g.tags.featured));
 const firstAll=model.categories.all[0];assert.ok(firstAll.week<=model.categories.all[model.categories.all.length-1].week);
 assert.ok(model.categories.conference.every(g=>g.conferenceGame));
});

test('real team logos use ESPN CDN ids with original crest fallback',()=>{
 const names=['Texas','Oklahoma','Montana'];
 const meta=makeMeta(names,{espn:[251,201,null]});
 assert.equal(meta[0].espnTeamId,251);assert.equal(meta[2].espnTeamId,null);
 const teams=nativeTeams(meta);const sched=roundRobin(teams,4);const master=masterFor(teams,sched,2,1);
 const {api}=boot();const model=build(api,master,meta,{week:2});
 const texas=model.teamByUid.get(1),sooners=model.teamByUid.get(2),montana=model.teamByUid.get(3);
 assert.equal(texas.logoUrl,'https://a.espncdn.com/i/teamlogos/ncaa/500/251.png');
 assert.equal(sooners.logoUrl,'https://a.espncdn.com/i/teamlogos/ncaa/500/201.png');
 assert.equal(montana.logoUrl,null,'missing ESPN id keeps crest fallback');
 assert.ok(texas.crest&&texas.colors.primary&&texas.colors.secondary);
 assert.ok(model.host.logoUrl||model.host.team.crest);
 const src=source;
 for(const marker of ['ESPN_LOGO_BASE','a.espncdn.com/i/teamlogos/ncaa/500/','drawCrest','drawLogo','No licensed ESPN or College GameDay artwork is bundled.'])assert.ok(src.includes(marker),marker);
});

test('weekly host campus changes with memory and last week results update commentary',()=>{
 const st=storage();const names=['Texas','Oklahoma','Nebraska','Colorado','Missouri','Iowa State','Kansas','Kansas State','Texas A&M','Texas Tech','Baylor','Oklahoma State'];
 const meta=makeMeta(names,{espn:names.map((_,i)=>200+i),conferences:names.map(()=>CONF.BIG12),rivals:{1:2,2:1}});
 const teams=nativeTeams(meta,{offense:names.map((_,i)=>4+(i%6)),defense:names.map((_,i)=>4+((i*4)%6))});const sched=roundRobin(teams,10);
 const master=masterFor(teams,sched,5,1);
 const {api}=boot({storage:st});
 const week5=build(api,master,meta,{week:5,year:2026});
 assert.ok(week5.host&&week5.host.university&&week5.host.city&&week5.host.stadium);
 assert.ok(week5.host.reason&&week5.host.reason.length>5);
 assert.ok(week5.host.university!=='Generic City');
 assert.equal(api.rememberWeek(week5),true);
 const memWk5=week5.host.team.uid;
 assert.ok(week5.nextHost&&week5.nextHost.week===6);
 completeWeek(sched,5);
 const week6=build(api,master,meta,{week:6,year:2026});
 assert.notEqual(week6.host.team.uid,memWk5,'host campus changes the next week');
 assert.equal(week6.lastWeek.hasResults,true);
 assert.equal(week6.lastWeek.records.available,true);
 const stats=week6.lastWeek.records.analystStats;
 assert.ok(stats.cole.total>=5&&stats.cole.correct+stats.cole.total>0);
 assert.ok(week6.lastWeek.records.calls.length>0);
 const lwText=week6.lines['last-week'].map(x=>x.text).join(' ');
 assert.ok(lwText.includes('Our desk went'),'prediction record remembered');
 assert.ok(lwText.includes('of 10')||/\d+ of \d+/.test(lwText));
 assert.ok(week6.plan.segments['last-week'].steps.some(s=>/Week 5|Final:/i.test(s.text)));
 assert.ok(week6.lines.top25.some(x=>/No\. 1/.test(x.text)),'poll updated from last week poll');
 assert.ok(Array.isArray(week6.previousPoll));
 assert.ok(week6.rankings.some(r=>r.prevRank!=null),'previous poll remembered for movement');
 const mem=JSON.parse(st.getItem('rb_expansion_college_gameday_memory_v2'));
 const season=Object.values(mem.seasons)[0];
 assert.ok(season.predictions['5']&&season.hosts['5']&&season.polls['5']);
 assert.ok(Object.keys(season.predictions['5']).length>=5);
 api.rememberWeek(week6);completeWeek(sched,6);
 const week7=build(api,master,meta,{week:7,year:2026});
 assert.notEqual(week7.host.team.uid,week6.host.team.uid);
 assert.equal(week7.lastWeek.records.available,true);
 const before=new Set(week5.plan.segments.welcome.steps.map(s=>s.text));
 let repeated=0;for(const raw of week7.plan.segments.welcome.steps){const txt=raw.text.replace(/^(Looking at the film: |The data says this: |Listen to me: |I am calling it now: |From a scout’s view: |Watch the trenches: |Back in my day: |I have seen this movie before: |The headgear says this: |Chaos time: )/,'');for(const old of before){const stripped=old.replace(/^(Looking at the film: |The data says this: |Listen to me: |I am calling it now: |From a scout’s view: |Watch the trenches: |Back in my day: |I have seen this movie before: |The headgear says this: |Chaos time: )/,'');if(txt===stripped)repeated++;}}
 assert.equal(repeated,0,'new week does not repeat the same body text');
});

test('predictions, guest picker and mascot headgear plans are animated and deterministic',()=>{
 const names=['Texas','Oklahoma','Ohio State','Michigan','Alabama','Georgia','Oregon','USC'];
 const meta=makeMeta(names,{espn:[251,201,194,130,333,61,248,30]});
 const teams=nativeTeams(meta,{offense:[8,7,9,6,9,8,7,6],defense:[8,7,9,8,9,8,6,6]});const sched=roundRobin(teams,10);
 const master=masterFor(teams,sched,5,1);
 const a=boot(),b=boot();
 const m1=build(a.api,master,meta,{week:5,year:2026});const m2=build(b.api,master,meta,{week:5,year:2026});
 assert.equal(m1.predictionsAll.length,4,'focus week has games');
 for(const pred of m1.predictionsAll){
  assert.equal(pred.picks.length,5);
  assert.deepEqual(Array.from(pred.picks,p=>p.analystId).sort(),['cole','dee','maya','nico','rex']);
  for(const p of pred.picks){
   assert.ok(p.pickUid===pred.game.awayUid||p.pickUid===pred.game.homeUid);
   assert.ok(Number.isInteger(p.projAway)&&Number.isInteger(p.projHome));
   assert.notEqual(p.projAway,p.projHome,'projected score has a winner');
   assert.ok(p.projAway>=0&&p.projHome>=0);
   assert.ok(p.margin>=1);
  }
  assert.ok(pred.avgAway>=0&&pred.avgHome>=0);
  const tallyTotal=Object.values(pred.tally).reduce((x,y)=>x+y,0);assert.equal(tallyTotal,5);
  assert.equal(pred.split,Object.keys(pred.tally).length>1);
 }
 assert.equal(JSON.stringify(m1.predictionsAll.map(p=>p.picks.map(x=>[x.analystId,x.pickUid,x.projAway,x.projHome]))),JSON.stringify(m2.predictionsAll.map(p=>p.picks.map(x=>[x.analystId,x.pickUid,x.projAway,x.projHome]))),'same data gives same picks');
 assert.ok(m1.predictionsAll.some(p=>p.split),'at least one game has desk disagreement');
 const psteps=m1.plan.segments.predictions.steps;
 assert.equal(psteps[0].kind,'prediction-intro');
 assert.ok(psteps.filter(s=>s.kind==='prediction-pick').length===5,'each analyst makes a full pick');
 assert.ok(psteps.filter(s=>s.kind==='prediction-rapid').length>=1,'rapid fire recap');
 for(const s of psteps){if(s.kind==='prediction-pick'){const p=m1.predictionById.get(s.gameId).picks.find(x=>x.analystId===s.analystId);assert.ok(s.text.includes(p.pickName),'spoken pick names the team');assert.ok(/\d+-\d+|\d+ to \d+/.test(s.text),'spoken analysis mentions score');}}
 const full=m1.predictions[0];assert.ok(full.picks.some((p,i)=>i>0&&p.pickUid!==full.picks[0].pickUid)||!full.split);
 const hg=m1.headgear;assert.ok(hg&&hg.team&&hg.game&&hg.pick);
 const rexPick=full.picks.find(p=>p.analystId==='rex');assert.equal(hg.team.uid,rexPick.pickUid,'headgear matches Rex final pick');
 const hsteps=m1.plan.segments.headgear.steps;
 assert.equal(JSON.stringify(hsteps.map(s=>s.kind)),JSON.stringify(['headgear-intro','headgear-reveal','headgear-celebrate']));
 assert.equal(hsteps[1].pickUid,hg.team.uid);
 assert.equal(hsteps[1].gameId,hg.game.id);
 assert.ok(hsteps[1].text.includes(hg.team.name)&&hsteps[1].text.includes('headgear'));
 assert.ok(hsteps[2].text.includes('fans'));
 assert.ok(m1.guest&&m1.guest.name&&m1.guest.title&&m1.guest.pickTeam&&m1.guest.baseLine);
 assert.ok(m1.guest.pickTeam.uid===m1.guest.game.awayUid||m1.guest.pickTeam.uid===m1.guest.game.homeUid);
 assert.ok(m1.plan.segments['guest-picker'].steps.some(s=>s.speaker==='guest'));
 const lstep=hsteps[1];assert.ok(typeof m1.headgear.line==='string'&&m1.headgear.line.includes(hg.team.name));
});

test('FCS, Division II and historical seasons use era conferences and postseason formats',()=>{
 const fcsNames=['Montana','Montana State','South Dakota State','Villanova','Delaware','Furman','Yale','Harvard'];
 const fcsMeta=makeMeta(fcsNames,{league:'FCS',conferences:fcsNames.map(()=>CONF.BIGSKY),espn:[149,147,2571,2585,48,231,252,108]});
 const fcsTeams=nativeTeams(fcsMeta);const fcsSched=roundRobin(fcsTeams,10);const {api}=boot();
 const fcs=build(api,masterFor(fcsTeams,fcsSched,5,1),fcsMeta,{week:5,year:2026});
 assert.equal(fcs.division,'FCS');assert.equal(fcs.divisionLabel,'FCS');
 assert.equal(fcs.teamByUid.get(1).conference,'Big Sky Conference');
 assert.equal(fcs.playoff.title,'FCS PLAYOFF PROJECTION');
 assert.equal(fcs.playoff.fieldSize,24);
 assert.equal(fcs.playoff.seeds.length,8,'every available team enters the projection');
 assert.equal(fcs.playoff.seeds.filter(s=>s.bye).length,6);
 assert.equal(fcs.playoff.matchups.length,1,'two remaining teams meet in the first round');
 assert.ok(fcs.playoff.seeds.some(s=>s.bye));
 assert.ok(fcs.lines.playoffs.map(x=>x.text).join(' ').includes('24-team bracket'));
 assert.ok(fcs.lines.playoffs.map(x=>x.text).join(' ').includes('FCS postseason'));
 assert.ok(fcs.host.university&&fcs.host.city&&fcs.host.stadium);

 const d2Names=['Grand Valley State','Ferris State','Valdosta State','Minnesota State','Pittsburg State','Harding','Lenoir-Rhyne','West Florida'];
 const d2Meta=makeMeta(d2Names,{league:'D2',conferences:d2Names.map(()=>CONF.GLIAC)});
 const d2Teams=nativeTeams(d2Meta);const d2Sched=roundRobin(d2Teams,10);
 const d2=build(api,masterFor(d2Teams,d2Sched,5,1),d2Meta,{week:5,year:2026});
 assert.equal(d2.division,'D2');assert.equal(d2.divisionLabel,'Division II');
 assert.equal(d2.playoff.title,'D2 PLAYOFF PROJECTION');
 assert.equal(d2.playoff.fieldSize,32);
 assert.equal(d2.playoff.seeds.length,8);
 assert.equal(d2.playoff.byes,0);
 assert.equal(d2.playoff.matchups.length,4,'every available D2 team plays in the first round');
 assert.ok(d2.lines.playoffs.map(x=>x.text).join(' ').includes('Division II postseason'));
 assert.ok(d2.lines.playoffs.map(x=>x.text).join(' ').includes('32-team bracket'));

 const oldNames=['Texas','Oklahoma','Nebraska','Colorado','Missouri','Iowa State','Kansas','Kansas State'];
 const texasConf={};for(let y=1998;y<=2026;y++)texasConf[String(y)]=y<=2011?CONF.BIG12:y<=2023?CONF.BIG12:CONF.SEC;
 const oldMeta=makeMeta(oldNames,{espn:[251,201,158,38,142,66,230,230],conferenceByYear:{Texas:texasConf}});
 const oldTeams=nativeTeams(oldMeta);const oldSched=roundRobin(oldTeams,10);
 const bcs=build(api,masterFor(oldTeams,oldSched,5,1,{gmlyear:1}),oldMeta,{week:5,year:2010});
 assert.equal(bcs.year,2010);assert.equal(bcs.era.label,'BCS ERA');assert.equal(bcs.era.postseasonLabel,'BCS');
 assert.equal(bcs.teamByUid.get(1).conference,'Big 12 Conference');
 assert.equal(bcs.playoff.title,'BCS PROJECTION');assert.equal(bcs.playoff.formatLabel,'BCS');
 assert.ok(bcs.playoff.matchups.some(mu=>/BCS NATIONAL CHAMPIONSHIP/.test(mu.label)));
 assert.ok(bcs.lines.playoffs.map(x=>x.text).join(' ').includes('BCS'));
 const cfp4=build(api,masterFor(oldTeams,oldSched,5,1,{gmlyear:1}),oldMeta,{week:5,year:2018});
 assert.equal(cfp4.era.label,'4-TEAM CFP ERA');assert.equal(cfp4.playoff.seeds.length,4);assert.equal(cfp4.playoff.matchups.length,2);
 const modern=build(api,masterFor(oldTeams,oldSched,5,1),oldMeta,{week:5,year:2026});
 assert.equal(modern.era.label,'12-TEAM CFP ERA');assert.equal(modern.playoff.fieldSize,12);
 assert.equal(modern.teamByUid.get(1).conference,'Southeastern Conference');
 // historical year comes from Coach Mode when the master season counter is a small number
 const root={localStorage:storage(),navigator:{},global:{},RBC27CoachMode:{historicalYear:()=>2008},RBC27:{master:()=>masterFor(oldTeams,oldSched,5,1,{gmlyear:1})},RBECoachDashboard:{coachSide:()=>'college'}};
 runInNewContext(source,{window:root,console});
 const hist=root.RBUCollegeGameDay.showData({master:root.RBC27.master(),metaTeams:oldMeta,userUid:1,week:5});
 assert.equal(hist.year,2008);assert.equal(hist.era.label,'BCS ERA');
});

test('exhibition and manual matchups build a full show with host weather and rivalry context',()=>{
 const names=['Ohio State','Michigan'];const meta=makeMeta(names,{espn:[194,130],conferences:[CONF.B1G,CONF.B1G],rivals:{1:2,2:1},colors:['#bb0000','#00274c'],states:['OH','MI']});
 const {root,api}=boot({root:{RBECoachDashboard:{coachSide:()=>null}}});
 root.RBEStadiumPreview={readState:()=>({home:'Ohio State',away:'Michigan',stadium:'Ohio Stadium',weather:'Snow',broadcast:'Big Noon'})};
 const matchup=api.currentMatchup();assert.equal(matchup.source,'exhibition');
 const model=api.showData({matchup,forceManual:true,metaTeams:meta,year:2026,week:6});
 assert.equal(model.mode,'exhibition');
 assert.equal(model.featuredGame.away.name,'Michigan');assert.equal(model.featuredGame.home.name,'Ohio State');
 assert.equal(model.featuredGame.rivalry,true);assert.equal(model.featuredGame.conferenceGame,true);
 assert.equal(model.host.university,'Ohio State');assert.equal(model.host.city,'Columbus');assert.equal(model.host.stadium,'Ohio Stadium');
 assert.equal(model.host.weather.label,'SNOW');
 assert.equal(model.featuredGame.home.logoUrl,'https://a.espncdn.com/i/teamlogos/ncaa/500/194.png');
 assert.equal(model.plan.segments['game-of-week'].steps[0].text.includes('Game of the Week: Michigan at Ohio State'),true);
 assert.ok(model.plan.segments['game-of-week'].steps.some(s=>/SNOW|forecast/i.test(s.text)));
 assert.ok(model.plan.segments.headgear.steps.length===3&&model.plan.segments.predictions.steps.length>=6);
 assert.ok(model.lines['last-week'].join(' ').length===0||model.lines['last-week'].length>=1);
});

test('animation, voice and audio settings follow device defaults and persist locally',()=>{
 const st=storage();
 const first=boot({storage:st,root:{RBEFeatureHub:{lowEffects:true},matchMedia:()=>({matches:false}),navigator:{hardwareConcurrency:8,deviceMemory:8}}});
 assert.equal(first.api.settings().animations,'lite','Low Effects defaults to lite animations');
 assert.equal(first.api.settings().auto,true);
 const saved=first.api.setSettings({animations:'full',voice:false,audio:false,volume:150});
 assert.equal(saved.animations,'full');assert.equal(saved.voice,false);assert.equal(saved.audio,false);assert.equal(saved.volume,100);
 assert.equal(first.api.setSettings({animations:'turbo'}).animations,'full');
 const copy=first.api.settings();copy.animations='off';assert.equal(first.api.settings().animations,'full','settings getter returns a copy');
 const second=boot({storage:st});
 assert.equal(JSON.stringify(second.api.settings()),JSON.stringify(first.api.settings()),'saved settings survive a reload');
 const reduce=boot({root:{matchMedia:q=>q.includes('prefers-reduced-motion')?{matches:true}:{matches:false}}});
 assert.equal(reduce.api.settings().animations,'off','reduced motion turns ambient animation off');
 assert.equal(reduce.api.settings().auto,false,'reduced motion stops auto-advance');
 const low=boot({root:{navigator:{hardwareConcurrency:2,deviceMemory:2}}});
 assert.equal(low.api.settings().animations,'lite','low-power devices default to lite');
});

test('full FCS and Division II brackets fill every seed and slot, with conference champions as auto bids',()=>{
 const fcsNames=Array.from({length:26},(_,i)=>'FCS Program '+(i+1));
 const fcsMeta=makeMeta(fcsNames,{league:'FCS',conferences:fcsNames.map((_,i)=>i%2?CONF.MVC:CONF.BIGSKY)});
 const fcsTeams=nativeTeams(fcsMeta);const fcsSched=roundRobin(fcsTeams,10);completeWeek(fcsSched,1);completeWeek(fcsSched,2);
 const {api}=boot();
 const fcs=build(api,masterFor(fcsTeams,fcsSched,5,1),fcsMeta,{week:5,year:2026});
 const fp=fcs.playoff;
 assert.equal(fp.fieldSize,24);assert.equal(fp.seeds.length,24,'24-team FCS field has 24 seeds');
 assert.equal(fp.byes,8);assert.equal(fp.seeds.filter(s=>s.bye).length,8,'top eight seeds receive byes');
 assert.equal(fp.matchups.length,8,'16 remaining teams form eight first-round games');
 assert.equal(fp.matchups[0].homeSeed,9);assert.equal(fp.matchups[0].awaySeed,24);
 assert.equal(new Set(fp.matchups.flatMap(m=>[m.home.uid,m.away.uid])).size,16,'every non-bye team appears once');
 assert.equal(fp.autoBids.length,2,'each conference contributes its highest-ranked team as an auto bid');
 assert.ok(fp.autoBids.every(t=>fp.seeds.some(s=>s.team.uid===t.uid&&s.autoBid)));
 assert.ok(fp.seeds.slice(0,8).every(s=>s.bye)&&fp.seeds.slice(8).every(s=>!s.bye),'the top eight seeds receive byes');

 const d2Names=Array.from({length:34},(_,i)=>'D2 Program '+(i+1));
 const d2Meta=makeMeta(d2Names,{league:'D2',conferences:d2Names.map((_,i)=>i%2?CONF.GLIAC:CONF.NSIC)});
 const d2Teams=nativeTeams(d2Meta);const d2Sched=roundRobin(d2Teams,10);completeWeek(d2Sched,1);completeWeek(d2Sched,2);
 const d2=build(api,masterFor(d2Teams,d2Sched,5,1),d2Meta,{week:5,year:2026});
 const dp=d2.playoff;
 assert.equal(dp.fieldSize,32);assert.equal(dp.seeds.length,32,'32-team Division II field has 32 seeds');
 assert.equal(dp.byes,0);assert.equal(dp.seeds.filter(s=>s.bye).length,0);
 assert.equal(dp.matchups.length,16,'32 teams form 16 first-round games');
 assert.equal(new Set(dp.matchups.flatMap(m=>[m.home.uid,m.away.uid])).size,32,'every seed appears once');
 assert.equal(dp.autoBids.length,2);assert.ok(dp.autoBids.every(t=>dp.seeds.some(s=>s.team.uid===t.uid&&s.autoBid)));
});

test('12-team CFP gives byes only to the highest-ranked conference champions',()=>{
 const names=Array.from({length:16},(_,i)=>'CFP Program '+(i+1));
 const confs=[CONF.SEC,CONF.SEC,CONF.SEC,CONF.SEC,CONF.B1G,CONF.B1G,CONF.B1G,CONF.BIG12,CONF.BIG12,CONF.BIG12,CONF.ACC,CONF.ACC,CONF.ACC,'Pac-12 Conference','Pac-12 Conference','Pac-12 Conference'];
 const meta=makeMeta(names,{conferences:confs});
 const teams=nativeTeams(meta);const sched=roundRobin(teams,12);for(let w=1;w<=4;w++)completeWeek(sched,w,w);
 const {api}=boot();const model=build(api,masterFor(teams,sched,5,1),meta,{week:5,year:2026});
 const pl=model.playoff;
 assert.equal(pl.fieldSize,12);assert.equal(pl.seeds.length,12);
 assert.equal(pl.autoBids.length,5,'five conference champions qualify');
 assert.equal(pl.byes,4);assert.equal(pl.seeds.filter(s=>s.bye).length,4);
 const byeSeeds=pl.seeds.filter(s=>s.bye);
 assert.ok(byeSeeds.every(s=>s.autoBid),'every bye belongs to a conference champion');
 assert.equal(new Set(byeSeeds.map(s=>s.team.conference)).size,4,'four different conference champions get byes');
 assert.ok(pl.seeds.some(s=>!s.autoBid),'at-large teams fill the rest of the field');
 assert.ok(pl.seeds.filter(s=>!s.autoBid).every(s=>!s.bye),'no at-large team gets a bye');
 assert.equal(pl.matchups.length,4,'eight non-bye teams form four first-round games');
 assert.equal(new Set(pl.matchups.flatMap(m=>[m.home.uid,m.away.uid])).size,8);
});

test('an active exhibition preview takes priority over an active Coach Mode save',()=>{
 const names=['Ohio State','Michigan','Texas','Oklahoma'];const meta=makeMeta(names,{conferences:[CONF.B1G,CONF.B1G,CONF.SEC,CONF.SEC],rivals:{1:2,2:1}});
 const teams=nativeTeams(meta);const sched=roundRobin(teams,12);
 const master=masterFor(teams,sched,5,1,{gmlroster:ROSTER});
 const {root,api}=boot({root:{
  RBECoachDashboard:{coachSide:()=>'college'},
  RBC27:{master:()=>master},
  ds_exists:()=>true,
  global:{gmlexhibition:true},
  RBEStadiumPreview:{readState:()=>({home:'Michigan',away:'Ohio State',stadium:'Michigan Stadium',weather:'Snow',broadcast:'Big Noon'})}
 }});
 const matchup=api.currentMatchup();
 assert.equal(matchup.source,'exhibition','exhibition preview wins even with a college coach save');
 assert.equal(matchup.home,'Michigan');assert.equal(matchup.away,'Ohio State');
 const model=api.showData({matchup,forceManual:true,metaTeams:meta,year:2026,week:6});
 assert.equal(model.mode,'exhibition');assert.equal(model.featuredGame.away.name,'Ohio State');assert.equal(model.featuredGame.home.name,'Michigan');
 assert.equal(model.host.city,'Ann Arbor');assert.equal(model.host.stadium,'Michigan Stadium');
});

test('GameDay uses clean speech, waits for the actual voice and ignores stale completions',()=>{
 const calls=[],voices=['Fred','Ralph','Alex','Andrew Neural','Samantha Enhanced'].map(name=>({name,lang:'en-US'}));
 const root={localStorage:storage(),navigator:{},global:{},SpeechSynthesisUtterance:class{constructor(text){this.text=text;}},
  speechSynthesis:{speak:u=>calls.push(u),getVoices:()=>voices,cancel(){}}};
 runInNewContext(source.replace(' root.RBUCollegeGameDay={',' root.testDesk={speak,advanceTurn,cancelSpeech,start:p=>{playback=p}}; root.RBUCollegeGameDay={'),{window:root,console});
 const p={model:{},steps:[{at:0},{at:3000}],stepIndex:0,segElapsed:2900,segmentDuration:7000};
 const desk=root.testDesk;desk.start(p);
 desk.speak('rex','No. 4 wins 27-21!');
 const first=calls[0];assert.equal(first.pitch,1);assert.equal(first.voice.name,'Andrew Neural');
 assert.equal(first.text,'number 4 wins 27 to 21.');
 assert.equal(desk.advanceTurn(p,400,Date.now()),2999);
 first.onend();assert.equal(desk.advanceTurn(p,400,p.turnReady-1),2999);
 assert.equal(desk.advanceTurn(p,400,p.turnReady+1),3000);
 desk.speak('maya','Who do you like?');assert.equal(calls[1].voice.name,'Samantha Enhanced');
 desk.cancelSpeech();desk.speak('dee','I like Georgia.');
 calls[1].onend();assert.equal(p.speechUtter,calls[2]);
 assert.equal(desk.advanceTurn(p,400,p.speechDeadline+1),3300);
 assert.equal(p.speechUtter,null);
 root.RBUCollegeGameDay.setSettings({voice:false});desk.speak('cole','Muted line.');assert.equal(calls.length,3);
});
