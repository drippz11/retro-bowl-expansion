/* Fair catch: live punt return signal.
   Shows a Fair Catch button (and accepts the F key) while a CPU punt is in
   flight to the human returner. The signal sets tx.rbFairCatch on the live punt
   transaction. The punt patch then ends the play at the catch spot with no
   return. Settings remain configurable through RBUFairCatch.set(). */
(function(root){
 'use strict';
 if(root.RBUFairCatch)return;
 const KEY='rb_expansion_fair_catch_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_fc_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const DEFAULTS={enabled:true,fairCatch:true,signal:true};
 function normalize(v){
  const x=v&&typeof v==='object'&&!Array.isArray(v)?v:{};
  return {enabled:x.enabled!==false,fairCatch:x.fairCatch!==false,signal:x.signal!==false};
 }
 function get(){return Object.assign({},DEFAULTS,normalize(load()||{}));}
 function set(v){if(!v||typeof v!=='object'||Array.isArray(v))return {ok:false,error:'invalid'};const next=normalize(Object.assign({},get(),v));if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(next)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 function shouldFairCatch(returnerRating,coverageRating,distance){
  if(Number(distance)<=5)return true;
  const diff=(Number(coverageRating||0)-Number(returnerRating||0))/100;
  return diff>0.2;
 }
 function controller(){try{return root.RBC27?.controller?.()||null;}catch(_){return null;}}
 function online(){try{return !!root.RBC27?.online?.();}catch(_){return false;}}
 function eligible(c){
  const cfg=get();
  if(!cfg.enabled||!cfg.fairCatch||!cfg.signal)return false;
  if(!c||Number(c.gmlstate)!==2||online())return false;
  if(root.global?.gmlgamepractice||c.rbExpansionSandbox||c.rbExpansionHistoricMomentId||root.RBEPracticeMode?.active?.())return false;
  const human=Number(c.gmlhuman_team),tx=c.rbLivePunt;
  if(human!==0&&human!==1)return false;
  if(!tx||tx.humanKick||tx.phase!=='flight')return false;
  if(Number(tx.receivingTeam)!==human)return false;
  if(!tx.ball||Number(tx.ball.gmlstate)!==3)return false;
  return true;
 }
 function isSignaled(c){
  const tx=c&&c.rbLivePunt;
  return !!(tx&&tx.rbFairCatch);
 }
 let last=null;
 function signal(c){
  c=c||controller();const tx=c&&c.rbLivePunt;
  if(tx&&tx.rbFairCatch)return {ok:true,already:true,receivingTeam:Number(tx.receivingTeam)};
  if(!eligible(c))return {ok:false,error:'not-eligible'};
  tx.rbFairCatch=true;tx.rbFairCatchSignal=Date.now();
  last=tx;
  try{root.RBUEngineHooks?.emit?.('specialTeams.fairCatch',{receivingTeam:Number(tx.receivingTeam),returner:tx.returner?.gmlpos_name2||''});}catch(_){}
  refresh(c);
  return {ok:true,receivingTeam:Number(tx.receivingTeam)};
 }
 let button=null,call=null,css=false,shownFor=null;
 function doc(){return root.document||null;}
 function injectCSS(){
  if(css)return;const d=doc();if(!d?.head)return;css=true;
  const st=d.createElement('style');st.id='rbe-fair-catch-css';
  st.textContent='#rbe-fair-catch-btn{position:fixed;right:max(14px,env(safe-area-inset-right));bottom:max(92px,calc(env(safe-area-inset-bottom) + 78px));z-index:2147482750;min-height:48px;padding:10px 16px;background:#f5d078;color:#102033;border:3px solid #fff3c4;box-shadow:3px 3px #070b14;font:11px RBUBoot,monospace;letter-spacing:.06em;cursor:pointer;touch-action:manipulation}'+
   '#rbe-fair-catch-btn[hidden],#rbe-fair-catch-call[hidden]{display:none!important}'+
   '#rbe-fair-catch-btn:active{transform:translateY(2px);box-shadow:1px 1px #070b14}'+
   '#rbe-fair-catch-call{position:fixed;left:50%;top:16%;transform:translateX(-50%);z-index:2147482751;pointer-events:none;background:#121c2b;border:2px solid #f5d078;color:#fff;padding:8px 14px;box-shadow:3px 3px #000;font:12px RBUBoot,monospace;letter-spacing:.06em;text-align:center}'+
   '#rbe-fair-catch-call strong{display:block;color:#f5d078;margin-bottom:3px}';
  d.head.appendChild(st);
 }
 function ui(){
  const d=doc();if(!d?.body)return null;injectCSS();
  if(!button){
   button=d.createElement('button');button.id='rbe-fair-catch-btn';button.type='button';button.textContent='FAIR CATCH';button.hidden=true;
   button.setAttribute?.('aria-label','Signal fair catch');
   const act=e=>{e?.preventDefault?.();e?.stopPropagation?.();signal(controller());};
   if(button.addEventListener)button.addEventListener('click',act);else button.onclick=act;
   d.body.appendChild(button);
  }
  if(!call){
   call=d.createElement('div');call.id='rbe-fair-catch-call';call.hidden=true;call.setAttribute?.('role','status');call.setAttribute?.('aria-live','polite');
   d.body.appendChild(call);
  }
  return {button,call};
 }
 function refresh(c){
  c=c===undefined?controller():c;
  const els=ui();if(!els)return false;
  const tx=c&&c.rbLivePunt;
  if(!tx){els.button.hidden=true;els.call.hidden=true;shownFor=null;return false;}
  if(shownFor!==tx){
   shownFor=tx;els.call.textContent='';
   const a=doc().createElement('strong');a.textContent='FAIR CATCH';els.call.appendChild(a);
   const b=doc().createTextNode('Return stopped at the catch');els.call.appendChild(b);
  }
  if(tx.rbFairCatch){els.button.hidden=true;els.call.hidden=false;return true;}
  const ok=eligible(c);
  els.button.hidden=!ok;els.call.hidden=ok;
  return ok;
 }
 function onKey(e){
  if(!e||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key!=='f'&&e.key!=='F')return;
  const d=doc(),a=d?.activeElement;
  if(a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA'||a.tagName==='SELECT'||a.isContentEditable))return;
  if(d?.querySelector?.('dialog[open]'))return;
  const c=controller();if(!eligible(c))return;
  e.preventDefault?.();signal(c);
 }
 root.RBUFairCatch={get,set,clear,validate:v=>normalize(v||{}),shouldFairCatch,eligible,isSignaled,signal,refresh,tick:()=>refresh(),status:()=>'connected'};
 if(typeof root.setInterval==='function'){
  const timer=root.setInterval(()=>{try{refresh();}catch(_){}},100);
  root.addEventListener?.('pagehide',()=>root.clearInterval?.(timer));
 }
 root.addEventListener?.('keydown',onKey);
 if(doc()?.body)refresh();
})(window);
