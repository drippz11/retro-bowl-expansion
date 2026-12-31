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
 function tools(side){
  if(!side)return [];
  const items=[
   {id:'rules',label:'RULES',short:'RULES',available:()=>root.RBUDynastyRules?.canOpen?.(),open:()=>root.RBUDynastyRules?.open()},
   side==='college'?{id:'recruiting',label:'RECRUITING',short:'RECRUIT',available:()=>root.RBURecruitingCentral?.canOpen?.(),open:()=>root.RBURecruitingCentral?.open()}:{id:'franchise',label:'FRANCHISE',short:'FRANCHISE',available:()=>root.RBUNFLFranchise?.canOpen?.(),open:()=>root.RBUNFLFranchise?.open()},
   side==='college'?{id:'staff',label:'STAFF',short:'STAFF',available:()=>root.RBUCoachingStaff?.canOpen?.(),open:()=>root.RBUCoachingStaff?.open()}:null,
   side==='college'?{id:'gameday',label:'COLLEGE GAMEDAY',short:'GAMEDAY',available:()=>!!root.RBUCollegeGameDay?.show,open:()=>root.RBUCollegeGameDay.show()}:null,
   {id:'xfactors',label:'X-FACTORS',short:'X-FACTORS',available:()=>!!root.RBUAbilityEditor?.show,open:()=>root.RBUAbilityEditor.show()},
   {id:'world',label:side==='college'?'CAMPUS':'CITY',short:side==='college'?'CAMPUS':'CITY',available:()=>root.RBEWorldView?.canOpen?.(),open:()=>root.RBEWorldView?.open()}
  ].filter(Boolean);
  if(side==='nfl')items.splice(items.length-1,0,{id:'dynasty',label:'DYNASTY',short:'DYNASTY',available:()=>root.RBC27DynastyIntel?.canOpen?.(),open:()=>root.RBC27DynastyIntel?.toggle?.()});
  return items.filter(x=>{try{return !!x.available();}catch(_){return false;}});
 }
 let strip=null,signature='',status=null,timer=null;
 function install(){
  const css=doc.createElement('style');css.id='rbe-coach-dashboard-css';css.textContent=`
#rbe-coach-dashboard{position:fixed;z-index:30;display:flex;align-items:center;justify-content:center;gap:clamp(4px,1vw,12px);transform:translateX(-50%);pointer-events:none;box-sizing:border-box;font-family:RBUBoot,monospace}
#rbe-coach-dashboard[hidden]{display:none!important}
#rbe-coach-dashboard button{pointer-events:auto;flex:0 0 auto;min-height:0;height:100%;box-sizing:border-box;padding:0 clamp(6px,1vw,16px);font:var(--coach-font,11px) RBUBoot,monospace!important;line-height:1.15;white-space:nowrap;border:2px solid #ffffff;border-radius:0!important;background:#1f2a44;color:#ffffff;box-shadow:inset 2px 2px #7f8ea8,inset -2px -2px #0a0f1c,2px 2px 0 #555555;cursor:pointer;touch-action:pan-x;clip-path:polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,6px 100%,0 calc(100% - 6px))}
#rbe-coach-dashboard button:hover,#rbe-coach-dashboard button:focus-visible{background:#2f3f66;color:#ffdc8a;outline:2px solid #ffffff;outline-offset:1px;transform:translateY(-1px)}
#rbe-coach-dashboard button:active{transform:translateY(1px);box-shadow:inset 2px 2px #0a0f1c,inset -2px -2px #7f8ea8,1px 1px 0 #555555}
#rbe-coach-dashboard .coach-short{display:none}
#rbe-coach-dashboard .coach-status{position:absolute;top:100%;padding:5px;background:#17152e;color:#ffdc8a;font-size:10px;white-space:normal;text-align:center;pointer-events:none}
#rbe-coach-dashboard .coach-status:empty{display:none}
@media(max-width:1050px){#rbe-coach-dashboard .coach-full{display:none}#rbe-coach-dashboard .coach-short{display:inline}#rbe-coach-dashboard button{padding:2px 6px}}
`;doc.head.appendChild(css);
  strip=doc.createElement('nav');strip.id='rbe-coach-dashboard';strip.hidden=true;strip.setAttribute('aria-label','Coach Mode tools');
  for(const event of ['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend','click','keydown','keyup'])strip.addEventListener(event,e=>e.stopPropagation());
  doc.body.appendChild(strip);
 }
 function hide(){if(strip)strip.hidden=true;}
 function render(items,side){
  const next=side+':'+items.map(x=>x.id).join(',');
  if(signature===next)return;
  signature=next;strip.replaceChildren();
  for(const item of items){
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
  const side=activeSide();if(!side){hide();return;}
  const canvas=doc.querySelector?.('canvas#canvas')||doc.querySelector?.('canvas');
  const rect=canvas?.getBoundingClientRect?.();if(!rect||rect.width<200||rect.height<160){hide();return;}
  const items=tools(side);if(!items.length){hide();return;}
  if(!strip)install();
  render(items,side);
  strip.style.pointerEvents='auto';
  strip.style.overflowX='auto';
  strip.style.justifyContent='safe center';
  strip.style.scrollbarWidth='none';
  strip.style.left=(rect.left+rect.width/2)+'px';
  strip.style.top=(rect.top+rect.height*.09)+'px';
  strip.style.width=Math.floor(Math.min(rect.width*.96,940))+'px';
  strip.style.height=Math.floor(Math.min(38,Math.max(root.navigator?.maxTouchPoints?28:0,rect.height*.045)))+'px';
  strip.style['--coach-font']=Math.floor(Math.max(10,Math.min(14,rect.height*.017)))+'px';
  strip.hidden=false;
 }
 root.RBECoachDashboard={coachSide,activeSide,tools,update};
 if(doc?.body&&root.setInterval){update();timer=root.setInterval(update,250);root.addEventListener?.('pagehide',()=>{root.clearInterval?.(timer);hide();});}
})(window);

