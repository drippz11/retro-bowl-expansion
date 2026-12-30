/* Expansion Football Network. ESPN NFL 2K5-inspired pixel-art football studio.
   Generates stories from actual save events. Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUFootballNetwork)return;
 const KEY='rb_expansion_football_network_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_fn_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const SEGMENTS=['studio','recap','highlights','preview','predictions','power-rankings','interviews','breaking-news','playoff-predictions','championship'];
 const STORY_TYPES=['breakout','upset','coaching-change','commitment','flip','transfer','trade','injury','record','retirement','milestone','rivalry'];
 function validate(seg){if(!seg||typeof seg!=='object'||Array.isArray(seg))return null;const id=String(seg.id||'').trim();const type=String(seg.type||'').trim();const title=String(seg.title||'').trim();const body=String(seg.body||'').trim();if(!id||!title||!body)return null;if(!SEGMENTS.includes(type))return null;const out={id,type,title,body,createdAt:Number(seg.createdAt)||Date.now(),pinned:!!seg.pinned};if(seg.saveId!=null)out.saveId=String(seg.saveId);if(Array.isArray(seg.relatedIds))out.relatedIds=seg.relatedIds.map(String);return out;}
 function list(type){const all=load().map(clone);return type?all.filter(x=>x.type===type):all;}
 function add(seg){const v=validate(seg);if(!v)return {ok:false,error:'invalid-segment'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,segment:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbfn-overlay{position:fixed;inset:0;z-index:99998;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbfn-overlay.rbfn-open{display:flex}rbfn-panel{background:#1a1a2e;border:3px solid #00ff88;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbfn-title{color:#00ff88;font-size:14px;margin-bottom:10px;text-align:center}rbfn-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbfn-btn{background:#00ff88;color:#000;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbfn-css'))return;const st=root.document.createElement('style');st.id='rbfn-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbfn-overlay'))return root.document.getElementById('rbfn-overlay');const o=root.document.createElement('div');o.id='rbfn-overlay';o.innerHTML='<div class="rbfn-panel"><div class="rbfn-title">EXPANSION FOOTBALL NETWORK</div><div id="rbfn-body"></div><button class="rbfn-btn" id="rbfn-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbfn-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbfn-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbfn-row"><b>'+s.title+'</b><br>'+s.body+'</div>').join(''):'<div class="rbfn-row">No stories yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbfn-overlay').classList.add('rbfn-open');}
 function close(){const o=root.document.getElementById('rbfn-overlay');if(o)o.classList.remove('rbfn-open');}
 function toggle(){const o=root.document.getElementById('rbfn-overlay');if(o&&o.classList.contains('rbfn-open'))close();else show();}
 root.RBUFootballNetwork={segments:()=>SEGMENTS.slice(),storyTypes:()=>STORY_TYPES.slice(),validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);