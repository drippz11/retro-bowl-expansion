/* Experimental original scorebug layouts. Offline only; native gameplay untouched. */
(function(root){
 'use strict';
 const styles=['native','classic-1990s','classic-2000s','classic-2010s','sec-style','big-ten-style','acc-style',"cw","abc","espn","fox","cbs","nbc","tnt","usa","flosports","swactv","cfp","nflespn","nflfox","nflnbc","nfltnf","nflnetflix"];
 let selectedStyle='native', panel=null, hidden=null, previousOpacity='', last='', lastMotion=0;
 const restore=()=>{if(hidden){hidden.style.opacity=previousOpacity;hidden=null;}if(panel)panel.hidden=true;last='';lastMotion=0;};
 const setStyle=value=>{if(!styles.includes(value))return false;restore();selectedStyle=value;return true;};
 function create(){
  const el=root.document.createElement('div');
  el.id='rbu-classic-scorebug';
  el.setAttribute('role','img');
  el.hidden=true;
  Object.assign(el.style,{position:'fixed',pointerEvents:'none',zIndex:'2147483000',boxSizing:'border-box',fontFamily:'Arial,sans-serif',fontWeight:'900',fontVariantNumeric:'tabular-nums',overflow:'hidden',whiteSpace:'nowrap',color:'#fff'});
  root.document.body.appendChild(el);return el;
 }
 function cell(text,css){
  const e=root.document.createElement('span');e.textContent=text;
  Object.assign(e.style,{display:'flex',alignItems:'center',justifyContent:'center',padding:'0 .35em',minWidth:'0',...css});return e;
 }
 function team(t){return String(t?.code||t?.name||'').toUpperCase().slice(0,14);}
 function color(t){return /^#[0-9a-f]{6}$/i.test(t?.color||'')?t.color:'#304865';}
 function collegeCode(t){
  const n=String(t?.name||t?.code||'').trim(),code=String(t?.code||'').trim();
  const custom={georgia:'UGA','georgia tech':'GT',florida:'UF',alabama:'ALA',clemson:'CLEM',miami:'MIA','miami (fl)':'MIA',lsu:'LSU',byu:'BYU'};
  if(custom[n.toLowerCase()])return custom[n.toLowerCase()];
  if(code&&code.length<=5)return code.toUpperCase();
  return n.split(/\s+/).length>1?n.split(/\s+/).map(v=>v[0]).join('').toUpperCase().slice(0,5):n.toUpperCase().slice(0,5);
 }
 function collegeColor(t){
  const known={georgia:'#ba0c2f','georgia tech':'#a88b49',florida:'#1646a0',alabama:'#9e1b32',clemson:'#ee6516',miami:'#087542',lsu:'#461d7c',byu:'#064cb3'};
  return known[String(t?.name||'').toLowerCase()]||color(t);
 }
 // 2025 collegiate reference: mirrored identity panels, central two-tier
 // game clock and possession-colored scorebug. Unknown metadata is omitted.
 function renderCollege(g,dock,native,style='espn'){
  const event=root.RBUBroadcastPresentation?.current?.(),{left,top,width,height}=dock;
  const key=JSON.stringify([style,team(g.away),team(g.home),g.awayScore,g.homeScore,g.quarterText,g.clock,g.down,g.downPossession,left,top,width,height,color(g.away),color(g.home),event?.id||0]);
  if(key!==last){
   const possession=g.downPossession===1?g.home:g.away,accent=collegeColor(possession),fox=['fox','nflfox'].includes(style),nbc=['nbc','nflnbc'].includes(style),tnf=style==='nfltnf';
   const grid=fox?'1.25fr .55fr .55fr 1.25fr':'1.45fr .56fr 1.05fr .56fr 1.45fr';
   Object.assign(panel.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px',display:'grid',gridTemplateColumns:grid,gridTemplateRows:fox?'68% 32%':'36% 64%',background:'linear-gradient(180deg,'+accent+' 0%,#101014 44%,#08090c 100%)',border:'1px solid '+accent,borderTop:'2px solid '+accent,borderBottom:'2px solid '+accent,borderRadius:nbc?'11px':'3px',clipPath:tnf?'polygon(0 0,100% 0,97% 100%,3% 100%)':'none',fontSize:Math.max(10,Math.min(20,width/37))+'px',boxShadow:'0 2px 7px #000b',overflow:'hidden',isolation:'isolate'});
   const id=(t,i)=>cell((g.downPossession===i?'▾ ':'')+(width>630?team(t):collegeCode(t)),{gridColumn:i===0?'1 / 3':fox?'3 / 5':'4 / 6',gridRow:'1',background:'linear-gradient(95deg,'+collegeColor(t)+',#121216)',color:'#fff',fontSize:'.67em',justifyContent:i===0?'flex-start':'flex-end',textShadow:'0 1px 2px #000',borderBottom:'1px solid #ffffff29',fontWeight:'900',overflow:'hidden'});
   const score=(n,t,i)=>cell(String(n),{gridColumn:i===0?'2':'4',gridRow:'2',background:event?.side===i&&event.points?collegeColor(t):'linear-gradient(180deg,#28282d,#101014 65%)',color:'#fff',fontSize:'2em',fontWeight:'900',textShadow:'0 2px 1px #000',padding:'0',lineHeight:'1'});
   const identity=(t,i)=>cell(collegeCode(t),{gridColumn:i===0?'1':fox?'4':'5',gridRow:'2',background:'linear-gradient('+(i===0?'100':'260')+'deg,'+collegeColor(t)+',#1b1b20)',fontStyle:'italic',fontSize:'1.18em',letterSpacing:'.025em',textShadow:'0 2px 3px #000',overflow:'hidden'});
   const down=cell(String(g.down||''),{gridColumn:'3',gridRow:'1',borderRadius:'5px 5px 0 0',background:tnf?'linear-gradient(#ecf6ff,#a7cfe4)':'linear-gradient(98deg,'+accent+',#141419 90%)',color:tnf?'#132d44':'#fff',fontSize:'.87em',fontWeight:'900',textTransform:'uppercase',borderBottom:'1px solid #ffffff45',lineHeight:'1'});
   const time=cell('',{gridColumn:'3',gridRow:'2',background:'linear-gradient(#1e1e24,#08090b)',fontSize:'.98em',fontWeight:'900',borderLeft:'1px solid #ffffff22',borderRight:'1px solid #ffffff22',padding:'0',borderRadius:nbc?'0 0 45% 45%':'0',gap:'.3em'});
   time.appendChild(cell(g.quarterText||'',{color:'#f1c84d',fontSize:'.73em',padding:'0'}));time.appendChild(cell(g.clock||'',{fontSize:'1.1em',padding:'0'}));
   if(fox){
    // FOX-style scoreboard with the timing strip hanging below the teams.
    const leftTeam=identity(g.away,0),rightTeam=identity(g.home,1),ls=score(g.awayScore,g.away,0),rs=score(g.homeScore,g.home,1);
    Object.assign(leftTeam.style,{gridRow:'1',gridColumn:'1'});Object.assign(rightTeam.style,{gridRow:'1',gridColumn:'4'});Object.assign(ls.style,{gridRow:'1',gridColumn:'2'});Object.assign(rs.style,{gridRow:'1',gridColumn:'3'});Object.assign(time.style,{gridColumn:'1 / 3',gridRow:'2',fontSize:'.72em'});Object.assign(down.style,{gridColumn:'3 / 5',gridRow:'2',fontSize:'.72em'});
    panel.replaceChildren(leftTeam,ls,rightTeam,rs,time,down);
   }else{
    panel.replaceChildren(id(g.away,0),score(g.awayScore,g.away,0),id(g.home,1),score(g.homeScore,g.home,1),time,down,identity(g.away,0),identity(g.home,1));
   }
   panel.setAttribute('aria-label',team(g.away)+' '+g.awayScore+', '+team(g.home)+' '+g.homeScore+', '+g.quarterText+' '+g.clock+', '+g.down);
   last=key;
  }
  panel.hidden=false;panel.style.display='grid';native.style.opacity='0';
  if(event&&event.id!==lastMotion){
   lastMotion=event.id;
   if(!root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){
    const target=panel.children[event.side===0?1:3];
    if(event.points)target?.animate?.([{transform:'translateY(-70%)',opacity:.2},{transform:'translateY(0)',opacity:1},{filter:'brightness(1.35)'},{filter:'brightness(1)'}],{duration:600,easing:'cubic-bezier(.2,.8,.2,1)'});
   }
  }
 }
 function tick(){
  try{
   if(!root.RBC27||root.RBC27.online()||root.RBC27H2HGameplay?.suppressScorebug||root.RBC27CareerStart?.practice?.()){restore();return;}
   const native=root.document.querySelector('canvas#rbc-scorebug');
   const info=root.RBCScorebug?.inspect?.(),g=info?.game;
   if(!native||!info?.visible||!g?.away||!g?.home){restore();return;}
   const detected=String(g.scorebug).toLowerCase();
   const style=selectedStyle==='native'&&styles.includes(detected)?detected:selectedStyle;
   if(style==='native'){restore();return;}
   const rect=native.getBoundingClientRect();
   if(rect.width<100||rect.height<10){restore();return;}
   if(hidden!==native){restore();hidden=native;previousOpacity=native.style.opacity;}
   if(!panel)panel=create();
   if(['espn','abc','cfp','sec-style','fox','nflfox','nbc','nflnbc','nfltnf'].includes(style)){
    const dock=root.RBUBroadcastPresentation?.collegeDock?.();
    if(dock){renderCollege(g,dock,native,style);return;}
   }
   const theme=style==='classic-1990s'?{bg:'#101010',edge:'#d6d6d6',accent:'#e6bb55',radius:'0px'}:style==='classic-2000s'?{bg:'linear-gradient(#53616d,#111d28 48%,#09121c)',edge:'#99afbf',accent:'#dce7f0',radius:'4px'}:{bg:'#151b27',edge:'#555e70',accent:'#f2c84b',radius:'3px'};
   if(style==='sec-style')Object.assign(theme,{bg:'linear-gradient(#234d88,#102c50)',edge:'#ffcf47',accent:'#ffcf47',radius:'0px'});
   if(style==='big-ten-style')Object.assign(theme,{bg:'linear-gradient(#176c99,#042c45)',edge:'#87deff',accent:'#87deff',radius:'0px'});
   if(style==='acc-style')Object.assign(theme,{bg:'linear-gradient(#415a80,#1d315a)',edge:'#d7e4ff',accent:'#fff',radius:'5px'});
   const packageTheme=root.RBUBroadcastPresentation?.theme?.(style);
   if(packageTheme&&["cw","abc","espn","fox","cbs","nbc","tnt","usa","flosports","swactv","cfp","nflespn","nflfox","nflnbc","nfltnf","nflnetflix"].includes(style))Object.assign(theme,{bg:'linear-gradient(115deg,'+packageTheme.bg+',#101722)',edge:packageTheme.accent,accent:packageTheme.accent,radius:style==='nbc'?'18px':style==='abc'?'0px':(packageTheme.index%3===0?'9px':'3px')});
   const horizontal=['cbs','tnt'].includes(style);
   const width=Math.min(rect.width,Math.max(220,root.innerWidth-12),style==='classic-1990s'?480:650);
   const height=Math.max(24,Math.min(44,rect.height*.72));
   const left=Math.max(2,Math.min(rect.left+(rect.width-width)/2,root.innerWidth-width-2));
   const top=Math.max(0,Math.min(rect.bottom-height,root.innerHeight-height));
   const key=JSON.stringify([style,team(g.away),team(g.home),g.awayScore,g.homeScore,g.quarterText,g.clock,g.down,g.downPossession,left,top,width,height,color(g.away),color(g.home)]);
   if(key!==last){
    Object.assign(panel.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px',display:'grid',clipPath:'none',gridTemplateRows:'1fr',gridTemplateColumns:style==='nbc'?'1.2fr auto 1.2fr auto .95fr 1.05fr':'1fr auto 1fr auto 1.15fr 1.25fr',background:theme.bg,border:'1px solid '+theme.edge,borderRadius:theme.radius,fontSize:Math.max(10,Math.min(17,width/32))+'px',boxShadow:'0 2px 4px #0009'});
    panel.replaceChildren(
     cell((g.downPossession===0?'▸ ':'')+team(g.away),{background:color(g.away),textShadow:'0 1px 2px #000',overflow:'hidden'}),
     cell(String(g.awayScore),{background:horizontal?'linear-gradient(#fff,#bec7cf)':'#111',color:horizontal?'#111':'#fff',fontSize:'1.45em'}),
     cell((g.downPossession===1?'▸ ':'')+team(g.home),{background:color(g.home),textShadow:'0 1px 2px #000',overflow:'hidden'}),
     cell(String(g.homeScore),{background:horizontal?'linear-gradient(#fff,#bec7cf)':'#111',color:horizontal?'#111':'#fff',fontSize:'1.45em'}),
     cell([g.quarterText,g.clock].filter(Boolean).join(' '),{fontSize:'.83em'}),
     cell(String(g.down||''),{background:horizontal?'#eaf1f6':'transparent',color:horizontal?'#101927':theme.accent,fontSize:'.83em',borderLeft:'1px solid #777'}));
    panel.setAttribute('aria-label',team(g.away)+' '+g.awayScore+', '+team(g.home)+' '+g.homeScore+', '+g.quarterText+' '+g.clock+', '+g.down);
    last=key;
   }
   panel.hidden=false;panel.style.display='grid';native.style.opacity='0';
  }catch(e){restore();}
 }
 // hidden attribute does not override inline display:grid, so explicitly hide too.
 const originalRestore=restore;
 function stop(){originalRestore();if(panel)panel.style.display='none';}
 // A separate interval wrapper guarantees an invisible panel after native restoration.
 const timer=root.setInterval(()=>{tick();if(panel?.hidden)panel.style.display='none';},200);
 root.RBUClassicBroadcast={styles,setStyle(value){stop();return setStyle(value);},getStyle:()=>selectedStyle,destroy(){root.clearInterval(timer);stop();panel?.remove();delete root.RBUClassicBroadcast;}};
 root.addEventListener('pagehide',stop);
})(window);

