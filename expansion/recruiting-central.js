/* Recruiting Central. Read-only data layer over the native RBC27Recruiting
   shared pool plus a pixel dashboard. Real recruiting actions open the
   native RBC27RecruitScreen so there is one source of truth and one save. */
(function(root){
 'use strict';
 const POS=['QB','RB','WR','TE','OL','DL','OLB','MLB','DB','S','K','P'];
 const PREF_FALLBACK={prestige:'PRESTIGE',winning:'WINNING',playing:'PLAYING TIME',home:'CLOSE TO HOME',stability:'COACH STABILITY',atmosphere:'GAME DAY'};
 const STAGES={season:'IN SEASON',portal0:'PORTAL OPEN',portal1:'PORTAL WEEK 2',round0:'OFFER ROUND 1',round1:'OFFER ROUND 2',offerday:'OFFER DAY',signing:'SIGNING DAY'};
 const REGION_OF={WA:'WEST',OR:'WEST',CA:'WEST',NV:'WEST',ID:'WEST',MT:'WEST',WY:'WEST',UT:'WEST',AZ:'SOUTHWEST',NM:'SOUTHWEST',CO:'SOUTHWEST',AK:'WEST',HI:'WEST',ND:'MIDWEST',SD:'MIDWEST',NE:'MIDWEST',KS:'MIDWEST',MN:'MIDWEST',IA:'MIDWEST',MO:'MIDWEST',WI:'MIDWEST',IL:'MIDWEST',MI:'MIDWEST',IN:'MIDWEST',OH:'MIDWEST',OK:'SOUTH',TX:'SOUTH',AR:'SOUTH',LA:'SOUTH',MS:'SOUTH',AL:'SOUTH',TN:'SOUTH',KY:'SOUTH',WV:'SOUTH',VA:'SOUTH',NC:'SOUTH',SC:'SOUTH',GA:'SOUTH',FL:'SOUTH',MD:'NORTHEAST',DE:'NORTHEAST',PA:'NORTHEAST',NJ:'NORTHEAST',NY:'NORTHEAST',CT:'NORTHEAST',RI:'NORTHEAST',MA:'NORTHEAST',VT:'NORTHEAST',NH:'NORTHEAST',ME:'NORTHEAST',DC:'NORTHEAST'};
 const STATE_CODES=Object.keys(REGION_OF).sort();
 const REGION_ORDER=['NORTHEAST','SOUTH','MIDWEST','SOUTHWEST','WEST','INTERNATIONAL'];
 let dialog=null;
 function doc(){return root.document;}
 function master(){try{return root.RBC27?.master?.()||null;}catch(_){return null;}}
 function engine(){return root.RBC27Recruiting||null;}
 function core(){return root.RBC27RecruitCore||null;}
 function pool(){try{const r=engine();return r&&typeof r.pool==='function'?r.pool():null;}catch(_){return null;}}
 function active(){
  const m=master(),r=engine();if(!m||!r)return false;
  if(Number(m.gmlqb_mode)||m.rbHS||root.global?.gmlexhibition)return false;
  try{if(typeof r.active==='function')return !!r.active(m);}catch(_){}
  return !!pool();
 }
 function canOpen(){return !!(active()&&doc()?.body);}
 function stageLabel(stage){return STAGES[String(stage||'')]||String(stage||'COLLEGE').toUpperCase();}
 function regionOf(code){if(!code)return 'UNKNOWN';return REGION_OF[String(code).toUpperCase()]||'INTERNATIONAL';}
 function clamp(v,lo,hi){v=Number(v);if(!Number.isFinite(v))return lo;return Math.max(lo,Math.min(hi,v));}
 function nameOfSchool(ctx,uid){const s=ctx.schools.find(x=>Number(x.uid)===Number(uid));return s?String(s.name||s.tla||('SCHOOL '+uid)):('SCHOOL #'+uid);}
 function shortSchool(ctx,uid){const s=ctx.schools.find(x=>Number(x.uid)===Number(uid));return s?String(s.tla||s.name||('#'+uid)):('#'+uid);}
 function context(){
  const m=master(),r=engine(),p=pool();if(!m||!r||!p)return null;
  let schools=[];try{schools=r.schools(m,p.stage==='season')||[];}catch(_){schools=[];}
  const userUid=Number(p.user?.uid);
  const me=schools.find(s=>Number(s.uid)===userUid)||{uid:userUid,name:'YOUR PROGRAM',tla:'YOU',open:0,prestige:0,budget:0,conference:0};
  let hours={left:0,total:0};try{hours=r.seasonHours?.(m)||hours;}catch(_){}
  let homeGames=[];try{homeGames=r.homeGames?.(m)||[];}catch(_){}
  let portalOn=false;try{portalOn=!!r.portalOn?.(m);}catch(_){}
  return {m,r,pool:p,userUid,schools,me,hours,homeGames,portalOn,prefs:core()?.PREF_LABEL||PREF_FALLBACK};
 }
 function chanceEstimate(p,userUid,topRival){
  if(p.status>=1)return {pct:p.to===userUid?100:0,range:0,label:p.to===userUid?'COMMITTED':'OFF BOARD'};
  const mine=clamp(p.user,0,100),lead=mine-(topRival||0);
  const pct=Math.round(clamp(15+mine*.65+clamp(lead,-20,20)*.5,5,92));
  return {pct,range:12,label:'ESTIMATE '+pct+'% (+/-12)'};
 }
 function normalize(ctx){
  if(!ctx)return null;
  const raw=ctx.pool.prospects||[];
  const base=raw.map(p=>{
   const bars=Array.isArray(p.bars)?p.bars.map(Number):[0,0,0,0];
   const suitors=(p.suitors||[]).filter(s=>Number(s[0])!==ctx.userUid).map(s=>[Number(s[0]),Number(s[1])||0]);
   const all=suitors.concat([[ctx.userUid,Number(p.user)||0]]).sort((a,b)=>b[1]-a[1]);
   const rivals=all.filter(s=>s[0]!==ctx.userUid),topRival=rivals.length?rivals[0][1]:0;
   let scouted=null;try{scouted=core()?.scouted?.(p)||null;}catch(_){}
   const scout=Number(p.scout)||0;
   return {
    id:p.id,name:String(p.name||('PROSPECT '+p.id)),pos:String(p.pos||'ATH'),stars:Number(p.stars)||0,kind:p.kind==='T'?'TRANSFER':'HIGH SCHOOL',
    state:String(p.st||'??').toUpperCase(),region:regionOf(p.st),from:p.kind==='T'?Number(p.from):null,fromName:p.kind==='T'?nameOfSchool(ctx,p.from):null,
    age:Number(p.age)||null,dev:Number(p.dev)||0,status:Number(p.status)||0,statusLabel:['OPEN','COMMITTED','SIGNED'][Math.min(2,Number(p.status)||0)],
    to:Number.isInteger(Number(p.to))?Number(p.to):-1,toName:Number(p.to)>=0?nameOfSchool(ctx,p.to):null,isUser:Number(p.to)===ctx.userUid,
    interest:Math.round(clamp(p.user,0,100)),board:!!p.board,visit:Number(p.visit)||0,scout,
    bars,pots:scout>=2?p.pots.map(Number):null,scouted,gem:scout>=2?String(p.gem||''):'',
    prefs:(p.prefs||[]).map(k=>ctx.prefs[k]||String(k).toUpperCase()),
    suitors:all.filter(s=>s[1]>0).slice(0,5).map(s=>({uid:s[0],name:nameOfSchool(ctx,s[0]),short:shortSchool(ctx,s[0]),interest:Math.round(s[1])})),
    chance:chanceEstimate(p,ctx.userUid,topRival),
    natRank:0,posRank:0,stateRank:0,raw:p
   };
  });
  const compare=(a,b)=>b.stars-a.stars||b.bars.reduce((n,x)=>n+x,0)-a.bars.reduce((n,x)=>n+x,0)||((b.pots||b.bars).reduce((n,x)=>n+x,0)-(a.pots||a.bars).reduce((n,x)=>n+x,0))||a.id-b.id;
  base.sort(compare).forEach((p,i)=>p.natRank=i+1);
  for(const key of ['pos','state']){
   const groups={};base.forEach(p=>{(groups[p[key]]=groups[p[key]]||[]).push(p);});
   Object.values(groups).forEach(g=>g.sort(compare).forEach((p,i)=>{if(key==='pos')p.posRank=i+1;else p.stateRank=i+1;}));
  }
  const committed=base.filter(p=>p.status>=1&&p.to>=0);
  const bySchool={};committed.forEach(p=>{(bySchool[p.to]=bySchool[p.to]||[]).push(p);});
  const scoreFn=core()?.classScore;
  const rankings=ctx.schools.map(s=>{
   const list=bySchool[s.uid]||[];
   const score=typeof scoreFn==='function'?Number(scoreFn(list))||0:list.reduce((n,p)=>n+p.stars*(p.kind==='TRANSFER'?1.5:1),0);
   return {uid:s.uid,name:s.name||s.tla||('SCHOOL '+s.uid),short:s.tla||s.name||('#'+s.uid),conference:s.conference,commits:list.length,blueChips:list.filter(p=>p.stars>=4).length,transfers:list.filter(p=>p.kind==='TRANSFER').length,avgStars:list.length?Math.round(list.reduce((n,p)=>n+p.stars,0)/list.length*100)/100:0,score};
  }).filter(s=>s.commits>0).sort((a,b)=>b.score-a.score||b.commits-a.commits||a.name.localeCompare(b.name));
  rankings.forEach((s,i)=>{s.natRank=i+1;});
  const conf={};rankings.forEach(s=>{(conf[s.conference]=conf[s.conference]||[]).push(s);});
  Object.values(conf).forEach(list=>list.forEach((s,i)=>s.confRank=i+1));
  let needs=[];try{needs=ctx.r.needs?.(ctx.m)||[];}catch(_){needs=[];}
  const visits=base.filter(p=>(ctx.pool.user?.visits||[]).includes(p.id));
  const userRank=rankings.find(s=>s.uid===ctx.userUid)||null;
  const scholarshipsLeft=Math.max(0,Number(ctx.me.open)||0);
  return {year:Number(ctx.pool.year)||Number(ctx.m.gmlyear)||0,week:Number(ctx.pool.week)||Number(ctx.m.gmlweek)||0,stage:ctx.pool.stage||'season',stageLabel:stageLabel(ctx.pool.stage),team:{uid:ctx.userUid,name:ctx.me.name||'YOUR PROGRAM',short:ctx.me.tla||'YOU',prestige:Number(ctx.me.prestige)||0,open:scholarshipsLeft,conference:ctx.me.conference},hours:ctx.hours,portalOn:ctx.portalOn,homeGames:ctx.homeGames,userRank,prospects:base,rankings,needs,visits};
 }
 function snapshot(){return normalize(context());}
 function filterProspects(list,opt){
  opt=opt||{};let out=(list||[]).slice();
  if(opt.tab==='BOARD')out=out.filter(p=>p.board||p.isUser);
  if(opt.tab==='PORTAL')out=out.filter(p=>p.kind==='TRANSFER');
  if(opt.tab==='NATIONAL')out=out.filter(p=>p.kind==='HIGH SCHOOL');
  if(opt.tab==='VISITS')out=out.filter(p=>p.visit||p.isUser&&p.status===1);
  if(opt.pos&&opt.pos!=='ALL')out=out.filter(p=>p.pos===opt.pos);
  if(opt.stars&&opt.stars!=='ALL')out=out.filter(p=>p.stars===Number(opt.stars));
  if(opt.state&&opt.state!=='ALL')out=out.filter(p=>p.state===opt.state);
  if(opt.region&&opt.region!=='ALL')out=out.filter(p=>p.region===opt.region);
  if(opt.status&&opt.status!=='ALL')out=out.filter(p=>p.statusLabel===opt.status);
  if(opt.kind&&opt.kind!=='ALL')out=out.filter(p=>p.kind===opt.kind);
  if(opt.search){const q=String(opt.search).toLowerCase();out=out.filter(p=>p.name.toLowerCase().includes(q)||p.pos.toLowerCase().includes(q)||p.state.toLowerCase().includes(q));}
  if(opt.sort==='interest')out.sort((a,b)=>b.interest-a.interest||a.natRank-b.natRank);
  else if(opt.sort==='stars')out.sort((a,b)=>b.stars-a.stars||a.natRank-b.natRank);
  else if(opt.sort==='name')out.sort((a,b)=>a.name.localeCompare(b.name));
  else out.sort((a,b)=>a.natRank-b.natRank);
  return out;
 }
 function regions(list){
  const out=REGION_ORDER.map(region=>({region,prospects:0,states:[]}));
  const by={};out.forEach(r=>by[r.region]=r);
  (list||[]).forEach(p=>{const r=by[p.region]||by.INTERNATIONAL;r.prospects++;});
  STATE_CODES.forEach(st=>{const rg=regionOf(st);if(by[rg])by[rg].states.push(st);});
  return out;
 }
 function stateIndex(list){
  const idx={};STATE_CODES.forEach(st=>idx[st]={state:st,region:regionOf(st),prospects:0,committed:0});
  (list||[]).forEach(p=>{if(!idx[p.state])idx[p.state]={state:p.state,region:p.region,prospects:0,committed:0};idx[p.state].prospects++;if(p.status>=1)idx[p.state].committed++;});
  return idx;
 }
 function needs(){const s=snapshot();return s?s.needs:[];}
 function rankings(){const s=snapshot();return s?s.rankings:[];}
 function nativeRecruitingMode(){const c=context();return c&&c.pool.stage==='season'?'season':'offseason';}
 function openNative(){
  try{const mode=nativeRecruitingMode();close();const screen=root.RBC27RecruitScreen;if(screen&&typeof screen.open==='function'){const ok=screen.open(mode);return ok!==false;} }catch(_){}
  return false;
 }
 function close(){if(dialog){const d=dialog;dialog=null;if(d.open)try{d.close();}catch(_){}d.remove?.();}}
 function css(d){if(d.getElementById('rbu-rec-css'))return;const st=d.createElement('style');st.id='rbu-rec-css';st.textContent=`
dialog.rbu-recruiting-pixel{--gold:#ffdc8a;--line:#edf1fa;position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#081226;color:#f5f8ff;font:14px RBUBoot,monospace!important;image-rendering:pixelated;overflow:hidden;text-align:left}
.rbu-recruiting-pixel *{box-sizing:border-box;font-family:RBUBoot,monospace!important}
.rbu-recruiting-pixel .rc-shell{position:absolute;inset:0;display:flex;flex-direction:column;padding:8px;gap:8px;background:radial-gradient(ellipse at 8% 8%,#3a2366cc,transparent 46%),radial-gradient(ellipse at 95% 92%,#153b6dcc,transparent 52%),linear-gradient(145deg,#070b1c,#101735 56%,#071021)}
.rbu-recruiting-pixel header.rc-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;background:#0b1731f2;border:3px solid var(--line);box-shadow:5px 5px 0 #030611;padding:8px 10px;flex-shrink:0}
.rbu-recruiting-pixel .rc-title{font-size:clamp(15px,2.4vw,22px);color:#fff6dc;letter-spacing:1px;text-shadow:2px 2px 0 #000}
.rbu-recruiting-pixel .rc-kicker{font-size:10px;color:var(--gold);letter-spacing:1.5px}
.rbu-recruiting-pixel .rc-meta{font-size:10px;color:#d7e5ff;text-align:right;line-height:1.6}
.rbu-recruiting-pixel .rc-bar{display:flex;gap:6px;overflow-x:auto;padding:2px;flex-shrink:0}
.rbu-recruiting-pixel button{font:11px RBUBoot,monospace!important;border:2px solid var(--line);border-radius:0!important;background:linear-gradient(#31436e,#192442);color:#fff;box-shadow:inset -2px -2px 0 #0a1024,inset 2px 2px 0 #6b7ea8,0 4px 0 #030611;padding:7px 9px;min-height:36px;cursor:pointer;text-transform:uppercase;letter-spacing:.4px;white-space:nowrap;touch-action:manipulation}
.rbu-recruiting-pixel button:hover:not(:disabled){filter:brightness(1.18)}
.rbu-recruiting-pixel button:active:not(:disabled){transform:translateY(2px);box-shadow:inset -2px -2px 0 #0a1024,0 1px 0 #030611}
.rbu-recruiting-pixel button[aria-pressed=true],.rbu-recruiting-pixel button.primary{background:linear-gradient(#ffe9ad,#e8bd62);color:#151326;border-color:#fff6d8;box-shadow:inset -2px -2px 0 #9e7025,0 4px 0 #030611}
.rbu-recruiting-pixel button:disabled{opacity:.42;cursor:not-allowed}
.rbu-recruiting-pixel button:focus-visible{outline:3px solid var(--gold);outline-offset:2px}
.rbu-recruiting-pixel .rc-body{display:flex;gap:8px;flex:1;min-height:0}
.rbu-recruiting-pixel .rc-main{flex:1;min-width:0;background:#0d1a35f2;border:3px solid var(--line);box-shadow:5px 5px 0 #030611;padding:8px;overflow:auto}
.rbu-recruiting-pixel .rc-side{width:min(310px,38%);background:#0d1a35f5;border:3px solid var(--line);box-shadow:5px 5px 0 #030611;padding:8px;overflow:auto;font-size:10px;line-height:1.6;color:#e5ecfb}
.rbu-recruiting-pixel .rc-side h2,.rbu-recruiting-pixel h2{margin:0 0 6px;color:var(--gold);font-size:14px;font-weight:normal;letter-spacing:1px}
.rbu-recruiting-pixel .rc-side p{margin:4px 0;color:#d3dcf2}
.rbu-recruiting-pixel .rc-row{display:flex;gap:5px;flex-wrap:wrap;margin:5px 0}
.rbu-recruiting-pixel .rc-list{display:flex;flex-direction:column;gap:5px}
.rbu-recruiting-pixel .rc-item{display:grid;grid-template-columns:34px 1.4fr .55fr .5fr .65fr .8fr;gap:5px;align-items:center;width:100%;text-align:left;padding:6px 7px;min-height:42px;background:#162443;border:1px solid #42567f;box-shadow:inset -2px -2px 0 #0a1024,0 2px 0 #030611;color:#eef3ff}
.rbu-recruiting-pixel .rc-item.sel{border-color:var(--gold);background:#27375f}
.rbu-recruiting-pixel .rc-item .rk{color:var(--gold);font-size:10px}
.rbu-recruiting-pixel .rc-item .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px}
.rbu-recruiting-pixel .rc-item .sm{font-size:9px;color:#c3d2ef;letter-spacing:.5px}
.rbu-recruiting-pixel .rc-item .gold{color:var(--gold)}
.rbu-recruiting-pixel .rc-headrow{display:grid;grid-template-columns:34px 1.4fr .55fr .5fr .65fr .8fr;gap:5px;padding:0 7px;font-size:9px;color:#9fb4da;letter-spacing:.5px;text-transform:uppercase}
.rbu-recruiting-pixel .rc-chips{display:flex;gap:4px;flex-wrap:wrap;margin:4px 0 7px}
.rbu-recruiting-pixel .rc-chips button{min-height:30px;padding:4px 6px;font-size:9px;box-shadow:inset -2px -2px 0 #0a1024,0 2px 0 #030611}
.rbu-recruiting-pixel .rc-note{font-size:10px;color:#ffe2b7;background:#3b2518;border-left:4px solid #ffb45e;padding:6px 8px;margin:6px 0;line-height:1.5}
.rbu-recruiting-pixel .rc-info{font-size:10px;color:#c9d6f0;line-height:1.55;margin:5px 0}
.rbu-recruiting-pixel .rc-map{display:grid;grid-template-columns:repeat(auto-fill,minmax(52px,1fr));gap:4px;margin:6px 0}
.rbu-recruiting-pixel .rc-map button{min-height:42px;padding:3px 2px;font-size:9px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}
.rbu-recruiting-pixel .rc-map button small{font-size:8px;color:#ffe6a8}
.rbu-recruiting-pixel .rc-regions{display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:5px;margin:5px 0 8px}
.rbu-recruiting-pixel .rc-regions button{display:flex;flex-direction:column;gap:2px;font-size:9px;min-height:44px}
.rbu-recruiting-pixel .rc-regions button small{font-size:8px;color:#ffe6a8}
.rbu-recruiting-pixel .rc-bars{display:flex;gap:4px;margin:4px 0}
.rbu-recruiting-pixel .rc-bars span{flex:1;text-align:center;border:1px solid #5e74a4;padding:3px 2px;font-size:8px;color:#dbe7ff;background:#172643}
.rbu-recruiting-pixel .rc-table{width:100%;border-collapse:collapse;font-size:10px}
.rbu-recruiting-pixel .rc-table th,.rbu-recruiting-pixel .rc-table td{border-bottom:1px solid #32466d;padding:5px 4px;text-align:left}
.rbu-recruiting-pixel .rc-table th{color:var(--gold);font-weight:normal;font-size:9px}
.rbu-recruiting-pixel footer.rc-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;flex-shrink:0}
.rbu-recruiting-pixel .rc-msg{font-size:10px;color:#ffe5a6;line-height:1.5;flex:1;min-height:1em}
@media(max-width:800px){.rbu-recruiting-pixel .rc-shell{padding:5px;gap:5px}.rbu-recruiting-pixel .rc-body{flex-direction:column}.rbu-recruiting-pixel .rc-side{width:100%;max-height:38%;flex-shrink:0}.rbu-recruiting-pixel .rc-item,.rbu-recruiting-pixel .rc-headrow{grid-template-columns:28px 1.3fr .5fr .55fr .75fr}.rbu-recruiting-pixel .rc-item .hide-m,.rbu-recruiting-pixel .rc-headrow .hide-m{display:none}.rbu-recruiting-pixel button{font-size:9px;min-height:32px;padding:5px 7px}.rbu-recruiting-pixel .rc-meta{text-align:left}}
@media(prefers-reduced-motion:reduce){.rbu-recruiting-pixel *{animation:none!important;transition:none!important}}
`;d.head.appendChild(st);}
 function open(){
  if(dialog)return true;
  const d=doc();if(!active()||!d?.body)return false;
  const initial=snapshot();if(!initial)return false;
  css(d);
  const h=(tag,text,cls,attrs)=>{const e=d.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;if(attrs)for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e;};
  const frame=dialog=d.createElement('dialog');frame.className='rbu-recruiting-pixel';frame.setAttribute('data-rbu-recruiting','central');frame.setAttribute('aria-label','Recruiting Central');
  const shell=h('div',null,'rc-shell');frame.appendChild(shell);
  const head=h('header',null,'rc-head');shell.appendChild(head);
  const brand=h('div');head.appendChild(brand);brand.appendChild(h('div','RECRUITING CENTRAL','rc-kicker'));brand.appendChild(h('div',initial.team.name,'rc-title'));
  const meta=h('div',null,'rc-meta');head.appendChild(meta);
  const closeBtn=h('button','CLOSE');closeBtn.type='button';head.appendChild(closeBtn);
  const bar=h('div',null,'rc-bar');shell.appendChild(bar);
  const body=h('div',null,'rc-body');shell.appendChild(body);
  const main=h('div',null,'rc-main');body.appendChild(main);
  const side=h('aside',null,'rc-side');body.appendChild(side);
  const foot=h('footer',null,'rc-foot');shell.appendChild(foot);
  const msg=h('div','','rc-msg');msg.setAttribute('role','status');foot.appendChild(msg);
  let snap=initial,tab='BOARD',selId=null,pos='ALL',stars='ALL',status='ALL',region='ALL',state='ALL',sort='rank',needsPos=null;
  function refresh(){const next=snapshot();if(next){snap=next;if(selId!=null){const p=snap.prospects.find(x=>x.id===selId);if(!p)selId=null;}}}
  function setTab(t){tab=t;selId=null;state='ALL';region='ALL';needsPos=null;msg.textContent='';render();}
  function currentList(){
   const opt={tab,pos,stars,status,region,state,sort};
   if(tab==='BOARD')return filterProspects(snap.prospects,opt);
   if(tab==='PORTAL')return filterProspects(snap.prospects,{...opt,tab:'PORTAL'});
   if(tab==='NATIONAL')return filterProspects(snap.prospects,{...opt,tab:'NATIONAL'});
   if(tab==='VISITS')return filterProspects(snap.prospects,{...opt,tab:'VISITS'});
   if(tab==='STATES')return filterProspects(snap.prospects,opt);
   if(tab==='POSITIONS')return filterProspects(snap.prospects,{...opt,pos:needsPos||pos});
   return snap.prospects.slice();
  }
  function chips(options,current,cb,label){
   const row=h('div',null,'rc-chips');if(label)row.appendChild(h('span',label,'sm'));
   options.forEach(o=>{const b=h('button',o.label);b.type='button';b.setAttribute('aria-pressed',String(o.value===current));b.onclick=()=>cb(o.value);row.appendChild(b);});return row;
  }
  function renderHead(){
   meta.replaceChildren();meta.appendChild(h('div',snap.team.short+'  •  SEASON '+snap.year+'  •  WEEK '+snap.week));meta.appendChild(h('div','HOURS '+snap.hours.left+'/'+snap.hours.total+'  •  SCHOLARSHIPS '+snap.team.open+'  •  '+snap.stageLabel));
   bar.replaceChildren();
   const tabs=[['BOARD','BOARD'],['NATIONAL','NATIONAL'],['STATES','STATES'],['POSITIONS','POSITIONS'],['RANKINGS','RANKINGS'],['NEEDS','NEEDS'],['VISITS','VISITS'],['PORTAL','PORTAL']];
   tabs.forEach(([id,label])=>{const b=h('button',label);b.type='button';b.setAttribute('aria-pressed',String(tab===id));b.onclick=()=>setTab(id);bar.appendChild(b);});
   const openBtn=h('button','OPEN RECRUITING ACTIONS','primary');openBtn.type='button';openBtn.onclick=()=>{const ok=openNative();if(!ok){msg.textContent='Native college recruiting opens from the active college Coach Mode.';}};bar.appendChild(openBtn);
  }
  function renderSide(){
   side.replaceChildren();const p=snap.prospects.find(x=>x.id===selId);
   if(!p){
    side.appendChild(h('h2',tab==='RANKINGS'?'CLASS SNAPSHOT':tab==='NEEDS'?'ROSTER NEEDS':tab==='VISITS'?'VISIT BOARD':tab==='STATES'?'RECRUITING MAP':'RECRUITING CENTRAL'));
    const notes={BOARD:'Prospects on your board. Use OPEN RECRUITING ACTIONS to set your board, offer scholarships, spend hours, book visits and scout in the native screen.',NATIONAL:'All high school prospects in the shared division pool. Rankings are game class ranks from the native pool, not real-world recruiting rankings.',STATES:'Select a region or state to filter prospects. Home-state and regional ties affect interest through native recruiting factors.',POSITIONS:'Select a position to see roster need and matching prospects.',RANKINGS:'Team class rankings use committed and signed prospects in the shared pool.',NEEDS:'Needs come from RBC27Recruiting.needs and include graduating players, signed recruits and depth.',VISITS:'Scheduled official visits come from the native recruiting pool.',PORTAL:'Transfer prospects use the same player identities and pool as the native transfer portal.'};
    side.appendChild(h('p',notes[tab]||''));
    if(tab==='BOARD')side.appendChild(h('p','No prospect selected.'));
    if(tab==='PORTAL'&&!snap.portalOn)side.appendChild(h('p','The transfer portal is off under the current era rules.'));
    side.appendChild(h('div',null,'rc-note','Estimates show uncertainty. No commitment is guaranteed.'));
    return;
   }
   side.appendChild(h('h2',p.name));side.appendChild(h('p',p.pos+'  •  '+p.stars+' STARS  •  '+p.kind+'  •  '+p.state+' ('+p.region+')'));
   if(p.fromName)side.appendChild(h('p','Previous school: '+p.fromName));
   if(p.toName)side.appendChild(h('p','Committed to: '+p.toName+' ('+p.statusLabel+')'));
   side.appendChild(h('p','Game class ranks: National #'+p.natRank+'  •  Position #'+p.posRank+'  •  State #'+p.stateRank));
   side.appendChild(h('p','Your interest: '+p.interest+'%  •  '+p.chance.label));
   side.appendChild(h('p','Scouting: '+(p.scout>=2?'FULL REPORT':p.scout===1?'PARTIAL REPORT':'NOT SCOUTED')));
   const bars=h('div',null,'rc-bars');['SPD','STR','SKL','STM'].forEach((l,i)=>bars.appendChild(h('span',l+' '+Number(p.bars[i]||0))));side.appendChild(bars);
   if(p.pots)side.appendChild(h('p','Potential: '+p.pots.map((v,i)=>['SPD','STR','SKL','STM'][i]+' '+v).join('  ')));else side.appendChild(h('p','Potential hidden until scouted.'));
   if(p.gem)side.appendChild(h('p','Scouted trait: '+p.gem.toUpperCase()));
   if(p.prefs.length)side.appendChild(h('p','Motivations: '+p.prefs.join('  •  ')));
   if(p.suitors.length){side.appendChild(h('p','Top schools: '+p.suitors.map(s=>s.short+' '+s.interest+'%').join('  •  ')));}
   const row=h('div',null,'rc-row');
   const openP=h('button','OPEN ACTIONS','primary');openP.type='button';openP.onclick=()=>openNative();row.appendChild(openP);
   const clear=h('button','CLEAR SELECTION');clear.type='button';clear.onclick=()=>{selId=null;render();};row.appendChild(clear);
   const nativeView=h('button','OPEN NATIVE SCREEN');nativeView.type='button';nativeView.onclick=()=>openNative();row.appendChild(nativeView);
   side.appendChild(row);
  }
  function prospectRow(p){
   const b=h('button',null,'rc-item'+(selId===p.id?' sel':''));
   b.type='button';b.appendChild(h('span',String(p.natRank),'rk'));b.appendChild(h('span',p.name+'  '+p.stars+'★','nm'));b.appendChild(h('span',p.pos,'sm'));b.appendChild(h('span',p.state,'sm'));b.appendChild(h('span',p.interest+'% '+p.statusLabel,'sm'+(p.isUser?' gold':'')));
   b.appendChild(h('span',p.kind==='TRANSFER'?'TRANSFER':(p.board?'ON BOARD':'OPEN'),'sm hide-m'));
   b.onclick=()=>{selId=p.id;render();};return b;
  }
  function listHead(){const r=h('div',null,'rc-headrow');['#','PROSPECT','POS','ST','INTEREST','STATUS'].forEach(t=>r.appendChild(h('span',t)));return r;}
  function renderList(){
   main.replaceChildren();const list=currentList(),all=snap.prospects;
   if(tab==='RANKINGS'){
    main.appendChild(h('h2','TEAM RECRUITING RANKINGS'));main.appendChild(h('div',null,'rc-info',all.filter(p=>p.status>=1).length+' commitments in the shared pool.'));
    const table=h('table',null,'rc-table');const thead=h('tr');['#','TEAM','CONF #','COMMITS','4-5★','TRANSFERS','SCORE'].forEach(t=>thead.appendChild(h('th',t)));table.appendChild(thead);
    if(!snap.rankings.length){const tr=h('tr');const td=h('td','No commitments yet. Rankings update as prospects commit.');td.colSpan=7;tr.appendChild(td);table.appendChild(tr);}
    snap.rankings.slice(0,40).forEach(s=>{const tr=h('tr');[s.natRank,s.name,s.confRank?s.confRank:'-',s.commits,s.blueChips,s.transfers,s.score].forEach(v=>tr.appendChild(h('td',String(v))));if(s.uid===snap.team.uid){tr.style.background='#2b314b';tr.style.color='#ffdc8a';}table.appendChild(tr);});
    main.appendChild(table);renderSide();return;
   }
   if(tab==='NEEDS'){
    main.appendChild(h('h2','SCHOLARSHIPS AND ROSTER NEEDS'));
    main.appendChild(h('div',null,'rc-info','Open scholarships: '+snap.team.open+'. Needs come from the native roster projection.'));
    main.appendChild(chips(POS.map(x=>({value:x,label:x})),needsPos,function(v){needsPos=v;pos=v;render();},'POSITION'));
    const table=h('table',null,'rc-table');const tr0=h('tr');['POS','STARTER NEED','DEPTH NEED','LEAVING','HAVE','SIGNED'].forEach(t=>tr0.appendChild(h('th',t)));table.appendChild(tr0);
    snap.needs.forEach(n=>{const tr=h('tr');[n.pos,n.start||0,n.depth||0,n.leaving||0,n.have||0,n.signed||0].forEach(v=>tr.appendChild(h('td',String(v))));table.appendChild(tr);});
    main.appendChild(table);
    const listTitle=h('div',null,'rc-info','Prospects at '+(needsPos||'ALL')+':');main.appendChild(listTitle);main.appendChild(listHead());
    const wrap=h('div',null,'rc-list');filterProspects(all,{pos:needsPos||'ALL',stars,status,region,state,tab:'NATIONAL',sort}).slice(0,50).forEach(p=>wrap.appendChild(prospectRow(p)));main.appendChild(wrap);renderSide();return;
   }
   if(tab==='VISITS'){
    main.appendChild(h('h2','OFFICIAL VISITS'));
    main.appendChild(h('div',null,'rc-info','Remaining home games: '+(snap.homeGames.length?snap.homeGames.map(g=>'WK '+g.week+' vs '+g.opp).join('  •  '):'none listed')+'.'));
    if(!snap.portalOn&&tab==='PORTAL')main.appendChild(h('div',null,'rc-note','Transfer portal is off in these era rules.'));
    main.appendChild(listHead());const wrap=h('div',null,'rc-list');
    const v=snap.visits.slice().sort((a,b)=>a.natRank-b.natRank);
    if(!v.length)main.appendChild(h('div',null,'rc-note','No visits booked yet. Book official visits in the native recruiting screen.'));
    v.forEach(p=>wrap.appendChild(prospectRow(p)));main.appendChild(wrap);renderSide();return;
   }
   if(tab==='STATES'){
    main.appendChild(h('h2','US RECRUITING MAP'));
    const rr=regions(all);const regionRow=h('div',null,'rc-regions');
    rr.forEach(r=>{const b=h('button');b.type='button';b.setAttribute('aria-pressed',String(region===r.region&&state==='ALL'));b.appendChild(h('span',r.region));b.appendChild(h('small',r.prospects+' PROSPECTS'));b.onclick=()=>{region=region===r.region?'ALL':r.region;state='ALL';render();};regionRow.appendChild(b);});
    main.appendChild(regionRow);
    const idx=stateIndex(all),map=h('div',null,'rc-map');
    STATE_CODES.forEach(st=>{const x=idx[st];if(!x)return;if(region!=='ALL'&&x.region!==region)return;const b=h('button');b.type='button';b.setAttribute('aria-pressed',String(state===st));b.appendChild(h('span',st));b.appendChild(h('small',x.prospects+' / '+x.committed+'★'));b.title=st+' — '+x.region+' — '+x.prospects+' prospects, '+x.committed+' committed';b.onclick=()=>{state=state===st?'ALL':st;render();};map.appendChild(b);});
    main.appendChild(map);
    main.appendChild(h('div',null,'rc-note','Pixel region and state map. Counts show all pool prospects and signed or committed prospects. State and region ties affect interest but do not lock a prospect to one school.'));
    main.appendChild(h('div',null,'rc-info',state!=='ALL'?('Filtered: '+state+' — '+idx[state].prospects+' prospects, '+idx[state].committed+' committed.'):region!=='ALL'?('Filtered region: '+region):'Select a state or region.'));
    main.appendChild(listHead());const wrap=h('div',null,'rc-list');filterProspects(all,{region,state,pos,stars,status,sort}).slice(0,60).forEach(p=>wrap.appendChild(prospectRow(p)));main.appendChild(wrap);renderSide();return;
   }
   if(tab==='POSITIONS'){
    main.appendChild(h('h2','POSITION RANKINGS'));main.appendChild(chips([{value:'ALL',label:'ALL'}].concat(POS.map(x=>({value:x,label:x}))),needsPos||'ALL',function(v){needsPos=v;pos=v;render();},'POSITION'));
    const rowWrap=h('div',null,'rc-list');
    POS.forEach(pp=>{const list=all.filter(p=>p.pos===pp),top=list[0];const b=h('button',null,'rc-item'+(pos===pp?' sel':''));b.type='button';b.appendChild(h('span',String(list.length),'rk'));b.appendChild(h('span',pp+' — '+(top?top.name+' '+top.stars+'★':'NO PROSPECTS'),'nm'));b.appendChild(h('span',top?top.state:'','sm'));b.appendChild(h('span',top?top.natRank:'','sm'));b.appendChild(h('span',top?top.interest+'%':'','sm'));b.appendChild(h('span','','sm'));b.onclick=()=>{needsPos=pp;pos=pp;render();};rowWrap.appendChild(b);});
    main.appendChild(rowWrap);
    if(needsPos&&needsPos!=='ALL'){main.appendChild(h('div',null,'rc-info',needsPos+' prospects ('+currentList().length+'):'));main.appendChild(listHead());const wrap=h('div',null,'rc-list');currentList().slice(0,60).forEach(p=>wrap.appendChild(prospectRow(p)));main.appendChild(wrap);}
    renderSide();return;
   }
   if(tab==='PORTAL'&&!snap.portalOn){main.appendChild(h('h2','TRANSFER PORTAL'));main.appendChild(h('div',null,'rc-note','The transfer portal is off under the current era rules. Historical seasons use the era-specific transfer system.'));renderSide();return;}
   main.appendChild(h('h2',tab==='BOARD'?'MY RECRUITING BOARD':tab==='PORTAL'?'TRANSFER PORTAL':tab==='VISITS'?'OFFICIAL VISITS':'NATIONAL PROSPECTS'));
   const topRow=h('div',null,'rc-row');
   const info=h('div',null,'rc-info',list.length+' shown of '+all.length+' prospects  •  Your board: '+all.filter(p=>p.board||p.isUser).length+'  •  Your commitments: '+all.filter(p=>p.isUser&&p.status>=1).length);
   topRow.appendChild(info);main.appendChild(topRow);
   main.appendChild(chips([{value:'ALL',label:'ALL'},{value:'5',label:'5★'},{value:'4',label:'4★'},{value:'3',label:'3★'},{value:'2',label:'2★'},{value:'1',label:'1★'}],stars,v=>{stars=v;render();},'STARS'));
   main.appendChild(chips([{value:'ALL',label:'ALL'}].concat(POS.map(x=>({value:x,label:x}))),pos,v=>{pos=v;render();},'POS'));
   main.appendChild(chips([{value:'ALL',label:'ALL'},{value:'OPEN',label:'OPEN'},{value:'COMMITTED',label:'COMMITTED'},{value:'SIGNED',label:'SIGNED'}],status,v=>{status=v;render();},'STATUS'));
   main.appendChild(chips([{value:'rank',label:'RANK'},{value:'interest',label:'YOUR INTEREST'},{value:'stars',label:'STARS'},{value:'name',label:'NAME'}],sort,v=>{sort=v;render();},'SORT'));
   main.appendChild(listHead());
   const wrap=h('div',null,'rc-list');if(!list.length)main.appendChild(h('div',null,'rc-note',tab==='BOARD'?'No prospects match this board filter. Add prospects in the native recruiting screen.':'No prospects match these filters.'));
   list.slice(0,80).forEach(p=>wrap.appendChild(prospectRow(p)));main.appendChild(wrap);
   if(list.length>80)main.appendChild(h('div',null,'rc-info','Showing first 80 of '+list.length+'. Use filters to narrow the list.'));
   renderSide();
  }
  function render(){refresh();renderHead();renderList();msg.textContent=msg.textContent||'';}
  closeBtn.onclick=()=>close();frame.addEventListener('cancel',e=>{e.preventDefault();close();});frame.addEventListener('close',()=>{if(dialog===frame)close();});
  for(const type of ['keydown','keyup','keypress'])frame.addEventListener(type,e=>e.stopPropagation());
  d.body.appendChild(frame);try{frame.showModal();}catch(_){close();return false;}
  render();return true;
 }
 root.RBURecruitingCentral={open,close,canOpen,active,snapshot,filterProspects,regions,stateIndex,rankings,needs,chanceEstimate,stageLabel,regionOf,openNative,REGION_OF,POS,STATE_CODES};
})(window);
