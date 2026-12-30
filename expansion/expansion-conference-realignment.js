/* Conference Realignment Center: legacy metadata API. The actual menu delegates
   to the native dynasty realignment editor, never a second independent editor. */
(function(root){
 'use strict';
 if(root.RBUConferenceRealignment)return;
 const KEY='rb_expansion_conference_realignment_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_cr_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function validate(c){if(!c||typeof c!=='object'||Array.isArray(c))return null;const id=String(c.id||'').trim();const name=String(c.name||'').trim();if(!id||!name)return null;const out={id,name,createdAt:Number(c.createdAt)||Date.now()};if(c.preset!=null)out.preset=String(c.preset);if(c.year!=null)out.year=Number(c.year);return out;}
 function list(){return load().map(clone);}
 function add(c){const v=validate(c);if(!v)return {ok:false,error:'invalid-conference'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,conference:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbcr-overlay{position:fixed;inset:0;z-index:99981;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbcr-overlay.rbcr-open{display:flex}rbcr-panel{background:#2e1a2e;border:3px solid #ff00aa;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbcr-title{color:#ff00aa;font-size:14px;margin-bottom:10px;text-align:center}rbcr-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbcr-btn{background:#ff00aa;color:#fff;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbcr-css'))return;const st=root.document.createElement('style');st.id='rbcr-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbcr-overlay'))return root.document.getElementById('rbcr-overlay');const o=root.document.createElement('div');o.id='rbcr-overlay';o.innerHTML='<div class="rbcr-panel"><div class="rbcr-title">CONFERENCE REALIGNMENT</div><div id="rbcr-body"></div><button class="rbcr-btn" id="rbcr-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbcr-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbcr-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbcr-row"><b>'+s.name+'</b> '+(s.preset||'')+' '+(s.year||'')+'</div>').join(''):'<div class="rbcr-row">No conferences yet.</div>';}
 function show(){const native=root.RBC27Realign;if(native?.ready?.()){native.open();return true;}return false;}
 function close(){root.RBC27Realign?.close?.();const o=root.document?.getElementById('rbcr-overlay');if(o)o.classList.remove('rbcr-open');}
 function toggle(){if(root.document?.getElementById('rbc-realign')){root.RBC27Realign?.close?.();return false;}return show();}
 root.RBUConferenceRealignment={validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);