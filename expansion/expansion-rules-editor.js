/* Football Rules Editor. Custom rules and presets.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBURulesEditor)return;
 const KEY='rb_expansion_rules_editor_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_re_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function validate(r){if(!r||typeof r!=='object'||Array.isArray(r))return null;const id=String(r.id||'').trim();const name=String(r.name||'').trim();if(!id||!name)return null;const out={id,name,createdAt:Number(r.createdAt)||Date.now()};if(r.quarterLength!=null)out.quarterLength=Number(r.quarterLength);if(r.downs!=null)out.downs=Number(r.downs);if(r.overtime!=null)out.overtime=String(r.overtime);if(r.playoff!=null)out.playoff=String(r.playoff);return out;}
 function list(){return load().map(clone);}
 function add(r){const v=validate(r);if(!v)return {ok:false,error:'invalid-rules'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,rules:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbrl-overlay{position:fixed;inset:0;z-index:99980;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbrl-overlay.rbrl-open{display:flex}rbrl-panel{background:#1a2e1a;border:3px solid #00ff00;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbrl-title{color:#00ff00;font-size:14px;margin-bottom:10px;text-align:center}rbrl-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbrl-btn{background:#00ff00;color:#000;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbrl-css'))return;const st=root.document.createElement('style');st.id='rbrl-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbrl-overlay'))return root.document.getElementById('rbrl-overlay');const o=root.document.createElement('div');o.id='rbrl-overlay';o.innerHTML='<div class="rbrl-panel"><div class="rbrl-title">RULES EDITOR</div><div id="rbrl-body"></div><button class="rbrl-btn" id="rbrl-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbrl-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbrl-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbrl-row"><b>'+s.name+'</b> Q:'+ (s.quarterLength||'')+' downs:'+(s.downs||'')+' OT:'+(s.overtime||'')+'</div>').join(''):'<div class="rbrl-row">No rules yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbrl-overlay').classList.add('rbrl-open');}
 function close(){const o=root.document.getElementById('rbrl-overlay');if(o)o.classList.remove('rbrl-open');}
 function toggle(){const o=root.document.getElementById('rbrl-overlay');if(o&&o.classList.contains('rbrl-open'))close();else show();}
 root.RBURulesEditor={validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);