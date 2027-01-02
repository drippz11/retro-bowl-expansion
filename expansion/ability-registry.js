/* Central ability registry, tiers, tendencies, development traits, personalities,
   historical player presets, coaching abilities and settings presets.
   Pure data and validators. No engine mutation and no DOM. */
(function(root){
 'use strict';
 if(root.RBUAbilityRegistry)return;
 const VERSION=1;
 const TIERS=Object.freeze({
  bronze:{rank:1,scale:0.35,label:'BRONZE'},
  silver:{rank:2,scale:0.55,label:'SILVER'},
  gold:{rank:3,scale:0.75,label:'GOLD'},
  platinum:{rank:4,scale:1,label:'PLATINUM'},
  gamebreaker:{rank:5,scale:1.15,label:'GAMEBREAKER'}
 });
 const PHYSICAL_ATTRIBUTES=Object.freeze([
  ['speed','Speed'],['acceleration','Acceleration'],['agility','Agility'],['strength','Strength'],
  ['throwing-power','Throwing Power'],['catching','Catching'],['contact-balance','Contact Balance'],
  ['jumping','Jumping'],['stamina','Stamina'],['recovery','Recovery']
 ]);
 const MENTAL_ABILITIES=Object.freeze(['leadership','clutch','composure','football-iq','awareness','discipline','road-warrior','rivalry-performer','big-game-performer','team-player','resilience','film-room-expert','quick-learner']);
 const ABILITIES=[];
 const BY_ID={};
 function add(id,name,positions,category,description,extra){
  if(BY_ID[id])throw new Error('Duplicate ability id: '+id);
  const def=Object.assign({id,name,positions:Array.isArray(positions)?positions:[positions],category,description},extra||{});
  ABILITIES.push(def);BY_ID[id]=def;return def;
 }
 add('first-one-free','First One Free',['RB','WR','TE','QB'],'physical','Break the first tackle on each snap, including a dive.',{signature:true});
 add('run-and-gun','Run and Gun',['QB'],'physical','Keep the aimed direction on moving throws, including lobs. Range and coverage still matter.',{signature:true});
 add('avalanche','Avalanche',['DL','LB','DB'],'physical','Force a fumble on a downhill hit toward the opposing backfield.',{signature:true});
 // Original 13 abilities keep their existing ids, names and descriptions.
 add('deep-accuracy','Deep Accuracy',['QB'],'physical','Fits tight windows on deep throws.');
 add('pocket-awareness','Pocket Awareness',['QB'],'physical','Stays calm and accurate under pressure.');
 add('route-running','Route Running',['WR','TE'],'physical','Gets separation and reaches off-target passes.');
 add('contested-catching','Contested Catching',['WR','TE','RB'],'physical','Wins the ball in traffic.');
 add('breakaway-speed','Breakaway Speed',['RB','WR'],'physical','Pulls away from defenders in the open field.');
 add('power-running','Power Running',['RB','QB'],'physical','Breaks tackles and shrugs off dives.');
 add('pass-protection','Pass Protection',['OL','TE','RB'],'physical','Anchors the pocket and slows the rush.');
 add('edge-rushing','Edge Rushing',['DL','LB'],'physical','Wins the edge and closes on the quarterback.');
 add('run-stopping','Run Stopping',['DL','LB','DB'],'physical','Fills gaps and finishes tackles.');
 add('coverage','Coverage',['DB','LB'],'physical','Sticks with receivers and contests throws.');
 add('ball-hawking','Ball Hawking',['DB','LB'],'physical','Plays the ball in the air and creates takeaways.');
 add('leadership','Leadership',['ALL'],'mental','Steadies the huddle and lifts the team.');
 add('clutch','Clutch',['ALL'],'mental','Raises his game in decisive moments.');
 // Quarterbacks.
 add('gunslinger','Gunslinger',['QB'],'physical','Faster release and a stronger deep ball.');
 add('escape-artist','Escape Artist',['QB'],'physical','Slides away from pressure and keeps the play alive.');
 add('ice-in-his-veins','Ice in His Veins',['QB'],'mental','Stays composed in close games late in the fourth quarter.');
 add('field-general','Field General',['QB'],'mental','Reads the defense before the snap.');
 add('pocket-presence','Pocket Presence',['QB'],'mental','Keeps his eyes downfield when the pocket moves.');
 add('deep-ball-specialist','Deep Ball Specialist',['QB'],'physical','Connects on long throws.');
 add('quick-draw','Quick Draw',['QB'],'physical','Starts the throwing motion quicker.');
 add('dashing-deadeye','Dashing Deadeye',['QB'],'physical','Throws accurately while moving.');
 add('sideline-specialist','Sideline Specialist',['QB'],'physical','Fits throws near the sideline.');
 add('pressure-proof','Pressure Proof',['QB'],'mental','Keeps accuracy when defenders close in.');
 add('scramble-specialist','Scramble Specialist',['QB'],'physical','Turns broken plays into positive yards.');
 add('play-action-master','Play Action Master',['QB'],'mental','Sells the run and opens passing windows.');
 add('two-minute-general','Two-Minute General',['QB'],'mental','Manages late-game drives with calm decisions.');
 add('off-platform-thrower','Off-Platform Thrower',['QB'],'physical','Throws with accuracy from changing arm angles.');
 // Running backs.
 add('human-joystick','Human Joystick',['RB','WR'],'physical','Changes direction faster in the open field.');
 add('ankle-breaker','Ankle Breaker',['RB','WR'],'physical','Makes sharper cuts and more effective jukes.');
 add('bulldozer','Bulldozer',['RB'],'physical','Pushes through arm tackles and finishes runs.');
 add('backfield-master','Backfield Master',['RB'],'mental','Reads blocks and finds the best lane.');
 add('goal-line-specialist','Goal-Line Specialist',['RB'],'physical','Keeps his feet driving through contact near the goal line.');
 add('workhorse','Workhorse',['RB'],'physical','Carries a heavy workload without losing burst.');
 add('elusive-runner','Elusive Runner',['RB'],'physical','Avoids direct hits in space.');
 add('outside-zone-specialist','Outside Zone Specialist',['RB'],'physical','Keeps balance and burst on outside runs.');
 add('inside-zone-specialist','Inside Zone Specialist',['RB'],'physical','Keeps balance and burst on inside runs.');
 add('receiving-back','Receiving Back',['RB'],'physical','Catches passes cleanly out of the backfield.');
 add('pass-protector','Pass Protector',['RB'],'physical','Picks up blitzers in pass protection.');
 add('ball-security','Ball Security',['RB','WR','QB'],'physical','Protects the ball through contact.');
 // Receivers and tight ends.
 add('deep-threat','Deep Threat',['WR','TE'],'physical','Gets extra separation on deep routes.');
 add('mossed','Mossed',['WR'],'physical','Wins contested jump balls down the field.');
 add('route-technician','Route Technician',['WR','TE'],'physical','Runs sharper route cuts.');
 add('slot-specialist','Slot Specialist',['WR','TE'],'physical','Finds soft spots from the slot.');
 add('red-zone-threat','Red Zone Threat',['WR','TE'],'physical','Creates space near the end zone.');
 add('security-blanket','Security Blanket',['TE','WR'],'physical','Catches the ball in traffic underneath.');
 add('catch-in-traffic','Catch in Traffic',['WR','TE'],'physical','Holds on when defenders close around him.');
 add('sure-hands','Sure Hands',['WR','TE','RB'],'physical','Reduces drops and bobbles.');
 add('release-artist','Release Artist',['WR','TE'],'physical','Beats press coverage off the line.');
 add('yac-machine','YAC Machine',['WR','TE','RB'],'physical','Creates extra yards after the catch.');
 add('jump-ball-specialist','Jump Ball Specialist',['WR','TE'],'physical','Times jumps to win high passes.');
 add('possession-receiver','Possession Receiver',['WR','TE'],'mental','Moves the chains with reliable routes.');
 add('run-block-specialist','Run Block Specialist',['WR','TE'],'physical','Sustains blocks on the edge.');
 // Offensive line.
 add('brick-wall','Brick Wall',['OL'],'physical','Holds firm against power rushers.');
 add('pocket-protector','Pocket Protector',['OL'],'physical','Keeps the interior pocket clean.');
 add('edge-protector','Edge Protector',['OL'],'physical','Slides feet to wall off speed rushers.');
 add('interior-protector','Interior Protector',['OL'],'physical','Anchors against interior pressure.');
 add('pulling-specialist','Pulling Specialist',['OL'],'physical','Reaches the second level on pulls.');
 add('pancake-artist','Pancake Artist',['OL'],'physical','Finishes blocks through the whistle.');
 add('run-mauler','Run Mauler',['OL'],'physical','Drives defenders off the line on runs.');
 add('screen-specialist','Screen Specialist',['OL'],'physical','Gets out in front on screen passes.');
 add('second-level-blocker','Second-Level Blocker',['OL'],'physical','Blocks linebackers in the open field.');
 add('pass-protection-anchor','Pass Protection Anchor',['OL'],'physical','Holds the pocket steady on long dropbacks.');
 // Defense.
 add('edge-threat','Edge Threat',['DL','LB'],'physical','Faster pass-rush moves off the edge.');
 add('unstoppable-force','Unstoppable Force',['DL','LB'],'physical','Wins pass-rush reps with power and speed.');
 add('run-destroyer','Run Destroyer',['DL','LB'],'physical','Sheds blocks and blows up running plays.');
 add('inside-disruptor','Inside Disruptor',['DL'],'physical','Collapses the pocket from the middle.');
 add('speed-rusher','Speed Rusher',['DL','LB'],'physical','Turns speed into pressure off the edge.');
 add('power-rusher','Power Rusher',['DL','LB'],'physical','Uses strength to push blockers backward.');
 add('block-shedder','Block Shedder',['DL','LB'],'physical','Sheds blocks quickly.');
 add('tackle-machine','Tackle Machine',['LB','DB','DL'],'physical','Finishes tackles in space.');
 add('hit-stick','Hit Stick',['LB','DB'],'physical','Finishes tackles with more power and reach.');
 add('lurker','Lurker',['DB','LB'],'mental','Reads the quarterback and jumps passing lanes.');
 add('ball-hawk','Ball Hawk',['DB'],'physical','Creates interception opportunities.');
 add('shutdown','Shutdown',['DB'],'physical','Sticks in man coverage.');
 add('zone-specialist','Zone Specialist',['DB','LB'],'mental','Reads routes in zone coverage.');
 add('man-coverage-specialist','Man Coverage Specialist',['DB'],'physical','Mirrors receivers in man coverage.');
 add('press-specialist','Press Specialist',['DB'],'physical','Disrupts timing at the line.');
 add('pick-artist','Pick Artist',['DB'],'physical','Tracks the ball for interceptions.');
 add('sideline-defender','Sideline Defender',['DB'],'physical','Closes space near the boundary.');
 add('qb-spy','QB Spy',['LB','DB'],'mental','Shadows mobile quarterbacks.');
 add('strip-specialist','Strip Specialist',['LB','DB','DL'],'physical','Adds tackling and pursuit power around the ball.');
 add('pursuit-specialist','Pursuit Specialist',['LB','DB','DL'],'physical','Takes good angles in pursuit.');
 // Special teams.
 add('leg-cannon','Leg Cannon',['K','P'],'physical','Adds range to kicks and punts.');
 add('clutch-kicker','Clutch Kicker',['K'],'mental','Reduces late-game kicking pressure.');
 add('accurate-kicker','Accurate Kicker',['K'],'physical','Keeps kicks on line.');
 add('wind-specialist','Wind Specialist',['K','P'],'mental','Handles wind better than most kickers.');
 add('coffin-corner','Coffin Corner',['P'],'physical','Pins punts deep near the boundary.');
 add('hang-time','Hang Time',['P'],'physical','Boosts punting skill and placement.');
 add('return-specialist','Return Specialist',['WR','RB','DB'],'physical','Adds burst and speed on returns.');
 add('kick-block-specialist','Kick Block Specialist',['DL','LB','DB'],'physical','Adds speed and tackle power on special teams.');
 // Mental abilities.
 add('composure','Composure',['ALL'],'mental','Handles loud stadiums and high-pressure moments.');
 add('football-iq','Football IQ',['ALL'],'mental','Learns quickly and makes smart decisions.');
 add('awareness','Awareness',['ALL'],'mental','Sees the field and reacts faster.');
 add('discipline','Discipline',['ALL'],'mental','Shakes off mistakes and loses less confidence.');
 add('road-warrior','Road Warrior',['ALL'],'mental','Stays accurate and steady in hostile stadiums.');
 add('rivalry-performer','Rivalry Performer',['ALL'],'mental','Raises his level in rivalry and late-game moments.');
 add('big-game-performer','Big Game Performer',['ALL'],'mental','Plays his best in close late-game situations.');
 add('team-player','Team Player',['ALL'],'mental','Accepts roles, lifts confidence and develops faster.');
 add('resilience','Resilience',['ALL'],'mental','Bounces back from mistakes and injuries.');
 add('film-room-expert','Film Room Expert',['ALL'],'mental','Studies opponents and reveals tendencies.');
 add('quick-learner','Quick Learner',['ALL'],'mental','Gains more from practice and game reps.');

 const GB_DEFS={
  unstoppable:{label:'Unstoppable',positions:['WR','TE'],gain:['reception'],yards:15,target:3,loss:['failed-target'],lossLimit:2,requirement:'3 receptions of 15+ yards',lossText:'2 failed targets',effect:'Improved separation and contested catching.'},
  'freight-train':{label:'Freight Train',positions:['RB'],gain:['rush'],yards:10,target:3,loss:['tackle-for-loss'],lossLimit:1,requirement:'3 rushes of 10+ yards',lossText:'1 tackle for loss',effect:'Improved contact balance and broken tackles.'},
  shutdown:{label:'Shutdown',positions:['DB','LB'],gain:['coverage-stop'],yards:null,target:2,loss:['coverage-big-play'],lossLimit:1,requirement:'2 pass breakups or coverage stops',lossText:'1 coverage big play',effect:'Improved coverage and catch reach.'},
  'field-general':{label:'Field General',positions:['QB'],gain:['completion'],yards:10,target:3,loss:['interception','sack'],lossLimit:1,requirement:'3 completions of 10+ yards',lossText:'1 interception or sack',effect:'Improved reads and passing accuracy.'},
  'ice-in-his-veins':{label:'Ice in His Veins',positions:['QB'],gain:['clutch-completion'],yards:10,target:3,loss:['interception','game-end'],lossLimit:1,requirement:'3 completions of 10+ yards in the fourth quarter or overtime of a one-score game',lossText:'1 interception or the end of the game',effect:'Reduced pressure penalties late in close games.'},
  'clutch-kicker':{label:'Clutch Kicker',positions:['K'],gain:['clutch-field-goal'],yards:null,target:2,loss:['missed-field-goal','game-end'],lossLimit:1,requirement:'2 field goals in the fourth quarter or overtime of a one-score game',lossText:'1 missed field goal or the end of the game',effect:'Reduced late-game kicking pressure.'}
 };

 const TENDENCIES={
  QB:[
   {id:'pocket-passer',name:'Pocket Passer',description:'Stays in the pocket and works through reads.',pass:0.03,scramble:-0.05},
   {id:'improviser',name:'Improviser',description:'Extends plays and throws off schedule.',pass:0.01,scramble:0.08},
   {id:'dual-threat',name:'Dual Threat',description:'Threatens defenses with arm and legs.',pass:0.0,scramble:0.12},
   {id:'scrambler',name:'Scrambler',description:'Takes off when the pocket breaks.',pass:-0.01,scramble:0.16},
   {id:'gunslinger',name:'Gunslinger',description:'Takes aggressive shots down the field.',pass:0.02,deep:0.06,scramble:0.0},
   {id:'conservative-passer',name:'Conservative Passer',description:'Protects the ball and takes safe throws.',pass:0.03,deep:-0.04,safe:0.04},
   {id:'checkdown-specialist',name:'Checkdown Specialist',description:'Finds the back and tight end underneath.',pass:0.02,checkdown:0.08}
  ],
  RB:[
   {id:'power-back',name:'Power Back',description:'Runs through contact between the tackles.',contact:0.10},
   {id:'elusive-back',name:'Elusive Back',description:'Makes defenders miss in space.',elusive:0.10},
   {id:'receiving-back',name:'Receiving Back',description:'Creates mismatches as a receiver.',receiving:0.08,elusive:0.03},
   {id:'one-cut-runner',name:'One-Cut Runner',description:'Presses the hole and cuts once.',elusive:0.05,contact:0.03},
   {id:'balanced-runner',name:'Balanced Runner',description:'Mixes power and elusiveness.',contact:0.04,elusive:0.04}
  ],
  WR:[
   {id:'deep-threat',name:'Deep Threat',description:'Stretches the defense vertically.',read:0.08,deep:0.08},
   {id:'route-runner',name:'Route Runner',description:'Wins with sharp routes and timing.',read:0.10},
   {id:'physical-receiver',name:'Physical Receiver',description:'Wins with size and strength.',catch:0.08,contact:0.04},
   {id:'slot-receiver',name:'Slot Receiver',description:'Works the middle from the slot.',read:0.06,catch:0.03},
   {id:'possession-receiver',name:'Possession Receiver',description:'Moves the chains with reliable hands.',catch:0.07,sure:0.05},
   {id:'yac-specialist',name:'YAC Specialist',description:'Turns short catches into long gains.',read:0.04,elusive:0.08}
  ],
  DEF:[
   {id:'speed-rusher',name:'Speed Rusher',description:'Wins with first-step quickness.',rush:0.10},
   {id:'power-rusher',name:'Power Rusher',description:'Wins with strength and leverage.',rush:0.08,contact:0.05},
   {id:'run-stopper',name:'Run Stopper',description:'Clogs running lanes.',run:0.10},
   {id:'coverage-linebacker',name:'Coverage Linebacker',description:'Drops into coverage with range.',cover:0.08},
   {id:'ball-hawking-safety',name:'Ball-Hawking Safety',description:'Reads the quarterback and attacks the ball.',cover:0.06,ball:0.10},
   {id:'physical-cornerback',name:'Physical Cornerback',description:'Presses and tackles on the boundary.',cover:0.07,contact:0.06},
   {id:'zone-specialist',name:'Zone Specialist',description:'Reads routes and breaks on the ball.',cover:0.08,zone:0.05}
  ]
 };
 // Four active development traits share the Lineup Lab tiers: Normal 1.0x,
 // Star 1.5x, Superstar 2.0x and X-Factor (Generational) 3.0x. 'impact' is a
 // legacy save/historical alias that displays and develops as Star.
 const DEV_TRAITS=Object.freeze({
  normal:{id:'normal',name:'Normal',tier:'normal',tierLabel:'Normal',growth:1,cap:88,revealAt:0.15,color:'#c0c7d1'},
  impact:{id:'impact',name:'Star',tier:'star',tierLabel:'Star',growth:1.5,cap:90,revealAt:0.3,color:'#ffd166',legacyAlias:true},
  star:{id:'star',name:'Star',tier:'star',tierLabel:'Star',growth:1.5,cap:90,revealAt:0.5,color:'#ffcf4d'},
  superstar:{id:'superstar',name:'Superstar',tier:'superstar',tierLabel:'Superstar',growth:2,cap:95,revealAt:0.7,color:'#b07cff'},
  generational:{id:'generational',name:'X-Factor',tier:'xfactor',tierLabel:'X-Factor',growth:3,cap:99,revealAt:0.9,color:'#ff6a4d'}
 });
 const DEV_TRAIT_IDS=Object.keys(DEV_TRAITS);
 const PERSONALITIES=Object.freeze([
  {id:'natural-leader',name:'Natural Leader',description:'Lifts the huddle and sets the tone.'},
  {id:'quiet-professional',name:'Quiet Professional',description:'Does his job without drama.'},
  {id:'competitive',name:'Competitive',description:'Raises his level when challenged.'},
  {id:'team-first',name:'Team First',description:'Puts winning ahead of stats.'},
  {id:'hard-worker',name:'Hard Worker',description:'Earns extra reps in practice.'},
  {id:'confident',name:'Confident',description:'Plays with belief and swagger.'},
  {id:'loyal',name:'Loyal',description:'Builds long-term bonds with a program.'},
  {id:'ambitious',name:'Ambitious',description:'Wants the biggest stage and biggest role.'},
  {id:'mentor',name:'Mentor',description:'Helps younger players develop.'}
 ]);
 const COACHING_ABILITIES=Object.freeze([
  {id:'qb-whisperer',name:'QB Whisperer',effect:'Faster quarterback development and better passing decisions.'},
  {id:'recruiting-master',name:'Recruiting Master',effect:'Adds recruiting budget and interest.'},
  {id:'defensive-guru',name:'Defensive Guru',effect:'Improves defensive development and pursuit.'},
  {id:'offensive-genius',name:'Offensive Genius',effect:'Improves offensive development and route timing.'},
  {id:'talent-developer',name:'Talent Developer',effect:'Adds weekly player development XP.'},
  {id:'motivator',name:'Motivator',effect:'Lifts morale and composure.'},
  {id:'clock-management-specialist',name:'Clock Management Specialist',effect:'Improves late-game decisions.'},
  {id:'special-teams-expert',name:'Special Teams Expert',effect:'Improves kicking and coverage units.'},
  {id:'transfer-portal-specialist',name:'Transfer Portal Specialist',effect:'Helps roster retention and portal recruiting.'},
  {id:'salary-cap-strategist',name:'Salary Cap Strategist',effect:'Reduces contract pressure and improves budget.'}
 ]);
 const PRESETS=Object.freeze({
  classic:{id:'classic',name:'Classic Retro Bowl',description:'Traditional gameplay with abilities, momentum, wear and confidence off.',settings:{enabled:false,gamebreakers:false,physical:false,mental:false,momentum:false,wearAndTear:false,confidence:false,indicators:false,practiceAbilities:false,activationDifficulty:'normal',effectStrength:0.75,cpuStrength:0.75}},
  arcade:{id:'arcade',name:'Arcade',description:'Big ability effects, easy activation and high-scoring swings.',settings:{enabled:true,gamebreakers:true,physical:true,mental:true,momentum:true,wearAndTear:false,confidence:true,indicators:true,practiceAbilities:false,activationDifficulty:'easy',effectStrength:1.3,cpuStrength:1.1}},
  balanced:{id:'balanced',name:'Balanced',description:'Default expanded experience with moderate effects.',settings:{enabled:true,gamebreakers:true,physical:true,mental:true,momentum:true,wearAndTear:true,confidence:true,indicators:true,practiceAbilities:false,activationDifficulty:'normal',effectStrength:1,cpuStrength:1}},
  realistic:{id:'realistic',name:'Realistic',description:'Stronger wear and pressure, slower Gamebreaker activation.',settings:{enabled:true,gamebreakers:true,physical:true,mental:true,momentum:true,wearAndTear:true,confidence:true,indicators:true,practiceAbilities:false,activationDifficulty:'hard',effectStrength:0.85,cpuStrength:1}},
  hardcore:{id:'hardcore',name:'Hardcore Simulation',description:'Full simulation systems with tough activation and strong CPU.',settings:{enabled:true,gamebreakers:true,physical:true,mental:true,momentum:true,wearAndTear:true,confidence:true,indicators:true,practiceAbilities:false,activationDifficulty:'hard',effectStrength:0.75,cpuStrength:1.15}}
 });
 const DEFAULT_SETTINGS=Object.freeze(Object.assign({},PRESETS.balanced.settings));
 const SETTING_KEYS=Object.freeze(Object.keys(DEFAULT_SETTINGS));
 // Curated game-design evaluations based on documented playing style, not real-world facts.
 const HISTORICAL=Object.freeze({
  'michael vick':{position:'QB',tendency:'scrambler',devTrait:'superstar',personality:'competitive',abilities:[['escape-artist','platinum',96],['scramble-specialist','platinum',95],['gunslinger','gold',88],['human-joystick','gold',88],['off-platform-thrower','silver',82]],note:'Elite speed and arm strength; early-career and peak seasons use his scrambling identity.'},
  'peyton manning':{position:'QB',tendency:'pocket-passer',devTrait:'star',personality:'natural-leader',abilities:[['field-general','platinum',98],['pocket-awareness','platinum',97],['deep-accuracy','gold',88],['football-iq','platinum',99],['quick-draw','silver',82]],note:'Pre-snap mastery and timing throws.'},
  'tom brady':{position:'QB',tendency:'pocket-passer',devTrait:'star',personality:'quiet-professional',abilities:[['ice-in-his-veins','platinum',99],['pocket-awareness','platinum',98],['two-minute-general','platinum',96],['field-general','gold',88],['quick-draw','gold',86]],note:'Late-game composure and quick decisions.'},
  'randy moss':{position:'WR',tendency:'deep-threat',devTrait:'star',personality:'confident',abilities:[['deep-threat','platinum',99],['mossed','platinum',98],['contested-catching','gold',88],['release-artist','gold',86],['route-running','silver',82]],note:'Deep speed and contested jump-ball wins.'},
  'jerry rice':{position:'WR',tendency:'route-runner',devTrait:'star',personality:'hard-worker',abilities:[['route-running','platinum',98],['route-technician','platinum',97],['sure-hands','platinum',96],['possession-receiver','gold',88],['yac-machine','gold',86]],note:'Precise routes, conditioning and reliable hands.'},
  'barry sanders':{position:'RB',tendency:'elusive-back',devTrait:'star',personality:'quiet-professional',abilities:[['breakaway-speed','platinum',98],['human-joystick','platinum',99],['ankle-breaker','platinum',98],['elusive-runner','platinum',96],['ball-security','bronze',78]],note:'Elusiveness and open-field cuts.'},
  'adrian peterson':{position:'RB',tendency:'power-back',devTrait:'star',personality:'competitive',abilities:[['power-running','platinum',98],['breakaway-speed','gold',88],['bulldozer','platinum',94],['workhorse','gold',88],['ball-security','silver',80]],note:'Downhill power with breakaway speed.'},
  'lawrence taylor':{position:'LB',tendency:'speed-rusher',devTrait:'star',personality:'competitive',abilities:[['edge-rushing','platinum',99],['hit-stick','platinum',96],['block-shedder','gold',88],['tackle-machine','gold',88],['pursuit-specialist','gold',86]],note:'Explosive pass rush and violent finishing.'},
  'deion sanders':{position:'DB',tendency:'physical-cornerback',devTrait:'star',personality:'confident',abilities:[['coverage','platinum',99],['shutdown','platinum',98],['pick-artist','platinum',96],['press-specialist','gold',86],['return-specialist','gold',86]],note:'Lockdown coverage and return skill.'},
  'ed reed':{position:'DB',tendency:'ball-hawking-safety',devTrait:'star',personality:'film-room-expert',abilities:[['ball-hawking','platinum',99],['pick-artist','platinum',98],['zone-specialist','gold',88],['film-room-expert','platinum',94],['ball-hawk','platinum',94]],note:'Range, anticipation and interceptions.'},
  'aaron donald':{position:'DL',tendency:'speed-rusher',devTrait:'star',personality:'hard-worker',abilities:[['edge-threat','platinum',98],['run-destroyer','platinum',97],['block-shedder','platinum',96],['inside-disruptor','platinum',96],['tackle-machine','gold',86]],note:'Interior penetration and run disruption.'},
  'tim tebow':{position:'QB',tendency:'dual-threat',devTrait:'impact',personality:'natural-leader',abilities:[['power-running','gold',88],['leadership','platinum',94],['scramble-specialist','silver',82],['team-player','platinum',92],['clutch','silver',80]],note:'Power running and leadership; passing polish is limited.'},
  'cam newton':{position:'QB',tendency:'dual-threat',devTrait:'star',personality:'confident',abilities:[['power-running','gold',88],['leadership','platinum',93],['gunslinger','gold',86],['escape-artist','silver',82],['clutch','silver',82]],note:'Size, strength and a strong arm.'},
  'johnny manziel':{position:'QB',tendency:'improviser',devTrait:'impact',personality:'confident',abilities:[['escape-artist','gold',88],['off-platform-thrower','gold',88],['scramble-specialist','gold',86],['gunslinger','silver',82],['composure','bronze',74]],note:'Improvisation and off-platform throws; consistency is limited.'},
  'derrick henry':{position:'RB',tendency:'power-back',devTrait:'star',personality:'quiet-professional',abilities:[['power-running','platinum',99],['breakaway-speed','gold',88],['workhorse','platinum',95],['bulldozer','platinum',96],['ball-security','gold',86]],note:'Long-stride power and heavy workload.'}
 });
 function slug(s){return String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}
 function tier(id){return Object.hasOwn(TIERS,id)?TIERS[id]:null;}
 function get(id){return BY_ID[id]||null;}
 function abilityIds(){return ABILITIES.map(a=>a.id);}
 function all(){return ABILITIES.map(a=>Object.assign({},a,{positions:a.positions.slice()}));}
 function isMental(id){const d=BY_ID[id];return d?d.category==='mental':MENTAL_ABILITIES.includes(id);}
 function positionsFor(id){const d=BY_ID[id];return d?d.positions.slice():[];}
 function tendencies(group){return (TENDENCIES[group]||[]).map(t=>Object.assign({},t));}
 function tendency(group,id){return (TENDENCIES[group]||[]).find(t=>t.id===id)||null;}
 function devTrait(id){return Object.hasOwn(DEV_TRAITS,id)?Object.assign({},DEV_TRAITS[id]):Object.assign({},DEV_TRAITS.normal);}
 function devTraitIds(){return DEV_TRAIT_IDS.slice();}
 function personality(id){return PERSONALITIES.find(p=>p.id===id)||PERSONALITIES[1];}
 function personalities(){return PERSONALITIES.map(p=>Object.assign({},p));}
 function coachingAbilities(){return COACHING_ABILITIES.map(c=>Object.assign({},c));}
 function presets(){const out={};for(const k of Object.keys(PRESETS))out[k]={id:PRESETS[k].id,name:PRESETS[k].name,description:PRESETS[k].description,settings:Object.assign({},PRESETS[k].settings)};return out;}
 function preset(id){return Object.hasOwn(PRESETS,id)?{id:PRESETS[id].id,name:PRESETS[id].name,description:PRESETS[id].description,settings:Object.assign({},PRESETS[id].settings)}:null;}
 function defaultSettings(){return Object.assign({},DEFAULT_SETTINGS);}
 function settingKeys(){return SETTING_KEYS.slice();}
 function historicalFor(name,position){
  const key=String(name||'').trim().toLowerCase().replace(/\s+/g,' ');
  const h=HISTORICAL[key];if(!h)return null;
  if(position&&h.position&&String(position).toUpperCase()!==h.position)return null;
  return Object.assign({},h,{abilities:h.abilities.map(a=>({ability:a[0],tier:a[1],rating:a[2]}))});
 }
 function historicalNames(){return Object.keys(HISTORICAL);}
 function gamebreakers(){const out={};for(const k of Object.keys(GB_DEFS))out[k]=Object.assign({},GB_DEFS[k],{gain:GB_DEFS[k].gain.slice(),loss:GB_DEFS[k].loss.slice(),positions:GB_DEFS[k].positions.slice()});return out;}
 function validateSettings(input,current){
  const base=defaultSettings();
  const apply=(src)=>{
   if(!src||typeof src!=='object'||Array.isArray(src))return;
   for(const k of SETTING_KEYS){
    if(!Object.hasOwn(src,k))continue;
    const val=src[k],def=base[k];
    if(typeof def==='boolean'){if(typeof val==='boolean')base[k]=val;}
    else if(typeof def==='number'){const n=Number(val);if(Number.isFinite(n))base[k]=Math.max(0.25,Math.min(2,n));}
    else if(k==='activationDifficulty'){if(['easy','normal','hard'].includes(val))base[k]=val;}
   }
  };
  apply(current);apply(input);return base;
 }
 function validatePack(input){
  let pack=input;
  if(typeof pack==='string'){try{pack=JSON.parse(pack);}catch(_){return {ok:false,error:'invalid-json'};}}
  if(!pack||typeof pack!=='object'||Array.isArray(pack))return {ok:false,error:'invalid-pack'};
  if(pack.v!=null&&Number(pack.v)!==VERSION)return {ok:false,error:'unsupported-version'};
  if(!Array.isArray(pack.abilities))return {ok:false,error:'missing-abilities'};
  const allowedIds=abilityIds();const items=[];const seen=new Set();
  for(const raw of pack.abilities){
   if(!raw||typeof raw!=='object'||Array.isArray(raw))return {ok:false,error:'invalid-entry'};
   const keys=Object.keys(raw);
   if(keys.some(k=>/function|eval|script|__proto__|constructor|prototype/i.test(k)))return {ok:false,error:'unsafe-key'};
   const id=String(raw.id||'').trim();const name=String(raw.name||'').trim();
   if(!id||!name||id.length>64||name.length>48)return {ok:false,error:'invalid-identity'};
   if(seen.has(id))return {ok:false,error:'duplicate-id'};seen.add(id);
   const ability=String(raw.ability||'').trim();if(!allowedIds.includes(ability))return {ok:false,error:'unknown-ability'};
   const tierId=raw.tier==null?'bronze':String(raw.tier);if(!Object.hasOwn(TIERS,tierId))return {ok:false,error:'invalid-tier'};
   if(raw.rating!=null){const r=Number(raw.rating);if(!Number.isFinite(r)||r<1||r>99)return {ok:false,error:'invalid-rating'};}
   const out={id,name,ability,tier:tierId};if(raw.rating!=null)out.rating=Number(raw.rating);
   if(raw.playerId!=null)out.playerId=String(raw.playerId).slice(0,160);
   if(raw.customName!=null)out.customName=String(raw.customName).trim().slice(0,48)||name;
   if(raw.icon!=null)out.icon=String(raw.icon).slice(0,8);
   items.push(out);
  }
  if(items.length>600)return {ok:false,error:'too-many-abilities'};
  return {ok:true,pack:{v:VERSION,abilities:items}};
 }
 function exportPack(items){return {v:VERSION,abilities:(Array.isArray(items)?items:[]).map(a=>({id:String(a.id),name:String(a.name),ability:String(a.ability),tier:a.tier||'bronze',...(a.rating!=null?{rating:Number(a.rating)}:{}),...(a.playerId!=null?{playerId:String(a.playerId)}:{})}))};}
 root.RBUAbilityRegistry={version:VERSION,tiers:()=>Object.assign({},TIERS),tier,abilityIds,all,get,isMental,positionsFor,tendencies,tendency,devTrait,devTraitIds,personality,personalities,coachingAbilities,presets,preset,defaultSettings,settingKeys,historicalFor,historicalNames,gamebreakers,validateSettings,validatePack,exportPack,slug};
})(typeof window!=='undefined'?window:globalThis);
