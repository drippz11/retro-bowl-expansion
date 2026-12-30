/* Save-scoped dynasty rule policy. Values without an engine adapter remain
   informational, not selectable. Native progression is never replaced. */
(function(root){
 const R=root.RBC27,KEY='rb_expansion_rules_v1';
 const modes=['native','yearly','custom'];
 const ints=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
 let saved=null,setupPending=false;
 function year(side){
  const start=root.RBC27CoachMode?.historicalYear?.()||2026;
  const m=R?.master?.(),n=Number(side==='nfl'?(root.RBC27ProLeague?.state?.()?.year||m?.gmlyear):m?.gmlyear);
  return n>=1998?Math.floor(n):start+(Number.isFinite(n)&&n>=1?Math.floor(n)-1:0);
 }
 function timeline(y){
  const e=root.RBUCoachEras?.profile?.(Math.max(1998,Math.min(2026,y)));
  return {college:{nil:e?e.nilEra:y>=2021,portal:y>=2018,postseason:e?e.postseason:(y<2014?'BCS':y<2024?'4-team CFP':'12-team CFP'),fcsPlayoff:e?e.fcsPlayoff:(y<2010?16:y<2013?20:24),d2Playoff:e?e.d2Playoff:(y<2004?16:y<2015?24:y<2025?28:32),
    clock:e?e.firstDownStopsClock:(y<2023?'all first downs':'last two minutes'),otTwo:e?e.mandatoryTwoPointFrom:(y<2021?3:2),otShootout:e?e.alternatingTwoPointFrom:(y<2019?null:y<2021?5:3),
    postseasonFormat:e?e.postseasonFormat:null,overtime:e?e.overtime:null,fcsPlayoffFormat:e?e.fcsPlayoffFormat:null,d2PlayoffFormat:e?e.d2PlayoffFormat:null},
    nfl:{games:y<2021?16:17,playoffs:y<2020?12:14,regularOT:y<2017?15:10,postseasonOT:15,regularPossession:y<2012?'sudden':y<2025?'modified':'both',postseasonPossession:y<2010?'sudden':y<2022?'modified':'both'}};
 }
 function valid(s){
  if(!s||s.version!==1||!modes.includes(s.mode))return null;
  const c=s.custom||{};
  return {version:1,mode:s.mode,collegePolicy:s.collegePolicy==='modern'?'modern':'era',setupPending:s.setupPending===true,custom:{regularOT:ints(c.regularOT,1,15)?c.regularOT:10,postseasonOT:ints(c.postseasonOT,1,15)?c.postseasonOT:15,
   regularPossession:['sudden','modified','both'].includes(c.regularPossession)?c.regularPossession:'both',postseasonPossession:['sudden','modified','both'].includes(c.postseasonPossession)?c.postseasonPossession:'both'}};
 }
 function initial(){return {version:1,mode:'native',collegePolicy:'era',setupPending:false,custom:{regularOT:10,postseasonOT:15,regularPossession:'both',postseasonPossession:'both'}};}
 function state(){return {...(valid(saved)||initial()),setupPending};}
 function active(){
  try{const m=R.master();return !!(m&&m.gmlco_mode&&!m.rbHS&&!Number(m.gmlqb_mode)&&!root.RBC27Career?.signedPlayer?.(m)&&!root.global?.gmlexhibition&&!R.online()&&root.RBC27CoachMode?.saved?.());}catch(_){return false;}
 }
 function set(next){if(!active())return false;const v=valid(next);if(!v)return false;saved=v;return true;}
 // Historical college Coach Mode uses the selected start year's NCAA overtime
 // rules in played and simulated games. Modern 2026 starts and exhibition games
 // keep the native current rules.
 function finishSetup(next){if(!set(next))return false;setupPending=false;return true;}
 function collegeEra(){
  if(!active()||root.global?.rbCollegeExhibition||state().collegePolicy==='modern')return null;
  const saved=root.RBC27CoachMode?.saved?.();
  if(!saved||(root.RBC27CoachMode?.side?.()||saved.side)!=='college')return null;
  const start=root.RBC27CoachMode?.historicalYear?.();
  if(!Number.isInteger(start)||start>=2026)return null;
  const y=year('college');
  if(!Number.isInteger(y)||y<1998||y>2026)return null;
  return root.RBUCoachEras?.profile?.(y)||null;
 }
 function collegeOvertime(){
  const p=collegeEra();
  return p?{year:p.year,patChoiceThroughRound:p.patChoiceThroughRound,mandatoryTwoPointFrom:p.mandatoryTwoPointFrom,alternatingTwoPointFrom:p.alternatingTwoPointFrom}:null;
 }
 function collegeOtPatChoice(round){const p=collegeEra();return p?Number(round)<=p.patChoiceThroughRound:undefined;}
 function collegeOtForcedTwo(round){const p=collegeEra();return p?Number(round)>=p.mandatoryTwoPointFrom:undefined;}
 function collegeOtShootout(round){const p=collegeEra();if(!p)return undefined;return p.alternatingTwoPointFrom!=null&&Number(round)>=p.alternatingTwoPointFrom;}
 function nflOT(playoff){
  if(!active())return null;const s=state();if(s.mode==='native')return null;
  const p=s.mode==='yearly'?timeline(year('nfl')).nfl:s.custom;
  return {minutes:playoff?p.postseasonOT:p.regularOT,possession:playoff?p.postseasonPossession:p.regularPossession};
 }
 if(R?.saveFields)R.saveFields.add(KEY,{fresh(){saved=null;setupPending=true;},save(io){io.string(KEY,JSON.stringify(state()));},load(io){try{saved=valid(JSON.parse(io.string(KEY,'')));setupPending=saved?.setupPending===true;}catch(_){saved=null;setupPending=false;}}});
 // Native Options owns the entry point. Do not expose controls over the home
 // menu just because its underlying GameMaker room is still rm_options.
 function canOpen(){
  if(!active())return false;
  try{
   const room=root.room_get_name(root.g_pBuiltIn.get_current_room());
   if(room!=='rm_home'&&room!=='rm_franchise_hub')return false;
   for(const id of ['rbc-home','rbc-coach-mode','rbc-career','rbc-journey','rbc-coordinator-start']){
    const e=root.document?.getElementById?.(id);
    if(e&&!e.hidden&&e.getClientRects().length&&root.getComputedStyle(e).visibility!=='hidden')return false;
   }
   return true;
  }catch(_){return false;}
 }
 // Targeted conference presets, using verified native IDs and exact team names.
 // These restore specific conferences at the next offseason, not a whole era.
 const alignmentPresets=[
  {id:'sec2009',label:'2009 SEC membership',target:17,source:'https://big12sports.com/standings.aspx?standings=14',
   members:[[138,'Alabama'],[139,'Arkansas'],[140,'Auburn'],[141,'Florida'],[142,'Georgia'],[143,'Kentucky'],[144,'LSU'],[145,'Mississippi State'],[147,'Ole Miss'],[148,'South Carolina'],[149,'Tennessee'],[151,'Vanderbilt']],
   departures:[[61,'Oklahoma',4],[64,'Texas',4],[146,'Missouri',4],[150,'Texas A&M',4]]},
  {id:'pac2023',label:'Classic Pac-12 (2023 membership)',target:10,source:'https://s3.amazonaws.com/sidearm.sites/pac-12.com/imported/2023-11/FBrelease11292023wSTATS.pdf',
   members:[[126,'Arizona'],[127,'Arizona State'],[128,'California'],[129,'Colorado'],[130,'Oregon'],[131,'Oregon State'],[132,'Stanford'],[133,'UCLA'],[134,'USC'],[135,'Utah'],[136,'Washington'],[137,'Washington State']],
   departures:[[115,'Boise State',13],[116,'Colorado State',13],[117,'Fresno State',13],[121,'San Diego State',13],[124,'Utah State',13],[160,'Texas State',12]]}
 ];
 function alignmentPlan(id,choices){
  const p=alignmentPresets.find(x=>x.id===id),fail=reason=>({ok:false,reason,moves:[]});
  if(!p||!Array.isArray(choices?.teams)||!Array.isArray(choices?.conferences))return fail('Preset or league unavailable.');
  const teams=new Map(choices.teams.map(t=>[t.id,t])),confs=new Map(choices.conferences.map(c=>[c.id,c]));
  const clean=x=>String(x).toLowerCase().replace(/[^a-z0-9]/g,'');
  const expected=new Map([...p.members.map(([uid,name])=>[uid,{name,to:p.target}]),...p.departures.map(([uid,name,to])=>[uid,{name,to}])]);
  const confNames={4:'Big 12 Conference',10:'Pac-12 Conference',12:'Sun Belt Conference',13:'Mountain West Conference',17:'Southeastern Conference'};
  const moves=[];
  for(const [uid,spec] of expected){
   const t=teams.get(uid),c=confs.get(spec.to);
   if(!t||clean(t.name)!==clean(spec.name)||!c||clean(c.name)!==clean(confNames[spec.to])||c.tier!==1)return fail('Required school or active conference missing: '+spec.name);
   if(t.pending)return fail('Resolve the queued move for '+t.name+' first.');
   if(t.conference!==spec.to)moves.push({id:uid,name:t.name,from:t.conference,to:spec.to});
  }
  // Never silently eject an unexpected school or claim a complete membership
  // if a user's customized league cannot be restored from known destinations.
  if(choices.teams.some(t=>!expected.has(t.id)&&(t.conference===p.target||t.pending?.to===p.target)))return fail('Unexpected school in this conference. Move it manually first.');
  return {ok:true,moves,target:p.target,memberCount:p.members.length};
 }
 function queueAlignmentPreset(id,api=root.RBC27Realignment){
  if(!active()||state().mode!=='custom')return {ok:false,reason:'Apply Custom Rules first.'};
  return queuePlan(alignmentPlan(id,api?.manualChoices?.()),api);
 }
 function queueHistoricalPreset(year,conference,api=root.RBC27Realignment){
  if(!active()||state().mode!=='custom')return {ok:false,reason:'Apply Custom Rules first.'};
  return queuePlan(root.RBUCFBCentury?.historicalPlan?.(year,conference,api?.manualChoices?.())||{ok:false,reason:'History archive unavailable.'},api);
 }
 function queuePlan(plan,api){
  if(!plan.ok)return plan;
  if(!plan.moves.length)return {ok:true,count:0};
  const queued=[];
  for(const m of plan.moves){
   let result;
   try{result=api.manualMove(m.id,m.to);}catch(_){result={ok:false,reason:'Native move failed.'};}
   if(!result?.ok){
    const rollbackFailed=[];
    for(const uid of queued.reverse()){try{if(!api.manualCancel(uid))rollbackFailed.push(uid);}catch(_){rollbackFailed.push(uid);}}
    return {ok:false,reason:(result?.reason||'Move rejected.')+(rollbackFailed.length?' Check remaining queued moves; rollback incomplete.':' No preset moves were retained.')};
   }
   queued.push(m.id);
  }
  return {ok:true,count:queued.length};
 }
 let panel=null,timer=null;
 function close(){
  if(timer!==null){root.clearInterval(timer);timer=null;}
  if(panel){const old=panel;panel=null;if(old.open)old.close();old.remove();}
 }
 const PIXEL_CSS=`
.rbu-league-pixel [hidden]{display:none!important}
dialog.rbu-league-pixel{--rbu-ink:#080d1d;--rbu-panel:#101a33;--rbu-edge:#f7d68b;--rbu-line:#62749d;font-family:RBUBoot,monospace!important;image-rendering:pixelated;background:radial-gradient(circle at 14% 22%,#fff8 0 .8px,transparent 1.6px),radial-gradient(circle at 78% 68%,#cfc1ffaa 0 .9px,transparent 1.8px),radial-gradient(circle at 42% 88%,#8fd7ff88 0 .7px,transparent 1.5px),radial-gradient(ellipse at 10% 8%,#5b318faa,transparent 46%),radial-gradient(ellipse at 92% 90%,#1c4f8f99,transparent 55%),linear-gradient(145deg,#070b1c,#1b1234 56%,#081228)!important;background-size:97px 89px,131px 127px,71px 113px,auto,auto,auto!important;color:#f4f5ff!important;overflow:auto}
dialog.rbu-league-pixel *{box-sizing:border-box;font-family:RBUBoot,monospace!important}
dialog.rbu-league-pixel button{border-radius:0!important;border:2px solid #d7e1fb!important;background:linear-gradient(#33446d,#192441)!important;color:#fff!important;box-shadow:inset -2px -2px 0 #090f20,inset 2px 2px 0 #6b7ea8,0 4px 0 #040712!important;padding:10px 14px!important;min-height:42px;text-transform:uppercase;letter-spacing:1px;cursor:pointer;touch-action:manipulation}
dialog.rbu-league-pixel button:hover:not(:disabled){filter:brightness(1.18)}
dialog.rbu-league-pixel button:active:not(:disabled){transform:translateY(3px);box-shadow:inset -2px -2px 0 #090f20,inset 2px 2px 0 #6b7ea8,0 1px 0 #040712!important}
dialog.rbu-league-pixel button:disabled{opacity:.45;cursor:not-allowed}
dialog.rbu-league-pixel button[aria-pressed=true]{background:linear-gradient(#ffe6a4,#e9bd63)!important;color:#171326!important;border-color:#fff4cf!important;box-shadow:inset -2px -2px 0 #9c6d22,0 4px 0 #040712!important;text-shadow:none}
dialog.rbu-league-pixel button:focus-visible,dialog.rbu-league-pixel select:focus-visible,dialog.rbu-league-pixel input:focus-visible{outline:3px solid #ffe6a4;outline-offset:2px}
dialog.rbu-league-pixel select,dialog.rbu-league-pixel input{border-radius:0!important;border:2px solid #93a6cf!important;background:#182643!important;color:#fff!important;box-shadow:inset 2px 2px 0 #080e1c!important;padding:8px 10px!important;min-height:42px;font-size:12px}
dialog.rbu-league-pixel header{background:#0c1730f2!important;border:3px solid #f7d68b!important;box-shadow:inset 0 0 0 2px #080e1c,6px 6px 0 #040712!important;padding:12px 16px!important;border-radius:0!important}
dialog.rbu-league-pixel h1{font-family:RBUBoot,monospace!important;font-size:clamp(19px,3vw,28px)!important;letter-spacing:2px!important;color:#fff6dc!important;text-shadow:2px 2px 0 #000,0 0 12px #f7d68b55;margin:6px 0 0!important}
dialog.rbu-league-pixel h2{font-family:RBUBoot,monospace!important;color:#ffdf9b!important;font-size:16px!important;letter-spacing:1px;text-shadow:2px 2px 0 #000}
dialog.rbu-league-pixel h3{font-family:RBUBoot,monospace!important;color:#ffdf9b!important;letter-spacing:1px}
dialog.rbu-league-pixel nav{border-bottom:3px solid #53658f!important;padding-bottom:12px!important;gap:10px!important;flex-wrap:wrap}
dialog.rbu-league-pixel nav button{min-width:116px}
dialog.rbu-league-pixel section{background:#0d1830f2!important;border:2px solid #6579a6!important;border-left:6px solid #f7d68b!important;box-shadow:4px 4px 0 #040712!important;padding:16px!important;border-radius:0!important}
dialog.rbu-league-pixel section p{color:#d3dcf2!important;font-size:13px!important;line-height:1.65!important}
dialog.rbu-league-pixel label{font-family:RBUBoot,monospace!important;color:#f2e7c8!important;font-size:12px!important;line-height:1.6;letter-spacing:.5px;text-transform:uppercase}
dialog.rbu-league-pixel main{gap:16px!important}
dialog.rbu-league-pixel main>div>div{background:#13213d!important;border:2px solid #4f6188!important;box-shadow:3px 3px 0 #040712!important;padding:12px!important;border-radius:0!important}
dialog.rbu-league-pixel main>div>div strong{font-family:RBUBoot,monospace!important;color:#ffdf9b!important;letter-spacing:1px}
dialog.rbu-league-pixel [role=status]{font-family:RBUBoot,monospace!important;color:#ffe6a4!important;text-transform:uppercase;letter-spacing:1px;text-shadow:1px 1px 0 #000}
dialog.rbu-league-pixel ::-webkit-scrollbar{width:12px;height:12px}
dialog.rbu-league-pixel ::-webkit-scrollbar-track{background:#080e1c}
dialog.rbu-league-pixel ::-webkit-scrollbar-thumb{background:#53658f;border:2px solid #1a2744}
@media(max-width:700px){dialog.rbu-league-pixel header{padding:10px!important}dialog.rbu-league-pixel nav button{min-width:0;flex:1}dialog.rbu-league-pixel section{padding:12px!important}}
`;
 function open(){
  if(!canOpen()||panel||!root.document?.body)return false;
  const doc=root.document,s=state(),side=root.RBC27CoachMode?.side?.()||root.RBC27CoachMode?.saved?.()?.side||'college';
  if(!doc.getElementById('rbu-league-pixel-css')){const st=doc.createElement('style');st.id='rbu-league-pixel-css';st.textContent=PIXEL_CSS;(doc.head||doc.documentElement).appendChild(st);}
  const style=(e,v)=>Object.assign(e.style,v);
  const node=(tag,t,v)=>{const e=doc.createElement(tag);if(t!=null)e.textContent=t;if(v)style(e,v);return e;};
  const add=(parent,tag,t,v)=>{const e=node(tag,t,v);parent.appendChild(e);return e;};
  const pixel='RBUBoot, monospace',muted='#c4cce0',gold='#f7d68b';
  const frame=panel=node('dialog',null,{position:'fixed',inset:'0',margin:'0',width:'100%',height:'100%',maxWidth:'none',maxHeight:'none',boxSizing:'border-box',border:'0',padding:'0',color:'#f4f5ff',background:'radial-gradient(ellipse at 12% 12%,#673d9266,transparent 48%),radial-gradient(ellipse at 90% 86%,#23599580,transparent 55%),radial-gradient(circle at 17px 23px,#fff 0 .7px,transparent 1.3px),linear-gradient(145deg,#0a1025,#201635 56%,#0b142b)',backgroundSize:'auto,auto,89px 83px,auto',font:'15px system-ui',overflow:'auto'});
  frame.className='rbu-league-pixel';
  frame.setAttribute('data-rbu-pixel-menu','scorebug');
  frame.setAttribute('aria-label','Coach Mode league rules');
  const shell=add(frame,'div',null,{maxWidth:'980px',minHeight:'100%',margin:'auto',padding:'clamp(12px,3vw,30px)',boxSizing:'border-box',display:'flex',flexDirection:'column',gap:'16px'});
  const header=add(shell,'header',null,{display:'flex',alignItems:'center',justifyContent:'space-between',gap:'12px',flexWrap:'wrap'});
  function button(parent,text,fn,primary=false){
   const b=add(parent,'button',text,{font:'inherit',fontWeight:'700',color:primary?'#191727':'#fff',background:primary?gold:'#252f4b',border:'2px solid '+(primary?'#fff2c6':'#bac9e3'),boxShadow:'0 3px 0 #080c19',padding:'10px 14px',cursor:'pointer',minHeight:'42px'});
   b.type='button';b.addEventListener('click',fn);return b;
  }
  button(header,'← BACK',close);
  const title=add(header,'div',null,{flex:'1',minWidth:'150px'});
  add(title,'div','COACH MODE / SETTINGS',{fontSize:'11px',letterSpacing:'2px',color:gold,fontWeight:'700'});
  add(title,'h1','LEAGUE RULES',{fontFamily:pixel,fontSize:'clamp(17px,3vw,27px)',margin:'7px 0 0'});
  add(header,'span',String(year(side))+' SEASON',{fontFamily:pixel,fontSize:'12px',color:gold});
  const nav=add(shell,'nav',null,{display:'flex',flexWrap:'wrap',gap:'8px',borderBottom:'1px solid #536180',paddingBottom:'10px'});
  const content=add(shell,'main',null,{display:'grid',gap:'14px'});
  const status=add(shell,'p','',{color:gold,margin:'0',fontSize:'13px',minHeight:'1em'});
  status.setAttribute('role','status');
  const tabs=[];
  function section(title,detail){
   const p=add(content,'section',null,{background:'#10192bd9',border:'1px solid #697a9b',borderLeft:'4px solid #b8a1ed',padding:'16px',minWidth:'0'});
   add(p,'h2',title,{fontFamily:pixel,fontSize:'15px',margin:'0 0 12px',color:'#f4f5ff'});
   if(detail)add(p,'p',detail,{color:muted,fontSize:'13px',margin:'0 0 12px',lineHeight:'1.5'});return p;
  }
  function select(parent,label,options,value){
   const l=add(parent,'label',label,{display:'block',fontWeight:'600',margin:'10px 0',fontSize:'13px'});
   const e=add(l,'select',null,{display:'block',boxSizing:'border-box',width:'100%',minHeight:'42px',marginTop:'6px',padding:'8px',background:'#202c48',color:'#fff',border:'1px solid #9aabd0',font:'inherit'});
   for(const [v,t] of options){const o=add(e,'option',t);o.value=v;}e.value=String(value??'');return e;
  }
  function grid(parent){return add(parent,'div',null,{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,230px),1fr))',gap:'12px'});}
  function overview(){
   const cy=year('college'),ny=year('nfl');
   const c=timeline(cy).college,n=timeline(ny).nfl,era=root.RBUCoachEras?.profile?.(Math.max(1998,Math.min(2026,cy)));
   const collegeDesc=era
    ? [era.postseasonFormat.summary,'Overtime: '+era.overtime.summary,'FCS: '+era.fcsPlayoffFormat.summary,'D-II: '+era.d2PlayoffFormat.summary,'NIL: '+(era.nilEra?'allowed':'not yet allowed')].join('\n')
    : c.postseason+' / '+c.fcsPlayoff+'-team FCS playoff / NIL '+(c.nil?'era':'not yet allowed');
   const p=section('ERA OVERVIEW','College overtime follows the selected historical start year in games. The 2014–2023 four-team CFP and 2024+ twelve-team CFP field are selected automatically by year in native Coach Mode. BCS 1998–2013 bowl selection, FCS, Division II, recruiting, calendar and NIL formats are reference metadata; most native systems still run.');
   const g=grid(p);
   for(const [name,desc] of (side==='nfl'?[['NFL • '+ny,n.games+' games / '+n.playoffs+' playoff teams']]:[['COLLEGE • '+cy,collegeDesc]])){
    const tile=add(g,'div',null,{padding:'12px',border:'1px solid #536180',background:'#1a2540'});
    add(tile,'strong',name,{color:gold,fontSize:'13px'});add(tile,'p',desc,{margin:'8px 0 0',lineHeight:'1.5',whiteSpace:'pre-line'});
   }
   section('AVAILABLE CONTROLS',side==='nfl'?'NFL overtime uses your selected rule policy. Historical schedule length and playoff field sizes are reference information; native league progression still applies.':'Historical college overtime and supported CFP field sizes follow the selected era policy. Custom conference moves are queued for the offseason. Historical college starts stay ROSTER PREVIEW until every system matches the year.');
  }
  function rules(){
   const current=state(),p=section('RULES MODE','Choose which supported rules your save uses. The changes apply to future games; conference moves are queued for the offseason.');
   const collegePolicy=select(p,'College era policy',[['era','Follow the historical season'],['modern','Use native modern rules']],current.collegePolicy);collegePolicy.parentElement && (collegePolicy.parentElement.hidden=side==='nfl');
   const mode=select(p,'Rule policy',side==='nfl'?[['native','Native game rules'],['yearly','Yearly overtime rules'],['custom','Custom overtime rules']]:[['native','Native controls'],['yearly','Era controls'],['custom','Enable custom conferences']],current.mode);
   const g=grid(p);g.hidden=side!=='nfl';const poss=[['sudden','Sudden death'],['modified','Opening TD wins'],['both','Both teams possess']];
   const mins=Array.from({length:15},(_,i)=>[String(i+1),(i+1)+' minutes']);
   const reg=select(g,'Regular-season overtime',mins,current.custom.regularOT),post=select(g,'Playoff overtime',mins,current.custom.postseasonOT);
   const rp=select(g,'Regular-season possession',poss,current.custom.regularPossession),pp=select(g,'Playoff possession',poss,current.custom.postseasonPossession);
   function refresh(){for(const e of [reg,post,rp,pp])e.disabled=mode.value!=='custom';}mode.addEventListener('change',refresh);refresh();
   button(p,'APPLY RULES',()=>{
    const ok=set({version:1,mode:mode.value,collegePolicy:collegePolicy.value,custom:{regularOT:Number(reg.value),postseasonOT:Number(post.value),regularPossession:rp.value,postseasonPossession:pp.value}});
    status.textContent=ok?'Rule settings applied to this save.':'Rules could not be applied outside Coach Mode.';
   },true);
  }
  function conferences(){
   const choices=root.RBC27Realignment?.manualChoices?.();
   const p=section('CONFERENCE REALIGNMENT','Browse current membership and queue a school move for the next offseason. Choose a preset or move individual schools in Custom Rules.');
   const archive=root.RBUCFBCentury;
   if(archive?.years().length)button(p,'BROWSE HISTORICAL CONFERENCES',()=>archive.open({year:year('college')}));
   if(!choices?.teams?.length||!choices?.conferences?.length){add(p,'p','Conference moves are unavailable in this save.');return;}
   const presets=select(p,'Conference preset (next offseason)',[['','Choose preset'],...alignmentPresets.map(x=>[x.id,x.label])],'');
   const presetInfo=add(p,'p','Select a preset to preview moves.',{color:muted,lineHeight:'1.5'});
   const presetButton=button(p,'QUEUE PRESET',()=>{
    const result=queueAlignmentPreset(presets.value);
    show(2);
    status.textContent=result.ok?result.count+' school moves queued; scheduler must validate next season.':result.reason;
   },true);
   function previewPreset(){
    const plan=alignmentPlan(presets.value,root.RBC27Realignment?.manualChoices?.());
    presetButton.disabled=!plan.ok||!plan.moves.length||state().mode!=='custom';
    presetInfo.textContent=!presets.value?'Select a preset to preview moves.':!plan.ok?plan.reason:plan.moves.length?plan.moves.length+' moves: '+plan.moves.map(m=>m.name).join(', ')+'. Restores '+plan.memberCount+' members of the selected conference only.':'Conference already matches this preset.';
   }
   presets.addEventListener('change',previewPreset);previewPreset();
   if(archive?.years().length){
    const historicalYear=select(p,'Historical season',archive.years().map(y=>[y,String(y)]),archive.years().includes(year('college'))?year('college'):archive.years()[0]);
    const historicalConference=select(p,'Historical conference',[], '');
    const historicalInfo=add(p,'p','',{color:muted,lineHeight:'1.5'});
    const queueHistorical=button(p,'QUEUE HISTORICAL ALIGNMENT',()=>{
     const result=queueHistoricalPreset(Number(historicalYear.value),historicalConference.value);
     show(2);status.textContent=result.ok?result.count+' historical school moves queued for the offseason.':result.reason;
    },true);
    function historicPreview(){
     const y=Number(historicalYear.value),conf=historicalConference.value,plan=archive.historicalPlan(y,conf,root.RBC27Realignment?.manualChoices?.());
     queueHistorical.disabled=!plan.ok||!plan.moves.length||state().mode!=='custom';
     historicalInfo.textContent=conf?archive.members(y,conf).length+' observed members • '+(plan.ok?(plan.moves.length?plan.moves.map(m=>m.name).join(', '):'Already matches.'):plan.reason):'Choose a conference.';
    }
    function historicalOptions(){historicalConference.replaceChildren();for(const c of archive.conferences(Number(historicalYear.value))){const o=add(historicalConference,'option',c);o.value=c;}historicPreview();}
    historicalYear.addEventListener('change',historicalOptions);historicalConference.addEventListener('change',historicPreview);historicalOptions();
   }
   const sorted=choices.teams.slice().sort((a,b)=>a.name.localeCompare(b.name));
   const confs=choices.conferences.slice().sort((a,b)=>a.name.localeCompare(b.name));
   const name=id=>confs.find(c=>c.id===id)?.name||'Conference '+id;
   const filter=select(p,'Browse conference',[['all','All conferences'],...confs.map(c=>[c.id,c.name])],'all');
   const conferenceGrid=add(p,'div',null,{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(145px,1fr))',gap:'7px',margin:'10px 0'});
   for(const c of confs.filter(c=>c.tier===1)){const count=sorted.filter(t=>(t.pending?.to??t.conference)===c.id).length;button(conferenceGrid,c.name.toUpperCase()+' • '+count,()=>{filter.value=String(c.id);search.value='';populate();});}
   const search=add(p,'input',null,{boxSizing:'border-box',width:'100%',padding:'10px',background:'#202c48',color:'white',border:'1px solid #9aabd0',font:'inherit'});
   search.type='search';search.placeholder='Search school';search.setAttribute('aria-label','Search schools');
   const team=select(p,'School',[],''),dest=select(p,'Destination',confs.map(c=>[c.id,c.name]),confs[0].id);
   const info=add(p,'p','',{color:muted,lineHeight:'1.5'});
   const memberTitle=add(p,'h3','MEMBERSHIP',{fontFamily:pixel,fontSize:'13px'});
   const memberList=add(p,'div',null,{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,180px),1fr))',gap:'6px',maxHeight:'240px',overflow:'auto'});
   function renderMembers(){
    memberList.replaceChildren();
    const selected=filter.value,query=search.value.trim().toLowerCase();
    const visible=sorted.filter(t=>(selected==='all'||t.conference===Number(selected)||t.pending?.to===Number(selected))&&t.name.toLowerCase().includes(query));
    memberTitle.textContent='MEMBERSHIP • '+visible.length+' SCHOOLS';
    for(const t of visible){
     const card=button(memberList,'',()=>{team.value=String(t.id);details();});Object.assign(card.style,{padding:'8px',background:'#1a2540',border:'1px solid #536180',fontSize:'12px',whiteSpace:'normal',textAlign:'left'});
     add(card,'strong',t.name);add(card,'div',name(t.conference)+(t.pending?' → '+name(t.pending.to):''),{color:t.pending?gold:muted,fontSize:'11px',marginTop:'4px'});
    }
   }

   const actions=add(p,'div',null,{display:'flex',flexWrap:'wrap',gap:'8px'});
   const queue=button(actions,'QUEUE MOVE',()=>{
    if(state().mode!=='custom'){status.textContent='Apply Custom Rules on the Rules tab first.';return;}
    const t=sorted.find(x=>x.id===Number(team.value));if(!t)return;
    const r=root.RBC27Realignment.manualMove(t.id,Number(dest.value));
    if(r.ok){t.pending={to:Number(dest.value),season:r.season,manual:true};details();status.textContent='Move queued for the next offseason.';}
    else status.textContent=r.reason||'Move rejected by scheduler.';
   },true);
   const undo=button(actions,'CANCEL MOVE',()=>{
    const t=sorted.find(x=>x.id===Number(team.value));if(!t)return;
    if(root.RBC27Realignment.manualCancel(t.id)){t.pending=null;details();status.textContent='Queued move canceled.';}
    else status.textContent='No custom move to cancel, or Custom Rules is not active.';
   });
   function details(){
    const t=sorted.find(x=>x.id===Number(team.value));
    queue.disabled=!t||state().mode!=='custom';undo.disabled=!t?.pending?.manual||state().mode!=='custom';
    info.textContent=t?t.name+' • '+name(t.conference)+(t.pending?' • queued: '+name(t.pending.to):''):'No matching schools.';
    if(t?.pending)dest.value=String(t.pending.to);renderMembers();previewPreset();
   }
   function populate(){
    const old=team.value,query=search.value.trim().toLowerCase();
    const matching=sorted.filter(t=>(filter.value==='all'||t.conference===Number(filter.value)||t.pending?.to===Number(filter.value))&&t.name.toLowerCase().includes(query));
    team.replaceChildren();for(const t of matching){const o=add(team,'option',t.name);o.value=String(t.id);}
    if(matching.some(t=>String(t.id)===old))team.value=old;details();
   }
   filter.addEventListener('change',populate);search.addEventListener('input',populate);team.addEventListener('change',details);populate();
   if(state().mode!=='custom')add(p,'p','Enable Custom Rules on the Rules tab to queue moves.',{color:gold,fontSize:'13px'});
  }
  const pages=[['ERA',overview],['RULES',rules],...(side==='college'?[['CONFERENCES',conferences]]:[])];
  function show(index){
   content.replaceChildren();status.textContent='';
   tabs.forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===index));b.style.background=i===index?gold:'#252f4b';b.style.color=i===index?'#191727':'#fff';});
   pages[index][1]();
  }
  pages.forEach(([label],i)=>tabs.push(button(nav,label,()=>show(i))));show(0);
  frame.addEventListener('cancel',e=>{e.preventDefault();close();});
  frame.addEventListener('close',()=>{if(panel===frame)close();});
  for(const type of ['keydown','keyup','keypress'])frame.addEventListener(type,e=>e.stopPropagation());
  doc.body.appendChild(frame);
  try{frame.showModal();}catch(_){close();return false;}
  timer=root.setInterval(()=>{if(!canOpen())close();},250);
  return true;
 }
 root.RBUDynastyRules={timeline,year,state,set,active,finishSetup,needsSetup:()=>setupPending,markSetup:()=>{setupPending=true;},nflOT,collegeEra,collegeOvertime,collegeOtPatChoice,collegeOtForcedTwo,collegeOtShootout,canOpen,open,close,alignmentPlan,queueAlignmentPreset,queueHistoricalPreset};
})(window);
