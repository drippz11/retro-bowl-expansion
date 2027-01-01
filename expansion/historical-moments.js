/* Historical Moments and scenario framework.
   Shared data format for historical, custom, What If, cross-era and tournament
   scenarios. This module stores data only; it does not change engine state. */
(function(root){
 'use strict';
 const VERSION=1;
 const SCENARIO_KEY='rb_expansion_historical_moments_v1';
 const CUSTOM_KEY='rb_expansion_custom_scenarios_v1';
 const PROGRESS_KEY='rb_expansion_scenario_progress_v1';
 const ATTEMPTS_KEY='rb_expansion_scenario_attempts_v1';
 const RESULTS_KEY='rb_expansion_scenario_results_v1';
 const MAX_JSON_BYTES=250000;
 const MAX_TEXT=1000;
 const DIFFICULTIES=Object.freeze(['CLASSIC','AUTHENTIC','LEGEND','PROFESSIONAL','CUSTOM']);
 const MEDALS=Object.freeze(['bronze','silver','gold','platinum']);
 const OBJECTIVES=Object.freeze([
  'win-game','game-winning-drive','defend-lead','force-turnover','score-in-time',
  'complete-comeback','stop-two-point','win-overtime','winning-field-goal',
  'prevent-score','recreate-supported-play','surpass-original-performance'
 ]);
 const BONUS_OBJECTIVES=Object.freeze([
  'no-turnovers','perfect-kicking','shutout-quarter','comeback-from-14',
  'win-without-timeouts','score-on-first-drive','defend-red-zone','two-minute-drill'
 ]);
 const RULE_CHOICES=Object.freeze(['home-era','away-era','modern','neutral','custom']);
 const SCENARIO_TYPES=Object.freeze(['historical-moment','custom','what-if']);
 const SPORTS=Object.freeze(['nfl','college']);
 const NFL_CLUBS='BUF MIA NE NYJ DEN KC LAC LV BAL CIN CLE PIT HOU IND JAX TEN DAL NYG PHI WAS ARI LA SF SEA CHI DET GB MIN ATL CAR NO TB'.split(' ');

 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_scenario_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function now(){try{return Date.now();}catch(_){return 0;}}
 function clone(v){return JSON.parse(JSON.stringify(v));}
 function text(v,max){if(typeof v!=='string')return null;const t=v.trim();if(!t||t.length>max)return null;return t;}
 function int(v,min,max){if(!Number.isInteger(v))return null;if(v<min||v>max)return null;return v;}
 function url(v){if(typeof v!=='string')return null;const t=v.trim();if(!t||t.length>2048||!/^[hH][tT][tT][pP][sS]:\/\/\S+$/.test(t))return null;return t;}
 function safeId(v){if(typeof v!=='string')return null;const t=v.trim();if(!t||t.length>80||!/^[A-Za-z0-9:_-]+$/.test(t))return null;return t;}
 function safeTeam(v){
  if(!v||typeof v!=='object'||Array.isArray(v))return null;
  const name=text(v.name,80);if(!name)return null;
  const out={name};
  if(v.kind==='nfl'||typeof v.club==='string'||(typeof v.id==='string'&&/^[A-Z]{2,4}$/.test(String(v.id).toUpperCase()))){
   const club=String(v.club||v.id||'').toUpperCase();
   if(!/^[A-Z]{2,4}$/.test(club))return null;
   out.kind='nfl';out.club=club;return out;
  }
  const uid=Number(v.uid??v.id);
  if(!Number.isSafeInteger(uid)||uid<0)return null;
  out.kind='college';out.uid=uid;return out;
 }
 function validateScenario(input){
  if(!input||typeof input!=='object'||Array.isArray(input))return null;
  const version=int(input.version,1,1);if(version!==VERSION)return null;
  const type=text(input.type,40);if(!SCENARIO_TYPES.includes(type))return null;
  const sport=text(input.sport,20);if(!SPORTS.includes(sport))return null;
  const year=int(input.year,1869,2026);if(year===null)return null;
  const title=text(input.title,120);if(!title)return null;
  const away=safeTeam(input.teams?.away);const home=safeTeam(input.teams?.home);
  if(!away||!home)return null;
  let scoreAway=0,scoreHome=0;
  if(input.score!=null){
   if(!input.score||typeof input.score!=='object'||Array.isArray(input.score))return null;
   const a=int(input.score.away,0,999);const h=int(input.score.home,0,999);
   if(a===null||h===null)return null;scoreAway=a;scoreHome=h;
  }
  const quarter=int(input.quarter,1,5);if(quarter===null)return null;
  let clockSeconds=null;
  if(input.clockSeconds!=null){const c=int(input.clockSeconds,0,7200);if(c===null)return null;clockSeconds=c;}
  let fieldPosition=null;
  if(input.fieldPosition!=null){const f=int(input.fieldPosition,0,100);if(f===null)return null;fieldPosition=f;}
  let down=null;
  if(input.down!=null){const d=int(input.down,1,4);if(d===null)return null;down=d;}
  let distance=null;
  if(input.distance!=null){const d=int(input.distance,1,99);if(d===null)return null;distance=d;}
  let awayTo=null,homeTo=null;
  if(input.timeouts!=null){
   if(!input.timeouts||typeof input.timeouts!=='object'||Array.isArray(input.timeouts))return null;
   if(input.timeouts.away!=null){const a=int(input.timeouts.away,0,3);if(a===null)return null;awayTo=a;}
   if(input.timeouts.home!=null){const h=int(input.timeouts.home,0,3);if(h===null)return null;homeTo=h;}
  }
  const offense=input.offense==null?0:int(input.offense,0,1);if(offense===null)return null;
  let rules='neutral';
  if(input.rules!=null){const r=text(input.rules,40);if(!r||!RULE_CHOICES.includes(r))return null;rules=r;}
  const objectives=Array.isArray(input.objectives)?input.objectives.slice():[];
  if(!objectives.length||objectives.some(o=>!OBJECTIVES.includes(o)))return null;
  const bonusObjectives=Array.isArray(input.bonusObjectives)?input.bonusObjectives.slice():[];
  if(bonusObjectives.some(o=>!BONUS_OBJECTIVES.includes(o)))return null;
  let background='';
  if(input.background!=null){if(input.background===''){background='';}else{const b=text(input.background,MAX_TEXT);if(b===null)return null;background=b;}}
  const sources=Array.isArray(input.sources)?input.sources.map(url).filter(Boolean):[];
  if(type==='historical-moment'&&sources.length===0)return null;
  const verified=!!input.verified;
  const incomplete=Array.isArray(input.incomplete)?input.incomplete.map(v=>text(v,160)).filter(Boolean):[];
  const id=safeId(input.id)||('scenario-'+Math.random().toString(36).slice(2,10));
  const out={
   version:VERSION,id,type,sport,year,title,teams:{away,home},score:{away:scoreAway,home:scoreHome},
   quarter,clockSeconds,fieldPosition,down,distance,offense,timeouts:{away:awayTo,home:homeTo},rules,
   objectives,bonusObjectives,background,sources,incomplete,verified,createdAt:input.createdAt||now(),updatedAt:now()
  };
  if(input.stadium!=null){const s=text(input.stadium,80);if(!s)return null;out.stadium=s;}
  if(input.uniforms!=null){
   if(typeof input.uniforms!=='object'||Array.isArray(input.uniforms))return null;
   out.uniforms=clone(input.uniforms);
  }
  if(input.alternateHistory!=null){if(typeof input.alternateHistory!=='boolean')return null;out.alternateHistory=input.alternateHistory;}
  if(input.parentScenarioId!=null){const p=safeId(input.parentScenarioId);if(!p)return null;out.parentScenarioId=p;}
  return out;
 }
 function injectController(c,input){
  const s=validateScenario(input);
  if(!s||!c||!Array.isArray(c.gmlteam_score)||c.gmlteam_score.length<2||s.quarter>4||!Number.isInteger(s.clockSeconds)||s.clockSeconds<=0||!Number.isInteger(s.fieldPosition)||!Number.isInteger(s.down)||!Number.isInteger(s.distance)||!Number.isInteger(s.timeouts.away)||!Number.isInteger(s.timeouts.home))return false;
  c.gmlteam_score[0]=s.score.away;c.gmlteam_score[1]=s.score.home;
  Object.assign(c,{gmlquarter:s.quarter,gmlminutes:Math.floor(s.clockSeconds/60),gmlseconds:s.clockSeconds%60,gmldown:s.down,gmlyards:s.distance,gmlscrimmage:s.fieldPosition-50,gmlpossession:s.offense,gmltimeouts:s.offense?s.timeouts.home:s.timeouts.away,gmltimeouts_p2:s.offense?s.timeouts.away:s.timeouts.home,gmlbtn_kickoff:-1,gmlcomm_txt:'',gmlstate:2,gmlcomm_stage:3,gmlphase:0,gmlcomm_proceed:false,gmltap_msg:'',gmlkicking:0,rbExpansionHistoricMomentId:s.id,rbExpansionHistoricYear:s.year});
  return true;
 }
 function validateDifficulty(v){return DIFFICULTIES.includes(v)?v:null;}
 function validateMedal(v){return MEDALS.includes(v)?v:null;}
 function completionKey(scenarioId,difficulty){return String(scenarioId)+'::'+String(difficulty);}
 function loadJSON(key, fallback){
  const s=storage();if(!s)return fallback;
  try{const raw=s.getItem(key);if(!raw)return fallback;const v=JSON.parse(raw);return v&&typeof v==='object'?v:fallback;}catch(_){return fallback;}
 }
 function saveJSON(key,value){const s=storage();if(!s)return false;try{s.setItem(key,JSON.stringify(value));return true;}catch(_){return false;}}
 function listCustom(){const v=loadJSON(CUSTOM_KEY,{});return Object.keys(v).map(k=>v[k]).filter(Boolean);}
 function saveCustomScenario(input){
  const scenario=validateScenario(Object.assign({},input,{type:input?.type||'custom'}));
  if(!scenario)return {ok:false,error:'Invalid scenario data'};
  const all=loadJSON(CUSTOM_KEY,{});
  all[scenario.id]=scenario;
  return {ok:saveJSON(CUSTOM_KEY,all),scenario};
 }
 function deleteCustomScenario(id){
  const safe=safeId(id);if(!safe)return {ok:false,error:'Invalid scenario id'};
  const all=loadJSON(CUSTOM_KEY,{});
  if(!Object.prototype.hasOwnProperty.call(all,safe))return {ok:false,error:'Scenario not found'};
  delete all[safe];return {ok:saveJSON(CUSTOM_KEY,all)};
 }
 function duplicateCustomScenario(id){
  const safe=safeId(id);if(!safe)return {ok:false,error:'Invalid scenario id'};
  const all=loadJSON(CUSTOM_KEY,{});
  const original=all[safe];if(!original)return {ok:false,error:'Scenario not found'};
  const copy=clone(original);copy.id=safe+'-copy';copy.title=copy.title+' (Copy)';copy.createdAt=now();copy.updatedAt=now();
  const checked=validateScenario(copy);if(!checked)return {ok:false,error:'Could not duplicate scenario'};
  all[checked.id]=checked;return {ok:saveJSON(CUSTOM_KEY,all),scenario:checked};
 }
 function importScenario(textValue){
  if(typeof textValue!=='string'||textValue.length>MAX_JSON_BYTES)return {ok:false,error:'Scenario text is too large or invalid'};
  let parsed;try{parsed=JSON.parse(textValue);}catch(_){return {ok:false,error:'Scenario JSON is invalid'};}
  if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))return {ok:false,error:'Scenario must be an object'};
  const scenario=validateScenario(Object.assign({},parsed,{type:parsed.type||'custom'}));
  if(!scenario)return {ok:false,error:'Scenario does not match the supported schema'};
  const all=loadJSON(CUSTOM_KEY,{});
  let finalScenario=scenario;
  if(Object.prototype.hasOwnProperty.call(all,scenario.id)){
   const renamed=validateScenario(Object.assign({},scenario,{id:scenario.id+'-imported-'+now()}));
   if(!renamed)return {ok:false,error:'Could not import scenario'};
   finalScenario=renamed;
  }
  all[finalScenario.id]=finalScenario;
  return {ok:saveJSON(CUSTOM_KEY,all),scenario:finalScenario};
 }
 function exportScenario(id){
  const safe=safeId(id);if(!safe)return {ok:false,error:'Invalid scenario id'};
  const all=loadJSON(CUSTOM_KEY,{});
  if(!all[safe])return {ok:false,error:'Scenario not found'};
  return {ok:true,text:JSON.stringify(all[safe],null,2)};
 }
 function recordCompletion(scenarioId,difficulty,medal,details){
  const sid=safeId(scenarioId);const diff=validateDifficulty(difficulty);const med=validateMedal(medal);
  if(!sid||!diff||!med)return {ok:false,error:'Invalid completion data'};
  const progress=loadJSON(PROGRESS_KEY,{});
  const key=completionKey(sid,diff);
  const previous=progress[key]||null;
  const entry={scenarioId:sid,difficulty:diff,medal:med,completedAt:now(),details:details&&typeof details==='object'&&!Array.isArray(details)?clone(details):{}};
  if(!previous||MEDALS.indexOf(med)>MEDALS.indexOf(previous.medal))progress[key]=entry;
  else progress[key]=Object.assign({},previous,{completedAt:now(),details:entry.details});
  return {ok:saveJSON(PROGRESS_KEY,progress),progress:progress[key]};
 }
 function progressFor(scenarioId){const sid=safeId(scenarioId);if(!sid)return {};const progress=loadJSON(PROGRESS_KEY,{});const out={};for(const d of DIFFICULTIES){const key=completionKey(sid,d);if(progress[key])out[d]=progress[key];}return out;}
 function bestMedal(scenarioId){const p=progressFor(scenarioId);let best=null;for(const d of DIFFICULTIES){const m=p[d]?.medal;if(m&&(best===null||MEDALS.indexOf(m)>MEDALS.indexOf(best)))best=m;}return best;}
 function loadAttempts(){return loadJSON(ATTEMPTS_KEY,{});}
 function saveAttempts(data){return saveJSON(ATTEMPTS_KEY,data);}
 function loadResults(){return loadJSON(RESULTS_KEY,{});}
 function saveResults(data){return saveJSON(RESULTS_KEY,data);}
 function attemptCount(scenarioId,difficulty){
  const sid=safeId(scenarioId);if(!sid)return 0;
  const attempts=loadAttempts();
  const key=completionKey(sid,difficulty||'CLASSIC');
  return Number.isInteger(attempts[key]?.count)?attempts[key].count:0;
 }
 function recordAttempt(scenarioId,difficulty){
  const sid=safeId(scenarioId);const diff=validateDifficulty(difficulty||'CLASSIC');
  if(!sid||!diff)return {ok:false,error:'Invalid attempt data'};
  const attempts=loadAttempts();
  const key=completionKey(sid,diff);
  const prev=attempts[key]||{count:0,firstAttemptedAt:now()};
  attempts[key]={count:(prev.count||0)+1,firstAttemptedAt:prev.firstAttemptedAt||now(),lastAttemptedAt:now()};
  return {ok:saveAttempts(attempts),attempts:attempts[key]};
 }
 function recordResult(scenarioId,difficulty,success,details){
  const sid=safeId(scenarioId);const diff=validateDifficulty(difficulty||'CLASSIC');
  if(!sid||!diff||typeof success!=='boolean')return {ok:false,error:'Invalid result data'};
  const results=loadResults();
  const key=completionKey(sid,diff);
  const prev=results[key]||{attempts:0,successes:0,failures:0,bestScore:null,bestTime:null};
  const entry={
   scenarioId:sid,difficulty:diff,success,recordedAt:now(),
   attempts:(prev.attempts||0)+1,
   successes:success?(prev.successes||0)+1:(prev.successes||0),
   failures:success?(prev.failures||0):(prev.failures||0)+1,
   objectivesCompleted:Array.isArray(details?.objectivesCompleted)?details.objectivesCompleted.slice():[],
   objectivesFailed:Array.isArray(details?.objectivesFailed)?details.objectivesFailed.slice():[],
   bonusCompleted:Array.isArray(details?.bonusCompleted)?details.bonusCompleted.slice():[],
   score:details?.score&&typeof details.score==='object'&&!Array.isArray(details.score)?clone(details.score):null,
   stats:details?.stats&&typeof details.stats==='object'&&!Array.isArray(details.stats)?clone(details.stats):{},
   timeSeconds:Number.isInteger(details?.timeSeconds)?details.timeSeconds:null
  };
  if(success){
   if(prev.bestScore===null||entry.score?.away+entry.score?.home>(prev.bestScore?.away||0)+(prev.bestScore?.home||0)){
    entry.isBestScore=true;
   }
   if(prev.bestTime===null||entry.timeSeconds<prev.bestTime){
    entry.isBestTime=true;
   }
  }
  results[key]=entry;
  if(success){
   if(results[key].bestScore===null||entry.score?.away+entry.score?.home>(results[key].bestScore?.away||0)+(results[key].bestScore?.home||0)){
    results[key].bestScore=entry.score;
   }
   if(results[key].bestTime===null||entry.timeSeconds<results[key].bestTime){
    results[key].bestTime=entry.timeSeconds;
   }
  }
  saveResults(results);
  if(success){
   const medal=details?.medal||'bronze';
   const validMedal=validateMedal(medal)||'bronze';
   recordCompletion(sid,diff,validMedal,{objectives:entry.objectivesCompleted,stats:entry.stats,timeSeconds:entry.timeSeconds});
  }
  return {ok:true,result:entry};
 }
 function bestPerformance(scenarioId){
  const sid=safeId(scenarioId);if(!sid)return null;
  const results=loadResults();
  let best=null;
  for(const d of DIFFICULTIES){
   const key=completionKey(sid,d);
   const r=results[key];
   if(r?.success&&(best===null||r.timeSeconds<best.timeSeconds||(r.timeSeconds===best.timeSeconds&&(r.score?.away||0)+(r.score?.home||0)>(best.score?.away||0)+(best.score?.home||0))))best=r;
  }
  return best?clone(best):null;
 }
 function completionPercentage(){
  const catalog=CATALOG.length?CATALOG:[];
  if(!catalog.length)return 0;
  const completed=new Set();
  const progress=loadJSON(PROGRESS_KEY,{});
  for(const k of Object.keys(progress)){const sid=k.split('::')[0];completed.add(sid);}
  return Math.round((completed.size/catalog.length)*100);
 }
 function isCompleted(scenarioId){
  const sid=safeId(scenarioId);if(!sid)return false;
  const progress=loadJSON(PROGRESS_KEY,{});
  return Object.keys(progress).some(k=>k.startsWith(sid+'::'));
 }
 function completedMarkers(){
  const progress=loadJSON(PROGRESS_KEY,{});
  const markers=[];
  for(const [key,val] of Object.entries(progress)){
   markers.push({scenarioId:key.split('::')[0],difficulty:key.split('::')[1],medal:val?.medal,completedAt:val?.completedAt});
  }
  return markers;
 }
 function difficultyIndicator(difficulty){
  const d=validateDifficulty(difficulty||'CLASSIC');
  const indicators={CLASSIC:'*',AUTHENTIC:'**',LEGEND:'***',PROFESSIONAL:'PRO',CUSTOM:'gear'};
  return indicators[d]||'*';
 }
 function resultsFor(scenarioId){
  const sid=safeId(scenarioId);if(!sid)return {};
  const results=loadResults();
  const out={};
  for(const d of DIFFICULTIES){const key=completionKey(sid,d);if(results[key])out[d]=clone(results[key]);}
  return out;
 }
 function createWhatIf(base,changes){
  const scenario=validateScenario(base);if(!scenario)return {ok:false,error:'Invalid base scenario'};
  if(!changes||typeof changes!=='object'||Array.isArray(changes))return {ok:false,error:'Invalid changes'};
  const next=clone(scenario);
  next.type='what-if';next.id=safeId(changes.id)||scenario.id+'-what-if';next.title=text(changes.title,120)||('What if: '+scenario.title);
  next.alternateHistory=true;next.parentScenarioId=scenario.id;
  if(changes.teams) {const t=changes.teams;if(t.away){const a=safeTeam(t.away);if(!a)return {ok:false,error:'Invalid away team'};next.teams.away=a;}if(t.home){const h=safeTeam(t.home);if(!h)return {ok:false,error:'Invalid home team'};next.teams.home=h;}}
  if(changes.score!=null){if(!changes.score||typeof changes.score!=='object')return {ok:false,error:'Invalid score'};if(changes.score.away!=null){const a=int(changes.score.away,0,999);if(a===null)return {ok:false,error:'Invalid away score'};next.score.away=a;}if(changes.score.home!=null){const h=int(changes.score.home,0,999);if(h===null)return {ok:false,error:'Invalid home score'};next.score.home=h;}}
  if(changes.quarter!=null){const q=int(changes.quarter,1,5);if(q===null)return {ok:false,error:'Invalid quarter'};next.quarter=q;}
  if(changes.clockSeconds!=null){const c=changes.clockSeconds===null?null:int(changes.clockSeconds,0,7200);if(c===undefined)return {ok:false,error:'Invalid clock'};next.clockSeconds=c;}
  if(changes.rules!=null){const r=text(changes.rules,40);if(!RULE_CHOICES.includes(r))return {ok:false,error:'Invalid rules'};next.rules=r;}
  if(changes.objectives!=null){if(!Array.isArray(changes.objectives)||changes.objectives.some(o=>!OBJECTIVES.includes(o)))return {ok:false,error:'Invalid objectives'};next.objectives=changes.objectives.slice();}
  next.verified=false;next.incomplete=['Alternate-history result is a fictional simulation outcome.'];
  const checked=validateScenario(next);if(!checked)return {ok:false,error:'Could not create What If scenario'};
  return {ok:true,scenario:checked};
 }
 function resolveRules(choice,homeYear,awayYear){
  const c=RULE_CHOICES.includes(choice)?choice:'neutral';
  const hy=Number.isInteger(homeYear)?homeYear:null;const ay=Number.isInteger(awayYear)?awayYear:null;
  let profile='neutral-standardized';
  if(c==='home-era')profile='home-era-rules';
  else if(c==='away-era')profile='away-era-rules';
  else if(c==='modern')profile='modern-rules';
  else if(c==='neutral')profile='neutral-standardized';
  else profile='custom-rules';
  return {choice:c,profile,homeYear:hy,awayYear:ay,note:'Era differences in overtime, scoring, roster structure and supported gameplay rules must be applied by the selected profile.'};
 }
 function createTournament(config){
  if(!config||typeof config!=='object'||Array.isArray(config))return {ok:false,error:'Invalid tournament config'};
  if(!Array.isArray(config.teams)||config.teams.length<2||config.teams.length>128)return {ok:false,error:'Tournament needs 2 to 128 teams'};
  const ids=config.teams.map(t=>safeId(t&&t.id)||text(t&&t.name,80));
  if(ids.some(x=>!x))return {ok:false,error:'Each team needs an id or name'};
  if(new Set(ids).size!==ids.length)return {ok:false,error:'Duplicate tournament teams are not allowed'};
  const size=ids.length;
  const nextPow=Math.pow(2,Math.ceil(Math.log2(size)));
  const slots=ids.concat(Array(nextPow-size).fill(null));
  const rounds=[];let current=slots.map((id,i)=>({slot:i,team:id}));
  while(current.length>1){
   const games=[];for(let i=0;i<current.length;i+=2)games.push({a:current[i].team,b:current[i+1].team,winner:null});
   rounds.push(games);current=games.map((g,i)=>({slot:i,team:null}));
  }
  return {ok:true,tournament:{format:'single-elimination',size,teamCount:ids.length,rounds,note:'Group stage, double elimination and round robin are not implemented in this batch.'}};
 }
 function storageAvailable(){return !!storage();}

 const CATALOG=[
  {version:VERSION,id:'nfl-super-bowl-xlii-giants-drive',type:'historical-moment',sport:'nfl',year:2007,title:'Super Bowl XLII: Giants game-winning drive',teams:{away:{kind:'nfl',club:'NYG',name:'New York Giants'},home:{kind:'nfl',club:'NE',name:'New England Patriots'}},score:{away:10,home:14},quarter:4,clockSeconds:159,timeouts:{away:3,home:3},fieldPosition:17,down:1,distance:10,offense:0,rules:'neutral',objectives:['game-winning-drive','complete-comeback'],background:'Take the Giants 83 yards for the lead.',sources:['https://static.clubs.nfl.com/image/upload/v1579189099/patriots/fg3p98tqtldinobv9f5h.pdf#page=14'],verified:false,incomplete:['Game-day starters and timeout counts'],stadium:'University of Phoenix Stadium',uniforms:{away:'white',home:'blue'}},
  {version:VERSION,id:'nfl-minneapolis-miracle',type:'historical-moment',sport:'nfl',year:2017,title:'The Minneapolis Miracle',teams:{away:{kind:'nfl',club:'NO',name:'New Orleans Saints'},home:{kind:'nfl',club:'MIN',name:'Minnesota Vikings'}},score:{away:24,home:23},quarter:4,clockSeconds:10,timeouts:{away:0,home:0},fieldPosition:39,down:3,distance:10,offense:1,rules:'modern',objectives:['game-winning-drive','score-in-time'],background:'Give Minnesota one more shot downfield.',sources:['https://www.nfl.com/news/how-vikings-pulled-off-the-minnesota-miracle-and-broke-a-curse-0ap3000000906899'],verified:false,incomplete:['Game-day starters and timeout counts']},
  {version:VERSION,id:'college-2006-rose-bowl-texas-usc',type:'historical-moment',sport:'college',year:2005,title:'2006 Rose Bowl: Texas versus USC',teams:{away:{kind:'college',uid:64,name:'Texas'},home:{kind:'college',uid:134,name:'USC'}},score:{away:33,home:38},quarter:4,clockSeconds:26,timeouts:{away:0,home:1},fieldPosition:92,down:4,distance:5,offense:0,rules:'neutral',objectives:['win-game','complete-comeback'],background:'Texas needs five yards to keep the drive alive.',sources:['https://texaslonghorns.com/news/2018/11/29/football-mack-brown-set-for-hall-of-fame-induction'],verified:false,incomplete:['Game-day starters and timeout counts']},
  {version:VERSION,id:'college-2007-fiesta-boise-oklahoma',type:'historical-moment',sport:'college',year:2006,title:'2007 Fiesta Bowl: Boise State versus Oklahoma',teams:{away:{kind:'college',uid:115,name:'Boise State'},home:{kind:'college',uid:61,name:'Oklahoma'}},score:{away:28,home:35},quarter:4,clockSeconds:18,timeouts:{away:0,home:1},fieldPosition:50,down:4,distance:18,offense:0,rules:'neutral',objectives:['win-overtime','recreate-supported-play'],background:'Keep Boise State alive on fourth and long.',sources:['https://soonersports.com/documents/download/2007/3/21/68952.pdf#page=88'],verified:false,incomplete:['Game-day starters and timeout counts']},
  {version:VERSION,id:'nfl-super-bowl-li-patriots-comeback',type:'historical-moment',sport:'nfl',year:2016,title:'Super Bowl LI: Patriots comeback',teams:{away:{kind:'nfl',club:'NE',name:'New England Patriots'},home:{kind:'nfl',club:'ATL',name:'Atlanta Falcons'}},score:{away:3,home:28},quarter:3,clockSeconds:364,timeouts:{away:3,home:3},fieldPosition:46,down:4,distance:3,offense:0,rules:'modern',objectives:['complete-comeback','win-overtime'],background:'Convert fourth down to start the comeback.',sources:['https://www.nfl.com/news/tom-brady-patriots-earn-stunning-win-in-greatest-super-bowl-yet-0ap3000000783881'],verified:false,incomplete:['Game-day starters and timeout counts'],stadium:'NRG Stadium',uniforms:{away:'white',home:'red'}},
  {version:VERSION,id:'nfl-2014-nfc-championship-seahawks-comeback',type:'historical-moment',sport:'nfl',year:2014,title:'2014 NFC Championship: Seahawks comeback',teams:{away:{kind:'nfl',club:'GB',name:'Green Bay Packers'},home:{kind:'nfl',club:'SEA',name:'Seattle Seahawks'}},score:{away:19,home:7},quarter:4,clockSeconds:232,timeouts:{away:3,home:3},fieldPosition:31,down:1,distance:10,offense:1,rules:'modern',objectives:['complete-comeback','win-overtime'],background:'Lead Seattle back from twelve down.',sources:['https://nflpenalties.com/game/green-bay-packers-at-seattle-seahawks-01-18-2015?year=2014'],verified:false,incomplete:['Game-day starters and timeout counts'],stadium:'CenturyLink Field',uniforms:{away:'white',home:'blue'}},
  {version:VERSION,id:'college-2005-bush-push-usc-notre-dame',type:'historical-moment',sport:'college',year:2005,title:'2005: USC versus Notre Dame (Bush Push)',teams:{away:{kind:'college',uid:134,name:'USC'},home:{kind:'college',uid:99,name:'Notre Dame'}},score:{away:28,home:31},quarter:4,clockSeconds:7,timeouts:{away:0,home:1},fieldPosition:99,down:2,distance:1,offense:0,rules:'neutral',objectives:['score-in-time','win-game'],background:'USC has one yard to go.',sources:['https://usctrojans.com/news/2005/10/15/last_second_touchdown_propels_usc_over_notre_dame_34_31'],verified:false,incomplete:['Game-day starters and timeout counts']},
  {version:VERSION,id:'college-2013-iron-bowl-kick-six',type:'historical-moment',sport:'college',year:2013,title:'2013 Iron Bowl: Kick Six',teams:{away:{kind:'college',uid:138,name:'Alabama'},home:{kind:'college',uid:140,name:'Auburn'}},score:{away:28,home:28},quarter:4,clockSeconds:1,timeouts:{away:0,home:0},fieldPosition:61,down:1,distance:10,offense:0,rules:'neutral',objectives:['score-in-time','win-game'],background:'Choose Alabama’s last play. A missed kick return is not scripted.',sources:['https://storage.googleapis.com/auburn-prod/2024/07/09/FGheP2LInOZ1VypSBDTqVatX4y3Xy57WYEZ8UZ1O.pdf#page=103'],verified:false,incomplete:['Game-day starters and timeout counts']},
  {version:VERSION,id:'college-2007-app-state-michigan',type:'historical-moment',sport:'college',year:2007,title:'2007: Appalachian State at Michigan',teams:{away:{kind:'college',uid:152,name:'Appalachian State'},home:{kind:'college',uid:71,name:'Michigan'}},score:{away:31,home:32},quarter:4,clockSeconds:97,timeouts:{away:1,home:1},fieldPosition:31,down:1,distance:10,offense:0,rules:'neutral',objectives:['win-game','complete-comeback'],background:'Drive Appalachian State into field goal range.',sources:['https://s3.us-east-2.amazonaws.com/sidearm.nextgen.sites/appstate.sidearmsports.com/documents/2019/1/9/2007Mich.pdf#page=5'],verified:false,incomplete:['Game-day starters and timeout counts']},
  {version:VERSION,id:'nfl-super-bowl-xlii-helmet-catch',type:'historical-moment',sport:'nfl',year:2007,title:'Super Bowl XLII: The Helmet Catch',teams:{away:{kind:'nfl',club:'NYG',name:'New York Giants'},home:{kind:'nfl',club:'NE',name:'New England Patriots'}},score:{away:10,home:14},quarter:4,clockSeconds:75,timeouts:{away:1,home:1},fieldPosition:44,down:3,distance:5,offense:0,rules:'neutral',objectives:['complete-comeback','score-in-time'],background:'Eli Manning escapes and David Tyree pins the ball to his helmet.',sources:['https://www.nfl.com/news/super-bowl-xlii-giants-17-patriots-14-0ap10000000?'],verified:false,incomplete:['Game-day starters and timeout counts'],stadium:'University of Phoenix Stadium',uniforms:{away:'white',home:'blue'}},
  {version:VERSION,id:'nfl-super-bowl-xlix-malcolm-butler',type:'historical-moment',sport:'nfl',year:2014,title:'Super Bowl XLIX: Malcolm Butler interception',teams:{away:{kind:'nfl',club:'SEA',name:'Seattle Seahawks'},home:{kind:'nfl',club:'NE',name:'New England Patriots'}},score:{away:24,home:28},quarter:4,clockSeconds:20,timeouts:{away:1,home:2},fieldPosition:99,down:2,distance:1,offense:0,rules:'modern',objectives:['win-game','score-in-time'],background:'Seattle needs one yard; New England needs a stop.',sources:['https://www.nfl.com/news/malcolm-butler-interception-super-bowl-xlix-0ap3000000468?'],verified:false,incomplete:['Game-day starters and timeout counts'],stadium:'University of Phoenix Stadium',uniforms:{away:'white',home:'blue'}},
  {version:VERSION,id:'nfl-2021-afc-divisional-13-seconds',type:'historical-moment',sport:'nfl',year:2021,title:'2021 AFC Divisional: 13 Seconds',teams:{away:{kind:'nfl',club:'BUF',name:'Buffalo Bills'},home:{kind:'nfl',club:'KC',name:'Kansas City Chiefs'}},score:{away:36,home:33},quarter:4,clockSeconds:13,timeouts:{away:0,home:0},fieldPosition:25,down:1,distance:10,offense:1,rules:'modern',objectives:['score-in-time','win-overtime'],background:'Kansas City has thirteen seconds to force overtime.',sources:['https://www.nfl.com/news/chiefs-bills-afc-divisional-round-13-seconds-0ap30000011?'],verified:false,incomplete:['Game-day starters and timeout counts'],stadium:'Arrowhead Stadium',uniforms:{away:'white',home:'red'}},
  {version:VERSION,id:'college-2018-rose-bowl-georgia-oklahoma',type:'historical-moment',sport:'college',year:2017,title:'2018 Rose Bowl: Georgia comeback versus Oklahoma',teams:{away:{kind:'college',uid:142,name:'Georgia'},home:{kind:'college',uid:61,name:'Oklahoma'}},score:{away:38,home:45},quarter:4,clockSeconds:202,timeouts:{away:1,home:1},fieldPosition:41,down:1,distance:10,offense:0,rules:'neutral',objectives:['complete-comeback','win-overtime'],background:'Georgia tries to finish the comeback in Pasadena.',sources:['https://georgiadogs.com/sports/football/stats/2017'],verified:false,incomplete:['Game-day starters and timeout counts']},
  {version:VERSION,id:'college-2018-cfp-national-championship',type:'historical-moment',sport:'college',year:2017,title:'2018 CFP National Championship: Georgia versus Alabama',teams:{away:{kind:'college',uid:142,name:'Georgia'},home:{kind:'college',uid:138,name:'Alabama'}},score:{away:20,home:13},quarter:4,clockSeconds:235,timeouts:{away:1,home:1},fieldPosition:93,down:4,distance:4,offense:1,rules:'neutral',objectives:['win-game','win-overtime'],background:'Alabama trails by seven, facing fourth down at the Georgia seven. The pre-snap clock is approximate.',sources:['https://www.ncaa.com/game/football/college-football/2018/01/08/georgia-alabama'],verified:false,incomplete:['Game-day starters and timeout counts']}
 ];
 // Alternate finishes. Clock and timeout allowances are challenge settings.
 const teams={TEN:'Tennessee Titans',LA:'St. Louis Rams',NYG:'New York Giants',NE:'New England Patriots',GB:'Green Bay Packers',DET:'Detroit Lions',PIT:'Pittsburgh Steelers',ARI:'Arizona Cardinals',KC:'Kansas City Chiefs',SF:'San Francisco 49ers',BAL:'Baltimore Ravens',DEN:'Denver Broncos',PHI:'Philadelphia Eagles',BUF:'Buffalo Bills',MIN:'Minnesota Vikings',ATL:'Atlanta Falcons'};
 const team=club=>({kind:'nfl',club,name:teams[club]});
 const challenges=[
  ['one-yard',1999,'Super Bowl XXXIV • One yard short','TEN','LA',16,23,6,90,1,10],
  ['giants-xlvi',2011,'Super Bowl XLVI • Manning’s last drive','NYG','NE',15,17,226,12,1,10],
  ['motown',2015,'Miracle in Motown • Hail Mary','GB','DET',21,23,1,39,1,10],
  ['holmes',2008,'Super Bowl XLIII • Toe tap','PIT','ARI',20,23,43,94,2,6],
  ['jet-chip',2019,'Super Bowl LIV • Third and 15','KC','SF',10,20,433,35,3,15],
  ['mile-high',2012,'Mile High • Go deep','BAL','DEN',28,35,41,30,3,3],
  ['philly',2017,'Super Bowl LII • Fourth down gamble','PHI','NE',32,33,339,45,4,1],
  ['buffalo',2021,'Buffalo • Fourth and forever','BUF','KC',21,26,122,73,4,13]
 ].map(([key,year,title,a,h,away,home,clockSeconds,fieldPosition,down,distance])=>({
  version:VERSION,id:'drive-'+key,type:'what-if',sport:'nfl',year,title,teams:{away:team(a),home:team(h)},
  score:{away,home},quarter:4,clockSeconds,fieldPosition,down,distance,offense:0,
  timeouts:{away:clockSeconds>60?2:0,home:2},rules:'neutral',objectives:['score-in-time'],
  background:'Alternate finish • Score a touchdown on this drive. Challenge clock and timeouts. Current lineups if archives are missing.',
  verified:false,incomplete:['Exact historical lineups and timing']
 }));
 CATALOG.forEach(s=>{const v=validateScenario(s);if(!v)throw Error('Invalid historical moment catalog entry: '+s.id);});

 const api={
  VERSION,DIFFICULTIES,MEDALS,OBJECTIVES,BONUS_OBJECTIVES,RULE_CHOICES,SCENARIO_TYPES,SPORTS,NFL_CLUBS,
  validateScenario,injectController,validateDifficulty,validateMedal,resolveRules,createWhatIf,createTournament,
  driveChallenges:()=>challenges.map(clone),listCatalog:()=>CATALOG.map(clone),
  getCatalogScenario:id=>{const s=CATALOG.concat(challenges).find(x=>x.id===id);return s?clone(s):null;},
  listCustom,saveCustomScenario,deleteCustomScenario,duplicateCustomScenario,importScenario,exportScenario,
  recordCompletion,progressFor,bestMedal,storageAvailable,
  recordAttempt,recordResult,bestPerformance,completionPercentage,isCompleted,completedMarkers,
  difficultyIndicator,attemptCount,resultsFor
 };
 if(root)root.RBUHistoricalMoments=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:null);

