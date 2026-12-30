/* Postgame Presentation. Complete postgame experience with stats, highlights
   and interviews. Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUPostgamePresentation)return;
 const KEY='rb_expansion_postgame_presentation_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_pp_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const SEGMENTS=['player-of-game','team-stats','individual-stats','scoring-summary','turning-point','highlights','coach-interview','player-interview','records','next-opponent','championship-implications'];
 function validate(seg){if(!seg||typeof seg!=='object'||Array.isArray(seg))return null;const id=String(seg.id||'').trim();const type=String(seg.type||'').trim();const title=String(seg.title||'').trim();const body=String(seg.body||'').trim();if(!id||!title||!body)return null;if(!SEGMENTS.includes(type))return null;const out={id,type,title,body,createdAt:Number(seg.createdAt)||Date.now()};if(seg.saveId!=null)out.saveId=String(seg.saveId);return out;}
 function list(type){const all=load().map(clone);return type?all.filter(x=>x.type===type):all;}
 function add(seg){const v=validate(seg);if(!v)return {ok:false,error:'invalid-segment'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,segment:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbpp-overlay{position:fixed;inset:0;z-index:99994;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbpp-overlay.rbpp-open{display:flex}rbpp-panel{background:#1a1a2e;border:3px solid #ffaa00;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbpp-title{color:#ffaa00;font-size:14px;margin-bottom:10px;text-align:center}rbpp-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbpp-btn{background:#ffaa00;color:#000;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbpp-css'))return;const st=root.document.createElement('style');st.id='rbpp-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbpp-overlay'))return root.document.getElementById('rbpp-overlay');const o=root.document.createElement('div');o.id='rbpp-overlay';o.innerHTML='<div class="rbpp-panel"><div class="rbpp-title">POSTGAME PRESENTATION</div><div id="rbpp-body"></div><button class="rbpp-btn" id="rbpp-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbpp-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbpp-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbpp-row"><b>'+s.title+'</b><br>'+s.body+'</div>').join(''):'<div class="rbpp-row">No postgame content.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbpp-overlay').classList.add('rbpp-open');}
 function close(){const o=root.document.getElementById('rbpp-overlay');if(o)o.classList.remove('rbpp-open');}
 function toggle(){const o=root.document.getElementById('rbpp-overlay');if(o&&o.classList.contains('rbpp-open'))close();else show();}
 root.RBUPostgamePresentation={segments:()=>SEGMENTS.slice(),validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);