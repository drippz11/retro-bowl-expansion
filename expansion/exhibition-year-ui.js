/* Galaxy year picker, grouped by available season. Validate both native
 * lineups before letting a historical exhibition start; no dynasty saves. */
(function(root){
 'use strict';
 const R=root.RBC27,api=root.RBUHistoricalExhibition;
 if(!R||typeof R.hook!=='function'||!api||root.RBUExhibitionYearUI)return;
 const CURRENT=2026,years=[CURRENT,CURRENT],teamIds=[null,null],methods=['best-season','best-season'],lastKeys=[null,null];
 let panel=null,bar=null,session=null,picker=null,notice=null,selects=[],diffBtn=null,wasSetup=false,last='',side=0,preview=CURRENT,previewMethod='best-season',showMissing=false,customEdit=false,error='';
 const DIFFICULTY_NAMES=['','FRESHMAN','VARSITY','ALL-AMERICAN','HEISMAN','PROFESSIONAL'];
 const css=(e,v)=>Object.assign(e.style,v);
 const node=(tag,text,style)=>{const e=root.document.createElement(tag);if(text!=null)e.textContent=text;if(style)css(e,style);return e;};
 const fixtureId=i=>{try{const raw=root.ds_map_find_value(root.global.gmlexh_fix,i===0?'away_team':'home_team');if(raw==null||raw==='')return -1;const id=Number(raw);return Number.isSafeInteger(id)&&id>=0?id:-1;}catch(_){return -1;}};
 const nativeTeam=i=>{try{const m=R.master(),id=fixtureId(i);if(!m||typeof m!=='object'||!Number.isSafeInteger(id)||id<0)return null;const t=root.gml_Script_s_get_team_by_id(m,m,id);return root.ds_exists(t,1)?t:null;}catch(_){return null;}};
 const uid=i=>{try{const t=nativeTeam(i);return t==null?fixtureId(i):Number(root.ds_map_find_value(t,'uid'));}catch(_){return fixtureId(i);}};
 const teamName=i=>{try{const t=nativeTeam(i);return t==null?'':String(root.ds_map_find_value(t,'name')||'');}catch(_){return '';}};
 function allTime(i,method){const team=uid(i),A=root.RBUAllTime,name=teamName(i);const generated=A?.available?.(team,method||methods[i],name?{name}:undefined);const authored=(root.RBUHistoricalPacks||[]).find(p=>p.teamUid===team&&p.year==='all-time'&&p.coverage==='historical');for(const p of [generated,authored]){if(!p)continue;try{api.validate(p);return p;}catch(_){}}return null;}
 function regular(i){const team=uid(i),authored=(root.RBUHistoricalPacks||[]).filter(p=>p.teamUid===team&&p.year!=='all-time'),imported=root.RBUImportedRosters?.available(team)||[],known=new Set(authored.map(p=>p.year));if(team>=900000)return [...authored,...imported.filter(p=>!known.has(p.year))].sort((a,b)=>b.year-a.year);const availableYears=new Set([...authored,...imported].map(p=>p.year));return [...availableYears].map(y=>root.RBUImportedRosters?.collegePack?.(team,y)||authored.find(p=>p.year===y)||imported.find(p=>p.year===y)).filter(Boolean).sort((a,b)=>b.year-a.year);}
 function available(i){const list=regular(i).slice(),ap=allTime(i);if(ap)list.push(ap);return list;}
 const pack=(i,y=years[i])=>y==='all-time'?allTime(i,methods[i]):(!request?.custom&&request?.scenario?.year===y?root.RBUImportedRosters?.momentVariant?.(request.scenario.id,uid(i),y):null)||regular(i).find(p=>p.year===y);
 function packKey(p){return p?[p.teamUid,p.year,p.allTimeMethod||'',(p.players||[]).map(x=>x.id).join(',')].join('|'):null;}
 function setup(){try{return !!root.global?.gmlexhibition&&!!root.global?.rbCollegeExhibition&&!R.online()&&!root.RBC27CareerStart?.practice?.()&&root.room_get_name(root.g_pBuiltIn.get_current_room())==='rm_exhibition';}catch(_){return false;}}
 function sync(){
  for(let i=0;i<2;i++){
   const t=uid(i);if(teamIds[i]!==null&&teamIds[i]!==t){years[i]=CURRENT;if(side===i)preview=CURRENT;}
   teamIds[i]=t;const p=years[i]===CURRENT?null:pack(i),old=api.summary(i),key=packKey(p);
   if(p){if(lastKeys[i]!==key||old?.year!==p.year||old?.teamUid!==p.teamUid){api.select(i,p);lastKeys[i]=key;}}
   else{if(old)api.clear(i);lastKeys[i]=null;}
  }
 }
 function ready(){return years.every((y,i)=>y===CURRENT||!!pack(i));}
 function loadSelected(){
  try{
   sync();if(!ready())return {ok:false,side:years.findIndex((y,i)=>y!==CURRENT&&!pack(i)),reason:'Selected historical roster is unavailable; no current or fictional substitute will be used'};const m=R.master(),g=root.global,a=nativeTeam(0),h=nativeTeam(1);
   if(!m||!g||a==null||h==null||typeof root.rb_college_exh_rosters!=='function')throw Error('Team rosters not ready');
   g.rbCollegeExhibitionRosterDirty=true;root.rb_college_exh_rosters(m,m,a,h);
   for(let i=0;i<2;i++){
    const check=api.verifyLoaded(i,i===0?g.gmlexh_roster_p0:g.gmlexh_roster_p1);
    if(!check.ok)return {ok:false,side:i,reason:check.reason};
   }
   return {ok:true};
  }catch(e){return {ok:false,side,reason:String(e.message||e)};}
 }
 function seasonText(y){return y==='all-time'?'ALL-TIME':y===CURRENT?'CURRENT':String(y);}
 function button(label,fn){const e=node('button',label,{background:'linear-gradient(135deg,#23375b,#221a39)',color:'#f7f9ff',border:'2px solid #a9bfe7',borderRadius:'5px',boxShadow:'0 3px 0 #080d21',font:'inherit',cursor:'pointer',padding:'10px 12px',minHeight:'44px',outlineOffset:'3px'});e.type='button';e.onclick=fn;return e;}
 function close(returnFocus=true){
  if(picker)picker.style.display='none';
  if(bar)bar.inert=false;
  if(returnFocus)selects[side]?.focus?.();
  error='';customEdit=false;
 }
 function open(i){side=i;preview=years[i];previewMethod=methods[i];showMissing=false;customEdit=false;error='';bar.inert=true;picker.style.display='flex';picker.scrollTop=0;refresh();picker.querySelector('[aria-pressed=true]')?.focus();
  const requestedUid=uid(i);root.RBUAllTime?.loadTeamPool?.(requestedUid)?.then(count=>{if(count&&side===i&&uid(i)===requestedUid&&picker?.style.display!=='none')refresh();});
 }
 function apply(){
  const old=years[side],oldMethod=methods[side];years[side]=preview;methods[side]=previewMethod;
  const result=loadSelected();
  if(!result.ok){
   years[side]=old;methods[side]=oldMethod;sync();try{root.global.rbCollegeExhibitionRosterDirty=true;}catch(_){}
   error='Roster could not be verified: '+result.reason+'. Try again or choose Current.';refresh();return;
  }
  root.RBUExhibitionMatchup?.refreshRatings();
  close();refresh();
 }
 function methodSelect(i){
  const A=root.RBUAllTime;if(!A)return null;
  const sel=node('select',null,{font:'600 13px/1.4 system-ui,sans-serif',padding:'8px',borderRadius:'5px',border:'1px solid #a9bfe7',background:'#11182a',color:'#fff'});
  sel.setAttribute('data-alltime-method','1');sel.setAttribute('aria-label','All-time roster method');
  for(const m of A.methods){const o=node('option',m.label);o.value=m.id;sel.appendChild(o);}
  sel.value=previewMethod;sel.onchange=()=>{previewMethod=sel.value;customEdit=false;error='';refresh();picker.querySelector('[data-alltime-method]')?.focus();};
  return sel;
 }
 function customEditor(i,team,chosen){
  const A=root.RBUAllTime;if(!A)return null;
  const host=node('div',null,{display:'flex',flexDirection:'column',gap:'8px',marginTop:'8px',padding:'10px',background:'#0c1326',border:'1px solid #526a97',borderRadius:'7px'});
  const picks=A.customGet(team)||{};
  const rowBtn=node('div',null,{display:'flex',gap:'8px',flexWrap:'wrap'});
  rowBtn.appendChild(button(customEdit?'HIDE CUSTOMIZER':'CUSTOMIZE LINEUP',()=>{customEdit=!customEdit;refresh();picker.querySelector('[data-custom-toggle]')?.focus();}));
  const toggle=rowBtn.querySelector('button');toggle.setAttribute('data-custom-toggle','1');
  if(customEdit){const reset=button('RESET TO AUTO',()=>{A.customReset(team);customEdit=!customEdit;refresh();picker.querySelector('[data-custom-toggle]')?.focus();});reset.setAttribute('data-custom-reset','1');rowBtn.appendChild(reset);}
  host.appendChild(rowBtn);
  if(!customEdit){host.appendChild(node('div','Pick real verified players by slot. Unfilled slots auto-fill with real verified players.',{fontSize:'11px',color:'#b9c7df'}));return host;}
  const grid=node('div',null,{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(230px,1fr))',gap:'8px',maxHeight:'300px',overflowY:'auto',paddingRight:'4px'});
  for(let slot=0;slot<A.slots.length;slot++){
   const pos=A.slots[slot],wrap=node('label',null,{fontSize:'11px',color:'#dce9ff',display:'flex',flexDirection:'column',gap:'2px'});
   wrap.appendChild(node('span',pos+' slot '+(slot+1)));
   const sel=node('select',null,{font:'12px/1.35 system-ui,sans-serif',padding:'5px',borderRadius:'4px',border:'1px solid #7086ae',background:'#11182a',color:'#fff'});
   sel.setAttribute('data-custom-slot',String(slot));sel.setAttribute('aria-label',pos+' slot '+(slot+1));
   const auto=node('option','Auto - best available verified');auto.value='';sel.appendChild(auto);
   for(const c of A.candidates(team,slot)){const o=node('option',c.name+' ('+c.bestSeason+')');o.value=c.id+'|'+c.bestSeason;sel.appendChild(o);}
   sel.value=picks[slot]?picks[slot].id+'|'+picks[slot].season:'';
   sel.onchange=()=>{const next={...picks};if(sel.value)next[slot]=sel.value;else delete next[slot];A.customSet(team,next);error='';refresh();};
   wrap.appendChild(sel);grid.appendChild(wrap);
  }
  host.appendChild(grid);return host;
 }
 function currentDifficulty(){try{return Number(root.RBC27Difficulty?.setting?.())||4;}catch(_){return 4;}}
 function difficultyLabel(){const n=currentDifficulty();return DIFFICULTY_NAMES[n]||DIFFICULTY_NAMES[4];}
 function cycleDifficulty(){
  const d=root.RBC27Difficulty;if(!d||typeof d.set!=='function')return false;
  const cur=currentDifficulty(),next=cur>=5?1:cur+1;
  if(!d.set(next))return false;
  refresh();return true;
 }
 function refresh(){
  if(!panel)return;sync();
  selects.forEach((e,i)=>{e.textContent=(i===0?'AWAY':'HOME')+' • '+seasonText(years[i]);e.setAttribute('aria-label',(i===0?'Away':'Home')+' team season '+seasonText(years[i]));});
  if(diffBtn){const label=difficultyLabel();diffBtn.textContent='DIFFICULTY • '+label;diffBtn.setAttribute('aria-label','Game difficulty '+label+'. Tap to change.');diffBtn.title='Game difficulty: '+label+' (tap to cycle)';diffBtn.setAttribute('data-professional',label==='PROFESSIONAL'?'1':'0');}
  if(!picker||picker.style.display==='none')return;
  const choices=available(side);if(preview!==CURRENT&&!pack(side,preview))preview=CURRENT;
  picker.replaceChildren();
  const name=teamName(side);
  const header=node('div',null,{display:'flex',gap:'12px',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap'});
  const heading=node('h1',String(name|| (side===0?'AWAY TEAM':'HOME TEAM')).toUpperCase(),{fontSize:'clamp(20px,3vw,36px)',margin:'0',lineHeight:'1.25',overflowWrap:'anywhere'});
  const src=root.RBULeagueCreator?.logoFor?.(name,preview,uid(side)>=900000?'NFL':undefined);
  if(src){
   const crest=node('img',null,{width:'52px',height:'52px',objectFit:'contain'});
   crest.src=src;crest.alt=name+' • '+preview;header.appendChild(crest);
  }
  header.appendChild(heading);header.appendChild(button('BACK',close));picker.appendChild(header);
  picker.appendChild(node('div',(side===0?'AWAY':'HOME')+' • SELECT ROSTER SEASON',{color:'#e7ca80',fontSize:'clamp(11px,1.4vw,16px)'}));
  const layout=node('div',null,{display:'flex',flexWrap:'wrap',gap:'clamp(12px,2vw,24px)',flex:'1 0 auto',alignItems:'stretch'});
  const left=node('section',null,{flex:'1 1 240px',minWidth:'0',display:'flex',flexDirection:'column',gap:'12px',padding:'12px',background:'#10162cba',border:'1px solid #6c83ba',borderRadius:'9px'});
  left.appendChild(node('h2','AVAILABLE SEASONS',{fontSize:'clamp(12px,1.5vw,18px)',margin:'0',color:'#dce9ff'}));
  const grid=node('div',null,{display:'grid',fontSize:'clamp(11px,1vw,13px)',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,138px),1fr))',gap:'10px'});
  for(const y of [CURRENT,...choices.map(p=>p.year)]){
   const e=button(seasonText(y),()=>{preview=y;customEdit=false;error='';refresh();picker.querySelector('[aria-pressed=true]')?.focus();});e.setAttribute('aria-pressed',String(preview===y));
   if(preview===y)css(e,{background:'#f1d38d',color:'#17203a',borderColor:'#ffefbd',boxShadow:'0 0 13px #f7d68b55'});
   grid.appendChild(e);
  }
  left.appendChild(grid);
  if(!choices.length)left.appendChild(node('p','No historical lineups are available for this team yet.',{fontSize:'12px',lineHeight:'1.5',color:'#c6d3ea',margin:'0'}));
  const missing=Array.from({length:28},(_,i)=>2025-i).filter(y=>!choices.some(p=>p.year===y));
  if(missing.length){const toggle=button(showMissing?'HIDE UNAVAILABLE YEARS':'SHOW UNAVAILABLE YEARS',()=>{showMissing=!showMissing;refresh();picker.querySelector('[data-unavailable-toggle]')?.focus();});css(toggle,{fontSize:'clamp(10px,1vw,12px)',lineHeight:'1.5'});toggle.setAttribute('data-unavailable-toggle','1');toggle.setAttribute('aria-expanded',String(showMissing));left.appendChild(toggle);
   if(showMissing){const unavailable=node('div',null,{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(63px,1fr))',gap:'5px'});missing.forEach(y=>unavailable.appendChild(node('span',String(y),{fontSize:'11px',textAlign:'center',padding:'7px',color:'#bbc6dd',background:'#101827'})));left.appendChild(unavailable);left.appendChild(node('div','Roster data not yet available.',{fontSize:'11px',color:'#c6d3ea'}));}}
  if(preview==='all-time'&&root.RBUAllTime){
   const mSel=methodSelect(side);
   if(mSel){const lab=node('label','ALL-TIME METHOD',{fontSize:'11px',color:'#e7ca80',display:'flex',flexDirection:'column',gap:'4px'});lab.appendChild(mSel);const method=root.RBUAllTime.methods.find(m=>m.id===previewMethod);if(method)left.appendChild(node('div',method.description,{fontSize:'11px',color:'#c6d3ea',lineHeight:'1.4'}));}
  }
  layout.appendChild(left);
  const right=node('section',null,{flex:'2 1 350px',minWidth:'0',display:'flex',flexDirection:'column',gap:'10px',padding:'14px',background:'#10162cde',border:'1px solid #6c83ba',borderRadius:'9px'});
  const chosen=preview==='all-time'?allTime(side,previewMethod):pack(side,preview);
  const title=preview==='all-time'&&chosen?.allTimeMethodLabel?'ALL-TIME LINEUP • '+chosen.allTimeMethodLabel.toUpperCase():seasonText(preview)+' LINEUP';
  right.appendChild(node('h2',title,{fontSize:'clamp(15px,2vw,24px)',color:'#f1d38d',margin:'0'}));
  if(chosen){
   const real=chosen.players.filter(p=>p.origin==='historical').length;
   const coverage=real===chosen.players.length?'Historical lineup':real?'Mixed lineup':'Fictional lineup';
   right.appendChild(node('div',coverage+' • '+real+' of '+chosen.players.length+' historical players',{font:'600 clamp(13px,1.1vw,16px)/1.4 system-ui,sans-serif',color:'#dce9ff'}));
   if(chosen.generated)right.appendChild(node('div',(chosen.evidenceNote||'Generated from verified historical roster records.')+' Game ratings are estimates, not verified real-world stats.',{fontSize:'11px',lineHeight:'1.4',color:'#c6d3ea'}));
   if(chosen.imported)right.appendChild(node('div','Real season roster selection • approximate ratings and ages • starters not guaranteed',{fontSize:'11px',lineHeight:'1.4',color:'#c6d3ea'}));
   const list=node('div');list.className='rbe-depth';
   const groups=[['OFFENSE',['QB','RB','WR','TE','OL']],['DEFENSE',['DL','OLB','MLB','DB','S']],['SPECIAL TEAMS',['K','P']]];
   for(const [groupTitle,positions] of groups){
    const section=node('section');
    section.appendChild(node('h3',groupTitle));
    for(const p of chosen.players.filter(player=>positions.includes(player.pos))){const item=node('div');item.appendChild(node('b',p.pos));if(chosen.generated&&p.qualification){item.appendChild(node('span',p.first+' '+p.last+' • '+(p.selectedSeason??'Unknown season')));item.appendChild(node('div',p.qualification.reason,{fontSize:'10px',lineHeight:'1.35',color:'#aebbd4'}));}else item.appendChild(node('span',p.first+' '+p.last+(p.origin==='fictional'?' (fictional)':'')));section.appendChild(item);}
    list.appendChild(section);
   }
   right.appendChild(list);right.appendChild(node('div','Game ratings are estimates.',{font:'13px/1.4 system-ui,sans-serif',color:'#bbc6dd'}));
   if(preview==='all-time'&&previewMethod==='custom'&&root.RBUAllTime){const ed=customEditor(side,uid(side),chosen);if(ed)right.appendChild(ed);}
  }else right.appendChild(node('p','Use this team’s current roster.',{font:'16px/1.5 system-ui,sans-serif',color:'#dce9ff'}));
  layout.appendChild(right);picker.appendChild(layout);
  notice=node('div',error||'',{fontSize:'12px',color:'#ffd2ca',lineHeight:'1.4'});notice.hidden=!error;notice.setAttribute('role','status');picker.appendChild(notice);
  const use=button('USE '+(preview==='all-time'?'ALL-TIME':seasonText(preview))+' ROSTER',apply);css(use,{background:'#f1d38d',color:'#17203a',borderColor:'#fff2c5',alignSelf:'stretch',fontSize:'clamp(11px,1.35vw,17px)'});picker.appendChild(use);
 }
 // The game canvas is centered at a fixed aspect ratio. Anchor the buttons to
 // its actual bounds, including when the device rotates or exits fullscreen.
 function alignBar(){
  if(!bar)return;
  const rect=root.document.getElementById('canvas')?.getBoundingClientRect();
  if(!rect?.width||!rect.height)return;
  css(bar,{top:rect.top+'px',left:rect.left+'px',width:rect.width+'px',height:rect.height+'px'});
 }
 function mount(){
  panel=node('div');panel.id='rbe-seasons';
  bar=node('div');bar.className='rbe-years';
  bar.setAttribute('role','group');
  bar.setAttribute('aria-label','Exhibition season selection');
  for(let i=0;i<2;i++){
   const e=node('button');e.type='button';
   e.setAttribute('aria-haspopup','dialog');
   e.onclick=()=>open(i);
   selects.push(e);bar.appendChild(e);
  }
  diffBtn=node('button');diffBtn.type='button';diffBtn.id='rbe-exhibition-difficulty';
  diffBtn.onclick=cycleDifficulty;bar.appendChild(diffBtn);
  panel.appendChild(bar);
  for(const k of ['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend','click','keydown','keyup','keypress']){
   panel.addEventListener(k,event=>event.stopPropagation());
  }
  root.addEventListener('resize',alignBar);
  const canvas=root.document.getElementById('canvas');
  if(canvas && root.ResizeObserver)new root.ResizeObserver(alignBar).observe(canvas);
  picker=node('div',null,{position:'absolute',inset:'0',display:'none',flexDirection:'column',gap:'12px',padding:'clamp(12px,3vw,32px)',boxSizing:'border-box',background:'radial-gradient(ellipse at 14% 21%,#8b42bb55,transparent 52%),radial-gradient(ellipse at 85% 74%,#2466b965,transparent 50%),radial-gradient(circle at 19% 31%,#f5f6ff 0 1px,transparent 1.8px),radial-gradient(circle at 72% 61%,#ccdfff 0 1px,transparent 1.7px),radial-gradient(circle at 39% 82%,#d9bfff 0 .8px,transparent 1.5px),linear-gradient(145deg,#050817,#24113d 54%,#060d23)',backgroundSize:'auto,auto,73px 67px,113px 97px,47px 59px,auto',color:'#fff',pointerEvents:'auto',overflowY:'auto'});
  picker.setAttribute('role','dialog');picker.setAttribute('aria-modal','true');picker.setAttribute('aria-label','Select historical roster season');
  picker.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close();}else if(e.key==='Tab'){const buttons=[...picker.querySelectorAll('button:not([disabled]),select:not([disabled])')];if(!buttons.length)return;if(e.shiftKey&&root.document.activeElement===buttons[0]){e.preventDefault();buttons.at(-1).focus();}else if(!e.shiftKey&&root.document.activeElement===buttons.at(-1)){e.preventDefault();buttons[0].focus();}}});
  for(const k of ['keyup','keypress'])picker.addEventListener(k,e=>e.stopPropagation());
  panel.appendChild(picker);root.document.body.appendChild(panel);refresh();
 }
 R.hook('btn_click_Exhibition_Play','expansion/exhibition-year',native=>function(){
  if(setup()&&request){
   if(!['ready','launching'].includes(request.phase)||!matches(request))return;
   const g=root.global;
   g.gmlexh_use_roster_p0=g.gmlexh_use_roster_p1=true;
   if(!request.custom)R.master().gmlplayerteamindex=request.scenario.offense;
  }
  if(setup()){sync();if(years.some(y=>y!==CURRENT)||[0,1].some(i=>!api.verifyLoaded(i,i===0?root.global.gmlexh_roster_p0:root.global.gmlexh_roster_p1).ok)){const result=loadSelected();if(!result.ok){if(panel){open(result.side);error='Roster could not be verified: '+result.reason+'. Try again or choose Current.';refresh();}return;}}}
  return native.apply(this,arguments);
 });
 // Cosmetic polling must not query engine state until the native loading overlay has finished.
 function booting(){
  const boot=root.document?.getElementById?.('rbu-boot');
  if(boot?.id!=='rbu-boot'||boot.hidden||boot.getAttribute?.('aria-hidden')==='true')return false;
  const css=root.getComputedStyle?.(boot);
  return !css||(css.display!=='none'&&css.visibility!=='hidden'&&css.opacity!=='0');
 }

 let request=null;
 function cancelMoment(){request=null;}
 function queueMoment(sc){
  cancelMoment();
  const scenario=sc.custom?sc:root.RBUHistoricalMoments?.getCatalogScenario(sc.id);
  if(!scenario)return false;
  request={scenario,custom:!!sc.custom,message:'Loading matchup…',phase:'pending',deadline:Date.now()+30000};
  return true;
 }
 function collegeId(t){
      const normalize=name=>String(name||'').toLowerCase().replace(/[^a-z0-9]/g,'');
      const aliases={appalachianstate:'appstate'};
      const key=normalize(t.name),wanted=aliases[key]||key;
      const list=R.master()?.gmlteamlist;
      if(list==null||!root.ds_exists(list,2)||!wanted)return null;
      const ids=[];
      for(let i=0;i<root.ds_list_size(list);i++){
       const map=root.ds_list_find_value(list,i);
       if(normalize(root.ds_map_find_value(map,'name'))!==wanted)continue;
       const raw=root.ds_map_find_value(map,'uid');
       if(raw==null||raw==='')continue;
       const id=Number(raw);
       if(Number.isSafeInteger(id)&&id>=0)ids.push(id);
      }
      return ids.includes(t.uid)?t.uid:ids.length===1?ids[0]:null;
 }
 function matches(job){
  return job.session===session&&job.ids.every((id,i)=>fixtureId(i)===id&&years[i]===job.years[i]);
 }
 function fail(job,e){
  if(job!==request)return;
  job.phase='failed';job.message=String(e.message||e)+' • Dismiss to use regular Exhibition';
 }
 async function prepare(job){
  const sc=job.scenario,g=root.global,m=R.master(),hs=root.RBC27HighSchools;
  job.session=session;job.phase='loading';
  try{
   const teams=[sc.teams.away,sc.teams.home];
   if(sc.sport==='nfl'){
    const clubs=root.RBUNFLHistory.clubs();
    const ids=teams.map(t=>clubs.indexOf(t.club));
    if(ids.includes(-1)||ids[0]===ids[1])throw Error('Unknown NFL matchup');
    job.ids=ids.map(id=>900000+id);
    if(!hs?.startHistoricPro)throw Error('Reload to update Pro Exhibition');
    await hs.startHistoricPro(job.ids,()=>request===job&&job.phase==='loading'&&session===job.session);
    if(request!==job||job.phase!=='loading'||job.session!==session)return;
   }else{
    const ids=teams.map(collegeId);
    if(hs?.active?.()||ids.includes(null)||ids[0]===ids[1])throw Error('College matchup unavailable');
    job.ids=ids;
    root.ds_map_set(g.gmlexh_fix,'away_team',ids[0]);
    root.ds_map_set(g.gmlexh_fix,'home_team',ids[1]);
    root.room_goto(root.YYASSET_REF(0x0300002f));
   }
   m.gmlplayerteamindex=sc.offense===1?1:0;
   g.gmlexh_use_roster_p0=g.gmlexh_use_roster_p1=true;
   job.phase='lineups';
  }catch(e){fail(job,e);}
 }
 function finish(job){
  const sc=job.scenario;
  try{
   if(!job.ids.every((id,i)=>id===uid(i)&&id===fixtureId(i)))throw Error('Team selection changed');
   sync();
   const missing=[0,1].filter(i=>pack(i,sc.year)?.coverage!=='historical');
   if(missing.length&&!job.custom&&sc.type!=='what-if')throw Error(sc.year+' historical roster unavailable: '+missing.map(i=>i?sc.teams.home.name:sc.teams.away.name).join(', '));
   const complete=missing.length===0;
   years.fill(complete?sc.year:CURRENT);
   const result=loadSelected();
   if(!result.ok)throw Error(result.reason);
   job.years=years.slice();
   root.RBUExhibitionMatchup?.refreshRatings?.();
   job.phase='ready';
   job.message=!complete&&!job.custom?'Challenge • current lineups':job.custom?'Custom matchup ready • Press Play Game':sc.year+' lineups verified • Starting moment…';
   refresh();
  }catch(e){years.fill(CURRENT);sync();loadSelected();fail(job,e);}
 }
 function launchMoment(job){
  if(job.custom||!matches(job))return;
  try{
   const result=loadSelected();if(!result.ok)throw Error(result.reason);
   const m=R.master();if(typeof root.gml_Script_btn_click_Exhibition_Play!=='function')throw Error('Native Play action unavailable');
   job.phase='launching';job.deadline=Date.now()+15000;
   m.gmlplayerteamindex=job.scenario.offense;
   root.gml_Script_btn_click_Exhibition_Play(m,m);
  }catch(e){fail(job,e);}
 }
 function beginMoment(c){
  // Native Play can run through a cached GameMaker callback. Resolve the
  // verified job on controller creation independently of the UI wrapper.
  const job=request,g=root.global;
  if(!['ready','launching'].includes(job?.phase)||job.custom||!g?.gmlexhibition||!g.rbCollegeExhibition||R.online()||
     job.session!==(g.rbCollegeExhibitionSnapshot||g.gmlexh_fix)||
     !c?.gmlteam||!job.ids.every((id,i)=>years[i]===job.years[i]&&Number(root.ds_map_find_value(c.gmlteam[i],'uid'))===id))return false;
  const sc=job.scenario;
  if(!root.RBUHistoricalMoments?.injectController?.(c,sc)){fail(job,Error('Historic situation could not be initialized'));return false;}
  root.RBEFeatureHub?.trackMoment?.(c,sc);
  cancelMoment();return true;
 }
 function tick(){
  if(booting()||root.document?.hidden)return;
  const active=setup(),g=root.global;
  const current=g?.gmlexhibition && g.rbCollegeExhibition ? g.rbCollegeExhibitionSnapshot || g.gmlexh_fix : null;
  // Team, roster and options rooms are part of the same exhibition. Only
  // reset both selections for a new session. sync() handles one changed team.
  if(current!==session){
   if(request?.session&&request.session!==current)cancelMoment();
   session=current;years.fill(CURRENT);teamIds.fill(null);last='';
   api.clear(0);api.clear(1);lastKeys[0]=null;lastKeys[1]=null;
   if(panel)close(false);
  }
  if(active!==wasSetup){
   if(active && !panel)mount();
   if(panel){
    close(false);panel.style.display=active?'block':'none';
    root.document.documentElement.classList.toggle('rbe-exhibition',active);
    // Avoid the host's floating update button covering the home season.
    if(root.parent!==root)root.parent.postMessage({rbeExhibition:active},root.location.origin);
   }
   if(active){alignBar();refresh();}
  }
  if(active){
   const job=request;
   if(job&&['pending','loading','lineups','launching'].includes(job.phase)&&Date.now()>job.deadline)fail(job,Error('Matchup setup timed out. Try again'));
   else if(job?.phase==='pending')prepare(job);
   else if(job?.phase==='lineups')finish(job);
   else if(job?.phase==='ready'&&!job.custom)launchMoment(job);
   else if(job?.years&&!matches(job))fail(job,Error('Teams or seasons changed'));
   const key=[uid(0),uid(1),...years,currentDifficulty()].join(':');if(key!==last){last=key;refresh();}
  }
  wasSetup=active;
 }
 root.RBUImportedRosters?.ensureFbgmIndex?.();
 root.RBUImportedRosters?.onFbgmLoaded?.(()=>{try{refresh();}catch(_){}});
 root.RBUNFLArchiveRosters?.ensureIndex?.();
 root.RBUNFLArchiveRosters?.onLoaded?.(()=>{try{root.RBUImportedRosters?.clearCache?.();refresh();}catch(_){}});
 root.RBUExhibitionYearUI={queueMoment,cancelMoment,beginMoment,
 momentStatus:()=>request&&({phase:request.phase,message:request.message}),
 acceptCurrent(){return false;},
 years:()=>years.slice(),ready,available,loadSelected,refresh,difficulty:currentDifficulty,cycleDifficulty,method:i=>methods[i],allTimeMethods:()=>root.RBUAllTime?root.RBUAllTime.methods.slice():[]};
 root.setInterval(tick,200);
})(window);

