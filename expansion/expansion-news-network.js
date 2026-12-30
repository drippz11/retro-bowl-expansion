/* Football News Network 2.0. Dynamic weekly news coverage.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUNewsNetwork)return;
 const KEY='rb_expansion_news_network_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_nn_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const CATEGORIES=['breaking','coaching','recruiting','transfers','injuries','trades','draft','rankings','awards','playoffs','rivalry','championship'];
 function validate(n){if(!n||typeof n!=='object'||Array.isArray(n))return null;const id=String(n.id||'').trim();const headline=String(n.headline||'').trim();if(!id||!headline)return null;const category=String(n.category||'').trim();if(!CATEGORIES.includes(category))return null;const out={id,category,headline,createdAt:Number(n.createdAt)||Date.now()};if(n.body!=null)out.body=String(n.body);if(n.season!=null)out.season=Number(n.season);if(n.week!=null)out.week=Number(n.week);return out;}
 function list(category){const all=load().map(clone);return category?all.filter(x=>x.category===category):all;}
 function add(n){const v=validate(n);if(!v)return {ok:false,error:'invalid-news'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,news:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbnn-overlay{position:fixed;inset:0;z-index:99952;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbnn-overlay.rbnn-open{display:flex}rbnn-panel{background:#1a1a2e;border:3px solid #ff00ff;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbnn-title{color:#ff00ff;font-size:14px;margin-bottom:10px;text-align:center}rbnn-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbnn-btn{background:#ff00ff;color:#fff;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbnn-css'))return;const st=root.document.createElement('style');st.id='rbnn-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbnn-overlay'))return root.document.getElementById('rbnn-overlay');const o=root.document.createElement('div');o.id='rbnn-overlay';o.innerHTML='<div class="rbnn-panel"><div class="rbnn-title">NEWS NETWORK</div><div id="rbnn-body"></div><button class="rbnn-btn" id="rbnn-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbnn-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbnn-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbnn-row"><b>'+s.category.toUpperCase()+'</b>: '+s.headline+(s.season?' ('+s.season+')':'')+'</div>').join(''):'<div class="rbnn-row">No news yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbnn-overlay').classList.add('rbnn-open');}
 function close(){const o=root.document.getElementById('rbnn-overlay');if(o)o.classList.remove('rbnn-open');}
 function toggle(){const o=root.document.getElementById('rbnn-overlay');if(o&&o.classList.contains('rbnn-open'))close();else show();}
 root.RBUNewsNetwork={categories:()=>CATEGORIES.slice(),validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);