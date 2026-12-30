/* Community Creations. Local import/export of custom content.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUCommunityCreations)return;
 const KEY='rb_expansion_community_creations_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_cc3_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const TYPES=['team','uniform','stadium','roster','draft-class','recruiting-class','playbook','historic-moment','league','universe'];
 function validate(c){if(!c||typeof c!=='object'||Array.isArray(c))return null;const id=String(c.id||'').trim();const type=String(c.type||'').trim();const name=String(c.name||'').trim();if(!id||!name)return null;if(!TYPES.includes(type))return null;const out={id,type,name,createdAt:Number(c.createdAt)||Date.now()};return out;}
 function list(type){const all=load().map(clone);return type?all.filter(x=>x.type===type):all;}
 function add(c){const v=validate(c);if(!v)return {ok:false,error:'invalid-creation'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,creation:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbcc3-overlay{position:fixed;inset:0;z-index:99976;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbcc3-overlay.rbcc3-open{display:flex}rbcc3-panel{background:#2e2e1a;border:3px solid #aaaa00;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbcc3-title{color:#aaaa00;font-size:14px;margin-bottom:10px;text-align:center}rbcc3-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbcc3-btn{background:#aaaa00;color:#000;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbcc3-css'))return;const st=root.document.createElement('style');st.id='rbcc3-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbcc3-overlay'))return root.document.getElementById('rbcc3-overlay');const o=root.document.createElement('div');o.id='rbcc3-overlay';o.innerHTML='<div class="rbcc3-panel"><div class="rbcc3-title">COMMUNITY CREATIONS</div><div id="rbcc3-body"></div><button class="rbcc3-btn" id="rbcc3-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbcc3-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbcc3-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbcc3-row"><b>'+s.type.toUpperCase()+'</b>: '+s.name+'</div>').join(''):'<div class="rbcc3-row">No community creations yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbcc3-overlay').classList.add('rbcc3-open');}
 function close(){const o=root.document.getElementById('rbcc3-overlay');if(o)o.classList.remove('rbcc3-open');}
 function toggle(){const o=root.document.getElementById('rbcc3-overlay');if(o&&o.classList.contains('rbcc3-open'))close();else show();}
 root.RBUCommunityCreations={types:()=>TYPES.slice(),validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);