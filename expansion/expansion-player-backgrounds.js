/* Player Backgrounds. Background selection for Career Mode.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUPlayerBackgrounds)return;
 const KEY='rb_expansion_player_backgrounds_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_pb_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const BACKGROUNDS=['highly-ranked-recruit','underrated-prospect','walk-on','small-school-standout','multi-sport-athlete','late-bloomer','position-conversion','injury-comeback','custom'];
 function validate(b){if(!b||typeof b!=='object'||Array.isArray(b))return null;const id=String(b.id||'').trim();const name=String(b.name||'').trim();if(!id||!name)return null;const bg=String(b.background||'').trim();if(!BACKGROUNDS.includes(bg))return null;const out={id,name,background:bg,createdAt:Number(b.createdAt)||Date.now()};if(b.playerId!=null)out.playerId=String(b.playerId);return out;}
 function list(bg){const all=load().map(clone);return bg?all.filter(x=>x.background===bg):all;}
 function add(b){const v=validate(b);if(!v)return {ok:false,error:'invalid-background'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,background:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbpb-overlay{position:fixed;inset:0;z-index:99964;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbpb-overlay.rbpb-open{display:flex}rbpb-panel{background:#2e2e1a;border:3px solid #cccc00;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbpb-title{color:#cccc00;font-size:14px;margin-bottom:10px;text-align:center}rbpb-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbpb-btn{background:#cccc00;color:#000;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbpb-css'))return;const st=root.document.createElement('style');st.id='rbpb-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbpb-overlay'))return root.document.getElementById('rbpb-overlay');const o=root.document.createElement('div');o.id='rbpb-overlay';o.innerHTML='<div class="rbpb-panel"><div class="rbpb-title">PLAYER BACKGROUNDS</div><div id="rbpb-body"></div><button class="rbpb-btn" id="rbpb-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbpb-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbpb-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbpb-row"><b>'+s.name+'</b> '+s.background+'</div>').join(''):'<div class="rbpb-row">No backgrounds yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbpb-overlay').classList.add('rbpb-open');}
 function close(){const o=root.document.getElementById('rbpb-overlay');if(o)o.classList.remove('rbpb-open');}
 function toggle(){const o=root.document.getElementById('rbpb-overlay');if(o&&o.classList.contains('rbpb-open'))close();else show();}
 root.RBUPlayerBackgrounds={backgrounds:()=>BACKGROUNDS.slice(),validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);