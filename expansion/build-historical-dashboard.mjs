import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {runInNewContext} from 'node:vm';
function arg(name){const i=process.argv.indexOf('--'+name);return i>0?process.argv[i+1]:null;}
const game=arg('game'),masterPath=arg('master'),collegeIndex=arg('college-index'),nflIndex=arg('nfl-index'),completionPath=arg('completion'),output=arg('output');
if(!game||!masterPath||!collegeIndex||!nflIndex||!output)throw Error('Missing required dashboard inputs');
const master=JSON.parse(readFileSync(masterPath,'utf8'));
const root={global:{},console};
function loadGameScript(rel){const p=resolve(game,'js',rel);if(!existsSync(p))return false;runInNewContext(readFileSync(p,'utf8'),{window:root,console});return true;}
for(const f of ['expansion-imported-roster-index.js'])if(!existsSync(resolve(game,'js',f)))throw Error('Missing '+f);
runInNewContext(readFileSync(collegeIndex,'utf8'),{window:root});
if(existsSync(nflIndex))runInNewContext(readFileSync(nflIndex,'utf8'),{window:root});
for(const f of ['expansion-appearance.js','expansion-coach-eras.js','expansion-historical-rosters.js','expansion-imported-rosters.js','expansion-historical-exhibition.js','expansion-nfl-history.js','expansion-all-time-engine.js'])loadGameScript(f);
const appearance=root.RBUAppearance,eras=root.RBUCoachEras,packs=root.RBUHistoricalPacks||[],importIndex=root.RBUImportedRosterIndex||{};
if(!appearance||!eras)throw Error('Appearance or era modules missing');
const allTimeEngine=root.RBUAllTime;
if(!allTimeEngine)throw Error('All-time selection engine missing');
const authoredAllTime=[];
for(const p of packs)if(p.year==='all-time')authoredAllTime.push({teamUid:p.teamUid,teamName:p.teamName,source:p.source||null});
const masterByUid=new Map(master.teams.filter(t=>t.nativeUid!=null).map(t=>[Number(t.nativeUid),t]));
// College roster coverage from imported lineups and authored season packs.
const years={};
for(let y=1998;y<=2026;y++)years[String(y)]={year:y,expected:{FBS:0,FCS:0,D2:0,D3:0},imported:{FBS:0,FCS:0,D2:0,D3:0},lineups:0,players:0,status:'Researching',franchiseReady:false};
for(const t of master.teams){
 if(t.sport!=='college')continue;
 const list=new Set(t.activeSeasons||[]);if(t.nativePresence)list.add('2026');
 for(const ys of list){const y=years[ys];if(!y)continue;const div=(t.divisionByYear&&t.divisionByYear[ys])||t.league;if(div in y.expected)y.expected[div]++;}
}
let collegeLineups=0,collegePlayers=0;
const faces={verified:0,approximate:0,fallback:0,missing:0};
const duplicateWarnings=[];
const facesByYear={};
const rosterYearsByTeam=new Map();
function markRosterYear(uid,y){const k=Number(uid);if(!rosterYearsByTeam.has(k))rosterYearsByTeam.set(k,new Set());rosterYearsByTeam.get(k).add(Number(y));}
for(const uid of Object.keys(importIndex)){
 let available=[];try{available=root.RBUImportedRosters.available(Number(uid));}catch(_){}
 for(const row of importIndex[uid]||[]){
  const y=String(row[0]);if(!years[y])continue;
  const team=masterByUid.get(Number(uid));
  const validated=available.find(p=>p.year===row[0]);if(!validated)continue;
  let v;try{v=root.RBUHistoricalExhibition.validate(validated);}catch(_){continue;}
  collegeLineups++;collegePlayers+=v.players.length;years[y].lineups++;years[y].players+=v.players.length;markRosterYear(uid,y);
  const teamDiv=(team?.divisionByYear?.[y])||team?.league||'Unknown';
  if(teamDiv in years[y].imported)years[y].imported[teamDiv]++;
  const roster={team:v.teamName,year:v.year,players:v.players.map((p,i)=>({id:validated.players[i].id,name:p.name,appearance:p}))};
  const a=appearance.audit([roster]);
  for(const q of ['verified','approximate','fallback'])faces[q]+=a.quality[q]||0;
  for(const p of roster.players)if(!Number.isInteger(p.appearance.skin)&&p.appearance.portrait==null)faces.missing++;
  if(!facesByYear[y])facesByYear[y]={players:0,verified:0,approximate:0,fallback:0};
  facesByYear[y].players+=roster.players.length;for(const q of ['verified','approximate','fallback'])facesByYear[y][q]+=a.quality[q]||0;
  for(const d of a.duplicates||[])duplicateWarnings.push({team:v.teamName,year:v.year,key:d.key,players:d.players});
 }
}
// Authored season packs count as playable historical lineups too.
for(const p of packs){
 if(p.year==='all-time'||!years[String(p.year)])continue;const y=String(p.year);const team=masterByUid.get(Number(p.teamUid));
 years[y].lineups++;years[y].players+=(p.players||[]).length;markRosterYear(p.teamUid,y);
 const div=(team?.divisionByYear?.[y])||team?.league||'Unknown';if(div in years[y].imported)years[y].imported[div]++;
}
for(const y of Object.values(years)){
 const expectedTotal=Object.values(y.expected).reduce((a,b)=>a+b,0),importedTotal=Object.values(y.imported).reduce((a,b)=>a+b,0);
 y.status=importedTotal===0?'Researching':importedTotal<expectedTotal?'Partial':(y.lineups>0?'Partial':'Researching');
 y.franchiseReady=false;
}
// NFL club coverage from nflverse opening rosters (2002-2025 currently imported).
const nfl={selectableYears:[],completeYears:[],clubs:32,lineups:0,players:0,allTimeTeams:0};
if(root.RBUNFLHistory){
 for(const y of root.RBUNFLHistory.years()){
  const opening=root.RBUNFLHistory.opening(y);if(!opening)continue;
  nfl.selectableYears.push(y);if(opening.length===32)nfl.completeYears.push(y);
  for(const roster of opening){
   nfl.lineups++;nfl.players+=roster.length;
   const mapped={team:'',year:y,players:roster.map(p=>({id:p.rbHistoricalId,name:p.name,appearance:{portrait:p.portrait,skin:p.skin,face_x:p.face_x,face_y:p.face_y,quality:p.appearanceQuality}}))};
   const a=appearance.audit([mapped]);
   for(const q of ['verified','approximate','fallback'])faces[q]+=a.quality[q]||0;
   if(!facesByYear[String(y)])facesByYear[String(y)]={players:0,verified:0,approximate:0,fallback:0};
   facesByYear[String(y)].players+=roster.length;for(const q of ['verified','approximate','fallback'])facesByYear[String(y)][q]+=a.quality[q]||0;
   for(const d of a.duplicates||[])duplicateWarnings.push({team:'NFL '+y,year:y,key:d.key,players:d.players});
  }
 }
}
// Automated all-time roster coverage for every playable team. Only verified players count.
const allTimeTeams=[],allTimeUnavailable=[],allTimeMethodCounts={};let allTimeLineups=0;
for(const t of master.teams){
 if(!t.nativePlayable)continue;
 const ref=t.sport==='nfl'?{sport:'nfl',club:t.id.split(':')[1],name:t.name}:{sport:'college',uid:t.nativeUid,name:t.name};
 const st=allTimeEngine.status(ref);
 t.allTimeRoster=st.available;
 t.allTimeMethods=st.available?allTimeEngine.methods.map(m=>m.id):[];
 if(!st.available){allTimeUnavailable.push({teamId:t.id,name:t.name,league:t.league,reason:st.reason,missingPositions:st.missingPositions});continue;}
 const methods=[];
 for(const m of allTimeEngine.methods){
  try{
   const pack=allTimeEngine.build(ref,m.id);
   if(pack.players.length!==24||new Set(pack.players.map(x=>x.id)).size!==24||pack.players.some(x=>x.origin!=='historical'))throw Error('invalid generated lineup');
   methods.push(m.id);allTimeMethodCounts[m.id]=(allTimeMethodCounts[m.id]||0)+1;allTimeLineups++;
  }catch(e){allTimeUnavailable.push({teamId:t.id,name:t.name,league:t.league,method:m.id,reason:String(e.message||e),missingPositions:e.missingPositions||[]});}
 }
 if(methods.length===4)allTimeTeams.push({teamId:t.id,teamUid:t.nativeUid??null,name:t.name,league:t.league,sport:t.sport,poolPlayers:st.poolPlayers,seasons:st.seasons,methods});
}
// Year rules and adapters. Unknown or unbuilt adapters are explicitly false.
const rules={};
for(let y=1998;y<=2026;y++){
 const p=eras.profile(y);const cfp=p.postseasonFormat.id==='cfp4'||p.postseasonFormat.id==='cfp12';
 rules[String(y)]={postseasonFormat:p.postseasonFormat.id,postseasonLabel:p.postseasonFormat.label,overtimeAdapter:true,cfpAdapter:cfp,bcsAdapter:false,
  conferenceArchive:true,recruitingAdapter:false,nilAdapter:false,portalAdapter:false,nativeFranchiseReady:false};
}
// Overall summary uses real loaded records only. Incomplete roster years never count as complete.
const allTimeAvailable=allTimeTeams.length;
const summary={teams:master.teams.length,playableTeams:master.teams.filter(t=>t.nativePlayable).length,historicalOnlyTeams:master.teams.filter(t=>!t.nativePresence).length,
 byLeague:master.summary.byLeague,collegeLineups,collegePlayers,nflSelectableYears:nfl.selectableYears.length,nflCompleteYears:nfl.completeYears.length,nflLineups:nfl.lineups,nflPlayers:nfl.players,
 verifiedPortraits:faces.verified,approximatePortraits:faces.approximate,fallbackPortraits:faces.fallback,missingPortraits:faces.missing,duplicatePortraitWarnings:duplicateWarnings.length,
 allTimeRosters:allTimeAvailable,allTimePrograms:master.teams.filter(t=>t.nativePlayable).length,allTimeLineups:allTimeLineups,allTimeUnavailable:allTimeUnavailable.length,allTimeMethodCounts:allTimeMethodCounts,
 completeSeasons:Object.values(years).filter(y=>y.status==='Complete').length,previewYears:Object.values(years).filter(y=>y.lineups>0).length};
const doc={version:1,generatedAt:new Date().toISOString().slice(0,10),summary,master:master.summary,teams:master.teams.map(t=>({id:t.id,name:t.name,league:t.league,sport:t.sport,nativePlayable:t.nativePlayable,historicalOnly:!t.nativePresence,allTimeRoster:t.allTimeRoster,allTimeMethods:t.allTimeMethods||[],activeSeasons:t.activeSeasons,rosterYears:t.nativeUid!=null?[...(rosterYearsByTeam.get(Number(t.nativeUid))||[])].sort((a,b)=>a-b):[]})),
 years:Object.values(years),rules,nfl,faces:{...faces,duplicateWarnings:duplicateWarnings.slice(0,50),byYear:facesByYear,note:'Imported and authored rosters use the persistent ID appearance registry. Current default portraits are generic fallbacks, not verified photographs.'},
 allTime:{available:allTimeAvailable,programs:summary.allTimePrograms,lineups:allTimeLineups,teams:allTimeTeams,unavailable:allTimeUnavailable,authoredEditorialPacks:authoredAllTime,methods:allTimeEngine.methods.map(m=>m.id),methodsDetail:allTimeEngine.methods,methodCounts:allTimeMethodCounts,selectionEngine:true,evidenceNote:'All-time lineups use only verified historical players from loaded rosters. No fictional substitutes are created. Imported lineups have position-based game rating estimates and no verified player stats or awards, so qualification text states this limit.'},
 sources:{teamRegistry:master.generatedFrom,rosters:'CFBD/NCAA/SportsDataverse + official school archives (build time)',nfl:'nflverse weekly rosters',facescans:'expansion/appearance.js fallback registry; no verified photograph matches yet',allTime:'expansion/all-time-engine.js generated from authored packs, imported college rosters and nflverse opening rosters'}};
writeFileSync(output,JSON.stringify(doc));
writeFileSync(masterPath,JSON.stringify(master));
console.log('Historical dashboard:',JSON.stringify({summary:summary,faces:{verified:faces.verified,approximate:faces.approximate,fallback:faces.fallback,duplicates:duplicateWarnings.length}}));
