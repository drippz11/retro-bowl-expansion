/* Original in-game discovery and first-save setup for Expansion.
 * Routes into existing mode controllers; never invents a playable historical snap.
 */
(function(root){
 'use strict';
 if(root.RBEFeatureHub)return;
 const doc=root.document, rules=()=>root.RBUDynastyRules, moments=()=>root.RBUHistoricalMoments;
 let panel=null,preview=null,previewBar=null,installed=false,setupShown=false;
 const node=(tag,text,cls)=>{const e=doc.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
 const add=(parent,tag,text,cls)=>{const e=node(tag,text,cls);parent.appendChild(e);return e;};
 const btn=(parent,label,fn,primary=false)=>{const e=add(parent,'button',label,primary?'fh-primary':'');e.type='button';e.onclick=fn;return e;};
 function css(){
  if(doc.getElementById('rbe-feature-hub-css'))return;
  const st=node('style');st.id='rbe-feature-hub-css';st.textContent=`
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
  for(const event of ['keydown','keyup','keypress','pointerdown','pointerup','mousedown','mouseup'])d.addEventListener(event,e=>e.stopPropagation());
  doc.body.appendChild(d);try{d.showModal();}catch(_){close();return null;}
  return shell;
 }
 function card(parent,title,desc,tag){const c=add(parent,'article',null,'fh-card');if(tag)add(c,'div',tag,'fh-tag');add(c,'h2',title);if(desc)add(c,'p',desc);return c;}
 function native(row){const menu=doc.getElementById('rbm');const target=menu?.querySelector('[data-row="'+row+'"]');if(!target)return false;close();target.click();return true;}
 const features=[
  ['COACH MODE','Run a college, high-school or NFL team. Choose a supported start year and coach role, then manage recruiting, team lineups, contracts and league rules.','DYNASTY / FRANCHISE',1],
  ['MY CAREER','Create your player, climb from high school through college and the pros, and tune progression in Career Settings.','PLAYER CAREER',2],
  ['EXHIBITION','Play a single matchup, with historical and all-time roster selection where data is available. No dynasty save required.','QUICK PLAY',3],
  ['PRACTICE MODE','Practice with the existing exhibition engine. Exhibition games do not change franchise records, stats or schedules.','PRACTICE',null],
  ['TROPHY ROOM','View scenario completions, record championships and export or restore a local save backup.','TROPHIES',null],
  ['HISTORIC MOMENTS','Take over at the deciding snap or browse custom scenarios.','PLAY MOMENTS','moments'],
  ['COLLEGE FOOTBALL HISTORY','Explore observed college matchups and conference membership from 1924–2024.','CFB DATA','cfbCentury'],
 ['NFL HISTORY ARCHIVE','Browse real historical schedules, results and draft picks from 2002–2026.','NFL DATA','nflEraArchive'],
  ['NFL ROSTER ARCHIVE','Browse historical teams, players and available headshots by season.','1967 AND LATER','nflArchive'],
  ['CFL','Choose a Canadian club and play for the Grey Cup. Generated rosters.','9 TEAMS','CFL'],
  ['UFL','Play a custom 14-week spring season. Generated rosters.','8 TEAMS','UFL'],
  ['CONTINUE','Return to your coaching or player saves using the save-slot menus.','YOUR SAVES',0],
  ['UNIFORM DESIGNER','Design home, away, alternate and throwback uniforms with a live preview. Saved designs stay on this device.','TEAM LOOK','uniforms'],
  ['COLLEGE GAMEDAY','Preview the active stadium matchup or next scheduled game, pick a headgear winner and save show segments.','PREGAME SHOW','gameday'],
  ['COACHING STAFF','Manage position coaches, coordinators, recruiting coordinator and scouts. Handle contracts, salaries, specialties, development, promotions, firings, retirements, extensions and coaching trees that change native league state.','FRONT OFFICE','coachingStaff'],
  ['ABILITIES & GAMEBREAKERS','Review player identity cards, set ability and Gamebreaker options, edit assignments, and import or export validated ability packs.','PLAYER IDENTITY','abilities'],
  ['FOOTBALL ERAS','Choose 2002, 2004, 2010, 2014, 2021 or 2026. Open real history archives, use era rules in an active dynasty and jump into Coach Mode.','LONGEVITY','erasMode'],
  ['PLAYBOOK DESIGNER','Build a custom offense and defense scheme, tune real CPU play-call tendencies, or apply a preset scheme.','SCHEME LAB','playbookDesigner'],
  ['COMMUNITY HUB','Create and import offline share codes for uniforms, playbooks, custom scenarios and ability packs.','SHARE CODES','communityHub'],
  ['GAME STUDIO','Make pixel-style matchup posters, final score cards, player cards, championship graphics and commitment graphics. Download PNG images.','CREATE & SHARE','gameStudio'],
  ['PENALTIES','Configure penalties, the play clock and referee presentation.','OFFICIATING','penalties'],
  ['GAME SETTINGS','Adjust broadcast, commentary, weather, difficulty and other presentation controls. Mode-specific features appear in their own dashboards.','OPTIONS',5]
 ];
 function guide(){
  const s=screen('EXPLORE THE GAME','RETRO BOWL EXPANSION');if(!s)return false;
  add(s,'p','Choose a mode. The coach dashboard has dedicated shortcuts to league rules, recruiting or NFL franchise tools, and the optional campus or city.');
  const g=add(s,'div',null,'fh-grid');for(const [name,desc,tag,row] of features){const c=card(g,name,desc,tag);btn(c,row==='moments'?'BROWSE MOMENTS':name==='PRACTICE MODE'?'OPEN PRACTICE':name==='TROPHY ROOM'?'OPEN TROPHY ROOM':'OPEN '+name,()=>{if(row==='CFL'||row==='UFL'){const league=root['RBC27'+row];if(!league?.open||!root.RBC27FranchiseCore||!root.RBC27UI){add(c,'p','League controls are still loading. Try again shortly.');return;}close();league.open();}else if(row==='moments'){close();history();}else if(row==='cfbCentury'){if(root.RBUCFBCentury?.open?.())close();else add(c,'p','College history is unavailable.');}else if(row==='nflArchive'){close();nflArchive();}else if(row==='nflEraArchive'){if(!root.RBUNFLEraData?.open){add(c,'p','Historical data is still loading.');return;}close();root.RBUNFLEraData.open();}else if(row==='penalties'){if(!root.RBUPenaltySystem?.show){add(c,'p','Penalty settings are still loading.');return;}try{if(root.RBUPenaltySystem.show()!==false)close();else add(c,'p','Could not open penalty settings. Please retry.');}catch(_){add(c,'p','Could not open penalty settings. Please retry.');}}else if(name==='PRACTICE MODE'){close();root.RBEPracticeMode?.open?.();}else if(name==='TROPHY ROOM'){close();root.RBUTrophyRoom?.open?.();}else if(row==='uniforms'){if(!root.RBUUniformDesigner?.show){add(c,'p','Uniform Designer is still loading. Try again shortly.');return;}close();root.RBUUniformDesigner.show();}else if(row==='gameday'){if(!root.RBUCollegeGameDay?.show){add(c,'p','College GameDay is still loading. Try again shortly.');return;}close();root.RBUCollegeGameDay.show();}else if(row==='coachingStaff'){if(!root.RBUCoachingStaff?.open){add(c,'p','Coaching Staff is still loading. Try again shortly.');return;}if(root.RBUCoachingStaff.open())close();else add(c,'p','Coaching Staff is available in an active Coach Mode dynasty.');}else if(row==='abilities'){if(!root.RBUAbilityEditor?.show){add(c,'p','Abilities interface is still loading. Try again shortly.');return;}if(root.RBUAbilityEditor.show()!==false)close();else add(c,'p','Ability editor could not open. Try again.');}else if(row==='erasMode'){if(!root.RBUFootballEras?.show){add(c,'p','Football Eras is still loading. Try again shortly.');return;}if(root.RBUFootballEras.show()!==false)close();else add(c,'p','Football Eras could not open. Try again.');}else if(row==='playbookDesigner'){if(!root.RBUPlaybooks?.show){add(c,'p','Playbook Designer is still loading. Try again shortly.');return;}if(root.RBUPlaybooks.show()!==false)close();else add(c,'p','Playbook Designer could not open. Try again.');}else if(row==='communityHub'){if(!root.RBUCommunityCreations?.show){add(c,'p','Community Hub is still loading. Try again shortly.');return;}if(root.RBUCommunityCreations.show()!==false)close();else add(c,'p','Community Hub could not open. Try again.');}else if(row==='gameStudio'){if(!root.RBUGameStudio?.show){add(c,'p','Game Studio is still loading. Try again shortly.');return;}if(root.RBUGameStudio.show()!==false)close();else add(c,'p','Game Studio could not open. Try again.');}else native(row);},true);}
  return true;
 }
 function cancelPreview(){root.RBUExhibitionYearUI?.cancelMoment?.();preview=null;previewBar?.remove();previewBar=null;}
 function prepareMoment(sc){
  if(!root.RBUExhibitionYearUI?.queueMoment?.(sc))return false;
  preview={title:sc.title,situation:sc.custom?'':sc.score.away+'–'+sc.score.home+' • Q'+sc.quarter};
  return true;
 }
 function history(){
  const api=moments(),s=screen('HISTORIC MOMENTS','EXTRAS / FOOTBALL ARCHIVE');if(!s)return false;
  add(s,'p','Play Moment loads both historical lineups and starts at the selected situation automatically. Season selections use 24 players per team. Custom scenarios open Exhibition setup. Custom snap settings are not yet wired into gameplay.');
  const controls=add(s,'div',null,'fh-row'),filter=add(controls,'select');filter.setAttribute('aria-label','Filter historical moments');Object.assign(filter.style,{maxWidth:'225px'});
  for(const [v,t] of [['all','All matchups'],['nfl','NFL'],['college','College'],['custom','Custom scenarios']]){const o=add(filter,'option',t);o.value=v;}filter.value='all';
  const g=add(s,'div',null,'fh-grid'),status=add(s,'p','');status.setAttribute('role','status');
  function render(){
   g.replaceChildren();const entries=[...(api?.listCatalog?.()||[]).map(x=>({...x,custom:false})),...(api?.listCustom?.()||[]).map(x=>({...x,custom:true}))].filter(x=>filter.value==='all'||filter.value==='custom'&&x.custom||filter.value===x.sport);
   if(!entries.length)add(g,'p','No scenarios match this filter.');
   for(const sc of entries){const c=card(g,sc.title,sc.background||'Custom matchup record.',sc.sport.toUpperCase()+' • '+sc.year+' • '+(sc.custom?'CUSTOM':'CHALLENGE'));
    add(c,'div',sc.teams?.away?.name+' vs '+sc.teams?.home?.name,'fh-stat');
    if(sc.incomplete?.length)add(c,'p','Pending: '+sc.incomplete.join(', '));
    const ui=root.RBUExhibitionYearUI;
    const clock=Math.floor(sc.clockSeconds/60)+':'+String(sc.clockSeconds%60).padStart(2,'0');
    const spot=sc.fieldPosition===50?'MIDFIELD':sc.fieldPosition<50?'OWN '+sc.fieldPosition:'OPP '+(100-sc.fieldPosition);
    const situation=sc.custom?'':sc.score.away+'–'+sc.score.home+' • Q'+sc.quarter+' '+clock+' • '+sc.down+' & '+sc.distance+' • '+spot;
    if(situation)add(c,'div',situation,'fh-stat');
    btn(c,sc.custom||!ui?'OPEN EXHIBITION SETUP':'PLAY MOMENT',()=>{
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
  const s=screen('NFL ROSTER ARCHIVE','EXPLORE FEATURES / NFL');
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
 function mount(){
  if(installed||!doc)return;const menu=doc.getElementById('rbm'),UI=root.RBC27UI;
  const coach=menu?.querySelector('[data-row="1"]'),career=menu?.querySelector('[data-row="2"]');
  if(!menu||!UI?.at||!coach||!career)return;
  css();installed=true;
  for(const [e,x,caption] of [[coach,164,'RECRUIT • BUILD • WIN'],[career,319,'CREATE YOUR PLAYER • GO PRO']]){e.style.height=UI.gp(80);const small=e.querySelector('small');if(small)small.textContent=caption;}
  for(const [id,label,x,fn] of [['rbe-moments','HISTORIC MOMENTS',164,history],['rbe-discover','EXPLORE FEATURES',319,guide]]){
   const e=node('button',label,'rbc-ui-btn rbm-small');e.type='button';e.id=id;e.setAttribute('style',UI.at(x,138,147,28));e.onclick=ev=>{ev.stopPropagation();fn();};menu.appendChild(e);
  }
 }
 function currentRoom(){try{return root.room_get_name(root.g_pBuiltIn.get_current_room());}catch(_){return '';}}
 function update(){
  if(!doc?.body)return;mount();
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
 root.RBEFeatureHub={guide,history,setup,overview,update,close,prepareMoment,cancelPreview};
 if(doc?.body&&root.setInterval){update();const timer=root.setInterval(update,250);root.addEventListener?.('pagehide',()=>{root.clearInterval?.(timer);close();});}
})(window);
