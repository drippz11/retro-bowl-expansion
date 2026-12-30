/* Coach Creator. Custom coach creation.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUCoachCreator)return;
 const KEY='rb_expansion_coach_creator_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_cc2_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function validate(c){if(!c||typeof c!=='object'||Array.isArray(c))return null;const id=String(c.id||'').trim();const name=String(c.name||'').trim();if(!id||!name)return null;const out={id,name,createdAt:Number(c.createdAt)||Date.now()};if(c.age!=null)out.age=Number(c.age);if(c.offense!=null)out.offense=String(c.offense);if(c.defense!=null)out.defense=String(c.defense);if(c.reputation!=null)out.reputation=Number(c.reputation);if(c.almaMater!=null)out.almaMater=String(c.almaMater);return out;}
 function list(){return load().map(clone);}
 function add(c){const v=validate(c);if(!v)return {ok:false,error:'invalid-coach'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,coach:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbcc2-overlay{position:fixed;inset:0;z-index:99985;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbcc2-overlay.rbcc2-open{display:flex}rbcc2-panel{background:#2e2e1a;border:3px solid #cccc00;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbcc2-title{color:#cccc00;font-size:14px;margin-bottom:10px;text-align:center}rbcc2-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbcc2-btn{background:#cccc00;color:#000;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbcc2-css'))return;const st=root.document.createElement('style');st.id='rbcc2-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbcc2-overlay'))return root.document.getElementById('rbcc2-overlay');const o=root.document.createElement('div');o.id='rbcc2-overlay';o.innerHTML='<div class="rbcc2-panel"><div class="rbcc2-title">COACH CREATOR</div><div id="rbcc2-body"></div><button class="rbcc2-btn" id="rbcc2-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbcc2-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbcc2-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbcc2-row"><b>'+s.name+'</b> age:'+(s.age||'')+' rep:'+(s.reputation||'')+'</div>').join(''):'<div class="rbcc2-row">No coaches yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbcc2-overlay').classList.add('rbcc2-open');}
 function close(){const o=root.document.getElementById('rbcc2-overlay');if(o)o.classList.remove('rbcc2-open');}
 function toggle(){const o=root.document.getElementById('rbcc2-overlay');if(o&&o.classList.contains('rbcc2-open'))close();else show();}
 root.RBUCoachCreator={validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);