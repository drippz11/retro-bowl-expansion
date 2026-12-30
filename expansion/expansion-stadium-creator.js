/* Stadium and Field Creator. Interactive pixel-art stadium editor.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUStadiumCreator)return;
 const KEY='rb_expansion_stadium_creator_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_sc2_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const SURFACES=['grass','artificial-turf'];
 const CONFIGS=['open-air','dome'];
 function validate(st){if(!st||typeof st!=='object'||Array.isArray(st))return null;const id=String(st.id||'').trim();const name=String(st.name||'').trim();if(!id||!name)return null;const out={id,name,createdAt:Number(st.createdAt)||Date.now()};if(st.capacity!=null)out.capacity=Number(st.capacity);if(st.surface!=null&&SURFACES.includes(st.surface))out.surface=st.surface;if(st.config!=null&&CONFIGS.includes(st.config))out.config=st.config;if(st.endzone!=null)out.endzone=String(st.endzone);if(st.midfield!=null)out.midfield=String(st.midfield);return out;}
 function list(){return load().map(clone);}
 function add(st){const v=validate(st);if(!v)return {ok:false,error:'invalid-stadium'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,stadium:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbsc2-overlay{position:fixed;inset:0;z-index:99986;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbsc2-overlay.rbsc2-open{display:flex}rbsc2-panel{background:#1a2e2e;border:3px solid #00cccc;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbsc2-title{color:#00cccc;font-size:14px;margin-bottom:10px;text-align:center}rbsc2-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbsc2-btn{background:#00cccc;color:#000;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbsc2-css'))return;const st=root.document.createElement('style');st.id='rbsc2-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbsc2-overlay'))return root.document.getElementById('rbsc2-overlay');const o=root.document.createElement('div');o.id='rbsc2-overlay';o.innerHTML='<div class="rbsc2-panel"><div class="rbsc2-title">STADIUM CREATOR</div><div id="rbsc2-body"></div><button class="rbsc2-btn" id="rbsc2-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbsc2-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbsc2-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbsc2-row"><b>'+s.name+'</b> cap:'+ (s.capacity||'')+' '+(s.surface||'')+'</div>').join(''):'<div class="rbsc2-row">No stadiums yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbsc2-overlay').classList.add('rbsc2-open');}
 function close(){const o=root.document.getElementById('rbsc2-overlay');if(o)o.classList.remove('rbsc2-open');}
 function toggle(){const o=root.document.getElementById('rbsc2-overlay');if(o&&o.classList.contains('rbsc2-open'))close();else show();}
 root.RBUStadiumCreator={surfaces:()=>SURFACES.slice(),configs:()=>CONFIGS.slice(),validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);