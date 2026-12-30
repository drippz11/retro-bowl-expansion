/* Scouting Intelligence. Regional scouts, position specialists, hidden attributes.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUScoutingIntelligence)return;
 const KEY='rb_expansion_scouting_intelligence_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_si_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const TYPES=['regional-scout','position-specialist','accuracy','hidden-attributes','scheme-fit','development-projection'];
 function validate(s){if(!s||typeof s!=='object'||Array.isArray(s))return null;const id=String(s.id||'').trim();const name=String(s.name||'').trim();if(!id||!name)return null;const type=String(s.type||'').trim();if(!TYPES.includes(type))return null;const out={id,name,type,createdAt:Number(s.createdAt)||Date.now()};if(s.scoutId!=null)out.scoutId=String(s.scoutId);if(s.accuracy!=null)out.accuracy=Number(s.accuracy);return out;}
 function list(type){const all=load().map(clone);return type?all.filter(x=>x.type===type):all;}
 function add(s){const v=validate(s);if(!v)return {ok:false,error:'invalid-scouting'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,scouting:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbsi-overlay{position:fixed;inset:0;z-index:99962;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbsi-overlay.rbsi-open{display:flex}rbsi-panel{background:#2e1a2e;border:3px solid #aa00ff;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbsi-title{color:#aa00ff;font-size:14px;margin-bottom:10px;text-align:center}rbsi-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbsi-btn{background:#aa00ff;color:#fff;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbsi-css'))return;const st=root.document.createElement('style');st.id='rbsi-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbsi-overlay'))return root.document.getElementById('rbsi-overlay');const o=root.document.createElement('div');o.id='rbsi-overlay';o.innerHTML='<div class="rbsi-panel"><div class="rbsi-title">SCOUTING INTELLIGENCE</div><div id="rbsi-body"></div><button class="rbsi-btn" id="rbsi-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbsi-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbsi-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbsi-row"><b>'+s.name+'</b> '+s.type+(s.accuracy?' ('+s.accuracy+')':'')+'</div>').join(''):'<div class="rbsi-row">No scouting entries yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbsi-overlay').classList.add('rbsi-open');}
 function close(){const o=root.document.getElementById('rbsi-overlay');if(o)o.classList.remove('rbsi-open');}
 function toggle(){const o=root.document.getElementById('rbsi-overlay');if(o&&o.classList.contains('rbsi-open'))close();else show();}
 root.RBUScoutingIntelligence={types:()=>TYPES.slice(),validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);