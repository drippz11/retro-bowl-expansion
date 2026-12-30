/* Alternate History Engine. Rewrite football history with user choices.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUAlternateHistory)return;
 const KEY='rb_expansion_alternate_history_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_ah_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function validate(a){if(!a||typeof a!=='object'||Array.isArray(a))return null;const id=String(a.id||'').trim();const title=String(a.title||'').trim();if(!id||!title)return null;const out={id,title,createdAt:Number(a.createdAt)||Date.now()};if(a.description!=null)out.description=String(a.description);if(a.startYear!=null)out.startYear=Number(a.startYear);if(a.type!=null)out.type=String(a.type);return out;}
 function list(){return load().map(clone);}
 function add(a){const v=validate(a);if(!v)return {ok:false,error:'invalid-entry'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,entry:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbah-overlay{position:fixed;inset:0;z-index:99972;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbah-overlay.rbah-open{display:flex}rbah-panel{background:#2e1a2e;border:3px solid #aa00ff;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbah-title{color:#aa00ff;font-size:14px;margin-bottom:10px;text-align:center}rbah-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbah-btn{background:#aa00ff;color:#fff;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbah-css'))return;const st=root.document.createElement('style');st.id='rbah-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbah-overlay'))return root.document.getElementById('rbah-overlay');const o=root.document.createElement('div');o.id='rbah-overlay';o.innerHTML='<div class="rbah-panel"><div class="rbah-title">ALTERNATE HISTORY</div><div id="rbah-body"></div><button class="rbah-btn" id="rbah-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbah-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbah-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbah-row"><b>'+s.title+'</b> '+(s.startYear||'')+' '+(s.type||'')+'</div>').join(''):'<div class="rbah-row">No alternate history entries yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbah-overlay').classList.add('rbah-open');}
 function close(){const o=root.document.getElementById('rbah-overlay');if(o)o.classList.remove('rbah-open');}
 function toggle(){const o=root.document.getElementById('rbah-overlay');if(o&&o.classList.contains('rbah-open'))close();else show();}
 root.RBUAlternateHistory={validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);