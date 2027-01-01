/* Broadcast-specific player stat placement and readable HUD strips.
   Native HUD supplies the exact text. Every broadcast style now gets a dark,
   safe-area aware strip in the top HUD band so the quarterback line stays
   readable over bright crowds; X-Factor progress is appended when enabled. */
(function(root){
 'use strict';
 const strips=[null,null],last=[0,0];
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 function profile(controller){
  const explicit=root.RBUClassicBroadcast?.getStyle?.();
  return String(explicit&&explicit!=='native'?explicit:root.RBCScorebug?.inspect?.()?.game?.scorebug||controller?.gmlscorebug||'').toLowerCase();
 }
 function layout(id){return id==='nflfox'?'fox-right':'top';}
 function hide(i){if(strips[i])strips[i].style.display='none';}
 function make(i){
  safeAreas();
  const e=root.document.createElement('div');e.setAttribute('role','status');e.setAttribute('aria-live','off');e.setAttribute('aria-label',i===0?'Offense player stats':'Defense player stats');
  Object.assign(e.style,{position:'fixed',display:'none',pointerEvents:'none',zIndex:'2147483001',boxSizing:'border-box',alignItems:'center',justifyContent:'center',background:'linear-gradient(110deg,rgba(11,19,31,.95),rgba(4,10,18,.95))',color:'#fff',border:'2px solid #0a1220',borderLeft:'4px solid '+(i===0?'#ffcf5a':'#ff4655'),boxShadow:'3px 3px 0 rgba(0,0,0,.55)',fontFamily:'Bahnschrift,"Arial Narrow","Roboto Condensed",Arial,sans-serif',fontWeight:'800',fontStyle:'normal',letterSpacing:'.035em',fontVariantNumeric:'tabular-nums',whiteSpace:'nowrap',padding:'0 9px',overflow:'hidden',lineHeight:'1',textShadow:'0 1px 2px #000'});
  root.document.body.appendChild(e);return strips[i]=e;
 }
 let safeProbe=null,safeCache={key:'',top:0,left:0,right:0,bottom:0};
 function safeAreas(){
  const key=[root.innerWidth||0,root.innerHeight||0].join(':');
  if(safeCache.key===key)return safeCache;
  safeCache={key,top:0,left:0,right:0,bottom:0};
  try{
   const d=root.document;
   if(!d?.body||!d.createElement)return safeCache;
   if(!safeProbe){safeProbe=d.createElement('div');safeProbe.style.cssText='position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top,0px);padding-right:env(safe-area-inset-right,0px);padding-bottom:env(safe-area-inset-bottom,0px);padding-left:env(safe-area-inset-left,0px)';d.body.appendChild(safeProbe);}
   const cs=root.getComputedStyle?root.getComputedStyle(safeProbe):null;
   if(cs){safeCache.top=parseFloat(cs.paddingTop)||0;safeCache.right=parseFloat(cs.paddingRight)||0;safeCache.bottom=parseFloat(cs.paddingBottom)||0;safeCache.left=parseFloat(cs.paddingLeft)||0;}
  }catch(_){}
  return safeCache;
 }
 function visibleRect(el){
  if(!el||el.hidden)return null;
  try{
   const cs=root.getComputedStyle?root.getComputedStyle(el):null;
   if(cs&&(cs.display==='none'||cs.visibility==='hidden'||Number(cs.opacity)===0))return null;
   const r=el.getBoundingClientRect?.();if(!r||!(r.width>1)||!(r.height>1))return null;
   return r;
  }catch(_){return null;}
 }
 function capture(controller,player,name,stats,cpuSide){
  const i=player?.gmloffense?0:1;
  root.RBUStatCommentary?.capturePlayer?.(controller,player,name);
  try{
   const info=root.RBCScorebug?.inspect?.();
   if(!info?.visible||root.RBC27?.online?.()||root.RBUPregame?.active?.()||!name||!stats){hide(i);return false;}
   const d=root.document,native=d.getElementById('rbc-scorebug'),custom=d.getElementById('rbu-classic-scorebug');
   const bug=custom&&!custom.hidden&&custom.style.display!=='none'?custom:native;
   const field=d.getElementById('canvas');
   if(!bug||!field){hide(i);return false;}
   const r=bug.getBoundingClientRect(),f=field.getBoundingClientRect();
   const fRight=Number.isFinite(f.right)?f.right:(Number(f.left)||0)+(Number(f.width)||0);
   const fLeft=Number.isFinite(f.left)?f.left:0;
   const vw=Number(root.innerWidth)||Math.max(320,fRight);
   const right=Math.min(fRight,vw),left=Math.max(fLeft,0);
   // The strip lives in the top band, below the playbook banner, so it no
   // longer depends on free space beside the bottom scorebug. Keep it on
   // mobile landscape and portrait instead of falling back to native text.
   if(!(r.width>100)||!(r.height>10)){hide(i);return false;}
   let playerProfile=null;
   const settings=root.RBUAbilitySettings?.get?.();
   const practice=root.RBEPracticeMode?.active?.()||root.RBC27CareerStart?.practice?.();
   if(settings?.enabled!==false&&settings?.indicators!==false&&(!practice||settings?.practiceAbilities)){
    try{playerProfile=root.RBUPlayerAbilities?.nativeProfile?.(player)||null;}catch(_){}
   }
   const ability=playerProfile?.gamebreaker||null;
   const text=(name+'  '+stats+(ability?'  |  '+(ability.active?'X-FACTOR ACTIVE':'X-FACTOR '+ability.progress+'/'+ability.target):playerProfile?.designation==='SUPERSTAR'?'  |  SUPERSTAR':'')).toUpperCase();
   const e=strips[i]||make(i);
   const safe=safeAreas();
   const vh=Number(root.innerHeight)||Math.max(240,Number(f.height)||720);
   const h=clamp(Math.round(vh*.033),22,28);
   const banner=visibleRect(d.getElementById('rbc-play-btn'));
   // Stay below the playbook banner and the native pause control, and away
   // from notch safe areas. The top band never overlaps X-Factor panels.
   const top=Math.round(safe.top+Math.max(48,banner?banner.bottom+6:0));
   const maxW=Math.max(170,Math.min(vw*.54,560));
   e.textContent=text;e.title=text;
   Object.assign(e.style,{display:'flex',visibility:'hidden',width:'max-content',height:h+'px',top:top+'px',left:'0px',right:'auto',maxWidth:maxW+'px',fontSize:'12px'});
   const natural=Math.max(1,e.getBoundingClientRect().width||text.length*7);
   let font=clamp(Math.min(14,h*.56),9,14);
   const neededAt=natural*font/12;
   if(neededAt>maxW)font=Math.max(9,Math.floor(font*maxW/neededAt*10)/10);
   e.style.fontSize=font+'px';
   // Re-measure at the chosen size; if the name/stat line still cannot fit on
   // a very cramped phone, keep it legible and let the box clip only overflow.
   const width=Math.min(maxW,Math.max(140,Math.ceil(e.getBoundingClientRect().width||neededAt)+2));
   const padSide=6;
   if(i===0){Object.assign(e.style,{left:Math.round(Math.max(left,safe.left)+padSide)+'px',right:'auto'});}
   else{Object.assign(e.style,{right:Math.round(Math.max(vw-right,safe.right)+padSide)+'px',left:'auto',borderLeft:'2px solid #0a1220',borderRight:'4px solid #ff4655'});}
   Object.assign(e.style,{visibility:'visible',width:width+'px',display:'flex'});
   last[i]=root.performance?.now?.()??Date.now();return true;
  }catch(_){hide(i);return false;}
 }
 /* Dynamic safe position for the native Change Play / Coverage button.
   Receivers line up across the whole field, so the native fixed top corner can
   cover an outside receiver on phones. Score every HUD corner against the
   current eligible receiver rectangles and use the first clear corner. */
 function placeAudible(inst){
  const pos=audiblePosition(inst);
  if(!pos)return false;
  inst.x=pos.x;inst.y=pos.y;inst.rbuxAudibleZone=pos.zone;return true;
 }
 function audiblePosition(inst){
  try{
   const d=root.document,cv=d?.getElementById?.('canvas')?.getBoundingClientRect?.();
   const guiW=Number(root.display_get_gui_width?.()),guiH=Number(root.display_get_gui_height?.());
   if(!cv||!(cv.width>0)||!(cv.height>0)||!(guiW>0)||!(guiH>0))return null;
   const spriteW=Number(inst?.sprite_width)||Number(inst?.gmlsprite_width)||97;
   const spriteH=Number(inst?.sprite_height)||Number(inst?.gmlsprite_height)||34;
   const w=clamp(spriteW,52,Math.min(150,guiW-24)),h=clamp(spriteH,24,Math.min(76,guiH-24));
   const sx=guiW/cv.width,sy=guiH/cv.height,safe=safeAreas();
   const pad={left:safe.left*sx+6,right:safe.right*sx+6,top:safe.top*sy+4,bottom:safe.bottom*sy+6};
   const receivers=[];
   try{
    const bu=root.g_pBuiltIn,arr=bu?.view_camera;
    if(arr&&typeof root.camera_get_view_x==='function'){
     const vc=arr[0]!=null?arr[0]:(Array.isArray(bu.view_current)?bu.view_current[0]:bu.view_current);
     const cx=Number(root.camera_get_view_x(vc)),cy=Number(root.camera_get_view_y(vc)),cw=Number(root.camera_get_view_width(vc)),ch=Number(root.camera_get_view_height(vc));
     if([cx,cy,cw,ch].every(Number.isFinite)&&cw>0&&ch>0&&typeof root.GetWithArray==='function'){
      const raw=root.GetWithArray(typeof root.YYASSET_REF==='function'?root.YYASSET_REF(0x6c):0x6c);
      for(const k in raw){const p=raw[k];if(!p||typeof p!=='object'||p.gmldead||p.gmloffense===false||![2,3,4].includes(Number(p.gmlposition)))continue;
       const gx=(Number(p.x)-cx)/cw*guiW,gy=(Number(p.y)-cy)/ch*guiH;if(Number.isFinite(gx)&&Number.isFinite(gy))receivers.push({x:gx-12,y:gy-34,w:24,h:42});}
     }
    }
   }catch(_){}
   // Reserved HUD areas: playbook banner and QB stat strip on the left,
   // plus the live X-Factor panels and Coach Mode ticker band.
   const reserved=[{x:pad.left-6,y:pad.top-4,w:Math.min(guiW*.6,190),h:Math.min(34,Math.max(24,30*sy))}];
   const extra=[],panelTops=[];let stripBottomGui=0;
   try{
    const boxOf=el=>{
     const r=el?.getBoundingClientRect?.();if(!r||!(r.width>1)||!(r.height>1))return null;
     const cs=root.getComputedStyle?root.getComputedStyle(el):null;
     if(cs&&(cs.display==='none'||cs.visibility==='hidden'||Number(cs.opacity)===0))return null;
     return {x:(r.left-cv.left)*sx,y:(r.top-cv.top)*sy,w:r.width*sx,h:r.height*sy};
    };
    const strips=d.querySelectorAll?.('[aria-label="Offense player stats"],[aria-label="Defense player stats"]')||[];
    for(const el of strips){const b=boxOf(el);if(b){extra.push(b);if(b.y>pad.top+10)stripBottomGui=Math.max(stripBottomGui,b.y+b.h);}}
    const panels=d.querySelectorAll?.('#rbuxf-root .rbuxf-panel')||[];
    for(const el of panels){const b=boxOf(el);if(b){extra.push(b);panelTops.push(b.y);}}
   }catch(_){}
   // Keep bottom candidates above the broadcast scorebug, classic scorebug,
   // ticker, and live X-Factor panels.
   let hudTopGui=guiH;
   try{
    for(const id of ['rbc-scorebug','rbu-classic-scorebug','rbe-weekly-ticker']){
     const r=d.getElementById(id)?.getBoundingClientRect?.();
     if(r&&r.height>1&&r.top>cv.top+cv.height*.5)hudTopGui=Math.min(hudTopGui,(r.top-cv.top)*sy);
    }
   }catch(_){}
   for(const t of panelTops)if(t>pad.top)hudTopGui=Math.min(hudTopGui,t);
   const bottomY=Math.max(pad.top+2,hudTopGui-4-h);
   const lowerTop=Math.max(pad.top+36,stripBottomGui+4);
   const candidates=[
    {x:guiW-w-pad.right,y:pad.top,zone:'top-right'},
    {x:pad.left,y:Math.min(guiH-h-pad.bottom,lowerTop),zone:'top-left-lower'},
    {x:guiW-w-pad.right,y:bottomY,zone:'bottom-right'},
    {x:pad.left,y:bottomY,zone:'bottom-left'}
   ];
   let best=null;
   for(const c of candidates){
    const rect={x:clamp(c.x,pad.left,Math.max(pad.left,guiW-w-pad.right)),y:clamp(c.y,pad.top,Math.max(pad.top,guiH-h-pad.bottom)),w,h};
    let overlap=0;
    for(const box of receivers.concat(reserved,extra)){
     const ox=Math.min(rect.x+rect.w,box.x+box.w)-Math.max(rect.x,box.x);
     const oy=Math.min(rect.y+rect.h,box.y+box.h)-Math.max(rect.y,box.y);
     if(ox>0&&oy>0)overlap+=ox*oy;
    }
    // Keep the button clear of the bottom scorebug / ticker band, the native
    // joystick corner and the pause control at the top centre.
    if(c.zone.indexOf('bottom')===0){
     if(rect.y+rect.h>hudTopGui-2)overlap+=1e6;
     if(c.zone==='bottom-left')overlap+=1e6;
    }
    const pause={x:guiW*.5-18,y:pad.top,w:36,h:Math.max(12,16*sy)};
    const px=Math.min(rect.x+rect.w,pause.x+pause.w)-Math.max(rect.x,pause.x),py=Math.min(rect.y+rect.h,pause.y+pause.h)-Math.max(rect.y,pause.y);
    if(px>0&&py>0)overlap+=px*py*4;
    if(!best||overlap<best.overlap)best={rect,overlap,zone:c.zone};
    if(overlap===0)break;
   }
   return {x:Math.round(best.rect.x),y:Math.round(best.rect.y),w:Math.round(w),h:Math.round(h),zone:best.zone,overlap:best.overlap};
  }catch(_){return null;}
 }
 // Cosmetic polling must not query engine state until the native loading overlay has finished.
 function booting(){
  const boot=root.document?.getElementById?.('rbu-boot');
  if(boot?.id!=='rbu-boot'||boot.hidden||boot.getAttribute?.('aria-hidden')==='true')return false;
  const css=root.getComputedStyle?.(boot);
  return !css||(css.display!=='none'&&css.visibility!=='hidden'&&css.opacity!=='0');
 }
 const timer=root.setInterval(()=>{if(booting()||root.document?.hidden)return;const now=root.performance?.now?.()??Date.now();for(let i=0;i<2;i++)if(now-last[i]>300||!root.RBCScorebug?.inspect?.()?.visible||root.RBUPregame?.active?.())hide(i);},100);
 root.RBUPlayerStats={capture,profile,layout,audiblePosition,placeAudible,safeAreas};
 root.addEventListener?.('pagehide',()=>{root.clearInterval?.(timer);strips.forEach(e=>e?.remove());safeProbe?.remove?.();});
})(window);
