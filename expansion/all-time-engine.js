/* Automated all-time roster selection engine.
 * Builds all-time lineups only from verified historical roster records that
 * already exist in the authored packs, imported college index, or nflverse
 * opening rosters. No player is invented. Missing evidence is stated clearly.
 */
(function(root){
 'use strict';
 const SLOTS=['QB','RB','WR','WR','WR','TE','OL','OL','OL','OL','OL','DL','DL','DL','DL','OLB','OLB','MLB','DB','DB','S','S','K','P'];
 const POSITIONS=[...new Set(SLOTS)];
 const NEED={};for(const p of SLOTS)NEED[p]=(NEED[p]||0)+1;
 const STATS=['speed','strength','skill','stamina'];
 const METHOD_LIST=Object.freeze([
  {id:'best-season',label:'Best individual season',description:'Best available single-season game rating for a verified season with this team.'},
  {id:'best-career',label:'Best career with team',description:'Most verified seasons with this team; ties use available game rating and latest season.'},
  {id:'era-adjusted-greatest',label:'Era-adjusted greatest',description:'Era-adjusted verified performance where loaded; otherwise distinct historical eras represented and available game rating.'},
  {id:'custom',label:'User-customized',description:'User-picked verified players; unfilled slots use real verified players, never fictional substitutes.'}
 ]);
 const METHODS=Object.freeze(Object.fromEntries(METHOD_LIST.map(m=>[m.id,m])));
 const CUSTOM_KEY='rb_expansion_alltime_custom_v1';
 const NFL_CLUBS='BUF MIA NE NYJ DEN KC LAC LV BAL CIN CLE PIT HOU IND JAX TEN DAL NYG PHI WAS ARI LA SF SEA CHI DET GB MIN ATL CAR NO TB'.split(' ');
 const memory={};const poolCache=new Map();const buildCache=new Map(),sourcePools=new Map(),pendingPools=new Map();
 const sourceRatings={QB:[6,5,7,7],RB:[7,6,7,7],WR:[7,5,7,7],TE:[6,7,6,7],OL:[4,8,6,7],DL:[5,8,6,7],OLB:[6,7,6,7],MLB:[6,7,6,7],DB:[7,5,7,7],S:[7,6,7,7],K:[4,6,6,6],P:[4,6,6,6]};
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_alltime_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function loadCustom(){const s=storage();if(!s)return memory.custom&&typeof memory.custom==='object'?memory.custom:(memory.custom={});try{const v=JSON.parse(s.getItem(CUSTOM_KEY)||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}catch(_){return {};}}
 function saveCustom(data){const s=storage();if(s){try{s.setItem(s,CUSTOM_KEY,JSON.stringify(data));return true;}catch(_){}}memory.custom=data;return false;}
 function clone(o){return JSON.parse(JSON.stringify(o));}
 function parseTeam(team){
  if(typeof team==='number'&&Number.isSafeInteger(team)&&team>=0)return {sport:'college',uid:team,key:'cfb:'+team};
  if(typeof team==='string'){
   const t=team.trim();
   if(/^nfl:/i.test(t)){const club=t.slice(4).toUpperCase();return NFL_CLUBS.includes(club)?{sport:'nfl',club,key:'nfl:'+club}:null;}
   const c=/^cfb:(\d+)$/i.exec(t);if(c){const uid=Number(c[1]);return {sport:'college',uid,key:'cfb:'+uid};}
   if(/^\d+$/.test(t)){const uid=Number(t);return {sport:'college',uid,key:'cfb:'+uid};}
   return null;
  }
  if(team&&typeof team==='object'){
   const id=typeof team.id==='string'?team.id:'';
   if(team.sport==='nfl'||/^nfl:/i.test(id)||team.club||team.league==='NFL'){
    const club=String(team.club||id.split(':')[1]||'').toUpperCase();return NFL_CLUBS.includes(club)?{sport:'nfl',club,key:'nfl:'+club}:null;
   }
   const uid=team.nativeUid??team.uid??(id.startsWith('cfb:')?Number(id.slice(4)):null);
   if(Number.isSafeInteger(Number(uid))&&Number(uid)>=0)return {sport:'college',uid:Number(uid),key:'cfb:'+Number(uid)};
  }
  return null;
 }
 function ratingFor(p){
  const r=p&&p.ratings;if(!r)return null;let sum=0;
  for(const k of STATS){const v=r[k];if(!Number.isInteger(v)||v<1||v>10)return null;sum+=v;}
  return sum/STATS.length;
 }
 function validRatings(r){if(!r||typeof r!=='object')return false;return STATS.every(k=>Number.isInteger(r[k])&&r[k]>=1&&r[k]<=10);}
 function entryFromPlayer(p,season,ratingSource){
  if(!p||typeof p.id!=='string'||!p.id.trim()||/^(fictional|fake|placeholder|generated)(?:[:_-]|$)/i.test(p.id)||!POSITIONS.includes(p.pos)||p.origin!=='historical')return null;
  if(typeof p.source!=='string'||!p.source.startsWith('https://'))return null;
  if(typeof p.first!=='string'||!p.first.trim()||typeof p.last!=='string'||!p.last.trim())return null;
  if(!Number.isInteger(p.age)||p.age<17||p.age>50)return null;
  if(!validRatings(p.ratings))return null;
  const e={id:p.id,first:p.first,last:p.last,pos:p.pos,age:p.age,season,source:p.source,
   ratings:{speed:p.ratings.speed,strength:p.ratings.strength,skill:p.ratings.skill,stamina:p.ratings.stamina},
   ratingSource,origin:'historical'};
  if(Number.isFinite(p.performanceScore))e.performanceScore=p.performanceScore;
  if(Number.isFinite(p.eraAdjustedScore))e.eraAdjustedScore=p.eraAdjustedScore;
  return e;
 }
 function eraKey(year,sport){
  if(sport==='college'&&root.RBUCoachEras?.profile){try{const id=root.RBUCoachEras.profile(year)?.postseasonFormat?.id;if(id)return id;}catch(_){}}
  return (Math.floor((year-1998)/5)*5)+'-'+((Math.floor((year-1998)/5)*5)+4);
 }
 function nativePoolUid(ref){if(!ref)return null;if(ref.sport==='college')return ref.uid;const clubs=root.RBUNFLHistory?.clubs?.()||NFL_CLUBS,idx=clubs.indexOf(ref.club);return idx<0?null:900000+idx;}
 function ingestTeamPool(uid,data){
  if(!Number.isSafeInteger(uid)||uid<0||data?.version!==1||data.teamUid!==uid||!Array.isArray(data.players)||data.players.length>100000)return 0;
  const entries=[];
  for(const row of data.players){
   if(!Array.isArray(row)||row.length!==7)continue;
   const [id,first,last,age,roles,season,source]=row;
   const earliest=uid>=900000&&uid<900032?1967:1998;
   if(!Number.isInteger(season)||season<earliest||season>2026||!Array.isArray(roles))continue;
   if([id,first,last].some(v=>typeof v!=='string'||/^(?:unknown|none|null|na|nan|player|placeholder)$/i.test(v.trim())))continue;
   for(const pos of new Set(roles)){
    const bars=sourceRatings[pos];if(!bars)continue;
    const e=entryFromPlayer({id,first,last,age,pos,source,origin:'historical',ratings:{speed:bars[0],strength:bars[1],skill:bars[2],stamina:bars[3]}},season,'position-estimate');
    if(e)entries.push(e);
   }
  }
  if(entries.length){sourcePools.set(uid,entries);poolCache.clear();buildCache.clear();}
  return entries.length;
 }
 function loadTeamPool(team){
  const ref=parseTeam(team),uid=nativePoolUid(ref);if(uid==null||typeof root.fetch!=='function')return Promise.resolve(0);
  if(sourcePools.has(uid))return Promise.resolve(sourcePools.get(uid).length);
  if(pendingPools.has(uid))return pendingPools.get(uid);
  const read=path=>Promise.resolve().then(()=>root.fetch('js/'+path+'/'+uid+'.json'))
   .then(r=>r.ok?r.json():null).catch(()=>null);
  const files=[read('all-time-pools')];
  if(ref.sport==='nfl')files.push(read('nfl-archive-pools'));
  const task=Promise.all(files).then(sources=>{
   const players=sources.filter(data=>data?.version===1&&data.teamUid===uid&&Array.isArray(data.players))
    .flatMap(data=>data.players);
   return ingestTeamPool(uid,{version:1,teamUid:uid,players});
  }).finally(()=>pendingPools.delete(uid));
  pendingPools.set(uid,task);return task;
 }
 function getPool(team,options){
  const ref=parseTeam(team);if(!ref)return {ref:null,entries:[],seasons:[],teamName:'',packs:[]};
  if(poolCache.has(ref.key))return poolCache.get(ref.key);
  const bySeason=new Map();let teamName=options?.name||team?.name||'';const packs=[];
  if(ref.sport==='college'){
   const authored=(root.RBUHistoricalPacks||[]).filter(p=>Number(p.teamUid)===ref.uid&&p.year!=='all-time');
   // Keep additional real candidates even when an authored season already exists.
   const imported=root.RBUImportedRosters?.available?root.RBUImportedRosters.available(ref.uid):[];
   for(const pack of [...authored,...imported])if(Number.isInteger(pack.year)&&pack.year>=(Number.isSafeInteger(pack.teamUid)&&pack.teamUid>=900000&&pack.teamUid<900032?1967:1998)&&pack.year<=2026)packs.push(pack);
   packs.sort((a,b)=>a.year-b.year);
   for(const pack of packs){
    if(!teamName)teamName=pack.teamName||'';
    for(const p of pack.players||[]){
     if(pack.coverage==='fictional'||p.origin!=='historical')continue;
     const e=entryFromPlayer(p,pack.year,pack.imported?'position-estimate':'editorial');if(!e)continue;
     const k=e.season+'|'+e.id;if(!bySeason.has(k))bySeason.set(k,e);
    }
   }
  }else{
   const H=root.RBUNFLHistory;
   const clubs=typeof H?.clubs==='function'?H.clubs():NFL_CLUBS;
   const ci=clubs.indexOf(ref.club);
   if(ci>=0&&H&&typeof H.opening==='function'){
    if(!teamName)teamName=options?.name||('NFL '+ref.club);
    const source='https://github.com/nflverse/nflverse-data/releases/tag/weekly_rosters';
    for(const y of H.years()){
     const all=H.opening(y);if(!all)continue;const roster=all[ci];if(!roster)continue;
     for(const p of roster){
      let first=typeof p.first==='string'&&p.first.trim()?p.first:'';
      if(!first){const n=String(p.name||'').trim(),l=String(p.last||'').trim();first=l&&n.endsWith(' '+l)?n.slice(0,-(l.length+1)):n;}
      const bars=Array.isArray(p.bars)?p.bars:null;
      const ratings=bars&&bars.length>=4?{speed:bars[0],strength:bars[1],skill:bars[2],stamina:bars[3]}:null;
      const e=entryFromPlayer({id:p.rbHistoricalId,first,last:p.last||String(p.name||'').split(' ').pop(),pos:p.pos,age:p.age,origin:'historical',source,ratings},y,'position-estimate');
      if(!e)continue;const k=e.season+'|'+e.id;if(!bySeason.has(k))bySeason.set(k,e);
    }
   }
  }
  for(const e of sourcePools.get(nativePoolUid(ref))||[]){
   // Supplemental records preserve actual team membership and position. Existing
   // authored entries retain their ratings when the same player/season is known.
   const k=e.season+'|'+e.id+'|'+e.pos;
   const existing=bySeason.get(e.season+'|'+e.id);
   if(existing?.pos===e.pos)continue;
   if(!bySeason.has(k))bySeason.set(k,e);
  }
  const entries=[...bySeason.values()];
  const pool={ref,teamName,entries,seasons:[...new Set(entries.map(e=>e.season))].sort((a,b)=>a-b),packs};
  poolCache.set(ref.key,pool);return pool;
 }
 function performanceScore(e){
  const stats=Number.isFinite(e.performanceScore)?e.performanceScore:null;
  return {score:stats??ratingFor(e)??0,verified:stats!==null};
 }
 function profilesFor(pool){
  const byId=new Map();
  for(const e of pool.entries){
   const key=e.id+'|'+e.pos;let p=byId.get(key);if(!p){p={id:e.id,first:e.first,last:e.last,pos:e.pos,seasons:new Map(),entries:[]};byId.set(key,p);}
   if(!p.seasons.has(e.season)){p.seasons.set(e.season,e);p.entries.push(e);}
  }
  const profiles=[];
  for(const p of byId.values()){
   const bySeason=new Map();
   for(const e of p.entries){
    if(!bySeason.has(e.season)||performanceScore(e).score>performanceScore(bySeason.get(e.season)).score)bySeason.set(e.season,e);
   }
   const entries=[...bySeason.values()].sort((a,b)=>a.season-b.season);
   if(!entries.length)continue;
   let best=entries[0],bestScore=-Infinity;
   for(const e of entries){const s=performanceScore(e).score;if(s>bestScore||(s===bestScore&&e.season>best.season)){best=e;bestScore=s;}}
   const sportKey=pool.ref?.sport||'college';
   const eraKeys=new Set(entries.map(e=>eraKey(e.season,sportKey)));
   let totalRating=0,verified=false,eraAdjustedTotal=0,eraAdjustedCount=0;
   for(const e of entries){
    const r=ratingFor(e);totalRating+=r??0;
    if(performanceScore(e).verified)verified=true;
    if(Number.isFinite(e.eraAdjustedScore)){eraAdjustedTotal+=e.eraAdjustedScore;eraAdjustedCount++;}
   }
   profiles.push({id:p.id,first:p.first,last:p.last,pos:p.pos,entries,
    seasons:[...p.seasons.keys()].sort((a,b)=>a-b),seasonCount:entries.length,firstSeason:entries[0].season,lastSeason:entries[entries.length-1].season,
    bestEntry:best,bestSeason:best.season,bestScore,ratingMean:totalRating/entries.length,totalRating,
    eraCount:eraKeys.size,eraKeys:[...eraKeys],hasVerifiedPerformance:verified,
    eraAdjustedScore:eraAdjustedCount?eraAdjustedTotal/eraAdjustedCount:null,
    editorial:entries.some(e=>e.ratingSource==='editorial')});
  }
  return profiles;
 }
 function sortFor(method,profiles){
  const list=profiles.slice();
  if(method==='best-season')list.sort((a,b)=>b.bestScore-a.bestScore||b.bestEntry.season-a.bestEntry.season||(b.editorial?1:0)-(a.editorial?1:0)||a.id.localeCompare(b.id));
  else if(method==='best-career')list.sort((a,b)=>b.seasonCount-a.seasonCount||b.totalRating-a.totalRating||(b.editorial?1:0)-(a.editorial?1:0)||b.lastSeason-a.lastSeason||a.id.localeCompare(b.id));
  else if(method==='era-adjusted-greatest')list.sort((a,b)=>(b.hasVerifiedPerformance?1:0)-(a.hasVerifiedPerformance?1:0)||
    (b.hasVerifiedPerformance&&a.hasVerifiedPerformance?(b.eraAdjustedScore??0)-(a.eraAdjustedScore??0):0)||
    b.eraCount-a.eraCount||b.bestScore-a.bestScore||b.seasonCount-a.seasonCount||b.lastSeason-a.lastSeason||a.id.localeCompare(b.id));
  else list.sort((a,b)=>b.bestScore-a.bestScore||b.bestEntry.season-a.bestEntry.season||a.id.localeCompare(b.id));
 }
 function missingFor(pool){
  const idsByPos={};for(const e of pool.entries){idsByPos[e.pos]=idsByPos[e.pos]||new Set();idsByPos[e.pos].add(e.id);}
  const missing=[];for(const pos of POSITIONS){const have=idsByPos[pos]?.size||0;if(have<NEED[pos])missing.push({pos,required:NEED[pos],available:have});}
  return missing;
 }
 function status(team,options){
  const ref=parseTeam(team);if(!ref)return {available:false,reason:'Unknown team reference',teamId:null,missingPositions:[],methods:{}};
  const opts={...(options||{}),name:options?.name||(team&&typeof team==='object'?team.name:undefined)};
  const pool=getPool(team,opts);const missing=missingFor(pool);
  if(!pool.entries.length)return {available:false,teamId:ref.key,teamUid:ref.sport==='college'?ref.uid:null,sport:ref.sport,name:pool.teamName||opts.name||ref.club||ref.key,seasons:[],poolPlayers:0,missingPositions:missing,reason:'No verified historical roster data is loaded for this team.',methods:{}};
  const base={teamId:ref.key,teamUid:ref.sport==='college'?ref.uid:null,sport:ref.sport,name:pool.teamName||opts.name||('NFL '+ref.club),seasons:pool.seasons,poolPlayers:new Set(pool.entries.map(e=>e.id)).size,missingPositions:missing,reason:'Verified historical player pool can fill all 24 slots.'};
  if(missing.length)return {...base,available:false,reason:'Not enough verified players for positions: '+missing.map(m=>m.pos+' '+m.available+'/'+m.required).join(', '),methods:{}};
  const methods={};for(const m of METHOD_LIST)methods[m.id]={available:true,label:m.label,description:m.description};
  return {...base,available:true,reason:'Verified historical player pool can fill all 24 slots.',methods};
 }
 function customFor(ref){
  const all=loadCustom();const val=all[ref.key];if(!val||typeof val!=='object'||Array.isArray(val))return {};
  const out={};for(const [slot,pick] of Object.entries(val)){const i=Number(slot);if(!Number.isInteger(i)||i<0||i>=SLOTS.length)continue;if(pick&&typeof pick.id==='string'&&Number.isInteger(pick.season))out[i]={id:pick.id,season:pick.season};}
  return out;
 }
 function matchesPick(profile,pick,pos){if(profile.pos!==pos||profile.id!==pick?.id)return null;return profile.entries.find(e=>e.season===pick.season)||null;}
 function build(team,method,options){
  const ref=parseTeam(team);if(!ref)throw Error('Unknown team reference');const methodId=method||'best-season';
  if(!METHODS[methodId])throw Error('Unknown all-time method: '+methodId);
  const opts={...(options||{}),name:options?.name||(team&&typeof team==='object'?team.name:undefined)};
  const cacheKey=ref.key+'|'+methodId+'|'+(opts.name||'');
  if(buildCache.has(cacheKey))return clone(buildCache.get(cacheKey));
  const pool=getPool(team,opts);const missing=missingFor(pool);
  if(!pool.entries.length||missing.length){const err=Error('Not enough verified historical players'+(missing.length?' for positions: '+missing.map(m=>m.pos+' '+m.available+'/'+m.required).join(', '):''));err.missingPositions=missing;throw err;}
  const profiles=profilesFor(pool);const byPos={};
  for(const p of profiles){byPos[p.pos]=byPos[p.pos]||[];byPos[p.pos].push(p);}
  const custom=methodId==='custom'?customFor(ref):{};const used=new Set(),usedNames=new Set(),picked=[];
  const nameKey=p=>(p.first+' '+p.last).normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'');
  const alreadyUsed=p=>used.has(p.id)||usedNames.has(nameKey(p));
  for(const pos of POSITIONS){
   const ranked=sortFor(methodId,byPos[pos]||[]);
   const slotsForPos=[];for(let i=0;i<SLOTS.length;i++)if(SLOTS[i]===pos)slotsForPos.push(i);
   for(const slotIndex of slotsForPos){
    let profile=null,entry=null,selectedBy='auto';
    const pick=custom[slotIndex];
    if(pick){for(const cand of ranked){if(alreadyUsed(cand))continue;const e=matchesPick(cand,pick,pos);if(e){profile=cand;entry=e;selectedBy='custom';break;}}}
    if(!profile){for(const cand of ranked){if(!alreadyUsed(cand)){profile=cand;entry=cand.bestEntry;break;}}}
    if(!profile||!entry){const err=Error('No verified historical player available for '+pos+' slot '+(slotIndex+1));err.missingPositions=[{pos,required:NEED[pos],available:0}];throw err;}
    used.add(profile.id);usedNames.add(nameKey(profile));
    const reason=selectedBy==='custom'
      ? 'User-selected verified player; selected verified season '+entry.season+'.'
      : methodId==='best-season'?'Best available '+entry.ratingSource+' game rating for a single verified season ('+entry.season+'); tie-break latest verified season. No verified stats loaded.'
      : methodId==='best-career'?'Most verified seasons with team: '+profile.seasonCount+' ('+profile.firstSeason+'–'+profile.lastSeason+'); selected season '+entry.season+'. No verified stats loaded.'
      : methodId==='era-adjusted-greatest'?(profile.hasVerifiedPerformance?'Selected by era-adjusted verified performance; season '+entry.season+'.':'No verified era-adjusted stats loaded; ordered by historical eras represented ('+profile.eraCount+'), available game rating and verified seasons. Selected season '+entry.season+'.')
      : 'Auto-filled with the best available verified season ('+entry.season+'); no fictional substitutes.';
    picked.push({slotIndex,profile,entry,selectedBy,reason});
   }
  }
  const players=picked.map(({profile,entry,selectedBy,reason},i)=>({
   id:profile.id,pos:SLOTS[i],first:profile.first,last:profile.last,age:entry.age,origin:'historical',source:entry.source,
   ratings:{...entry.ratings},season:entry.season,selectedSeason:entry.season,selectedBy,ratingSource:entry.ratingSource,
   qualification:{method:methodId,methodLabel:METHODS[methodId].label,selectedSeason:entry.season,seasonsWithTeam:profile.seasonCount,
    firstSeason:profile.firstSeason,lastSeason:profile.lastSeason,ratingSource:entry.ratingSource,verifiedPerformance:profile.hasVerifiedPerformance,reason}
  }));
  if(players.length!==24||new Set(players.map(p=>p.id)).size!==24)throw Error('All-time roster failed uniqueness validation');
  const pack={version:1,year:'all-time',teamUid:ref.sport==='college'?ref.uid:null,teamId:ref.key,teamName:status(team,opts).name,
   coverage:'historical',source:ref.sport==='nfl'?'https://github.com/nflverse/nflverse-data':'https://github.com/sportsdataverse/cfbfastR-data',
   generated:true,sport:ref.sport,allTimeMethod:methodId,allTimeMethodLabel:METHODS[methodId].label,
   ratingsMethod:'Game ratings come from the selected verified season: imported position estimates or authored editorial estimates. They are not verified real-world stats.',
   evidenceNote:methodId==='custom'?'Custom picks plus real verified auto-fill; no fictional substitutes.':'Generated from verified historical roster records; missing stats or awards are not invented.',
   seasons:pool.seasons,players};
  buildCache.set(cacheKey,pack);return clone(pack);
 }
 function available(team,method,options){try{return build(team,method||'best-season',options);}catch(_){return null;}}
 function candidates(team,slotIndex,options){
  const ref=parseTeam(team);const pool=getPool(team,options);if(!ref||!pool.entries.length)return [];
  const pos=SLOTS[slotIndex];if(!pos)return [];
  const ranked=sortFor('best-season',profilesFor(pool).filter(p=>p.pos===pos));
  return ranked.map(p=>({id:p.id,name:p.first+' '+p.last,first:p.first,last:p.last,pos:p.pos,seasons:p.seasons,bestSeason:p.bestSeason,seasonCount:p.seasonCount}));
 }
 function customGet(team){const ref=parseTeam(team);return ref?clone(customFor(ref)):{};}
 function customSet(team,picks){
  const ref=parseTeam(team);if(!ref)return {ok:false,rejected:['Unknown team'],picks:{}};
  const pool=getPool(team);const byId=new Map(profilesFor(pool).map(p=>[p.id+'|'+p.pos,p]));
  const clean={},rejected=[];
  for(const [slotRaw,pickRaw] of Object.entries(picks||{})){
   const slot=Number(slotRaw);if(!Number.isInteger(slot)||slot<0||slot>=SLOTS.length){rejected.push(String(slotRaw));continue;}
   if(pickRaw==null||pickRaw==='')continue;
   let id,season;if(typeof pickRaw==='string'){const m=/^(.*)\|(\d{4})$/.exec(pickRaw);if(!m){rejected.push(slotRaw);continue;}id=m[1];season=Number(m[2]);}
   else if(typeof pickRaw==='object'){id=pickRaw.id;season=Number(pickRaw.season);}else{rejected.push(slotRaw);continue;}
   const p=byId.get(id+'|'+SLOTS[slot]);if(!p||!p.seasons.includes(season)){rejected.push(slotRaw);continue;}
   clean[slot]={id,season};
  }
  const all=loadCustom();all[ref.key]=clean;saveCustom(all);buildCache.clear();
  return {ok:rejected.length===0,rejected,picks:clean};
 }
 function customReset(team){const ref=parseTeam(team);if(!ref)return false;const all=loadCustom();if(!(ref.key in all))return false;delete all[ref.key];saveCustom(all);buildCache.clear();return true;}
 const api={slots:Object.freeze(SLOTS.slice()),methods:METHOD_LIST,parseTeam,pool:getPool,status,build,available,candidates,loadTeamPool,ingestTeamPool,customGet,customSet,customReset,customKey:CUSTOM_KEY};
 root.RBUAllTime=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:null);
