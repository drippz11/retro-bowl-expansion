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
 let lastBallState=null, nativeResults=new Map(), nativeState=null, active=null, sequence=0; let enabled=true,layer=null,match=null,previous=null,shownUntil=0,seenIntro=false,pendingScore=null,injuryConditions=new Map(),nextInjuryPoll=0; const keys=Object.keys(profiles);
 const text=t=>String(t??'').slice(0,80);
 const team=t=>text(t?.name||t?.code||'TEAM').toUpperCase();
 function create(){
  const e=root.document.createElement('div');e.hidden=true;e.id='rbu-broadcast-presentation';e.setAttribute('aria-live','off');
  Object.assign(e.style,{position:'fixed',left:'50%',transform:'translateX(-50%)',top:'8%',width:'min(78vw,640px)',zIndex:'2147482999',pointerEvents:'none',fontFamily:'RBUBoot,monospace',color:'white',textAlign:'center',boxSizing:'border-box',border:'2px solid white',boxShadow:'0 6px 18px #000b',padding:'10px',overflow:'hidden'});
  root.document.body.appendChild(e);return e;
 }
 function hide(){if(layer)layer.hidden=true;shownUntil=0;active=null;}
 function add(line,size,color){const d=root.document.createElement('div');d.textContent=line;Object.assign(d.style,{fontSize:size,color,letterSpacing:'.04em',margin:'5px 0',overflowWrap:'anywhere'});layer.appendChild(d);}
 const moves={rise:[{opacity:0,translate:'0 35px'},{opacity:1,translate:'0 0'}],slide:[{opacity:0,translate:'-100px 0'},{opacity:1,translate:'0 0'}],slash:[{opacity:0,clipPath:'polygon(0 0,0 0,0 100%,0 100%)'},{opacity:1,clipPath:'polygon(0 0,100% 0,100% 100%,0 100%)'}],split:[{opacity:0,scale:'.3 1'},{opacity:1,scale:'1 1'}],zoom:[{opacity:0,scale:'.7'},{opacity:1,scale:'1'}],wipe:[{opacity:0,clipPath:'inset(0 0 100% 0)'},{opacity:1,clipPath:'inset(0)'}],slam:[{opacity:0,translate:'0 -45px'},{opacity:1,translate:'0 0'}]};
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
  const events={'halftime':['HALFTIME',g.awayScore+' – '+g.homeScore],'final':['FINAL',g.awayScore+' – '+g.homeScore],'out-of-bounds':['OUT OF BOUNDS','CLOCK STOPPED'],'first-down':['FIRST DOWN','CHAINS MOVE'],'turnover':['TURNOVER','CHANGE OF POSSESSION'],'conversion-missed':['2-POINT CONVERSION','NO GOOD'],'incomplete':['INCOMPLETE PASS','PASS NOT COMPLETED'],'interception':['INTERCEPTION','DEFENSE TAKES POSSESSION'],'sack':['SACK','QUARTERBACK BROUGHT DOWN'],'safety':['SAFETY','TWO POINTS'],'fumble':['FUMBLE','LOOSE FOOTBALL'],'field-goal-missed':['FIELD GOAL','NO GOOD'],'extra-point':['EXTRA POINT','KICK IS GOOD'],'extra-point-missed':['EXTRA POINT','NO GOOD']};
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
 function collegeResult(kind,g,side,m,color,dock,id='espn'){
  const routine=['out-of-bounds','incomplete','sack','first-down','turnover'].includes(kind);
  const points=({td:6,'field-goal':3,conversion:2,'extra-point':1,safety:2})[kind];
  const height=routine?32:Math.min(92,Math.max(52,dock.height*1.45));
  if(dock.top<height+4)return false;
  const width=routine?Math.min(dock.width,310):dock.width;const profileFamily=family(id), motion=profiles[id]?.[3]||'rise';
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
  rail.appendChild(flag);rail.appendChild(copy);rail.appendChild(tag);layer.appendChild(rail);layer.hidden=false;
  const duration=routine?1500:3100;
  if(!root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){
   const clip=side===0?'inset(0 100% 0 0)':'inset(0 0 0 100%)';
   const enter=moves[motion]||moves.rise;layer.animate?.([{...enter[0],offset:0},{...enter[1],offset:.15},{...enter[1],offset:.88},{...enter[0],offset:1}],{duration,easing:'linear'});
   flag.animate?.([{clipPath:clip},{clipPath:'inset(0)'}],{duration:440,easing:'cubic-bezier(.2,.8,.2,1)'});
   copy.animate?.([{opacity:0,translate:'0 11px'},{opacity:1,translate:'0 0'}],{duration:280,delay:150,fill:'both'});
   if(points)tag.animate?.([{opacity:.25,scale:'.7'},{opacity:1,scale:'1.08'},{opacity:1,scale:'1'}],{duration:410,delay:220,fill:'both'});
  }
  shownUntil=Date.now()+duration;active={id:++sequence,profile:id,kind,side,points:points||0,until:shownUntil};
  return true;
 }
 function show(kind,g,profile,side,play){
  if(!layer)layer=create();
  const [label,bg,accent,motion]=profile,id=keys.find(k=>profiles[k]===profile)||'espn',f=family(id);
  layer.replaceChildren();Object.assign(layer.style,{left:'50%',transform:'translateX(-50%)',height:'auto',fontFamily:'RBUBoot,monospace',textAlign:'center',top:'auto',bottom:'10%',width:'min(88vw,700px)',borderRadius:'2px',padding:'0',background:'#0a111c',border:'2px solid '+accent});
  const m=message(kind,g,side,play),color=m.color||bg;
  if(play?.nativeDetail&&(!play.yards||!['td','field-goal','field-goal-missed'].includes(kind)))m.detail=play.nativeDetail;
  if(!id.startsWith('classic-')){
   const currentBug=root.document?.getElementById?.('rbu-classic-scorebug'),r=currentBug&&!currentBug.hidden?currentBug.getBoundingClientRect?.():null;
   const dock=r&&r.width>100&&r.height>10?{left:r.left,top:r.top,width:r.width,height:r.height,bottom:r.bottom}:collegeDock();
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
 function tick(){
  try{
   if(!enabled||!root.RBC27||root.RBC27.online()||root.RBC27CareerStart?.practice?.()||root.RBC27H2HGameplay?.suppressScorebug){match=null;previous=null;lastBallState=null;hide();return;}
   const info=root.RBCScorebug?.inspect?.(),g=info?.game;
   if(!g?.away||!g?.home){match=null;previous=null;lastBallState=null;hide();return;}
   const key=root.RBC27.controller?.();
   if(!key){lastBallState=null;hide();return;}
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
  if(down===6&&[7,8,9,10,11,13].includes(state))return 'conversion-missed';
  if(/\b(OUT OF BOUNDS|OUT OF BOUND)\b/.test(line)||state===8)return 'out-of-bounds';
  if(/\b(FIRST DOWN|1ST DOWN)\b/.test(line))return 'first-down';
  if(/\b(INCOMPLETE|NO CATCH)\b/.test(line)||state===7)return 'incomplete';
  if(/\b(INTERCEPTED|INTERCEPTION)\b/.test(line)||state===9)return 'interception';
  if(/\b(SACK|SACKED)\b/.test(line)||state===11)return 'sack';
  if(/\b(SAFETY)\b/.test(line)||state===12)return 'safety';
  if(/\b(FUMBLE|FUMBLED)\b/.test(line))return 'fumble';
  if(/\b(TURNOVER|TURNOVER ON DOWNS)\b/.test(line)||state===10)return 'turnover';
  const missed=/\b(NO GOOD|MISSED|FAILED|UNSUCCESSFUL)\b/.test(line);
  if(/\b(2 POINT|TWO POINT|CONVERSION)\b/.test(line)||(state===6&&down===6))return missed?'conversion-missed':'conversion';
  if(/\b(TOUCHDOWN)\b/.test(line)||state===6)return 'td';
  if(/\b(EXTRA POINT|PAT)\b/.test(line)||(down===6&&(state===14||state===15)))return missed||state===15?'extra-point-missed':'extra-point';
  if(/\b(FIELD GOAL)\b/.test(line)||state===14||state===15)return missed||state===15?'field-goal-missed':'field-goal';
  return null;
 }
 function resetMatch(c,scores){
  hide();match=c;previous=scores;lastBallState=null;seenIntro=true;pendingScore=null;injuryConditions=new Map();nextInjuryPoll=0;nativeResults.clear();nativeState=null;
 }
 function nativeAnnouncement(state,title,detail,c){
  try{
   if(!enabled||!c||!root.RBC27||root.RBC27.online()||root.RBC27CareerStart?.practice?.()||root.RBC27H2HGameplay?.suppressScorebug)return false;
   const g=root.RBCScorebug?.inspect?.()?.game;
   if(!g?.away||!g?.home)return false;
   const scores=[Number(g.awayScore),Number(g.homeScore)];
   if(scores.some(n=>!Number.isInteger(n)||n<0))return false;
   const kind=nativeKind(Number(state),title,detail,Number(c.gmldown));
   if(!kind)return false;
   const possession=Number(c.gmlpossession);
   if(![0,1].includes(possession))return false;
   if(c!==match)resetMatch(c,scores);
   let side=['interception','safety'].includes(kind)?1-possession:possession;
   const ball=root.RBDefense?.ball?.();
   let holder=null;
   try{holder=Number(ball?.gmlholder)>0?root.GetWithArray?.(ball.gmlholder)?.[0]:null;}catch(_){}
   if(kind==='td'&&holder&&(holder.gmloffense===false||holder.gmloffense===0))side=1-possession;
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
   nativeState={state:Number(state),kind,side,at:Date.now()};
   if(scoring)nativeResults.set(side+':'+kind,true);
   return true;
  }catch(_){return false;}
 }
 function activeProfile(g){const style=root.RBUClassicBroadcast?.getStyle?.();const detected=String(g?.scorebug||'').toLowerCase();return style&&style!=='native'&&profiles[style]?style:profiles[detected]?detected:'espn';}
 root.RBUBroadcastPresentation={profiles:keys,profileFor:activeProfile,family,resultEvent,scoreEvent,message,scanInjuries,nativeKind,nativeAnnouncement,collegeDock,current(){return active&&Date.now()<active.until?{...active}:null;},theme(id){const p=profiles[id];return p?{label:p[0],bg:p[1],accent:p[2],index:keys.indexOf(id)}:null;},setEnabled(v){enabled=!!v;if(!enabled)hide();}};
 const timer=root.setInterval(tick,150);
 root.addEventListener('pagehide',()=>{root.clearInterval(timer);hide();});
})(window);


