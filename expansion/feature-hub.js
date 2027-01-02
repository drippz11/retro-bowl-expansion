/* Original in-game discovery and first-save setup for Expansion.
 * Routes into existing mode controllers; never invents a playable historical snap.
 */
(function(root){
 'use strict';
 if(root.RBEFeatureHub)return;
 const doc=root.document, rules=()=>root.RBUDynastyRules, moments=()=>root.RBUHistoricalMoments;
 let panel=null,preview=null,previewBar=null,setupShown=false;
 const node=(tag,text,cls)=>{const e=doc.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
 const add=(parent,tag,text,cls)=>{const e=node(tag,text,cls);parent.appendChild(e);return e;};
 const btn=(parent,label,fn,primary=false)=>{const e=add(parent,'button',label,primary?'fh-primary':'');e.type='button';e.onclick=fn;return e;};
 function css(){
  if(doc.getElementById('rbe-feature-hub-css'))return;
  const st=node('style');st.id='rbe-feature-hub-css';st.textContent=`
.team-picker{display:grid;gap:12px;min-width:0}
.team-tools,.team-tray{display:flex;flex-wrap:wrap;gap:7px;align-items:center}
.rbe-feature-hub .team-tools input{flex:1 1 140px;min-width:0;width:auto}
.team-tools strong{color:#ffda73}
.team-tray{color:#b7d1ed;font:14px system-ui}
.rbe-feature-hub .team-tray button{font:bold 13px system-ui;min-height:34px;background:#164774;border:1px solid #6fb5ea;border-radius:5px}
.club-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(168px,100%),1fr));gap:8px;max-height:42vh;overflow:auto;touch-action:pan-y;padding:3px}
.rbe-feature-hub .club-grid button{display:flex;gap:10px;align-items:center;min-height:62px;padding:8px;text-align:left;font:700 14px/1.25 system-ui;background:#102541;border:1px solid #476289;border-radius:6px;box-shadow:none;overflow-wrap:anywhere}
.club-grid button b,.club-grid button img{width:36px;flex:none;object-fit:contain;text-align:center}
.club-grid button b{background:#274a78;color:white;padding:8px 0;border-radius:4px}
.rbe-feature-hub .club-grid button[aria-pressed=true]{background:#ffdc74;color:#11243f}
.club-grid button[aria-pressed=true]::after{content:'✓';margin-left:auto}
.team-picker summary{cursor:pointer;font:14px system-ui;color:#c5d8f3}
dialog.rbe-feature-hub{position:fixed;inset:0;margin:0;width:100%;height:100%;max-width:none;max-height:none;padding:0;background:radial-gradient(ellipse at 12% 5%,#4b3868,transparent 50%),linear-gradient(140deg,#142740,#14172f);color:#f4f1e5;border:0;overflow:auto;font:15px system-ui,sans-serif;text-align:left}
.rbe-feature-hub [hidden]{display:none!important}.rbe-feature-hub *{box-sizing:border-box}.rbe-feature-hub h1,.rbe-feature-hub h2,.rbe-feature-hub button,.rbe-feature-hub .fh-kicker,.rbe-feature-hub .fh-tag{font-family:RBUBoot,monospace}
.rbe-feature-hub .fh-shell{max-width:1100px;margin:auto;padding:clamp(15px,3vw,40px);min-height:100%;display:flex;flex-direction:column;gap:18px}
.rbe-feature-hub header{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;border-bottom:2px solid #a9b6ca;padding-bottom:16px}
.rbe-feature-hub h1{font-size:clamp(18px,3vw,32px);margin:8px 0 0;color:#fff}
.rbe-feature-hub h2{font-size:clamp(13px,1.6vw,17px);font-weight:normal;margin:0 0 8px;line-height:1.5;color:#fff}
.rbe-feature-hub p{margin:7px 0;color:#cfd8e6;line-height:1.5}
.rbe-feature-hub .fh-kicker{color:#f1cb78;font-size:11px;letter-spacing:1px}
.rbe-feature-hub .fh-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,245px),1fr));gap:12px}
.rbe-feature-hub .fh-card{display:flex;flex-direction:column;align-items:stretch;gap:6px;padding:16px;background:#1a2941;border:1px solid #8393ac;box-shadow:3px 3px 0 #0c1426;min-width:0}
.rbe-feature-hub :is(input,textarea,summary){font:inherit;color:#fff;background:#101c30;border:1px solid #637a98;padding:10px;max-width:100%;min-width:0;box-sizing:border-box}
.rbe-feature-hub summary{cursor:pointer;line-height:1.5}
.rbe-feature-hub details[open]{display:grid;gap:8px}
.rbe-feature-hub .fh-card button{margin-top:auto}
.rbe-feature-hub .fh-tag{color:#f1cb78;font-size:10px;line-height:1.4;text-transform:uppercase}
.rbe-feature-hub button{background:#253b5b;border:2px solid #c7d1e0;box-shadow:inset 2px 2px #5a708b,0 3px #0b1424;color:#fff;padding:12px 14px;min-height:42px;cursor:pointer;font-size:11px;line-height:1.45;white-space:normal;text-align:center}
.rbe-feature-hub button:hover,.rbe-feature-hub button:focus-visible{outline:2px solid #f4d28d;outline-offset:2px}
.rbe-feature-hub button.fh-primary,.rbe-feature-hub button[aria-pressed=true]{background:#f0cc82;border-color:#fff3cc;color:#142033;box-shadow:inset 2px 2px #fff3c4,0 3px #0b1424}
.rbe-feature-hub button:disabled{opacity:.45;cursor:not-allowed}
.rbe-feature-hub .fh-row{display:flex;align-items:center;flex-wrap:wrap;gap:9px}
.rbe-feature-hub .fh-stat{font:clamp(14px,2vw,19px) RBUBoot,monospace;color:#f4d28d;line-height:1.5}
.rbe-feature-hub label{display:grid;gap:6px;font-weight:600;color:#dce5f3}
.rbe-feature-hub select,.rbe-feature-hub textarea,.rbe-feature-hub input{width:100%;max-width:100%;padding:10px;background:#0d1b2d;color:#fff;border:1px solid #a9b6ca;font:inherit;min-height:40px;border-radius:0}
.rbe-feature-hub .fh-footer{margin-top:auto;padding-top:14px;border-top:1px solid #687c9b}
#rbe-moment-preview{position:fixed;z-index:35;left:50%;top:3px;transform:translateX(-50%);max-width:90%;background:#132842;color:white;border:2px solid #f1cb78;font:11px RBUBoot,monospace;padding:6px 10px;text-align:center;line-height:1.4;display:flex;align-items:center;gap:8px}
#rbe-moment-preview button{background:#253b5b;color:#fff;border:1px solid #ccc;padding:5px;cursor:pointer}
#rbm button[id^="rbe-tab-"] b{font:inherit!important;white-space:normal;letter-spacing:.04em}
.rbe-feature-hub .fh-nav button{font-family:RBUBoot,monospace;background:#392951;border:3px solid #f5f2ef;border-radius:4px;box-shadow:-3px 4px #595761;color:white}
.rbe-feature-hub .fh-nav{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}
.rbe-feature-hub .fh-nav button{padding:9px 3px;font-size:clamp(9px,1vw,13px);min-height:42px}
.rbe-feature-hub .fh-nav button[aria-pressed=true]{background:#f1cc75;color:#10213b}
.rbe-feature-hub .fh-category{grid-template-columns:repeat(3,minmax(0,1fr))}
.rbe-feature-hub .fh-category .fh-card{min-width:0;overflow-wrap:anywhere}
@media(max-width:850px){.rbe-feature-hub .fh-nav{grid-template-columns:repeat(3,1fr)}.rbe-feature-hub .fh-category{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:480px){.rbe-feature-hub .fh-category{grid-template-columns:1fr}}
@media(max-width:600px){.rbe-feature-hub .fh-shell{gap:12px}.rbe-feature-hub .fh-card{padding:12px}.rbe-feature-hub h1{font-size:19px}}
`;doc.head.appendChild(st);
 }
 function close(){if(!panel)return;const old=panel;panel=null;try{if(old.open)old.close();}catch(_){}old.remove?.();}
 function screen(title,kicker,mandatory=false){
  if(panel||!doc?.body)return null;css();
  const d=panel=node('dialog',null,'rbe-feature-hub');d.setAttribute('aria-label',title);
  const shell=add(d,'div',null,'fh-shell'),head=add(shell,'header'),label=add(head,'div');
  add(label,'div',kicker,'fh-kicker');add(label,'h1',title);
  if(!mandatory)btn(head,'BACK',close);
  d.addEventListener('cancel',e=>{e.preventDefault();if(!mandatory)close();});
  d.addEventListener('close',()=>{if(panel===d)close();});
  for(const event of ['keydown','keyup','keypress','pointerdown','pointerup','mousedown','mouseup','touchstart','touchmove','touchend','touchcancel'])d.addEventListener(event,e=>e.stopPropagation());
  doc.body.appendChild(d);try{d.showModal();}catch(_){close();return null;}
  return shell;
 }
 function card(parent,title,desc,tag){const c=add(parent,'article',null,'fh-card');if(tag)add(c,'div',tag,'fh-tag');add(c,'h2',title);if(desc)add(c,'p',desc);return c;}
 function native(row){const menu=doc.getElementById('rbm');const target=menu?.querySelector('[data-row="'+row+'"]');if(!target)return false;close();target.click();return true;}
 let lowEffects=false,attempt=null;
 try{lowEffects=root.localStorage.getItem('rbe-light')==='1';}catch{}
 function performanceMenu(){
  const s=screen('PERFORMANCE','DISPLAY');
  const b=btn(s,'',()=>{
   lowEffects=!lowEffects;paint();
   try{root.localStorage.setItem('rbe-light',lowEffects?'1':'0');}catch{add(s,'p','Session only');}
  },true);
  function paint(){b.textContent='LOW EFFECTS • '+(lowEffects?'ON':'OFF');}
  paint();add(s,'p','Replace animated broadcast results and full-screen flashes with brief text. Game speed and controls stay the same.');
 }
 const resumeKey='rbe-moment-return';
 let resume=null;
 try{
  const item=JSON.parse(root.sessionStorage?.getItem(resumeKey)||'null');
  root.sessionStorage?.removeItem(resumeKey);
  if(item&&Date.now()-item.time<90000)resume=item;
 }catch{}
 function resumePicker(){
  if(!resume||panel||!doc.getElementById('rbm')?.getClientRects?.().length||root.RBC27Home?.state?.ready===false)return;
  const id=resume.id;resume=null;
  const sc=id&&moments()?.getCatalogScenario?.(id);
  if(sc&&prepareMoment(sc)){
   if(native(3))return;
   cancelPreview();
  }
  history();
 }
 function momentDifficultyKey(){try{return Number(root.RBC27Difficulty?.setting?.())===5?'PROFESSIONAL':'CLASSIC';}catch(_){return 'CLASSIC';}}
function setMomentDifficulty(value){const d=root.RBC27Difficulty,n=Number(value);if(!d||typeof d.set!=='function'||![1,2,3,4,5].includes(n))return false;try{return d.set(n)!==false;}catch(_){return false;}}
function momentDifficultyOptions(selected){return [[1,'FRESHMAN'],[2,'VARSITY'],[3,'ALL-AMERICAN'],[4,'HEISMAN'],[5,'PROFESSIONAL']].map(([n,label])=>`<option value="${n}" ${Number(selected)===n?'selected':''}>${label}</option>`).join('');}
function recoverMoment(sc,decided,won,score){
  const s=screen(decided?(won?'MOMENT COMPLETE':'YOU FAILED'):'MOMENT ENDED','HISTORIC MOMENTS',true);
  if(!s)return;
  if(decided)moments()?.recordResult?.(sc.id,momentDifficultyKey(),won,{score:{away:score[0],home:score[1]}});
  add(s,'h2',sc.title);add(s,'p',score.join(' – '));
  function returnTo(id){
   try{root.sessionStorage?.setItem(resumeKey,JSON.stringify({id,time:Date.now()}));}catch{}
   root.location.reload();
  }
  btn(s,'TRY AGAIN',()=>returnTo(sc.id),true);
  btn(s,'TRY A NEW MOMENT',()=>returnTo(null));
  btn(s,'MAIN MENU',()=>root.location.reload());
 }
 function trackMoment(c,sc){
  if(root.RBEPracticeMode?.active?.()){attempt=null;return;}
  attempt={c,sc,started:false,td:false,lost:false};}
 function checkAttempt(){
  if(!attempt)return;
  const a=attempt,{c,sc}=a,side=sc.offense||0;
  if(c.rbExpansionHistoricMomentId!==sc.id&&!a.seen){attempt=null;return;}
  if(root.RBC27?.online?.()){attempt=null;return;}
  if(Array.isArray(c.gmlteam_score))a.score=c.gmlteam_score.slice();
  const score=a.score;if(!score)return;
  const drive=sc.type==='what-if';
  if(!a.lost&&score[side]>=(side?sc.score.home:sc.score.away)+6)a.td=true;
  if(c.gmlpossession===1-side)a.lost=true;
  if(c.gmlquarter>=4&&c.gmlminutes===0&&c.gmlseconds===0&&!c.gmlrunning_play)a.expired=true;
  const menu=doc.getElementById('rbm');
  if(!menu?.getClientRects?.().length){
   a.started=true;
   const current=root.RBC27?.controller?.();
   if(current===c)a.seen=true;
   if(current&&current!==c&&a.seen){attempt=null;return;}
   if(!a.seen||current||panel||doc.hidden){a.absentSince=null;return;}
   // A completed exhibition can lose its controller before the home menu remounts.
   if(!a.absentSince)a.absentSince=Date.now();
   if(Date.now()-a.absentSince<6000)return;
   attempt=null;
   const decided=drive?(a.td||a.lost||a.expired):a.expired;
   recoverMoment(sc,decided,drive?a.td:score[side]>score[1-side],score);
   return;
  }
  if(!a.started||panel)return;
  attempt=null;
  // A menu exit before the decision is an abandoned attempt.
  const expired=c.gmlquarter>=4&&c.gmlminutes===0&&c.gmlseconds===0;
  if(drive?!a.lost&&!a.td&&!expired:!expired)return;
  const won=drive?a.td:score[side]>score[1-side];
  const s=screen(won?'MOMENT COMPLETE':'YOU FAILED','HISTORIC MOMENTS');
  if(!s)return;
  moments()?.recordResult?.(sc.id,momentDifficultyKey(),won,{score:{away:score[0],home:score[1]}});
  add(s,'h2',sc.title);add(s,'p',drive?(won?'Touchdown!':'The drive ended without a touchdown.'):score.join(' – '));
  btn(s,'TRY AGAIN',()=>{if(prepareMoment(sc)&&!native(3))cancelPreview();},true);
  btn(s,'TRY A NEW MOMENT',()=>{close();history();});
 }
 function leagueRoom(){
  const s=screen('CUSTOM LEAGUES','LOCAL • SEASON SIMULATOR'),api=root.RBULeagueCreator;
  if(!api){add(s,'p','League tools unavailable.');return;}
  const note=add(s,'p','Pick 2–16 teams. Enter your Exhibition scores or simulate games, then play out the title bracket. Results save locally.');
  const form=add(s,'div',null,'fh-row'),level=add(form,'select');
  const choices={
   'High school':'Therrell (GA)|Mays (GA)|Carver Atlanta (GA)|Westlake (GA)|Grayson (GA)|Buford (GA)|Milton (GA)|Collins Hill (GA)|North Atlanta (GA)|Douglas County (GA)|Marietta (GA)|Valdosta (GA)|Mater Dei (CA)|St. John Bosco (CA)|IMG Academy (FL)|Duncanville (TX)'.split('|'),
   College:'Georgia|Georgia Tech|Alabama|Auburn|Florida|Tennessee|Texas|Oklahoma|LSU|Ohio State|Michigan|Oregon|Penn State|Notre Dame|Miami|Clemson|USC|Colorado|Florida State|Tennessee Tech|Stephen F. Austin'.split('|'),
   NFL:'Arizona Cardinals|Atlanta Falcons|Baltimore Ravens|Buffalo Bills|Carolina Panthers|Chicago Bears|Cincinnati Bengals|Cleveland Browns|Dallas Cowboys|Denver Broncos|Detroit Lions|Green Bay Packers|Houston Texans|Indianapolis Colts|Jacksonville Jaguars|Kansas City Chiefs|Las Vegas Raiders|Los Angeles Chargers|Los Angeles Rams|Miami Dolphins|Minnesota Vikings|New England Patriots|New Orleans Saints|New York Giants|New York Jets|Philadelphia Eagles|Pittsburgh Steelers|San Francisco 49ers|Seattle Seahawks|Tampa Bay Buccaneers|Tennessee Titans|Washington Commanders'.split('|'),
   'Community college':'Butler Community College|Hutchinson Community College|Garden City Community College|Dodge City Community College|Iowa Western|East Mississippi|Mississippi Gulf Coast|Coffeyville|Kilgore|Tyler Junior College|Snow College|Blinn College'.split('|')
  };
  const years=root.RBUCFBCenturyIndex?.seasons||{};
  const latest=Object.keys(years).sort().pop();
  for(const group of Object.values(years[latest]?.conferences||{}))if(Array.isArray(group))choices.College.push(...group);
  const marks=new Map();
  for(const key of ['CFL','UFL']){
   const names=[];
   for(let i=0;i<9;i++){
    const team=root['RBC27'+key]?.club?.(i);if(!team)continue;
    const name=team.name+' '+team.mascot;
    names.push(name);marks.set(name,team);
   }
   if(names.length)choices[key]=names;
  }
  level.setAttribute('aria-label','League level');
  for(const name of Object.keys(choices))add(level,'option',name);
  level.value='High school';
  const title=add(form,'input');title.placeholder='League name';title.maxLength=48;title.setAttribute('aria-label','League name');
  const pick=add(s,'div',null,'team-picker'),tools=add(pick,'div',null,'team-tools');
  const search=add(tools,'input');search.type='search';search.placeholder='Find a team';search.setAttribute('aria-label','Find a team');
  const count=add(tools,'strong');count.setAttribute('aria-live','polite');
  const selected=new Map(),keyOf=name=>name.trim().toLowerCase();
  btn(tools,'CLEAR',()=>{selected.clear();names.value='';refresh();});
  const tray=add(pick,'div',null,'team-tray'),grid=add(pick,'div',null,'club-grid');
  const custom=add(pick,'div',null,'team-tools'),extra=add(custom,'input');
  extra.placeholder='Add a team by name';extra.maxLength=60;extra.setAttribute('aria-label',extra.placeholder);
  const msg=add(pick,'div',null,'fh-tag');msg.setAttribute('role','status');
  function toggle(name){
   const key=keyOf(name);
   if(selected.has(key))selected.delete(key);
   else if(selected.size>=16){msg.textContent='16 teams selected. Remove one to add another.';return;}
   else selected.set(key,name);
   refresh();
  }
  function refresh(){
   msg.textContent='';
   count.textContent=selected.size+' / 16';if(names.oninput)names.oninput();
   tray.replaceChildren();
   if(!selected.size)add(tray,'span','Choose at least two teams.');
   for(const name of selected.values())btn(tray,name+' ×',()=>toggle(name)).setAttribute('aria-label','Remove '+name);
   for(const b of grid.children)b.setAttribute('aria-pressed',String(selected.has(b.teamKey)));
  }
  function browse(){
   grid.replaceChildren();
   const filter=keyOf(search.value),seen=new Set();
   for(const name of choices[level.value]){
    if(typeof name!=='string'||!name.trim()||name.length>60)continue;
    const key=keyOf(name);if(!key.includes(filter)||seen.has(key))continue;
    seen.add(key);
    const b=btn(grid,'',()=>toggle(name));b.teamKey=key;
    const club=marks.get(name),url=club&&root.RBC27Logos?.url?.(club);
    if(url){const img=add(b,'img');img.alt='';img.src=url;}
    else add(b,'b',name.replace(/\(.*\)/g,'').trim().split(/\s+/).map(w=>w[0]).join('').slice(0,3).toUpperCase());
    add(b,'span',name);
   }
   if(!seen.size)add(grid,'span','No matches. Add your team below.');
   grid.scrollTop=0;refresh();
  }
  function addCustom(){
   const name=extra.value.trim();
   if(!name||selected.has(keyOf(name))){msg.textContent=name?'Team already selected.':'Enter a team name.';return;}
   toggle(name);if(selected.has(keyOf(name)))extra.value='';
  }
  btn(custom,'+ ADD TEAM',addCustom);
  extra.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();addCustom();}};
  search.oninput=browse;
  level.onchange=()=>{search.value='';browse();};
  const bulk=add(pick,'details');add(bulk,'summary','Paste a team list');
  const names=add(bulk,'textarea');names.placeholder='One team per line';names.rows=3;names.style.width='100%';
  names.oninput=()=>{
   const rows=(names.value||'').split(/\n/).map(x=>x.trim()).filter(Boolean);
   count.textContent=new Set([...selected.keys(),...rows.map(keyOf)]).size+' / 16';
  };
  browse();
  btn(s,'CREATE LEAGUE',()=>{
   const clubs=[...new Map([...selected,...names.value.split(/\n/).map(x=>x.trim()).filter(Boolean).map(n=>[keyOf(n),n])]).values()];
   if(!title.value.trim()||clubs.length<2||clubs.length>16||clubs.some(n=>n.length>60)){msg.textContent='Enter a league name and 2–16 different team names (60 characters each).';return;}
   const r=api.add({id:'local-'+Date.now(),name:title.value,level:level.value,teams:clubs.length,clubs:clubs.map(name=>({name,logos:{}})),games:[]});
   if(!r.ok){note.textContent=r.error;return;}
   names.value=title.value=search.value=extra.value='';selected.clear();browse();note.textContent='League created. Scroll down to simulate your schedule.';render();
  },true);
  const list=add(s,'div',null,'fh-grid');
  function render(){
   list.replaceChildren();
   for(const l of api.list().filter(x=>Array.isArray(x.clubs)).reverse()){
    const c=card(list,l.name,'Tap a team to upload art. Match the Exhibition team name to show its logo in the season picker.',l.level);
    const year=add(c,'input');year.type='number';year.min=1900;year.max=2100;year.value=2026;year.setAttribute('aria-label','Logo season');
    const status=add(c,'p',''),table=add(c,'div');
    function save(){
     if(!api.updateLeague(l)){status.textContent='Unable to save. Check device storage.';return false;}
     standings();return true;
    }
    function upload(parent,label,assign){
     const wrap=add(parent,'label',label),file=add(wrap,'input');file.type='file';file.accept='image/png,image/jpeg,image/webp';file.style.maxWidth='100%';
     file.onchange=async()=>{
      const f=file.files[0];if(!f)return;
      if(f.size>4000000||!/^image\/(png|jpeg|webp)$/.test(f.type)){status.textContent='Choose a PNG, JPEG or WebP under 4 MB.';return;}
      const url=URL.createObjectURL(f);
      try{
       const img=new Image();img.src=url;await img.decode();
       const cv=node('canvas'),scale=Math.min(1,320/img.width,160/img.height);
       cv.width=Math.max(1,img.width*scale);cv.height=Math.max(1,img.height*scale);
       cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
       const undo=assign(cv.toDataURL());if(!save())undo();
      }catch{status.textContent='Image could not be saved.';}finally{URL.revokeObjectURL(url);}
     };
    }
    const schedule=l.clubs.flatMap((_,i)=>l.clubs.slice(i+1).map((_,j)=>[i,i+j+1]));
    function standings(){
     table.replaceChildren();
     const wins=l.clubs.map(()=>0),losses=wins.slice(),diff=wins.slice();
     const n=schedule.length,post=l.games.slice(n);
     for(const [k,g] of l.games.slice(0,n).entries()){
      const [i,j]=schedule[k];
      wins[g.winner]++;losses[g.winner===i?j:i]++;
      const margin=Number(g.awayScore)-Number(g.homeScore);
      if(Number.isFinite(margin)){diff[i]+=margin;diff[j]-=margin;}
     }
     const order=wins.map((_,i)=>i).sort((i,j)=>wins[j]-wins[i]||diff[j]-diff[i]||i-j);
     add(table,'h2','STANDINGS • '+Math.min(n,l.games.length)+' / '+n);
     add(table,'p','Seeds by wins, then point differential, then entry order. '+(order.length>=4?'Top four advance.':'Top two advance.'));

     for(const i of order){
      const t=l.clubs[i],row=add(table,'details'),summary=add(row,'summary');
      const y=Object.keys(t.logos).map(Number).filter(y=>y<=+year.value).sort((a,b)=>b-a)[0];
      if(y){const logo=add(summary,'img');logo.src=t.logos[y];logo.height=32;logo.style.maxWidth='65px';logo.alt=y+' logo';}
      add(summary,'span',' #'+(order.indexOf(i)+1)+'  '+t.name+' • '+wins[i]+'–'+losses[i]+'  ('+(diff[i]>0?'+':'')+diff[i]+')');
      if(t.field){const field=add(row,'img');field.src=t.field;field.style.width='100%';field.alt=t.name+' field';}
      upload(row,'Logo • '+year.value,data=>{const k=Number(year.value),old=t.logos[k];if(!year.checkValidity()||!k)throw Error();t.logos[k]=data;return ()=>{if(old)t.logos[k]=old;else delete t.logos[k];};});
      upload(row,'Home field',data=>{const old=t.field;t.field=data;return ()=>t.field=old;});
     }
     const semis=order.length>=4;
     const regular=l.games.length<n;
     const title=!regular&&post.length===(semis?2:0);
     const done=post.length>(semis?2:0);
     const next=regular?schedule[l.games.length]:done?null:!semis?[order[1],order[0]]:
      post.length===0?[order[3],order[0]]:post.length===1?[order[2],order[1]]:[post[1].winner,post[0].winner];
     if(next){
      const [i,j]=next,away=l.clubs[i].name,home=l.clubs[j].name;
      const round=regular?'GAME '+(l.games.length+1):title?'CHAMPIONSHIP':'SEMIFINAL '+(post.length+1);
      add(table,'h2',round+' • '+away+' @ '+home);
      if(l.clubs[j].field){const image=add(table,'img');image.src=l.clubs[j].field;image.style.width='100%';image.alt='Home field';}
      const inputs=add(table,'div',null,'fh-row');
      const scores=[away,home].map(name=>{
       const label=add(inputs,'label',name),field=add(label,'input');
       field.type='number';field.min=0;field.max=999;field.inputMode='numeric';field.placeholder='Score';
       field.setAttribute('aria-label',name+' score');return field;
      });
      function result(a,b){
       return {winner:a>b?i:j,awayScore:a,homeScore:b,label:round+' • '+away+' '+a+' – '+b+' '+home};
      }
      function record(game){
       l.games.push(game);
       if(!save())l.games.pop();else status.textContent='Result saved.';
      }
      btn(table,'SAVE FINAL SCORE',()=>{
       const [a,b]=scores.map(f=>/^\d{1,3}$/.test(f.value)?Number(f.value):NaN);
       if(!Number.isInteger(a)||!Number.isInteger(b)||a===b){status.textContent='Enter two different whole scores from 0 to 999.';return;}
       record(result(a,b));
      },true);
      const points=()=>7*Math.floor(Math.random()*6)+3*Math.floor(Math.random()*4);
      btn(table,'SIM • '+away+' @ '+home,()=>{const a=points(),b=points();record(result(a,a===b?b+3:b));});
      if(regular&&n-l.games.length>1)btn(table,'SIM TO PLAYOFFS',()=>{
       const start=l.games.length;
       for(const [x,y] of schedule.slice(start)){
        const a=points();let b=points();if(a===b)b+=3;
        l.games.push({winner:a>b?x:y,awayScore:a,homeScore:b,label:l.clubs[x].name+' '+a+' – '+b+' '+l.clubs[y].name});
       }
       if(!save())l.games.length=start;
      });
     }else add(table,'h2','★ CHAMPION • '+l.clubs[post.at(-1).winner].name);
     if(l.games.length)btn(table,'UNDO LAST RESULT',()=>{const last=l.games.pop();if(!save())l.games.push(last);else status.textContent='Result removed.';});
     for(const g of l.games.slice().reverse())add(table,'p',g.label);
    }
    year.onchange=standings;standings();
    btn(c,'DELETE LEAGUE',()=>{if(root.confirm('Delete '+l.name+' and its season?')&&api.remove(l.id).ok)render();});
   }
  }
  render();
 }
 const features=[
  ['PERFORMANCE','Simpler broadcast effects for older devices.','DISPLAY','light'],
  ['CUSTOM LEAGUES','Run a season, enter scores, seed the playoffs and crown a champion.','SEASON SIM','local'],
  ['COACH MODE','Run a college, high-school or NFL team. Choose a supported start year and coach role, then manage recruiting, team lineups, contracts and league rules.','DYNASTY / FRANCHISE',1],
  ['COLLEGE GAMEDAY','Animated weekly pregame show with host campus, analysts, predictions and headgear picks.','PREGAME SHOW','gameday'],
  ['MY CAREER','Create your player, climb from high school through college and the pros, and tune progression in Career Settings.','PLAYER CAREER',2],
  ['EXHIBITION','Play a single matchup, with historical and all-time roster selection where data is available. No dynasty save required.','QUICK PLAY',3],
  ['PRACTICE MODE','Practice with the existing exhibition engine. Exhibition games do not change franchise records, stats or schedules.','PRACTICE',null],
  ['TROPHY ROOM','View scenario completions, record championships and export or restore a local save backup.','TROPHIES',null],
  ['HISTORIC MOMENTS','Take over at the deciding snap or browse custom scenarios.','PLAY MOMENTS','moments'],
  ['COLLEGE FOOTBALL HISTORY','Explore observed college matchups and conference membership from 1924–2024.','CFB DATA','cfbCentury'],
 ['NFL HISTORY ARCHIVE','Browse real historical schedules, results and draft picks from 2002–2026.','NFL DATA','nflEraArchive'],
  ['NFL ROSTER ARCHIVE','Browse historical teams, players and available headshots by season.','1967 AND LATER','nflArchive'],
  ['CFL','Choose a Canadian club and play for the Grey Cup. 2026 CFL rosters.','9 TEAMS','CFL'],
  ['UFL','Play a custom 14-week spring season. Generated rosters.','8 TEAMS','UFL'],
  ['CONTINUE','Return to your coaching or player saves using the save-slot menus.','YOUR SAVES',0],
  ['COACHING STAFF','Manage position coaches, coordinators, recruiting coordinator and scouts. Handle contracts, salaries, specialties, development, promotions, firings, retirements, extensions and coaching trees that change native league state.','FRONT OFFICE','coachingStaff'],
  ['STADIUM BUILDER','Build your own stadium in Coach Mode for college or NFL. Choose the name, turf, end zones, crowd and dome. Better stadiums cost more CC.','COACH MODE • COLLEGE + NFL','stadiumBuilder'],
  ['ABILITIES & GAMEBREAKERS','Find X-Factors and Superstars on your roster, set ability and Gamebreaker options, edit assignments, and import or export validated ability packs.','X-FACTORS • SUPERSTARS','abilities'],
  ['FOOTBALL ERAS','Choose 2002, 2004, 2010, 2014, 2021 or 2026. Open real history archives, use era rules in an active dynasty and jump into Coach Mode.','LONGEVITY','erasMode'],
  ['PLAYBOOK DESIGNER','Build a custom offense and defense scheme, tune real CPU play-call tendencies, or apply a preset scheme.','SCHEME LAB','playbookDesigner'],
  ['COMMUNITY HUB','Create and import offline share codes for uniforms, playbooks, custom scenarios and ability packs.','SHARE CODES','communityHub'],
  ['PENALTIES','Configure penalties, the play clock and referee presentation.','OFFICIATING','penalties'],
  ['FOOTBALL IQ','Team schemes, weather and crowd models, opponent scouting, game plans, live sideline tools and a Film Room built from native game data.','COACHING & FILM','footballIQ'],
  ['GAME SETTINGS','Adjust broadcast, commentary, weather, difficulty and other presentation controls. Mode-specific features appear in their own dashboards.','OPTIONS',5]
 ];
 const sections = [
  ['PLAY', [0, 1, 2, 3, 'gameday', 'PRACTICE MODE']],
  ['HISTORY', ['cfbCentury', 'nflEraArchive', 'nflArchive', 'moments', 'erasMode', 'TROPHY ROOM']],
  ['ALTERNATE LEAGUES', ['UFL', 'CFL', 'local']],
  ['TEAM', ['coachingStaff', 'stadiumBuilder', 'abilities', 'playbookDesigner', 'footballIQ']],
  ['COMMUNITY', ['communityHub']],
  ['OPTIONS', [5, 'penalties', 'light']]
 ];
 function guide(initial = 'PLAY'){
  const s=screen('MAIN MENU','RETRO BOWL EXPANSION');
  if(!s)return false;
  const nav=add(s,'nav',null,'fh-nav');
  const groups=new Map();
  function select(label){
   for(const [name,group] of groups){
    group.grid.hidden=name!==label;
    group.button.setAttribute('aria-pressed',String(name===label));
   }
   panel.scrollTop=0;
  }
  for(const [label,keys] of sections){
   const button=btn(nav,label,()=>select(label));
   const grid=add(s,'div',null,'fh-grid fh-category');
   groups.set(label,{grid,button});
   for(const key of keys){
    const feature=features.find(([name,,,row])=>(row??name)===key);
    launchCard(grid,...feature);
   }
  }
  select(groups.has(initial)?initial:'PLAY');
  return true;
 }
 function launchCard(g,name,desc,tag,row){
  const c=card(g,name,desc,tag);btn(c,row==='moments'?'BROWSE MOMENTS':name==='PRACTICE MODE'?'OPEN PRACTICE':name==='TROPHY ROOM'?'OPEN TROPHY ROOM':name==='COLLEGE GAMEDAY'?'LAUNCH GAMEDAY':'OPEN '+name,()=>{if(row==='light'||row==='local'){close();row==='light'?performanceMenu():leagueRoom();}else if(row==='CFL'||row==='UFL'){const league=root['RBC27'+row];if(!league?.open||!root.RBC27FranchiseCore||!root.RBC27UI){add(c,'p','League controls are still loading. Try again shortly.');return;}close();league.open();}else if(row==='moments'){close();history();}else if(row==='cfbCentury'){if(root.RBUCFBCentury?.open?.())close();else add(c,'p','College history is unavailable.');}else if(row==='nflArchive'){close();nflArchive();}else if(row==='nflEraArchive'){if(!root.RBUNFLEraData?.open){add(c,'p','Historical data is still loading.');return;}close();root.RBUNFLEraData.open();}else if(row==='penalties'){if(!root.RBUPenaltySystem?.show){add(c,'p','Penalty settings are still loading.');return;}try{if(root.RBUPenaltySystem.show()!==false)close();else add(c,'p','Could not open penalty settings. Please retry.');}catch(_){add(c,'p','Could not open penalty settings. Please retry.');}}else if(name==='PRACTICE MODE'){close();root.RBEPracticeMode?.open?.();}else if(name==='TROPHY ROOM'){close();root.RBUTrophyRoom?.open?.();}else if(row==='coachingStaff'){if(!root.RBUCoachingStaff?.open){add(c,'p','Coaching Staff is still loading. Try again shortly.');return;}if(root.RBUCoachingStaff.open())close();else add(c,'p','Coaching Staff is available in an active Coach Mode dynasty.');}else if(row==='stadiumBuilder'){if(!root.RBC27StadiumBuilder?.open){add(c,'p','Stadium Builder is still loading. Try again shortly.');return;}if(root.RBC27StadiumBuilder.open())close();else add(c,'p','Stadium Builder is available in an active Coach Mode dynasty.');}else if(row==='abilities'){if(!root.RBUAbilityEditor?.show){add(c,'p','Abilities interface is still loading. Try again shortly.');return;}if(root.RBUAbilityEditor.show()!==false)close();else add(c,'p','Ability editor could not open. Try again.');}else if(row==='erasMode'){if(!root.RBUFootballEras?.show){add(c,'p','Football Eras is still loading. Try again shortly.');return;}if(root.RBUFootballEras.show()!==false)close();else add(c,'p','Football Eras could not open. Try again.');}else if(row==='playbookDesigner'){if(!root.RBUPlaybooks?.show){add(c,'p','Playbook Designer is still loading. Try again shortly.');return;}if(root.RBUPlaybooks.show()!==false)close();else add(c,'p','Playbook Designer could not open. Try again.');}else if(row==='communityHub'){if(!root.RBUCommunityCreations?.show){add(c,'p','Community Hub is still loading. Try again shortly.');return;}if(root.RBUCommunityCreations.show()!==false)close();else add(c,'p','Community Hub could not open. Try again.');}else if(row==='footballIQ'){if(!root.RBUFootballIQ?.show){add(c,'p','Football IQ is still loading. Try again shortly.');return;}close();root.RBUFootballIQ.show('film');}else if(row==='gameday'){if(!root.RBUCollegeGameDay?.show){add(c,'p','College GameDay is still loading. Try again shortly.');return;}close();root.RBUCollegeGameDay.show();}else native(row);},true);
 }
 function cancelPreview(){root.RBUExhibitionYearUI?.cancelMoment?.();preview=null;previewBar?.remove();previewBar=null;}
 function prepareMoment(sc){
  if(!root.RBUExhibitionYearUI?.queueMoment?.(sc))return false;
  preview={title:sc.title,situation:sc.custom?'':sc.score.away+'–'+sc.score.home+' • Q'+sc.quarter};
  return true;
 }
 function history(){
  const api=moments(),s=screen('HISTORIC MOMENTS','HISTORY');if(!s)return false;
  add(s,'p','Play Moment starts at the selected situation. Alternate finishes allow current lineups when archives are missing. Season selections use 24 players per team. Custom scenarios open Exhibition setup. Custom snap settings are not yet wired into gameplay.');
  const diffRow=add(s,'div',null,'fh-row');
  const diffWrap=add(diffRow,'label','Game difficulty');
  const diffSelect=add(diffWrap,'select');diffSelect.id='rbe-moment-difficulty';diffSelect.setAttribute('aria-label','Historic Moment game difficulty');
  diffSelect.innerHTML=momentDifficultyOptions(Number(root.RBC27Difficulty?.setting?.())||4);
  add(s,'p','Choose Professional above Heisman Realism for the full adaptive CPU, disguised pressure, realistic pressure errors and rated weather/home-field rules. Winning a Professional moment records it under PROFESSIONAL.');
  const controls=add(s,'div',null,'fh-row'),filter=add(controls,'select');filter.setAttribute('aria-label','Filter historical moments');Object.assign(filter.style,{maxWidth:'225px'});
  for(const [v,t] of [['all','All matchups'],['nfl','NFL'],['college','College'],['custom','Custom scenarios']]){const o=add(filter,'option',t);o.value=v;}filter.value='all';
  const g=add(s,'div',null,'fh-grid'),status=add(s,'p','');status.setAttribute('role','status');
  diffSelect.onchange=()=>{const n=Number(diffSelect.value);if(setMomentDifficulty(n)){status.textContent=n===5?'Professional rules active for the next moment.':('Game difficulty set to '+diffSelect.options[diffSelect.selectedIndex].text+'.');}else{status.textContent='Could not change moment difficulty.';}};
  const logos=root.RBULeagueCreator?.list?.()||[];
  function render(){
   g.replaceChildren();const entries=[...(api?.driveChallenges?.()||[]),...(api?.listCatalog?.()||[]).map(x=>({...x,custom:false})),...(api?.listCustom?.()||[]).map(x=>({...x,custom:true}))].filter(x=>filter.value==='all'||filter.value==='custom'&&x.custom||filter.value===x.sport);
   if(!entries.length)add(g,'p','No scenarios match this filter.');
   for(const sc of entries){const c=card(g,sc.title,sc.background||'Custom matchup record.',sc.sport.toUpperCase()+' • '+sc.year+' • '+(sc.custom?'CUSTOM':'CHALLENGE'));
    if(logos.length)for(const team of [sc.teams?.away,sc.teams?.home]){
     const src=root.RBULeagueCreator.logoFor?.(team?.name,sc.year,sc.sport==='nfl'?'NFL':'College',logos);
     if(src){const logo=add(c,'img');logo.src=src;logo.height=40;logo.style.objectFit='contain';logo.alt=team.name;}
    }
    add(c,'div',sc.teams?.away?.name+' vs '+sc.teams?.home?.name,'fh-stat');
    if(sc.incomplete?.length)add(c,'p','Pending: '+sc.incomplete.join(', '));
    const ui=root.RBUExhibitionYearUI;
    const clock=Math.floor(sc.clockSeconds/60)+':'+String(sc.clockSeconds%60).padStart(2,'0');
    const spot=sc.fieldPosition===50?'MIDFIELD':sc.fieldPosition<50?'OWN '+sc.fieldPosition:'OPP '+(100-sc.fieldPosition);
    const situation=sc.custom?'':sc.score.away+'–'+sc.score.home+' • Q'+sc.quarter+' '+clock+' • '+sc.down+' & '+sc.distance+' • '+spot;
    if(situation)add(c,'div',situation,'fh-stat');
    btn(c,sc.custom||!ui?'OPEN EXHIBITION SETUP':'PLAY MOMENT',()=>{
     if(!setMomentDifficulty(Number(diffSelect.value))){status.textContent='Could not apply the selected difficulty.';return;}
     if(!prepareMoment(sc)){status.textContent='Moment setup unavailable. Reload the game.';return;}
     preview.situation=situation;
     if(!native(3)){cancelPreview();status.textContent='Exhibition is not available yet.';}
    },true);
   }
  }
  filter.onchange=render;render();
  const imp=card(s,'CUSTOM SCENARIO','Paste an exported scenario JSON. Imported records are validated and saved on this device.');const input=add(imp,'textarea');input.rows=3;input.placeholder='Paste scenario JSON';input.setAttribute('aria-label','Scenario JSON');
  btn(imp,'IMPORT SCENARIO',()=>{try{const r=api?.importScenario?.(input.value);status.textContent=r?.ok?'Scenario imported.':r?.error||'Import unavailable.';if(r?.ok){filter.value='custom';render();input.value='';}}catch(_){status.textContent='Invalid scenario JSON.';}});
  return true;
 }
 function nflArchive(){
  const s=screen('NFL ROSTER ARCHIVE','HISTORY / NFL');
  if(!s)return false;
  add(s,'p','Browse team rosters from 1967 onward. Photos appear where the source has an image. Teams and player totals depend on the season records.');
  const controls=add(s,'div',null,'fh-row');
  const year=add(add(controls,'label','Season'),'select');
  const team=add(add(controls,'label','Team'),'select');
  const status=add(s,'p','Loading seasons…');
  status.setAttribute('role','status');
  const list=add(s,'div',null,'fh-grid');
  const allTime=btn(controls,'VIEW ALL-TIME LINEUP',showAllTime);
  let request=0, lineupRequest=0, season;
  function option(select,value,label){const opt=add(select,'option',label);opt.value=value;}
  async function read(path){
   const response=await root.fetch('js/nfl-roster-archive-'+path+'.json');
   if(!response.ok)throw Error('Roster archive unavailable');
   return response.json();
  }
  function showTeam(){
   lineupRequest++;
   list.replaceChildren();
   const selected=season?.teams.find(item=>item.id===team.value);
   if(!selected)return;
   allTime.disabled=false;
   status.textContent=selected.name+' · '+selected.players.length+' players';
   for(const [,name,pos,,photo] of selected.players){
    const player=card(list,name,pos||'Position unavailable');
    if(photo){
     const image=add(player,'img');
     image.src=photo;image.alt=name;image.loading='lazy';image.width=72;image.height=72;
     image.style.objectFit='contain';
     const commons=photo.startsWith('https://commons.wikimedia.org/wiki/Special:FilePath/');
     const credit=add(player,'a',commons?'Wikimedia Commons':'NFL photo');
     credit.href=commons?photo.split('?')[0].replace('/Special:FilePath/','/File:'):photo;
     credit.target='_blank';credit.rel='noopener noreferrer';
     image.onerror=()=>{image.remove();credit.remove();};
    }
   }
  }
  async function showAllTime(){
   const selected=season?.teams.find(item=>item.id===team.value),engine=root.RBUAllTime;
   if(!selected||!engine)return;
   const ticket=++lineupRequest;
   allTime.disabled=true;
   status.textContent='Building all-time lineup…';
   const ref='nfl:'+(selected.id==='LAR'?'LA':selected.id);
   try{
    await engine.loadTeamPool(ref);
    if(ticket!==lineupRequest||!s.isConnected)return;
    const lineup=engine.build(ref,'best-season',{name:selected.name});
    status.textContent=selected.name+' · All-time lineup · Best available season ratings';
    list.replaceChildren();
    for(const player of lineup.players)card(list,player.first+' '+player.last,player.pos+' · '+player.season);
   }catch(_){
    if(ticket===lineupRequest)status.textContent='The archive does not have enough eligible players for this lineup.';
   }finally{
    if(ticket===lineupRequest)allTime.disabled=false;
   }
  }
  async function loadSeason(){
   const ticket=++request, previous=team.value;
   lineupRequest++;allTime.disabled=true;team.disabled=true;
   status.textContent='Loading roster…';list.replaceChildren();
   try{
    const result=await read(year.value);
    if(ticket!==request||!s.isConnected)return;
    season=result;team.replaceChildren();
    for(const item of season.teams)option(team,item.id,item.name);
    team.value=season.teams.some(item=>item.id===previous)?previous:season.teams[0]?.id||'';
    team.disabled=false;showTeam();
   }catch(_){if(ticket===request)status.textContent='This roster could not load. Choose another season.';}
  }
  team.disabled=true;year.disabled=true;allTime.disabled=true;
  year.onchange=loadSeason;team.onchange=showTeam;
  read('index').then(index=>{
   if(!s.isConnected)return;
   const seasons=Object.keys(index).map(Number).sort((a,b)=>b-a);
   if(!seasons.length){status.textContent='The NFL roster archive is empty.';return;}
   for(const value of seasons)option(year,String(value),String(value));
   year.value=String(seasons[0]);
   year.disabled=false;
   return loadSeason();
  }).catch(()=>{status.textContent='The NFL roster archive could not load.';});
  return true;
 }
 function overview(side,y,policy){
  const t=rules()?.timeline?.(y);if(!t)return [];
  if(side==='nfl'){const n=t.nfl;return [
   ['REGULAR SEASON',n.games+' games','Reference • native schedule'],
   ['PLAYOFF FIELD',n.playoffs+' teams','Reference • native playoffs'],
   ['REGULAR OVERTIME',n.regularOT+' min • '+n.regularPossession,'Applied when Era rules selected'],
   ['PLAYOFF OVERTIME',n.postseasonOT+' min • '+n.postseasonPossession,'Applied when Era rules selected']
  ];}
  const c=t.college;return [['FBS POSTSEASON',c.postseason,y>=2014&&y<2026?'Era CFP field size supported':'Reference • native postseason'],['OVERTIME','2-point from OT '+c.otTwo+(c.otShootout?' • shootout OT '+c.otShootout:''),'Engine adapter • historical years'],['FCS / DIVISION II',c.fcsPlayoff+' / '+c.d2Playoff+' teams','Reference • native brackets'],['RECRUITING / NIL','Class of '+(y+1)+' • NIL '+(c.nil?'era':'not yet'),'Reference • native recruiting'],['CLOCK',c.clock==='all'?'All first downs':c.clock==='last-two-minutes'?'Final two minutes':c.clock,'Reference • native clock']];
 }
 function setup(side){
  if(panel||!rules()?.needsSetup?.()||!rules()?.active?.())return false;
  const s=screen('CHOOSE YOUR RULES','COACH MODE / NEW SAVE',true);if(!s)return false;
  const y=rules().year(side),current=rules().state();let chosen='era';
  add(s,'p','Your start season is '+y+'. Choose which rules to use, then review the era below. Only supported rules change the engine.');
  const row=add(s,'div',null,'fh-grid'),options=[['era','ERA RULES','Follow the rules of your season as your career progresses.'],['modern','NATIVE RULES','Keep the game’s normal rules, even in a historical roster save.'],['custom','CUSTOM RULES','Choose supported overtime rules and use the conference editor in League Rules.']];
  const buttons=[];const data=add(s,'div',null,'fh-grid');const custom=add(s,'div',null,'fh-grid');
  const fields={};function select(label,key,opts){const lab=add(custom,'label',label),sel=add(lab,'select');for(const [v,t] of opts){const o=add(sel,'option',t);o.value=v;}sel.value=String(current.custom[key]);fields[key]=sel;}
  const minutes=Array.from({length:15},(_,i)=>[String(i+1),(i+1)+' min']),poss=[['sudden','Sudden death'],['modified','Opening TD wins'],['both','Both teams possess']];
  if(side==='nfl'){select('Regular-season OT','regularOT',minutes);select('Playoff OT','postseasonOT',minutes);select('Regular possession','regularPossession',poss);select('Playoff possession','postseasonPossession',poss);}
  function refresh(){buttons.forEach(([id,b])=>b.setAttribute('aria-pressed',String(id===chosen)));custom.hidden=chosen!=='custom'||side!=='nfl';data.replaceChildren();for(const [title,value,tag] of overview(side,y,chosen)){const c=card(data,title,tag,chosen==='modern'?'ERA REFERENCE':'SEASON '+y);add(c,'div',value,'fh-stat');}}
  for(const [id,label,desc] of options){const c=card(row,label,desc,id==='era'?'RECOMMENDED':null);const b=btn(c,'SELECT '+label,()=>{chosen=id;refresh();});buttons.push([id,b]);}
  const foot=add(s,'div',null,'fh-footer fh-row'),message=add(foot,'p','');message.setAttribute('role','status');
  btn(foot,'START COACH MODE',()=>{const custom={...current.custom};for(const [k,v] of Object.entries(fields))custom[k]=k.endsWith('OT')?Number(v.value):v.value;
   if(!rules()?.finishSetup({version:1,mode:chosen==='era'?'yearly':chosen==='custom'?'custom':'native',collegePolicy:chosen==='modern'?'modern':'era',custom})){message.textContent='Could not apply rules. Please retry.';return;}
   if(chosen!=='modern'&&side==='college')try{root.RBC27Playoffs?.sync?.();}catch(_){}
   close();},true);
  refresh();return true;
 }
 let syncHome=()=>{};
 function mount(){
  if(!doc||doc.getElementById('rbe-main'))return;
  const menu=doc.getElementById('rbm'),UI=root.RBC27UI;
  if(!menu||!UI?.gp||!menu.querySelector('[data-row="1"]'))return;
  css();
  const style=doc.getElementById('rbe-menu-css')||add(doc.head,'style');style.id='rbe-menu-css';
  style.textContent=`
  #rbm:not(.rbm-app-open)>:not(#rbe-main):not(#rbm-app){display:none!important}
  #rbc-home.rbh-show-slots #rbm>h1{display:block!important}
  #rbe-main{position:absolute;inset:0;display:grid;grid-template-rows:17% 68% 15%;font:var(--small) RBUBoot,monospace;color:white;text-align:center;background:linear-gradient(155deg,#33195288,#081d41bb);text-transform:uppercase}
  #rbe-main nav,#rbe-main footer{display:flex;align-items:center;justify-content:center;gap:1.3%;background:#110f2b99}
  #rbe-main button{font:inherit;color:white;background:#362558;border:var(--rim) solid white;box-shadow:calc(-1 * var(--rim)) var(--rim) #666475;cursor:pointer;padding:0 1%;line-height:1.35;white-space:normal;text-transform:uppercase;border-radius:var(--rim)}
  #rbe-main button:hover,#rbe-main button:focus-visible{background:#574087}
  #rbe-main button[aria-pressed=true]{background:#dce2f5;color:#20173e}
  #rbe-main nav button,#rbe-main footer button{height:58%;min-width:11%}
  #rbe-main section{display:grid;padding:1.6% 3%;grid-template-columns:repeat(2,1fr);grid-auto-rows:1fr;gap:5% 3%;min-height:0}
  #rbe-main section button{font-size:var(--big);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8%;min-height:0}
  #rbe-main small{font:var(--small)/1.25 RBUBoot,monospace;color:#ffdc82}
  #rbe-main .save{grid-row:span 3;gap:5%;background:linear-gradient(#38285f,#201941);font-size:var(--medium)}
  #rbe-main .pitch{display:flex;width:96%;height:32%;align-items:center;justify-content:space-evenly;background:repeating-linear-gradient(90deg,#ffffff77 0 1%,transparent 1% 12.5%),linear-gradient(#276235,#42894b);text-shadow:2px 2px #12172d}
  #rbe-main img{height:80%;max-width:32%;object-fit:contain;image-rendering:pixelated}
  #rbe-main footer strong{color:#ffde71;font-size:var(--medium);margin:0 2%}
  #rbe-main .fh-card{display:flex;align-items:stretch;justify-content:center;min-height:0}
  #rbe-main .fh-card>:not(button):not(p:last-child){display:none}
  #rbe-main .fh-card button{width:100%;font-size:var(--medium)}
  #rbe-main .fh-all{display:none}
  @media (any-pointer:coarse),(max-width:900px){
   #rbe-main .fh-all{display:block;background:#185952}
   #rbe-main footer strong{display:none}
   #rbe-main footer button{height:86%;min-width:25%;touch-action:manipulation}
 
   dialog.rbe-feature-hub{touch-action:pan-y;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;height:100%;height:100dvh}
   .rbe-feature-hub .fh-shell{padding:12px max(14px,env(safe-area-inset-right)) 32px max(14px,env(safe-area-inset-left))}
   .rbe-feature-hub button{min-height:44px;touch-action:manipulation}
   .rbe-feature-hub input,.rbe-feature-hub select{font-size:16px}
   .rbe-feature-hub .fh-nav{grid-template-columns:repeat(3,minmax(0,1fr))}
   .rbe-feature-hub .fh-nav button{min-width:0;overflow-wrap:anywhere;font-size:12px;padding:5px}
  }
  #rbe-main{container-type:inline-size;grid-template-columns:minmax(0,1fr)}
  #rbe-main nav{display:grid;grid-template-columns:1fr 1fr 1.25fr 1.65fr 1fr 1.6fr 1.25fr;gap:1%;padding:0 1.2%;min-width:0}
  #rbe-main nav button{width:100%;height:80%;min-width:0;box-sizing:border-box;padding:0;line-height:1.25;font-size:min(var(--small),1.32cqw);touch-action:manipulation}
  @container (max-width:580px){
   #rbe-main nav{grid-template-columns:repeat(12,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr));padding:1%;gap:5% 1%}
   #rbe-main nav button{grid-column:span 3;height:100%;font-size:min(2.05cqw,3.5vh);border-width:1px}
   #rbe-main nav button:nth-child(n+5){grid-column:span 4}
  }
  #rbe-main .fh-card p:last-child{position:absolute;bottom:13%;background:#140c26;padding:1%;z-index:2}
  @media (max-aspect-ratio:1/1){
   #rbe-main{position:fixed;left:50%;top:50%;width:min(100vw,calc(100vh * 16 / 9));width:min(100vw,calc(100dvh * 16 / 9));height:auto;aspect-ratio:16/9;transform:translate(-50%,-50%);overflow:hidden}
  }
  `;
  const shell=add(menu,'div');shell.id='rbe-main';
  for(const [k,v] of Object.entries({rim:1.5,small:6.5,medium:9,big:13}))shell.style.setProperty('--'+k,UI.gp(v));
  const nav=add(shell,'nav'),page=add(shell,'section'),foot=add(shell,'footer');
  const tabs=new Map(),get=id=>doc.getElementById('rbh-'+id);
  let selected='',stamp='',last=0;
  function home(){
   const read=id=>get(id)?.textContent?.trim()||'';
   const team=read('team'),line=read('line1'),week=read('line2'),next=read('next');
   const icons=['me','opp'].map(id=>get(id)?.hidden?'':get(id)?.getAttribute('src'));
   let slot;
   try{const saves=root.RBC27Saves;slot=saves.list().find(s=>s.active&&!s.empty)||saves.list().find(s=>!s.empty);}catch{}
   const key=JSON.stringify([team,line,week,next,icons,slot?.slot,slot?.week]);
   if(stamp===key)return;
   stamp=key;page.replaceChildren();
   const save=btn(page,'',()=>native(slot?0:1));save.className='save';
   add(save,'small',slot?'CONTINUE • SLOT '+slot.slot:'RETRO BOWL EXPANSION');
   add(save,'span',slot&&team&&team!=='WELCOME'?team:slot?.school|| (slot?'YOUR SAVES':'BUILD YOUR DYNASTY'));
   if(slot)add(save,'small',[line,week&&!week.includes('LOADING')?week:'YEAR '+slot.year+' • WEEK '+slot.week].filter(Boolean).join(' • '));
   const field=add(save,'span',null,'pitch');
   if(slot&&icons.every(Boolean)){
    icons.forEach((url,i)=>{if(i)add(field,'span','VS');const img=add(field,'img');img.alt='';img.src=url;});
   }else{
    const logo=doc.getElementById('rbm-logo');if(logo?.src)add(field,'img').src=logo.src;
    add(field,'span',slot?'GAME WEEK':'KICKOFF');
   }
   if(slot&&next)add(save,'small',next);
   add(save,'span',slot?'PLAY / SWITCH':'START COACH MODE');
   for(const [row,name,sub] of [[1,'COACH MODE','HIGH SCHOOL • COLLEGE • NFL'],[2,'MY CAREER','YOUR PLAYER'],[3,'EXHIBITION','PLAY A GAME']]){
    const b=btn(page,name,()=>native(row));add(b,'small',sub);
   }
  }
  function show(label){
   selected=label;stamp='';page.replaceChildren();
   for(const [name,b] of tabs)b.setAttribute('aria-pressed',String(name===label));
   if(label==='HOME')return home();
   for(const key of sections.find(([name])=>name===label)[1]){
    const f=features.find(([name,,,row])=>(row??name)===key);
    launchCard(page,...f);
    const b=page.lastElementChild.querySelector('button');b.textContent=f[0];add(b,'small',f[2]);
   }
   if(label==='COMMUNITY')btn(page,'DISCORD',()=>menu.querySelector('[data-app="open"]')?.click());
  }
  for(const label of ['HOME',...sections.map(s=>s[0])])tabs.set(label,btn(nav,label,()=>show(label)));
  const all=btn(foot,'ALL MODES',()=>guide(selected));all.className='fh-all';
  btn(foot,'HOW TO PLAY',()=>native(4));
  add(foot,'strong','RETRO BOWL EXPANSION');
  btn(foot,'CREDITS',()=>native(6));
  show('HOME');
  syncHome=()=>{if(selected==='HOME'&&menu.getClientRects().length&&Date.now()-last>1200){last=Date.now();home();}};
 }
 function currentRoom(){try{return root.room_get_name(root.g_pBuiltIn.get_current_room());}catch(_){return '';}}
 function update(){
  if(!doc?.body)return;mount();syncHome();resumePicker();checkAttempt();
  const side=root.RBECoachDashboard?.activeSide?.();
  if(!side)setupShown=false;
  if(side&&!panel&&!setupShown&&rules()?.needsSetup?.()){setupShown=setup(side);}
  if(preview&&currentRoom()==='rm_exhibition'&&root.global?.gmlexhibition){
   const ui=root.RBUExhibitionYearUI,job=ui?.momentStatus?.();
   if(!job){previewBar?.remove();previewBar=preview=null;return;}
   if(!previewBar||previewBar.message!==job.message){
    previewBar?.remove();
    previewBar=node('div',[preview.title,preview.situation,job.message].filter(Boolean).join(' • '),'');
    previewBar.message=job.message;previewBar.id='rbe-moment-preview';
    btn(previewBar,job.phase==='ready'?'EXIT MOMENT':'DISMISS',()=>{
     ui.cancelMoment();
     preview=null;previewBar.remove();previewBar=null;
    });
    doc.body.appendChild(previewBar);
   }
  }else if(previewBar){previewBar.remove();previewBar=null;if(!root.global?.gmlexhibition)preview=null;}
 }
 root.RBEFeatureHub={trackMoment,get lowEffects(){return lowEffects;},guide,history,setup,overview,update,close,prepareMoment,cancelPreview};
 if(doc?.body&&root.setInterval){update();const timer=root.setInterval(update,250);root.addEventListener?.('pagehide',()=>{root.clearInterval?.(timer);close();});}
})(window);
