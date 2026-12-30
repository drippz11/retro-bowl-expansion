/* Football Record Book. Comprehensive records.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBURecordBook)return;
 const KEY='rb_expansion_record_book_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_rb_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const TYPES=['single-game','single-season','career','team','conference','league','playoff','championship','coaching'];
 function validate(r){if(!r||typeof r!=='object'||Array.isArray(r))return null;const id=String(r.id||'').trim();const title=String(r.title||'').trim();if(!id||!title)return null;const type=String(r.type||'').trim();if(!TYPES.includes(type))return null;const out={id,type,title,createdAt:Number(r.createdAt)||Date.now()};if(r.value!=null)out.value=Number(r.value);if(r.playerId!=null)out.playerId=String(r.playerId);if(r.teamId!=null)out.teamId=String(r.teamId);if(r.verified!=null)out.verified=!!r.verified;if(r.real!=null)out.real=!!r.real;return out;}
 function list(type){const all=load().map(clone);return type?all.filter(x=>x.type===type):all;}
 function add(r){const v=validate(r);if(!v)return {ok:false,error:'invalid-record'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,record:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbrc-overlay{position:fixed;inset:0;z-index:99955;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbrc-overlay.rbrc-open{display:flex}rbrc-panel{background:#1a1a2e;border:3px solid #ffcc00;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbrc-title{color:#ffcc00;font-size:14px;margin-bottom:10px;text-align:center}rbrc-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbrc-btn{background:#ffcc00;color:#000;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbrc-css'))return;const st=root.document.createElement('style');st.id='rbrc-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbrc-overlay'))return root.document.getElementById('rbrc-overlay');const o=root.document.createElement('div');o.id='rbrc-overlay';o.innerHTML='<div class="rbrc-panel"><div class="rbrc-title">RECORD BOOK</div><div id="rbrc-body"></div><button class="rbrc-btn" id="rbrc-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbrc-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbrc-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbrc-row"><b>'+s.type.toUpperCase()+'</b>: '+s.title+(s.value?' ('+s.value+')':'')+(s.verified?' [VERIFIED]':'')+(s.real?' [REAL]':' [SIM]')+'</div>').join(''):'<div class="rbrc-row">No records yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbrc-overlay').classList.add('rbrc-open');}
 function close(){const o=root.document.getElementById('rbrc-overlay');if(o)o.classList.remove('rbrc-open');}
 function toggle(){const o=root.document.getElementById('rbrc-overlay');if(o&&o.classList.contains('rbrc-open'))close();else show();}
 root.RBURecordBook={types:()=>TYPES.slice(),validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);