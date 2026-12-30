/* Centralized keyboard input manager: consistent key state tracking,
   conflict prevention, configurable bindings and focus management. */
(function(root){
 'use strict';
 if(root.RBUKeyboardInput)return;
 const doc=root.document;
 const KEY='rbe-keyboard-input-v1';
 const DEFAULT_BINDINGS={
  up:['ArrowUp','w','W'],
  down:['ArrowDown','s','S'],
  left:['ArrowLeft','a','A'],
  right:['ArrowRight','d','D'],
  action:['Enter',' '],
  cancel:['Escape'],
  pause:['p','P'],
  sprint:['Shift'],
  jump:[' '],
  pass:['q','Q'],
  kick:['k','K'],
  menu:['m','M'],
  stats:['Tab'],
  formation:['f','F'],
  coverage:['c','C'],
  rush:['r','R'],
  hotRoute:['h','H']
 };
 let bindings=JSON.parse(JSON.stringify(DEFAULT_BINDINGS));
 try{const saved=JSON.parse(root.localStorage.getItem(KEY));if(saved&&typeof saved==='object')Object.assign(bindings,saved);}catch(_){}
 function save(){try{root.localStorage.setItem(KEY,JSON.stringify(bindings));}catch(_){}}
 const state={pressed:new Set(),down:new Set(),up:new Set(),held:new Map()};
 const gameKeys=new Set(Object.values(bindings).flat());
 const blockedKeys=new Set(['Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ']);
 function normalize(key){return key.length===1?key.toLowerCase():key;}
 function isGameKey(key){return gameKeys.has(key)||gameKeys.has(normalize(key));}
 function isPressed(action){const keys=bindings[action]||[];return keys.some(k=>state.pressed.has(k)||state.pressed.has(normalize(k)));}
 function isDown(action){const keys=bindings[action]||[];return keys.some(k=>state.down.has(k)||state.down.has(normalize(k)));}
 function isUp(action){const keys=bindings[action]||[];return keys.some(k=>state.up.has(k)||state.up.has(normalize(k)));}
 function heldDuration(action){const keys=bindings[action]||[];for(const k of keys){const t=state.held.get(k)||state.held.get(normalize(k));if(t)return Date.now()-t;}return 0;}
 function bind(action,keys){if(!Array.isArray(keys))return false;bindings[action]=keys;save();return true;}
 function unbind(action){delete bindings[action];save();return true;}
 function resetBindings(){bindings=JSON.parse(JSON.stringify(DEFAULT_BINDINGS));save();return true;}
 function preventDefault(e){if(isGameKey(e.key)&&blockedKeys.has(e.key)){e.preventDefault();}}
 function handleKeyDown(e){
  if(!e.key)return;
  const key=e.key;
  const n=normalize(key);
  if(!state.pressed.has(key)){state.down.add(key);state.down.add(n);}
  state.pressed.add(key);state.pressed.add(n);
  if(!state.held.has(key))state.held.set(key,Date.now());
  if(!state.held.has(n))state.held.set(n,Date.now());
  preventDefault(e);
 }
 function handleKeyUp(e){
  if(!e.key)return;
  const key=e.key;
  const n=normalize(key);
  state.pressed.delete(key);state.pressed.delete(n);
  state.up.add(key);state.up.add(n);
  state.held.delete(key);state.held.delete(n);
  preventDefault(e);
 }
 function clearFrame(){state.down.clear();state.up.clear();}
 let focusTarget=null;
 function setFocus(el){if(el&&typeof el.focus==='function'){focusTarget=el;el.focus();}}
 function restoreFocus(){if(focusTarget&&typeof focusTarget.focus==='function'){try{focusTarget.focus();}catch(_){}}}
 function trapFocus(container){
  if(!container)return;
  const focusable=container.querySelectorAll('button,input,select,textarea,[tabindex]:not([tabindex="-1"])');
  if(focusable.length===0)return;
  const first=focusable[0],last=focusable[focusable.length-1];
  container.addEventListener('keydown',e=>{
   if(e.key!=='Tab')return;
   if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
   else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  });
 }
 if(doc){
  doc.addEventListener('keydown',handleKeyDown,true);
  doc.addEventListener('keyup',handleKeyUp,true);
  if(root.requestAnimationFrame){const loop=()=>{clearFrame();root.requestAnimationFrame(loop);};root.requestAnimationFrame(loop);}
  else if(root.setInterval){root.setInterval(clearFrame,16);}
 }
 function actionFor(key){for(const [action,keys] of Object.entries(bindings)){if(keys.includes(key)||keys.includes(normalize(key)))return action;}return null;}
 function allActions(){return Object.keys(bindings);}
 function getBindings(){return JSON.parse(JSON.stringify(bindings));}
 root.RBUKeyboardInput={isPressed,isDown,isUp,heldDuration,bind,unbind,resetBindings,actionFor,allActions,getBindings,trapFocus,setFocus,restoreFocus,state,DEFAULT_BINDINGS};
})(window);