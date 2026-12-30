/* Historical Player Appearances. Fix incorrect player appearances in rosters.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUHistoricalAppearances)return;
 const KEY='rb_expansion_historical_appearances_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_ha_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function validate(a){if(!a||typeof a!=='object'||Array.isArray(a))return null;const id=String(a.id||'').trim();const player=String(a.player||'').trim();if(!id||!player)return null;const out={id,player,createdAt:Number(a.createdAt)||Date.now()};if(a.skinTone!=null)out.skinTone=String(a.skinTone);if(a.hairstyle!=null)out.hairstyle=String(a.hairstyle);if(a.facialHair!=null)out.facialHair=String(a.facialHair);if(a.bodyType!=null)out.bodyType=String(a.bodyType);if(a.jerseyNumber!=null)out.jerseyNumber=Number(a.jerseyNumber);if(a.verified!=null)out.verified=!!a.verified;return out;}
 function list(){return load().map(clone);}
 function add(a){const v=validate(a);if(!v)return {ok:false,error:'invalid-appearance'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,appearance:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbha-overlay{position:fixed;inset:0;z-index:99973;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbha-overlay.rbha-open{display:flex}rbha-panel{background:#2e1a1a;border:3px solid #ff6600;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbha-title{color:#ff6600;font-size:14px;margin-bottom:10px;text-align:center}rbha-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbha-btn{background:#ff6600;color:#fff;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbha-css'))return;const st=root.document.createElement('style');st.id='rbha-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbha-overlay'))return root.document.getElementById('rbha-overlay');const o=root.document.createElement('div');o.id='rbha-overlay';o.innerHTML='<div class="rbha-panel"><div class="rbha-title">HISTORICAL APPEARANCES</div><div id="rbha-body"></div><button class="rbha-btn" id="rbha-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbha-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbha-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbha-row"><b>'+s.player+'</b> '+(s.skinTone||'')+' '+(s.hairstyle||'')+' '+(s.jerseyNumber||'')+'</div>').join(''):'<div class="rbha-row">No appearance corrections yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbha-overlay').classList.add('rbha-open');}
 function close(){const o=root.document.getElementById('rbha-overlay');if(o)o.classList.remove('rbha-open');}
 function toggle(){const o=root.document.getElementById('rbha-overlay');if(o&&o.classList.contains('rbha-open'))close();else show();}
 root.RBUHistoricalAppearances={validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);