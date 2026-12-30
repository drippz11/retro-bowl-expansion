/* Historical Career Mode. Begin a player career in an available historical year.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUHistoricalCareer)return;
 const KEY='rb_expansion_historical_career_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_hc_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function validate(c){if(!c||typeof c!=='object'||Array.isArray(c))return null;const id=String(c.id||'').trim();const name=String(c.name||'').trim();if(!id||!name)return null;const out={id,name,createdAt:Number(c.createdAt)||Date.now()};if(c.startYear!=null)out.startYear=Number(c.startYear);if(c.position!=null)out.position=String(c.position);if(c.school!=null)out.school=String(c.school);return out;}
 function list(){return load().map(clone);}
 function add(c){const v=validate(c);if(!v)return {ok:false,error:'invalid-career'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,career:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbhc-overlay{position:fixed;inset:0;z-index:99971;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbhc-overlay.rbhc-open{display:flex}rbhc-panel{background:#1a2e1a;border:3px solid #00ff00;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbhc-title{color:#00ff00;font-size:14px;margin-bottom:10px;text-align:center}rbhc-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbhc-btn{background:#00ff00;color:#000;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbhc-css'))return;const st=root.document.createElement('style');st.id='rbhc-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbhc-overlay'))return root.document.getElementById('rbhc-overlay');const o=root.document.createElement('div');o.id='rbhc-overlay';o.innerHTML='<div class="rbhc-panel"><div class="rbhc-title">HISTORICAL CAREER</div><div id="rbhc-body"></div><button class="rbhc-btn" id="rbhc-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbhc-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbhc-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbhc-row"><b>'+s.name+'</b> '+(s.startYear||'')+' '+(s.position||'')+' '+(s.school||'')+'</div>').join(''):'<div class="rbhc-row">No historical careers yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbhc-overlay').classList.add('rbhc-open');}
 function close(){const o=root.document.getElementById('rbhc-overlay');if(o)o.classList.remove('rbhc-open');}
 function toggle(){const o=root.document.getElementById('rbhc-overlay');if(o&&o.classList.contains('rbhc-open'))close();else show();}
 root.RBUHistoricalCareer={validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);