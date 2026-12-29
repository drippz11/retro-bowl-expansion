/* In-memory broadcast event data from actual native play events.
   No fabricated players, no engine mutation and no persistent fake stats.
   Presentation records display events; commentary records stat-bearing plays.
   Duplicate records for the same play merge instead of double counting. */
(function(root){
 'use strict';
 const MAX=240, WINDOW=9000, entries=[];
 const CANON={td:'td','pass-td':'pass-td','rush-td':'rush-td','pick-six':'pick-six','defensive-td':'defensive-td','field-goal':'field-goal','field-goal-missed':'field-goal-missed','extra-point':'extra-point','extra-point-missed':'extra-point-missed',conversion:'conversion','conversion-missed':'conversion-missed','pass-complete':'pass-complete','pass-incomplete':'pass-incomplete',interception:'interception',sack:'sack',fumble:'fumble','fumble-recovery':'fumble-recovery',rush:'rush',penalty:'penalty','blocked-kick':'blocked-kick',safety:'safety',turnover:'turnover','first-down':'first-down',injury:'injury',halftime:'halftime',final:'final'};
 const POINTS={td:6,'pass-td':6,'rush-td':6,'pick-six':6,'defensive-td':6,'field-goal':3,'extra-point':1,conversion:2,safety:2};
 const LABELS={td:'TOUCHDOWN','pass-td':'TOUCHDOWN PASS','rush-td':'TOUCHDOWN RUN','pick-six':'PICK-SIX','defensive-td':'DEFENSIVE TOUCHDOWN','field-goal':'FIELD GOAL','field-goal-missed':'FIELD GOAL MISSED','extra-point':'EXTRA POINT','extra-point-missed':'EXTRA POINT MISSED',conversion:'TWO-POINT CONVERSION','conversion-missed':'TWO-POINT CONVERSION FAILED','pass-complete':'COMPLETION','pass-incomplete':'INCOMPLETE PASS',interception:'INTERCEPTION',sack:'SACK',fumble:'FUMBLE','fumble-recovery':'FUMBLE RECOVERY',rush:'RUSH',penalty:'PENALTY','blocked-kick':'KICK BLOCKED',safety:'SAFETY',turnover:'TURNOVER','first-down':'FIRST DOWN',injury:'INJURY',halftime:'HALFTIME',final:'FINAL'};
 function now(){return Date.now();}
 function cleanName(v){return typeof v==='string'?v.trim().replace(/\s+/g,' ').slice(0,80):'';}
 function canonical(kind,playKind,defensive){
  let k=String(kind||'');
  if(k==='td'){if(defensive)k='pick-six';else if(playKind==='catch')k='pass-td';else if(playKind==='run')k='rush-td';}
  return CANON[k]||k;
 }
 function cleanSide(v){const n=Number(v);return n===0||n===1?n:null;}
 function mergeInto(old,next){
  let changed=false;
  for(const k of ['player','passer','receiver','rusher','defender','kicker','returner','recovery','detail','profile','team','nativeDetail','playKind']){
   if((!old[k]||old[k]==='')&&next[k]){old[k]=next[k];changed=true;}
  }
  if(old.yards==null&&next.yards!=null){old.yards=next.yards;changed=true;}
  if(old.points==null&&next.points!=null){old.points=next.points;changed=true;}
  if(next.stats&&!old.stats){old.stats=true;changed=true;}
  return changed;
 }
 function add(raw){
  const side=cleanSide(raw.side);if(side==null)return null;
  const kind=canonical(raw.kind,raw.playKind,raw.defensive);if(!kind)return null;
  const player=cleanName(raw.player);const at=now();
  const item={id:entries.length?entries[entries.length-1].id+1:1,at,kind,label:LABELS[kind]||kind.toUpperCase().replace(/-/g,' '),side,team:raw.team||'',player,playerRole:raw.playerRole||'',passer:cleanName(raw.passer),receiver:cleanName(raw.receiver),rusher:cleanName(raw.rusher),defender:cleanName(raw.defender),kicker:cleanName(raw.kicker),returner:cleanName(raw.returner),recovery:cleanName(raw.recovery),yards:Number.isFinite(Number(raw.yards))?Number(raw.yards):null,points:raw.points!=null?Number(raw.points):(POINTS[kind]??null),detail:raw.detail||'',nativeDetail:raw.nativeDetail||'',state:Number.isFinite(Number(raw.state))?Number(raw.state):null,quarter:Number.isFinite(Number(raw.quarter))?Number(raw.quarter):null,score:Array.isArray(raw.score)?raw.score.slice(0,2):null,profile:raw.profile||'',source:raw.source||'',stats:!!raw.stats,playKind:raw.playKind||''};
  // Merge the same play from presentation + commentary, never count twice.
  for(let i=entries.length-1;i>=0;i--){
   const old=entries[i];if(at-old.at>WINDOW)break;
   if(old.source===item.source)continue;
   if(old.side!==item.side||old.kind!==item.kind||old.player!==item.player)continue;
   if(old.state!=null&&item.state!=null&&old.state!==item.state)continue;
   if(old.state==null||item.state==null){if(old.team!==item.team&&old.nativeDetail&&item.nativeDetail)continue;}
   const hadStats=old.stats;mergeInto(old,item);old.source='merged';
   if(item.stats&&!hadStats&&old.stats)applyStats(old);
   return old;
  }
  entries.push(item);if(entries.length>MAX)entries.splice(0,entries.length-MAX);
  if(item.stats)applyStats(item);
  return item;
 }
 function playerBucket(side,name){
  let sideMap=buckets.find(x=>x.side===side);if(!sideMap){sideMap={side,players:new Map()};buckets.push(sideMap);}
  let p=sideMap.players.get(name);if(!p){p={name,passing:{attempts:0,completions:0,yards:0,touchdowns:0,interceptions:0,sacksTaken:0},rushing:{carries:0,yards:0,touchdowns:0},receiving:{receptions:0,yards:0,touchdowns:0},kicking:{fieldGoalsMade:0,fieldGoalsAttempted:0,extraPointsMade:0,extraPointsAttempted:0},defense:{interceptions:0,touchdowns:0},points:0};sideMap.players.set(name,p);}return p;
 }
 let buckets=[];
 function applyStats(e){
  const add=(name)=>{const n=cleanName(name);return n?playerBucket(e.side,n):null;};
  if(e.kind==='pass-complete'){const p=add(e.passer),r=add(e.receiver);if(p){p.passing.attempts++;p.passing.completions++;if(e.yards!=null)p.passing.yards+=e.yards;}if(r){r.receiving.receptions++;if(e.yards!=null)r.receiving.yards+=e.yards;}}
  else if(e.kind==='pass-td'){const p=add(e.passer),r=add(e.receiver||e.player);if(p){p.passing.attempts++;p.passing.completions++;if(e.yards!=null)p.passing.yards+=e.yards;p.passing.touchdowns++;}if(r){r.receiving.receptions++;if(e.yards!=null)r.receiving.yards+=e.yards;r.receiving.touchdowns++;r.points+=6;}}
  else if(e.kind==='defensive-td'){const d=add(e.player||e.defender);if(d){d.defense.touchdowns++;d.points+=6;}}
  else if(e.kind==='pass-incomplete'){const p=add(e.passer);if(p)p.passing.attempts++;}
  else if(e.kind==='interception'||e.kind==='pick-six'){const p=add(e.passer),d=add(e.defender||(e.kind==='pick-six'?e.player:'')),dn=d?d.name:'';const prior=e.kind==='pick-six'&&entries.some(x=>x.id!==e.id&&x.at>=e.at-15000&&x.side===e.side&&x.kind==='interception'&&x.defender===dn);if(p){p.passing.attempts++;if(e.kind==='interception'||!prior)p.passing.interceptions++;}if(d){if(!prior)d.defense.interceptions++;if(e.kind==='pick-six'){d.defense.touchdowns++;d.points+=6;}}}
  else if(e.kind==='sack'){const p=add(e.passer||e.player);if(p)p.passing.sacksTaken++;}
  else if(e.kind==='rush'||e.kind==='rush-td'){const r=add(e.rusher||e.player);if(r){r.rushing.carries++;if(e.yards!=null)r.rushing.yards+=e.yards;if(e.kind==='rush-td'){r.rushing.touchdowns++;r.points+=6;}}}
  else if(e.kind==='field-goal'||e.kind==='field-goal-missed'){const k=add(e.kicker||e.player);if(k){k.kicking.fieldGoalsAttempted++;if(e.kind==='field-goal'){k.kicking.fieldGoalsMade++;k.points+=3;}}}
  else if(e.kind==='extra-point'||e.kind==='extra-point-missed'){const k=add(e.kicker||e.player);if(k){k.kicking.extraPointsAttempted++;if(e.kind==='extra-point'){k.kicking.extraPointsMade++;k.points+=1;}}}
  else if(e.kind==='conversion'){const p=add(e.player||e.passer||e.rusher);if(p)p.points+=2;}
  else if(e.kind==='safety'){const p=add(e.player||e.defender);if(p)p.points+=2;}
  if(e.points&&['pass-td','rush-td','pick-six','field-goal','extra-point','conversion','safety'].includes(e.kind)&&e.team){/* team score lives in native scorebug */}
 }
 function recordPresentation(e){
  if(!e||typeof e!=='object')return null;
  const kind=canonical(e.kind,e.data?.kind,e.defensive);
  const data=e.data||{};
  return add({kind,side:e.side,team:e.team||data.team||'',player:data.name||e.player||'',passer:e.passer||data.passer||'',receiver:data.kind==='catch'?(data.name||data.receiver||''):'',rusher:data.kind==='run'?(data.name||''):'',defender:e.defensive?(e.player||data.name||''):'',kicker:['field-goal','field-goal-missed','extra-point','extra-point-missed','blocked-kick'].includes(kind)?(data.name||e.kicker||''):'',yards:data.yards,points:data.points,detail:e.detail||data.nativeDetail||'',nativeDetail:e.nativeDetail||data.nativeDetail||'',state:e.state,quarter:e.quarter,score:e.score,profile:e.profile||'',source:'presentation',stats:false,playKind:e.defensive?'defense':data.kind});
 }
 function recordCall(e){
  if(!e||typeof e!=='object')return null;
  const kind=canonical(e.kind,e.playKind,false);
  if(!kind||!e.kind)return null;
  const snap=e.snapshot||{};
  const player=e.player||'';
  return add({kind,side:e.side,team:e.team||'',player,passer:e.passer||snap.passer||'',receiver:e.receiver||(snap.kind==='catch'?snap.name:''),rusher:e.rusher||((kind==='rush'||kind==='rush-td')?snap.name:''),defender:e.defender||'',kicker:e.kicker||'',yards:e.yards!=null?e.yards:snap.yards,points:POINTS[kind]??null,detail:e.line||'',nativeDetail:e.nativeDetail||'',state:e.state,quarter:e.quarter,score:e.score,profile:e.profile||'',source:'commentary',stats:true,playKind:e.playKind||snap.kind||''});
 }
 function log(){return JSON.parse(JSON.stringify(entries));}
 function latest(){return entries.length?JSON.parse(JSON.stringify(entries[entries.length-1])):null;}
 function liveStats(){
  return buckets.map(s=>({side:s.side,players:[...s.players.values()].map(p=>JSON.parse(JSON.stringify(p))).sort((a,b)=>(b.points-a.points)||((b.passing.yards+b.rushing.yards+b.receiving.yards)-(a.passing.yards+a.rushing.yards+a.receiving.yards))||a.name.localeCompare(b.name))}));
 }
 function statLine(p){
  if(!p)return '';
  const bits=[];
  if(p.passing.attempts)bits.push(p.passing.completions+'/'+p.passing.attempts+' | '+p.passing.yards+' YDS | '+p.passing.touchdowns+' TD');
  if(p.rushing.carries)bits.push(p.rushing.carries+' CAR | '+p.rushing.yards+' YDS'+(p.rushing.touchdowns?' | '+p.rushing.touchdowns+' TD':''));
  if(p.receiving.receptions)bits.push(p.receiving.receptions+' REC | '+p.receiving.yards+' YDS'+(p.receiving.touchdowns?' | '+p.receiving.touchdowns+' TD':''));
  if(p.kicking.fieldGoalsAttempted)bits.push(p.kicking.fieldGoalsMade+'/'+p.kicking.fieldGoalsAttempted+' FG');
  if(p.kicking.extraPointsAttempted)bits.push(p.kicking.extraPointsMade+'/'+p.kicking.extraPointsAttempted+' XP');
  if(p.defense.interceptions)bits.push(p.defense.interceptions+' INT'+(p.defense.touchdowns?' | '+p.defense.touchdowns+' TD':''));
  return bits.join('  •  ');
 }
 function replayCandidates(){
  return log().filter(e=>['pass-td','rush-td','pick-six','defensive-td','td','field-goal','field-goal-missed','interception','sack','fumble','fumble-recovery','safety','blocked-kick','conversion','turnover'].includes(e.kind)||(e.kind==='rush'&&e.yards>=20)||(e.kind==='pass-complete'&&e.yards>=25));
 }
 function summary(){
  const byKind={};entries.forEach(e=>{byKind[e.kind]=(byKind[e.kind]||0)+1;});
  return {count:entries.length,byKind,latest:latest(),stats:liveStats(),replays:replayCandidates().length};
 }
 function reset(){entries.length=0;buckets=[];}
 root.RBUBroadcastEvents={recordPresentation,recordCall,log,latest,liveStats,statLine,replayCandidates,summary,reset,canonical,LABELS,POINTS};
})(window);
