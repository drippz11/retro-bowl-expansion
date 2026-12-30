/* Championship Experience. Makes winning championships feel special.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUChampionshipExperience)return;
 const KEY='rb_expansion_championship_experience_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_ce_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const TYPES=['final-play','celebration','confetti','trophy-presentation','mvp','locker-room','headlines','parade','banner','trophy-room-addition'];
 function validate(ce){if(!ce||typeof ce!=='object'||Array.isArray(ce))return null;const id=String(ce.id||'').trim();const type=String(ce.type||'').trim();const title=String(ce.title||'').trim();const body=String(ce.body||'').trim();if(!id||!title||!body)return null;if(!TYPES.includes(type))return null;const out={id,type,title,body,createdAt:Number(ce.createdAt)||Date.now()};if(ce.saveId!=null)out.saveId=String(ce.saveId);if(ce.level!=null)out.level=String(ce.level);return out;}
 function list(type){const all=load().map(clone);return type?all.filter(x=>x.type===type):all;}
 function add(ce){const v=validate(ce);if(!v)return {ok:false,error:'invalid-experience'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,experience:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbce-overlay{position:fixed;inset:0;z-index:99991;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbce-overlay.rbce-open{display:flex}rbce-panel{background:#1a2e2e;border:3px solid #00ffff;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbce-title{color:#00ffff;font-size:14px;margin-bottom:10px;text-align:center}rbce-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbce-btn{background:#00ffff;color:#000;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbce-css'))return;const st=root.document.createElement('style');st.id='rbce-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbce-overlay'))return root.document.getElementById('rbce-overlay');const o=root.document.createElement('div');o.id='rbce-overlay';o.innerHTML='<div class="rbce-panel"><div class="rbce-title">CHAMPIONSHIP EXPERIENCE</div><div id="rbce-body"></div><button class="rbce-btn" id="rbce-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbce-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbce-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbce-row"><b>'+s.title+'</b><br>'+s.body+'</div>').join(''):'<div class="rbce-row">No championship moments yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbce-overlay').classList.add('rbce-open');}
 function close(){const o=root.document.getElementById('rbce-overlay');if(o)o.classList.remove('rbce-open');}
 function toggle(){const o=root.document.getElementById('rbce-overlay');if(o&&o.classList.contains('rbce-open'))close();else show();}
 root.RBUChampionshipExperience={types:()=>TYPES.slice(),validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);