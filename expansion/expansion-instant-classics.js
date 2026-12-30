/* Instant Classics. Automatically identify memorable games.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUInstantClassics)return;
 const KEY='rb_expansion_instant_classics_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_ic_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const TYPES=['comeback','overtime-thriller','upset','championship','record-breaking','rivalry-classic'];
 function validate(c){if(!c||typeof c!=='object'||Array.isArray(c))return null;const id=String(c.id||'').trim();const title=String(c.title||'').trim();if(!id||!title)return null;const type=String(c.type||'').trim();if(!TYPES.includes(type))return null;const out={id,type,title,createdAt:Number(c.createdAt)||Date.now()};if(c.gameId!=null)out.gameId=String(c.gameId);if(c.season!=null)out.season=Number(c.season);if(c.verified!=null)out.verified=!!c.verified;return out;}
 function list(type){const all=load().map(clone);return type?all.filter(x=>x.type===type):all;}
 function add(c){const v=validate(c);if(!v)return {ok:false,error:'invalid-classic'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,classic:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbic-overlay{position:fixed;inset:0;z-index:99953;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbic-overlay.rbic-open{display:flex}rbic-panel{background:#1a1a2e;border:3px solid #00ff00;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbic-title{color:#00ff00;font-size:14px;margin-bottom:10px;text-align:center}rbic-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbic-btn{background:#00ff00;color:#000;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbic-css'))return;const st=root.document.createElement('style');st.id='rbic-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbic-overlay'))return root.document.getElementById('rbic-overlay');const o=root.document.createElement('div');o.id='rbic-overlay';o.innerHTML='<div class="rbic-panel"><div class="rbic-title">INSTANT CLASSICS</div><div id="rbic-body"></div><button class="rbic-btn" id="rbic-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbic-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbic-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbic-row"><b>'+s.type.toUpperCase()+'</b>: '+s.title+(s.season?' ('+s.season+')':'')+(s.verified?' [VERIFIED]':'')+'</div>').join(''):'<div class="rbic-row">No instant classics yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbic-overlay').classList.add('rbic-open');}
 function close(){const o=root.document.getElementById('rbic-overlay');if(o)o.classList.remove('rbic-open');}
 function toggle(){const o=root.document.getElementById('rbic-overlay');if(o&&o.classList.contains('rbic-open'))close();else show();}
 root.RBUInstantClassics={types:()=>TYPES.slice(),validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);