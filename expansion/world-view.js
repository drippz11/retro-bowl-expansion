/* Optional Campus View / City View. Original procedural pixel-art world
   drawn on a canvas. Off by default. Opens existing management screens only. */
(function(root){
 'use strict';
 const KEY='rb_expansion_world_v1', GRID_W=30, GRID_H=18, TILE=24;
 const bool=v=>typeof v==='boolean';
 const defaultSettings={campusView:false,cityView:false,defaultView:'auto',animatedCrowds:true,animatedVehicles:true,weatherEffects:true,dayNightCycle:true,constructionAnimations:true,championshipCelebrations:true,interiorScenes:true,ambientSound:false,cameraSpeed:1,zoomLevel:1,graphicsQuality:'high',reducedMotion:false,lowPerformance:false};
 const settingSpec={campusView:'bool',cityView:'bool',defaultView:['auto','campus','city'],animatedCrowds:'bool',animatedVehicles:'bool',weatherEffects:'bool',dayNightCycle:'bool',constructionAnimations:'bool',championshipCelebrations:'bool',interiorScenes:'bool',ambientSound:'bool',cameraSpeed:['0.5','1','1.5','2'],zoomLevel:['0.75','1','1.25'],graphicsQuality:['low','medium','high'],reducedMotion:'bool',lowPerformance:'bool'};
 const campusPresets={
  'small-d2':{name:'SMALL DIVISION II CAMPUS',stadium:1,accent:'#3b6ea5'},
  'traditional-fcs':{name:'TRADITIONAL FCS CAMPUS',stadium:2,accent:'#6a4c93'},
  'modern-fbs':{name:'MODERN FBS CAMPUS',stadium:3,accent:'#1f6f78'},
  'historic-college':{name:'HISTORIC COLLEGE CAMPUS',stadium:2,accent:'#7a3b2e'},
  'elite-powerhouse':{name:'ELITE FOOTBALL POWERHOUSE',stadium:5,accent:'#9c7a2e'},
  'urban-university':{name:'URBAN UNIVERSITY',stadium:3,accent:'#345995'},
  'rural-university':{name:'RURAL UNIVERSITY',stadium:2,accent:'#4f772d'}
 };
 const cityPresets={
  'downtown-stadium':{name:'DOWNTOWN STADIUM',stadium:4,accent:'#2b4c7e'},
  'suburban-complex':{name:'SUBURBAN FOOTBALL COMPLEX',stadium:3,accent:'#2f6b4f'},
  'historic-district':{name:'HISTORIC STADIUM DISTRICT',stadium:2,accent:'#7a4b2a'},
  'modern-entertainment':{name:'MODERN ENTERTAINMENT DISTRICT',stadium:5,accent:'#5b3a8a'},
  'small-market':{name:'SMALL-MARKET FRANCHISE',stadium:2,accent:'#37667d'},
  'large-market':{name:'LARGE-MARKET FRANCHISE',stadium:5,accent:'#8a2f3f'}
 };
 const campusBuildings=[
  ['stadium','FOOTBALL STADIUM','Schedule, game day and stadium operations',5,5,8,5,'collegeRules'],
  ['ops','FOOTBALL OPERATIONS','Team operations and program management',15,3,5,3,'collegeOps'],
  ['athletics','ATHLETICS OFFICE','Rules, conferences and program settings',22,3,4,3,'collegeRules'],
  ['recruiting','RECRUITING CENTER','Recruiting board, visits and commitments',14,8,4,3,'recruit'],
  ['indoor','INDOOR PRACTICE FACILITY','Practice and preparation',21,8,5,3,'collegeRules'],
  ['practice','OUTDOOR PRACTICE FIELDS','Practice fields and drills',2,13,7,3,'collegeRules'],
  ['weight','WEIGHT ROOM','Strength, conditioning and development',10,13,3,3,'collegeOps'],
  ['medical','MEDICAL CENTER','Recovery and player support',14,13,3,3,'collegeOps'],
  ['academic','ACADEMIC CENTER','Academic support and eligibility',18,13,4,3,'recruit'],
  ['dorms','STUDENT DORMITORIES','Student housing',24,13,4,4,'collegeOps'],
  ['dining','DINING HALL','Team dining and nutrition',0,13,2,3,'collegeOps'],
  ['alumni','ALUMNI CENTER','Alumni relations and events',28,13,2,3,'collegeRules'],
  ['union','STUDENT UNION','Student life and campus activity',25,3,4,3,'collegeRules'],
  ['store','TEAM STORE','Team merchandise and fan activity',1,3,3,3,'collegeRules'],
  ['museum','TROPHY MUSEUM','Championships, awards and records',24,8,4,3,'collegeRules'],
  ['media','MEDIA CENTER','News, rankings and broadcasts',10,8,3,3,'collegeRules'],
  ['tailgate','STUDENT TAILGATING','Game-day student tailgating',2,17,8,2,'recruit'],
  ['parking','PARKING AREAS','Campus parking and buses',17,17,9,2,'collegeRules'],
  ['entrance','CAMPUS ENTRANCE','Campus gateway and alumni walk',1,1,4,2,'collegeOps']
 ];
 const cityBuildings=[
  ['stadium','NFL STADIUM','Schedule, game day and stadium operations',4,4,9,5,'nflSchedule'],
  ['hq','TEAM HEADQUARTERS','Roster and football operations',16,3,5,3,'nflRoster'],
  ['gm','GENERAL MANAGER OFFICE','Contracts, cap, trades and free agency',22,3,4,3,'nflContracts'],
  ['owner','OWNERSHIP OFFICE','Franchise setup, finances and staff',25,7,4,3,'nflSetup'],
  ['training','TRAINING FACILITY','Practice, conditioning and player development',20,7,4,3,'nflDepth'],
  ['practice','PRACTICE FIELDS','Outdoor practice fields',1,10,5,3,'nflDepth'],
  ['scouting','SCOUTING HEADQUARTERS','Prospect scouting and draft boards',15,7,4,3,'nflNative'],
  ['medical','MEDICAL CENTER','Injuries, recovery and roster status',10,13,4,3,'nflRoster'],
  ['warroom','DRAFT WAR ROOM','Draft board, prospects and draft day',22,12,4,3,'nflNative'],
  ['store','TEAM STORE','Merchandise and fan support',1,14,3,2,'nflHome'],
  ['media','SPORTS MEDIA STUDIO','News, rankings and broadcasts',26,12,3,3,'nflStandings'],
  ['hall','HALL OF FAME MUSEUM','Championships, records and history',26,2,3,2,'nflNative'],
  ['fan','FAN ENTERTAINMENT DISTRICT','Outdoor fan plaza and viewing area',9,11,7,2,'nflHome'],
  ['restaurants','RESTAURANTS','Team district dining and fan traffic',6,14,3,2,'nflHome'],
  ['hotel','HOTELS','Visiting fans and game-day travel',17,12,3,2,'nflSchedule'],
  ['parking','PARKING FACILITIES','Stadium parking and traffic',1,1,4,2,'nflSchedule'],
  ['transit','TRANSPORTATION AREA','Team buses and transit access',7,2,6,2,'nflSchedule'],
  ['plaza','CHAMPIONSHIP PLAZA','Monuments and championship celebrations',10,17,10,2,'nflHome']
 ];
 const ACTIONS={
  nflSchedule:()=>root.RBUNFLFranchise?.open('SCHEDULE'),
  nflRoster:()=>root.RBUNFLFranchise?.open('ROSTER'),
  nflContracts:()=>root.RBUNFLFranchise?.open('CONTRACTS'),
  nflSetup:()=>root.RBUNFLFranchise?.open('FRANCHISE SETUP'),
  nflDepth:()=>root.RBUNFLFranchise?.open('DEPTH CHART'),
  nflHome:()=>root.RBUNFLFranchise?.open('HOME'),
  nflStandings:()=>root.RBUNFLFranchise?.open('STANDINGS'),
  nflNative:()=>{const ok=root.RBC27ProLeague?.franchise?.();return ok===false?!!root.RBUNFLFranchise?.open('HOME'):true;},
  collegeRules:()=>root.RBUDynastyRules?.open(),
  collegeOps:()=>root.RBUDynastyRules?.open(),
  recruit:()=>root.RBURecruitingCentral?.open?.()||root.RBC27RecruitScreen?.open('season')
 };
 let saved=null,dialog=null,raf=0,resizeHandler=null,keyHandler=null;
 function validSettings(v){
  const out={...defaultSettings};if(!v||typeof v!=='object')return out;
  for(const [k,spec] of Object.entries(settingSpec)){
   if(!(k in v))continue;const x=v[k];
   if(spec==='bool'?bool(x):spec.includes(String(x)))out[k]=x;
  }
  return out;
 }
 function validLayout(v){
  if(!v||typeof v!=='object')return null;
  const out={preset:'',rot:{},buildings:[]},seen=new Set();
  if(typeof v.preset==='string')out.preset=v.preset.slice(0,40);
  if(Array.isArray(v.buildings))for(const b of v.buildings){
   if(!b||typeof b.id!=='string'||!b.id||seen.has(b.id)||!Number.isInteger(b.x)||!Number.isInteger(b.y)||!Number.isInteger(b.w)||!Number.isInteger(b.h))continue;
   if(b.x<0||b.y<0||b.w<1||b.h<1||b.x+b.w>GRID_W||b.y+b.h>GRID_H)continue;
   if(out.buildings.some(o=>b.x<o.x+o.w&&o.x<b.x+b.w&&b.y<o.y+o.h&&o.y<b.y+b.h))continue;
   seen.add(b.id);out.buildings.push({id:b.id,x:b.x,y:b.y,w:b.w,h:b.h,rot:b.rot?1:0});
   if(b.rot)out.rot[b.id]=1;
  }
  if(out.buildings.length<3)return null;return out;
 }
 function valid(v){
  if(!v||typeof v!=='object'||v.version!==1)return null;
  const layouts={};
  for(const mode of ['campus','city']){const l=validLayout(v.layouts?.[mode]);if(l)layouts[mode]=l;}
  if(!layouts.campus)layouts.campus=presetLayout('campus','modern-fbs');
  if(!layouts.city)layouts.city=presetLayout('city','downtown-stadium');
  return {version:1,settings:validSettings(v.settings),layouts};
 }
 function initial(){return {version:1,settings:{...defaultSettings},layouts:{campus:presetLayout('campus','modern-fbs'),city:presetLayout('city','downtown-stadium')}};}
 function get(){return JSON.parse(JSON.stringify(saved||initial()));}
 function presetLayout(mode,preset,teamName){
  const table=mode==='campus'?campusPresets:cityPresets;
  if(!table[preset])preset=mode==='campus'?'modern-fbs':'downtown-stadium';
  const defs=mode==='campus'?campusBuildings:cityBuildings;
  return {preset,buildings:defs.map(b=>({id:b[0],x:b[3],y:b[4],w:b[5],h:b[6],rot:0})),rot:{}};
 }
 function presetOptions(mode){const t=mode==='campus'?campusPresets:cityPresets;return Object.fromEntries(Object.entries(t).map(([k,v])=>[k,{...v}]));}
 if(root.RBC27?.saveFields?.add)root.RBC27.saveFields.add(KEY,{fresh(){saved=null;},save(io){io.string(KEY,JSON.stringify(get()));},load(io){try{saved=valid(JSON.parse(io.string(KEY,'')));}catch(_){saved=null;}}});
 else if(root.localStorage){try{const raw=root.localStorage.getItem(KEY);if(raw)saved=valid(JSON.parse(raw));}catch(_){}}
 function persist(){try{if(root.localStorage)root.localStorage.setItem('rbe-world-view-v1',JSON.stringify(get()));}catch(_){}}
 function settings(patch){
  if(!patch||typeof patch!=='object')return {ok:false,reason:'Invalid world settings'};
  const cur=get(),next={...cur.settings};
  for(const [k,v] of Object.entries(patch)){
   if(!(k in settingSpec))return {ok:false,reason:'Unknown setting: '+k};
   const spec=settingSpec[k];if(spec==='bool'?!bool(v):!spec.includes(String(v)))return {ok:false,reason:'Invalid value for '+k};
   next[k]=spec==='bool'?v:String(v);
  }
  saved={...cur,settings:next};persist();return {ok:true,settings:get().settings};
 }
 function mode(){
  try{
   const master=root.RBC27?.master?.();
   if(!master||!master.gmlco_mode||master.rbHS||Number(master.gmlqb_mode)||root.global?.gmlexhibition||root.RBC27?.online?.())return null;
   const pro=root.RBC27ProLeague?.state?.();
   return pro&&Number.isInteger(pro.user)&&pro.user>=0&&pro.user<32?'city':'campus';
  }catch(_){return null;}
 }
 function canOpen(){return !!(mode()&&root.document?.body);}
 function viewEnabled(m){const s=get().settings;return m==='campus'?s.campusView:m==='city'?s.cityView:false;}
 function teamName(){
  const m=mode();
  if(m==='city'){try{const s=root.RBC27ProLeague?.state?.();return root.RBC27ProLeague?.team?.(s.user)||'NFL Franchise';}catch(_){return 'NFL Franchise';}}
  try{return root.RBUDynastyRules?.savedTeam?.()||root.RBC27CoachMode?.teamName?.()||'College Program';}catch(_){return 'College Program';}
 }
 function layout(m,p){const l=get().layouts[m];return l&&l.buildings.length?l:presetLayout(m,m==='campus'?'modern-fbs':'downtown-stadium');}
 function defsFor(m){const arr=m==='campus'?campusBuildings:cityBuildings;return Object.fromEntries(arr.map(b=>[b[0],{id:b[0],name:b[1],desc:b[2],w:b[5],h:b[6],action:b[7]}]));}
 function buildingAt(layout,x,y){return layout.buildings.find(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h)||null;}
 function canPlace(layout,id,x,y,w,h){if(x<0||y<0||x+w>GRID_W||y+h>GRID_H)return false;return !layout.buildings.some(b=>b.id!==id&&x<b.x+b.w&&b.x<x+w&&y<b.y+b.h&&b.y<y+h);}
 function moveBuilding(m,id,x,y){
  const cur=get(),l=cur.layouts[m],b=l?.buildings.find(q=>q.id===id);if(!b)return {ok:false,reason:'Building not found'};
  if(!Number.isInteger(x)||!Number.isInteger(y)||!canPlace(l,id,x,y,b.w,b.h))return {ok:false,reason:'Invalid placement: out of bounds or overlapping another building.'};
  b.x=x;b.y=y;saved=cur;persist();return {ok:true,building:{...b}};
 }
 function rotateBuilding(m,id){const cur=get(),l=cur.layouts[m],b=l?.buildings.find(q=>q.id===id);if(!b)return {ok:false,reason:'Building not found'};b.rot=b.rot?0:1;l.rot[id]=b.rot;saved=cur;persist();return {ok:true,rot:b.rot};}
 function setPreset(m,preset){const cur=get();if(!(m==='campus'?campusPresets:cityPresets)[preset])return {ok:false,reason:'Unknown preset'};cur.layouts[m]=presetLayout(m,preset);saved=cur;persist();return {ok:true,layout:get().layouts[m]};}
 function resetLayout(m){const cur=get();cur.layouts[m]=presetLayout(m,cur.layouts[m].preset||(m==='campus'?'modern-fbs':'downtown-stadium'));saved=cur;persist();return {ok:true,layout:get().layouts[m]};}
 function facilityIndex(m,type){
  if(m!=='city')return null;
  const map={stadium:0,hq:0,owner:0,store:0,training:1,practice:1,medical:2,fan:0,plaza:0};return map[type]??null;
 }
 function facilityInfo(m,type){
  const key=facilityIndex(m,type);if(key==null)return null;
  try{const c=root.RBC27FranchiseCore,s=root.RBC27ProLeague?.state?.(),o=c?.office?.(s);if(!o?.facilities)return null;return {index:key,level:o.facilities[key],credits:o.credits};}catch(_){return null;}
 }
 function upgradeFacility(type){
  const m=mode();if(m!=='city')return {ok:false,reason:'Facility upgrades use the native program system in this batch.'};
  const idx=facilityIndex(m,type);if(idx==null)return {ok:false,reason:'This building has no upgrade path yet.'};
  try{root.RBC27FranchiseCore.upgrade(root.RBC27ProLeague.state(),'facility',idx);return {ok:true};}catch(e){return {ok:false,reason:String(e.message||e)};}
 }
 function actionFor(m,type){const d=defsFor(m)[type],name=d?.action;return name&&ACTIONS[name]?name:null;}
 function openAction(name){
  const fn=ACTIONS[name];if(!fn)return false;
  close(false);try{return fn()!==false;}catch(_){return false;}
 }
 function injectCSS(doc){
  if(doc.getElementById('rbu-world-css'))return;
  const st=doc.createElement('style');st.id='rbu-world-css';st.textContent=`
dialog.rbu-world{--gold:#ffdc8a;--line:#edf1fa;position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#081226;color:#f5f8ff;font:14px RBUBoot,monospace!important;image-rendering:pixelated;overflow:hidden;text-align:left}
.rbu-world *{box-sizing:border-box;font-family:RBUBoot,monospace!important}
.rbu-world .w-shell{position:absolute;inset:0;display:flex;flex-direction:column;padding:8px;gap:8px;background:radial-gradient(ellipse at 12% 10%,#3a2366cc,transparent 48%),radial-gradient(ellipse at 92% 90%,#153b6dcc,transparent 55%),linear-gradient(145deg,#070b1c,#101735 56%,#071021)}
.rbu-world header.w-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;background:#0b1731f2;border:3px solid var(--line);box-shadow:5px 5px 0 #030611;padding:8px 11px;flex-shrink:0}
.rbu-world .w-title{font-size:clamp(15px,2.4vw,22px);color:#fff6dc;letter-spacing:1px;text-shadow:2px 2px 0 #000}
.rbu-world .w-kicker{font-size:10px;color:var(--gold);letter-spacing:1.5px}
.rbu-world .w-meta{font-size:10px;color:#d7e5ff;text-align:right;line-height:1.6}
.rbu-world .w-bar{display:flex;gap:6px;overflow-x:auto;padding:2px;flex-shrink:0}
.rbu-world button{font:11px RBUBoot,monospace!important;border:2px solid var(--line);border-radius:0!important;background:linear-gradient(#31436e,#192442);color:#fff;box-shadow:inset -2px -2px 0 #0a1024,inset 2px 2px 0 #6b7ea8,0 4px 0 #030611;padding:8px 10px;min-height:38px;cursor:pointer;text-transform:uppercase;letter-spacing:.5px;white-space:nowrap;touch-action:manipulation}
.rbu-world button:hover:not(:disabled){filter:brightness(1.18)}
.rbu-world button:active:not(:disabled){transform:translateY(2px);box-shadow:inset -2px -2px 0 #0a1024,0 1px 0 #030611}
.rbu-world button[aria-pressed=true],.rbu-world button.primary{background:linear-gradient(#ffe9ad,#e8bd62);color:#151326;border-color:#fff6d8;box-shadow:inset -2px -2px 0 #9e7025,0 4px 0 #030611}
.rbu-world button:disabled{opacity:.42;cursor:not-allowed}
.rbu-world button:focus-visible,.rbu-world select:focus-visible,.rbu-world input:focus-visible{outline:3px solid var(--gold);outline-offset:2px}
.rbu-world .w-stage{position:relative;flex:1;min-height:220px;border:3px solid var(--line);box-shadow:5px 5px 0 #030611;background:#122a45;overflow:hidden;touch-action:none}
.rbu-world canvas.w-canvas{display:block;width:100%;height:100%;image-rendering:pixelated;cursor:grab}
.rbu-world canvas.w-canvas:active{cursor:grabbing}
.rbu-world canvas.w-mini{position:absolute;right:8px;bottom:8px;width:120px;height:72px;border:2px solid var(--line);background:#081226ee;pointer-events:none;image-rendering:pixelated}
.rbu-world .w-hint{position:absolute;left:8px;bottom:8px;background:#081226dd;border:1px solid #5e74a4;padding:4px 7px;font-size:9px;color:#ffe7b0;max-width:60%}
.rbu-world .w-panel{position:absolute;right:8px;top:8px;width:min(310px,calc(100% - 16px));max-height:calc(100% - 16px);overflow:auto;background:#0d1a35f5;border:2px solid var(--line);box-shadow:4px 4px 0 #030611;padding:11px;z-index:2;font-size:11px;line-height:1.55;color:#e5ecfb}
.rbu-world .w-panel h2{margin:0 0 6px;color:var(--gold);font-size:14px;font-weight:normal;letter-spacing:1px}
.rbu-world .w-panel p{margin:5px 0;color:#d3dcf2}
.rbu-world .w-panel .w-row{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.rbu-world .w-panel .w-warn{border-left:4px solid #ffb45e;background:#3b2518;padding:6px 8px;color:#ffe2b7;margin:6px 0}
.rbu-world .w-settings{position:absolute;inset:0;overflow:auto;background:#081226ee;z-index:4;padding:12px}
.rbu-world .w-settings-box{max-width:820px;margin:auto;background:#0d1a35;border:3px solid var(--line);box-shadow:6px 6px 0 #030611;padding:14px}
.rbu-world .w-settings h2{margin:0 0 8px;color:var(--gold);font-size:16px;font-weight:normal}
.rbu-world .w-settings p{margin:6px 0;color:#d3dcf2;font-size:11px;line-height:1.6}
.rbu-world .w-options{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:7px;margin:9px 0}
.rbu-world label.w-check{display:flex;align-items:center;gap:7px;background:#101d38;border:1px solid #42567f;padding:7px 8px;font-size:10px;color:#e5ecfb;cursor:pointer}
.rbu-world label.w-check input{accent-color:#ffdc8a;width:16px;height:16px}
.rbu-world label.w-field{display:block;font-size:10px;color:#f2e7c8;letter-spacing:.5px;text-transform:uppercase;margin:7px 0}
.rbu-world select{display:block;width:100%;margin-top:4px;min-height:36px;background:#182643;color:#fff;border:2px solid #93a6cf;border-radius:0!important;box-shadow:inset 2px 2px 0 #080e1c;padding:6px 8px;font:10px RBUBoot,monospace!important}
.rbu-world .w-msg{font-size:10px;color:#ffe5a6;line-height:1.5;min-height:1em}
.rbu-world footer.w-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;flex-shrink:0}
.rbu-world footer.w-foot .w-msg{flex:1}
@media(prefers-reduced-motion:reduce){.rbu-world *{animation:none!important;transition:none!important}}
@media(max-width:700px){.rbu-world .w-shell{padding:5px;gap:5px}.rbu-world header.w-head{padding:6px 8px}.rbu-world .w-meta{text-align:left}.rbu-world button{font-size:9px;padding:6px 7px;min-height:34px}.rbu-world canvas.w-mini{width:84px;height:50px}.rbu-world .w-hint{display:none}}
`;doc.head.appendChild(st);
 }
 function close(keepSaved=true){
  if(raf&&root.cancelAnimationFrame)root.cancelAnimationFrame(raf);raf=0;
  if(resizeHandler){root.removeEventListener('resize',resizeHandler);resizeHandler=null;}
  if(keyHandler){root.removeEventListener('keydown',keyHandler);keyHandler=null;}
  if(!keepSaved)persist();
  if(dialog){const old=dialog;dialog=null;if(old.open)try{old.close();}catch(_){}old.remove?.();}
 }
 function open(startSettings=false){
  if(dialog)return true;
  const m=mode(),doc=root.document;if(!m||!doc?.body)return false;
  injectCSS(doc);
  const prefs=get(),enabled=viewEnabled(m);
  const h=(tag,text,cls,attrs)=>{const e=doc.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;if(attrs)for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e;};
  const frame=dialog=doc.createElement('dialog');frame.className='rbu-world';frame.setAttribute('data-rbu-world','1');frame.setAttribute('aria-label',m==='campus'?'Campus View':'City View');
  const shell=h('div',null,'w-shell');frame.appendChild(shell);
  const head=h('header',null,'w-head');shell.appendChild(head);
  const brand=h('div');head.appendChild(brand);brand.appendChild(h('div',(m==='campus'?'CAMPUS VIEW':'CITY VIEW')+'  /  OPTIONAL WORLD','w-kicker'));brand.appendChild(h('div',teamName(),'w-title'));
  const meta=h('div',null,'w-meta');head.appendChild(meta);
  const closeBtn=h('button','TRADITIONAL VIEW');closeBtn.type='button';head.appendChild(closeBtn);
  const bar=h('div',null,'w-bar');shell.appendChild(bar);
  const stage=h('div',null,'w-stage');shell.appendChild(stage);
  const canvas=h('canvas',null,'w-canvas');stage.appendChild(canvas);
  const mini=h('canvas',null,'w-mini');mini.width=120;mini.height=72;stage.appendChild(mini);
  const hint=h('div','Drag to pan  •  Wheel/pinch to zoom  •  Tap a building','w-hint');stage.appendChild(hint);
  const foot=h('footer',null,'w-foot');shell.appendChild(foot);
  const msg=h('div','','w-msg');msg.setAttribute('role','status');foot.appendChild(msg);
  const footActions=h('div',null,'w-row');foot.appendChild(footActions);
  const panel=h('div',null,'w-panel');panel.hidden=true;stage.appendChild(panel);
  const settingsBox=h('div',null,'w-settings');settingsBox.hidden=true;frame.appendChild(settingsBox);
  let visible=!startSettings&&enabled;
  let layout=layout(m),cam={x:0,y:0,zoom:1},selected=null,moveMode=false,editorId=null;
  const undo=[],redo=[];let px=0,py=0,points=new Map(),dragging=false,moved=false,lastT=0;
  settingsBox.hidden=visible;stage.hidden=!visible;bar.hidden=!visible;foot.hidden=!visible;
  if(!enabled||startSettings){settingsBox.hidden=false;stage.hidden=true;bar.hidden=true;foot.hidden=true;closeBtn.textContent='CLOSE';}
  function drawSettings(){
   settingsBox.replaceChildren();const box=h('div',null,'w-settings-box');settingsBox.appendChild(box);
   box.appendChild(h('h2','WORLD VIEW SETTINGS'));box.appendChild(h('p','Campus View and City View are optional and OFF by default. Turn on only the world you want. Essential franchise functions always stay in the traditional menus.'));
   const grid=h('div',null,'w-options');box.appendChild(grid);
   const toggles=[['campusView','CAMPUS VIEW'],['cityView','CITY VIEW'],['animatedCrowds','ANIMATED CROWDS'],['animatedVehicles','ANIMATED VEHICLES'],['weatherEffects','WEATHER EFFECTS'],['dayNightCycle','DAY / NIGHT CYCLE'],['constructionAnimations','CONSTRUCTION ANIMATIONS'],['championshipCelebrations','CHAMPIONSHIP CELEBRATIONS'],['interiorScenes','INTERIOR SCENES'],['reducedMotion','REDUCED MOTION'],['lowPerformance','LOW-PERFORMANCE MODE']];
   const checks={};for(const [k,label] of toggles){const lab=h('label',null,'w-check');const cb=h('input');cb.type='checkbox';cb.checked=!!prefs.settings[k];checks[k]=cb;lab.appendChild(cb);lab.appendChild(doc.createTextNode(label));grid.appendChild(lab);}
   const field=(label,key,options)=>{const l=h('label',label,'w-field');const s=h('select');for(const [v,t] of options){const o=h('option',t);o.value=v;s.appendChild(o);}s.value=String(prefs.settings[key]);grid.appendChild(l);l.appendChild(s);return s;};
   const def=field('DEFAULT FRANCHISE VIEW','defaultView',[['auto','AUTO'],['campus','CAMPUS VIEW'],['city','CITY VIEW']]);
   const camSel=field('CAMERA SPEED','cameraSpeed',[['0.5','SLOW'],['1','NORMAL'],['1.5','FAST'],['2','VERY FAST']]);
   const zoomSel=field('ZOOM LEVEL','zoomLevel',[['0.75','OUT'],['1','NORMAL'],['1.25','IN']]);
   const qual=field('GRAPHICS QUALITY','graphicsQuality',[['low','LOW'],['medium','MEDIUM'],['high','HIGH']]);
   const presetMode=m==='campus'?'campus':'city';const presetSel=field('WORLD LAYOUT PRESET',presetMode,Object.entries(presetOptions(m)).map(([k,v])=>[k,v.name]));
   const row=h('div',null,'w-row');box.appendChild(row);
   const saveBtn=h('button','SAVE AND OPEN WORLD','primary');saveBtn.type='button';row.appendChild(saveBtn);
   const saveOnly=h('button','SAVE SETTINGS');saveOnly.type='button';row.appendChild(saveOnly);
   const closeS=h('button','CLOSE');closeS.type='button';row.appendChild(closeS);
   const sMsg=h('div','','w-msg');box.appendChild(sMsg);
   function save(openAfter){
    const patch={defaultView:def.value,cameraSpeed:camSel.value,zoomLevel:zoomSel.value,graphicsQuality:qual.value};for(const [k,cb] of Object.entries(checks))patch[k]=cb.checked;
    const r=settings(patch);if(!r.ok){sMsg.textContent=r.reason;return;}Object.assign(prefs.settings,r.settings);sMsg.textContent='Settings saved for this franchise slot.';
    if(openAfter){if(viewEnabled(m)){close(true);open(false);}else sMsg.textContent='Settings saved. Turn on Campus View or City View to open the world.';}
   }
   saveBtn.onclick=()=>save(true);saveOnly.onclick=()=>save(false);closeS.onclick=()=>close();
   presetSel.onchange=()=>{const r=setPreset(presetMode,presetSel.value);sMsg.textContent=r.ok?'Layout preset applied. Facility levels and progress were kept.':r.reason;if(r.ok)layout=r.layout;};
  }
  function worldModeLabel(){
   try{const s=root.RBC27ProLeague?.state?.();if(m==='city'&&s){const sum=root.RBUNFLFranchise?.summary(s,s.user);return 'Season '+s.year+'  •  '+(s.phase==='season'?'Week '+s.week:String(s.phase).toUpperCase())+'  •  '+(sum?sum.recordText+'  •  CAP $'+sum.cap.room+'M':'');}
   }catch(_){}
   try{return 'Season '+(root.RBUDynastyRules?.year?.('college')||root.RBC27CoachMode?.historicalYear?.()||2026);}catch(_){return 'Campus';}
  }
  function updateMeta(){
   const s=prefs.settings,hour=timeHour(),weather=weatherFor(),phase=dayPhase(hour);
   meta.replaceChildren();meta.appendChild(h('div',worldModeLabel()));meta.appendChild(h('div',(phase+'  •  '+weather+(s.lowPerformance?'  •  LOW POWER':'')).toUpperCase()));
  }
  function timeHour(){const w=(m==='city'?root.RBC27ProLeague?.state?.()?.week:null)||3;return [9,14,17,20,22,13,10,15][w%8];}
  function dayPhase(h){if(h<7)return 'night';if(h<12)return 'morning';if(h<17)return 'afternoon';if(h<19)return 'sunset';return 'night';}
  function weatherFor(){if(!prefs.settings.weatherEffects)return 'sunny';const key=(m==='city'?root.RBC27ProLeague?.state?.()?.week:1)||1;return ['sunny','overcast','rain','sunny','fog','sunny','snow','sunny'][key%8];}
  function roundRect(c,x,y,w,h,fill){c.fillStyle=fill;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
  function drawBuilding(c,b,def,level,night,time){
   const x=b.x*TILE,y=b.y*TILE,w=b.w*TILE,h=b.h*TILE,team=(m==='campus'?campusPresets[layout.preset]?.accent:cityPresets[layout.preset]?.accent)||'#2d598f',gold='#ffdc8a';
   c.fillStyle='rgba(0,0,0,.35)';c.fillRect(x+4,y+5,w-2,h-2);
   if(def.id==='stadium'){
    const tiers=Math.min(5,Math.max(1,level||1));
    c.fillStyle='#59677d';c.fillRect(x+3,y+3,w-6,h-6);
    c.fillStyle='#8b99ad';c.fillRect(x+6,y+6,w-12,h-12);
    c.fillStyle='#315f3a';c.fillRect(x+w*.20,y+h*.24,w*.60,h*.52);
    c.fillStyle='#5b9b58';for(let i=0;i<5;i++)c.fillRect(x+w*.24,y+h*(.28+i*.10),w*.52,2);
    c.strokeStyle='#f3f4f6';c.lineWidth=1;c.strokeRect(x+w*.20,y+h*.24,w*.60,h*.52);c.beginPath();c.moveTo(x+w*.50,y+h*.24);c.lineTo(x+w*.50,y+h*.76);c.stroke();
    c.fillStyle=team;c.fillRect(x+4,y+4,w-8,3);c.fillRect(x+4,y+h-7,w-8,3);
    if(tiers>=3){c.fillStyle='#a7b3c4';c.fillRect(x+2,y-5,w-4,6);c.fillRect(x+2,y+h-1,w-4,6);}
    if(tiers>=4){c.fillStyle='#4c5d75';c.fillRect(x-2,y+2,5,h-4);c.fillRect(x+w-3,y+2,5,h-4);}
    for(let i=0;i<tiers;i++){c.fillStyle=i%2?'#ffdc8a':'#dbe4f5';c.fillRect(x+6+i*6,y+1,3,2);c.fillRect(x+w-9-i*6,y+1,3,2);}
    if(tiers>=4){c.fillStyle=night?'#fff2b0':'#aac4dd';c.fillRect(x+w*.36,y+1,10,6);c.fillRect(x+w*.58,y+1,10,6);}
    if(night){c.fillStyle='rgba(255,236,170,.16)';c.beginPath();c.moveTo(x+8,y+2);c.lineTo(x-w*.15,y+h);c.lineTo(x+w*.45,y+h);c.closePath();c.fill();c.beginPath();c.moveTo(x+w-8,y+2);c.lineTo(x+w*1.15,y+h);c.lineTo(x+w*.55,y+h);c.closePath();c.fill();}
    return;
   }
   const roof=(def.id==='store'||def.id==='fan'||def.id==='hotel'||def.id==='union'||def.id==='dining')?'#8a5a3c':team;
   c.fillStyle=b.rot?roof:'#d8dfeb';c.fillRect(x+1,y+1,w-2,h-2);
   c.fillStyle='#2a3850';c.fillRect(x+5,y+5,w-10,h-10);
   c.fillStyle=roof;c.fillRect(x+1,y+1,w-2,7);
   if(b.rot)c.fillStyle='#d8dfeb';c.fillRect(x+1,y+1,w-2,7);
   const cols=Math.max(2,Math.floor((w-10)/9)),rows=Math.max(1,Math.floor((h-16)/9));
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const lit=night&&((i*7+j*5+b.x)%3!==0);c.fillStyle=lit?'#ffe08a':(night?'#24344f':'#7ea4c7');c.fillRect(x+6+i*9,y+11+j*9,4,4);}
   if(def.id==='plaza'||def.id==='parking'||def.id==='tailgate'||def.id==='practice'){c.fillStyle='rgba(255,255,255,.18)';for(let i=0;i<Math.min(5,Math.floor(w/18));i++)c.fillRect(x+6+i*18,y+5,2,h-10);}
   const lvl=Math.min(5,level||1);for(let i=0;i<lvl;i++){c.fillStyle=gold;c.fillRect(x+3+i*5,y+h-4,3,2);}
  }
  function drawWorld(c,w,h,dt){
   const scale=Math.min(w/(GRID_W*TILE),h/(GRID_H*TILE));const z=cam.zoom*scale;
   c.save();c.clearRect(0,0,w,h);c.imageSmoothingEnabled=false;c.fillStyle='#203c2c';c.fillRect(0,0,w,h);
   c.translate(w/2,h/2);c.scale(z,z);c.translate(-(GRID_W*TILE/2+cam.x),-(GRID_H*TILE/2+cam.y));
   // ground, roads, ponds
   roundRect(c,0,0,GRID_W*TILE,GRID_H*TILE,'#2d5a38');
   const campus=m==='campus';roundRect(c,0,8*TILE,GRID_W*TILE,TILE*2,campus?'#8a8f98':'#555b66');
   roundRect(c,0,8*TILE+3,GRID_W*TILE,3,'#d8c36b');c.fillStyle='#d8c36b';for(let x=0;x<GRID_W*TILE;x+=32)c.fillRect(x,8*TILE+TILE-3,15,2);
   for(const [rx,ry,rw,rh] of campus?[[0,0,TILE*30,10],[0,TILE*15,TILE*16,TILE],[TILE*18,TILE*7,TILE*2,TILE*11]]:[[0,2*TILE,TILE*30,TILE*1.2],[TILE*14,TILE*2,TILE*1.4,TILE*10],[0,16*TILE,TILE*30,TILE*1.2]])roundRect(c,rx,ry,rw,rh,'#8a8f98');
   for(let i=0;i<34;i++){const tx=(i*37+11)%GRID_W,ty=(i*53+7)%GRID_H;if(tx>=0&&ty>=0)drawTree(c,tx*TILE+4,ty*TILE+6,i);}
   const defs=defsFor(m);
   for(const b of layout.buildings){const d=defs[b.id];if(!d)continue;const fi=facilityInfo(m,b.id);let lvl=fi?Math.max(1,Math.min(5,Math.ceil(fi.level/2))):((m==='campus'?campusPresets[layout.preset]?.stadium:cityPresets[layout.preset]?.stadium)||2);if(d.id==='stadium')lvl=Math.max(lvl,m==='campus'?campusPresets[layout.preset]?.stadium:cityPresets[layout.preset]?.stadium||2);drawBuilding(c,b,d,lvl,dayPhase(timeHour())==='night',timeHour());}
   if(prefs.settings.animatedCrowds||prefs.settings.animatedVehicles){
    const list=crowdAgents(dt);for(const a of list){c.fillStyle=a.color;c.fillRect(a.x,a.y,a.w,a.h);if(a.type==='vehicle'){c.fillStyle='#dbe7ff';c.fillRect(a.x+2,a.y+1,2,1);}}
   }
   if(selected){const b=layout.buildings.find(q=>q.id===selected);if(b){c.strokeStyle=moveMode?'#ffdc8a':'#fff';c.lineWidth=3;c.strokeRect(b.x*TILE-2,b.y*TILE-2,b.w*TILE+4,b.h*TILE+4);}}
   // flags
   if(prefs.settings.animatedCrowds&&!prefs.settings.reducedMotion){for(const b of layout.buildings.filter(x=>['stadium','ops','athletics','hq','owner'].includes(x.id))){const fx=b.x*TILE+4,fy=b.y*TILE-8;c.fillStyle='#d7deea';c.fillRect(fx,fy,1,9);c.fillStyle='#ffdc8a';c.fillRect(fx+1,fy+Math.round(Math.sin(performance.now()/300+b.x)*1),6,4);}}
   c.restore();
   // weather and lighting overlays (screen space)
   const phase=dayPhase(timeHour());
   if(prefs.settings.dayNightCycle){const alpha=phase==='night'?.36:phase==='sunset'?.15:0;if(alpha){c.fillStyle=phase==='sunset'?'rgba(255,125,60,'+alpha+')':'rgba(4,10,30,'+alpha+')';c.fillRect(0,0,w,h);}}
   const weather=weatherFor(),now=performance.now();
   if(weather==='rain'){c.strokeStyle='rgba(180,215,255,.5)';c.lineWidth=1;for(let i=0;i<40;i++){const x=(i*41+now*.08)%w,y=(i*67+now*.22)%h;c.beginPath();c.moveTo(x,y);c.lineTo(x-3,y+7);c.stroke();}}
   else if(weather==='snow'){c.fillStyle='rgba(240,248,255,.85)';for(let i=0;i<40;i++){const x=(i*53+now*.015)%w,y=(i*31+now*.04)%h;c.fillRect(x,y,2,2);}}
   else if(weather==='fog'){c.fillStyle='rgba(205,220,235,.18)';c.fillRect(0,0,w,h);}
   // minimap
   const mx=mini.getContext('2d');mx.imageSmoothingEnabled=false;mx.clearRect(0,0,120,72);mx.fillStyle='#14243d';mx.fillRect(0,0,120,72);
   for(const b of layout.buildings){const d=defsFor(m)[b.id];mx.fillStyle=b.id===selected?'#ffdc8a':'#92a6c7';mx.fillRect(2+b.x/GRID_W*116,2+b.y/GRID_H*68,Math.max(2,b.w/GRID_W*116),Math.max(2,b.h/GRID_H*68));}
   const viewW=w/(z*TILE),viewH=h/(z*TILE),cx=GRID_W/2+cam.x/TILE,cy=GRID_H/2+cam.y/TILE;mx.strokeStyle='#6ee6ff';mx.lineWidth=1;mx.strokeRect(Math.max(1,2+(cx-viewW/2)/GRID_W*116),Math.max(1,2+(cy-viewH/2)/GRID_H*68),Math.min(118,viewW/GRID_W*116),Math.min(70,viewH/GRID_H*68));
  }
  function drawTree(c,x,y,i){c.fillStyle='rgba(0,0,0,.25)';c.fillRect(x+1,y+7,7,3);c.fillStyle='#4a2f1b';c.fillRect(x+3,y+4,2,5);c.fillStyle=i%2?'#2f6b3c':'#3a7a40';c.fillRect(x,y,8,5);c.fillRect(x+1,y-2,6,4);}
  function crowdAgents(){
   const t=performance.now()/1000,out=[];const low=prefs.settings.lowPerformance||prefs.settings.reducedMotion;const n=low?10:26;
   const active=prefs.settings.animatedCrowds,veh=prefs.settings.animatedVehicles;const speed=prefs.settings.reducedMotion?0:1;
   for(let i=0;i<n;i++){
    if(i%5===0&&veh){const dir=i%2?1:-1,x=((t*30*speed*dir+i*97)% (GRID_W*TILE)+GRID_W*TILE)%(GRID_W*TILE),y=8*TILE+TILE+(i%3?0:15);out.push({type:'vehicle',x,y,w:12,h:6,color:['#d84a4a','#3f7fd6','#ffd35a','#e8edf8'][i%4]});}
    else if(active){const path=i%2?(8*TILE+TILE/2):(8*TILE+TILE*1.5);const dir=i%3?1:-1,x=((t*12*speed*dir+i*61)% (GRID_W*TILE)+GRID_W*TILE)%(GRID_W*TILE);out.push({type:'fan',x,y:path+(i%4-1.5)*4,w:2,h:3,color:i%3?'#ffdc8a':'#8fd7ff'});}
   }
   return out;
  }
  function resetCamera(){const rect=canvas.getBoundingClientRect();const w=rect.width||960,h=rect.height||540,scale=Math.min(w/(GRID_W*TILE),h/(GRID_H*TILE));cam={x:0,y:0,zoom:Number(prefs.settings.zoomLevel)||1};}
  function screenToTile(clientX,clientY){
   const r=canvas.getBoundingClientRect(),w=r.width,h=r.height,scale=Math.min(w/(GRID_W*TILE),h/(GRID_H*TILE)),z=cam.zoom*scale;
   const worldX=GRID_W*TILE/2+cam.x+(clientX-r.left-w/2)/z,worldY=GRID_H*TILE/2+cam.y+(clientY-r.top-h/2)/z;return {tileX:Math.floor(worldX/TILE),tileY:Math.floor(worldY/TILE),worldX,worldY};
  }
  function selectBuilding(b){selected=b?.id||null;if(!b){panel.hidden=true;return;}showPanel(b);}
  function showPanel(b){
   const def=defsFor(m)[b.id];if(!def){panel.hidden=true;return;}
   panel.hidden=false;panel.replaceChildren();panel.appendChild(h('h2',def.name));panel.appendChild(h('p',def.desc));
   const fi=facilityInfo(m,b.id);
   if(m==='city'){
    try{const s=root.RBC27ProLeague?.state?.(),sum=root.RBUNFLFranchise?.summary(s,s.user);if(sum)panel.appendChild(h('p','Team: '+sum.name+'  •  '+sum.recordText+'  •  '+(sum.nextGame?('Next: '+(sum.nextGame.home?'vs ':'@ ')+sum.nextGame.opponentCode):'Season complete')));}catch(_){}
    if(fi)panel.appendChild(h('p','Native facility level '+fi.level+'  •  '+fi.credits+' coaching credits available.'));
   }else{
    panel.appendChild(h('p',worldModeLabel()+'  •  Shortcuts use the existing college screens.'));
    panel.appendChild(h('p','Campus visual level '+(campusPresets[layout.preset]?.stadium||2)+'. Facility football effects stay in native program systems.'));
   }
   const action=def.action,row=h('div',null,'w-row');panel.appendChild(row);
   const labels={nflSchedule:'OPEN SCHEDULE',nflRoster:'OPEN ROSTER',nflContracts:'OPEN CONTRACTS',nflSetup:'OPEN FRANCHISE SETUP',nflDepth:'OPEN DEPTH CHART',nflHome:'OPEN HOME',nflStandings:'OPEN STANDINGS',nflNative:'OPEN NFL FRANCHISE',collegeRules:'OPEN LEAGUE RULES',collegeOps:'OPEN PROGRAM MENU',recruit:'OPEN RECRUITING'};
   const act=h('button',labels[action]||'OPEN MANAGEMENT','primary');act.type='button';act.onclick=()=>{if(action==='recruit'&&!root.RBC27RecruitScreen?.open){msg.textContent='Recruiting opens in the native college season screen.';return;}if(!openAction(action))msg.textContent='Open this from the active franchise season.';};row.appendChild(act);
   if(moveMode){
    const rot=h('button','ROTATE');rot.type='button';rot.onclick=()=>{const r=rotateBuilding(m,b.id);if(r.ok){layout=get().layouts[m];render();showPanel(b);msg.textContent='Building rotated.';}else msg.textContent=r.reason;};row.appendChild(rot);
    const undoB=h('button','UNDO');undoB.type='button';undoB.disabled=!undo.length;undoB.onclick=()=>{const prev=undo.pop();if(prev){redo.push(JSON.parse(JSON.stringify(get().layouts[m])));saved=get();saved.layouts[m]=prev;persist();layout=get().layouts[m];render();msg.textContent='Layout change undone.';}};row.appendChild(undoB);
    const redoB=h('button','REDO');redoB.type='button';redoB.disabled=!redo.length;redoB.onclick=()=>{const next=redo.pop();if(next){undo.push(JSON.parse(JSON.stringify(get().layouts[m])));saved=get();saved.layouts[m]=next;persist();layout=get().layouts[m];render();msg.textContent='Layout change redone.';}};row.appendChild(redoB);
   }
   if(fi&&m==='city'){
    const up=h('button','UPGRADE FACILITY');up.type='button';up.disabled=fi.level>=10||fi.credits<fi.level+1;up.onclick=()=>{const before=JSON.parse(JSON.stringify(get()));const r=upgradeFacility(b.id);if(r.ok){undo.push(before);redo.length=0;render();showPanel(b);msg.textContent='Facility upgraded with native coaching credits. Level '+facilityInfo(m,b.id).level+'.';}else msg.textContent=r.reason;};row.appendChild(up);
   }
   const closeP=h('button','CLOSE PANEL');closeP.type='button';closeP.onclick=()=>{selected=null;panel.hidden=true;};row.appendChild(closeP);
  }
  function render(){
   head.querySelector('.w-title').textContent=teamName();updateMeta();
   const modeName=m==='campus'?'CAMPUS VIEW':'CITY VIEW';bar.replaceChildren();
   const info=h('span','', 'w-msg');info.textContent=modeName+'  •  '+(m==='campus'?campusPresets[layout.preset]?.name:cityPresets[layout.preset]?.name||'');bar.appendChild(info);
   const editBtn=h('button',moveMode?'EDIT: ON':'EDIT LAYOUT');editBtn.type='button';editBtn.setAttribute('aria-pressed',String(moveMode));editBtn.onclick=()=>{moveMode=!moveMode;editorId=null;msg.textContent=moveMode?'Edit layout: select a building, then tap an empty tile to move it.':'Edit layout off.';render();};bar.appendChild(editBtn);
   const resetCam=h('button','RESET CAMERA');resetCam.type='button';resetCam.onclick=()=>{resetCamera();msg.textContent='Camera reset.';};bar.appendChild(resetCam);
   const zin=h('button','ZOOM +');zin.type='button';zin.onclick=()=>{cam.zoom=Math.min(4,cam.zoom*1.2);};bar.appendChild(zin);
   const zout=h('button','ZOOM -');zout.type='button';zout.onclick=()=>{cam.zoom=Math.max(.45,cam.zoom/1.2);};bar.appendChild(zout);
   const presetBtn=h('button','LAYOUT PRESET');presetBtn.type='button';presetBtn.onclick=()=>{const cur=layout.preset,keys=Object.keys(presetOptions(m));const next=keys[(keys.indexOf(cur)+1)%keys.length];const r=setPreset(m,next);layout=get().layouts[m];selected=null;panel.hidden=true;undo.length=redo.length=0;msg.textContent='Preset: '+presetOptions(m)[next].name+' (facility progress kept).';render();};bar.appendChild(presetBtn);
   const resetBtn=h('button','RESET LAYOUT');resetBtn.type='button';resetBtn.onclick=()=>{const before=JSON.parse(JSON.stringify(get().layouts[m]));resetLayout(m);layout=get().layouts[m];undo.push(before);redo.length=0;selected=null;panel.hidden=true;msg.textContent='Visual layout reset. Facility upgrades and franchise progress were kept.';render();};bar.appendChild(resetBtn);
   const setBtn=h('button','WORLD SETTINGS');setBtn.type='button';setBtn.onclick=()=>{close(true);open(true);};bar.appendChild(setBtn);
   footActions.replaceChildren();const closeF=h('button','TRADITIONAL VIEW','primary');closeF.type='button';closeF.onclick=()=>{close();};footActions.appendChild(closeF);
   settingsBox.hidden=true;stage.hidden=false;bar.hidden=false;foot.hidden=false;closeBtn.textContent='TRADITIONAL VIEW';
   drawSettings(); // keep settings DOM ready for later opens
  }
  function resize(){const rect=stage.getBoundingClientRect(),dpr=Math.min(2,root.devicePixelRatio||1);canvas.width=Math.max(320,Math.floor(rect.width*dpr));canvas.height=Math.max(180,Math.floor(rect.height*dpr));const c=canvas.getContext('2d');c.setTransform(1,0,0,1,0,0);}
  function tick(t){
   if(!dialog)return;
   if(!visible||stage.hidden||root.document?.hidden){raf=requestAnimationFrame(tick);return;}
   const delay=prefs.settings.lowPerformance?150:prefs.settings.reducedMotion?200:33;
   if(t-lastT>=delay){lastT=t;const rect=stage.getBoundingClientRect();const dpr=Math.min(2,root.devicePixelRatio||1);if(canvas.width!==Math.floor(rect.width*dpr)||canvas.height!==Math.floor(rect.height*dpr))resize();drawWorld(canvas.getContext('2d'),canvas.width,canvas.height,t);}
   raf=requestAnimationFrame(tick);
  }
  function canvasPoint(e){const r=canvas.getBoundingClientRect();const cx=e.touches?.[0]?.clientX??e.clientX,cy=e.touches?.[0]?.clientY??e.clientY;return {x:cx-r.left,y:cy-r.top,w:r.width,h:r.height};}
  function tileAtEvent(e){const p=canvasPoint(e),r=canvas.getBoundingClientRect();return screenToTile(r.left+p.x,r.top+p.y);}
  function onDown(e){if(!visible)return;const p=canvasPoint(e);dragging=true;moved=false;px=p.x;py=p.y;points.clear();if(e.touches)for(const t of e.touches)points.set(t.identifier,{x:t.clientX,y:t.clientY});else points.set('m',{x:e.clientX,y:e.clientY});}
  function onMove(e){
   if(!visible)return;if(e.touches){if(e.touches.length===2){const a=e.touches[0],b=e.touches[1],dist=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);if(pinch&&dist>0){cam.zoom=Math.max(.45,Math.min(4,cam.zoom*dist/pinch));moved=true;}pinch=dist;return;}if(!dragging)return;const t=e.touches[0];const dx=t.clientX-lastPointer.x,dy=t.clientY-lastPointer.y;if(Math.abs(dx)+Math.abs(dy)>2)moved=true;cam.x-=dx/(cam.zoom*Math.min(canvas.getBoundingClientRect().width/(GRID_W*TILE),canvas.getBoundingClientRect().height/(GRID_H*TILE)));cam.y-=dy/(cam.zoom*Math.min(canvas.getBoundingClientRect().width/(GRID_W*TILE),canvas.getBoundingClientRect().height/(GRID_H*TILE)));lastPointer={x:t.clientX,y:t.clientY};e.preventDefault();return;}
   if(!dragging)return;const dx=e.clientX-lastPointer.x,dy=e.clientY-lastPointer.y;if(Math.abs(dx)+Math.abs(dy)>2)moved=true;const r=canvas.getBoundingClientRect(),s=Math.min(r.width/(GRID_W*TILE),r.height/(GRID_H*TILE))*cam.zoom;cam.x-=dx/s;cam.y-=dy/s;lastPointer={x:e.clientX,y:e.clientY};
  }
  let pinch=0,lastPointer={x:0,y:0};
  function onUp(e){
   if(!visible){dragging=false;return;}
   const wasDrag=moved;dragging=false;pinch=0;if(wasDrag||(e.touches&&e.touches.length))return;
   const pt=tileAtEvent(e),b=buildingAt(layout,pt.tileX,pt.tileY);
   if(moveMode&&editorId){
    const old=layout.buildings.find(q=>q.id===editorId);
    if(b&&b.id!==editorId){selectBuilding(b);editorId=b.id;msg.textContent='Selected '+defsFor(m)[b.id].name+'. Tap an empty tile to move it, or use ROTATE.';return;}
    if(!b&&old){const before=JSON.parse(JSON.stringify(get().layouts[m]));const r=moveBuilding(m,editorId,pt.tileX,pt.tileY);if(r.ok){undo.push(before);redo.length=0;layout=get().layouts[m];msg.textContent=defsFor(m)[editorId].name+' moved.';selectBuilding(layout.buildings.find(q=>q.id===editorId));render();}else msg.textContent=r.reason;return;}
   }
   if(b){selectBuilding(b);if(moveMode)editorId=b.id;}else{selected=null;panel.hidden=true;}
  }
  const ptrs=new Map();let pinchDist=0;
  canvas.addEventListener?.('pointerdown',e=>{if(!visible)return;canvas.setPointerCapture?.(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});lastPointer={x:e.clientX,y:e.clientY};dragging=true;moved=false;});
  canvas.addEventListener?.('pointermove',e=>{if(!visible||!ptrs.has(e.pointerId))return;const prev=ptrs.get(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(ptrs.size===2){const [a,b]=[...ptrs.values()],dist=Math.hypot(a.x-b.x,a.y-b.y);if(pinchDist>0)cam.zoom=Math.max(.45,Math.min(4,cam.zoom*dist/pinchDist));pinchDist=dist;moved=true;return;}
   if(!dragging)return;const dx=e.clientX-prev.x,dy=e.clientY-prev.y;if(Math.abs(dx)+Math.abs(dy)>2)moved=true;const r=canvas.getBoundingClientRect(),s=Math.min(r.width/(GRID_W*TILE),r.height/(GRID_H*TILE))*cam.zoom;cam.x-=dx/s;cam.y-=dy/s;});
  canvas.addEventListener?.('pointerup',e=>{if(!ptrs.has(e.pointerId))return;ptrs.delete(e.pointerId);pinchDist=0;if(ptrs.size)return;dragging=false;if(!visible||moved)return;
   const pt=tileAtEvent(e),b=buildingAt(layout,pt.tileX,pt.tileY);
   if(moveMode&&editorId){
    const old=layout.buildings.find(q=>q.id===editorId);
    if(b&&b.id!==editorId){selectBuilding(b);editorId=b.id;msg.textContent='Selected '+defsFor(m)[b.id].name+'. Tap an empty tile to move it, or use ROTATE.';return;}
    if(!b&&old){const before=JSON.parse(JSON.stringify(get().layouts[m]));const r=moveBuilding(m,editorId,pt.tileX,pt.tileY);if(r.ok){undo.push(before);redo.length=0;layout=get().layouts[m];msg.textContent=defsFor(m)[editorId].name+' moved.';selectBuilding(layout.buildings.find(q=>q.id===editorId));render();}else msg.textContent=r.reason;return;}
   }
   if(b){selectBuilding(b);if(moveMode)editorId=b.id;}else{selected=null;panel.hidden=true;}
  });
  canvas.addEventListener?.('pointercancel',e=>{ptrs.delete(e.pointerId);pinchDist=0;if(!ptrs.size)dragging=false;});
  canvas.addEventListener?.('wheel',e=>{if(!visible)return;e.preventDefault();cam.zoom=Math.max(.45,Math.min(4,cam.zoom*(e.deltaY<0?1.12:.89)));},{passive:false});
  closeBtn.onclick=()=>close();frame.addEventListener('cancel',e=>{e.preventDefault();close();});frame.addEventListener('close',()=>{if(dialog===frame)close();});
  for(const type of ['keydown','keyup','keypress'])frame.addEventListener(type,e=>e.stopPropagation());
  keyHandler=e=>{
   const step=48/(cam.zoom||1);if(e.key==='ArrowLeft')cam.x-=step;else if(e.key==='ArrowRight')cam.x+=step;else if(e.key==='ArrowUp')cam.y-=step;else if(e.key==='ArrowDown')cam.y+=step;else if(e.key==='+'||e.key==='=')cam.zoom=Math.min(4,cam.zoom*1.15);else if(e.key==='-')cam.zoom=Math.max(.45,cam.zoom/1.15);else if(e.key==='0')resetCamera();else if(e.key==='Escape'&&panel&&!panel.hidden){selected=null;panel.hidden=true;}else return;e.preventDefault();
  };
  root.addEventListener('keydown',keyHandler);
  doc.body.appendChild(frame);try{frame.showModal();}catch(_){close();return false;}
  render();
  if(!enabled||startSettings){settingsBox.hidden=false;stage.hidden=true;bar.hidden=true;foot.hidden=true;drawSettings();closeBtn.onclick=()=>close();}
  else{
   resize();resetCamera();visible=true;
   resizeHandler=()=>{if(!stage.hidden)resize();};root.addEventListener('resize',resizeHandler);
   raf=requestAnimationFrame(tick);
  }
  return true;
 }
 root['RBEWorldView']={get,settings,settingsSpec:settingSpec,defaultSettings,open,close,canOpen,mode,viewEnabled,presets:presetOptions,presetNames:()=>({campus:Object.keys(campusPresets),city:Object.keys(cityPresets)}),buildings:()=>({campus:campusBuildings.map(b=>({id:b[0],name:b[1],desc:b[2],action:b[7]})),city:cityBuildings.map(b=>({id:b[0],name:b[1],desc:b[2],action:b[7]}))}),layout,presetLayout,moveBuilding,rotateBuilding,setPreset,resetLayout,canPlace,actionFor,openAction,facilityIndex,facilityInfo,upgradeFacility,actions:Object.keys(ACTIONS),grid:{w:GRID_W,h:GRID_H,tile:TILE}};
})(window);
