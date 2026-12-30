/* Settings & Options Overhaul. Clean accessible pixel-art settings menus.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUSettingsOptions)return;
 const KEY='rb_expansion_settings_options_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_so_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const CATEGORIES=['gameplay','controls','difficulty','simulation','league-rules','historical-rules','presentation','broadcasts','commentary','audio','accessibility','appearance','save-management'];
 function validate(s){if(!s||typeof s!=='object'||Array.isArray(s))return null;const out={};for(const k of CATEGORIES){if(s[k]!=null)out[k]=s[k];}return Object.keys(out).length?out:null;}
 function get(){return load()||{};}
 function set(s){const v=validate(s);if(!v)return {ok:false,error:'invalid-settings'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 const CSS='rbso-overlay{position:fixed;inset:0;z-index:99951;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbso-overlay.rbso-open{display:flex}rbso-panel{background:#1a1a2e;border:3px solid #0088ff;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbso-title{color:#0088ff;font-size:14px;margin-bottom:10px;text-align:center}rbso-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbso-btn{background:#0088ff;color:#fff;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbso-css'))return;const st=root.document.createElement('style');st.id='rbso-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbso-overlay'))return root.document.getElementById('rbso-overlay');const o=root.document.createElement('div');o.id='rbso-overlay';o.innerHTML='<div class="rbso-panel"><div class="rbso-title">SETTINGS & OPTIONS</div><div id="rbso-body"></div><button class="rbso-btn" id="rbso-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbso-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbso-body');const s=get();body.innerHTML=CATEGORIES.map(k=>'<div class="rbso-row">'+k+': '+(s[k]!=null?s[k]:'default')+'</div>').join('');}
 function show(){buildUI();refresh();root.document.getElementById('rbso-overlay').classList.add('rbso-open');}
 function close(){const o=root.document.getElementById('rbso-overlay');if(o)o.classList.remove('rbso-open');}
 function toggle(){const o=root.document.getElementById('rbso-overlay');if(o&&o.classList.contains('rbso-open'))close();else show();}
 root.RBUSettingsOptions={categories:()=>CATEGORIES.slice(),validate,get,set,clear,show,close,toggle,refresh};
})(window);