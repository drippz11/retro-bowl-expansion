/* Draft and Recruiting Class Creator. Create future recruiting and draft classes.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUDraftClassCreator)return;
 const KEY='rb_expansion_draft_class_creator_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_dcc_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function validate(d){if(!d||typeof d!=='object'||Array.isArray(d))return null;const id=String(d.id||'').trim();const name=String(d.name||'').trim();if(!id||!name)return null;const out={id,name,createdAt:Number(d.createdAt)||Date.now()};if(d.year!=null)out.year=Number(d.year);if(d.type!=null)out.type=String(d.type);if(d.players&&Array.isArray(d.players))out.players=d.players;return out;}
 function list(type){const all=load().map(clone);return type?all.filter(x=>x.type===type):all;}
 function add(d){const v=validate(d);if(!v)return {ok:false,error:'invalid-class'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,class:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbdcc-overlay{position:fixed;inset:0;z-index:99983;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbdcc-overlay.rbdcc-open{display:flex}rbdcc-panel{background:#1a2e1a;border:3px solid #00ff88;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbdcc-title{color:#00ff88;font-size:14px;margin-bottom:10px;text-align:center}rbdcc-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbdcc-btn{background:#00ff88;color:#000;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbdcc-css'))return;const st=root.document.createElement('style');st.id='rbdcc-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbdcc-overlay'))return root.document.getElementById('rbdcc-overlay');const o=root.document.createElement('div');o.id='rbdcc-overlay';o.innerHTML='<div class="rbdcc-panel"><div class="rbdcc-title">DRAFT/RECRUITING CLASS CREATOR</div><div id="rbdcc-body"></div><button class="rbdcc-btn" id="rbdcc-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbdcc-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbdcc-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbdcc-row"><b>'+s.name+'</b> '+(s.year||'')+' '+(s.type||'')+'</div>').join(''):'<div class="rbdcc-row">No classes yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbdcc-overlay').classList.add('rbdcc-open');}
 function close(){const o=root.document.getElementById('rbdcc-overlay');if(o)o.classList.remove('rbdcc-open');}
 function toggle(){const o=root.document.getElementById('rbdcc-overlay');if(o&&o.classList.contains('rbdcc-open'))close();else show();}
 root.RBUDraftClassCreator={validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);