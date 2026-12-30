/* Intelligent Penalties. Contextual penalty probability based on ratings, matchups, fatigue, coaching, crowd noise.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUIntelligentPenalties)return;
 const KEY='rb_expansion_intelligent_penalties_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_ip_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}

 // Penalty risk factors
 const FACTORS={
  'offensive-holding':{base:2.71,attrs:['blocking','strength'],opponentAttrs:['passRush','strength'],fatigue:true,crowd:false,coaching:true},
  'false-start':{base:1.5,attrs:['awareness','discipline'],opponentAttrs:[],fatigue:true,crowd:true,coaching:true},
  'defensive-holding':{base:2.0,attrs:['coverage','technique'],opponentAttrs:['routeRunning'],fatigue:true,crowd:false,coaching:true},
  'defensive-pass-interference':{base:2.5,attrs:['coverage','technique'],opponentAttrs:['routeRunning','speed'],fatigue:true,crowd:false,coaching:true},
  'offside':{base:1.8,attrs:['awareness','discipline'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'roughing-the-passer':{base:0.8,attrs:['discipline','aggression'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'illegal-block-in-back':{base:1.2,attrs:['blocking','technique'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'face-mask':{base:0.6,attrs:['tackling','technique'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'delay-of-game':{base:1.0,attrs:['awareness'],opponentAttrs:[],fatigue:false,crowd:true,coaching:true},
  'intentional-grounding':{base:0.5,attrs:['awareness'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'targeting':{base:0.3,attrs:['discipline','technique'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'unsportsmanlike-conduct':{base:0.4,attrs:['discipline','composure'],opponentAttrs:[],fatigue:false,crowd:true,coaching:true}
 };

 function calculateRisk(penaltyType, context = {}){
  const f=FACTORS[penaltyType];
  if(!f)return 0;
  let risk=f.base;
  const attrs=context.playerAttrs||{};
  const oppAttrs=context.opponentAttrs||{};
  // Player attribute penalty (lower rating = higher risk)
  for(const a of f.attrs){
   const raw=Number(attrs[a]??50);
   const val=Number.isFinite(raw)?Math.max(0,Math.min(100,raw)):50;
   const adjusted=a==='aggression'?100-val:val;
   risk*=Math.exp((50-adjusted)/100);
  }
  // Opponent attribute (higher opponent = higher risk)
  for(const a of f.opponentAttrs){
   const raw=Number(oppAttrs[a]??50);
   const val=Number.isFinite(raw)?Math.max(0,Math.min(100,raw)):50;
   risk*=Math.exp((val-50)/150);
  }
  // Fatigue
  if(f.fatigue&&context.fatigue!=null){
   const fat=Math.max(0,Math.min(100,context.fatigue));
   risk*=1+fat/200;
  }
  // Crowd noise
  if(f.crowd&&context.crowdNoise!=null){
   const crowd=Math.max(0,Math.min(100,context.crowdNoise));
   risk*=1+crowd/300;
  }
  // Coaching discipline
  if(f.coaching&&context.coachingDiscipline!=null){
   const disc=Math.max(0,Math.min(100,context.coachingDiscipline));
   risk*=1-(disc-50)/200;
  }
  // Game situation pressure
  if(Number.isFinite(Number(context.pressure))){
   risk*=1+Math.max(0,Math.min(100,Number(context.pressure)))/200;
  }
  // Experience
  if(context.experience!=null){
   const exp=Math.max(0,Math.min(100,context.experience));
   risk*=1-(exp-50)/300;
  }
  // Bound the risk
  return Math.max(0,Math.min(25,Math.round(risk*100)/100));
 }

 function validate(c){if(!c||typeof c!=='object'||Array.isArray(c))return null;const out={};if(c.baseFrequency!=null)out.baseFrequency=Math.max(0,Math.min(100,Number(c.baseFrequency)));if(c.enabled!=null)out.enabled=!!c.enabled;return Object.keys(out).length?out:null;}

 function get(){return Object.assign({baseFrequency:50,enabled:true},validate(load())||{});}
 function set(c){const v=validate(c);if(!v)return {ok:false,error:'invalid-config'};const merged={...get(),...v};if(!save(merged))return {ok:false,error:'storage-unavailable'};return {ok:true,config:clone(merged)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}

 const CSS='.rbip-overlay{position:fixed;inset:0;z-index:99946;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}.rbip-overlay.rbip-open{display:flex}.rbip-panel{background:#1a2e1a;border:3px solid #ff6600;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}.rbip-title{color:#ff6600;font-size:14px;margin-bottom:10px;text-align:center}.rbip-row{padding:6px 0;border-bottom:1px solid #333;font-size:9px}.rbip-btn{background:#ff6600;color:#fff;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbip-css'))return;const st=root.document.createElement('style');st.id='rbip-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbip-overlay'))return root.document.getElementById('rbip-overlay');const o=root.document.createElement('div');o.id='rbip-overlay';o.innerHTML='<div class="rbip-panel"><div class="rbip-title">INTELLIGENT PENALTIES</div><div id="rbip-body"></div><button class="rbip-btn" id="rbip-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbip-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbip-body');const s=get();body.innerHTML='<div class="rbip-row">Enabled: '+(s.enabled?'YES':'NO')+'</div><div class="rbip-row">Base Frequency: '+(s.baseFrequency??50)+'</div><div class="rbip-row">Penalty Types: '+Object.keys(FACTORS).length+'</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbip-overlay').classList.add('rbip-open');}
 function close(){const o=root.document.getElementById('rbip-overlay');if(o)o.classList.remove('rbip-open');}
 function toggle(){const o=root.document.getElementById('rbip-overlay');if(o&&o.classList.contains('rbip-open'))close();else show();}

 root.RBUIntelligentPenalties={factors:()=>clone(FACTORS),calculateRisk,validate,get,set,clear,show,close,toggle,refresh};
})(window);