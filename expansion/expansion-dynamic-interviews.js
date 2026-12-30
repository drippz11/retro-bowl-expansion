/* Dynamic Interviews. Meaningful interviews throughout Coach Mode and Career Mode.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUDynamicInterviews)return;
 const KEY='rb_expansion_dynamic_interviews_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_di_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const TYPES=['pregame','postgame','recruiting','draft','championship','press-conference'];
 function validate(iv){if(!iv||typeof iv!=='object'||Array.isArray(iv))return null;const id=String(iv.id||'').trim();const type=String(iv.type||'').trim();const question=String(iv.question||'').trim();const answer=String(iv.answer||'').trim();if(!id||!question||!answer)return null;if(!TYPES.includes(type))return null;const out={id,type,question,answer,createdAt:Number(iv.createdAt)||Date.now()};if(iv.saveId!=null)out.saveId=String(iv.saveId);if(iv.moraleImpact!=null)out.moraleImpact=Number(iv.moraleImpact);if(iv.reputationImpact!=null)out.reputationImpact=Number(iv.reputationImpact);return out;}
 function list(type){const all=load().map(clone);return type?all.filter(x=>x.type===type):all;}
 function add(iv){const v=validate(iv);if(!v)return {ok:false,error:'invalid-interview'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,interview:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbdi-overlay{position:fixed;inset:0;z-index:99993;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbdi-overlay.rbdi-open{display:flex}rbdi-panel{background:#2e2e1a;border:3px solid #aaaa00;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbdi-title{color:#aaaa00;font-size:14px;margin-bottom:10px;text-align:center}rbdi-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbdi-btn{background:#aaaa00;color:#000;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbdi-css'))return;const st=root.document.createElement('style');st.id='rbdi-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbdi-overlay'))return root.document.getElementById('rbdi-overlay');const o=root.document.createElement('div');o.id='rbdi-overlay';o.innerHTML='<div class="rbdi-panel"><div class="rbdi-title">DYNAMIC INTERVIEWS</div><div id="rbdi-body"></div><button class="rbdi-btn" id="rbdi-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbdi-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbdi-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbdi-row"><b>'+s.type.toUpperCase()+'</b>: '+s.question+'<br>→ '+s.answer+'</div>').join(''):'<div class="rbdi-row">No interviews yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbdi-overlay').classList.add('rbdi-open');}
 function close(){const o=root.document.getElementById('rbdi-overlay');if(o)o.classList.remove('rbdi-open');}
 function toggle(){const o=root.document.getElementById('rbdi-overlay');if(o&&o.classList.contains('rbdi-open'))close();else show();}
 root.RBUDynamicInterviews={types:()=>TYPES.slice(),validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);