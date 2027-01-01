/* Expansion-only shortcuts for the active native Coach Mode home screen.
 * Leave native room layout, gameplay and save fields untouched.
 */
(function(root){
 'use strict';
 if(root.RBECoachDashboard)return;
 const doc=root.document;
 const room=()=>{try{return root.room_get_name(root.g_pBuiltIn.get_current_room())||'';}catch(_){return '';}};
 function visible(el){
  if(!el||el.hidden||el.getAttribute?.('aria-hidden')==='true'||!el.getClientRects?.().length)return false;
  const css=root.getComputedStyle?.(el);
  return !css||(css.display!=='none'&&css.visibility!=='hidden'&&css.opacity!=='0');
 }
 function covered(){
  if(!doc||doc.hidden||visible(doc.getElementById?.('rbu-boot')))return true;
  if(doc.querySelector?.('dialog[open]'))return true;
  return Array.from(doc.querySelectorAll?.('.rbc-ui-screen')||[]).some(visible)||
   ['rbc-home','rbc-coach-mode','rbc-career','rbc-journey','rbc-coordinator-start','rbc-autopilot','rbc-crash','rbc-jobs'].some(id=>visible(doc.getElementById?.(id)));
 }
 function coachSide(){
  try{
   const m=root.RBC27?.master?.(),save=root.RBC27CoachMode?.saved?.();
   if(!m||!save||!m.gmlco_mode||m.rbHS||Number(m.gmlqb_mode)||root.RBC27Career?.signedPlayer?.(m)||root.global?.gmlexhibition||root.global?.rbCollegeExhibition||root.RBC27?.online?.())return null;
   const side=root.RBC27CoachMode?.side?.()||save.side;return side==='college'||side==='nfl'?side:null;
  }catch(_){return null;}
 }
 function activeSide(){
  if(covered())return null;
  const r=room();if(r!=='rm_home'&&r!=='rm_franchise_hub')return null;
  const side=coachSide();
  return r==='rm_home'&&side==='college'||r==='rm_franchise_hub'&&side==='nfl'?side:null;
 }
 function weeklyGames(side,offset=0){
  const games=[];
  const score=value=>value==null||value===''?null:Number(value);
  function add(week,away,home,a,h,user,venue){
   a=score(a);h=score(h);
   const final=Number.isInteger(a)&&Number.isInteger(h)&&a>=0&&h>=0;
   games.push({week,away,home,user,venue,final,a:final?a:null,h:final?h:null});
  }
  if(side==='cfl'||side==='ufl'){
   const league=root['RBC27'+side.toUpperCase()],state=league?.state?.();
   const week=Number(state?.week)+offset;
   for(const game of state?.weeks?.[week-1]||[]){
    if(!game)continue;
    const away=league.club(game.away),home=league.club(game.home);
    if(!away||!home||away.uid===home.uid)continue;
    add(week,away.name,home.name,game.a,game.h,game.away===state.user||game.home===state.user);
    games[games.length-1].clubs=[away,home];
   }
   return games;
  }
  if(side==='nfl'){
   const league=root.RBC27ProLeague,state=league?.state?.();
   const week=Number(state?.week)+offset;
   for(const game of state?.weeks?.[week-1]||[]){
    if(!game||game.away<0||game.home<0)continue;
    const venue=game.home===state.user?(root.RBC27StadiumBuilder?.nameFor?.('nfl')||undefined):undefined;
    add(week,league.team(game.away),league.team(game.home),game.a,game.h,
     game.away===state.user||game.home===state.user,venue);
   }
   return games;
  }
  const master=root.RBC27?.master?.();
  if(master?.gmlschedule==null||master.gmlteamlist==null)return games;
  const week=Number(master.gmlweek||1)+offset;
  const read=(map,key)=>root.ds_map_exists(map,key)?root.ds_map_find_value(map,key):null;
  const list=(id,i)=>root.ds_list_find_value(id,i);
  const teams=new Map(),index=[];
  const count=root.ds_list_size(master.gmlteamlist);
  for(let i=0;i<count;i++){
   const team=list(master.gmlteamlist,i);
   index.push(team);
   teams.set(Number(read(team,'uid')),team);
  }
  const n=root.ds_list_size(master.gmlschedule);
  for(let i=0;i<n;i++){
   const game=list(master.gmlschedule,i);
   if(Number(read(game,'week'))!==week)continue;
   const ids=['away_team','home_team'].map(key=>read(game,key));
   if(ids.some(id=>id==null||id<0))continue;
   const [away,home]=ids.map(id=>teams.get(Number(id))??index[Number(id)]);
   if(away==null||home==null||away===home)continue;
   const userHome=Number(read(home,'uid'))===Number(master.gmlmyteam_id);
   const user=[away,home].some(team=>Number(read(team,'uid'))===Number(master.gmlmyteam_id));
   const venue=(userHome&&root.RBC27StadiumBuilder?.nameFor?.('college'))||read(home,'stadium');
   add(week,read(away,'name'),read(home,'name'),read(game,'away_score'),read(game,'home_score'),user,venue);
  }
  return games;
 }
 function result(game){
  if(game.final)return game.away+' '+game.a+'  •  '+game.home+' '+game.h+'   FINAL';
  return game.away+'  AT  '+game.home+'   •   UPCOMING';
 }
 function saturday(){
  try{if(root.RBUCollegeGameDay?.show){root.RBUCollegeGameDay.show({side:'college'});return true;}}catch(_){}
  return false;
 }

 function studio(side,pregame,offset=0){
  const games=weeklyGames(side,offset);
  if(pregame&&games.length)return saturday(games);
  const featured=games.find(g=>g.user&&!g.final)||games.find(g=>!g.final);
  const dialog=doc.createElement('dialog');
  dialog.style.cssText='width:min(90vw,810px);max-height:82vh;background:linear-gradient(145deg,#35234e,#101d36);border:4px solid white;color:white;padding:0;font:clamp(11px,1.25vw,16px)/1.6 RBUBoot,monospace';
  function line(text,style='',tag='div'){
   const el=doc.createElement(tag);
   el.textContent=text;
   el.style.cssText='padding:12px 16px;'+style;
   dialog.appendChild(el);
   return el;
  }
  const gold='color:#ffda83;background:#0b1329;';
  const button='background:#35244d;color:white;border:3px solid white;box-shadow:-3px 3px #656471;font:inherit;cursor:pointer;margin:8px;';
  line('BACK',button+'float:right','button').onclick=()=>dialog.close();
  line((pregame?'COLLEGE GAMEDAY':'FOOTBALL GAME STUDIO')+'  •  WEEK '+(games[0]?.week||root.RBC27.master()?.gmlweek||1),gold);
  if(!pregame && (offset || weeklyGames(side,-1).length)){
   line(offset?'THIS WEEK':'LAST WEEK',button,'button').onclick=()=>{
    dialog.close();
    studio(side,false,offset?0:-1);
   };
  }
  if(featured){
   line((featured.user?'YOUR MATCHUP':'AROUND THE LEAGUE')+(featured.venue?'  •  '+featured.venue:''),gold);
   line(featured.away+'  AT  '+featured.home,'font-size:1.5em;text-align:center;background:#194973;');
   if(pregame){
    const last=weeklyGames(side,-1).filter(g=>g.final);
    for(const team of [featured.away,featured.home]){
     const prior=last.find(g=>g.away===team||g.home===team);
     if(prior)line('LAST WEEK  •  '+result(prior));
    }
    const priorGames=last.filter(g=>[featured.away,featured.home].includes(g.away)||[featured.away,featured.home].includes(g.home));
    if(priorGames.length){
     const margin=team=>{
      const g=priorGames.find(item=>item.away===team||item.home===team);
      return !g?0:g.away===team?g.a-g.h:g.h-g.a;
     };
     const awayMargin=margin(featured.away),homeMargin=margin(featured.home);
     if(awayMargin!==homeMargin)line('FORM PICK  •  '+(awayMargin>homeMargin?featured.away:featured.home)+'  •  LAST WEEK’S POINT DIFFERENTIAL',gold);
    }
    line('HEADGEAR PICK',gold);
    const message=line('Pick your winner before kickoff.');
    for(const team of [featured.away,featured.home]){
     line(team,button,'button').onclick=()=>{
      message.textContent='YOUR PICK  •  '+team;
      message.style.background='#215947';
      const helmet=doc.createElement('span');
      helmet.setAttribute('aria-hidden','true');
      helmet.style.cssText='display:inline-block;width:32px;height:24px;margin-left:16px;vertical-align:middle;background:linear-gradient(90deg,#edbd51 38%,white 38% 50%,#edbd51 50%);clip-path:polygon(0 100%,0 35%,15% 35%,15% 15%,35% 15%,35% 0,74% 0,74% 15%,88% 15%,88% 35%,100% 35%,100% 56%,65% 56%,65% 76%,100% 76%,100% 88%,60% 88%,60% 100%)';
      message.appendChild(helmet);
     };
    }
   }
  }
  const finals=games.filter(g=>g.final);
  if(finals.length){
   const close=finals.reduce((a,b)=>Math.abs(a.a-a.h)<=Math.abs(b.a-b.h)?a:b);
   line('CLOSEST FINISH  •  '+result(close),gold);
  }
  line((offset?'LAST WEEK':'THIS WEEK')+'  •  '+finals.length+' FINAL',gold);
  for(const game of games)line(result(game),'border-bottom:1px solid #536582;');
  if(!games.length)line('No scheduled games for this week.');
  dialog.addEventListener('close',()=>dialog.remove());
  doc.body.appendChild(dialog);
  dialog.showModal();
  return true;
 }
 let ticker,lastRead=0,lastLeague;
 function liveLeague(){
  return root.RBC27CFL?.activeMatch?.()?'cfl':root.RBC27UFL?.activeMatch?.()?'ufl':null;
 }
 // Keep the weekly ticker as its own strip above the broadcast scorebug with a
 // visible gap. `bug` is the scorebug's viewport rect.
 function tickerBottomOffset(innerHeight,bug,extra=4){
  const h=Number(innerHeight)||0,top=Number(bug?.top);
  if(!(Number(bug?.height)>0)||!(top>h/2))return 0;
  return Math.max(0,Math.round(h-top)+Math.max(0,Number(extra)||0));
 }
 function updateTicker(){
  if(ticker)ticker.hidden=true;
  const inGame=room()==='rm_game'||root.g_pBuiltIn?.room===17;
  if(!inGame||doc.querySelector('dialog[open]')||root.RBUPregame?.active?.())return;
  // All pro games share the franchise controller. Only a live league match
  // may override the default schedule, never a dormant save.
  const side=liveLeague()||(root.RBC27FranchiseMatch?.coachMode?.()?'nfl':coachSide());
  if(!side||root.RBC27?.online?.())return;
  const games=weeklyGames(side);
  const cont=root.RBC27?.controller?.();
  const current=games.find(g=>g.user&&!g.final);
  const lines=games.filter(g=>g!==current).sort((a,b)=>Number(b.final)-Number(a.final)).map(g=>({text:result(g),clubs:g.clubs}));
  if(current&&cont?.gmlteam_score?.length===2){
   const [away,home]=cont.gmlteam_score;
   lines.unshift({text:current.away+' '+away+'  •  '+current.home+' '+home+'   Q'+cont.gmlquarter,clubs:current.clubs});
  }
  if(!lines.length)return;
  if(!ticker){
   ticker=doc.createElement('div');
   ticker.id='rbe-weekly-ticker';
   ticker.style.cssText='position:fixed;bottom:0;left:calc(env(safe-area-inset-left,0px) + 6px);right:calc(env(safe-area-inset-right,0px) + 6px);z-index:28;pointer-events:none;background:linear-gradient(105deg,#99243b 0 16%,#0b1529 16%);border-top:2px solid #ffcc65;border-bottom:2px solid #ffcc65;border-radius:2px;color:white;font:clamp(9px,1.15vw,15px)/1.7 RBUBoot,monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center;box-shadow:0 2px 0 rgba(0,0,0,.55)';
   doc.body.appendChild(ticker);
  }
  const bug=doc.getElementById('rbc-scorebug')?.getBoundingClientRect?.();
  ticker.style.bottom=tickerBottomOffset(root.innerHeight,bug,4)+'px';
  const {text:item,clubs}=lines[Math.floor(Date.now()/5200)%lines.length];
  const prefix=(clubs?side.toUpperCase()+' ':'')+'WEEK '+games[0].week+'   |   ';
  ticker.textContent=prefix+item;
  if(clubs && root.RBC27Logos?.url){
   const start=item.indexOf(clubs[1].name,clubs[0].name.length);
   if(start>=0){
    ticker.textContent=prefix;
    clubs.forEach((club,i)=>{
     const img=doc.createElement('img');
     img.alt='';img.src=root.RBC27Logos.url(club);
     img.style.cssText='vertical-align:middle;object-fit:contain;width:1.45em;height:1.45em;margin:0 .35em';
     ticker.append(img,i?item.slice(start):item.slice(0,start));
    });
   }
  }
  ticker.style.fontSize='clamp(8px,'+Math.min(1.15,82/(item.length+14))+'vw,15px)';
  ticker.hidden=false;
 }
 function tools(side){
  if(!side)return [];
  const items=[
   {id:'rules',label:'RULES',short:'RULES',available:()=>root.RBUDynastyRules?.canOpen?.(),open:()=>root.RBUDynastyRules?.open()},
   {id:'lineup',label:'LINEUP',short:'LINEUP',available:()=>root.RBC27LineupLab?.canOpen?.(),open:()=>root.RBC27LineupLab?.open?.({})},
   side==='college'?{id:'recruiting',label:'RECRUITING',short:'RECRUIT',available:()=>root.RBURecruitingCentral?.canOpen?.(),open:()=>root.RBURecruitingCentral?.open()}:{id:'franchise',label:'FRANCHISE',short:'FRANCHISE',available:()=>root.RBUNFLFranchise?.canOpen?.(),open:()=>root.RBUNFLFranchise?.open()},
   side==='college'?{id:'staff',label:'STAFF',short:'STAFF',available:()=>root.RBUCoachingStaff?.canOpen?.(),open:()=>root.RBUCoachingStaff?.open()}:null,
   side==='college'?{id:'gameday',label:'COLLEGE GAMEDAY',short:'GAMEDAY',available:()=>!!root.RBUCollegeGameDay?.show,open:()=>root.RBUCollegeGameDay.show({side:'college'})}:null,
   {id:'studio',label:'STUDIO UPDATES',short:'STUDIO',available:()=>!!root.RBUGameStudio,open:()=>studio(side,false)},
   {id:'uniforms',label:'UNIFORMS',short:'KITS',available:()=>!!root.RBUUniformDesigner?.show,open:()=>root.RBUUniformDesigner.show()},
   {id:'stadium',label:'STADIUM',short:'STADIUM',available:()=>root.RBC27StadiumBuilder?.canOpen?.(),open:()=>root.RBC27StadiumBuilder?.open?.()},
   {id:'xfactors',label:'X-FACTORS',short:'X-FACTORS',available:()=>!!root.RBUAbilityEditor?.show,open:()=>root.RBUAbilityEditor.show()},
   {id:'world',label:side==='college'?'CAMPUS':'CITY',short:side==='college'?'CAMPUS':'CITY',available:()=>root.RBEWorldView?.canOpen?.(),open:()=>root.RBEWorldView?.open()}
  ].filter(Boolean);
  if(side==='nfl')items.splice(items.length-1,0,{id:'dynasty',label:'DYNASTY',short:'DYNASTY',available:()=>root.RBC27DynastyIntel?.canOpen?.(),open:()=>root.RBC27DynastyIntel?.toggle?.()});
  return items.filter(x=>{try{return !!x.available();}catch(_){return false;}});
 }
 let header,historyStamp='';
 let strip=null,signature='',status=null,timer=null;
 function install(){
  const css=doc.createElement('style');css.id='rbe-coach-dashboard-css';css.textContent=`
#rbe-coach-top{position:fixed;z-index:30;background:#351e64;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,3.6fr) minmax(0,1fr) minmax(0,1fr);gap:1%;align-items:center;text-align:center;color:white;font:var(--title) RBUBoot,monospace;box-sizing:border-box}
#rbe-coach-top[hidden]{display:none!important}
#rbe-coach-top span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.1;pointer-events:none}
#rbe-coach-top button{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;box-sizing:border-box;width:100%;background:#39295a;border:var(--border) solid white;box-shadow:calc(-1 * var(--border)) var(--border) #666;color:white;font:var(--small) RBUBoot,monospace;padding:0;height:72%;cursor:pointer}
#rbe-coach-top button:hover{background:#62478c}
#rbe-coach-dashboard{position:fixed;z-index:30;display:flex;align-items:center;gap:calc(4 * var(--px));padding:var(--px) calc(2 * var(--px)) calc(2 * var(--px));transform:translateX(-50%);box-sizing:border-box;overflow-y:hidden;font-family:RBUBoot,monospace}
#rbe-coach-dashboard[hidden]{display:none!important}
#rbe-coach-dashboard button{position:relative;flex:none;min-height:0;height:100%;box-sizing:border-box;padding:0 calc(3 * var(--px));font:var(--coach-font,11px)/1 RBUBoot,monospace!important;white-space:nowrap;border:none;border-radius:0;background:transparent;color:white;cursor:pointer;touch-action:pan-x;filter:drop-shadow(calc(-1 * var(--px)) var(--px) #606060)}
#rbe-coach-dashboard button::before,#rbe-coach-dashboard button::after{content:"";position:absolute;z-index:-2;inset:0;background:white;--p:var(--px);clip-path:polygon(var(--p) 0,calc(100% - var(--p)) 0,calc(100% - var(--p)) var(--p),100% var(--p),100% calc(100% - var(--p)),calc(100% - var(--p)) calc(100% - var(--p)),calc(100% - var(--p)) 100%,var(--p) 100%,var(--p) calc(100% - var(--p)),0 calc(100% - var(--p)),0 var(--p),var(--p) var(--p))}
#rbe-coach-dashboard button::after{inset:var(--px);background:#403058;z-index:-1}
#rbe-coach-dashboard button:hover::after,#rbe-coach-dashboard button:focus-visible::after{background:#62478c}
#rbe-coach-dashboard button:active{transform:translate(calc(-1 * var(--px)),var(--px));filter:drop-shadow(0 0 transparent)}
#rbe-coach-dashboard .coach-short{display:none}
#rbe-coach-dashboard .coach-status{position:absolute;inset:0;padding:5px;background:#17152e;color:#ffdc8a;font-size:10px;white-space:normal;text-align:center;pointer-events:none}
#rbe-coach-dashboard .coach-status:empty{display:none}
#rbe-coach-dashboard.compact .coach-full{display:none}#rbe-coach-dashboard.compact .coach-short{display:inline}
`;doc.head.appendChild(css);
  strip=doc.createElement('nav');strip.id='rbe-coach-dashboard';strip.hidden=true;strip.setAttribute('aria-label','Coach Mode tools');
  for(const event of ['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend','click','keydown','keyup'])strip.addEventListener(event,e=>e.stopPropagation());
  doc.body.appendChild(strip);
  header=doc.createElement('nav');header.id='rbe-coach-top';header.hidden=true;
  header.setAttribute('aria-label','Coach Mode broadcasts');
  for(const event of ['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend','click'])header.addEventListener(event,e=>e.stopPropagation());
  doc.body.appendChild(header);
 }
 function hide(){if(strip)strip.hidden=true;if(header)header.hidden=true;}
 function render(items,side){
  const next=side+':'+items.map(x=>x.id).join(',');
  if(signature===next)return;
  signature=next;strip.replaceChildren();header.replaceChildren();
  function top(label,open){
   const b=doc.createElement('button');b.textContent=label;b.type='button';
   b.onclick=()=>{if(activeSide()===side&&open()!==false)hide();};header.appendChild(b);
  }
  const studioTool=items.find(t=>t.id==='studio');
  const showTool=items.find(t=>t.id==='gameday');
  const split=!!studioTool;
  if(split){
   top('PLAYBOOK',()=>root.RBUPlaybooks?.show?.());
   top('STUDIO',studioTool.open);
   const title=doc.createElement('span');title.textContent='RETRO BOWL EXPANSION';header.appendChild(title);
   if(showTool)top('GAMEDAY',showTool.open);
   else top('CITY',()=>root.RBEWorldView?.open?.());
   top('AWARDS',()=>root.RBUTrophyRoom?.awards?.(side));
  }
  for(const item of items){
   if(split&&(item===showTool||item===studioTool||(!showTool&&item.id==="world")))continue;
   const b=doc.createElement('button');b.type='button';b.setAttribute('aria-label',item.label);
   for(const [cls,label] of [['coach-full',item.label],['coach-short',item.short]]){const span=doc.createElement('span');span.className=cls;span.textContent=label;b.appendChild(span);}
   b.addEventListener('click',()=>{
    if(activeSide()!==side)return;
    try{if(item.available()&&item.open()!==false){hide();return;}}catch(e){console.warn('[RBE] Coach tool could not open',e);}
    if(status)status.textContent='NOT AVAILABLE IN THIS WEEK';
   });strip.appendChild(b);
  }
  status=doc.createElement('span');status.className='coach-status';status.setAttribute('role','status');strip.appendChild(status);
 }
 function update(){
  if(ticker&&room()!=='rm_game'&&root.g_pBuiltIn?.room!==17)ticker.hidden=true;
  const league=liveLeague();
  if(league!==lastLeague || Date.now()-lastRead>=2000){
   lastLeague=league;
   lastRead=Date.now();
   try{updateTicker();}catch(_){if(ticker)ticker.hidden=true;}
  }
  const side=activeSide();if(!side){hide();return;}
  const canvas=doc.querySelector?.('canvas#canvas')||doc.querySelector?.('canvas');
  const rect=canvas?.getBoundingClientRect?.();if(!rect||rect.width<200||rect.height<160){hide();return;}
  const items=tools(side);if(!items.length){hide();return;}
  const master=root.RBC27.master();
  const stamp=[root.RBC27Saves?.active?.(),master.gmlmyteam_id,master.gmlyear,master.gmlweek,side].join('/');
  if(historyStamp!==stamp&&root.RBUTrophyRoom?.capture){root.RBUTrophyRoom.capture(master);historyStamp=stamp;}
  if(!strip)install();
  render(items,side);
  strip.style.pointerEvents='auto';
  strip.style.overflowX='auto';
  strip.style.justifyContent='safe center';
  strip.style.scrollbarWidth='none';
  strip.style.left=(rect.left+rect.width/2)+'px';
  // Anchor to the top edge of the native bottom buttons in GUI units.
  const gui=Number(root.display_get_gui_height?.())||270;
  let edge=gui*.86;
  try{
   const buttons=root.GetWithArray(root.YYASSET_REF(0x14))||[];
   const ys=Array.from(buttons).filter(b=>b&&b.visible!==false&&!b.marked&&b.y>gui*.76&&b.y<gui*.95).map(b=>Number(b.y));
   const row=ys.filter(y=>ys.filter(other=>Math.abs(other-y)<=2).length>=2);
   if(row.length)edge=Math.max(...row);
  }catch(_){}
  const scale=rect.height/gui, height=Math.floor(20*scale);
  strip.style.top=Math.round(rect.top+edge*scale-height-scale)+'px';
  strip.style.width=Math.floor(rect.width*.98)+'px';
  strip.style.height=height+'px';
  const px=Math.max(1,Math.round(scale));
  const lower=items.filter(t=>!header.children.length||!['studio','gameday',...(side==='nfl'?['world']:[])].includes(t.id));
  const available=rect.width*.98-(lower.length*10+4)*px;
  const fit=key=>available/(lower.reduce((n,item)=>n+item[key].length,0)*1.06);
  const compact=fit('label')<Math.max(10,scale*3.8);
  strip.className=compact?'compact':'';
  const font=Math.max(9,Math.floor(Math.min(scale*6,fit(compact?'short':'label'))));
  strip.style.setProperty?.('--px',px+'px');
  strip.style.setProperty?.('--coach-font',font+'px');
  header.hidden=!header.children.length;
  if(!header.hidden){
   Object.assign(header.style,{left:(rect.left+rect.width*.13)+'px',width:rect.width*.74+'px',top:rect.top+rect.height*.012+'px',height:rect.height*.102+'px'});
   const u=Math.min(rect.width/480,scale);
   header.style.setProperty?.('--title',u*8+'px');
   header.style.setProperty?.('--small',u*5+'px');
   header.style.setProperty?.('--border',Math.max(1,Math.round(u*1.3))+'px');
  }
  strip.hidden=false;
 }
 root.RBECoachDashboard={coachSide,activeSide,tools,update,weeklyGames,result,tickerBottomOffset};
 if(doc?.body&&root.setInterval){update();timer=root.setInterval(update,250);root.addEventListener?.('pagehide',()=>{root.clearInterval?.(timer);hide();});}
})(window);
