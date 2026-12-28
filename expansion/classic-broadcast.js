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
 function renderCollege(g,dock,native){
  const event=root.RBUBroadcastPresentation?.current?.(),left=dock.left,top=dock.top,width=dock.width,height=dock.height;
  const key=JSON.stringify(['espn-dock',team(g.away),team(g.home),g.awayScore,g.homeScore,g.quarterText,g.clock,g.down,g.downPossession,left,top,width,height,color(g.away),color(g.home),event?.id||0]);
  if(key!==last){
   Object.assign(panel.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px',display:'grid',gridTemplateColumns:'minmax(0,1.2fr) .72fr minmax(0,1.2fr) .72fr minmax(0,1.2fr) minmax(0,1.35fr)',background:'#141d27',border:'1px solid #cdd4dc',borderBottom:'4px solid #586572',borderRadius:'4px',fontSize:Math.max(12,Math.min(24,width/32))+'px',boxShadow:'0 4px 13px #000b',overflow:'hidden'});
   const label=(t,i)=>cell((g.downPossession===i?'▸ ':'')+collegeCode(t),{background:'repeating-linear-gradient(125deg,#ffffff0e 0 2px,transparent 2px 14px),linear-gradient(115deg,'+collegeColor(t)+',#151b25)',borderTop:'3px solid '+collegeColor(t),fontWeight:'900',letterSpacing:'.045em',textShadow:'0 2px 3px #000',overflow:'hidden'});
   const score=(n,t,i)=>cell(String(n),{background:event?.side===i&&event.points?collegeColor(t):'linear-gradient(#fff,#dae0e4)',color:event?.side===i&&event.points?'#fff':'#131c25',fontSize:'1.65em',fontWeight:'900',borderTop:'3px solid '+collegeColor(t),textShadow:event?.side===i&&event.points?'0 1px 2px #000':'none'});
   const time=cell([g.quarterText,g.clock].filter(Boolean).join(' · '),{background:'#111922',fontSize:'.86em',borderLeft:'1px solid #63727d',fontWeight:'900'});
   const down=cell(String(g.down||''),{background:'linear-gradient(110deg,#e9ba55,#fff0bc)',color:'#18232c',fontSize:'.84em',borderLeft:'1px solid #87939c',overflow:'hidden',fontWeight:'900',textTransform:'uppercase'});
   panel.replaceChildren(label(g.away,0),score(g.awayScore,g.away,0),label(g.home,1),score(g.homeScore,g.home,1),time,down);
   panel.setAttribute('aria-label',team(g.away)+' '+g.awayScore+', '+team(g.home)+' '+g.homeScore+', '+g.quarterText+' '+g.clock+', '+g.down);
   last=key;
  }
  panel.hidden=false;panel.style.display='grid';native.style.opacity='0';
  if(event&&event.id!==lastMotion){
   lastMotion=event.id;
   if(!root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){
    const target=panel.children[event.side===0?1:3];
    if(event.points)target?.animate?.([{filter:'brightness(1)'},{filter:'brightness(1.65)'},{filter:'brightness(1)'}],{duration:460,easing:'ease-out'});
    panel.animate?.([{translate:'0 0'},{translate:'0 2px'},{translate:'0 0'}],{duration:360,easing:'ease-out'});
   }
  }
 }
 function tick(){
  try{
   if(!root.RBC27||root.RBC27.online()||root.RBC27H2HGameplay?.suppressScorebug||root.RBC27CareerStart?.practice?.()){restore();return;}
   const native=root.document.querySelector('canvas#rbc-scorebug');
   const info=root.RBCScorebug?.inspect?.(),g=info?.game;
   if(!native||!info?.visible||!g?.away||!g?.home){restore();return;}
   const style=selectedStyle==='native'&&String(g.scorebug).toLowerCase()==='espn'?'espn':selectedStyle;
   if(style==='native'){restore();return;}
   const rect=native.getBoundingClientRect();
   if(rect.width<100||rect.height<10){restore();return;}
   if(hidden!==native){restore();hidden=native;previousOpacity=native.style.opacity;}
   if(!panel)panel=create();
   if(style==='espn'){
    const dock=root.RBUBroadcastPresentation?.collegeDock?.();
    if(dock){renderCollege(g,dock,native);return;}
   }
   const theme=style==='classic-1990s'?{bg:'#101010',edge:'#d6d6d6',accent:'#e6bb55',radius:'0px'}:style==='classic-2000s'?{bg:'linear-gradient(#53616d,#111d28 48%,#09121c)',edge:'#99afbf',accent:'#dce7f0',radius:'4px'}:{bg:'#151b27',edge:'#555e70',accent:'#f2c84b',radius:'3px'};
   if(style==='sec-style')Object.assign(theme,{bg:'linear-gradient(#234d88,#102c50)',edge:'#ffcf47',accent:'#ffcf47',radius:'0px'});
   if(style==='big-ten-style')Object.assign(theme,{bg:'linear-gradient(#176c99,#042c45)',edge:'#87deff',accent:'#87deff',radius:'0px'});
   if(style==='acc-style')Object.assign(theme,{bg:'linear-gradient(#415a80,#1d315a)',edge:'#d7e4ff',accent:'#fff',radius:'5px'});
   const packageTheme=root.RBUBroadcastPresentation?.theme?.(style);
   if(packageTheme&&["cw","abc","espn","fox","cbs","nbc","tnt","usa","flosports","swactv","cfp","nflespn","nflfox","nflnbc","nfltnf","nflnetflix"].includes(style))Object.assign(theme,{bg:'linear-gradient(115deg,'+packageTheme.bg+',#101722)',edge:packageTheme.accent,accent:packageTheme.accent,radius:style==='nbc'?'18px':style==='abc'?'0px':(packageTheme.index%3===0?'9px':'3px')});
   const width=Math.min(rect.width,Math.max(220,root.innerWidth-12),style==='classic-1990s'?480:650);
   const height=Math.max(24,Math.min(44,rect.height*.72));
   const left=Math.max(2,Math.min(rect.left+(rect.width-width)/2,root.innerWidth-width-2));
   const top=Math.max(0,Math.min(rect.bottom-height,root.innerHeight-height));
   const key=JSON.stringify([style,team(g.away),team(g.home),g.awayScore,g.homeScore,g.quarterText,g.clock,g.down,g.downPossession,left,top,width,height,color(g.away),color(g.home)]);
   if(key!==last){
    Object.assign(panel.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px',display:'grid',gridTemplateColumns:style==='nbc'?'1.2fr auto 1.2fr auto .95fr 1.05fr':'1fr auto 1fr auto 1.15fr 1.25fr',background:theme.bg,border:'1px solid '+theme.edge,borderRadius:theme.radius,fontSize:Math.max(10,Math.min(17,width/32))+'px',boxShadow:'0 2px 4px #0009'});
    panel.replaceChildren(
     cell((g.downPossession===0?'▸ ':'')+team(g.away),{background:color(g.away),textShadow:'0 1px 2px #000',overflow:'hidden'}),
     cell(String(g.awayScore),{background:'#111',fontSize:'1.25em'}),
     cell((g.downPossession===1?'▸ ':'')+team(g.home),{background:color(g.home),textShadow:'0 1px 2px #000',overflow:'hidden'}),
     cell(String(g.homeScore),{background:'#111',fontSize:'1.25em'}),
     cell([g.quarterText,g.clock].filter(Boolean).join(' '),{fontSize:'.83em'}),
     cell(String(g.down||''),{color:theme.accent,fontSize:'.83em',borderLeft:'1px solid #777'}));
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
