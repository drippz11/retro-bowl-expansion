/* Network scorebug overlays. Original CSS artwork per network; offline only; native gameplay untouched.
 * Geometry and colors follow the 2025 broadcast reference photos; no network logos are copied.
 */
(function(root){
 'use strict';
 const styles=['native','classic-1990s','classic-2000s','classic-2010s','sec-style','big-ten-style','acc-style','cw','abc','espn','fox','cbs','nbc','tnt','usa','flosports','swactv','cfp','nflespn','nflfox','nflnbc','nfltnf','nflnetflix'];
 let selectedStyle='native', panel=null, hidden=null, previousOpacity='', last='', lastMotion=0;
 const restore=()=>{if(hidden){hidden.style.opacity=previousOpacity;hidden=null;}if(panel)panel.hidden=true;last='';lastMotion=0;};
 const setStyle=value=>{if(!styles.includes(value))return false;restore();selectedStyle=value;return true;};
 function create(){
  const el=root.document.createElement('div');
  el.id='rbu-classic-scorebug';el.setAttribute('role','img');el.hidden=true;
  root.document.body.appendChild(el);return el;
 }
 function cell(text,css){
  const e=root.document.createElement('span');e.textContent=text;
  Object.assign(e.style,{display:'flex',alignItems:'center',justifyContent:'center',padding:'0 .35em',minWidth:'0',...css});return e;
 }
 function team(t){return String(t?.code||t?.name||'').toUpperCase().slice(0,16);}
 function teamName(t){return String(t?.name||t?.code||'').toUpperCase().slice(0,22);}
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
 function mix(a,b,t){
  const ok=h=>/^#[0-9a-f]{6}$/i.test(h);if(!ok(a)||!ok(b))return ok(a)?a:'#15171d';
  const A=a.slice(1).match(/../g).map(x=>parseInt(x,16)),B=b.slice(1).match(/../g).map(x=>parseInt(x,16));
  return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('');
 }
 function fsOf(width){return Math.max(10,Math.min(20,width/38));}
 // Original circular team mark built from the team code and colors, drawn at runtime.
 function roundel(t,F){
  const c=collegeColor(t),size=Math.round(F*2.05);
  return cell(collegeCode(t).slice(0,3),{width:size+'px',height:size+'px',minWidth:size+'px',padding:'0',borderRadius:'50%',fontSize:Math.round(F*.56)+'px',fontWeight:'900',letterSpacing:'-.03em',color:'#fff',textShadow:'0 1px 2px #000',background:'radial-gradient(circle at 36% 28%,'+mix(c,'#ffffff',.42)+' 0%,'+c+' 55%,'+mix(c,'#000000',.52)+' 100%)',border:'2px solid #ffffffd9',boxShadow:'0 2px 5px #000a',boxSizing:'border-box',overflow:'hidden'});
 }
 function base(extra){
  return 'position:fixed;pointer-events:none;z-index:2147483000;box-sizing:border-box;font-family:Arial,Helvetica,sans-serif;font-weight:900;font-variant-numeric:tabular-nums;overflow:hidden;white-space:nowrap;color:#fff;display:grid;'+extra;
 }
 function applyBase(extra){
  const css=base(extra);panel.style.cssText=css;
  const o={};
  for(const d of css.split(';')){const i=d.indexOf(':');if(i<0)continue;const k=d.slice(0,i).trim().replace(/-([a-z])/g,(m,c)=>c.toUpperCase());if(k)o[k]=d.slice(i+1).trim();}
  Object.assign(panel.style,o);
 }
 function finish(style,layout,event,label,key){
  panel.hidden=false;panel.style.display='grid';hidden.style.opacity='0';
  panel.setAttribute('data-network',style);panel.setAttribute('data-layout',layout);panel.setAttribute('aria-label',label);
  last=key||last;
  if(event&&event.id!==lastMotion){
   lastMotion=event.id;
   if(event.points&&!root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){
    const target=panel.children[event.side===0?1:3];
    const fx={
     espn:[{transform:'scale(1.45) rotateX(38deg)',filter:'brightness(1.9)'},{transform:'scale(1) rotateX(0)',filter:'brightness(1)'}],
     abc:[{transform:'scale(1.5)',filter:'brightness(1.8)'},{transform:'scale(1)',filter:'brightness(1)'}],
     'sec-style':[{transform:'translateY(-42%) scale(1.25)'},{transform:'translateY(0) scale(1)'}],
     cfp:[{transform:'scale(1.55)',filter:'sepia(1) brightness(1.8)'},{transform:'scale(1)',filter:'brightness(1)'}],
     fox:[{transform:'scale(1.7) skewX(-10deg)',opacity:.3},{transform:'scale(1) skewX(0)',opacity:1}],
     nflfox:[{transform:'scale(1.7) skewX(-10deg)',opacity:.3},{transform:'scale(1) skewX(0)',opacity:1}],
     'big-ten-style':[{transform:'translateY(-40%) scale(1.4)'},{transform:'translateY(0) scale(1)'}],
     cbs:[{transform:'translateY(-58%)',opacity:.15},{transform:'translateY(0)',opacity:1}],
     nbc:[{transform:'scale(.35)',opacity:.25},{transform:'scale(1.18)',opacity:1},{transform:'scale(1)',opacity:1}],
     nflnbc:[{transform:'scale(.35)',opacity:.25},{transform:'scale(1.18)',opacity:1},{transform:'scale(1)',opacity:1}],
     tnt:[{transform:'scale(1.65) rotate(-7deg)'},{transform:'scale(1) rotate(0)'}],
     cw:[{transform:'translateX(-45%) skewX(-12deg)',opacity:.2},{transform:'translateX(0) skewX(0)',opacity:1}],
     nfltnf:[{transform:'translateX(40%) skewX(-14deg)',opacity:.2},{transform:'translateX(0) skewX(0)',opacity:1}],
     nflnetflix:[{transform:'scale(1.6) rotate(4deg)'},{transform:'scale(1) rotate(0)'}],
     'acc-style':[{transform:'scale(1.45) rotate(-4deg)'},{transform:'scale(1) rotate(0)'}],
     nflespn:[{transform:'scale(1.45) rotateX(38deg)',filter:'brightness(1.9)'},{transform:'scale(1) rotateX(0)',filter:'brightness(1)'}]
    };
    target?.animate?.(fx[event.profile]||[{transform:'translateY(-70%)',opacity:.2},{transform:'translateY(0)',opacity:1},{filter:'brightness(1.35)'},{filter:'brightness(1)'}],{duration:680,easing:'cubic-bezier(.2,.8,.2,1)'});
    panel.animate?.([{filter:'brightness(1.28)'},{filter:'brightness(1)'}],{duration:420});
   }
  }
 }
 function aria(g){return team(g.away)+' '+g.awayScore+', '+team(g.home)+' '+g.homeScore+', '+g.quarterText+' '+g.clock+', '+g.down;}

 // ESPN family (2025 blitz tower): ESPN uses white score cards; ABC, SEC, ACC, CFP and
 // Monday Night use white numerals on the possession-colored glass tower.
 function renderBlitz(g,dock,native,style){
  const event=root.RBUBroadcastPresentation?.current?.(),{left,top,width,height}=dock;
  const key=JSON.stringify([style,team(g.away),team(g.home),g.awayScore,g.homeScore,g.quarterText,g.clock,g.down,g.downPossession,left,top,width,height,color(g.away),color(g.home),event?.id||0]);
  if(key!==last){
   const awayC=collegeColor(g.away),homeC=collegeColor(g.home),poss=g.downPossession===1?1:0,accent=poss===1?homeC:awayC,F=fsOf(width);
   const cards=style==='espn'||style==='nflespn';
   const labels={espn:'ESPN COLLEGE FOOTBALL',abc:'ABC COLLEGE FOOTBALL','sec-style':'SEC NETWORK','acc-style':'ACC NETWORK',cfp:'COLLEGE FOOTBALL PLAYOFF',nflespn:'MONDAY NIGHT FOOTBALL'};
   const brandColor=style==='sec-style'?'#ffce45':style==='acc-style'?'#cfe0ff':style==='cfp'?'#efcb77':'#ffffff';
   const edge=style==='sec-style'?'#ffce45':style==='cfp'?'#d5b16b':style==='acc-style'?'#9fb6d8':style==='abc'?'#ffffff55':style==='nflespn'?'#d6c7c0':'#ffffff2e';
   const side=(t,i)=>{
    const col=collegeColor(t),strong=i===poss;
    const c=cell('',{gridColumn:i===0?'1':'5',gridRow:'1 / 3',display:'flex',flexDirection:'column',justifyContent:'space-between',alignItems:i===0?'flex-start':'flex-end',background:'linear-gradient('+(i===0?'100deg':'260deg')+','+mix(col,'#0b0d12',strong?.04:.42)+' 0%,'+mix(col,'#0b0d12',strong?.55:.76)+' 70%,#0c0e13 100%)',padding:'.24em .5em',overflow:'hidden'});
    c.appendChild(cell(teamName(t),{padding:'0',fontSize:'.62em',letterSpacing:'.05em',color:'#fff',textShadow:'0 1px 2px #000',alignSelf:i===0?'flex-start':'flex-end',maxWidth:'100%',overflow:'hidden',textOverflow:'ellipsis'}));
    c.appendChild(roundel(t,F));
    return c;
   };
   const score=(n,i)=>cell(String(n),{gridColumn:i===0?'2':'4',gridRow:'2',padding:'0',fontSize:cards?'2.05em':'2.35em',lineHeight:'1',background:cards?'linear-gradient(180deg,#ffffff,#e7eaf0)':'transparent',color:cards?'#0b0c10':'#fff',textShadow:cards?'none':'0 3px 4px #000a',borderRadius:cards?'6px':'0',margin:cards?'1px 3px':'0',boxShadow:cards?'0 2px 7px #0007':'none',borderBottom:cards?'2px solid '+accent:'none',fontStyle:style==='abc'||style==='cfp'?'italic':'normal'});
   const time=cell('',{gridColumn:'3',gridRow:'2',background:'linear-gradient(180deg,#1b1d24,#0b0c10)',display:'flex',alignItems:'center',justifyContent:'center',gap:'.28em',padding:'0 6px',borderLeft:'1px solid #ffffff22',borderRight:'1px solid #ffffff22',borderRadius:cards?'0':'6px',margin:cards?'2px 0':'0'});
   time.appendChild(cell(String(g.quarterText||''),{padding:'0',fontSize:'.58em',color:'#ffd34d',textTransform:'uppercase',textShadow:'0 1px 2px #000'}));
   time.appendChild(cell(String(g.clock||''),{padding:'0',fontSize:'1.3em',color:'#fff',textShadow:'0 2px 3px #000'}));
   const down=cell(String(g.down||''),{gridColumn:'3',gridRow:'1',alignSelf:'end',justifySelf:'center',padding:'0 .6em',fontSize:'.58em',background:'linear-gradient(180deg,'+mix(accent,'#ffffff',.08)+','+mix(accent,'#0b0d12',.48)+')',color:'#fff',borderRadius:'6px 6px 0 0',textTransform:'uppercase',letterSpacing:'.04em',textShadow:'0 1px 2px #000',zIndex:'2',minWidth:'86%'});
   const cap=cell(labels[style]||'COLLEGE FOOTBALL',{gridColumn:'1 / 6',gridRow:'3',background:'#08090cd9',color:brandColor,fontSize:'.46em',letterSpacing:'.16em',padding:'0',borderTop:'1px solid '+edge,textShadow:'none',justifyContent:'center'});
   applyBase('left:'+left+'px;top:'+top+'px;width:'+width+'px;height:'+height+'px;grid-template-columns:minmax(0,1.15fr) auto minmax(0,1fr) auto minmax(0,1.15fr);grid-template-rows:32% 54% 14%;font-size:'+F+'px;background:linear-gradient(90deg,'+awayC+' 0%,'+mix(awayC,'#0b0d12',.7)+' 24%,#101218 41%,#090b10 50%,#101218 59%,'+mix(homeC,'#0b0d12',.7)+' 76%,'+homeC+' 100%);border-radius:10px;border:1px solid '+edge+';border-top:2px solid '+accent+';box-shadow:0 4px 14px #000a;isolation:isolate;');
   panel.replaceChildren(side(g.away,0),score(g.awayScore,0),side(g.home,1),score(g.homeScore,1),time,down,cap);
   finish(style,style+'-blitz',event,aria(g),key);
  }
  panel.hidden=false;panel.style.display='grid';native.style.opacity='0';
 }

 // FOX family: team-color center panels, large italic names, logo roundels at the outer
 // edges and a black clock/down strip below. Big Ten and NFL on FOX use the same geometry.
 function renderFox(g,dock,native,style){
  const event=root.RBUBroadcastPresentation?.current?.(),big=style==='big-ten-style',pro=style==='nflfox';
  const width=Math.round(Math.min(dock.width,dock.width*(big?.9:.86))),height=dock.height,left=Math.max(2,Math.min(dock.left+(dock.width-width)/2,root.innerWidth-width-2)),top=dock.top;
  const key=JSON.stringify([style,team(g.away),team(g.home),g.awayScore,g.homeScore,g.quarterText,g.clock,g.down,g.downPossession,left,top,width,height,color(g.away),color(g.home),event?.id||0]);
  if(key!==last){
   const awayC=collegeColor(g.away),homeC=collegeColor(g.home),F=fsOf(width),accent=pro?'#f5d148':big?'#8de3ff':'#ffffff';
   const panelBg=(c,dir)=>'repeating-linear-gradient('+(dir===0?'115deg':'65deg')+',#ffffff16 0 2px,transparent 2px 11px),linear-gradient('+(dir===0?'100deg':'260deg')+','+mix(c,'#0b0d12',.04)+','+mix(c,'#000000',.52)+')';
   const side=(t,i)=>{
    const c=cell('',{gridColumn:i===0?'1':'4',gridRow:'1',position:'relative',display:'flex',alignItems:'center',justifyContent:i===0?'flex-end':'flex-start',gap:'.3em',padding:i===0?'0 .3em 0 2.55em':'0 2.55em 0 .3em',background:panelBg(collegeColor(t),i),overflow:'hidden'});
    const r=roundel(t,F);
    Object.assign(r.style,{position:'absolute',top:'50%',transform:'translateY(-50%)',...(i===0?{left:'.2em'}:{right:'.2em'}),zIndex:'3'});
    c.appendChild(r);
    c.appendChild(cell(team(t),{padding:'0',fontSize:big?'1.0em':'1.05em',fontStyle:big||pro?'normal':'italic',letterSpacing:'.02em',fontWeight:'900',color:'#fff',textShadow:'0 2px 3px #000',overflow:'hidden'}));
    return c;
   };
   const score=(n,i)=>cell(String(n),{gridColumn:i===0?'2':'3',gridRow:'1',padding:'0 .12em',fontSize:'2.3em',lineHeight:'1',background:panelBg(i===0?awayC:homeC,i===0?0:1),color:'#fff',textShadow:'0 3px 4px #000a',borderLeft:i===0?'1px solid #ffffff24':'none',borderRight:i===0?'1px solid #ffffff24':'none'});
   const time=cell('',{gridColumn:'2',gridRow:'2',background:'transparent',zIndex:'2',gap:'.35em',padding:'0 .5em',fontSize:'.72em',color:'#fff'});
   time.appendChild(cell(String(g.quarterText||''),{padding:'0',fontSize:'.9em',color:(pro||big)?'#ffd24a':'#fff'}));
   time.appendChild(cell(String(g.clock||''),{padding:'0',fontSize:'1.05em'}));
   const down=cell(String(g.down||''),{gridColumn:'3',gridRow:'2',background:'transparent',zIndex:'2',padding:'0 .5em',fontSize:'.72em',color:'#fff'});
   const bar=cell('',{gridColumn:'1 / 5',gridRow:'2',background:'#0a0b0d',border:'1px solid #ffffff30',borderRadius:'2px',padding:'0',zIndex:'0',boxShadow:'0 2px 6px #000a'});
   const brand=cell(pro?'NFL ON FOX':big?'B1G TEN NETWORK':'FOX',{gridColumn:'1',gridRow:'2',justifySelf:'start',background:'transparent',zIndex:'3',padding:'0 .55em',fontSize:'.55em',letterSpacing:'.12em',color:accent,textShadow:'none'});
   applyBase('left:'+left+'px;top:'+top+'px;width:'+width+'px;height:'+height+'px;grid-template-columns:minmax(0,1fr) auto auto minmax(0,1fr);grid-template-rows:68% 32%;font-family:"Arial Narrow",Arial,Helvetica,sans-serif;font-size:'+F+'px;background:transparent;border:0;border-radius:0;box-shadow:none;overflow:visible;box-sizing:border-box;');
   panel.replaceChildren(side(g.away,0),score(g.awayScore,0),side(g.home,1),score(g.homeScore,1),time,down,bar,brand);
   finish(style,pro?'fox-pro-floating':big?'big-ten':'fox-lower-clock',event,aria(g),key);
  }
  panel.hidden=false;panel.style.display='grid';native.style.opacity='0';
 }

 // CBS Sports: silver/white bar, black CBS badge, possession side filled in team color,
 // black center clock and a dark down-and-distance block.
 function renderCbs(g,dock,native,style){
  const event=root.RBUBroadcastPresentation?.current?.(),{left,top,width,height}=dock;
  const key=JSON.stringify([style,team(g.away),team(g.home),g.awayScore,g.homeScore,g.quarterText,g.clock,g.down,g.downPossession,left,top,width,height,color(g.away),color(g.home),event?.id||0]);
  if(key!==last){
   const poss=g.downPossession===1?1:0,F=fsOf(width);
   const sideBg=(c,on)=>on?'linear-gradient(180deg,'+mix(c,'#000000',.06)+','+mix(c,'#000000',.34)+')':'linear-gradient(180deg,#ffffff,#dde1e7)';
   const sideColor=(c,on)=>on?'#ffffff':mix(c,'#000000',.18);
   const side=(t,i)=>{
    const c=collegeColor(t),on=i===poss;
    const e=cell('',{gridColumn:i===0?'2':'6',gridRow:'1',display:'flex',alignItems:'center',gap:'.35em',justifyContent:i===0?'flex-start':'flex-start',background:sideBg(c,on),color:sideColor(c,on),padding:'0 .35em',overflow:'hidden',textShadow:on?'0 1px 2px #000':'none'});
    e.appendChild(roundel(t,F));
    e.appendChild(cell(team(t),{padding:'0',fontSize:'.74em',letterSpacing:'.01em',fontWeight:'900',color:sideColor(c,on),overflow:'hidden'}));
    return e;
   };
   const score=(n,i)=>{
    const c=collegeColor(i===0?g.away:g.home),on=i===poss;
    return cell(String(n),{gridColumn:i===0?'3':'5',gridRow:'1',background:sideBg(c,on),color:sideColor(c,on),padding:'0 .18em',fontSize:'2.25em',lineHeight:'1',textShadow:on?'0 2px 3px #000':'none'});
   };
   const time=cell('',{gridColumn:'4',gridRow:'1',background:'linear-gradient(180deg,#14171c,#08090b)',color:'#fff',display:'flex',alignItems:'center',gap:'.3em',padding:'0 .5em',borderLeft:'1px solid #ffffff22',borderRight:'1px solid #ffffff22'});
   time.appendChild(cell(String(g.quarterText||''),{padding:'0',fontSize:'.55em',color:'#fff'}));
   time.appendChild(cell(String(g.clock||''),{padding:'0',fontSize:'1.15em'}));
   const down=cell(String(g.down||''),{gridColumn:'7',gridRow:'1',background:'linear-gradient(180deg,#111827,#0a101c)',color:'#fff',fontSize:'.72em',padding:'0 .55em',borderLeft:'1px solid #ffffff1f'});
   const eye=cell('CBS',{gridColumn:'1',gridRow:'1',background:'#08090b',color:'#fff',fontSize:'.66em',padding:'0 .55em',letterSpacing:'.02em',borderRight:'1px solid #000'});
   applyBase('left:'+left+'px;top:'+top+'px;width:'+width+'px;height:'+height+'px;grid-template-columns:auto minmax(0,1.1fr) auto auto auto minmax(0,1.1fr) auto;grid-template-rows:100%;font-family:"Arial Narrow",Arial,Helvetica,sans-serif;font-size:'+F+'px;background:#0b0d11;border:1px solid #050607;border-radius:2px;box-shadow:0 3px 9px #000a;');
   panel.replaceChildren(side(g.away,0),score(g.awayScore,0),side(g.home,1),score(g.homeScore,1),time,down,eye);
   finish(style,'cbs-sport',event,aria(g),key);
  }
  panel.hidden=false;panel.style.display='grid';native.style.opacity='0';
 }

 // NBC / Sunday Night: rounded bar with team-color ends, center black clock panel and a
 // hanging down-and-distance tab. A small feather-colored accent strip replaces the logo.
 function renderNbc(g,dock,native,style){
  const event=root.RBUBroadcastPresentation?.current?.(),{left,top,width,height}=dock;
  const key=JSON.stringify([style,team(g.away),team(g.home),g.awayScore,g.homeScore,g.quarterText,g.clock,g.down,g.downPossession,left,top,width,height,color(g.away),color(g.home),event?.id||0]);
  if(key!==last){
   const F=fsOf(width),pro=style==='nflnbc';
   const side=(t,i)=>{
    const c=collegeColor(t);
    const e=cell('',{gridColumn:i===0?'1':'5',gridRow:'1',display:'flex',alignItems:'center',gap:'.35em',justifyContent:'flex-start',background:'linear-gradient('+(i===0?'90deg':'270deg')+','+mix(c,'#0a0c12',.12)+' 0%,'+mix(c,'#0a0c12',.6)+' 72%,#0c0e15 100%)',padding:'0 .45em',overflow:'hidden',textAlign:'left'});
    e.appendChild(roundel(t,F));
    e.appendChild(cell(teamName(t),{padding:'0',fontSize:'.62em',letterSpacing:'.03em',color:'#fff',textShadow:'0 1px 2px #000',overflow:'hidden',textOverflow:'ellipsis'}));
    return e;
   };
   const score=(n,i)=>cell(String(n),{gridColumn:i===0?'2':'4',gridRow:'1',padding:'0 .3em',fontSize:'2.15em',lineHeight:'1',background:'linear-gradient(180deg,#181a22,#0c0e14)',color:'#fff',textShadow:'0 2px 4px #000',textAlign:'center'});
   const time=cell('',{gridColumn:'3',gridRow:'1',background:'linear-gradient(180deg,#1a1624,#09080e)',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:'1px',padding:'0 .5em',borderLeft:'1px solid #ffffff22',borderRight:'1px solid #ffffff22'});
   const feather=cell('',{padding:'0',width:'2.2em',height:'.24em',minHeight:'.24em',borderRadius:'999px',background:'linear-gradient(90deg,#f5c518 0 16%,#f08a24 16% 33%,#e23b3b 33% 50%,#7a4bd1 50% 66%,#2a7de1 66% 83%,#2fb36b 83% 100%)'});
   const clockRow=cell('',{padding:'0',gap:'.22em'});
   clockRow.appendChild(cell(String(g.clock||''),{padding:'0',fontSize:'1.05em',lineHeight:'1'}));
   time.appendChild(feather);time.appendChild(clockRow);
   time.appendChild(cell((pro?'SNF  ':'')+String(g.quarterText||''),{padding:'0',fontSize:'.46em',letterSpacing:'.08em',color:'#d9dce6'}));
   const homeSide=side(g.home,1);
   const down=cell(String(g.down||''),{gridColumn:'2 / 4',gridRow:'2',alignSelf:'start',justifySelf:'center',background:'#0b0c10',color:'#fff',fontSize:'.55em',padding:'0 .65em',borderRadius:'0 0 6px 6px',borderLeft:'1px solid #ffffff24',borderRight:'1px solid #ffffff24',borderBottom:'1px solid #ffffff24',zIndex:'2',letterSpacing:'.02em'});
   applyBase('left:'+left+'px;top:'+top+'px;width:'+width+'px;height:'+height+'px;grid-template-columns:minmax(0,1.1fr) auto auto auto minmax(0,1.1fr);grid-template-rows:76% 24%;font-size:'+F+'px;background:transparent;border:0;border-radius:10px;box-shadow:none;overflow:visible;');
   panel.replaceChildren(side(g.away,0),score(g.awayScore,0),homeSide,score(g.homeScore,1),time,down);
   // Round the outer top corners of the glass bar.
   if(panel.children[0])panel.children[0].style.borderRadius='10px 0 0 0';
   if(panel.children[2])panel.children[2].style.borderRadius='0 10px 0 0';
   finish(style,pro?'nbc-snf':'nbc-center-clock',event,aria(g),key);
  }
  panel.hidden=false;panel.style.display='grid';native.style.opacity='0';
 }

 // Condensed strip family: CW, TNT, USA, FloSports, SWAC TV, Prime Video, Netflix.
 const bars={
  cw:{brand:'CW',brandColor:'#ff5a12',brandBg:'#0b0b0b',layout:'cw-condensed',width:.80,height:.72,font:'"Arial Narrow",Impact,Arial,sans-serif',bg:'#0b0b0b',border:'1px solid #1e1e1e',borderTop:'2px solid #ff5a12',borderBottom:'2px solid #ff5a12',radius:'0',shadow:'0 3px 8px #0009'},
  tnt:{brand:'TNT',brandColor:'#e9cb8f',brandBg:'#0b0c0f',layout:'tnt-pill',width:.80,height:.78,font:'Arial,Helvetica,sans-serif',bg:'#0b0c0f',border:'2px solid #d4b06a',radius:'30px',shadow:'0 3px 10px #000b'},
  usa:{brand:'USA',brandColor:'#ffffff',brandBg:'#0a1b2e',layout:'usa',width:.74,height:.72,font:'Arial,Helvetica,sans-serif',bg:'#0a1b2e',border:'1px solid #d62828',borderTop:'2px solid #d62828',radius:'2px',shadow:'0 3px 8px #0009',scoreBg:'#eef2f7',scoreColor:'#10233b'},
  flosports:{brand:'FLO',brandColor:'#37ecb0',brandBg:'#061210',layout:'flo',width:.76,height:.72,font:'Arial,Helvetica,sans-serif',bg:'#071311',border:'1px solid #37ecb0',radius:'0',shadow:'0 3px 8px #0009'},
  swactv:{brand:'SWAC',brandColor:'#f4d479',brandBg:'#3a1424',layout:'swac',width:.80,height:.74,font:'Arial,Helvetica,sans-serif',bg:'#250f18',border:'2px solid #f4d479',radius:'0',shadow:'0 3px 8px #0009'},
  nfltnf:{brand:'TNF',brandColor:'#9ee6ff',brandBg:'#0a1727',layout:'tnf-angled',width:.86,height:.82,font:'Arial,Helvetica,sans-serif',bg:'linear-gradient(100deg,#0a1a2b,#0b1e33 45%,#0a1624)',border:'0',radius:'0',shadow:'0 3px 10px #000c',clip:'polygon(0 0,100% 0,98% 100%,2% 100%)'},
  nflnetflix:{brand:'NETFLIX',brandColor:'#ffeded',brandBg:'#800f19',layout:'netflix-curved',width:.82,height:.78,font:'Arial,Helvetica,sans-serif',bg:'linear-gradient(100deg,#2a0a11,#111318 46%,#111318 54%,#1c2028)',border:'1px solid #c5c8d3',radius:'0',shadow:'0 3px 10px #000c',clip:'polygon(3% 0,97% 0,100% 50%,97% 100%,3% 100%,0 50%)'}
 };
 function renderBar(g,dock,native,style,cfg){
  const event=root.RBUBroadcastPresentation?.current?.();
  const width=Math.round(Math.max(220,Math.min(root.innerWidth-8,dock.width*cfg.width))),height=Math.max(30,Math.round(Math.min(dock.height,49)*cfg.height/0.78));
  const left=Math.max(2,Math.min(dock.left+(dock.width-width)/2,root.innerWidth-width-2)),top=Math.max(0,Math.min(dock.bottom-height,root.innerHeight-height)),F=fsOf(width*1.04);
  const key=JSON.stringify([style,team(g.away),team(g.home),g.awayScore,g.homeScore,g.quarterText,g.clock,g.down,g.downPossession,left,top,width,height,color(g.away),color(g.home),event?.id||0]);
  if(key!==last){
   const sideBg=(c,i)=>'linear-gradient('+(i===0?'100deg':'260deg')+','+mix(c,'#0c0d10',.12)+','+mix(c,'#0c0d10',.58)+')';
   const side=(t,i)=>{
    const c=collegeColor(t);
    const e=cell('',{gridColumn:i===0?'2':'4',gridRow:'1',display:'flex',alignItems:'center',gap:'.3em',justifyContent:'flex-start',background:sideBg(c,i),padding:'0 .35em',overflow:'hidden'});
    e.appendChild(roundel(t,F));
    e.appendChild(cell(teamName(t),{padding:'0',fontSize:'.86em',fontWeight:'900',letterSpacing:'.01em',color:'#fff',textShadow:'0 1px 2px #000',overflow:'hidden',textOverflow:'ellipsis'}));
    return e;
   };
   const score=(n,t,i)=>cell(String(n),{gridColumn:i===0?'3':'5',gridRow:'1',background:cfg.scoreBg||sideBg(collegeColor(t),i),color:cfg.scoreColor||'#fff',padding:'0 .16em',fontSize:'2.05em',lineHeight:'1',textShadow:cfg.scoreBg?'none':'0 2px 4px #000a'});
   const time=cell('',{gridColumn:'6',gridRow:'1',background:'#111318',display:'flex',alignItems:'center',gap:'.28em',padding:'0 .35em',borderLeft:'1px solid #ffffff1c',borderRight:'1px solid #ffffff1c'});
   time.appendChild(cell(String(g.quarterText||''),{padding:'0',fontSize:'.55em',color:'#d6dae2',textTransform:'uppercase'}));
   time.appendChild(cell(String(g.clock||''),{padding:'0',fontSize:'.98em',color:'#fff'}));
   if(style==='cw')Object.assign(time.style,{background:'#0b0b0b'});
   const down=cell(String(g.down||''),{gridColumn:'7',gridRow:'1',background:style==='cw'?'#0b0b0b':(style==='usa'?'#c8102e':style==='nflnetflix'?'#800f19':'#15171d'),color:style==='flosports'?'#37ecb0':style==='swactv'?'#f4d479':style==='tnt'?'#e9cb8f':style==='nfltnf'?'#9ee6ff':'#fff',fontSize:'.68em',padding:'0 .4em',borderLeft:'1px solid #ffffff1c',overflow:'hidden'});
   const brand=cell(cfg.brand,{gridColumn:'1',gridRow:'1',background:cfg.brandBg,color:cfg.brandColor,fontSize:style==='cw'?'1.2em':'.72em',letterSpacing:style==='cw'?'-.05em':'.02em',padding:'0 .45em',borderRight:'1px solid #ffffff1c',fontWeight:'900',textTransform:'uppercase'});
   applyBase('left:'+left+'px;top:'+top+'px;width:'+width+'px;height:'+height+'px;grid-template-columns:auto minmax(0,1.05fr) auto minmax(0,1.45fr) auto auto auto;grid-template-rows:100%;font-family:'+cfg.font+';font-size:'+F+'px;background:'+cfg.bg+';border:'+cfg.border+';'+(cfg.borderTop?'border-top:'+cfg.borderTop+';':'')+(cfg.borderBottom?'border-bottom:'+cfg.borderBottom+';':'')+'border-radius:'+cfg.radius+';box-shadow:'+cfg.shadow+';'+(cfg.clip?'clip-path:'+cfg.clip+';':''));
   panel.replaceChildren(side(g.away,0),score(g.awayScore,g.away,0),side(g.home,1),score(g.homeScore,g.home,1),time,down,brand);
   finish(style,cfg.layout,event,aria(g),key);
  }
  panel.hidden=false;panel.style.display='grid';native.style.opacity='0';
 }
 // Classic retro layouts keep their original compact treatment.
 function renderClassic(g,rect,native,style){
  const theme=style==='classic-1990s'?{bg:'#101010',edge:'#d6d6d6',accent:'#e6bb55',radius:'0px'}:style==='classic-2000s'?{bg:'linear-gradient(#53616d,#111d28 48%,#09121c)',edge:'#99afbf',accent:'#dce7f0',radius:'4px'}:{bg:'#151b27',edge:'#555e70',accent:'#f2c84b',radius:'3px'};
  const horizontal=['cbs','tnt'].includes(style);
  const width=Math.min(rect.width,Math.max(220,root.innerWidth-12),style==='classic-1990s'?480:650);
  const height=Math.max(24,Math.min(44,rect.height*.72));
  const left=Math.max(2,Math.min(rect.left+(rect.width-width)/2,root.innerWidth-width-2));
  const top=Math.max(0,Math.min(rect.bottom-height,root.innerHeight-height));
  const key=JSON.stringify([style,team(g.away),team(g.home),g.awayScore,g.homeScore,g.quarterText,g.clock,g.down,g.downPossession,left,top,width,height,color(g.away),color(g.home)]);
  if(key!==last){
   applyBase('left:'+left+'px;top:'+top+'px;width:'+width+'px;height:'+height+'px;display:grid;grid-template-rows:1fr;grid-template-columns:'+(style==='nbc'?'1.2fr auto 1.2fr auto .95fr 1.05fr':'1fr auto 1fr auto 1.15fr 1.25fr')+';background:'+theme.bg+';border:1px solid '+theme.edge+';border-radius:'+theme.radius+';font-size:'+Math.max(10,Math.min(17,width/32))+'px;box-shadow:0 2px 4px #0009;');
   panel.replaceChildren(
    cell((g.downPossession===0?'▸ ':'')+team(g.away),{background:color(g.away),textShadow:'0 1px 2px #000',overflow:'hidden'}),
    cell(String(g.awayScore),{background:horizontal?'linear-gradient(#fff,#bec7cf)':'#111',color:horizontal?'#111':'#fff',fontSize:'1.45em'}),
    cell((g.downPossession===1?'▸ ':'')+team(g.home),{background:color(g.home),textShadow:'0 1px 2px #000',overflow:'hidden'}),
    cell(String(g.homeScore),{background:horizontal?'linear-gradient(#fff,#bec7cf)':'#111',color:horizontal?'#111':'#fff',fontSize:'1.45em'}),
    cell([g.quarterText,g.clock].filter(Boolean).join(' '),{fontSize:'.83em'}),
    cell(String(g.down||''),{background:horizontal?'#eaf1f6':'transparent',color:horizontal?'#101927':theme.accent,fontSize:'.83em',borderLeft:'1px solid #777'}));
   if((style==='cfl'||style==='ufl') && root.RBC27Logos?.url){
    [g.away,g.home].forEach((club,i)=>{
     const mark=root.document.createElement('img');
     mark.alt='';mark.src=root.RBC27Logos.url(club);
     const size=Math.min(height-4,width*.045);
     mark.style.cssText='width:'+size+'px;height:'+size+'px;object-fit:contain;margin-right:3px;flex-shrink:0';
     const cell=panel.children[i*2];
     cell.style.padding='0';cell.prepend(mark);
    });
   }
   panel.setAttribute('data-network',style);panel.setAttribute('data-layout',style);panel.setAttribute('aria-label',aria(g));
   last=key;
  }
  panel.hidden=false;panel.style.display='grid';native.style.opacity='0';
 }
 // Cosmetic polling must not query engine state until the native loading overlay has finished.
 function booting(){
  const boot=root.document?.getElementById?.('rbu-boot');
  if(boot?.id!=='rbu-boot'||boot.hidden||boot.getAttribute?.('aria-hidden')==='true')return false;
  const css=root.getComputedStyle?.(boot);
  return !css||(css.display!=='none'&&css.visibility!=='hidden'&&css.opacity!=='0');
 }

 // Original network and broadcast date for each curated challenge.
 // Package IDs describe original game recreations, not licensed assets.
 const momentPackages=Object.freeze({
  'nfl-super-bowl-xlii-giants-drive':{id:'fox-2008-super-bowl',network:'nflfox',layout:'silver',year:2007,broadcastYear:2008,label:'SUPER BOWL XLII'},
  'nfl-minneapolis-miracle':{id:'fox-2017-divisional',network:'nflfox',layout:'bottom',year:2017,broadcastYear:2018,label:'NFC DIVISIONAL'},
  'college-2006-rose-bowl-texas-usc':{id:'abc-2006-rose-bowl',network:'abc',layout:'corner',year:2005,broadcastYear:2006,label:'ROSE BOWL'},
  'college-2007-fiesta-boise-oklahoma':{id:'fox-2007-fiesta',network:'fox',layout:'silver',year:2006,broadcastYear:2007,label:'FIESTA BOWL'},
  'nfl-super-bowl-li-patriots-comeback':{id:'fox-2017-super-bowl',network:'nflfox',layout:'bottom',year:2016,broadcastYear:2017,label:'SUPER BOWL LI'},
  'nfl-2014-nfc-championship-seahawks-comeback':{id:'fox-2015-nfc-championship',network:'nflfox',layout:'bottom',year:2014,broadcastYear:2015,label:'NFC CHAMPIONSHIP'},
  'college-2005-bush-push-usc-notre-dame':{id:'nbc-2005-notre-dame',network:'nbc',layout:'top',year:2005,broadcastYear:2005,label:'NOTRE DAME FOOTBALL'},
  'college-2013-iron-bowl-kick-six':{id:'cbs-2013-iron-bowl',network:'cbs',layout:'top',year:2013,broadcastYear:2013,label:'IRON BOWL'},
  'college-2007-app-state-michigan':{id:'btn-2007-opening',network:'big-ten-style',layout:'top',year:2007,broadcastYear:2007,label:'BIG TEN FOOTBALL'},
  'nfl-super-bowl-xlii-helmet-catch':{id:'fox-2008-helmet-catch',network:'nflfox',layout:'silver',year:2007,broadcastYear:2008,label:'SUPER BOWL XLII'},
  'nfl-super-bowl-xlix-malcolm-butler':{id:'nbc-2015-super-bowl',network:'nbc',layout:'top',year:2014,broadcastYear:2015,label:'SUPER BOWL XLIX'},
  'nfl-2021-afc-divisional-13-seconds':{id:'cbs-2022-afc-divisional',network:'cbs',layout:'top',year:2021,broadcastYear:2022,label:'AFC DIVISIONAL'},
  'college-2018-rose-bowl-georgia-oklahoma':{id:'espn-2018-rose-bowl',network:'espn',layout:'top',year:2017,broadcastYear:2018,label:'ROSE BOWL'},
  'college-2018-cfp-national-championship':{id:'espn-2018-cfp-championship',network:'espn',layout:'top',year:2017,broadcastYear:2018,label:'CFP NATIONAL CHAMPIONSHIP'}
 });
 function momentPackage(id){const p=momentPackages[id];return p&&Object.prototype.hasOwnProperty.call(momentPackages,id)?{...p}:null;}
 function activeMomentPackage(){
  try{
   if(!root.global?.gmlexhibition||root.RBC27?.online?.())return null;
   return momentPackage(root.RBC27?.controller?.()?.rbExpansionHistoricMomentId);
  }catch(_){return null;}
 }
 // Original pixel-game adaptation of the silver, top-screen FOX 2008 bar.
 // The source of all digits remains the live native scoreboard.
 function renderHistoricFox(g,native){
  const r=root.document.getElementById('canvas')?.getBoundingClientRect?.();
  if(!r||r.width<100||r.height<40){restore();return;}
  const width=Math.floor(r.width),height=Math.max(19,Math.min(32,Math.round(r.height*.052)));
  const left=r.left,top=r.top+Math.max(2,Math.round(r.height*.018)),F=Math.max(9,Math.min(17,height*.51));
  const key=JSON.stringify(['fox2008',left,top,width,height,team(g.away),team(g.home),g.awayScore,g.homeScore,g.clock,g.quarterText,g.down,g.downPossession]);
  if(key!==last){
   applyBase('left:'+left+'px;top:'+top+'px;width:'+width+'px;height:'+height+'px;grid-template-columns:1.1fr auto auto auto auto 1fr;grid-template-rows:100%;gap:2px;padding:2px 3px 2px 0;background:linear-gradient(#e9eced 0%,#a6afb9 20%,#535d67 48%,#333b44 49%,#c4cbd1 95%);border-top:2px solid #c52f27;border-bottom:1px solid #16191d;box-shadow:0 2px 3px #0008;font-size:'+F+'px;');
   const chrome={background:'linear-gradient(#5b646c,#14181c 44%,#343a40)',border:'1px solid #e7eaed',borderRadius:'5px',textShadow:'0 1px 1px #000',padding:'0 .36em',gap:'.35em'};
   const brand=cell('',{justifyContent:'flex-end',gap:'.22em',padding:'0 .35em'});
   brand.appendChild(cell('NFL',{background:'#e8be53',color:'#17191c',border:'1px solid #222',padding:'0 .15em',fontSize:'.82em'}));
   brand.appendChild(cell('ON FOX',{background:'#17191c',color:'#fff',border:'1px solid #e5e7e9',padding:'0 .19em',fontSize:'.82em'}));
   const side=(t,score,i)=>{const poss=g.downPossession===i;const e=cell('',{...chrome,background:poss?'linear-gradient('+mix(color(t),'#ffffff',.27)+','+mix(color(t),'#000000',.36)+')':chrome.background,borderTop:poss?'2px solid #8eaddd':chrome.border});
    e.appendChild(cell(team(t),{padding:'0',fontWeight:'800'}));e.appendChild(cell(String(score),{padding:'0',fontWeight:'900'}));return e;};
   const clock=cell('',chrome);clock.appendChild(cell(String(g.clock||''),{padding:'0',color:'#fff'}));clock.appendChild(cell(String(g.quarterText||''),{padding:'0',color:'#e9c15d',fontSize:'.82em'}));
   const down=cell(String(g.down||''),{background:'linear-gradient(#fff,#a3aab1)',color:'#17191c',border:'1px solid #fff',borderRadius:'5px',fontSize:'.88em',padding:'0 .4em'});
   const end=cell('SUPER BOWL XLII',{color:'#12171d',fontSize:'.65em',letterSpacing:'.06em',justifyContent:'flex-end',overflow:'hidden'});
   panel.replaceChildren(brand,side(g.away,g.awayScore,0),side(g.home,g.homeScore,1),clock,down,end);
   panel.setAttribute('data-network','nflfox');panel.setAttribute('data-layout','fox-2008-super-bowl');panel.setAttribute('aria-label',aria(g));last=key;
  }
  panel.hidden=false;panel.style.display='grid';native.style.opacity='0';
 }
 // Resolve the package from the *current* season, not the original save year.
 // These original recreations cover package eras, not a different invented
 // graphic for every calendar year. Unknown networks keep the native package.
 function coachEra(){
  try{
   const R=root.RBC27,m=R?.master?.(),saved=root.RBC27CoachMode?.saved?.();
   if(!saved||!m||R.online()||root.global?.gmlexhibition||m.rbHS||Number(m.gmlqb_mode)||root.RBC27Career?.signedPlayer?.(m))return null;
   const side=root.RBC27CoachMode?.side?.()||saved.side;
   if(side!=='college'&&side!=='nfl')return null;
   if(!m.gmlco_mode&&!(side==='nfl'&&root.RBC27FranchiseMatch?.active?.()))return null;
   const start=Number(root.RBC27CoachMode?.historicalYear?.()||2026);
   const n=Number(side==='nfl'?(root.RBC27ProLeague?.state?.()?.year??m.gmlyear):m.gmlyear);
   const year=n>=1998?Math.floor(n):start+Math.max(0,Math.floor(n||1)-1);
   return {side,year};
  }catch(_){return null;}
 }
 function eraPackage(side,year,network){
  if(!Number.isInteger(year)||year<1998||year>=2025)return null;
  const net=String(network||'').toLowerCase();
  if(side==='nfl'&&(net==='fox'||net==='nflfox')){
   if(year<=2002)return {id:'fox-1998',network:'nflfox',layout:'corner'};
   if(year<=2005)return {id:'fox-2003',network:'nflfox',layout:'top'};
   if(year<=2009)return {id:'fox-2006',network:'nflfox',layout:'silver'};
   if(year<=2011)return {id:'fox-2010',network:'nflfox',layout:'corner'};
   if(year<=2013)return {id:'fox-2012',network:'nflfox',layout:'top'};
   if(year<=2016)return {id:'fox-2014',network:'nflfox',layout:'bottom'};
   return {id:year<=2019?'fox-2017':year<=2022?'fox-2020':'fox-2023',network:'nflfox',layout:'bottom'};
  }
  if(side==='college'&&['espn','abc','sec-style','acc-style','cfp'].includes(net)){
   const network=net==='abc'?'abc':'espn';
   if(year<=2006)return {id:'espn-pre2007',network,layout:'corner'};
   if(year<=2009)return {id:'espn-2007',network,layout:'bottom'};
   if(year<=2014)return {id:'espn-2010',network,layout:'bottom'};
   if(year<=2017)return {id:'espn-2015',network,layout:'stack'};
   if(year<=2019)return {id:'espn-2018',network,layout:'bottom'};
   return {id:year<=2023?'espn-2020':'espn-2024',network,layout:'bottom'};
  }
  if(net==='cbs')return {id:year<=2008?'cbs-pre2009':year<=2012?'cbs-2009':year<=2015?'cbs-2013':year<=2020?'cbs-2016':'cbs-2021',network:'cbs',layout:year<=2008?'corner':year<=2012?'top':'bottom'};
  if(side==='nfl'&&(net==='nbc'||net==='nflnbc')&&year>=2006)return {id:year<=2008?'nbc-2006':year<=2011?'nbc-2009':year<=2014?'nbc-2012':year<=2017?'nbc-2015':year<=2021?'nbc-2018':'nbc-2022',network:'nflnbc',layout:'bottom'};
  return null;
 }
 function currentEraPackage(g){
  if(selectedStyle!=='native')return null;
  const era=coachEra();if(!era)return null;
  const net=String(g?.scorebug||'').toLowerCase();
  const invalid=era.side==='nfl'&&((net==='nflnbc'&&era.year<2006)||(net==='nfltnf'&&era.year<2022)||(net==='nflnetflix'&&era.year<2024)||(net==='nflespn'&&era.year<2006));
  const lateCollege=era.side==='college'&&((net==='sec-style'&&era.year<2014)||(net==='acc-style'&&era.year<2019)||(net==='cfp'&&era.year<2014)||(net==='big-ten-style'&&era.year<2007)||(net==='cw'&&era.year<2023));
  const chosen=invalid?'nflfox':lateCollege?'espn':net;
  const p=eraPackage(era.side,era.year,chosen);
  return p?{...p,year:era.year}:null;
 }
 function renderEra(g,native,p){
  const r=root.document.getElementById?.('canvas')?.getBoundingClientRect?.();
  if(!r?.width||!r.height){restore();return;}
  const stacked=p.layout==='stack',top=p.layout==='top'||p.layout==='silver',corner=p.layout==='corner';
  const w=Math.floor(r.width*(stacked?.27:corner?.48:top?.96:.70));
  const h=Math.max(20,Math.min(43,Math.round(r.height*.065)))*(stacked?3:1);
  const left=Math.round(r.left+(stacked?r.width-w-8:corner||top?6:(r.width-w)/2));
  const y=Math.round(r.top+(corner||top?6:r.height-h-8));
  const key=JSON.stringify([p.id,p.year,left,y,w,h,g.awayScore,g.homeScore,g.clock,g.quarterText,g.down,g.downPossession,team(g.away),team(g.home)]);
  if(key!==last){
   const silver=p.layout==='silver'||p.id==='espn-2007'||p.id==='espn-2010'||p.id==='cbs-2009';
   const retro=p.id==='espn-2007'||p.id==='fox-1998';
   const flat=/-(2017|2018|2020|2021|2022|2023|2024)$/.test(p.id);
   const dark=retro?'linear-gradient(#50565c,#121519 48%,#32383c)':silver?'linear-gradient(#65727e,#111a23 48%,#34404b)':flat?'#141b25':'linear-gradient(#465361,#18202c 55%)';
   const edge=silver?'#bfc7ce':'#727d89',F=Math.max(9,Math.min(17,Math.floor((stacked?h/3:h)*.53)));
   applyBase('left:'+left+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px;grid-template-columns:'+(stacked?'1fr auto':'1fr auto 1fr auto auto auto')+';grid-template-rows:'+(stacked?'repeat(3,1fr)':'100%')+';background:'+(silver?'linear-gradient(#dce0e3,#7b8792,#bec7cf)':'#171c23')+';border:1px solid '+edge+';gap:1px;padding:1px;font-size:'+F+'px;box-shadow:0 2px 4px #0009;');
   const side=(t,i)=>cell((g.downPossession===i?'▸ ':'')+team(t),{background:color(t),textShadow:'0 1px 2px #000',overflow:'hidden',justifyContent:'flex-start'});
   const score=n=>cell(String(n),{background:dark,fontSize:'1.2em'});
   const clock=cell([g.quarterText,g.clock].filter(Boolean).join(' '),{background:dark,fontSize:'.86em'});
   const down=cell(String(g.down||''),{background:silver?'#dbe1e6':'#313c49',color:silver?'#17202a':'#fff',fontSize:'.8em'});
   panel.replaceChildren(side(g.away,0),score(g.awayScore),side(g.home,1),score(g.homeScore),clock,down);
   if(p.label){
    const names={nflfox:'FOX',fox:'FOX',abc:'ABC',nbc:'NBC',cbs:'CBS','big-ten-style':'BIG TEN NETWORK'};
    const brand=cell((names[p.network]||p.network.toUpperCase())+' • '+p.label,{fontSize:'.68em',background:dark,color:'#fff',padding:'0 .35em',overflow:'hidden'});
    panel.style.gridTemplateColumns='auto 1fr auto 1fr auto auto auto';
    panel.replaceChildren(brand,...Array.from(panel.children));
    panel.setAttribute('data-broadcast-year',String(p.broadcastYear));
   }else panel.removeAttribute?.('data-broadcast-year');
   panel.setAttribute('data-network',p.network);panel.setAttribute('data-layout',p.id);panel.setAttribute('data-season',String(p.year));panel.setAttribute('aria-label',aria(g));last=key;
  }
  panel.hidden=false;panel.style.display='grid';native.style.opacity='0';
 }
 function tick(){
  if(booting()||root.document?.hidden)return;
  try{
   if(!root.RBC27||root.RBC27.online()||root.RBC27H2HGameplay?.suppressScorebug||root.RBC27CareerStart?.practice?.() || root.RBEPracticeMode?.active?.() || root.sessionStorage?.getItem?.('rbe_practice_mode') === '1'){restore();return;}
   const native=root.document.querySelector('canvas#rbc-scorebug');
   const renderer=root.RBCScorebug;
   // Leaving an explicit network must release the old override before
   // deriving the historical package from the game's scheduled network.
   if(selectedStyle==='native'&&renderer?.forced&&typeof renderer.clearForce==='function')renderer.clearForce();
   const info=renderer?.inspect?.(),g=info?.game;
   if(!native||!info?.visible||!g?.away||!g?.home){restore();return;}
   const league=[root.RBC27CFL,root.RBC27UFL].find(l=>l?.activeMatch?.());
   if(league){
    const rect=native.getBoundingClientRect();
    if(rect.width<100||rect.height<10){restore();return;}
    if(hidden!==native){restore();hidden=native;previousOpacity=native.style.opacity;}
    if(!panel)panel=create();
    const live=league.scoreboard(g);
    renderClassic(live,rect,native,live.scorebug);
    return;
   }
   const moment=activeMomentPackage();
   if(moment){
    if(hidden!==native){restore();hidden=native;previousOpacity=native.style.opacity;}
    if(!panel)panel=create();
    if(moment.id==='fox-2008-super-bowl')renderHistoricFox(g,native);else renderEra(g,native,moment);
    return;
   }
   const era=currentEraPackage(g);
   if(era){
    if(hidden!==native){restore();hidden=native;previousOpacity=native.style.opacity;}
    if(!panel)panel=create();
    renderEra(g,native,era);return;
   }
   // Prefer the upstream artwork and its own score-roll animations whenever
   // the original renderer is present. Keep custom styles as fallbacks.
   const upstream=root.RBCScorebug;
   const original=['cw','abc','espn','fox','cbs','nbc','tnt','usa','flosports','swactv','cfp','nflespn','nflfox','nflnbc','nfltnf','nflnetflix'];
   if(upstream.build&&typeof upstream.force==='function'&&typeof upstream.clearForce==='function'){
    if(selectedStyle==='native'){
     if(upstream.forced)upstream.clearForce();
     restore();return;
    }
    if(original.includes(selectedStyle)){
     if(upstream.forced!==selectedStyle)upstream.force(selectedStyle);
     if(original.includes(String(upstream.inspect()?.game?.scorebug).toLowerCase())){restore();return;}
    }else if(upstream.forced)upstream.clearForce();
   }
   const detected=String(g.scorebug).toLowerCase();
   const style=selectedStyle==='native'&&styles.includes(detected)?detected:selectedStyle;
   if(style==='native'){restore();return;}
   const rect=native.getBoundingClientRect();
   if(rect.width<100||rect.height<10){restore();return;}
   if(hidden!==native){restore();hidden=native;previousOpacity=native.style.opacity;}
   if(!panel)panel=create();
   if(['espn','abc','cfp','sec-style','acc-style','nflespn'].includes(style)){const dock=root.RBUBroadcastPresentation?.collegeDock?.();if(dock){renderBlitz(g,dock,native,style);return;}}
   if(['fox','nflfox','big-ten-style'].includes(style)){const dock=root.RBUBroadcastPresentation?.collegeDock?.();if(dock){renderFox(g,dock,native,style);return;}}
   if(style==='cbs'){const dock=root.RBUBroadcastPresentation?.collegeDock?.();if(dock){renderCbs(g,dock,native,style);return;}}
   if(['nbc','nflnbc'].includes(style)){const dock=root.RBUBroadcastPresentation?.collegeDock?.();if(dock){renderNbc(g,dock,native,style);return;}}
   if(bars[style]){const dock=root.RBUBroadcastPresentation?.collegeDock?.();if(dock){renderBar(g,dock,native,style,bars[style]);return;}}
   renderClassic(g,rect,native,style);
  }catch(e){restore();}
 }
 function stop(){restore();if(panel)panel.style.display='none';}
 const timer=root.setInterval(()=>{tick();if(panel?.hidden)panel.style.display='none';},200);
 root.RBUClassicBroadcast={styles,setStyle(value){stop();return setStyle(value);},eraPackage,coachEra,momentPackage,getStyle:()=>activeMomentPackage()?.network||(currentEraPackage(root.RBCScorebug?.inspect?.()?.game)?.network||selectedStyle),destroy(){root.clearInterval(timer);stop();panel?.remove();delete root.RBUClassicBroadcast;}};
 root.addEventListener('pagehide',stop);
})(window);
