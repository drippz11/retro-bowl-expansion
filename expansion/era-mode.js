/* Football Eras Mode. Six curated entry points that connect to the existing
   CFB/NFL history archives and dynasty rule profiles. It never claims a full
   historical franchise save is ready when the native adapters are missing. */
(function(root){
 'use strict';
 if(root.RBUFootballEras)return;
 const KEY='rbe-football-era-v1';
 const ERAS=Object.freeze([
  Object.freeze({id:'2002-brady',year:2002,sport:'NFL',title:'The Brady Era',kicker:'2002 • NFL',
   summary:'The beginning of the modern 32-team NFL. The Houston Texans begin play as the 32nd franchise, and the league plays in eight four-team divisions.',
   notes:Object.freeze(['32 teams and eight divisions','2002 NFL schedule and draft archive','Archive only: native 16-game season saves are not supported'])}),
  Object.freeze({id:'2004-dynasty',year:2004,sport:'COLLEGE',title:'The Dynasty Era',kicker:'2004 • COLLEGE',
   summary:'Build a college program in the BCS era. The postseason format, overtime rules and recruiting cycle follow the 2004 college profile.',
   notes:Object.freeze(['BCS postseason profile','2004 overtime and clock rules','Recruiting class and draft class point to the following year'])}),
  Object.freeze({id:'2010-spread',year:2010,sport:'COLLEGE',title:'The Spread Revolution',kicker:'2010 • COLLEGE',
   summary:'College football during the rise of spread and up-tempo offenses. Use the 2010 rules profile and build around speed and space.',
   notes:Object.freeze(['BCS postseason profile','2010 overtime and clock rules','Spread identity pairs with custom playbook schemes'])}),
  Object.freeze({id:'2014-playoff',year:2014,sport:'COLLEGE',title:'The Playoff Era',kicker:'2014 • COLLEGE',
   summary:'Start with the first season of the four-team College Football Playoff. The era profile uses the 2014 postseason and overtime rules.',
   notes:Object.freeze(['Four-team College Football Playoff','2014 overtime and clock rules','NIL rules are not active in this era'])}),
  Object.freeze({id:'2021-nil',year:2021,sport:'COLLEGE',title:'The NIL Era',kicker:'2021 • COLLEGE',
   summary:'College athletics enters the name, image and likeness era. The 2021 profile uses the four-team CFP and revised overtime rules.',
   notes:Object.freeze(['NIL era flag enabled from 2021','Four-team CFP profile','Revised overtime rules: two-point tries are required starting in the second overtime'])}),
  Object.freeze({id:'2026-modern',year:2026,sport:'COLLEGE',title:'The Modern Era',kicker:'2026 • MODERN',
   summary:'Create your own football history in the current era. The 2026 college profile uses the 12-team CFP and current rules; the 2026 NFL archive is also available.',
   notes:Object.freeze(['12-team College Football Playoff profile','Current college overtime and first-down clock rules','2026 NFL schedule and draft archive'])})
 ]);
 function storage(){try{return root.localStorage||null;}catch(_){return null;}}
 function find(id){return ERAS.find(e=>e.id===String(id))||null;}
 function clone(v){return JSON.parse(JSON.stringify(v));}
 function selectedId(){try{const raw=JSON.parse(storage()?.getItem(KEY)||'null');return raw&&find(raw.id)?raw.id:null;}catch(_){return null;}}
 function selected(){return find(selectedId());}
 function select(id){const era=find(id);if(!era)return {ok:false,error:'unknown-era'};try{storage()?.setItem(KEY,JSON.stringify({v:1,id:era.id}));}catch(_){}return {ok:true,era:clone(era)};}
 function nflTimeline(year){
  try{const t=root.RBUDynastyRules?.timeline?.(year)?.nfl;if(t)return clone(t);}catch(_){}
  return {games:year<2021?16:17,playoffs:year<2020?12:14,regularOT:year<2017?15:10,postseasonOT:15,regularPossession:year<2012?'sudden':year<2025?'modified':'both',postseasonPossession:year<2010?'sudden':year<2022?'modified':'both'};
 }
 function collegeProfile(year){
  try{return root.RBUCoachEras?.profile?.(year)||null;}catch(_){return null;}
 }
 function readiness(era){
  try{const r=root.RBUCoachEras?.readiness?.(era.year);if(r)return {ready:!!r.ready,native:!!r.native,missing:Array.isArray(r.missing)?r.missing.slice():[]};}catch(_){}
  return {ready:era.year===2026,native:era.year===2026,missing:era.year===2026?[]:['native historical adapter not confirmed']};
 }
 function profile(id){
  const era=find(id);if(!era)return null;
  const out=clone(era);
  if(era.sport==='COLLEGE'){const p=collegeProfile(era.year);if(p)out.college={postseason:p.postseason,fcsPlayoff:p.fcsPlayoff,d2Playoff:p.d2Playoff,overtime:p.overtime,patChoiceThroughRound:p.patChoiceThroughRound,mandatoryTwoPointFrom:p.mandatoryTwoPointFrom,alternatingTwoPointFrom:p.alternatingTwoPointFrom,firstDownStopsClock:p.firstDownStopsClock,twoMinuteTimeout:p.twoMinuteTimeout,nilEra:p.nilEra,nextRecruitingClass:p.nextRecruitingClass,nextDraftClass:p.nextDraftClass};}
  out.nfl=nflTimeline(era.year);
  out.readiness=readiness(era);
  try{
   if(era.sport==='NFL'){
    const c=root.RBUNFLEraData?.coverage?.(era.year);out.archive=c?{kind:'nfl',available:true,source:'nflverse schedule and draft archive',regular:c.regular,postseason:c.postseason,draft:c.draft,nativeSchedule:!!c.nativeSchedule}:{kind:'nfl',available:false};
   }else{
    const years=root.RBUCFBCentury?.years?.();const cfb=years?years.includes(era.year):false;
    const nflCov=era.year===2026?root.RBUNFLEraData?.coverage?.(era.year):null;
    if(era.year===2026&&nflCov&&nflCov.regular>0)out.archive={kind:'nfl',available:true,source:'nflverse schedule and draft archive',regular:nflCov.regular,postseason:nflCov.postseason,draft:nflCov.draft,nativeSchedule:!!nflCov.nativeSchedule};
    else out.archive={kind:'college',available:cfb,source:'observed college football archive'};
   }
  }catch(_){out.archive={kind:era.sport==='NFL'?'nfl':'college',available:false};}
  return out;
 }
 function list(){return ERAS.map(e=>profile(e.id));}
 function applyRules(id){
  const era=find(id);if(!era)return {ok:false,error:'unknown-era'};
  const rules=root.RBUDynastyRules;
  if(!rules?.set||!rules?.active?.())return {ok:false,error:'no-active-dynasty'};
  try{
   const current=rules.state?.()||{};
   const next={version:1,mode:'yearly',collegePolicy:'era',setupPending:false,custom:current.custom};
   if(!rules.set(next))return {ok:false,error:'rules-rejected'};
   let year=null;try{year=rules.year?.('college')??null;}catch(_){}
   return {ok:true,era:era.id,mode:'yearly',rulesYear:year,message:'Era rules are enabled. College games use the active Coach Mode start year.'};
  }catch(e){return {ok:false,error:String(e?.message||e)};}
 }
 function close(){const old=panel;panel=null;if(old){try{if(old.open)old.close();}catch(_){}try{old.remove();}catch(_){}return true;}return false;}
 function nativeRow(row){const target=root.document?.getElementById?.('rbm')?.querySelector?.('[data-row="'+row+'"]');if(!target)return false;close();target.click();return true;}
 function launchArchive(id){
  const era=find(id);if(!era)return {ok:false,error:'unknown-era'};
  select(era.id);
  try{
   const info=profile(era.id),kind=info?.archive?.kind||(era.sport==='NFL'?'nfl':'college');
   if(kind==='nfl'){if(!root.RBUNFLEraData?.open)return {ok:false,error:'archive-unavailable'};const ok=root.RBUNFLEraData.open({year:era.year});return ok===false?{ok:false,error:'archive-unavailable'}:{ok:true,view:'nfl-archive',year:era.year};}
   if(!root.RBUCFBCentury?.open)return {ok:false,error:'archive-unavailable'};const ok=root.RBUCFBCentury.open({year:era.year});return ok===false?{ok:false,error:'archive-unavailable'}:{ok:true,view:'college-archive',year:era.year};
  }catch(e){return {ok:false,error:String(e?.message||e)};}
 }
 function launchCoach(id){
  const era=find(id);if(!era)return {ok:false,error:'unknown-era'};
  select(era.id);const ok=nativeRow(1);
  return {ok,view:'coach-mode',year:era.year,instruction:ok?'Choose the '+era.year+' start year in Coach Mode. Your era selection is saved.':'Coach Mode menu is not available right now.'};
 }
 function launchNflArchive(id){
  const era=find(id)||find('2026-modern');if(!era)return {ok:false,error:'unknown-era'};
  select(era.id);try{const ok=root.RBUNFLEraData?.open?.({year:era.year});return ok===false||!root.RBUNFLEraData?.open?{ok:false,error:'archive-unavailable'}:{ok:true,view:'nfl-archive',year:era.year};}catch(e){return {ok:false,error:String(e?.message||e)};}
 }
 let panel=null;

 function show(){
  const doc=root.document;if(!doc?.body||typeof doc.createElement!=='function')return false;
  close();
  if(!doc.getElementById('rbe-era-mode-css')){
   const st=doc.createElement('style');st.id='rbe-era-mode-css';
   st.textContent='#rbe-football-eras{position:fixed;inset:0;margin:0;width:100%;height:100%;max-width:none;max-height:none;padding:0;border:0;background:radial-gradient(ellipse at 12% 5%,#4b3868,transparent 50%),linear-gradient(140deg,#142740,#14172f);color:#f4f1e5;font:14px system-ui,sans-serif;z-index:84;overflow:auto;text-align:left}#rbe-football-eras *{box-sizing:border-box}#rbe-football-eras .er-shell{max-width:1120px;margin:auto;padding:clamp(14px,3vw,36px);display:flex;flex-direction:column;gap:14px}#rbe-football-eras header{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;border-bottom:2px solid #a9b6ca;padding-bottom:12px}#rbe-football-eras h1{margin:0;font-size:clamp(18px,3vw,28px);font-family:monospace;color:#fff}#rbe-football-eras .er-kicker{color:#f1cb78;font-size:10px;letter-spacing:1px;font-family:monospace}#rbe-football-eras .er-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:12px}#rbe-football-eras .er-card{background:#1a2941;border:2px solid #8393ac;box-shadow:3px 3px 0 #0c1426;padding:14px;display:flex;flex-direction:column;gap:6px}#rbe-football-eras .er-card[data-selected=true]{border-color:#f1cb78;box-shadow:3px 3px 0 #0c1426,inset 0 0 0 1px #f1cb78}#rbe-football-eras .er-year{font:20px monospace;color:#f4d28d}#rbe-football-eras h2{margin:0;font-size:17px;color:#fff}#rbe-football-eras p{margin:2px 0;color:#cfd8e6;line-height:1.45;font-size:12px}#rbe-football-eras ul{margin:4px 0 6px 18px;padding:0;color:#dce5f3;font-size:11px;line-height:1.5}#rbe-football-eras .er-meta{font:10px monospace;color:#b8d8ff}#rbe-football-eras .er-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:auto;padding-top:6px}#rbe-football-eras button{background:#253b5b;border:2px solid #c7d1e0;color:#fff;padding:8px 10px;min-height:36px;cursor:pointer;font:10px monospace;box-shadow:inset 2px 2px #5a708b,0 2px #0b1424}#rbe-football-eras button.primary{background:#f0cc82;color:#142033;border-color:#fff3cc}#rbe-football-eras button:disabled{opacity:.45;cursor:not-allowed}#rbe-football-eras button:focus-visible{outline:2px solid #f4d28d;outline-offset:2px}#rbe-football-eras .er-status{border:2px solid #687c9b;background:#102842;padding:8px 10px;font-size:11px;color:#d1fae5;min-height:34px}@media(max-width:520px){#rbe-football-eras .er-card{padding:11px}}';
   doc.head.appendChild(st);
  }
  const el=(tag,cls,text,parent,attrs)=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=String(text);if(attrs)for(const k of Object.keys(attrs)){if(k==='onClick')e.addEventListener('click',attrs[k]);else if(k==='disabled')e.disabled=!!attrs[k];else e.setAttribute(k,attrs[k]);}if(parent)parent.appendChild(e);return e;};
  const dlg=panel=el('dialog',null,null,doc.body);dlg.id='rbe-football-eras';dlg.setAttribute('aria-label','Football Eras');dlg.addEventListener('cancel',e=>{e.preventDefault();close();});try{dlg.showModal?.();}catch(_){}
  const shell=el('div','er-shell',null,dlg),head=el('header',null,null,shell),title=el('div',null,null,head);
  el('div','er-kicker','EXPLORE FEATURES / LONGEVITY',title);el('h1',null,'FOOTBALL ERAS',title);
  const top=el('div','er-actions',null,head);el('button',null,'NFL ARCHIVE',top,{onClick:()=>{const r=launchNflArchive(selectedId());status.textContent=r.ok?'Opened NFL archive.':(r.error||'Archive unavailable.');}});el('button',null,'CLOSE',top,{onClick:close});
  el('p',null,'Choose an era. Each card opens the real history archive and can enable era rules in an active dynasty. Full historical seasons still depend on native save support. Start years for Coach Mode are chosen inside Coach Mode.',shell);
  const status=el('div','er-status',selectedId()?'Selected era: '+selected()?.title:'Select an era to begin.',shell);status.setAttribute('role','status');
  const grid=el('div','er-grid',null,shell);
  for(const era of list()){
   const card=el('article','er-card',null,grid,{'data-selected':String(selectedId()===era.id),'data-era':era.id});
   el('div','er-meta',era.kicker,card);el('div','er-year',era.year+' · '+era.title,card);el('p',null,era.summary,card);
   const ul=el('ul',null,null,card);
   for(const n of era.notes)el('li',null,n,ul);
   if(era.college){
    el('p',null,'Postseason: '+era.college.postseason+' · OT: '+era.college.overtime.summary+'.',card);
    el('div','er-meta','FCS playoff: '+era.college.fcsPlayoff+' teams · D-II playoff: '+era.college.d2Playoff+' teams',card);
   }else{
    el('div','er-meta','NFL: '+era.nfl.games+'-game schedule · '+era.nfl.playoffs+'-team playoffs · regular OT '+era.nfl.regularOT+' min ('+era.nfl.regularPossession+')',card);
   }
   el('div','er-meta','Archive: '+(era.archive?.available?era.archive.source:'not available in the current data')+' · Save readiness: '+(era.readiness.ready?'ready':'preview only')+'.',card);
   const actions=el('div','er-actions',null,card);
   el('button','primary','OPEN ARCHIVE',actions,{disabled:!era.archive?.available,onClick:()=>{const r=launchArchive(era.id);if(r.ok){close();}else{status.textContent='Archive is not available in this build.';}}});
   el('button',null,'COACH MODE',actions,{onClick:()=>{const r=launchCoach(era.id);status.textContent=r.instruction;}});
   el('button',null,'USE RULES',actions,{disabled:!root.RBUDynastyRules?.active?.(),onClick:()=>{const r=applyRules(era.id);status.textContent=r.ok?r.message:(r.error==='no-active-dynasty'?'Start or load a Coach Mode dynasty first.':'Could not enable era rules.');if(r.ok){select(era.id);}}});
   el('button',null,'SELECT',actions,{onClick:()=>{const r=select(era.id);status.textContent=r.ok?'Selected '+era.title+'. Your choice is saved.':'Could not save selection.';if(r.ok)for(const cardEl of Array.from(grid.children||[])){const id=typeof cardEl.getAttribute==='function'?cardEl.getAttribute('data-era'):cardEl.attrs?.['data-era'];cardEl.setAttribute('data-selected',String(id===era.id));}}});
  }
  return true;
 }
 function toggle(){if(panel)close();else show();}
 root.RBUFootballEras={eras:()=>ERAS.map(e=>clone(e)),list,profile,selected,selectedId,select,applyRules,launchArchive,launchCoach,launchNflArchive,readiness,show,open:show,close,toggle};
})(window);
