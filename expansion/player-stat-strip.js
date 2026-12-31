/* Broadcast-specific player stat placement. Native HUD supplies the exact text.
   The FOX NFL layout follows the supplied Super Bowl LVII reference.
   Unverified networks and cramped screens keep the native top HUD. */
(function(root){
 'use strict';
 const strips=[null,null],last=[0,0];
 function profile(controller){
  const explicit=root.RBUClassicBroadcast?.getStyle?.();
  return String(explicit&&explicit!=='native'?explicit:root.RBCScorebug?.inspect?.()?.game?.scorebug||controller?.gmlscorebug||'').toLowerCase();
 }
 function layout(id){return id==='nflfox'?'fox-right':null;}
 function hide(i){if(strips[i])strips[i].style.display='none';}
 function make(i){
  const e=root.document.createElement('div');e.setAttribute('role','status');e.setAttribute('aria-live','off');
  Object.assign(e.style,{position:'fixed',display:'none',pointerEvents:'none',zIndex:'2147483001',boxSizing:'border-box',alignItems:'center',justifyContent:'center',background:'linear-gradient(110deg,#171b1ed9,#071c25e6)',color:'#fff',borderTop:'1px solid #b9c5cc88',borderBottom:'1px solid #52646e88',fontFamily:'Arial,sans-serif',fontWeight:'700',fontStyle:'italic',fontVariantNumeric:'tabular-nums',whiteSpace:'nowrap',padding:'0 8px',overflow:'hidden',textOverflow:'ellipsis',lineHeight:'1',textShadow:'0 1px 2px #000'});
  root.document.body.appendChild(e);return strips[i]=e;
 }
 function capture(controller,player,name,stats,cpuSide){
  const i=player?.gmloffense?0:1;
  root.RBUStatCommentary?.capturePlayer?.(controller,player,name);
  try{
   const info=root.RBCScorebug?.inspect?.();
   if(!layout(profile(controller))||!info?.visible||root.RBC27?.online?.()||root.RBUPregame?.active?.()||!name||!stats){hide(i);return false;}
   const native=root.document.getElementById('rbc-scorebug'),custom=root.document.getElementById('rbu-classic-scorebug');
   const bug=custom&&!custom.hidden&&custom.style.display!=='none'?custom:native;
   const field=root.document.getElementById('canvas');
   if(!bug||!field){hide(i);return false;}
   const r=bug.getBoundingClientRect(),f=field.getBoundingClientRect(),right=Math.min(f.right,root.innerWidth),left=Math.max(f.left,0);
   const h=Math.max(12,Math.min(24,r.height*.30)),font=Math.max(9,Math.min(14,h*.62));
   let playerProfile=null;
   const settings=root.RBUAbilitySettings?.get?.();
   const practice=root.RBEPracticeMode?.active?.()||root.RBC27CareerStart?.practice?.();
   if(settings?.enabled!==false&&settings?.indicators!==false&&(!practice||settings?.practiceAbilities)){
    try{playerProfile=root.RBUPlayerAbilities?.nativeProfile?.(player)||null;}catch(_){}
   }
   const ability=playerProfile?.gamebreaker||null;
   const text=(name+' '+stats+(ability?' | '+(ability.active?'X-FACTOR ACTIVE': 'X-FACTOR '+ability.progress+'/'+ability.target):playerProfile?.designation==='SUPERSTAR'?' | SUPERSTAR':'')).toUpperCase();
   const e=strips[i]||make(i);
   // Match the reference: offense at the lower right, defender at lower left.
   const space=i===0?right-r.right-8:r.left-left-8;
   if(r.width<100||r.height<12||space<130){hide(i);return false;}
   e.style.fontSize=font+'px';e.textContent=text;
   // Measure content before hiding the original label; never truncate stats.
   Object.assign(e.style,{display:'flex',visibility:'hidden',width:'max-content',height:h+'px'});
   const needed=e.getBoundingClientRect().width+3;
   if(needed>space){e.style.visibility='visible';hide(i);return false;}
   const w=Math.max(130,needed);
   Object.assign(e.style,{visibility:'visible',width:w+'px',left:(i===0?r.right+4:r.left-w-4)+'px',top:Math.max(0,Math.min(root.innerHeight-h,r.bottom-h-3))+'px'});
   last[i]=root.performance.now();return true;
  }catch(_){hide(i);return false;}
 }
  // Cosmetic polling must not query engine state until the native loading overlay has finished.
 function booting(){
  const boot=root.document?.getElementById?.('rbu-boot');
  if(boot?.id!=='rbu-boot'||boot.hidden||boot.getAttribute?.('aria-hidden')==='true')return false;
  const css=root.getComputedStyle?.(boot);
  return !css||(css.display!=='none'&&css.visibility!=='hidden'&&css.opacity!=='0');
 }

 const timer=root.setInterval(()=>{if(booting()||root.document?.hidden)return;for(let i=0;i<2;i++)if(root.performance.now()-last[i]>300||!root.RBCScorebug?.inspect?.()?.visible||root.RBUPregame?.active?.())hide(i);},100);
 root.RBUPlayerStats={capture,profile,layout};
 root.addEventListener('pagehide',()=>{root.clearInterval(timer);strips.forEach(e=>e?.remove());});
})(window);

