/* Football History Museum. Interactive pixel-art museum of football history.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUFootballMuseum)return;
 const KEY='rb_expansion_football_museum_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_fm_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const CATEGORIES=['championships','awards','teams','players','coaches','drafts','conferences','stadiums','rules','broadcasts','moments'];
 function validate(m){if(!m||typeof m!=='object'||Array.isArray(m))return null;const id=String(m.id||'').trim();const title=String(m.title||'').trim();if(!id||!title)return null;const category=String(m.category||'').trim();if(!CATEGORIES.includes(category))return null;const out={id,category,title,createdAt:Number(m.createdAt)||Date.now()};if(m.body!=null)out.body=String(m.body);if(m.verified!=null)out.verified=!!m.verified;return out;}
 function list(category){const all=load().map(clone);return category?all.filter(x=>x.category===category):all;}
 function add(m){const v=validate(m);if(!v)return {ok:false,error:'invalid-entry'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,entry:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbfm-overlay{position:fixed;inset:0;z-index:99970;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbfm-overlay.rbfm-open{display:flex}rbfm-panel{background:#1a1a2e;border:3px solid #8888ff;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbfm-title{color:#8888ff;font-size:14px;margin-bottom:10px;text-align:center}rbfm-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbfm-btn{background:#8888ff;color:#000;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbfm-css'))return;const st=root.document.createElement('style');st.id='rbfm-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbfm-overlay'))return root.document.getElementById('rbfm-overlay');const o=root.document.createElement('div');o.id='rbfm-overlay';o.innerHTML='<div class="rbfm-panel"><div class="rbfm-title">FOOTBALL MUSEUM</div><div id="rbfm-body"></div><button class="rbfm-btn" id="rbfm-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbfm-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbfm-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbfm-row"><b>'+s.category.toUpperCase()+'</b>: '+s.title+(s.verified?' [VERIFIED]':'')+'</div>').join(''):'<div class="rbfm-row">No museum entries yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbfm-overlay').classList.add('rbfm-open');}
 function close(){const o=root.document.getElementById('rbfm-overlay');if(o)o.classList.remove('rbfm-open');}
 function toggle(){const o=root.document.getElementById('rbfm-overlay');if(o&&o.classList.contains('rbfm-open'))close();else show();}
 root.RBUFootballMuseum={categories:()=>CATEGORIES.slice(),validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);