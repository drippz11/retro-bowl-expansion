/* CPU Coaching Intelligence. Smart CPU coaching decisions.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUCPUCoaching)return;
 const KEY='rb_expansion_cpu_coaching_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_cc3_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const TENDENCIES=['aggressive','conservative','pass-heavy','run-heavy','balanced','spread','air-raid','pro-style','option','blitz-heavy','zone-heavy','man-heavy'];
 function validate(c){if(!c||typeof c!=='object'||Array.isArray(c))return null;const id=String(c.id||'').trim();const name=String(c.name||'').trim();if(!id||!name)return null;const tendency=String(c.tendency||'').trim();if(!TENDENCIES.includes(tendency))return null;const out={id,name,tendency,createdAt:Number(c.createdAt)||Date.now()};if(c.coachId!=null)out.coachId=String(c.coachId);if(c.teamId!=null)out.teamId=String(c.teamId);return out;}
 function list(tendency){const all=load().map(clone);return tendency?all.filter(x=>x.tendency===tendency):all;}
 function add(c){const v=validate(c);if(!v)return {ok:false,error:'invalid-coaching'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,coaching:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbcc3-overlay{position:fixed;inset:0;z-index:99963;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbcc3-overlay.rbcc3-open{display:flex}rbcc3-panel{background:#1a1a2e;border:3px solid #0088ff;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbcc3-title{color:#0088ff;font-size:14px;margin-bottom:10px;text-align:center}rbcc3-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbcc3-btn{background:#0088ff;color:#fff;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbcc3-css'))return;const st=root.document.createElement('style');st.id='rbcc3-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbcc3-overlay'))return root.document.getElementById('rbcc3-overlay');const o=root.document.createElement('div');o.id='rbcc3-overlay';o.innerHTML='<div class="rbcc3-panel"><div class="rbcc3-title">CPU COACHING</div><div id="rbcc3-body"></div><button class="rbcc3-btn" id="rbcc3-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbcc3-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbcc3-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbcc3-row"><b>'+s.name+'</b> '+s.tendency+'</div>').join(''):'<div class="rbcc3-row">No coaching entries yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbcc3-overlay').classList.add('rbcc3-open');}
 function close(){const o=root.document.getElementById('rbcc3-overlay');if(o)o.classList.remove('rbcc3-open');}
 function toggle(){const o=root.document.getElementById('rbcc3-overlay');if(o&&o.classList.contains('rbcc3-open'))close();else show();}
 root.RBUCPUCoaching={tendencies:()=>TENDENCIES.slice(),validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);