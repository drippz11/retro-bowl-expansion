/* Player Identity Registry. Stable unique IDs across all systems.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUPlayerIdentity)return;
 const KEY='rb_expansion_player_identity_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_pi_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function validate(p){if(!p||typeof p!=='object'||Array.isArray(p))return null;const id=String(p.id||'').trim();const name=String(p.name||'').trim();if(!id||!name)return null;const out={id,name,createdAt:Number(p.createdAt)||Date.now()};if(p.skinTone!=null)out.skinTone=String(p.skinTone);if(p.hairstyle!=null)out.hairstyle=String(p.hairstyle);if(p.facialHair!=null)out.facialHair=String(p.facialHair);if(p.bodyType!=null)out.bodyType=String(p.bodyType);if(p.jerseyNumber!=null)out.jerseyNumber=Number(p.jerseyNumber);if(p.position!=null)out.position=String(p.position);if(p.level!=null)out.level=String(p.level);if(p.teamId!=null)out.teamId=String(p.teamId);return out;}
 function list(level){const all=load().map(clone);return level?all.filter(x=>x.level===level):all;}
 function add(p){const v=validate(p);if(!v)return {ok:false,error:'invalid-player'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,player:clone(v)};}
 function find(id){const all=load();return clone(all.find(x=>x.id===String(id))||null);}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbpi-overlay{position:fixed;inset:0;z-index:99959;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbpi-overlay.rbpi-open{display:flex}rbpi-panel{background:#1a2e2e;border:3px solid #00cccc;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbpi-title{color:#00cccc;font-size:14px;margin-bottom:10px;text-align:center}rbpi-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbpi-btn{background:#00cccc;color:#000;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbpi-css'))return;const st=root.document.createElement('style');st.id='rbpi-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbpi-overlay'))return root.document.getElementById('rbpi-overlay');const o=root.document.createElement('div');o.id='rbpi-overlay';o.innerHTML='<div class="rbpi-panel"><div class="rbpi-title">PLAYER IDENTITY</div><div id="rbpi-body"></div><button class="rbpi-btn" id="rbpi-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbpi-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbpi-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbpi-row"><b>'+s.name+'</b> '+(s.position||'')+' '+(s.level||'')+' '+(s.teamId||'')+'</div>').join(''):'<div class="rbpi-row">No players yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbpi-overlay').classList.add('rbpi-open');}
 function close(){const o=root.document.getElementById('rbpi-overlay');if(o)o.classList.remove('rbpi-open');}
 function toggle(){const o=root.document.getElementById('rbpi-overlay');if(o&&o.classList.contains('rbpi-open'))close();else show();}
 root.RBUPlayerIdentity={validate,add,find,remove,list,clear,show,close,toggle,refresh};
})(window);