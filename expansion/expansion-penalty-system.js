/* Penalty System. Centralized penalty catalog, settings UI and live
   officiating engine. The live engine owns every flag, decision, enforcement,
   score/stat protection step and native reformation. */
(function(root){
 'use strict';
 if(root.RBUPenaltySystem)return;
 const KEY='rb_expansion_penalty_system_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_ps_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}

 const PRE_SNAP=['false-start','offside','neutral-zone-infractions','encroachment','delay-of-game','illegal-formation','illegal-motion','illegal-shift','too-many-players'];
 const OFFENSIVE=['offensive-holding','offensive-pass-interference','illegal-block-in-back','illegal-hands-to-face','tripping','chop-block','blindside-block','intentional-grounding','ineligible-receiver-downfield','illegal-forward-pass','illegal-use-of-hands','illegal-touching'];
 const DEFENSIVE=['defensive-holding','defensive-pass-interference','illegal-contact','roughing-the-passer','roughing-the-kicker','running-into-kicker','leaping','face-mask','horse-collar','unnecessary-roughness','targeting'];
 const SPECIAL_TEAMS=['kickoff-out-of-bounds','fair-catch-interference','illegal-block','holding-st','illegal-touching-st','kickoff-formation'];
 const OTHER=['unsportsmanlike-conduct'];
 // Illegal hands to the face is a defensive foul in the live engine. Keep it
 // in one category only so the catalog never lists a rule twice.
 const OFF=OFFENSIVE.filter(id=>id!=='illegal-hands-to-face');
 const DEF=DEFENSIVE.concat(['illegal-hands-to-face']);
 const ALL_PENALTIES=[].concat(PRE_SNAP,OFF,DEF,SPECIAL_TEAMS,OTHER);

 const LEAGUES=['nfl','ncaa','highschool','cfl','ufl'];
 const ENFORCEMENT=['previous-spot','end-of-run','spot-foul','half-distance','automatic-first-down','loss-of-down','replay-down'];
 const LEAGUE_LABELS={nfl:'NFL',ncaa:'NCAA college',highschool:'High school (NFHS)',ufl:'UFL',cfl:'CFL (field adapter pending)'};

 function validate(p){
  if(!p||typeof p!=='object'||Array.isArray(p))return null;const out={};
  if(p.enabled!=null)out.enabled=!!p.enabled;if(p.playClock!=null)out.playClock=!!p.playClock;
  if(p.grounding!=null)out.grounding=!!p.grounding;if(p.refereeCloseup!=null)out.refereeCloseup=!!p.refereeCloseup;
  if(p.realisticRules!=null)out.realisticRules=!!p.realisticRules;
  if([20,25,40].includes(p.clockSeconds))out.clockSeconds=p.clockSeconds;
  if(p.version!=null&&Number.isFinite(Number(p.version)))out.version=Math.max(1,Math.min(2,Math.round(Number(p.version))));
  if(p.frequency!=null&&Number.isFinite(Number(p.frequency)))out.frequency=Math.max(0,Math.min(100,Number(p.frequency)));
  if(p.league!=null&&LEAGUES.includes(p.league))out.league=p.league;
  if(p.eraYear==='auto'||p.eraYear===null)out.eraYear=null;
  else if(p.eraYear!=null&&Number.isFinite(Number(p.eraYear))){const y=Math.round(Number(p.eraYear));if(y>=2002&&y<=2026)out.eraYear=y;}
  if(p.preset!=null)out.preset=String(p.preset);
  if(p.sliders!=null&&typeof p.sliders==='object'&&!Array.isArray(p.sliders)){const sl={};for(const k of ALL_PENALTIES){if(p.sliders[k]!=null&&Number.isFinite(Number(p.sliders[k])))sl[k]=Math.max(0,Math.min(100,Number(p.sliders[k])));}out.sliders=sl;}
  return Object.keys(out).length?out:null;
 }
 // All penalty types are on by default. Turning realisticRules off keeps the
 // legacy delay-of-game-only mode. Config version 2 migrates old saved
 // defaults so existing players get live fouls and the shorter play clock.
 const CONFIG_VERSION=2;
 const DEFAULTS={enabled:true,frequency:15,league:'nfl',eraYear:null,preset:'balanced',playClock:true,clockSeconds:25,grounding:true,refereeCloseup:true,realisticRules:true,version:CONFIG_VERSION};
 function realisticOn(cfg){return cfg&&cfg.realisticRules!==false;}
 function get(){
  const raw=load(),clean=validate(raw)||{};
  if(raw&&Number(raw.version||1)<CONFIG_VERSION){
   if(clean.realisticRules===false)clean.realisticRules=true;
   if(clean.clockSeconds===40)clean.clockSeconds=25;
   if(clean.frequency===50)clean.frequency=15;
  }
  return Object.assign({},DEFAULTS,{sliders:{}},clean,{version:CONFIG_VERSION});
 }
 function set(p){const v=validate(p);if(!v)return {ok:false,error:'invalid-penalties'};const merged={...get(),...v,version:CONFIG_VERSION};if(v.sliders)merged.sliders={...get().sliders,...v.sliders};if(!save(merged))return {ok:false,error:'storage-unavailable'};return {ok:true,penalties:clone(merged)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}

 function penaltyInfo(id){
  const info={id,category:ALL_PENALTIES.includes(id)?(PRE_SNAP.includes(id)?'pre-snap':OFF.includes(id)?'offensive':DEF.includes(id)?'defensive':SPECIAL_TEAMS.includes(id)?'special-teams':'other'):null};
  return info;
 }
 function listByCategory(cat){if(cat==='pre-snap')return PRE_SNAP.slice();if(cat==='offensive')return OFF.slice();if(cat==='defensive')return DEF.slice();if(cat==='special-teams')return SPECIAL_TEAMS.slice();if(cat==='other')return OTHER.slice();return ALL_PENALTIES.slice();}

 const CSS='dialog.rbps-overlay{position:fixed;inset:0;width:min(92vw,480px);height:auto;max-height:88vh;margin:auto;border:3px solid #f5d078;padding:0;overflow:auto;background:linear-gradient(150deg,#26334c,#132033);font:14px system-ui,sans-serif;color:#fff;box-shadow:6px 6px #090f1d}dialog.rbps-overlay::backdrop{background:rgba(0,0,0,.78)}.rbps-panel{padding:22px}.rbps-title{color:#f5d078;font:20px RBUBoot,monospace;margin:0 0 18px}.rbps-row{padding:12px 0;border-bottom:1px solid #53657a;font-size:14px;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}.rbps-row input{accent-color:#f5d078}.rbps-row select{background:#14263d;color:white;padding:8px;border:1px solid #b4c4d7}.rbps-btn{background:#f5d078;color:#102033;border:2px solid #fff0c5;padding:12px 16px;margin-top:14px;cursor:pointer;font:12px RBUBoot,monospace;min-height:42px}.rbps-note{color:#c6d2e4;font-size:13px;line-height:1.5}';
 let dialog=null, controls=null;
 function injectCSS(){const d=root.document;if(!d?.head||d.getElementById('rbps-css'))return;const st=d.createElement('style');st.id='rbps-css';st.textContent=CSS;d.head.appendChild(st);}
 function buildUI(){
  if(dialog)return dialog;
  const d=root.document;if(!d?.body)return null;injectCSS();
  const add=(parent,tag,t,cls)=>{const e=d.createElement(tag);if(t!=null)e.textContent=t;if(cls)e.className=cls;parent.appendChild(e);return e;};
  const o=dialog=d.createElement('dialog');o.id='rbps-overlay';o.className='rbps-overlay';o.setAttribute('aria-label','Penalty and play clock settings');
  const panel=add(o,'div',null,'rbps-panel');add(panel,'h1','OFFICIATING','rbps-title');
  const check=(label,key)=>{const row=add(panel,'label',label,'rbps-row'),input=add(row,'input');input.type='checkbox';input.onchange=()=>change(key,input.checked);return input;};
  const enabled=check('Penalties enabled','enabled');
  const frequencyRow=add(panel,'label','Penalty frequency (dead and live ball)','rbps-row'),frequency=add(frequencyRow,'input');frequency.type='range';frequency.min=0;frequency.max=100;frequency.step=5;
  const value=add(frequencyRow,'span','');frequency.oninput=()=>value.textContent=frequency.value;frequency.onchange=()=>change('frequency',Number(frequency.value));
  const leagueRow=add(panel,'label','League rule set','rbps-row'),league=add(leagueRow,'select');
  for(const id of LEAGUES){const opt=add(league,'option',LEAGUE_LABELS[id]||id.toUpperCase());opt.value=id;}
  league.onchange=()=>{const r=set({league:league.value});msg.textContent=r.ok?'Saved':'Could not save settings.';refresh();};
  const eraRow=add(panel,'label','Rules era (2002-2026)','rbps-row'),era=add(eraRow,'select');
  const auto=add(era,'option','Auto (current game year)');auto.value='auto';
  for(let y=2026;y>=2002;y--){const opt=add(era,'option',String(y));opt.value=String(y);}
  era.onchange=()=>{const r=set({eraYear:era.value==='auto'?null:Number(era.value)});msg.textContent=r.ok?'Saved':'Could not save settings.';refresh();};
  const realisticRow=add(panel,'label','All penalty types (off = delay of game only)','rbps-row'),realistic=add(realisticRow,'input');realistic.type='checkbox';realistic.onchange=()=>change('realisticRules',realistic.checked);
  const playClock=check('Play clock enabled','playClock');
  const clockRow=add(panel,'label','Play clock length','rbps-row'),clock=add(clockRow,'select');for(const n of [20,25,40]){const opt=add(clock,'option',n+' seconds');opt.value=String(n);}clock.onchange=()=>change('clockSeconds',Number(clock.value));
  const refereeCloseup=check('Referee signal on penalty card','refereeCloseup');
  const grounding=check('Intentional grounding (loss of down)','grounding');
  const reviewsRow=add(panel,'label','Automatic booth reviews','rbps-row'),reviews=add(reviewsRow,'input');reviews.type='checkbox';reviews.onchange=()=>{const r=root.RBUReplayReview?.set?.({boothReviews:reviews.checked});msg.textContent=r?.ok?'Saved':'Review settings unavailable.';};
  const boothRow=add(panel,'label','Booth review window','rbps-row'),boothMinutes=add(boothRow,'select');for(const n of [1,2,3,4]){const opt=add(boothMinutes,'option',n+(n===1?' minute':' minutes'));opt.value=String(n);}boothMinutes.onchange=()=>{const r=root.RBUReplayReview?.set?.({boothFinalMinutes:Number(boothMinutes.value)});msg.textContent=r?.ok?'Saved':'Review settings unavailable.';};
  const challengeRow=add(panel,'label','Coach challenges per game','rbps-row'),challenges=add(challengeRow,'select');for(const n of [0,1,2,3]){const opt=add(challenges,'option',n===0?'Off':String(n));opt.value=String(n);}challenges.onchange=()=>{const r=root.RBUReplayReview?.set?.({challengesPerGame:Number(challenges.value)});msg.textContent=r?.ok?'Saved':'Review settings unavailable.';};
  const fairRow=add(panel,'label','Fair catch on punt returns','rbps-row'),fairCatch=add(fairRow,'input');fairCatch.type='checkbox';fairCatch.onchange=()=>{const r=root.RBUFairCatch?.set?.({fairCatch:fairCatch.checked});msg.textContent=r?.ok?'Saved':'Fair catch settings unavailable.';};
  add(panel,'p','All penalty types are on by default and default risk follows real rates: 2025 NFL 12.7 accepted penalties per game and 2024 NCAA 11.91. Turn off All penalty types to call delay of game only. Before the snap, flags only fire from real alignment or movement: false start, offside, neutral zone infraction, encroachment, illegal formation and too many players. Legal motion and shifts are never called automatically. Live-ball flags need observable evidence: beaten-block holding, active coverage restriction for defensive holding or illegal contact, real pass contact for interference and roughing the passer, and a late drive into the carrier after the whistle. Clean coverage, normal blocks, normal tackles and clean kicks are never called. Rare fouls the native animation cannot show (face mask, horse-collar, targeting, tripping, chop block, blindside block, leaping and unsportsmanlike conduct) stay in the catalog and manual enforcement but do not roll at random. A referee on the field throws a flag, then the penalty card shows the call. Live flags apply to both teams: you accept or decline at the whistle when the foul is against your opponent, including CPU offense and grounding; a flag against your own team can only be challenged. Offsetting fouls replay the down automatically, and intentional grounding, illegal forward pass and illegal touching use loss of down. Accepted penalties restore pre-snap score and player statistics. League and era enforcement follows NFL, NCAA and high school rules from 2002-2026; UFL uses its current profile. CFL stays disabled until its field adapter is verified. Reviewable flags can be challenged, and booth reviews run automatically in the final minutes of a half and on scoring plays or turnovers. Delay of game is deterministic and ignores random frequency.','rbps-note');
  const msg=add(panel,'p','','rbps-note');msg.setAttribute('role','status');controls={enabled,frequency,value,league,era,realistic,playClock,clock,refereeCloseup,grounding,reviews,boothMinutes,challenges,fairCatch,msg};
  function change(k,v){const result=set({[k]:v});msg.textContent=result.ok?'Saved':'Could not save settings.';refresh();}
  const back=add(panel,'button','CLOSE','rbps-btn');back.type='button';back.onclick=close;
  o.addEventListener('cancel',e=>{e.preventDefault();close();});
  o.addEventListener('close',()=>{if(dialog===o)close();});
  for(const event of ['keydown','keyup','keypress','pointerdown','pointerup','mousedown','mouseup'])o.addEventListener(event,e=>e.stopPropagation());
  d.body.appendChild(o);return o;
 }
 function refresh(){if(!controls)return false;const s=get();controls.enabled.checked=s.enabled;controls.frequency.value=s.frequency;controls.value.textContent=s.frequency;controls.league.value=s.league;controls.era.value=s.eraYear==null?'auto':String(s.eraYear);if(controls.realistic)controls.realistic.checked=!!s.realisticRules;controls.playClock.checked=s.playClock;controls.clock.value=String(s.clockSeconds);controls.refereeCloseup.checked=s.refereeCloseup;if(controls.grounding)controls.grounding.checked=s.grounding!==false;const rr=root.RBUReplayReview?.get?.();if(rr&&controls.reviews){controls.reviews.checked=rr.boothReviews!==false;if(controls.boothMinutes)controls.boothMinutes.value=String(rr.boothFinalMinutes??2);controls.challenges.value=String(rr.challengesPerGame??2);}const fc=root.RBUFairCatch?.get?.();if(fc&&controls.fairCatch)controls.fairCatch.checked=fc.fairCatch!==false;return true;}
 function show(){const o=buildUI();if(!o)return false;refresh();if(o.open)return true;try{o.showModal();return true;}catch(_){close();return false;}}
 function close(){const o=dialog;dialog=controls=null;if(!o)return;try{if(o.open)o.close();}catch(_){}o.remove();}
 function toggle(){if(dialog?.open)close();else return show();}

 root.RBUPenaltySystem={penalties:()=>ALL_PENALTIES.slice(),preSnap:()=>PRE_SNAP.slice(),offensive:()=>OFF.slice(),defensive:()=>DEF.slice(),specialTeams:()=>SPECIAL_TEAMS.slice(),other:()=>OTHER.slice(),leagues:()=>LEAGUES.slice(),enforcement:()=>ENFORCEMENT.slice(),penaltyInfo,listByCategory,validate,get,set,clear,show,close,toggle,refresh};
})(window);
/* Expansion live officiating engine.
   The native beforeSnap modifier owns formation setup. Pre-snap fouls change
   the upcoming snap's inputs. Live-ball fouls are thrown while the play runs,
   then accepted or declined at the whistle before the next native formation.
   The engine is the single owner of penalty rolls and reformation. */
(function(root){
 'use strict';
 if(root.RBULivePenalties)return;
 const OWNER='expansion/dead-ball-penalties';
 const LEAGUES=['nfl','ncaa','highschool','cfl','ufl'];
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const rating=(v,fallback=50)=>v!=null&&Number.isFinite(Number(v))?clamp(Number(v),0,100):fallback;
 const realisticOn=cfg=>cfg&&cfg.realisticRules!==false;
 function validDraw(v){return Number.isFinite(v)&&v>=0&&v<1;}
 const YEAR_MIN=2002,YEAR_MAX=2026;
 // Real-game calibration used to tune the risk weights, evidence gates and
 // default 15 frequency. Sources: Pro-Football-Reference 2025 NFL penalty
 // table (12.7 accepted penalties and 102.5 yards per game; false start 2.42,
 // offensive holding 2.27, DPI 1.03, defensive holding .86, delay of game
 // .65, defensive offside .52, illegal formation .40, illegal contact .35,
 // roughing the passer .33, face mask .27, OPI .26); RefMetrics 2024 NCAA
 // (11.91 accepted penalties per game over 1,478 games); Football Zebras
 // 2024 NCAA coordinator review (14.3 fouls called including declined; top
 // shares: offensive holding 17.4%, false start 16.2%, DPI 8.5%, defensive
 // offside 7.7%). NFL and FBS are similar overall; college has no illegal
 // contact, 10-yard defensive holding with automatic first down from 2022,
 // and a 15-yard DPI cap.
 const REAL_RATES={
  nfl:{label:'NFL',season:2025,games:272,penaltiesPerGame:12.7,yardsPerGame:102.5,
   perGame:{'false-start':2.42,'offensive-holding':2.27,'defensive-pass-interference':1.03,'defensive-holding':0.86,
    'delay-of-game':0.65,'offside':0.52,'unnecessary-roughness':0.60,'illegal-formation':0.40,'illegal-contact':0.35,
    'roughing-the-passer':0.33,'neutral-zone-infractions':0.28,'face-mask':0.27,'offensive-pass-interference':0.26,
    'intentional-grounding':0.21,'illegal-shift':0.18,'illegal-use-of-hands':0.18,'ineligible-receiver-downfield':0.17,
    'encroachment':0.13,'too-many-players':0.11,'horse-collar':0.06}},
  ncaa:{label:'NCAA FBS',season:2024,games:1478,penaltiesPerGame:11.91,yardsPerGame:null,foulsCalledPerGame:14.3,
   shares:{'offensive-holding':0.174,'false-start':0.162,'defensive-pass-interference':0.085,'offside':0.077}}
 };
 function realRates(league){const l=REAL_RATES[league]?league:'nfl';return JSON.parse(JSON.stringify(REAL_RATES[l]));}

 // Pre-snap dead-ball rules. Order is significant for deterministic draws:
 // false start is first, encroachment second.
 const RULES={
  'false-start':{label:'False start',side:'offense',yards:5,risk:'false-start'},
  'encroachment':{label:'Encroachment',side:'defense',yards:5,risk:'encroachment'},
  'delay-of-game':{label:'Delay of game',side:'offense',yards:5,manual:true},
  'offside':{label:'Offside',side:'defense',yards:5,risk:'offside'},
  'neutral-zone-infractions':{label:'Neutral zone infraction',side:'defense',yards:5,risk:'neutral-zone-infractions'},
  'illegal-formation':{label:'Illegal formation',side:'offense',yards:5,risk:'illegal-formation'},
  'illegal-motion':{label:'Illegal motion',side:'offense',yards:5,risk:'illegal-motion'},
  'illegal-shift':{label:'Illegal shift',side:'offense',yards:5,risk:'illegal-shift'},
  'too-many-players':{label:'Too many players on the field',side:'defense',yards:5,risk:'too-many-players',autoFirst:true}
 };
 // Live-ball rules. The first seven entries and their order are preserved so
 // saved states, review tables and existing draws keep their meaning.
 const LIVE_RULES={
  'offensive-holding':{label:'Offensive holding',side:'offense',yards:10,risk:'offensive-holding'},
  'offensive-pass-interference':{label:'Offensive pass interference',side:'offense',yards:10,risk:'offensive-pass-interference'},
  'illegal-block-in-back':{label:'Illegal block in the back',side:'offense',yards:10,risk:'illegal-block-in-back'},
  'illegal-formation':{label:'Illegal formation',side:'offense',yards:5,risk:'false-start'},
  'defensive-holding':{label:'Defensive holding',side:'defense',yards:5,risk:'defensive-holding',autoFirst:true},
  'defensive-pass-interference':{label:'Defensive pass interference',side:'defense',yards:15,risk:'defensive-pass-interference',autoFirst:true,spotFoul:true},
  'roughing-the-passer':{label:'Roughing the passer',side:'defense',yards:15,risk:'roughing-the-passer',autoFirst:true},
  'illegal-contact':{label:'Illegal contact',side:'defense',yards:5,risk:'illegal-contact',autoFirst:true},
  'illegal-hands-to-face':{label:'Illegal hands to the face',side:'defense',yards:5,risk:'illegal-hands-to-face',autoFirst:true},
  'roughing-the-kicker':{label:'Roughing the kicker',side:'defense',yards:15,risk:'roughing-the-kicker',autoFirst:true,specialTeams:true},
  'running-into-kicker':{label:'Running into the kicker',side:'defense',yards:5,risk:'running-into-kicker',specialTeams:true},
  'fair-catch-interference':{label:'Fair catch interference',side:'defense',yards:15,risk:'fair-catch-interference',autoFirst:true,specialTeams:true},
  'kickoff-out-of-bounds':{label:'Kickoff out of bounds',side:'offense',yards:5,risk:'kickoff-out-of-bounds',specialTeams:true},
  'illegal-block':{label:'Illegal block',side:'offense',yards:10,risk:'illegal-block',specialTeams:true},
  'holding-st':{label:'Holding on special teams',side:'offense',yards:10,risk:'holding-st',specialTeams:true},
  'illegal-touching-st':{label:'Illegal touching on special teams',side:'offense',yards:5,risk:'illegal-touching-st',specialTeams:true},
  'kickoff-formation':{label:'Kickoff formation',side:'offense',yards:5,risk:'kickoff-formation',specialTeams:true},
  'face-mask':{label:'Face mask',side:'defense',yards:15,risk:'face-mask',autoFirst:true,endOfRun:true},
  'horse-collar':{label:'Horse-collar tackle',side:'defense',yards:15,risk:'horse-collar',autoFirst:true,endOfRun:true},
  'targeting':{label:'Targeting',side:'defense',yards:15,risk:'targeting',autoFirst:true,endOfRun:true},
  'unnecessary-roughness':{label:'Unnecessary roughness',side:'defense',yards:15,risk:'unnecessary-roughness',autoFirst:true,endOfRun:true,bothSides:true},
  'unsportsmanlike-conduct':{label:'Unsportsmanlike conduct',side:'defense',yards:15,risk:'unsportsmanlike-conduct',autoFirst:true,bothSides:true},
  'illegal-forward-pass':{label:'Illegal forward pass',side:'offense',yards:5,risk:'illegal-forward-pass',lossOfDown:true},
  'illegal-use-of-hands':{label:'Illegal use of hands',side:'offense',yards:10,risk:'illegal-use-of-hands'},
  'ineligible-receiver-downfield':{label:'Ineligible receiver downfield',side:'offense',yards:5,risk:'ineligible-receiver-downfield'},
  'illegal-touching':{label:'Illegal touching',side:'offense',yards:5,risk:'illegal-touching',lossOfDown:true},
  'tripping':{label:'Tripping',side:'offense',yards:10,risk:'tripping',bothSides:true},
  'chop-block':{label:'Chop block',side:'offense',yards:15,risk:'chop-block'},
  'blindside-block':{label:'Blindside block',side:'offense',yards:15,risk:'blindside-block'},
  'leaping':{label:'Leaping',side:'defense',yards:15,risk:'leaping',autoFirst:true,specialTeams:true}
 };
 const GROUNDING_RULES={
  'intentional-grounding':{label:'Intentional grounding',side:'offense',yards:10,risk:'intentional-grounding',lossOfDown:true}
 };

 // League rule profiles. Defaults describe the modern NFL. League/base values
 // apply first, then the matching era entry from ERA_RULES.
 const LEAGUE_BASE={
  nfl:{},
  ncaa:{
   'illegal-contact':{disabled:true},
   'defensive-holding':{yards:10,autoFirst:false},
   'defensive-pass-interference':{yards:15,spotFoul:true,spotFoulCap:15,autoFirst:true},
   'offensive-pass-interference':{yards:15},
   'targeting':{yards:15,autoFirst:true,ejection:true},
   'horse-collar':{yards:15,autoFirst:true},
   'illegal-hands-to-face':{yards:5,autoFirst:true},
   'intentional-grounding':{yards:10,lossOfDown:true},
   'illegal-touching':{yards:5,lossOfDown:true},
   'illegal-forward-pass':{yards:5,lossOfDown:true},
   'fair-catch-interference':{yards:15,autoFirst:true},
   'running-into-kicker':{yards:5,autoFirst:false},
   'roughing-the-kicker':{yards:15,autoFirst:true},
   'face-mask':{yards:15,autoFirst:true},
   'unnecessary-roughness':{yards:15,autoFirst:true},
   'unsportsmanlike-conduct':{yards:15,autoFirst:true},
   'roughing-the-passer':{yards:15,autoFirst:true}
  },
  highschool:{
   'offside':{disabled:true},
   'neutral-zone-infractions':{disabled:true},
   'illegal-contact':{disabled:true},
   'defensive-holding':{yards:10,autoFirst:false},
   'defensive-pass-interference':{yards:15,spotFoul:false,autoFirst:false},
   'offensive-pass-interference':{yards:15},
   'illegal-hands-to-face':{yards:10,autoFirst:false},
   'illegal-use-of-hands':{yards:10},
   'face-mask':{yards:15,autoFirst:false},
   'horse-collar':{yards:15,autoFirst:false},
   'targeting':{yards:15,autoFirst:false,ejection:false},
   'unnecessary-roughness':{yards:15,autoFirst:false},
   'unsportsmanlike-conduct':{yards:15,autoFirst:false},
   'roughing-the-passer':{yards:15,autoFirst:true},
   'roughing-the-kicker':{yards:15,autoFirst:true},
   'running-into-kicker':{yards:5,autoFirst:false},
   'fair-catch-interference':{yards:15,autoFirst:false},
   'intentional-grounding':{yards:5,lossOfDown:true},
   'illegal-touching':{yards:5,lossOfDown:true},
   'illegal-forward-pass':{yards:5,lossOfDown:true},
   'too-many-players':{yards:5,autoFirst:false}
  },
  ufl:{
   'illegal-contact':{yards:5,autoFirst:true},
   'defensive-holding':{yards:5,autoFirst:true},
   'defensive-pass-interference':{yards:15,spotFoul:true,autoFirst:true},
   'offensive-pass-interference':{yards:10},
   'intentional-grounding':{yards:10,lossOfDown:true},
   'targeting':{yards:15,autoFirst:true,ejection:true},
   'horse-collar':{yards:15,autoFirst:true}
  },
  cfl:{}
 };
 const ERA_RULES={
  nfl:{
   'horse-collar':[{from:2005,enabled:true},{from:2002,enabled:false}],
   'targeting':[{from:2013,enabled:true,ejection:false},{from:2002,enabled:false}]
  },
  ncaa:{
   'defensive-holding':[{from:2022,autoFirst:true},{from:2002,autoFirst:false}],
   'offensive-pass-interference':[{from:2026,yards:10},{from:2002,yards:15}],
   'horse-collar':[{from:2008,enabled:true},{from:2002,enabled:false}],
   'targeting':[{from:2013,enabled:true,ejection:true},{from:2008,enabled:true,ejection:false},{from:2002,enabled:false}]
  },
  highschool:{
   'horse-collar':[{from:2009,enabled:true},{from:2002,enabled:false}],
   'targeting':[{from:2014,enabled:true},{from:2002,enabled:false}]
  },
  ufl:{
   'horse-collar':[{from:2005,enabled:true},{from:2002,enabled:false}],
   'targeting':[{from:2013,enabled:true,ejection:true},{from:2002,enabled:false}]
  }
 };

 function leagueOf(cfg){const l=cfg&&cfg.league;return LEAGUES.includes(l)?l:'nfl';}
 function configuredYear(cfg){if(cfg&&cfg.eraYear!=null){const n=Number(cfg.eraYear);if(Number.isFinite(n))return clamp(Math.round(n),YEAR_MIN,YEAR_MAX);}return null;}
 function currentYear(league){
  // Never treat a franchise season index (1, 2, 3) as a calendar year: doing so
  // clamped every game to 2002 and disabled later NFL rules. Prefer a real
  // historical start year plus elapsed seasons, then the current calendar year.
  try{
   const s=root.RBC27ProLeague?.state?.();
   const start=Number(s?.rbHistoricalStartYear??root.RBC27CoachMode?.historicalYear?.());
   const season=Number(s?.year??1)||1;
   if(Number.isFinite(start)&&start>=1998)return clamp(Math.round(start+Math.max(0,season-1)),YEAR_MIN,YEAR_MAX);
  }catch(_){}
  try{const y=Number(root.RBUDynastyRules?.year?.(league==='ncaa'||league==='highschool'?'college':'nfl'));if(Number.isFinite(y)&&y>=1990)return clamp(Math.round(y),YEAR_MIN,YEAR_MAX);}catch(_){}
  try{const y=new Date().getFullYear();if(Number.isFinite(y)&&y>=2002)return clamp(y,YEAR_MIN,YEAR_MAX);}catch(_){}
  return YEAR_MAX;
 }
 function eraYear(cfg,league){const y=configuredYear(cfg);return y!=null?y:currentYear(leagueOf(cfg));}
 function effectiveRule(id,table,cfg,year){
  const base=table&&table[id];if(!base)return null;
  const lg=leagueOf(cfg);if(lg==='cfl')return null;
  const rule={...base};
  const lb=LEAGUE_BASE[lg]&&LEAGUE_BASE[lg][id];
  if(lb){if(lb.disabled)return null;Object.assign(rule,lb);}
  const versions=ERA_RULES[lg]&&ERA_RULES[lg][id];
  if(versions){let picked=null;for(const v of versions){if(year>=v.from){picked=v;break;}}if(!picked||picked.enabled===false)return null;Object.assign(rule,picked);}
  delete rule.disabled;delete rule.enabled;
  return rule;
 }
 function baseRule(id){return RULES[id]||LIVE_RULES[id]||GROUNDING_RULES[id]||null;}
 function validSituation(s){return !!s&&[s.spot,s.down,s.distance,s.possession].every(Number.isFinite)&&s.spot>-50&&s.spot<50&&[1,2,3,4].includes(s.down)&&[0,1].includes(s.possession)&&s.distance>0&&s.distance<=50-s.spot+0.01;}

 // ---- Dead-ball enforcement --------------------------------------------
 function enforce(id,situation,opts={}){
  if(!validSituation(situation))return null;
  const cfg=opts&&opts.config?opts.config:(opts&&opts.league?opts:(root.RBUPenaltySystem?.get?.()||{league:'nfl'}));
  const year=eraYear(cfg,leagueOf(cfg));
  const rule=effectiveRule(id,RULES,cfg,year);if(!rule)return null;
  const {spot,down,distance,possession}=situation;
  const side=opts&&(opts.side==='offense'||opts.side==='defense')?opts.side:rule.side;
  const offensive=side==='offense';
  const room=offensive?spot+50:50-spot;
  const yards=Math.min(rule.yards,room/2);
  const nextSpot=spot+(offensive?-yards:yards);
  const firstDown=!offensive&&(!!rule.autoFirst||yards>=distance-1e-9);
  const nextDistance=firstDown?Math.min(10,Math.max(1,50-nextSpot)):(offensive?distance+yards:Math.max(1,distance-yards));
  return {id,label:rule.label,side:offensive?possession:1-possession,offensive,yards,requestedYards:rule.yards,
   halfDistance:yards<rule.yards-1e-9,firstDown,automaticFirstDown:firstDown&&!offensive&&!!rule.autoFirst,
   spot:nextSpot,down:firstDown?1:down,distance:nextDistance,possession,
   live:false,replayDown:offensive,lossOfDown:false,turnoverOnDowns:false,ejection:!!rule.ejection};
 }
 function chance(id,config,context={}){
  const base=baseRule(id);if(!base||base.manual||!config?.enabled)return 0;
  if(id!=='delay-of-game'&&!realisticOn(config))return 0;
  const intelligence=context.intelligence||{};
  if(intelligence.enabled===false)return 0;
  let risk=Number(context.risk);
  if(!Number.isFinite(risk))risk=id==='false-start'?1.5:1.8;
  return clamp(Math.max(0,risk)/100*(rating(config.frequency)/50)*
    (rating(config.sliders?.[id])/50)*(rating(context.globalFrequency)/50)*
    (rating(intelligence.baseFrequency)/50)*(Number.isFinite(context.crew)?context.crew:1),0,0.20);
 }
 // Pre-snap violations are objective, so once the geometry shows one the
 // default 15 setting should call it most of the time; the frequency and
 // per-foul sliders still scale it like every other penalty.
 const PRE_SNAP_MULT={'false-start':100,'illegal-formation':100,'offside':250,'neutral-zone-infractions':250,'encroachment':250};
 // Special-teams contact is rare, so an observed event gets the same evidence
 // weighting as a live hold or pass interference. Default frequency (15) gives
 // roughly 18% for roughing the kicker and about 30% for a beaten return block;
 // miss settings still scale the roll, and zero always disables it.
 const SPECIAL_TEAMS_MULT={'roughing-the-kicker':1500,'running-into-kicker':1200,'holding-st':1000,'illegal-block':1000,'illegal-block-in-back':1000};
 // Single evidence-weighted probability helper for every roll path.
 function weightedChance(id,config,context,mult=1){
  let p=0;try{p=chance(id,config,context?.[id]||{});}catch(_){p=0;}
  return Math.min(0.95,Math.max(0,p*(Number(mult)||1)));
 }
 function rollPreSnap(id,cfg,c,random=Math.random){
  if(!cfg?.enabled||!realisticOn(cfg))return null;
  const p=weightedChance(id,cfg,contexts(RULES,c),PRE_SNAP_MULT[id]||1);
  if(!(p>0))return null;
  let draw;try{draw=random();}catch(_){draw=0;}
  if(!(Number.isFinite(draw)&&draw>=0&&draw<p))return null;
  return enforce(id,situation(c),{config:cfg});
 }
 function select(situation,config,context,random=Math.random){
  if(!config?.enabled||!realisticOn(config))return null;
  const draw=random();if(!validDraw(draw))return null;
  const year=eraYear(config,leagueOf(config));let cursor=0;
  for(const id of Object.keys(RULES)){
   const rule=effectiveRule(id,RULES,config,year);if(!rule||rule.manual)continue;
   const event=enforce(id,situation,{config});if(!event)continue;
   cursor+=chance(id,config,context?.[id]||{});
   if(draw<cursor)return event;
  }
  return null;
 }

 // ---- Live-ball enforcement --------------------------------------------
 function applyLiveRule(id,rule,previous,opts={}){
  if(!validSituation(previous))return null;
  const {spot,down,distance,possession}=previous;
  const side=opts.side==='offense'||opts.side==='defense'?opts.side:rule.side;
  const offensive=side==='offense';
  if(offensive){
   const requested=rule.yards;
   const room=Math.max(0,(spot+50)/2);
   const yards=Math.min(requested,room);
   const nextSpot=clamp(spot-yards,-49,49);
   const halfDistance=yards<requested-1e-9;
   const lossOfDown=!!rule.lossOfDown;
   if(lossOfDown&&down===4){
    const oppSpot=-nextSpot,goal=Math.max(1,50-oppSpot),newDistance=Math.min(10,goal);
    return {id,label:rule.label,side:possession,offensive:true,yards,requestedYards:requested,halfDistance,
     firstDown:false,automaticFirstDown:false,spot:oppSpot,down:1,distance:newDistance,possession:1-possession,
     live:true,replayDown:false,lossOfDown:true,turnoverOnDowns:true,ejection:!!rule.ejection,specialTeams:!!rule.specialTeams,
     accept:{spot:oppSpot,down:1,distance:newDistance,possession:1-possession}};
   }
   const newDistance=Math.min(99,distance+yards);
   const newDown=lossOfDown?down+1:down;
   return {id,label:rule.label,side:possession,offensive:true,yards,requestedYards:requested,halfDistance,
    firstDown:false,automaticFirstDown:false,spot:nextSpot,down:newDown,distance:newDistance,possession,
    live:true,replayDown:!lossOfDown,lossOfDown,turnoverOnDowns:false,ejection:!!rule.ejection,specialTeams:!!rule.specialTeams,
    accept:{spot:nextSpot,down:newDown,distance:newDistance,possession}};
  }
  // Defensive fouls: spot fouls use the foul spot (with an optional league
  // cap), end-of-run fouls use the end spot when it is beyond the snap, and
  // all other defensive penalties use the previous spot. Half-distance is
  // enforced only for yardage penalties, never for a spot foul.
  let nextSpot=spot,yards=0,halfDistance=false;
  if(rule.spotFoul){
   let target=spot+rule.yards;
   if(Number.isFinite(Number(opts.foulSpot))){target=clamp(Number(opts.foulSpot),spot,49);if(Number.isFinite(Number(rule.spotFoulCap)))target=Math.min(target,spot+Number(rule.spotFoulCap));}
   nextSpot=clamp(target,spot,49);yards=nextSpot-spot;
  }else{
   let base=spot;
   if(rule.endOfRun&&Number.isFinite(Number(opts.endSpot)))base=Math.max(spot,clamp(Number(opts.endSpot),-49,49));
   const available=Math.max(0,(50-base)/2);
   const assessed=Math.min(rule.yards,available);
   nextSpot=clamp(base+assessed,spot,49);yards=nextSpot-spot;halfDistance=assessed<rule.yards-1e-9;
  }
  const firstDown=!!rule.autoFirst||yards>=distance-1e-9;
  const newDistance=firstDown?Math.min(10,Math.max(1,50-nextSpot)):Math.max(1,distance-yards);
  return {id,label:rule.label,side:1-possession,offensive:false,yards,requestedYards:rule.yards,halfDistance,
   firstDown,automaticFirstDown:!!rule.autoFirst,spot:nextSpot,down:firstDown?1:down,distance:newDistance,possession,
   live:true,replayDown:false,lossOfDown:false,turnoverOnDowns:false,ejection:!!rule.ejection,specialTeams:!!rule.specialTeams,
   spotFoul:!!rule.spotFoul,endOfRun:!!rule.endOfRun,
   accept:{spot:nextSpot,down:firstDown?1:down,distance:newDistance,possession}};
 }
 function enforceLive(id,previous,opts={}){
  if(!previous)return null;
  let cfg=opts&&opts.config;if(!cfg||typeof cfg!=='object')cfg=root.RBUPenaltySystem?.get?.()||{league:'nfl'};
  const year=opts&&Number.isFinite(Number(opts.year))?clamp(Math.round(Number(opts.year)),YEAR_MIN,YEAR_MAX):eraYear(cfg,leagueOf(cfg));
  const table=id==='intentional-grounding'?GROUNDING_RULES:LIVE_RULES;
  const rule=effectiveRule(id,table,cfg,year);if(!rule)return null;
  return applyLiveRule(id,rule,previous,{...opts,config:cfg,year});
 }
 function groundingEvent(previous,opts={}){return enforceLive('intentional-grounding',previous,opts);}
 function ruleAllowed(id,opts){
  const allowed=opts?.allowedRules;if(!allowed)return true;
  if(typeof allowed.has==='function')return allowed.has(id);
  return Array.isArray(allowed)?allowed.includes(id):true;
 }
 function selectLiveDraw(previous,config,context,draw,opts={}){
  if(!config?.enabled||!realisticOn(config)||!validDraw(draw))return null;
  const year=eraYear(config,leagueOf(config));let cursor=0;
  for(const id of Object.keys(LIVE_RULES)){
   const rule=effectiveRule(id,LIVE_RULES,config,year);if(!rule)continue;
   if(rule.specialTeams&&!opts.specialTeams)continue;
   if(!ruleAllowed(id,opts))continue;
   const event=enforceLive(id,previous,{...opts,config});if(!event)continue;
   cursor+=weightedChance(id,config,context,opts.multipliers?.[id]);
   if(draw<cursor)return event;
  }
  return null;
 }
 function selectLive(previous,config,context,random=Math.random){
  if(!config?.enabled)return null;
  const draw=random();return selectLiveDraw(previous,config,context,draw,{});
 }
 function selectLiveSideDraw(previous,config,context,draw,side,opts={}){
  if(!config?.enabled||!realisticOn(config)||!validDraw(draw))return null;
  const year=eraYear(config,leagueOf(config));let cursor=0;
  for(const id of Object.keys(LIVE_RULES)){
   const rule=effectiveRule(id,LIVE_RULES,config,year);if(!rule)continue;
   if(rule.specialTeams&&!opts.specialTeams)continue;
   if(!ruleAllowed(id,opts))continue;
   if(!rule.bothSides&&rule.side!==side)continue;
   const event=enforceLive(id,previous,{...opts,config,side});if(!event)continue;
   cursor+=weightedChance(id,config,context,opts.multipliers?.[id]);
   if(draw<cursor)return event;
  }
  return null;
 }
 function offsettingEvent(offense,defense,previous){
  return {id:'offsetting',label:'Offsetting penalties',offsetting:true,offense,defense,side:null,offensive:null,
   live:true,yards:0,spot:previous.spot,down:previous.down,distance:previous.distance,possession:previous.possession,
   specialTeams:!!(offense.specialTeams||defense.specialTeams),
   firstDown:false,automaticFirstDown:false,replayDown:true,lossOfDown:false,ejection:false,
   offsettingPenalties:[offense,defense],
   accept:{spot:previous.spot,down:previous.down,distance:previous.distance,possession:previous.possession}};
 }
 // Two distinct draws let both teams commit a foul on the same snap. A stubbed
 // random function that returns one repeated value keeps the historical
 // single-table selection used by deterministic tests and saved replay logic.
 function rollLive(previous,config,context,random=Math.random,opts={}){
  if(!config?.enabled||!realisticOn(config))return null;
  const first=random();if(!validDraw(first))return null;
  let second;try{second=random();}catch(_){second=first;}
  if(!validDraw(second)||second===first)return selectLiveDraw(previous,config,context,first,opts);
  const offense=selectLiveSideDraw(previous,config,context,first,'offense',opts);
  const defense=selectLiveSideDraw(previous,config,context,second,'defense',opts);
  if(offense&&defense)return offsettingEvent(offense,defense,previous);
  return offense||defense;
 }

 const lastFormation=new WeakMap();
 const history=new WeakMap();
 let installed=false;
 function supported(ctx){
  const c=ctx?.cont,R=root.RBC27,g=root.global;
  if(!c||ctx.force||typeof R?.online!=='function'||R.online()||
    typeof R.controller!=='function'||R.controller()!==c)return false;
  if(g?.gmlgamepractice||c.rbExpansionSandbox||c.rbExpansionHistoricMomentId||
    root.RBEPracticeMode?.active?.()||root.RBC27CareerStart?.practice?.()||
    root.RBUExhibitionYearUI?.momentStatus?.())return false;
  // Until a separate CFL field/rules adapter is verified, do not apply
  // 100-yard/4-down assumptions to a Canadian match.
  if(c.rbCFL||c.rbCfl||c.gmlcfl||g?.rbCFL||g?.rbCfl||g?.gmlcfl)return false;
  if(typeof root.ds_map_find_value==='function'&&c.gmlteam){
   for(const team of c.gmlteam){const uid=Number(root.ds_map_find_value(team,'uid'));if(uid>=930000&&uid<940000)return false;}
  }
  return [1,2].includes(Number(c.gmlstate))&&!c.rbLivePunt&&!c.rbCpuTwoPointLive&&[1,2,3,4].includes(Number(c.gmldown))&&
    [0,1].includes(Number(c.gmlpossession))&&[0,1].includes(Number(c.gmlhuman_team));
 }
 function situation(c){return {spot:Number(c.gmlscrimmage),down:Number(c.gmldown),distance:Number(c.gmlyards),possession:Number(c.gmlpossession)};}
 function key(c){return [c.gmlquarter,c.gmlminutes,c.gmlseconds,c.gmlpossession,c.gmldown,c.gmlscrimmage,c.gmlyards,c.gmlteam_score?.[0],c.gmlteam_score?.[1]].join('|');}
 function riskContext(c){
  if(!c)return {};
  const q=Number(c.gmlquarter)||1,secs=(Number(c.gmlminutes)||0)*60+(Number(c.gmlseconds)||0);
  const score=Array.isArray(c.gmlteam_score)?c.gmlteam_score:[0,0];
  const margin=Math.abs((Number(score[0])||0)-(Number(score[1])||0));
  const close=q>=4&&secs<=300&&margin<=8;
  const red=Number(c.gmlscrimmage)>=35;
  let crowdNoise=clamp((red?35:15)+(close?35:0),0,100);
  try{const iq=root.RBUFootballIQ;if(typeof iq?.crowdNoise==='function'){const off=Number(c.gmlpossession);const value=Number(iq.crowdNoise(c,off===0||off===1?off:Number(c.gmlhuman_team)));if(Number.isFinite(value)&&value>=0)crowdNoise=clamp(value,0,100);}}catch(_){}
  return {pressure:close?70:35,crowdNoise};
 }
 function contexts(table=RULES,c){
  const intelligence=root.RBUIntelligentPenalties?.get?.()||{};
  const globalFrequency=root.RBUGameplaySliders?.get?.()?.penalties;
  const crews=root.RBURefereeCrews,crewSettings=crews?.get?.();
  const crew=crewSettings?.enabled===false?1:(crews?.tendency?.(crewSettings?.current,'penaltyRate')??1);
  const ctx=riskContext(c);
  const out={};for(const [id,rule] of Object.entries(table)){
   if(rule.manual)continue;
   out[id]={intelligence,globalFrequency,crew,risk:root.RBUIntelligentPenalties?.calculateRisk?.(rule.risk,ctx)};
  }
  return out;
 }
 function yardText(n){return Number.isInteger(n)?String(n):String(Math.round(n*10)/10);}
 function ordinal(down){return ({1:'first',2:'second',3:'third',4:'fourth'}[down]||down);}

 // ---- Play clock -------------------------------------------------------
 const clockState=new WeakMap();
 let currentClock=null,clockNode=null,clockTimer=null;
 function now(){return root.performance?.now?.()??Date.now();}
 function playClockSeconds(cfg){const n=Number(cfg?.clockSeconds);return [20,25,40].includes(n)?n:25;}
 function playClockMs(cfg){return Math.round(playClockSeconds(cfg)*1000);}
 function noteFormation(ctx){
  const c=ctx?.cont;if(!c||!supported({...ctx,force:false})||Number(c.gmlpossession)!==Number(c.gmlhuman_team))return;
  const prev=clockState.get(c);if(prev?.reforming)return;
  const signature=key(c),config=root.RBUPenaltySystem?.get?.(),regular=playClockSeconds(config);
  const changed=prev&&(prev.possession!==c.gmlpossession||prev.quarter!==c.gmlquarter||prev.timeouts!==c.gmltimeouts||prev.timeouts2!==c.gmltimeouts_p2);
  if(prev&&!changed&&(ctx.force||prev.signature===signature&&prev.ball&&Number(prev.ball.gmlstate)===0)){prev.other=ctx.other??prev.other;return;}
  clockState.set(c,{signature,other:ctx.other,remaining:regular*1000,last:null,ball:null,reforming:false,possession:c.gmlpossession,quarter:c.gmlquarter,timeouts:c.gmltimeouts,timeouts2:c.gmltimeouts_p2});
 }
 function getBall(){try{return root.RBDefense?.ball?.()??root.RBC27?.ball?.()??null;}catch(_){return null;}}
 function paused(c,b){
  if(root.document?.hidden||root.document?.querySelector?.('dialog[open]')||root.global?.gmlreplay_do)return true;
  try{if(root.RBUFootballIQ?.isOpen?.())return true;}catch(_){}
  try{return !!root.gml_Script_s_is_paused_or_just_unpaused?.(b,c);}catch(_){return true;}
 }
 function clockDisplay(seconds){
  const d=root.document;if(!d?.body)return;
  if(seconds===null){if(clockNode)clockNode.hidden=true;return;}
  if(!clockNode){clockNode=d.createElement('div');clockNode.id='rbe-play-clock';clockNode.setAttribute('aria-label','Play clock');
   clockNode.style.cssText='position:fixed;top:clamp(52px,13vh,96px);right:max(12px,env(safe-area-inset-right));z-index:2147482800;background:#121c2b;border:2px solid #d0dce9;padding:6px 10px;color:white;text-align:center;font:12px RBUBoot,monospace;pointer-events:none;box-shadow:3px 3px #080c14;line-height:1.4;font-variant-numeric:tabular-nums';d.body.appendChild(clockNode);}
  clockNode.hidden=false;clockNode.textContent='PLAY CLOCK  '+String(seconds).padStart(2,'0');clockNode.style.color=seconds<=5?'#ff6258':seconds<=10?'#ffcf65':'#fff';
 }
 function delay(c,state){
  const cfg=root.RBUPenaltySystem?.get?.();
  if(!cfg?.enabled||!cfg.playClock||!supported({cont:c})||Number(c.gmlpossession)!==Number(c.gmlhuman_team)||typeof root.gml_Script_s_set_up_play!=='function'||!getBall()||Number(getBall().gmlstate)!==0)return false;
  const old=situation(c),event=enforce('delay-of-game',old,{config:cfg});if(!event)return false;
  state.reforming=true;
  try{
   c.gmlscrimmage=event.spot;c.gmldown=event.down;c.gmlyards=event.distance;
   root.gml_Script_s_set_up_play(c,state.other??c,true);
  }catch(e){
   c.gmlscrimmage=old.spot;c.gmldown=old.down;c.gmlyards=old.distance;
   root.console?.warn?.('[Expansion play clock] Unable to reform',e);
   state.remaining=playClockMs(cfg);state.last=null;return false;
  }finally{state.reforming=false;}
  lastFormation.set(c,key(c));state.signature=key(c);state.remaining=playClockMs(cfg);state.last=null;state.ball=null;
  state.resumeAfter=now()+2400;throwFlag(event);recorded(c,event);return true;
 }
 function tick(at=now()){
  try{
   const c=root.RBC27?.controller?.(),cfg=root.RBUPenaltySystem?.get?.(),b=getBall();
   try{liveTick(c,Math.random,at);}catch(_){}
   if(currentClock&&currentClock!==c){const old=clockState.get(currentClock);if(old)old.last=null;}
   currentClock=c||null;
   const state=c&&clockState.get(c);
   if(!state||!cfg?.playClock||!cfg.enabled||cfg.league==='cfl'||!supported({cont:c})||Number(c.gmlpossession)!==Number(c.gmlhuman_team)||Number(c.gmlstate)!==2||Number(c.gmlkicking)!==0||!b||Number(b.gmlstate)!==0){
    if(state){state.last=null;if(b&&Number(b.gmlstate)!==0)state.ball=null;}
    clockDisplay(null);return null;
   }
   if(state.reforming||paused(c,b)||at<(state.resumeAfter||0)){state.last=null;clockDisplay(Math.ceil(state.remaining/1000));return Math.ceil(state.remaining/1000);}
   if(!state.ball)state.ball=b;
   if(state.last!==null)state.remaining=Math.max(0,state.remaining-Math.max(0,Math.min(1000,at-state.last)));
   state.last=at;
   if(state.remaining===0){clockDisplay(0);if(!delay(c,state)){state.remaining=playClockMs(cfg);state.last=null;}return 0;}
   const seconds=Math.ceil(state.remaining/1000);clockDisplay(seconds);return seconds;
  }catch(e){clockDisplay(null);return null;}
 }

 // ---- Announcements and native overlays --------------------------------
 function announce(event){
  if(!event)return '';
  if(event.offsetting){
   const o=event.offense||event.offsettingPenalties?.[0]||{},d=event.defense||event.offsettingPenalties?.[1]||{};
   let text='Offsetting penalties: '+(o.label||'Offense foul')+' on the offense and '+(d.label||'Defense foul')+' on the defense. Replay '+ordinal(event.down)+' down.';
   if(event.nullifiedScore)text+=' Touchdown nullified.';
   return text;
  }
  if(event.resultText)return event.resultText;
  if(event.overturned)return event.label+' overturned on review. No penalty.';
  if(event.declined)return event.label+' declined. The play stands.';
  if(event.lossOfDown)return event.label+', offense. '+yardText(event.yards)+'-yard penalty'+(event.halfDistance?', half the distance to the goal':'')+'. Loss of down.'+(event.turnoverOnDowns?' Turnover on downs.':'')+(event.ejection?' Ejection.':'')+(event.nullifiedScore?' Touchdown nullified.':'');
  const outcome=event.offensive?'Replay '+ordinal(event.down)+' down.':(event.firstDown?'First down.':'Same down.');
  let text=event.label+', '+(event.offensive?'offense':'defense')+'. '+yardText(event.yards)+'-yard penalty'+
    (event.halfDistance?', half the distance to the goal':'')+'. '+outcome;
  if(event.ejection)text+=' Ejection.';
  if(event.nullifiedScore)text+=' Touchdown nullified.';
  return text;
 }
 function flagSummary(event){
  if(event.offsetting)return (event.offense?.label||'Offense foul')+' + '+(event.defense?.label||'Defense foul')+' · offsetting';
  if(event.specialTeams)return event.label+' · Special teams';
  return event.label+' · '+(event.offensive?'Offense':'Defense')+' · '+yardText(event.yards)+' yards';
 }
 const REF_SIGNAL=`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' shape-rendering='crispEdges' aria-hidden='true'><rect x='6' y='2' width='12' height='4' fill='#0d0d0d'/><rect x='6' y='5' width='12' height='1' fill='#f5f5f5'/><rect x='4' y='6' width='4' height='1' fill='#0d0d0d'/><rect x='8' y='7' width='8' height='7' fill='#b97d53'/><rect x='7' y='9' width='1' height='3' fill='#995c3e'/><rect x='16' y='9' width='1' height='3' fill='#995c3e'/><rect x='9' y='10' width='2' height='1' fill='#22242a'/><rect x='13' y='10' width='2' height='1' fill='#22242a'/><rect x='10' y='12' width='4' height='1' fill='#8f5037'/><rect x='5' y='14' width='14' height='10' fill='#101010'/><rect x='6' y='14' width='2' height='10' fill='#f5f5f5'/><rect x='10' y='14' width='2' height='10' fill='#f5f5f5'/><rect x='14' y='14' width='2' height='10' fill='#f5f5f5'/><rect x='18' y='14' width='1' height='10' fill='#f5f5f5'/><rect x='2' y='15' width='3' height='7' fill='#f5f5f5'/><rect x='2' y='18' width='3' height='1' fill='#101010'/><rect x='2' y='22' width='3' height='3' fill='#b97d53'/><rect x='19' y='6' width='3' height='9' fill='#f5f5f5'/><rect x='19' y='9' width='3' height='1' fill='#101010'/><rect x='19' y='4' width='3' height='3' fill='#b97d53'/><rect x='18' y='1' width='6' height='4' fill='#ffdc30'/><rect x='18' y='1' width='6' height='1' fill='#fff29b'/></svg>`;
 let notice=null,timer=null,flagClearTimer=null;
 function penaltyCardKicker(event){if(event.overturned)return 'CALL OVERTURNED';if(event.declined)return 'DECLINED';return 'PENALTY';}
 function display(event){
  const d=root.document,p=root.RBURefereePresentation?.get?.()||{};
  if(!d?.body||p.enabled===false||p.showFlags===false&&p.showAnnouncements===false&&p.showSignals===false)return;
  if(!d.getElementById('rbe-live-penalty-css')){
   const style=d.createElement('style');style.id='rbe-live-penalty-css';
   style.textContent='#rbe-live-penalty{position:fixed;left:50%;top:clamp(96px,24vh,180px);transform:translateX(-50%);z-index:2147482900;pointer-events:none;width:min(92vw,500px);display:flex;align-items:center;gap:12px;box-sizing:border-box;background:linear-gradient(160deg,#16243a,#0b1524);border:2px solid #ffda34;border-left:8px solid #ffda34;box-shadow:6px 6px #050912;color:#fff;padding:11px 14px;font-family:RBUBoot,monospace;animation:rbePenaltyIn .28s steps(5,end) both}'+
    '#rbe-live-penalty .flag{flex:0 0 auto;width:22px;height:16px;background:#ffdc30;border:2px solid #976717;box-shadow:2px 2px #050912,-2px -2px #fff29b;transform:rotate(-12deg)}'+
    '#rbe-live-penalty .copy{flex:1 1 auto;min-width:0}'+
    '#rbe-live-penalty .kicker{color:#ffda34;font-size:9px;letter-spacing:.12em;margin-bottom:3px}'+
    '#rbe-live-penalty .title{color:#fff;font-size:clamp(12px,2.2vw,16px);line-height:1.25;margin-bottom:3px}'+
    '#rbe-live-penalty .call{color:#dbe6f5;font-size:clamp(9px,1.7vw,12px);line-height:1.45}'+
    '#rbe-live-penalty .ref-signal{flex:0 0 auto;width:44px;height:44px;image-rendering:pixelated}'+
    '#rbe-live-penalty .ref-signal svg{display:block;width:100%;height:100%;image-rendering:pixelated}'+
    '@keyframes rbePenaltyIn{from{opacity:0;transform:translate(-50%,-12px) scale(.97)}to{opacity:1;transform:translate(-50%,0) scale(1)}}'+
    '#rbe-live-penalty.after-flag{animation-delay:1.05s}'+
    '@media(prefers-reduced-motion:reduce){#rbe-live-penalty{animation:none}}';
   d.head.appendChild(style);
  }
  notice?.remove();root.clearTimeout?.(timer);root.clearTimeout?.(flagClearTimer);notice=null;flagClearTimer=null;
  const afterFlag=!!liveFlag;
  notice=d.createElement('div');notice.id='rbe-live-penalty';notice.className=afterFlag?'after-flag':'';notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');
  if(p.showFlags!==false){const f=d.createElement('span');f.className='flag';f.setAttribute('aria-hidden','true');notice.appendChild(f);}
  const copy=d.createElement('div');copy.className='copy';notice.appendChild(copy);
  const kicker=d.createElement('div');kicker.className='kicker';kicker.textContent=penaltyCardKicker(event);copy.appendChild(kicker);
  const title=d.createElement('div');title.className='title';title.textContent=event.offsetting?'Offsetting penalties':(event.label||'Penalty');copy.appendChild(title);
  if(p.showAnnouncements!==false){const call=d.createElement('div');call.className='call';call.textContent=announce(event);copy.appendChild(call);}
  if(p.showSignals!==false&&root.RBUPenaltySystem?.get?.()?.refereeCloseup!==false){const signal=d.createElement('div');signal.className='ref-signal';signal.setAttribute('aria-hidden','true');signal.innerHTML=REF_SIGNAL;notice.appendChild(signal);}
  d.body.appendChild(notice);
  if(afterFlag)flagClearTimer=root.setTimeout?.(()=>{removeLiveFlag();},1100);
  timer=root.setTimeout?.(()=>{notice?.remove();notice=null;},afterFlag?4200:3000);
 }

 // ---- Live flags, decisions and reviews --------------------------------
 const liveState=new WeakMap();
 let liveFlag=null,liveFlagTimer=null,promptEl=null,promptTimer=null;
 function refPresentation(){try{return root.RBURefereePresentation?.get?.()||{};}catch(_){return {};}}
 const REF_OFFICIAL=`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 28 44' shape-rendering='crispEdges' aria-hidden='true'><rect x='5' y='41' width='18' height='2' fill='#0a1a10' opacity='.45'/><rect x='9' y='30' width='4' height='10' fill='#141414'/><rect x='15' y='30' width='4' height='10' fill='#141414'/><rect x='10' y='31' width='1' height='9' fill='#d9d9d9'/><rect x='16' y='31' width='1' height='9' fill='#d9d9d9'/><rect x='8' y='39' width='5' height='2' fill='#f2f2f2'/><rect x='15' y='39' width='5' height='2' fill='#f2f2f2'/><rect x='7' y='16' width='14' height='15' fill='#101010'/><rect x='8' y='16' width='2' height='15' fill='#f5f5f5'/><rect x='12' y='16' width='2' height='15' fill='#f5f5f5'/><rect x='16' y='16' width='2' height='15' fill='#f5f5f5'/><rect x='19' y='16' width='1' height='15' fill='#f5f5f5'/><rect x='7' y='28' width='14' height='2' fill='#262626'/><rect x='4' y='17' width='3' height='9' fill='#f5f5f5'/><rect x='4' y='21' width='3' height='1' fill='#101010'/><rect x='4' y='25' width='3' height='4' fill='#b97d53'/><rect x='11' y='8' width='7' height='7' fill='#b97d53'/><rect x='10' y='10' width='1' height='3' fill='#995c3e'/><rect x='17' y='10' width='1' height='3' fill='#995c3e'/><rect x='12' y='11' width='2' height='1' fill='#22242a'/><rect x='15' y='11' width='2' height='1' fill='#22242a'/><rect x='13' y='14' width='4' height='1' fill='#8f5037'/><rect x='9' y='4' width='11' height='4' fill='#0d0d0d'/><rect x='9' y='7' width='12' height='1' fill='#f5f5f5'/><rect x='8' y='8' width='5' height='1' fill='#0d0d0d'/><g class='throw-arm'><rect x='21' y='4' width='4' height='14' fill='#f5f5f5'/><rect x='21' y='8' width='4' height='1' fill='#101010'/><rect x='21' y='12' width='4' height='1' fill='#101010'/><rect x='21' y='1' width='4' height='4' fill='#b97d53'/></g></svg>`;
 function fieldBounds(){
  const d=root.document;let r=null;
  try{const cv=d?.getElementById?.('canvas')||d?.querySelector?.('canvas');r=cv?.getBoundingClientRect?.();}catch(_){}
  if(!r||!Number.isFinite(r.width)||r.width<=0||!Number.isFinite(r.height)||r.height<=0){
   const w=Number(root.innerWidth)||816,h=Number(root.innerHeight)||459;
   return {left:0,top:0,width:w,height:h};
  }
  return r;
 }
 function officialSpot(){
  const rect=fieldBounds(),b=getBall();
  const nx=Number(b?.x),ny=Number(b?.y);
  const bx=Number.isFinite(nx)?nx/960:0.5,by=Number.isFinite(ny)?ny/540:0.56;
  const x=rect.left+rect.width*clamp(0.58+(clamp(bx,0,1)-0.5)*0.18,0.46,0.74);
  const y=rect.top+rect.height*clamp(clamp(by,0,1),0.44,0.64);
  const u=clamp(rect.height/600,0.72,1.45);
  const dir=x>rect.left+rect.width*0.6?-1:1;
  return {x,y,u,w:38*u,h:60*u,dir};
 }
 function liveFlagCSS(d){
  if(!d?.head||d.getElementById('rbe-live-flag-css'))return;
  const st=d.createElement('style');st.id='rbe-live-flag-css';
  st.textContent='#rbe-live-flag{position:fixed;inset:0;z-index:2147482850;pointer-events:none;overflow:hidden;font-family:RBUBoot,monospace}'+
   '#rbe-live-flag .official{position:absolute;z-index:2;transform:translate(-50%,-100%);animation:rbeRefArrive .22s steps(3,end) both;filter:drop-shadow(2px 3px 0 #06140c)}'+
   '#rbe-live-flag .ref-art{display:block;width:100%;height:100%;transform:scaleX(var(--dir,1));transform-origin:center}'+
   '#rbe-live-flag .ref-art svg{display:block;width:100%;height:100%;overflow:visible}'+
   '#rbe-live-flag .throw-arm{transform-box:fill-box;transform-origin:50% 100%;animation:rbeRefThrow .55s steps(7,end) .12s both}'+
   '#rbe-live-flag .flag{position:absolute;z-index:3;box-sizing:border-box;background:#ffdc30;border:2px solid #976717;box-shadow:2px 2px #06140c,-2px -2px #fff29b;animation:rbeFlagFly .62s steps(10,end) .38s both;opacity:0}'+
   '#rbe-live-flag .call{position:absolute;left:50%;top:clamp(96px,24vh,180px);z-index:4;width:max-content;max-width:min(92vw,520px);box-sizing:border-box;background:linear-gradient(160deg,#16243a,#0b1524);border:2px solid #ffda34;border-left:8px solid #ffda34;color:#fff;padding:10px 16px;text-align:left;box-shadow:5px 5px 0 #050912;animation:rbeCallIn .24s steps(4,end) .9s both}'+
   '#rbe-live-flag .call strong{display:flex;align-items:center;gap:8px;color:#ffda34;margin-bottom:4px;font-size:clamp(11px,2vw,15px);letter-spacing:.06em}'+
   '#rbe-live-flag .call strong:before{content:\'\';display:inline-block;width:14px;height:10px;background:#ffdc30;box-shadow:2px 2px #976717;transform:rotate(-12deg)}'+
   '#rbe-live-flag .call .detail{display:block;font-size:clamp(9px,1.7vw,12px);line-height:1.45;color:#eaf2ff}'+
   '@keyframes rbeRefArrive{0%{opacity:0;transform:translate(-50%,-92%) scale(.82)}100%{opacity:1;transform:translate(-50%,-100%) scale(1)}}'+
   '@keyframes rbeRefThrow{0%{transform:rotate(0deg)}28%{transform:rotate(-20deg)}62%{transform:rotate(106deg)}100%{transform:rotate(124deg)}}'+
   '@keyframes rbeFlagFly{0%{opacity:0;transform:translate(0,0) rotate(0deg) scale(.7)}10%{opacity:1}45%{opacity:1;transform:translate(var(--mx),var(--my)) rotate(210deg) scale(1.15)}100%{opacity:1;transform:translate(var(--tx),var(--ty)) rotate(420deg) scale(1)}}'+
   '@keyframes rbeCallIn{0%{opacity:0;transform:translate(-50%,-10px)}100%{opacity:1;transform:translate(-50%,0)}}'+
   '@media(prefers-reduced-motion:reduce){#rbe-live-flag .official,#rbe-live-flag .flag,#rbe-live-flag .call,#rbe-live-flag .throw-arm{animation:none!important;opacity:1!important}}';
  d.head.appendChild(st);
 }
 function throwFlag(event){
  const d=root.document,p=refPresentation();
  if(!d?.body||p.enabled===false||p.showFlags===false)return false;
  liveFlagCSS(d);removeLiveFlag();
  const el=d.createElement('div');el.id='rbe-live-flag';el.className='rbe-live-flag';el.setAttribute('role','status');el.setAttribute('aria-live','assertive');
  const rect=fieldBounds(),spot=officialSpot();
  const ref=d.createElement('div');ref.className='ref official';ref.setAttribute('aria-hidden','true');ref.innerHTML='<span class=\'ref-art\'>'+REF_OFFICIAL+'</span>';
  if(ref.style){ref.style.left=spot.x.toFixed(1)+'px';ref.style.top=spot.y.toFixed(1)+'px';ref.style.width=Math.round(spot.w)+'px';ref.style.height=Math.round(spot.h)+'px';ref.style.setProperty?.('--dir',String(spot.dir));}
  el.appendChild(ref);
  const handX=spot.x+spot.dir*spot.w*0.32,handY=spot.y-spot.h*0.93;
  const flag=d.createElement('span');flag.className='flag';flag.setAttribute('aria-hidden','true');
  const flyX=spot.dir*clamp(rect.width*0.17,64,190),flyY=clamp(rect.height*0.11,30,86);
  const midX=flyX*0.55,midY=-Math.max(34,Math.abs(flyY)*0.65)-28;
  if(flag.style){flag.style.left=handX.toFixed(1)+'px';flag.style.top=handY.toFixed(1)+'px';flag.style.width=Math.max(12,Math.round(16*spot.u))+'px';flag.style.height=Math.max(8,Math.round(11*spot.u))+'px';flag.style.setProperty?.('--mx',Math.round(midX)+'px');flag.style.setProperty?.('--my',Math.round(midY)+'px');flag.style.setProperty?.('--tx',Math.round(flyX)+'px');flag.style.setProperty?.('--ty',Math.round(flyY)+'px');}
  el.appendChild(flag);
  if(p.showAnnouncements!==false){const call=d.createElement('div');call.className='call';const label=d.createElement('strong');label.textContent='FLAG ON THE PLAY';const detail=d.createElement('span');detail.className='detail';detail.textContent=flagSummary(event);call.appendChild(label);call.appendChild(detail);el.appendChild(call);}
  d.body.appendChild(el);liveFlag=el;liveFlagTimer=root.setTimeout?.(()=>{liveFlag?.remove();liveFlag=null;},7000);return true;
 }
 function removeLiveFlag(){liveFlag?.remove();liveFlag=null;root.clearTimeout?.(liveFlagTimer);root.clearTimeout?.(flagClearTimer);flagClearTimer=null;}
 function removePrompt(){promptEl?.remove();promptEl=null;root.clearTimeout?.(promptTimer);}
 function promptCSS(d){
  if(!d?.head||d.getElementById('rbe-penalty-decision-css'))return;
  const st=d.createElement('style');st.id='rbe-penalty-decision-css';
  st.textContent='#rbe-penalty-decision{position:fixed;inset:0;z-index:2147482950;display:flex;align-items:center;justify-content:center;background:rgba(4,8,16,.72);font-family:RBUBoot,monospace;padding:16px}'+
   '#rbe-penalty-decision .card{width:min(92vw,460px);background:linear-gradient(150deg,#26334c,#132033);border:3px solid #ffda34;box-shadow:6px 6px #050912;padding:20px;color:#fff;text-align:center}'+
   '#rbe-penalty-decision h2{color:#ffda34;font-size:15px;margin:0 0 10px;letter-spacing:.08em}'+
   '#rbe-penalty-decision p{font-size:12px;line-height:1.6;margin:0 0 16px;color:#dbe6f5}'+
   '#rbe-penalty-decision .row{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}'+
   '#rbe-penalty-decision button{font:11px RBUBoot,monospace;padding:12px 16px;min-height:44px;border:2px solid #fff0c5;cursor:pointer}'+
   '#rbe-penalty-continue,#rbe-penalty-accept{background:#ffda34;color:#102033}#rbe-penalty-decline{background:#24344d;color:#fff;border-color:#9db2ca}#rbe-penalty-challenge{background:#24344d;color:#ffda34;border-color:#ffda34}';
  d.head.appendChild(st);
 }
 function promptDecision(c,st,review){
  const d=root.document;if(!d?.body||!st?.event)return false;
  const decide=humanDecision(c,st);
  if(!decide&&!canReviewOwnFlag(c,st))return false;
  promptCSS(d);removePrompt();
  // Grounding is detected at the dead-ball tick, so let its on-field flag
  // paint alongside the decision card instead of deleting it in the same tick.
  const keepFlag=!!(liveFlag&&st.grounding);
  if(!keepFlag)removeLiveFlag();
  const e=st.event,el=d.createElement('div');el.id='rbe-penalty-decision';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Penalty decision and review');
  if(keepFlag){el.style.background='rgba(4,8,16,.46)';root.clearTimeout?.(flagClearTimer);flagClearTimer=root.setTimeout?.(()=>{removeLiveFlag();},1100);}
  const card=d.createElement('div');card.className='card';el.appendChild(card);
  const title=d.createElement('h2');title.textContent=review?'CALL CONFIRMED':'FLAG ON THE PLAY';card.appendChild(title);
  const detail=d.createElement('p');
  detail.textContent=(decide?'Against your opponent. ':'Against your team. ')+announce({...e,accepted:true})+
   (decide?' Accept the penalty or decline it and keep the play result.':' The CPU accepts. Challenge the ruling or let it stand.');
  card.appendChild(detail);
  const row=d.createElement('div');row.className='row';card.appendChild(row);
  const current=()=>liveState.get(c)===st&&!st.resolved&&st.awaiting;
  function button(id,text,action){
   const b=d.createElement('button');b.id='rbe-penalty-'+id;b.textContent=text;
   b.onclick=()=>{if(current())action();};row.appendChild(b);return b;
  }
  let primary;
  if(decide){
   primary=button('accept','ACCEPT PENALTY',()=>resolveLive(c,true));
   button('decline','DECLINE',()=>resolveLive(c,false));
  }else{
   button('challenge','CHALLENGE',()=>challengeLive(c));
   primary=button('continue','LET CALL STAND',()=>cpuEnforce(c,st));
  }
  d.body.appendChild(el);promptEl=el;st.promptEl=el;
  try{primary.focus?.();}catch(_){}
  promptTimer=root.setTimeout?.(()=>{if(current()){if(decide)resolveLive(c,false);else cpuEnforce(c,st);}},10000);
  return true;
 }
 let reviewNotice=null,reviewTimer=null;
 function reviewCSS(d){
  if(!d?.head||d.getElementById('rbe-review-css'))return;
  const st=d.createElement('style');st.id='rbe-review-css';
  st.textContent='#rbe-review-notice{position:fixed;left:50%;top:17%;transform:translateX(-50%);z-index:2147482960;width:min(92vw,440px);background:linear-gradient(150deg,#1b2a3f,#0e1726);border:3px solid #d7e1fb;box-shadow:5px 5px #050912;color:#fff;text-align:center;padding:16px;font-family:RBUBoot,monospace;pointer-events:none}'+
   '#rbe-review-notice .title{color:#ffda34;font-size:14px;letter-spacing:.08em;margin-bottom:8px}'+
   '#rbe-review-notice .call{font-size:11px;color:#dbe6f5;line-height:1.55}'+
   '#rbe-review-notice .ruling{font-size:15px;margin-top:10px;color:#fff}'+
   '#rbe-review-notice .ruling.overturned{color:#8dffb0}'+
   '#rbe-review-notice .reason{font-size:10px;color:#a9b9d1;margin-top:8px;letter-spacing:.05em}';
  d.head.appendChild(st);
 }
 function showReviewNotice(review,event,info){
  const d=root.document;if(!d?.body||!review)return false;
  reviewCSS(d);reviewNotice?.remove();root.clearTimeout?.(reviewTimer);
  const el=d.createElement('div');el.id='rbe-review-notice';el.setAttribute('role','status');el.setAttribute('aria-live','polite');
  const title=d.createElement('div');title.className='title';title.textContent=review.kind==='booth'?'BOOTH REVIEW':"COACH'S CHALLENGE";el.appendChild(title);
  const call=d.createElement('div');call.className='call';call.textContent=(event.label||'Live play')+' · '+(info?.label||(review.kind==='booth'?'OFFICIAL REVIEW':'REPLAY REVIEW'));el.appendChild(call);
  const ruling=d.createElement('div');ruling.className='ruling'+(review.overturned?' overturned':'');ruling.textContent=review.ruling||(review.overturned?'CALL OVERTURNED':'CALL STANDS');el.appendChild(ruling);
  if(review.kind==='challenge'){const note=d.createElement('div');note.className='reason';note.textContent=review.overturned?'Challenge won. No timeout lost.':'Challenge lost. One timeout used.';el.appendChild(note);}
  d.body.appendChild(el);reviewNotice=el;
  const delay=Number(root.RBUReplayReview?.get?.()?.reviewDelay);reviewTimer=root.setTimeout?.(()=>{reviewNotice?.remove();reviewNotice=null;},Math.max(1000,Math.min(8000,(Number.isFinite(delay)?delay:3)*1000)));
  return true;
 }
 function startReview(c,st,kind,opts={}){
  const event=st?.event,RR=root.RBUReplayReview;if(!event)return {ok:false,error:'no-flag'};
  if(event.offsetting)return {ok:false,error:'offsetting-penalties'};
  let result=null;
  try{if(kind==='booth'&&root.RBUBoothReview?.review)result=root.RBUBoothReview.review(c,event,{rng:opts.rng});if(!result||result.ok===false)result=RR?.review?.(c,event,{kind:kind,rng:opts.rng});}catch(e){root.console?.warn?.('[Expansion replay review]',e);}
  if(!result||!result.ok)return result||{ok:false,error:'review-unavailable'};
  st.reviewed=true;st.reviewKind=kind;st.lastReview=result;
  try{showReviewNotice(result,event,opts);}catch(_){}
  try{root.RBUEngineHooks?.emit?.('review.completed',{...result,eventId:event.id,quarter:Number(c.gmlquarter),score:c.gmlteam_score});}catch(_){}
  return result;
 }
 function challengeLive(c,rng){
  c=c||root.RBC27?.controller?.();const st=c&&liveState.get(c);
  if(!st?.event||st.resolved||!st.awaiting)return {ok:false,error:'no-pending-flag'};
  if(st.event.offsetting)return {ok:false,error:'offsetting-penalties'};
  const review=startReview(c,st,'challenge',{rng:rng});if(!review?.ok)return review||{ok:false,error:'review-unavailable'};
  removePrompt();
  if(review.overturned){st.awaiting=true;const result=resolveLive(c,false,{overturned:true,review:'challenge'});return {ok:true,accepted:false,overturned:true,event:st.event,review,result};}
  st.awaiting=true;const applied=resolveLive(c,true,{automatic:true,review:'challenge'});
  if(applied&&applied.accepted)return {ok:true,accepted:true,overturned:false,event:st.event,review};
  liveState.delete(c);removeLiveFlag();
  return {ok:true,accepted:false,overturned:false,error:applied?.error||'reform-unavailable',event:st.event,review};
 }
 function snap(c){
  return {quarter:Number(c.gmlquarter)||1,minutes:Number(c.gmlminutes)||0,
   seconds:(Number(c.gmlminutes)||0)*60+(Number(c.gmlseconds)||0),
   score:Array.isArray(c.gmlteam_score)?[Number(c.gmlteam_score[0])||0,Number(c.gmlteam_score[1])||0]:null,
   possession:Number(c.gmlpossession),spot:Number(c.gmlscrimmage),down:Number(c.gmldown),distance:Number(c.gmlyards)};
 }
 function assetRef(id){try{return typeof root.YYASSET_REF==='function'?root.YYASSET_REF(id):id;}catch(_){return id;}}
 function instances(handle){
  try{if(handle==null||handle===-4||typeof root.GetWithArray!=='function')return [];const a=root.GetWithArray(handle);
   return Array.isArray(a)?a:(a&&typeof a==='object'?Object.keys(a).map(k=>a[k]):[]);}catch(_){return [];}
 }
 function firstHolder(b){const list=instances(b?.gmlholder);return list[0]||null;}
 function holderFromBall(b){
  const h=b?.gmlholder;if(h==null||h===-4||h===false)return null;
  if(typeof h==='object')return h;
  const list=instances(h);if(list[0])return list[0];
  const all=instances(assetRef(0x6c)).concat(instances(assetRef(0x6d)));
  return all.find(p=>p&&p.id!=null&&String(p.id)===String(h))||all.find(p=>p&&Number(p.id)===Number(h))||null;
 }

 // Player statistics live in each player's gmlpmap. Snapshot the active
 // players' stat keys at the snap and restore them when a penalty wipes the
 // play so an accepted foul cannot credit yards, catches, tackles or scores.
 // Native Retro Bowl player-stat keys (see gml_Script_s_update_yard_gain and
 // the native stat book). Do not invent replacement stat names.
 const STAT_KEYS=['stat_attempts','stat_complete','stat_attempts_XP','stat_complete_XP','stat_yards','stat_longest','stat_touchdowns','stat_rush_attempts','stat_rush_yards','stat_rush_longest','stat_rush_touchdowns','stat_return_attempts','stat_return_yards','stat_return_longest','stat_return_tds','stat_tackles','stat_sacks','stat_int','stat_fumbles'];
 const NO_STAT=Symbol('no-stat');
 function statGet(map,key){
  try{if(typeof root.ds_map_exists==='function'&&typeof root.ds_map_find_value==='function'){if(!root.ds_map_exists(map,key))return NO_STAT;return root.ds_map_find_value(map,key);}}catch(_){}
  try{if(map&&Object.prototype.hasOwnProperty.call(map,key))return map[key];}catch(_){}
  return NO_STAT;
 }
 function statSet(map,key,value){try{if(typeof root.ds_map_set==='function'){root.ds_map_set(map,key,value);return;}}catch(_){}try{if(map)map[key]=value;}catch(_){}}
 function statDelete(map,key){try{if(typeof root.ds_map_delete==='function'){root.ds_map_delete(map,key);return;}}catch(_){}try{if(map)delete map[key];}catch(_){}}
 function statMaps(){
  const maps=[],seen=new Set();
  for(const asset of [assetRef(0x6c),assetRef(0x6d)]){
   for(const p of instances(asset)){
    if(!p)continue;let m=null;try{m=p.gmlpmap||null;}catch(_){}
    if(!m||seen.has(m))continue;seen.add(m);maps.push(m);
   }
  }
  return maps;
 }
 function captureStats(){
  const out=[];for(const map of statMaps()){const vals={};for(const key of STAT_KEYS){const v=statGet(map,key);vals[key]=v===NO_STAT?{missing:true}:{value:v};}out.push({map,vals});}return out;
 }
 function restoreStats(snapshot){
  if(!snapshot||!snapshot.length)return 0;let changed=0;
  for(const entry of snapshot){
   const map=entry.map;if(!map)continue;
   for(const key of STAT_KEYS){
    const rec=entry.vals[key];if(!rec)continue;
    if(rec.missing){if(statGet(map,key)!==NO_STAT){statDelete(map,key);changed++;}}
    else{const cur=statGet(map,key);if(cur===NO_STAT||cur!==rec.value){statSet(map,key,rec.value);changed++;}}
   }
  }
  return changed;
 }

 function trackThrow(c,b,st,at){
  if(!b)return;
  const bs=Number(b.gmlstate);
  if(st.throw){
   if(bs===5&&b.gmlholder!=null&&b.gmlholder!==-4){st.throw.caught=true;st.passInFlight=false;}
   else if(bs===3&&Number(b.gmlholder)===-4){st.passInFlight=true;}
   else if(bs!==3&&bs!==4){st.passInFlight=false;}
   return;
  }
  if(bs!==3||Number(b.gmlholder)!==-4||Number(c.gmlkicking||0)!==0)return;
  const rawX=Number(b.gmlxthrow),rawY=Number(b.gmlythrow);
  const x=Number.isFinite(rawX)&&rawX>1?rawX:Number(b.x),y=Number.isFinite(rawY)&&rawY>1?rawY:Number(b.y);
  if(!Number.isFinite(x)||!Number.isFinite(y))return;
  const dir=Number(c.gmldrivedir)===-1?-1:1;
  const lineX=1300+Number(st.previous.spot)*20*dir;
  const offense=instances(assetRef(0x6c)),defense=instances(assetRef(0x6d));
  let qb=offense.find(p=>p&&!p.gmldead&&Number(p.gmlposition)===1)||null;
  if(!qb)qb=offense.find(p=>p&&!p.gmldead&&p.gmloffense!==false)||null;
  const linemen=offense.filter(p=>p&&!p.gmldead&&Number(p.gmlposition)===5);
  const qy=qb&&Number.isFinite(Number(qb.y))?Number(qb.y):y;
  let minY=qy-60,maxY=qy+60;
  const ys=linemen.map(p=>Number(p.y)).filter(Number.isFinite);
  if(ys.length){minY=Math.min(...ys)-22;maxY=Math.max(...ys)+22;}
  let nearest=Infinity;
  for(const d of defense){if(!d||d.gmldead||d.gmloffense)continue;const dx=Number(d.x)-x,dy=Number(d.y)-y;if(Number.isFinite(dx)&&Number.isFinite(dy))nearest=Math.min(nearest,Math.hypot(dx,dy));}
  if(!st.statsSnapshot)st.statsSnapshot=captureStats();
  const passNo=(Number(st.passCount)||0)+1;
  // A legal forward pass must be released at or behind the line of scrimmage.
  // The release point is the native gmlxthrow/gmlythrow position.
  const legal=(x-lineX)*dir<=2;
  st.throw={x,y,releaseX:x,releaseY:y,inside:qy>=minY&&qy<=maxY,pressure:nearest<=52,lineX,dir,nearestDefender:Number.isFinite(nearest)?nearest:null,at,legal,passNo,caught:false};
  st.passCount=passNo;
  if(legal){
   st.pass={released:true,legal:true,releaseX:x,releaseY:y,lineX,dir,at,passNo,caught:false};
   st.passInFlight=true;st.passTarget=null;st.dpiRolled=false;st.opiRolled=false;st.rtpRolled=false;st.ineligibleRolled=false;st.lastWr=null;st.lastDefs=null;
  }
 }
 function deadSpot(c,st,b){
  const dir=st?.dir||1;
  const bx=Number(b?.gmlxdead)>1?Number(b.gmlxdead):Number(b?.x);
  if(Number.isFinite(bx)&&bx>1)return clamp((bx-1300)/(20*dir),-49,49);
  const cur=Number(c?.gmlscrimmage);
  if(Number.isFinite(cur))return clamp(Number(c.gmlpossession)!==Number(st?.previous?.possession)?-cur:cur,-49,49);
  return null;
 }
 function foulSpotFor(st){
  const s=st?.previous;if(!s)return null;
  const dir=st?.dir||1;
  // Prefer the actual pass target; gmlxthrow is the release point, not the target.
  const target=st?.passTarget||st?.event?.restrictedReceiver;
  if(target&&typeof target==='object'&&Number.isFinite(Number(target.x)))return clamp((Number(target.x)-1300)/(20*dir),s.spot,49);
  const t=st?.throw;if(!t||!Number.isFinite(Number(t.x)))return null;
  return clamp((Number(t.x)-1300)/(20*dir),s.spot,49);
 }
 function refreshDeadEvent(c,st){
  const e=st?.event;if(!e||e.offsetting||st.grounding||st.noRefresh)return e;
  if(!e.endOfRun&&!e.spotFoul)return e;
  const cfg=root.RBUPenaltySystem?.get?.()||{league:'nfl'};
  const spot=Number.isFinite(Number(e.foulSpot))?Number(e.foulSpot):foulSpotFor(st);
  const fresh=enforceLive(e.id,st.previous,{config:cfg,endSpot:deadSpot(c,st,getBall()),foulSpot:spot,side:e.offensive?'offense':'defense'});
  if(fresh){
   if(spot!=null)fresh.foulSpot=spot;
   for(const k of ['restrictedReceiver','catchable','pushOff','postPlay','subtype','tackleContact','hitAfterThrow','releaseBeyondLine','secondForwardPass','contact','releaseSpot'])if(e[k]!==undefined)fresh[k]=e[k];
   st.event=fresh;return fresh;
  }
  return e;
 }
 function detectGrounding(c,st,b){
  const t=st&&st.throw,s=st&&st.previous;if(!t||!s||!t.pressure||t.caught)return null;
  if(Number(c.gmlpossession)!==Number(s.possession))return null;
  if(holderFromBall(b))return null;
  const state=Number(b?.gmlstate);if(state===6||state===9||state===20)return null;
  const dx=Number(b?.gmlxdead),dy=Number(b?.gmlydead);
  const x=Number.isFinite(dx)&&dx>1?dx:Number(b?.x),y=Number.isFinite(dy)&&dy>1?dy:Number(b?.y);
  if(!Number.isFinite(x)||!Number.isFinite(y))return null;
  const eligible=instances(assetRef(0x6c)).filter(p=>p&&!p.gmldead&&p.gmloffense!==false&&[2,3,4].includes(Number(p.gmlposition)));
  if(!eligible.length)return null;
  let nearest=Infinity;
  for(const p of eligible){const px=Number(p.x),py=Number(p.y);if(Number.isFinite(px)&&Number.isFinite(py))nearest=Math.min(nearest,Math.hypot(px-x,py-y));}
  if(Number.isFinite(nearest)&&nearest<=88)return null;
  const crossed=(x-t.lineX)*t.dir>=0;
  if(!t.inside&&crossed)return null;
  if((t.x-t.lineX)*t.dir>8)return null;
  return groundingEvent(s,t);
 }
 function liveResolvable(c,opts={}){
  const R=root.RBC27,g=root.global;
  if(!c||typeof R?.online!=='function'||R.online()||typeof R.controller!=='function'||R.controller()!==c)return false;
  if(g?.gmlgamepractice||c.rbExpansionSandbox||c.rbExpansionHistoricMomentId||root.RBEPracticeMode?.active?.()||root.RBURefereePresentation?.get?.()?.enabled===false)return false;
  const allowKick=!!opts.specialTeams;
  return [1,2,3].includes(Number(c.gmlstate))&&(allowKick||!c.rbLivePunt)&&!c.rbCpuTwoPointLive&&
   [0,1].includes(Number(c.gmlpossession))&&[0,1].includes(Number(c.gmlhuman_team))&&
   (allowKick||Number(c.gmlkicking||0)===0)&&!c.rbCFL&&!c.rbCfl&&!g?.gmlcfl;
 }
 // The event side is the team that committed the foul, even after a turnover.
 function humanDecision(c,st){
  const e=st?.event;
  return !!e&&!e.offsetting&&(e.side===0||e.side===1)&&1-e.side===Number(c.gmlhuman_team);
 }
 function canReviewOwnFlag(c,st){
  return !st.reviewed&&!st.event.offsetting&&st.event.side===Number(c.gmlhuman_team)&&
   !!root.RBUReplayReview?.canChallenge?.(c,st.event);
 }
 function cpuEnforce(c,st){
  if(liveState.get(c)!==st||st.resolved||!st.awaiting)return;
  const applied=resolveLive(c,true,{automatic:true,review:st.reviewKind,keepFlag:!!st.grounding});
  if(!applied?.accepted){liveState.delete(c);removePrompt();removeLiveFlag();}
 }
 function liveAllowed(c){return liveResolvable(c)&&Number(c.gmldown)>=1&&Number(c.gmldown)<=4;}

 // ---- Event-driven detection -------------------------------------------
 // Flags are only created from real gameplay evidence: pre-snap alignment and
 // movement, an airborne legal forward pass, sustained contact, a ball carrier
 // being tackled, or a kick/return that actually happened. Randomness is only
 // the frequency gate on that evidence; it never invents the event itself.
 const preWatch=new WeakMap(),preFlagState=new WeakMap();
 const clampNum=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 function isOffenseSide(p){return p?.gmloffense===true||p?.gmloffense===1;}
 function onField(p){
  if(!p||typeof p!=='object'||p.gmldead||p.visible===false)return false;
  const x=Number(p.x),y=Number(p.y);
  return Number.isFinite(x)&&x>=0&&x<=2600&&Number.isFinite(y)&&y>=0&&y<=540;
 }
 function offensePlayers(){return instances(assetRef(0x6c)).filter(p=>onField(p)&&p.gmloffense!==false&&p.gmloffense!==0);}
 function defensePlayers(){return instances(assetRef(0x6d)).filter(p=>onField(p)&&!isOffenseSide(p));}
 function eligiblePlayers(){return offensePlayers().filter(p=>[2,3,4].includes(Number(p.gmlposition)));}
 function preSnapKey(c){return [c.gmlpossession,c.gmlquarter,c.gmlsnaps,c.gmldown,c.gmlscrimmage,c.gmlyards].join('|');}
 function applyPreSnap(c,event,cfg,pk,at){
  if(!event)return null;
  c.gmlscrimmage=event.spot;c.gmldown=event.down;c.gmlyards=event.distance;
  try{if(typeof root.gml_Script_s_set_up_play==='function')root.gml_Script_s_set_up_play(c,c,true);}catch(_){}
  lastFormation.set(c,key(c));preFlagState.set(c,at+1800);preWatch.delete(c);
  const clock=clockState.get(c);if(clock){clock.signature=key(c);clock.remaining=playClockMs(cfg);clock.last=null;clock.ball=null;clock.reforming=false;clock.resumeAfter=now()+2400;}
  throwFlag(event);recorded(c,event);return event;
 }
 function preSnapTick(c,b,at,cfg,random){
  if(Number(c.gmlstate)!==2||Number(b?.gmlstate)!==0||Number(c.gmlkicking||0)!==0)return null;
  if(!supported({cont:c})||!realisticOn(cfg)||paused(c,b))return null;
  const wait=preFlagState.get(c);if(wait&&at<wait)return null;
  const pk=preSnapKey(c);let watch=preWatch.get(c);
  if(!watch||watch.pk!==pk){watch={pk,start:at,baseline:null,positions:null,settledAt:null,falseStart:null,crossed:new Map()};preWatch.set(c,watch);}
  if(at-watch.start<450)return null;
  const off=offensePlayers(),def=defensePlayers();
  if(off.length<7||!def.length)return null;
  const dir=Number(c.gmldrivedir)===-1?-1:1,lineX=1300+Number(c.gmlscrimmage)*20*dir;
  const fieldDist=(p,ref)=>(Number(p?.x)-ref)*dir;
  const snapshot=new Map();
  for(const p of off.concat(def)){const x=Number(p.x),y=Number(p.y);if(Number.isFinite(x)&&Number.isFinite(y))snapshot.set(p,{x,y});}
  // Wait for the native formation to finish moving into place. Live play
  // leftovers and formation transitions can sit near the new line of
  // scrimmage; never mistake that movement for an offside alignment. Once
  // settled, the first baseline is recorded and later movement is officiated.
  if(!watch.baseline){
   const prev=watch.positions;
   let moved=0,seen=0;
   for(const [p,pos] of snapshot){const q=prev?.get(p);if(!q)continue;seen++;moved=Math.max(moved,Math.hypot(pos.x-q.x,pos.y-q.y));}
   watch.positions=snapshot;
   if(!prev||seen<off.length+def.length-1||moved>0.75){watch.settledAt=null;return null;}
   if(watch.settledAt==null)watch.settledAt=at;
   if(at-watch.settledAt<300)return null;
   watch.baseline=new Map();
   for(const p of off){const pos=snapshot.get(p);if(pos)watch.baseline.set(p,{x:pos.x,y:pos.y});}
   return null;
  }
  const prevPos=watch.positions;
  // Too many players on either side: an objective player count.
  if(off.length>11){
   const ev=enforce('too-many-players',situation(c),{config:cfg,side:'offense'});
   if(ev)return applyPreSnap(c,ev,cfg,pk,at);
  }
  if(def.length>11){
   const ev=enforce('too-many-players',situation(c),{config:cfg,side:'defense'});
   if(ev)return applyPreSnap(c,ev,cfg,pk,at);
  }
  // Illegal formation: at least seven offensive players on the line of
  // scrimmage (linemen plus attached ends/wide receivers at the line).
  if(off.length===11){
   const onLine=off.filter(p=>{const d=fieldDist(p,lineX);return d>=-36&&d<=6&&![1,2].includes(Number(p.gmlposition));}).length;
   if(onLine<7){
    const ev=rollPreSnap('illegal-formation',cfg,c,random);
    if(ev)return applyPreSnap(c,ev,cfg,pk,at);
   }
  }
  // False start: a lineman moving clearly forward, or any offensive player
  // moving into the neutral zone. Legal lateral motion and shifts are allowed.
  // Once seen, the violation stays latched while the illegal geometry remains,
  // so a missed frequency draw cannot waive a real false start.
  let falseStart=false,moved=false;
  for(const p of off){
   const cur=snapshot.get(p),base=watch.baseline.get(p),prior=prevPos?.get(p)||base;
   if(!cur||!base||!prior)continue;
   const tickFwd=(cur.x-prior.x)*dir;
   if(Math.hypot(cur.x-prior.x,cur.y-prior.y)<0.8)continue;
   const advanced=fieldDist(cur,lineX)-fieldDist(base,lineX);
   if((Number(p.gmlposition)===5&&advanced>6&&tickFwd>0.8)||(fieldDist(cur,lineX)>0&&tickFwd>0.8)){
    watch.falseStart=String(p.id??p.gmlposition);falseStart=true;moved=true;break;
   }
  }
  if(!moved&&watch.falseStart){
   const p=off.find(x=>String(x.id??x.gmlposition)===watch.falseStart);
   const cur=p&&snapshot.get(p),base=p&&watch.baseline.get(p);
   if(cur&&base){
    const advanced=fieldDist(cur,lineX)-fieldDist(base,lineX);
    if((Number(p.gmlposition)===5&&advanced>6)||fieldDist(cur,lineX)>0)falseStart=true;
    else watch.falseStart=null;
   }else watch.falseStart=null;
  }
  watch.positions=snapshot;
  if(falseStart){
   const ev=rollPreSnap('false-start',cfg,c,random);
   if(ev)return applyPreSnap(c,ev,cfg,pk,at);
  }
  // Offside / neutral zone infraction / encroachment: only when a defender
  // is actually in the neutral zone or crosses the line. A defender aligned
  // half a yard off the ball (inside 10px) is not offside by itself. Latch
  // how each defender crossed so a missed draw cannot turn a neutral zone
  // infraction into a static offside on the next tick.
  for(const p of def){
   const cur=snapshot.get(p),prior=prevPos?.get(p);if(!cur)continue;
   const d=fieldDist(cur,lineX),priorD=prior?fieldDist(prior,lineX):null;
   const key=String(p.id??p.gmlposition)+':'+String(p.gmlposition??'');
   if(d<=-12){
    watch.crossed.delete(key);
    const ev=rollPreSnap('encroachment',cfg,c,random);
    if(ev)return applyPreSnap(c,ev,cfg,pk,at);
    continue;
   }
   if(d<0){
    let kind=watch.crossed.get(key);
    if(!kind){
     kind=(priorD!==null&&priorD>=0&&d<priorD-1.2)?'neutral-zone-infractions':'offside';
     watch.crossed.set(key,kind);
    }
    const ev=rollPreSnap(kind,cfg,c,random);
    if(ev)return applyPreSnap(c,ev,cfg,pk,at);
   }else watch.crossed.delete(key);
  }
  return null;
 }

 // Frequency gate on a real event. Returns null when settings disable the rule
 // or the weighted draw misses; never used without an event predicate.
 function rollEvent(id,cfg,c,random,mult,previous,opts={}){
  if(!cfg?.enabled||!realisticOn(cfg)||!previous)return null;
  const p=weightedChance(id,cfg,contexts(LIVE_RULES,c),mult);
  if(!(p>0))return null;
  let draw;try{draw=random();}catch(_){draw=0;}
  if(!(Number.isFinite(draw)&&draw>=0&&draw<p))return null;
  return enforceLive(id,previous,{...opts,config:cfg});
 }
 function registerEvent(c,st,event,random,at){
  if(!event||!st||st.resolved)return null;
  const cur=st.event;
  if(cur&&!cur.offsetting&&!cur.overturned){
   const sameSide=!!cur.offensive===!!event.offensive;
   if(sameSide)return null; // one accepted foul per side; keep the first
   const offenseEv=cur.offensive?cur:event,defEv=cur.offensive?event:cur;
   const off=offsettingEvent(offenseEv,defEv,st.previous);
   st.event=off;
   try{throwFlag(off);root.RBURefereePresentation?.announce?.('offsetting','',c.gmldown);}catch(_){}
   return off;
  }
  if(cur)return null;
  if(!st.statsSnapshot)st.statsSnapshot=captureStats();
  st.event=event;
  try{throwFlag(event);root.RBURefereePresentation?.announce?.(event.offsetting?'offsetting':event.id,'',c.gmldown);}catch(_){}
  return event;
 }

 // Pass flight geometry. DPI/OPI are only evaluated when the ball is in the
 // air (state 3, holder -4) after a legal forward pass from at/behind the line.
 function passFlightInfo(c,b,st,at){
  const p=st?.pass;if(!p||!p.legal||!b)return null;
  if(Number(b.gmlstate)!==3||Number(b.gmlholder)!==-4||Number(c.gmlkicking||0)!==0)return null;
  const bx=Number(b.x),by=Number(b.y);if(!Number.isFinite(bx)||!Number.isFinite(by))return null;
  if(bx<40||bx>2560||by<40||by>500)return null; // out of bounds = uncatchable
  const height=Number(b.gmlheight);if(Number.isFinite(height)&&height>95)return null;
  const speed=Number(b.gmlvelocity);if(Number.isFinite(speed)&&speed<=0.01)return null;
  const rad=(Number(b.gmldirec)||0)*Math.PI/180,ux=Math.cos(rad),uy=Math.sin(rad);
  const recs=eligiblePlayers();if(!recs.length)return null;
  let target=null,best=Infinity;
  for(const r of recs){
   const rx=Number(r.x),ry=Number(r.y);if(!Number.isFinite(rx)||!Number.isFinite(ry))continue;
   const dx=rx-p.releaseX,dy=ry-p.releaseY,proj=dx*ux+dy*uy,perp=Math.abs(dx*uy-dy*ux);
   const distBall=Math.hypot(rx-bx,ry-by),fromLine=(rx-p.lineX)*p.dir;
   if(proj<-30&&distBall>60)continue; // behind the release point
   const score=perp*0.75+distBall*0.55+Math.max(0,-proj)*2+(fromLine>=-30?0:120);
   if(score<best){best=score;target=r;}
  }
  if(!target)return null;
  const tx=Number(target.x),ty=Number(target.y),dx=tx-p.releaseX,dy=ty-p.releaseY;
  const proj=dx*ux+dy*uy,perp=Math.abs(dx*uy-dy*ux),distBall=Math.hypot(tx-bx,ty-by);
  const fromLine=(tx-p.lineX)*p.dir;
  const ballAlong=(bx-p.releaseX)*ux+(by-p.releaseY)*uy;
  const passed=ballAlong>proj+48; // ball has already flown past the receiver
  const trajectoryReach=perp<=78&&proj>=-20;
  // A catchable pass must be an airborne forward pass whose trajectory can
  // still reach an eligible receiver in the field of play.
  const catchable=trajectoryReach&&!passed&&distBall<=240&&fromLine>=-30&&best<320;
  return {target,targetScore:best,distBall,perp,fromLine,catchable,bx,by,ux,uy,ballAlong,targetAlong:proj,passed};
 }
 function detectPassInterference(c,st,b,cfg,random,at){
  const p=st.pass,info=passFlightInfo(c,b,st,at);
  if(!p||!p.legal||!info)return null;
  st.passTarget=info.target;
  if(!info.catchable)return {target:info.target,catchable:false};
  const wr=info.target,wrX=Number(wr.x),wrY=Number(wr.y),defs=defensePlayers();
  let dpi=null,opi=null;
  // Offensive pass interference: independent detector. Requires the receiver
  // to move into/through a defender away from the ball (push-off), not simply
  // tight legal coverage by the defender. Evaluate this evidence first so a
  // receiver creating contact is not mislabeled as defensive interference.
  let opiCandidate=null;
  if(!st.opiRolled&&st.lastWr){
   let cScore=Infinity;
   for(const d of defs){
    const dx=Number(d.x),dy=Number(d.y);if(!Number.isFinite(dx)||!Number.isFinite(dy))continue;
    const dist=Math.hypot(dx-wrX,dy-wrY);if(dist>16)continue;
    const distBall=Math.hypot(dx-info.bx,dy-info.by);if(distBall<=28)continue; // defender playing ball
    const vx=wrX-st.lastWr.x,vy=wrY-st.lastWr.y,moved=Math.hypot(vx,vy);
    if(moved<1.5||dist<0.01)continue;
    const into=((dx-wrX)*vx+(dy-wrY)*vy)/Math.max(1,dist);
    if(into<=1.1)continue;
    // A receiver running a route into a stationary or retreating cover man is
    // not a push-off. The defender must be visibly displaced away from the
    // receiver during the contact for OPI evidence.
    const prev=st.lastDefs?.get?.(d.id),mx=prev?dx-prev.x:0,my=prev?dy-prev.y:0;
    if(!prev||Math.hypot(mx,my)<0.9||((dx-wrX)*mx+(dy-wrY)*my)/Math.max(1,dist)<0.9)continue;
    if(dist<cScore){cScore=dist;opiCandidate=d;}
   }
  }
  // Defensive pass interference: separate detector. Requires illegal contact
  // (not playing the ball cleanly) that materially restricts the target while
  // the catchable pass is in the air. A receiver push-off takes precedence.
  let dpiCandidate=null;
  if(!st.dpiRolled&&!opiCandidate){
   let cScore=Infinity;
   for(const d of defs){
    const dx=Number(d.x),dy=Number(d.y);if(!Number.isFinite(dx)||!Number.isFinite(dy))continue;
    const distWR=Math.hypot(dx-wrX,dy-wrY);if(distWR>30)continue;
    const distBall=Math.hypot(dx-info.bx,dy-info.by);
    const playingBall=distBall<=24&&distBall+8<info.distBall; // clean play on the ball
    if(playingBall)continue;
    const engaged=distWR<=20;
    const between=((dx-wrX)*p.dir<=6)&&((info.bx-wrX)*p.dir>0);
    // Contact or a clearly material restriction. Tight legal coverage outside
    // arm's length (15-26px) is not flagged by itself.
    const material=distWR<=14||(distWR<=18&&info.distBall<=120&&between);
    if(!engaged||!material)continue;
    const score=distWR*2+distBall*0.2;
    if(score<cScore){cScore=score;dpiCandidate=d;}
   }
  }
  // Remember defender positions for push-off displacement on the next tick.
  const marks=new Map();
  for(const d of defs){const id=d.id??d.gmlposition;if(id!=null&&Number.isFinite(Number(d.x))&&Number.isFinite(Number(d.y)))marks.set(id,{x:Number(d.x),y:Number(d.y)});}
  st.lastDefs=marks;
  if(dpiCandidate){
   st.dpiRolled=true;
   const foulSpot=clamp((Number(dpiCandidate.x)-1300)/(20*p.dir),st.previous.spot,49);
   const ev=rollEvent('defensive-pass-interference',cfg,c,random,12,st.previous,{foulSpot});
   if(ev){
    ev.foulSpot=foulSpot;
    ev.restrictedReceiver=info.target.id??info.target.gmlposition??null;
    ev.catchable=true;dpi=ev;
   }
  }else if(opiCandidate&&!st.opiRolled){
   st.opiRolled=true;
   const ev=rollEvent('offensive-pass-interference',cfg,c,random,20,st.previous,{});
   if(ev){ev.foulSpot=info.fromLine;ev.pushOff=true;ev.restrictedReceiver=info.target.id??info.target.gmlposition??null;ev.catchable=true;opi=ev;}
  }
  if(Number.isFinite(wrX)&&Number.isFinite(wrY))st.lastWr={x:wrX,y:wrY};
  return {target:info.target,catchable:true,dpi,opi};
 }
 // Offensive holding: a blocker is beaten (the defender has penetrated closer
 // to the ball carrier) and the blocker is still engaged from behind. A normal
 // block in front of the defender is legal and never rolled.
 function detectBlockingHolding(c,st,b,holder,cfg,random,at){
  const blockers=offensePlayers().filter(p=>[5,2,3].includes(Number(p.gmlposition))&&p!==holder);
  const defs=defensePlayers();
  const hx=Number(holder?.x),hy=Number(holder?.y);if(!Number.isFinite(hx)||!Number.isFinite(hy))return null;
  let pair=null,min=Infinity;
  for(const o of blockers){
   const ox=Number(o.x),oy=Number(o.y);if(!Number.isFinite(ox)||!Number.isFinite(oy))continue;
   const oCarrier=Math.hypot(ox-hx,oy-hy);
   for(const d of defs){
    const dx=Number(d.x),dy=Number(d.y);if(!Number.isFinite(dx)||!Number.isFinite(dy))continue;
    const dist=Math.hypot(ox-dx,oy-dy);if(dist>22)continue;
    const dCarrier=Math.hypot(dx-hx,dy-hy);
    if(dCarrier+4>oCarrier)continue; // defender has not beaten the blocker
    if(dist<min){min=dist;pair={o,d};}
   }
  }
  if(!pair){st.hold=null;return null;}
  const key=String(pair.o.id??pair.o.gmlposition)+':'+String(pair.d.id??pair.d.gmlposition);
  if(!st.hold||st.hold.key!==key){st.hold={key,since:at};return null;}
  if(st.holdRolled||at-st.hold.since<180)return null;
  st.holdRolled=true;
  const ev=rollEvent('offensive-holding',cfg,c,random,14,st.previous,{});
  if(ev){const dir=st.dir||1;ev.foulSpot=clamp((Number(pair.o.x)-1300)/(20*dir),st.previous.spot,49);ev.contact='beaten-block';}
  return ev;
 }
 // Defensive holding and illegal contact are separate sustained-contact
 // detectors that only run before the throw while the quarterback holds the
 // ball: holding within five yards, illegal contact beyond five yards.
 function detectOffBallContact(c,st,b,holder,cfg,random,at){
  const dir=st.dir||1,lineX=1300+Number(st.previous.spot)*20*dir;
  if((Number(holder.x)-lineX)*dir>10)return null; // past the line: run/scramble
  const recs=eligiblePlayers(),defs=defensePlayers();
  if(!recs.length||!defs.length)return null;
  // NCAA and high school do not have a separate illegal-contact foul; a
  // defender restricting a receiver beyond five yards is defensive holding.
  const downfieldId=effectiveRule('illegal-contact',LIVE_RULES,cfg,eraYear(cfg,leagueOf(cfg)))?'illegal-contact':'defensive-holding';
  for(const r of recs){
   const rx=Number(r.x),ry=Number(r.y);if(!Number.isFinite(rx)||!Number.isFinite(ry))continue;
   const wrFwd=(rx-lineX)*dir;
   for(const d of defs){
    const dx=Number(d.x),dy=Number(d.y);if(!Number.isFinite(dx)||!Number.isFinite(dy))continue;
    if(Math.hypot(dx-rx,dy-ry)>22)continue;
    const key=String(r.id??r.gmlposition)+'/'+String(d.id??d.gmlposition);
    const seen=st.contacts.get(key),away=Math.hypot(dx-rx,dy-ry);
    if(away>14)continue;
    if(!seen){st.contacts.set(key,{since:at,rx,ry,dx:Number(d.x),dy:Number(d.y)});continue;}
    if(at-seen.since<160)continue;
    // Proximity alone is legal coverage. Defensive holding/illegal contact
    // requires active restriction: the defender closes on the receiver or
    // holds him while the receiver tries to move. Static or stride-for-stride
    // coverage is not flagged.
    const progress=(rx-seen.rx)*dir;
    const prevDist=Math.hypot(seen.dx-seen.rx,seen.dy-seen.ry);
    const recMoved=Math.hypot(rx-seen.rx,ry-seen.ry),defMoved=Math.hypot(dx-seen.dx,dy-seen.dy);
    const restricted=away<prevDist-0.4||(recMoved>=0.6&&defMoved>=recMoved*1.2)||(recMoved<0.6&&defMoved>=0.8&&away<=prevDist);
    if(away>12||progress>=6||!restricted){st.contacts.set(key,{since:at,rx,ry,dx:Number(d.x),dy:Number(d.y)});continue;}
    if(wrFwd>100&&downfieldId==='illegal-contact'){
     if(st.icRolled)continue;
     st.icRolled=true;
     const ev=rollEvent('illegal-contact',cfg,c,random,10,st.previous,{});
     if(ev){ev.contact='downfield';return ev;}
    }else{
     if(st.dhRolled)continue;
     st.dhRolled=true;
     const ev=rollEvent('defensive-holding',cfg,c,random,10,st.previous,{});
     if(ev){ev.contact='held';return ev;}
    }
   }
  }
  return null;
 }
 // Post-play / tackle fouls. Require a live ball carrier who was actually
 // tackled (or a score that changed) and a defender in contact at the tackle.
 function detectDeadBallEvents(c,st,b,cfg,random,at){
  if(st.deadDone||st.event)return null;
  st.deadDone=true;
  const snapScore=Array.isArray(st.snapshot?.score)?st.snapshot.score:null;
  const curScore=Array.isArray(c.gmlteam_score)?c.gmlteam_score:null;
  const scoreChanged=!!(snapScore&&curScore&&(Number(snapScore[0])!==Number(curScore[0])||Number(snapScore[1])!==Number(curScore[1])));
  const incomplete=!!(st.throw&&!st.throw.caught);
  const carrier=st.lastCarrier;
  const samePossession=Number(c.gmlpossession)===Number(st.previous.possession);
  const isTackle=!!(carrier&&carrier.offense&&!incomplete&&samePossession);
  let nearest=Infinity,closest=null;
  if(isTackle&&Number.isFinite(Number(carrier?.x))&&Number.isFinite(Number(carrier?.y))){
   for(const d of defensePlayers()){
    const dist=Math.hypot(Number(d.x)-Number(carrier.x),Number(d.y)-Number(carrier.y));if(dist<nearest){nearest=dist;closest=d;}
   }
  }
  const contact=isTackle&&closest&&Number.isFinite(nearest)&&nearest<=34;
  // A normal tackle already has a defender in contact as the play dies. Only
  // a defender who was clearly outside contact at the previous live tick and
  // drives into the carrier after the dead-ball tick is a late hit. Face mask,
  // horse collar, targeting and celebration calls need animation evidence
  // the native game does not expose, so they stay manual instead of rolling
  // on every tackle.
  let movedToward=0,prevDist=Infinity;
  if(contact&&nearest>0.01){
   const prev=st.defPrev?.get?.(closest.id??closest.gmlposition);
   if(prev){
    prevDist=Math.hypot(Number(prev.x)-Number(carrier.x),Number(prev.y)-Number(carrier.y));
    const dx=Number(closest.x)-prev.x,dy=Number(closest.y)-prev.y;movedToward=(dx*(Number(carrier.x)-Number(closest.x))+dy*(Number(carrier.y)-Number(closest.y)))/nearest;
   }
  }
  if(contact&&prevDist>36&&movedToward>=2.5&&!st.personalRolled){
   st.personalRolled=true;
   const endSpot=deadSpot(c,st,b);
   const ev=rollEvent('unnecessary-roughness',cfg,c,random,10,st.previous,{endSpot,side:'defense'});
   if(ev){ev.postPlay=true;ev.subtype='late-hit';ev.tackleContact=true;return ev;}
  }
  return null;
 }

 function liveTick(c,random=Math.random,at=now()){
  try{
   c=c||root.RBC27?.controller?.();const cfg=root.RBUPenaltySystem?.get?.(),b=getBall();
   if(!c||!b||!cfg?.enabled||cfg.league==='cfl'){return null;}
   if(!realisticOn(cfg)){liveState.delete(c);return null;}
   const state=Number(c.gmlstate),bs=Number(b.gmlstate);
   if(state===2)observeKick(c);
   let st=liveState.get(c);
   // Dead-ball / pre-snap reset. An unresolved foul never carries into the
   // next formation: drop its prompt, flag and state immediately.
   if(state===2&&bs===0){
    if(st){if(st.event||st.awaiting){removePrompt();removeLiveFlag();}liveState.delete(c);st=null;}
    if(Number(c.gmlkicking||0)===0){
     if(!supported({cont:c}))return null;
     return preSnapTick(c,b,at,cfg,random);
    }
    return null;
   }
   const liveStates=[1,2,3,5,9,13,19],deadNow=state!==2||!liveStates.includes(bs);
   if(state===2&&liveStates.includes(bs)){
    if(st&&st.event&&!st.resolved){
     // Keep reading the flight of the ball so a pending DPI/foul can use the
     // actual target spot when the play ends. No second foul is created.
     trackThrow(c,b,st,at);
     if(st.throw&&bs===5&&b.gmlholder!=null&&b.gmlholder!==-4)st.throw.caught=true;
     st.phase='live';st.lastBallState=bs;
     return null;
    }
    if(!liveAllowed(c)||Number(c.gmldown)<1||Number(c.gmldown)>4){liveState.delete(c);return null;}
    const snapId=Number(c.gmlsnaps),snapKey=Number.isFinite(snapId)?snapId:null;
    if(!st||(snapKey===null?st.dead:st.snapId!==snapKey)){
     if(st&&(st.event||st.awaiting)){removePrompt();removeLiveFlag();}
     st={snapId:snapKey,phase:'live',dead:false,previous:situation(c),event:null,resolved:false,awaiting:false,
      grounding:false,throw:null,pass:null,passCount:0,passInFlight:false,passTarget:null,
      dpiRolled:false,opiRolled:false,rtpRolled:false,illegalRolled:false,secondPassRolled:false,ineligibleRolled:false,
      holdRolled:false,hold:null,dhRolled:false,icRolled:false,contacts:new Map(),
      personalRolled:false,uscRolled:false,deadDone:false,deadAt:0,lastCarrier:null,carrier:null,
      lastWr:null,lastDefs:null,defPrev:null,lastHolder:0,lastBallState:null,reviewed:false,snapshot:snap(c),statsSnapshot:null,
      dir:Number(c.gmldrivedir)===-1?-1:1};
     liveState.set(c,st);
    }
    const hadEvent=!!st.event,prevBallState=st.lastBallState;
    // A second forward pass in the same snap is an actual illegal-pass event.
    if(bs===3&&Number(b.gmlholder)===-4&&prevBallState!==3&&st.throw&&st.throw.passNo>=1&&st.throw.at!==at&&!st.secondPass&&(st.throw.caught||prevBallState===5||prevBallState===4)){
     st.secondPass={at,x:Number(b.gmlxthrow)||Number(b.x),y:Number(b.gmlythrow)||Number(b.y)};
    }
    trackThrow(c,b,st,at);
    if(st.throw&&bs===5&&b.gmlholder!=null&&b.gmlholder!==-4){st.throw.caught=true;st.passInFlight=false;}
    // Locate the live ball carrier for contact and post-play detection.
    let holder=null;
    if(bs===5){
     holder=holderFromBall(b);
     if(!holder){
      let best=Infinity;
      for(const p of offensePlayers().concat(defensePlayers())){const dist=Math.hypot(Number(p.x)-Number(b.x),Number(p.y)-Number(b.y));if(dist<best&&dist<32){best=dist;holder=p;}}
     }
    }
    const offNow=offensePlayers();
    if(holder){
     const hx=Number(holder.x),hy=Number(holder.y);
     const holderOff=offNow.includes(holder)||isOffenseSide(holder)||holder.gmloffense!==0&&holder.gmloffense!==false&&Number(holder.gmlposition)>=1&&Number(holder.gmlposition)<=11&&!defensePlayers().includes(holder);
     st.lastCarrier={p:holder,id:holder.id,x:Number.isFinite(hx)?hx:null,y:Number.isFinite(hy)?hy:null,pos:Number(holder.gmlposition),offense:holderOff};
     if(st.throw&&st.throw.caught)st.throw.carrier=st.lastCarrier;
     st.lastHolder=holder.id??holder.gmlposition??0;
    }
    if(!st.event){
     // Illegal forward pass: release point beyond the line, or a second throw.
     if(st.throw&&!st.throw.legal&&!st.illegalRolled){
      st.illegalRolled=true;
      // Clear beyond-the-line release: objective foul, so default frequency
      // calls it most of the time instead of hiding it behind a tiny roll.
      const ev=rollEvent('illegal-forward-pass',cfg,c,random,6000,st.previous,{});
      if(ev){ev.foulSpot=clamp((st.throw.x-1300)/(20*st.throw.dir),st.previous.spot,49);ev.releaseBeyondLine=true;registerEvent(c,st,ev,random);}
     }
     if(st.secondPass&&!st.secondPassRolled&&!st.event){
      st.secondPassRolled=true;
      const ev=rollEvent('illegal-forward-pass',cfg,c,random,6000,st.previous,{});
      if(ev){ev.secondForwardPass=true;registerEvent(c,st,ev,random);}
     }
     // Ineligible receiver downfield is evaluated at the legal pass release.
     if(!st.event&&st.pass&&st.throw?.passNo===1&&!st.ineligibleRolled&&bs===3){
      st.ineligibleRolled=true;
      const dir=st.pass.dir,lineX=st.pass.lineX;
      if(offNow.some(p=>Number(p.gmlposition)===5&&(Number(p.x)-lineX)*dir>100)){
       const ev=rollEvent('ineligible-receiver-downfield',cfg,c,random,1500,st.previous,{});
       if(ev)registerEvent(c,st,ev,random);
      }
     }
     // Pass flight checks: roughing the passer, DPI and OPI. DPI/OPI require a
     // legal forward pass already released and the ball still airborne.
     if(!st.event&&bs===3&&Number(b.gmlholder)===-4&&st.pass&&st.throw?.passNo===1){
      if(!st.rtpRolled){
       const qb=offNow.find(p=>Number(p.gmlposition)===1);
       if(qb){
        let nearest=Infinity;
        for(const d of defensePlayers()){const dist=Math.hypot(Number(d.x)-Number(qb.x),Number(d.y)-Number(qb.y));if(dist<nearest)nearest=dist;}
        // Contact with the passer at/after release, not mere pressure: the
        // nearest defender must be within 18px (about one yard).
        if(nearest<=18){
         st.rtpRolled=true;
         const ev=rollEvent('roughing-the-passer',cfg,c,random,25,st.previous,{});
         if(ev){ev.hitAfterThrow=true;registerEvent(c,st,ev,random);}
        }
       }else st.rtpRolled=true;
      }
      if(!st.event){
       const pi=detectPassInterference(c,st,b,cfg,random,at);
       if(pi&&pi.dpi)registerEvent(c,st,pi.dpi,random,at);
       if(pi&&pi.opi&&(!st.event||st.event.offensive))registerEvent(c,st,pi.opi,random,at);
      }
     }
     // Live held-ball contact before the throw / during a run.
     if(!st.event&&bs===5&&holder){
      const carrierInfo=st.lastCarrier;
      if(carrierInfo&&carrierInfo.offense){
       // Both independent detectors run on the same tick; if one foul exists
       // on each side, registerEvent combines them into offsetting penalties.
       const holdEv=detectBlockingHolding(c,st,b,holder,cfg,random,at);
       const contactEv=(Number(holder.gmlposition)===1&&!st.throw)?detectOffBallContact(c,st,b,holder,cfg,random,at):null;
       if(holdEv)registerEvent(c,st,holdEv,random,at);
       if(contactEv)registerEvent(c,st,contactEv,random,at);
      }
     }
    }
    const marks=new Map();
    for(const d of defensePlayers()){const id=d.id??d.gmlposition;if(id!=null&&Number.isFinite(Number(d.x))&&Number.isFinite(Number(d.y)))marks.set(id,{x:Number(d.x),y:Number(d.y)});}
    st.defPrev=marks;
    st.lastBallState=bs;
    return !hadEvent&&st.event?st.event:null;
   }
   if(!st)return null;
   if(deadNow&&!st.dead){st.phase='dead';st.deadAt=at;}
   if(deadNow&&!st.event&&!st.grounding&&st.throw&&cfg.grounding!==false&&Number(c.gmlkicking||0)===0){
    const event=detectGrounding(c,st,b);
    if(event){
     // Grounding uses the same live-flag and decision path as every other
     // live foul. The CPU accepts an offensive foul against the human offense;
     // the human defense can accept or decline a CPU offense grounding.
     st.grounding=true;st.phase='dead';
     registerEvent(c,st,event,random,at);
    }
   }
   // Post-play / tackle contact fouls. Only real tackles or scoring plays
   // create these; they are checked once per dead ball.
   if(deadNow&&!st.event&&!st.grounding&&!st.deadDone){
    const post=detectDeadBallEvents(c,st,b,cfg,random,at);
    if(post)registerEvent(c,st,post,random,at);
   }
   if(st.event&&!st.resolved&&!st.awaiting&&deadNow){
    st.phase='dead';st.awaiting=true;
    const clock=clockState.get(c);if(clock)clock.last=null;
    if(st.event.offsetting){
     const applied=resolveLive(c,true,{automatic:true,offsetting:true});
     if(applied&&applied.accepted)return applied.event;
     st.resolved=false;st.awaiting=true;
     liveState.delete(c);removeLiveFlag();
     return st.event;
    }
    refreshDeadEvent(c,st);
    try{
     const boothInfo=st.reviewed?null:root.RBUBoothReview?.shouldReview?.(c,st.event,st.snapshot);
     if(boothInfo&&root.RBUReplayReview?.review){
      const rev=startReview(c,st,'booth',{...boothInfo,rng:random});
      if(rev?.ok){
       if(rev.overturned){const result=resolveLive(c,false,{overturned:true,review:'booth'});return {...st.event,review:rev,result};}
       const applied=resolveLive(c,true,{automatic:true,review:'booth'});
       if(applied&&applied.accepted)return applied.event;
       st.resolved=false;st.awaiting=true;
      }
     }
    }catch(e){root.console?.warn?.('[Expansion booth review]',e);}
    // A challenge disputes a ruling. It never transfers the opponent's choice.
    try{
     if((humanDecision(c,st)||canReviewOwnFlag(c,st))&&promptDecision(c,st))return st.event;
    }catch(e){root.console?.warn?.('[Expansion live penalty prompt]',e);}
    cpuEnforce(c,st);
    return st.event;
   }
   if(deadNow)st.dead=true;
   return null;
  }catch(_){return null;}
 }
 function resolveLive(c,accept=true,opts={}){
  const st=c&&liveState.get(c);if(!st?.event)return null;
  if(st.resolved)return {accepted:st.lastAccepted===true,event:st.event,alreadyResolved:true,overturned:st.lastAccepted===false&&!!st.lastOverturned};
  if(!st.awaiting)return null;
  st.resolved=true;st.awaiting=false;removePrompt();if(!opts.keepFlag)removeLiveFlag();
  let e=st.event;
  if(accept&&!st.grounding){const refreshed=refreshDeadEvent(c,st);if(refreshed)e=refreshed;}
  if(accept){
   const automatic=!!opts.automatic;
   if(!liveResolvable(c,{specialTeams:!!st.specialTeams})||typeof root.gml_Script_s_set_up_play!=='function'){
    st.resolved=false;st.awaiting=true;if(!automatic){try{promptDecision(c,st);}catch(_){}}
    return {accepted:false,error:'reform-unavailable',event:e,review:opts.review||null};
   }
   const before={spot:Number(c.gmlscrimmage),down:Number(c.gmldown),distance:Number(c.gmlyards),possession:Number(c.gmlpossession),kicking:Number(c.gmlkicking)||0,xScrim:c.gmlx_scrim,xYards:c.gmlx_yards};
   const next=e.accept||{};
   const afterScore=Array.isArray(c.gmlteam_score)?c.gmlteam_score.map(v=>Number(v)||0):null;
   const afterClock={quarter:Number(c.gmlquarter),minutes:Number(c.gmlminutes),seconds:Number(c.gmlseconds)};
   const statsAfter=captureStats();
   const snap=st.snapshot||{};
   let nullifiedScore=false,clockRestored=false,statsRestoredCount=0;
   if(Number.isFinite(Number(next.possession)))c.gmlpossession=Number(next.possession);
   c.gmlscrimmage=next.spot;c.gmldown=next.down;c.gmlyards=next.distance;
   if(st.specialTeams){c.gmlkicking=0;c.rbLivePunt=null;}
   const dir=Number(c.gmldrivedir)===-1?-1:1;
   c.gmlx_scrim=1300+next.spot*20*dir;c.gmlx_yards=c.gmlx_scrim+next.distance*20*dir;
   // An accepted foul nullifies any score from this play (including a
   // touchdown or defensive score) and resets the clock to the snap. Mutate
   // the existing score array in place so native UI references stay attached.
   const writeScore=vals=>{if(!Array.isArray(vals))return;if(Array.isArray(c.gmlteam_score)){c.gmlteam_score[0]=Number(vals[0])||0;c.gmlteam_score[1]=Number(vals[1])||0;}else c.gmlteam_score=[Number(vals[0])||0,Number(vals[1])||0];};
   const snapScore=Array.isArray(snap.score)?snap.score:null;
   if(snapScore&&afterScore&&(Number(afterScore[0])!==Number(snapScore[0])||Number(afterScore[1])!==Number(snapScore[1]))){
    writeScore(snapScore);nullifiedScore=true;
    if(Number.isFinite(Number(snap.seconds))){c.gmlminutes=Math.floor(Number(snap.seconds)/60);c.gmlseconds=Number(snap.seconds)%60;clockRestored=true;}
    if(Number.isFinite(Number(snap.quarter))&&Number(snap.quarter)>=1){c.gmlquarter=Number(snap.quarter);clockRestored=true;}
   }
   let statsRestored=false;
   try{statsRestoredCount=restoreStats(st.statsSnapshot);statsRestored=statsRestoredCount>0;}catch(_){}
   try{root.gml_Script_s_set_up_play(c,c,true);}catch(err){
    c.gmlscrimmage=before.spot;c.gmldown=before.down;c.gmlyards=before.distance;c.gmlpossession=before.possession;c.gmlkicking=before.kicking;
    if(before.xScrim!==undefined)c.gmlx_scrim=before.xScrim;if(before.xYards!==undefined)c.gmlx_yards=before.xYards;
    if(afterScore)writeScore(afterScore);
    if(Number.isFinite(afterClock.quarter))c.gmlquarter=afterClock.quarter;
    if(Number.isFinite(afterClock.minutes))c.gmlminutes=afterClock.minutes;
    if(Number.isFinite(afterClock.seconds))c.gmlseconds=afterClock.seconds;
    try{restoreStats(statsAfter);}catch(_){}
    st.resolved=false;st.awaiting=true;
    root.console?.warn?.('[Expansion live penalty] Unable to reform',err);
    if(!automatic){try{promptDecision(c,st);}catch(_){}}
    return {accepted:false,error:'reform-failed',event:e,review:opts.review||null};
   }
   lastFormation.set(c,key(c));
   const clock=clockState.get(c);if(clock){clock.signature=key(c);clock.remaining=playClockMs(root.RBUPenaltySystem?.get?.());clock.last=null;clock.ball=null;clock.resumeAfter=now()+2400;}
   st.lastAccepted=true;st.lastOverturned=false;
   const acceptedPossession=Number.isFinite(Number(next.possession))?Number(next.possession):e.possession;
   const record={...e,accepted:true,declined:false,automatic:!!opts.automatic,review:opts.review||null,spot:next.spot,down:next.down,distance:next.distance,possession:acceptedPossession,nullifiedScore,clockRestored,statsRestored,statsRestoredCount,offsetting:!!(e.offsetting||opts.offsetting)};
   recorded(c,record);liveState.delete(c);
   return {accepted:true,event:e,review:opts.review||null,nullifiedScore,clockRestored,statsRestoredCount,record};
  }
  const overturned=!!opts.overturned;
  st.lastAccepted=false;st.lastOverturned=overturned;
  recorded(c,{...e,accepted:false,declined:!overturned,overturned,review:opts.review||null,spot:e.spot,down:e.down,distance:e.distance});
  liveState.delete(c);
  return {accepted:false,overturned,event:e,review:opts.review||null};
 }
 function recorded(c,event){
  const cfg=root.RBUPenaltySystem?.get?.()||{};
  const item={...event,quarter:Number(c.gmlquarter),minutes:Number(c.gmlminutes),seconds:Number(c.gmlseconds)};
  const list=history.get(c)||[];list.push(item);if(list.length>200)list.shift();history.set(c,list);
  if(!item.review){try{display(item);}catch(_){}}
  try{root.RBUBroadcastEvents?.recordPresentation?.({kind:'penalty',side:item.side,quarter:item.quarter,score:c.gmlteam_score,detail:announce(item),data:{yards:item.yards,accepted:item.accepted,declined:item.declined,overturned:!!item.overturned,automatic:!!item.automatic,review:item.review||null,lossOfDown:!!item.lossOfDown,turnoverOnDowns:!!item.turnoverOnDowns,autoFirst:!!item.firstDown,spot:item.spot,down:item.down,offsetting:!!item.offsetting,offenseFoul:item.offense?.label||null,defenseFoul:item.defense?.label||null,nullifiedScore:!!item.nullifiedScore,statsRestored:!!item.statsRestored,ejection:!!item.ejection,specialTeams:!!item.specialTeams,recordedOnly:!!item.recordedOnly,league:leagueOf(cfg),eraYear:eraYear(cfg)}});}catch(_){}
  try{root.RBUEngineHooks?.emit?.('penalty.enforced',item);}catch(_){}
 }
 // Atomic special-teams resolution. Native play modules call this before they
 // apply a punt, field-goal or kick-return result. The engine rolls once, keeps
 // the rule set to that phase, records the foul and either enforces it through
 // one formation setup or returns handled:false so native keeps the result.
 const SPECIAL_RULES_BY_KIND={
  punt:new Set(['roughing-the-kicker','running-into-kicker','leaping','fair-catch-interference','holding-st','illegal-block','illegal-touching-st','illegal-block-in-back','face-mask','horse-collar','targeting','unnecessary-roughness','unsportsmanlike-conduct']),
  'field-goal':new Set(['roughing-the-kicker','running-into-kicker','leaping','holding-st','illegal-block','illegal-block-in-back','face-mask','horse-collar','targeting','unnecessary-roughness','unsportsmanlike-conduct']),
  'kick-return':new Set(['holding-st','illegal-block','illegal-touching-st','illegal-block-in-back','face-mask','horse-collar','targeting','unnecessary-roughness','unsportsmanlike-conduct'])
 };
 const specialTeamsDone=new WeakMap();
 const kickWatch=new WeakMap();
 function resetSpecialTeams(c){
  if(!c)return;
  if(c.alarm){c.alarm[0]=0;if(c.alarm.length>1)c.alarm[1]=0;}
  if(root.global)root.global.gmlreplay_do=false;
 }
 function kickKind(c){
  if(c?.rbLivePunt)return 'punt';
  const k=Number(c?.gmlkicking||0);
  if(k===1)return 'field-goal';
  if(k===2)return 'extra-point';
  if(k===3||Number(c?.gmldown)===99)return 'kick-return';
  return null;
 }
 function kickSignature(c,kind){
  if(kind==='punt'){const tx=c.rbLivePunt||{};return [kind,Number(tx.started)||0,Number(tx.kickingTeam)||0,Number(tx.spot)||0,Number(c.gmlsnaps)||0].join(':');}
  if(kind==='field-goal')return [kind,Number(c.gmlkicks)||0,Number(c.gmlpossession)||0,Number(c.gmlscrimmage)||0,Number(c.gmldown)||0,Number(c.gmlsnaps)||0].join(':');
  return [kind,Number(c.gmlquarter)||0,Number(c.gmlsnaps)||0].join(':');
 }
 // Snapshot player stats once when a kick starts, before native return/tackle
 // or scoring code can credit them. Clean snaps never touch stat maps.
 function observeKick(c){
  const kind=kickKind(c);
  if(!kind||kind==='extra-point'){kickWatch.delete(c);return;}
  const signature=kickSignature(c,kind),at=Date.now();let prev=kickWatch.get(c);
  if(!prev||prev.kind!==kind||prev.signature!==signature){
   prev={kind,signature,at,statsSnapshot:captureStats(),kicked:false,kicker:null,contact:undefined};
   kickWatch.set(c,prev);
  }
  prev.at=at;
  try{
   const b=getBall(),bs=Number(b?.gmlstate);
   if(bs===3||bs===4){
    prev.kicked=true;
    if(!prev.kicker){
     let best=Infinity,candidate=null;
     for(const p of offensePlayers()){
      const dist=Math.hypot(Number(p.x)-Number(b.x),Number(p.y)-Number(b.y));
      if(dist<best&&dist<=110){best=dist;candidate=p;}
     }
     if(candidate)prev.kicker=candidate;
    }
   }
   // Latch only real contact (within about a yard); a clean kick leaves this
   // undefined so it can never open the special-teams frequency gate.
   if(prev.kicker&&prev.contact!==true){
    const kx=Number(prev.kicker.x),ky=Number(prev.kicker.y);let nearest=Infinity;
    for(const d of defensePlayers()){const dist=Math.hypot(Number(d.x)-kx,Number(d.y)-ky);if(dist<nearest)nearest=dist;}
    if(Number.isFinite(nearest)&&nearest<=24)prev.contact=true;
   }
  }catch(_){}
 }
 function specialTeamsSnapshot(c,previous){
  return {...snap(c),possession:Number(previous.possession),spot:Number(previous.spot),down:Number(previous.down),distance:Number(previous.distance)};
 }
 // Special-teams flags need a real event just like scrimmage flags. Only
 // kicker contact observed during the kick, or a beaten blocker on a return,
 // opens the frequency gate; clean kicks and clean blocks never roll.
 function specialTeamsBlockEvidence(c,kind){
  if(kind==='field-goal')return false;
  const b=getBall();if(!b)return false;
  const bx=Number(b.gmlxdead)>1?Number(b.gmlxdead):Number(b.x);
  const by=Number(b.gmlydead)>1?Number(b.gmlydead):Number(b.y);
  if(!Number.isFinite(bx)||!Number.isFinite(by))return false;
  const offense=offensePlayers(),defense=defensePlayers();
  if(offense.length<3||defense.length<3)return false;
  let carrier=null,best=Infinity;
  for(const p of offense){
   const x=Number(p.x),y=Number(p.y);if(!Number.isFinite(x)||!Number.isFinite(y))continue;
   const dist=Math.hypot(x-bx,y-by);if(dist<best&&dist<=90){best=dist;carrier=p;}
  }
  if(!carrier)return false;
  const cx=Number(carrier.x),cy=Number(carrier.y);
  for(const o of offense){
   if(o===carrier)continue;
   const ox=Number(o.x),oy=Number(o.y);if(!Number.isFinite(ox)||!Number.isFinite(oy))continue;
   // Blocking evidence only counts linemen, backs and tight ends near the
   // returner; a covered wide receiver far downfield is not a return block.
   if(![5,2,3].includes(Number(o.gmlposition)))continue;
   const oCarrier=Math.hypot(ox-cx,oy-cy);if(oCarrier>100)continue;
   for(const d of defense){
    const dx=Number(d.x),dy=Number(d.y);if(!Number.isFinite(dx)||!Number.isFinite(dy))continue;
    if(Math.hypot(ox-dx,oy-dy)>22)continue;
    const dCarrier=Math.hypot(dx-cx,dy-cy);
    if(dCarrier+4<=oCarrier)return true;
   }
  }
  return false;
 }
 function specialTeamsEvidence(c,kind,allowed){
  const rules=new Set();
  const kickObs=kickWatch.get(c);
  if(kickObs&&kickObs.kind===kind&&kickObs.contact===true){
   if(allowed.has('roughing-the-kicker'))rules.add('roughing-the-kicker');
   if(allowed.has('running-into-kicker'))rules.add('running-into-kicker');
  }
  if(specialTeamsBlockEvidence(c,kind)){
   for(const id of ['holding-st','illegal-block','illegal-block-in-back'])if(allowed.has(id)&&baseRule(id))rules.add(id);
  }
  return rules;
 }
 function resolveSpecialTeams(c,opts={}){
  try{
   c=c||root.RBC27?.controller?.();
   if(!c)return {handled:false,rolled:false,reason:'no-controller'};
   const cfg=root.RBUPenaltySystem?.get?.()||{};
   if(!cfg.enabled||!realisticOn(cfg)||leagueOf(cfg)==='cfl')return {handled:false,rolled:false,reason:'disabled'};
   const R=root.RBC27,g=root.global;
   if(typeof R?.online!=='function'||R.online()||typeof R.controller!=='function'||R.controller()!==c)return {handled:false,rolled:false,reason:'inactive'};
   if(g?.gmlgamepractice||c.rbExpansionSandbox||c.rbExpansionHistoricMomentId||root.RBEPracticeMode?.active?.()||root.RBUExhibitionYearUI?.momentStatus?.()||root.RBURefereePresentation?.get?.()?.enabled===false)return {handled:false,rolled:false,reason:'inactive'};
   if(c.rbCFL||c.rbCfl||g?.gmlcfl)return {handled:false,rolled:false,reason:'cfl'};
   const kind=String(opts.kind||''),allowed=SPECIAL_RULES_BY_KIND[kind];
   if(!allowed)return {handled:false,rolled:false,reason:'kind'};
   const pv=opts.previous||{},spot=Number(pv.spot),maxDistance=Math.max(1,50-spot);
   const previous={spot,down:Number(pv.down),distance:Math.min(Number(pv.distance),maxDistance),possession:Number(pv.possession)};
   if(!validSituation(previous))return {handled:false,rolled:false,reason:'situation'};
   // Validate support before any roll or native cleanup. A failed special-teams
   // hook must leave the native result and live state untouched.
   if(!liveResolvable(c,{specialTeams:true})||typeof root.gml_Script_s_set_up_play!=='function')
    return {handled:false,rolled:false,reason:'reform-unavailable'};
   const playKey=String(opts.key||[kind,previous.spot,previous.down,previous.distance,previous.possession,c.gmlquarter,c.gmlminutes,c.gmlseconds,c.gmlkicks,c.gmlsnaps].join('|'));
   // A play already rolled (handled or missed) cannot roll again. Checking this
   // before evidence also makes a repeat call after cleanup report duplicate
   // rather than no-evidence.
   const done=specialTeamsDone.get(c),at=Date.now();
   if(done&&done.key===playKey&&at-done.at<1500)return {handled:false,rolled:false,event:null,duplicate:true,key:playKey};
   const evidence=specialTeamsEvidence(c,kind,allowed);
   if(!evidence.size)return {handled:false,rolled:false,event:null,reason:'no-evidence',key:playKey};
   specialTeamsDone.set(c,{key:playKey,at});
   const random=typeof opts.random==='function'?opts.random:Math.random;
   const event=rollLive(previous,cfg,contexts(LIVE_RULES,c),random,{specialTeams:true,allowedRules:evidence,multipliers:SPECIAL_TEAMS_MULT});
   if(!event)return {handled:false,rolled:true,event:null,key:playKey};
   event.specialTeams=true;
   const watch=kickWatch.get(c);
   const statsSnapshot=opts.statsSnapshot||(watch&&watch.kind===kind&&Date.now()-watch.at<60000?watch.statsSnapshot:captureStats());
   kickWatch.delete(c);
   const pre={kicking:Number(c.gmlkicking)||0,livePunt:c.rbLivePunt||null,dir:c.gmldrivedir,alarm0:c.alarm?c.alarm[0]:undefined,replay:!!root.global?.gmlreplay_do};
   if(typeof opts.beforeApply==='function'){
    try{opts.beforeApply(c,event);}catch(e){root.console?.warn?.('[Expansion special teams cleanup]',e);}
   }
   const st={event,previous,snapshot:opts.snapshot||specialTeamsSnapshot(c,previous),statsSnapshot,
    awaiting:true,resolved:false,specialTeams:true,noRefresh:true,grounding:false,phase:'dead',throw:null,dir:Number(c.gmldrivedir)===-1?-1:1};
   liveState.set(c,st);
   const res=resolveLive(c,true,{automatic:true,specialTeams:true});
   if(res&&res.accepted)return {handled:true,rolled:true,event,record:res.record,result:res,key:playKey};
   // Restore the native kick flags cleared by cleanup if setup was unavailable
   // or threw, so the caller can safely keep the native result.
   if(c.gmlkicking!==pre.kicking)c.gmlkicking=pre.kicking;
   if(pre.livePunt&&!c.rbLivePunt)c.rbLivePunt=pre.livePunt;
   if(pre.dir!==undefined)c.gmldrivedir=pre.dir;
   if(c.alarm&&pre.alarm0!==undefined)c.alarm[0]=pre.alarm0;
   if(root.global)root.global.gmlreplay_do=pre.replay;
   liveState.delete(c);
   return {handled:false,rolled:true,event,error:res?.error||'reform-unavailable',key:playKey};
  }catch(e){root.console?.warn?.('[Expansion special teams]',e);return {handled:false,rolled:false,error:'exception'};}
 }
 // Bridge for native play modules that already applied a special-teams result
 // (for example the kickoff out-of-bounds award). It records the flag,
 // announcement, history and broadcast event without touching field state a
 // second time.
 function recordSpecialTeamsFoul(id,c,opts={}){
  try{
   if(!c||root.RBC27?.online?.())return null;
   const cfg=root.RBUPenaltySystem?.get?.()||{};if(!cfg.enabled||!realisticOn(cfg)||leagueOf(cfg)==='cfl')return null;
   const rule=effectiveRule(id,LIVE_RULES,cfg,eraYear(cfg,leagueOf(cfg)));if(!rule||!rule.specialTeams)return null;
   const poss=[0,1].includes(Number(c.gmlpossession))?Number(c.gmlpossession):0;
   const event={id,label:rule.label,side:poss,offensive:rule.side==='offense',live:true,specialTeams:true,recordedOnly:true,
    yards:Number.isFinite(Number(opts.yards))?Number(opts.yards):rule.yards,
    spot:Number.isFinite(Number(opts.fieldSpot))?Number(opts.fieldSpot):Number(c.gmlscrimmage)||0,
    down:Number.isFinite(Number(opts.down))?Number(opts.down):1,
    distance:Number.isFinite(Number(opts.distance))?Number(opts.distance):10,
    possession:Number.isFinite(Number(opts.possession))?Number(opts.possession):1-poss,
    firstDown:false,automaticFirstDown:false,accepted:true,declined:false,automatic:true,
    resultText:opts.resultText||null};
   throwFlag(event);recorded(c,event);return event;
  }catch(_){return null;}
 }
 function beforeSnap(handled,ctx,random=Math.random){
  if(handled)return handled;
  try{
   noteFormation(ctx);
   if(ctx?.cont)preWatch.delete(ctx.cont);
  }catch(e){root.console?.warn?.('[Expansion penalties]',e);}
  // Do not consume beforeSnap: the existing engine builds the new formation.
  // Pre-snap flags are detected from the real formation/movement in liveTick,
  // never rolled here without a gameplay event.
  return handled;
 }
 function install(){
  if(installed)return true;
  try{
   const mod=root.RBC27?.modifiers?.('gameplay.beforeSnap');
   if(!mod||typeof mod.add!=='function')return false;
   const ok=mod.add(OWNER,(handled,ctx)=>beforeSnap(handled,ctx));
   if(ok===false)return false;
   installed=true;return true;
  }catch(_){return false;}
 }
 root.RBULivePenalties={enforce,enforceLive,chance,realRates,rollPreSnap,select,selectLive,selectLiveSide:selectLiveSideDraw,rollLive,beforeSnap,install,announce,
  liveTick,resolveLive:(c,accept=true)=>humanDecision(c,liveState.get(c))?resolveLive(c,accept):null,resolveSpecialTeams,resetSpecialTeams,challengeLive,startReview,groundingEvent,detectGrounding,refreshDeadEvent,recordSpecialTeamsFoul,
  ruleFor:(id,config,table)=>{const cfg=config||root.RBUPenaltySystem?.get?.()||{};const lg=leagueOf(cfg),year=eraYear(cfg,lg);const base=table==='pre'?RULES:LIVE_RULES;return effectiveRule(id,base,cfg,year)||(id==='intentional-grounding'?effectiveRule(id,GROUNDING_RULES,cfg,year):null);},
  reviewStatus:c=>{const s=c&&liveState.get(c);return s?.lastReview||null;},
  liveRules:()=>Object.keys(LIVE_RULES).map(id=>({id,...LIVE_RULES[id]})),
  preSnapRules:()=>Object.keys(RULES).map(id=>({id,...RULES[id]})),
  livePending:c=>{const s=c&&liveState.get(c);return !!(s&&s.event&&!s.resolved);},
  tick,clockStatus:c=>{let s=c&&clockState.get(c);return s?Math.ceil(s.remaining/1000):null;},
  history:c=>c&&(typeof c==='object'||typeof c==='function')?(history.get(c)||[]).map(e=>({...e})):[],
  status:()=>installed?'pre-snap-connected':'waiting-for-engine'};
 if(typeof root.setInterval==='function')clockTimer=root.setInterval(()=>tick(),100);
 root.addEventListener?.('pagehide',()=>{if(clockTimer!==null)root.clearInterval?.(clockTimer);clockDisplay(null);});
 if(!install()&&typeof root.setInterval==='function'){
  let attempts=0;const loop=root.setInterval(()=>{if(install()||++attempts>=80)root.clearInterval(loop);},250);
 }
})(window);
