/* Creation Center Hub. Dedicated creation workshop accessible from main menu.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUCreationCenter)return;
 const KEY='rb_expansion_creation_center_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_cc_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const ITEMS=['player','coach','team','stadium','uniform','league','conference','playbook','roster','draft-class','recruiting-class','historic-moment','broadcast','football-universe','community'];
 function validate(item){if(!item||typeof item!=='object'||Array.isArray(item))return null;const id=String(item.id||'').trim();const type=String(item.type||'').trim();const name=String(item.name||'').trim();if(!id||!name)return null;if(!ITEMS.includes(type))return null;const out={id,type,name,createdAt:Number(item.createdAt)||Date.now()};if(item.saveId!=null)out.saveId=String(item.saveId);return out;}
 function list(type){const all=load().map(clone);return type?all.filter(x=>x.type===type):all;}
 function add(item){const v=validate(item);if(!v)return {ok:false,error:'invalid-item'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,item:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbcc-overlay{position:fixed;inset:0;z-index:99989;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbcc-overlay.rbcc-open{display:flex}rbcc-panel{background:#1a2e1a;border:3px solid #00ff00;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbcc-title{color:#00ff00;font-size:14px;margin-bottom:10px;text-align:center}rbcc-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbcc-btn{background:#00ff00;color:#000;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbcc-css'))return;const st=root.document.createElement('style');st.id='rbcc-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbcc-overlay'))return root.document.getElementById('rbcc-overlay');const o=root.document.createElement('div');o.id='rbcc-overlay';o.innerHTML='<div class="rbcc-panel"><div class="rbcc-title">CREATION CENTER</div><div id="rbcc-body"></div><button class="rbcc-btn" id="rbcc-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbcc-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbcc-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbcc-row"><b>'+s.type.toUpperCase()+'</b>: '+s.name+'</div>').join(''):'<div class="rbcc-row">No creations yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbcc-overlay').classList.add('rbcc-open');}
 function close(){const o=root.document.getElementById('rbcc-overlay');if(o)o.classList.remove('rbcc-open');}
 function toggle(){const o=root.document.getElementById('rbcc-overlay');if(o&&o.classList.contains('rbcc-open'))close();else show();}
 root.RBUCreationCenter={items:()=>ITEMS.slice(),validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);