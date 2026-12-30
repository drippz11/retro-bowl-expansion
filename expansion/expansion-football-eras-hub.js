/* Football Eras Hub. Dedicated historical football hub with interactive timeline.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUFootballErasHub)return;
 const KEY='rb_expansion_football_eras_hub_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_feh_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const SECTIONS=['historical-exhibition','historical-coach-mode','historical-career-mode','historic-moments','all-time-teams','roster-browser','history-center','alternate-history'];
 function validate(e){if(!e||typeof e!=='object'||Array.isArray(e))return null;const id=String(e.id||'').trim();const section=String(e.section||'').trim();const title=String(e.title||'').trim();if(!id||!title)return null;if(!SECTIONS.includes(section))return null;const out={id,section,title,createdAt:Number(e.createdAt)||Date.now()};if(e.body!=null)out.body=String(e.body);if(e.year!=null)out.year=Number(e.year);return out;}
 function list(section){const all=load().map(clone);return section?all.filter(x=>x.section===section):all;}
 function add(e){const v=validate(e);if(!v)return {ok:false,error:'invalid-entry'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,entry:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbfeh-overlay{position:fixed;inset:0;z-index:99974;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbfeh-overlay.rbfeh-open{display:flex}rbfeh-panel{background:#1a1a2e;border:3px solid #ffcc00;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbfeh-title{color:#ffcc00;font-size:14px;margin-bottom:10px;text-align:center}rbfeh-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbfeh-btn{background:#ffcc00;color:#000;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbfeh-css'))return;const st=root.document.createElement('style');st.id='rbfeh-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbfeh-overlay'))return root.document.getElementById('rbfeh-overlay');const o=root.document.createElement('div');o.id='rbfeh-overlay';o.innerHTML='<div class="rbfeh-panel"><div class="rbfeh-title">FOOTBALL ERAS HUB</div><div id="rbfeh-body"></div><button class="rbfeh-btn" id="rbfeh-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbfeh-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbfeh-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbfeh-row"><b>'+s.section.toUpperCase()+'</b>: '+s.title+(s.year?' ('+s.year+')':'')+'</div>').join(''):'<div class="rbfeh-row">No era entries yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbfeh-overlay').classList.add('rbfeh-open');}
 function close(){const o=root.document.getElementById('rbfeh-overlay');if(o)o.classList.remove('rbfeh-open');}
 function toggle(){const o=root.document.getElementById('rbfeh-overlay');if(o&&o.classList.contains('rbfeh-open'))close();else show();}
 root.RBUFootballErasHub={sections:()=>SECTIONS.slice(),validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);