/* Football Universe Builder. Configure an entire football world before starting a save.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUUniverseBuilder)return;
 const KEY='rb_expansion_universe_builder_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_ub_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const PRESETS=['authentic-historical','modern','college-only','pro-only','high-school-to-pro','alternate-history','fictional','custom-sandbox'];
 function validate(u){if(!u||typeof u!=='object'||Array.isArray(u))return null;const id=String(u.id||'').trim();const name=String(u.name||'').trim();if(!id||!name)return null;const out={id,name,createdAt:Number(u.createdAt)||Date.now()};if(u.preset!=null&&PRESETS.includes(u.preset))out.preset=u.preset;if(u.startYear!=null)out.startYear=Number(u.startYear);return out;}
 function list(){return load().map(clone);}
 function add(u){const v=validate(u);if(!v)return {ok:false,error:'invalid-universe'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,universe:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbub-overlay{position:fixed;inset:0;z-index:99977;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbub-overlay.rbub-open{display:flex}rbub-panel{background:#1a2e2e;border:3px solid #00ffff;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbub-title{color:#00ffff;font-size:14px;margin-bottom:10px;text-align:center}rbub-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbub-btn{background:#00ffff;color:#000;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbub-css'))return;const st=root.document.createElement('style');st.id='rbub-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbub-overlay'))return root.document.getElementById('rbub-overlay');const o=root.document.createElement('div');o.id='rbub-overlay';o.innerHTML='<div class="rbub-panel"><div class="rbub-title">UNIVERSE BUILDER</div><div id="rbub-body"></div><button class="rbub-btn" id="rbub-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbub-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbub-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbub-row"><b>'+s.name+'</b> '+(s.preset||'')+' '+(s.startYear||'')+'</div>').join(''):'<div class="rbub-row">No universes yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbub-overlay').classList.add('rbub-open');}
 function close(){const o=root.document.getElementById('rbub-overlay');if(o)o.classList.remove('rbub-open');}
 function toggle(){const o=root.document.getElementById('rbub-overlay');if(o&&o.classList.contains('rbub-open'))close();else show();}
 root.RBUUniverseBuilder={presets:()=>PRESETS.slice(),validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);