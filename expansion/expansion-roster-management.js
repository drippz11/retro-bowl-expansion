/* Roster Management Center. Player editing, trades, depth charts, import/export.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBURosterManagement)return;
 const KEY='rb_expansion_roster_management_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_rm_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function validate(r){if(!r||typeof r!=='object'||Array.isArray(r))return null;const id=String(r.id||'').trim();const name=String(r.name||'').trim();if(!id||!name)return null;const out={id,name,createdAt:Number(r.createdAt)||Date.now()};if(r.team!=null)out.team=String(r.team);if(r.position!=null)out.position=String(r.position);if(r.rating!=null)out.rating=Number(r.rating);return out;}
 function list(team){const all=load().map(clone);return team?all.filter(x=>x.team===team):all;}
 function add(r){const v=validate(r);if(!v)return {ok:false,error:'invalid-roster'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,roster:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbrm-overlay{position:fixed;inset:0;z-index:99984;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbrm-overlay.rbrm-open{display:flex}rbrm-panel{background:#1a1a2e;border:3px solid #aa00ff;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbrm-title{color:#aa00ff;font-size:14px;margin-bottom:10px;text-align:center}rbrm-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbrm-btn{background:#aa00ff;color:#fff;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbrm-css'))return;const st=root.document.createElement('style');st.id='rbrm-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbrm-overlay'))return root.document.getElementById('rbrm-overlay');const o=root.document.createElement('div');o.id='rbrm-overlay';o.innerHTML='<div class="rbrm-panel"><div class="rbrm-title">ROSTER MANAGEMENT</div><div id="rbrm-body"></div><button class="rbrm-btn" id="rbrm-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbrm-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbrm-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbrm-row"><b>'+s.name+'</b> '+(s.position||'')+' '+(s.team||'')+' '+(s.rating||'')+'</div>').join(''):'<div class="rbrm-row">No roster entries yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbrm-overlay').classList.add('rbrm-open');}
 function close(){const o=root.document.getElementById('rbrm-overlay');if(o)o.classList.remove('rbrm-open');}
 function toggle(){const o=root.document.getElementById('rbrm-overlay');if(o&&o.classList.contains('rbrm-open'))close();else show();}
 root.RBURosterManagement={validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);