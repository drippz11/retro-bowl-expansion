/* NFL front-office mechanisms against the native league state.
   Fifth-year options, transition tags, practice squads, waiver claims,
   compensatory picks, CPU free-agency bidding and live draft-day trades
   with multi-year picks. All state lives inside rbDynastyIntel; rosters,
   picks, market and phase remain the native RBC27FranchiseCore state. */
(function(root){
 'use strict';
 if(root.RBC27FrontOfficeCore)return;
 const PS_LIMIT=16, WAIVER_MAX=40, FA_LOG_MAX=60, COMP_MAX=32, DRAFT_TRADE_MAX=24, MARKET_MAX=96, COMP_LEDGER_MAX=180;
 function attach(env){
  const core=env.core, ensure=env.ensure, activeRoster=env.activeRoster,
   rngFor=env.rngFor, clubName=env.clubName, addTx=env.addTx, addNews=env.addNews,
   findPlayer=env.findPlayer, pickOwner=env.pickOwner, teamRecord=env.teamRecord, KEY=env.KEY;
  const round=v=>Math.round(v);
  function count(I,key,n){I.foCounts[key]=(Number(I.foCounts[key])||0)+(n==null?1:n);}
  function cap(s,club){try{const C=core();const v=C&&typeof C.ceiling==='function'?Number(C.ceiling(s,club)):NaN;if(Number.isFinite(v))return v;}catch(_){}return 300;}
  function payroll(s,club,list){
   const arr=list||activeRoster((s.teams||[])[club]||[]),C=core();
   try{if(C&&typeof C.payroll==='function'){const v=Number(C.payroll(arr));if(Number.isFinite(v))return v;}}catch(_){}
   return arr.reduce((n,p)=>n+(Number(p.salary)||0),0);
  }
  function needsOf(s,list){try{const C=core();if(C&&typeof C.needs==='function')return C.needs(list)||[];}catch(_){}return [];}
  function fitAdd(s,club,active,incoming){
   const next=active.concat(incoming),missing=needsOf(s,next).length;
   return next.length+missing<=30&&payroll(s,club,next)+missing<=cap(s,club)+0.001;
  }
  function fitSalary(s,club,active,oldSalary,newSalary){return payroll(s,club,active)-oldSalary+newSalary<=cap(s,club)+0.001;}
  const SLOT_COUNT={QB:1,RB:1,WR:3,TE:1,OL:5,DL:4,OLB:2,MLB:1,DB:2,S:2,K:1,P:1};
  function starterSet(s,club){
   const out=new Set();
   try{
    const active=activeRoster((s.teams||[])[club]||[]);
    for(const pos of Object.keys(SLOT_COUNT)){
     const list=active.filter(p=>p&&p.pos===pos).sort((a,b)=>(Number(b.ovr)||0)-(Number(a.ovr)||0)||a.id-b.id);
     for(const p of list.slice(0,SLOT_COUNT[pos]))out.add(p.id);
    }
   }catch(_){}
   return out;
  }
  function weakestStarter(s,club,pos){
   try{
    const list=activeRoster((s.teams||[])[club]||[]).filter(p=>p&&p.pos===pos).sort((a,b)=>(Number(b.ovr)||0)-(Number(a.ovr)||0)||a.id-b.id);
    const need=SLOT_COUNT[pos]||1;
    if(list.length<need)return 0;
    return Number(list[need-1].ovr)||0;
   }catch(_){return 0;}
  }
  function marketIndexOf(s,id){return (s.market||[]).findIndex(p=>p&&p.id===id);}
  function marketRemove(s,id){const i=marketIndexOf(s,id);if(i<0)return null;return (s.market||[]).splice(i,1)[0]||null;}
  function anywhere(s,id){
   for(let c=0;c<(s.teams||[]).length;c++)if((s.teams[c]||[]).some(p=>p&&p.id===id))return c;
   if((s.market||[]).some(p=>p&&p.id===id))return -2;
   return -1;
  }
  function toMarket(s,p){
   if(!p||p.id==null)return null;
   const existing=marketRemove(s,p.id);
   if(anywhere(s,p.id)>=0)return null;
   s.market=Array.isArray(s.market)?s.market:[];
   let out=p;
   try{const C=core();if(C&&typeof C.freeAgent==='function')out=C.freeAgent(s,p)||p;}catch(_){out=p;}
   if(!s.market.some(q=>q&&q.id===out.id))s.market.push(out);
   return existing||out;
  }
  function syncKey(s){return Number(s.year)+':'+Number(s.week)+':'+String(s.phase||'');}

  // ---- practice squads -------------------------------------------------
  function psOf(I,club){let list=I.practiceSquad[club];if(!Array.isArray(list))list=I.practiceSquad[club]=[];return list;}
  function psClean(list){return (list||[]).filter(p=>p&&!p.retired&&p.id!=null);}
  function psSalary(p){return Math.max(1,round((Number(p.ovr)||60)*0.065));}
  function psEligible(p){return !!(p&&!p.retired&&Number(p.age)<=26&&Number(p.ovr)<=76&&Number(p.ovr)>=50);}
  function logPractice(s,I,club,type,p){I.practiceMoves.unshift({year:Number(s.year)||1,week:Number(s.week)||0,club,type,playerId:p.id,name:p.name,pos:p.pos,ovr:p.ovr});while(I.practiceMoves.length>80)I.practiceMoves.pop();}
  function signPracticeSquad(s,club,playerId,opts){
   if(!s||!Number.isInteger(club)||club<0||club>31)return {ok:false,reason:'bad-club'};
   const I=ensure(s),list=psOf(I,club);
   if(psClean(list).length>=PS_LIMIT)return {ok:false,reason:'practice-squad-full'};
   const idx=marketIndexOf(s,playerId);
   if(idx<0)return {ok:false,reason:'not-a-free-agent'};
   const p=s.market[idx];
   if(!p||p.retired||Number(p.years)<=0||!psEligible(p))return {ok:false,reason:'not-eligible'};
   if(anywhere(s,p.id)>=0)return {ok:false,reason:'already-rostered'};
   s.market.splice(idx,1);
   p.rbPracticeSquad=true;p.rbPSClub=club;p.rbPSYear=Number(s.year)||1;p.rbPSSalary=psSalary(p);
   p.salary=1;p.years=2;p.rbLastClub=club;
   I.practiceSquad[club]=psClean(list).concat(p);
   logPractice(s,I,club,'sign',p);count(I,'practiceSignings');
   addTx(I,{year:s.year,week:s.week,type:'practice',club,player:p.id,text:'PRACTICE SQUAD: '+clubName(s,club)+' signed '+p.name+' ('+p.pos+', '+p.age+', '+p.ovr+' OVR) to the practice squad.'});
   return {ok:true,player:p};
  }
  function releaseReserveForRoom(s,I,club,active,incoming){
   const starters=starterSet(s,club),reserves=active.filter(p=>!starters.has(p.id)&&!['K','P'].includes(p.pos));
   const sorted=reserves.slice().sort((a,b)=>(Number(a.ovr)||0)-(Number(b.ovr)||0)||(Number(b.salary)||0)-(Number(a.salary)||0)||a.id-b.id);
   for(const cut of sorted.slice(0,6)){
    const next=active.filter(q=>q!==cut).concat(incoming),missing=needsOf(s,next).length;
    if(next.length+missing<=30&&payroll(s,club,next)+missing<=cap(s,club)+0.001)return cut;
   }
   return null;
  }
  function promotePracticeSquad(s,club,playerId,opts){
   if(!s||!Number.isInteger(club)||club<0||club>31)return {ok:false,reason:'bad-club'};
   const I=ensure(s),list=psOf(I,club),idx=list.findIndex(p=>p&&p.id===playerId);
   if(idx<0)return {ok:false,reason:'not-on-practice-squad'};
   const p=list[idx],roster=s.teams[club];
   if(!Array.isArray(roster))return {ok:false,reason:'no-roster'};
   const active=activeRoster(roster),salary=Math.max(1,Number(p.rbPSSalary)||psSalary(p));
   const incoming=Object.assign({},p,{salary,years:Math.max(1,Number(p.years)||1),rbPracticeSquad:false,rbPSClub:undefined,rbPSYear:undefined,rbPSSalary:undefined});
   delete incoming.rbPracticeSquad;delete incoming.rbPSClub;delete incoming.rbPSYear;delete incoming.rbPSSalary;
   let cut=null;
   if(active.length>=30){
    if(opts&&opts.releaseId!=null){cut=active.find(q=>q.id===opts.releaseId&&!starterSet(s,club).has(q.id));if(!cut)return {ok:false,reason:'release-must-be-a-reserve'};}
    else if(opts&&opts.cpu){cut=releaseReserveForRoom(s,I,club,active,incoming);if(!cut)return {ok:false,reason:'roster-full'};}
    else return {ok:false,reason:'roster-full'};
   }
   const base=cut?active.filter(q=>q!==cut):active;
   if(anywhere(s,playerId)>=0&&!base.some(q=>q.id===playerId))return {ok:false,reason:'already-rostered'};
   if(!fitAdd(s,club,base,incoming))return {ok:false,reason:'cap-or-roster'};
   if(cut)placeOnWaivers(s,club,cut,'PRACTICE PROMOTION');
   list.splice(idx,1);if(!list.length)delete I.practiceSquad[club];
   p.years=Math.max(1,Number(p.years)||1);p.salary=salary;p.rbPracticeSquad=false;p.rbPromotedYear=Number(s.year)||1;p.rbPromotedWeek=Number(s.week)||0;p.rbLastClub=club;
   delete p.rbPSClub;delete p.rbPSYear;delete p.rbPSSalary;
   roster.push(p);delete I.depth[club];
   logPractice(s,I,club,'promote',p);count(I,'practicePromotions');
   addTx(I,{year:s.year,week:s.week,type:'practice',club,player:p.id,text:'PRACTICE PROMOTION: '+clubName(s,club)+' promoted '+p.name+' ('+p.pos+', '+p.ovr+' OVR) to the active roster at $'+salary+'M.'});
   return {ok:true,player:p,released:cut||null};
  }
  function demoteToPracticeSquad(s,club,playerId){
   if(!s||!Number.isInteger(club)||club<0||club>31)return {ok:false,reason:'bad-club'};
   const I=ensure(s),list=psOf(I,club),roster=s.teams[club]||[],p=roster.find(q=>q&&q.id===playerId);
   if(!p||p.retired||Number(p.years)<=0)return {ok:false,reason:'not-active'};
   if(psClean(list).length>=PS_LIMIT)return {ok:false,reason:'practice-squad-full'};
   if(!psEligible(p)||Number(p.years)>2)return {ok:false,reason:'not-eligible'};
   if(starterSet(s,club).has(p.id))return {ok:false,reason:'starter-cannot-be-demoted'};
   if(needsOf(s,roster.filter(q=>q!==p)).length>0)return {ok:false,reason:'roster-need'};
   const ri=roster.indexOf(p);if(ri<0)return {ok:false,reason:'not-active'};
   roster.splice(ri,1);
   p.rbPracticeSquad=true;p.rbPSClub=club;p.rbPSYear=Number(s.year)||1;p.rbPSSalary=psSalary(p);p.salary=1;p.years=2;p.rbLastClub=club;
   list.push(p);logPractice(s,I,club,'demote',p);count(I,'practiceDemotions');
   addTx(I,{year:s.year,week:s.week,type:'practice',club,player:p.id,text:'PRACTICE SQUAD: '+clubName(s,club)+' moved '+p.name+' ('+p.pos+', '+p.ovr+' OVR) to the practice squad.'});
   return {ok:true,player:p};
  }
  function manageCpuPracticeSquads(s){
   const I=ensure(s),phase=String(s.phase||'');if(phase==='draft')return 0;
   let signed=0;
   for(let club=0;club<32;club++){
    if(club===Number(s.user))continue;
    const existing=I.practiceSquad[club],rng=rngFor(s,'ps:'+Number(s.year)+':'+Number(s.week)+':'+phase+':'+club);
    const target=2+Math.floor(rng()*3);
    let have=Array.isArray(existing)?psClean(existing).length:0;
    if(have>=target)continue;
    const pendingId=s.rbMarketOffer?.id;
    const pool=(s.market||[]).filter(p=>p&&p.id!==pendingId&&!p.retired&&Number(p.years)>0&&psEligible(p))
     .sort((a,b)=>(Number(a.age)||99)-(Number(b.age)||99)||(Number(b.ovr)||0)-(Number(a.ovr)||0)||a.id-b.id);
    for(const p of pool){
     if(have>=target||have>=PS_LIMIT)break;
     const res=signPracticeSquad(s,club,p.id,{force:false});
     if(res.ok){signed++;have++;}
    }
   }
   return signed;
  }
  function promotePracticeSquadPlayers(s){
   if(String(s.phase)!=='season')return 0;
   const I=ensure(s);let promoted=0;
   for(let club=0;club<32;club++){
    if(club===Number(s.user))continue;
    const list=psClean(psOf(I,club));if(!list.length)continue;
    const roster=s.teams[club],active=activeRoster(roster),needs=needsOf(s,active);
    const starterIds=starterSet(s,club),starters=active.filter(p=>starterIds.has(p.id)),inj=I.injuries[club]||{};
    const wanted=new Set(needs);
    for(const st of starters){
     if(!st||!inj[st.id]||inj[st.id].weeks<=0)continue;
     const healthyBackup=active.some(q=>q.pos===st.pos&&q.id!==st.id&&!(inj[q.id]&&inj[q.id].weeks>0));
     if(!healthyBackup)wanted.add(st.pos);
    }
    const rng=rngFor(s,'pspromo:'+Number(s.year)+':'+Number(s.week)+':'+club);
    for(const pos of Array.from(wanted)){
     const pick=list.filter(p=>p.pos===pos&&!p.retired).sort((a,b)=>(Number(b.ovr)||0)-(Number(a.ovr)||0)||(Number(a.age)||99)-(Number(b.age)||99))[0];
     if(!pick)continue;
     const res=promotePracticeSquad(s,club,pick.id,{cpu:true});
     if(res.ok){promoted++;const j=list.indexOf(pick);if(j>=0)list.splice(j,1);}
    }
    if(active.length<=28&&list.length&&rng()<0.10){
     const best=list.filter(p=>!p.retired).sort((a,b)=>(Number(b.ovr)||0)-(Number(a.ovr)||0)||(Number(a.age)||99)-(Number(b.age)||99))[0];
     if(best){const res=promotePracticeSquad(s,club,best.id,{cpu:true});if(res.ok)promoted++;}
    }
   }
   return promoted;
  }
  function agePracticeSquads(s){
   const I=ensure(s);const year=Number(s.year)||1;let released=0;
   for(const key of Object.keys(I.practiceSquad||{})){
    const club=Number(key),list=psClean(I.practiceSquad[key]),keep=[];
    for(const p of list){
     p.age=(Number(p.age)||23)+1;p.rbPSCareerYears=(Number(p.rbPSCareerYears)||0)+1;
     if(p.retired||p.age>=27||p.rbPSCareerYears>=2){
      p.rbPracticeSquad=false;p.rbFromPracticeSquad=true;p.years=2;p.salary=Math.max(1,round((Number(p.ovr)||60)*0.10));p.rbLastClub=club;
      delete p.rbPSClub;delete p.rbPSYear;delete p.rbPSSalary;
      I.practiceSquad[key]=keep;toMarket(s,p);released++;
      addTx(I,{year,week:0,type:'practice',club,player:p.id,text:'PRACTICE SQUAD: '+clubName(s,club)+' did not retain '+p.name+' ('+p.pos+', '+p.age+'); he returned to free agency.'});
     }else keep.push(p);
    }
    if(keep.length)I.practiceSquad[key]=keep;else delete I.practiceSquad[key];
   }
   return released;
  }
  function trimMarket(s){
   const I=ensure(s),activeIds=new Set();
   for(const roster of s.teams||[])for(const p of roster||[])if(p)activeIds.add(p.id);
   for(const key of Object.keys(I.practiceSquad||{}))for(const p of I.practiceSquad[key]||[])if(p)activeIds.add(p.id);
   for(const w of I.waiverWire||[])if(w&&w.player)activeIds.add(w.player.id);
   const seen=new Set(),clean=[];
   for(const p of s.market||[]){
    if(!p||p.id==null||p.retired||seen.has(p.id)||activeIds.has(p.id))continue;
    seen.add(p.id);clean.push(p);
   }
   clean.sort((a,b)=>(Number(b.ovr)||0)-(Number(a.ovr)||0)||(Number(a.age)||99)-(Number(b.age)||99)||a.id-b.id);
   s.market=clean.slice(0,MARKET_MAX);
   return s.market.length;
  }

  // ---- waivers ---------------------------------------------------------
  function waiverOrder(s){
   const I=s?.rbDynastyIntel;
   if(Array.isArray(s.order)&&s.order.length===32)return s.order.slice();
   if(I&&Array.isArray(I.lastDraftOrder)&&I.lastDraftOrder.length===32)return I.lastDraftOrder.slice();
   const rows=Array.from({length:32},(_,id)=>{const r=teamRecord(s,id),g=(r.w||0)+(r.l||0)+(r.t||0);return {id,pct:g?((r.w||0)+0.5*(r.t||0))/g:0.5,diff:r.diff||0,g};});
   return rows.sort((a,b)=>(b.g-a.g)||a.pct-b.pct||a.diff-b.diff||a.id-b.id).map(r=>r.id);
  }
  function placeOnWaivers(s,club,player,reason){
   if(!s||!player||!Number.isInteger(club)||club<0||club>31)return null;
   const I=ensure(s);
   if(I.waiverWire.some(w=>w&&w.player&&w.player.id===player.id))return null;
   const roster=s.teams[club];
   if(Array.isArray(roster)){const i=roster.indexOf(player);if(i>=0)roster.splice(i,1);else{const j=roster.findIndex(q=>q&&q.id===player.id);if(j>=0)roster.splice(j,1);}}
   marketRemove(s,player.id);
   const copy=Object.assign({},player);
   copy.years=Math.max(1,Number(copy.years)||1);copy.salary=Math.max(1,Number(copy.salary)||1);copy.rbLastClub=club;copy.rbWasWaived=true;
   delete copy.rbPracticeSquad;delete copy.rbPSClub;delete copy.rbPSYear;delete copy.rbPSSalary;delete copy.rbWaiverClaim;
   const entry={player:copy,fromClub:club,year:Number(s.year)||1,week:Number(s.week)||0,phase:String(s.phase||''),claimKey:syncKey(s),reason:String(reason||'released')};
   I.waiverWire.unshift(entry);
   // Overflow clears the oldest pending entry to free agency instead of deleting a player record.
   while(I.waiverWire.length>WAIVER_MAX){const extra=I.waiverWire.pop();if(extra&&extra.player){const p=extra.player;p.rbWasWaived=true;p.rbLastClub=extra.fromClub;toMarket(s,p);count(I,'waiversUnclaimed');}}
   I.faOrigins[copy.id]=club;count(I,'waiversPlaced');
   addTx(I,{year:s.year,week:s.week,type:'waiver',club,player:copy.id,text:'WAIVERS: '+clubName(s,club)+' placed '+copy.name+' ('+copy.pos+', '+copy.ovr+' OVR) on waivers ('+entry.reason+').'});
   delete I.depth[club];
   return entry;
  }
  function waiverEligible(s,club,entry){
   if(!entry||!entry.player||club===entry.fromClub||club===Number(s.user))return {ok:false};
   const roster=s.teams[club];if(!Array.isArray(roster))return {ok:false};
   const p=entry.player,active=activeRoster(roster),incoming=Object.assign({},p,{years:Math.max(1,Number(p.years)||1),salary:Math.max(1,Number(p.salary)||1)});
   const need=needsOf(s,active).includes(p.pos),weak=weakestStarter(s,club,p.pos),upgrade=(Number(p.ovr)||0)-weak;
   if(!need&&upgrade<2)return {ok:false};
   if(active.length<30){
    return fitAdd(s,club,active,incoming)?{ok:true,cut:null}:{ok:false};
   }
   const starters=starterSet(s,club),reserves=active.filter(q=>!starters.has(q.id)&&!['K','P'].includes(q.pos)).sort((a,b)=>(Number(a.ovr)||0)-(Number(b.ovr)||0)||(Number(b.salary)||0)-(Number(a.salary)||0)||a.id-b.id);
   for(const cut of reserves.slice(0,6)){
    if((Number(incoming.ovr)||0)<(Number(cut.ovr)||0)+1)continue;
    const next=active.filter(q=>q!==cut).concat(incoming),missing=needsOf(s,next).length;
    if(next.length+missing<=30&&payroll(s,club,next)+missing<=cap(s,club)+0.001)return {ok:true,cut};
   }
   return {ok:false};
  }
  function applyWaiverAward(s,I,club,entry,cut){
   const p=entry.player;if(!p)return null;
   const roster=s.teams[club];if(!Array.isArray(roster))return null;
   if(cut){
    const i=roster.indexOf(cut);if(i>=0)roster.splice(i,1);
    const copy=Object.assign({},cut);copy.rbLastClub=club;toMarket(s,copy);
    addTx(I,{year:s.year,week:s.week,type:'release',club,player:cut.id,text:'ROSTER MOVE: '+clubName(s,club)+' released '+cut.name+' to make room for a waiver claim.'});
   }
   p.years=Math.max(1,Number(p.years)||1);p.salary=Math.max(1,Number(p.salary)||1);
   p.rbWaiverClaimYear=Number(s.year)||1;p.rbWaiverClaimWeek=Number(s.week)||0;p.rbWaiverClaim=true;p.rbLastClub=club;
   delete p.rbWasWaived;delete p.rbPracticeSquad;delete p.rbPSClub;delete p.rbPSYear;delete p.rbPSSalary;
   roster.push(p);delete I.depth[club];
   I.faOrigins[p.id]=club;count(I,'waiverClaims');
   addTx(I,{year:s.year,week:s.week,type:'claim',club,to:null,player:p.id,text:'WAIVER CLAIM: '+clubName(s,club)+' claimed '+p.name+' ('+p.pos+', '+p.ovr+' OVR) from waivers after '+clubName(s,entry.fromClub)+' released him.'});
   addNews(I,{year:s.year,week:s.week,category:'frontoffice',tag:'claim:'+s.year+':'+s.week+':'+p.id,club,player:p.id,headline:'WAIVER CLAIM: '+clubName(s,club)+' add '+p.name,body:clubName(s,club)+' claimed '+p.name+' ('+p.pos+', '+p.ovr+' OVR) off waivers from '+clubName(s,entry.fromClub)+'.'});
   return p;
  }
  function processWaivers(s){
   const I=ensure(s);if(!I.waiverWire.length)return 0;
   const key=syncKey(s),order=waiverOrder(s),queue=I.waiverWire.slice().reverse(),pending=[];let claims=0;
   for(const entry of queue){
    const p=entry.player;if(!p||p.retired)continue;
    if(anywhere(s,p.id)>=0)continue;
    let winner=null,winCut=null;
    for(const club of order){
     if(club===Number(s.user)||club===entry.fromClub)continue;
     const test=waiverEligible(s,club,entry);
     if(test.ok){winner=club;winCut=test.cut||null;break;}
    }
    if(winner!=null){
     const claimed=applyWaiverAward(s,I,winner,entry,winCut);if(claimed)claims++;
    }else if(entry.claimKey!==key){
     p.rbLastClub=entry.fromClub;toMarket(s,p);count(I,'waiversUnclaimed');
     addTx(I,{year:s.year,week:s.week,type:'waiver',club:entry.fromClub,player:p.id,text:'WAIVERS: '+p.name+' ('+p.pos+', '+p.ovr+' OVR) cleared waivers and became a free agent.'});
    }else pending.push(entry);
   }
   I.waiverWire=pending.reverse();
   return claims;
  }
  function claimWaiver(s,playerId,opts){
   if(!s||!Number.isInteger(Number(s.user))||Number(s.user)<0||Number(s.user)>31)return {ok:false,reason:'no-user-club'};
   const I=ensure(s),user=Number(s.user),idx=I.waiverWire.findIndex(w=>w&&w.player&&w.player.id===playerId);
   if(idx<0)return {ok:false,reason:'not-on-waivers'};
   const entry=I.waiverWire[idx],order=waiverOrder(s);
   if(entry.fromClub===user)return {ok:false,reason:'own-club'};
   for(const club of order){
    if(club===user)break;
    if(club===Number(s.user)||club===entry.fromClub)continue;
    if(waiverEligible(s,club,entry).ok)return {ok:false,reason:'higher-waiver-priority'};
   }
   const active=activeRoster(s.teams[user]||[]);let cut=null;
   if(active.length>=30){
    if(opts&&opts.releaseId!=null){cut=active.find(q=>q.id===opts.releaseId&&!starterSet(s,user).has(q.id));if(!cut)return {ok:false,reason:'release-must-be-a-reserve'};}
    else return {ok:false,reason:'roster-full'};
   }
   const incoming=Object.assign({},entry.player,{years:Math.max(1,Number(entry.player.years)||1),salary:Math.max(1,Number(entry.player.salary)||1)});
   const base=cut?active.filter(q=>q!==cut):active;
   if(!fitAdd(s,user,base,incoming))return {ok:false,reason:'cap-or-roster'};
   I.waiverWire.splice(idx,1);
   const claimed=applyWaiverAward(s,I,user,entry,cut);
   return claimed?{ok:true,player:claimed,released:cut||null}:{ok:false,reason:'claim-failed'};
  }

  // ---- free agency and the compensatory-pick ledger ---------------------
  function faSalary(s,p,years){
   try{const C=core();if(C&&typeof C.veteranSalary==='function'){const v=Number(C.veteranSalary(s,Object.assign({},p,{years}),years));if(Number.isFinite(v)&&v>=1)return Math.max(1,round(v));}}catch(_){}
   const ovr=Number(p&&p.ovr)||60,base=Math.max(1,round((Number(p&&p.salary)||0)||(ovr*0.10)));
   return Math.max(1,base+Math.max(0,(Number(years)||1)-2));
  }
  function termYears(p){const age=Number(p&&p.age)||25;return age>=31?1:age>=29?2:age>=26?3:4;}
  function originOf(s,I,p){
   if(!p)return null;
   if(Number.isInteger(p.rbLastClub)&&p.rbLastClub>=0&&p.rbLastClub<32)return p.rbLastClub;
   const o=I.faOrigins&&I.faOrigins[p.id];if(o!=null&&Number.isInteger(Number(o))&&Number(o)>=0&&Number(o)<32)return Number(o);
   const b=I.base&&I.base[p.id];if(b&&Number.isInteger(Number(b.club)))return Number(b.club);
   return null;
  }
  function recordFaMove(s,I,p,from,to,contract,kind){
   if(!p||from==null||to==null||!Number.isInteger(Number(from))||!Number.isInteger(Number(to))||Number(from)===Number(to))return null;
   const entry={year:Number(s.year)||1,week:Number(s.week)||0,playerId:p.id,name:p.name,pos:p.pos,ovr:Number(p.ovr)||0,from:Number(from),to:Number(to),years:Number(contract&&contract.years)||1,salary:Number(contract&&contract.salary)||0,kind:kind||'fa'};
   I.compLedger.unshift(entry);while(I.compLedger.length>COMP_LEDGER_MAX)I.compLedger.pop();
   return entry;
  }
  function logFa(s,I,p,from,to,years,salary,kind){
   const item={year:Number(s.year)||1,week:Number(s.week)||0,phase:String(s.phase||''),playerId:p.id,name:p.name,pos:p.pos,age:p.age,ovr:p.ovr,from:Number.isInteger(from)?from:null,to,years,salary,kind:kind||'signed'};
   I.faLog.unshift(item);while(I.faLog.length>FA_LOG_MAX)I.faLog.pop();
   return item;
  }
  function executeFreeAgencySigning(s,club,player,contract){
   if(!s||!Number.isInteger(club)||club<0||club>31||!player||player.id==null)return {ok:false,reason:'bad-arguments'};
   if(player.retired)return {ok:false,reason:'retired'};
   const I=ensure(s);
   const years=Math.max(1,Math.min(4,Number(contract&&contract.years)||termYears(player)));
   const minSalary=faSalary(s,player,years);
   const salary=Math.max(1,round(Number(contract&&contract.salary)||minSalary));
   if(salary<minSalary)return {ok:false,reason:'below-minimum'};
   const terms={years,salary};
   let from=null,expiring=false,compEligible=false;
   const sourceTeam=anywhere(s,player.id);
   if(sourceTeam>=0){
    const roster=s.teams[sourceTeam],found=roster&&roster.find(q=>q&&q.id===player.id);
    if(sourceTeam===club){if(!found||found.retired||Number(found.years)!==0)return {ok:false,reason:'already-on-club'};}
    else if(!found||found.retired||Number(found.years)>0)return {ok:false,reason:'player-under-contract'};
    from=sourceTeam;expiring=true;
   }else if(sourceTeam===-2){
    if(player.retired||Number(player.years)<=0)return {ok:false,reason:'expired-free-agent'};
    from=originOf(s,I,player);
    // Only genuine expiring free agents earn compensatory picks for a lost club.
    // Waived, cut and practice-squad players carry ineligibility flags.
    compEligible=from!=null&&!player.rbWasWaived&&!player.rbWasCut&&!player.rbFromPracticeSquad&&!player.rbWaiverClaim;
   }else{
    // A practice-squad or waiver player cannot be signed as a free agent.
    for(const key of Object.keys(I.practiceSquad||{}))if((I.practiceSquad[key]||[]).some(q=>q&&q.id===player.id))return {ok:false,reason:'on-practice-squad'};
    if(I.waiverWire.some(w=>w&&w.player&&w.player.id===player.id))return {ok:false,reason:'on-waivers'};
    return {ok:false,reason:'unavailable'};
   }
   if(expiring&&from!=null&&from!==club)compEligible=true;
   const active=activeRoster(s.teams[club]||[]),incoming=Object.assign({},player,{years,salary});
   let cut=null;
   if(contract&&contract.releaseId!=null){
    cut=active.find(q=>q&&q.id===contract.releaseId);
    if(!cut||starterSet(s,club).has(cut.id))return {ok:false,reason:'release-must-be-a-reserve'};
   }
   const base=cut?active.filter(q=>q!==cut):active;
   if(!fitAdd(s,club,base,incoming))return {ok:false,reason:'cap-or-roster'};
   if(expiring){
    const roster=s.teams[sourceTeam],i=roster.findIndex(q=>q&&q.id===player.id);if(i>=0)roster.splice(i,1);delete I.depth[sourceTeam];
   }else{
    const m=marketRemove(s,player.id);if(!m)return {ok:false,reason:'unavailable'};
   }
   if(cut)placeOnWaivers(s,club,cut,'FREE AGENCY');
   const signed=Object.assign({},player,terms,{rbLastClub:club,rbSignedViaFA:true,rbFaLogged:true,rbSignedYear:Number(s.year)||1,rbSignedWeek:Number(s.week)||0});
   delete signed.rbPracticeSquad;delete signed.rbPSClub;delete signed.rbPSYear;delete signed.rbPSSalary;
   delete signed.rbWasWaived;delete signed.rbWasCut;delete signed.rbFromPracticeSquad;delete signed.rbWaiverClaim;
   s.teams[club].push(signed);
   delete I.depth[club];
   I.faOrigins[signed.id]=club;
   logFa(s,I,signed,from,club,years,salary,from!=null&&from!==club?'move':'retain');
   if(compEligible&&from!=null&&from!==club)recordFaMove(s,I,signed,from,club,terms,'fa');
   count(I,'faSignings');
   addTx(I,{year:s.year,week:s.week,type:'fa',club,to:null,player:signed.id,text:'FREE AGENCY: '+clubName(s,club)+' signed '+signed.name+' ('+signed.pos+', '+signed.ovr+' OVR) to a '+years+'-year $'+salary+'M contract'+(from!=null&&from!==club?' after leaving '+clubName(s,from):'')+'.'});
   return {ok:true,player:signed,from,years,salary};
  }
  function maybeCpuFreeAgency(s){
   const I=ensure(s),phase=String(s.phase||'');
   if(phase==='season'&&(Number(s.week)<1||Number(s.week)>18))return 0;
   if(phase==='renew'&&s.rbOffMarket)return 0; // Native offseason market owns this window.
   if(phase!=='season'&&phase!=='renew')return 0;
   const key=Number(s.year)+':'+Number(s.week)+':'+phase;
   if(I.faWeek===key)return 0;I.faWeek=key;
   const rng=rngFor(s,'fa:'+key),user=Number(s.user),pendingId=s.rbMarketOffer?.id;
   const pool=[],seen=new Set();
   function addPool(p,team){
    if(!p||p.id==null||seen.has(p.id)||p.retired||p.id===pendingId)return;
    if(team===user&&phase==='renew')return; // Keep the human club's expiring contracts under user control.
    seen.add(p.id);pool.push({p,team});
   }
   if(phase==='renew'){
    for(let c=0;c<32;c++){
     if(c===user)continue;
     for(const p of s.teams[c]||[])if(p&&!p.retired&&Number(p.years)===0)addPool(p,c);
    }
   }
   for(const p of s.market||[])if(p&&!p.retired&&Number(p.years)>0)addPool(p,-2);
   if(!pool.length)return 0;
   const maxSignings=phase==='renew'?10:2;
   const bids=[];
   for(const item of pool){
    const p=item.p,pos=p.pos,age=Number(p.age)||25,ovr=Number(p.ovr)||0;
    if(age>=34||ovr<58)continue;
    let best=null;
    for(let club=0;club<32;club++){
     if(club===user)continue;
     const roster=s.teams[club];if(!Array.isArray(roster))continue;
     const active=activeRoster(roster);
     if(item.team===club&&phase==='season')continue;
     const needs=needsOf(s,active),missing=needs.includes(pos),weak=weakestStarter(s,club,pos),upgrade=ovr-weak;
     if(!missing&&upgrade<(p.pos==='QB'?2:3))continue;
     const years=termYears(p),salary=faSalary(s,p,years)+(age<=27&&ovr>=84?1:0);
     const incoming=Object.assign({},p,{years,salary});
     let cut=null;
     if(active.length>=30){
      cut=releaseReserveForRoom(s,I,club,active,incoming);
      if(!cut)continue;
     }else if(!fitAdd(s,club,active,incoming))continue;
     const interest=(missing?70+ovr:24+upgrade*2.2)+(pos==='QB'&&missing?18:0)+(phase==='renew'&&item.team===club?6:0)-salary*0.8+years*1.5+rng()*5;
     const bid={club,item,years,salary,cutId:cut?cut.id:null,score:interest};
     if(!best||bid.score>best.score)best=bid;
    }
    if(best)bids.push(best);
   }
   bids.sort((a,b)=>b.score-a.score||a.club-b.club||a.item.p.id-b.item.p.id);
   let signed=0;const usedPlayers=new Set(),clubCounts={};
   for(const bid of bids){
    if(signed>=maxSignings)break;
    const p=bid.item.p;
    if(usedPlayers.has(p.id))continue;
    const club=bid.club;
    if((clubCounts[club]||0)>=2)continue;
    const res=executeFreeAgencySigning(s,club,p,{years:bid.years,salary:bid.salary,releaseId:bid.cutId});
    if(!res.ok)continue;
    usedPlayers.add(p.id);clubCounts[club]=(clubCounts[club]||0)+1;signed++;
   }
   return signed;
  }
  function reconcileNativeFreeAgents(s,oldBase,newYear){
   // Catch free-agent moves made through the native market screens: a player
   // whose club changed without a trade or draft is charged to the ledger.
   const I=ensure(s);if(!oldBase)return 0;let added=0;
   // Remember where settled free agents came from so later CPU bids can award
   // compensatory picks to the club that lost them.
   for(const p of s.market||[]){
    const b=oldBase[p.id];
    if(!b||!Number.isInteger(Number(b.club)))continue;
    if(p.rbWasWaived||p.rbWasCut||p.rbFromPracticeSquad)continue;
    if(p.rbLastClub==null)p.rbLastClub=Number(b.club);
    I.faOrigins[p.id]=Number(b.club);
   }
   const traded=new Set();
   for(const t of Array.isArray(s.rbTrades)?s.rbTrades:[])for(const x of [].concat(t&&t.give||[],t&&t.get||[]))if(x&&x.id!=null)traded.add(x.id);
   for(const t of I.trades||[]){if(t&&t.player&&t.player.id!=null)traded.add(t.player.id);}
   for(let club=0;club<32;club++){
    for(const p of activeRoster(s.teams[club]||[])){
     const b=oldBase[p.id];if(!b||!Number.isInteger(Number(b.club)))continue;
     const from=Number(b.club);if(from===club||traded.has(p.id))continue;
     if(p.rbFaLogged===true||p.rbWaiverClaim===true)continue;
     const exists=I.compLedger.some(e=>e&&e.playerId===p.id&&Number(e.year)===Number(newYear)&&e.from===from&&e.to===club);
     if(exists)continue;
     recordFaMove(s,I,p,from,club,{years:Number(p.years)||1,salary:Number(p.salary)||0},'native-fa');added++;
     logFa(s,I,p,from,club,Number(p.years)||1,Number(p.salary)||0,'move');count(I,'faSignings');
    }
   }
   return added;
  }
  function computeCompPicks(s){
   const I=ensure(s),year=Number(s.year)||1;
   if(I.compYear===year)return I.compPicks.filter(c=>Number(c.year)===year&&c.awarded);
   I.compYear=year;
   const entries=I.compLedger.filter(e=>e&&Number(e.year)===year&&!e.applied);
   if(!entries.length)return [];
   const value=e=>Math.max(1,round(((Number(e.ovr)||60)-55)/5));
   const losses={},gains={};
   for(const e of entries){
    if(e.from==null||e.to==null||e.from===e.to)continue;
    const v=value(e);
    (losses[e.from]=losses[e.from]||{total:0,list:[]}).total+=v;losses[e.from].list.push(e);
    (gains[e.to]=gains[e.to]||{total:0,list:[]}).total+=v;gains[e.to].list.push(e);
   }
   const awarded=[];let total=0;
   const clubs=Object.keys(losses).map(Number).sort((a,b)=>(losses[b].total-(gains[b]?.total||0))-(losses[a].total-(gains[a]?.total||0))||a-b);
   for(const club of clubs){
    if(total>=COMP_MAX)break;
    const gained=gains[club]?.total||0;
    let credit=losses[club].total-gained;
    if(credit<1)continue;
    const list=losses[club].list.slice().sort((a,b)=>value(b)-value(a)||b.ovr-a.ovr||a.playerId-b.playerId);
    let mine=0;
    for(const e of list){
     if(credit<1||mine>=4||total>=COMP_MAX)break;
     const v=value(e);
     let rd=0;
     if(credit>=12&&v>=8)rd=3;else if(credit>=7&&v>=5)rd=4;else if(credit>=4&&v>=3)rd=5;else if(credit>=2)rd=6;else if(credit>=1)rd=7;
     if(!rd){credit-=v;continue;}
     const pick={year,round:rd,club,playerId:e.playerId,name:e.name,ovr:Number(e.ovr)||0,reason:'lost '+e.name,from:e.from,to:e.to,awarded:true};
     awarded.push(pick);I.compPicks.push(pick);mine++;total++;count(I,'compPicksAwarded');
     credit-=Math.max(1,round(v/2));
    }
   }
   for(const e of entries)e.applied=true;
   // Keep the ledger small: applied entries from older seasons are dropped.
   I.compLedger=I.compLedger.filter(e=>e&&!e.applied||Number(e.year)>=year).slice(0,COMP_LEDGER_MAX);
   I.compPicks=I.compPicks.filter(c=>c&&Number(c.year)>=year&&c.awarded).slice(-160);
   if(awarded.length){
    addTx(I,{year,week:Number(s.week)||0,type:'comp',club:null,text:'COMPENSATORY PICKS: '+awarded.map(c=>clubName(s,c.club)+' R'+c.round).join(', ')+'.'});
    addNews(I,{year,week:Number(s.week)||0,category:'frontoffice',tag:'comp:'+year,headline:'COMPENSATORY PICKS: '+awarded.length+' awarded for '+year,body:'The league awarded '+awarded.length+' compensatory pick'+(awarded.length===1?'':'s')+' for free agents lost last season: '+awarded.map(c=>clubName(s,c.club)+' (Round '+c.round+', '+c.reason+')').join('; ')+'.'});
   }
   return awarded;
  }

  // ---- fifth-year options and transition tags ---------------------------
  function fifthYearSalary(s,p){
   const ovr=Number(p.ovr)||70,top10=Number(p.rbDraftOverall)>=0&&Number(p.rbDraftOverall)<10;
   return Math.max(Number(p.salary)||1,round(ovr*0.17+(top10?2:0)));
  }
  function fifthYearOptions(s){
   const I=ensure(s),year=Number(s.year)||1,out=[];
   for(let club=0;club<32;club++)for(const p of activeRoster(s.teams[club]||[])){
    if(Number(p.rbDraftRound)!==1||Number(p.years)!==1)continue;
    if(Number(p.rbRookieSeason)+2!==year)continue;
    out.push({club,player:p,salary:fifthYearSalary(s,p),optionYear:year,decided:p.rbOptionYear===year,
     exercised:p.rbOptionYear===year&&p.years>=2,declined:!!p.rbOptionDeclined,user:club===Number(s.user)});
   }
   return out;
  }
  function exerciseFifthYearOption(s,club,playerId,exercise){
   if(!s||!Number.isInteger(club)||club<0||club>31)return {ok:false,reason:'bad-club'};
   const I=ensure(s),year=Number(s.year)||1,roster=s.teams[club],p=(roster||[]).find(q=>q&&q.id===playerId);
   if(!p||p.retired||Number(p.rbDraftRound)!==1||Number(p.years)!==1||Number(p.rbRookieSeason)+2!==year||Number(p.rbOptionYear)===year)return {ok:false,reason:'not-eligible'};
   const salary=fifthYearSalary(s,p);
   if(exercise){
    const active=activeRoster(roster);
    if(!fitSalary(s,club,active,Number(p.salary)||0,salary))return {ok:false,reason:'cap'};
    p.years=2;p.salary=salary;p.rbFifthYearOption=true;p.rbOptionYear=year;
   }else{p.rbOptionDeclined=true;p.rbOptionYear=year;}
   I.optionLog.unshift({year,club,playerId:p.id,name:p.name,pos:p.pos,ovr:p.ovr,salary,exercise:!!exercise});
   while(I.optionLog.length>40)I.optionLog.pop();
   count(I,exercise?'fifthYearExercised':'fifthYearDeclined');
   addTx(I,{year,week:Number(s.week)||0,type:'option',club,player:p.id,text:(exercise?'FIFTH-YEAR OPTION: ':'OPTION DECLINED: ')+clubName(s,club)+(exercise?' exercised the fifth-year option on ':' declined the fifth-year option for ')+p.name+' ('+p.pos+', '+p.ovr+' OVR)'+(exercise?' at $'+salary+'M.':'.')});
   return {ok:true,player:p,salary,exercise:!!exercise};
  }
  function manageFifthYearOptions(s){
   const I=ensure(s),year=Number(s.year)||1;
   if(String(s.phase)!=='renew')return {exercised:0,declined:0,pending:0};
   if(I.optionYear===year)return {exercised:0,declined:0,pending:fifthYearOptions(s).filter(o=>o.user&&!o.decided).length};
   I.optionYear=year;let exercised=0,declined=0,pending=0;
   for(const opt of fifthYearOptions(s)){
    if(opt.decided)continue;
    if(opt.user){pending++;continue;}
    const p=opt.player,roster=s.teams[opt.club],active=activeRoster(roster);
    const reasons=[],ovr=Number(p.ovr)||0;
    if(ovr<82)reasons.push('production');
    else if(Number(p.age)>=29&&ovr<88)reasons.push('age');
    else if(opt.salary>15&&ovr<87)reasons.push('price');
    const fit=fitSalary(s,opt.club,active,Number(p.salary)||0,opt.salary);
    if(!fit)reasons.push('cap');
    if(reasons.length){if(exerciseFifthYearOption(s,opt.club,p.id,false).ok)declined++;}
    else if(exerciseFifthYearOption(s,opt.club,p.id,true).ok)exercised++;
   }
   if(pending)addNews(I,{year,week:Number(s.week)||0,category:'frontoffice',tag:'optionpending:'+year,club:Number(s.user),headline:'FIFTH-YEAR OPTIONS: '+pending+' decision'+(pending===1?'':'s')+' due',body:clubName(s,s.user)+' have '+pending+' first-round pick'+(pending===1?'':'s')+' eligible for a fifth-year option. Open the Dynasty front office to exercise or decline.'});
   return {exercised,declined,pending};
  }
  function franchiseSalary(p){return Math.max(Number(p.salary)||1,round((Number(p.ovr)||80)*0.16));}
  function transitionSalary(p){return Math.max(Number(p.salary)||1,round((Number(p.ovr)||80)*0.13));}
  function applyTransitionTag(s,club,playerId){
   if(!s||!Number.isInteger(club)||club<0||club>31)return {ok:false,reason:'bad-club'};
   const I=ensure(s),year=Number(s.year)||1,roster=s.teams[club],p=(roster||[]).find(q=>q&&q.id===playerId);
   if(!p||p.retired||Number(p.years)!==0)return {ok:false,reason:'not-expiring'};
   const already=(roster||[]).some(q=>q&&q.rbTransitionTagged&&Number(q.rbTagYear)===year);
   if(already)return {ok:false,reason:'transition-tag-used'};
   const salary=transitionSalary(p),active=activeRoster(roster);
   if(!fitSalary(s,club,active,0,salary))return {ok:false,reason:'cap'};
   p.years=1;p.salary=salary;p.rbTransitionTagged=true;p.rbTagType='transition';p.rbTagYear=year;
   I.tagLog.unshift({year,club,playerId:p.id,name:p.name,pos:p.pos,ovr:p.ovr,salary,type:'transition'});
   while(I.tagLog.length>40)I.tagLog.pop();
   count(I,'transitionTags');
   addTx(I,{year,week:Number(s.week)||0,type:'tag',club,player:p.id,text:'TRANSITION TAG: '+clubName(s,club)+' retained '+p.name+' ('+p.pos+', '+p.ovr+' OVR) on a one-year $'+salary+'M transition tender.'});
   addNews(I,{year,week:Number(s.week)||0,category:'frontoffice',tag:'transition:'+year+':'+club,club,player:p.id,headline:'TRANSITION TAG: '+clubName(s,club)+' tender '+p.name,body:clubName(s,club)+' used the transition tag on '+p.name+' ('+p.pos+', '+p.ovr+' OVR). The one-year tender pays $'+salary+'M and keeps him off the open market.'});
   return {ok:true,player:p,salary};
  }
  function manageCpuTags(s){
   if(String(s.phase)!=='renew')return 0;
   const I=ensure(s),year=Number(s.year)||1,key='tag:'+year;
   if(I.tagYear===key)return 0;I.tagYear=key;
   let tagged=0;
   for(let club=0;club<32;club++){
    if(club===Number(s.user))continue;
    const roster=s.teams[club];if(!Array.isArray(roster))continue;
    const expiring=roster.filter(p=>p&&!p.retired&&Number(p.years)===0).sort((a,b)=>Number(b.ovr)-Number(a.ovr)||a.id-b.id);
    if(!expiring.length)continue;
    // Franchise tag: the best expiring star at the higher tender.
    const top=expiring[0];
    if(Number(top.ovr)>=78){
     const salary=franchiseSalary(top),active=activeRoster(roster);
     if(fitSalary(s,club,active,0,salary)){
      top.years=1;top.salary=salary;top.rbTagged=true;top.rbTagType='franchise';top.rbTagYear=year;tagged++;
      I.tagLog.unshift({year,club,playerId:top.id,name:top.name,pos:top.pos,ovr:top.ovr,salary,type:'franchise'});
      addTx(I,{year,week:Number(s.week)||0,type:'tag',club,player:top.id,text:'FRANCHISE TAG: '+clubName(s,club)+' keep '+top.name+' ('+top.pos+', '+top.ovr+' OVR) on a one-year $'+salary+'M tag instead of losing him in the draft.'});
      addNews(I,{year,week:Number(s.week)||0,category:'frontoffice',tag:'tag:'+year+':'+club,club,player:top.id,headline:'FRANCHISE TAG: '+clubName(s,club)+' retain '+top.name,body:clubName(s,club)+' tagged '+top.name+' ('+top.pos+', '+top.ovr+' OVR). The one-year $'+salary+'M contract keeps him off the draft market and raises the club cap hit.'});
     }
    }
    // Transition tag: a second expiring starter at the lower one-year tender.
    if(!roster.some(p=>p&&p.rbTransitionTagged&&Number(p.rbTagYear)===year)){
     const next=expiring.find(p=>Number(p.years)===0&&Number(p.ovr)>=73&&p!==top);
     if(next){
      const res=applyTransitionTag(s,club,next.id);
      if(res.ok)tagged++;
     }
    }
   }
   while(I.tagLog.length>40)I.tagLog.pop();
   return tagged;
  }

  // ---- composite draft schedule, compensatory picks and draft-day trades ----
  let schedS=null,schedKey='',schedValue=null;
  function draftSchedule(s){
   if(!s||!Array.isArray(s.order)||s.order.length!==32)return null;
   const I=s[KEY],year=Number(s.year)||1;
   const comps=(I&&Array.isArray(I.compPicks)?I.compPicks:[]).filter(c=>c&&Number(c.year)===year&&c.awarded&&Number(c.round)>=1&&Number(c.round)<=7);
   const key=year+'/'+String(s.phase||'')+'/'+s.order.join(',')+'/'+(Array.isArray(s.rbPickTrades)?s.rbPickTrades.map(t=>t&&(t.year+':'+t.round+':'+t.club+':'+t.owner)).join('|'):'')+'/'+comps.map(c=>c.round+':'+c.club+':'+c.ovr+':'+c.playerId).join('|');
   if(schedS===s&&schedKey===key)return schedValue;
   const slots=[];
   for(let r=1;r<=7;r++){
    for(let k=0;k<32;k++){
     const club=Number(s.order[k]);if(!Number.isInteger(club)||club<0||club>31)continue;
     slots.push({round:r,club,owner:pickOwner(s,club,year,r),slot:k,type:'regular'});
    }
    const rows=comps.filter(c=>Number(c.round)===r).sort((a,b)=>Number(a.club)-Number(b.club)||(Number(b.ovr)||0)-(Number(a.ovr)||0)||a.playerId-b.playerId);
    for(const c of rows){const club=Number(c.club);if(club>=0&&club<32)slots.push({round:r,club,owner:club,slot:32,type:'comp',playerId:c.playerId,reason:c.reason});}
   }
   schedS=s;schedKey=key;schedValue=slots;
   return slots;
  }
  function draftPickCount(s){
   const slots=draftSchedule(s);
   if(slots){const I=ensure(s);if(Array.isArray(s.order)&&s.order.length===32&&Number(s.phase)==='draft')I.lastDraftOrder=s.order.slice();return slots.length;}
   return 224;
  }
  function draftClock(s,i){
   const slots=draftSchedule(s);if(!slots)return null;
   const slot=slots[Number(i)];return slot&&Number.isInteger(slot.owner)?slot.owner:null;
  }
  function draftRoundFor(s,i){const slots=draftSchedule(s);const slot=slots&&slots[Number(i)];return slot?slot.round:0;}
  function draftReserveExtra(s,club){
   if(!s)return 0;
   const I=ensure(s),year=Number(s.year)||1,target=club==null?Number(s.user):Number(club),C=core();
   const comps=(I.compPicks||[]).filter(c=>c&&c.awarded&&Number(c.year)===year&&Number(c.club)===target);
   if(!comps.length)return 0;
   let total=0;
   for(const c of comps){
    let wage=1;
    try{const slot=Math.min(223,Math.max(0,(Number(c.round)-1)*32+31));const v=C&&typeof C.pickSalary==='function'?Number(C.pickSalary(s,slot)):NaN;if(Number.isFinite(v)&&v>=0)wage=v;}catch(_){}
    total+=wage;
   }
   return round(total*100)/100;
  }
  function ownedPick(s,club,year,round,afterSlot){
   const slots=Number(year)===Number(s.year)&&Number(s.phase)==='draft'?draftSchedule(s):null;
   for(let orig=0;orig<32;orig++){
    if(pickOwner(s,orig,year,round)!==Number(club))continue;
    if(slots&&afterSlot!=null){
     const idx=slots.findIndex(x=>x.type==='regular'&&Number(x.slot)===orig&&Number(x.round)===Number(round));
     if(idx>=0&&idx<=Number(afterSlot))continue;
    }
    return {year:Number(year),round:Number(round),club:orig};
   }
   return null;
  }
  function setPickOwner(s,pick,owner){
   const year=Number(pick.year),round=Number(pick.round),club=Number(pick.club),to=Number(owner);
   s.rbPickTrades=Array.isArray(s.rbPickTrades)?s.rbPickTrades:[];
   const list=s.rbPickTrades.filter(t=>t&&Number(t.year)===year&&Number(t.round)===round&&Number(t.club)===club);
   if(list.length){for(const t of list)t.owner=to;}
   else s.rbPickTrades.push({year,round,club,owner:to});
   return {year,round,club,owner:to};
  }
  function draftPickValue(s,roundNo,rank,year){
   const bases=[0,1000,490,250,125,60,28,12],base=bases[Number(roundNo)]||10;
   const within=Number(roundNo)===1?1-0.42*(Number(rank||0)/31):1-0.25*(Number(rank||0)/31);
   const future=Math.pow(0.78,Math.max(0,Number(year)-Number(s.year)));
   return base*within*future;
  }
  function executeDraftTrade(s,trade,opts){
   if(!s||!trade)return {ok:false,reason:'bad-trade'};
   if(String(s.phase)!=='draft')return {ok:false,reason:'not-draft'};
   const I=ensure(s),user=Number(s.user),seller=Number(trade.seller),buyer=Number(trade.buyer),year=Number(s.year)||1;
   if(!Number.isInteger(seller)||!Number.isInteger(buyer)||seller<0||seller>31||buyer<0||buyer>31||seller===buyer)return {ok:false,reason:'bad-clubs'};
   if(seller===user||buyer===user)return {ok:false,reason:'user-club'};
   const slots=draftSchedule(s);if(!slots)return {ok:false,reason:'no-order'};
   const pickIndex=Number(trade.pickIndex);if(!Number.isInteger(pickIndex)||pickIndex!==Number(s.pick))return {ok:false,reason:'pick-not-on-clock'};
   const slot=slots[pickIndex];if(!slot||slot.type!=='regular'||slot.owner!==seller)return {ok:false,reason:'seller-not-on-clock'};
   const currentPick={year,round:slot.round,club:slot.club};
   const currentValue=draftPickValue(s,slot.round,slot.slot,year);
   const buyerPick=trade.buyerPick;
   if(!buyerPick||Number(buyerPick.year)!==year||Number(buyerPick.round)!==slot.round)return {ok:false,reason:'bad-swap'};
   const buyerKey={year,round:Number(buyerPick.round),club:Number(buyerPick.club)};
   if(!Number.isInteger(buyerKey.club)||buyerKey.club<0||buyerKey.club>31||pickOwner(s,buyerKey.club,year,buyerKey.round)!==buyer)return {ok:false,reason:'buyer-does-not-hold-swap'};
   const buyerIdx=slots.findIndex(x=>x.type==='regular'&&Number(x.round)===buyerKey.round&&Number(x.club)===buyerKey.club);
   if(buyerIdx<0||buyerIdx<=pickIndex)return {ok:false,reason:'swap-pick-already-made'};
   const future=trade.futurePicks||[];
   if(future.length>3)return {ok:false,reason:'too-many-future-picks'};
   const seen=new Set(),cleaned=[];
   for(const fp of future){
    const py=Number(fp&&fp.year),pr=Number(fp&&fp.round),pc=Number(fp&&fp.club);
    if(!Number.isInteger(py)||py<year+1||py>year+2||!Number.isInteger(pr)||pr<1||pr>7||!Number.isInteger(pc)||pc<0||pc>31)return {ok:false,reason:'bad-future-pick'};
    const k=py+':'+pr+':'+pc;if(seen.has(k))return {ok:false,reason:'duplicate-pick'};seen.add(k);
    if(pickOwner(s,pc,py,pr)!==buyer)return {ok:false,reason:'buyer-does-not-hold-future-pick'};
    cleaned.push({year:py,round:pr,club:pc});
   }
   const incomingValue=draftPickValue(s,buyerKey.round,buyerIdx%32,year)+cleaned.reduce((n,p)=>n+draftPickValue(s,p.round,p.club%32,p.year),0);
   const needRatio=opts&&Number(opts.minRatio)||0.90;
   if(incomingValue+0.001<currentValue*needRatio)return {ok:false,reason:'package-too-small'};
   // Mutate only after every validation has passed.
   setPickOwner(s,currentPick,buyer);
   setPickOwner(s,buyerKey,seller);
   for(const fp of cleaned)setPickOwner(s,fp,seller);
   // The seller now owns the buyer's original slot, so reading ownership back proves the package.
   const entry={year,week:Number(s.week)||0,pick:pickIndex,round:slot.round,seller,buyer,
    prospect:trade.prospect?{id:trade.prospect.id,name:trade.prospect.name,pos:trade.prospect.pos,ovr:trade.prospect.ovr}:null,
    currentPick,swapPick:buyerKey,futurePicks:cleaned.slice(),
    incomingValue:round(incomingValue),currentValue:round(currentValue),
    text:'DRAFT TRADE: '+clubName(s,buyer)+' moved up to pick '+slot.round+'.'+(pickIndex+1)+' in exchange for '+clubName(s,seller)+' receiving pick '+slot.round+'.'+(buyerIdx+1)+' and '+(cleaned.length?cleaned.map(p=>p.year+' R'+p.round).join(', '):'no future picks')+'.'};
   I.draftTrades.unshift(entry);while(I.draftTrades.length>DRAFT_TRADE_MAX)I.draftTrades.pop();
   count(I,'draftTrades');count(I,'draftTradePicks',cleaned.length+1);
   const years=new Set([buyerKey.year,year].concat(cleaned.map(p=>p.year)));
   if(years.size>=2)count(I,'multiYearDraftTrades');
   addTx(I,{year,week:Number(s.week)||0,type:'draft-trade',club:buyer,to:seller,player:trade.prospect?trade.prospect.id:null,text:entry.text});
   addNews(I,{year,week:Number(s.week)||0,category:'trades',tag:'drafttrade:'+year+':'+pickIndex,club:buyer,player:trade.prospect?trade.prospect.id:null,
    headline:'DRAFT TRADE: '+clubName(s,buyer)+' move up for '+(trade.prospect?trade.prospect.name:'the pick'),body:entry.text+(trade.prospect?' '+clubName(s,buyer)+' are targeting '+trade.prospect.name+' ('+trade.prospect.pos+', '+trade.prospect.ovr+' OVR).':'')});
   return {ok:true,entry};
  }
  function draftDayCpuTrades(s,force){
   if(!s||String(s.phase)!=='draft')return null;
   const I=ensure(s),user=Number(s.user),year=Number(s.year)||1,pickIndex=Number(s.pick);
   const slots=draftSchedule(s);if(!slots)return null;
   const slot=slots[pickIndex];if(!slot||slot.type!=='regular')return null;
   const seller=slot.owner;if(seller===user||seller<0||seller>31)return null;
   if(slot.round>4)return null;
   const key=year+':'+pickIndex;
   if(I.draftTradePick===key)return null;
   const draftCount=Number(I.draftTradeCountYear)===year?Number(I.draftTradeCount)||0:0;
   if(draftCount>=5)return null;
   const prospect=Array.isArray(s.board)&&s.board.length?s.board[0]:null;if(!prospect)return null;
   const rng=rngFor(s,'drafttrade:'+key);
   const chance=slot.round<=2?0.24:0.12;
   if(!force&&rng()>=chance)return null;
   if(!force&&Number(prospect.ovr)<70)return null;
   I.draftTradePick=key;
   const sellerActive=activeRoster(s.teams[seller]||[]),sellerNeeds=needsOf(s,sellerActive);
   const sellerWeak=weakestStarter(s,seller,prospect.pos);
   const sellerLovesIt=sellerNeeds.includes(prospect.pos)&&Number(prospect.ovr)>=sellerWeak-1;
   if(sellerLovesIt&&!force)return null;
   // Find a CPU buyer picking later in this round who has a clear need at the prospect's position.
   const buyers=[];
   for(let buyer=0;buyer<32;buyer++){
    if(buyer===seller||buyer===user)continue;
    const roster=s.teams[buyer];if(!Array.isArray(roster))continue;
    const active=activeRoster(roster),needs=needsOf(s,active);
    const weak=weakestStarter(s,buyer,prospect.pos);
    if(!needs.includes(prospect.pos)&&Number(prospect.ovr)<weak+2)continue;
    const buyerPick=ownedPick(s,buyer,year,slot.round,pickIndex);
    if(!buyerPick)continue;
    // Buyer's swap pick must belong to a later slot in this round.
    const bIdx=slots.findIndex(x=>x.type==='regular'&&Number(x.round)===slot.round&&Number(x.club)===buyerPick.club);
    if(bIdx<=pickIndex)continue;
    let f1=ownedPick(s,buyer,year+1,1,pickIndex),f2=ownedPick(s,buyer,year+1,2,pickIndex),f3=ownedPick(s,buyer,year+2,2,pickIndex),f4=ownedPick(s,buyer,year+2,3,pickIndex);
    // Remove any duplicate selections between candidate rounds.
    const future=[];
    function addFuture(fp){if(fp&&!future.some(x=>x.year===fp.year&&x.round===fp.round&&x.club===fp.club))future.push(fp);}
    if(slot.round<=1){addFuture(f1);addFuture(f3);addFuture(f4);}
    else {addFuture(f2);addFuture(f4);}
    if(!future.length)continue;
    const currentValue=draftPickValue(s,slot.round,slot.slot,year);
    const swapValue=draftPickValue(s,slot.round,bIdx%32,year);
    let total=swapValue,chosen=[];
    // Add future picks from the farthest year first so the deal has multi-year picks whenever possible.
    const ordered=future.slice().sort((a,b)=>b.year-a.year||b.round-a.round);
    for(const fp of ordered){chosen.push(fp);total+=draftPickValue(s,fp.round,fp.club%32,fp.year);if(total>=currentValue*1.04)break;}
    if(total<currentValue*1.04)continue;
    // Do not let a buyer mortgage an absurd surplus for a late-round pick.
    if(total>currentValue*2.6+150&&chosen.length>1){chosen=chosen.slice(0,1);total=swapValue+draftPickValue(s,chosen[0].round,chosen[0].club%32,chosen[0].year);if(total<currentValue*1.04)continue;}
    buyers.push({buyer,buyerPick,futurePicks:chosen,total});
   }
   if(!buyers.length)return null;
   buyers.sort((a,b)=>b.total-a.total||a.buyer-b.buyer);
   const choice=buyers[0];
   // If the buyer already owns a later pick in the round, swap with it; otherwise swap with the buyer's own slot.
   const trade={pickIndex,seller,buyer:choice.buyer,buyerPick:choice.buyerPick,futurePicks:choice.futurePicks,prospect};
   const res=executeDraftTrade(s,trade,{minRatio:0.90});
   if(!res.ok)return null;
   I.draftTradeCountYear=year;I.draftTradeCount=draftCount+1;
   return res.entry;
  }
  function beforeDraftPick(s,index){
   if(!s||String(s.phase)!=='draft')return null;
   if(Number.isInteger(index)&&Number(index)!==Number(s.pick))return null;
   return draftDayCpuTrades(s,false);
  }

  // ---- season / offseason entry points called by Dynasty Intelligence ----
  function annotateDraftClass(s){
   const I=ensure(s),year=Number(s.year)||1,picks=Array.isArray(s.picks)?s.picks:[];
   const before=Math.max(0,year-1);let tagged=0;
   for(const row of picks){
    if(!Array.isArray(row))continue;
    const overall=Number(row[0]),club=Number(row[1]),id=row[2],found=findPlayer(s,id);
    if(!found||!Number.isInteger(overall)||overall<0||overall>320)continue;
    const p=found.player;
    p.rbRookieSeason=year;p.rbDraftOverall=overall;p.rbDraftRound=Math.floor(overall/32)+1;p.rbDraftClub=club;p.rbDraftYear=before;
    tagged++;
   }
   return tagged;
  }
  function frontOfficeReport(s){
   const I=ensure(s);return {
    practiceSquad:I.practiceSquad,waiverWire:I.waiverWire,compPicks:I.compPicks.filter(c=>c.year>=Number(s.year)),
    faLog:I.faLog.slice(0,20),draftTrades:I.draftTrades.slice(0,12),optionLog:I.optionLog.slice(0,12),
    tagLog:I.tagLog.slice(0,12),fifthYearOptions:fifthYearOptions(s),counts:I.foCounts
   };
  }
  return {PS_LIMIT,waiverOrder,placeOnWaivers,processWaivers,claimWaiver,signPracticeSquad,promotePracticeSquad,demoteToPracticeSquad,
   manageCpuPracticeSquads,promotePracticeSquadPlayers,agePracticeSquads,trimMarket,executeFreeAgencySigning,maybeCpuFreeAgency,
   reconcileNativeFreeAgents,computeCompPicks,fifthYearOptions,exerciseFifthYearOption,manageFifthYearOptions,applyTransitionTag,
   manageCpuTags,draftSchedule,draftPickCount,draftClock,draftRoundFor,draftReserveExtra,draftPickValue,ownedPick,setPickOwner,executeDraftTrade,
   draftDayCpuTrades,beforeDraftPick,annotateDraftClass,frontOfficeReport,faSalary,fifthYearSalary};
 }
 root.RBC27FrontOfficeCore={attach,version:1};
 root.RBUFrontOfficeCore=root.RBC27FrontOfficeCore;
})(typeof window!=='undefined'?window:globalThis);
