/* Broadcast Creator. Create custom football broadcasts.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUBroadcastCreator)return;
 const KEY='rb_expansion_broadcast_creator_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_bc_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function validate(b){if(!b||typeof b!=='object'||Array.isArray(b))return null;const id=String(b.id||'').trim();const name=String(b.name||'').trim();if(!id||!name)return null;const out={id,name,createdAt:Number(b.createdAt)||Date.now()};if(b.network!=null)out.network=String(b.network);if(b.colors&&Array.isArray(b.colors))out.colors=b.colors.map(String);return out;}
 function list(){return load().map(clone);}
 function add(b){const v=validate(b);if(!v)return {ok:false,error:'invalid-broadcast'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,broadcast:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbbc-overlay{position:fixed;inset:0;z-index:99978;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbbc-overlay.rbbc-open{display:flex}rbbc-panel{background:#1a1a2e;border:3px solid #0088ff;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbbc-title{color:#0088ff;font-size:14px;margin-bottom:10px;text-align:center}rbbc-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbbc-btn{background:#0088ff;color:#fff;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbbc-css'))return;const st=root.document.createElement('style');st.id='rbbc-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbbc-overlay'))return root.document.getElementById('rbbc-overlay');const o=root.document.createElement('div');o.id='rbbc-overlay';o.innerHTML='<div class="rbbc-panel"><div class="rbbc-title">BROADCAST CREATOR</div><div id="rbbc-body"></div><button class="rbbc-btn" id="rbbc-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbbc-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbbc-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbbc-row"><b>'+s.name+'</b> '+(s.network||'')+'</div>').join(''):'<div class="rbbc-row">No broadcasts yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbbc-overlay').classList.add('rbbc-open');}
 function close(){const o=root.document.getElementById('rbbc-overlay');if(o)o.classList.remove('rbbc-open');}
 function toggle(){const o=root.document.getElementById('rbbc-overlay');if(o&&o.classList.contains('rbbc-open'))close();else show();}
 root.RBUBroadcastCreator={validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);