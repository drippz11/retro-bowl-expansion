/* Era Transition Events. Optional historical transition presentations.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUEraTransitions)return;
 const KEY='rb_expansion_era_transitions_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_et_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const TYPES=['playoff-format','conference-realignment','franchise-relocation','stadium-opening','broadcast-package','recruiting-rules','schedule-expansion','league-expansion'];
 function validate(t){if(!t||typeof t!=='object'||Array.isArray(t))return null;const id=String(t.id||'').trim();const title=String(t.title||'').trim();if(!id||!title)return null;const type=String(t.type||'').trim();if(!TYPES.includes(type))return null;const out={id,type,title,createdAt:Number(t.createdAt)||Date.now()};if(t.body!=null)out.body=String(t.body);if(t.year!=null)out.year=Number(t.year);return out;}
 function list(type){const all=load().map(clone);return type?all.filter(x=>x.type===type):all;}
 function add(t){const v=validate(t);if(!v)return {ok:false,error:'invalid-transition'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,transition:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbet-overlay{position:fixed;inset:0;z-index:99969;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbet-overlay.rbet-open{display:flex}rbet-panel{background:#1a2e2e;border:3px solid #00cccc;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbet-title{color:#00cccc;font-size:14px;margin-bottom:10px;text-align:center}rbet-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbet-btn{background:#00cccc;color:#000;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbet-css'))return;const st=root.document.createElement('style');st.id='rbet-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbet-overlay'))return root.document.getElementById('rbet-overlay');const o=root.document.createElement('div');o.id='rbet-overlay';o.innerHTML='<div class="rbet-panel"><div class="rbet-title">ERA TRANSITIONS</div><div id="rbet-body"></div><button class="rbet-btn" id="rbet-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbet-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbet-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbet-row"><b>'+s.type.toUpperCase()+'</b>: '+s.title+(s.year?' ('+s.year+')':'')+'</div>').join(''):'<div class="rbet-row">No era transitions yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbet-overlay').classList.add('rbet-open');}
 function close(){const o=root.document.getElementById('rbet-overlay');if(o)o.classList.remove('rbet-open');}
 function toggle(){const o=root.document.getElementById('rbet-overlay');if(o&&o.classList.contains('rbet-open'))close();else show();}
 root.RBUEraTransitions={types:()=>TYPES.slice(),validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);