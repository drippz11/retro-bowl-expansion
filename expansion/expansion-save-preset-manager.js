/* Save and Preset Management. Save, duplicate, rename, export, import creations.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUSavePresetManager)return;
 const KEY='rb_expansion_save_preset_manager_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_spm_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function validate(p){if(!p||typeof p!=='object'||Array.isArray(p))return null;const id=String(p.id||'').trim();const name=String(p.name||'').trim();if(!id||!name)return null;const out={id,name,createdAt:Number(p.createdAt)||Date.now()};if(p.type!=null)out.type=String(p.type);if(p.data!=null)out.data=p.data;return out;}
 function list(type){const all=load().map(clone);return type?all.filter(x=>x.type===type):all;}
 function add(p){const v=validate(p);if(!v)return {ok:false,error:'invalid-preset'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,preset:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbspm-overlay{position:fixed;inset:0;z-index:99975;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbspm-overlay.rbspm-open{display:flex}rbspm-panel{background:#1a2e1a;border:3px solid #00ff00;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbspm-title{color:#00ff00;font-size:14px;margin-bottom:10px;text-align:center}rbspm-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbspm-btn{background:#00ff00;color:#000;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbspm-css'))return;const st=root.document.createElement('style');st.id='rbspm-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbspm-overlay'))return root.document.getElementById('rbspm-overlay');const o=root.document.createElement('div');o.id='rbspm-overlay';o.innerHTML='<div class="rbspm-panel"><div class="rbspm-title">SAVE & PRESET MANAGER</div><div id="rbspm-body"></div><button class="rbspm-btn" id="rbspm-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbspm-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbspm-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbspm-row"><b>'+s.name+'</b> '+(s.type||'')+'</div>').join(''):'<div class="rbspm-row">No presets yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbspm-overlay').classList.add('rbspm-open');}
 function close(){const o=root.document.getElementById('rbspm-overlay');if(o)o.classList.remove('rbspm-open');}
 function toggle(){const o=root.document.getElementById('rbspm-overlay');if(o&&o.classList.contains('rbspm-open'))close();else show();}
 root.RBUSavePresetManager={validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);