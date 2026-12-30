/* Career Journey. Connected player career spanning all football levels.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUCareerJourney)return;
 const KEY='rb_expansion_career_journey_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_cj_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const LEVELS=['middle-school','high-school','juco','d3','d2','fcs','fbs','nfl','cfl','ufl'];
 function validate(c){if(!c||typeof c!=='object'||Array.isArray(c))return null;const id=String(c.id||'').trim();const name=String(c.name||'').trim();if(!id||!name)return null;const out={id,name,createdAt:Number(c.createdAt)||Date.now()};if(c.level!=null&&LEVELS.includes(c.level))out.level=c.level;if(c.background!=null)out.background=String(c.background);if(c.position!=null)out.position=String(c.position);if(c.stats!=null)out.stats=c.stats;return out;}
 function list(level){const all=load().map(clone);return level?all.filter(x=>x.level===level):all;}
 function add(c){const v=validate(c);if(!v)return {ok:false,error:'invalid-career'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,career:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbcj-overlay{position:fixed;inset:0;z-index:99965;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbcj-overlay.rbcj-open{display:flex}rbcj-panel{background:#1a2e1a;border:3px solid #00ff00;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbcj-title{color:#00ff00;font-size:14px;margin-bottom:10px;text-align:center}rbcj-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbcj-btn{background:#00ff00;color:#000;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbcj-css'))return;const st=root.document.createElement('style');st.id='rbcj-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbcj-overlay'))return root.document.getElementById('rbcj-overlay');const o=root.document.createElement('div');o.id='rbcj-overlay';o.innerHTML='<div class="rbcj-panel"><div class="rbcj-title">CAREER JOURNEY</div><div id="rbcj-body"></div><button class="rbcj-btn" id="rbcj-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbcj-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbcj-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbcj-row"><b>'+s.name+'</b> '+(s.level||'')+' '+(s.position||'')+' '+(s.background||'')+'</div>').join(''):'<div class="rbcj-row">No careers yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbcj-overlay').classList.add('rbcj-open');}
 function close(){const o=root.document.getElementById('rbcj-overlay');if(o)o.classList.remove('rbcj-open');}
 function toggle(){const o=root.document.getElementById('rbcj-overlay');if(o&&o.classList.contains('rbcj-open'))close();else show();}
 root.RBUCareerJourney={levels:()=>LEVELS.slice(),validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);