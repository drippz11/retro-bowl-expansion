/* Historical Moments and scenario framework.
   Shared data format for historical, custom, What If, cross-era and tournament
   scenarios. This module stores data only; it does not change engine state. */
(function(root){
 'use strict';
 const VERSION=1;
 const SCENARIO_KEY='rb_expansion_historical_moments_v1';
 const CUSTOM_KEY='rb_expansion_custom_scenarios_v1';
 const PROGRESS_KEY='rb_expansion_scenario_progress_v1';
 const MAX_JSON_BYTES=250000;
 const MAX_TEXT=1000;
 const DIFFICULTIES=Object.freeze(['CLASSIC','AUTHENTIC','LEGEND','CUSTOM']);
 const MEDALS=Object.freeze(['bronze','silver','gold','platinum']);
 const OBJECTIVES=Object.freeze([
  'win-game','game-winning-drive','defend-lead','force-turnover','score-in-time',
  'complete-comeback','stop-two-point','win-overtime','winning-field-goal',
  'prevent-score','recreate-supported-play','surpass-original-performance'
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
  let rules='neutral';
  if(input.rules!=null){const r=text(input.rules,40);if(!r||!RULE_CHOICES.includes(r))return null;rules=r;}
  const objectives=Array.isArray(input.objectives)?input.objectives.slice():[];
  if(!objectives.length||objectives.some(o=>!OBJECTIVES.includes(o)))return null;
  let background='';
  if(input.background!=null){if(input.background===''){background='';}else{const b=text(input.background,MAX_TEXT);if(b===null)return null;background=b;}}
  const sources=Array.isArray(input.sources)?input.sources.map(url).filter(Boolean):[];
  if(type==='historical-moment'&&sources.length===0)return null;
  const verified=!!input.verified;
  const incomplete=Array.isArray(input.incomplete)?input.incomplete.map(v=>text(v,160)).filter(Boolean):[];
  const id=safeId(input.id)||('scenario-'+Math.random().toString(36).slice(2,10));
  const out={
   version:VERSION,id,type,sport,year,title,teams:{away,home},score:{away:scoreAway,home:scoreHome},
   quarter,clockSeconds,fieldPosition,down,distance,timeouts:{away:awayTo,home:homeTo},rules,
   objectives,background,sources,incomplete,verified,createdAt:input.createdAt||now(),updatedAt:now()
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
  {version:VERSION,id:'nfl-super-bowl-xlii-giants-drive',type:'historical-moment',sport:'nfl',year:2007,title:'Super Bowl XLII: Giants game-winning drive',teams:{away:{kind:'nfl',club:'NYG',name:'New York Giants'},home:{kind:'nfl',club:'NE',name:'New England Patriots'}},score:{away:17,home:14},quarter:4,clockSeconds:35,timeouts:{away:1,home:1},fieldPosition:83,down:3,distance:5,rules:'neutral',objectives:['game-winning-drive','complete-comeback'],background:'Inspired by the Giants final scoring drive against the unbeaten Patriots. Exact down, distance, clock and field position details must be verified before this is marked authentic.',sources:['https://www.pro-football-reference.com/'],verified:false,incomplete:['Exact game clock','Exact field position','Exact down and distance','Verified roster coverage for both teams'],stadium:'University of Phoenix Stadium',uniforms:{away:'white',home:'blue'}},
  {version:VERSION,id:'nfl-minneapolis-miracle',type:'historical-moment',sport:'nfl',year:2017,title:'The Minneapolis Miracle',teams:{away:{kind:'nfl',club:'NO',name:'New Orleans Saints'},home:{kind:'nfl',club:'MIN',name:'Minnesota Vikings'}},score:{away:24,home:23},quarter:4,clockSeconds:10,timeouts:{away:0,home:0},fieldPosition:38,down:3,distance:10,rules:'modern',objectives:['game-winning-drive','score-in-time'],background:'Inspired by the final play of the 2017 divisional playoff game. Exact play details require verification.',sources:['https://www.pro-football-reference.com/'],verified:false,incomplete:['Exact snap details','Verified roster coverage','Broadcast presentation details']},
  {version:VERSION,id:'college-2006-rose-bowl-texas-usc',type:'historical-moment',sport:'college',year:2005,title:'2006 Rose Bowl: Texas versus USC',teams:{away:{kind:'college',uid:141,name:'Texas'},home:{kind:'college',uid:142,name:'USC'}},score:{away:41,home:38},quarter:4,clockSeconds:19,timeouts:{away:0,home:0},fieldPosition:45,down:4,distance:5,rules:'neutral',objectives:['win-game','complete-comeback'],background:'Inspired by the 2006 Rose Bowl. Team identifiers use the existing historical roster foundation where available; exact moment details require verification.',sources:['https://www.sports-reference.com/cfb/'],verified:false,incomplete:['Exact game state','Verified roster coverage for both teams','Era rules']},
  {version:VERSION,id:'college-2007-fiesta-boise-oklahoma',type:'historical-moment',sport:'college',year:2006,title:'2007 Fiesta Bowl: Boise State versus Oklahoma',teams:{away:{kind:'college',uid:173,name:'Boise State'},home:{kind:'college',uid:141,name:'Oklahoma'}},score:{away:43,home:42},quarter:5,clockSeconds:0,timeouts:{away:0,home:0},fieldPosition:0,down:1,distance:10,rules:'neutral',objectives:['win-overtime','recreate-supported-play'],background:'Inspired by the 2007 Fiesta Bowl overtime finish. Exact overtime state and verified rosters require verification.',sources:['https://www.sports-reference.com/cfb/'],verified:false,incomplete:['Exact overtime state','Verified roster coverage','Supported play reproduction']}
 ];

 CATALOG.forEach(s=>{const v=validateScenario(s);if(!v)throw Error('Invalid historical moment catalog entry: '+s.id);});

 const api={
  VERSION,DIFFICULTIES,MEDALS,OBJECTIVES,RULE_CHOICES,SCENARIO_TYPES,SPORTS,NFL_CLUBS,
  validateScenario,validateDifficulty,validateMedal,resolveRules,createWhatIf,createTournament,
  listCatalog:()=>CATALOG.map(clone),
  getCatalogScenario:id=>{const s=CATALOG.find(x=>x.id===id);return s?clone(s):null;},
  listCustom,saveCustomScenario,deleteCustomScenario,duplicateCustomScenario,importScenario,exportScenario,
  recordCompletion,progressFor,bestMedal,storageAvailable
 };
 if(root)root.RBUHistoricalMoments=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:null);
