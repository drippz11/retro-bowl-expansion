/* Expand compact historical data only for the selected team. */
(function(root){
 const slots=['QB','RB','WR','WR','WR','TE','OL','OL','OL','OL','OL','DL','DL','DL','DL','OLB','OLB','MLB','DB','DB','S','S','K','P'];
 const ratings={QB:[6,5,7,7],RB:[7,6,7,7],WR:[7,5,7,7],TE:[6,7,6,7],OL:[4,8,6,7],DL:[5,8,6,7],OLB:[6,7,6,7],MLB:[6,7,6,7],DB:[7,5,7,7],S:[7,6,7,7],K:[4,6,6,6],P:[4,6,6,6]};
 const cache=new Map();
 let fbgmState='idle';
 let fbgmCallbacks=[];
 function onFbgmLoaded(cb){ if(typeof cb==='function'){ if(fbgmState==='ready')try{cb();}catch(_){} else fbgmCallbacks.push(cb);} }
 function ensureFbgmIndex(){
  if(root.RBUNFLFBGMRosterIndex){ fbgmState='ready'; return Promise.resolve(); }
  if(fbgmState==='loading') return new Promise(res=>fbgmCallbacks.push(()=>{res();}));
  if(fbgmState==='ready'||fbgmState==='failed') return Promise.resolve();
  fbgmState='loading';
  return new Promise((resolve)=>{
   if(typeof document==='undefined'){ fbgmState='failed'; resolve(); return; }
   const sc=document.createElement('script');
   sc.src='js/expansion-nfl-fbgm-roster-index.js';
   sc.async=true;
   const finish=()=>{ if(root.RBUNFLFBGMRosterIndex) fbgmState='ready'; else fbgmState='failed'; cache.clear(); const cbs=fbgmCallbacks.splice(0); cbs.forEach(cb=>{try{cb();}catch(_){}}); resolve(); };
   sc.onload=finish;
   sc.onerror=finish;
   (document.head||document.documentElement).appendChild(sc);
  });
 }
 function normPlayer(entry,i,source){
  let id,first,last,age,prov;
  if(Array.isArray(entry)){id=entry[0];first=entry[1];last=entry[2];age=entry[3];prov=entry[4];}
  else if(entry&&typeof entry==='object'){id=entry.id;first=entry.first;last=entry.last;age=entry.age;prov=entry.ratings||entry.rating;if(!source)source=entry.source;}
  const pos=slots[i];
  let speed,strength,skill,stamina;
  if(prov&&typeof prov==='object'){speed=prov.speed;strength=prov.strength;skill=prov.skill;stamina=prov.stamina;}
  if(!Number.isFinite(speed)){[speed,strength,skill,stamina]=ratings[pos];}
  speed=Math.max(1,Math.min(10,Number(speed)||ratings[pos][0]));
  strength=Math.max(1,Math.min(10,Number(strength)||ratings[pos][1]));
  skill=Math.max(1,Math.min(10,Number(skill)||ratings[pos][2]));
  stamina=Math.max(1,Math.min(10,Number(stamina)||ratings[pos][3]));
  if(!source)source='https://github.com/JenZiMiBruh/nfl-history-fbgm';
  return {id,pos,first,last,age,origin:'historical',source,ratings:{speed,strength,skill,stamina}};
 }
 function fbgmPacksFor(uid,club){
  ensureFbgmIndex();
  const src=root.RBUNFLFBGMRosterIndex;
  if(!src||!src[uid])return [];
  const out=[];
  for(const [year,name,kind,players] of src[uid]){
   const isFbgm=kind==='fbgm';
   const source='https://github.com/JenZiMiBruh/nfl-history-fbgm';
   out.push({version:1,year,teamUid:uid,teamName:name||club,coverage:'historical',imported:true,source,
    ratingsMethod: isFbgm?'NFL historical roster from JenZiMiBruh/nfl-history-fbgm; ratings derived from career overall ratings.':'Source roster selection.',
    players:(players||[]).map((entry,i)=>normPlayer(entry,i,source))});
  }
  return out;
 }
 function available(uid){
  if(uid==null)return [];uid=Number(uid);if(!Number.isSafeInteger(uid))return [];
  if(cache.has(uid))return cache.get(uid);
  const club=root.RBUNFLHistory?.clubs?.()[uid-900000];
  const packs=[];
  const knownYears=new Set();
  if(club){
   // Prefer fbgm (better ratings) when present.
   for(const p of fbgmPacksFor(uid,club)){if(knownYears.has(p.year))continue;knownYears.add(p.year);packs.push(p);}
   // NFL archive fallback (1967+) for years not covered by fbgm/nflverse.
   root.RBUNFLArchiveRosters?.ensureIndex?.();
   const archivePacks=root.RBUNFLArchiveRosters?.available?.(uid)||[];
   for(const p of archivePacks){if(knownYears.has(p.year))continue;knownYears.add(p.year);packs.push(p);}
   // nflverse fallback for years not covered by fbgm.
   for(const [key,teams] of Object.entries({...root.RBENFLPartial,...root.RBUNFLRosterIndex})){
    const rows=teams?.[uid-900000],year=Number(key);
    if(!Array.isArray(rows)||rows.length!==slots.length||!Number.isInteger(year)||year<2002||year>2026)continue;
    if(knownYears.has(year))continue;
    knownYears.add(year);
    const source='https://github.com/nflverse/nflverse-data/releases/download/weekly_rosters/roster_weekly_'+year+'.csv.gz';
    const players=rows.map(([id,full,surname,age],i)=>{
     const last=full.endsWith(' '+surname)?surname:full.split(' ').slice(1).join(' ');
     const first=full.slice(0,-last.length).trim(),pos=slots[i];
     const [speed,strength,skill,stamina]=ratings[pos];
     return {id,first,last,pos,age,source,origin:'historical',ratings:{speed,strength,skill,stamina}};
    });
    packs.push({version:1,teamUid:uid,teamName:club,year,coverage:'historical',imported:true,source,players,
     ratingsMethod:'NFL weekly roster selection. Estimated ratings. Game-day starters may differ.'});
   }
  }
  if(!club){
   const sources=[root.RBUImportedRosterIndex,root.RBUNFLFBGMRosterIndex];
   const knownYears2=new Set();
   for(const src of sources){
    for(const [year,name,kind,players,sourceURL] of (src?.[uid]||[])){
     if(knownYears2.has(year))continue;knownYears2.add(year);
     const isFbgm=src===root.RBUNFLFBGMRosterIndex||kind==='fbgm';
     const source=typeof sourceURL==='string'&&sourceURL.startsWith('https://')?sourceURL:isFbgm?'https://github.com/JenZiMiBruh/nfl-history-fbgm':(kind==='cfbd'?'https://github.com/sportsdataverse/cfbfastR-data/blob/46a492118e895fa9bd9540cb6233bf85cdfac41f/rosters/csv/cfb_rosters_'+year+'.csv':kind==='ncaa-history'?'https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_mfb_rosters/ncaa_mfb_rosters_'+year+'.csv.gz':'https://github.com/Dharit13/NCAA_2025-26-Season-Dataset/tree/00548eb1acc3e7d0d459830b05a1e67d8a2c04c4/by_sport/football');
     packs.push({version:1,year,teamUid:uid,teamName:name,coverage:'historical',imported:true,source,verification:kind==='official-moment'||kind==='official-school'?'official-season':kind==='ncaa-history'?'ncaa-season':'provider-season-only',
      ratingsMethod:isFbgm?'NFL historical roster from JenZiMiBruh/nfl-history-fbgm; ratings derived from career overall ratings.':'Source roster selection, not verified starters. Approximate ages; position-based gameplay ratings.',
      players:players.map((entry,i)=>normPlayer(entry,i,source))});
    }
   }
  }
  packs.sort((a,b)=>b.year-a.year);
  cache.set(uid,packs);return packs;
 }
 function momentVariant(id,uid,year){
  const row=root.RBUCollegeMomentVariants?.[id];
  if(!row||row[0]!==uid||row[1]!==year)return null;
  const [, ,teamName,source,players]=row;
  return {version:1,teamUid:uid,year,teamName,source,coverage:'historical',imported:true,verification:'official-season',ratingsMethod:'Official season selection; estimated ratings and ages.',players:players.map((p,i)=>normPlayer(p,i,source))};
 }
 function collegePack(uid,year,scenarioId){
  const imported=available(uid).find(p=>p.year===year);
  const curated=(root.RBUHistoricalPacks||[]).find(p=>p.teamUid===uid&&p.year===year&&p.coverage==='historical');
  for(const p of [momentVariant(scenarioId,uid,year),imported?.verification==='official-season'?imported:null,curated,imported]){
   if(!p||p.coverage!=='historical')continue;
   try{if(root.RBUHistoricalExhibition)root.RBUHistoricalExhibition.validate(p);return p;}catch(_){}
  }
  return null;
 }
 root.RBUImportedRosters={available,collegePack,momentVariant,ensureFbgmIndex,onFbgmLoaded,clearCache:()=>cache.clear()};
 if(typeof document!=='undefined')root.RBUNFLArchiveRosters?.ensureIndex?.();
})(window);
