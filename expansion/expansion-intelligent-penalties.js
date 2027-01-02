/* Intelligent Penalties: ratings and situation risk model for the live
   officiating engine. This module never mutates the game or installs a native
   hook. expansion-penalty-system.js is the single owner of flags, decisions,
   enforcement and reformation. */
(function(root){
 'use strict';
 if(root.RBUIntelligentPenalties)return;
 const KEY='rb_expansion_intelligent_penalties_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_ip_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}

 // Base risk values track 2024-2025 accepted penalties per game, not an
 // arbitrary 1-3 scale. NFL 2025 (Pro-Football-Reference): 12.7 accepted
 // penalties/game, led by false start 2.42, offensive holding 2.27, DPI 1.03,
 // defensive holding .86, delay of game .65 and defensive offside .52.
 // NCAA FBS 2024 (RefMetrics, 1,478 games): 11.91 accepted penalties/game;
 // top shares were offensive holding 17.4%, false start 16.2%, DPI 8.5% and
 // defensive offside 7.7%. Values stay relative after attribute modifiers.
 const FACTORS={
  'offensive-holding':{base:2.3,attrs:['blocking','strength'],opponentAttrs:['passRush','strength'],fatigue:true,crowd:false,coaching:true},
  'offensive-pass-interference':{base:0.26,attrs:['routeRunning','technique'],opponentAttrs:['coverage'],fatigue:true,crowd:false,coaching:true},
  'illegal-block-in-back':{base:0.10,attrs:['blocking','technique'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'false-start':{base:2.4,attrs:['awareness','discipline'],opponentAttrs:[],fatigue:true,crowd:true,coaching:true},
  'illegal-motion':{base:0.06,attrs:['awareness','discipline'],opponentAttrs:[],fatigue:true,crowd:true,coaching:true},
  'illegal-shift':{base:0.18,attrs:['awareness','discipline'],opponentAttrs:[],fatigue:true,crowd:true,coaching:true},
  'illegal-formation':{base:0.40,attrs:['awareness','discipline'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'encroachment':{base:0.13,attrs:['awareness','discipline'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'neutral-zone-infractions':{base:0.28,attrs:['awareness','discipline'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'too-many-players':{base:0.11,attrs:['awareness','discipline'],opponentAttrs:[],fatigue:true,crowd:true,coaching:true},
  'defensive-holding':{base:0.85,attrs:['coverage','technique'],opponentAttrs:['routeRunning'],fatigue:true,crowd:false,coaching:true},
  'defensive-pass-interference':{base:1.03,attrs:['coverage','technique'],opponentAttrs:['routeRunning','speed'],fatigue:true,crowd:false,coaching:true},
  'illegal-contact':{base:0.35,attrs:['coverage','discipline'],opponentAttrs:['routeRunning'],fatigue:true,crowd:false,coaching:true},
  'illegal-hands-to-face':{base:0.08,attrs:['technique','discipline'],opponentAttrs:['blocking'],fatigue:true,crowd:false,coaching:true},
  'illegal-use-of-hands':{base:0.18,attrs:['blocking','technique'],opponentAttrs:['passRush'],fatigue:true,crowd:false,coaching:true},
  'offside':{base:0.52,attrs:['awareness','discipline'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'roughing-the-passer':{base:0.33,attrs:['discipline','aggression'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'roughing-the-kicker':{base:0.04,attrs:['discipline','aggression'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'running-into-kicker':{base:0.02,attrs:['awareness','discipline'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'fair-catch-interference':{base:0.04,attrs:['discipline','technique'],opponentAttrs:[],fatigue:true,crowd:true,coaching:true},
  'kickoff-out-of-bounds':{base:0.14,attrs:['kickAccuracy','discipline'],opponentAttrs:[],fatigue:false,crowd:false,coaching:true},
  'illegal-block':{base:0.08,attrs:['blocking','discipline'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'holding-st':{base:0.10,attrs:['blocking','technique'],opponentAttrs:['speed'],fatigue:true,crowd:false,coaching:true},
  'illegal-touching-st':{base:0.03,attrs:['awareness','discipline'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'kickoff-formation':{base:0.02,attrs:['awareness','discipline'],opponentAttrs:[],fatigue:false,crowd:false,coaching:true},
  'face-mask':{base:0.27,attrs:['tackling','technique'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'horse-collar':{base:0.06,attrs:['tackling','technique'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'targeting':{base:0.14,attrs:['discipline','technique'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'unnecessary-roughness':{base:0.60,attrs:['discipline','composure'],opponentAttrs:[],fatigue:true,crowd:true,coaching:true},
  'unsportsmanlike-conduct':{base:0.15,attrs:['discipline','composure'],opponentAttrs:[],fatigue:false,crowd:true,coaching:true},
  'illegal-forward-pass':{base:0.04,attrs:['awareness','discipline'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'ineligible-receiver-downfield':{base:0.17,attrs:['awareness','discipline'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'illegal-touching':{base:0.03,attrs:['awareness','discipline'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'tripping':{base:0.04,attrs:['technique','discipline'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'chop-block':{base:0.02,attrs:['blocking','technique'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'blindside-block':{base:0.08,attrs:['discipline','technique'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'leaping':{base:0.02,attrs:['discipline','awareness'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'delay-of-game':{base:0.65,attrs:['awareness'],opponentAttrs:[],fatigue:false,crowd:true,coaching:true},
  'intentional-grounding':{base:0.21,attrs:['awareness'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true}
 };

 function calculateRisk(penaltyType, context = {}){
  const f=FACTORS[penaltyType];
  if(!f)return 0;
  let risk=f.base;
  const attrs=context.playerAttrs||{};
  const oppAttrs=context.opponentAttrs||{};
  for(const a of f.attrs){
   const raw=Number(attrs[a]??50);
   const val=Number.isFinite(raw)?Math.max(0,Math.min(100,raw)):50;
   const adjusted=a==='aggression'?100-val:val;
   risk*=Math.exp((50-adjusted)/100);
  }
  for(const a of f.opponentAttrs){
   const raw=Number(oppAttrs[a]??50);
   const val=Number.isFinite(raw)?Math.max(0,Math.min(100,raw)):50;
   risk*=Math.exp((val-50)/150);
  }
  if(f.fatigue&&context.fatigue!=null){
   const fat=Math.max(0,Math.min(100,context.fatigue));
   risk*=1+fat/200;
  }
  if(f.crowd&&context.crowdNoise!=null){
   const crowd=Math.max(0,Math.min(100,context.crowdNoise));
   risk*=1+crowd/300;
  }
  if(f.coaching&&context.coachingDiscipline!=null){
   const disc=Math.max(0,Math.min(100,context.coachingDiscipline));
   risk*=1-(disc-50)/200;
  }
  if(Number.isFinite(Number(context.pressure))){
   risk*=1+Math.max(0,Math.min(100,Number(context.pressure)))/200;
  }
  if(context.experience!=null){
   const exp=Math.max(0,Math.min(100,context.experience));
   risk*=1-(exp-50)/300;
  }
  return Math.max(0,Math.min(25,Math.round(risk*100)/100));
 }

 function validate(c){if(!c||typeof c!=='object'||Array.isArray(c))return null;const out={};if(c.baseFrequency!=null)out.baseFrequency=Math.max(0,Math.min(100,Number(c.baseFrequency)));if(c.enabled!=null)out.enabled=!!c.enabled;return Object.keys(out).length?out:null;}
 function get(){return Object.assign({baseFrequency:50,enabled:true},validate(load())||{});}
 function set(c){const v=validate(c);if(!v)return {ok:false,error:'invalid-config'};const merged={...get(),...v};if(!save(merged))return {ok:false,error:'storage-unavailable'};return {ok:true,config:clone(merged)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}

 root.RBUIntelligentPenalties={factors:()=>clone(FACTORS),calculateRisk,validate,get,set,clear,status:()=>'risk-model-only'};
})(window);
