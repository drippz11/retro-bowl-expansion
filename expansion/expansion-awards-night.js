/* Awards Night. Annual football awards ceremony. Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUAwardsNight)return;
 const KEY='rb_expansion_awards_night_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_an_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const AWARDS=['heisman','nfl-mvp','offensive-poy','defensive-poy','rookie-of-year','coach-of-year','all-american','all-pro','conference-award','championship-mvp'];
 function validate(av){if(!av||typeof av!=='object'||Array.isArray(av))return null;const id=String(av.id||'').trim();const award=String(av.award||'').trim();const winner=String(av.winner||'').trim();if(!id||!award||!winner)return null;if(!AWARDS.includes(award))return null;const out={id,award,winner,createdAt:Number(av.createdAt)||Date.now()};if(av.saveId!=null)out.saveId=String(av.saveId);if(av.stats!=null)out.stats=String(av.stats);if(av.season!=null)out.season=String(av.season);return out;}
 function list(award){const all=load().map(clone);return award?all.filter(x=>x.award===award):all;}
 function add(av){const v=validate(av);if(!v)return {ok:false,error:'invalid-award'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,award:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rban-overlay{position:fixed;inset:0;z-index:99992;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rban-overlay.rban-open{display:flex}rban-panel{background:#2e1a2e;border:3px solid #ff00ff;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rban-title{color:#ff00ff;font-size:14px;margin-bottom:10px;text-align:center}rban-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rban-btn{background:#ff00ff;color:#fff;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rban-css'))return;const st=root.document.createElement('style');st.id='rban-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rban-overlay'))return root.document.getElementById('rban-overlay');const o=root.document.createElement('div');o.id='rban-overlay';o.innerHTML='<div class="rban-panel"><div class="rban-title">AWARDS NIGHT</div><div id="rban-body"></div><button class="rban-btn" id="rban-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rban-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rban-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rban-row"><b>'+s.award.toUpperCase()+'</b>: '+s.winner+(s.stats?' ('+s.stats+')':'')+'</div>').join(''):'<div class="rban-row">No awards yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rban-overlay').classList.add('rban-open');}
 function close(){const o=root.document.getElementById('rban-overlay');if(o)o.classList.remove('rban-open');}
 function toggle(){const o=root.document.getElementById('rban-overlay');if(o&&o.classList.contains('rban-open'))close();else show();}
 root.RBUAwardsNight={awards:()=>AWARDS.slice(),validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);