/* Dynasty Intelligence: live CPU franchise management, weekly storylines,
   CPU depth adjustments, records, Hall of Fame and a real league dashboard.
   Reads and updates the native NFL league state (rbDynastyIntel) and asks the
   native franchise core for roster rules. No replacement save system. */
(function(root){
 'use strict';
 if(root.RBC27DynastyIntel)return;
 const KEY='rbDynastyIntel', VERSION=1, OWNER='expansion/dynasty-intelligence';
 const SLOTS='QB RB WR WR WR TE OL OL OL OL OL DL DL DL DL OLB OLB MLB DB DB S S K P'.split(' ');
 const MAX_NEWS=120, MAX_TX=80, MAX_DEPTH_MOVES=80, MAX_TRADES=40, MAX_HOF=80, MAX_SEASONS=30, MAX_HISTORY=20;
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,Number(v)||0));
 const round1=v=>Math.round(v*10)/10;
 function doc(){return root.document||null;}
 function core(){return root.RBC27FranchiseCore||null;}
 function online(){try{return !!root.RBC27?.online?.();}catch(_){return false;}}
 function leagueSt(){try{return root.RBC27ProLeague?.state?.()||null;}catch(_){return null;}}
 function validState(s){return !!(s&&Array.isArray(s.teams)&&s.teams.length>=32&&Array.isArray(s.weeks)&&Number.isFinite(Number(s.year)));}
 function activeRoster(roster){return Array.isArray(roster)?roster.filter(p=>p&&!p.retired&&(Number(p.years)||0)>0):[];}
 function clubName(s,id){try{return root.RBC27ProLeague?.team?.(id)||('Club '+(Number(id)+1));}catch(_){return 'Club '+(Number(id)+1);}}
 function clubCode(s,id){try{return root.RBC27ProLeague?.code?.(id)||('C'+(Number(id)+1));}catch(_){return 'C'+(Number(id)+1);}}
 function hash(str){let h=2166136261;str=String(str);for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
 function rngFor(s,salt){let a=(((Number(s&&s.seed)||1)>>>0)^hash(salt))>>>0;return function(){a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}

 function ensure(s){
  if(!s)return null;
  let I=s[KEY];
  if(!I||typeof I!=='object'||Array.isArray(I))I=s[KEY]={version:VERSION};
  if(!Array.isArray(I.news))I.news=[];
  if(!Array.isArray(I.transactions))I.transactions=[];
  if(!Array.isArray(I.depthMoves))I.depthMoves=[];
  if(!Array.isArray(I.trades))I.trades=[];
  if(!Array.isArray(I.hof))I.hof=[];
  if(!Array.isArray(I.seasons))I.seasons=[];
  if(!Array.isArray(I.teamHistory))I.teamHistory=[];
  if(!Array.isArray(I.waiverWire))I.waiverWire=[];
  if(!Array.isArray(I.compPicks))I.compPicks=[];
  if(!Array.isArray(I.compLedger))I.compLedger=[];
  if(!Array.isArray(I.faLog))I.faLog=[];
  if(!Array.isArray(I.draftTrades))I.draftTrades=[];
  if(!Array.isArray(I.practiceMoves))I.practiceMoves=[];
  if(!Array.isArray(I.optionLog))I.optionLog=[];
  if(!Array.isArray(I.tagLog))I.tagLog=[];
  if(!I.practiceSquad||typeof I.practiceSquad!=='object')I.practiceSquad={};
  if(!I.faOrigins||typeof I.faOrigins!=='object')I.faOrigins={};
  if(!I.foCounts||typeof I.foCounts!=='object')I.foCounts={};
  if(!Array.isArray(I.lastDraftOrder))I.lastDraftOrder=[];
  if(!I.injuries||typeof I.injuries!=='object')I.injuries={};
  if(!I.depth||typeof I.depth!=='object')I.depth={};
  if(!I.records||typeof I.records!=='object')I.records={championships:{},mostWins:null,mostPoints:null};
  if(!I.rankings||typeof I.rankings!=='object')I.rankings={current:{},previous:{}};
  if(!I.finalized||typeof I.finalized!=='object')I.finalized={};
  if(!I.base||typeof I.base!=='object')I.base={};
  if(!I.staff||typeof I.staff!=='object')I.staff={};
  return I;
 }
 function trimList(list,max){while(list.length>max)list.pop();}
 function addNews(I,item){
  if(!item)return null;
  const year=Number(item.year)||1,week=Number(item.week)||0,category=String(item.category||'breaking');
  const headline=String(item.headline||'').trim();if(!headline)return null;
  const id=String(item.id||(year+':'+week+':'+category+':'+hash(headline)));
  if(I.news.some(x=>x.id===id))return null;
  if(item.tag&&I.news.some(x=>x.tag===item.tag))return null;
  const entry={id,year,week,category,headline,tag:item.tag||'',body:String(item.body||''),club:Number.isInteger(item.club)?item.club:null,player:item.player||null};
  I.news.unshift(entry);trimList(I.news,MAX_NEWS);return entry;
 }
 function addTx(I,item){
  if(!item)return null;
  const id=String(item.id||(item.year+':'+item.week+':'+item.type+':'+hash(item.text||'')));
  if(I.transactions.some(x=>x.id===id))return null;
  const entry={id,year:Number(item.year)||1,week:Number(item.week)||0,type:String(item.type||'move'),club:Number.isInteger(item.club)?item.club:null,text:String(item.text||''),player:item.player||null,to:Number.isInteger(item.to)?item.to:null};
  I.transactions.unshift(entry);trimList(I.transactions,MAX_TX);return entry;
 }
 function addDepthMove(I,item){
  if(!item)return null;
  const id=String(item.id||(item.year+':'+item.week+':'+item.club+':'+item.type+':'+item.outId+':'+item.inId));
  if(I.depthMoves.some(x=>x.id===id))return null;
  I.depthMoves.unshift(Object.assign({id},item));trimList(I.depthMoves,MAX_DEPTH_MOVES);return item;
 }
 function defaultStarters(s,club){
  const C=core(),roster=activeRoster(s.teams[club]);
  if(!C||typeof C.starters!=='function')return roster.slice().sort((a,b)=>b.ovr-a.ovr).slice(0,24);
  try{const list=C.starters(roster);if(Array.isArray(list)&&list.length)return list;}catch(_){}
  return roster.slice().sort((a,b)=>b.ovr-a.ovr).slice(0,24);
 }
 function avgRating(list,pos,fallback){
  const arr=(list||[]).filter(p=>!pos||p.pos===pos).map(p=>Number(p.ovr)).filter(Number.isFinite);
  if(!arr.length)return fallback==null?62:fallback;
  return arr.reduce((n,v)=>n+v,0)/arr.length;
 }
 function teamRecord(s,id){
  const C=core();try{const row=C?.table?.(s)?.[id];if(row)return {w:row.w||0,l:row.l||0,t:row.t||0,diff:row.diff||0,games:(row.w||0)+(row.l||0)+(row.t||0)};}catch(_){}
  let w=0,l=0,t=0,diff=0;
  for(const week of (s.weeks||[]).slice(0,18))for(const g of week||[]){if(g.h==null||g.a==null)continue;const home=g.home,away=g.away;if(id!==home&&id!==away)continue;const my=id===home?g.h:g.a,their=id===home?g.a:g.h;diff+=my-their;if(my>their)w++;else if(my<their)l++;else t++;}
  return {w,l,t,diff,games:w+l+t};
 }
 function evaluateTeam(s,id){
  const roster=activeRoster(s.teams[id]),starters=defaultStarters(s,id);
  const offAtk=(avgRating(starters,'QB')*1.4+avgRating(starters,'RB')*0.8+avgRating(starters,'WR')*1.2+avgRating(starters,'TE')*0.6+avgRating(starters,'OL')*1.0)/5;
  const defScore=(avgRating(starters,'DL')*1.1+avgRating(starters,'OLB')*0.8+avgRating(starters,'MLB')*0.7+avgRating(starters,'DB')*1.0+avgRating(starters,'S')*0.7)/4.3;
  const special=(avgRating(starters,'K',70)+avgRating(starters,'P',70))/2;
  const off=round1(offAtk),def=round1(defScore),st=round1(special),overall=round1(off*0.46+def*0.46+st*0.08);
  const ages=activeRoster(s.teams[id]).map(p=>Number(p.age)).filter(Number.isFinite),avgAge=ages.length?ages.reduce((n,v)=>n+v,0)/ages.length:25;
  const C=core();let payroll=0,cap=250;
  try{payroll=C?.payroll?C.payroll(activeRoster(s.teams[id])):activeRoster(s.teams[id]).reduce((n,p)=>n+(Number(p.salary)||0),0);}catch(_){payroll=activeRoster(s.teams[id]).reduce((n,p)=>n+(Number(p.salary)||0),0);}
  try{cap=C?.ceiling?Number(C.ceiling(s,id)):250;}catch(_){cap=250;}
  const r=teamRecord(s,id),winPct=r.games?(r.w+0.5*r.t)/r.games:0.5;
  const strength=clamp((overall-70)/24,0,1),score=winPct*0.55+strength*0.45;
  const tier=r.games<2?(overall>=84?'contender':overall>=79?'playoff':overall>=74?'retool':'rebuild'):(score>=0.62?'contender':score>=0.50?'playoff':score>=0.38?'retool':'rebuild');
  const pass=avgRating(starters,'QB')*0.45+avgRating(starters,'WR')*0.35+avgRating(starters,'TE')*0.2;
  const run=avgRating(starters,'RB')*0.45+avgRating(starters,'OL')*0.55;
  let identity='BALANCED PRO STYLE';
  if(avgAge<=25.2&&tier==='rebuild')identity='REBUILDING PIPELINE';
  else if(pass-run>3.5)identity='AIR RAID OFFENSE';
  else if(run-pass>3.5)identity='GROUND ATTACK';
  else if(def>=off+2.5)identity='DEFENSIVE FORTRESS';
  else if(overall>=84&&off>=82)identity='CHAMPIONSHIP POWER';
  else if(avgAge<=25)identity='YOUNG CORE';
  const expected=clamp(0.25+(overall-72)/45,0.15,0.82);
  const pressure=r.games<2?0:clamp((expected-winPct)*2.1+(r.games>=8?(0.45-winPct)*0.55:0),0,1);
  const hot=pressure>=0.62?'HOT':pressure>=0.38?'WARM':'SECURE';
  return {club:id,name:clubName(s,id),code:clubCode(s,id),off,def,st,overall,avgAge:round1(avgAge),payroll:round1(payroll),cap,room:round1(cap-payroll),record:r,winPct,tier,identity,expected,hot,pressure:round1(pressure)};
 }
 function evaluateAll(s){return Array.from({length:32},(_,id)=>evaluateTeam(s,id));}
 function computeRankings(s,I,evals,keepState){
  evals=evals||evaluateAll(s);
  const rows=evals.map(e=>{
   const g=e.record.games||0,diffPer=g?e.record.diff/g:0;
   const power=clamp(50+(e.winPct-0.5)*60+(e.overall-78)*1.25+clamp(diffPer,-18,18)*0.35,0,100);
   return {club:e.club,name:e.name,code:e.code,w:e.record.w,l:e.record.l,t:e.record.t,record:e.record.w+'-'+e.record.l+(e.record.t?'-'+e.record.t:''),diff:e.record.diff,power:round1(power),tier:e.tier,identity:e.identity,hot:e.hot,overall:e.overall};
  }).sort((a,b)=>b.power-a.power||b.diff-a.diff||b.w-a.w||a.club-b.club);
  const previous=I.rankings?.current||{};
  rows.forEach((row,index)=>{row.rank=index+1;const prev=Number(previous[row.club]);row.movement=Number.isFinite(prev)?prev-row.rank:0;});
  const current={};rows.forEach(r=>{current[r.club]=r.rank;});
  if(keepState!==false)I.rankings={previous,current};
  return rows;
 }
 function snapshotBase(s){
  const map={};s.teams.forEach((roster,club)=>activeRoster(roster).forEach(p=>{map[p.id]={ovr:Number(p.ovr)||0,age:Number(p.age)||0,pos:p.pos,club};}));return map;
 }
 function findPlayer(s,id){for(let c=0;c<s.teams.length;c++){const p=(s.teams[c]||[]).find(x=>x&&x.id===id);if(p)return {player:p,club:c};}return null;}
 function pickOwner(s,club,year,round){
  const list=Array.isArray(s.rbPickTrades)?s.rbPickTrades:[];
  const row=list.find(t=>t&&Number(t.year)===Number(year)&&Number(t.round)===Number(round)&&Number(t.club)===Number(club));
  return row&&Number.isInteger(Number(row.owner))?Number(row.owner):Number(club);
 }
 function marketSafe(s,p){
  const C=core();if(!p)return null;
  let out=p;try{if(C&&typeof C.freeAgent==='function')out=C.freeAgent(s,p);}catch(_){out=p;}
  if(!out)return null;
  const exists=(s.market||[]).some(q=>q&&(q.id===out.id||(q.name&&out.name&&q.name===out.name&&q.pos===out.pos)));
  if(!exists){s.market=s.market||[];s.market.push(out);}
  return out;
 }
 let FO=null;
 function initFrontOffice(){
  if(FO)return FO;
  try{
   const API=root.RBC27FrontOfficeCore;
   if(!API||typeof API.attach!=='function')return null;
   FO=API.attach({KEY,core,ensure,activeRoster,rngFor,clubName,addTx,addNews,findPlayer,pickOwner,teamRecord});
  }catch(e){root.console?.warn?.('[Front Office]',e);FO=null;}
  return FO;
 }
 initFrontOffice();
 function repairRosters(s,I){
  const C=core(),out={filled:0,trimmed:0,capCuts:0,duplicates:0};
  if(!C||!Array.isArray(s.teams))return out;
  const seen=new Map();
  for(let club=0;club<s.teams.length;club++){
   const roster=s.teams[club];if(!Array.isArray(roster))continue;
   const isUser=club===Number(s.user);
   // Remove duplicate player IDs; never change the human club unless a duplicate is on a CPU club.
   for(let i=roster.length-1;i>=0;i--){
    const p=roster[i];if(!p||p.id==null)continue;
    if(seen.has(p.id)){
     const owner=seen.get(p.id);
     if(!isUser){roster.splice(i,1);out.duplicates++;addTx(I,{year:s.year,week:s.week,type:'release',club,text:'ROSTER CLEANUP: Removed duplicate player record from '+clubName(s,club)+'.'});}
     else if(owner!==club){const other=s.teams[owner];if(Array.isArray(other)){const j=other.findIndex(q=>q&&q.id===p.id);if(j>=0){other.splice(j,1);out.duplicates++;}}}
     continue;
    }
    seen.set(p.id,club);
   }
   if(isUser)continue; // CPU management only
   function trimExcess(){
    let active=activeRoster(roster);
    while(active.length>30){
     const starters=defaultStarters(s,club),starterIds=new Set(starters.map(p=>p.id));
     const reserves=active.filter(p=>!starterIds.has(p.id)).sort((a,b)=>(Number(a.ovr)-Number(a.age)*0.35-(Number(a.salary)||0)*0.6)-(Number(b.ovr)-Number(b.age)*0.35-(Number(b.salary)||0)*0.6));
     let cut=reserves.find(p=>{const rem=active.filter(q=>q!==p);return (typeof C.needs==='function'?C.needs(rem).length:0)===0;})||reserves[0];
     if(!cut)break;
     const idx=roster.indexOf(cut);if(idx<0)break;
     if(FO)FO.placeOnWaivers(s,club,cut,'ROSTER LIMIT');else{roster.splice(idx,1);marketSafe(s,cut);addTx(I,{year:s.year,week:s.week,type:'release',club,player:cut.id,text:'ROSTER LIMIT: '+clubName(s,club)+' released '+cut.name+' ('+cut.pos+', '+cut.ovr+' OVR) to stay at 30 active players.'});}
     out.trimmed++;
     active=activeRoster(roster);
    }
   }
   // Trim first so an overcrowded team cannot block a needed position.
   trimExcess();
   // Fill missing starting positions during the season only. In renew/draft the native
   // expiring contracts and draft settle the roster; passing the full roster to native
   // C.fill() would not see holes because expired players still occupy slots.
   let active=activeRoster(roster);
   const needsBefore=(typeof C.needs==='function'?C.needs(active):[]);
   if(String(s.phase)==='season'&&needsBefore.length&&typeof C.fill==='function'){
    let payroll=0,cap=250;try{payroll=C.payroll?C.payroll(active):active.reduce((n,p)=>n+(Number(p.salary)||0),0);cap=C.ceiling?Number(C.ceiling(s,club)):250;}catch(_){}
    if(payroll+needsBefore.length<=cap){
     const work=active.slice(),before=work.length;
     try{C.fill(s,work);}catch(_){}
     let added=work.slice(before).filter(p=>p&&!p.retired);
     for(const p of added)roster.push(p);
     if(added.length){
      try{const afterPay=C.payroll?C.payroll(activeRoster(roster)):0;if(afterPay>cap+0.001){for(const p of added){const j=roster.indexOf(p);if(j>=0)roster.splice(j,1);}added=[];}}catch(_){}
     }
     if(added.length){out.filled+=added.length;addTx(I,{year:s.year,week:s.week,type:'sign',club,text:'ROSTER FILL: '+clubName(s,club)+' signed '+added.length+' replacement player'+(added.length===1?'':'s')+' for missing positions ('+added.map(p=>p.pos).join(', ')+').'});}
    }
   }
   // Filling can push a club over 30; trim back to the limit while keeping every required position.
   trimExcess();
   // Salary cap guard: cut reserves first, then swap an expensive starter for a minimum-cost
   // replacement when a legal 24-man active roster is still over the cap.
   let cap=null;try{cap=C.ceiling?Number(C.ceiling(s,club)):null;}catch(_){}
   if(String(s.phase)==='season'&&cap!=null&&typeof C.payroll==='function'){
    active=activeRoster(roster);let guard=0;
    while(C.payroll(active)>cap+0.001&&guard++<40){
     if(active.length>24){
      const starters=defaultStarters(s,club),starterIds=new Set(starters.map(p=>p.id));
      const reserves=active.filter(p=>!starterIds.has(p.id)).sort((a,b)=>(Number(b.salary)||0)-(Number(a.salary)||0)||(Number(a.ovr)||0)-(Number(b.ovr)||0));
      let cut=reserves.find(p=>{const rem=active.filter(q=>q!==p);return (typeof C.needs==='function'?C.needs(rem).length:0)===0;});
      if(cut){const idx=roster.indexOf(cut);if(idx>=0){if(FO)FO.placeOnWaivers(s,club,cut,'CAP MOVE');else{roster.splice(idx,1);marketSafe(s,cut);addTx(I,{year:s.year,week:s.week,type:'release',club,player:cut.id,text:'CAP MOVE: '+clubName(s,club)+' released reserve '+cut.name+' ($'+cut.salary+'M) to get under the cap.'});}out.capCuts++;active=activeRoster(roster);continue;}}
     }
     if(typeof C.fill!=='function')break;
     const target=active.slice().sort((a,b)=>(Number(b.salary)||0)-(Number(a.salary)||0)||(Number(a.ovr)||0)-(Number(b.ovr)||0))[0];
     if(!target||Number(target.salary)<=1)break;
     const beforePay=C.payroll(active),idx=roster.indexOf(target);if(idx<0)break;
     if(FO)FO.placeOnWaivers(s,club,target,'CAP SWAP');else{roster.splice(idx,1);marketSafe(s,target);}
     const base=activeRoster(roster),work=base.slice();
     try{C.fill(s,work);}catch(_){}
     const added=work.slice(base.length).filter(p=>p&&!p.retired);
     function restoreTarget(){
      if(FO){I.waiverWire=(I.waiverWire||[]).filter(w=>!(w&&w.player&&w.player.id===target.id&&Number(w.fromClub)===Number(club)));roster.splice(idx,0,target);delete I.depth[club];}
      else{roster.splice(idx,0,target);const mi=(s.market||[]).findIndex(q=>q&&q.id===target.id);if(mi>=0)s.market.splice(mi,1);}
     }
     if(!added.length){restoreTarget();break;}
     for(const p of added)roster.push(p);
     if(C.payroll(activeRoster(roster))>=beforePay-0.001){
      for(const p of added){const j=roster.indexOf(p);if(j>=0)roster.splice(j,1);}
      restoreTarget();break;
     }
     out.capCuts++;
     addTx(I,{year:s.year,week:s.week,type:'release',club,player:target.id,text:'CAP SWAP: '+clubName(s,club)+' replaced '+target.name+' ($'+(target.salary||0)+'M) with a minimum-salary '+target.pos+' to get under the cap.'});
     active=activeRoster(roster);
    }
   }
  }
  if(out.filled||out.trimmed||out.capCuts||out.duplicates)I.lastRepair={year:s.year,week:s.week,...out};
  return out;
 }
 function lastGameFor(s,club){
  const weeks=s.weeks||[];if(!weeks.length)return null;
  const phase=String(s.phase||'');
  let idx=phase==='season'?Math.max(0,Number(s.week)-2):weeks.length-1;
  if(idx>=weeks.length)idx=weeks.length-1;
  for(let i=idx;i>=0;i--){const g=(weeks[i]||[]).find(x=>x&&(x.home===club||x.away===club)&&x.h!=null&&x.a!=null);if(g)return g;}
  return null;
 }
 function planCpuDepth(s,club,I,evals){
  if(club===Number(s.user))return null;
  const C=core(),roster=activeRoster(s.teams[club]);if(!roster.length)return null;
  const base=defaultStarters(s,club);if(!Array.isArray(base)||base.length!==24)return null;
  const inj=I.injuries[club]||{},ev=evals[club],lineup=base.slice(),moves=[];
  const activeIn=(list)=>new Set(list.map(p=>p.id));
  function replaceSlot(index,reason){
   const starter=lineup[index];if(!starter)return null;
   const used=activeIn(lineup);
   const candidates=roster.filter(q=>q.pos===starter.pos&&!used.has(q.id)&&(!inj[q.id]||inj[q.id].weeks<=0));
   if(!candidates.length)return null;
   candidates.sort((a,b)=>(Number(b.ovr)||0)-(Number(a.ovr)||0)||(ev.tier==='rebuild'?(Number(a.age)||99)-(Number(b.age)||99):0));
   const replacement=candidates[0];
   if(!replacement||replacement.id===starter.id)return null;
   if(reason==='performance'&&Number(replacement.ovr)<Number(starter.ovr)-6)return null;
   if(reason==='youth'&&((Number(replacement.age)||99)>25||Number(replacement.ovr)<Number(starter.ovr)-5||Number(starter.age)<27))return null;
   lineup[index]=replacement;
   moves.push({type:reason,pos:starter.pos,outId:starter.id,outName:starter.name,inId:replacement.id,inName:replacement.name});
   return replacement;
  }
  // 1) Injured starters are replaced first.
  for(let i=0;i<lineup.length;i++){const p=lineup[i];if(inj[p.id]&&inj[p.id].weeks>0){const r=replaceSlot(i,'injury');if(r)addDepthMove(I,{year:s.year,week:s.week,club,type:'injury',pos:p.pos,outId:p.id,outName:p.name,inId:r.id,inName:r.name});}}
  // 2) Poor performance: one cold starter on each side can lose the job when a reserve is close.
  const last=lastGameFor(s,club);
  if(last&&String(s.phase)==='season'){
   const home=last.home===club,my=home?last.h:last.a,their=home?last.a:last.h;
   const lostBy=their-my;
   const groupsToCheck=[];
   if(my<=10||lostBy>=10)groupsToCheck.push({positions:['QB','RB','WR','TE'],label:'offense'});
   if(their>=28&&lostBy>=0)groupsToCheck.push({positions:['DL','OLB','MLB','DB','S'],label:'defense'});
   for(const group of groupsToCheck){
    let worstIdx=-1,worst=null,replacement=null;
    for(let i=0;i<lineup.length;i++){const p=lineup[i];if(!group.positions.includes(p.pos))continue;if(inj[p.id]&&inj[p.id].weeks>0)continue;if(Number(p.ovr)>84)continue;
     const used=activeIn(lineup);const backup=roster.filter(q=>q.pos===p.pos&&!used.has(q.id)&&(!inj[q.id]||inj[q.id].weeks<=0)&&Number(q.ovr)>=Number(p.ovr)-5).sort((a,b)=>(Number(b.ovr)||0)-(Number(a.ovr)||0))[0];
     if(backup&&(!worst||Number(p.ovr)<Number(worst.ovr))){worst=p;worstIdx=i;replacement=backup;}
    }
    if(worst&&replacement){lineup[worstIdx]=replacement;const mv={type:'performance',pos:worst.pos,outId:worst.id,outName:worst.name,inId:replacement.id,inName:replacement.name};moves.push(mv);addDepthMove(I,{year:s.year,week:s.week,club,...mv});}
   }
  }
  // 3) Rebuilding teams give a young reserve a trial over an older veteran.
  if(ev&&(ev.tier==='rebuild'||ev.tier==='retool')&&String(s.phase)==='season'){
   const order=ev.identity==='GROUND ATTACK'?['RB','OL','TE','QB','WR']:ev.identity==='DEFENSIVE FORTRESS'?['DL','OLB','MLB','DB','S','QB','WR','RB']:['QB','WR','TE','RB','OL','DL','OLB','DB','S'];
   let done=false;
   for(const pos of order){
    if(done)break;
    for(let i=0;i<lineup.length;i++){
     const starter=lineup[i];if(starter.pos!==pos||(inj[starter.id]&&inj[starter.id].weeks>0))continue;
     if(Number(starter.age)<27)continue;
     const used=activeIn(lineup);
     const backup=roster.filter(q=>q.pos===pos&&!used.has(q.id)&&(!inj[q.id]||inj[q.id].weeks<=0)&&Number(q.age)<=25&&Number(q.ovr)>=Number(starter.ovr)-5).sort((a,b)=>(Number(a.age)||99)-(Number(b.age)||99)||(Number(b.ovr)||0)-(Number(a.ovr)||0))[0];
     if(backup){lineup[i]=backup;const mv={type:'youth',pos,outId:starter.id,outName:starter.name,inId:backup.id,inName:backup.name};moves.push(mv);addDepthMove(I,{year:s.year,week:s.week,club,...mv});done=true;break;}
    }
   }
  }
  I.depth[club]=lineup.map(p=>p.id);
  return {lineup,moves};
 }
 function lineupFor(s,club){
  if(!validState(s)||club===Number(s.user))return null;
  const I=s[KEY];if(!I||Number(I.seasonYear)!==Number(s.year)||!Array.isArray(I.depth?.[club]))return null;
  const ids=I.depth[club];if(ids.length!==24)return null;
  const roster=activeRoster(s.teams[club]),byId=new Map(roster.map(p=>[p.id,p])),inj=I.injuries?.[club]||{};
  const lineup=ids.map(id=>byId.get(id));
  if(lineup.some(p=>!p))return null;
  if(lineup.some(p=>inj[p.id]&&inj[p.id].weeks>0))return null;
  const counts={};lineup.forEach(p=>counts[p.pos]=(counts[p.pos]||0)+1);
  const need={};SLOTS.forEach(pos=>need[pos]=(need[pos]||0)+1);
  for(const pos of Object.keys(need))if((counts[pos]||0)!==need[pos])return null;
  return lineup;
 }
 function updateInjuries(s,I,evals){
  const key=Number(s.year)+':'+Number(s.week);
  if(I.injuryWeek===key)return 0;
  I.injuryWeek=key;
  // Heal/expire old injuries.
  for(const club of Object.keys(I.injuries)){
   const map=I.injuries[club]||{};
   for(const id of Object.keys(map)){const entry=map[id];if(!entry)continue;entry.weeks=(Number(entry.weeks)||0)-1;if(entry.weeks<=0)delete map[id];}
   if(!Object.keys(map).length)delete I.injuries[club];
  }
  if(String(s.phase)!=='season'||Number(s.week)<2||Number(s.week)>18)return 0;
  let added=0;
  for(let club=0;club<32&&added<2;club++){
   if(club===Number(s.user))continue;
   const rng=rngFor(s,'injury:'+s.year+':'+s.week+':'+club);
   if(rng()>=0.04)continue;
   const starters=defaultStarters(s,club),inj=I.injuries[club]||{};
   const pool=starters.filter(p=>!['K','P'].includes(p.pos)&&(!inj[p.id]||inj[p.id].weeks<=0));
   if(!pool.length)continue;
   const player=pool[Math.floor(rng()*pool.length)];
   const weeks=1+Math.floor(rng()*2);
   I.injuries[club]=inj;inj[player.id]={weeks,pos:player.pos,name:player.name};
   added++;
   addNews(I,{year:s.year,week:s.week,category:'injuries',tag:'injury:'+s.year+':'+s.week+':'+club,club,player:player.id,
    headline:'INJURY: '+player.name+' ('+player.pos+'), '+clubName(s,club)+' out '+weeks+' week'+(weeks>1?'s':''),
    body:'The training staff lists '+player.name+' as unavailable. The depth chart moves to the next reserve at '+player.pos+'.'});
  }
  return added;
 }
 function tradeCandidates(s,evals,buyerClubs,sellerClubs){
  const out=[];
  for(const buyer of buyerClubs){
   if(buyer===Number(s.user))continue;
   const bEval=evals[buyer],bRoster=activeRoster(s.teams[buyer]);
   if(bRoster.length>=30||bEval.room<2)continue;
   const bStarters=defaultStarters(s,buyer);
   for(const seller of sellerClubs){
    if(seller===buyer||seller===Number(s.user))continue;
    const sEval=evals[seller],sRoster=activeRoster(s.teams[seller]),sStarters=defaultStarters(s,seller),sStarterIds=new Set(sStarters.map(p=>p.id));
    if(sRoster.length<=24)continue; // never leave the seller below a legal 24-man active roster
    if(!['rebuild','retool'].includes(sEval.tier)&&sEval.winPct>0.42)continue;
    const preferred={'AIR RAID OFFENSE':['QB','WR','TE'],'GROUND ATTACK':['RB','OL','TE'],'DEFENSIVE FORTRESS':['DL','OLB','MLB','DB','S'],'REBUILDING PIPELINE':['QB','OL','DL','DB'],'YOUNG CORE':['QB','WR','OL','DL'],'CHAMPIONSHIP POWER':['QB','WR','OL','DL','DB']}[bEval.identity]||[];
    const posOrder=Array.from(new Set(preferred.concat(['QB','RB','WR','TE','OL','DL','OLB','MLB','DB','S','K'])));
    for(const pos of posOrder){
     const need=bStarters.find(p=>p.pos===pos&&Number(p.ovr)<81);
     if(!need)continue;
     const vets=sRoster.filter(p=>p.pos===pos&&sStarterIds.has(p.id)&&Number(p.age)>=28&&Number(p.ovr)>=78&&Number(p.ovr)>=Number(need.ovr)+2).sort((a,b)=>Number(b.ovr)-Number(a.ovr));
     for(const vet of vets){
      const under=sRoster.filter(p=>p.pos===pos&&p.id!==vet.id&&Number(p.age)<=27&&Number(p.ovr)>=Number(vet.ovr)-8).sort((a,b)=>Number(b.ovr)-Number(a.ovr));
      if(!under.length)continue;
      if(bEval.payroll+Number(vet.salary||0)>bEval.cap)continue;
      const round=Number(vet.ovr)>=86?2:Number(vet.ovr)>=82?3:4;
      const year=Number(s.year)+(Number(vet.ovr)>=88?2:1); // elite veterans can return a two-years-out pick
      if(pickOwner(s,buyer,year,round)!==buyer)continue;
      out.push({buyer,seller,vet,under:under[0],pos,round,year,valueGap:Number(vet.ovr)-Number(need.ovr)});
     }
    }
   }
  }
  return out.sort((a,b)=>b.valueGap-a.valueGap||a.buyer-b.buyer||a.seller-b.seller);
 }
 function executeCpuTrade(s,I,trade){
  if(!trade||!trade.vet||!Number.isInteger(trade.buyer)||!Number.isInteger(trade.seller)||trade.buyer===trade.seller)return null;
  if(trade.buyer<0||trade.buyer>31||trade.seller<0||trade.seller>31||trade.buyer===Number(s.user)||trade.seller===Number(s.user))return null;
  const pickYear=Number(trade.year),pickRound=Number(trade.round);
  if(!Number.isInteger(pickYear)||pickYear<=Number(s.year)||!Number.isInteger(pickRound)||pickRound<1||pickRound>7)return null;
  const bRoster=s.teams[trade.buyer],sRoster=s.teams[trade.seller];if(!Array.isArray(bRoster)||!Array.isArray(sRoster)||!trade.vet)return null;
  const idx=sRoster.indexOf(trade.vet);if(idx<0)return null;
  if(activeRoster(bRoster).length>=30||activeRoster(sRoster).length<=24)return null;
  sRoster.splice(idx,1);bRoster.push(trade.vet);
  s.rbPickTrades=Array.isArray(s.rbPickTrades)?s.rbPickTrades:[];
  const pick={year:pickYear,round:pickRound,club:trade.buyer,owner:trade.seller};
  const old=s.rbPickTrades.findIndex(t=>t&&Number(t.year)===pick.year&&Number(t.round)===pick.round&&Number(t.club)===pick.club);
  if(old>=0)s.rbPickTrades[old]=Object.assign({},s.rbPickTrades[old],pick);else s.rbPickTrades.push(pick);
  delete I.depth[trade.buyer];delete I.depth[trade.seller];
  const entry={year:Number(s.year)||1,week:Number(s.week)||1,buyer:trade.buyer,seller:trade.seller,player:{id:trade.vet.id,name:trade.vet.name,pos:trade.vet.pos,age:trade.vet.age,ovr:trade.vet.ovr,salary:trade.vet.salary},pick,grade:'pick-for-veteran'};
  I.trades.push(entry);while(I.trades.length>MAX_TRADES)I.trades.shift();
  const text='TRADE: '+clubName(s,trade.buyer)+' acquired '+trade.vet.name+' ('+trade.vet.pos+', '+trade.vet.ovr+' OVR) from '+clubName(s,trade.seller)+' for a '+pickYear+' Round '+pickRound+' pick.';
  addTx(I,{year:s.year,week:s.week,type:'trade',club:trade.buyer,to:trade.seller,player:trade.vet.id,text,id:'trade:'+s.year+':'+s.week+':'+trade.buyer});
  addNews(I,{year:s.year,week:s.week,category:'trades',tag:'trade:'+s.year+':'+s.week+':'+trade.buyer,club:trade.buyer,player:trade.vet.id,
   headline:'TRADE: '+clubName(s,trade.buyer)+' buys '+trade.vet.name+' from '+clubName(s,trade.seller),
   body:clubName(s,trade.buyer)+' needed help at '+trade.vet.pos+' and sent a '+pickYear+' Round '+pickRound+' pick to '+clubName(s,trade.seller)+'. '+clubName(s,trade.seller)+' cleared salary and playing time for '+((trade.under&&trade.under.name)||'a young reserve')+' at '+trade.vet.pos+'.'});
  return entry;
 }
 function maybeCpuTrade(s,I,evals){
  if(String(s.phase)!=='season'||Number(s.week)<5||Number(s.week)>10)return null;
  const key=Number(s.year)+':'+Number(s.week);
  if(I.tradeWeek===key)return null;
  I.tradeWeek=key;
  const rng=rngFor(s,'trade:'+key);
  if(rng()>=0.42)return null;
  const buyers=evals.filter(e=>e.club!==Number(s.user)&&(e.tier==='contender'||e.tier==='playoff'||e.winPct>=0.55||(e.hot==='HOT'&&e.tier!=='rebuild'&&e.record.games>=4))).map(e=>e.club);
  const sellers=evals.filter(e=>e.club!==Number(s.user)&&(e.tier==='rebuild'||e.tier==='retool'||e.winPct<=0.42)).map(e=>e.club);
  const candidates=tradeCandidates(s,evals,buyers,sellers);
  if(!candidates.length)return null;
  const choice=candidates[Math.floor(rng()*Math.min(candidates.length,4))];
  return executeCpuTrade(s,I,choice);
 }
 function tradeRumor(s,I,evals){
  if(String(s.phase)!=='season'||Number(s.week)<5||Number(s.week)>10)return false;
  const key=Number(s.year)+':'+Number(s.week);
  if(I.rumorWeek===key)return false;
  I.rumorWeek=key;
  if(I.news.some(x=>x.year===Number(s.year)&&x.week===Number(s.week)&&x.category==='trades'))return false;
  const rng=rngFor(s,'rumor:'+key);
  if(rng()>=0.55)return false;
  const sellers=evals.filter(e=>e.club!==Number(s.user)&&(e.tier==='rebuild'||e.tier==='retool')).map(e=>e.club);
  if(!sellers.length)return false;
  const seller=sellers[Math.floor(rng()*sellers.length)],roster=activeRoster(s.teams[seller]);
  const vets=roster.filter(p=>Number(p.age)>=28&&Number(p.ovr)>=78&&Number(p.years)<=1).sort((a,b)=>Number(b.salary||0)-Number(a.salary||0)||Number(b.ovr)-Number(a.ovr));
  const target=vets[0]||roster.filter(p=>Number(p.age)>=28).sort((a,b)=>Number(b.ovr)-Number(a.ovr))[0];
  if(!target)return false;
  const rumor={year:Number(s.year),week:Number(s.week),club:seller,playerId:target.id,player:target.name,pos:target.pos,reason:Number(target.years)<=1?'expiring contract':'veteran salary'};
  const head='TRADE RUMOR: '+clubName(s,seller)+' listening on '+target.name;
  const body=clubName(s,seller)+' is '+evals[seller].tier+' and rivals expect them to shop '+target.name+' ('+target.pos+', '+target.age+', '+target.ovr+' OVR). Reason: '+rumor.reason+'.';
  addNews(I,{year:s.year,week:s.week,category:'trades',tag:'rumor:'+key+':'+seller,club:seller,player:target.id,headline:head,body});
  return true;
 }
 function generateTeamStorylines(s,I,evals,rankings){
  const year=Number(s.year)||1,week=Number(s.week)||1,phase=String(s.phase||'');
  if(phase!=='season'||week<2)return;
  const key=year+':'+week;
  // Rankings headline when the top team changes or opens the season at No. 1.
  const top=rankings[0],prevTop=Object.keys(I.rankings.previous||{}).find(c=>Number(I.rankings.previous[c])===1);
  if(top&&Number(prevTop)!==top.club){
   addNews(I,{year,week,category:'rankings',tag:'top:'+year+':'+week,club:top.club,
    headline:'POWER RANKINGS: '+top.name+' take No. 1',
    body:top.name+' ('+top.record+') lead the weekly power rankings with a '+top.power+' rating. Identity: '+top.identity+'.'});
  }else if(top&&week===2){
   addNews(I,{year,week,category:'rankings',tag:'rankopen:'+year,club:top.club,
    headline:'POWER RANKINGS: '+top.name+' open at No. 1',
    body:'The first weekly board ranks '+top.name+' first at '+top.power+'. '+top.identity+' is the identity early in the season.'});
  }
  if(I.storyWeek===key)return;
  I.storyWeek=key;
  // Cinderella: a low-rated team with a strong start, once per season.
  if(week>=4){
   const cinderella=evals.slice().sort((a,b)=>a.overall-b.overall).find(e=>e.record.games>=4&&e.winPct>=0.66&&e.overall<=80);
   if(cinderella)addNews(I,{year,week,category:'rankings',tag:'cinderella:'+year,club:cinderella.club,
    headline:'CINDERELLA: '+cinderella.name+' own a '+cinderella.record.w+'-'+cinderella.record.l+' start',
    body:cinderella.name+' began the year at '+cinderella.overall+' overall and now rank No. '+rankings.find(r=>r.club===cinderella.club).rank+' in the power rankings. '+cinderella.identity+'.'});
  }
  // Breakout players: big growth from the start-of-season snapshot or a rookie making an immediate impact.
  let breakout=null;
  for(const e of evals){for(const p of activeRoster(s.teams[e.club])){
   const base=I.base?.[p.id];let gain=base?Number(p.ovr)-Number(base.ovr):0,why='';
   if(base)why='growth since opening day';else{const pick=(s.picks||[]).find(x=>Array.isArray(x)&&Number(x[2])===p.id);if(pick&&Number(pick[0])<64&&Number(p.ovr)>=78){gain=Number(p.ovr)-70;why='rookie impact as pick '+(Number(pick[0])+1);}}
   if(gain>=3&&(!breakout||gain>breakout.gain))breakout={club:e.club,player:p,gain,why};
  }}
  if(breakout){
   const b=breakout;
   addNews(I,{year,week,category:'awards',tag:'breakout:'+year+':'+b.player.id,club:b.club,player:b.player.id,
    headline:'BREAKOUT: '+b.player.name+' ('+b.player.pos+'), '+clubName(s,b.club),
    body:b.player.name+' is now '+b.player.ovr+' OVR at age '+b.player.age+' ('+b.why+'). '+clubName(s,b.club)+' are '+teamRecord(s,b.club).w+'-'+teamRecord(s,b.club).l+'. Check the power ranking and depth chart.'});
  }
  // Disappointing prospects: a highly drafted rookie who is not producing, or a clear rating drop.
  let bust=null;
  for(const e of evals){for(const p of activeRoster(s.teams[e.club])){
   const base=I.base?.[p.id];const pick=(s.picks||[]).find(x=>Array.isArray(x)&&Number(x[2])===p.id);
   let drop=base?Number(base.ovr)-Number(p.ovr):0,why='';
   if(!base&&pick&&Number(pick[0])<16&&week>=6){const starter=defaultStarters(s,e.club).some(q=>q.id===p.id);if(!starter&&Number(p.ovr)<=72){drop=Number(p.ovr)-68;why='top-16 pick not starting';}}
   if(!base&&Number(drop)<1)continue;
   if(drop>=(base?3:1)&&(!bust||drop>bust.drop))bust={club:e.club,player:p,drop,why:why||'rating drop since opening day'};
  }}
  if(bust){
   const b=bust;
   addNews(I,{year,week,category:'breaking',tag:'bust:'+year+':'+b.player.id,club:b.club,player:b.player.id,
    headline:'SLOW START: '+b.player.name+' ('+b.player.pos+'), '+clubName(s,b.club),
    body:b.player.name+' is '+b.player.ovr+' OVR ('+b.why+'). The coaching staff may adjust the depth chart.'});
  }
  // Coaching hot seat news when a new coach reaches HOT status.
  for(const e of evals){
   if(e.hot!=='HOT'||e.record.games<4)continue;
   const coachName=coachFor(s,e.club);
   addNews(I,{year,week,category:'coaching',tag:'hot:'+year+':'+e.club,club:e.club,
    headline:'HOT SEAT: '+coachName+', '+e.name,
    body:e.name+' are '+e.record.w+'-'+e.record.l+' against an expected win rate of '+Math.round(e.expected*100)+'%. '+coachName+' needs results to cool the seat.'});
  }
  // Weekly MVP watch from real roster/stats when available.
  if(week>=6){
   const bucket=Math.floor(week/4);
   let best=null;
   for(const e of evals){if(rankings.find(r=>r.club===e.club).rank>12)continue;
    for(const p of activeRoster(s.teams[e.club])){
     if(!['QB','RB','WR','TE'].includes(p.pos))continue;
     const stats=p.seasonStats||{};const value=(Number(stats.passYds)||0)*0.04+(Number(stats.passTd)||0)*4+(Number(stats.rushYds)||0)*0.08+(Number(stats.rushTd)||0)*5+(Number(stats.recYds)||0)*0.08+(Number(stats.recTd)||0)*5+Number(p.ovr)*0.2;
     if(!best||value>best.value)best={club:e.club,player:p,value};
    }}
   if(best)addNews(I,{year,week:week,category:'awards',tag:'mvp:'+year+':'+bucket,club:best.club,player:best.player.id,
    headline:'MVP WATCH: '+best.player.name+' ('+best.player.pos+'), '+clubName(s,best.club),
    body:best.player.name+' is the top name on the weekly MVP board. '+clubName(s,best.club)+' are '+rankings.find(r=>r.club===best.club).record+' and rank No. '+rankings.find(r=>r.club===best.club).rank+'.'});
  }
  // Top climb and top fall once per week.
  if(week>=4){
   const moves=rankings.filter(r=>Math.abs(r.movement)>=4).sort((a,b)=>Math.abs(b.movement)-Math.abs(a.movement));
   if(moves.length){const m=moves[0];addNews(I,{year,week,category:'rankings',tag:'move:'+key,club:m.club,
    headline:'POWER RANKINGS: '+m.name+(m.movement>0?' jump '+m.movement:' slide '+(-m.movement))+' to No. '+m.rank,
    body:m.name+' are '+m.record+' and now rate '+m.power+'. '+m.identity+'.'});}
  }
 }
 function coachFor(s,club){
  try{const list=s.rbCoaches?.[club];if(list){const c=Array.isArray(list)?list[0]:list;return String(c.n||c.name||c.coach||'Head coach');}}catch(_){}
  return 'Head coach';
 }
 function staffNames(s,club){
  const out={headCoach:coachFor(s,club),oc:'',dc:''};
  try{const row=s.rbStaff?.[club];if(row){if(row.OC)out.oc=String(row.OC.n||'');if(row.DC)out.dc=String(row.DC.n||'');}}catch(_){}
  return out;
 }
 function trackStaff(s,I){
  const next={};let changed=false;
  for(let c=0;c<32;c++){
   const cur=staffNames(s,c);next[c]=cur;const prev=I.staff[c];
   if(prev){
    if(prev.headCoach!==cur.headCoach&&cur.headCoach){
     changed=true;
     addNews(I,{year:s.year,week:s.week,category:'coaching',tag:'staff:'+s.year+':'+c+':HC:'+cur.headCoach,club:c,headline:'COACHING CHANGE: '+clubName(s,c)+' name '+cur.headCoach+' head coach',body:clubName(s,c)+' made a head coaching change'+(prev.headCoach?' from '+prev.headCoach:'')+' to '+cur.headCoach+'.'});
    }
    for(const [key,role] of [['oc','OC'],['dc','DC']]){
     const before=prev[key]||'',after=cur[key]||'';
     if(before===after)continue;
     changed=true;
     if(after)addNews(I,{year:s.year,week:s.week,category:'coaching',tag:'staff:'+s.year+':'+c+':'+role+':'+after,club:c,headline:'STAFF MOVE: '+clubName(s,c)+' hire '+after+' as '+role,body:clubName(s,c)+' filled the '+role+' job with '+after+(before?' after '+before:'')+'.'});
     else addNews(I,{year:s.year,week:s.week,category:'coaching',tag:'staff:'+s.year+':'+c+':'+role+':open:'+before,club:c,headline:'STAFF OPENING: '+clubName(s,c)+' '+role+' job is open',body:clubName(s,c)+' no longer list '+before+' as '+role+'. The job is open until the next hire.'});
    }
   }
  }
  I.staff=next;return changed;
 }
 function manageCpuTags(s,I,evals){
  return FO?FO.manageCpuTags(s):0;
 }
 function updateRecordsAndFinalize(s,I,evals){
  const year=Number(s.year)||1;
  if(I.finalized[year])return false;
  if(!(String(s.phase)==='renew'||String(s.phase)==='draft'))return false;
  I.finalized[year]=true;
  const C=core(),table=C?.table?C.table(s):[];
  const hist=Array.isArray(s.history)?s.history:[];
  const last=hist.find(h=>Number(h.year)===year)||hist[hist.length-1];
  const champion=last?(Number.isInteger(last.champ)?last.champ:null):null;
  let bestClub=0,bestW=-1;
  for(let id=0;id<32;id++){const r=table[id]||{w:0,l:0,t:0};if((r.w||0)>bestW){bestW=r.w||0;bestClub=id;}}
  // points record from regular-season games
  const points=Array(32).fill(0);
  for(const week of (s.weeks||[]).slice(0,18))for(const g of week||[]){if(g.h==null||g.a==null)continue;points[g.home]+=g.h;points[g.away]+=g.a;}
  let topPoints=0,topPointsClub=0;for(let id=0;id<32;id++)if(points[id]>topPoints){topPoints=points[id];topPointsClub=id;}
  const rec=I.records;
  if(!rec.championships||typeof rec.championships!=='object')rec.championships={};
  if(champion!=null){
   const prev=Number(rec.championships[champion])||0;rec.championships[champion]=prev+1;
   addNews(I,{year,week:Number(s.week)||0,category:'championship',tag:'champ:'+year,club:champion,headline:'CHAMPIONS: '+clubName(s,champion)+' win the title',body:clubName(s,champion)+' are champions of season '+year+'. This is title number '+rec.championships[champion]+' for the franchise.'});
   if(prev>=1){addNews(I,{year,week:Number(s.week)||0,category:'rivalry',tag:'dynasty:'+year,club:champion,headline:'DYNASTY WATCH: '+clubName(s,champion)+' back on top',body:clubName(s,champion)+' now own '+rec.championships[champion]+' championships in this league. Rivals across the league are chasing them.'});}
  }
  if(!rec.mostWins||bestW>rec.mostWins.value){const prev=rec.mostWins;rec.mostWins={value:bestW,club:bestClub,year};if(prev)addNews(I,{year,week:Number(s.week)||0,category:'rankings',tag:'record:wins:'+year,club:bestClub,headline:'RECORD: '+clubName(s,bestClub)+' set a new single-season win mark',body:clubName(s,bestClub)+' finished with '+bestW+' wins, passing the old mark of '+prev.value+'.'});}
  if(!rec.mostPoints||topPoints>rec.mostPoints.value){const prev=rec.mostPoints;rec.mostPoints={value:topPoints,club:topPointsClub,year};if(prev)addNews(I,{year,week:Number(s.week)||0,category:'rankings',tag:'record:points:'+year,club:topPointsClub,headline:'RECORD: '+clubName(s,topPointsClub)+' break the single-season scoring mark',body:clubName(s,topPointsClub)+' scored '+topPoints+' regular-season points, passing '+prev.value+'.'});}
  // Hall of Fame induction from players who retired this season.
  const already=new Set(I.hof.map(x=>x.playerId));
  const candidates=[];
  for(let club=0;club<32;club++)for(const p of s.teams[club]||[]){
   if(!p||!p.retired||already.has(p.id))continue;
   const ovr=Number(p.ovr)||0,age=Number(p.age)||0;
   const legacy=ovr+Math.max(0,age-30)*4;
   if(ovr>=72&&legacy>=82)candidates.push({club,player:p,legacy});
  }
  candidates.sort((a,b)=>b.legacy-a.legacy||Number(b.player.ovr)-Number(a.player.ovr));
  let inducted=0;
  for(const c of candidates.slice(0,4)){
   const p=c.player;
   I.hof.unshift({playerId:p.id,name:String(p.name||'Player'),pos:p.pos||'',club:c.club,team:clubName(s,c.club),age:Number(p.age)||0,ovr:Number(p.ovr)||0,year,legacy:round1(c.legacy)});
   already.add(p.id);inducted++;
   addNews(I,{year,week:Number(s.week)||0,category:'awards',tag:'hof:'+year+':'+p.id,club:c.club,player:p.id,headline:'HALL OF FAME: '+String(p.name||'Player')+' ('+p.pos+')',body:String(p.name||'Player')+' retires at age '+Number(p.age)+' with '+p.ovr+' OVR and '+clubName(s,c.club)+'. Induction class of '+year+'.'});
  }
  trimList(I.hof,MAX_HOF);
  // Season history and team histories.
  const avg=evals.reduce((n,e)=>n+e.overall,0)/32;
  I.seasons.push({year,champion,bestClub,bestWins:bestW,points:topPoints,avgOvr:round1(avg)});
  trimList(I.seasons,MAX_SEASONS);
  for(const e of evals){
   const arr=I.teamHistory[e.club]||(I.teamHistory[e.club]=[]);
   arr.push({year,w:e.record.w,l:e.record.l,ovr:round1(e.overall),tier:e.tier});
   while(arr.length>MAX_HISTORY)arr.shift();
  }
  // Final-season power ranking snapshot.
  addNews(I,{year,week:Number(s.week)||0,category:'playoffs',tag:'review:'+year,headline:'SEASON REVIEW: '+clubName(s,champion==null?bestClub:champion)+' finish on top',body:'Season '+year+' is complete. Champion: '+(champion==null?'—':clubName(s,champion))+'. Best record: '+clubName(s,bestClub)+' ('+bestW+' wins). League average rating: '+round1(avg)+'.'});
  return true;
 }
 function afterWeek(ctx){
  try{
   const s=ctx&&ctx.state?ctx.state:leagueSt(),C=core();
   if(!validState(s)||!C||online())return null;
   const I=ensure(s),year=Number(s.year)||1,week=Number(s.week)||1,phase=String(s.phase||'');
   let newSeason=false;
   if(I.seasonYear!==year){
    const oldBase=I.base||null;
    I.seasonYear=year;I.base=snapshotBase(s);I.injuries={};I.depth={};I.injuryWeek='';I.tradeWeek='';I.rumorWeek='';I.planWeek='';I.storyWeek='';I.faWeek='';I.draftTradePick='';I.draftTradeCount=0;I.draftTradeCountYear=0;
    newSeason=true;
    if(FO){
     FO.annotateDraftClass(s);
     FO.agePracticeSquads(s);
     FO.reconcileNativeFreeAgents(s,oldBase,year);
     I.compPicks=(I.compPicks||[]).filter(c=>c&&Number(c.year)>=year);
     FO.trimMarket(s);
    }
    const picks=Array.isArray(s.picks)?s.picks:[];
    if(picks.length){const top=picks.find(x=>Array.isArray(x)&&Number(x[0])===0)||picks[0];const found=top?findPlayer(s,Number(top[2])):null;
     if(found)addNews(I,{year,week:0,category:'draft',tag:'draft:'+year,club:found.club,player:found.player.id,headline:'DRAFT CLASS: '+found.player.name+' leads the '+year+' class',body:'The league completed its '+picks.length+'-pick draft. '+found.player.name+' ('+found.player.pos+') was the first name called and joins '+clubName(s,found.club)+'.'});
    }
   }
   if(FO&&phase==='season')FO.promotePracticeSquadPlayers(s);
   repairRosters(s,I);
   let evals=evaluateAll(s);
   const injured=updateInjuries(s,I,evals);
   if(FO&&phase==='season'){const promoted=FO.promotePracticeSquadPlayers(s);if(promoted)evals=evaluateAll(s);}
   const trade=maybeCpuTrade(s,I,evals);
   if(trade){evals=evaluateAll(s);}
   tradeRumor(s,I,evals);
   let tagged=0,options=null,faSigned=0,compAwards=[],practiceSigned=0,waiverClaims=0;
   if(FO){
    if(phase==='renew'){
     tagged=FO.manageCpuTags(s);
     options=FO.manageFifthYearOptions(s);
     faSigned=FO.maybeCpuFreeAgency(s);
     compAwards=FO.computeCompPicks(s);
    }else if(phase==='season'){
     faSigned=FO.maybeCpuFreeAgency(s);
    }
    practiceSigned=FO.manageCpuPracticeSquads(s);
    waiverClaims=FO.processWaivers(s);
   }
   if(tagged||(options&&(options.exercised||options.declined))||faSigned||compAwards.length||practiceSigned||waiverClaims)evals=evaluateAll(s);
   const planKey=year+':'+week;
   if(I.planWeek!==planKey){for(let club=0;club<32;club++)planCpuDepth(s,club,I,evals);I.planWeek=planKey;}
   trackStaff(s,I);
   const rankings=computeRankings(s,I,evals);
   generateTeamStorylines(s,I,evals,rankings);
   const finalized=updateRecordsAndFinalize(s,I,evals);
   I.lastSync={year,week,phase,at:Date.now()};
   return {year,week,newSeason,injuries:injured,trade,tagged,finalized,rankings,options,freeAgency:faSigned,compPicks:compAwards,practice:practiceSigned,waiverClaims};
  }catch(e){root.console?.warn?.('[Dynasty Intelligence]',e);return null;}
 }
 function syncState(s){
  s=s||leagueSt();if(!validState(s))return null;
  const I=ensure(s),year=Number(s.year)||1;
  if(I.seasonYear!==year&&!I.lastSync){I.seasonYear=year;I.base=snapshotBase(s);}
  const evals=evaluateAll(s);const rankings=computeRankings(s,I,evals,false);
  const identityMap={};evals.forEach(e=>{identityMap[e.club]={label:e.identity,tier:e.tier,overall:e.overall,off:e.off,def:e.def,avgAge:e.avgAge};});
  return {year,week:Number(s.week),rankings,evals:identityMap};
 }
 function install(){
  try{
   const R=root.RBC27;if(!R||typeof R.modifiers!=='function')return false;
   const m=R.modifiers('proLeague.advanced');
   if(m&&typeof m.add==='function')m.add(OWNER,(prev,ctx)=>{try{afterWeek(ctx||{state:leagueSt()});}catch(_){}return prev;});
   const o=R.modifiers('proLeague.opened');
   if(o&&typeof o.add==='function')o.add(OWNER,(prev,ctx)=>{try{const s=ctx&&ctx.state?ctx.state:leagueSt();if(s){afterWeek({state:s});}}catch(_){}return prev;});
   return true;
  }catch(_){return false;}
 }
 // ---- Dashboard ----
 const CSS='dialog.rbu-dynasty-pixel{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;color:#f5f8ff;background:linear-gradient(145deg,#08122a,#101b38 55%,#080e20);font:14px RBUBoot,monospace!important;overflow:auto;text-align:left}'+
  'dialog.rbu-dynasty-pixel *{box-sizing:border-box;font-family:RBUBoot,monospace!important}'+
  '.rbu-dyn-shell{max-width:1180px;margin:auto;padding:clamp(10px,2vw,24px);display:flex;flex-direction:column;gap:12px;min-height:100%}'+
  '.rbu-dyn-head{background:linear-gradient(135deg,#15376b,#0a1a38);border:3px solid #e8edf8;box-shadow:6px 6px 0 #030611;padding:12px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}'+
  '.rbu-dyn-kicker{font-size:11px;letter-spacing:2px;color:#ffdc8a}.rbu-dyn-head h1{margin:5px 0 0;font-size:clamp(18px,3vw,28px);font-weight:normal;letter-spacing:1px;color:#fff;text-shadow:2px 2px 0 #000}'+
  '.rbu-dyn-meta{text-align:right;font-size:12px;color:#d7e5ff;line-height:1.6}'+
  '.rbu-dyn-nav{display:flex;gap:7px;overflow-x:auto;padding:2px 2px 6px}'+
  '.rbu-dyn-pixel button{font:12px RBUBoot,monospace!important;border:2px solid #e8edf8;border-radius:0!important;background:linear-gradient(#31436e,#192442);color:#fff;box-shadow:inset -2px -2px 0 #0a1024,inset 2px 2px 0 #6b7ea8,0 4px 0 #030611;padding:9px 12px;min-height:40px;cursor:pointer;text-transform:uppercase;letter-spacing:.5px;touch-action:manipulation;white-space:nowrap}'+
  '.rbu-dyn-pixel button[aria-pressed=true]{background:linear-gradient(#ffe9ad,#e8bd62);color:#151326;border-color:#fff6d8}'+
  '.rbu-dyn-main h2{margin:4px 0 8px;color:#ffdc8a;font-size:16px;font-weight:normal;letter-spacing:1px}'+
  '.rbu-dyn-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:8px}'+
  '.rbu-dyn-card{background:#101d39f2;border:2px solid #e8edf8;box-shadow:3px 3px 0 #030611;padding:9px 10px}'+
  '.rbu-dyn-card small{display:block;color:#c4cde2;font-size:10px;letter-spacing:1px}.rbu-dyn-card strong{display:block;color:#ffdc8a;font-size:14px;margin-top:4px;font-weight:normal;line-height:1.35}'+
  '.rbu-dyn-table{width:100%;border-collapse:collapse;font-size:11px}.rbu-dyn-table th{text-align:left;color:#ffdc8a;border-bottom:2px solid #e8edf8;padding:6px 5px;font-weight:normal;letter-spacing:.5px}.rbu-dyn-table td{border-bottom:1px solid #31436e;padding:6px 5px;vertical-align:top}'+
  '.rbu-dyn-row{background:#101d39c9;border:1px solid #31436e;padding:8px 10px;margin-bottom:6px}.rbu-dyn-row b{color:#ffdc8a;font-weight:normal}.rbu-dyn-row .tag{display:inline-block;border:1px solid #9db2ca;color:#d7e5ff;font-size:9px;padding:2px 5px;margin-right:6px;letter-spacing:1px}'+
  '.rbu-dyn-row p{margin:5px 0 0;color:#c4cde2;font-size:11px;line-height:1.5}.rbu-dyn-note{color:#c4cde2;font-size:11px;line-height:1.5}'+
  '.rbu-dyn-foot{position:sticky;bottom:0;background:#08122ae8;padding:8px 0;display:flex;gap:8px;flex-wrap:wrap;align-items:center}'+
  '@media(max-width:700px){.rbu-dyn-table{font-size:10px}.rbu-dyn-table th:nth-child(4),.rbu-dyn-table td:nth-child(4){display:none}}';
 function injectCSS(d){if(!d?.head||d.getElementById('rbu-dyn-css'))return;const st=d.createElement('style');st.id='rbu-dyn-css';st.textContent=CSS;d.head.appendChild(st);}
 const TABS=['POWER','STORYLINES','CPU MOVES','COACHES','HISTORY','FRONT OFFICE'];
 function open(){return openInternal(null);}
 function openInternal(container){
  const d=doc();if(!d?.body||online())return false;
  const s=leagueSt();if(!validState(s)||!core())return false;
  injectCSS(d);
  const panel=d.createElement('dialog');panel.className='rbu-dyn-pixel';panel.setAttribute('data-rbu-dynasty','intelligence');panel.setAttribute('aria-label','Dynasty Intelligence');
  let active='POWER',closed=false;
  function close(){if(closed)return;closed=true;try{if(panel.open)panel.close();}catch(_){}panel.remove();}
  const shell=el('div','rbu-dyn-shell rbu-dyn-pixel',null,panel);
  const head=el('header','rbu-dyn-head',null,shell),brand=el('div',null,null,head);
  el('div','rbu-dyn-kicker','DYNASTY / FRANCHISE INTELLIGENCE',null,brand);
  el('h1',null,clubName(s,s.user)+' DYNASTY',null,brand);
  const meta=el('div','rbu-dyn-meta',null,head);
  const nav=el('nav','rbu-dyn-nav',null,shell);nav.setAttribute('aria-label','Dynasty Intelligence tabs');
  const main=el('main','rbu-dyn-main',null,shell);
  const foot=el('footer','rbu-dyn-foot',null,shell),status=el('span','rbu-dyn-note','',foot);status.setAttribute('role','status');
  const refreshBtn=btn('REFRESH',()=>{syncState(s);draw();status.textContent='Updated from the current league state.';});
  const closeBtn=btn('CLOSE',close);foot.appendChild(refreshBtn);if(!container)foot.appendChild(closeBtn);
  function el(tag,cls,text,parent,extra,target){const e=d.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;const p=target||(extra&&extra.appendChild?extra:null)||parent;if(p)p.appendChild(e);return e;}
  function btn(label,on){const b=d.createElement('button');b.type='button';b.textContent=label;b.onclick=on;return b;}
  function table(headers,rows){
   const wrap=el('div',null,null,main),t=el('table','rbu-dyn-table',null,wrap),thead=el('thead',null,null,t),tr=el('tr',null,null,thead);
   headers.forEach(h=>el('th',null,h,null,null,tr));
   const tb=el('tbody',null,null,t);
   rows.forEach(cells=>{const row=el('tr',null,null,tb);cells.forEach(c=>el('td',null,String(c==null?'—':c),null,null,row));});
   return t;
  }
  function draw(){
   meta.textContent='SEASON '+s.year+'  /  '+(s.phase==='season'?'WEEK '+s.week:String(s.phase||'').toUpperCase())+'  /  '+(s.user>=0?clubCode(s,s.user):'SPECTATOR');
   nav.replaceChildren();TABS.forEach(label=>{const b=btn(label,()=>{active=label;draw();});b.setAttribute('aria-pressed',String(active===label));nav.appendChild(b);});
   main.replaceChildren();
   const I=ensure(s),evals=evaluateAll(s),rankings=computeRankings(s,I,evals,false);
   if(active==='POWER'){
    el('h2',null,'WEEKLY POWER RANKINGS',null,main);
    el('p','rbu-dyn-note','Ranked from real wins, point margin and roster strength. Movement compares with the last board.',null,main);
    table(['#','TEAM','REC','PWR','TIER','IDENTITY','MOVE'],rankings.map(r=>[r.rank,r.code+' '+r.name,r.record,r.power,r.tier.toUpperCase(),r.identity,r.movement>0?'UP '+r.movement:r.movement<0?'DOWN '+(-r.movement):'—']));
    el('h2',null,'HOT SEAT BOARD',null,main);
    const hot=evals.filter(e=>e.hot!=='SECURE').sort((a,b)=>b.pressure-a.pressure).slice(0,8);
    if(!hot.length)el('p','rbu-dyn-note','No coaches are on the hot seat this week.',null,main);
    else table(['TEAM','REC','EXPECTED','STATUS','COACH'],hot.map(e=>[e.code+' '+e.name,e.record.w+'-'+e.record.l,Math.round(e.expected*100)+'%',e.hot,coachFor(s,e.club)]));
   }else if(active==='STORYLINES'){
    el('h2',null,'DYNASTY STORYLINES',null,main);
    el('p','rbu-dyn-note','Generated from current save events: results, injuries, trades, depth moves, records and awards.',null,main);
    if(!I.news.length)el('p','rbu-dyn-note','No storylines yet. Advance a league week or refresh.',null,main);
    I.news.slice(0,40).forEach(n=>{const row=el('div','rbu-dyn-row',null,main);const line=el('div',null,null,row);el('span','tag',String(n.category).toUpperCase(),null,line);el('b',null,n.headline,null,line);if(n.body)el('p',null,n.body,null,row);const when=el('p',null,'Season '+n.year+(n.week?' / Week '+n.week:''),null,row);});
   }else if(active==='CPU MOVES'){
    el('h2',null,'CPU FRONT OFFICE ACTIVITY',null,main);
    el('p','rbu-dyn-note','Real roster fills, cuts, trades and depth changes made by CPU clubs in this save.',null,main);
    if(!I.transactions.length&&!I.depthMoves.length)el('p','rbu-dyn-note','No CPU moves yet.',null,main);
    if(I.transactions.length){el('h2',null,'TRANSACTIONS',null,main);I.transactions.slice(0,24).forEach(t=>{const row=el('div','rbu-dyn-row',null,main);const line=el('div',null,null,row);el('span','tag',String(t.type).toUpperCase(),null,line);el('b',null,'S'+t.year+' W'+t.week,null,line);el('p',null,t.text,null,row);});}
    if(I.depthMoves.length){el('h2',null,'DEPTH CHART MOVES',null,main);I.depthMoves.slice(0,24).forEach(m=>{const row=el('div','rbu-dyn-row',null,main);const line=el('div',null,null,row);el('span','tag',String(m.type).toUpperCase(),null,line);el('b',null,clubName(s,m.club)+' '+m.pos+': '+m.inName+' replaces '+m.outName,null,line);el('p',null,'Season '+m.year+' / Week '+m.week,null,row);});}
    if(I.trades.length){el('h2',null,'CPU TRADES',null,main);I.trades.slice(0,12).forEach(t=>{const row=el('div','rbu-dyn-row',null,main);const line=el('div',null,null,row);el('span','tag','TRADE',null,line);el('b',null,clubName(s,t.buyer)+' get '+t.player.name+' for '+t.pick.year+' R'+t.pick.round+' pick',null,line);el('p',null,'From '+clubName(s,t.seller)+' in season '+t.year+' week '+t.week,null,row);});}
    if(I.injuries&&Object.keys(I.injuries).length){el('h2',null,'INJURY REPORT',null,main);const rows=[];for(const club of Object.keys(I.injuries))for(const id of Object.keys(I.injuries[club]||{})){const x=I.injuries[club][id];rows.push([clubCode(s,club),x.name||'Player',x.pos||'',x.weeks+'w']);}table(['TEAM','PLAYER','POS','OUT'],rows);}
   }else if(active==='COACHES'){
    el('h2',null,'COACHING STAFF & HOT SEATS',null,main);
    el('p','rbu-dyn-note','Head coaches and coordinators come from the native coaching carousel. Hot seat uses actual record versus expected wins.',null,main);
    const rows=evals.map(e=>{const st=staffNames(s,e.club);return {e,st};}).sort((a,b)=>(a.e.hot==='HOT'?0:a.e.hot==='WARM'?1:2)-(b.e.hot==='HOT'?0:b.e.hot==='WARM'?1:2)||b.e.pressure-a.e.pressure);
    table(['TEAM','HC','OC','DC','REC','SEAT'],rows.slice(0,32).map(({e,st})=>[e.code+' '+e.name,st.headCoach,st.oc||'—',st.dc||'—',e.record.w+'-'+e.record.l,e.hot]));
   }else if(active==='HISTORY'){
    el('h2',null,'DYNASTY HISTORY',null,main);
    const rec=I.records||{};
    const grid=el('div','rbu-dyn-grid',null,main);
    function card(label,value){const c=el('div','rbu-dyn-card',null,grid);el('small',null,label,null,c);el('strong',null,value,null,c);}
    card('CHAMPIONSHIPS',Object.keys(rec.championships||{}).length?Object.keys(rec.championships).sort((a,b)=>rec.championships[b]-rec.championships[a]).slice(0,5).map(c=>clubName(s,c)+' ×'+rec.championships[c]).join(' / '):'None yet');
    card('MOST WINS',rec.mostWins?clubName(s,rec.mostWins.club)+' — '+rec.mostWins.value+' ('+rec.mostWins.year+')':'—');
    card('MOST POINTS',rec.mostPoints?clubName(s,rec.mostPoints.club)+' — '+rec.mostPoints.value+' ('+rec.mostPoints.year+')':'—');
    card('HALL OF FAME',String(I.hof.length)+' inductees');
    el('h2',null,'CHAMPIONS BY SEASON',null,main);
    if(I.seasons.length)table(['SEASON','CHAMPION','BEST RECORD','AVG OVR'],I.seasons.slice().reverse().map(x=>[x.year,x.champion==null?'—':clubName(s,x.champion),clubName(s,x.bestClub)+' ('+x.bestWins+'W)',x.avgOvr]));
    else el('p','rbu-dyn-note','No completed seasons yet.',null,main);
    const userHist=Array.isArray(I.teamHistory?.[s.user])?I.teamHistory[s.user]:[];
    if(userHist.length){el('h2',null,clubName(s,s.user)+' SEASON TRENDS',null,main);table(['SEASON','W-L','TIER','OVR'],userHist.slice(-8).reverse().map(x=>[x.year,x.w+'-'+x.l,String(x.tier).toUpperCase(),x.ovr]));}
    el('h2',null,'HALL OF FAME',null,main);
    if(I.hof.length)table(['PLAYER','POS','TEAM','AGE','OVR','INDUCTED'],I.hof.slice(0,30).map(h=>[h.name,h.pos,h.team,h.age,h.ovr,h.year]));
    else el('p','rbu-dyn-note','No inductees yet. Hall of Fame classes are chosen when players retire at season end.',null,main);
   }else{
    el('h2',null,'FRONT OFFICE MECHANISMS',null,main);
    if(!FO)el('p','rbu-dyn-note','Front office engine not loaded.',null,main);
    else{
     const report=FO.frontOfficeReport(s),ct=report.counts||{};
     el('p','rbu-dyn-note','Live values from the native league state: fifth-year options, transition tags, practice squads, waivers, compensatory picks, free-agent bidding and CPU draft-day trades with multi-year picks.',null,main);
     table(['METRIC','VALUE'],[['FA signings',ct.faSignings||0],['Practice signings',ct.practiceSignings||0],['Practice promotions',ct.practicePromotions||0],['Waiver claims',ct.waiverClaims||0],['Compensatory picks',ct.compPicksAwarded||0],['Draft-day trades',ct.draftTrades||0],['Multi-year draft trades',ct.multiYearDraftTrades||0]]);
     el('h2',null,'FIFTH-YEAR OPTIONS',null,main);
     const opts=report.fifthYearOptions||[];
     if(!opts.length)el('p','rbu-dyn-note','No first-round picks are in their fifth-year option window this offseason.',null,main);
     else opts.slice(0,12).forEach(o=>{const row=el('div','rbu-dyn-row',null,main),line=el('div',null,null,row);el('b',null,clubName(s,o.club)+' — '+o.player.name+' ('+o.player.pos+', '+o.player.ovr+' OVR) — $'+o.salary+'M',null,line);el('p',null,o.decided?(o.exercised?'Option exercised.':'Option declined.'):o.user?'Decision due. Exercise the option or decline it.':'CPU decision pending.',null,row);if(o.user&&!o.decided){const b1=btn('EXERCISE',()=>{const res=FO.exerciseFifthYearOption(s,o.club,o.player.id,true);status.textContent=res.ok?'Fifth-year option exercised for '+o.player.name+'.':'Could not exercise: '+res.reason;if(res.ok)draw();}),b2=btn('DECLINE',()=>{const res=FO.exerciseFifthYearOption(s,o.club,o.player.id,false);status.textContent=res.ok?'Fifth-year option declined for '+o.player.name+'.':'Could not decline: '+res.reason;if(res.ok)draw();});row.appendChild(b1);row.appendChild(b2);}});
     el('h2',null,'TRANSITION & FRANCHISE TAGS',null,main);
     const tags=I.tagLog||[];
     if(!tags.length)el('p','rbu-dyn-note','No tags applied in this save yet.',null,main);
     else table(['SEASON','TYPE','TEAM','PLAYER','SALARY'],tags.slice(0,10).map(t=>[t.year,String(t.type).toUpperCase(),clubName(s,t.club),t.name+' ('+t.pos+', '+t.ovr+' OVR)','$'+t.salary+'M']));
     el('h2',null,'PRACTICE SQUADS',null,main);
     const psRows=[];for(let club=0;club<32;club++){const list=(I.practiceSquad||{})[club]||[];if(list.length)psRows.push([clubCode(s,club)+' '+clubName(s,club),String(list.length),list.slice(0,5).map(p=>p.name+' ('+p.pos+', '+p.ovr+')').join(', ')]);}
     if(!psRows.length)el('p','rbu-dyn-note','No practice squad players are stashed right now.',null,main);
     else table(['TEAM','COUNT','PLAYERS'],psRows);
     if(s.user>=0){
      const mine=(I.practiceSquad||{})[s.user]||[];
      if(mine.length){
       el('h2',null,'YOUR PRACTICE SQUAD',null,main);
       mine.forEach(p=>{const row=el('div','rbu-dyn-row',null,main),line=el('div',null,null,row);el('b',null,p.name+' ('+p.pos+', '+p.age+', '+p.ovr+' OVR)',null,line);const promote=btn('PROMOTE',()=>{const res=FO.promotePracticeSquad(s,s.user,p.id,{});status.textContent=res.ok?'Promoted '+p.name+' to the active roster.':'Could not promote: '+res.reason;if(res.ok)draw();});row.appendChild(promote);});
      }
      const pool=(s.market||[]).filter(p=>p&&!p.retired&&Number(p.years)>0&&Number(p.age)<=26&&Number(p.ovr)<=76&&Number(p.ovr)>=50).slice(0,5);
      if(pool.length){
       el('h2',null,'SIGN TO YOUR PRACTICE SQUAD',null,main);
       pool.forEach(p=>{const row=el('div','rbu-dyn-row',null,main),line=el('div',null,null,row);el('b',null,p.name+' ('+p.pos+', '+p.age+', '+p.ovr+' OVR)',null,line);const sign=btn('SIGN PS',()=>{const res=FO.signPracticeSquad(s,s.user,p.id);status.textContent=res.ok?'Signed '+p.name+' to the practice squad.':'Could not sign: '+res.reason;if(res.ok)draw();});row.appendChild(sign);});
      }
     }
     el('h2',null,'WAIVER WIRE',null,main);
     if(!I.waiverWire.length)el('p','rbu-dyn-note','No players are on waivers.',null,main);
     else I.waiverWire.slice(0,10).forEach(w=>{const p=w.player,row=el('div','rbu-dyn-row',null,main),line=el('div',null,null,row);el('b',null,p.name+' ('+p.pos+', '+p.ovr+' OVR) from '+clubName(s,w.fromClub),null,line);el('p',null,'Placed '+w.reason+' in season '+w.year+' week '+w.week+'.',null,row);if(s.user>=0){const claim=btn('CLAIM',()=>{const res=FO.claimWaiver(s,p.id);status.textContent=res.ok?'Waiver claim awarded: '+p.name+'.':'Waiver claim failed: '+res.reason;if(res.ok)draw();});row.appendChild(claim);}});
     el('h2',null,'COMPENSATORY PICKS',null,main);
     const comp=(I.compPicks||[]).filter(c=>c&&Number(c.year)>=Number(s.year));
     if(!comp.length)el('p','rbu-dyn-note','No compensatory picks are queued for this or next year’s draft.',null,main);
     else table(['DRAFT','ROUND','TEAM','REASON'],comp.slice(0,16).map(c=>[c.year,c.round,clubName(s,c.club),c.reason||'free-agent loss']));
     el('h2',null,'RECENT FREE-AGENCY BIDS & DRAFT-DAY TRADES',null,main);
     const fa=(report.faLog||[]).slice(0,8),dt=(report.draftTrades||[]).slice(0,6);
     if(!fa.length&&!dt.length)el('p','rbu-dyn-note','No free-agent signings or draft-day trades logged yet.',null,main);
     fa.forEach(x=>{const row=el('div','rbu-dyn-row',null,main);el('b',null,clubName(s,x.to)+' signed '+x.name+' ('+x.pos+', '+x.ovr+' OVR)',null,row);el('p',null,x.years+'-year $'+x.salary+'M deal'+(x.from!=null&&x.from!==x.to?' after leaving '+clubName(s,x.from):'')+' — season '+x.year+'.',null,row);});
     dt.forEach(x=>{const row=el('div','rbu-dyn-row',null,main);el('span','tag','DRAFT TRADE',null,row);el('b',null,x.text,null,row);el('p',null,(x.futurePicks&&x.futurePicks.length?'Future picks: '+x.futurePicks.map(p=>p.year+' R'+p.round).join(', ')+'.':'Pick swap only.'),null,row);});
    }
   }
  }
  for(const type of ['keydown','keyup','keypress','pointerdown','pointerup','touchstart','touchend','mousedown','mouseup','click'])panel.addEventListener(type,e=>e.stopPropagation());
  panel.addEventListener('cancel',e=>{e.preventDefault();close();});
  if(container){container.appendChild(shell);}else{panel.appendChild(shell);d.body.appendChild(panel);try{panel.showModal();}catch(_){close();return false;}}
  draw();
  return true;
 }
 function close(){const d=doc();if(!d)return false;const panels=Array.from(d.querySelectorAll?.('dialog.rbu-dyn-pixel')||[]);panels.forEach(p=>{try{if(p.open)p.close();}catch(_){}p.remove?.();});return true;}
 function toggle(){const d=doc(),openPanel=d?.querySelector?.('dialog.rbu-dyn-pixel');if(openPanel)return close();return open();}
 function canOpen(){return !!(doc()?.body&&!online()&&validState(leagueSt())&&core());}
 function news(category){const s=leagueSt(),I=s?.rbDynastyIntel;if(!I||!Array.isArray(I.news))return [];return category?I.news.filter(n=>n.category===category):I.news.slice();}
 function transactions(){const I=leagueSt()?.rbDynastyIntel;return I&&Array.isArray(I.transactions)?I.transactions.slice():[];}
 function hof(){const I=leagueSt()?.rbDynastyIntel;return I&&Array.isArray(I.hof)?I.hof.slice():[];}
 function records(){const I=leagueSt()?.rbDynastyIntel;return I&&I.records?JSON.parse(JSON.stringify(I.records)):null;}
 function hotSeats(){const s=leagueSt();if(!validState(s))return [];return evaluateAll(s).filter(e=>e.hot!=='SECURE').sort((a,b)=>b.pressure-a.pressure);}
 function identities(){const s=leagueSt();if(!validState(s))return {};const out={};evaluateAll(s).forEach(e=>{out[e.club]={label:e.identity,tier:e.tier,overall:e.overall,off:e.off,def:e.def,avgAge:e.avgAge};});return out;}
 function foCall(name,fallback){return function(){const F=FO||initFrontOffice();if(!F||typeof F[name]!=='function')return fallback===undefined?null:fallback;return F[name].apply(null,arguments);};}
 const api={KEY,ensure,sync:syncState,afterWeek,install,canOpen,open,close,toggle,renderInto:container=>openInternal(container),news,transactions,hof,records,hotSeats,identities,evaluateTeam,evaluateAll,computeRankings,lineupFor,planCpuDepth,repairRosters,maybeCpuTrade,tradeCandidates,executeCpuTrade,manageCpuTags,staffNames,coachFor,status:()=>'connected',
  placeOnWaivers:foCall('placeOnWaivers'),processWaivers:foCall('processWaivers'),claimWaiver:foCall('claimWaiver'),waiverOrder:foCall('waiverOrder'),
  signPracticeSquad:foCall('signPracticeSquad'),promotePracticeSquad:foCall('promotePracticeSquad'),demoteToPracticeSquad:foCall('demoteToPracticeSquad'),manageCpuPracticeSquads:foCall('manageCpuPracticeSquads'),promotePracticeSquadPlayers:foCall('promotePracticeSquadPlayers'),agePracticeSquads:foCall('agePracticeSquads'),trimMarket:foCall('trimMarket'),
  executeFreeAgencySigning:foCall('executeFreeAgencySigning'),maybeCpuFreeAgency:foCall('maybeCpuFreeAgency'),computeCompPicks:foCall('computeCompPicks'),
  fifthYearOptions:foCall('fifthYearOptions'),exerciseFifthYearOption:foCall('exerciseFifthYearOption'),applyTransitionTag:foCall('applyTransitionTag'),
  draftSchedule:foCall('draftSchedule'),draftPickCount:foCall('draftPickCount',224),draftClock:foCall('draftClock'),draftRoundFor:foCall('draftRoundFor'),draftReserveExtra:foCall('draftReserveExtra',0),beforeDraftPick:foCall('beforeDraftPick'),draftDayCpuTrades:foCall('draftDayCpuTrades'),executeDraftTrade:foCall('executeDraftTrade'),
  frontOfficeReport:()=>{const s=leagueSt(),F=FO||initFrontOffice();return s&&F?F.frontOfficeReport(s):null;}};
 root.RBC27DynastyIntel=api;root.RBUDynastyIntel=api;
 try{install();}catch(_){}
 if(doc()?.body)try{syncState();}catch(_){}
})(typeof window!=='undefined'?window:globalThis);
