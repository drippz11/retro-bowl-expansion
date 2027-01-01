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
    add(week,league.team(game.away),league.team(game.home),game.a,game.h,
     game.away===state.user||game.home===state.user);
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
   const user=[away,home].some(team=>Number(read(team,'uid'))===Number(master.gmlmyteam_id));
   add(week,read(away,'name'),read(home,'name'),read(game,'away_score'),read(game,'home_score'),user,read(home,'stadium'));
  }
  return games;
 }
 function result(game){
  if(game.final)return game.away+' '+game.a+'  •  '+game.home+' '+game.h+'   FINAL';
  return game.away+'  AT  '+game.home+'   •   UPCOMING';
 }
 function saturday(games){
  const dialog=doc.createElement('dialog');
  dialog.id='rbe-saturday';
  dialog.setAttribute('aria-label','College GameDay');
  function el(parent,tag,text,cls){
   const e=doc.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;
   parent.appendChild(e);return e;
  }
  function action(parent,text,fn){const b=el(parent,'button',text);b.onclick=fn;return b;}
  el(dialog,'style',`
  #rbe-saturday{padding:0;border:0;width:100vw;height:100dvh;max-width:none;max-height:none;background:#101329;color:white;font:clamp(9px,min(1.3vw,2.4vh),24px)/1.3 RBUBoot,monospace;text-align:center;overflow:auto}
  #rbe-saturday[open]{display:flex;flex-direction:column;justify-content:center}
  #rbe-saturday button{cursor:pointer;background:#392958;color:white;border:.18em solid white;font:inherit;padding:.55em;text-transform:uppercase;box-shadow:-.15em .15em #646578}
  #rbe-saturday button:hover,#rbe-saturday button:focus-visible{background:#665390}
  #rbe-saturday .set{position:relative;width:min(100vw,188vh);height:min(39vw,65vh);margin:0 auto;flex:none}
  #rbe-saturday canvas{width:100%;height:100%;image-rendering:pixelated}
  #rbe-saturday .signs{position:absolute;inset:auto 0 3%;display:flex;justify-content:space-around}
  #rbe-saturday .signs button{width:17%;padding:.25em;animation:rbePop .32s steps(5) backwards;overflow:hidden}
  #rbe-saturday .signs small{display:block;color:#ffdd75;background:#101329;padding:.14em;margin-bottom:.25em}
  #rbe-saturday .bar{display:flex;align-items:center;justify-content:center;gap:1.5%;padding:1vh;background:#1c2141}
  #rbe-saturday .match{background:#070d20;color:white;font-size:1.25em;border-left:.5em solid #ffce49;text-transform:uppercase}
  #rbe-saturday .reason{color:#ffdc79;min-height:2.7em;display:grid;place-items:center;padding:0 1em}
  #rbe-saturday .list{position:absolute;inset:0;overflow:auto;background:#101329;padding:3%}
  #rbe-saturday .list button{display:block;width:100%;margin:.5em 0}
  @keyframes rbePop{from{transform:translateY(50%);opacity:0}}
  @media(prefers-reduced-motion:reduce){#rbe-saturday .signs button{animation:none}}
  `);
  const stage=el(dialog,'div','','set'),canvas=el(stage,'canvas'),signs=el(stage,'div','','signs');
  canvas.width=480;canvas.height=186;
  const c=canvas.getContext('2d'),match=el(dialog,'div','','bar match'),reason=el(dialog,'div','','reason');
  reason.setAttribute('aria-live','polite');
  const controls=el(dialog,'div','','bar'),list=el(dialog,'div','','list');list.hidden=true;
  const last=weeklyGames('college',-1).filter(g=>g.final);
  const slate=[...games].sort((a,b)=>Number(b.user)-Number(a.user));
  const names=['COLE','MAYA','NICO','DEE','REX'],picks=new Map();
  let index=0,speaker=2,frame=0,timer,teams,colors;
  const ink='#101229',white='#fff9e9',gold='#ffd14e';
  function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function title(text,x,y,size,color){c.font=size+'px RBUBoot,monospace';c.fillStyle=color;c.textAlign='center';c.fillText(text,x,y);}
  function paint(){
   const t=frame++;
   box(0,0,480,186,'#68b9dc');
   for(let i=0;i<7;i++){
    const x=(i*85+Math.floor(t/6))%550-55;
    box(x,9+i%3*6,48,4,'#c9eafa');box(x+9,5+i%3*6,21,5,'#c9eafa');
   }
   for(let i=0;i<24;i++){
    const h=7+i*13%23;
    box(i*21,44-h,20,h,'#4382a1');
    for(let j=0;j<4;j++)box(i*21+2+j*5,47-h,2,3,'#8bc6d4');
   }
   for(const x of [15,440]){
    box(x+11,12,3,40,ink);box(x,6,26,12,ink);
    for(let i=0;i<10;i++)box(x+2+i%5*5,8+Math.floor(i/5)*5,3,3,white);
   }
   box(0,40,480,49,ink);
   for(let i=0;i<8;i++)for(let j=0;j<96;j++){
    const r=(j*41+i*29+i*j)%97,x=j*5,y=43+i*5-Number((t+r)%11<3);
    box(x,y,4,4,[colors[Number(j>47)],'#e8e1c9','#444963','#242949',gold][r%5]);
    box(x+1,y-1,2,2,r%3?'#edb783':'#9f6047');
   }
   box(0,84,480,53,'#368448');
   for(let i=0;i<12;i++)box(i*42,85,2,49,'#bbdba1');
   for(const x of [6,400]){
    box(x,23,74,16,ink);title('GO '+short(teams[Number(x>90)]),x+37,34,7,white);
   }
   for(let i=0;i<5;i++){
    const x=48+i*96,y=44+Math.abs(2-i)*3+Number((t+i*3)%16<5);
    const skin=['#94553c','#efad7c','#c58456','#72402f','#f4c89e'][i],hair=['#e4e5e7','#6e3129','#24192c','#211725','#bf572e'][i],suit=['#732d49','#13675f','#d2bc9c','#28365b','#633b94'][i];
    box(x-32,y+35,64,45,ink);box(x-27,y+31,54,46,ink);box(x-30,y+38,60,40,suit);box(x-25,y+33,50,42,suit);
    for(let k=0;k<11;k++)box(x-11+k,y+33+k*2,22-k*2,2,white);
    box(x-2,y+35,4,14,i%2?gold:'#a32f49');box(x-6,y+24,12,10,skin);
    box(x-15,y,30,29,ink);box(x-13,y+1,26,26,skin);box(x-15,y-2,30,9,hair);box(x-10,y-5,17,4,hair);
    if(i===1||i===3){box(x-17,y+1,5,30,hair);box(x+12,y+1,5,30,hair);}
    for(const d of [-8,4]){
     box(x+d,y+10,5,1,hair);
     if((t+i*5)%39!==1){box(x+d,y+12,5,5,white);box(x+d+2,y+13,2,4,ink);}
    }
    if(i===0)box(x-13,y+21,26,7,hair);
    box(x-4,y+21,9,speaker===i&&t%4<2?4:1,'#60293a');
    box(x-17,y+12,4,9,ink);box(x-15,y+20,9,1,ink);
    for(const d of [-1,1]){
     const lift=speaker===i&&d===1?Math.floor((1+Math.sin(t*.4))*5):0;
     box(x+d*17-6,y+55-lift,12,16+lift,ink);box(x+d*17-5,y+56-lift,10,13+lift,suit);
     box(x+d*13-5,y+61-lift,10,7,skin);
    }
   }
   for(let k=0;k<48;k++){
    const y=107+Math.floor(k*k/140);
    box(235-k*5,y,10,80,ink);box(235+k*5,y,10,80,ink);
    for(const d of [-1,1]){box(235+d*k*5,y+3,10,3,'#8790a9');box(235+d*k*5,y+13,10,2,gold);}
   }
   box(173,106,134,35,gold);box(175,108,130,31,'#262449');
   title('COLLEGE',240,119,8,gold);title('GAMEDAY',240,134,13,white);
   box(192,6,96,17,ink);box(195,9,25,11,'#e73c50');title('LIVE',208,17,5,white);title('WEEK '+slate[index].week,252,18,7,white);
  }
  function short(team){return team.toUpperCase().split(/\s+/).map(w=>w[0]).join('').length>1?team.toUpperCase().split(/\s+/).map(w=>w[0]).join('').slice(0,4):team.toUpperCase().slice(0,4);}
  function show(i){
   list.hidden=true;index=(i+slate.length)%slate.length;
   const game=slate[index];teams=[game.away,game.home];colors=['#483091','#056254'];
   match.textContent=game.final?result(game):teams.join('  AT  ')+(game.venue?' • '+game.venue:'');
   signs.replaceChildren();controls.replaceChildren();
   const stats=teams.map(team=>{
    const g=last.find(g=>g.home===team||g.away===team);
    return !g?null:g.home===team?[g.h,g.a]:[g.a,g.h];
   });
   const measures=[v=>v[0],v=>-v[1],v=>v[0]-v[1],v=>v[0]>v[1]?1:0,v=>v[0]-v[1]+Number(v===stats[1])*3];
   const why=['points scored','fewest points allowed','scoring margin','winning form','margin plus a three-point home edge'];
   names.forEach((name,n)=>{
    const [a,h]=stats.map(v=>v&&measures[n](v));
    const even=a==null||h==null||a===h;
    const choice=even?n%2:Number(h>a);
    const b=action(signs,'',()=>{
     speaker=n;reason.textContent=name+' • '+teams[choice]+' • '+(even?'Personal pick. No clear edge in last week’s results.':'Last week’s '+why[n]+' • '+stats.map(v=>v.join('–')).join(' / '));
    });
    b.style.background=colors[choice];b.style.animationDelay=n*.09+'s';
    el(b,'small',name);el(b,'span',short(teams[choice]));b.setAttribute('aria-label',name+' picks '+teams[choice]);
   });
   reason.textContent='GAME '+(index+1)+' / '+slate.length+' • '+(picks.has(index)?'YOUR PICK • '+picks.get(index):'TAP A SIGN FOR THE ANALYSIS');
   action(controls,'BACK',()=>dialog.close());
   action(controls,'ALL GAMES',()=>{
    if(!list.childElementCount){
     action(list,'BACK TO DESK',()=>list.hidden=true);
     slate.forEach((g,j)=>action(list,result(g),()=>show(j)));
    }
    list.hidden=false;
   });
   action(controls,'PREV',()=>show(index-1));
   if(!game.final)teams.forEach(team=>action(controls,'PICK '+short(team),()=>{picks.set(index,team);reason.textContent='YOUR PICK • '+team;}));
   action(controls,'NEXT',()=>show(index+1));paint();
  }
  dialog.addEventListener('close',()=>{root.clearInterval(timer);dialog.remove();});
  doc.body.appendChild(dialog);dialog.showModal();show(0);
  if(!root.RBEFeatureHub?.lowEffects&&!root.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
   timer=root.setInterval(()=>{if(!doc.hidden&&list.hidden)paint();},100);
  return true;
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
   ticker.style.cssText='position:fixed;bottom:0;left:0;right:0;z-index:29;pointer-events:none;background:linear-gradient(105deg,#99243b 0 16%,#0b1529 16%);border-top:2px solid #ffcc65;color:white;font:clamp(9px,1.15vw,15px)/1.7 RBUBoot,monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center';
   doc.body.appendChild(ticker);
  }
  const bug=doc.getElementById('rbc-scorebug')?.getBoundingClientRect?.();
  ticker.style.bottom=bug?.height&&bug.top>root.innerHeight/2?Math.max(0,root.innerHeight-bug.top)+'px':'0px';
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
   side==='college'?{id:'gameday',label:'COLLEGE GAMEDAY',short:'GAMEDAY',available:()=>!!root.RBUCollegeGameDay?.show,open:()=>root.ds_list_size?studio(side,true):root.RBUCollegeGameDay.show()}:null,
   {id:'studio',label:'STUDIO UPDATES',short:'STUDIO',available:()=>!!root.RBUGameStudio,open:()=>studio(side,false)},
   {id:'uniforms',label:'UNIFORMS',short:'KITS',available:()=>!!root.RBUUniformDesigner?.show,open:()=>root.RBUUniformDesigner.show()},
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
#rbe-coach-top{position:fixed;z-index:30;background:#351e64;display:grid;grid-template-columns:1fr 1fr 3.6fr 1fr 1fr;gap:1%;align-items:center;text-align:center;color:white;font:var(--title) RBUBoot,monospace}
#rbe-coach-top[hidden]{display:none!important}
#rbe-coach-top button{background:#39295a;border:var(--border) solid white;box-shadow:calc(-1 * var(--border)) var(--border) #666;color:white;font:var(--small) RBUBoot,monospace;padding:0;height:72%;cursor:pointer}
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
 root.RBECoachDashboard={coachSide,activeSide,tools,update,weeklyGames,result};
 if(doc?.body&&root.setInterval){update();timer=root.setInterval(update,250);root.addEventListener?.('pagehide',()=>{root.clearInterval?.(timer);hide();});}
})(window);
