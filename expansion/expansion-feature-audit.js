/* Feature Audit. Track implementation status of all features.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUFeatureAudit)return;
 const KEY='rb_expansion_feature_audit_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_fa_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const STATUSES=['fully-implemented','implemented-untested','partially-implemented','broken','placeholder','not-implemented'];
 function validate(f){if(!f||typeof f!=='object'||Array.isArray(f))return null;const id=String(f.id||'').trim();const name=String(f.name||'').trim();if(!id||!name)return null;const status=String(f.status||'').trim();if(!STATUSES.includes(status))return null;const out={id,name,status,createdAt:Number(f.createdAt)||Date.now()};if(f.category!=null)out.category=String(f.category);if(f.notes!=null)out.notes=String(f.notes);return out;}
 function list(status){const all=load().map(clone);return status?all.filter(x=>x.status===status):all;}
 function add(f){const v=validate(f);if(!v)return {ok:false,error:'invalid-feature'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,feature:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbfa-overlay{position:fixed;inset:0;z-index:99960;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbfa-overlay.rbfa-open{display:flex}rbfa-panel{background:#1a1a2e;border:3px solid #ff00ff;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbfa-title{color:#ff00ff;font-size:14px;margin-bottom:10px;text-align:center}rbfa-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbfa-btn{background:#ff00ff;color:#fff;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbfa-css'))return;const st=root.document.createElement('style');st.id='rbfa-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbfa-overlay'))return root.document.getElementById('rbfa-overlay');const o=root.document.createElement('div');o.id='rbfa-overlay';o.innerHTML='<div class="rbfa-panel"><div class="rbfa-title">FEATURE AUDIT</div><div id="rbfa-body"></div><button class="rbfa-btn" id="rbfa-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbfa-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbfa-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbfa-row"><b>'+s.name+'</b> ['+s.status+'] '+(s.category||'')+'</div>').join(''):'<div class="rbfa-row">No features audited yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbfa-overlay').classList.add('rbfa-open');}
 function close(){const o=root.document.getElementById('rbfa-overlay');if(o)o.classList.remove('rbfa-open');}
 function toggle(){const o=root.document.getElementById('rbfa-overlay');if(o&&o.classList.contains('rbfa-open'))close();else show();}
 root.RBUFeatureAudit={statuses:()=>STATUSES.slice(),validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);