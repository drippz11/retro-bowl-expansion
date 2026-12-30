/* Living Hall of Fame. Evolving Hall of Fame system.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUHallOfFame)return;
 const KEY='rb_expansion_hall_of_fame_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_hof_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const TYPES=['player','coach','contributor'];
 function validate(h){if(!h||typeof h!=='object'||Array.isArray(h))return null;const id=String(h.id||'').trim();const name=String(h.name||'').trim();if(!id||!name)return null;const type=String(h.type||'').trim();if(!TYPES.includes(type))return null;const out={id,name,type,createdAt:Number(h.createdAt)||Date.now()};if(h.inductedYear!=null)out.inductedYear=Number(h.inductedYear);if(h.achievements!=null)out.achievements=h.achievements;if(h.jerseyRetired!=null)out.jerseyRetired=!!h.jerseyRetired;return out;}
 function list(type){const all=load().map(clone);return type?all.filter(x=>x.type===type):all;}
 function add(h){const v=validate(h);if(!v)return {ok:false,error:'invalid-entry'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,entry:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbhof-overlay{position:fixed;inset:0;z-index:99954;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbhof-overlay.rbhof-open{display:flex}rbhof-panel{background:#1a2e1a;border:3px solid #cccc00;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbhof-title{color:#cccc00;font-size:14px;margin-bottom:10px;text-align:center}rbhof-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbhof-btn{background:#cccc00;color:#000;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbhof-css'))return;const st=root.document.createElement('style');st.id='rbhof-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbhof-overlay'))return root.document.getElementById('rbhof-overlay');const o=root.document.createElement('div');o.id='rbhof-overlay';o.innerHTML='<div class="rbhof-panel"><div class="rbhof-title">HALL OF FAME</div><div id="rbhof-body"></div><button class="rbhof-btn" id="rbhof-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbhof-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbhof-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbhof-row"><b>'+s.name+'</b> '+s.type+(s.inductedYear?' ('+s.inductedYear+')':'')+(s.jerseyRetired?' [JERSEY RETIRED]':'')+'</div>').join(''):'<div class="rbhof-row">No inductees yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbhof-overlay').classList.add('rbhof-open');}
 function close(){const o=root.document.getElementById('rbhof-overlay');if(o)o.classList.remove('rbhof-open');}
 function toggle(){const o=root.document.getElementById('rbhof-overlay');if(o&&o.classList.contains('rbhof-open'))close();else show();}
 root.RBUHallOfFame={types:()=>TYPES.slice(),validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);