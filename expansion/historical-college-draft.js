/* Historical college draft classes for Coach Mode franchises.
 * Loads js/historical-draft-cfb/cfb-class-YYYY.json (real official/CFBD/NCAA
 * rosters, upperclassmen only) and merges those prospects into the pro
 * league's draft board, ahead of generated fillers. Ratings are estimates
 * from position, class year and a stable player hash; names, schools,
 * positions and ages come from the sourced roster archives.
 */
(function(root){
 'use strict';
 const MIN_YEAR=1998,MAX_YEAR=2025,DATA_DIR='js/historical-draft-cfb/';
 const POS={QB:1,RB:1,WR:1,TE:1,OL:1,DL:1,OLB:1,MLB:1,DB:1,S:1,K:1,P:1};
 const LEVELS={p4:1,g5:1,fcs:1,d2:1};
 // College bars in pro-league order: skill, strength, speed, stamina.
 const BASE={
  QB:{skill:9,strength:7,speed:6,stamina:8},RB:{skill:9,strength:7,speed:8,stamina:8},
  WR:{skill:9,strength:6,speed:8,stamina:8},TE:{skill:8,strength:7,speed:6,stamina:8},
  OL:{skill:6,strength:9,speed:4,stamina:8},DL:{skill:7,strength:9,speed:5,stamina:8},
  OLB:{skill:8,strength:8,speed:7,stamina:8},MLB:{skill:8,strength:8,speed:6,stamina:8},
  DB:{skill:9,strength:6,speed:8,stamina:8},S:{skill:9,strength:6,speed:7,stamina:8},
  K:{skill:8,strength:7,speed:3,stamina:6},P:{skill:8,strength:7,speed:3,stamina:6}
 };
 // A full 260-pick board with realistic position balance, so the top-260 cut
 // cannot be filled entirely by one position group.
 const BOARD_SIZE=260,QUOTA={QB:20,RB:24,WR:36,TE:18,OL:40,DL:40,OLB:20,MLB:14,DB:30,S:14,K:2,P:2};
 const cache=Object.create(null),pending=Object.create(null),listeners=[];
 function number(v){v=Number(v);return Number.isFinite(v)?v:NaN;}
 function clamp(v,lo,hi){return Math.max(lo,Math.min(hi,v));}
 function slug(s){return String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'');}
 function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
 function historicalStart(m,state){
  // Saved NFL state carries the calendar start year; College Coach Mode uses its own.
  const saved=number(state&&state.rbHistoricalStartYear);
  if(saved>=MIN_YEAR&&saved<=2026)return saved;
  const h=number(root.RBC27CoachMode&&root.RBC27CoachMode.historicalYear&&root.RBC27CoachMode.historicalYear());
  return h>=MIN_YEAR&&h<=2026?h:null;
 }
 function calendarYear(m,state,collegeYear){
  const start=historicalStart(m,state);
  if(start==null)return null;
  const season=Math.max(1,Math.floor(number(collegeYear)||1));
  const year=start+season-1;
  return year>=MIN_YEAR&&year<=MAX_YEAR?year:null;
 }
 function classYear(m,state){return calendarYear(m,state,m&&m.gmlyear);}
 function dataUrl(year){return DATA_DIR+'cfb-class-'+year+'.json';}
 function cleanData(data,year){
  if(!data||Number(data.year)!==year||!Array.isArray(data.schools))throw Error('Historical college class '+year+': invalid file');
  const schools=[];
  for(const raw of data.schools){
   if(!raw||!Number.isFinite(Number(raw.uid))||!raw.name||!Array.isArray(raw.players))continue;
   const players=[];
   for(const p of raw.players){
    if(!Array.isArray(p)||p.length<4)continue;
    const first=String(p[0]||'').trim(),last=String(p[1]||'').trim(),pos=String(p[2]||''),age=number(p[3]);
    if(!first||!last||!POS[pos]||!Number.isFinite(age)||age<20||age>24)continue;
    players.push([first,last,pos,age]);
   }
   if(!players.length)continue;
   const level=LEVELS[raw.level]?raw.level:'g5';
   const source=/^https:\/\//.test(String(raw.source||''))?String(raw.source):'';
   schools.push({uid:Number(raw.uid),name:String(raw.name),level:level,source:source,players:players});
  }
  if(!schools.length)throw Error('Historical college class '+year+': no sourced players');
  return {version:1,year:year,schools:schools,sourceCount:schools.length};
 }
 function notify(year){
  const event={year:year};
  for(const fn of listeners.slice()){try{fn(event);}catch(_){}}
  try{if(typeof root.dispatchEvent==='function'&&typeof root.CustomEvent==='function')
   root.dispatchEvent(new root.CustomEvent('rbu-historical-college-class',{detail:event}));}catch(_){}
 }
 function onReady(fn){
  if(typeof fn!=='function')return function(){};
  listeners.push(fn);
  return function(){const i=listeners.indexOf(fn);if(i>=0)listeners.splice(i,1);};
 }
 function ingest(year,data){
  year=number(year);
  if(!(year>=MIN_YEAR&&year<=MAX_YEAR))throw Error('Historical college class year out of range: '+year);
  const clean=cleanData(data,year);
  cache[year]=clean;
  notify(year);
  return clean;
 }
 function ensure(year){
  year=number(year);
  if(!(year>=MIN_YEAR&&year<=MAX_YEAR))return Promise.resolve(null);
  if(cache[year])return Promise.resolve(cache[year].unavailable?null:cache[year]);
  if(pending[year])return pending[year];
  if(typeof root.fetch!=='function'){
   cache[year]={year:year,unavailable:true,error:'fetch unavailable'};
   return Promise.resolve(null);
  }
  pending[year]=root.fetch(dataUrl(year),{cache:'force-cache'})
   .then(function(r){if(!r||!r.ok)throw Error('HTTP '+(r?r.status:0));return r.json();})
   .then(function(data){const clean=cleanData(data,year);cache[year]=clean;notify(year);return clean;})
   .catch(function(err){cache[year]={year:year,unavailable:true,error:String(err&&err.message||err)};return null;})
   .then(function(result){delete pending[year];return result;});
  return pending[year];
 }
 function loaded(year){const d=cache[number(year)];return d&&!d.unavailable?d:null;}
 function status(year){
  year=number(year);
  if(cache[year])return cache[year].unavailable?'unavailable':'ready';
  return pending[year]?'loading':'idle';
 }
 function prospectOptions(){
  const o={};
  try{
   const R=root.RBC27;
   if(R&&typeof R.value==='function'){
    const rookie=number(R.value('proLeague','proRookieDrop'));
    if(Number.isFinite(rookie))o.rookieDrop=rookie;
    const potential=number(R.value('proLeague','proPotentialDrop'));
    if(Number.isFinite(potential))o.potentialDrop=potential;
   }
  }catch(_){}
  return o;
 }
 function ratingsFor(pos,age,h){
  const b=BASE[pos];
  const roll=h%12,talent=roll===0?2:roll<=5?1:0;
  const skill=clamp(b.skill+talent+(age>=22?1:0),1,10);
  const strength=clamp(b.strength+((h>>>4)%2),1,10);
  const speed=clamp(b.speed+((h>>>6)%2),1,10);
  const stamina=clamp(b.stamina+((h>>>8)%2),1,10);
  const potential=1+((h>>>10)%3);
  return {skill:skill,strength:strength,speed:speed,stamina:stamina,
   maxSkill:clamp(skill+potential,1,10),maxStrength:clamp(strength+potential,1,10),
   maxSpeed:clamp(speed+potential,1,10),maxStamina:clamp(stamina+potential,1,10),
   stars:clamp(2+talent+(potential>=3?1:0),1,5),talent:talent};
 }
 function makeProspect(src,opts){
  const P=root.RBC27ProLeagueCore;
  if(P&&typeof P.prospect==='function')return P.prospect(src,opts);
  const drop=Number.isFinite(Number(opts&&opts.rookieDrop))?Number(opts.rookieDrop):2;
  const pdrop=Number.isFinite(Number(opts&&opts.potentialDrop))?Number(opts.potentialDrop):1;
  const now=[src.skill,src.strength,src.speed,src.stamina].map(function(v){return clamp(Math.round(v),1,10);});
  const bars=now.map(function(v){return Math.max(1,v-drop);});
  const ceilings=[src.maxSkill,src.maxStrength,src.maxSpeed,src.maxStamina].map(function(v,i){return clamp(Math.round(v)-pdrop,bars[i],10);});
  const ovr=function(b){return Math.min(99,Math.round(45+(b[0]+b[1]+b[3])/.55));};
  const all=bars.concat(ceilings);
  return {name:src.name,last:src.name.split(' ').slice(1).join(' ')||src.name,pos:src.pos,
   age:clamp(Math.round(src.age),21,23),skin:src.skin,bars:all,ovr:ovr(bars),nflPotential:ovr(ceilings),
   college:{school:src.school,uid:src.uid,ref:src.ref,stars:src.stars,level:src.level,mine:false,stats:null,round:0}};
 }
 function buildProspects(year){
  const data=loaded(year);
  if(!data)return [];
  if(data._prospects)return data._prospects;
  const opts=prospectOptions(),list=[];
  for(const school of data.schools){
   for(const row of school.players){
    const first=row[0],last=row[1],pos=row[2],age=row[3];
    const name=first+' '+last,ref='histcfb:'+school.uid+':'+slug(first+last);
    const h=hash(school.uid+'|'+first+'|'+last);
    const r=ratingsFor(pos,age,h);
    const src={name:name,pos:pos,age:age,skin:h%3,skill:r.skill,strength:r.strength,speed:r.speed,stamina:r.stamina,
     maxSkill:r.maxSkill,maxStrength:r.maxStrength,maxSpeed:r.maxSpeed,maxStamina:r.maxStamina,stars:r.stars,
     school:school.name,uid:school.uid,ref:ref,mine:false,level:school.level,stats:null};
    const p=makeProspect(src,opts);
    if(!p||!p.college)continue;
    // Flag as authored/historical so classOf ranks these ahead of generated players.
    p.college.openingRoster=true;
    p.college.historical=true;
    p.college.classYear=year;
    p.college.source=school.source;
    p.college.recordAge=age;
    list.push(p);
   }
  }
  list.sort(function(a,b){return b.ovr-a.ovr||b.nflPotential-a.nflPotential||(a.name<b.name?-1:a.name>b.name?1:0);});
  data._prospects=list;
  return list;
 }
 function prospects(year){return buildProspects(number(year));}
 function order(a,b){return b.ovr-a.ovr||b.nflPotential-a.nflPotential||(a.name<b.name?-1:a.name>b.name?1:0);}
 function balancedBoard(list){
  if(list.length<=BOARD_SIZE)return list.slice();
  const groups={};
  for(const p of list)(groups[p.pos]||(groups[p.pos]=[])).push(p);
  const picked=[];
  for(const pos of Object.keys(QUOTA))picked.push(...(groups[pos]||[]).slice(0,QUOTA[pos]));
  if(picked.length<BOARD_SIZE){
   const taken=new Set(picked);
   picked.push(...list.filter(p=>!taken.has(p)).slice(0,BOARD_SIZE-picked.length));
  }
  picked.sort(order);
  return picked.slice(0,BOARD_SIZE);
 }
 function boardFor(year){
  const data=loaded(number(year));
  if(!data)return [];
  if(!data._board)data._board=balancedBoard(prospects(year));
  return data._board;
 }
 function personKey(p){
  const c=p&&p.college;
  if(!c||c.uid==null)return '';
  return String(c.uid)+'|'+slug(p.name);
 }
 function merge(list,m,state,year){
  const cy=year==null?classYear(m,state):number(year);
  if(cy==null||!(cy>=MIN_YEAR&&cy<=MAX_YEAR))return {list:list||[],added:0,year:null,available:false};
  const data=loaded(cy);
  if(!data)return {list:list||[],added:0,year:cy,available:false};
  const real=prospects(cy);
  if(!real.length)return {list:list||[],added:0,year:cy,available:true};
  const keys=new Set();
  for(const p of real)keys.add(personKey(p));
  const kept=(list||[]).filter(function(p){const k=personKey(p);return !k||!keys.has(k);});
  return {list:real.concat(kept),added:real.length,year:cy,available:true};
 }
 function apply(list,m,state){
  const r=merge(list,m,state);
  if(!r.added)return r.list;
  const real=prospects(r.year),realSet=new Set(real);
  const kept=r.list.filter(p=>!realSet.has(p));
  return balancedBoard(real).concat(kept);
 }
 function ensureFor(m,state){
  const year=classYear(m,state);
  return year==null?Promise.resolve(null):ensure(year);
 }
 root.RBUHistoricalCollegeDraft={MIN_YEAR:MIN_YEAR,MAX_YEAR:MAX_YEAR,DATA_DIR:DATA_DIR,
  startYear:historicalStart,calendarYear:calendarYear,classYear:classYear,dataUrl:dataUrl,ingest:ingest,ensure:ensure,ensureFor:ensureFor,
  loaded:loaded,status:status,prospects:prospects,board:boardFor,merge:merge,apply:apply,personKey:personKey,onReady:onReady,slug:slug};
})(typeof window==='undefined'?this:window);
