/* Gameplay Sliders. Adjustable gameplay settings with presets.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUGameplaySliders)return;
 const KEY='rb_expansion_gameplay_sliders_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_gs_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const SLIDERS=['qb-accuracy','pass-blocking','run-blocking','receiver-catching','defensive-coverage','interceptions','tackling','fumbles','injuries','fatigue','penalties','game-speed','cpu-intelligence','player-progression'];
 const PRESETS=['arcade','balanced','simulation','hardcore'];
 const DEFAULTS={arcade:80,balanced:50,simulation:40,hardcore:30};
 function validate(s){if(!s||typeof s!=='object'||Array.isArray(s))return null;const out={};for(const k of SLIDERS){if(s[k]!=null)out[k]=Math.max(0,Math.min(100,Number(s[k])));}return Object.keys(out).length?out:null;}
 function getPreset(name){if(!PRESETS.includes(name))return null;const out={};for(const k of SLIDERS)out[k]=DEFAULTS[name]||50;return out;}
 function get(){return load()||getPreset('balanced');}
 function set(s){const v=validate(s);if(!v)return {ok:false,error:'invalid-sliders'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,sliders:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 const CSS='rbgs-overlay{position:fixed;inset:0;z-index:99968;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbgs-overlay.rbgs-open{display:flex}rbgs-panel{background:#1a1a2e;border:3px solid #00aaff;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbgs-title{color:#00aaff;font-size:14px;margin-bottom:10px;text-align:center}rbgs-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbgs-btn{background:#00aaff;color:#fff;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbgs-css'))return;const st=root.document.createElement('style');st.id='rbgs-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbgs-overlay'))return root.document.getElementById('rbgs-overlay');const o=root.document.createElement('div');o.id='rbgs-overlay';o.innerHTML='<div class="rbgs-panel"><div class="rbgs-title">GAMEPLAY SLIDERS</div><div id="rbgs-body"></div><button class="rbgs-btn" id="rbgs-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbgs-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbgs-body');const s=get();body.innerHTML=SLIDERS.map(k=>'<div class="rbgs-row">'+k+': '+(s[k]||50)+'</div>').join('');}
 function show(){buildUI();refresh();root.document.getElementById('rbgs-overlay').classList.add('rbgs-open');}
 function close(){const o=root.document.getElementById('rbgs-overlay');if(o)o.classList.remove('rbgs-open');}
 function toggle(){const o=root.document.getElementById('rbgs-overlay');if(o&&o.classList.contains('rbgs-open'))close();else show();}
 root.RBUGameplaySliders={sliders:()=>SLIDERS.slice(),presets:()=>PRESETS.slice(),getPreset,validate,get,set,clear,show,close,toggle,refresh};
})(window);