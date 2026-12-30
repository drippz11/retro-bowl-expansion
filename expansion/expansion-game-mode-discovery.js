/* Game Mode Discovery. First-time player experience and feature discovery.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUGameModeDiscovery)return;
 const KEY='rb_expansion_game_mode_discovery_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_gmd_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const MODES=['exhibition','coach-mode','career-mode','football-eras','historic-moments','practice','creation-center','options'];
 function validate(d){if(!d||typeof d!=='object'||Array.isArray(d))return null;const out={};for(const k of MODES){if(d[k]!=null)out[k]=!!d[k];}return Object.keys(out).length?out:null;}
 function get(){return load()||{};}
 function set(d){const v=validate(d);if(!v)return {ok:false,error:'invalid-discovery'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,discovery:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 const CSS='rbgmd-overlay{position:fixed;inset:0;z-index:99950;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbgmd-overlay.rbgmd-open{display:flex}rbgmd-panel{background:#1a2e1a;border:3px solid #00ff00;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbgmd-title{color:#00ff00;font-size:14px;margin-bottom:10px;text-align:center}rbgmd-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbgmd-btn{background:#00ff00;color:#000;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbgmd-css'))return;const st=root.document.createElement('style');st.id='rbgmd-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbgmd-overlay'))return root.document.getElementById('rbgmd-overlay');const o=root.document.createElement('div');o.id='rbgmd-overlay';o.innerHTML='<div class="rbgmd-panel"><div class="rbgmd-title">GAME MODE DISCOVERY</div><div id="rbgmd-body"></div><button class="rbgmd-btn" id="rbgmd-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbgmd-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbgmd-body');const d=get();body.innerHTML=MODES.map(k=>'<div class="rbgmd-row">'+k+': '+(d[k]?'discovered':'not discovered')+'</div>').join('');}
 function show(){buildUI();refresh();root.document.getElementById('rbgmd-overlay').classList.add('rbgmd-open');}
 function close(){const o=root.document.getElementById('rbgmd-overlay');if(o)o.classList.remove('rbgmd-open');}
 function toggle(){const o=root.document.getElementById('rbgmd-overlay');if(o&&o.classList.contains('rbgmd-open'))close();else show();}
 root.RBUGameModeDiscovery={modes:()=>MODES.slice(),validate,get,set,clear,show,close,toggle,refresh};
})(window);