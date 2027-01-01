/* Offline broadcast presentation: independent visual treatments using native match snapshots.
 * No control, clock, player or score mutation. No network logos or music copied.
 */
(function(root){
 'use strict';
 const profiles={
  cw:['CW','#181818','#ff5a12','slide'],abc:['ABC','#142c56','#bcd7ff','slide'],espn:['ESPN','#8e1024','#fff','slash'],fox:['FOX','#172d53','#f5d148','split'],cbs:['CBS','#174376','#a9dbff','zoom'],nbc:['NBC','#35234d','#edc9ff','wipe'],tnt:['TNT','#333941','#e9cb8f','slam'],usa:['USA','#672030','#ffb8ad','rise'],flosports:['FLOSPORTS','#0c4e4c','#7cf4c5','slide'],swactv:['SWAC TV','#64203a','#f9c44e','split'],cfp:['PLAYOFF','#262119','#efcb77','zoom'],nflespn:['MONDAY NIGHT','#8f1d13','#e1d4cd','slash'],nflfox:['FOX PRO','#172844','#eed266','slam'],nflnbc:['SUNDAY NIGHT','#211c48','#e2dcff','wipe'],nfltnf:['THURSDAY NIGHT','#124b65','#9ee6ff','slide'],nflnetflix:['HOLIDAY FOOTBALL','#800f19','#ffeded','zoom'],
  'classic-1990s':['90s CLASSIC','#1a1a1a','#edbb55','split'],'classic-2000s':['00s CLASSIC','#30415a','#d8eaff','wipe'],'classic-2010s':['10s CLASSIC','#182031','#f2c84b','slam'],
  'sec-style':['SEC-INSPIRED','#173e70','#ffcf47','rise'],'big-ten-style':['BIG TEN-INSPIRED','#00496e','#87deff','slash'],'acc-style':['ACC-INSPIRED','#1d315a','#d7e4ff','zoom']
 };
 let lastBallState=null, nativeResults=new Map(), nativeState=null, active=null, sequence=0; let enabled=true,liteMode=false,layer=null,match=null,previous=null,shownUntil=0,seenIntro=false,pendingScore=null,injuryConditions=new Map(),nextInjuryPoll=0; const keys=Object.keys(profiles);
 const text=t=>String(t??'').slice(0,80);
 const team=t=>text(t?.name||t?.code||'TEAM').toUpperCase();
 function activeGame(game){
  const league=[root.RBC27CFL,root.RBC27UFL].find(l=>l?.activeMatch?.());
  return league?league.scoreboard(game):game;
 }
 // SIMPLE scorebug mode (and some mobile layouts) leaves inspect().game null.
 // The native controller still has the real teams and score, so build a
 // read-only snapshot from it instead of letting the old native banner return.
 function controllerGame(c){
  const teams=c?.gmlteam;
  if(!Array.isArray(teams)||teams.length<2||!teams[0]||!teams[1])return null;
  const read=(team,key)=>{
   try{
    if(typeof root.ds_map_find_value==='function'){const value=root.ds_map_find_value(team,key);if(value!==undefined&&value!==null)return value;}
    if(team&&typeof team==='object'&&Object.prototype.hasOwnProperty.call(team,key))return team[key];
   }catch(_){}
   return undefined;
  };
  const side=team=>{
   const name=text(read(team,'name')||read(team,'team_name')||read(team,'nickname')||read(team,'tla')||'TEAM');
   const code=text(read(team,'tla')||read(team,'abbr')||read(team,'code')||name.slice(0,3)).toUpperCase();
   const raw=read(team,'color')||read(team,'primary_color')||read(team,'main_color');
   const color=typeof raw==='string'&&/^#[0-9a-f]{6}$/i.test(raw)?raw:null;
   return {name,code,color};
  };
  const scores=Array.isArray(c.gmlteam_score)?c.gmlteam_score:null;
  const awayScore=Number(scores?.[0]??c.awayScore??c.gmlaway_score),homeScore=Number(scores?.[1]??c.homeScore??c.gmlhome_score);
  if(!Number.isInteger(awayScore)||awayScore<0||!Number.isInteger(homeScore)||homeScore<0)return null;
  return {away:side(teams[0]),home:side(teams[1]),awayScore,homeScore,scorebug:text(c.gmlscorebug||'')};
 }
 function gameFrom(c){
  const live=root.RBCScorebug?.inspect?.()?.game;
  const scoreGame=live?activeGame(live):null;
  if(scoreGame?.away&&scoreGame?.home)return scoreGame;
  const fallback=controllerGame(c);
  if(!fallback)return null;
  const leagueGame=activeGame(fallback);
  return leagueGame?.away&&leagueGame?.home?leagueGame:fallback;
 }
 function create(){
  const e=root.document.createElement('div');e.hidden=true;e.id='rbu-broadcast-presentation';e.setAttribute('aria-live','off');
  Object.assign(e.style,{position:'fixed',left:'50%',transform:'translateX(-50%)',top:'8%',width:'min(78vw,640px)',zIndex:'2147482999',pointerEvents:'none',fontFamily:'RBUBoot,monospace',color:'white',textAlign:'center',boxSizing:'border-box',border:'2px solid white',boxShadow:'0 6px 18px #000b',padding:'10px',overflow:'hidden'});
  root.document.body.appendChild(e);return e;
 }
 function hide(){restoreBugMotion();if(layer)layer.hidden=true;shownUntil=0;active=null;}
 function add(line,size,color){const d=root.document.createElement('div');d.textContent=line;Object.assign(d.style,{fontSize:size,color,letterSpacing:'.04em',margin:'5px 0',overflowWrap:'anywhere'});layer.appendChild(d);}
 const moves={rise:[{opacity:0,translate:'0 35px'},{opacity:1,translate:'0 0'}],slide:[{opacity:0,translate:'-100px 0'},{opacity:1,translate:'0 0'}],slash:[{opacity:0,clipPath:'polygon(0 0,0 0,0 100%,0 100%)'},{opacity:1,clipPath:'polygon(0 0,100% 0,100% 100%,0 100%)'}],split:[{opacity:0,scale:'.3 1'},{opacity:1,scale:'1 1'}],zoom:[{opacity:0,scale:'.7'},{opacity:1,scale:'1'}],wipe:[{opacity:0,clipPath:'inset(0 0 100% 0)'},{opacity:1,clipPath:'inset(0)'}],slam:[{opacity:0,translate:'0 -45px'},{opacity:1,translate:'0 0'}]};
 function scoreFlash(id,points,color){
  if(root.RBEFeatureHub?.lowEffects)return;
  if(!points||root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)return;
  try{
   const looks={
    espn:['linear-gradient(105deg,transparent 28%,'+color+'cc 48%,#ffffff55 50%,transparent 72%)','translateX(-100%)','translateX(100%)'],
    abc:['radial-gradient(circle at 50% 60%,transparent 30%,'+color+'aa 55%,transparent 75%)','scale(.4)','scale(1.7)'],
    fox:['repeating-linear-gradient(115deg,transparent 0 28px,'+color+'bb 28px 60px,transparent 60px 88px)','translateY(-100%)','translateY(100%)'],
    nflfox:['repeating-linear-gradient(115deg,transparent 0 28px,'+color+'bb 28px 60px,transparent 60px 88px)','translateY(-100%)','translateY(100%)'],
    cbs:['linear-gradient(180deg,transparent 38%,#ffffff40 50%,transparent 62%)','translateX(-100%)','translateX(100%)'],
    nbc:['linear-gradient(90deg,#f5c51855 0 16%,#f08a2455 16% 33%,#e23b3b55 33% 50%,#7a4bd155 50% 66%,#2a7de155 66% 83%,#2fb36b55 83% 100%)','scaleY(0)','scaleY(1)'],
    nflnbc:['linear-gradient(90deg,#f5c51855 0 16%,#f08a2455 16% 33%,#e23b3b55 33% 50%,#7a4bd155 50% 66%,#2a7de155 66% 83%,#2fb36b55 83% 100%)','scaleY(0)','scaleY(1)'],
    'sec-style':['linear-gradient(105deg,transparent 25%,#ffce4599 50%,transparent 75%)','translateX(-100%)','translateX(100%)'],
    cfp:['radial-gradient(circle at 50% 55%,#efcb7799 0%,transparent 60%)','scale(.5)','scale(1.8)'],
    tnt:['linear-gradient(105deg,transparent 25%,#e9cb8f88 50%,transparent 75%)','translateX(100%)','translateX(-100%)'],
    cw:['linear-gradient(105deg,transparent 30%,#ff5a12aa 50%,transparent 70%)','translateX(-100%)','translateX(100%)'],
    'big-ten-style':['linear-gradient(105deg,transparent 30%,#8de3ff88 50%,transparent 70%)','translateY(100%)','translateY(-100%)'],
    'acc-style':['linear-gradient(105deg,transparent 30%,#ff8a2a88 50%,transparent 70%)','translateX(-100%)','translateX(100%)'],
    nfltnf:['linear-gradient(105deg,transparent 25%,#9ee6ff88 50%,transparent 75%)','translateX(100%) skewX(-12deg)','translateX(-100%) skewX(-12deg)'],
    nflnetflix:['linear-gradient(105deg,transparent 25%,#ff334488 50%,#ffffff44 52%,transparent 75%)','translateX(-100%)','translateX(100%)'],
    swactv:['linear-gradient(105deg,transparent 28%,#f4d47999 50%,transparent 72%)','translateY(100%)','translateY(-100%)'],
    flosports:['linear-gradient(105deg,transparent 28%,#37ecb099 50%,transparent 72%)','translateX(-100%)','translateX(100%)'],
    usa:['linear-gradient(105deg,transparent 28%,#ffffff88 50%,#d6282888 54%,transparent 75%)','translateX(-100%)','translateX(100%)']
   };
   const l=looks[id]||['linear-gradient(105deg,transparent 30%,'+color+'bb 50%,transparent 70%)','translateX(-100%)','translateX(100%)'];
   const f=root.document.createElement('div');f.setAttribute('aria-hidden','true');
   Object.assign(f.style,{position:'fixed',inset:'0',pointerEvents:'none',zIndex:'2147482997',background:l[0],opacity:'.55'});
   root.document.body.appendChild(f);
   const a=f.animate?.([{transform:l[1],opacity:'.7'},{transform:l[2],opacity:'0'}],{duration:id==='abc'||id==='cfp'?'620':'520',easing:'cubic-bezier(.2,.6,.2,1)'});
   if(a&&a.finished)a.finished.then(()=>f.remove(),()=>f.remove());else if(typeof root.setTimeout==='function')root.setTimeout(()=>f.remove(),720);
  }catch(_){}
 }
 function family(id){
  if(id==='nbc'||id==='nflnbc'||id==='cbs'||id==='cfp'||id==='nflnetflix')return 'cinematic';
  if(id.startsWith('classic-'))return 'retro';
  if(['fox','nflfox','tnt','swactv','sec-style'].includes(id))return 'split';
  return 'ribbon';
 }
 // Native ball states, independent of commentary audio and score changes.
 function resultEvent(state,previous,down,kicking,side,holderName){
  if(state===previous||![0,1].includes(side))return null;
  const kind=({7:'incomplete',9:'interception',11:'sack',12:'safety',13:'fumble',15:down===6?'extra-point-missed':'field-goal-missed'})[state]||(state===14&&down===6?'extra-point':null);
  if(!kind)return null;
  if((state===14||state===15)&&!kicking)return null;
  return {side:state===9||state===12?1-side:side,kind,name:holderName||''};
 }
 function scoreEvent(previous,scores,play){
  const d=scores.map((v,i)=>v-previous[i]),side=d[0]>0&&d[1]===0?0:d[1]>0&&d[0]===0?1:-1;
  if(side<0)return null;
  if(d[side]===6)return {side,kind:'td'};
  if(d[side]===3)return {side,kind:'field-goal'};
  if(d[side]===2&&play?.kind==='conversion'&&play.side===side)return {side,kind:'conversion'};
  return null;
 }
 function message(kind,g,side,play){
  const t=side===0?g.away:g.home;
  const compatible=play&&play.side===side&&(play.native===true|| (kind==='td'?['run','catch'].includes(play.kind):play.kind===kind));
  const p=compatible?play:null;
  const yards=Number.isInteger(p?.yards)&&p.yards>0?p.yards:null;
  const events={'halftime':['HALFTIME',g.awayScore+' – '+g.homeScore],'final':['FINAL',g.awayScore+' – '+g.homeScore],'out-of-bounds':['OUT OF BOUNDS','CLOCK STOPPED'],'first-down':['FIRST DOWN','CHAINS MOVE'],'turnover':['TURNOVER','CHANGE OF POSSESSION'],'conversion-missed':['2-POINT CONVERSION','NO GOOD'],'incomplete':['INCOMPLETE PASS','PASS NOT COMPLETED'],'interception':['INTERCEPTION','DEFENSE TAKES POSSESSION'],'sack':['SACK','QUARTERBACK BROUGHT DOWN'],'safety':['SAFETY','TWO POINTS'],'fumble':['FUMBLE','LOOSE FOOTBALL'],'field-goal-missed':['FIELD GOAL','NO GOOD'],'extra-point':['EXTRA POINT','KICK IS GOOD'],'extra-point-missed':['EXTRA POINT','NO GOOD'],'blocked-kick':['KICK BLOCKED','SPECIAL TEAMS PLAY'],'penalty':['PENALTY','FLAG ON THE PLAY'],'fumble-recovery':['FUMBLE RECOVERY','DEFENSE RECOVERS']};
  if(events[kind])return {title:events[kind][0],detail:kind==='field-goal-missed'&&yards?yards+'-YARD ATTEMPT • NO GOOD':events[kind][1],name:p?.name||team(t),team:team(t),code:text(t?.code||t?.name||'').toUpperCase(),color:/^#[0-9a-f]{6}$/i.test(t.color||'')?t.color:null,score:g.awayScore+' – '+g.homeScore};
  const title=kind==='injury'?'INJURY UPDATE':kind==='td'?'TOUCHDOWN':kind==='field-goal'?'FIELD GOAL':'2-POINT CONVERSION';
  const detail=kind==='injury'?'INJURED PLAYER':kind==='field-goal'?(yards?yards+'-YARD FIELD GOAL':'FIELD GOAL IS GOOD'):kind==='conversion'?'CONVERSION IS GOOD':yards?yards+'-YARD '+(p.kind==='catch'?'CATCH':'RUN'):'TOUCHDOWN';
  return {title,detail,name:p?.name||team(t),team:team(t),code:text(t?.code||t?.name||'').toUpperCase(),color:/^#[0-9a-f]{6}$/i.test(t.color||'')?t.color:null,score:g.awayScore+' – '+g.homeScore};
 }
 function node(txt,css){const e=root.document.createElement('div');e.textContent=txt;Object.assign(e.style,css);return e;}
 function collegeDock(){
  const bug=root.document?.querySelector?.('canvas#rbc-scorebug');
  const r=bug?.getBoundingClientRect?.(),vw=root.innerWidth;
  if(!r||!Number.isFinite(r.bottom)||!Number.isFinite(r.left)||r.width<100||r.height<10||!Number.isFinite(vw))return null;
  const field=root.document?.getElementById?.('canvas')?.getBoundingClientRect?.();
  const usable=field?.width>260?Math.min(vw,field.width):vw;
  // Float above the field edge like a television score graphic, with a wider
  // mobile proportion so scores and down-distance remain readable.
  const width=Math.min(980,Math.max(220,usable*(usable<650?.92:.55)));
  const height=Math.max(32,Math.min(63,r.height*.9));
  const inset=usable<650?Math.max(5,height*.25):Math.max(16,Math.min(52,(field?.height||root.innerHeight||r.bottom)*.064));
  const bottom=Math.min(r.bottom,(Number.isFinite(root.innerHeight)?root.innerHeight:r.bottom))-inset;
  return {width,height,left:Math.max(2,Math.min(r.left+(r.width-width)/2,vw-width-2)),top:Math.max(0,bottom-height),bottom};
 }
 // Original CW-inspired motion treatment, aligned to the live native scorebug.
 // This is not a claim that CW broadcasts use this exact event sequence.
 function cwResult(kind,g,side,m,color,dock){
  const routine=['out-of-bounds','incomplete','sack','first-down','turnover'].includes(kind);
  const points=({td:6,'field-goal':3,conversion:2,'extra-point':1,safety:2})[kind];
  const height=routine?30:Math.min(68,Math.max(40,dock.height*1.05));
  if(dock.top<height+3)return false;
  const width=routine?Math.min(dock.width,300):dock.width;
  Object.assign(layer.style,{left:(dock.left+(side===1?dock.width-width:0))+'px',top:(dock.top-height-3)+'px',bottom:'auto',width:width+'px',height:height+'px',transform:'none',border:'0',borderRadius:'5px 5px 0 0',background:'#f4f3ef',padding:'0',fontFamily:'Impact, Arial Narrow, Arial, sans-serif',textAlign:'left',boxShadow:'0 2px 6px #0006'});
  const rail=node('',{display:'grid',gridTemplateColumns:side===0?'minmax(38px,.8fr) minmax(0,4fr) minmax(38px,.8fr)':'minmax(38px,.8fr) minmax(0,4fr) minmax(38px,.8fr)',height:'100%',overflow:'hidden'});
  const brand=node('CW',{background:'#111',color:'#ff5a12',display:'grid',placeItems:'center',fontFamily:'Arial Black, Arial, sans-serif',fontWeight:'900',fontSize:'clamp(13px,2vw,24px)'});
  const mark=node(m.code,{background:color,color:'#fff',display:'grid',placeItems:'center',fontWeight:'900',fontSize:'clamp(12px,2vw,23px)',overflow:'hidden'});
  const copy=node('',{display:'flex',flexDirection:'column',justifyContent:'center',padding:'2px 7px',minWidth:'0',borderBottom:'4px solid '+color,color:'#111'});
  const title=node(m.title,{fontWeight:'900',fontSize:routine?'clamp(12px,2vw,18px)':'clamp(16px,2.8vw,32px)',lineHeight:'1',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'});
  copy.appendChild(title);
  const detail=['halftime','final'].includes(kind)?team(g.away)+' '+g.awayScore+'  •  '+team(g.home)+' '+g.homeScore:[m.name!==m.team?m.name.toUpperCase():'',m.detail!==m.title?m.detail:''].filter(Boolean).join(' • ');
  if(!routine&&detail)copy.appendChild(node(detail,{fontFamily:'Arial Narrow, Arial, sans-serif',fontWeight:'bold',fontSize:'clamp(9px,1.25vw,14px)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}));
  if(side===0){rail.appendChild(mark);rail.appendChild(copy);rail.appendChild(brand);}else{rail.appendChild(brand);rail.appendChild(copy);rail.appendChild(mark);}
  layer.appendChild(rail);layer.hidden=false;
  const duration=routine?1400:2900;
  if(!root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){
   layer.animate?.([{clipPath:'inset(100% 0 0 0)',offset:0},{clipPath:'inset(0)',offset:.13},{clipPath:'inset(0)',offset:.88},{clipPath:'inset(100% 0 0 0)',offset:1}],{duration,easing:'linear'});
   title.animate?.([{translate:side===0?'-25px 0':'25px 0',opacity:0},{translate:'0 0',opacity:1}],{duration:300,delay:160,fill:'both',easing:'ease-out'});
   if(points)mark.animate?.([{filter:'brightness(1.5)'},{filter:'brightness(1)'}],{duration:400});
  }
  shownUntil=Date.now()+duration;active={id:++sequence,profile:'cw',kind,side,points:points||0,until:shownUntil};return true;
 }
 // Shared design families follow the actual broadcast package relationships.
 // Original motion artwork; no downloaded video clips are played in-game.
 const eventPackages={
  espn:'espn',abc:'espn',cfp:'championship','sec-style':'espn','acc-style':'acc',
  fox:'fox','big-ten-style':'fox',nflfox:'fox-pro',cbs:'cbs',nbc:'nbc',nflnbc:'nbc',
  nflespn:'mnf',nfltnf:'prime',tnt:'tnt',nflnetflix:'holiday',usa:'usa',flosports:'flo',swactv:'swac'
 };
 function eventPackage(id){return eventPackages[id]||'standard';}
 function styleEvent(id,kind,color,rail,flag,copy,title,tag,side){
  const pkg=eventPackage(id),accent=profiles[id]?.[2]||'#fff';
  const score=['td','field-goal','extra-point','conversion','safety'].includes(kind);
  const familyStyle={
   espn:{bg:'linear-gradient(105deg,'+color+' 0 24%,#141419 24% 100%)',edge:'3px solid #e8e9ed',font:'Arial Black, Arial, sans-serif',motion:'slash'},
   championship:{bg:'linear-gradient(105deg,#544529,#17140e 55%,#332a19)',edge:'2px solid #d5b56d',font:'Georgia, Arial, sans-serif',motion:'split'},
   fox:{bg:'linear-gradient(110deg,'+color+' 0 25%,#111b29 25% 100%)',edge:'4px solid #f2d15b',font:'Arial Black, Arial, sans-serif',motion:'split'},
   'fox-pro':{bg:'#101722',edge:'3px solid '+color,font:'Arial Black, Arial, sans-serif',motion:'slam'},
   cbs:{bg:'linear-gradient(115deg,#123762,#10243c)',edge:'2px solid #c3def7',font:'Arial, sans-serif',motion:'zoom'},
   nbc:{bg:'linear-gradient(100deg,'+color+',#171c2e 66%)',edge:'1px solid #d5dce6',font:'Arial, sans-serif',motion:'wipe'},
   mnf:{bg:'linear-gradient(100deg,#19191d 0 23%,'+color+' 23% 100%)',edge:'3px solid #e5e6e8',font:'Arial Black, Arial, sans-serif',motion:'slash'},
   prime:{bg:'linear-gradient(110deg,#0a2334 0 24%,'+color+' 24% 100%)',edge:'2px solid #9ce9ff',font:'Arial, sans-serif',motion:'slide'},
   tnt:{bg:'radial-gradient(ellipse at 18% 50%,'+color+',#14171c 75%)',edge:'2px solid #d7d9de',font:'Arial Black, Arial, sans-serif',motion:'split'},
   acc:{bg:'linear-gradient(120deg,'+color+' 0 24%,#14294b 24%)',edge:'3px solid #bcd4f7',font:'Arial, sans-serif',motion:'slide'},
   holiday:{bg:'linear-gradient(100deg,#17171b,'+color+',#17171b)',edge:'2px solid #d4d5d9',font:'Arial Black, Arial, sans-serif',motion:'zoom'},
   usa:{bg:'#e8edf3',edge:'3px solid #174b80',font:'Arial, sans-serif',motion:'rise'},
   flo:{bg:'linear-gradient(110deg,'+color+',#102c2c)',edge:'2px solid #7cf4c5',font:'Arial, sans-serif',motion:'slide'},
   swac:{bg:'linear-gradient(110deg,'+color+',#311a25)',edge:'2px solid #f9c44e',font:'Arial Black, Arial, sans-serif',motion:'split'}
  }[pkg];
  if(!familyStyle)return profiles[id]?.[3]||'rise';
  Object.assign(layer.style,{background:familyStyle.bg,borderBottom:familyStyle.edge,fontFamily:familyStyle.font});
  layer.setAttribute('data-event-package',pkg);
  if(pkg==='fox'||pkg==='fox-pro'){title.style.fontStyle='italic';title.style.letterSpacing='.055em';flag.style.transform='skewX(-7deg)';}
  if(pkg==='cbs'){layer.style.borderRadius='7px';flag.style.borderRadius='50%';tag.style.background='#102a48';}
  if(pkg==='nbc'||pkg==='tnt'){layer.style.borderRadius=pkg==='tnt'?'28px':'15px';title.style.letterSpacing='.08em';}
  if(pkg==='prime'||pkg==='acc'){flag.style.clipPath='polygon(0 0,100% 0,86% 100%,0 100%)';tag.style.background='#102638';}
  if(pkg==='usa'){copy.style.color='#111827';for(const child of copy.children)child.style.color='#111827';}
  if(pkg==='espn'||pkg==='mnf'){title.style.fontStyle='italic';tag.style.background='#111216';}
  if(score){tag.style.color=accent;tag.style.borderLeft='2px solid #ffffff45';}
  return familyStyle.motion;
 }
 // ESPN college touchdown: reserve a wing beside the live clock instead of
 // stacking a detached banner above it. Native score data remains untouched.
 let bugMotion=null;
 function restoreBugMotion(){if(bugMotion){bugMotion.cancel?.();bugMotion=null;}}
 function espnTouchdown(g,side,m,color,dock,id){
  const bug=root.document?.querySelector?.('canvas#rbc-scorebug');
  if(!root.RBCScorebug?.build||!bug?.animate||dock.width<300||!Number.isFinite(dock.top))return false;
  if(root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)return false;
  restoreBugMotion();
  // ESPN Creative Studio reference frame: Colorado at Houston, September 2025.
  // Score remains on the opposite side; celebration fills the larger wing.
  const field=root.document?.getElementById?.('canvas')?.getBoundingClientRect?.();
  const vw=root.innerWidth,fieldLeft=Number.isFinite(field?.left)?Math.max(0,field.left):0;
  const fieldRight=Number.isFinite(field?.right)?Math.min(vw,field.right):vw;
  const span=fieldRight-fieldLeft;
  if(!Number.isFinite(span)||span<350)return false;
  const duration=3200,margin=Math.max(5,span*.023),gap=Math.max(4,span*.008);
  const available=span-margin*2-gap,scoreWidth=available*.43,wing=available-scoreWidth;
  const scale=Math.min(1,scoreWidth/dock.width),scaledWidth=dock.width*scale,scaledHeight=dock.height*scale;
  // Keep the scoreboard's aspect ratio and baseline intact.
  const scoreLeft=side===0?fieldRight-margin-scaledWidth:fieldLeft+margin;
  const left=side===0?fieldLeft+margin:scoreLeft+scaledWidth+gap;
  const width=side===0?scoreLeft-gap-left:fieldRight-margin-left;
  const top=dock.bottom-scaledHeight;
  const shift=scoreLeft+scaledWidth/2-(dock.left+dock.width/2),dy=(dock.height-scaledHeight)/2;
  Object.assign(layer.style,{left:left+'px',top:top+'px',bottom:'auto',width:width+'px',height:scaledHeight+'px',transform:'none',border:'2px solid '+color,borderRadius:'5px',background:'repeating-linear-gradient(135deg,#ffffff10 0 1px,transparent 1px 5px),linear-gradient(180deg,'+color+',#111116 57%,'+color+' 145%)',color:'#fff',fontFamily:'Arial Black, Arial, sans-serif',padding:'0',boxShadow:'inset 0 0 10px #ffffff25,0 1px 5px #0008',overflow:'visible'});
  layer.setAttribute('data-event-package','espn-touchdown-wing');
  const rail=node('',{height:'100%',display:'grid',gridTemplateColumns:side===0?'25% minmax(0,1fr)':'minmax(0,1fr) 25%',alignItems:'center',overflow:'visible'});
  const copy=node('',{height:'100%',display:'flex',flexDirection:'column',justifyContent:'center',alignItems:'center',padding:'0 4px',overflow:'hidden',minWidth:'0'});
  const name=node(m.team,{fontSize:'clamp(8px,1.25vw,16px)',fontWeight:'800',letterSpacing:'.25em',lineHeight:'1',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',maxWidth:'100%'});
  const title=node('TOUCHDOWN',{fontSize:Math.max(11,Math.min(scaledHeight*.49,width*.75/6.4))+'px',fontWeight:'900',fontStyle:'normal',letterSpacing:'-.045em',lineHeight:'1',whiteSpace:'nowrap',color:'#fff',textShadow:'0 2px 0 #82848a,0 4px 6px #0008'});
  copy.appendChild(name);copy.appendChild(title);
  const football=node('',{position:'relative',width:'78%',height:scaledHeight*1.12+'px',justifySelf:'center',background:'radial-gradient(ellipse at 35% 20%,#f0ffff,#99c9d1 40%,#30566b 80%)',border:'1px solid #b8d9e0',borderRadius:'75% 12% 75% 12% / 75% 12% 75% 12%',transform:'rotate(-12deg)',boxShadow:'inset -3px -4px 8px #183b53,0 3px 7px #0007'});
  football.appendChild(node('╫╫╫╫',{position:'absolute',left:'27%',top:'30%',color:'#f2ffff',fontFamily:'monospace',fontSize:Math.max(7,scaledHeight*.25)+'px',lineHeight:'1',transform:'rotate(-24deg)',textShadow:'0 1px 2px #214251'}));
  if(side===0){rail.appendChild(football);rail.appendChild(copy);}else{rail.appendChild(copy);rail.appendChild(football);}
  layer.appendChild(rail);layer.hidden=false;
  const pose='translate('+shift+'px,'+dy+'px) scale('+scale+')';
  bugMotion=bug.animate([{transform:'none',offset:0},{transform:pose,offset:.14},{transform:pose,offset:.85},{transform:'none',offset:1}],{duration,easing:'linear'});
  football.animate?.([{transform:'translateY(35%) rotate(-40deg)',opacity:0},{transform:'translateY(0) rotate(-12deg)',opacity:1}],{duration:420,delay:170,fill:'both',easing:'ease-out'});
  copy.animate?.([{opacity:0,translate:side===0?'18px 0':'-18px 0'},{opacity:1,translate:'0 0'}],{duration:260,delay:200,fill:'both'});
  const hidden=side===0?'inset(0 0 0 100%)':'inset(0 100% 0 0)';
  layer.animate?.([{clipPath:hidden,opacity:0,offset:0},{clipPath:'inset(0)',opacity:1,offset:.18},{clipPath:'inset(0)',opacity:1,offset:.85},{clipPath:hidden,opacity:0,offset:1}],{duration,easing:'linear'});
  shownUntil=Date.now()+duration;active={id:++sequence,profile:id,kind:'td',side,points:6,until:shownUntil};return true;
 }
 // Event composition profiles derived from the referenced broadcast packages.
 // Only ESPN's touchdown movement is documented by its designers as a micro-score.
 // Other motion paths are original recreations, not captured broadcast clips.
 const scoringLayouts={
  cw:['cw-tab','tab','white','wipe',.48,1.0,2650],
  fox:['fox-script','stack','script','split',.84,1.55,3100],
  'big-ten-style':['fox-script','stack','script','split',.84,1.55,3100],
  nflfox:['fox-nfl-type','stack','outline','slam',.53,1.25,2750],
  cbs:['cbs-insert','tab','blue','zoom',.56,1.08,2850],
  nbc:['nbc-pod','tab','silver','wipe',.48,1.08,2900],
  nflnbc:['nbc-pod','tab','silver','wipe',.48,1.08,2900],
  tnt:['tnt-stadium','stack','texture','split',.72,1.28,3000],
  nflespn:['mnf-plate','stack','metal','slash',.64,1.12,3000],
  nfltnf:['prime-wing','tab','angle','slide',.54,1.02,2900],
  nflnetflix:['netflix-holiday','tab','holiday','zoom',.52,1.05,2850],
  cfp:['cfp-championship','stack','gold','split',.70,1.35,3150],
  'acc-style':['acc-shield','tab','blue','slash',.52,1.12,2800],
  usa:['usa-insert','tab','white','rise',.53,.92,2600],
  flosports:['flo-insert','tab','angle','slide',.52,.95,2600],
  swactv:['swac-insert','stack','gold','split',.65,1.12,2750],
  espn:['espn-result','tab','metal','slash',.50,1.1,2800],
  abc:['espn-result','tab','metal','slash',.50,1.1,2800],
  'sec-style':['sec-result','tab','gold','slash',.50,1.1,2800]
 };
 function scoringLayout(id){return scoringLayouts[id]||null;}
 function nativeResultPackage(kind,g,side,m,color,dock,id){
  const spec=scoringLayout(id);
  const major=['td','field-goal','field-goal-missed','extra-point','extra-point-missed','conversion','conversion-missed','interception','fumble','safety','injury','halftime','final'];
  if(!spec||!major.includes(kind)||!root.RBCScorebug?.build)return false;
  const [label,placement,look,motion,fraction,heightFactor,duration]=spec;
  const vw=root.innerWidth,centered=['halftime','final'].includes(kind),isTD=kind==='td';
  const width=Math.min(dock.width,Math.max(120,dock.width*(centered?.9:isTD?fraction:Math.min(.65,fraction+.08))));
  const height=Math.min(90,Math.max(30,dock.height*(isTD?heightFactor:Math.min(1.1,heightFactor))));
  if(!Number.isFinite(vw)||dock.top<height+3)return false;
  const left=Math.max(0,Math.min(vw-width,centered||placement==='stack'?dock.left+(dock.width-width)/2:side===0?dock.left:dock.left+dock.width-width));
  const accent=profiles[id]?.[2]||'#fff',light=look==='white';
  const gold=look==='gold',ink=light?'#151515':'#fff';
  const backgrounds={
   white:'#f4f3ef',script:'linear-gradient(175deg,'+color+',#131a25 125%)',
   outline:'transparent',blue:'linear-gradient(105deg,#102c50,'+color+' 160%)',
   silver:'linear-gradient(180deg,#d8dce2 0 4%,#242c3d 5%,'+color+' 135%)',
   texture:'repeating-linear-gradient(115deg,#ffffff18 0 1px,transparent 2px 8px),radial-gradient(ellipse at 10% 50%,'+color+',#16191e 80%)',
   metal:'linear-gradient(180deg,#e8e9ed 0 4%,#292b31 5%,'+color+' 130%)',
   angle:'linear-gradient(115deg,'+color+' 0 22%,#122e3c 23% 100%)',
   holiday:'linear-gradient(100deg,#17171b,'+color+' 65%,#17171b)',
   gold:'linear-gradient(105deg,#221c12,'+color+' 115%)'
  };
  layer.setAttribute('data-event-package',label);
  Object.assign(layer.style,{left:left+'px',top:(dock.top-height-2)+'px',bottom:'auto',width:width+'px',height:height+'px',transform:'none',border:look==='outline'?'0':'1px solid '+(light?color:gold?'#d5b56d':accent),borderRadius:look==='silver'?'18px':look==='texture'?'15px':look==='white'?'4px 4px 0 0':'2px',background:backgrounds[look],color:ink,fontFamily:look==='white'?'Impact, Arial Narrow, sans-serif':'Arial Black, Arial, sans-serif',padding:'0',boxShadow:look==='outline'?'none':'0 3px 8px #0007',overflow:'hidden',textAlign:'left'});
  if(look==='angle')layer.style.clipPath='polygon(3% 0,100% 0,97% 100%,0 100%)';
  else layer.style.clipPath='none';
  const row=node('',{height:'100%',display:'grid',alignItems:'stretch',gridTemplateColumns:side===0?'minmax(34px,.65fr) minmax(0,3fr)':'minmax(0,3fr) minmax(34px,.65fr)'});
  const mark=node(centered?profiles[id]?.[0]||'':m.code,{display:'grid',placeItems:'center',fontSize:Math.max(10,Math.min(22,height*.32))+'px',background:look==='outline'?'transparent':color,color:'#fff',fontWeight:'900',textShadow:'0 1px 3px #000',overflow:'hidden'});
  if(look==='silver')mark.style.borderRadius='50%';
  if(look==='angle')mark.style.clipPath='polygon(0 0,100% 0,88% 100%,0 100%)';
  if(look==='texture')mark.style.background='repeating-linear-gradient(135deg,#ffffff17 0 2px,transparent 2px 11px),'+color;
  const copy=node('',{display:'flex',flexDirection:'column',justifyContent:'center',minWidth:'0',padding:'0 6px',overflow:'hidden'});
  const sub=centered?team(g.away)+' '+g.awayScore+'  •  '+team(g.home)+' '+g.homeScore:[m.name!==m.team?m.name.toUpperCase():m.team,m.detail!==m.title?m.detail:''].filter(Boolean).join(' • ');
  const title=node(m.title,{fontSize:Math.max(10,Math.min(height*(isTD?.51:.43),(width*.72)/(m.title.length*.63)))+'px',fontWeight:'900',fontFamily:look==='script'&&isTD?'Brush Script MT, cursive':look==='outline'?'Arial Black, Arial, sans-serif':'inherit',fontStyle:look==='script'||look==='outline'?'italic':'normal',letterSpacing:look==='silver'?'.10em':'-.025em',lineHeight:'1',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',textShadow:light?'none':'0 2px 3px #000a'});
  if(look==='outline'){title.style.webkitTextStroke='1px #10141c';title.style.textShadow='0 2px 4px #000';}
  const detail=node(sub,{fontFamily:'Arial, sans-serif',fontSize:Math.max(9,Math.min(14,height*.23))+'px',fontWeight:'700',color:ink,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'});
  copy.appendChild(title);if(sub)copy.appendChild(detail);
  if(side===0){row.appendChild(mark);row.appendChild(copy);}else{row.appendChild(copy);row.appendChild(mark);}
  layer.appendChild(row);layer.hidden=false;
  const ms=isTD?duration:kind==='injury'?3600:2500;
  if(!root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){
   const entry=placement==='tab'?[{clipPath:'inset(100% 0 0 0)',opacity:0},{clipPath:'inset(0)',opacity:1}]:moves[motion]||moves.rise;
   layer.animate?.([{...entry[0],offset:0},{...entry[1],offset:.15},{...entry[1],offset:.86},{...entry[0],offset:1}],{duration:ms,easing:'linear'});
   title.animate?.(look==='script'?[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}]:[{opacity:0,translate:side===0?'-12px 0':'12px 0'},{opacity:1,translate:'0 0'}],{duration:380,delay:150,fill:'both',easing:'ease-out'});
   mark.animate?.([{opacity:.3},{opacity:1}],{duration:250,delay:100,fill:'both'});
  }
  const points=({td:6,'field-goal':3,conversion:2,'extra-point':1,safety:2})[kind]||0;
  shownUntil=Date.now()+ms;active={id:++sequence,profile:id,kind,side,points,until:shownUntil};return true;
 }
 function collegeResult(kind,g,side,m,color,dock,id='espn'){
  if(kind==='td'&&['espn','abc','sec-style'].includes(id)&&espnTouchdown(g,side,m,color,dock,id))return true;
  if(nativeResultPackage(kind,g,side,m,color,dock,id))return true;
  if(id==='cw'&&cwResult(kind,g,side,m,color,dock))return true;
  const routine=['out-of-bounds','incomplete','sack','first-down','turnover'].includes(kind);
  const points=({td:6,'field-goal':3,conversion:2,'extra-point':1,safety:2})[kind];
  const height=routine?32:Math.min(92,Math.max(52,dock.height*1.45));
  if(dock.top<height+4)return false;
  const width=routine?Math.min(dock.width,310):dock.width;const profileFamily=family(id);
  Object.assign(layer.style,{left:(dock.left+(side===1?dock.width-width:0))+'px',transform:'none',top:(dock.top-height-4)+'px',bottom:'auto',width:width+'px',height:height+'px',border:'0',padding:'0',borderRadius:id==='tnt'?'24px':id==='nflnetflix'?'12px':profileFamily==='cinematic'?'8px':'0',fontFamily:'Arial, sans-serif',textAlign:'left',boxShadow:'0 4px 14px #0007',background:'linear-gradient(105deg,'+color+',#101014 75%)',overflow:'hidden'});
  if(id==='cw')Object.assign(layer.style,{background:'linear-gradient(90deg,'+color+',#171717 75%)',borderLeft:'5px solid #ff5a12',borderRadius:'0',fontFamily:'Arial Narrow, Impact, Arial, sans-serif'});
  if(id==='cbs')Object.assign(layer.style,{background:'linear-gradient(110deg,'+color+',#102c4c)',borderTop:'2px solid #d2e7fa'});
  if(id==='tnt')layer.style.background='linear-gradient(95deg,#151719,'+color+' 30%,#17191b)';
  const rail=node('',{display:'grid',height:'100%',gridTemplateColumns:routine?'5px minmax(0,1fr) auto':'minmax(62px,.8fr) minmax(0,4fr) minmax(45px,.65fr)',alignItems:'stretch'});
  const flag=node(routine?'':m.code,{display:'grid',placeItems:'center',background:'repeating-linear-gradient(135deg,#ffffff17 0 2px,transparent 2px 13px),'+color,fontSize:'clamp(14px,2vw,24px)',fontWeight:'900',letterSpacing:'.04em',textShadow:'0 1px 3px #000',overflow:'hidden'});
  const copy=node('',{display:'flex',flexDirection:'column',justifyContent:'center',minWidth:'0',padding:'3px 10px',borderTop:'3px solid '+color});
  const title=node(m.title,{fontStyle:points&&id!=='espn'?'italic':'normal',fontWeight:'900',fontSize:routine?'clamp(12px,1.7vw,18px)':'clamp(18px,3vw,38px)',lineHeight:'1',letterSpacing:'.025em',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'});
  copy.appendChild(title);
  const info=['halftime','final'].includes(kind)?team(g.away)+' '+g.awayScore+'  •  '+team(g.home)+' '+g.homeScore:[m.name!==m.team?m.name.toUpperCase():'',m.detail!==m.title?m.detail:''].filter(Boolean).join('  •  ');
  if(!routine&&info)copy.appendChild(node(info,{fontSize:'clamp(9px,1.25vw,14px)',fontWeight:'600',marginTop:'4px',color:'#e0e6ed',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}));
  const tag=node(points?'+'+points:routine?'PLAY':profiles[id]?.[0]||'CFB',{background:points?color:'#26333e',display:'grid',placeItems:'center',padding:'0 6px',fontWeight:'900',fontSize:points?'clamp(19px,3.2vw,36px)':'clamp(9px,1.2vw,13px)',textShadow:'0 1px 2px #000'});
  const motion=styleEvent(id,kind,color,rail,flag,copy,title,tag,side);
  if(side===1){rail.style.gridTemplateColumns=routine?'auto minmax(0,1fr) 5px':'minmax(45px,.65fr) minmax(0,4fr) minmax(62px,.8fr)';rail.appendChild(tag);rail.appendChild(copy);rail.appendChild(flag);}else{rail.appendChild(flag);rail.appendChild(copy);rail.appendChild(tag);}
  layer.appendChild(rail);layer.hidden=false;
  const duration=routine?1500:kind==='td'?3300:kind==='injury'?3600:2600;
  if(!root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){
   const clip=side===0?'inset(0 100% 0 0)':'inset(0 0 0 100%)';
   const enter=moves[motion]||moves.rise;layer.animate?.([{...enter[0],offset:0},{...enter[1],offset:.15},{...enter[1],offset:.88},{...enter[0],offset:1}],{duration,easing:'linear'});
   flag.animate?.([{clipPath:clip},{clipPath:'inset(0)'}],{duration:440,easing:'cubic-bezier(.2,.8,.2,1)'});
   copy.animate?.([{opacity:0,translate:'0 11px'},{opacity:1,translate:'0 0'}],{duration:280,delay:150,fill:'both'});
   if(points){tag.animate?.([{opacity:.25,scale:'.7'},{opacity:1,scale:'1.08'},{opacity:1,scale:'1'}],{duration:410,delay:220,fill:'both'});scoreFlash(id,points,color);}
  }
  shownUntil=Date.now()+duration;active={id:++sequence,profile:id,kind,side,points:points||0,until:shownUntil};
  return true;
 }
 function show(kind,g,profile,side,play){
  restoreBugMotion();
  if(!layer)layer=create();
  const [label,bg,accent,motion]=profile,id=keys.find(k=>profiles[k]===profile)||'espn',f=family(id);
  layer.replaceChildren();layer.setAttribute('data-event-package','standard');Object.assign(layer.style,{clipPath:'none',color:'#fff',left:'50%',transform:'translateX(-50%)',height:'auto',fontFamily:'RBUBoot,monospace',textAlign:'center',top:'auto',bottom:'10%',width:'min(88vw,700px)',borderRadius:'2px',padding:'0',background:'#0a111c',border:'2px solid '+accent});
  const m=message(kind,g,side,play),color=m.color||bg;
  if(play?.nativeDetail&&(!play.yards||!['td','field-goal','field-goal-missed'].includes(kind)))m.detail=play.nativeDetail;
  if(root.RBEFeatureHub?.lowEffects||liteMode){
   active=null;
   layer.textContent=[m.code,m.title,m.name,m.detail].filter(Boolean).join(' • ');
   Object.assign(layer.style,{width:'min(80vw,420px)',padding:'8px 10px',fontSize:'clamp(11px,2vw,16px)',lineHeight:'1.35'});
   layer.hidden=false;
   shownUntil=Date.now()+2000;
   return;
  }
  if(!id.startsWith('classic-')){
   const currentBug=root.document?.getElementById?.('rbu-classic-scorebug'),r=currentBug&&!currentBug.hidden?currentBug.getBoundingClientRect?.():null;
   const upstream=root.RBCScorebug?.build&&root.document?.querySelector?.('canvas#rbc-scorebug')?.getBoundingClientRect?.();
   const liveRect=r&&r.width>100&&r.height>10?r:upstream;
   const dock=liveRect&&liveRect.width>100&&liveRect.height>10?{left:liveRect.left,top:liveRect.top,width:liveRect.width,height:liveRect.height,bottom:liveRect.bottom}:collegeDock();
   if(dock&&collegeResult(kind,g,side,m,color,dock,id))return;
  }
  active=null;
  if(play?.native)m.score=''; // The official score may not have updated yet.
  const title=node(m.title,{fontSize:'clamp(13px,2.4vw,26px)',color:'#fff',fontWeight:'bold',letterSpacing:'.07em',overflowWrap:'anywhere'});
  const name=node(m.name.toUpperCase(),{fontSize:'clamp(15px,3vw,32px)',fontWeight:'bold',letterSpacing:'.02em',overflowWrap:'anywhere',color:'#fff',textShadow:'1px 2px #000'});
  const detail=node(m.detail,{fontSize:'clamp(10px,1.5vw,16px)',color:accent,overflowWrap:'anywhere'});
  const teamBlock=node(m.code,{fontSize:'clamp(13px,2.8vw,30px)',fontWeight:'bold',background:color,color:'#fff',padding:'10px 8px',display:'grid',placeItems:'center',textShadow:'1px 2px #000',overflowWrap:'anywhere'});
  const score=node(m.score,{fontSize:'clamp(14px,2.2vw,22px)',color:'#fff',fontVariantNumeric:'tabular-nums',whiteSpace:'nowrap'});
  const booth=node(label,{fontSize:'clamp(9px,1.15vw,13px)',color:accent,letterSpacing:'.12em'});
  const words=node('',{minWidth:'0',display:'grid',gap:'3px',padding:'7px 9px',alignContent:'center'});
  const scoreBox=node('',{display:'grid',alignContent:'center',gap:'4px',padding:'8px',background:'#0a111c',minWidth:'0'});
  scoreBox.appendChild(booth);scoreBox.appendChild(score);
  if(f==='cinematic'){
   // Wide two-stage lower third; night broadcasts leave the field visible.
   Object.assign(layer.style,{borderRadius:'10px',borderTop:'3px solid '+accent,background:'linear-gradient(105deg,'+color+',#101926 82%)'});
   title.style.cssText+=';padding:5px 8px;background:#0a111c99';
   layer.appendChild(title);
   const row=node('',{display:'grid',gridTemplateColumns:'minmax(58px, .65fr) minmax(0,3fr) auto',alignItems:'stretch'});
   words.appendChild(name);words.appendChild(detail);row.appendChild(teamBlock);row.appendChild(words);row.appendChild(scoreBox);layer.appendChild(row);
  }else if(f==='split'){
   Object.assign(layer.style,{border:'0',borderBottom:'4px solid '+accent,background:'linear-gradient(112deg,'+bg+' 20%,#101622 20%)'});
   const row=node('',{display:'grid',gridTemplateColumns:'minmax(64px,1fr) minmax(0,2.5fr) auto',gap:'5px',alignItems:'stretch'});
   teamBlock.appendChild(title);words.appendChild(name);words.appendChild(detail);row.appendChild(teamBlock);row.appendChild(words);row.appendChild(scoreBox);layer.appendChild(row);
  }else if(f==='retro'){
   layer.style.border='3px double '+accent;layer.style.background='#111927';
   const row=node('',{display:'grid',gridTemplateColumns:'minmax(0,1fr) auto',gap:'7px',textAlign:'left'});
   title.style.color=accent;words.appendChild(title);words.appendChild(name);words.appendChild(detail);row.appendChild(words);row.appendChild(scoreBox);layer.appendChild(row);
   layer.appendChild(node(m.team,{background:color,fontSize:'clamp(10px,1.5vw,16px)',padding:'4px'}));
  }else{
   layer.style.borderLeft='8px solid '+accent;
   layer.style.background='linear-gradient(100deg,'+bg+',#111926)';
   const row=node('',{display:'grid',gridTemplateColumns:'minmax(0,1fr) auto',alignItems:'stretch'});
   words.style.textAlign='left';words.appendChild(title);words.appendChild(name);words.appendChild(detail);row.appendChild(words);row.appendChild(scoreBox);layer.appendChild(row);
   const strap=node(m.team,{background:color,padding:'4px 8px',textAlign:'left',fontSize:'clamp(10px,1.4vw,16px)',letterSpacing:'.08em'});layer.appendChild(strap);
  }
  // Network-specific scoring treatments, using original CSS artwork.
  if(['out-of-bounds','incomplete','sack','first-down','turnover'].includes(kind)){
   // Routine outcomes are compact status straps, not field-covering animations.
   layer.replaceChildren();
   Object.assign(layer.style,{width:'min(55vw,400px)',bottom:'7%',border:'0',borderLeft:'4px solid '+accent,background:'#101720',borderRadius:'0'});
   const row=node('',{display:'flex',alignItems:'center',gap:'10px',justifyContent:'space-between',padding:'6px 10px'});
   title.style.fontSize='clamp(10px,1.6vw,16px)';row.appendChild(title);row.appendChild(booth);layer.appendChild(row);
  }
  if(kind==='td'){
   title.style.color='#fff';
   if(['espn','nflespn','abc','sec-style','acc-style'].includes(id)){
    Object.assign(layer.style,{border:'0',borderLeft:'6px solid '+accent,borderBottom:'5px solid '+color,borderRadius:'0',background:'linear-gradient(110deg,'+color+' 0%,#10131a 75%)'});
    title.style.fontStyle='italic';title.style.letterSpacing='.12em';
   }else if(['nbc','nflnbc'].includes(id)){
    Object.assign(layer.style,{border:'1px solid #b9c5d5',borderRadius:'24px',width:'min(72vw,580px)',background:'linear-gradient(90deg,'+color+',#121923 65%)'});
    title.style.letterSpacing='.18em';
   }else if(id==='cbs'){
    Object.assign(layer.style,{border:'0',borderRadius:'5px',background:'linear-gradient(90deg,'+color+',#101a29)'});
    title.style.background=color;title.style.letterSpacing='.24em';
   }else if(['fox','nflfox'].includes(id)){
    Object.assign(layer.style,{border:'0',borderBottom:'3px solid '+color,borderRadius:'0',background:'#111827'});
    title.style.fontStyle='italic';title.style.fontSize='clamp(16px,3vw,32px)';
   }else{
    layer.style.borderBottom='4px solid '+color;
   }
  }
  layer.hidden=false;
  if(!root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){
   layer.animate?.(moves[motion],{duration:380,easing:'cubic-bezier(.15,.7,.2,1)'});
   name.animate?.([{opacity:0,translate:'0 10px'},{opacity:1,translate:'0 0'}],{delay:170,duration:300,fill:'both',easing:'ease-out'});
  }
  shownUntil=Date.now()+(['out-of-bounds','incomplete','sack','first-down','turnover'].includes(kind)?1500:3400);
 }
 // Only report an actual change to the native injury marker (negative condition).
 // An already-injured player at kickoff is not a new injury.
 function scanInjuries(c,known){
  let event=null;
  for(let side=0;side<2;side++){
   try{
    const list=c.gmlteam_roster?.[side];
    if(!root.ds_exists(list,2))continue;
    for(let i=0;i<Math.min(90,root.ds_list_size(list));i++){
     const map=root.ds_list_find_value(list,i);
     if(!root.ds_exists(map,1)||!root.ds_map_exists(map,'condition'))continue;
     const condition=Number(root.ds_map_find_value(map,'condition'));
     if(!Number.isFinite(condition))continue;
     const name=[root.ds_map_find_value(map,'fname'),root.ds_map_find_value(map,'lname')].filter(v=>typeof v==='string'&&v.trim()).join(' ');
     const key=side+':'+map+':'+name,old=known.get(key);known.set(key,condition);
     if(!event&&name&&old!=null&&old>=0&&condition<0)event={side,kind:'injury',name};
    }
   }catch(_){}
  }
  return event;
 }
 // Cosmetic polling must not query engine state until the native loading overlay has finished.
 function booting(){
  const boot=root.document?.getElementById?.('rbu-boot');
  if(boot?.id!=='rbu-boot'||boot.hidden||boot.getAttribute?.('aria-hidden')==='true')return false;
  const css=root.getComputedStyle?.(boot);
  return !css||(css.display!=='none'&&css.visibility!=='hidden'&&css.opacity!=='0');
 }

 function tick(){
  if(booting())return;
  try{
   if(!enabled||!root.RBC27||root.RBC27.online()||root.RBC27CareerStart?.practice?.() || root.RBEPracticeMode?.active?.() || root.sessionStorage?.getItem?.('rbe_practice_mode') === '1'||root.RBC27H2HGameplay?.suppressScorebug){match=null;previous=null;lastBallState=null;hide();return;}
   const key=root.RBC27.controller?.();
   const g=gameFrom(key);
   if(!key||!g?.away||!g?.home){match=null;previous=null;lastBallState=null;hide();return;}
   const scores=[Number(g.awayScore),Number(g.homeScore)];
   if(scores.some(n=>!Number.isInteger(n)||n<0))return;
   const profile=profiles[activeProfile(g)]||profiles.espn;
   if(key!==match){resetMatch(key,scores);seenIntro=false;}
   if(!seenIntro){seenIntro=true;}
   else if(previous&&scores.some((v,i)=>v!==previous[i])){
    const side=scores.findIndex((v,i)=>v>previous[i]);
    const play=side>=0?root.RBUStatCommentary?.scoringPlay?.(key,side):null;
    const delta=side>=0?scores[side]-previous[side]:0;
    const compatible=play&&(delta===6?['catch','run'].includes(play.kind):delta===3?play.kind==='field-goal':delta===2&&play.kind==='conversion');
    const scoreKey=scores.join(':');
    if(!pendingScore||pendingScore.key!==scoreKey)pendingScore={key:scoreKey,at:Date.now()};
    // Native result and scorebug updates can happen on different ticks.
    if(compatible||Date.now()-pendingScore.at>=300||![2,3,6].includes(delta)){
     const event=scoreEvent(previous,scores,compatible?play:null);
     if(event){const id=event.side+':'+event.kind;if(nativeResults.has(id))nativeResults.delete(id);else show(event.kind,g,profile,event.side,compatible?play:null);}
     pendingScore=null;previous=scores;
    }
   }
   if(Date.now()>=nextInjuryPoll){
    nextInjuryPoll=Date.now()+400;
    const injury=scanInjuries(key,injuryConditions);
    if(injury&&!shownUntil&&!root.RBUPregame?.active?.())show('injury',g,profile,injury.side,injury);
   }
   // Do not cover the next live snap or leave the graphic in menus.
   const ball=root.RBDefense?.ball?.();
   if(ball&&Number(key.gmlstate)===2){
    const st=Number(ball.gmlstate);
    if(lastBallState!==null){
     const side=Number(key.gmlpossession), down=Number(key.gmldown);
     let player='';
     if(st===9||st===13||st===11){
      try{
       const holder=Number(ball.gmlholder)>0?root.GetWithArray?.(ball.gmlholder)?.[0]:null;
       if(holder&&(st===9?!holder.gmloffense:!!holder.gmloffense))player=root.RBUStatCommentary?.playerName?.(holder)||'';
      }catch(_){}
     }
     if(st===14||st===15){
      try{
       const roster=key.gmlteam_roster?.[side];
       if(roster!=null&&roster!==-4){
        const map=root.gml_Script_s_get_player_by_position_from_roster?.(key,key,10,1,roster);
        player=root.RBUStatCommentary?.playerName?.({gmlpmap:map})||'';
       }
      }catch(_){}
     }
     const evt=resultEvent(st,lastBallState,down,!!Number(key.gmlkicking),side,player);
     if(evt&&!(nativeState&&nativeState.state===st&&Date.now()-nativeState.at<3000)&&!root.RBUPregame?.active?.()){
      show(evt.kind,g,profile,evt.side,evt);
      if(!active&&(evt.kind==='incomplete'||evt.kind==='sack')){
       Object.assign(layer.style,{width:'min(62vw,420px)',bottom:'7%'});
       shownUntil=Date.now()+1700;
      }
     }
    }
    lastBallState=st;
   }else lastBallState=null;
   if(ball&&[1,2,3,5].includes(Number(ball.gmlstate))&&Number(key.gmlstate)===2&&shownUntil&&shownUntil-Date.now()<2600)hide();
   if(shownUntil&&Date.now()>shownUntil)hide();
  }catch(_){hide();}
 }
 // Called synchronously by the native result-message constructor, before its first draw.
 function nativeKind(state,title,detail,down){
  const line=(String(title)+' '+String(detail)).toUpperCase().replace(/[^A-Z0-9]+/g,' ');
  if(/^(HALFTIME|HALF TIME)\b/.test(line.trim()))return 'halftime';
  if(/^(FINAL SCORE|FINAL|END OF GAME|GAME OVER)\b/.test(line.trim()))return 'final';
  if(/\b(BLOCKED|BLOCK)\b/.test(line)&&/\b(KICK|PUNT|FIELD GOAL|EXTRA POINT|PAT)\b/.test(line))return 'blocked-kick';
  if(/\b(PENALTY|FLAG|HOLDING|PASS INTERFERENCE|OFFSIDE|FALSE START|ENCROACHMENT)\b/.test(line))return 'penalty';
  if(down===6&&[7,8,9,10,11,13].includes(state))return 'conversion-missed';
  if(/\b(OUT OF BOUNDS|OUT OF BOUND)\b/.test(line)||state===8)return 'out-of-bounds';
  if(/\b(FIRST DOWN|1ST DOWN)\b/.test(line))return 'first-down';
  if(/\b(INCOMPLETE|NO CATCH)\b/.test(line)||state===7)return 'incomplete';
  if(/\b(INTERCEPTED|INTERCEPTION)\b/.test(line)||state===9)return 'interception';
  if(/\b(SACK|SACKED)\b/.test(line)||state===11)return 'sack';
  if(/\b(SAFETY)\b/.test(line)||state===12)return 'safety';
  if(/\b(FUMBLE|FUMBLED)\b/.test(line))return /\b(RECOVER|RECOVERED|RECOVERY)\b/.test(line)?'fumble-recovery':'fumble';
  if(/\b(TURNOVER|TURNOVER ON DOWNS)\b/.test(line)||state===10)return 'turnover';
  const missed=/\b(NO GOOD|MISSED|FAILED|UNSUCCESSFUL)\b/.test(line);
  if(/\b(2 POINT|TWO POINT|CONVERSION)\b/.test(line)||(state===6&&down===6))return missed?'conversion-missed':'conversion';
  if(/\b(TOUCHDOWN)\b/.test(line)||state===6)return 'td';
  if(/\b(EXTRA POINT|PAT)\b/.test(line)||(down===6&&(state===14||state===15)))return missed||state===15?'extra-point-missed':'extra-point';
  if(/\b(FIELD GOAL)\b/.test(line)||state===14||state===15)return missed||state===15?'field-goal-missed':'field-goal';
  return null;
 }
 function resetMatch(c,scores){
  hide();match=c;try{root.RBUBroadcastEvents?.reset?.();}catch(_){}previous=scores;lastBallState=null;seenIntro=true;pendingScore=null;injuryConditions=new Map();nextInjuryPoll=0;nativeResults.clear();nativeState=null;
 }
 function nativeAnnouncement(state,title,detail,c){
  try{
   if(!c||!root.RBC27||root.RBC27.online()||root.RBC27H2HGameplay?.suppressScorebug)return false;
   const kind=nativeKind(Number(state),title,detail,Number(c.gmldown));
   if(!kind)return false;
   // Practice has its own feedback and no broadcast audio. Hide the old
   // oversized native result banner but do not add a broadcast layer there.
   const practice=!!(root.RBC27CareerStart?.practice?.() || root.RBEPracticeMode?.active?.() || root.sessionStorage?.getItem?.('rbe_practice_mode') === '1');
   if(practice)return true;
   // Turning scoring graphics off must not bring back the old native banner.
   // Keep the message hidden and show no replacement layer.
   if(!enabled){hide();return true;}
   const g=gameFrom(c);
   if(!g?.away||!g?.home)return false;
   const scores=[Number(g.awayScore),Number(g.homeScore)];
   if(scores.some(n=>!Number.isInteger(n)||n<0))return false;
   const possession=Number(c.gmlpossession);
   if(![0,1].includes(possession))return false;
   if(c!==match)resetMatch(c,scores);
   let side=['interception','safety'].includes(kind)?1-possession:possession;
   const ball=root.RBDefense?.ball?.();
   let holder=null;
   try{holder=Number(ball?.gmlholder)>0?root.GetWithArray?.(ball.gmlholder)?.[0]:null;}catch(_){}
   const defensiveTd=kind==='td'&&!!holder&&(holder.gmloffense===false||holder.gmloffense===0);
   if(defensiveTd)side=1-possession;
   const scoring=['td','field-goal','conversion'].includes(kind);
   const play=scoring?root.RBUStatCommentary?.scoringPlay?.(c,side):null;
   const validPlay=play&&(kind==='td'?['run','catch'].includes(play.kind):play.kind===kind);
   const player=holder&&['td','conversion','interception','sack','fumble'].includes(kind)?root.RBUStatCommentary?.playerName?.(holder):'';
   let kicker='',kickYards=null;
   if(['field-goal','field-goal-missed','extra-point','extra-point-missed'].includes(kind)){
    try{const roster=c.gmlteam_roster?.[side];if(roster!=null&&roster!==-4){const map=root.gml_Script_s_get_player_by_position_from_roster?.(c,c,10,1,roster);kicker=root.RBUStatCommentary?.playerName?.({gmlpmap:map})||'';}}
    catch(_){}
    const scrim=Number(c.gmlscrimmage);if(Number(c.gmlkicking)&&Number(c.gmldown)>=1&&Number(c.gmldown)<=4&&Number.isFinite(scrim)&&scrim>=-50&&scrim<=50)kickYards=Math.round(64-scrim);
   }
   const nativeDetail=text(detail).trim();
   const data={...(validPlay?play:{}),side,kind:validPlay?play.kind:kind,native:true,name:player||(validPlay?play.name:'')||kicker,yards:validPlay&&play.yards?play.yards:kickYards};
   if(nativeDetail&&!/^[! .-]*$/.test(nativeDetail))data.nativeDetail=nativeDetail;
   show(kind,g,profiles[activeProfile(g)]||profiles.espn,side,data);
   try{root.RBUBroadcastEvents?.recordPresentation?.({kind,side,data,state:Number(state),defensive:defensiveTd,player:data.name||kicker||'',yards:data.yards,quarter:Number(c.gmlquarter)||null,score,profile:activeProfile(g),team:(side===0?g.away:g.home)?.code||data.team||''});}catch(_){}
   nativeState={state:Number(state),kind,side,at:Date.now()};
   if(scoring)nativeResults.set(side+':'+kind,true);
   return true;
  }catch(_){return false;}
 }
 function activeProfile(g){const style=root.RBUClassicBroadcast?.getStyle?.();const detected=String(g?.scorebug||'').toLowerCase();return style&&style!=='native'&&profiles[style]?style:profiles[detected]?detected:'espn';}
 root.RBUBroadcastPresentation={profiles:keys,profileFor:activeProfile,family,eventPackage,scoringLayout,resultEvent,scoreEvent,message,scanInjuries,nativeKind,nativeAnnouncement,collegeDock,current(){return active&&Date.now()<active.until?{...active}:null;},theme(id){const p=profiles[id];return p?{label:p[0],bg:p[1],accent:p[2],index:keys.indexOf(id)}:null;},setEnabled(v){enabled=!!v;if(!enabled)hide();},setLowLag(v){liteMode=!!v;}};
 const timer=root.setInterval(tick,150);
 root.addEventListener('pagehide',()=>{root.clearInterval(timer);hide();});
})(window);



