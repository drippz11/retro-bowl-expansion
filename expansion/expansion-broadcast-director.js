/* Broadcast Director. Centralized presentation director for all broadcast events.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUBroadcastDirector)return;
 const KEY='rb_expansion_broadcast_director_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_bd_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const EVENTS=['pregame','kickoff','first-down','third-down','fourth-down','touchdown','field-goal','extra-point','two-point','interception','fumble','sack','injury','penalty','challenge','timeout','quarter-break','halftime','overtime','final-score'];
 function validate(e){if(!e||typeof e!=='object'||Array.isArray(e))return null;const id=String(e.id||'').trim();const name=String(e.name||'').trim();if(!id||!name)return null;const event=String(e.event||'').trim();if(!EVENTS.includes(event))return null;const out={id,name,event,createdAt:Number(e.createdAt)||Date.now()};if(e.network!=null)out.network=String(e.network);if(e.priority!=null)out.priority=Number(e.priority);return out;}
 function list(event){const all=load().map(clone);return event?all.filter(x=>x.event===event):all;}
 function add(e){const v=validate(e);if(!v)return {ok:false,error:'invalid-event'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,event:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbbd-overlay{position:fixed;inset:0;z-index:99958;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbbd-overlay.rbbd-open{display:flex}rbbd-panel{background:#1a1a2e;border:3px solid #0088ff;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbbd-title{color:#0088ff;font-size:14px;margin-bottom:10px;text-align:center}rbbd-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbbd-btn{background:#0088ff;color:#fff;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbbd-css'))return;const st=root.document.createElement('style');st.id='rbbd-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbbd-overlay'))return root.document.getElementById('rbbd-overlay');const o=root.document.createElement('div');o.id='rbbd-overlay';o.innerHTML='<div class="rbbd-panel"><div class="rbbd-title">BROADCAST DIRECTOR</div><div id="rbbd-body"></div><button class="rbbd-btn" id="rbbd-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbbd-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbbd-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbbd-row"><b>'+s.name+'</b> '+s.event+(s.network?' ['+s.network+']':'')+'</div>').join(''):'<div class="rbbd-row">No broadcast events yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbbd-overlay').classList.add('rbbd-open');}
 function close(){const o=root.document.getElementById('rbbd-overlay');if(o)o.classList.remove('rbbd-open');}
 function toggle(){const o=root.document.getElementById('rbbd-overlay');if(o&&o.classList.contains('rbbd-open'))close();else show();}
 root.RBUBroadcastDirector={events:()=>EVENTS.slice(),validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);