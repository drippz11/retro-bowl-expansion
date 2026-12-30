/* Accessibility. Remappable controls, reduced motion, colorblind support.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUAccessibility)return;
 const KEY='rb_expansion_accessibility_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_a11y_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const FEATURES=['remappable-controls','keyboard-support','touch-controls','controller-support','text-size','reduced-motion','colorblind-indicators','commentary-subtitles','audio-volumes','gameplay-speed'];
 function validate(a){if(!a||typeof a!=='object'||Array.isArray(a))return null;const out={};for(const k of FEATURES){if(a[k]!=null)out[k]=a[k];}return Object.keys(out).length?out:null;}
 function get(){return load()||{};}
 function set(a){const v=validate(a);if(!v)return {ok:false,error:'invalid-settings'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 const CSS='rba11y-overlay{position:fixed;inset:0;z-index:99961;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rba11y-overlay.rba11y-open{display:flex}rba11y-panel{background:#1a1a2e;border:3px solid #00aaff;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rba11y-title{color:#00aaff;font-size:14px;margin-bottom:10px;text-align:center}rba11y-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rba11y-btn{background:#00aaff;color:#fff;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rba11y-css'))return;const st=root.document.createElement('style');st.id='rba11y-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rba11y-overlay'))return root.document.getElementById('rba11y-overlay');const o=root.document.createElement('div');o.id='rba11y-overlay';o.innerHTML='<div class="rba11y-panel"><div class="rba11y-title">ACCESSIBILITY</div><div id="rba11y-body"></div><button class="rba11y-btn" id="rba11y-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rba11y-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rba11y-body');const s=get();body.innerHTML=FEATURES.map(k=>'<div class="rba11y-row">'+k+': '+(s[k]!=null?s[k]:'default')+'</div>').join('');}
 function show(){buildUI();refresh();root.document.getElementById('rba11y-overlay').classList.add('rba11y-open');}
 function close(){const o=root.document.getElementById('rba11y-overlay');if(o)o.classList.remove('rba11y-open');}
 function toggle(){const o=root.document.getElementById('rba11y-overlay');if(o&&o.classList.contains('rba11y-open'))close();else show();}
 root.RBUAccessibility={features:()=>FEATURES.slice(),validate,get,set,clear,show,close,toggle,refresh};
})(window);