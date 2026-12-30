/* Historic Moment Creator. Create playable football challenges.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUHistoricMomentCreator)return;
 const KEY='rb_expansion_historic_moment_creator_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_hmc_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function validate(m){if(!m||typeof m!=='object'||Array.isArray(m))return null;const id=String(m.id||'').trim();const name=String(m.name||'').trim();if(!id||!name)return null;const out={id,name,createdAt:Number(m.createdAt)||Date.now()};if(m.score!=null)out.score=String(m.score);if(m.clock!=null)out.clock=String(m.clock);if(m.down!=null)out.down=Number(m.down);if(m.distance!=null)out.distance=Number(m.distance);if(m.fieldPosition!=null)out.fieldPosition=Number(m.fieldPosition);return out;}
 function list(){return load().map(clone);}
 function add(m){const v=validate(m);if(!v)return {ok:false,error:'invalid-moment'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,moment:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbhmc-overlay{position:fixed;inset:0;z-index:99979;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbhmc-overlay.rbhmc-open{display:flex}rbhmc-panel{background:#2e1a1a;border:3px solid #ff4444;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbhmc-title{color:#ff4444;font-size:14px;margin-bottom:10px;text-align:center}rbhmc-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbhmc-btn{background:#ff4444;color:#fff;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbhmc-css'))return;const st=root.document.createElement('style');st.id='rbhmc-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbhmc-overlay'))return root.document.getElementById('rbhmc-overlay');const o=root.document.createElement('div');o.id='rbhmc-overlay';o.innerHTML='<div class="rbhmc-panel"><div class="rbhmc-title">HISTORIC MOMENT CREATOR</div><div id="rbhmc-body"></div><button class="rbhmc-btn" id="rbhmc-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbhmc-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbhmc-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbhmc-row"><b>'+s.name+'</b> score:'+(s.score||'')+' clock:'+(s.clock||'')+'</div>').join(''):'<div class="rbhmc-row">No moments yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbhmc-overlay').classList.add('rbhmc-open');}
 function close(){const o=root.document.getElementById('rbhmc-overlay');if(o)o.classList.remove('rbhmc-open');}
 function toggle(){const o=root.document.getElementById('rbhmc-overlay');if(o&&o.classList.contains('rbhmc-open'))close();else show();}
 root.RBUHistoricMomentCreator={validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);