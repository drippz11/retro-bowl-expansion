/* Rivalry System 2.0. Meaningful rivalry tracking.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBURivalrySystem)return;
 const KEY='rb_expansion_rivalry_system_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_rs_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function validate(r){if(!r||typeof r!=='object'||Array.isArray(r))return null;const id=String(r.id||'').trim();const name=String(r.name||'').trim();if(!id||!name)return null;const out={id,name,createdAt:Number(r.createdAt)||Date.now()};if(r.teamA!=null)out.teamA=String(r.teamA);if(r.teamB!=null)out.teamB=String(r.teamB);if(r.seriesWinsA!=null)out.seriesWinsA=Number(r.seriesWinsA);if(r.seriesWinsB!=null)out.seriesWinsB=Number(r.seriesWinsB);if(r.trophy!=null)out.trophy=String(r.trophy);if(r.intensity!=null)out.intensity=Number(r.intensity);return out;}
 function list(){return load().map(clone);}
 function add(r){const v=validate(r);if(!v)return {ok:false,error:'invalid-rivalry'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,rivalry:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbrs-overlay{position:fixed;inset:0;z-index:99956;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbrs-overlay.rbrs-open{display:flex}rbrs-panel{background:#2e1a1a;border:3px solid #ff0000;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbrs-title{color:#ff0000;font-size:14px;margin-bottom:10px;text-align:center}rbrs-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbrs-btn{background:#ff0000;color:#fff;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbrs-css'))return;const st=root.document.createElement('style');st.id='rbrs-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbrs-overlay'))return root.document.getElementById('rbrs-overlay');const o=root.document.createElement('div');o.id='rbrs-overlay';o.innerHTML='<div class="rbrs-panel"><div class="rbrs-title">RIVALRY SYSTEM</div><div id="rbrs-body"></div><button class="rbrs-btn" id="rbrs-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbrs-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbrs-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbrs-row"><b>'+s.name+'</b> '+s.teamA+' vs '+s.teamB+' '+s.seriesWinsA+'-'+s.seriesWinsB+(s.trophy?' ['+s.trophy+']':'')+'</div>').join(''):'<div class="rbrs-row">No rivalries yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbrs-overlay').classList.add('rbrs-open');}
 function close(){const o=root.document.getElementById('rbrs-overlay');if(o)o.classList.remove('rbrs-open');}
 function toggle(){const o=root.document.getElementById('rbrs-overlay');if(o&&o.classList.contains('rbrs-open'))close();else show();}
 root.RBURivalrySystem={validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);