/* Intelligent Penalties: contextual risk model for the live officiating engine.
   This module owns ratings-based foul risk only. The live penalty engine in
   expansion-penalty-system.js is the single owner of flags, accept/decline,
   enforcement and native reformation, so a snap can never receive two
   independent penalty rolls from two different hooks. */
(function(root){
 'use strict';
 if(root.RBUIntelligentPenalties)return;
 const KEY='rb_expansion_intelligent_penalties_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_ip_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}

 // Penalty risk factors used by the shared penalty engine.
 const FACTORS={
  'offensive-holding':{base:2.71,attrs:['blocking','strength'],opponentAttrs:['passRush','strength'],fatigue:true,crowd:false,coaching:true},
  'offensive-pass-interference':{base:1.4,attrs:['routeRunning','technique'],opponentAttrs:['coverage'],fatigue:true,crowd:false,coaching:true},
  'illegal-block-in-back':{base:1.2,attrs:['blocking','technique'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'false-start':{base:1.5,attrs:['awareness','discipline'],opponentAttrs:[],fatigue:true,crowd:true,coaching:true},
  'illegal-motion':{base:1.1,attrs:['awareness','discipline'],opponentAttrs:[],fatigue:true,crowd:true,coaching:true},
  'illegal-shift':{base:1.0,attrs:['awareness','discipline'],opponentAttrs:[],fatigue:true,crowd:true,coaching:true},
  'too-many-players':{base:0.7,attrs:['awareness','discipline'],opponentAttrs:[],fatigue:true,crowd:true,coaching:true},
  'defensive-holding':{base:2.0,attrs:['coverage','technique'],opponentAttrs:['routeRunning'],fatigue:true,crowd:false,coaching:true},
  'defensive-pass-interference':{base:2.5,attrs:['coverage','technique'],opponentAttrs:['routeRunning','speed'],fatigue:true,crowd:false,coaching:true},
  'illegal-contact':{base:1.3,attrs:['coverage','discipline'],opponentAttrs:['routeRunning'],fatigue:true,crowd:false,coaching:true},
  'illegal-hands-to-face':{base:0.9,attrs:['technique','discipline'],opponentAttrs:['blocking'],fatigue:true,crowd:false,coaching:true},
  'illegal-use-of-hands':{base:1.3,attrs:['blocking','technique'],opponentAttrs:['passRush'],fatigue:true,crowd:false,coaching:true},
  'offside':{base:1.8,attrs:['awareness','discipline'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'roughing-the-passer':{base:0.8,attrs:['discipline','aggression'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'roughing-the-kicker':{base:0.45,attrs:['discipline','aggression'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'running-into-kicker':{base:0.9,attrs:['awareness','discipline'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'fair-catch-interference':{base:0.6,attrs:['discipline','technique'],opponentAttrs:[],fatigue:true,crowd:true,coaching:true},
  'kickoff-out-of-bounds':{base:0.7,attrs:['kickAccuracy','discipline'],opponentAttrs:[],fatigue:false,crowd:false,coaching:true},
  'illegal-block':{base:1.0,attrs:['blocking','discipline'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'holding-st':{base:1.3,attrs:['blocking','technique'],opponentAttrs:['speed'],fatigue:true,crowd:false,coaching:true},
  'illegal-touching-st':{base:0.7,attrs:['awareness','discipline'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'kickoff-formation':{base:0.8,attrs:['awareness','discipline'],opponentAttrs:[],fatigue:false,crowd:false,coaching:true},
  'face-mask':{base:0.6,attrs:['tackling','technique'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'horse-collar':{base:0.5,attrs:['tackling','technique'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'targeting':{base:0.3,attrs:['discipline','technique'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'unnecessary-roughness':{base:0.8,attrs:['discipline','composure'],opponentAttrs:[],fatigue:true,crowd:true,coaching:true},
  'unsportsmanlike-conduct':{base:0.4,attrs:['discipline','composure'],opponentAttrs:[],fatigue:false,crowd:true,coaching:true},
  'illegal-forward-pass':{base:0.5,attrs:['awareness','discipline'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'ineligible-receiver-downfield':{base:0.8,attrs:['awareness','discipline'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'illegal-touching':{base:0.6,attrs:['awareness','discipline'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true},
  'delay-of-game':{base:1.0,attrs:['awareness'],opponentAttrs:[],fatigue:false,crowd:true,coaching:true},
  'intentional-grounding':{base:0.5,attrs:['awareness'],opponentAttrs:[],fatigue:true,crowd:false,coaching:true}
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

 // Pure conversion helper retained for callers that build their own play
 // editor previews. Gameplay enforcement lives in the penalty engine.
 const CHOICES=[
  {type:'false-start',side:'offense',yards:5},
  {type:'offensive-holding',side:'offense',yards:10},
  {type:'offensive-pass-interference',side:'offense',yards:10},
  {type:'illegal-block-in-back',side:'offense',yards:10},
  {type:'illegal-formation',side:'offense',yards:5},
  {type:'illegal-motion',side:'offense',yards:5},
  {type:'illegal-shift',side:'offense',yards:5},
  {type:'illegal-use-of-hands',side:'offense',yards:10},
  {type:'ineligible-receiver-downfield',side:'offense',yards:5},
  {type:'illegal-touching',side:'offense',yards:5,lossOfDown:true},
  {type:'illegal-forward-pass',side:'offense',yards:5,lossOfDown:true},
  {type:'holding-st',side:'offense',yards:10},
  {type:'illegal-block',side:'offense',yards:10},
  {type:'kickoff-out-of-bounds',side:'offense',yards:5},
  {type:'kickoff-formation',side:'offense',yards:5},
  {type:'delay-of-game',side:'offense',yards:5},
  {type:'offside',side:'defense',yards:5},
  {type:'encroachment',side:'defense',yards:5},
  {type:'neutral-zone-infractions',side:'defense',yards:5},
  {type:'too-many-players',side:'defense',yards:5,autoFirst:true},
  {type:'defensive-holding',side:'defense',yards:5,autoFirst:true},
  {type:'defensive-pass-interference',side:'defense',yards:15,autoFirst:true},
  {type:'illegal-contact',side:'defense',yards:5,autoFirst:true},
  {type:'illegal-hands-to-face',side:'defense',yards:5,autoFirst:true},
  {type:'roughing-the-passer',side:'defense',yards:15,autoFirst:true},
  {type:'roughing-the-kicker',side:'defense',yards:15,autoFirst:true},
  {type:'running-into-kicker',side:'defense',yards:5,autoFirst:true},
  {type:'fair-catch-interference',side:'defense',yards:15,autoFirst:true},
  {type:'face-mask',side:'defense',yards:15,autoFirst:true},
  {type:'horse-collar',side:'defense',yards:15,autoFirst:true},
  {type:'targeting',side:'defense',yards:15,autoFirst:true},
  {type:'unnecessary-roughness',side:'defense',yards:15,autoFirst:true},
  {type:'unsportsmanlike-conduct',side:'defense',yards:15,autoFirst:true}
 ];
 function clamp(v,lo,hi){return Math.max(lo,Math.min(hi,v));}
 function enforcePenalty(cont,type){
  if(!cont)return null;
  const p=CHOICES.find(c=>c.type===type);if(!p)return null;
  const oldScrim=Number(cont.gmlscrimmage)||0;
  const oldYards=Math.max(1,Number(cont.gmlyards)||10);
  let scrim=oldScrim,yards=oldYards,autoFirst=false;
  if(p.side==='offense'){
   const maxBack=Math.max(0,(oldScrim+49)/2);
   const pen=Math.min(p.yards,maxBack);
   scrim=clamp(oldScrim-pen,-49,49);
   yards=Math.min(99,oldYards+pen);
   if(p.lossOfDown&&Number(cont.gmldown)>0)cont.gmldown=Math.min(4,Number(cont.gmldown)+1);
  }else{
   const pen=Math.min(p.yards,Math.max(0,49-oldScrim));
   scrim=clamp(oldScrim+pen,-49,49);
   if(p.autoFirst){yards=Math.min(10,Math.max(1,50-scrim));autoFirst=true;cont.gmldown=1;}
   else yards=Math.max(1,oldYards-pen);
  }
  cont.gmlscrimmage=scrim;cont.gmlyards=yards;
  const dir=Number(cont.gmldrivedir)===-1?-1:1;
  cont.gmlx_scrim=1300+scrim*20*dir;
  cont.gmlx_yards=cont.gmlx_scrim+yards*20*dir;
  return {type:p.type,side:p.side,yards:Math.abs(oldScrim-scrim),autoFirst,lossOfDown:!!p.lossOfDown,from:{scrimmage:oldScrim,yards:oldYards},to:{scrimmage:scrim,yards}};
 }

 function show(){return root.RBUPenaltySystem?.show?.()??false;}
 function close(){return root.RBUPenaltySystem?.close?.()??false;}
 function toggle(){return root.RBUPenaltySystem?.toggle?.()??false;}
 function refresh(){return root.RBUPenaltySystem?.refresh?.()??false;}
 root.RBUIntelligentPenalties={factors:()=>clone(FACTORS),calculateRisk,enforcePenalty,validate,get,set,clear,show,close,toggle,refresh,status:()=>'risk-model-only'};
})(window);
