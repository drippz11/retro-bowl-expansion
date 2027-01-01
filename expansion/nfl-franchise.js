/* NFL Franchise Central foundation. Reads the live native NFL league state
   through RBC27ProLeague / RBC27FranchiseCore. No engine or save replacement. */
(function(root){
 'use strict';
 const KEY='rb_expansion_franchise_v1', LEGACY_KEY='rbu-franchise-prefs-v1';
 const $=v=>v&&typeof v==='object';
 const roleDefs=[
  {id:'head-coach',name:'Head Coach',desc:'Runs the team, depth chart, game day and staff. Can delegate front-office work.',authority:{roster:true,contracts:true,cap:true,depthChart:true,gameday:true,coachingStaff:true,scouting:false,draft:true,trades:false,freeAgency:true,finances:false,stadium:false,rules:false},defaultDelegate:['scouting','trades','finances','stadium','media']},
  {id:'offensive-coordinator',name:'Offensive Coordinator',desc:'Controls the offense and offensive depth chart. Front office and league rules are delegated.',authority:{roster:false,contracts:false,cap:false,depthChart:true,gameday:true,coachingStaff:false,scouting:false,draft:false,trades:false,freeAgency:false,finances:false,stadium:false,rules:false},defaultDelegate:['contracts','freeAgency','scouting','drafting','trades','practiceSquad','coachingStaff','stadium','finances','ticketPrices','media']},
  {id:'defensive-coordinator',name:'Defensive Coordinator',desc:'Controls the defense and defensive depth chart. Front office and league rules are delegated.',authority:{roster:false,contracts:false,cap:false,depthChart:true,gameday:true,coachingStaff:false,scouting:false,draft:false,trades:false,freeAgency:false,finances:false,stadium:false,rules:false},defaultDelegate:['contracts','freeAgency','scouting','drafting','trades','practiceSquad','coachingStaff','stadium','finances','ticketPrices','media']},
  {id:'general-manager',name:'General Manager',desc:'Builds the roster: contracts, cap, trades, free agency, scouting and the draft.',authority:{roster:true,contracts:true,cap:true,depthChart:false,gameday:false,coachingStaff:true,scouting:true,draft:true,trades:true,freeAgency:true,finances:false,stadium:false,rules:false},defaultDelegate:['depthCharts','training','practiceSquad','stadium','finances','ticketPrices','media']},
  {id:'team-owner',name:'Team Owner',desc:'Owns finances, stadium, staff and long-term direction. Football operations are delegated.',authority:{roster:false,contracts:false,cap:true,depthChart:false,gameday:false,coachingStaff:true,scouting:false,draft:false,trades:false,freeAgency:false,finances:true,stadium:true,rules:false},defaultDelegate:['contracts','freeAgency','scouting','drafting','trades','depthCharts','practiceSquad','training','media']},
  {id:'owner-gm',name:'Owner and General Manager',desc:'Controls the roster, staff, finances and stadium, with football operations under one desk.',authority:{roster:true,contracts:true,cap:true,depthChart:true,gameday:false,coachingStaff:true,scouting:true,draft:true,trades:true,freeAgency:true,finances:true,stadium:true,rules:false},defaultDelegate:['depthCharts','practiceSquad','training','media']},
  {id:'historical-coach',name:'Historical Coach',desc:'Head coach inside a historical start. Era rules and progression stay tied to the selected year.',authority:{roster:true,contracts:true,cap:true,depthChart:true,gameday:true,coachingStaff:true,scouting:true,draft:true,trades:true,freeAgency:true,finances:true,stadium:true,rules:false},defaultDelegate:['media'],historical:true},
  {id:'custom-coach',name:'Custom Coach',desc:'User-defined authority. Choose every responsibility you want to keep.',authority:{roster:true,contracts:true,cap:true,depthChart:true,gameday:true,coachingStaff:true,scouting:true,draft:true,trades:true,freeAgency:true,finances:true,stadium:true,rules:true},defaultDelegate:[]}
 ];
 const delegates=[
  ['contracts','Contracts'],['freeAgency','Free agency'],['scouting','Scouting'],['drafting','Drafting'],['trades','Trades'],['depthCharts','Depth charts'],['practiceSquad','Practice squad'],['training','Training'],['coachingStaff','Coaching staff'],['stadium','Stadium management'],['finances','Finances'],['ticketPrices','Ticket prices'],['media','Media interactions']
 ];
 const settingsSpec={
  salaryCap:['native','off','modern'],contractComplexity:['classic','detailed'],tradeDifficulty:['easy','normal','realistic','hardcore'],tradeApproval:['none','manual','commissioner'],scoutingDifficulty:['easy','normal','realistic','hard'],
  draftClassType:['auto','connected','historical','generated'],playerDevelopment:['normal','slow','fast'],regression:['normal','slow','fast'],injuryFrequency:['low','normal','high'],coachingCarousel:['bool'],financialManagement:['bool'],relocation:['bool'],expansion:['bool'],
  historicalRules:['historical','modern','custom'],automaticManagement:['bool'],cityView:['bool'],mediaCoverage:['bool'],multiTeamControl:['single','selected','full','commissioner'],eraProgression:['authentic','alternate','sandbox'],galaxyTheme:['bool']
 };
 const baseSettings={salaryCap:'native',contractComplexity:'detailed',tradeDifficulty:'realistic',tradeApproval:'none',scoutingDifficulty:'normal',draftClassType:'connected',playerDevelopment:'normal',regression:'normal',injuryFrequency:'normal',coachingCarousel:true,financialManagement:true,relocation:false,expansion:false,historicalRules:'modern',automaticManagement:false,cityView:true,mediaCoverage:true,multiTeamControl:'single',galaxyTheme:true,eraProgression:'alternate',galaxyTheme:true};
 const presets={
  classic:{name:'CLASSIC',desc:'Traditional Retro Bowl franchise management.',settings:{salaryCap:'native',contractComplexity:'classic',tradeDifficulty:'normal',tradeApproval:'none',scoutingDifficulty:'easy',draftClassType:'auto',playerDevelopment:'normal',regression:'normal',injuryFrequency:'low',coachingCarousel:false,financialManagement:false,relocation:false,expansion:false,historicalRules:'modern',automaticManagement:true,cityView:false,mediaCoverage:true,multiTeamControl:'single',galaxyTheme:true,eraProgression:'alternate',galaxyTheme:true}},
  'madden-classic':{name:'MADDEN CLASSIC',desc:'Deep franchise management inspired by classic football games.',settings:{salaryCap:'native',contractComplexity:'detailed',tradeDifficulty:'normal',tradeApproval:'manual',scoutingDifficulty:'normal',draftClassType:'auto',playerDevelopment:'normal',regression:'normal',injuryFrequency:'normal',coachingCarousel:true,financialManagement:true,relocation:true,expansion:false,historicalRules:'modern',automaticManagement:false,cityView:true,mediaCoverage:true,multiTeamControl:'single',galaxyTheme:true,eraProgression:'alternate',galaxyTheme:true}},
  'head-coach':{name:'HEAD COACH',desc:'Coaching, scouting, preparation and player development.',settings:{salaryCap:'native',contractComplexity:'detailed',tradeDifficulty:'realistic',tradeApproval:'none',scoutingDifficulty:'realistic',draftClassType:'connected',playerDevelopment:'normal',regression:'normal',injuryFrequency:'normal',coachingCarousel:true,financialManagement:true,relocation:false,expansion:false,historicalRules:'modern',automaticManagement:false,cityView:true,mediaCoverage:true,multiTeamControl:'single',galaxyTheme:true,eraProgression:'alternate',galaxyTheme:true}},
  realistic:{name:'REALISTIC',desc:'Balanced NFL roster, financial and gameplay rules.',settings:{...baseSettings}},
  historical:{name:'HISTORICAL',desc:'Year-specific NFL rules, membership and league structure.',settings:{...baseSettings,historicalRules:'historical',eraProgression:'authentic',draftClassType:'historical',tradeDifficulty:'realistic',multiTeamControl:'single'}},
  owner:{name:'OWNER',desc:'Stadium, business, finances and ownership decisions.',settings:{...baseSettings,financialManagement:true,relocation:true,expansion:true,cityView:true,mediaCoverage:true}},
  hardcore:{name:'HARDCORE',desc:'Challenging roster construction, scouting and finances.',settings:{...baseSettings,tradeDifficulty:'hardcore',tradeApproval:'manual',scoutingDifficulty:'hard',salaryCap:'modern',contractComplexity:'detailed',playerDevelopment:'slow',regression:'fast',injuryFrequency:'high',automaticManagement:false,financialManagement:true}},
  sandbox:{name:'SANDBOX',desc:'Customization and optional restrictions.',settings:{...baseSettings,salaryCap:'off',tradeDifficulty:'easy',tradeApproval:'none',scoutingDifficulty:'easy',draftClassType:'auto',playerDevelopment:'fast',regression:'slow',injuryFrequency:'low',financialManagement:true,relocation:true,expansion:true,historicalRules:'custom',automaticManagement:true,cityView:true,mediaCoverage:true,multiTeamControl:'full',galaxyTheme:true,eraProgression:'sandbox'}}
 };
 let saved=null,timer=null,panel=null;
 const role=p=>roleDefs.find(r=>r.id===p)||roleDefs[0];
 const preset=p=>presets[p]||presets.realistic;
 const bool=v=>typeof v==='boolean';
 function validSettings(s){
  if(!$(s))return null;const out={};
  for(const [k,spec] of Object.entries(settingsSpec)){
   const v=s[k];if(spec[0]==='bool'?bool(v):spec.includes(v))out[k]=v;
  }
  return Object.keys(out).length?{...baseSettings,...out}:null;
 }
 function initial(){return {version:1,role:'head-coach',preset:'realistic',customCoachName:'',delegated:role('head-coach').defaultDelegate.slice(),settings:{...baseSettings}};}
 function valid(s){
  if(!$(s)||s.version!==1)return null;
  const r=roleDefs.find(x=>x.id===s.role);if(!r)return null;
  const p=presets[s.preset]?s.preset:'realistic';
  const delegated=Array.isArray(s.delegated)?[...new Set(s.delegated.filter(d=>delegates.some(x=>x[0]===d)))]:r.defaultDelegate.slice();
  const settings=validSettings({...baseSettings,...($(s.settings)?s.settings:{})})||{...baseSettings};
  return {version:1,role:r.id,preset:p,customCoachName:typeof s.customCoachName==='string'?s.customCoachName.slice(0,30):'',delegated,settings};
 }
 function get(){return JSON.parse(JSON.stringify(saved||initial()));}
 function configure(patch={}){
  if(!$(patch))return {ok:false,reason:'Invalid franchise settings'};
  const cur=get();
  if(patch.role!==undefined&&!roleDefs.some(r=>r.id===patch.role))return {ok:false,reason:'Unknown role'};
  if(patch.preset!==undefined&&!presets[patch.preset])return {ok:false,reason:'Unknown preset'};
  if(patch.settings!==undefined&&!$(patch.settings))return {ok:false,reason:'Invalid settings'};
  let roleId=patch.role??cur.role;
  let delegated=patch.delegated;
  if(delegated!==undefined&&(!Array.isArray(delegated)||delegated.some(d=>!delegates.some(x=>x[0]===d))))return {ok:false,reason:'Unknown delegated duty'};
  if(patch.role!==undefined&&delegated===undefined)delegated=role(roleId).defaultDelegate.slice();
  let settings={...cur.settings};
  if(patch.preset!==undefined)settings={...preset(patch.preset).settings};
  if(patch.settings)for(const [k,v] of Object.entries(patch.settings)){
   if(!(k in settingsSpec))return {ok:false,reason:'Unknown setting: '+k};
   const spec=settingsSpec[k];if(spec[0]==='bool'?!bool(v):!spec.includes(v))return {ok:false,reason:'Invalid value for '+k};
   settings[k]=v;
  }
  const next=valid({version:1,role:roleId,preset:patch.preset??cur.preset,customCoachName:patch.customCoachName??cur.customCoachName,delegated:delegated??cur.delegated,settings});
  if(!next)return {ok:false,reason:'Invalid franchise setup'};
  saved=next;return {ok:true,state:get()};
 }
 function can(action,state=get()){
  const r=role(state.role);if(!r.authority[action])return false;
  const map={contracts:'contracts',freeAgency:'freeAgency',scouting:'scouting',draft:'drafting',trades:'trades',depthChart:'depthCharts',training:'training',coachingStaff:'coachingStaff',finances:'finances',stadium:'stadium'};
  return !(map[action]&&state.delegated.includes(map[action]));
 }
 if(root.RBC27?.saveFields?.add)root.RBC27.saveFields.add(KEY,{fresh(){saved=null;},save(io){io.string(KEY,JSON.stringify(get()));},load(io){
  let raw='';try{raw=io.string(KEY,'');}catch(_){raw='';}
  let parsed=null;try{parsed=valid(JSON.parse(raw||'null'));}catch(_){parsed=null;}
  if(parsed){
   saved=parsed;try{root.localStorage?.removeItem?.(LEGACY_KEY);}catch(_){}
  }else{
   try{const legacy=root.localStorage?.getItem?.(LEGACY_KEY);if(legacy){saved=valid(JSON.parse(legacy));if(saved&&typeof root.setTimeout==='function')root.setTimeout(()=>{try{const sf=root.RBC27?.saveFields;if(sf&&typeof sf.writeNow==='function')sf.writeNow(out=>out.string(KEY,JSON.stringify(saved)));}catch(_){}},0);}}catch(_){saved=null;}
  }
 }});
 else if(root.localStorage){try{const raw=root.localStorage.getItem(LEGACY_KEY);if(raw)saved=valid(JSON.parse(raw));}catch(_){}}
 function persist(){
  const cur=get();
  try{const sf=root.RBC27?.saveFields;if(sf&&typeof sf.writeNow==='function'&&sf.writeNow(io=>io.string(KEY,JSON.stringify(cur)))){try{root.localStorage?.removeItem?.(LEGACY_KEY);}catch(_){}return;}}catch(_){}
  try{if(root.localStorage)root.localStorage.setItem(LEGACY_KEY,JSON.stringify(cur));}catch(_){}
 }
 const core=()=>root.RBC27FranchiseCore;
 const league=()=>{try{return root.RBC27ProLeague?.state?.()||null;}catch(_){return null;}};
 function active(){
  try{const m=root.RBC27?.master?.();return !!(m&&m.gmlco_mode&&!m.rbHS&&!Number(m.gmlqb_mode)&&!root.global?.gmlexhibition&&!root.RBC27?.online?.());}catch(_){return false;}
 }
 function canOpen(){const s=league();return !!(active()&&s&&Number.isInteger(s.user)&&s.user>=0&&s.user<32&&core()&&root.document?.body);}
 const clubName=(s,id)=>{try{return root.RBC27ProLeague?.team?.(id)||'Club '+(id+1);}catch(_){return 'Club '+(id+1);}};
 const clubCode=(s,id)=>{try{return root.RBC27ProLeague?.code?.(id)||'CLUB';}catch(_){return 'CLUB';}};
 const DIVS=['AFC East','AFC West','AFC North','AFC South','NFC East','NFC West','NFC North','NFC South'];
 const POS_ORDER='QB RB WR WR WR TE OL OL OL OL OL DL DL DL DL OLB OLB MLB DB DB S S K P'.split(' ');
 function record(s,id){
  const C=core();if(!C||typeof C.table!=='function'||!s?.weeks)return {w:0,l:0,t:0,div:0,conf:0,diff:0,games:0};
  const r=C.table(s)[id]||{};return {w:r.w||0,l:r.l||0,t:r.t||0,div:r.div||0,conf:r.conf||0,diff:r.diff||0,games:(r.w||0)+(r.l||0)+(r.t||0)};
 }
 function recordText(r){return r.w+'-'+r.l+(r.t?'-'+r.t:'');}
 function standings(s){
  const C=core();if(!C||typeof C.table!=='function'||!s?.weeks)return [];
  const rows=C.table(s).map((r,id)=>{const g=(r.w||0)+(r.l||0)+(r.t||0);return {id,name:clubName(s,id),code:clubCode(s,id),w:r.w||0,l:r.l||0,t:r.t||0,div:r.div||0,conf:r.conf||0,diff:r.diff||0,games:g,pct:g?((r.w||0)+(r.t||0)*.5)/g:0};});
  return rows.sort((a,b)=>b.pct-a.pct||b.div-a.div||b.conf-a.conf||b.diff-a.diff||a.id-b.id);
 }
 function schedule(s,id){
  if(!s?.weeks||!Number.isInteger(id))return [];
  const out=[];
  s.weeks.forEach((games,wi)=>{
   for(const g of games||[]){
    if(g.home!==id&&g.away!==id)continue;
    const home=g.home===id,opp=g.home===id?g.away:g.home,played=Number.isFinite(g.a)&&Number.isFinite(g.h);
    let result='';
    if(played){const my=home?g.h:g.a,their=home?g.a:g.h;result=my>their?'W':my<their?'L':'T';}
    out.push({week:wi+1,label:wi<18?'Week '+(wi+1):wi===18?'Wild Card':wi===19?'Divisional':wi===20?'Conference':'Super Bowl',opponent:clubName(s,opp),opponentCode:clubCode(s,opp),home,away:!home,a:g.a,h:g.h,played,result});
   }
  });
  return out;
 }
 function nextGame(s,id){
  const list=schedule(s,id);return list.find(g=>!g.played)||null;
 }
 function roster(s,id){
  const C=core(),r=s?.teams?.[id]||[],activeSet=new Set();
  if(C?.lineup){try{for(const p of C.lineup(s,id))activeSet.add(p.id);}catch(_){}}
  else if(C?.starters){try{for(const p of C.starters(r))activeSet.add(p.id);}catch(_){}}
  return r.filter(p=>p&&!p.retired).slice().sort((a,b)=>POS_ORDER.indexOf(a.pos)-POS_ORDER.indexOf(b.pos)||b.ovr-a.ovr||a.id-b.id)
   .map(p=>({...p,starter:activeSet.has(p.id),status:(p.years||0)>0?'Active':'Expiring'}));
 }
 function contracts(s,id){
  return roster(s,id).map(p=>({id:p.id,name:p.name,pos:p.pos,age:p.age,ovr:p.ovr,years:p.years||0,salary:p.salary||0,capHit:p.salary||0,remainingTotal:(p.years||0)*(p.salary||0),guaranteed:null,deadCap:null,status:p.status}));
 }
 function depthChart(s,id){
  const C=core(),r=s?.teams?.[id]||[],starters=C?.lineup?C.lineup(s,id):C?.starters?C.starters(r):[];
  const used=new Set(),active=new Set(starters.map(p=>p.id));
  const groups=[['OFFENSE',['QB','RB','WR','WR','WR','TE','OL','OL','OL','OL','OL']],['DEFENSE',['DL','DL','DL','DL','OLB','OLB','MLB','DB','DB','S','S']],['SPECIAL TEAMS',['K','P']]];
  return groups.map(([name,slots])=>({name,slots:slots.map(pos=>{
   const starter=starters.find(p=>p.pos===pos&&!used.has(p.id))||null;if(starter)used.add(starter.id);
   const backups=r.filter(p=>p&&!p.retired&&p.pos===pos&&p.id!==starter?.id&&!active.has(p.id)).sort((a,b)=>b.ovr-a.ovr||a.id-b.id).slice(0,4);
   return {pos,starter,backups};
  })}));
 }
 function capSheet(s,id){
  const C=core(),r=s?.teams?.[id]||[],active=r.filter(p=>!p.retired&&(p.years||0)>0);
  const cap=C?.ceiling?C.ceiling(s,id):null;
  const payroll=active.reduce((n,p)=>n+(p.salary||0),0);
  const draftReserve=C?.draftReserve?Number(C.draftReserve(s,id)||0):0;
  const room=C?.room?Number(C.room(s,id)||0):(cap==null?null:cap-payroll-draftReserve);
  const obligations={};let maxYears=0;
  for(const p of active){const y=Math.min(7,Math.max(0,p.years||0));maxYears=Math.max(maxYears,y);for(let i=1;i<=y;i++)obligations[i]=(obligations[i]||0)+(p.salary||0);}
  const future=[];for(let i=1;i<=maxYears;i++)future.push({offset:i,label:i===1?'Current season':'Season +'+i,salary:obligations[i]||0});
  const warnings=[];if(cap!=null&&payroll>cap)warnings.push('Payroll is $'+(payroll-cap)+'M over the cap.');if(room!=null&&room<0)warnings.push('No cap room for new signings.');if(r.length<24)warnings.push('Roster is missing '+(24-r.length)+' required lineup slots.');
  return {cap,payroll,space:cap==null?null:cap-payroll,draftReserve,room,future,activeCount:active.length,rosterCount:r.length,deadMoney:null,deadMoneyNote:'Dead cap and guaranteed money are not tracked by the native engine yet.',warnings};
 }
 function summary(s,id){
  const C=core(),r=record(s,id),g=nextGame(s,id),c=capSheet(s,id),state=get(),rt=C?.teamRatings?C.teamRatings(s,id):null;
  const needs=C?.needs?C.needs(s.teams[id]||[]):[];
  return {club:id,name:clubName(s,id),code:clubCode(s,id),season:s.year,week:s.week,phase:s.phase,record:r,recordText:recordText(r),nextGame:g,cap:c,rosterCount:c.rosterCount,needs:needs.length,unitRatings:rt,role:role(state.role).name,delegated:state.delegated.slice()};
 }
 function injectCSS(doc){
  if(doc.getElementById('rbu-franchise-css'))return;
  const st=doc.createElement('style');st.id='rbu-franchise-css';st.textContent=`
dialog.rbu-franchise-pixel{--gold:#ffdc8a;--line:#e8edf8;--muted:#c4cde2;position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;color:#f5f8ff;background:linear-gradient(145deg,#08122a,#101b38 55%,#080e20);background-size:auto;font:15px RBUBoot,monospace!important;image-rendering:pixelated;overflow:auto;text-align:left}
dialog.rbu-franchise-pixel.rbu-galaxy{background:radial-gradient(circle at 14% 22%,#fff8 0 .8px,transparent 1.6px),radial-gradient(circle at 78% 68%,#cfc1ffaa 0 .9px,transparent 1.8px),radial-gradient(circle at 42% 88%,#8fd7ff88 0 .7px,transparent 1.5px),radial-gradient(ellipse at 10% 8%,#5b318faa,transparent 46%),radial-gradient(ellipse at 92% 90%,#1c4f8f99,transparent 55%),linear-gradient(145deg,#070b1c,#1b1234 56%,#081228);background-size:97px 89px,131px 127px,71px 113px,auto,auto,auto}
dialog.rbu-franchise-pixel *{box-sizing:border-box;font-family:RBUBoot,monospace!important}
.rbu-franchise-pixel .fr-shell{max-width:1180px;margin:auto;padding:clamp(10px,2vw,24px);display:flex;flex-direction:column;gap:12px;min-height:100%}
.rbu-franchise-pixel header.fr-head{background:linear-gradient(135deg,#15376b,#0a1a38);border:3px solid var(--line);box-shadow:6px 6px 0 #030611;padding:12px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.rbu-franchise-pixel .fr-kicker{font-size:11px;letter-spacing:2px;color:var(--gold)}
.rbu-franchise-pixel h1{margin:5px 0 0;font-size:clamp(18px,3vw,28px);font-weight:normal;letter-spacing:1px;color:#fff;text-shadow:2px 2px 0 #000}
.rbu-franchise-pixel .fr-meta{text-align:right;font-size:12px;color:#d7e5ff;line-height:1.6}
.rbu-franchise-pixel .fr-strip{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:8px}
.rbu-franchise-pixel .fr-stat{background:#101d39f2;border:2px solid var(--line);box-shadow:3px 3px 0 #030611;padding:9px 10px}
.rbu-franchise-pixel .fr-stat small{display:block;color:var(--muted);font-size:10px;letter-spacing:1px}
.rbu-franchise-pixel .fr-stat strong{display:block;color:var(--gold);font-size:15px;margin-top:5px;font-weight:normal;line-height:1.35}
.rbu-franchise-pixel nav.fr-nav{display:flex;gap:7px;overflow-x:auto;padding:2px 2px 6px;scrollbar-width:thin}
.rbu-franchise-pixel button{font:12px RBUBoot,monospace!important;border:2px solid var(--line);border-radius:0!important;background:linear-gradient(#31436e,#192442);color:#fff;box-shadow:inset -2px -2px 0 #0a1024,inset 2px 2px 0 #6b7ea8,0 4px 0 #030611;padding:9px 12px;min-height:40px;cursor:pointer;text-transform:uppercase;letter-spacing:.5px;touch-action:manipulation;white-space:nowrap}
.rbu-franchise-pixel button:hover:not(:disabled){filter:brightness(1.18)}
.rbu-franchise-pixel button:active:not(:disabled){transform:translateY(3px);box-shadow:inset -2px -2px 0 #0a1024,0 1px 0 #030611}
.rbu-franchise-pixel button[aria-pressed=true],.rbu-franchise-pixel button.primary{background:linear-gradient(#ffe9ad,#e8bd62);color:#151326;border-color:#fff6d8;box-shadow:inset -2px -2px 0 #9e7025,0 4px 0 #030611;text-shadow:none}
.rbu-franchise-pixel button:disabled{opacity:.42;cursor:not-allowed}
.rbu-franchise-pixel button:focus-visible,.rbu-franchise-pixel select:focus-visible,.rbu-franchise-pixel input:focus-visible{outline:3px solid var(--gold);outline-offset:2px}
.rbu-franchise-pixel main.fr-main{background:#0c1831ee;border:2px solid var(--line);box-shadow:5px 5px 0 #030611;padding:14px;min-height:300px;overflow:auto}
.rbu-franchise-pixel h2{margin:0 0 10px;font-size:15px;font-weight:normal;color:var(--gold);letter-spacing:1px;text-shadow:2px 2px 0 #000}
.rbu-franchise-pixel h3{margin:14px 0 7px;font-size:12px;font-weight:normal;color:#ffe7b0;letter-spacing:1px}
.rbu-franchise-pixel p{margin:6px 0;color:#d3dcf2;font-size:12px;line-height:1.65}
.rbu-franchise-pixel .fr-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:10px}
.rbu-franchise-pixel .fr-card{background:#13223f;border:2px solid #536a98;box-shadow:3px 3px 0 #030611;padding:11px}
.rbu-franchise-pixel .fr-card strong{display:block;color:var(--gold);font-weight:normal;letter-spacing:1px;margin-bottom:6px;font-size:12px}
.rbu-franchise-pixel table{border-collapse:collapse;width:100%;font-size:11px;white-space:nowrap;margin:4px 0 10px}
.rbu-franchise-pixel th,.rbu-franchise-pixel td{border:1px solid #3d5078;padding:6px 7px;text-align:right;vertical-align:middle}
.rbu-franchise-pixel th{background:#21335a;color:#ffe7b0;font-weight:normal;letter-spacing:.5px}
.rbu-franchise-pixel td:first-child,.rbu-franchise-pixel th:first-child{text-align:left}
.rbu-franchise-pixel tbody tr:nth-child(even) td{background:#101d37}
.rbu-franchise-pixel tbody tr:hover td{background:#1e3158}
.rbu-franchise-pixel .fr-scroll{overflow:auto;max-width:100%}
.rbu-franchise-pixel .fr-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:7px 0}
.rbu-franchise-pixel label.fr-check{display:flex;align-items:center;gap:8px;background:#101d38;border:1px solid #42567f;padding:7px 9px;font-size:11px;color:#e5ecfb;cursor:pointer}
.rbu-franchise-pixel label.fr-check input{accent-color:#ffdc8a;width:17px;height:17px}
.rbu-franchise-pixel label.fr-field{display:block;margin:8px 0;font-size:11px;color:#f2e7c8;letter-spacing:.5px;text-transform:uppercase}
.rbu-franchise-pixel select,.rbu-franchise-pixel input[type=text],.rbu-franchise-pixel input[type=search]{display:block;width:100%;margin-top:5px;min-height:38px;background:#182643;color:#fff;border:2px solid #93a6cf;border-radius:0!important;box-shadow:inset 2px 2px 0 #080e1c;padding:7px 9px;font:11px RBUBoot,monospace!important}
.rbu-franchise-pixel .fr-tag{display:inline-block;border:1px solid #5e74a4;padding:2px 5px;margin:1px;font-size:10px;color:#ffe7b0;background:#162545}
.rbu-franchise-pixel .fr-warn{border-left:4px solid #ffb45e;background:#3b2518;padding:7px 9px;margin:6px 0;color:#ffe2b7;font-size:11px;line-height:1.5}
.rbu-franchise-pixel footer.fr-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.rbu-franchise-pixel .fr-msg{flex:1;min-width:180px;font-size:11px;color:#ffe5a6;line-height:1.5}
.rbu-franchise-pixel ::-webkit-scrollbar{width:12px;height:12px}
.rbu-franchise-pixel ::-webkit-scrollbar-track{background:#080e1c}
.rbu-franchise-pixel ::-webkit-scrollbar-thumb{background:#53658f;border:2px solid #1a2744}
@media(max-width:700px){.rbu-franchise-pixel .fr-shell{padding:7px;gap:8px}.rbu-franchise-pixel .fr-meta{text-align:left}.rbu-franchise-pixel main.fr-main{padding:9px}.rbu-franchise-pixel nav.fr-nav button{font-size:10px;padding:7px 9px;min-height:36px}}
`;doc.head.appendChild(st);
 }
 function open(startTab){
  if(panel||!canOpen())return false;
  const doc=root.document,s=league(),C=core(),club=s.user,prefs=get();
  injectCSS(doc);
  const h=(tag,text,cls,attrs)=>{const e=doc.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;if(attrs)for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e;};
  const frame=panel=doc.createElement('dialog');frame.className='rbu-franchise-pixel'+(prefs.settings.galaxyTheme===false?'':' rbu-galaxy');frame.setAttribute('data-rbu-franchise','central');frame.setAttribute('aria-label','NFL Franchise Central');
  const shell=h('div',null,'fr-shell');frame.appendChild(shell);
  const head=h('header',null,'fr-head');shell.appendChild(head);
  const brand=h('div');head.appendChild(brand);brand.appendChild(h('div','NFL / FRANCHISE CENTRAL','fr-kicker'));brand.appendChild(h('h1',clubName(s,club)));
  const meta=h('div',null,'fr-meta');head.appendChild(meta);
  const closeBtn=h('button','BACK','');closeBtn.type='button';head.appendChild(closeBtn);
  const strip=h('div',null,'fr-strip');shell.appendChild(strip);
  const nav=h('nav',null,'fr-nav');shell.appendChild(nav);
  const main=h('main',null,'fr-main');shell.appendChild(main);
  const foot=h('footer',null,'fr-foot');shell.appendChild(foot);
  const msg=h('div','','fr-msg');msg.setAttribute('role','status');foot.appendChild(msg);
  const actions=h('div','fr-row');foot.appendChild(actions);
  const tabs=['HOME','SCHEDULE','STANDINGS','ROSTER','DEPTH CHART','CONTRACTS','SALARY CAP','DYNASTY','FRANCHISE SETUP'];
  let active=Math.max(0,tabs.indexOf(String(startTab||'HOME').toUpperCase()));
  let posFilter='',searchTerm='';
  function close(){if(timer!==null){root.clearInterval(timer);timer=null;}const old=panel;panel=null;if(old&&old.open)old.close();old?.remove?.();}
  function current(){
   const sum=summary(s,club),r=record(s,club);
   meta.replaceChildren();meta.appendChild(h('div',clubCode(s,club)+'  /  '+prefs.role.toUpperCase().replace(/-/g,' ')+'  /  '+(prefs.preset||'realistic').toUpperCase()));
   meta.appendChild(h('div','SEASON '+s.year+'  •  '+(s.phase==='season'?'WEEK '+s.week:String(s.phase).toUpperCase())));
   strip.replaceChildren();
   for(const [label,val] of [['RECORD',sum.recordText+'  ('+DIVS[Math.floor(club/4)]+')'],['CAP SPACE','$'+(sum.cap.room==null?'—':sum.cap.room)+'M'],['NEXT GAME',sum.nextGame?(sum.nextGame.home?'vs ':'@ ')+sum.nextGame.opponentCode+'  /  '+sum.nextGame.label:'Season complete'],['ROSTER',sum.rosterCount+' players  /  '+sum.needs+' needs']]){
    const card=h('div',null,'fr-stat');card.appendChild(h('small',label));card.appendChild(h('strong',val));strip.appendChild(card);
   }
  }
  function statTiles(){/* retained for future modules */ return strip;}
  function renderHome(){
   const sum=summary(s,club),cap=sum.cap;
   main.appendChild(h('h2','FRANCHISE OVERVIEW'));
   const grid=h('div',null,'fr-grid');main.appendChild(grid);
   const cards=[
    ['TEAM RECORD',sum.recordText+' overall\n'+DIVS[Math.floor(club/4)]+'  •  DIV '+sum.record.div+'  •  CONF '+sum.record.conf],
    ['NEXT OPPONENT',sum.nextGame?((sum.nextGame.home?'vs ':'@ ')+sum.nextGame.opponent+'  •  '+sum.nextGame.label):'No games remaining'],
    ['SALARY CAP','Cap $'+(cap.cap==null?'—':cap.cap)+'M\nPayroll $'+cap.payroll+'M\nRoom $'+(cap.room==null?'—':cap.room)+'M'],
    ['UNIT RATINGS',sum.unitRatings?('Offense '+'★'.repeat(sum.unitRatings[0])+'  ('+sum.unitRatings[0]+'/10)\nDefense '+'★'.repeat(sum.unitRatings[1])+'  ('+sum.unitRatings[1]+'/10)'):'Not available'],
    ['YOUR ROLE',sum.role+'\nDelegated: '+(sum.delegated.length?sum.delegated.join(', '):'none')],
    ['MISSING POSITIONS',sum.needs?sum.needs.join(', '):'None']
   ];
   for(const [title,body] of cards){const c=h('div',null,'fr-card');c.appendChild(h('strong',title));for(const line of String(body).split('\n'))c.appendChild(h('p',line));grid.appendChild(c);}
   if(cap.warnings.length)for(const w of cap.warnings)main.appendChild(h('div',w,'fr-warn'));
   main.appendChild(h('h2','ACTUAL TEAM LEADS'));
   const r=standings(s);
   const top=r.slice(0,6),mine=r.findIndex(x=>x.id===club);
   const sc=h('div',null,'fr-scroll');main.appendChild(sc);const t=h('table');sc.appendChild(t);
   const tr=h('tr');t.appendChild(h('thead'));t.firstChild.appendChild(tr);for(const x of ['TEAM','W-L-T','DIFF'])tr.appendChild(h('th',x));
   const tb=h('tbody');t.appendChild(tb);
   for(const row of top){const rr=h('tr');rr.appendChild(h('td',(r.indexOf(row)+1)+'. '+row.name));rr.appendChild(h('td',row.w+'-'+row.l+'-'+row.t));rr.appendChild(h('td',(row.diff>0?'+':'')+row.diff));tb.appendChild(rr);}
   if(mine>=top.length){const row=r[mine],rr=h('tr');rr.appendChild(h('td',(mine+1)+'. '+row.name+'  (YOU)'));rr.appendChild(h('td',row.w+'-'+row.l+'-'+row.t));rr.appendChild(h('td',(row.diff>0?'+':'')+row.diff));tb.appendChild(rr);}
  }
  function renderSchedule(){
   main.appendChild(h('h2','SCHEDULE & RESULTS'));
   const eraArchive=root.RBUNFLEraData;
   if(eraArchive?.open){const historicalYear=eraArchive.yearOf(s);const compare=h('button','HISTORICAL SCHEDULE & DRAFT ARCHIVE');compare.type='button';compare.onclick=()=>eraArchive.open({year:historicalYear||2026,team:clubCode(s,club)});main.appendChild(compare);}
   const list=schedule(s,club),sc=h('div',null,'fr-scroll');main.appendChild(sc);const t=h('table');sc.appendChild(t);
   const head=h('tr');const thead=h('thead');thead.appendChild(head);t.appendChild(thead);for(const x of ['WEEK','OPPONENT','LOCATION','SCORE','RESULT'])head.appendChild(h('th',x));
   const tb=h('tbody');t.appendChild(tb);
   for(const g of list){const tr=h('tr');tr.appendChild(h('td',g.label));tr.appendChild(h('td',g.opponent));tr.appendChild(h('td',g.home?'Home':'Away'));tr.appendChild(h('td',g.played?(g.away?g.a+' - '+g.h:g.h+' - '+g.a):'—'));tr.appendChild(h('td',g.result||'—'));tb.appendChild(tr);}
  }
  function renderStandings(){
   main.appendChild(h('h2','LEAGUE STANDINGS'));
   const rows=standings(s);
   for(const d of DIVS){
    const group=rows.filter(r=>Math.floor(r.id/4)===DIVS.indexOf(d));
    if(!group.length)continue;main.appendChild(h('h3',d));
    const sc=h('div',null,'fr-scroll');main.appendChild(sc);const t=h('table');sc.appendChild(t);
    const head=h('tr');const thead=h('thead');thead.appendChild(head);t.appendChild(thead);for(const x of ['TEAM','W-L-T','DIV','CONF','DIFF'])head.appendChild(h('th',x));
    const tb=h('tbody');t.appendChild(tb);
    for(const r of group){const tr=h('tr');tr.appendChild(h('td',r.name+(r.id===club?'  (YOU)':'')));tr.appendChild(h('td',r.w+'-'+r.l+'-'+r.t));tr.appendChild(h('td',r.div));tr.appendChild(h('td',r.conf));tr.appendChild(h('td',(r.diff>0?'+':'')+r.diff));tb.appendChild(tr);}
   }
  }
  function renderRoster(){
   main.appendChild(h('h2','ROSTER'));
   const row=h('div',null,'fr-row');main.appendChild(row);
   const sel=h('select');sel.setAttribute('aria-label','Filter position');sel.appendChild(h('option','All positions'));sel.firstChild.value='';
   for(const p of Array.from(new Set(roster(s,club).map(p=>p.pos)))){const o=h('option',p);o.value=p;sel.appendChild(o);}
   const inp=h('input');inp.type='search';inp.placeholder='Search player';inp.setAttribute('aria-label','Search player');inp.value=searchTerm;
   row.appendChild(sel);row.appendChild(inp);
   const sc=h('div',null,'fr-scroll');main.appendChild(sc);const t=h('table');sc.appendChild(t);
   const head=h('tr');const thead=h('thead');thead.appendChild(head);t.appendChild(thead);for(const x of ['PLAYER','POS','AGE','OVR','CONTRACT','CAP HIT','ROLE'])head.appendChild(h('th',x));
   const tb=h('tbody');t.appendChild(tb);
   function draw(){
    tb.replaceChildren();const q=searchTerm.trim().toLowerCase();
    for(const p of roster(s,club).filter(p=>(!sel.value||p.pos===sel.value)&&(!q||p.name.toLowerCase().includes(q)))){
     const tr=h('tr');tr.appendChild(h('td',p.name));tr.appendChild(h('td',p.pos));tr.appendChild(h('td',p.age));tr.appendChild(h('td',p.ovr));tr.appendChild(h('td',(p.years||0)+' yr'));tr.appendChild(h('td','$'+(p.salary||0)+'M'));tr.appendChild(h('td',p.starter?'STARTER':'RESERVE'));tb.appendChild(tr);
    }
    if(!tb.children.length){const tr=h('tr');const td=h('td','No matching players');td.colSpan=7;tr.appendChild(td);tb.appendChild(tr);}
   }
   sel.onchange=draw;inp.oninput=()=>{searchTerm=inp.value;draw();};draw();
  }
  function editDepth(id,isStarter){
   const p=(s.teams[club]||[]).find(x=>x.id===id);if(!p)return;
   if(!can('depthChart')){msg.textContent='Depth chart duty is delegated or not part of your role.';return;}
   const nr=prefs.role==='offensive-coordinator'?'OC':prefs.role==='defensive-coordinator'?'DC':'HC';
   try{
    if(isStarter){if(!C.canBench(s,p,nr)){msg.textContent='No eligible backup at '+p.pos+'.';return;}C.bench(s,p.id,nr);msg.textContent=p.name+' moved to reserve.';}
    else{if(!C.canSetStarter(s,p,nr)){msg.textContent='This player cannot be made a starter now.';return;}C.toggleStarter(s,p.id,nr);msg.textContent=p.name+' moved into the starting lineup.';}
    render(active);
   }catch(e){msg.textContent=String(e.message||e);}
  }
  function renderDepth(){
   main.appendChild(h('h2','DEPTH CHART'));
   const locked=!can('depthChart');
   const host=root.RBC27LineupLab?.renderInto?h('div',null,'rbu-lineup-franchise-host'):null;
   let lab=false;
   if(host){
    main.appendChild(host);
    try{lab=!!root.RBC27LineupLab.renderInto(host,{embedded:true,state:s,league:'nfl',locked,role:prefs.role});}catch(_){lab=false;}
   }
   if(!lab){
    main.appendChild(h('p','Starter changes use the native depth chart used by game play and simulation. Delegated depth chart duty locks manual changes.'));
    if(locked)main.appendChild(h('div','Depth chart duty is delegated or not part of your role. Change it in FRANCHISE SETUP.','fr-warn'));
   }
   const legacy=lab?h('details',null,'fr-legacy-depth'):main;
   if(lab){legacy.appendChild(h('summary','TRADITIONAL DEPTH CHART (NATIVE VIEW)'));const note=h('p','Lineup Lab above controls the live depth chart and specialists. This traditional view is read-only while Lineup Lab is active.');note.className='fr-note';legacy.appendChild(note);main.appendChild(legacy);}
   else legacy.appendChild(h('h3','TRADITIONAL DEPTH CHART'));
   for(const group of depthChart(s,club)){
    legacy.appendChild(h('h3',group.name));
    for(const row of group.slots){
     const sc=h('div',null,'fr-scroll');legacy.appendChild(sc);const t=h('table');sc.appendChild(t);
     const head=h('tr');const thead=h('thead');thead.appendChild(head);t.appendChild(thead);for(const x of ['SLOT','STARTER','OVR','BACKUPS / ACTION'])head.appendChild(h('th',x));
     const tb=h('tbody');t.appendChild(tb);const tr=h('tr');tr.appendChild(h('td',row.pos));
     const st=row.starter,cell=h('td',st?st.name:'—');tr.appendChild(cell);tr.appendChild(h('td',st?st.ovr:'—'));
     const act=h('td');act.style.whiteSpace='normal';act.style.textAlign='left';
     if(st){act.appendChild(h('span',st.name+'  $'+(st.salary||0)+'M  '));if(can('depthChart')&&!lab){const b=h('button','BENCH');b.type='button';b.disabled=!C.canBench(s,st,prefs.role==='offensive-coordinator'?'OC':prefs.role==='defensive-coordinator'?'DC':'HC');b.onclick=()=>editDepth(st.id,true);act.appendChild(b);}act.appendChild(h('div'));}
     for(const b of row.backups){act.appendChild(h('span',b.name+' ('+b.ovr+')  '));if(can('depthChart')&&!lab){const btn=h('button','START');btn.type='button';btn.disabled=!C.canSetStarter(s,b,prefs.role==='offensive-coordinator'?'OC':prefs.role==='defensive-coordinator'?'DC':'HC');btn.onclick=()=>editDepth(b.id,false);act.appendChild(btn);}act.appendChild(h('div'));}
     if(!row.backups.length&&!st)act.appendChild(h('span','No player'));
     tr.appendChild(act);tb.appendChild(tr);
    }
   }
  }
  function renderContracts(){
   main.appendChild(h('h2','CONTRACTS'));
   main.appendChild(h('p','Unified contract view using the native save salary, contract length and player identity. Guaranteed money and dead cap are shown as not tracked until the native contract model stores them.'));
   const sc=h('div',null,'fr-scroll');main.appendChild(sc);const t=h('table');sc.appendChild(t);
   const head=h('tr');const thead=h('thead');thead.appendChild(head);t.appendChild(thead);for(const x of ['PLAYER','POS','AGE','OVR','YEARS LEFT','BASE SALARY','REMAINING VALUE','GUARANTEED','STATUS'])head.appendChild(h('th',x));
   const tb=h('tbody');t.appendChild(tb);
   for(const c of contracts(s,club)){const tr=h('tr');tr.appendChild(h('td',c.name));tr.appendChild(h('td',c.pos));tr.appendChild(h('td',c.age));tr.appendChild(h('td',c.ovr));tr.appendChild(h('td',c.years));tr.appendChild(h('td','$'+c.salary+'M'));tr.appendChild(h('td','$'+c.remainingTotal+'M'));tr.appendChild(h('td','—'));tr.appendChild(h('td',c.status));tb.appendChild(tr);}
  }
  function renderCap(){
   const c=capSheet(s,club);main.appendChild(h('h2','SALARY CAP CENTRAL'));
   const grid=h('div',null,'fr-grid');main.appendChild(grid);
   for(const [k,v] of [['CURRENT SALARY CAP','$'+(c.cap==null?'—':c.cap)+'M'],['PAYROLL','$'+c.payroll+'M'],['AVAILABLE CAP SPACE','$'+(c.space==null?'—':c.space)+'M'],['DRAFT PICK RESERVE','$'+c.draftReserve+'M'],['ROOM AFTER RESERVE','$'+(c.room==null?'—':c.room)+'M'],['DEAD MONEY',c.deadMoney==null?'NOT TRACKED':'$'+c.deadMoney+'M']]){const card=h('div',null,'fr-card');card.appendChild(h('strong',k));card.appendChild(h('p',v));grid.appendChild(card);}
   for(const w of c.warnings)main.appendChild(h('div',w,'fr-warn'));
   main.appendChild(h('h3','CURRENT CONTRACT OBLIGATIONS BY SEASON'));
   const sc=h('div',null,'fr-scroll');main.appendChild(sc);const t=h('table');sc.appendChild(t);
   const head=h('tr');t.appendChild(h('thead')).appendChild(head);for(const x of ['SEASON','SALARY OBLIGATIONS'])head.appendChild(h('th',x));
   const tb=h('tbody');t.appendChild(tb);
   for(const f of c.future){const tr=h('tr');tr.appendChild(h('td',f.label));tr.appendChild(h('td','$'+f.salary+'M'));tb.appendChild(tr);}
   main.appendChild(h('p',c.deadMoneyNote+' Future salary obligations use current contracts only; they are not a projected cap with unknown future cap growth.'));
  }
  function renderSetup(){
   main.appendChild(h('h2','FRANCHISE SETUP'));
   main.appendChild(h('p','Choose your role, preset, delegated duties and rules. Settings save with this franchise slot. Some deeper settings are foundations for later management batches and do not change gameplay yet.'));
   const cur=get();
   const rsel=h('select');rsel.setAttribute('aria-label','Franchise role');
   for(const r of roleDefs){const o=h('option',r.name);o.value=r.id;rsel.appendChild(o);}rsel.value=cur.role;
   const psel=h('select');psel.setAttribute('aria-label','Management preset');
   for(const [id,p] of Object.entries(presets)){const o=h('option',p.name);o.value=id;psel.appendChild(o);}psel.value=cur.preset;
   const rl=h('label','ROLE',{class:'fr-field'});rl.className='fr-field';rl.appendChild(rsel);main.appendChild(rl);
   main.appendChild(h('p',role(cur.role).desc));
   const pl=h('label','PRESET');pl.className='fr-field';pl.appendChild(psel);main.appendChild(pl);
   main.appendChild(h('p',preset(cur.preset).desc));
   const nameLabel=h('label','CUSTOM COACH NAME');nameLabel.className='fr-field';const nameInput=h('input');nameInput.type='text';nameInput.maxLength=30;nameInput.value=cur.customCoachName||'';nameLabel.appendChild(nameInput);main.appendChild(nameLabel);
   main.appendChild(h('h3','AUTHORITY'));
   const auth=h('div','');main.appendChild(auth);for(const [k,v] of Object.entries(role(cur.role).authority))auth.appendChild(h('span',k+': '+(v?'YES':'NO'),'fr-tag'));
   main.appendChild(h('h3','DELEGATE RESPONSIBILITIES'));
   main.appendChild(h('p','Checked duties are handled automatically and are locked from manual control.'));
   const delGrid=h('div',null,'fr-grid');main.appendChild(delGrid);
   const checks={};for(const [id,label] of delegates){const lab=h('label',null,'fr-check');const cb=h('input');cb.type='checkbox';cb.checked=cur.delegated.includes(id);checks[id]=cb;lab.appendChild(cb);lab.appendChild(doc.createTextNode(label));delGrid.appendChild(lab);}
   main.appendChild(h('h3','MANAGEMENT SETTINGS'));
   const setGrid=h('div',null,'fr-grid');main.appendChild(setGrid);
   const fields={};for(const [key,spec] of Object.entries(settingsSpec)){
    const lab=h('label',key.replace(/([A-Z])/g,' $1').toUpperCase());lab.className='fr-field';const inp=h(spec[0]==='bool'?'select':'select');
    if(spec[0]==='bool'){for(const b of [true,false]){const o=h('option',b?'ON':'OFF');o.value=b?'on':'off';inp.appendChild(o);}inp.value=cur.settings[key]?'on':'off';}
    else for(const v of spec){const o=h('option',String(v).toUpperCase());o.value=v;inp.appendChild(o);}inp.value=String(cur.settings[key]);fields[key]=inp;lab.appendChild(inp);setGrid.appendChild(lab);
   }
   const save=h('button','SAVE SETUP','primary');save.type='button';function apply(){
    const delegated=Object.keys(checks).filter(k=>checks[k].checked);
    const settings={};for(const [k,inp] of Object.entries(fields)){const spec=settingsSpec[k];settings[k]=spec[0]==='bool'?inp.value==='on':inp.value;}
    const result=configure({role:rsel.value,preset:psel.value,customCoachName:nameInput.value,delegated,settings});
    if(!result.ok){msg.textContent=result.reason;return;}Object.assign(prefs,get());persist();msg.textContent='Franchise setup saved.';render(active);
   }
   save.onclick=apply;actions.appendChild(save);
   rsel.onchange=()=>{const r=role(rsel.value);main.querySelectorAll('p')[1].textContent=r.desc;for(const [id,label] of delegates)checks[id].checked=r.defaultDelegate.includes(id);};
   psel.onchange=()=>{main.querySelectorAll('p')[2].textContent=preset(psel.value).desc;};
  }
  function render(index){
   active=index;main.replaceChildren();actions.replaceChildren();
   tabs.forEach((t,i)=>{if(!nav.querySelector('[data-tab="'+t+'"]')){const b=h('button',t);b.type='button';b.setAttribute('data-tab',t);b.onclick=()=>{msg.textContent='';render(tabs.indexOf(t));};nav.appendChild(b);}});
   nav.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===active)));
   current();
   const tab=tabs[active];if(tab==='HOME')renderHome();else if(tab==='SCHEDULE')renderSchedule();else if(tab==='STANDINGS')renderStandings();else if(tab==='ROSTER')renderRoster();else if(tab==='DEPTH CHART')renderDepth();else if(tab==='CONTRACTS')renderContracts();else if(tab==='SALARY CAP')renderCap();else if(tab==='DYNASTY'){if(!root.RBC27DynastyIntel?.renderInto||!root.RBC27DynastyIntel.renderInto(main))main.appendChild(h('p','Dynasty Intelligence is not available for this league yet. Load a Coach Mode NFL franchise and try again.','fr-warn'));}else renderSetup();
   const setup=h('button','FRANCHISE SETUP');setup.type='button';setup.onclick=()=>{msg.textContent='';render(tabs.indexOf('FRANCHISE SETUP'));};actions.appendChild(setup);
   const cont=h('button','CLOSE / CONTINUE','primary');cont.type='button';cont.onclick=close;actions.appendChild(cont);
  }
  closeBtn.onclick=close;frame.addEventListener('cancel',e=>{e.preventDefault();close();});frame.addEventListener('close',()=>{if(panel===frame)close();});
  for(const type of ['keydown','keyup','keypress','pointerdown','pointerup','touchstart','touchend','mousedown','mouseup','click'])frame.addEventListener(type,e=>e.stopPropagation());
  doc.body.appendChild(frame);try{frame.showModal();}catch(_){close();return false;}
  render(active);
  timer=root.setInterval(()=>{if(!canOpen())close();},300);
  return true;
 }
 root.RBUNFLFranchise={core,league,active,canOpen,get,configure,can,role,roles:()=>roleDefs.map(r=>({...r,authority:{...r.authority},defaultDelegate:r.defaultDelegate.slice()})),delegates:()=>delegates.map(d=>d.slice()),presets:()=>Object.fromEntries(Object.entries(presets).map(([k,v])=>[k,{name:v.name,desc:v.desc,settings:{...v.settings}}])),settingsSpec,
  record,recordText,standings,schedule,nextGame,roster,contracts,depthChart,capSheet,summary,open,close:()=>{if(timer!==null){root.clearInterval(timer);timer=null;}if(panel){const old=panel;panel=null;if(old.open)old.close();old.remove?.();}}};
})(window);
