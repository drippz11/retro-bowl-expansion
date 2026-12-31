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
 function money(v){return '$'+Math.round(Number(v)||0).toLocaleString('en-US');}
 function shortMoney(v){const n=Number(v)||0;return n>=1000000?(n/1000000).toFixed(n%1000000?1:0)+'M':n>=1000?Math.round(n/1000)+'K':String(n);}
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
  let v2=null,v2view=null;try{v2=root.RBURecruitingV2||null;if(v2&&typeof v2.view==='function')v2view=v2.view();}catch(_){v2view=null;}
  return {m,r,pool:p,userUid,schools,me,hours,homeGames,portalOn,prefs:core()?.PREF_LABEL||PREF_FALLBACK,v2,v2view};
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
   const v2p=ctx.v2view?.prospects?.[String(p.id)]||null;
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
    offerStatus:v2p?.offerStatus||'NONE',offer:v2p?.offer||null,nilAmount:v2p?.nilAmount||0,nil:v2p?.nil||null,
    scoutInfo:v2p?.scout||null,scoutAccuracy:v2p?.scout?Number(v2p.scout.accuracy)||0:null,
    pipeline:v2p?.pipeline||null,priority:v2p?.priority||null,stability:v2p?.stability??null,visitState:v2p?.visit||null,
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
  const v2v=ctx.v2view||null;
  return {year:Number(ctx.pool.year)||Number(ctx.m.gmlyear)||0,week:Number(ctx.pool.week)||Number(ctx.m.gmlweek)||0,stage:ctx.pool.stage||'season',stageLabel:stageLabel(ctx.pool.stage),team:{uid:ctx.userUid,name:ctx.me.name||'YOUR PROGRAM',short:ctx.me.tla||'YOU',prestige:Number(ctx.me.prestige)||0,open:scholarshipsLeft,conference:ctx.me.conference,scholarships:v2v?.scholarships||null},hours:ctx.hours,portalOn:ctx.portalOn,homeGames:ctx.homeGames,userRank,prospects:base,rankings,needs,visits,nil:v2v?.nil||null,era:v2v?.era||null,pipelines:v2v?.pipelines||[],signingDay:v2v?.signingDay||null,v2Events:v2v?.events||[],v2Connected:!!v2v,homeRegion:v2v?.homeRegion||null};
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
.rbu-recruiting-pixel .rc-bar button{padding:6px 6px;letter-spacing:.2px}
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
.rbu-recruiting-pixel .rc-actions{display:flex;gap:4px;flex-wrap:wrap;margin:5px 0}
.rbu-recruiting-pixel .rc-actions button{min-height:28px;padding:4px 6px;font-size:9px;box-shadow:inset -2px -2px 0 #0a1024,0 2px 0 #030611}
.rbu-recruiting-pixel .rc-danger{background:linear-gradient(#6e2e2e,#3e1a1a)!important;border-color:#ffb4a8!important}
.rbu-recruiting-pixel .rc-good{color:#b8ffbf!important}
.rbu-recruiting-pixel .rc-meter{height:8px;background:#182847;border:1px solid #526a97;margin:3px 0 6px}
.rbu-recruiting-pixel .rc-meter i{display:block;height:100%;background:#e8bd62}
.rbu-recruiting-pixel .rc-pipe{display:grid;grid-template-columns:1fr .45fr .5fr .55fr .65fr;gap:5px;align-items:center;padding:6px 7px;border:1px solid #42567f;background:#162443;font-size:10px}
.rbu-recruiting-pixel .rc-pipe.home{border-color:var(--gold);background:#27375f}
.rbu-recruiting-pixel .rc-pipe b{color:var(--gold);font-weight:normal}
@media(max-width:800px){.rbu-recruiting-pixel .rc-bar button{padding:4px 4px;font-size:8px}.rbu-recruiting-pixel .rc-shell{padding:5px;gap:5px}.rbu-recruiting-pixel .rc-body{flex-direction:column}.rbu-recruiting-pixel .rc-side{width:100%;max-height:38%;flex-shrink:0}.rbu-recruiting-pixel .rc-item,.rbu-recruiting-pixel .rc-headrow{grid-template-columns:28px 1.3fr .5fr .55fr .75fr}.rbu-recruiting-pixel .rc-item .hide-m,.rbu-recruiting-pixel .rc-headrow .hide-m{display:none}.rbu-recruiting-pixel button{font-size:9px;min-height:32px;padding:5px 7px}.rbu-recruiting-pixel .rc-meta{text-align:left}}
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
  function act(fn,okText){const args=Array.prototype.slice.call(arguments,2);const v2=root.RBURecruitingV2;if(!snap.v2Connected||!v2||typeof v2[fn]!=='function'){msg.textContent='RECRUITING 2.0 IS NOT ACTIVE';return;}let r;try{r=v2[fn].apply(v2,args);}catch(e){r={ok:false,reason:String(e&&e.message||e)};}msg.textContent=r&&r.ok?(typeof okText==='function'?okText(r):(okText||'SAVED')):(r&&r.reason||'ACTION FAILED');refresh();render();}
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
   if(snap.v2Connected&&snap.nil){meta.appendChild(h('div',snap.nil.allowed?('NIL BUDGET '+money(snap.nil.available)+' FREE / '+money(snap.nil.total)+'  •  '+snap.era.signingLabel):('NIL OFF IN '+snap.era.year+' ERA  •  '+snap.era.signingLabel)));}
   bar.replaceChildren();
   const tabs=[['BOARD','BOARD'],['NATIONAL','NATIONAL'],['STATES','STATES'],['POSITIONS','POSITIONS'],['RANKINGS','RANKINGS'],['NEEDS','NEEDS'],['VISITS','VISITS'],['PORTAL','PORTAL'],['PIPELINES','PIPELINES'],['NIL','NIL BUDGET'],['SIGNING','SIGNING DAY']];
   tabs.forEach(([id,label])=>{const b=h('button',label);b.type='button';b.setAttribute('aria-pressed',String(tab===id));b.onclick=()=>setTab(id);bar.appendChild(b);});
   const openBtn=h('button','OPEN RECRUITING ACTIONS','primary');openBtn.type='button';openBtn.onclick=()=>{const ok=openNative();if(!ok){msg.textContent='Native college recruiting opens from the active college Coach Mode.';}};bar.appendChild(openBtn);
  }
  function sideButton(row,label,fn,cls,disabled){
   const b=h('button',label,cls||'');b.type='button';if(disabled)b.disabled=true;else b.onclick=e=>{if(e&&e.preventDefault)e.preventDefault();fn();};row.appendChild(b);return b;
  }
  function renderSide(){
   side.replaceChildren();const p=snap.prospects.find(x=>x.id===selId);
   const v2On=!!snap.v2Connected;
   if(!p){
    const title=tab==='RANKINGS'?'CLASS SNAPSHOT':tab==='NEEDS'?'ROSTER NEEDS':tab==='VISITS'?'VISIT BOARD':tab==='STATES'?'RECRUITING MAP':tab==='PIPELINES'?'REGIONAL PIPELINES':tab==='NIL'?'NIL BUDGET':tab==='SIGNING'?'SIGNING DAY':'RECRUITING CENTRAL';
    side.appendChild(h('h2',title));
    const notes={BOARD:'Prospects on your board. Use the action buttons on a prospect to set board priority, offer a scholarship, book a visit, scout or make an NIL offer. OPEN RECRUITING ACTIONS also opens the native screen.',NATIONAL:'All high school prospects in the shared division pool. Rankings are game class ranks from the native pool, not real-world recruiting rankings.',STATES:'Select a region or state to filter prospects. Home-state and regional ties affect interest through native recruiting factors and Recruiting 2.0 pipelines.',POSITIONS:'Select a position to see roster need and matching prospects.',RANKINGS:'Team class rankings use committed and signed prospects in the shared pool.',NEEDS:'Needs come from RBC27Recruiting.needs and include graduating players, signed recruits and depth.',VISITS:'Official visits use the native weekly visit plan. Book a home game week, then the visit adds interest, reveals full potential and grows that region pipeline.',PORTAL:'Transfer prospects use the same player identities, pool, offers and NIL ledger as the native transfer portal. Portal rules follow the selected era.',PIPELINES:'Regional pipelines grow when you land commitments, complete official visits and sign players from a region. A higher tier adds weekly interest to board and offered prospects from that region. Your home region starts with a tier 2 pipeline.',NIL:'NIL budget is set by program prestige and recruiting resources. Active NIL offers reserve money, add weekly interest and improve commitment stability. Withdraw an offer to free the money. NIL is off before 2021.',SIGNING:'Signing Day writes the class to native rosters through RBC27Recruiting. The early signing period starts in 2017; older eras use the February period. Pipeline and class history carry into later seasons.'};
    side.appendChild(h('p',notes[tab]||''));
    if(tab==='BOARD')side.appendChild(h('p','No prospect selected.'));
    if(tab==='PORTAL'&&!snap.portalOn)side.appendChild(h('p','The transfer portal is off under the current era rules.'));
    if(!v2On&&(tab==='PIPELINES'||tab==='NIL'||tab==='SIGNING'))side.appendChild(h('p','Recruiting 2.0 is not loaded in this build.'));
    side.appendChild(h('div',null,'rc-note','Estimates show uncertainty. No commitment is guaranteed.'));
    return;
   }
   side.appendChild(h('h2',p.name));side.appendChild(h('p',p.pos+'  •  '+p.stars+' STARS  •  '+p.kind+'  •  '+p.state+' ('+p.region+')'));
   if(p.fromName)side.appendChild(h('p','Previous school: '+p.fromName));
   if(p.toName)side.appendChild(h('p','Committed to: '+p.toName+' ('+p.statusLabel+')'));
   side.appendChild(h('p','Game class ranks: National #'+p.natRank+'  •  Position #'+p.posRank+'  •  State #'+p.stateRank));
   side.appendChild(h('p','Your interest: '+p.interest+'%  •  '+p.chance.label));
   const si=p.scoutInfo;
   side.appendChild(h('p','Scouting: '+(si?si.label+' '+si.accuracy+'%':(p.scout>=2?'FULL REPORT':p.scout===1?'PARTIAL REPORT':'NOT SCOUTED'))));
   const bars=h('div',null,'rc-bars');['SPD','STR','SKL','STM'].forEach((l,i)=>bars.appendChild(h('span',l+' '+Number(p.bars[i]||0))));side.appendChild(bars);
   if(si&&si.potential){
    const labs=['SPD','STR','SKL','STM'];
    side.appendChild(h('p','Potential: '+si.potential.map((rg,i)=>labs[i]+' '+(rg[0]===rg[1]?rg[0]:rg[0]+'-'+rg[1])).join('  ')));
    if(si.trueStars)side.appendChild(h('p','Hidden star grade: '+si.trueStars+'★ verified (public '+p.stars+'★)','rc-good'));
    else if(si.starsRange)side.appendChild(h('p','Hidden star grade: ESTIMATE '+si.starsRange[0]+'–'+si.starsRange[1]+'★  •  '+si.accuracy+'% accurate'));
    if(si.accuracy>0&&si.accuracy<100&&si.grade!=null)side.appendChild(h('p','Estimated overall grade: '+si.grade+'  •  Accuracy '+si.accuracy+'%'));
    if(si.gem)side.appendChild(h('p','Scouted trait: '+si.gem.toUpperCase()));
   }else{
    if(p.pots)side.appendChild(h('p','Potential: '+p.pots.map((v,i)=>['SPD','STR','SKL','STM'][i]+' '+v).join('  ')));
    else side.appendChild(h('p','Potential hidden until scouted.'));
    if(p.gem)side.appendChild(h('p','Scouted trait: '+p.gem.toUpperCase()));
   }
   if(p.pipeline)side.appendChild(h('p','Pipeline: '+p.pipeline.region+' TIER '+p.pipeline.tier+(p.pipeline.isHome?' (HOME)':'')+'  •  +'+p.pipeline.weeklyBonus+' weekly interest  •  '+p.pipeline.points+' pts (next tier '+p.pipeline.nextAt+')'));
   if(v2On){
    side.appendChild(h('p','Scholarship: '+(p.offer?String(p.offer.status).toUpperCase():'NONE')+(p.priority?'  •  Board priority: '+p.priority:'')));
    if(snap.nil&&snap.nil.allowed)side.appendChild(h('p','NIL offer: '+(p.nil&&p.nil.amount?money(p.nil.amount)+' ('+String(p.nil.status).toUpperCase()+')':'NONE')+'  •  Budget free '+money(snap.nil.available)));
    else if(snap.nil)side.appendChild(h('p','NIL offers are off in '+snap.era.year+' era rules.'));
    if(p.stability!=null){side.appendChild(h('p','Commitment stability: '+p.stability+'%'));const m=h('div',null,'rc-meter');const i=h('i');i.style.width=clamp(p.stability,0,100)+'%';m.appendChild(i);side.appendChild(m);}
    if(p.visitState&&p.visitState.status==='booked')side.appendChild(h('p','Official visit: WEEK '+p.visitState.week+' (BOOKED)'));
    else if(p.visitState&&p.visitState.status==='completed')side.appendChild(h('p','Official visit: WEEK '+p.visitState.week+' (COMPLETED'+(p.visitState.gain?' +'+p.visitState.gain+' interest':'')+')'));
   }
   if(p.prefs.length)side.appendChild(h('p','Motivations: '+p.prefs.join('  •  ')));
   if(p.suitors.length){side.appendChild(h('p','Top schools: '+p.suitors.map(s=>s.short+' '+s.interest+'%').join('  •  ')));}
   if(v2On){
    const raw=p.raw||{};
    if(p.status>=2||snap.stage==='signed'){
     side.appendChild(h('div',null,'rc-note',snap.stage==='signed'&&p.status<2?'SIGNING DAY IS COMPLETE. RECRUITING ACTIONS ARE CLOSED UNTIL THE NEXT CLASS.':'SIGNED. Recruiting actions are closed for this prospect.'));
    }else{
     const actions=h('div',null,'rc-actions');side.appendChild(actions);
     if(p.board)sideButton(actions,'REMOVE FROM BOARD',()=>act('setBoard','REMOVED FROM BOARD',p.id,false));
     else sideButton(actions,'ADD TO BOARD',()=>act('setBoard','ADDED TO BOARD',p.id,true,p.priority||'NORMAL'));
     if(p.board){[['HIGH','HIGH'],['NORMAL','NORMAL'],['LOW','LOW']].forEach(([v,l])=>sideButton(actions,'PRIORITY '+l,()=>act('setPriority','PRIORITY SET',p.id,v),p.priority===v?'primary':''));}
     const own=Number(raw.from)===Number(snap.team.uid);
     const hasOffer=p.offerStatus==='PENDING'||p.offerStatus==='ACCEPTED';
     const left=snap.team.scholarships?Number(snap.team.scholarships.left):Number(snap.team.open);
     if(!own){
      if(hasOffer)sideButton(actions,'REVOKE OFFER',()=>act('revokeOffer','OFFER REVOKED',p.id),'rc-danger');
      else sideButton(actions,'OFFER SCHOLARSHIP',()=>act('offerScholarship','SCHOLARSHIP OFFERED',p.id),'primary',left<=0&&p.status===0);
     }
     if(p.status===0&&p.offerStatus==='PENDING')sideButton(actions,'CLOSE COMMITMENT',()=>act('commitProspect','COMMITMENT CHECKED',p.id));
     if(p.status===1&&p.isUser)sideButton(actions,'RELEASE COMMITMENT',()=>act('decommitProspect','COMMITMENT RELEASED',p.id,'COACH RELEASE'),'rc-danger');
     if(!own&&snap.nil&&snap.nil.allowed){
      const cur=Number(p.nilAmount)||0;
      [50000,150000,300000].forEach(inc=>sideButton(actions,'NIL +$'+shortMoney(inc),()=>act('nilOffer','NIL OFFER UPDATED',p.id,cur+inc)));
      if(cur>0)sideButton(actions,'CLEAR NIL',()=>act('withdrawNil','NIL OFFER WITHDRAWN',p.id),'rc-danger');
     }
     if(!own){
      if(si&&si.level>=3)sideButton(actions,'SCOUTED 100%',()=>{},'',true);
      else sideButton(actions,'SCOUT (5H)',()=>act('scoutProspect','SCOUTING REPORT UPDATED',p.id));
     }
     if(!own&&p.kind!=='TRANSFER'){
      if(p.visitState&&p.visitState.status==='booked')sideButton(actions,'CANCEL VISIT WK '+p.visitState.week,()=>act('cancelVisit','VISIT CANCELLED',p.id),'rc-danger');
      else if(!(Number(raw.visit)>0)){
       const homes=(snap.homeGames||[]).filter(g=>Number(g.week)>=Number(snap.week)&&Number(g.week)>=5).slice(0,3);
       homes.forEach(g=>sideButton(actions,'OFFICIAL VISIT WK '+g.week+' VS '+g.opp,()=>act('bookVisit','OFFICIAL VISIT BOOKED',p.id,g.week)));
       if(!homes.length)side.appendChild(h('p','No remaining home games for an official visit.'));
      }else side.appendChild(h('p','Official visit already completed (WEEK '+raw.visit+').'));
     }
    }
   }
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
   if(tab==='PIPELINES'){
    main.appendChild(h('h2','REGIONAL PIPELINES'));
    if(!snap.v2Connected){main.appendChild(h('div',null,'rc-note','Recruiting 2.0 is not loaded in this build.'));renderSide();return;}
    main.appendChild(h('div',null,'rc-info','Home region: '+snap.homeRegion+' (starts at tier 2). Pipeline points grow from commitments (+6, +10 for 4-5★), official visits (+3) and signings (+4, +8 for 4-5★).'));
    const head=h('div',null,'rc-pipe');['REGION','TIER','POINTS','NEXT TIER','WEEKLY BONUS'].forEach(t=>head.appendChild(h('b',t)));main.appendChild(head);
    const wrap=h('div',null,'rc-list');
    (snap.pipelines||[]).forEach(pl=>{const row=h('div',null,'rc-pipe'+(pl.region===snap.homeRegion?' home':''));const vals=[pl.region+(pl.region===snap.homeRegion?' (HOME)':''),'TIER '+pl.tier,String(pl.points),pl.nextAt>pl.points?(pl.nextAt+' ('+(pl.nextAt-pl.points)+' TO GO)'):'MAX','+'+pl.weeklyBonus+' INTEREST'];vals.forEach((v,i)=>row.appendChild(i===0?h('b',v):h('span',v)));wrap.appendChild(row);});
    main.appendChild(wrap);
    if(snap.era&&snap.era.restrictions&&snap.era.restrictions.length)main.appendChild(h('div',null,'rc-note','ERA RESTRICTIONS: '+snap.era.restrictions.join('  •  ')+'.'));
    renderSide();return;
   }
   if(tab==='NIL'){
    main.appendChild(h('h2','NIL BUDGET AND OFFERS'));
    if(!snap.v2Connected){main.appendChild(h('div',null,'rc-note','Recruiting 2.0 is not loaded in this build.'));renderSide();return;}
    const nil=snap.nil||{};
    if(!nil.allowed){main.appendChild(h('div',null,'rc-note','NIL OFFERS ARE OFF BEFORE 2021. Switch to 2021 or later in era rules to use NIL budgets.'));if(snap.era&&snap.era.restrictions&&snap.era.restrictions.length)main.appendChild(h('div',null,'rc-info','ERA RESTRICTIONS: '+snap.era.restrictions.join('  •  ')+'.'));renderSide();return;}
    main.appendChild(h('div',null,'rc-info','Total budget: '+money(nil.total)+'  •  Reserved or signed: '+money(nil.used)+'  •  Free: '+money(nil.available)));
    const bar=h('div',null,'rc-meter');const fill=h('i');fill.style.width=(nil.total?clamp(nil.used/nil.total*100,0,100):0)+'%';bar.appendChild(fill);main.appendChild(bar);
    const table=h('table',null,'rc-table');const tr=h('tr');['PROSPECT','POSITION','STATUS','AMOUNT','ACTIONS'].forEach(t=>tr.appendChild(h('th',t)));table.appendChild(tr);
    const entries=nil.ledger||[];
    if(!entries.length){const er=h('tr');const td=h('td','No NIL offers yet. Select a prospect and use the NIL offer buttons to reserve budget.');td.colSpan=5;er.appendChild(td);table.appendChild(er);}
    entries.forEach(e=>{const er=h('tr');[e.name||('PROSPECT '+e.id),e.pos||'-',String(e.status||'').toUpperCase(),money(e.amount)].forEach(v=>er.appendChild(h('td',v)));const td=h('td');if(e.status==='active'){const b=h('button','WITHDRAW');b.type='button';b.onclick=()=>act('withdrawNil','NIL OFFER WITHDRAWN',Number(e.id));td.appendChild(b);}else td.textContent='-';er.appendChild(td);table.appendChild(er);});
    main.appendChild(table);
    if(snap.era&&snap.era.restrictions&&snap.era.restrictions.length)main.appendChild(h('div',null,'rc-note','ERA RESTRICTIONS: '+snap.era.restrictions.join('  •  ')+'.'));
    renderSide();return;
   }
   if(tab==='SIGNING'){
    main.appendChild(h('h2','SIGNING DAY'));
    if(!snap.v2Connected){main.appendChild(h('div',null,'rc-note','Recruiting 2.0 is not loaded in this build.'));renderSide();return;}
    const sum=snap.signingDay||{};
    main.appendChild(h('div',null,'rc-info','PERIOD: '+sum.period+'  •  ERA '+snap.era.year+'  •  OFFICIAL VISIT LIMIT '+snap.era.officialVisitLimit));
    if(snap.era.restrictions&&snap.era.restrictions.length)main.appendChild(h('div',null,'rc-note','ERA RESTRICTIONS: '+snap.era.restrictions.join('  •  ')+'.'));
    main.appendChild(h('div',null,'rc-info','In this class: '+sum.commits+' committed or signed  •  Verbal commitments: '+sum.unsigned+'  •  Signed: '+sum.signed+'  •  Open spots: '+sum.availableSpots));
    const row=h('div',null,'rc-row');
    const run=h('button','RUN '+String(sum.label||'SIGNING DAY'),'primary');run.type='button';run.disabled=!sum.canRun;run.onclick=()=>act('runSigningDay',r=>{const latest=r.summary&&r.summary.latest;return latest?('SIGNING DAY COMPLETE: '+latest.classSize+' SIGNED, CLASS RANK #'+latest.rank+', SCORE '+latest.score):'SIGNING DAY COMPLETE';});row.appendChild(run);
    const nativeBtn=h('button','OPEN NATIVE SIGNING DAY');nativeBtn.type='button';nativeBtn.onclick=()=>openNative();row.appendChild(nativeBtn);
    main.appendChild(row);
    if(sum.requiresNativeOffers)main.appendChild(h('div',null,'rc-note','OFFER DAY: make your offer choices in the native signing screen. Signing Day runs there after Offer Day.'));
    else if(!sum.canRun)main.appendChild(h('div',null,'rc-note',snap.stage==='season'?'Signing Day opens in the offseason after the regular season. Finish the native portal and offer rounds first.':snap.stage==='signed'?'Signing Day has already run for this class.':'Finish the transfer portal and offer rounds in the native recruiting screen, or run Signing Day when the final round is complete.'));
    const mine=all.filter(p=>p.isUser&&p.status>=1);
    main.appendChild(h('h3','CURRENT CLASS'));
    const ct=h('table',null,'rc-table');const ctr=h('tr');['PROSPECT','POS','STARS','STATUS','NIL','PIPELINE'].forEach(t=>ctr.appendChild(h('th',t)));ct.appendChild(ctr);
    if(!mine.length){const er=h('tr');const td=h('td','No commitments in this class yet.');td.colSpan=6;er.appendChild(td);ct.appendChild(er);}
    mine.forEach(p=>{const tr=h('tr');[p.name,p.pos,p.stars+'★',p.statusLabel,p.nilAmount?money(p.nilAmount):'-',(p.pipeline?p.pipeline.region:p.region)].forEach(v=>tr.appendChild(h('td',String(v))));ct.appendChild(tr);});
    main.appendChild(ct);
    if(sum.latest){const lt=sum.latest;main.appendChild(h('h3','LATEST SIGNED CLASS'));
     main.appendChild(h('div',null,'rc-info','Year '+lt.calendarYear+'  •  Class rank #'+lt.rank+'  •  Score '+lt.score+'  •  '+lt.classSize+' signees  •  '+lt.blueChips+' blue chips  •  '+lt.transfers+' transfers'));
     const st=h('table',null,'rc-table');const str=h('tr');['SIGNEE','POS','STARS','TYPE','NIL','PIPELINE'].forEach(t=>str.appendChild(h('th',t)));st.appendChild(str);
     (lt.signees||[]).forEach(sg=>{const tr=h('tr');[sg.name,sg.pos,String(sg.stars)+'★',sg.kind,sg.nil?money(sg.nil):'-',sg.pipeline].forEach(v=>tr.appendChild(h('td',String(v))));st.appendChild(tr);});
     main.appendChild(st);
    }
    if((sum.history||[]).length){main.appendChild(h('h3','CLASS HISTORY'));const ht=h('table',null,'rc-table');const htr=h('tr');['YEAR','RANK','SCORE','CLASS','4-5★','TRANSFERS'].forEach(t=>htr.appendChild(h('th',t)));ht.appendChild(htr);
     sum.history.slice().reverse().forEach(hc=>{const tr=h('tr');[hc.calendarYear,'#'+hc.rank,hc.score,hc.classSize,hc.blueChips,hc.transfers].forEach(v=>tr.appendChild(h('td',String(v))));ht.appendChild(tr);});main.appendChild(ht);
    }
    if((snap.v2Events||[]).length){main.appendChild(h('h3','RECENT RECRUITING EVENTS'));const ew=h('div',null,'rc-list');snap.v2Events.forEach(e=>ew.appendChild(h('div',null,'rc-info',String(e.label||e.t)+'  •  '+(e.name||'')+'  •  Y'+e.year+' WK '+e.week)));main.appendChild(ew);}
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
