/* Advanced Play Calling. Formation, personnel, audibles, hot routes, motion.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUAdvancedPlayCalling)return;
 const KEY='rb_expansion_advanced_play_calling_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_apc_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const FEATURES=['formation','personnel','audibles','hot-routes','motion','protection','defensive-adjustments','situational-playbooks','no-huddle','hurry-up','clock-management'];
 function validate(p){if(!p||typeof p!=='object'||Array.isArray(p))return null;const id=String(p.id||'').trim();const name=String(p.name||'').trim();if(!id||!name)return null;const feature=String(p.feature||'').trim();if(!FEATURES.includes(feature))return null;const out={id,name,feature,createdAt:Number(p.createdAt)||Date.now()};if(p.playbookId!=null)out.playbookId=String(p.playbookId);return out;}
 function list(feature){const all=load().map(clone);return feature?all.filter(x=>x.feature===feature):all;}
 function add(p){const v=validate(p);if(!v)return {ok:false,error:'invalid-play'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,play:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbapc-overlay{position:fixed;inset:0;z-index:99966;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbapc-overlay.rbapc-open{display:flex}rbapc-panel{background:#1a2e1a;border:3px solid #00ff00;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbapc-title{color:#00ff00;font-size:14px;margin-bottom:10px;text-align:center}rbapc-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbapc-btn{background:#00ff00;color:#000;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbapc-css'))return;const st=root.document.createElement('style');st.id='rbapc-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbapc-overlay'))return root.document.getElementById('rbapc-overlay');const o=root.document.createElement('div');o.id='rbapc-overlay';o.innerHTML='<div class="rbapc-panel"><div class="rbapc-title">ADVANCED PLAY CALLING</div><div id="rbapc-body"></div><button class="rbapc-btn" id="rbapc-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbapc-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbapc-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbapc-row"><b>'+s.name+'</b> '+s.feature+'</div>').join(''):'<div class="rbapc-row">No play calling entries yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbapc-overlay').classList.add('rbapc-open');}
 function close(){const o=root.document.getElementById('rbapc-overlay');if(o)o.classList.remove('rbapc-open');}
 function toggle(){const o=root.document.getElementById('rbapc-overlay');if(o&&o.classList.contains('rbapc-open'))close();else show();}
 root.RBUAdvancedPlayCalling={features:()=>FEATURES.slice(),validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);