/* Football IQ: team schemes, weather, crowd, CPU coaching, game plans,
 * live sideline tools and a Film Room built from native game state.
 * Pure decision models are exported for tests. Runtime hooks only use
 * native RBC27 modifier points and never rewrite engine state directly. */
(function(root){
 'use strict';
 if(root.RBUFootballIQ)return;
 const TAG='rbu-football-iq', OWNER='rbu-football-iq';
 const KEY='rb_expansion_football_iq_v1', LAST_KEY='rb_expansion_football_iq_last_game_v1';
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const num=(v,d)=>{const n=Number(v);return Number.isFinite(n)?n:d;};
 const clone=x=>{try{return JSON.parse(JSON.stringify(x));}catch(_){return x;}};
 function hash(str){let h=2166136261;str=String(str||'');for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
 function rngFrom(seed){let a=(seed>>>0)||1;return function(){a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
 function normName(s){return String(s==null?'':s).toLowerCase().replace(/[^a-z0-9]+/g,'');}
 function read(map,key){
  if(map==null||map===-4)return null;
  try{if(typeof root.ds_map_find_value==='function'&&(typeof map==='number'||typeof map==='object')){const v=root.ds_map_find_value(map,key);if(v!==undefined&&v!==null)return v;}}catch(_){}
  try{if(typeof map==='object'||typeof map==='function'){if(map instanceof Map)return map.has(key)?map.get(key):null;if(Object.prototype.hasOwnProperty.call(map,key))return map[key];}}catch(_){}
  return null;
 }
 function listItems(ref){
  const out=[];if(ref==null||ref===-4)return out;
  if(Array.isArray(ref))return ref.slice();
  try{if(typeof root.ds_list_size==='function'&&typeof root.ds_list_find_value==='function'){const n=Number(root.ds_list_size(ref));if(Number.isFinite(n)&&n>=0){for(let i=0;i<n;i++){const v=root.ds_list_find_value(ref,i);if(v!=null&&v!==-4)out.push(v);}return out;}}}catch(_){}
  try{if(typeof ref==='object'){if(typeof ref.length==='number')return Array.prototype.slice.call(ref);const vals=Object.values(ref);if(vals.length)return vals;}}catch(_){}
  return out;
 }

 // ---- Schemes -------------------------------------------------------------
 // mix is the neutral-down play-call family mix used by CPU offense.call.
 // cov is [Cover 0, Cover 1, Cover 2, Cover 3, Prevent] and front is a native
 // defense.front value. blitz is added to the native pressure chance.
 const OFF_SCHEMES={
  'air-raid':{label:'AIR RAID',desc:'Four-wide passing attack. Quick rhythm, high tempo and deep shots when the defense crowds the short game.',mix:{run:.22,short:.38,medium:.30,long:.10},aggression:62,tempo:82,fit:{QB:1.10,RB:.92,WR:1.12,TE:.96,OL:.96}},
  'spread':{label:'SPREAD',desc:'Spread the field and stress every level with a balanced run-pass menu from spread sets.',mix:{run:.34,short:.28,medium:.28,long:.10},aggression:58,tempo:72,fit:{QB:1.06,RB:1.00,WR:1.10,TE:.96,OL:1.00}},
  'pro-style':{label:'PRO STYLE',desc:'Balanced under-center and shotgun menu with play-action, power runs and intermediate throws.',mix:{run:.46,short:.20,medium:.24,long:.10},aggression:52,tempo:55,fit:{QB:1.06,RB:1.06,WR:1.00,TE:1.04,OL:1.06}},
  'west-coast':{label:'WEST COAST',desc:'Timing and rhythm passing. Short throws, run-after-catch chances and a patient run game.',mix:{run:.42,short:.38,medium:.16,long:.04},aggression:46,tempo:58,fit:{QB:1.08,RB:1.02,WR:1.04,TE:1.06,OL:1.02}},
  'power-run':{label:'POWER RUN',desc:'Heavy personnel, downhill runs and play-action shots after the run game is established.',mix:{run:.63,short:.14,medium:.14,long:.09},aggression:54,tempo:48,fit:{QB:.96,RB:1.12,WR:.94,TE:1.08,OL:1.12}},
  'triple-option':{label:'TRIPLE OPTION',desc:'Option football. Heavy run calls, disciplined reads and very few dropbacks.',mix:{run:.84,short:.08,medium:.05,long:.03},aggression:66,tempo:42,fit:{QB:1.04,RB:1.12,WR:.86,TE:1.00,OL:1.08}},
  'run-and-shoot':{label:'RUN AND SHOOT',desc:'Four-receiver choice routes. Quick and intermediate passing with spread runs mixed in.',mix:{run:.24,short:.38,medium:.28,long:.10},aggression:64,tempo:76,fit:{QB:1.10,RB:.94,WR:1.12,TE:.88,OL:.98}},
  'rpo':{label:'RPO HEAVY',desc:'Run-pass options that read the box and conflict defenders on every snap.',mix:{run:.47,short:.24,medium:.21,long:.08},aggression:58,tempo:64,fit:{QB:1.08,RB:1.06,WR:1.04,TE:1.02,OL:1.04}},
  'pistol':{label:'PISTOL',desc:'Pistol backfield with downhill runs, play-action and moving pockets.',mix:{run:.52,short:.18,medium:.21,long:.09},aggression:52,tempo:54,fit:{QB:1.00,RB:1.10,WR:1.00,TE:1.02,OL:1.04}},
  'multiple':{label:'MULTIPLE',desc:'Varied personnel and formations. The call changes with down, score and opponent tendencies.',mix:{run:.47,short:.22,medium:.21,long:.10},aggression:58,tempo:60,fit:{QB:1.04,RB:1.04,WR:1.04,TE:1.04,OL:1.02}}
 };
 const DEF_SCHEMES={
  '4-3':{label:'4-3',front:'balanced',cov:[8,22,44,26,0],blitz:0,desc:'Four down linemen, three linebackers. Balanced run support and zone coverage.',fit:{DL:1.08,LB:1.08,DB:1.00}},
  '3-4':{label:'3-4',front:'under',cov:[14,24,32,30,0],blitz:.05,desc:'Three down linemen, four linebackers. Multiple fronts and zone pressure.',fit:{DL:1.02,LB:1.12,DB:1.00}},
  '4-2-5':{label:'4-2-5',front:'spread',cov:[8,18,34,40,0],blitz:.02,desc:'Four linemen, two linebackers, five defensive backs. Built for spread offenses.',fit:{DL:1.06,LB:.96,DB:1.12}},
  '3-3-5':{label:'3-3-5',front:'spread',cov:[12,16,28,44,0],blitz:.05,desc:'Three linemen, three linebackers, five defensive backs. Movement and disguise.',fit:{DL:1.00,LB:1.02,DB:1.10}},
  'nickel':{label:'NICKEL',front:'spread',cov:[10,24,40,26,0],blitz:.02,desc:'Five defensive backs. Extra slot coverage while keeping a base front.',fit:{DL:1.04,LB:1.00,DB:1.08}},
  'dime':{label:'DIME',front:'spread',cov:[14,14,34,38,0],blitz:.04,desc:'Six defensive backs. Light box with speed on the field for passing downs.',fit:{DL:1.04,LB:.88,DB:1.12}},
  'cover-0':{label:'COVER 0',front:'balanced',cov:[55,20,10,15,0],blitz:.14,desc:'Pure man coverage with no deep safety help. Pressure is coming.',fit:{DL:1.06,LB:1.06,DB:1.08}},
  'cover-1':{label:'COVER 1',front:'balanced',cov:[20,45,15,20,0],blitz:.08,desc:'Man coverage with one deep middle safety.',fit:{DL:1.04,LB:1.04,DB:1.10}},
  'cover-2':{label:'COVER 2',front:'balanced',cov:[5,15,55,25,0],blitz:-.02,desc:'Two deep safeties with five underneath zone defenders.',fit:{DL:1.02,LB:1.06,DB:1.04}},
  'cover-3':{label:'COVER 3',front:'balanced',cov:[5,12,23,60,0],blitz:0,desc:'Three deep zone defenders with flat and hook defenders underneath.',fit:{DL:1.04,LB:1.06,DB:1.04}},
  'cover-4':{label:'COVER 4',front:'balanced',cov:[2,8,20,70,0],blitz:-.04,desc:'Four deep quarter defenders. Takes away deep throws and outside routes.',fit:{DL:1.00,LB:.96,DB:1.10}},
  'cover-6':{label:'COVER 6',front:'balanced',cov:[4,16,30,50,0],blitz:0,desc:'Quarters coverage rotated by the passing strength. Splits deep help.',fit:{DL:1.02,LB:1.02,DB:1.08}},
  'zone-blitz':{label:'ZONE BLITZ',front:'under',cov:[25,20,18,37,0],blitz:.16,desc:'Five-man pressure with defenders dropping into zone coverage behind it.',fit:{DL:1.04,LB:1.08,DB:1.02}},
  'goal-line':{label:'GOAL LINE',front:'pinched',cov:[35,30,25,10,0],blitz:.05,desc:'Heavy short-yardage front built to stop the run and quick throws.',fit:{DL:1.10,LB:1.08,DB:.94}},
  'prevent':{label:'PREVENT',front:'spread',cov:[0,0,25,25,50],blitz:-.06,desc:'Deep shell that keeps receivers in front and protects a late lead.',fit:{DL:1.00,LB:1.00,DB:1.06}}
 };
 const OFF_KEYS=Object.keys(OFF_SCHEMES), DEF_KEYS=Object.keys(DEF_SCHEMES);

 // Gameplay identities for well-known programs and franchises. These are
 // coaching archetypes for the game, not claims about a current real staff.
 const TEAM_IDS={
  georgia:{offense:'pro-style',defense:'3-4',aggression:56,tempo:55,discipline:78,climate:'mild'},
  army:{offense:'triple-option',defense:'4-3',aggression:64,tempo:44,discipline:86,climate:'cold'},
  navy:{offense:'triple-option',defense:'4-3',aggression:66,tempo:44,discipline:84,climate:'mild'},
  airforce:{offense:'triple-option',defense:'3-4',aggression:66,tempo:44,discipline:86,climate:'cold'},
  georgiatech:{offense:'triple-option',defense:'4-2-5',aggression:60,tempo:46,discipline:76,climate:'mild'},
  alabama:{offense:'multiple',defense:'3-4',aggression:58,tempo:58,discipline:78,climate:'warm'},
  ohiostate:{offense:'spread',defense:'4-2-5',aggression:64,tempo:68,discipline:74,climate:'cold'},
  michigan:{offense:'power-run',defense:'4-2-5',aggression:54,tempo:54,discipline:78,climate:'cold'},
  oregon:{offense:'spread',defense:'3-4',aggression:66,tempo:76,discipline:70,climate:'mild'},
  lsu:{offense:'spread',defense:'4-2-5',aggression:62,tempo:68,discipline:68,climate:'warm'},
  tennessee:{offense:'air-raid',defense:'4-2-5',aggression:66,tempo:86,discipline:68,climate:'mild'},
  oklahoma:{offense:'air-raid',defense:'3-3-5',aggression:68,tempo:80,discipline:66,climate:'warm'},
  texas:{offense:'spread',defense:'4-2-5',aggression:60,tempo:68,discipline:72,climate:'warm'},
  texasam:{offense:'spread',defense:'4-2-5',aggression:56,tempo:62,discipline:70,climate:'warm'},
  texastech:{offense:'air-raid',defense:'3-4',aggression:66,tempo:82,discipline:64,climate:'warm'},
  usc:{offense:'air-raid',defense:'4-3',aggression:62,tempo:74,discipline:64,climate:'warm'},
  ucla:{offense:'spread',defense:'4-2-5',aggression:56,tempo:68,discipline:68,climate:'warm'},
  clemson:{offense:'spread',defense:'4-3',aggression:60,tempo:68,discipline:72,climate:'warm'},
  floridastate:{offense:'spread',defense:'4-2-5',aggression:62,tempo:70,discipline:68,climate:'warm'},
  florida:{offense:'spread',defense:'4-2-5',aggression:62,tempo:68,discipline:68,climate:'warm'},
  miami:{offense:'spread',defense:'4-2-5',aggression:62,tempo:70,discipline:66,climate:'warm'},
  pennstate:{offense:'rpo',defense:'4-3',aggression:56,tempo:60,discipline:74,climate:'cold'},
  wisconsin:{offense:'power-run',defense:'3-4',aggression:50,tempo:48,discipline:80,climate:'cold'},
  iowa:{offense:'pro-style',defense:'4-3',aggression:42,tempo:48,discipline:84,climate:'cold'},
  kansasstate:{offense:'pistol',defense:'3-3-5',aggression:60,tempo:58,discipline:74,climate:'wind'},
  notredame:{offense:'pro-style',defense:'4-3',aggression:52,tempo:54,discipline:78,climate:'cold'},
  washington:{offense:'pro-style',defense:'4-2-5',aggression:54,tempo:58,discipline:72,climate:'mild'},
  washingtonstate:{offense:'air-raid',defense:'4-2-5',aggression:64,tempo:80,discipline:64,climate:'mild'},
  utah:{offense:'power-run',defense:'4-2-5',aggression:54,tempo:52,discipline:76,climate:'cold'},
  auburn:{offense:'power-run',defense:'4-2-5',aggression:56,tempo:56,discipline:68,climate:'warm'},
  nebraska:{offense:'power-run',defense:'3-4',aggression:54,tempo:54,discipline:70,climate:'wind'},
  northcarolina:{offense:'spread',defense:'4-2-5',aggression:58,tempo:68,discipline:68,climate:'mild'},
  northcarolinastate:{offense:'pro-style',defense:'3-4',aggression:54,tempo:58,discipline:72,climate:'mild'},
  ncstate:{offense:'pro-style',defense:'3-4',aggression:54,tempo:58,discipline:72,climate:'mild'},
  olemiss:{offense:'rpo',defense:'4-2-5',aggression:68,tempo:80,discipline:64,climate:'warm'},
  missouri:{offense:'spread',defense:'4-2-5',aggression:58,tempo:68,discipline:68,climate:'mild'},
  arkansas:{offense:'power-run',defense:'3-4',aggression:58,tempo:58,discipline:66,climate:'warm'},
  kentucky:{offense:'pro-style',defense:'4-2-5',aggression:48,tempo:54,discipline:72,climate:'mild'},
  southcarolina:{offense:'spread',defense:'4-2-5',aggression:58,tempo:66,discipline:68,climate:'warm'},
  illinois:{offense:'power-run',defense:'4-3',aggression:54,tempo:52,discipline:74,climate:'cold'},
  indiana:{offense:'rpo',defense:'4-2-5',aggression:62,tempo:72,discipline:68,climate:'cold'},
  purdue:{offense:'spread',defense:'4-3',aggression:56,tempo:66,discipline:66,climate:'cold'},
  northwestern:{offense:'multiple',defense:'4-3',aggression:48,tempo:54,discipline:76,climate:'cold'},
  miamioh:{offense:'spread',defense:'4-3',aggression:54,tempo:64,discipline:68,climate:'cold'},
  bowlinggreen:{offense:'air-raid',defense:'4-3',aggression:60,tempo:74,discipline:64,climate:'cold'},
  houston:{offense:'air-raid',defense:'4-2-5',aggression:64,tempo:80,discipline:64,climate:'warm'},
  ucf:{offense:'spread',defense:'3-3-5',aggression:62,tempo:76,discipline:66,climate:'warm'},
  byu:{offense:'multiple',defense:'4-3',aggression:56,tempo:60,discipline:74,climate:'cold'},
  cincinnatibearcats:{offense:'spread',defense:'3-3-5',aggression:58,tempo:68,discipline:70,climate:'mild'},
  louisville:{offense:'air-raid',defense:'4-3',aggression:62,tempo:76,discipline:64,climate:'mild'},
  pittsburgh:{offense:'pro-style',defense:'4-3',aggression:52,tempo:54,discipline:72,climate:'cold'},
  westvirginia:{offense:'air-raid',defense:'3-4',aggression:62,tempo:76,discipline:64,climate:'mild'},
  oklahomastate:{offense:'air-raid',defense:'4-2-5',aggression:62,tempo:74,discipline:66,climate:'wind'},
  iowastate:{offense:'multiple',defense:'3-3-5',aggression:52,tempo:56,discipline:74,climate:'wind'},
  kansas:{offense:'spread',defense:'4-2-5',aggression:56,tempo:66,discipline:66,climate:'wind'},
  baylor:{offense:'spread',defense:'3-4',aggression:60,tempo:72,discipline:64,climate:'warm'},
  tcu:{offense:'spread',defense:'4-2-5',aggression:58,tempo:68,discipline:68,climate:'warm'},
  arizonastate:{offense:'spread',defense:'4-2-5',aggression:58,tempo:68,discipline:66,climate:'warm'},
  arizona:{offense:'spread',defense:'4-2-5',aggression:56,tempo:66,discipline:66,climate:'warm'},
  colorado:{offense:'spread',defense:'4-2-5',aggression:58,tempo:68,discipline:64,climate:'cold'},
  stanford:{offense:'pro-style',defense:'3-4',aggression:46,tempo:50,discipline:80,climate:'mild'},
  boise:{offense:'multiple',defense:'3-4',aggression:58,tempo:64,discipline:72,climate:'cold'},
  kansascity:{offense:'spread',defense:'4-3',aggression:68,tempo:74,discipline:72,climate:'cold'},
  baltimore:{offense:'multiple',defense:'3-4',aggression:74,tempo:58,discipline:74,climate:'mild'},
  sanfrancisco:{offense:'west-coast',defense:'4-3',aggression:58,tempo:62,discipline:76,climate:'mild'},
  philadelphia:{offense:'rpo',defense:'3-4',aggression:64,tempo:66,discipline:72,climate:'cold'},
  buffalo:{offense:'spread',defense:'4-2-5',aggression:64,tempo:72,discipline:70,climate:'cold'},
  detroit:{offense:'multiple',defense:'4-3',aggression:62,tempo:66,discipline:70,climate:'cold'},
  greenbay:{offense:'west-coast',defense:'4-3',aggression:56,tempo:62,discipline:74,climate:'cold'},
  pittsburghnfl:{offense:'power-run',defense:'3-4',aggression:58,tempo:54,discipline:72,climate:'cold'},
  dallas:{offense:'multiple',defense:'4-3',aggression:62,tempo:64,discipline:68,climate:'warm'},
  miamidolphins:{offense:'spread',defense:'4-2-5',aggression:60,tempo:76,discipline:66,climate:'warm'},
  larams:{offense:'west-coast',defense:'3-4',aggression:58,tempo:64,discipline:74,climate:'mild'},
  lachargers:{offense:'power-run',defense:'3-4',aggression:56,tempo:56,discipline:72,climate:'mild'},
  minnesota:{offense:'multiple',defense:'3-4',aggression:58,tempo:62,discipline:70,climate:'cold'},
  houstontexans:{offense:'spread',defense:'4-3',aggression:58,tempo:66,discipline:70,climate:'warm'},
  indianapolis:{offense:'rpo',defense:'4-3',aggression:56,tempo:62,discipline:70,climate:'mild'},
  jacksonville:{offense:'spread',defense:'4-3',aggression:58,tempo:66,discipline:66,climate:'warm'},
  tennesseetitans:{offense:'power-run',defense:'3-4',aggression:54,tempo:52,discipline:72,climate:'mild'},
  denver:{offense:'spread',defense:'3-4',aggression:58,tempo:64,discipline:72,climate:'cold'},
  lasvegas:{offense:'multiple',defense:'4-3',aggression:58,tempo:60,discipline:66,climate:'warm'},
  newengland:{offense:'multiple',defense:'3-4',aggression:54,tempo:58,discipline:80,climate:'cold'},
  newyorkjets:{offense:'west-coast',defense:'4-3',aggression:52,tempo:56,discipline:70,climate:'cold'},
  newyorkgiants:{offense:'power-run',defense:'3-4',aggression:52,tempo:54,discipline:72,climate:'cold'},
  washingtoncommanders:{offense:'rpo',defense:'4-3',aggression:60,tempo:66,discipline:68,climate:'mild'},
  chicago:{offense:'spread',defense:'4-3',aggression:58,tempo:66,discipline:68,climate:'wind'},
  seattle:{offense:'west-coast',defense:'3-4',aggression:58,tempo:62,discipline:72,climate:'mild'},
  arizonacardinals:{offense:'air-raid',defense:'nickel',aggression:60,tempo:70,discipline:66,climate:'warm'},
  atlanta:{offense:'spread',defense:'4-3',aggression:58,tempo:66,discipline:68,climate:'mild'},
  carolina:{offense:'power-run',defense:'3-4',aggression:54,tempo:54,discipline:70,climate:'mild'},
  neworleans:{offense:'west-coast',defense:'4-3',aggression:56,tempo:62,discipline:72,climate:'warm'},
  tampabay:{offense:'spread',defense:'3-4',aggression:60,tempo:66,discipline:68,climate:'warm'},
  cleveland:{offense:'power-run',defense:'4-3',aggression:54,tempo:54,discipline:70,climate:'wind'},
  cincinnati:{offense:'spread',defense:'4-3',aggression:60,tempo:68,discipline:68,climate:'mild'}
 };
 // Exact aliases keep similar names apart: Georgia State is not Georgia, and
 // Michigan State is not Michigan. Unknown names use a generated profile.
 const TEAM_ALIASES={
  georgiabulldogs:'georgia',armyblackknights:'army',navymidshipmen:'navy',airforcefalcons:'airforce',alabamacrimsontide:'alabama',ohiostatebuckeyes:'ohiostate',michiganwolverines:'michigan',oregonducks:'oregon',lsutigers:'lsu',tennesseevolunteers:'tennessee',oklahomasooners:'oklahoma',texaslonghorns:'texas',texasaggies:'texasam',usctrojans:'usc',clemsontigers:'clemson',floridagators:'florida',miamihurricanes:'miami',pennstatenittanylions:'pennstate',wisconsinbadgers:'wisconsin',iowahawkeyes:'iowa',kansasstatewildcats:'kansasstate',notredamefightingirish:'notredame',washingtonhuskies:'washington',washingtonstatecougars:'washingtonstate',utahutes:'utah',auburntigers:'auburn',nebraskacornhuskers:'nebraska',northcarolinatarheels:'northcarolina',unc:'northcarolina',olemissrebels:'olemiss',missouritigers:'missouri',arkansasrazorbacks:'arkansas',kentuckywildcats:'kentucky',southcarolinagamecocks:'southcarolina',illinoisfightingillini:'illinois',indianahoosiers:'indiana',purdueboilermakers:'purdue',northwesternwildcats:'northwestern',miamiohredhawks:'miamioh',miamiohio:'miamioh',bowlinggreenfalcons:'bowlinggreen',houstoncougars:'houston',ucfknights:'ucf',byucougars:'byu',louisvillecardinals:'louisville',pittsburghpanthers:'pittsburgh',pitt:'pittsburgh',westvirginiamountaineers:'westvirginia',oklahomastatecowboys:'oklahomastate',iowastatecyclones:'iowastate',kansasjayhawks:'kansas',baylarbears:'baylor',arizonastatesundevils:'arizonastate',coloradobuffaloes:'colorado',stanfordcardinal:'stanford',boisestatebroncos:'boise',
  kansascitychiefs:'kansascity',chiefs:'kansascity',baltimoreravens:'baltimore',ravens:'baltimore',sanfrancisco49ers:'sanfrancisco','49ers':'sanfrancisco',philadelphiaeagles:'philadelphia',eagles:'philadelphia',buffalobills:'buffalo',bills:'buffalo',detroitlions:'detroit',lions:'detroit',greenbaypackers:'greenbay',packers:'greenbay',pittsburghsteelers:'pittsburghnfl',steelers:'pittsburghnfl',dallascowboys:'dallas',cowboys:'dallas',miamidolphins:'miamidolphins',losangelesrams:'larams',larams:'larams',rams:'larams',losangeleschargers:'lachargers',lachargers:'lachargers',chargers:'lachargers',minnesotavikings:'minnesota',vikings:'minnesota',indianapoliscolts:'indianapolis',colts:'indianapolis',jacksonvillejaguars:'jacksonville',jaguars:'jacksonville',denverbroncos:'denver',broncos:'denver',lasvegasraiders:'lasvegas',raiders:'lasvegas',newenglandpatriots:'newengland',patriots:'newengland',washingtoncommanders:'washingtoncommanders',commanders:'washingtoncommanders',chicagobears:'chicago',seattleseahawks:'seattle',seahawks:'seattle',atlantafalcons:'atlanta',falcons:'atlanta',carolinapanthers:'carolina',neworleanssaints:'neworleans',saints:'neworleans',tampabaybuccaneers:'tampabay',buccaneers:'tampabay',bucs:'tampabay',clevelandbrowns:'cleveland',browns:'cleveland',cincinnatibengals:'cincinnati',bengals:'cincinnati',newyorkjets:'newyorkjets',newyorkgiants:'newyorkgiants',arizonacardinals:'arizonacardinals',houstontexans:'houstontexans',tennesseetitans:'tennesseetitans'
 };
 const COLD_NAMES=['greenbay','buffalo','chicago','newengland','cleveland','pittsburgh','denver','minnesota','kansascity','detroit','newyorkjets','newyorkgiants','bostoncollege','syracuse','iowa','wisconsin','nebraska','notredame','army','airforce','illinois','northwestern','purdue','toledo','wyoming','utah','byu','colorado','kansasstate','iowastate','michigan','michiganstate','ohiostate','pennstate'];
 const WARM_NAMES=['miami','tampabay','jacksonville','houston','dallas','arizona','lasvegas','neworleans','atlanta','charlotte','carolina','lsu','florida','floridastate','auburn','alabama','olemiss','tennessee','texas','texasam','texastech','ucla','usc','arizonastate','unlv','ucf','southcarolina','georgia','jacksonvillestate','fresnostate','sandiegostate','hawaii','tulane','memphis','utsa','rice','smu'];
 const WIND_NAMES=['buffalo','chicago','greenbay','cleveland','pittsburgh','newengland','denver','kansascity','iowa','iowastate','kansasstate','kansas','wyoming','army','navy','airforce','notredame','oklahomastate','texastech','nebraska','minnesota','illinois','purdue','toledo'];
 function climateForName(name){
  const n=normName(name);
  for(const k of COLD_NAMES)if(n===k||n.startsWith(k))return 'cold';
  for(const k of WARM_NAMES)if(n===k||n.startsWith(k))return 'warm';
  for(const k of WIND_NAMES)if(n===k||n.startsWith(k))return 'wind';
  return 'mild';
 }
 function identityKey(name){
  const n=normName(name);if(!n)return null;
  if(TEAM_IDS[n])return n;
  const alias=TEAM_ALIASES[n];
  return alias&&TEAM_IDS[alias]?alias:null;
 }
 function teamMap(c,side){try{return c&&Array.isArray(c.gmlteam)?c.gmlteam[side]:null;}catch(_){return null;}}
 function teamName(c,side,fallback){const t=teamMap(c,side);const n=read(t,'name');return typeof n==='string'&&n.trim()?n.trim():(fallback||(side===0?'Away':'Home'));}
 function homeSideOf(c){
  if(!c)return 1;
  if(c.gmlneutral===true||c.rbNeutral===true||c.gmlneutral_site===true)return null;
  const h=c.gmlhome_team!=null?Number(c.gmlhome_team):c.gmlhome_team_index!=null?Number(c.gmlhome_team_index):null;
  if(h===0||h===1)return h;
  return 1;
 }
 function teamProfile(input){
  let name='',team=null,uid=null;
  if(typeof input==='string')name=input;
  else if(input&&(typeof input==='object'||typeof input==='function'||typeof input==='number')){
   name=String(read(input,'name')||(typeof input==='object'?input.name:'')||'');
   team=input;uid=read(input,'uid');
  }
  name=String(name||'').trim()||'Team';
  const offRating=clamp(Math.round(num(read(team,'offense'),5)),1,10),defRating=clamp(Math.round(num(read(team,'defense'),5)),1,10);
  const idKey=identityKey(name);let base;
  if(idKey){const t=TEAM_IDS[idKey];base={offense:t.offense,defense:t.defense,aggression:t.aggression,tempo:t.tempo,discipline:t.discipline,climate:t.climate,source:'identity'};}
  else{
   const h=hash(normName(name)||('team'+uid));
   base={offense:OFF_KEYS[h%OFF_KEYS.length],defense:DEF_KEYS[(h>>>8)%DEF_KEYS.length],aggression:45+((h>>>3)%31),tempo:45+((h>>>9)%41),discipline:50+((h>>>15)%36),climate:climateForName(name),source:'generated'};
  }
  const os=OFF_SCHEMES[base.offense]||OFF_SCHEMES.multiple, ds=DEF_SCHEMES[base.defense]||DEF_SCHEMES['4-3'];
  return {key:idKey||('team-'+normName(name)),name,uid,offense:base.offense,defense:base.defense,
   offenseLabel:os.label,defenseLabel:ds.label,aggression:clamp(num(base.aggression,50),0,100),tempo:clamp(num(base.tempo,60),0,100),
   discipline:clamp(num(base.discipline,65),0,100),climate:base.climate,offenseRating:offRating,defenseRating:defRating,source:base.source};
 }
 function profileForTeam(c,side){
  const t=teamMap(c,side);const name=teamName(c,side);const p=teamProfile(t&&read(t,'name')?t:{name});p.name=name;if(t){p.uid=read(t,'uid');const o=read(t,'offense'),d=read(t,'defense');if(o!=null)p.offenseRating=clamp(Math.round(num(o,5)),1,10);if(d!=null)p.defenseRating=clamp(Math.round(num(d,5)),1,10);}
  return p;
 }
 function profilesFor(c){return [profileForTeam(c,0),profileForTeam(c,1)];}
 function schemeFit(profile,pos){
  const code=typeof pos==='number'?pos:({QB:1,RB:2,TE:3,WR:4,OL:5,DL:6,LB:7,DB:8,S:9,K:10,P:11})[String(pos).toUpperCase()]||0;
  const grp=posGroup(code);if(!grp)return {group:'',score:1,grade:'B'};
  const os=OFF_SCHEMES[profile&&profile.offense]||OFF_SCHEMES.multiple, ds=DEF_SCHEMES[profile&&profile.defense]||DEF_SCHEMES['4-3'];
  const off=['QB','RB','WR','TE','OL'].includes(grp);
  const score=clamp(off?num(os.fit&&os.fit[grp],1):num(ds.fit&&ds.fit[grp],1),.8,1.2);
  const grade=score>=1.08?'A':score>=.98?'B':score>=.9?'C':'D';
  return {group:grp,score:Math.round(score*100)/100,grade};
 }
 // ---- Players, rosters and native stat lines -----------------------------
 const POS_LABEL={1:'QB',2:'RB',3:'TE',4:'WR',5:'OL',6:'DL',7:'LB',8:'DB',9:'S',10:'K',11:'P'};
 function posGroup(code){const c=Number(code);if(!Number.isFinite(c))return '';if(c===1)return 'QB';if(c===2)return 'RB';if(c===3)return 'TE';if(c===4)return 'WR';if(c===5)return 'OL';if(c===6)return 'DL';if(c===7)return 'LB';if(c===8||c===9)return c===9?'S':'DB';if(c===10||c===11)return 'K';return '';}
 function posLabel(code){return POS_LABEL[Number(code)]||posGroup(code)||'—';}
 function playerName(map){
  const n=String(read(map,'name')||'').trim();if(n)return n;
  const a=read(map,'fname'),b=read(map,'lname');const s=[a,b].filter(x=>typeof x==='string'&&x.trim()).join(' ').trim();
  return s||'Player';
 }
 function archetypeFor(map){
  const pos=posGroup(read(map,'position'));if(!pos)return null;
  const has=v=>typeof v==='number'&&Number.isFinite(v)&&v>0;
  let sk=Number(read(map,'skill')),sp=Number(read(map,'speed')),st=Number(read(map,'strength'));
  if(!has(sk)&&!has(sp)&&!has(st)){
   sk=Number(read(map,'season_yards'));sp=Number(read(map,'season_touchdowns'));st=Number(read(map,'season_rush_yards'));
   if(!has(sk)&&!has(sp)&&!has(st))return null;
  }
  sk=has(sk)?sk:5;sp=has(sp)?sp:5;st=has(st)?st:5;
  if(pos==='QB')return sp>sk+1?'Scrambler':(sk>=8?'Field General':'Pocket Passer');
  if(pos==='RB')return st>sp+1?'Power Back':(sk>=8?'Receiving Back':'One-Cut Runner');
  if(pos==='WR')return sp>sk+1?'Deep Threat':(sk>=8?'Route Technician':'Possession Receiver');
  if(pos==='TE')return sk>=8?'Receiving Tight End':(st>=7?'Blocking Tight End':'Move Tight End');
  if(pos==='DL')return sp>st+1?'Edge Rusher':'Run Stuffing Tackle';
  if(pos==='LB')return sk>=8?'Coverage Linebacker':(st>=7?'Downhill Thumper':'Sideline-to-Sideline');
  if(pos==='DB'||pos==='S')return sk>=8?'Ball Hawk':(sp>=8?'Lockdown Corner':'Zone Defender');
  if(pos==='OL')return st>=7?'Mauler':'Technician';
  if(pos==='K')return sk>=8?'Accurate Specialist':'Strong Leg';
  return 'Balanced';
 }
 function conditionOf(map){const v=Number(read(map,'condition'));return Number.isFinite(v)?v:null;}
 function conditionLabel(cond){if(cond==null)return '—';if(cond<0)return 'OUT '+Math.abs(Math.round(cond))+'W';if(cond<=30)return 'LOW';if(cond<=65)return 'OK';return 'FRESH';}
 function rosterRef(c,side){try{return c&&Array.isArray(c.gmlteam_roster)?c.gmlteam_roster[side]:null;}catch(_){return null;}}
 function rosterMaps(c,side){return listItems(rosterRef(c,side)).filter(m=>m!=null&&m!==-4&&(typeof m==='object'||typeof m==='number'));}
 function statLineFor(map){
  const code=Number(read(map,'position'));const grp=posGroup(code);const n=k=>Math.max(0,Math.round(num(read(map,'stat_'+k),0)));
  const line={pos:grp,posCode:code,posLabel:posLabel(code),name:playerName(map),condition:conditionOf(map)};
  if(grp==='QB'){
   Object.assign(line,{comp:n('complete'),att:n('attempts'),yds:n('yards'),td:n('touchdowns'),int:n('int'),rushYds:n('rush_yards'),rushAtt:n('rush_attempts'),rushTd:n('rush_touchdowns'),sacks:n('sacks'),fumbles:n('fumbles')});
   line.compPct=line.att?Math.round(1000*line.comp/line.att)/10:0;
  }else if(grp==='K'){
   Object.assign(line,{fg:n('complete'),fga:n('attempts'),xp:n('complete_XP'),xpa:n('attempts_XP'),longest:n('longest')});
  }else if(grp==='OL'){
   line.blocks=n('tackles');
  }else if(grp==='RB'){
   Object.assign(line,{carries:n('rush_attempts'),rushYds:n('rush_yards'),rushTd:n('rush_touchdowns'),rec:n('attempts'),targets:Math.max(n('attempts'),n('career_targets')),yds:n('yards'),td:n('touchdowns'),fumbles:n('fumbles'),yac:n('career_yac')});
  }else if(['DL','LB','DB','S'].includes(grp)){
   Object.assign(line,{tackles:n('tackles'),sacks:n('sacks'),int:n('int'),fumbles:n('fumbles'),returnYds:n('return_yards'),returnTd:n('return_tds'),pbu:n('career_pbu'),tdAllowed:n('career_td_allowed')});
  }else if(grp==='WR'||grp==='TE'){
   Object.assign(line,{rec:n('attempts'),targets:Math.max(n('attempts'),n('career_targets')),yds:n('yards'),td:n('touchdowns'),fumbles:n('fumbles'),yac:n('career_yac')});
  }
  line.grade=gradeLine(line);
  return line;
 }
 function gradeLine(line){
  if(!line)return null;const p=line.pos;let g=0,played=false;const v=k=>Math.max(0,num(line[k],0));
  if(p==='QB'&&v('att')>0){played=true;g=2+v('yds')/42+v('td')*1.7+v('rushYds')/32+v('rushTd')*2-v('int')*2-v('sacks')*.35-v('fumbles')*2;if(v('att')>=5)g+=(100*v('comp')/v('att')-60)/18;}
  else if(p==='K'&&v('fga')>0){played=true;g=6+v('fg')*1.8+v('xp')*.6+v('longest')/60-(v('fga')-v('fg'))*2-(v('xpa')-v('xp'))*3;}
  else if(p==='OL'&&v('blocks')>0){played=true;g=3+v('blocks')*.85;}
  else if(p==='RB'&&(v('carries')>0||v('rec')>0)){played=true;g=2+v('rushYds')/16+v('yds')/24+(v('rushTd')+v('td'))*2-v('fumbles')*2;}
  else if(p==='WR'&&(v('rec')>0||v('yds')>0)){played=true;g=2+v('rec')*.55+v('yds')/23+v('td')*2.3-v('fumbles')*2.5;if(v('targets')>=3)g+=(v('rec')/v('targets')-.6)*3;g+=v('yac')/35;}
  else if(p==='TE'&&(v('rec')>0||v('yds')>0)){played=true;g=2+v('rec')*.8+v('yds')/20+v('td')*2.5-v('fumbles')*2.5;if(v('targets')>=3)g+=(v('rec')/v('targets')-.6)*3;g+=v('yac')/35;}
  else if(p==='DL'&&(v('tackles')>0||v('sacks')>0||v('fumbles')>0)){played=true;g=2+v('tackles')*1.1+v('sacks')*3+v('fumbles')*2;}
  else if(p==='LB'&&(v('tackles')>0||v('sacks')>0||v('int')>0||v('fumbles')>0)){played=true;g=2+v('tackles')*.9+v('sacks')*2.8+v('int')*3.8+v('fumbles')*2;}
  else if((p==='DB'||p==='S')&&(v('tackles')>0||v('sacks')>0||v('int')>0||v('fumbles')>0)){played=true;g=2+v('tackles')*(p==='S'?1.15:1.35)+v('int')*4.5+v('sacks')*2.2+v('fumbles')*2+v('returnTd')*2;}
  if(!played)return null;
  if(['DL','LB','DB','S'].includes(p))g+=v('pbu')*1.5-v('tdAllowed')*2.5;
  return Math.round(clamp(g*10/18,0,10)*10)/10;
 }
 function collectRoster(c,side,profile){
  const list=rosterMaps(c,side).map(map=>{
   const line=statLineFor(map);const cond=line.condition;const skill=Number(read(map,'skill'));
   const seasonYds=num(read(map,'season_yards'),0),seasonTd=num(read(map,'season_touchdowns'),0);
   const fit=profile?schemeFit(profile,line.posCode):null;
   const score=(Number.isFinite(skill)&&skill>0?skill*10:0)+seasonYds*.04+seasonTd*2-(cond!=null&&cond<0?200:0);
   return {map,line,name:line.name,pos:line.pos,posCode:line.posCode,posLabel:line.posLabel,condition:cond,conditionLabel:conditionLabel(cond),archetype:archetypeFor(map),fit,grade:line.grade,score,skill:Number.isFinite(skill)?skill:null};
  });
  return list;
 }
 function topPlayers(roster,n){return (roster||[]).filter(p=>p.condition==null||p.condition>=0).slice().sort((a,b)=>b.score-a.score).slice(0,n||4);}
 function injuredPlayers(roster){return (roster||[]).filter(p=>p.condition!=null&&p.condition<0);}
 function tiredPlayers(roster,n){return (roster||[]).filter(p=>p.condition!=null&&p.condition>=0).slice().sort((a,b)=>a.condition-b.condition).slice(0,n||5);}
 function starters(roster){
  const groups=['QB','RB','WR','TE','OL','DL','LB','DB','K'];const out=[];
  for(const g of groups){const pick=(roster||[]).filter(p=>(g==='DB'?['DB','S'].includes(p.pos):p.pos===g)&&(p.condition==null||p.condition>=0)).sort((a,b)=>b.score-a.score)[0];if(pick)out.push({group:g,name:pick.name,pos:pick.posLabel,fit:pick.fit?pick.fit.grade:'',condition:pick.conditionLabel});}
  return out;
 }
 function recordFromTeam(team){
  const w=read(team,'wins'),l=read(team,'losses'),ties=read(team,'ties');
  if(w==null||l==null||!Number.isFinite(Number(w))||!Number.isFinite(Number(l)))return null;
  return Number(w)+'-'+Number(l)+(Number(ties)>0?'-'+Number(ties):'');
 }
 function fixtureStats(c,team){
  try{
   const m=root.RBC27?.master?.();const f=root.RBUPregame?.fixtures;if(m&&team&&typeof f==='function'){const x=f(m,team);if(x&&x.played)return x;}
  }catch(_){}
  return null;
 }

 // ---- Weather -------------------------------------------------------------
 const WEATHER_EFFECTS={
  clear:{passAccuracy:0,kickDifficulty:0,runBias:0},indoor:{passAccuracy:0,kickDifficulty:0,runBias:0},
  rain:{passAccuracy:-.025,kickDifficulty:2,runBias:.02},'heavy-rain':{passAccuracy:-.05,kickDifficulty:4,runBias:.06},
  snow:{passAccuracy:-.055,kickDifficulty:4.5,runBias:.08},wind:{passAccuracy:-.04,kickDifficulty:5,runBias:.05},
  heat:{passAccuracy:-.01,kickDifficulty:1,runBias:.09},cold:{passAccuracy:-.02,kickDifficulty:2.5,runBias:.06}
 };
 const WEATHER_LABELS={clear:'CLEAR',indoor:'INDOORS','heavy-rain':'HEAVY RAIN',rain:'RAIN',snow:'SNOW',wind:'WINDY',heat:'EXTREME HEAT',cold:'COLD'};
 function nativeWeather(){let type='clear',level=null;try{type=String(root.RBC27Weather?.type?.()||'clear').toLowerCase();}catch(_){}try{const l=root.RBC27Weather?.level?.();if(typeof l==='string')level=l.toLowerCase();}catch(_){}return {type,level};}
 function weatherSeed(c){
  const aw=teamName(c,0),hm=teamName(c,1);const au=read(teamMap(c,0),'uid'),hu=read(teamMap(c,1),'uid');
  let extra='';try{const m=root.RBC27?.master?.();if(m)extra=String(num(m.gmlseason??m.gmlyear,0))+'-'+String(num(m.gmlweek,0));}catch(_){}
  return hash([au!=null?au:normName(aw),hu!=null?hu:normName(hm),normName(hm),extra].join('|'));
 }
 function weatherModel(input){
  const o=input||{};const seed=(o.seed>>>0)||1,night=!!o.night,climate=o.climate||'mild';
  if(o.indoor)return {id:'indoor',label:'INDOORS',indoor:true,night,tempF:70,windMph:0,climate,effects:Object.assign({},WEATHER_EFFECTS.indoor),stadium:o.stadium||''};
  const r=rngFrom(seed);const a=r(),b=r(),d=r();let id='clear';
  const nt=o.nativeType||o.type||'clear',nl=o.nativeLevel!=null?o.nativeLevel:o.level;
  if(nt==='rain')id=nl==='pouring'?'heavy-rain':'rain';
  else if(nt==='snow')id='snow';
  else if(climate==='cold')id=a<.14?'snow':a<.32?'wind':a<.52?'cold':'clear';
  else if(climate==='warm')id=a<.16?'heat':'clear';
  else if(climate==='wind')id=a<.26?'wind':a<.36?'cold':'clear';
  else id=a<.10?'wind':'clear';
  if(id==='heat'&&night)id='clear';
  let tempF,windMph;
  if(id==='snow'){tempF=22+Math.round(b*12);windMph=8+Math.round(d*10);}
  else if(id==='cold'){tempF=24+Math.round(b*16);windMph=7+Math.round(d*9);}
  else if(id==='heat'){tempF=90+Math.round(b*12);windMph=2+Math.round(d*5);}
  else if(id==='rain'){tempF=52+Math.round(b*14);windMph=7+Math.round(d*8);}
  else if(id==='heavy-rain'){tempF=48+Math.round(b*14);windMph=12+Math.round(d*9);}
  else if(id==='wind'){tempF=(climate==='cold'?38:54)+Math.round(b*12);windMph=16+Math.round(d*12);}
  else {tempF=(climate==='cold'?42:climate==='warm'?82:64)+Math.round(b*10);windMph=3+Math.round(d*8);}
  if(night)tempF-=id==='heat'?0:6;
  return {id,label:WEATHER_LABELS[id]||'CLEAR',indoor:false,night,tempF,windMph,climate,effects:Object.assign({},WEATHER_EFFECTS[id]||WEATHER_EFFECTS.clear)};
 }
 function indoorInfo(c){
  try{const roof=root.RBC27StadiumRoofs?.forMatch?.(c);if(roof&&(roof.roof==='fixed'||roof.roof==='retractable'))return {indoor:true,stadium:roof.name||''};}catch(_){}
  const ht=teamMap(c,homeSideOf(c)==null?1:homeSideOf(c));const roof=String(read(ht,'roof')||read(ht,'stadium_roof')||'').toLowerCase();
  if(roof==='fixed'||roof==='retractable'||roof==='dome'||read(ht,'indoor')===true)return {indoor:true,stadium:String(read(ht,'stadium')||'')};
  return {indoor:false,stadium:String(read(ht,'stadium')||'')};
 }
 function isNight(c){try{const n=root.RBC27Night?.isNight?.();if(typeof n==='boolean')return n;}catch(_){}return !!(c&&(c.gmlnight||c.rbNightGame));}
 function weatherFor(c,opts){
  if(!c)return weatherModel(opts||{});
  const home=homeSideOf(c)==null?1:homeSideOf(c);const homeTeam=teamMap(c,home);const homeName=teamName(c,home,'Home');
  const prof=teamProfile(homeTeam&&read(homeTeam,'name')?homeTeam:{name:homeName});const ind=indoorInfo(c);const nw=nativeWeather();
  return weatherModel({seed:weatherSeed(c),homeName,climate:prof.climate,indoor:ind.indoor,stadium:ind.stadium,nativeType:nw.type,nativeLevel:nw.level,night:isNight(c)});
 }
 function weatherLine(w){if(!w)return '';return w.label+(w.indoor?'':' • '+Math.round(w.tempF)+'°F'+(w.windMph>=5?' • WIND '+Math.round(w.windMph)+' MPH':''))+(w.night?' • NIGHT':'');}

 // ---- Crowd and home-field advantage -------------------------------------
 function winPctOf(team){const w=Number(read(team,'wins')),l=Number(read(team,'losses')),t=Number(read(team,'ties'))||0;if(!Number.isFinite(w)||!Number.isFinite(l)||w+l+t<=0)return null;return (w+t*.5)/(w+l+t);}
 function crowdFor(c,opts){
  const o=opts||{};const home=homeSideOf(c),away=home==null?1:1-home;
  const ht=teamMap(c,home==null?1:home),at=teamMap(c,away);
  const capacity=clamp(num(read(ht,'capacity')||read(ht,'stadium_capacity'),62000),15000,110000);
  const wp=winPctOf(ht);const recordBoost=wp==null?.5:wp;
  const playoff=!!(c&&(c.gmlplayoffs||c.gmlpostseason||read(ht,'playoff')||read(ht,'in_playoffs')));
  const rivalry=!!(c&&(c.rbRivalry||c.gmlrivalry||Number(read(ht,'rivalry'))>=.6));
  const scores=Array.isArray(c?.gmlteam_score)?c.gmlteam_score:[0,0];const hs=num(scores[home==null?1:home],0),as=num(scores[away],0),margin=hs-as;
  const q=Math.max(1,Math.round(num(c?.gmlquarter,1))),down=Math.round(num(c?.gmldown,0)),distance=num(c?.gmlyards,10),spot=num(c?.gmlscrimmage,-25),poss=num(c?.gmlpossession,-1);
  let attendance;
  try{const occ=Number(root.RBC27DynamicCrowd?.occupancy?.());if(Number.isFinite(occ)&&occ>0&&occ<=1.05)attendance=Math.min(capacity,Math.round(capacity*occ));}catch(_){}
  if(attendance==null)attendance=Math.round(capacity*clamp(.72+recordBoost*.22+(playoff?.06:0)+(rivalry?.03:0),.55,1));
  let noise=24+(clamp(capacity,35000,95000)-35000)/60000*14+recordBoost*10+(rivalry?8:0)+(playoff?8:0);
  const htOff=num(read(ht,'offense'),5),htDef=num(read(ht,'defense'),5);if(htOff>=8||htDef>=8)noise+=3;
  noise+=(attendance/capacity-.7)*20;
  if(margin>0)noise+=Math.min(6,margin*.6);else if(margin<0)noise-=Math.min(10,-margin*.5);
  if(q>=4&&Math.abs(margin)<=8)noise+=12;
  if(q>=4&&margin<=-15)noise-=16;if(margin<=-24&&q>=3)noise-=10;
  if(poss===0||poss===1){
   if(poss!==home){if(down===3)noise+=9+(distance>=8?3:0);else if(down===4)noise+=12;else if(spot>=30)noise+=5;}
   else noise-=4;
  }else if(q===1&&margin===0)noise+=3;
  noise+=clamp(num(o.momentum,0),-18,18);
  noise=clamp(noise,10,100);
  const neutral=home==null;
  return {noise:Math.round(noise),attendance,capacity,winPct:wp,homeSide:home,margin,quarter:q,down,possession:poss,neutral,rivalry,playoff,homeAdvantage:neutral?0:Math.round((noise/100)*100)/100};
 }
 function crowdNoise(c,offenseSide,opts){
  const cr=crowdFor(c,opts);if(cr.neutral)return Math.round(cr.noise*.5);
  const side=Number(offenseSide),base=side===cr.homeSide?cr.noise*.35:cr.noise*.95;
  let factor=1;try{const prof=profileForTeam(c,side);factor=1-clamp((num(prof.discipline,65)-50)/250,-.2,.2);}catch(_){}
  return clamp(Math.round(base*factor),0,100);
 }

 // ---- Game plans ----------------------------------------------------------
 const OFF_PLANS={
  'balanced':{label:'BALANCED',desc:'No extra bonus. Run your normal offense.'},
  'establish-run':{label:'ESTABLISH THE RUN',desc:'Run blocking +4.5% on called runs. Sets up play-action later.'},
  'quick-pass':{label:'QUICK PASS',desc:'Pass protection +3.5% and QB skill +0.7% on quick throws.'},
  'strike-deep':{label:'STRIKE DEEP',desc:'Receiver quality +6 and QB skill +0.9% on pass plays.'},
  'target-weak-cb':{label:'TARGET WEAK CORNER',desc:'Receiver quality +8 and QB skill +0.5% on pass plays.'}
 };
 const DEF_PLANS={
  'balanced':{label:'BALANCED',desc:'No extra shift. Keep the base defensive menu.'},
  'stop-run':{label:'STOP THE RUN',desc:'Defense shifts to Cover 1/3, a pinched front and +2.5% pressure chance on every defensive call.'},
  'pressure-qb':{label:'PRESSURE THE QB',desc:'Defense shifts to man and zone pressure with +10% pressure chance.'},
  'prevent-deep':{label:'PREVENT DEEP PASSES',desc:'Defense shifts to deep Cover 3/4 shells with -6% pressure chance.'},
  'tight-coverage':{label:'TIGHT COVERAGE',desc:'Defense leans Cover 1/0 with +2% pressure chance.'}
 };
 const OFF_PLAN_KEYS=Object.keys(OFF_PLANS),DEF_PLAN_KEYS=Object.keys(DEF_PLANS);
 let storeCache=null;
 function loadStore(){if(storeCache)return storeCache;let raw=null;try{raw=JSON.parse(root.localStorage?.getItem?.(KEY)||'null');}catch(_){}storeCache=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{plans:{}};if(!storeCache.plans||typeof storeCache.plans!=='object')storeCache.plans={};return storeCache;}
 function saveStore(){try{root.localStorage?.setItem?.(KEY,JSON.stringify(loadStore()));return true;}catch(_){return false;}}
 function normalizePlan(p){p=p&&typeof p==='object'?p:{};return {offense:OFF_PLANS[p.offense]?p.offense:'balanced',defense:DEF_PLANS[p.defense]?p.defense:'balanced'};}
 function planKeyFor(c){
  const a=teamName(c,0,'Away'),h=teamName(c,1,'Home');const au=read(teamMap(c,0),'uid'),hu=read(teamMap(c,1),'uid');
  return (au!=null?au:normName(a))+'_'+(hu!=null?hu:normName(h));
 }
 function getPlanByKey(key){const s=loadStore();return normalizePlan(s.plans[key]);}
 function planFor(c){return c?getPlanByKey(planKeyFor(c)):{offense:'balanced',defense:'balanced'};}
 function setPlanPart(c,part,value){if(!c)return {ok:false,error:'no-match'};const k=planKeyFor(c),s=loadStore(),plan=getPlanByKey(k);if(part==='offense'){if(!OFF_PLANS[value])return {ok:false,error:'invalid-offense-plan'};plan.offense=value;}else if(part==='defense'){if(!DEF_PLANS[value])return {ok:false,error:'invalid-defense-plan'};plan.defense=value;}else return {ok:false,error:'invalid-part'};s.plans[k]=plan;if(!saveStore())return {ok:false,error:'storage-unavailable'};return {ok:true,plan:clone(plan)};}
 function clearPlan(c){if(!c)return {ok:false,error:'no-match'};const s=loadStore();delete s.plans[planKeyFor(c)];saveStore();return {ok:true,plan:{offense:'balanced',defense:'balanced'}};}
 function planSummary(plan){plan=normalizePlan(plan);const out=[];if(plan.offense!=='balanced')out.push(OFF_PLANS[plan.offense].label+': '+OFF_PLANS[plan.offense].desc);if(plan.defense!=='balanced')out.push(DEF_PLANS[plan.defense].label+': '+DEF_PLANS[plan.defense].desc);return out.length?out:['BALANCED on both sides. No extra modifiers are active.'];
 }
 // ---- CPU coaching decisions ---------------------------------------------
 function chooseOffense(input,rng){
  const p=input||{},profile=p.profile||teamProfile('Team');const scheme=OFF_SCHEMES[profile.offense]||OFF_SCHEMES.multiple;
  const st=p.state||{};const down=clamp(Math.round(num(st.down,1)),1,4),distance=Math.max(1,num(st.distance,10)),spot=clamp(num(st.spot,-25),-50,50);
  const quarter=Math.max(1,Math.round(num(st.quarter,1))),clock=Math.max(0,num(st.clock,900)),diff=num(st.scoreDiff,0);
  const aggr=clamp(num(profile.aggression,scheme.aggression||50),0,100),ag=(aggr-50)/100;
  const w={run:0,short:0,medium:0,long:0};for(const k of ['run','short','medium','long'])w[k]=num(scheme.mix[k],.25);
  const add=(k,v)=>{w[k]+=v;};
  const wx=(p.weather&&p.weather.effects)||{};const rb=num(wx.runBias,0);if(rb>0){add('run',rb);add('short',-rb*.35);add('medium',-rb*.35);add('long',-rb*.30);}
  const twoMin=(quarter===2||quarter===4||quarter>=5)&&clock<=120,late=quarter>=4,red=spot>=35,goal=spot>=45;
  if(st.garbage){add('run',.16);add('short',.02);add('medium',-.09);add('long',-.09);}
  if(down===3){
   if(distance<=2){add('run',.08);add('short',.05);add('medium',-.05);add('long',-.08);}
   else if(distance>=8){add('run',-.10);add('short',.02);add('medium',.06);add('long',.02+Math.max(0,ag)*.04);}
  }
  if(down===4){
   if(distance<=2){add('run',.03);add('short',.04);add('medium',-.03);add('long',-.04);}
   else if(distance>=8){add('run',-.12);add('short',.01);add('medium',.07);add('long',.05+Math.max(0,ag)*.06);}
   else{add('short',.04);add('medium',.03);add('run',-.02);}
  }
  if(twoMin){
   if(diff<0){add('run',-.14);add('short',.07);add('medium',.07);add('long',.02+Math.max(0,ag)*.04);if(clock<=40){add('short',.03);add('long',.01);}}
   else{add('run',.12);add('short',.04);add('medium',-.08);add('long',-.10);}
  }else if(late){
   if(diff>0){if(clock<=300){add('run',.13);add('short',.03);add('medium',-.08);add('long',-.10);}if(diff>=10&&clock<=300)add('run',.05);if(diff>=17&&clock<=420)add('run',.05);}
   else if(diff<0){if(clock<=300){add('run',-.10);add('short',.05);add('medium',.07);add('long',.02+Math.max(0,ag)*.04);}if(diff<=-10&&clock<=180){add('run',-.05);add('short',.03);add('medium',.04);add('long',.03);}}
  }
  if(red){add('run',.07);add('short',.04);add('medium',-.03);add('long',-.10);}
  if(goal){add('run',.07);add('short',.03);add('medium',-.04);add('long',-.06);}
  if(!red&&distance>=12&&down<=2){add('run',-.04);add('short',-.02);add('medium',.04);add('long',.02);}
  if(down===2&&distance<=3){add('run',.02);add('short',-.01);add('long',.05+Math.max(0,ag)*.05);}
  if(down===1&&distance<=3){add('run',.03);add('long',.02);}
  add('long',ag*.05);add('run',-ag*.025);
  const tempo=(clamp(num(profile.tempo,60),0,100)-50)/100;if(tempo){add('short',tempo*.04);add('run',-tempo*.025);}
  const talent=p.personnel;
  if(talent){
   const rbSkill=num(talent.rbSkill,NaN),wrSkill=num(talent.wrSkill,NaN);
   if(Number.isFinite(rbSkill)){if(rbSkill>=8)add('run',.03);else if(rbSkill<=4)add('run',-.03);}
   if(Number.isFinite(wrSkill)){if(wrSkill>=8){add('short',.01);add('medium',.01);add('long',.015);}else if(wrSkill<=4){add('run',.025);add('short',.01);}}
  }
  const dprof=p.opponentDefense,dscheme=dprof&&DEF_SCHEMES[dprof.defense];
  if(dscheme){
   const cov=dscheme.cov,c0=cov[0]||0,c1=cov[1]||0,c2=cov[2]||0,c3=cov[3]||0,c4=cov[4]||0,man=c0+c1,zone=c2+c3+c4,all=Math.max(1,man+zone);
   if(man/all>.55){add('short',.04);add('medium',.01);add('long',-.03);add('run',-.01);}
   if(zone/all>.74){add('run',.035);add('medium',.025);add('short',-.02);}
   if(dscheme.blitz>=.05){add('short',.04);add('run',-.015);add('long',-.02);}
   if(num(dprof.defenseRating,5)<=4&&num(profile.offenseRating,5)>=7){add('long',.03);add('medium',.02);}
  }
  const op=p.opponentPlan;
  if(op==='stop-run'){add('run',-.09);add('short',.045);add('medium',.035);add('long',.02);}
  else if(op==='pressure-qb'){add('short',.06);add('run',.02);add('medium',.01);add('long',-.02);}
  else if(op==='prevent-deep'){add('run',.07);add('short',.045);add('long',-.10);add('medium',-.025);}
  else if(op==='tight-coverage'){add('run',.04);add('short',.02);add('long',-.03);add('medium',-.01);}
  const recent=Array.isArray(p.recentCalls)?p.recentCalls.slice(-5):[];
  if(recent.length){
   const last=recent[recent.length-1],counts={};recent.forEach(x=>counts[x]=(counts[x]||0)+1);
   for(const k of ['run','short','medium','long']){if(k===last)w[k]*=.55;if(counts[k]>=2)w[k]*=.75;if(counts[k]>=3)w[k]*=.65;}
   if(recent.length>=2&&recent[recent.length-1]===recent[recent.length-2])w[last]*=.6;
  }
  const adj=p.adjustment&&p.adjustment.offense&&p.adjustment.offense.callMultipliers;if(adj)for(const k of ['run','short','medium','long'])w[k]*=clamp(num(adj[k],1),.6,1.4);
  let total=0;for(const k of ['run','short','medium','long']){w[k]=Math.max(.02,num(w[k],.02));total+=w[k];}
  for(const k of ['run','short','medium','long'])w[k]=Math.round(w[k]/total*1000)/1000;
  const r=clamp(typeof rng==='function'?Number(rng()):Math.random(),0,.999999);
  let acc=0,call='short';for(const k of ['run','short','medium','long']){acc+=w[k];if(r<acc){call=k;break;}}
  let note=down===3?'third down':down===4?'fourth down':twoMin?(diff<0?'two-minute comeback':'two-minute clock'):(st.garbage?'clock management':(late&&diff>0&&clock<=300?'four-minute lead':(red?'red zone':(aggr>=68?'aggressive call':(aggr<=42?'conservative call':'base call')))));
  return {call,weights:w,reason:scheme.label+' • '+note+' ('+Math.round(w[call]*100)+'%)'};
 }
 function fourthDownDecision(input){
  const o=input||{},st=o.state||o,profile=o.profile||{};const distance=Math.max(1,num(st.distance,10)),spot=clamp(num(st.spot,-25),-50,50);
  const quarter=Math.max(1,Math.round(num(st.quarter,1))),clock=Math.max(0,num(st.clock,900)),diff=num(st.scoreDiff,0);
  const aggr=clamp(num(profile.aggression,50),0,100),fgDistance=Math.max(18,Math.round(64-spot)),fgMax=st.indoor?57:54,inFg=fgDistance<=fgMax&&spot>=-4;
  const twoMin=(quarter===2||quarter===4||quarter>=5)&&clock<=120,late=quarter>=4,garbage=!!st.garbage||(late&&diff>=21&&clock<=300);
  const out=(action,reason,confidence)=>({action,fgDistance,reason,confidence:Math.round(clamp(confidence,0,1)*100)/100});
  if(inFg&&late&&diff>0&&diff<=8&&clock<=300&&distance>=2)return out('field-goal','Take the points and protect the lead.',.72);
  if(garbage&&diff>0)return out('punt','Protect the lead and play field position.',.7);
  if(late&&clock<=120&&diff<0&&diff>=-8){
   if(distance<=8||spot>=0||clock<=45)return out('go','Two-minute football: keep the drive alive.',.68);
  }
  let go=false,why='';
  if(distance<=1){
   if(spot>=-10||(spot>=-25&&(late||aggr>=60))){go=true;why='Fourth and short: stay on the field.';}
   else if(spot>=15&&aggr>=50){go=true;why='Short yardage in plus territory.';}
  }else if(distance<=3){
   if(spot>=20&&!(inFg&&late&&diff>0)){go=true;why='Fourth and short in scoring range.';}
   else if(spot>=0&&((late&&diff<=0)||aggr>=62)){go=true;why='Crossed midfield with a short chance to convert.';}
   else if(late&&diff<0&&spot>=-20){go=true;why='Chasing points in the fourth quarter.';}
  }else if(distance<=6){
   if(spot>=30){go=true;why='Fourth and medium inside the red zone.';}
   else if(late&&diff<=-4&&spot>=10){go=true;why='Need points: plus territory and trailing.';}
   else if(aggr>=78&&spot>=15){go=true;why='Aggressive coach trusts the offense.';}
  }else{
   if(late&&clock<=120&&diff>=-8&&spot>=10){go=true;why='Desperation drive late.';}
   else if(aggr>=88&&spot>=20&&distance<=10){go=true;why='High-risk coach goes for it.';}
  }
  if(go)return out('go',why,.55+(aggr-50)/300);
  if(inFg)return out('field-goal',fgDistance+'-yard field goal attempt',.7);
  return out('punt','Play field position.',.65);
 }
 function timeoutRecommendation(input){
  const o=input||{};const c=o.cont||o;
  if(!c||typeof c!=='object')return false;
  const q=Math.round(num(c.gmlquarter,1)),secs=num(c.gmlminutes,0)*60+num(c.gmlseconds,0);
  if(!(q===2||q===4)||secs<=0||secs>45)return false;
  const side=Number(c.gmlhuman_team);if(side!==0&&side!==1)return false;
  const scores=Array.isArray(c.gmlteam_score)?c.gmlteam_score:[0,0];const diff=num(scores[side],0)-num(scores[1-side],0);
  if(diff>0||(diff===0&&q!==4))return false;if(diff<-8)return false;
  const to=side===1?num(c.gmltimeouts_p2,0):num(c.gmltimeouts,0),aggr=clamp(num(o.profile&&o.profile.aggression,50),0,100);
  if(to<=0)return false;const limit=24+Math.round(aggr*.16);
  return secs<=limit;
 }
 function halftimePlan(plays){
  const out={0:{offense:{callMultipliers:{run:1,short:1,medium:1,long:1},notes:[]},defense:{coverageBias:[0,0,0,0,0],front:null,blitz:0,notes:[]}},1:{offense:{callMultipliers:{run:1,short:1,medium:1,long:1},notes:[]},defense:{coverageBias:[0,0,0,0,0],front:null,blitz:0,notes:[]}}};
  const list=Array.isArray(plays)?plays.filter(p=>p&&p.quarter<=2):[];
  for(const team of [0,1]){
   const own=list.filter(p=>p.possession===team&&p.call&&Number.isFinite(Number(p.yards)));
   const mult=out[team].offense.callMultipliers;
   for(const k of ['run','short','medium','long']){
    const rows=own.filter(p=>p.call===k);if(rows.length<2)continue;const avg=rows.reduce((a,p)=>a+Number(p.yards),0)/rows.length;
    if(k==='run'){if(avg<3.2){mult.run=.82;out[team].offense.notes.push('Run game stalled ('+avg.toFixed(1)+' yds/call): fewer early-down runs.');}else if(avg>5.5){mult.run=1.12;out[team].offense.notes.push('Run game worked ('+avg.toFixed(1)+' yds/call): stay on the ground.');}}
    else if(k==='short'){if(avg<4.5){mult.short=.84;out[team].offense.notes.push('Short passing was inefficient ('+avg.toFixed(1)+' yds/call).');}else if(avg>8){mult.short=1.10;out[team].offense.notes.push('Short passing moved the chains ('+avg.toFixed(1)+' yds/call).');}}
    else if(k==='medium'){if(avg<5){mult.medium=.86;out[team].offense.notes.push('Intermediate throws were covered ('+avg.toFixed(1)+' yds/call).');}else if(avg>11){mult.medium=1.10;out[team].offense.notes.push('Intermediate window was open ('+avg.toFixed(1)+' yds/call).');}}
    else if(k==='long'){if(avg<6){mult.long=.80;out[team].offense.notes.push('Deep shots did not connect ('+avg.toFixed(1)+' yds/call).');}else if(avg>=15){mult.long=1.15;out[team].offense.notes.push('Deep shots paid off ('+avg.toFixed(1)+' yds/call).');}}
   }
   const opp=list.filter(p=>p.possession!==team&&p.call),n=opp.length,d=out[team].defense;
   if(n>=4){
    const runs=opp.filter(p=>p.call==='run').length,passes=n-runs;
    if(runs/n>=.58){d.coverageBias=[4,6,-4,6,-4];d.front='pinched';d.blitz=.03;d.notes.push('Opponent leaned on the run: load the box and play Cover 1/3.');}
    else if(passes/n>=.62){d.coverageBias=[-2,-4,7,6,2];d.front='spread';d.blitz=-.01;d.notes.push('Opponent leaned on the pass: deeper shell and more Cover 2/3.');}
    const deep=opp.filter(p=>p.call==='medium'||p.call==='long');
    if(deep.length>=2){const avg=deep.reduce((a,p)=>a+num(p.yards,0),0)/deep.length;if(avg>=12){d.coverageBias[3]+=4;d.coverageBias[4]+=3;d.notes.push('Deep passes hurt: safeties are staying deeper.');}else if(avg<4){d.coverageBias[1]+=4;d.blitz+=.02;d.notes.push('Deep choices were covered: tighter underneath leverage.');}}
   }
  }
  return out;
 }

 // ---- Live tracker --------------------------------------------------------
 function turnoverSignals(c){
  const out={intThrown:[0,0],fumbles:[0,0],picks:[0,0],passAtt:[0,0],rushAtt:[0,0]};
  for(const side of [0,1])for(const map of rosterMaps(c,side)){
   const pos=posGroup(read(map,'position'));
   if(pos==='QB'){out.intThrown[side]+=num(read(map,'stat_int'),0);out.fumbles[side]+=num(read(map,'stat_fumbles'),0);out.passAtt[side]+=num(read(map,'stat_attempts'),0);out.rushAtt[side]+=num(read(map,'stat_rush_attempts'),0);}
   else if(pos==='RB'||pos==='WR'||pos==='TE'){out.fumbles[side]+=num(read(map,'stat_fumbles'),0);out.rushAtt[side]+=num(read(map,'stat_rush_attempts'),0);}
   else if(pos==='DL'||pos==='LB'||pos==='DB'||pos==='S')out.picks[side]+=num(read(map,'stat_int'),0);
  }
  return out;
 }
 function trackerReset(t,c){
  t.initialized=true;t.awayName=teamName(c,0,'Away');t.homeName=teamName(c,1,'Home');t.awayUid=read(teamMap(c,0),'uid');t.homeUid=read(teamMap(c,1),'uid');
  t.lastSnapNo=null;t.lastSnap=null;t.plays=[];t.drives=[];t.currentDrive=null;t.scoring=[];t.quarterScores=[[0,0],[0,0],[0,0],[0,0]];
  t.thirdDown={attempts:[0,0],converts:[0,0]};t.redZone={trips:[0,0],scores:[0,0]};t.lastQuarter=null;t.lastClock=0;t.lastScoreSum=0;t.trackedSnaps=0;
 }
 function createTracker(){const t={initialized:false};trackerReset(t,{});t.initialized=false;return t;}
 function closeDrive(t,drive,result){
  if(!drive)return;if(result)drive.result=result;if(!drive.result)drive.result='POSSESSION';
  if(drive.redZone&&drive.points>=3)t.redZone.scores[drive.team]++;
  t.drives.push({team:drive.team,startQuarter:drive.startQuarter,startClock:drive.startClock,startSpot:drive.startSpot,plays:drive.plays,yards:drive.yards,points:drive.points,redZone:!!drive.redZone,result:drive.result});
  if(t.drives.length>40)t.drives.shift();
 }
 function resolveBetween(t,prev,next){
  const sx=next.score[0]-prev.score[0],sy=next.score[1]-prev.score[1];
  let scoringTeam=null,points=0;if(sx>0||sy>0){scoringTeam=sx>=sy?0:1;points=scoringTeam===0?sx:sy;}
  const off=prev.possession,def=1-off,now=next.signals||{intThrown:[0,0],fumbles:[0,0],picks:[0,0],passAtt:[0,0],rushAtt:[0,0]},was=prev.signals||{intThrown:[0,0],fumbles:[0,0],picks:[0,0],passAtt:[0,0],rushAtt:[0,0]};
  const gave=now.intThrown[off]>was.intThrown[off]||now.fumbles[off]>was.fumbles[off]||now.picks[def]>was.picks[def];
  const passDelta=((now.passAtt&&now.passAtt[off])||0)-((was.passAtt&&was.passAtt[off])||0),rushDelta=((now.rushAtt&&now.rushAtt[off])||0)-((was.rushAtt&&was.rushAtt[off])||0);
  const playType=passDelta>0||rushDelta>0?(rushDelta>passDelta?'run':'pass'):null;
  const turnover=scoringTeam==null&&next.possession!==off&&gave;
  let yards=null;if(scoringTeam==null&&next.possession===off)yards=next.spot-prev.spot;
  let result='play';
  if(scoringTeam===off&&points>=6)result='touchdown';else if(scoringTeam===off&&points===3)result='field-goal';else if(scoringTeam===off)result='score';
  else if(scoringTeam===def)result='defensive-score';
  else if(turnover)result='turnover';
  else if(next.possession!==off){if(prev.down===4&&next.spot<prev.spot-6)result='punt';else if(prev.down===4&&Math.abs(next.spot-prev.spot)<=12)result='downs-or-missed-fg';else result='possession-change';}
  else result=yards>=prev.distance?'first-down':(yards<0?'loss':'gain');
  if(prev.down===3){t.thirdDown.attempts[off]++;const converted=scoringTeam===off||(next.possession===off&&(next.down===1||(yards!=null&&yards>=prev.distance)));if(converted)t.thirdDown.converts[off]++;}
  const drive=t.currentDrive&&t.currentDrive.team===off?t.currentDrive:null;
  if(drive){
   drive.plays++;if(yards!=null&&!scoringTeam)drive.yards+=yards;
   if(scoringTeam===off){drive.points+=points;drive.result=points>=6?'TD':points===3?'FG':'SCORE';}
   else if(next.possession!==off)drive.result=turnover?'TURNOVER':result==='punt'?'PUNT':result==='downs-or-missed-fg'?'DOWNS / MISSED FG':'POSSESSION';
  }
  if(scoringTeam!=null){
   const qi=clamp((prev.quarter||1)-1,0,8);while(t.quarterScores.length<=qi)t.quarterScores.push([0,0]);t.quarterScores[qi][scoringTeam]+=points;
   t.scoring.push({quarter:prev.quarter,clock:prev.clock,team:scoringTeam,points,result,away:next.score[0],home:next.score[1]});if(t.scoring.length>30)t.scoring.shift();
  }
  if(scoringTeam===off||next.possession!==off){if(drive){if(!drive.result)drive.result=scoringTeam===off?(points>=6?'TD':points===3?'FG':'SCORE'):'POSSESSION';closeDrive(t,drive,drive.result);}t.currentDrive=null;}
  const play={snapNo:prev.snapNo,quarter:prev.quarter,clock:prev.clock,possession:off,down:prev.down,distance:prev.distance,spot:prev.spot,yards,result,scoringTeam,points,playType,away:next.score[0],home:next.score[1],quarterAfter:next.quarter,clockAfter:next.clock};
  t.plays.push(play);if(t.plays.length>140)t.plays.shift();
  return play;
 }
 function trackerObserve(t,c){
  if(!t||!c||typeof c!=='object')return null;
  if(!Array.isArray(c.gmlteam_score))return null;const score=[num(c.gmlteam_score[0],0),num(c.gmlteam_score[1],0)];
  const quarter=Math.round(num(c.gmlquarter,1));if(quarter<1)return null;
  const snapNo=Number(c.gmlsnaps);if(!Number.isFinite(snapNo))return null;
  const clock=Math.max(0,num(c.gmlminutes,0)*60+num(c.gmlseconds,0));
  const down=Math.round(num(c.gmldown,0)),poss=Number(c.gmlpossession),spotRaw=num(c.gmlscrimmage,NaN);
  const stateOk=c.gmlstate==null||Number(c.gmlstate)===2;
  const preSnap=stateOk&&down>=1&&down<=4&&(poss===0||poss===1)&&Number.isFinite(spotRaw);
  let reset=false;
  const au=read(teamMap(c,0),'uid'),hu=read(teamMap(c,1),'uid');
  if(!t.initialized||t.awayUid!==au||t.homeUid!==hu||t.lastSnapNo==null||snapNo<t.lastSnapNo-3||(t.lastQuarter!=null&&quarter<t.lastQuarter-1)||(t.lastQuarter>=4&&quarter<=2)||score[0]+score[1]<t.lastScoreSum||(t.lastQuarter>=3&&quarter===1)){
   trackerReset(t,c);reset=true;t.lastSnapNo=snapNo-1; // force first snap even if snapNo is 0
  }
  let newSnap=null,resolved=null;
  if(preSnap){
   const snapKey=snapNo;
   if(!t.lastSnap||t.lastSnap.snapNo!==snapKey){
    const spot=clamp(Math.round(spotRaw),-50,50),dist=Math.max(1,Math.round(num(c.gmlyards,10)));
    const snap={snapNo:snapKey,quarter,clock,possession:poss,down,distance:dist,spot,score:score.slice(),signals:turnoverSignals(c)};
    if(t.lastSnap)resolved=resolveBetween(t,t.lastSnap,snap);
    t.lastSnap=snap;t.lastSnapNo=snapKey;t.trackedSnaps++;
    if(!t.currentDrive||t.currentDrive.team!==poss){if(t.currentDrive)closeDrive(t,t.currentDrive,null);t.currentDrive={team:poss,startQuarter:quarter,startClock:clock,startSpot:spot,plays:0,yards:0,points:0,redZone:false};}
    if(t.currentDrive&&!t.currentDrive.redZone&&spot>=30){t.currentDrive.redZone=true;t.redZone.trips[poss]++;}
    newSnap=snap;
   }
  }
  t.lastQuarter=quarter;t.lastClock=clock;t.lastScoreSum=score[0]+score[1];if(t.lastSnapNo==null||snapNo>t.lastSnapNo)t.lastSnapNo=Math.max(t.lastSnapNo==null?snapNo:t.lastSnapNo,snapNo);
  return {reset,newSnap,resolved};
 }
 function fieldText(spot){spot=Math.round(num(spot,0));if(spot===0)return 'MIDFIELD';if(spot<0)return 'OWN '+Math.max(0,50+spot);return 'OPP '+Math.min(50,spot);}
 function downText(down,distance){const d=({1:'1ST',2:'2ND',3:'3RD',4:'4TH'})[Math.round(Number(down))]||String(down||'').toUpperCase();return d+' & '+Math.max(1,Math.round(num(distance,10)));}
 // ---- Film Room -----------------------------------------------------------
 function fmtClock(sec){sec=Math.max(0,Math.round(num(sec,0)));return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');}
 function teamAbbr(name){const s=String(name||'TEAM').toUpperCase().replace(/[^A-Z0-9]/g,'');return s.slice(0,4)||'TEAM';}
 function resultLabel(r){return ({touchdown:'TOUCHDOWN','field-goal':'FIELD GOAL',score:'SCORE','defensive-score':'DEFENSIVE SCORE',turnover:'TURNOVER',punt:'PUNT','downs-or-missed-fg':'DOWNS / MISSED FG','possession-change':'POSSESSION CHANGE','first-down':'1ST DOWN',loss:'LOSS',gain:'GAIN',play:'PLAY'})[r]||String(r||'PLAY').toUpperCase();}
 function playText(p,abbrs){if(!p)return '';const t=abbrs[p.possession]||'—';let s='Q'+p.quarter+' '+fmtClock(p.clock)+' • '+t+' • '+downText(p.down,p.distance)+' at '+fieldText(p.spot);s+=' → '+(p.yards!=null?((p.yards>=0?'+':'')+p.yards+' yds • '):'')+resultLabel(p.result);if(p.points)s+=' • '+p.points+' PTS';return s;}
 function lineSummary(line){
  if(!line)return '';const p=line.pos;
  if(p==='QB')return line.comp+'/'+line.att+', '+line.yds+' PASS YDS, '+line.td+' TD, '+line.int+' INT'+(line.rushYds?' • '+line.rushYds+' RUSH YDS':'');
  if(p==='RB')return line.carries+' CAR, '+line.rushYds+' RUSH YDS, '+line.rushTd+' RUSH TD'+(line.rec?' • '+line.rec+' REC, '+line.yds+' YDS':'');
  if(p==='WR'||p==='TE')return line.rec+' REC, '+line.yds+' YDS, '+line.td+' TD';
  if(p==='K')return line.fg+'/'+line.fga+' FG, '+line.xp+'/'+line.xpa+' XP';
  if(p==='OL')return line.blocks+' BLOCKS';
  return line.tackles+' TKL, '+line.sacks+' SACK, '+line.int+' INT';
 }
 function callForPlay(play,callLog){
  if(!play||!Array.isArray(callLog))return null;
  let hit=callLog.find(e=>Number(e.snapNo)===Number(play.snapNo)&&e.team===play.possession&&e.call);
  if(!hit)hit=callLog.slice().reverse().find(e=>e.team===play.possession&&e.quarter===play.quarter&&e.down===play.down&&e.spot===play.spot&&e.distance===play.distance&&e.call);
  return hit?hit.call:null;
 }
 function teamStatsFromRoster(roster){
  const lines=(roster||[]).map(p=>p.line).filter(Boolean);const sum=(positions,key)=>lines.filter(l=>positions.includes(l.pos)).reduce((a,l)=>a+num(l[key],0),0);
  const rushAtt=lines.reduce((a,l)=>a+(l.pos==='RB'?num(l.carries,0):num(l.rushAtt,0)),0);
  return {passYds:sum(['QB'],'yds'),passTd:sum(['QB'],'td'),comp:sum(['QB'],'comp'),att:sum(['QB'],'att'),intThrown:sum(['QB'],'int'),sacksAllowed:sum(['QB'],'sacks'),
   rushYds:sum(['QB','RB','WR','TE'],'rushYds'),rushAtt,rushTd:sum(['QB','RB','WR','TE'],'rushTd'),
   recYds:sum(['RB','WR','TE'],'yds'),rec:sum(['RB','WR','TE'],'rec'),recTd:sum(['RB','WR','TE'],'td'),
   takeaways:sum(['DL','LB','DB','S'],'int'),defSacks:sum(['DL','LB','DB','S'],'sacks'),tackles:sum(['DL','LB','DB','S'],'tackles'),
   offensiveFumbles:sum(['QB','RB','WR','TE'],'fumbles'),defensiveFumbles:sum(['DL','LB','DB','S'],'fumbles')};
 }
 function buildFilmRoom(c,r,opts){
  if(!c)return null;const t=r&&r.tracker?r.tracker:createTracker();const profiles=profilesFor(c);const weather=weatherFor(c);const crowd=crowdFor(c,{momentum:r&&r.momentum});
  const rosters=[0,1].map(side=>collectRoster(c,side,profiles[side]));const names=[teamName(c,0,'Away'),teamName(c,1,'Home')],abbrs=[teamAbbr(names[0]),teamAbbr(names[1])];
  const score=Array.isArray(c.gmlteam_score)?[num(c.gmlteam_score[0],0),num(c.gmlteam_score[1],0)]:[0,0];
  const quarter=Math.round(num(c.gmlquarter,1)),clock=Math.max(0,num(c.gmlminutes,0)*60+num(c.gmlseconds,0));
  const rosterAvailable=[rosters[0].length>0,rosters[1].length>0];
  const teamStats=[null,null],leaders=[{passing:[],rushing:[],receiving:[],defense:[]},{passing:[],rushing:[],receiving:[],defense:[]}],grades=[];
  for(const side of [0,1]){
   teamStats[side]=rosterAvailable[side]?teamStatsFromRoster(rosters[side]):null;
   const rows=rosters[side].filter(x=>x.grade!=null).map(x=>({side,team:abbrs[side],name:x.name,pos:x.posLabel,grade:x.grade,line:x.line,summary:lineSummary(x.line)}));
   grades.push(...rows);
   const lineRows=rosters[side].map(x=>x.line);
   leaders[side].passing=lineRows.filter(l=>l.pos==='QB'&&l.att>0).sort((a,b)=>b.yds-a.yds).slice(0,3).map(l=>({side,team:abbrs[side],name:l.name,pos:l.pos,summary:lineSummary(l),value:l.yds}));
   leaders[side].rushing=lineRows.filter(l=>(l.pos==='RB'&&l.carries>0)||(l.rushYds>0||l.rushAtt>0)).sort((a,b)=>b.rushYds-a.rushYds).slice(0,3).map(l=>({side,team:abbrs[side],name:l.name,pos:l.pos,summary:l.pos==='QB'?l.rushYds+' RUSH YDS, '+l.rushTd+' RUSH TD':lineSummary(l),value:l.rushYds}));
   leaders[side].receiving=lineRows.filter(l=>['RB','WR','TE'].includes(l.pos)&&(l.rec>0||l.yds>0)).sort((a,b)=>b.yds-a.yds).slice(0,3).map(l=>({side,team:abbrs[side],name:l.name,pos:l.pos,summary:lineSummary(l),value:l.yds}));
   leaders[side].defense=lineRows.filter(l=>['DL','LB','DB','S'].includes(l.pos)&&(l.tackles>0||l.sacks>0||l.int>0||l.fumbles>0)).sort((a,b)=>(gradeLine(b)||0)-(gradeLine(a)||0)||b.tackles-a.tackles).slice(0,3).map(l=>({side,team:abbrs[side],name:l.name,pos:l.pos,summary:lineSummary(l),value:gradeLine(l)||l.tackles}));
  }
  grades.sort((a,b)=>b.grade-a.grade||b.line.yds-a.line.yds);
  const winSide=score[0]>score[1]?0:score[1]>score[0]?1:null;
  let pog=null;if(grades.length){const pool=winSide==null?grades:grades.filter(g=>g.side===winSide);pog=pool.slice().sort((a,b)=>b.grade-a.grade)[0]||null;if(!pog)pog=grades[0];}
  // Penalty breakdown comes from the live officiating history, never invented.
  let penEvents=[];try{penEvents=Array.isArray(root.RBULivePenalties?.history?.(c))?root.RBULivePenalties.history(c):[];}catch(_){}
  const penalties={away:{count:0,yards:0},home:{count:0,yards:0},list:[]};
  for(const ev of penEvents){
   if(!ev)continue;const side=ev.side===0||ev.side===1?ev.side:null;const enforced=ev.accepted===true&&!ev.declined&&!ev.overturned&&!ev.offsetting&&!ev.recordedOnly;
   if(side!=null&&enforced){const bucket=side===0?penalties.away:penalties.home;bucket.count++;bucket.yards+=num(ev.yards,0);}
   const q=ev.quarter!=null?'Q'+ev.quarter:'';const when=q?(ev.minutes!=null||ev.seconds!=null?' '+fmtClock(num(ev.minutes,0)*60+num(ev.seconds,0)):''):'';
   const status=ev.offsetting?'OFFSETTING':(ev.recordedOnly?'RECORDED ONLY':(ev.overturned?'OVERTURNED':(ev.declined?'DECLINED':(ev.accepted===true?'ENFORCED':'NOT ENFORCED'))));
   penalties.list.push({team:side==null?'—':abbrs[side],label:ev.label||ev.id||'Penalty',status,yards:num(ev.yards,0),when:(q+when).trim()});
  }
  if(penalties.list.length>20)penalties.list=penalties.list.slice(-20);
  const callCounts=[{run:0,short:0,medium:0,long:0},{run:0,short:0,medium:0,long:0}];
  for(const e of (r&&r.callLog)||[]){if(e&&e.team!=null&&callCounts[e.team]&&callCounts[e.team][e.call]!=null)callCounts[e.team][e.call]++;}
  const plays=(t.plays||[]).map(p=>{const call=callForPlay(p,(r&&r.callLog)||[]);const row=Object.assign({},p,{call,team:abbrs[p.possession]||'—'});row.text=playText(row,abbrs)+(call?' • '+String(call).toUpperCase():'');return row;});
  const keyPlays=plays.filter(p=>p.points>0||p.result==='turnover'||(p.yards!=null&&p.yards>=18)).slice(-10).reverse().slice(0,8);
  const scoring=(t.scoring||[]).map(s=>Object.assign({},s,{team:abbrs[s.team]||'—'}));
  const drives=(t.drives||[]).map(d=>Object.assign({},d,{team:abbrs[d.team]||'—'}));
  const third={away:{att:t.thirdDown?.attempts?.[0]||0,conv:t.thirdDown?.converts?.[0]||0},home:{att:t.thirdDown?.attempts?.[1]||0,conv:t.thirdDown?.converts?.[1]||0}};
  const redZone={away:{trips:t.redZone?.trips?.[0]||0,scores:t.redZone?.scores?.[0]||0},home:{trips:t.redZone?.trips?.[1]||0,scores:t.redZone?.scores?.[1]||0}};
  const adjustments=[null,null];for(const side of [0,1]){const a=r&&r.halftime&&r.halftime[side];if(a)adjustments[side]={offenseNotes:(a.offense&&a.offense.notes)||[],defenseNotes:(a.defense&&a.defense.notes)||[]};}
  const film={version:1,savedAt:Date.now(),final:quarter>=4&&clock===0,quarter,clock,awayName:names[0],homeName:names[1],abbrs,score,weather,crowd,
   profiles:profiles.map(p=>({name:p.name,offense:p.offenseLabel,defense:p.defenseLabel,aggression:p.aggression,tempo:p.tempo,discipline:p.discipline})),
   quarterScores:(t.quarterScores||[]).map(x=>[num(x[0],0),num(x[1],0)]),rosterAvailable,teamStats,
   thirdDown:third,redZone,penalties,teams:abbrs.map((a,i)=>({abbr:a,name:names[i],profile:profiles[i]})),
   scoring,drives:drives.slice(-26),plays:plays.slice(-80),keyPlays,
   leaders,leadersFlat:{passing:[].concat(leaders[0].passing,leaders[1].passing).sort((a,b)=>num(b.value,0)-num(a.value,0)).slice(0,6),rushing:[].concat(leaders[0].rushing,leaders[1].rushing).sort((a,b)=>num(b.value,0)-num(a.value,0)).slice(0,6),receiving:[].concat(leaders[0].receiving,leaders[1].receiving).sort((a,b)=>num(b.value,0)-num(a.value,0)).slice(0,6),defense:[].concat(leaders[0].defense,leaders[1].defense).sort((a,b)=>num(b.value,0)-num(a.value,0)).slice(0,6)},
   grades:grades.slice(0,12),playerOfGame:pog,playerRows:grades.slice(0,24),
   tendencies:{calls:callCounts,tracked:[Object.values(callCounts[0]).reduce((a,b)=>a+b,0),Object.values(callCounts[1]).reduce((a,b)=>a+b,0)]},adjustments,
   trackedSnaps:t.trackedSnaps||0,lastSnapNo:t.lastSnapNo||null};
  return film;
 }
 function compactFilm(film){
  if(!film)return null;const out=clone(film);out.plays=(out.plays||[]).slice(-60);out.drives=(out.drives||[]).slice(-22);out.penalties&&(out.penalties.list=(out.penalties.list||[]).slice(-14));return out;
 }
 function saveLastFilmRoom(film){try{const c=compactFilm(film);root.localStorage?.setItem?.(LAST_KEY,JSON.stringify(c));return true;}catch(_){return false;}}
 function lastFilmRoom(){try{const raw=JSON.parse(root.localStorage?.getItem?.(LAST_KEY)||'null');return raw&&typeof raw==='object'&&raw.version===1?raw:null;}catch(_){return null;}}
 // ---- Runtime, native modifiers and automatic integration ----------------
 let runtimes=new WeakMap();
 function controller(){try{return root.RBC27?.controller?.()||null;}catch(_){return null;}}
 function online(){try{return !!root.RBC27?.online?.();}catch(_){return false;}}
 function practiceMode(){try{return !!(root.global?.gmlgamepractice||root.RBEPracticeMode?.active?.()||root.RBC27CareerStart?.practice?.());}catch(_){return false;}}
 function isCfl(c){return !!(c&&(c.rbCFL||c.rbCfl||c.gmlcfl||root.global?.rbCFL||root.global?.rbCfl||root.global?.gmlcfl));}
 function active(c){return !!(c&&typeof c==='object'&&!online()&&!practiceMode());}
 function validController(c){return !!(c&&typeof c==='object'&&Array.isArray(c.gmlteam_score)&&Number.isFinite(Number(c.gmlquarter)));}
 function runtimeFor(c){let r=runtimes.get(c);if(!r){r={tracker:createTracker(),callLog:[],momentum:0,reaction:'',halftime:null,lastPenaltyCount:0,savedFinal:false,savedFinalKey:null,bannerShown:false,bannerSnap:null,sidelineCall:null};runtimes.set(c,r);}return r;}
 function logCall(r,entry){
  if(!r||!entry||!['run','short','medium','long'].includes(entry.call)||(entry.team!==0&&entry.team!==1))return false;
  const team=entry.team,key=String(entry.snapNo)+'|'+team+'|'+entry.quarter+'|'+entry.down+'|'+entry.spot+'|'+entry.distance;
  if(r.callLog.some(e=>e.key===key))return false;
  r.callLog.push({key,snapNo:entry.snapNo,team,call:entry.call,quarter:entry.quarter,down:entry.down,distance:entry.distance,spot:entry.spot,at:Date.now()});
  if(r.callLog.length>140)r.callLog.shift();return true;
 }
 function recentCalls(r,team,n){return (r&&r.callLog?r.callLog:[]).filter(e=>e.team===team).slice(-(n||5)).map(e=>e.call);}
 function recentOffenseTendency(r,team,n){
  const limit=n||5;const tracked=((r&&r.tracker&&r.tracker.plays)||[]).filter(p=>p&&p.possession===team&&(p.playType==='run'||p.playType==='pass')).slice(-limit).map(p=>p.playType);
  if(tracked.length)return tracked;
  return recentCalls(r,team,limit).map(c=>c==='run'?'run':'pass');
 }
 function playKeyFor(c){return [c.gmlpossession,c.gmldown,c.gmlscrimmage,c.gmlyards,Array.isArray(c.gmlteam_score)?c.gmlteam_score.join('-'):''].join('|');}
 const SIDELINE_CALLS=['run','short','medium','long','auto'];
 function activeSidelineCall(c,r){const s=r&&r.sidelineCall;if(!s||!c||s.call==='auto')return 'auto';if(s.key!==playKeyFor(c))return 'auto';if(s.snapAtPick!=null&&num(c.gmlsnaps,0)!==s.snapAtPick)return 'auto';return SIDELINE_CALLS.includes(s.call)?s.call:'auto';}
 function callFromController(c){
  try{const plan=c&&c.rbOffensePlan,call=plan&&String(plan.call||'');if(['run','short','medium','long'].includes(call))return call;}catch(_){}
  try{if(Number(c.gmlpossession)===Number(c.gmlhuman_team)){const own=activeSidelineCall(c,runtimeFor(c));if(own!=='auto')return own;const cur=root.RBC27PlayCall?.current?.();if(['run','short','medium','long'].includes(cur))return cur;}}catch(_){}
  return null;
 }
 function canSidelineCall(c){
  try{
   if(!c||!active(c)||isCfl(c))return false;const poss=Number(c.gmlpossession),human=Number(c.gmlhuman_team);if((poss!==0&&poss!==1)||(human!==0&&human!==1)||poss!==human)return false;
   if(root.RBC27?.bothHuman?.())return false;const down=Number(c.gmldown);if(!(down>=1&&down<=4))return false;if(Number(c.gmlkicking||0)!==0)return false;
   if(typeof root.gml_Script_s_set_up_play==='function'&&c.gmlstate!=null&&(Number(c.gmlstate)!==2||c.gmlrunning_play))return false;
   return true;
  }catch(_){return false;}
 }
 function logSidelinePick(c,r,call){
  const poss=Number(c.gmlpossession);logCall(r,{snapNo:num(c.gmlsnaps,0),team:poss,call,quarter:Math.round(num(c.gmlquarter,1)),down:Math.round(num(c.gmldown,1)),distance:Math.max(1,Math.round(num(c.gmlyards,10))),spot:Math.round(num(c.gmlscrimmage,-25))});
 }
 function pickSidelineCall(c,call){
  if(!canSidelineCall(c)||!SIDELINE_CALLS.includes(call))return {ok:false,reason:'unavailable'};
  const r=runtimeFor(c);
  if(call==='auto'){r.sidelineCall=null;try{root.RBC27PlayCall?.pick?.('auto');}catch(_){}return {ok:true,call:'auto'};}
  if(typeof root.gml_Script_s_set_up_play==='function'){
   r.sidelineCall={key:playKeyFor(c),snapAtPick:num(c.gmlsnaps,0),call};
   try{root.gml_Script_s_set_up_play(c,c,true);logSidelinePick(c,r,call);return {ok:true,call};}catch(_){r.sidelineCall=null;return {ok:false,reason:'failed'};}
  }
  try{if(root.RBC27PlayCall?.pick?.(call)===true){logSidelinePick(c,r,call);return {ok:true,call};}}catch(_){}
  return {ok:false,reason:'unavailable'};
 }
 function bumpNative(n){try{if(typeof root.RBC27Pulse?.bump==='function')root.RBC27Pulse.bump(Number(n)||0);}catch(_){}}
 function ensureHalftime(c,r){
  if(!c||!r||r.halftime)return;const q=Math.round(num(c.gmlquarter,1));if(q<3)return;
  const plays=(r.tracker.plays||[]).map(p=>Object.assign({},p,{call:callForPlay(p,r.callLog)}));const hp=halftimePlan(plays);r.halftime={0:hp[0],1:hp[1]};
 }
 function observeRuntime(c,r){
  if(!c||!r)return null;const res=trackerObserve(r.tracker,c);if(!res)return null;
  if(res.reset){r.callLog=[];r.momentum=0;r.reaction='';r.halftime=null;r.lastPenaltyCount=0;r.savedFinal=false;r.savedFinalKey=null;r.bannerShown=false;r.bannerSnap=null;r.sidelineCall=null;}
  const home=homeSideOf(c)==null?1:homeSideOf(c);
  if(res.newSnap){const snap=res.newSnap,call=callFromController(c);if(call)logCall(r,{snapNo:snap.snapNo,team:snap.possession,call,quarter:snap.quarter,down:snap.down,distance:snap.distance,spot:snap.spot});}
  if(res.resolved){
   const p=res.resolved;
   if(p.scoringTeam!=null){const homeScored=p.scoringTeam===home;r.momentum=clamp(r.momentum+(homeScored?10:-6),-18,18);r.reaction=homeScored?'TOUCHDOWN!':'AWAY SCORE';bumpNative(homeScored?14:-6);}
   else if(p.result==='turnover'||p.result==='defensive-score'){const homeGot=p.possession!==home;r.momentum=clamp(r.momentum+(homeGot?9:-8),-18,18);r.reaction=homeGot?'TAKEAWAY!':'TURNOVER';bumpNative(homeGot?12:-8);}
   else if(p.result==='field-goal'){const homeKicked=p.possession===home;r.momentum=clamp(r.momentum+(homeKicked?5:-4),-18,18);r.reaction=homeKicked?'FIELD GOAL!':'AWAY FIELD GOAL';}
   else if(p.yards!=null&&p.yards>=20){r.momentum=clamp(r.momentum+Math.min(6,p.yards/8)*(p.possession===home?1:.4),-18,18);r.reaction='BIG PLAY';}
  }
  try{
   const hist=Array.isArray(root.RBULivePenalties?.history?.(c))?root.RBULivePenalties.history(c):[];
   if(hist.length>r.lastPenaltyCount){for(const ev of hist.slice(r.lastPenaltyCount)){if(!ev)continue;const side=Number(ev.side);if(side===0||side===1){const againstHome=side===home;r.momentum=clamp(r.momentum+(againstHome?-5:5),-18,18);r.reaction=ev.overturned?'CALL OVERTURNED':'PENALTY';}}r.lastPenaltyCount=hist.length;}
   else if(hist.length<r.lastPenaltyCount)r.lastPenaltyCount=hist.length;
  }catch(_){}
  ensureHalftime(c,r);
  const q=Math.round(num(c.gmlquarter,1));
  if(q>=4&&num(c.gmlminutes,0)===0&&num(c.gmlseconds,0)===0){
   const key=[q,num(c.gmlteam_score?.[0],0),num(c.gmlteam_score?.[1],0),num(c.gmlsnaps,0)].join('|');
   if(!r.savedFinal||r.savedFinalKey!==key){try{const film=buildFilmRoom(c,r);if(film){film.final=true;saveLastFilmRoom(film);}r.savedFinal=true;r.savedFinalKey=key;}catch(_){} }
  }
  return res;
 }
 function matchState(c,team){
  const other=1-team,scores=Array.isArray(c.gmlteam_score)?c.gmlteam_score:[0,0];const diff=num(scores[team],0)-num(scores[other],0);
  const quarter=Math.max(1,Math.round(num(c.gmlquarter,1))),clock=Math.max(0,num(c.gmlminutes,0)*60+num(c.gmlseconds,0));
  const down=clamp(Math.round(num(c.gmldown,1)),1,4),distance=Math.max(1,num(c.gmlyards,10)),spot=clamp(num(c.gmlscrimmage,-25),-50,50);
  return {down,distance,spot,quarter,clock,scoreDiff:diff,garbage:quarter>=4&&diff>=21,timeouts:num(c.gmltimeouts,3)};
 }
 function personnelFor(c,side,profile){
  try{
   const roster=collectRoster(c,side,profile);if(!roster.length)return null;
   const rbs=topPlayers(roster.filter(p=>p.pos==='RB'),2),wrs=topPlayers(roster.filter(p=>p.pos==='WR'||p.pos==='TE'),2);
   return {rbSkill:rbs.length?rbs[0].skill:null,wrSkill:wrs.length?wrs[0].skill:null,rbCount:rbs.length};
  }catch(_){return null;}
 }
 function cpuOffenseDecision(c,r){
  const poss=Number(c.gmlpossession),human=Number(c.gmlhuman_team);if(poss!==0&&poss!==1)return null;
  const profile=profileForTeam(c,poss),opponentDefense=profileForTeam(c,1-poss),defPlan=poss===human?null:planFor(c).defense;
  return chooseOffense({profile,opponentDefense,opponentPlan:defPlan,weather:weatherFor(c),state:matchState(c,poss),recentCalls:recentCalls(r,poss,5),adjustment:r.halftime?r.halftime[poss]:null,personnel:personnelFor(c,poss,profile)},Math.random);
 }
 function humanDefensePlan(c){const poss=Number(c.gmlpossession),human=Number(c.gmlhuman_team);return (poss===0||poss===1)&&(human===0||human===1)&&(1-poss)===human?planFor(c).defense:'balanced';}
 function defenseTeam(c){const poss=Number(c.gmlpossession);return poss===0?1:poss===1?0:null;}
 function normalizeRow(row,sum){
  const out=row.map(v=>Math.max(0,num(v,0)));let total=out.reduce((a,b)=>a+b,0);if(total<=0)return null;out.forEach((v,i)=>out[i]=v/total*sum);return out;
 }
 const COVER_DELTAS={'stop-run':[6,10,-8,6,-8],'pressure-qb':[8,10,-10,6,-8],'prevent-deep':[-6,-8,10,14,18],'tight-coverage':[4,14,-6,2,-4]};
 function adjustWeights(row,delta,preservePrevent){
  const out=row.map((v,i)=>Math.max(0,num(v,0)+num(delta&&delta[i],0)));if(preservePrevent)out[4]=Math.max(0,num(row[4],0));return out;
 }
 function finishRow(orig,out,preservePrevent){
  const sum=orig.reduce((a,b)=>a+num(b,0),0);
  if(preservePrevent){
   const fixed=Math.max(0,num(orig[4],0));out[4]=fixed;const head=out.slice(0,4),headTotal=head.reduce((a,b)=>a+b,0),target=Math.max(0,sum-fixed);
   if(headTotal>0)for(let i=0;i<4;i++)out[i]=head[i]/headTotal*target;else for(let i=0;i<4;i++)out[i]=Math.max(0,num(orig[i],0));
  }else{
   const norm=normalizeRow(out,sum);if(norm)for(let i=0;i<5;i++)out[i]=norm[i];
  }
  if(out.some(v=>!Number.isFinite(v)||v<0))return orig.slice();return out;
 }
 function modifyDefenseWeights(row,ctx){
  try{
   if(!Array.isArray(row)||row.length<5||row.some(v=>!Number.isFinite(Number(v))||Number(v)<0))return row;
   const c=ctx?.cont||controller();if(!c||!active(c)||isCfl(c))return row;const def=defenseTeam(c),human=Number(c.gmlhuman_team);if(def==null||(human!==0&&human!==1))return row;
   const orig=row.map(v=>Number(v)),preserve=orig[4]<=0;
   if(def===human){const plan=planFor(c).defense;if(plan==='balanced')return row;return finishRow(orig,adjustWeights(orig,COVER_DELTAS[plan],preserve),preserve);}
   const r=runtimeFor(c);ensureHalftime(c,r);const profile=profileForTeam(c,def),ds=DEF_SCHEMES[profile.defense]||DEF_SCHEMES['4-3'];
   const cov=ds.cov.slice();const schemeNorm=normalizeRow(cov,1);const sum=orig.reduce((a,b)=>a+b,0);
   let out=orig.map((v,i)=>v*.45+(schemeNorm?schemeNorm[i]*sum:.55*sum/5));
   const oppRecent=recentOffenseTendency(r,1-def,5),runs=oppRecent.filter(x=>x==='run').length,passes=oppRecent.filter(x=>x!=='run').length;
   if(runs>=3||(oppRecent.length>=2&&oppRecent.slice(-2).every(x=>x==='run'))){out=adjustWeights(out,[5,8,-5,4,-6],false);}
   if(passes>=3||(oppRecent.length>=2&&oppRecent.slice(-2).every(x=>x!=='run'))){out=adjustWeights(out,[-4,-6,7,5,3],false);}
   if(r.halftime&&r.halftime[def]&&r.halftime[def].defense)out=adjustWeights(out,r.halftime[def].defense.coverageBias,false);
   if(out[4]<0)out[4]=0;return finishRow(orig,out,preserve);
  }catch(_){return row;}
 }
 function modifyDefenseFront(front,ctx){
  try{
   const valid=['pinched','spread','under','balanced'];const c=ctx?.cont||controller();if(!c||!active(c)||isCfl(c))return front;const def=defenseTeam(c),human=Number(c.gmlhuman_team);if(def==null||(human!==0&&human!==1))return front;
   const situation=ctx?.situation;
   if(def===human){const plan=planFor(c).defense;if(plan==='stop-run')return 'pinched';if(plan==='pressure-qb')return 'spread';if(plan==='prevent-deep')return 'spread';if(plan==='tight-coverage')return 'balanced';return front;}
   const r=runtimeFor(c);ensureHalftime(c,r);const profile=profileForTeam(c,def),ds=DEF_SCHEMES[profile.defense]||DEF_SCHEMES['4-3'];const oppRecent=recentOffenseTendency(r,1-def,4);
   if(situation==='goalLine')return 'pinched';
   // Never overwrite a clear native short-yardage (pinched) or passing-down (spread) front.
   if(front==='pinched'||front==='spread')return front;
   if(r.halftime&&r.halftime[def]&&r.halftime[def].defense&&r.halftime[def].defense.front)return r.halftime[def].defense.front;
   if(oppRecent.length>=2&&oppRecent.slice(-2).every(x=>x==='run'))return 'pinched';
   return valid.includes(ds.front)?ds.front:(valid.includes(front)?front:'balanced');
  }catch(_){return front;}
 }
 function modifyDefenseBlitz(chance,ctx){
  try{
   if(!Number.isFinite(Number(chance)))return chance;const c=ctx?.cont||controller();if(!c||!active(c)||isCfl(c))return Number(chance);const def=defenseTeam(c),human=Number(c.gmlhuman_team);if(def==null||(human!==0&&human!==1))return Number(chance);
   let base=Number(chance);
   if(def===human){const plan=planFor(c).defense;const delta={'stop-run':.025,'pressure-qb':.10,'prevent-deep':-.06,'tight-coverage':.02}[plan]||0;return clamp(base+delta,0,.9);}
   const r=runtimeFor(c);ensureHalftime(c,r);const profile=profileForTeam(c,def),ds=DEF_SCHEMES[profile.defense]||DEF_SCHEMES['4-3'];let delta=num(ds.blitz,0);
   const oppRecent=recentOffenseTendency(r,1-def,4);if(oppRecent.length>=3&&oppRecent.slice(-3).filter(x=>x!=='run').length>=2)delta+=.02;
   if(r.halftime&&r.halftime[def]&&r.halftime[def].defense)delta+=num(r.halftime[def].defense.blitz,0);
   return clamp(base+delta,0,.9);
  }catch(_){return chance;}
 }
 function qbFromContext(ctx,c){
  try{
   if(ctx?.qb)return ctx.qb;
   const b=ctx?.ball||root.RBDefense?.ball?.();if(b&&b.gmlholder!=null&&b.gmlholder!==-4&&typeof root.GetWithArray==='function'){const list=root.GetWithArray(b.gmlholder)||[];const q=list[0]||Object.values(list)[0];if(q)return q;}
   if(typeof root.GetWithArray==='function'&&typeof root.YYASSET_REF==='function'){const list=root.GetWithArray(root.YYASSET_REF(0x6c))||[];return (Array.isArray(list)?list:Object.values(list)).find(p=>p&&!p.gmldead&&Number(p.gmlposition)===1)||null;}
  }catch(_){}
  return null;
 }
 function modifyPassAccuracy(value,ctx){
  try{
   if(!Number.isFinite(Number(value)))return value;const c=ctx?.cont||controller();if(!c||!active(c))return value;const weather=weatherFor(c),cr=crowdFor(c,{momentum:runtimeFor(c).momentum}),home=cr.homeSide,off=Number(c.gmlpossession);
   const awayPressure=home!=null&&(off===0||off===1)&&off!==home?(cr.noise/100)*.035:0;
   return clamp(Number(value)+weather.effects.passAccuracy-awayPressure,.01,.99);
  }catch(_){return value;}
 }
 function modifyKickDistance(distance,ctx){
  try{
   if(!Number.isFinite(Number(distance)))return distance;const c=ctx?.cont||controller();if(!c||!active(c))return distance;const weather=weatherFor(c);return Math.max(10,Number(distance)-weather.effects.kickDifficulty);
  }catch(_){return distance;}
 }
 function modifyPassPrepare(value,ctx){
  try{
   const c=ctx?.cont||controller();if(!c||!active(c))return value;const human=Number(c.gmlhuman_team),off=Number(c.gmlpossession);if((human!==0&&human!==1)||off!==human)return value;
   const qb=qbFromContext(ctx,c);if(!qb)return value;const qp=qb.gmlposition!=null?qb.gmlposition:read(qb,'position');if(qp!=null&&Number(qp)!==1&&String(qp).toUpperCase()!=='QB')return value;
   const weather=weatherFor(c),cr=crowdFor(c,{momentum:runtimeFor(c).momentum}),plan=planFor(c).offense;
   const homeBonus=cr.homeSide==null?0:(human===cr.homeSide?.008:-(cr.noise/100)*.015);
   const planBoost=plan==='quick-pass'?.007:plan==='strike-deep'?.009:plan==='target-weak-cb'?.005:0;
   const boost=weather.effects.passAccuracy*.6+homeBonus+planBoost;
   const live=Number(qb.gmlskill);if(!Number.isFinite(live))return value;
   // pass.prepare runs for every throw. Remove our last multiplier first so the
   // skill never compounds, while keeping boosts from other modifiers intact.
   const prev=Number(qb.rbFIQBoost),last=Number(qb.rbFIQLastOutput);
   let free=live;
   if(Number.isFinite(prev)&&prev>0&&Number.isFinite(last)&&Math.abs(live-last)<=Math.max(1e-6,Math.abs(last)*1e-6))free=live/prev;
   const factor=1+clamp(boost,-.06,.03),next=free*factor;
   qb.gmlskill=next;qb.rbFIQBoost=factor;qb.rbFIQLastOutput=next;
   return value;
  }catch(_){return value;}
 }
 function modifyBlocking(value,ctx){
  try{
   if(!Number.isFinite(Number(value)))return value;const c=ctx?.cont||controller();if(!c||!active(c))return value;const player=ctx?.player;if(!player||!player.gmloffense)return value;
   const human=Number(c.gmlhuman_team),off=Number(c.gmlpossession);if((human!==0&&human!==1)||(off!==0&&off!==1))return value;const plan=planFor(c);let out=Number(value);
   if(off===human){if(plan.offense==='establish-run'&&ctx.run)out*=1.045;else if(plan.offense==='quick-pass'&&!ctx.run)out*=1.035;}
   else if(plan.defense==='pressure-qb'&&!ctx.run)out*=.95;
   return out;
  }catch(_){return value;}
 }
 function planReadDelta(read,player,cont){
  if(!read||!Number.isFinite(Number(read.quality)))return read;const c=cont||controller();if(!c||!active(c))return read;
  const human=Number(c.gmlhuman_team),off=Number(c.gmlpossession);if((human!==0&&human!==1)||(off!==0&&off!==1))return read;const plan=planFor(c);let delta=0;
  if(off===human){if(plan.offense==='strike-deep')delta+=6;else if(plan.offense==='target-weak-cb')delta+=8;}
  else if(plan.defense==='prevent-deep')delta-=5;else if(plan.defense==='tight-coverage')delta-=2.5;
  if(delta)read.quality=Number(read.quality)+delta;
  return read;
 }
 function wrapReceiverRead(){
  try{
   const d=root.RBDefense;if(!d||typeof d.receiverRead!=='function'||d.receiverRead.__rbufiq)return false;
   const native=d.receiverRead;
   const wrapped=function(player,defenders,qb,cont){const read=native.apply(this,arguments);try{return planReadDelta(read,player,cont);}catch(_){return read;}};
   wrapped.__rbufiq=true;d.receiverRead=wrapped;return true;
  }catch(_){return false;}
 }
 function userTeamFromMaster(master){
  if(!master)return null;const list=listItems(master.gmlteamlist);if(list.length){const id=read(master,'gmlmyteam_id')??read(master,'gmlmyteam');if(id!=null){const hit=list.find(t=>Number(read(t,'uid'))===Number(id)||Number(read(t,'id'))===Number(id));if(hit)return hit;}return list[0];}
  return master;
 }
 function modifyDevelopmentXp(target,ctx){
  try{
   if(!Number.isFinite(Number(target))||online())return target;
   const player=ctx?.player;if(!player)return target;const map=player.gmlpmap&&player.gmlpmap!==player?player.gmlpmap:player;
   const master=ctx?.master||root.RBC27?.master?.()||null;let own=master?listItems(master.gmlroster):[];
   if(own.length&&!own.some(m=>m===map||m===player))return target;
   let profile=null;
   const team=userTeamFromMaster(master);const nm=String(read(team,'name')||read(master,'name')||read(master,'team_name')||'').trim();
   if(nm)profile=teamProfile(team&&read(team,'name')?team:{name:nm});
   if(!profile){const c=controller();const human=Number(c?.gmlhuman_team);if(c&&(human===0||human===1)){const ownC=rosterMaps(c,human);if(ownC.some(m=>m===map||m===player))profile=profileForTeam(c,human);}}
   if(!profile)return target;
   const pos=read(map,'position');const fit=schemeFit(profile,pos);const bonus=clamp((fit.score-1)*.25,0,.05);
   return bonus>0?Math.round(Number(target)*(1+bonus)):Number(target);
  }catch(_){return target;}
 }
 function onCpuTimeout(call,ctx){
  try{
   if(call===true)return true;const c=ctx?.cont;if(!c||!active(c)||isCfl(c))return call;const human=Number(c.gmlhuman_team);if(human!==0&&human!==1)return call;const cpuSide=1-human;
   const cpuCont=Object.assign({},c,{gmlhuman_team:cpuSide});
   if(timeoutRecommendation({cont:cpuCont,profile:profileForTeam(c,cpuSide)}))return true;return call;
  }catch(_){return call;}
 }
 function onOffenseCallFixed(call,ctx){
  try{
   if(call!=='auto')return call;const c=ctx?.cont||controller();if(!c||!active(c)||isCfl(c))return call;const poss=Number(c.gmlpossession),human=Number(c.gmlhuman_team);
   if((poss!==0&&poss!==1)||(human!==0&&human!==1))return call;if(root.RBC27?.bothHuman?.())return call;
   const r=runtimeFor(c);
   if(poss===human){const own=activeSidelineCall(c,r);if(own!=='auto'){logSidelinePick(c,r,own);return own;}return call;}
   observeRuntime(c,r);const decision=cpuOffenseDecision(c,r);if(!decision)return call;
   logCall(r,{snapNo:num(c.gmlsnaps,0),team:poss,call:decision.call,quarter:Math.round(num(c.gmlquarter,1)),down:Math.round(num(c.gmldown,1)),distance:Math.max(1,Math.round(num(c.gmlyards,10))),spot:Math.round(num(c.gmlscrimmage,-25))});
   return decision.call;
  }catch(_){return call;}
 }
 let installed=false;
 function install(){
  if(installed)return true;const api=root.RBC27;if(typeof api?.modifiers!=='function')return false;let ok=0;
  const add=(name,fn)=>{try{const m=api.modifiers(name);if(m&&typeof m.add==='function'){const res=m.add(OWNER,fn);if(res!==false){ok++;return;}}}catch(_){} };
  add('offense.call',onOffenseCallFixed);add('defense.coverageWeights',modifyDefenseWeights);add('defense.front',modifyDefenseFront);add('defense.blitzChance',modifyDefenseBlitz);add('timeout.cpuCall',onCpuTimeout);
  add('pass.cpuAccuracy',modifyPassAccuracy);add('kick.cpuDifficultyDistance',modifyKickDistance);add('pass.prepare',modifyPassPrepare);add('blocking.resistance',modifyBlocking);add('development.matchXp',modifyDevelopmentXp);
  wrapReceiverRead();
  installed=ok>0;return installed;
 }
 // ---- Interface -----------------------------------------------------------
 const TABS=[['plan','GAME PLAN'],['sideline','SIDELINE'],['film','FILM ROOM'],['schemes','SCHEMES']];
 const CSS=`
#rbufiq-fab{position:fixed;left:6px;top:36%;z-index:2147483635;display:none;align-items:center;justify-content:center;width:46px;height:46px;border:2px solid #67e8f9;border-radius:50%;background:radial-gradient(circle at 35% 30%,#1d4d7a,#0a1428 70%);color:#f8fbff;font:800 12px/1 RBUBoot,"Press Start 2P",monospace;letter-spacing:.04em;box-shadow:0 0 0 2px #050b16,0 0 18px rgba(103,232,249,.45);cursor:pointer;touch-action:manipulation}
#rbufiq-fab:focus-visible{outline:2px solid #f1cb78;outline-offset:3px}
#rbufiq-banner{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 60px);transform:translateX(-50%);z-index:2147483632;max-width:min(92vw,760px);padding:8px 14px;border:1px solid #67e8f9;border-left:4px solid #bcff4d;background:linear-gradient(180deg,rgba(11,30,52,.96),rgba(5,12,24,.96));color:#eaf7ff;font:700 11px/1.45 "Arial Narrow",Arial,sans-serif;letter-spacing:.06em;text-align:center;text-transform:uppercase;pointer-events:none;box-shadow:0 4px 0 #02070d}
.rbufiq-backdrop{position:fixed;inset:0;z-index:2147483641;display:none;align-items:center;justify-content:center;padding:10px;background:radial-gradient(ellipse at 12% 8%,rgba(72,46,124,.75),transparent 52%),rgba(2,6,14,.82);font-family:"Trebuchet MS",Verdana,sans-serif;color:#eef7ff;box-sizing:border-box}
.rbufiq-backdrop *{box-sizing:border-box}
.rbufiq-panel{width:min(980px,100%);max-height:min(94vh,900px);display:flex;flex-direction:column;background:linear-gradient(150deg,#0b2038 0%,#101528 55%,#1a1233 100%);border:2px solid #5ed7f2;border-radius:4px;box-shadow:0 8px 0 #030811,0 0 34px rgba(94,215,242,.25);overflow:hidden;outline:none}
.rbufiq-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;background:linear-gradient(90deg,rgba(10,44,72,.95),rgba(28,18,54,.9));border-bottom:1px solid rgba(103,232,249,.35)}
.rbufiq-brand{display:flex;flex-direction:column;gap:2px;min-width:0}
.rbufiq-title{font:800 17px/1.1 RBUBoot,"Arial Narrow",Arial,sans-serif;letter-spacing:.12em;color:#fff;white-space:nowrap}
.rbufiq-title span{color:#bcff4d}
.rbufiq-sub{font:700 9px/1.2 "Arial Narrow",Arial,sans-serif;letter-spacing:.18em;color:#77c6e4;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rbufiq-x{appearance:none;border:1px solid #8edcf2;background:#122a44;color:#effaff;font:800 11px/1 RBUBoot,monospace;padding:10px 13px;min-height:40px;cursor:pointer;letter-spacing:.06em}
.rbufiq-x:hover,.rbufiq-x:focus-visible{outline:2px solid #f1cb78;outline-offset:2px}
.rbufiq-status{display:flex;flex-wrap:wrap;gap:6px;padding:8px 14px;background:rgba(3,10,20,.72);border-bottom:1px solid rgba(103,232,249,.18)}
.rbufiq-chip{padding:5px 8px;border:1px solid rgba(142,220,242,.32);background:rgba(9,26,44,.72);font:700 10px/1.25 "Arial Narrow",Arial,sans-serif;letter-spacing:.05em;color:#d7eefb;text-transform:uppercase}
.rbufiq-chip.hot{border-color:#bcff4d;color:#dcffb0}
.rbufiq-chip.warn{border-color:#f1cb78;color:#ffe6a8}
.rbufiq-tabs{display:flex;gap:2px;overflow-x:auto;padding:0 10px;background:rgba(3,10,18,.62);border-bottom:1px solid rgba(103,232,249,.22);flex:0 0 auto}
.rbufiq-tab{appearance:none;border:0;border-bottom:2px solid transparent;background:transparent;color:#8fb3cb;padding:11px 13px 9px;min-height:42px;font:800 10px/1 RBUBoot,"Arial Narrow",Arial,sans-serif;letter-spacing:.09em;text-transform:uppercase;cursor:pointer;white-space:nowrap}
.rbufiq-tab.active{color:#f8fbff;border-bottom-color:#bcff4d;background:rgba(94,215,242,.08)}
.rbufiq-tab:hover,.rbufiq-tab:focus-visible{color:#fff;outline:1px solid #67e8f9;outline-offset:-2px}
.rbufiq-body{padding:12px 14px 16px;overflow:auto;flex:1 1 auto;min-height:0;background:linear-gradient(180deg,rgba(7,20,36,.45),rgba(11,9,26,.45));-webkit-overflow-scrolling:touch}
.rbufiq-sec{margin:0 0 12px;padding:11px;border:1px solid rgba(112,188,236,.24);background:rgba(6,18,32,.64);border-left:3px solid #4ee3ff}
.rbufiq-sec.gold{border-left-color:#f1cb78}.rbufiq-sec.lime{border-left-color:#bcff4d}.rbufiq-sec.violet{border-left-color:#b28cff}
.rbufiq-h{font:800 11px/1.25 RBUBoot,"Arial Narrow",Arial,sans-serif;letter-spacing:.13em;color:#7fe4f7;text-transform:uppercase;margin:0 0 8px}
.rbufiq-sec.gold .rbufiq-h{color:#ffe1a1}.rbufiq-sec.lime .rbufiq-h{color:#dcffb0}.rbufiq-sec.violet .rbufiq-h{color:#dbc7ff}
.rbufiq-p{margin:5px 0;color:#c9dced;font-size:12px;line-height:1.48}
.rbufiq-small{font-size:10.5px;color:#93b2c9;line-height:1.45}
.rbufiq-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(128px,1fr));gap:7px}
.rbufiq-stat{padding:8px 9px;border:1px solid rgba(112,188,236,.2);background:rgba(3,12,23,.65);min-width:0}
.rbufiq-stat b{display:block;font:800 14px/1.2 RBUBoot,"Arial Narrow",Arial,sans-serif;color:#fff;letter-spacing:.02em;overflow-wrap:anywhere}
.rbufiq-stat span{display:block;margin-top:4px;font:700 9px/1.25 "Arial Narrow",Arial,sans-serif;letter-spacing:.1em;color:#7fb4cf;text-transform:uppercase}
.rbufiq-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid rgba(112,188,236,.13);font-size:11.5px;line-height:1.4}
.rbufiq-row:last-child{border-bottom:0}.rbufiq-row span:last-child{text-align:right;color:#f4d28d;font-weight:700;white-space:nowrap}
.rbufiq-row .left{color:#dcecf7;min-width:0}.rbufiq-row .left b{color:#fff}
.rbufiq-list{margin:0;padding:0;list-style:none}.rbufiq-list li{padding:5px 0;border-bottom:1px solid rgba(112,188,236,.12);font-size:11.5px;line-height:1.42;color:#d7e8f5}.rbufiq-list li:last-child{border-bottom:0}
.rbufiq-list li b{color:#fff}.rbufiq-list li em{font-style:normal;color:#f4d28d}
.rbufiq-actions{display:flex;flex-wrap:wrap;gap:7px;margin-top:8px}
.rbufiq-btn{appearance:none;border:1px solid #8edcf2;background:linear-gradient(180deg,#1a3d60,#0d2238);color:#f2fbff;font:800 10px/1.25 RBUBoot,"Arial Narrow",Arial,sans-serif;letter-spacing:.06em;text-transform:uppercase;padding:10px 12px;min-height:40px;cursor:pointer;flex:1 1 auto;min-width:96px}
.rbufiq-btn:hover,.rbufiq-btn:focus-visible{outline:2px solid #f1cb78;outline-offset:2px}
.rbufiq-btn.primary{border-color:#bcff4d;background:linear-gradient(180deg,#284a1f,#13260e);color:#efffd8}
.rbufiq-btn.gold{border-color:#f1cb78;background:linear-gradient(180deg,#4a3718,#261b09);color:#fff0c9}
.rbufiq-btn:disabled{opacity:.42;cursor:not-allowed}
.rbufiq-field{display:flex;flex-direction:column;gap:5px;margin:8px 0}
.rbufiq-field label{font:800 10px/1.2 RBUBoot,"Arial Narrow",Arial,sans-serif;letter-spacing:.09em;color:#9fd6ea;text-transform:uppercase}
.rbufiq-field select{width:100%;min-height:42px;padding:8px 10px;background:#08172a;color:#f5fbff;border:1px solid #6fbfda;font:700 12px/1.3 "Trebuchet MS",Verdana,sans-serif}
.rbufiq-field select:focus-visible{outline:2px solid #f1cb78;outline-offset:2px}
.rbufiq-note{margin:8px 0 0;padding:7px 9px;border-left:2px solid #f1cb78;background:rgba(44,32,10,.36);color:#f4e3b5;font-size:11px;line-height:1.45}
.rbufiq-note.ok{border-left-color:#bcff4d;background:rgba(24,48,16,.4);color:#dcffb0}
.rbufiq-table{width:100%;border-collapse:collapse;font-size:11px;line-height:1.35;margin-top:4px}
.rbufiq-table th,.rbufiq-table td{padding:5px 4px;border-bottom:1px solid rgba(112,188,236,.14);text-align:right;vertical-align:top}
.rbufiq-table th{font:800 9px/1.2 "Arial Narrow",Arial,sans-serif;letter-spacing:.08em;color:#80b9d3;text-transform:uppercase}
.rbufiq-table th:first-child,.rbufiq-table td:first-child{text-align:left;color:#e8f5fd}
.rbufiq-table td{color:#cfe3f1}
.rbufiq-two{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.rbufiq-scheme{padding:8px 0;border-bottom:1px solid rgba(112,188,236,.12)}
.rbufiq-scheme:last-child{border-bottom:0}
.rbufiq-scheme b{color:#fff;font:800 11px/1.3 RBUBoot,"Arial Narrow",Arial,sans-serif;letter-spacing:.05em}
.rbufiq-scheme .tag{display:inline-block;margin-left:6px;padding:2px 5px;border:1px solid #bcff4d;color:#dcffb0;font-size:8.5px;letter-spacing:.08em;vertical-align:middle}
.rbufiq-scheme p{margin:3px 0 0;color:#b9d2e4;font-size:11px;line-height:1.45}
.rbufiq-mix{color:#f1cb78;font-size:10px;letter-spacing:.04em;margin-top:3px}
@media(max-width:640px){.rbufiq-backdrop{padding:4px}.rbufiq-panel{max-height:97vh;width:100%;border-width:1px}.rbufiq-head{padding:8px 10px}.rbufiq-title{font-size:14px}.rbufiq-sub{font-size:8px}.rbufiq-body{padding:9px 8px 12px}.rbufiq-status{padding:6px 8px;gap:4px}.rbufiq-chip{font-size:9px;padding:4px 6px}.rbufiq-tab{padding:10px 9px 8px;font-size:9px}.rbufiq-two{grid-template-columns:1fr}.rbufiq-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.rbufiq-btn{font-size:9px;padding:9px 8px;min-width:80px}.rbufiq-p{font-size:11px}.rbufiq-row{font-size:10.5px}.rbufiq-table{font-size:10px}.rbufiq-table th,.rbufiq-table td{padding:4px 3px}}
@media(max-width:380px){.rbufiq-grid{grid-template-columns:1fr 1fr}.rbufiq-x{padding:8px 9px;font-size:10px}}
`;
 let fab=null,banner=null,bannerTimer=null,overlay=null,panel=null,headEl=null,statusEl=null,tabsEl=null,bodyEl=null,tabRefs={},activeTab='plan',overlayMode='hub',overlayOpen=false,planMsg='',sidelineMsg='';
 function doc(){return root.document;}
 function el(tag,cls,text){const e=doc().createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=String(text);return e;}
 function add(parent,...kids){if(!parent)return parent;for(const k of kids){if(k==null||k===false)continue;parent.appendChild(typeof k==='string'?doc().createTextNode(k):k);}return parent;}
 function clear(node){if(!node)return;while(node.children&&node.children.length>0)node.children[0].remove();}
 function btn(parent,label,fn,cls,attrs){const b=el('button',cls||'rbufiq-btn',label);b.type='button';if(attrs)for(const k of Object.keys(attrs)){if(k==='disabled')b.disabled=!!attrs[k];else b.setAttribute(k,String(attrs[k]));}b.onclick=function(ev){try{if(ev&&ev.stopPropagation)ev.stopPropagation();}catch(_){}if(b.disabled)return;fn(ev);};parent.appendChild(b);return b;}
 function injectCSS(){const d=doc();if(!d||!d.head||d.getElementById('rbufiq-css'))return;const st=d.createElement('style');st.id='rbufiq-css';st.textContent=CSS;d.head.appendChild(st);}
 function statTile(parent,label,value){const c=el('div','rbufiq-stat');const b=el('b',null,value==null||value===''?'—':value),s=el('span',null,label);c.appendChild(b);c.appendChild(s);parent.appendChild(c);return c;}
 function section(parent,title,cls){const s=el('section','rbufiq-sec'+(cls?' '+cls:''));s.appendChild(el('div','rbufiq-h',title));parent.appendChild(s);return s;}
 function chip(parent,text,cls){const c=el('span','rbufiq-chip'+(cls?' '+cls:''),text);parent.appendChild(c);return c;}
 function row(parent,left,right){const r=el('div','rbufiq-row'),l=el('span','left');if(typeof left==='string')l.textContent=left;else if(left)l.appendChild(left);r.appendChild(l);if(right!=null){const rr=el('span',null,right);r.appendChild(rr);}parent.appendChild(r);return r;}
 function list(parent,items){const ul=el('ul','rbufiq-list');for(const it of items||[]){const li=el('li');if(typeof it==='string')li.textContent=it;else if(it)li.appendChild(it);ul.appendChild(li);}parent.appendChild(ul);return ul;}
 function booting(){const d=doc();const b=d?.getElementById?.('rbu-boot');if(!b||b.id!=='rbu-boot'||b.hidden||b.getAttribute?.('aria-hidden')==='true')return false;const css=root.getComputedStyle?.(b);return !css||(css.display!=='none'&&css.visibility!=='hidden'&&css.opacity!=='0');}
 function isLive(){const c=controller();if(!c||!validController(c)||online()||practiceMode()||isCfl(c)||booting())return false;return true;}
 function hideBanner(){if(banner&&banner.remove)banner.remove();banner=null;if(bannerTimer!=null){try{root.clearTimeout?.(bannerTimer);}catch(_){}bannerTimer=null;}}
 function showBanner(text,ms){hideBanner();if(!doc()||!doc().body)return;const b=el('div',null,text);b.id='rbufiq-banner';doc().body.appendChild(b);banner=b;if(typeof root.setTimeout==='function')bannerTimer=root.setTimeout(()=>{hideBanner();},ms||7000);}
 function ensureFab(){if(fab||!doc()||!doc().body)return fab;const b=el('button',null,'IQ');b.id='rbufiq-fab';b.type='button';b.setAttribute('aria-label','Open Football IQ game plan, sideline and film room');b.onclick=function(ev){try{if(ev&&ev.stopPropagation)ev.stopPropagation();}catch(_){}toggle('plan');};doc().body.appendChild(b);fab=b;return fab;}
 function buildOverlay(){
  if(overlay)return overlay;injectCSS();const b=el('div','rbufiq-backdrop');b.id='rbufiq-overlay';b.setAttribute('role','dialog');b.setAttribute('aria-modal','true');b.setAttribute('aria-label','Football IQ');
  panel=el('div','rbufiq-panel');panel.setAttribute('tabindex','-1');b.appendChild(panel);
  headEl=el('div','rbufiq-head');panel.appendChild(headEl);
  statusEl=el('div','rbufiq-status');panel.appendChild(statusEl);
  tabsEl=el('div','rbufiq-tabs');tabsEl.setAttribute('role','tablist');panel.appendChild(tabsEl);
  for(const [id,label] of TABS){const t=el('button','rbufiq-tab',label);t.type='button';t.setAttribute('role','tab');t.setAttribute('data-tab',id);t.onclick=function(ev){try{if(ev&&ev.stopPropagation)ev.stopPropagation();}catch(_){}activeTab=id;planMsg='';sidelineMsg='';render();};tabsEl.appendChild(t);tabRefs[id]=t;}
  bodyEl=el('div','rbufiq-body');panel.appendChild(bodyEl);
  const stop=e=>{try{if(e&&e.stopPropagation)e.stopPropagation();}catch(_){}};
  for(const ev of ['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend','click','dblclick','keydown','keyup','keypress','wheel'])b.addEventListener(ev,stop);
  b.onclick=function(ev){if(ev&&ev.target===b)close();};
  doc().body.appendChild(b);overlay=b;return b;
 }
 function updateTabs(){for(const [id] of TABS){const t=tabRefs[id];if(!t)continue;const on=activeTab===id;t.className='rbufiq-tab'+(on?' active':'');t.setAttribute('aria-selected',on?'true':'false');t.setAttribute('aria-pressed',on?'true':'false');}}
 function renderHeader(live){
  clear(headEl);const brand=el('div','rbufiq-brand');const title=el('div','rbufiq-title');title.textContent=overlayMode==='live'?'FOOTBALL IQ':'FOOTBALL IQ • HUB';brand.appendChild(title);brand.appendChild(el('div','rbufiq-sub','RETRO BOWL EXPANSION • FOOTBALL INTELLIGENCE'));headEl.appendChild(brand);
  btn(headEl,'CLOSE',close,'rbufiq-x',{'aria-label':'Close Football IQ'});
 }
 function renderStatus(live,c,r,w,cr){
  clear(statusEl);
  if(live&&c){
   const names=[teamName(c,0,'Away'),teamName(c,1,'Home')],score=Array.isArray(c.gmlteam_score)?c.gmlteam_score:[0,0];
   chip(statusEl,names[0]+' '+num(score[0],0)+' — '+num(score[1],0)+' '+names[1],'hot');
   chip(statusEl,'Q'+Math.round(num(c.gmlquarter,1))+' '+fmtClock(num(c.gmlminutes,0)*60+num(c.gmlseconds,0)));
   chip(statusEl,'BALL: '+(Number(c.gmlpossession)===0?names[0]:names[1]));
   chip(statusEl,weatherLine(w),w.indoor?'':'warn');
   chip(statusEl,'CROWD '+cr.noise+'/100'+(r.reaction?' • '+r.reaction:''));
  }else{
   chip(statusEl,'OUTSIDE GAME','warn');chip(statusEl,'LAST GAME FILM ROOM + SCHEME CATALOG');
  }
 }
 function currentLive(){return overlayMode==='live'&&isLive()?controller():null;}
 function render(){
  if(!overlay)return false;updateTabs();const c=currentLive(),live=!!c;let r=null,w=null,cr=null;
  if(live){r=runtimeFor(c);observeRuntime(c,r);w=weatherFor(c);cr=crowdFor(c,{momentum:r.momentum});}
  renderHeader(live);renderStatus(live,c,r,w,cr);
  if(bodyEl)clear(bodyEl);if(!bodyEl)return true;
  if(!live){if(activeTab==='film')renderFilm(bodyEl,lastFilmRoom(),true);else if(activeTab==='schemes')renderSchemes(bodyEl,null,null);else renderHubLiveMessage(bodyEl);return true;}
  if(activeTab==='plan')renderPlan(bodyEl,c,r,w,cr);else if(activeTab==='sideline')renderSideline(bodyEl,c,r,w,cr);else if(activeTab==='film')renderFilm(bodyEl,buildFilmRoom(c,r),false);else renderSchemes(bodyEl,c,r);
  return true;
 }
 function renderHubLiveMessage(body){
  const s=section(body,'LIVE TOOLS NEED A GAME','gold');s.appendChild(el('p','rbufiq-p','Start or resume an exhibition, dynasty or Coach Mode game. Tap the IQ button during play to open the game plan and sideline.'));
  const a=el('div','rbufiq-actions');btn(a,'OPEN SCHEMES',()=>{activeTab='schemes';render();},'primary');btn(a,'OPEN FILM ROOM',()=>{activeTab='film';render();},'');s.appendChild(a);
 }
 function planSelect(parent,label,part,current,options){
  const wrap=el('div','rbufiq-field'),lab=el('label',null,label),sel=el('select');sel.setAttribute('data-plan',part);sel.setAttribute('aria-label',label);
  for(const key of Object.keys(options)){const opt=el('option',null,options[key].label);opt.value=key;sel.appendChild(opt);}
  sel.value=current;sel.onchange=function(){const res=setPlanPart(currentCont,part,sel.value);planMsg=res.ok?'Game plan saved for this matchup.':'Could not save the game plan.';render();};
  wrap.appendChild(lab);wrap.appendChild(sel);parent.appendChild(wrap);return sel;
 }
 let currentCont=null;
 function renderPlan(body,c,r,w,cr){
  currentCont=c;const human=Number(c.gmlhuman_team)===1?1:0,opp=1-human,myProf=profileForTeam(c,human),oppProf=profileForTeam(c,opp),myTeam=teamMap(c,human),oppTeam=teamMap(c,opp);
  const myRoster=collectRoster(c,human,myProf),oppRoster=collectRoster(c,opp,oppProf),myName=teamName(c,human,'Your Team'),oppName=teamName(c,opp,'Opponent');
  const plan=planFor(c),master=root.RBC27?.master?.();
  const score=Array.isArray(c.gmlteam_score)?c.gmlteam_score:[0,0];const fc=Number(c.gmlscrimmage)>=30&&Number(c.gmlpossession)===human&&Number(c.gmldown)===4;
  if(fc){const f=fourthDownDecision({state:Object.assign(matchState(c,human),{garbage:false}),profile:myProf});const s=section(body,'4TH DOWN ADVISOR','lime');row(s,'Recommendation',String(f.action).toUpperCase()+' • '+f.reason);row(s,'Kick distance if kicking',f.fgDistance+' YDS');s.appendChild(el('p','rbufiq-small','Advisor only. Choose the kick or go for it in the native play menu.'));}
  // Opponent scouting
  const scout=section(body,'OPPONENT SCOUTING • '+oppName.toUpperCase(),'violet');
  const tiles=el('div','rbufiq-grid');
  statTile(tiles,'RECORD',recordFromTeam(oppTeam)||'—');statTile(tiles,'OFFENSE RATING',oppProf.offenseRating+' / 10');statTile(tiles,'DEFENSE RATING',oppProf.defenseRating+' / 10');
  statTile(tiles,'COACH AGGRESSION',oppProf.aggression+' / 100');statTile(tiles,'TEMPO',oppProf.tempo+' / 100');statTile(tiles,'DISCIPLINE',oppProf.discipline+' / 100');scout.appendChild(tiles);
  scout.appendChild(el('p','rbufiq-p','IDENTITY: '+oppProf.offenseLabel+' offense • '+oppProf.defenseLabel+' defense'+(oppProf.source==='identity'?'':' (generated from team profile)')));
  const rank=read(oppTeam,'ranking')??read(oppTeam,'rank')??read(oppTeam,'poll_rank')??read(oppTeam,'ap_rank')??read(oppTeam,'coaches_rank');if(rank!=null&&rank!=='')scout.appendChild(el('p','rbufiq-small','RANKING: #'+rank));
  const notes=[];
  if(oppProf.offenseRating>oppProf.defenseRating)notes.push('Their offense ('+oppProf.offenseRating+') is stronger than their defense ('+oppProf.defenseRating+').');
  else if(oppProf.defenseRating>oppProf.offenseRating)notes.push('Their defense ('+oppProf.defenseRating+') is stronger than their offense ('+oppProf.offenseRating+').');
  else notes.push('Their offense and defense rate evenly at '+oppProf.offenseRating+'.');
  if(oppProf.offense==='triple-option')notes.push('Triple-option offense: expect heavy run calls and few dropbacks.');
  else if(oppProf.offense==='air-raid'||oppProf.offense==='run-and-shoot')notes.push('Pass-first offense: expect quick and deep throws.');
  else if(oppProf.offense==='power-run'||oppProf.offense==='pistol')notes.push('Run-first offense: expect downhill runs and play-action.');
  if(oppProf.aggression>=68)notes.push('Aggressive coach: more deep shots and late-game shot calls.');
  else if(oppProf.aggression<=42)notes.push('Conservative coach: protects leads and keeps the run game involved.');
  notes.push('Tempo ('+oppProf.tempo+'): higher tempo leans to quick throws; lower tempo leans to runs. Discipline ('+oppProf.discipline+'): higher discipline reduces noisy-crowd penalty risk.');
  const oppDs=DEF_SCHEMES[oppProf.defense];if(oppDs&&oppDs.blitz>=.08)notes.push('Pressure defense: get the ball out quickly.');
  const fs=fixtureStats(c,oppTeam);if(fs)notes.push('Season results: '+fs.wins+'-'+fs.losses+(fs.ties?'-'+fs.ties:'')+' • '+(fs.pointsFor/Math.max(1,fs.played)).toFixed(1)+' PPG scored, '+(fs.pointsAgainst/Math.max(1,fs.played)).toFixed(1)+' allowed.');
  list(scout,notes);
  scout.appendChild(el('p','rbufiq-small','WEATHER & VENUE: '+weatherLine(w)+(indoorInfo(c).stadium?' • '+indoorInfo(c).stadium:'')));
  const key=topPlayers(oppRoster,4);
  if(key.length){scout.appendChild(el('div','rbufiq-h','KEY PLAYERS'));
   const ul=el('ul','rbufiq-list');
   for(const p of key)ul.appendChild(el('li',null,p.name+' • '+p.posLabel+' • '+(p.archetype||'Scout data limited')+(p.fit?' • FIT '+p.fit.grade:'')+' • '+p.conditionLabel));
   scout.appendChild(ul);
  }else scout.appendChild(el('p','rbufiq-small','Key players are not listed on this matchup screen.'));
  const inj=injuredPlayers(oppRoster);
  if(oppRoster.length){scout.appendChild(el('div','rbufiq-h','INJURY REPORT'));const items=inj.length?inj.map(p=>'OUT: '+p.name+' ('+p.posLabel+')'):['No injured players listed in the native roster.'];const low=tiredPlayers(oppRoster,3).filter(p=>p.condition<=35);if(low.length)items.push('LOW CONDITION: '+low.map(p=>p.name+' ('+p.conditionLabel+')').join(', '));list(scout,items);}
  const st=starters(oppRoster);if(st.length){scout.appendChild(el('div','rbufiq-h','PROJECTED STARTERS'));scout.appendChild(el('p','rbufiq-small',st.map(p=>p.group+' '+p.name+(p.fit?' ['+p.fit+']':'')).join(' • ')));}
  // Game plan controls
  const gp=section(body,'YOUR GAME PLAN','lime');gp.appendChild(el('p','rbufiq-p',myName+' identity: '+myProf.offenseLabel+' offense • '+myProf.defenseLabel+' defense. Plan choices apply small, real modifiers. They do not guarantee a win.'));
  planSelect(gp,'OFFENSIVE PRIORITY','offense',plan.offense,OFF_PLANS);planSelect(gp,'DEFENSIVE PRIORITY','defense',plan.defense,DEF_PLANS);
  gp.appendChild(el('p','rbufiq-small',OFF_PLANS[plan.offense].label+': '+OFF_PLANS[plan.offense].desc+' '+(plan.defense!=='balanced'?DEF_PLANS[plan.defense].label+': '+DEF_PLANS[plan.defense].desc:'')));
  const active=el('ul','rbufiq-list');for(const line of planSummary(plan))active.appendChild(el('li',null,line));gp.appendChild(active);
  if(planMsg)gp.appendChild(el('p','rbufiq-note ok',planMsg));
  const actions=el('div','rbufiq-actions');btn(actions,'CLEAR PLAN',()=>{clearPlan(c);planMsg='Game plan reset to balanced.';render();},'gold');gp.appendChild(actions);
  gp.appendChild(el('p','rbufiq-small','Opponent scouting uses native team ratings, roster condition, records and schedule data. A dash means that field is not loaded for this game.'));
  if(r.halftime){const adj=r.halftime[human];const h=section(body,'HALFTIME ADJUSTMENTS','gold');const notesH=[];if(adj){for(const n of (adj.offense&&adj.offense.notes)||[])notesH.push('OFFENSE: '+n);for(const n of (adj.defense&&adj.defense.notes)||[])notesH.push('DEFENSE: '+n);}list(h,notesH.length?notesH:['No halftime changes were needed from the tracked first-half calls.']);}
 }
 function humanTimeouts(c){const human=Number(c.gmlhuman_team);if(human===1&&c.gmltimeouts_p2!=null)return Math.max(0,Math.floor(num(c.gmltimeouts_p2,0)));return Math.max(0,Math.floor(num(c.gmltimeouts,0)));}
 function renderSideline(body,c,r,w,cr){
  const human=Number(c.gmlhuman_team)===1?1:0,poss=Number(c.gmlpossession),names=[teamName(c,0,'Away'),teamName(c,1,'Home')],score=Array.isArray(c.gmlteam_score)?c.gmlteam_score:[0,0];
  const st=section(body,'SIDELINE COMMAND','lime');const tiles=el('div','rbufiq-grid');
  statTile(tiles,'SCORE',num(score[0],0)+' — '+num(score[1],0));statTile(tiles,'QUARTER / CLOCK','Q'+Math.round(num(c.gmlquarter,1))+' '+fmtClock(num(c.gmlminutes,0)*60+num(c.gmlseconds,0)));
  statTile(tiles,'POSSESSION',names[poss===1?1:0]);statTile(tiles,'DOWN & DISTANCE',Number(c.gmldown)>=1&&Number(c.gmldown)<=4?downText(c.gmldown,c.gmlyards):'—');
  statTile(tiles,'BALL ON',fieldText(c.gmlscrimmage));statTile(tiles,'YOUR TIMEOUTS',String(humanTimeouts(c)));statTile(tiles,'WEATHER',w.label+(w.indoor?'':' '+Math.round(w.tempF)+'°F'));statTile(tiles,'CROWD',cr.noise+' / 100');st.appendChild(tiles);
  if(sidelineMsg)st.appendChild(el('p','rbufiq-note ok',sidelineMsg));
  // Play call buttons set the same real offense.call hook that builds the native plan.
  const humanOff=poss===human,canCall=humanOff&&canSidelineCall(c),ownCall=humanOff?activeSidelineCall(c,r):'auto';
  if(humanOff){
   const callSec=section(body,'CALL THE NEXT PLAY','gold');
   callSec.appendChild(el('p','rbufiq-small','These buttons redraw the real native formation and routes. RUN calls a run set; QUICK, MEDIUM and DEEP pin the pass depth. AUTO clears the call.'));
   row(callSec,'CURRENT CALL',ownCall==='auto'?'AUTO':ownCall.toUpperCase());
   const acts=el('div','rbufiq-actions');
   for(const [val,label] of [['run','RUN'],['short','QUICK PASS'],['medium','MEDIUM PASS'],['long','DEEP SHOT'],['auto','AUTO']]){
    btn(acts,label,()=>{try{const res=pickSidelineCall(c,val);if(!res.ok){sidelineMsg=res.reason==='unavailable'?'Wait for the pre-snap play-call window.':'The game did not accept that call.';render();return;}sidelineMsg='Play call set: '+label+'.';close();schedRender();}catch(_){sidelineMsg='The play caller is not ready.';render();}},val==='run'?'primary':'',{disabled:!canCall});
   }
   callSec.appendChild(acts);if(!canCall)callSec.appendChild(el('p','rbufiq-small','Wait for the next pre-snap offensive play-call window.'));
  }else{const n=section(body,'CALL THE NEXT PLAY','gold');n.appendChild(el('p','rbufiq-small','Play-call buttons are available when your offense has the ball.'));}
  // Timeout
  const ts=section(body,'TIMEOUT','gold');const to=humanTimeouts(c);
  if(typeof root.gml_Script_s_do_timeout==='function'){
   const a=el('div','rbufiq-actions');btn(a,'CALL TIMEOUT ('+to+' LEFT)',()=>{if(humanTimeouts(c)<=0){sidelineMsg='No timeouts remain.';render();return;}try{root.gml_Script_s_do_timeout(c,c);sidelineMsg='Timeout request sent.';}catch(_){sidelineMsg='Timeout is not available right now.';}render();},'gold',{disabled:to<=0});ts.appendChild(a);
  }else ts.appendChild(el('p','rbufiq-small','Use the native STOP CLOCK button to call a timeout.'));
  // Recent plays
  const rs=section(body,'REVIEW PREVIOUS PLAYS','violet');const abbrs=[teamAbbr(names[0]),teamAbbr(names[1])];const recent=(r.tracker.plays||[]).slice(-6).reverse();
  if(recent.length){const ul=el('ul','rbufiq-list');for(const p of recent){const call=callForPlay(p,r.callLog);ul.appendChild(el('li',null,playText(p,abbrs)+(call?' • '+call.toUpperCase():'')));}rs.appendChild(ul);}else rs.appendChild(el('p','rbufiq-small','No plays tracked yet. The tracker records each pre-snap state.'));
  // Personnel: fatigue, injuries and projected starters. No fake substitution controls.
  const ps=section(body,'FATIGUE, INJURIES & STARTERS','lime');const prof=profileForTeam(c,human),roster=collectRoster(c,human,prof);
  if(roster.length){
   const hasCond=roster.some(p=>p.condition!=null);
   if(hasCond){const low=tiredPlayers(roster,5);ps.appendChild(el('div','rbufiq-h','LOWEST CONDITION'));const ul=el('ul','rbufiq-list');for(const p of low)ul.appendChild(el('li',null,p.name+' • '+p.posLabel+' • COND '+p.condition+' ('+p.conditionLabel+')'));ps.appendChild(ul);}
   else ps.appendChild(el('p','rbufiq-small','Condition values are not listed for this roster.'));
   const inj=injuredPlayers(roster);ps.appendChild(el('div','rbufiq-h','INJURY REPORT'));list(ps,inj.length?inj.map(p=>'OUT: '+p.name+' ('+p.posLabel+')'):['No injured players listed in the native roster.']);
   const chart=starters(roster);ps.appendChild(el('div','rbufiq-h','PROJECTED STARTERS'));
   if(chart.length){const ul=el('ul','rbufiq-list');for(const p of chart)ul.appendChild(el('li',null,p.group+' — '+p.name+' • '+p.condition));ps.appendChild(ul);}else ps.appendChild(el('p','rbufiq-small','Starters not listed.'));
   ps.appendChild(el('p','rbufiq-small','The game controls personnel and injured-player replacement. This starter list is projected from current roster ratings and condition; it is not a native depth chart. Manual depth-chart editing is not enabled here.'));
  }else ps.appendChild(el('p','rbufiq-small','Roster data is not available for this matchup.'));
 }
 function renderFilm(body,film,isHub){
  if(!film){
   const s=section(body,'FILM ROOM','gold');s.appendChild(el('p','rbufiq-p',isHub?'No tracked game is saved yet. Finish a game to store the last Film Room report on this device.':'No Film Room data yet. The tracker starts when the first pre-snap state is seen.'));
   const a=el('div','rbufiq-actions');btn(a,'OPEN SCHEMES',()=>{activeTab='schemes';render();},'primary');s.appendChild(a);return;
  }
  const abbrs=film.abbrs||[teamAbbr(film.awayName),teamAbbr(film.homeName)],score=film.score||[0,0],ts=film.teamStats||[null,null];
  const hero=section(body,(film.final?'FINAL':'LIVE')+' FILM ROOM • '+String(film.awayName||'Away').toUpperCase()+' AT '+String(film.homeName||'Home').toUpperCase(),'lime');
  const tiles=el('div','rbufiq-grid');statTile(tiles,'SCORE',num(score[0],0)+' — '+num(score[1],0));statTile(tiles,'QUARTER / CLOCK','Q'+num(film.quarter,1)+' '+fmtClock(film.clock));statTile(tiles,'TRACKED SNAPS',String(film.trackedSnaps||0));statTile(tiles,'WEATHER',weatherLine(film.weather||{}));hero.appendChild(tiles);
  if(film.playerOfGame){hero.appendChild(el('div','rbufiq-h','PLAYER OF THE GAME'));hero.appendChild(el('p','rbufiq-p',film.playerOfGame.name+' • '+film.playerOfGame.pos+' • '+film.playerOfGame.team+' • GRADE '+film.playerOfGame.grade));if(film.playerOfGame.summary)hero.appendChild(el('p','rbufiq-small',film.playerOfGame.summary));}
  // Quarter scores
  const qs=(film.quarterScores||[]).slice(0,5);
  if(qs.some(q=>num(q[0],0)||num(q[1],0))){
   const qsec=section(body,'SCORING BY QUARTER','violet');const table=el('table','rbufiq-table');const h=el('tr');h.appendChild(el('th',null,'TEAM'));for(let i=0;i<qs.length;i++)h.appendChild(el('th',null,i===4?'OT':'Q'+(i+1)));h.appendChild(el('th',null,'T'));table.appendChild(h);
   for(const side of [0,1]){const tr=el('tr');tr.appendChild(el('td',null,abbrs[side]));let total=0;for(let i=0;i<qs.length;i++){const v=num(qs[i][side],0);total+=v;tr.appendChild(el('td',null,String(v)));}tr.appendChild(el('td',null,String(total)));table.appendChild(tr);}qsec.appendChild(table);
  }
  // Team stats
  const stSec=section(body,'TEAM STATISTICS','violet');const table=el('table','rbufiq-table');const hr=el('tr');hr.appendChild(el('th',null,'STAT'));hr.appendChild(el('th',null,abbrs[0]));hr.appendChild(el('th',null,abbrs[1]));table.appendChild(hr);
  const pct=(a,b)=>b?Math.round(100*a/b)+'%':'—';const rowVals=(label,a,b)=>{const tr=el('tr');tr.appendChild(el('td',null,label));tr.appendChild(el('td',null,a));tr.appendChild(el('td',null,b));table.appendChild(tr);};
  const stat=(side,key)=>ts[side]&&ts[side][key]!=null?String(ts[side][key]):'—';
  rowVals('PASS YARDS',stat(0,'passYds'),stat(1,'passYds'));rowVals('RUSH YARDS',stat(0,'rushYds'),stat(1,'rushYds'));rowVals('COMPLETIONS / ATTEMPTS',ts[0]?ts[0].comp+' / '+ts[0].att:'—',ts[1]?ts[1].comp+' / '+ts[1].att:'—');
  const td=film.thirdDown||{away:{att:0,conv:0},home:{att:0,conv:0}},rz=film.redZone||{away:{trips:0,scores:0},home:{trips:0,scores:0}};
  rowVals('THIRD DOWN',td.away.conv+' / '+td.away.att+(td.away.att?' ('+pct(td.away.conv,td.away.att)+')':''),td.home.conv+' / '+td.home.att+(td.home.att?' ('+pct(td.home.conv,td.home.att)+')':''));
  rowVals('RED ZONE',rz.away.scores+' / '+rz.away.trips+(rz.away.trips?' ('+pct(rz.away.scores,rz.away.trips)+')':''),rz.home.scores+' / '+rz.home.trips+(rz.home.trips?' ('+pct(rz.home.scores,rz.home.trips)+')':''));
  rowVals('SACKS ALLOWED',stat(0,'sacksAllowed'),stat(1,'sacksAllowed'));rowVals('TAKEAWAYS (INT)',stat(0,'takeaways'),stat(1,'takeaways'));rowVals('OFFENSIVE FUMBLES',stat(0,'offensiveFumbles'),stat(1,'offensiveFumbles'));
  const pen=film.penalties||{away:{count:0,yards:0},home:{count:0,yards:0}};rowVals('PENALTIES (ENFORCED)',pen.away.count+' for '+pen.away.yards+' yds',pen.home.count+' for '+pen.home.yards+' yds');
  const giveaways=side=>ts[side]?num(ts[side].intThrown,0)+num(ts[side].offensiveFumbles,0):null,to=side=>ts[side]?num(ts[side].takeaways,0):null;
  const margin=side=>{if(!ts[side])return '—';const m=(to(side)||0)-(giveaways(side)||0);return (m>0?'+':'')+m;};
  rowVals('TURNOVERS (GIVEAWAYS / TAKEAWAYS)',ts[0]?giveaways(0)+' / '+to(0):'—',ts[1]?giveaways(1)+' / '+to(1):'—');rowVals('TURNOVER MARGIN',margin(0),margin(1));
  stSec.appendChild(table);if(!film.rosterAvailable||!film.rosterAvailable[0]||!film.rosterAvailable[1])stSec.appendChild(el('p','rbufiq-small','A dash means native roster stats are not loaded for that side.'));
  // Key plays and grades
  const kp=section(body,'KEY PLAYS','gold');if((film.keyPlays||[]).length)list(kp,film.keyPlays.map(p=>p.text||playText(p,abbrs)));else kp.appendChild(el('p','rbufiq-small','No scoring plays, turnovers or big gains tracked yet.'));
  const gr=section(body,'PERFORMANCE GRADES','gold');if((film.grades||[]).length)list(gr,film.grades.slice(0,8).map(g=>g.name+' • '+g.pos+' • '+g.team+' — GRADE '+g.grade+(g.summary?' • '+g.summary:'')));else gr.appendChild(el('p','rbufiq-small','No player grades yet. Grades appear after players record statistics.'));
  // Drives
  const dr=section(body,'DRIVE SUMMARIES','violet');const drives=(film.drives||[]).slice(-8).reverse();
  if(drives.length)list(dr,drives.map(d=>'Q'+d.startQuarter+' '+fmtClock(d.startClock)+' • '+d.team+' • '+d.plays+' plays, '+d.yards+' yds'+(d.redZone?' • RZ':'')+' → '+d.result+(d.points?' ('+d.points+')':'')));else dr.appendChild(el('p','rbufiq-small','No drives tracked yet.'));
  // Scoring summary
  const sc=section(body,'SCORING SUMMARY','lime');if((film.scoring||[]).length)list(sc,film.scoring.slice().reverse().map(s=>'Q'+s.quarter+' '+fmtClock(s.clock)+' • '+s.team+' • '+resultLabel(s.result)+' ('+s.points+') • '+s.away+'—'+s.home));else sc.appendChild(el('p','rbufiq-small','No scoring plays tracked yet.'));
  // Player leaders
  const pl=section(body,'PLAYER STATISTICS','lime');const flat=film.leadersFlat||{};let any=false;
  for(const [key,label] of [['passing','PASSING'],['rushing','RUSHING'],['receiving','RECEIVING'],['defense','DEFENSE']]){
   const rows=flat[key]||[];if(!rows.length)continue;any=true;pl.appendChild(el('div','rbufiq-h',label));const ul=el('ul','rbufiq-list');for(const r of rows.slice(0,5))ul.appendChild(el('li',null,r.name+' • '+r.pos+' • '+r.team+' — '+r.summary));pl.appendChild(ul);
  }
  if(!any)pl.appendChild(el('p','rbufiq-small','No player statistics recorded yet.'));
  // Penalties
  const pb=section(body,'PENALTY BREAKDOWN','gold');row(pb,'PENALTIES • '+abbrs[0],pen.away.count+' for '+pen.away.yards+' yds');row(pb,'PENALTIES • '+abbrs[1],pen.home.count+' for '+pen.home.yards+' yds');
  if((pen.list||[]).length)list(pb,pen.list.slice(-6).reverse().map(p=>p.team+' • '+p.label+' • '+p.status+(p.yards?' ('+p.yards+' yds)':'')+(p.when?' • '+p.when:'')));else pb.appendChild(el('p','rbufiq-small','No penalties tracked.'));
  // Tendencies
  const tn=section(body,'PLAY-CALLING TENDENCIES','violet');const calls=(film.tendencies&&film.tendencies.calls)||[{run:0,short:0,medium:0,long:0},{run:0,short:0,medium:0,long:0}];
  for(const side of [0,1]){const cc=calls[side]||{};row(tn,abbrs[side],'RUN '+(cc.run||0)+' • QUICK '+(cc.short||0)+' • MEDIUM '+(cc.medium||0)+' • DEEP '+(cc.long||0));}
  tn.appendChild(el('p','rbufiq-small','Calls are tracked for CPU offenses and explicit play-caller picks.'));
  const notes=[];for(const side of [0,1]){const a=(film.adjustments&&film.adjustments[side])||null;if(a){for(const n of a.offenseNotes||[])notes.push(abbrs[side]+' OFFENSE: '+n);for(const n of a.defenseNotes||[])notes.push(abbrs[side]+' DEFENSE: '+n);}}
  if(notes.length)list(tn,notes);
  // Play-by-play
  const pbp=section(body,'PLAY-BY-PLAY','violet');const plays=film.plays||[];if(plays.length)list(pbp,plays.slice(-12).reverse().map(p=>p.text||playText(p,abbrs)));else pbp.appendChild(el('p','rbufiq-small','No plays tracked yet.'));if(plays.length>12)pbp.appendChild(el('p','rbufiq-small','Showing the latest 12 tracked plays.'));
  body.appendChild(el('p','rbufiq-small','Tracked '+num(film.trackedSnaps,0)+' snaps. Player stats come from native stat fields. Play-by-play is sampled from pre-snap game state; penalties come from the live officiating history.'));
 }
 function renderSchemes(body,c,r){
  if(c){const ms=section(body,'MATCHUP IDENTITIES','lime');for(const side of [0,1]){const p=profileForTeam(c,side),nm=teamName(c,side,side===0?'Away':'Home');row(ms,(side===0?'AWAY • ':'HOME • ')+nm,p.offenseLabel+' OFFENSE / '+p.defenseLabel+' DEFENSE • AGGR '+p.aggression+' • TEMPO '+p.tempo+' • DISC '+p.discipline);}ms.appendChild(el('p','rbufiq-small','Identity sets the CPU play-call menu, coverage weights, front and pressure rate. Aggression raises deep shots, tempo shifts quick-pass versus run calls, and discipline lowers noisy-crowd penalty risk. Coaches do not receive rating boosts. Fourth-down go-for-it choices remain with the native and existing CPU game logic; the fourth-down advisor is for your own decisions.'));}
  const activeOff={},activeDef={};if(c)for(const side of [0,1]){const p=profileForTeam(c,side);activeOff[p.offense]=true;activeDef[p.defense]=true;}
  const os=section(body,'OFFENSIVE SCHEMES','gold');
  for(const key of OFF_KEYS){const s=OFF_SCHEMES[key],box=el('div','rbufiq-scheme');const b=el('b',null,s.label);box.appendChild(b);if(activeOff[key])box.appendChild(el('span','tag','ACTIVE'));const m=s.mix;box.appendChild(el('div','rbufiq-mix','RUN '+Math.round(m.run*100)+'% • QUICK '+Math.round(m.short*100)+'% • MEDIUM '+Math.round(m.medium*100)+'% • DEEP '+Math.round(m.long*100)+'% • AGGRESSION '+s.aggression));box.appendChild(el('p',null,s.desc));os.appendChild(box);}
  const ds=section(body,'DEFENSIVE SCHEMES','violet');
  for(const key of DEF_KEYS){const s=DEF_SCHEMES[key],box=el('div','rbufiq-scheme');const b=el('b',null,s.label);box.appendChild(b);if(activeDef[key])box.appendChild(el('span','tag','ACTIVE'));box.appendChild(el('div','rbufiq-mix','FRONT '+String(s.front).toUpperCase()+' • COVER 0/1/2/3/PREVENT '+s.cov.join('/')+' • PRESSURE '+(s.blitz>0?'+':'')+Math.round(s.blitz*100)+'%'));box.appendChild(el('p',null,s.desc));ds.appendChild(box);}
  const note=section(body,'WHAT CHANGES IN THE ENGINE','lime');
  list(note,['CPU offense: the native offense.call point chooses run, quick, medium or deep from the team scheme, down, distance, score, clock, field position, weather, opponent defense and recent calls.','Defense: the native defense.coverageWeights, defense.front and defense.blitzChance points apply the team scheme, repetition answers and halftime changes. Your defensive priority also shifts these points.','Weather and crowd: passing accuracy, kick distance, QB comfort and away-team false-start risk change with the tracked conditions. Indoor stadiums have no outdoor weather effects.','Game plans: small scoped modifiers on blocking, receiver separation, QB skill and defensive play selection. No plan guarantees a win.','Film Room: reads native player stat fields, the live penalty history and tracked drives and plays.','Also wired: scheme fit adds up to +3% development XP for your players.']);
  note.appendChild(el('p','rbufiq-small','Not yet wired here: a recruiting scheme-fit bonus (the native recruiting modifier does not expose the prospect), manual depth-chart editing, live replay recording, and full-game simulation from the pause menu. Those remain follow-up work; no dead buttons are shown for them.'));
 }
 function schedRender(){if(typeof root.setTimeout==='function')root.setTimeout(()=>{if(overlayOpen)render();},60);}
 let pausedByIQ=false,iqCont=null;
 function nativePaused(c){try{const b=root.RBDefense?.ball?.()||null;return !!root.gml_Script_s_is_paused_or_just_unpaused?.(b,c);}catch(_){return false;}}
 function pauseForOverlay(c){if(!c||pausedByIQ||nativePaused(c))return;try{if(typeof root.gml_Script_s_pause_toggle==='function'){root.gml_Script_s_pause_toggle(c,c);pausedByIQ=true;iqCont=c;}}catch(_){}}
 function resumeFromOverlay(){if(!pausedByIQ)return;const c=iqCont;pausedByIQ=false;iqCont=null;try{if(c&&typeof root.gml_Script_s_pause_toggle==='function'&&nativePaused(c))root.gml_Script_s_pause_toggle(c,c);}catch(_){}}
 function show(tab){
  injectCSS();buildOverlay();const live=isLive();overlayMode=live?'live':'hub';activeTab=TABS.some(t=>t[0]===tab)?tab:(live?'plan':(lastFilmRoom()?'film':'schemes'));planMsg='';sidelineMsg='';overlay.style.display='flex';overlayOpen=true;if(fab)fab.style.display='none';if(live)pauseForOverlay(controller());render();try{panel?.focus?.();}catch(_){}return true;
 }
 function close(){overlayOpen=false;if(overlay)overlay.style.display='none';resumeFromOverlay();return true;}
 function isOpen(){return overlayOpen;}
 function toggle(tab){if(overlayOpen)return close();return show(tab||'plan');}
 function liveSignature(c,r){const sc=Array.isArray(c.gmlteam_score)?c.gmlteam_score:[0,0];return [num(c.gmlsnaps,0),Math.round(num(c.gmlquarter,1)),Math.floor(num(c.gmlminutes,0)*60+num(c.gmlseconds,0))/5|0,sc[0],sc[1],c.gmlpossession,c.gmldown,c.gmlscrimmage,c.gmlyards,(r.tracker.plays||[]).length,r.callLog.length,Math.round(r.momentum/10),r.halftime?1:0].join('|');}
 let lastSig='';
 function tick(){
  try{
   if(!doc()||!doc().body)return false;if(booting()){if(fab)fab.style.display='none';return false;}
   const live=isLive();
   if(!live){if(fab)fab.style.display='none';hideBanner();return false;}
   const c=controller();if(!c)return false;wrapReceiverRead();const r=runtimeFor(c);r.momentum=r.momentum>0?Math.max(0,r.momentum-.1):Math.min(0,r.momentum+.1);observeRuntime(c,r);
   if(!overlayOpen){const b=ensureFab();b.style.display='flex';}else if(fab)fab.style.display='none';
   if(!r.bannerShown&&!root.RBUPregame?.active?.()&&Math.round(num(c.gmlquarter,1))===1&&num(c.gmlteam_score?.[0],0)+num(c.gmlteam_score?.[1],0)===0){
    r.bannerShown=true;r.bannerSnap=num(c.gmlsnaps,0);const w=weatherFor(c),pr=profilesFor(c);
    showBanner(teamName(c,0,'Away')+' ('+pr[0].offenseLabel+' / '+pr[0].defenseLabel+') AT '+teamName(c,1,'Home')+' ('+pr[1].offenseLabel+' / '+pr[1].defenseLabel+') • '+weatherLine(w)+' • TAP IQ FOR GAME PLAN',7000);
   }
   if(banner&&(num(c.gmlsnaps,0)!==r.bannerSnap||Math.round(num(c.gmlquarter,1))>1||num(c.gmlteam_score?.[0],0)+num(c.gmlteam_score?.[1],0)>0))hideBanner();
   if(overlayOpen&&overlayMode==='live'){const sig=liveSignature(c,r);if(sig!==lastSig){lastSig=sig;render();}}
   return true;
  }catch(_){return false;}
 }
 let tickTimer=null,installTimer=null;
 function installLoop(){if(install())return;let tries=0;if(typeof root.setInterval==='function'){installTimer=root.setInterval(()=>{if(install()||++tries>=40){try{root.clearInterval(installTimer);}catch(_){}installTimer=null;}},250);}}
 function teardown(){try{if(tickTimer!=null)root.clearInterval(tickTimer);if(installTimer!=null)root.clearInterval(installTimer);}catch(_){}tickTimer=null;installTimer=null;hideBanner();try{fab?.remove?.();overlay?.remove?.();}catch(_){}fab=null;overlay=null;overlayOpen=false;}
 function status(){const c=controller();return {installed,live:isLive(),overlayOpen,hasController:!!c,online:online(),practice:practiceMode()};}
 function resetForTests(){runtimes=new WeakMap();lastSig='';planMsg='';sidelineMsg='';activeTab='plan';overlayMode='hub';overlayOpen=false;installed=false;}
 root.RBUFootballIQ={
  version:'0.18.0',owner:OWNER,install,tick,show,close,toggle,status,render,isOpen,pickSidelineCall,canSidelineCall,activeSidelineCall,
  planFor,setPlanPart,clearPlan,planSummary,OFF_PLANS,DEF_PLANS,
  buildFilmRoom,lastFilmRoom,saveLastFilmRoom,
  chooseOffense,fourthDownDecision,timeoutRecommendation,halftimePlan,
  weatherModel,weatherFor,weatherLine,indoorInfo,crowdFor,crowdNoise,
  teamProfile,profileForTeam,profilesFor,schemeFit,archetypeFor,statLineFor,gradeLine,
  collectRoster,topPlayers,injuredPlayers,tiredPlayers,starters,recordFromTeam,fixtureStats,teamName,
  schemes:{offense:()=>clone(OFF_SCHEMES),defense:()=>clone(DEF_SCHEMES),offenseKeys:OFF_KEYS.slice(),defenseKeys:DEF_KEYS.slice()},
  createTracker,trackerObserve,resolveBetween,closeDrive,fieldText,downText,playText,fmtClock,
  _reset:resetForTests,
  _debug:{modifyDefenseWeights,modifyDefenseFront,modifyDefenseBlitz,modifyPassAccuracy,modifyKickDistance,modifyPassPrepare,modifyBlocking,planReadDelta,wrapReceiverRead,modifyDevelopmentXp,onOffenseCall:onOffenseCallFixed,onCpuTimeout,observeRuntime,runtimeFor,cpuOffenseDecision,recentCalls,recentOffenseTendency,humanTimeouts,liveSignature}
 };
 try{injectCSS();}catch(_){}
 if(typeof root.setInterval==='function'){installLoop();if(tickTimer==null)tickTimer=root.setInterval(tick,350);}
 try{root.addEventListener?.('pagehide',teardown);}catch(_){}
})(window);
