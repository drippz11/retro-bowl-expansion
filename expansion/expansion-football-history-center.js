/* Football History Center. Accessible archive of championships, awards, standings,
   stats, records and Hall of Fame. Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUFootballHistoryCenter)return;
 const KEY='rb_expansion_football_history_center_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_fhc_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const CATEGORIES=['champions','awards','standings','career-stats','season-stats','team-records','coaching-records','draft-history','recruiting-history','rivalry-history','hall-of-fame','greatest-games'];
 function validate(entry){if(!entry||typeof entry!=='object'||Array.isArray(entry))return null;const id=String(entry.id||'').trim();const category=String(entry.category||'').trim();const title=String(entry.title||'').trim();const body=String(entry.body||'').trim();if(!id||!title||!body)return null;if(!CATEGORIES.includes(category))return null;const out={id,category,title,body,createdAt:Number(entry.createdAt)||Date.now()};if(entry.saveId!=null)out.saveId=String(entry.saveId);if(entry.verified!=null)out.verified=!!entry.verified;return out;}
 function list(category){const all=load().map(clone);return category?all.filter(x=>x.category===category):all;}
 function add(entry){const v=validate(entry);if(!v)return {ok:false,error:'invalid-entry'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,entry:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbfhc-overlay{position:fixed;inset:0;z-index:99990;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbfhc-overlay.rbfhc-open{display:flex}rbfhc-panel{background:#1a1a2e;border:3px solid #8888ff;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbfhc-title{color:#8888ff;font-size:14px;margin-bottom:10px;text-align:center}rbfhc-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbfhc-btn{background:#8888ff;color:#000;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbfhc-css'))return;const st=root.document.createElement('style');st.id='rbfhc-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbfhc-overlay'))return root.document.getElementById('rbfhc-overlay');const o=root.document.createElement('div');o.id='rbfhc-overlay';o.innerHTML='<div class="rbfhc-panel"><div class="rbfhc-title">FOOTBALL HISTORY CENTER</div><div id="rbfhc-body"></div><button class="rbfhc-btn" id="rbfhc-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbfhc-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbfhc-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbfhc-row"><b>'+s.category.toUpperCase()+'</b>: '+s.title+(s.verified?' [VERIFIED]':'')+'<br>'+s.body+'</div>').join(''):'<div class="rbfhc-row">No history entries yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbfhc-overlay').classList.add('rbfhc-open');}
 function close(){const o=root.document.getElementById('rbfhc-overlay');if(o)o.classList.remove('rbfhc-open');}
 function toggle(){const o=root.document.getElementById('rbfhc-overlay');if(o&&o.classList.contains('rbfhc-open'))close();else show();}
 root.RBUFootballHistoryCenter={categories:()=>CATEGORIES.slice(),validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);