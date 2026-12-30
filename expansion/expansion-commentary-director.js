/* Commentary Director. Integrated commentary with actual gameplay events.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUCommentaryDirector)return;
 const KEY='rb_expansion_commentary_director_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_cd_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const LAYERS=['play-by-play','color-analysis','sideline','pregame','halftime','postgame'];
 function validate(c){if(!c||typeof c!=='object'||Array.isArray(c))return null;const id=String(c.id||'').trim();const text=String(c.text||'').trim();if(!id||!text)return null;const layer=String(c.layer||'').trim();if(!LAYERS.includes(layer))return null;const out={id,text,layer,createdAt:Number(c.createdAt)||Date.now()};if(c.priority!=null)out.priority=Number(c.priority);if(c.playerId!=null)out.playerId=String(c.playerId);return out;}
 function list(layer){const all=load().map(clone);return layer?all.filter(x=>x.layer===layer):all;}
 function add(c){const v=validate(c);if(!v)return {ok:false,error:'invalid-commentary'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,commentary:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbcd-overlay{position:fixed;inset:0;z-index:99957;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbcd-overlay.rbcd-open{display:flex}rbcd-panel{background:#2e1a2e;border:3px solid #aa00ff;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbcd-title{color:#aa00ff;font-size:14px;margin-bottom:10px;text-align:center}rbcd-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbcd-btn{background:#aa00ff;color:#fff;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbcd-css'))return;const st=root.document.createElement('style');st.id='rbcd-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbcd-overlay'))return root.document.getElementById('rbcd-overlay');const o=root.document.createElement('div');o.id='rbcd-overlay';o.innerHTML='<div class="rbcd-panel"><div class="rbcd-title">COMMENTARY DIRECTOR</div><div id="rbcd-body"></div><button class="rbcd-btn" id="rbcd-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbcd-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbcd-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbcd-row"><b>'+s.layer.toUpperCase()+'</b>: '+s.text.substring(0,60)+'</div>').join(''):'<div class="rbcd-row">No commentary entries yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbcd-overlay').classList.add('rbcd-open');}
 function close(){const o=root.document.getElementById('rbcd-overlay');if(o)o.classList.remove('rbcd-open');}
 function toggle(){const o=root.document.getElementById('rbcd-overlay');if(o&&o.classList.contains('rbcd-open'))close();else show();}
 root.RBUCommentaryDirector={layers:()=>LAYERS.slice(),validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);