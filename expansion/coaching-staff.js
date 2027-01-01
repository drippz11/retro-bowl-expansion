/* Coaching Staff: position coaches, coordinators, recruiting coordinator and
   regional scouts. Native save data lives in RBC27.saveFields as
   rb_coaching_staff_v1. Coordinators are mirrored into the real native
   gmlstafflist maps (OC = 102, DC = 101). Development writes native roster
   xp_gain, recruiting modifiers change the real native recruiting budget and
   interest math, and regional scouts change the native recruiting pool's
   scout knowledge (p.scout). */
(function(root){
 'use strict';
 if(!root||root.RBUCoachingStaff)return;
 const KEY='rb_coaching_staff_v1', OWNER='coaching-staff', VERSION=1;
 const MAX_LOG=48, MAX_TREE_LOG=32, MAX_MARKET_PER_ROLE=3, MAX_ALUMNI=48;
 const MAX_AGE=65;

 const POSITION_GROUPS=[
  {id:'pc_qb',label:'QB',name:'QUARTERBACKS',side:'offense',pos:[1],positions:['QB'],promotion:['oc']},
  {id:'pc_rb',label:'RB',name:'RUNNING BACKS',side:'offense',pos:[2],positions:['RB'],promotion:['oc']},
  {id:'pc_wr_te',label:'WR / TE',name:'RECEIVERS',side:'offense',pos:[3,4],positions:['WR','TE'],promotion:['oc']},
  {id:'pc_ol',label:'OL',name:'OFFENSIVE LINE',side:'offense',pos:[5],positions:['OL'],promotion:['oc']},
  {id:'pc_dl',label:'DL',name:'DEFENSIVE LINE',side:'defense',pos:[6],positions:['DL'],promotion:['dc']},
  {id:'pc_lb',label:'LB',name:'LINEBACKERS',side:'defense',pos:[7],positions:['LB'],promotion:['dc']},
  {id:'pc_db',label:'DB',name:'SECONDARY',side:'defense',pos:[8,9],positions:['DB'],promotion:['dc']},
  {id:'pc_st',label:'ST',name:'SPECIAL TEAMS',side:'special',pos:[10,11],positions:['K','P'],promotion:['rc']}
 ];

 const TREES={
  'air-raid':{name:'AIR RAID',side:'offense',dev:0.11,recruit:0.04,positions:['QB','WR','TE'],desc:'Fast passing offense: QB and receiver development, small recruiting boost.'},
  'pro-style':{name:'PRO STYLE',side:'offense',dev:0.08,recruit:0.03,positions:['QB','RB','WR','TE','OL'],desc:'Balanced offense: steady development across all offensive groups.'},
  'power-run':{name:'POWER RUN',side:'offense',dev:0.10,recruit:0.03,positions:['RB','TE','OL'],desc:'Downhill run game: line and backfield development.'},
  'spread-option':{name:'SPREAD OPTION',side:'offense',dev:0.09,recruit:0.04,positions:['QB','RB','WR'],desc:'Space and tempo: mobile QB, back and receiver growth.'},
  '4-3-defense':{name:'4-3 DEFENSE',side:'defense',dev:0.09,recruit:0.03,positions:['DL','LB','DB'],desc:'Balanced four-man front: development across the defense.'},
  '3-4-defense':{name:'3-4 DEFENSE',side:'defense',dev:0.10,recruit:0.03,positions:['DL','LB'],desc:'Front seven defense: line and linebacker development.'},
  'nickel-dime':{name:'NICKEL / DIME',side:'defense',dev:0.11,recruit:0.04,positions:['DB','LB'],desc:'Coverage defense: secondary and linebacker development.'},
  'multiple':{name:'MULTIPLE',side:'balanced',dev:0.06,recruit:0.02,positions:['QB','RB','WR','TE','OL','DL','LB','DB','K','P'],desc:'Flexible scheme: small development bonus for every position.'}
 };
 const TREE_IDS=Object.keys(TREES);

 const SPECIALTIES={
  'offensive-mastermind':{name:'OFFENSIVE MASTERMIND',desc:'+8% offense development and +5% recruiting budget.',dev:0.08,recruit:0.05},
  'defensive-mastermind':{name:'DEFENSIVE MASTERMIND',desc:'+8% defense development and +4% recruiting budget.',dev:0.08,recruit:0.04},
  'pass-game':{name:'PASS GAME COORDINATOR',desc:'+8% QB/WR/TE development and +2% interest gain.',dev:0.08,positions:['QB','WR','TE'],interest:0.02},
  'qb-guru':{name:'QB GURU',desc:'+12% quarterback development.',dev:0.12,positions:['QB']},
  'backfield-tutor':{name:'BACKFIELD TUTOR',desc:'+12% running back development.',dev:0.12,positions:['RB']},
  'receiver-whisperer':{name:'RECEIVER WHISPERER',desc:'+12% receiver and tight end development.',dev:0.12,positions:['WR','TE']},
  'trench-master':{name:'TRENCH MASTER',desc:'+10% offensive and defensive line development.',dev:0.10,positions:['OL','DL']},
  'pass-rush-specialist':{name:'PASS RUSH SPECIALIST',desc:'+12% defensive line and linebacker development.',dev:0.12,positions:['DL','LB']},
  'coverage-architect':{name:'COVERAGE ARCHITECT',desc:'+12% secondary and linebacker development.',dev:0.12,positions:['DB','LB']},
  'kicking-guru':{name:'KICKING GURU',desc:'+12% specialist development.',dev:0.12,positions:['K','P']},
  'talent-developer':{name:'TALENT DEVELOPER',desc:'+8% development for every position.',dev:0.08},
  'character-coach':{name:'CHARACTER COACH',desc:'+4% development and +3% interest gain.',dev:0.04,interest:0.03},
  'ace-recruiter':{name:'ACE RECRUITER',desc:'+8% recruiting budget and +4% interest gain.',recruit:0.08,interest:0.04},
  'closer':{name:'CLOSER',desc:'+10% recruiting budget and +12% interest gain.',recruit:0.10,interest:0.12},
  'talent-evaluator':{name:'TALENT EVALUATOR',desc:'+4% recruiting budget and one extra regional scouting slot.',recruit:0.04,scoutPick:1},
  'regional-master':{name:'REGIONAL MASTER',desc:'+5% recruiting budget and one extra regional scouting slot.',recruit:0.05,scoutPick:1},
  'film-junkie':{name:'FILM JUNKIE',desc:'One extra prospect evaluated each week.',scoutPick:1},
  'combine-guru':{name:'COMBINE GURU',desc:'Produces exact native scouting reports (level 2) at rating 6+.',scoutExact:true},
  'region-expert':{name:'REGION EXPERT',desc:'One extra prospect evaluated each week.',scoutPick:1}
 };

 const OFF_TREES=['air-raid','pro-style','power-run','spread-option','multiple'];
 const DEF_TREES=['4-3-defense','3-4-defense','nickel-dime','multiple'];
 const ALL_TREES=['air-raid','pro-style','power-run','spread-option','4-3-defense','3-4-defense','nickel-dime','multiple'];
 const ROLE_SPECIALTIES={
  oc:['offensive-mastermind','pass-game','qb-guru','talent-developer','ace-recruiter','closer'],
  dc:['defensive-mastermind','pass-rush-specialist','coverage-architect','talent-developer','ace-recruiter','closer'],
  rc:['closer','talent-evaluator','ace-recruiter','regional-master','character-coach'],
  pc_qb:['qb-guru','talent-developer','offensive-mastermind','character-coach'],
  pc_rb:['backfield-tutor','talent-developer','offensive-mastermind','character-coach'],
  pc_wr_te:['receiver-whisperer','pass-game','talent-developer','character-coach'],
  pc_ol:['trench-master','talent-developer','offensive-mastermind','character-coach'],
  pc_dl:['pass-rush-specialist','trench-master','talent-developer','character-coach'],
  pc_lb:['coverage-architect','pass-rush-specialist','talent-developer','character-coach'],
  pc_db:['coverage-architect','talent-developer','character-coach'],
  pc_st:['kicking-guru','talent-developer','character-coach'],
  scout:['film-junkie','combine-guru','region-expert','character-coach']
 };

 function role(id,label,short,category,side,opts){
  const o=opts||{};
  return Object.assign({id,label,short,category,side,nativePosition:null,salaryBase:150000,salaryStep:34000,minAge:28,maxAge:60,specialties:ROLE_SPECIALTIES[id]||ROLE_SPECIALTIES.scout,minContract:2,maxContract:3},o);
 }
 const ROLES={
  oc:role('oc','OFFENSIVE COORDINATOR','OC','coordinators','offense',{nativePosition:102,salaryBase:420000,salaryStep:78000,minAge:33,maxAge:60,minContract:3,maxContract:4}),
  dc:role('dc','DEFENSIVE COORDINATOR','DC','coordinators','defense',{nativePosition:101,salaryBase:420000,salaryStep:78000,minAge:33,maxAge:60,minContract:3,maxContract:4}),
  rc:role('rc','RECRUITING COORDINATOR','RC','recruiting','recruiting',{salaryBase:190000,salaryStep:38000,minAge:30,maxAge:58,minContract:3,maxContract:4}),
  pc_qb:role('pc_qb','QUARTERBACKS COACH','QB COACH','position','offense',{salaryBase:150000,salaryStep:34000,minAge:27,maxAge:62}),
  pc_rb:role('pc_rb','RUNNING BACKS COACH','RB COACH','position','offense',{salaryBase:140000,salaryStep:32000,minAge:27,maxAge:62}),
  pc_wr_te:role('pc_wr_te','RECEIVERS COACH','WR / TE COACH','position','offense',{salaryBase:145000,salaryStep:33000,minAge:27,maxAge:62}),
  pc_ol:role('pc_ol','OFFENSIVE LINE COACH','OL COACH','position','offense',{salaryBase:150000,salaryStep:34000,minAge:28,maxAge:62}),
  pc_dl:role('pc_dl','DEFENSIVE LINE COACH','DL COACH','position','defense',{salaryBase:150000,salaryStep:34000,minAge:28,maxAge:62}),
  pc_lb:role('pc_lb','LINEBACKERS COACH','LB COACH','position','defense',{salaryBase:145000,salaryStep:33000,minAge:27,maxAge:62}),
  pc_db:role('pc_db','SECONDARY COACH','DB COACH','position','defense',{salaryBase:150000,salaryStep:34000,minAge:27,maxAge:62}),
  pc_st:role('pc_st','SPECIAL TEAMS COACH','ST COACH','position','special',{salaryBase:130000,salaryStep:30000,minAge:27,maxAge:62}),
  scout_1:role('scout_1','REGIONAL SCOUT I','SCOUT 1','scouts','recruiting',{salaryBase:75000,salaryStep:17000,minAge:26,maxAge:63}),
  scout_2:role('scout_2','REGIONAL SCOUT II','SCOUT 2','scouts','recruiting',{salaryBase:75000,salaryStep:17000,minAge:26,maxAge:63}),
  scout_3:role('scout_3','REGIONAL SCOUT III','SCOUT 3','scouts','recruiting',{salaryBase:75000,salaryStep:17000,minAge:26,maxAge:63})
 };
 const ROLE_ORDER=['oc','dc','rc','pc_qb','pc_rb','pc_wr_te','pc_ol','pc_dl','pc_lb','pc_db','pc_st','scout_1','scout_2','scout_3'];
 const COORDINATORS=['oc','dc'];
 const POSITION_ROLES=POSITION_GROUPS.map(g=>g.id);
 const SCOUT_ROLES=['scout_1','scout_2','scout_3'];

 const REGION_OF={WA:'WEST',OR:'WEST',CA:'WEST',NV:'WEST',ID:'WEST',MT:'WEST',WY:'WEST',UT:'WEST',AZ:'SOUTHWEST',NM:'SOUTHWEST',CO:'SOUTHWEST',AK:'WEST',HI:'WEST',ND:'MIDWEST',SD:'MIDWEST',NE:'MIDWEST',KS:'MIDWEST',MN:'MIDWEST',IA:'MIDWEST',MO:'MIDWEST',WI:'MIDWEST',IL:'MIDWEST',MI:'MIDWEST',IN:'MIDWEST',OH:'MIDWEST',OK:'SOUTH',TX:'SOUTH',AR:'SOUTH',LA:'SOUTH',MS:'SOUTH',AL:'SOUTH',TN:'SOUTH',KY:'SOUTH',WV:'SOUTH',VA:'SOUTH',NC:'SOUTH',SC:'SOUTH',GA:'SOUTH',FL:'SOUTH',MD:'NORTHEAST',DE:'NORTHEAST',PA:'NORTHEAST',NJ:'NORTHEAST',NY:'NORTHEAST',CT:'NORTHEAST',RI:'NORTHEAST',MA:'NORTHEAST',VT:'NORTHEAST',NH:'NORTHEAST',ME:'NORTHEAST',DC:'NORTHEAST'};
 const REGION_ORDER=['NORTHEAST','SOUTH','MIDWEST','SOUTHWEST','WEST','INTERNATIONAL'];
 const SCOUT_REGIONS=REGION_ORDER.concat(['NATIONAL']);
 const POS_CODES={QB:1,RB:2,TE:3,WR:4,OL:5,DL:6,LB:7,CB:8,S:9,DB:9,K:10,P:11};
 const TRAIT_FALLBACK=['NO TRAIT','RECRUITER','OFFENSIVE MIND','DEFENSIVE MIND','DEVELOPER','FAN FAVORITE','TACTICIAN','MOTIVATOR','NEGOTIATOR','TALENT SPOTTER'];
 const FIRST_NAMES=['James','Marcus','Devin','Ryan','Todd','Andre','Brian','Caleb','Derek','Evan','Frank','Grant','Hector','Isaac','Jerome','Keith','Lamar','Miles','Nate','Owen','Paul','Quinn','Reed','Scott','Trevor','Victor','Wes','Xavier'];
 const LAST_NAMES=['Abbott','Bennett','Carter','Dalton','Ellis','Foster','Grant','Hayes','Ingram','Jensen','Keller','Lawson','Mercer','Nolan','Owens','Parker','Quinn','Reeves','Sanders','Turner','Underwood','Vaughn','Walker','Young','Zimmerman','Brooks','Cross','Dawson','Fletcher','Grimes'];
 let currentTeamState='';
 let saved=null, dirty=false, connectErrors=[], hooksInstalled=false;

 function clamp(v,lo,hi){v=Number(v);if(!Number.isFinite(v))v=lo;return Math.max(lo,Math.min(hi,v));}
 function round5k(v){return Math.max(5000,Math.round((Number(v)||0)/5000)*5000);}
 function clone(v){try{return JSON.parse(JSON.stringify(v));}catch(_){return null;}}
 function warn(e){try{console.warn('[Coaching Staff]',e&&e.message||e);}catch(_){}}
 function hash(str){let h=2166136261;str=String(str);for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
 function rngFor(seed,key){let x=hash(String(seed)+':'+key)||1;return function(){x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};}
 function pick(r,arr){return arr[Math.min(arr.length-1,Math.floor(r()*arr.length))];}
 function master(){try{return root.RBC27?.master?.()||null;}catch(_){return null;}}
 function online(){try{return !!root.RBC27?.online?.();}catch(_){return false;}}

 function isPlainMap(x){return !!x&&typeof x==='object'&&!Array.isArray(x);}
 function mapGet(map,key){
  if(map==null)return undefined;
  if(isPlainMap(map))return map[key];
  try{return typeof root.ds_map_find_value==='function'?root.ds_map_find_value(map,key):undefined;}catch(_){return undefined;}
 }
 function mapSet(map,key,value){
  if(map==null)return false;
  if(isPlainMap(map)){map[key]=value;return true;}
  try{if(typeof root.ds_map_set==='function'){root.ds_map_set(map,key,value);return true;}}catch(_){}
  return false;
 }
 function mapCreate(){
  try{if(typeof root.ds_map_create==='function'){const m=root.ds_map_create();if(m!=null)return m;}}catch(_){}
  return {};
 }
 function mapDestroy(map){
  if(map==null||isPlainMap(map))return;
  try{if(typeof root.ds_map_destroy==='function')root.ds_map_destroy(map);}catch(_){}
 }
 function listSize(list){
  if(list==null)return 0;
  if(Array.isArray(list))return list.length;
  try{return Number(root.ds_list_size(list))||0;}catch(_){return 0;}
 }
 function listAt(list,i){
  if(Array.isArray(list))return list[i];
  try{return root.ds_list_find_value(list,i);}catch(_){return undefined;}
 }
 function listCreate(){
  try{if(typeof root.ds_list_create==='function'){const l=root.ds_list_create();if(l!=null)return l;}}catch(_){}
  return [];
 }
 function listAdd(list,value){
  if(list==null)return false;
  if(Array.isArray(list)){list.push(value);return true;}
  try{if(typeof root.ds_list_add==='function'){root.ds_list_add(list,value);return true;}}catch(_){}
  return false;
 }
 function listIndexOf(list,value){
  const n=listSize(list);
  for(let i=0;i<n;i++)if(listAt(list,i)===value)return i;
  return -1;
 }
 function listRemove(list,value){
  if(list==null)return false;
  if(Array.isArray(list)){const i=list.indexOf(value);if(i>=0){list.splice(i,1);return true;}return false;}
  const i=listIndexOf(list,value);
  if(i<0)return false;
  try{if(typeof root.ds_list_delete==='function'){root.ds_list_delete(list,i);return true;}}catch(_){}
  return false;
 }
 function num(v,fallback){const n=Number(v);return Number.isFinite(n)?n:fallback;}
 function int(v,fallback,lo,hi){let n=Math.round(Number(v));if(!Number.isFinite(n))n=fallback;if(lo!=null)n=Math.max(lo,n);if(hi!=null)n=Math.min(hi,n);return n;}
 function text(v,fallback){const s=v==null?'':String(v);return s||(fallback||'');}

 function roleDef(id){return ROLES[id]||null;}
 function specialtyDef(id){return SPECIALTIES[id]||SPECIALTIES['talent-developer'];}
 function treeDef(id){return TREES[id]||TREES.multiple;}
 function regionOf(code){if(!code)return 'INTERNATIONAL';return REGION_OF[String(code).toUpperCase()]||'INTERNATIONAL';}
 function posCode(p){
  let v=mapGet(p,'position');if(v==null)v=mapGet(p,'gmlposition');
  if(v==null)return 0;
  if(typeof v==='string'){const k=v.toUpperCase();return POS_CODES[k]||Number(v)||0;}
  return Number(v)||0;
 }
 function groupForPos(pos){for(const g of POSITION_GROUPS)if(g.pos.indexOf(pos)>=0)return g;return null;}
 function groupForRole(roleId){for(const g of POSITION_GROUPS)if(g.id===roleId)return g;return null;}
 function groupForMember(member){return member?groupForRole(member.roleId):null;}

 function listTeams(m){return m&&m.gmlteamlist?m.gmlteamlist:null;}
 function teamMap(m){
  const list=listTeams(m);const id=Number(m&&m.gmlmyteam_id);
  for(let i=0;i<listSize(list);i++){
   const t=listAt(list,i);if(t==null)continue;
   if(String(mapGet(t,'uid'))===String(id))return t;
  }
  return null;
 }
 function teamInfo(m){
  const t=teamMap(m);
  return {
   id:Number(m&&m.gmlmyteam_id),
   name:t?text(mapGet(t,'name'),text(mapGet(t,'school'),'PROGRAM')):'PROGRAM',
   tla:t?text(mapGet(t,'tla'),''):'',
   state:t?text(mapGet(t,'state'),''):'',
   prestige:clamp(num(t&&mapGet(t,'rb_nil_prestige'),num(t&&mapGet(t,'prestige'),50)),0,100)
  };
 }
 function active(m){
  try{
   m=m||master();if(!m||online())return false;
   if(!m.gmlco_mode||m.gmlqb_mode||m.rbHS)return false;
   if(root.global&&root.global.gmlexhibition)return false;
   if(!m.gmlteamlist||m.gmlmyteam_id==null||Number(m.gmlmyteam_id)<0)return false;
   return true;
  }catch(_){return false;}
 }

 function findNativeStaffMap(m,position,preferredId){
  if(!m||m.gmlstafflist==null)return null;
  const list=m.gmlstafflist;let fallback=null;
  for(let i=0;i<listSize(list);i++){
   const map=listAt(list,i);if(map==null)continue;
   if(int(mapGet(map,'position'),0)!==position)continue;
   const sid=String(mapGet(map,'rbStaffId')||'');
   if(preferredId&&sid===String(preferredId))return map;
   if(fallback==null){
    const tid=Number(mapGet(map,'teamid'));
    if(!Number.isFinite(tid)||tid===-1||tid===Number(m.gmlmyteam_id))fallback=map;
   }
  }
  if(fallback==null){
   for(let i=0;i<listSize(list);i++){
    const map=listAt(list,i);
    if(map!=null&&int(mapGet(map,'position'),0)===position){fallback=map;break;}
   }
  }
  return fallback;
 }

 function salaryFor(roleId,rating,specialty){
  const def=roleDef(roleId)||ROLES.pc_qb;
  const spec=specialtyDef(specialty);
  const premium=Math.round(((spec.dev||0)+(spec.recruit||0))*120000);
  return round5k(def.salaryBase+def.salaryStep*clamp(rating,1,10)+premium);
 }
 function baseBudget(m){
  const info=teamInfo(m);
  return Math.round(6200000+info.prestige*45000);
 }
 function payroll(s){
  let total=0;
  for(const id of ROLE_ORDER){const m=s.roles&&s.roles[id];if(m)total+=num(m.salary,0);}
  return total;
 }
 function deadMoney(s){return Math.max(0,num(s.deadMoney,0));}
 function availableBudget(m,s){return Math.max(0,baseBudget(m)-payroll(s)-deadMoney(s));}
 function credits(m){return Math.max(0,Math.round(num(m&&m.gmlcoach_credit,0)));}
 function creditCostFor(roleId,rating,action){
  const role=roleDef(roleId)||ROLES.pc_qb;
  const r=clamp(rating,1,10);
  if(action==='hire'){
   // Keep every hire affordable from the native 3-credit starting wallet.
   if(role.nativePosition)return Math.max(2,Math.round(r/3));
   if(role.category==='recruiting')return Math.max(1,Math.round(r/4));
   if(role.category==='position')return Math.max(1,Math.round(r/5));
   return 1;
  }
  return 0;
 }
 function extensionRaise(member,years){
  const role=roleDef(member.roleId)||ROLES.pc_qb;
  const base=role.nativePosition?0.035:0.025;
  return clamp(base+0.02*years+Math.max(0,(num(member.rating,5)-5))*0.004,0.04,0.22);
 }
 function buyoutFor(member){
  return round5k(num(member.salary,0)*Math.max(1,num(member.contractYears,1))*0.25);
 }
 function traitName(m,idx){
  const n=int(idx,0,0,9);
  try{
   if(m&&m.gmltraits){
    for(let i=0;i<listSize(m.gmltraits);i++){
     const tr=listAt(m.gmltraits,i);
     if(tr!=null&&Number(mapGet(tr,'uid'))===n){const nm=mapGet(tr,'name');if(nm)return String(nm);}
    }
   }
  }catch(_){}
  return TRAIT_FALLBACK[n]||'TRAIT '+n;
 }
 function hcTree(m,s){
  const key=String(s.teamId)+':'+(s.seed||0)+':tree';
  const r=rngFor(key,'hc');
  return TREE_IDS[Math.floor(r()*TREE_IDS.length)]||'multiple';
 }
 function mentorIdFor(s,roleId){
  if(roleId==='oc'||roleId==='dc'||roleId==='rc')return 'hc';
  if(SCOUT_ROLES.indexOf(roleId)>=0)return s.roles&&s.roles.rc?s.roles.rc.id:'hc';
  const g=groupForRole(roleId);const coord=g&&g.side==='defense'?'dc':'oc';
  return s.roles&&s.roles[coord]?s.roles[coord].id:'hc';
 }
 function compatibleTrees(roleId){
  const role=roleDef(roleId);const g=groupForRole(roleId);
  if(role&&role.nativePosition)return g&&g.side==='offense'?OFF_TREES:DEF_TREES;
  const side=g?g.side:(role?role.side:'balanced');
  if(side==='offense')return OFF_TREES;
  if(side==='defense')return DEF_TREES;
  return ALL_TREES;
 }
 function chooseTree(roleId,r,hcTreeId){
  const trees=compatibleTrees(roleId);
  if(hcTreeId&&trees.indexOf(hcTreeId)>=0&&r()<0.36)return hcTreeId;
  return pick(r,trees);
 }
 function defaultScoutRegion(s,roleId,index){
  const info={state:currentTeamState||''};
  const base=regionOf(info.state);
  const candidates=REGION_ORDER.filter(x=>x!==base);
  if(index===0)return base;
  return candidates[(hash(s.teamId+':'+index)%candidates.length)]||'MIDWEST';
 }
 function nextId(s,prefix){s.nextId=Math.max(1,int(s.nextId,1));return String(prefix||'m')+(s.nextId++);}
 function memberBudgetCap(){return 10000000;}

 function makeMember(m,s,roleId,key,opts){
  const o=opts||{};
  const role=roleDef(roleId);const r=rngFor(s.seed,key);
  const fname=o.fname||pick(r,FIRST_NAMES),lname=o.lname||pick(r,LAST_NAMES);
  const minAge=role.minAge||28,maxAge=role.maxAge||60;
  const age=o.age!=null?int(o.age,40,22,70):int(minAge+Math.floor(r()*(maxAge-minAge+1)),40,22,70);
  let rating;
  if(o.rating!=null)rating=int(o.rating,6,1,10);
  else if(role.category==='coordinators')rating=5+Math.floor(r()*4);
  else if(role.category==='recruiting')rating=5+Math.floor(r()*4);
  else if(role.category==='position')rating=4+Math.floor(r()*4);
  else rating=4+Math.floor(r()*4);
  rating=clamp(rating,1,10);
  const specs=role.specialties&&role.specialties.length?role.specialties:ROLE_SPECIALTIES.scout;
  let specialty=o.specialty||pick(r,specs);
  if(!SPECIALTIES[specialty])specialty=specs[0];
  const tree=o.tree||chooseTree(roleId,r,s.hc&&s.hc.tree);
  const trait=o.trait!=null?int(o.trait,0,0,9):(r()<0.5?0:1+Math.floor(r()*9));
  const salary=o.salary!=null?round5k(o.salary):salaryFor(roleId,rating,specialty);
  const minC=role.minContract||2,maxC=role.maxContract||3;
  const contractYears=o.contractYears!=null?int(o.contractYears,minC,1,7):(minC+Math.floor(r()*(maxC-minC+1)));
  const experience=Math.max(1,Math.floor((age-23)/3)+Math.floor(r()*3));
  const region=role.category==='scouts'?(o.region||defaultScoutRegion(s,roleId,SCOUT_ROLES.indexOf(roleId))):null;
  return {
   id:o.id||nextId(s,'m'),roleId,fname,lname,name:fname+' '+lname,age,rating,potential:clamp(rating+(r()<0.35?2:1),1,10),
   specialty,tree,trait,salary,contractYears,xp:int(o.xp,0,0,1e6),xpLevel:int(o.xpLevel,1,1,99),
   experience,seasons:int(o.seasons,0,0,60),hiredYear:int(o.hiredYear,s.year,1,9999),mentorId:o.mentorId||null,
   region,promotedFrom:o.promotedFrom||null
  };
 }
 function memberFromNative(m,s,roleId,map){
  const role=roleDef(roleId);
  const fname=text(mapGet(map,'fname'),'Coach'),lname=text(mapGet(map,'lname'),'Staff');
  const rating=int(mapGet(map,'rating'),5,1,10);
  const age=int(mapGet(map,'age'),40,22,80);
  const trait=int(mapGet(map,'trait'),0,0,9);
  const contractRaw=mapGet(map,'contract');
  const contract=int(contractRaw,2,0,9);
  const r=rngFor(s.seed,'native:'+roleId+':'+fname+':'+lname+':'+rating);
  const specs=role.specialties&&role.specialties.length?role.specialties:ROLE_SPECIALTIES.scout;
  const specialty=SPECIALTIES[String(mapGet(map,'specialty')||'')]?String(mapGet(map,'specialty')):pick(r,specs);
  const tree=TREES[String(mapGet(map,'tree')||'')]?String(mapGet(map,'tree')):(role.nativePosition?chooseTree(roleId,r,s.hc&&s.hc.tree):chooseTree(roleId,r,s.hc&&s.hc.tree));
  const sal=num(mapGet(map,'salary'),0);
  const salary=sal>=50000&&sal<=memberBudgetCap()?round5k(sal):salaryFor(roleId,rating,specialty);
  return {
   id:nextId(s,'m'),roleId,fname,lname,name:fname+' '+lname,age,rating,potential:clamp(rating+1,1,10),
   specialty,tree,trait,salary,contractYears:Math.max(0,contract),
   xp:int(mapGet(map,'xp'),0,0,1e6),xpLevel:int(mapGet(map,'xp_level'),1,1,99),
   experience:Math.max(1,Math.floor((age-23)/3)),seasons:0,hiredYear:s.year,
   mentorId:mentorIdFor(s,roleId),region:role.category==='scouts'?defaultScoutRegion(s,roleId,SCOUT_ROLES.indexOf(roleId)):null,
   promotedFrom:null,source:'native'
  };
 }
 function makeHc(m,s,seed){
  const year=num(m.gmlyear,1);
  const info=teamInfo(m);
  const r=rngFor(seed,'hc:name');
  const fname=text(m.gmlfname,pick(r,FIRST_NAMES));
  const lname=text(m.gmllname,pick(r,LAST_NAMES));
  const rating=clamp(Math.ceil(num(m.gmlcoach_rating,10)/2),1,10);
  const age=clamp(35+Math.min(35,Math.max(0,year)),38,68);
  const tree=hcTree(m,{teamId:info.id,seed});
  return {
   id:'hc',fname,lname,name:fname+' '+lname,age,rating,tree,
   salary:round5k(1500000+rating*120000),contractYears:9,hiredYear:Math.max(1,year-3),
   xp:0,xpLevel:1,experience:Math.max(2,Math.floor((age-30)/2)),mentorId:null
  };
 }
 function blankTotals(){return {hires:0,extensions:0,promotions:0,firings:0,retirements:0,scouted:0,devXp:0,coachLevels:0,playerWeeks:0};}
 function createState(m){
  const currentYear=num(m.gmlyear,1);
  const info=teamInfo(m);
  const seed=hash(info.id+':'+currentYear+':'+info.name+':'+(m.gmlschedule_seed||0));
  const base={v:VERSION,seed,teamId:info.id,teamName:info.name,teamState:info.state,year:currentYear,week:num(m.gmlweek,0),nextId:1,
   deadMoney:0,lastWeekKey:'',roles:{},market:[],log:[],treeLog:[],alumni:[],totals:blankTotals(),hc:null};
  base.hc=makeHc(m,base,seed);
  currentTeamState=info.state;
  for(const id of ROLE_ORDER)base.roles[id]=null;
  return base;
 }
 function ensureMarket(s,roleId){
  if(!s||!roleDef(roleId))return;
  if(!Array.isArray(s.market))s.market=[];
  // Drop stale candidates for filled roles, keep the pools of open roles, and
  // only generate a fresh pool when this vacant role has none.
  s.market=s.market.filter(c=>c&&roleDef(c.roleId)&&!s.roles[c.roleId]);
  if(s.roles[roleId])return;
  const has=s.market.some(c=>c.roleId===roleId);
  if(has)return;
  for(let i=0;i<MAX_MARKET_PER_ROLE;i++){
   const key='market:'+roleId+':'+s.year+':'+s.nextId+':'+i;
   const c=makeMember(null,s,roleId,key,{id:nextId(s,'cand'),mentorId:roleId});
   // Market candidates use a hire estimate that is close to their demand.
   s.market.push({id:c.id,roleId,fname:c.fname,lname:c.lname,name:c.name,age:c.age,rating:c.rating,potential:c.potential,
    specialty:c.specialty,tree:c.tree,trait:c.trait,salary:c.salary,contractYears:3,experience:c.experience});
  }
 }
 function pruneMarket(s){
  if(!Array.isArray(s.market)){s.market=[];return;}
  s.market=s.market.filter(c=>c&&roleDef(c.roleId)&&!s.roles[c.roleId]);
  for(const id of ROLE_ORDER)if(!s.roles[id]&&!s.market.some(c=>c.roleId===id))ensureMarket(s,id);
 }
 function addLog(s,type,textValue,member,extra){
  if(!s)return;
  if(!Array.isArray(s.log))s.log=[];
  s.log.unshift(Object.assign({year:num(s.year,1),week:num(s.week,0),type,text:String(textValue||''),memberId:member&&member.id||'',role:member&&member.roleId||''},extra||{}));
  if(s.log.length>MAX_LOG)s.log.length=MAX_LOG;
 }
 function addTreeLog(s,type,member,fromRole,toRole,extra){
  if(!s)return;
  if(!Array.isArray(s.treeLog))s.treeLog=[];
  const mentor=member&&member.mentorId==='hc'?s.hc:null;
  const mentorName=mentor?mentor.name:(member&&member.mentorId==='hc'?'HEAD COACH':'STAFF');
  s.treeLog.unshift(Object.assign({year:num(s.year,1),week:num(s.week,0),type,memberId:member&&member.id||'',name:member&&member.name||'',fromRole:fromRole||'',toRole:toRole||'',tree:member&&member.tree||'',mentorId:member&&member.mentorId||'',mentorName,text:''},extra||{}));
  if(s.treeLog.length>MAX_TREE_LOG)s.treeLog.length=MAX_TREE_LOG;
 }
 function vacate(s,roleId,member,reason,buyout,quiet){
  const role=roleDef(roleId);
  if(s.roles[roleId]&&member&&s.roles[roleId].id===member.id)s.roles[roleId]=null;
  if(!member)return;
  const aged=num(member.age,40);
  if(reason==='retired')s.totals.retirements=num(s.totals.retirements,0)+1;
  if(reason==='fired')s.totals.firings=num(s.totals.firings,0)+1;
  const left={year:num(s.year,1),week:num(s.week,0),reason,roleId,roleLabel:role?role.label:'STAFF',memberId:member.id,name:member.name,age:aged,rating:member.rating,tree:member.tree,buyout:num(buyout,0)};
  if(!Array.isArray(s.alumni))s.alumni=[];
  s.alumni.unshift(left);if(s.alumni.length>MAX_ALUMNI)s.alumni.length=MAX_ALUMNI;
  if(!quiet){
   let label='LEFT PROGRAM';
   if(reason==='retired')label='RETIRED';
   else if(reason==='fired')label='FIRED';
   else if(reason==='contract-expired')label='CONTRACT EXPIRED';
   else if(reason==='native-release')label='RELEASED BY PROGRAM';
   addLog(s,reason,label+' — '+(role?role.label:'STAFF')+' '+member.name+(buyout?' (buyout '+money(buyout)+')':''),member);
  }
  ensureMarket(s,roleId);
 }
 function money(v){v=Math.round(num(v,0));return '$'+Math.round(v/1000)+'K';}

 function adoptMemberFromNative(m,s,roleId,map,quiet){
  const role=roleDef(roleId);
  const old=s.roles[roleId];
  let member;
  if(old){
   // Reconcile the existing member with the native map instead of replacing.
   member=old;
   const age=int(mapGet(map,'age'),member.age,22,85);
   const contract=int(mapGet(map,'contract'),member.contractYears,0,9);
   const rating=int(mapGet(map,'rating'),member.rating,1,10);
   const trait=int(mapGet(map,'trait'),member.trait,0,9);
   member.age=age;member.contractYears=Math.max(0,contract);member.rating=rating;member.trait=trait;
   member.xp=int(mapGet(map,'xp'),member.xp,0,1e6);member.xpLevel=int(mapGet(map,'xp_level'),member.xpLevel,1,99);
   if(!SPECIALTIES[member.specialty])member.specialty=role.specialties[0];
   if(!TREES[member.tree])member.tree='multiple';
   const sal=num(mapGet(map,'salary'),0);
   if(sal>=50000&&sal<=memberBudgetCap())member.salary=round5k(sal);
   if(!member.id)member.id=nextId(s,'m');
  }else{
   member=memberFromNative(m,s,roleId,map);
   if(!quiet)addLog(s,'native-hire','NATIVE HIRE — '+role.label+' '+member.name,member);
  }
  member.mentorId=member.mentorId||mentorIdFor(s,roleId);
  s.roles[roleId]=member;
  mapSet(map,'salary',member.salary);mapSet(map,'specialty',member.specialty);mapSet(map,'tree',member.tree);
  mapSet(map,'rbStaffId',member.id);mapSet(map,'rbRole',roleId);
  if(mapGet(map,'teamid')==null||Number(mapGet(map,'teamid'))<0)mapSet(map,'teamid',num(m.gmlmyteam_id,0));
  return member;
 }
 function writeNativeMapFromMember(m,s,roleId,member,map){
  const role=roleDef(roleId);
  mapSet(map,'fname',member.fname);mapSet(map,'lname',member.lname);
  mapSet(map,'position',role.nativePosition);mapSet(map,'age',member.age);
  mapSet(map,'attitude',int(mapGet(map,'attitude'),70,0,100));
  mapSet(map,'rating',member.rating);mapSet(map,'contract',member.contractYears);
  mapSet(map,'teamid',num(m.gmlmyteam_id,0));
  mapSet(map,'xp',member.xp);mapSet(map,'xp_level',member.xpLevel);
  if(mapGet(map,'xp_gain')==null)mapSet(map,'xp_gain',0);
  mapSet(map,'trait',member.trait);mapSet(map,'salary',member.salary);
  mapSet(map,'specialty',member.specialty);mapSet(map,'tree',member.tree);
  mapSet(map,'rbStaffId',member.id);mapSet(map,'rbRole',roleId);
  return map;
 }
 function createNativeMap(m,s,roleId,member){
  const role=roleDef(roleId);
  if(!role||!role.nativePosition)return null;
  const map=mapCreate();
  mapSet(map,'randnum',Math.floor(rngFor(s.seed,'rand:'+member.id)()*999));
  mapSet(map,'fname',member.fname);mapSet(map,'lname',member.lname);
  mapSet(map,'position',role.nativePosition);mapSet(map,'age',member.age);
  mapSet(map,'attitude',70);mapSet(map,'rating',member.rating);mapSet(map,'contract',member.contractYears);
  mapSet(map,'teamid',num(m.gmlmyteam_id,0));mapSet(map,'flash_time',0);mapSet(map,'condition',100);
  mapSet(map,'xp',member.xp);mapSet(map,'xp_level',member.xpLevel);mapSet(map,'xp_gain',0);
  mapSet(map,'trait',member.trait);mapSet(map,'skin',1);mapSet(map,'face_x',0);mapSet(map,'face_y',0);
  mapSet(map,'salary',member.salary);mapSet(map,'specialty',member.specialty);mapSet(map,'tree',member.tree);
  mapSet(map,'rbStaffId',member.id);mapSet(map,'rbRole',roleId);
  if(m.gmlstafflist==null)m.gmlstafflist=listCreate();
  listAdd(m.gmlstafflist,map);
  return map;
 }
 function removeNativeCoordinator(m,roleId,member,retire){
  const role=roleDef(roleId);if(!m||!role||!role.nativePosition)return;
  const map=findNativeStaffMap(m,role.nativePosition,member&&member.id);
  if(map==null||!m.gmlstafflist)return;
  if(!retire&&typeof root.gml_Script_s_fire_coach==='function'){
   try{root.gml_Script_s_fire_coach(m,m,map);return;}catch(_){}
  }
  listRemove(m.gmlstafflist,map);mapDestroy(map);
 }

 function syncNative(m,s,opts){
  const o=opts||{};
  let changed=false;
  for(const roleId of COORDINATORS){
   const role=roleDef(roleId);
   let member=s.roles[roleId];
   const map=findNativeStaffMap(m,role.nativePosition,member&&member.id);
   if(map!=null){
    const sid=String(mapGet(map,'rbStaffId')||'');
    if(member&&sid!==member.id){
     // This native map is not our coach: the native side replaced or
     // auto-created a coordinator (native maps created from scratch have no
     // rbStaffId). The native map wins and the old state member leaves.
     const old=member;vacate(s,roleId,old,'native-release',0,o.quiet);
     s.roles[roleId]=null;member=null;changed=true;
    }
    if(member&&map!=null){
     const before=JSON.stringify([member.age,member.contractYears,member.rating,member.trait,member.xp,member.xpLevel,member.salary]);
     adoptMemberFromNative(m,s,roleId,map,o.quiet);
     writeNativeMapFromMember(m,s,roleId,s.roles[roleId],map);
     if(before!==JSON.stringify([s.roles[roleId].age,s.roles[roleId].contractYears,s.roles[roleId].rating,s.roles[roleId].trait,s.roles[roleId].xp,s.roles[roleId].xpLevel,s.roles[roleId].salary]))changed=true;
    }else if(map!=null){
     adoptMemberFromNative(m,s,roleId,map,o.quiet);changed=true;
    }
   }else{
    if(member){
     const allMaps=listSize(m.gmlstafflist);
     if(o.createMissing||allMaps===0){
      createNativeMap(m,s,roleId,member);changed=true;
     }else{
      vacate(s,roleId,member,'native-release',0,o.quiet);
      s.roles[roleId]=null;ensureMarket(s,roleId);changed=true;
     }
    }
   }
  }
  return changed;
 }

 function validMember(raw,roleId){
  if(!raw||typeof raw!=='object'||raw.roleId!==roleId)return null;
  const role=roleDef(roleId);if(!role)return null;
  let id=String(raw.id||'');if(!id||id==='hc')return null;
  const fname=String(raw.fname||'').slice(0,32),lname=String(raw.lname||'').slice(0,32);
  if(!fname&&!lname)return null;
  const specialty=SPECIALTIES[raw.specialty]?raw.specialty:role.specialties[0];
  const tree=TREES[raw.tree]?raw.tree:'multiple';
  const trait=int(raw.trait,0,0,9);
  const rating=int(raw.rating,5,1,10);
  const age=int(raw.age,40,22,85);
  const contractYears=int(raw.contractYears,0,0,9);
  const salary=round5k(clamp(num(raw.salary,salaryFor(roleId,rating,specialty)),50000,memberBudgetCap()));
  let region=null;
  if(role.category==='scouts')region=SCOUT_REGIONS.indexOf(raw.region)>=0?raw.region:defaultScoutRegion({teamId:0,seed:0},roleId,0);
  return {
   id,roleId,fname:fname||'Coach',lname:lname||'Staff',name:(fname||lname||'Coach')+' '+(lname||''),age,rating,
   potential:clamp(int(raw.potential,rating+1,1,10),1,10),specialty,tree,trait,salary,contractYears,
   xp:int(raw.xp,0,0,1e7),xpLevel:int(raw.xpLevel,1,1,99),experience:Math.max(0,int(raw.experience,1,0,80)),
   seasons:Math.max(0,int(raw.seasons,0,0,80)),hiredYear:int(raw.hiredYear,1,1,9999),mentorId:String(raw.mentorId||'hc'),
   region,promotedFrom:raw.promotedFrom?String(raw.promotedFrom):null,source:raw.source==='native'?'native':'generated'
  };
 }
 function validCandidate(raw){
  if(!raw||typeof raw!=='object'||!roleDef(raw.roleId))return null;
  const role=roleDef(raw.roleId);let id=String(raw.id||'');if(!id)return null;
  const rating=int(raw.rating,5,1,10);const specialty=SPECIALTIES[raw.specialty]?raw.specialty:role.specialties[0];
  const tree=TREES[raw.tree]?raw.tree:'multiple';
  const salary=round5k(clamp(num(raw.salary,salaryFor(raw.roleId,rating,specialty)),50000,memberBudgetCap()));
  const fname=String(raw.fname||'').slice(0,32),lname=String(raw.lname||'').slice(0,32);
  return {id,roleId:raw.roleId,fname:fname||'Coach',lname:lname||'Staff',name:(fname||lname||'Coach')+' '+(lname||''),
   age:int(raw.age,40,22,70),rating,potential:clamp(int(raw.potential,rating+1,1,10),1,10),specialty,tree,
   trait:int(raw.trait,0,0,9),salary,contractYears:3,experience:Math.max(0,int(raw.experience,1,0,80))};
 }
 function validLogEntry(raw){
  if(!raw||typeof raw!=='object')return null;
  return {year:int(raw.year,1,1,9999),week:int(raw.week,0,0,99),type:String(raw.type||'log').slice(0,40),
   text:String(raw.text||'').slice(0,240),memberId:String(raw.memberId||''),role:roleDef(raw.role)?raw.role:''};
 }
 function validTreeEntry(raw){
  if(!raw||typeof raw!=='object')return null;
  return {year:int(raw.year,1,1,9999),week:int(raw.week,0,0,99),type:String(raw.type||'move').slice(0,40),
   memberId:String(raw.memberId||''),name:String(raw.name||'').slice(0,64),fromRole:roleDef(raw.fromRole)?raw.fromRole:'',
   toRole:roleDef(raw.toRole)?raw.toRole:'',tree:TREES[raw.tree]?raw.tree:'multiple',mentorId:String(raw.mentorId||''),
   mentorName:String(raw.mentorName||'').slice(0,64),text:String(raw.text||'').slice(0,220)};
 }
 function validState(raw){
  if(!raw||typeof raw!=='object'||raw.v!==VERSION)return null;
  const s={v:VERSION,seed:num(raw.seed,1),teamId:int(raw.teamId,-1,-1,1e9),teamName:String(raw.teamName||'PROGRAM').slice(0,80),
   teamState:String(raw.teamState||'').slice(0,4),year:int(raw.year,1,1,9999),week:int(raw.week,0,0,99),nextId:int(raw.nextId,1,1,1e8),
   deadMoney:Math.max(0,Math.round(num(raw.deadMoney,0))),lastWeekKey:String(raw.lastWeekKey||'').slice(0,40),
   roles:{},market:[],log:[],treeLog:[],alumni:[],totals:blankTotals(),hc:null};
  for(const id of ROLE_ORDER)s.roles[id]=validMember(raw.roles&&raw.roles[id],id);
  const hcRaw=raw.hc;
  if(!hcRaw||typeof hcRaw!=='object')return null;
  s.hc={id:'hc',fname:String(hcRaw.fname||'Head').slice(0,32),lname:String(hcRaw.lname||'Coach').slice(0,32),
   name:String(hcRaw.name||((hcRaw.fname||'Head')+' '+(hcRaw.lname||'Coach'))).slice(0,64),
   age:int(hcRaw.age,42,30,90),rating:int(hcRaw.rating,5,1,10),tree:TREES[hcRaw.tree]?hcRaw.tree:'multiple',
   salary:round5k(clamp(num(hcRaw.salary,1800000),250000,10000000)),contractYears:int(hcRaw.contractYears,9,0,9),
   hiredYear:int(hcRaw.hiredYear,1,1,9999),xp:int(hcRaw.xp,0,0,1e7),xpLevel:int(hcRaw.xpLevel,1,1,99),
   experience:Math.max(0,int(hcRaw.experience,5,0,80)),mentorId:null};
  if(Array.isArray(raw.market))s.market=raw.market.map(validCandidate).filter(Boolean).slice(0,120);
  if(Array.isArray(raw.log))s.log=raw.log.map(validLogEntry).filter(Boolean).slice(0,MAX_LOG);
  if(Array.isArray(raw.treeLog))s.treeLog=raw.treeLog.map(validTreeEntry).filter(Boolean).slice(0,MAX_TREE_LOG);
  if(Array.isArray(raw.alumni))s.alumni=raw.alumni.filter(x=>x&&typeof x==='object').slice(0,MAX_ALUMNI).map(x=>({year:int(x.year,1,1,9999),week:int(x.week,0,0,99),reason:String(x.reason||'left'),roleId:roleDef(x.roleId)?x.roleId:'',roleLabel:String(x.roleLabel||'STAFF'),memberId:String(x.memberId||''),name:String(x.name||''),age:int(x.age,40,22,90),rating:int(x.rating,5,1,10),tree:TREES[x.tree]?x.tree:'multiple',buyout:Math.max(0,Math.round(num(x.buyout,0)))}));
  if(raw.totals&&typeof raw.totals==='object')for(const k of Object.keys(s.totals))s.totals[k]=Math.max(0,Math.round(num(raw.totals[k],0)));
  // Fill any missing roles with generated staff on first use, not on load.
  return s;
 }

 function registerSaveField(){
  if(!root.RBC27?.saveFields?.add)return false;
  try{
   root.RBC27.saveFields.add('coachingStaff',{
    fresh(){saved=null;dirty=false;},
    save(io){try{io.string(KEY,saved?JSON.stringify(saved):'');}catch(_){}},
    load(io){let raw=null;try{const rawText=io.string(KEY,'');if(rawText)raw=JSON.parse(rawText);}catch(_){raw=null;}saved=validState(raw);dirty=false;}
   });
   return true;
  }catch(e){connectErrors.push(String(e&&e.message||e));warn(e);return false;}
 }
 function flush(){
  if(!saved||!dirty)return false;
  try{
   const sf=root.RBC27&&root.RBC27.saveFields;
   if(sf&&typeof sf.writeNow==='function'){
    const wrote=sf.writeNow(function(io){io.string(KEY,JSON.stringify(saved));});
    if(wrote){dirty=false;return true;}
   }
  }catch(_){}
  return false;
 }

 function ensure(m,opts){
  const o=opts||{};
  m=m||master();
  if(!active(m))return null;
  const year=num(m.gmlyear,1);
  const teamId=num(m.gmlmyteam_id,-1);
  const info=teamInfo(m);
  currentTeamState=info.state;
  let changed=false;
  if(!saved||saved.teamId!==teamId){
   saved=createState(m);
   // Keep any existing native coordinator maps as the real starting staff.
   for(const roleId of ROLE_ORDER)if(!saved.roles[roleId])saved.roles[roleId]=null;
   for(const roleId of ROLE_ORDER){
    const role=roleDef(roleId);
    if(role.nativePosition){
     const map=findNativeStaffMap(m,role.nativePosition,'');
     if(map!=null)saved.roles[roleId]=adoptMemberFromNative(m,saved,roleId,map,true);
    }
   }
   for(const roleId of ROLE_ORDER){
    if(!saved.roles[roleId]&&roleDef(roleId).nativePosition){
     saved.roles[roleId]=makeMember(m,saved,roleId,'init:'+roleId,{});
     createNativeMap(m,saved,roleId,saved.roles[roleId]);
    }else if(!saved.roles[roleId]){
     saved.roles[roleId]=makeMember(m,saved,roleId,'init:'+roleId,{});
    }
   }
   saved.deadMoney=0;pruneMarket(saved);
   addLog(saved,'init','STAFF OFFICE OPENED — '+saved.hc.name+' ('+treeDef(saved.hc.tree).name+')',null);
   changed=true;dirty=true;
  }else{
   if(saved.year!==year){
    rolloverYear(m,saved,{quiet:o.quiet});
    changed=true;
   }
   if(saved.teamName!==info.name){saved.teamName=info.name;changed=true;}
   if(saved.teamState!==info.state){saved.teamState=info.state;changed=true;}
   const liveWeek=num(m.gmlweek,0);
   if(saved.week!==liveWeek){saved.week=liveWeek;changed=true;}
   if(syncNative(m,saved,{quiet:o.quiet}))changed=true;
   // Refresh head coach identity from the native coach profile when present.
   const fn=text(m.gmlfname,''),ln=text(m.gmllname,'');
   if(fn||ln){
    const nf=fn||saved.hc.fname,nl=ln||saved.hc.lname;
    if(nf!==saved.hc.fname||nl!==saved.hc.lname){saved.hc.fname=nf;saved.hc.lname=nl;saved.hc.name=nf+' '+nl;changed=true;}
   }
   const rating=clamp(Math.ceil(num(m.gmlcoach_rating,10)/2),1,10);
   if(num(m.gmlcoach_rating,null)!=null&&rating!==saved.hc.rating){saved.hc.rating=rating;changed=true;}
   pruneMarket(saved);
  }
  if(o.flush!==false&&changed)flush();
  return saved;
 }

 function rolloverYear(m,s,opts){
  const o=opts||{};
  const newYear=num(m.gmlyear,1);
  if(!s||s.year===newYear)return false;
  const prev=s.year;
  s.deadMoney=0;s.lastWeekKey='';
  if(s.hc){s.hc.age=Math.min(85,num(s.hc.age,40)+1);}
  // Native already aged and decremented the coordinator maps during its own
  // season update. Read those real values first, then age the rest ourselves.
  for(const roleId of ROLE_ORDER){
   const role=roleDef(roleId);let member=s.roles[roleId];
   if(role.nativePosition){
    const map=findNativeStaffMap(m,role.nativePosition,member&&member.id);
    if(member){
     const sid=map!=null?String(mapGet(map,'rbStaffId')||''):'';
     if(map!=null&&sid===member.id){
      const aged=int(mapGet(map,'age'),num(member.age,40)+1,22,90);
      const remaining=int(mapGet(map,'contract'),Math.max(0,num(member.contractYears,1)-1),0,9);
      member.age=aged;member.contractYears=remaining;
      member.rating=int(mapGet(map,'rating'),member.rating,1,10);
      member.trait=int(mapGet(map,'trait'),member.trait,0,9);
      if(aged>MAX_AGE&&remaining<1)vacate(s,roleId,member,'retired',0,o.quiet);
      else if(remaining<1)vacate(s,roleId,member,'contract-expired',0,o.quiet);
      else writeNativeMapFromMember(m,s,roleId,member,map);
     }else{
      // Native removed our coordinator during its year update (and may have
      // auto-created a fresh placeholder map with no rbStaffId). Decide the
      // old coach's fate from the stored contract, then adopt the real native
      // replacement if one exists.
      const aged=num(member.age,40)+1,remaining=Math.max(0,num(member.contractYears,1)-1);
      let reason='native-release';
      if(aged>MAX_AGE&&remaining<1)reason='retired';
      else if(remaining<1)reason='contract-expired';
      const old=member;vacate(s,roleId,old,reason,0,o.quiet);s.roles[roleId]=null;
      if(map!=null)adoptMemberFromNative(m,s,roleId,map,o.quiet);
     }
    }else if(map!=null){
     adoptMemberFromNative(m,s,roleId,map,o.quiet);
    }
   }else if(member){
    member.age=num(member.age,40)+1;member.contractYears=Math.max(0,num(member.contractYears,1)-1);
    if(member.age>MAX_AGE&&member.contractYears<1)vacate(s,roleId,member,'retired',0,o.quiet);
    else if(member.contractYears<1)vacate(s,roleId,member,'contract-expired',0,o.quiet);
   }
   if(!s.roles[roleId])ensureMarket(s,roleId);
  }
  s.year=newYear;s.week=num(m.gmlweek,0);pruneMarket(s);
  addLog(s,'season','NEW SEASON — CONTRACTS UPDATED ('+prev+' -> '+newYear+')',null);
  dirty=true;
  return true;
 }

 function findMember(s,memberId){
  const id=String(memberId==null?'':memberId);
  if(!id)return null;
  for(const roleId of ROLE_ORDER){
   const m=s.roles&&s.roles[roleId];
   if(m&&m.id===id)return m;
  }
  return null;
 }
 function roleOfMember(s,memberId){
  for(const roleId of ROLE_ORDER){const m=s.roles[roleId];if(m&&m.id===String(memberId))return roleId;}
  return null;
 }
 function canPromoteMember(member){
  if(!member)return false;
  if(roleDef(member.roleId)?.nativePosition)return false;
  return num(member.rating,5)>=6||num(member.experience,0)>=3;
 }
 function promotionTargets(roleId){
  if(roleId==='rc')return ['oc','dc'];
  if(SCOUT_ROLES.indexOf(roleId)>=0)return ['rc'];
  const g=groupForRole(roleId);return g?g.promotion.slice():[];
 }
 function promotionTarget(s,member){
  if(!member||!canPromoteMember(member))return null;
  for(const target of promotionTargets(member.roleId))if(!s.roles[target])return target;
  return null;
 }
 function xpToNext(member){return Math.max(12,18+int(member.rating,5,1,10)*6);}
 function treeSynergy(s,member){return !!(s&&s.hc&&member&&member.tree===s.hc.tree);}
 function specMatchesGroup(spec,group){
  if(!spec)return false;
  if(!spec.positions||!spec.positions.length)return true;
  if(!group)return true;
  return spec.positions.some(p=>group.positions.indexOf(p)>=0);
 }
 function devRateForCoach(member,s,group){
  if(!member||!roleDef(member.roleId))return 0;
  const role=roleDef(member.roleId);
  const spec=specialtyDef(member.specialty);
  const tree=treeDef(member.tree);
  const rating=clamp(num(member.rating,5),1,10);
  let rate=0.02+rating*0.01;
  if(group){
   if(specMatchesGroup(spec,group))rate+=num(spec.dev,0);
   if(tree.positions.some(p=>group.positions.indexOf(p)>=0))rate+=num(tree.dev,0);
  }else if(role.category==='coordinators'){
   rate+=num(spec.dev,0)*0.75+num(tree.dev,0)*0.5;
  }
  if(treeSynergy(s,member))rate+=0.03;
  const coord=group?(group.side==='defense'?s.roles.dc:s.roles.oc):null;
  if(coord&&coord.id!==member.id){
   const cSpec=specialtyDef(coord.specialty);
   const cTree=treeDef(coord.tree);
   let mult=1+Math.max(0,num(coord.rating,5)-5)*0.025;
   if(group&&specMatchesGroup(cSpec,group))mult+=num(cSpec.dev,0)*0.5;
   if(group&&cTree.positions.some(p=>group.positions.indexOf(p)>=0))mult+=num(cTree.dev,0)*0.35;
   if(treeSynergy(s,coord))mult+=0.03;
   rate*=clamp(mult,0.75,1.45);
  }
  return clamp(rate,0,0.65);
 }
 function rcBudgetBonus(s,rc){
  if(!rc)return 0;
  const spec=specialtyDef(rc.specialty);const tree=treeDef(rc.tree);
  let b=0.03+clamp(num(rc.rating,5),1,10)*0.006+num(spec.recruit,0)+num(tree.recruit,0)*0.5;
  if(treeSynergy(s,rc)&&tree.positions.length)b+=0.01;
  return clamp(b,0,0.3);
 }
 function rcInterestBonus(s,rc){
  if(!rc)return 0;
  const spec=specialtyDef(rc.specialty);const tree=treeDef(rc.tree);
  let b=0.015+clamp(num(rc.rating,5),1,10)*0.003+num(spec.interest,0)+num(tree.recruit,0)*0.25;
  if(treeSynergy(s,rc))b+=0.005;
  return clamp(b,0,0.25);
 }
 function rcVisitBonus(s,rc){
  if(!rc)return 0;
  const spec=specialtyDef(rc.specialty);
  return num(rc.rating,5)>=9||(rc.specialty==='closer'&&num(rc.rating,5)>=8)?1:0;
 }
 function scoutTargetLevel(scout){
  if(!scout)return 0;
  const rating=num(scout.rating,5);
  return rating>=8||(scout.specialty==='combine-guru'&&rating>=6)?2:1;
 }
 function scoutPicks(scout){
  if(!scout)return 0;
  const spec=specialtyDef(scout.specialty);
  return Math.max(0,1+Math.floor(clamp(num(scout.rating,5),1,10)/3)+num(spec.scoutPick,0));
 }
 function activeScouts(s){return SCOUT_ROLES.map(id=>s.roles[id]).filter(x=>x&&num(x.contractYears,0)>0);}
 function effectsFor(s){
  const groups={};
  let devSum=0,devN=0;
  for(const g of POSITION_GROUPS){
   const coach=s.roles[g.id];
   const rate=coach&&num(coach.contractYears,0)>0?devRateForCoach(coach,s,g):0;
   groups[g.id]={id:g.id,label:g.label,rate};
   if(coach){devSum+=rate;devN++;}
  }
  const oc=s.roles.oc,dc=s.roles.dc,rc=s.roles.rc;
  const scouts=activeScouts(s);
  let picks=0,maxLevel=0;
  for(const sc of scouts){picks+=scoutPicks(sc);maxLevel=Math.max(maxLevel,scoutTargetLevel(sc));}
  return {
   groups,
   avgDev:devN?devSum/devN:0,
   ocDev:oc&&num(oc.contractYears,0)>0?clamp(devRateForCoach(oc,s,null),0,0.45):0,
   dcDev:dc&&num(dc.contractYears,0)>0?clamp(devRateForCoach(dc,s,null),0,0.45):0,
   recruitingBudget:rc&&num(rc.contractYears,0)>0?rcBudgetBonus(s,rc):0,
   interestGain:rc&&num(rc.contractYears,0)>0?rcInterestBonus(s,rc):0,
   visitBonus:rc&&num(rc.contractYears,0)>0?rcVisitBonus(s,rc):0,
   scoutPicks:picks,scoutLevel:maxLevel,
   sameTreeStaff:ROLE_ORDER.filter(id=>s.roles[id]&&treeSynergy(s,s.roles[id])).length
  };
 }
 function effects(){const m=master();const s=ensure(m);return s?effectsFor(s):null;}

 function cycleStaffXp(m,s,member,amount){
  if(!member||amount<=0)return 0;
  member.xp=Math.max(0,int(member.xp,0,0,1e7))+amount;
  let levels=0;
  for(let guard=0;guard<5;guard++){
   const need=xpToNext(member);
   if(member.xp<need)break;
   member.xp-=need;
   if(num(member.rating,5)<10){member.rating=num(member.rating,5)+1;}
   member.xpLevel=Math.min(99,int(member.xpLevel,1)+1);
   levels++;
   addLog(s,'coach-levelup','COACH DEVELOPED — '+member.name+' ('+roleDef(member.roleId)?.short+') reached '+member.rating+' rating',member);
  }
  if(levels){
   s.totals.coachLevels=num(s.totals.coachLevels,0)+levels;
   const role=roleDef(member.roleId);
   if(role&&role.nativePosition){
    const map=findNativeStaffMap(m,role.nativePosition,member.id);
    if(map!=null)writeNativeMapFromMember(m,s,member.roleId,member,map);
   }
  }
  return levels;
 }
 function applyWeeklyDevelopment(m,s){
  const roster=m&&m.gmlroster;let xpTotal=0,playerWeeks=0,coachLevels=0;
  const groups=effectsFor(s).groups;
  if(roster!=null){
   for(let i=0;i<listSize(roster);i++){
    const p=listAt(roster,i);if(p==null)continue;
    const pos=posCode(p);const group=groupForPos(pos);if(!group)continue;
    const coach=s.roles[group.id];
    if(!coach||num(coach.contractYears,0)<=0)continue;
    const rate=groups[group.id]?groups[group.id].rate:0;
    const rawGain=Math.max(1,Math.round(2+num(coach.rating,5)*0.22+rate*7));
    if(mapGet(p,'xp')==null)mapSet(p,'xp',0);
    if(mapGet(p,'xp_level')==null)mapSet(p,'xp_level',1);
    const before=Math.max(0,num(mapGet(p,'xp_gain'),0));
    const gain=root.RBUXPDevelopment&&typeof root.RBUXPDevelopment.scale==='function'?Number(root.RBUXPDevelopment.scale('weekly',rawGain,p,m))||0:rawGain;
    mapSet(p,'xp_gain',before+gain);
    xpTotal+=gain;playerWeeks++;
   }
  }
  for(const roleId of ROLE_ORDER){
   const member=s.roles[roleId];if(!member||num(member.contractYears,0)<=0)continue;
   const role=roleDef(roleId);
   const amount=Math.max(1,Math.round(1+num(member.rating,5)*0.18+(treeSynergy(s,member)?1:0)+(role.category==='coordinators'?0.5:0)));
   coachLevels+=cycleStaffXp(m,s,member,amount);
  }
  s.totals.devXp=num(s.totals.devXp,0)+xpTotal;
  s.totals.playerWeeks=num(s.totals.playerWeeks,0)+playerWeeks;
  return {xpTotal,playerWeeks,coachLevels};
 }
 function poolProspects(){
  try{
   const r=root.RBC27Recruiting;
   const pool=r&&typeof r.pool==='function'?r.pool():null;
   if(!pool||!Array.isArray(pool.prospects))return null;
   return pool;
  }catch(_){return null;}
 }
 function prospectRegion(p){
  if(!p)return 'INTERNATIONAL';
  return regionOf(p.st||p.state||p.hometownState||'');
 }
 function scoutOnce(s,opts){
  const o=opts||{};
  const pool=poolProspects();
  if(!pool)return {ok:false,reason:'NO RECRUITING POOL',scouted:0,prospects:[]};
  const scouts=activeScouts(s).filter(sc=>!o.memberId||sc.id===String(o.memberId));
  if(!scouts.length)return {ok:false,reason:'NO ACTIVE SCOUTS',scouted:0,prospects:[]};
  const revealed=[];let changed=0;
  for(const scout of scouts){
   const region=scout.region||'NATIONAL';const target=scoutTargetLevel(scout);const limit=scoutPicks(scout);
   const candidates=[];
   for(const p of pool.prospects){
    if(!p||typeof p!=='object')continue;
    const status=Number(p.status);
    if(Number.isFinite(status)&&status!==0)continue;
    if(region!=='NATIONAL'&&prospectRegion(p)!==region)continue;
    const current=clamp(int(p.scout,0,0,2),0,2);
    if(current>=target)continue;
    candidates.push({p,current,stars:Number(p.stars)||0,id:Number(p.id)||0});
   }
   candidates.sort((a,b)=>b.stars-a.stars||a.current-b.current||a.id-b.id);
   const chosen=candidates.slice(0,limit);
   for(const item of chosen){
    const before=item.current;
    item.p.scout=Math.max(before,target);
    changed++;revealed.push({id:item.p.id,name:String(item.p.name||('PROSPECT '+item.p.id)),pos:String(item.p.pos||''),stars:item.stars,from:before,to:target,region:region,scoutId:scout.id,scoutName:scout.name});
   }
  }
  if(changed){
   s.totals.scouted=num(s.totals.scouted,0)+changed;
   const names=revealed.slice(0,3).map(x=>x.name+(x.to>1?' (EXACT)':'')).join(', ');
   if(!o.quiet)addLog(s,'scouting','SCOUTING REPORT — '+changed+' prospect'+(changed===1?'':'s')+' evaluated: '+names+(changed>3?' +'+(changed-3)+' more':''),null);
   dirty=true;
  }
  return {ok:true,scouted:changed,prospects:revealed,message:changed?'SCOUTING REPORT UPDATED — '+changed+' PROSPECT'+(changed===1?'':'S')+' EVALUATED':'NO NEW PROSPECTS IN RANGE'};
 }
 function scoutNow(opts){
  const o=opts||{};
  const m=master();const s=ensure(m);if(!s)return {ok:false,reason:'NO ACTIVE DYNASTY'};
  const res=scoutOnce(s,{memberId:o.memberId,quiet:o.quiet});
  if(res.ok){flush();}
  return res;
 }

 function processWeek(m,opts){
  const o=opts||{};
  if(!m||!m.gmlco_mode)m=master();
  const s=ensure(m);if(!s)return {ok:false,reason:'NO ACTIVE DYNASTY'};
  const year=num(m.gmlyear,1),week=num(m.gmlweek,0);
  if(saved.year!==year)rolloverYear(m,saved,{quiet:o.quiet});
  const key=year+':'+week;
  if(!o.force&&saved.lastWeekKey===key)return {ok:true,skipped:true,week,year};
  const dev=applyWeeklyDevelopment(m,saved);
  let scout={ok:false,scouted:0,prospects:[]};
  try{scout=scoutOnce(saved,{quiet:true,weekly:true});}catch(e){warn(e);}
  saved.lastWeekKey=key;saved.week=week;dirty=true;
  if(!o.quiet){
   addLog(saved,'week','WEEK '+week+' — '+dev.xpTotal+' player XP to '+dev.playerWeeks+' players; '+dev.coachLevels+' coach level-up'+(dev.coachLevels===1?'':'s')+(scout.scouted?'; '+scout.scouted+' prospects scouted':''),null);
  }
  flush();
  return {ok:true,year,week,devXp:dev.xpTotal,playerWeeks:dev.playerWeeks,coachLevels:dev.coachLevels,scouted:scout.scouted,scoutProspects:scout.prospects||[]};
 }

 function actionError(reason,extra){return Object.assign({ok:false,reason:String(reason||'ACTION FAILED'),error:String(reason||'action-failed').toLowerCase().replace(/[^a-z0-9]+/g,'-')},extra||{});}
 function actionMessage(message,extra){return Object.assign({ok:true,message:String(message||'DONE'),reason:''},extra||{});}

 function hire(roleId,candidateId,years){
  const m=master();const s=ensure(m);if(!s)return actionError('NO ACTIVE DYNASTY');
  const role=roleDef(roleId);if(!role)return actionError('UNKNOWN ROLE');
  if(s.roles[roleId])return actionError('ROLE ALREADY FILLED');
  if(!Array.isArray(s.market))ensureMarket(s,roleId);
  ensureMarket(s,roleId);
  let candidate=null;
  if(candidateId!=null)candidate=s.market.find(c=>c&&c.roleId===roleId&&String(c.id)===String(candidateId))||null;
  else candidate=s.market.find(c=>c&&c.roleId===roleId)||null;
  if(!candidate)return actionError(candidateId!=null?'CANDIDATE NOT AVAILABLE':'NO CANDIDATE AVAILABLE');
  const contractYears=clamp(int(years,candidate.contractYears||3,1,5),1,5);
  const cost=creditCostFor(roleId,candidate.rating,'hire');
  const have=credits(m);
  if(have<cost)return actionError('NOT ENOUGH COACHING CREDITS',{need:cost,have,credits:have});
  const payrollAfter=payroll(s)+candidate.salary;
  const budget=baseBudget(m);
  if(payrollAfter+deadMoney(s)>budget)return actionError('OVER STAFF BUDGET',{need:payrollAfter+deadMoney(s)-budget,payroll:payrollAfter,budget});
  const prior=clone(saved),priorCredits=m.gmlcoach_credit;
  try{
   m.gmlcoach_credit=have-cost;
   const member=makeMember(m,s,roleId,'hire:'+roleId+':'+candidate.id,{
    fname:candidate.fname,lname:candidate.lname,age:candidate.age,rating:candidate.rating,potential:candidate.potential,
    specialty:candidate.specialty,tree:candidate.tree,trait:candidate.trait,salary:candidate.salary,contractYears,
    xp:0,xpLevel:1,experience:candidate.experience,seasons:0,hiredYear:s.year,mentorId:mentorIdFor(s,roleId),
    region:role.category==='scouts'?defaultScoutRegion(s,roleId,SCOUT_ROLES.indexOf(roleId)):null
   });
   s.roles[roleId]=member;
   s.market=s.market.filter(c=>c&&String(c.id)!==String(candidate.id));
   if(role.nativePosition){
    const map=createNativeMap(m,s,roleId,member);
    if(map==null)throw new Error('native coordinator map could not be created');
   }
   s.totals.hires=num(s.totals.hires,0)+1;
   addLog(s,'hire','HIRED — '+role.label+' '+member.name+' ('+member.rating+' rating, '+contractYears+' yrs, '+money(member.salary)+'/yr, '+cost+' CC)',member);
   addTreeLog(s,'hire',member,'',roleId,{text:'Hired as '+role.short+' under '+s.hc.name+' ('+treeDef(member.tree).name+').'});
   pruneMarket(s);dirty=true;flush();
   return actionMessage('HIRED '+member.name+' AS '+role.short,{member:clone(member),cost,credits:have-cost});
  }catch(e){
   saved=prior;m.gmlcoach_credit=priorCredits;warn(e);
   return actionError('HIRE FAILED');
  }
 }

 function fire(memberId,opts){
  const o=opts||{};
  const m=master();const s=ensure(m);if(!s)return actionError('NO ACTIVE DYNASTY');
  const member=findMember(s,memberId);if(!member)return actionError('STAFF MEMBER NOT FOUND');
  const roleId=roleOfMember(s,member.id);const role=roleDef(roleId);
  const buyout=o.noBuyout?0:buyoutFor(member);
  const prior=clone(saved);
  try{
   removeNativeCoordinator(m,roleId,member,false);
   s.roles[roleId]=null;
   s.deadMoney=deadMoney(s)+buyout;
   vacate(s,roleId,member,'fired',buyout);
   dirty=true;flush();
   return actionMessage('FIRED '+role.label+' '+member.name+(buyout?' — BUYOUT '+money(buyout):''),{memberId:member.id,buyout});
  }catch(e){
   saved=prior;warn(e);return actionError('FIRE FAILED');
  }
 }

 function extend(memberId,years,opts){
  const o=opts||{};
  const m=master();const s=ensure(m);if(!s)return actionError('NO ACTIVE DYNASTY');
  const member=findMember(s,memberId);if(!member)return actionError('STAFF MEMBER NOT FOUND');
  const addYears=clamp(int(years,2,1,5),1,5);
  if(num(member.contractYears,0)+addYears>8)return actionError('CONTRACT TOO LONG');
  const roleId=roleOfMember(s,member.id);const role=roleDef(roleId);
  const oldSalary=num(member.salary,0),newSalary=round5k(oldSalary*(1+extensionRaise(member,addYears)));
  const delta=newSalary-oldSalary;
  const budget=baseBudget(m);
  const payrollAfter=payroll(s)+delta;
  if(payrollAfter+deadMoney(s)>budget)return actionError('OVER STAFF BUDGET',{need:payrollAfter+deadMoney(s)-budget,payroll:payrollAfter,budget});
  const cost=o.cost!=null?Math.max(0,int(o.cost,0,0,100)):0;
  const have=credits(m);
  if(cost>have)return actionError('NOT ENOUGH COACHING CREDITS',{need:cost,have,credits:have});
  const prior=clone(saved),priorCredits=m.gmlcoach_credit;
  try{
   if(cost>0)m.gmlcoach_credit=have-cost;
   const oldYears=member.contractYears;
   member.contractYears=oldYears+addYears;
   member.salary=newSalary;
   const nativeMap=role.nativePosition?findNativeStaffMap(m,role.nativePosition,member.id):null;
   if(nativeMap!=null)writeNativeMapFromMember(m,s,roleId,member,nativeMap);
   s.totals.extensions=num(s.totals.extensions,0)+1;
   addLog(s,'extension','EXTENDED — '+role.label+' '+member.name+' +'+addYears+' yr'+(addYears===1?'':'s')+' ('+member.contractYears+' yrs, '+money(newSalary)+'/yr)',member);
   dirty=true;flush();
   return actionMessage('EXTENDED '+member.name+' BY '+addYears+' YEAR'+(addYears===1?'':'S')+' — '+money(newSalary)+'/YR',{member:clone(member),salary:newSalary,years:member.contractYears});
  }catch(e){
   saved=prior;m.gmlcoach_credit=priorCredits;warn(e);return actionError('EXTENSION FAILED');
  }
 }

 function promote(memberId,targetRole,opts){
  if(targetRole&&typeof targetRole==='object'){opts=targetRole;targetRole=null;}
  const o=opts||{};
  const m=master();const s=ensure(m);if(!s)return actionError('NO ACTIVE DYNASTY');
  const member=findMember(s,memberId);if(!member)return actionError('STAFF MEMBER NOT FOUND');
  const fromRoleId=roleOfMember(s,member.id);const fromRole=roleDef(fromRoleId);
  if(!canPromoteMember(member))return actionError('COACH IS NOT READY FOR PROMOTION');
  const targets=promotionTargets(fromRoleId);
  if(!targets.length)return actionError('NO PROMOTION PATH');
  let target=targetRole?String(targetRole):null;
  if(target&&targets.indexOf(target)<0)return actionError('INVALID PROMOTION PATH');
  if(!target){target=targets.find(id=>!s.roles[id])||null;if(!target)return actionError('NO VACANCY AT NEXT LEVEL');}
  if(s.roles[target])return actionError('ROLE ALREADY FILLED');
  const targetDef=roleDef(target);
  const targetGroup=groupForRole(target);
  let newTree=member.tree;
  if(targetDef.nativePosition||targetGroup){
   const neededSide=targetDef.side==='defense'||(targetGroup&&targetGroup.side==='defense')?'defense':'offense';
   const treeSide=treeDef(newTree).side;
   if(treeSide!==neededSide&&treeSide!=='balanced')newTree=chooseTree(target, rngFor(s.seed,'promote:'+member.id+':'+target), s.hc.tree);
  }
  const newSalary=round5k(Math.max(member.salary*1.18,salaryFor(target,member.rating,member.specialty)));
  const delta=newSalary-member.salary;
  const budget=baseBudget(m),payrollAfter=payroll(s)+delta;
  if(payrollAfter+deadMoney(s)>budget)return actionError('OVER STAFF BUDGET',{need:payrollAfter+deadMoney(s)-budget,payroll:payrollAfter,budget});
  const prior=clone(saved);
  try{
   removeNativeCoordinator(m,fromRoleId,member,true);
   s.roles[fromRoleId]=null;
   member.promotedFrom=fromRoleId;
   member.contractYears=Math.max(3,member.contractYears+2);
   member.salary=newSalary;member.tree=newTree;member.mentorId='hc';member.seasons=0;
   s.roles[target]=member;member.roleId=target;
   if(targetDef.nativePosition)createNativeMap(m,s,target,member);
   s.totals.promotions=num(s.totals.promotions,0)+1;
   ensureMarket(s,fromRoleId);
   addLog(s,'promotion','PROMOTED — '+fromRole.label+' '+member.name+' -> '+targetDef.label+' ('+money(newSalary)+'/yr)',member);
   addTreeLog(s,'promotion',member,fromRoleId,target,{text:fromRole.short+' '+member.name+' promoted to '+targetDef.short+' under '+s.hc.name+'.'});
   pruneMarket(s);dirty=true;flush();
   return actionMessage('PROMOTED '+member.name+' TO '+targetDef.short,{member:clone(member),fromRole:fromRoleId,toRole:target});
  }catch(e){
   saved=prior;warn(e);return actionError('PROMOTION FAILED');
  }
 }

 function retire(memberId,opts){
  if(opts&&typeof opts!=='object')opts={force:!!opts};
  const o=opts||{};
  const m=master();const s=ensure(m);if(!s)return actionError('NO ACTIVE DYNASTY');
  const member=findMember(s,memberId);if(!member)return actionError('STAFF MEMBER NOT FOUND');
  const roleId=roleOfMember(s,member.id);const role=roleDef(roleId);
  if(num(member.age,40)<60&&!o.force)return actionError('COACH IS UNDER 60 — FIRE TO OPEN THE ROLE');
  const prior=clone(saved);
  try{
   removeNativeCoordinator(m,roleId,member,true);
   s.roles[roleId]=null;
   vacate(s,roleId,member,'retired',0);
   addTreeLog(s,'retire',member,roleId,'',{text:role.short+' '+member.name+' retired after '+member.experience+' coaching years.'});
   dirty=true;flush();
   return actionMessage('RETIRED '+role.label+' '+member.name,{memberId:member.id});
  }catch(e){
   saved=prior;warn(e);return actionError('RETIREMENT FAILED');
  }
 }

 function setScoutRegion(memberId,region){
  const m=master();const s=ensure(m);if(!s)return actionError('NO ACTIVE DYNASTY');
  const member=findMember(s,memberId);if(!member)return actionError('STAFF MEMBER NOT FOUND');
  const roleId=roleOfMember(s,member.id);
  if(roleDef(roleId).category!=='scouts')return actionError('ONLY SCOUTS HAVE REGIONS');
  const reg=String(region||'').toUpperCase();
  if(SCOUT_REGIONS.indexOf(reg)<0)return actionError('INVALID SCOUT REGION');
  member.region=reg;dirty=true;
  addLog(s,'region','SCOUT REGION — '+member.name+' assigned to '+reg,null);
  flush();
  return actionMessage('SCOUT REGION SET TO '+reg,{member:clone(member),region:reg});
 }

 function formatAssign(member,s){
  if(!member)return null;
  const role=roleDef(member.roleId);const spec=specialtyDef(member.specialty);const tree=treeDef(member.tree);
  const group=groupForMember(member);
  const rate=group?devRateForCoach(member,s,group):devRateForCoach(member,s,null);
  const out=Object.assign({},member,{
   roleLabel:role.label,roleShort:role.short,category:role.category,side:role.side,
   salaryText:money(member.salary),salaryMillions:'$'+(num(member.salary,0)/1000000).toFixed(2)+'M',
   specialtyLabel:spec.name,specialtyDesc:spec.desc,
   treeName:tree.name,treeDesc:tree.desc,treeSynergy:treeSynergy(s,member),
   traitName:traitName(master(),member.trait),
   xpToNext:xpToNext(member),xpProgress:clamp(num(member.xp,0)/xpToNext(member),0,1),
   devRate:rate,devPct:Math.round(rate*100),
   canPromote:canPromoteMember(member),promotionTarget:promotionTarget(s,member),
   canRetire:num(member.age,40)>=60,
   scoutPicks:role.category==='scouts'?scoutPicks(member):0,
   scoutLevel:role.category==='scouts'?scoutTargetLevel(member):0
  });
  if(role.category==='coordinators'){
   out.coordDevPct=Math.round(clamp(devRateForCoach(member,s,null),0,0.45)*100);
  }else if(role.category==='recruiting'){
   out.budgetBonusPct=Math.round(rcBudgetBonus(s,member)*100);
   out.interestBonusPct=Math.round(rcInterestBonus(s,member)*100);
   out.visitBonus=rcVisitBonus(s,member);
  }
  return out;
 }
 function hcView(s){
  const tree=treeDef(s.hc.tree);
  return Object.assign({},s.hc,{roleId:'hc',roleLabel:'HEAD COACH',roleShort:'HC',category:'leadership',side:'all',
   salaryText:money(s.hc.salary),salaryMillions:'$'+(num(s.hc.salary,0)/1000000).toFixed(2)+'M',
   treeName:tree.name,treeDesc:tree.desc,traitName:traitName(master(),0),
   xpToNext:Math.max(20,20+num(s.hc.rating,5)*8),xpProgress:clamp(num(s.hc.xp,0)/Math.max(20,20+num(s.hc.rating,5)*8),0,1)});
 }
 function view(m){
  m=m||master();
  const s=ensure(m);
  if(!s)return {connected:false,status:status(),team:null,groups:[],market:[],vacancies:[],log:[],treeLog:[],coachingTree:[],effects:effectsFor(createState(m||{})||{roles:{},hc:{tree:'multiple'}}),credits:0,scoutingReady:false};
  const info=teamInfo(m);
  const eff=effectsFor(s);
  const groups=[];
  const membersIn=ids=>ids.map(id=>s.roles[id]?formatAssign(s.roles[id],s):{vacant:true,roleId:id,roleLabel:roleDef(id).label,roleShort:roleDef(id).short,category:roleDef(id).category});
  groups.push({id:'coordinators',title:'COORDINATORS',note:'The OC and DC are mirrored into the real native staff list (positions 102 and 101).',members:membersIn(COORDINATORS)});
  groups.push({id:'recruiting',title:'RECRUITING COORDINATOR',note:'Drives the real native recruiting budget and interest modifiers.',members:membersIn(['rc'])});
  groups.push({id:'position',title:'POSITION COACHES',note:'Each coach adds weekly development XP to native roster players in their position group.',members:membersIn(POSITION_ROLES)});
  groups.push({id:'scouts',title:'REGIONAL SCOUTS',note:'Scouts evaluate uncommitted prospects in the real native recruiting pool (p.scout).',members:membersIn(SCOUT_ROLES)});
  const market=Array.isArray(s.market)?s.market.filter(c=>c&&!s.roles[c.roleId]).map(c=>{
   const role=roleDef(c.roleId);const spec=specialtyDef(c.specialty);const tree=treeDef(c.tree);
   return Object.assign({},c,{roleLabel:role.label,roleShort:role.short,specialtyLabel:spec.name,specialtyDesc:spec.desc,treeName:tree.name,
    traitName:traitName(m,c.trait),salaryText:money(c.salary),salaryMillions:'$'+(num(c.salary,0)/1000000).toFixed(2)+'M',
    creditCost:creditCostFor(c.roleId,c.rating,'hire')});
  }):[];
  const vacancies=ROLE_ORDER.filter(id=>!s.roles[id]).map(id=>{
   const role=roleDef(id);return {roleId:id,roleLabel:role.label,roleShort:role.short,category:role.category,side:role.side,
    candidates:market.filter(c=>c.roleId===id)};
  });
  const coachingTree=ROLE_ORDER.filter(id=>s.roles[id]).map(id=>{
   const member=s.roles[id];const role=roleDef(id);
   const mentor=member.mentorId==='hc'?s.hc:findMember(s,member.mentorId);
   return {id:member.id,name:member.name,roleId:id,roleLabel:role.label,roleShort:role.short,tree:member.tree,treeName:treeDef(member.tree).name,
    mentorId:member.mentorId,mentorName:mentor?mentor.name:'HEAD COACH',sameTree:treeSynergy(s,member),promotedFrom:member.promotedFrom||''};
  });
  return {
   connected:true,status:status(),key:KEY,version:VERSION,
   team:{id:info.id,name:info.name,tla:info.tla,state:info.state,prestige:info.prestige},
   year:num(s.year,1),week:num(s.week,0),headCoach:hcView(s),
   budget:baseBudget(m),payroll:payroll(s),deadMoney:deadMoney(s),availableBudget:availableBudget(m,s),credits:credits(m),
   groups,market,vacancies,marketCandidates:market,
   effects:{groups:eff.groups,avgDevPct:Math.round(eff.avgDev*100),ocDevPct:Math.round(eff.ocDev*100),dcDevPct:Math.round(eff.dcDev*100),
    recruitingBudgetPct:Math.round(eff.recruitingBudget*100),interestGainPct:Math.round(eff.interestGain*100),visitBonus:eff.visitBonus,
    scoutPicks:eff.scoutPicks,scoutLevel:eff.scoutLevel,sameTreeStaff:eff.sameTreeStaff},
   coachingTree,treeLog:Array.isArray(s.treeLog)?s.treeLog.slice(0,12):[],log:Array.isArray(s.log)?s.log.slice(0,16):[],
   alumni:Array.isArray(s.alumni)?s.alumni.slice(0,12):[],totals:Object.assign({},s.totals),
   scoutingReady:!!poolProspects(),roles:clone(s.roles)
  };
 }

 // ---- Native hooks ---------------------------------------------------------
 function registerModifiers(){
  const api=root.RBC27;
  if(typeof api?.modifiers!=='function')return false;
  let ok=0;
  const add=(name,fn)=>{try{api.modifiers(name).add(OWNER,fn);ok++;}catch(e){connectErrors.push(String(e&&e.message||e));}};
  add('development.matchXp',function(target,ctx){
   try{
    const m=ctx&&ctx.master;if(!active(m)||!ctx.player)return;
    const pos=posCode(ctx.player);const group=groupForPos(pos);if(!group)return;
    const s=ensure(m,{flush:false,quiet:true});if(!s)return;
    const coach=s.roles[group.id];if(!coach||num(coach.contractYears,0)<=0)return;
    const rate=devRateForCoach(coach,s,group);if(rate<=0)return;
    const bonus=Math.round(Math.max(0,num(target,0))*Math.min(0.2,rate*0.9));
    return bonus>0?Math.max(0,num(target,0))+bonus:undefined;
   }catch(_){return undefined;}
  });
  add('recruiting.seasonBudget',function(base,ctx){
   try{
    const m=ctx&&ctx.master;if(!active(m))return;
    const s=ensure(m,{flush:false,quiet:true});if(!s)return;
    const rc=s.roles.rc;if(!rc||num(rc.contractYears,0)<=0)return;
    const bonus=rcBudgetBonus(s,rc);if(bonus<=0)return;
    return Math.round(num(base,0)*(1+bonus));
   }catch(_){return undefined;}
  });
  add('recruiting.userInterestGain',function(scale,ctx){
   try{
    const m=ctx&&ctx.master;if(!active(m))return;
    const s=ensure(m,{flush:false,quiet:true});if(!s)return;
    const rc=s.roles.rc;if(!rc||num(rc.contractYears,0)<=0)return;
    const bonus=rcInterestBonus(s,rc);if(bonus<=0)return;
    return num(scale,1)*(1+bonus);
   }catch(_){return undefined;}
  });
  add('recruiting.visitLimit',function(limit,ctx){
   try{
    const m=ctx&&ctx.master;if(!active(m))return;
    const s=ensure(m,{flush:false,quiet:true});if(!s)return;
    const rc=s.roles.rc;if(!rc||num(rc.contractYears,0)<=0)return;
    if(rcVisitBonus(s,rc)>0)return Math.max(0,num(limit,0))+1;
    return undefined;
   }catch(_){return undefined;}
  });
  return ok>0;
 }
 function registerWeek(){
  const week=root.RBC27?.week;
  if(!week||typeof week.listen!=='function')return false;
  try{
   if(week.__rbuCoachingStaff)return true;
   try{Object.defineProperty(week,'__rbuCoachingStaff',{value:true,configurable:true});}catch(_){week.__rbuCoachingStaff=true;}
   week.listen(OWNER,{after:function(wctx){
    try{
     const m=(wctx&&(wctx.master||wctx.m))||master();
     if(!active(m))return;
     processWeek(m,{quiet:true});
    }catch(e){warn(e);}
   }});
   return true;
  }catch(e){connectErrors.push(String(e&&e.message||e));return false;}
 }
 function install(){
  if(hooksInstalled)return status();
  let any=false;
  if(registerSaveField())any=true;
  if(registerModifiers())any=true;
  if(registerWeek())any=true;
  hooksInstalled=any;
  return status();
 }
 function status(){
  const m=master();
  return active(m)?'coaching-staff-native':(root.RBC27?'coaching-staff-ready':'coaching-staff-idle');
 }
 function diagnostics(){
  return {status:status(),active:active(master()),installed:hooksInstalled,key:KEY,version:VERSION,
   errors:connectErrors.slice(),hasSaveField:typeof root.RBC27?.saveFields?.add==='function',
   hasModifiers:typeof root.RBC27?.modifiers==='function',hasWeek:typeof root.RBC27?.week?.listen==='function',
   saved:!!saved,dirty};
 }

 // ---- UI -------------------------------------------------------------------
 let dialog=null,uiRefs=null,scrollTop=0,pendingConfirm=null;
 function el(tag,cls,textValue,parent,attrs){
  const d=root.document;if(!d)return null;
  const e=d.createElement(tag);if(cls)e.className=cls;
  if(textValue!=null)e.textContent=String(textValue);
  if(attrs)for(const k of Object.keys(attrs)){if(k==='style'){try{Object.assign(e.style,attrs[k]);}catch(_){}}else if(k==='onClick'){e.addEventListener('click',attrs[k]);}else e.setAttribute(k,attrs[k]);}
  if(parent)parent.appendChild(e);return e;
 }
 function uiButton(label,onClick,parent,title,disabled){
  const b=el('button','rbe-cs-btn',label,parent,{type:'button','aria-label':title||label});
  if(title)b.title=title;
  if(disabled){b.disabled=true;b.setAttribute('aria-disabled','true');}
  else b.addEventListener('click',onClick);
  return b;
 }
 function fmtPct(v){return (v>=0?'+':'')+Math.round(Number(v)||0)+'%';}
 function css(){
  const d=root.document;if(!d||!d.head)return;
  if(d.getElementById('rbe-coaching-staff-css'))return;
  const st=d.createElement('style');st.id='rbe-coaching-staff-css';
  st.textContent=`
#rbe-coaching-staff{position:fixed;inset:0;margin:auto;padding:0;border:3px solid #f1cb78;background:#0f1a2e;color:#ffffff;width:min(1000px,96vw);max-height:92vh;box-sizing:border-box;font:12px RBUBoot,monospace;line-height:1.35;z-index:80;overflow:hidden;box-shadow:0 0 0 2px #0a0f1c,6px 6px 0 rgba(0,0,0,.45)}
#rbe-coaching-staff::backdrop{background:rgba(4,8,16,.84)}
#rbe-coaching-staff *{box-sizing:border-box;font-family:RBUBoot,monospace}
#rbe-coaching-staff .cs-shell{display:flex;flex-direction:column;max-height:92vh;min-height:0}
#rbe-coaching-staff .cs-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:12px 14px;background:#16233b;border-bottom:3px solid #f1cb78;flex:0 0 auto}
#rbe-coaching-staff .cs-kicker{color:#f1cb78;font-size:10px;letter-spacing:1px}
#rbe-coaching-staff h1{margin:2px 0 0;font-size:19px;letter-spacing:1px}
#rbe-coaching-staff h2{margin:0 0 6px;font-size:13px;color:#f1cb78;letter-spacing:1px}
#rbe-coaching-staff h3{margin:0 0 4px;font-size:12px;color:#ffffff}
#rbe-coaching-staff p{margin:3px 0}
#rbe-coaching-staff .cs-body{overflow:auto;padding:12px 14px 16px;min-height:0;flex:1 1 auto}
#rbe-coaching-staff .cs-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-bottom:10px}
#rbe-coaching-staff .cs-kpi{border:2px solid #687c9b;background:#16233b;padding:8px;box-shadow:inset 2px 2px #253b5b,inset -2px -2px #0a0f1c}
#rbe-coaching-staff .cs-kpi small{display:block;color:#b8d8ff;font-size:9px;letter-spacing:1px}
#rbe-coaching-staff .cs-kpi strong{display:block;font-size:14px;margin-top:2px;color:#ffffff}
#rbe-coaching-staff .cs-kpi span{display:block;color:#cbd5e1;font-size:10px;margin-top:2px}
#rbe-coaching-staff .cs-status{border:2px solid #687c9b;background:#102842;padding:7px 9px;margin-bottom:10px;font-size:11px;white-space:pre-wrap}
#rbe-coaching-staff .cs-status.ok{border-color:#6ee7b7;color:#d1fae5}
#rbe-coaching-staff .cs-status.error{border-color:#fca5a5;color:#fee2e2}
#rbe-coaching-staff section{margin-top:14px;padding-top:10px;border-top:1px dashed #687c9b}
#rbe-coaching-staff .cs-note{color:#b8d8ff;font-size:10px;margin-bottom:8px}
#rbe-coaching-staff .cs-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
#rbe-coaching-staff .cs-grid.cs-three{grid-template-columns:repeat(3,minmax(0,1fr))}
#rbe-coaching-staff .cs-grid.cs-four{grid-template-columns:repeat(4,minmax(0,1fr))}
#rbe-coaching-staff .cs-card{border:2px solid #687c9b;background:#16233b;padding:8px;min-width:0;box-shadow:inset 2px 2px #253b5b,inset -2px -2px #0a0f1c}
#rbe-coaching-staff .cs-card.cs-vacant{border-style:dashed;background:#111c30;color:#b8d8ff}
#rbe-coaching-staff .cs-card.cs-hc{border-color:#f1cb78}
#rbe-coaching-staff .cs-role{display:flex;justify-content:space-between;gap:6px;color:#f1cb78;font-size:10px;letter-spacing:1px}
#rbe-coaching-staff .cs-name{font-size:13px;margin:2px 0;color:#ffffff;overflow-wrap:anywhere}
#rbe-coaching-staff .cs-meta{color:#cbd5e1;font-size:10px;margin:2px 0;overflow-wrap:anywhere}
#rbe-coaching-staff .cs-desc{color:#b8d8ff;font-size:10px;margin:3px 0}
#rbe-coaching-staff .cs-badge{display:inline-block;border:1px solid #687c9b;background:#1f2a44;color:#ffffff;padding:1px 4px;margin:1px 3px 1px 0;font-size:9px}
#rbe-coaching-staff .cs-badge.gold{border-color:#f1cb78;color:#f1cb78}
#rbe-coaching-staff .cs-badge.green{border-color:#6ee7b7;color:#d1fae5}
#rbe-coaching-staff .cs-badge.red{border-color:#fca5a5;color:#fee2e2}
#rbe-coaching-staff .cs-bar{height:7px;border:1px solid #0a0f1c;background:#0a1626;margin:4px 0 5px}
#rbe-coaching-staff .cs-bar i{display:block;height:100%;background:#6ee7b7}
#rbe-coaching-staff .cs-actions{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}
#rbe-coaching-staff .rbe-cs-btn{border:2px solid #ffffff;border-radius:0;background:#1f2a44;color:#ffffff;padding:4px 6px;font:10px RBUBoot,monospace;box-shadow:inset 2px 2px #7f8ea8,inset -2px -2px #0a0f1c,1px 1px 0 #555555;cursor:pointer;line-height:1.2}
#rbe-coaching-staff .rbe-cs-btn:hover,#rbe-coaching-staff .rbe-cs-btn:focus-visible{background:#2f3f66;color:#ffdc8a;outline:2px solid #ffffff;outline-offset:1px}
#rbe-coaching-staff .rbe-cs-btn:active{transform:translateY(1px);box-shadow:inset 2px 2px #0a0f1c,inset -2px -2px #7f8ea8}
#rbe-coaching-staff .rbe-cs-btn:disabled{opacity:.45;cursor:not-allowed}
#rbe-coaching-staff .cs-select{background:#0f1a2e;color:#ffffff;border:1px solid #687c9b;font:10px RBUBoot,monospace;padding:2px;max-width:100%}
#rbe-coaching-staff .cs-log{list-style:none;margin:0;padding:0;font-size:10px}
#rbe-coaching-staff .cs-log li{border-bottom:1px solid #253b5b;padding:4px 0;color:#e2e8f0}
#rbe-coaching-staff .cs-log li b{color:#f1cb78}
#rbe-coaching-staff .cs-tree{display:flex;flex-wrap:wrap;gap:5px}
#rbe-coaching-staff .cs-tree-item{border:1px solid #687c9b;background:#111c30;padding:3px 5px;font-size:9px;color:#e2e8f0}
#rbe-coaching-staff .cs-foot{padding:8px 14px;border-top:2px solid #687c9b;color:#b8d8ff;font-size:9px;background:#101a2d;flex:0 0 auto}
@media(max-width:760px){#rbe-coaching-staff .cs-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}#rbe-coaching-staff .cs-grid,#rbe-coaching-staff .cs-grid.cs-three,#rbe-coaching-staff .cs-grid.cs-four{grid-template-columns:1fr}}
@media(max-width:420px){#rbe-coaching-staff h1{font-size:15px;line-height:1.15}#rbe-coaching-staff .cs-body{padding:10px}}
`;
  d.head.appendChild(st);
 }
 function close(){
  if(!dialog)return false;
  const old=dialog;dialog=null;uiRefs=null;pendingConfirm=null;
  try{if(old.open)old.close();}catch(_){}
  try{old.remove();}catch(_){}
  return true;
 }
 function setMessage(result,fallback){
  if(!result){uiRefs={message:fallback||'ACTION FAILED',type:'error'};return;}
  if(result.ok){uiRefs={message:result.message||fallback||'DONE',type:'ok'};}
  else{const r=String(result.reason||fallback||'ACTION FAILED');uiRefs={message:r+(result.need!=null&&result.reason==='NOT ENOUGH COACHING CREDITS'?' — NEED '+result.need+' CC, HAVE '+result.have:'')+(result.reason==='OVER STAFF BUDGET'?' — NEED '+money(result.need):''),type:'error'};}
 }
 function runAction(fn){
  pendingConfirm=null;
  const body=root.document?.querySelector?.('#rbe-coaching-staff .cs-body');
  if(body)scrollTop=body.scrollTop||0;
  let result;
  try{result=fn();}catch(e){warn(e);result={ok:false,reason:'ACTION FAILED'};}
  setMessage(result);render();
 }
 function runConfirm(key,label,fn){
  if(pendingConfirm!==key){
   pendingConfirm=key;uiRefs={message:'CLICK '+label+' AGAIN TO CONFIRM',type:'error'};
   render();return;
  }
  pendingConfirm=null;runAction(fn);
 }
 function switchScoutRegion(memberId,value){
  runAction(()=>setScoutRegion(memberId,value));
 }
 function card(parent,member,s,kind){
  if(member&&member.vacant){
   const role=roleDef(member.roleId);
   const c=el('article','cs-card cs-vacant',null,parent);
   el('div','cs-role',role.label,c);
   el('div','cs-name','VACANT',c);
   el('div','cs-desc','Open a candidate from the hiring market below.',c);
   return c;
  }
  const c=el('article','cs-card'+(kind==='hc'?' cs-hc':''),null,parent);
  const roleLine=el('div','cs-role',null,c);
  el('span',null,(member.roleShort||member.roleLabel||'STAFF')+' / '+(member.roleId==='hc'?'PROGRAM TREE':member.roleLabel),roleLine);
  el('span',null,'#'+String(member.rating||0).padStart(2,'0')+' OVR',roleLine);
  el('div','cs-name',member.name,c);
  const meta=el('div','cs-meta',null,c);
  el('span',null,'AGE '+member.age+'  |  CONTRACT '+member.contractYears+' YR'+(member.contractYears===1?'':'S')+'  |  '+member.salaryMillions+'/YR',meta);
  if(kind==='hc'){
   el('div','cs-desc',member.treeName+' TREE — '+member.treeDesc,c);
   const badges=el('div',null,null,c);
   el('span','cs-badge gold','HEAD COACH',badges);
   el('span','cs-badge','RATING '+member.rating+'/10',badges);
   el('span','cs-badge','AGE '+member.age,badges);
   return c;
  }
  const badges=el('div',null,null,c);
  el('span','cs-badge gold',member.specialtyLabel,badges);
  el('span','cs-badge'+(member.treeSynergy?' green':''),member.treeName+(member.treeSynergy?' • TREE SYNERGY':''),badges);
  el('span','cs-badge',member.traitName,badges);
  const desc=el('div','cs-desc',member.specialtyDesc,c);
  if(member.category==='scouts'){
   const row=el('div','cs-meta','REGION',c);
   const sel=el('select','cs-select',null,row,{'aria-label':'Scout region for '+member.name});
   for(const reg of SCOUT_REGIONS){const o=el('option',null,reg,sel);o.value=reg;}
   try{sel.value=member.region||'MIDWEST';}catch(_){}
   sel.addEventListener('change',()=>switchScoutRegion(member.id,sel.value));
   el('div','cs-meta','WEEKLY PICKS '+member.scoutPicks+'  |  REPORT LEVEL '+member.scoutLevel+'/2',c);
  }else if(member.category==='recruiting'){
   el('div','cs-meta','RECRUITING BUDGET '+fmtPct(member.budgetBonusPct)+'  |  INTEREST '+fmtPct(member.interestBonusPct)+'  |  VISITS +'+member.visitBonus,c);
  }else if(member.category==='coordinators'){
   el('div','cs-meta','PROGRAM DEVELOPMENT '+fmtPct(member.coordDevPct)+'  |  SIDE '+(member.side||'').toUpperCase(),c);
  }else{
   el('div','cs-meta','POSITION DEVELOPMENT '+fmtPct(member.devPct),c);
  }
  if(member.mentorId){
   el('div','cs-meta','MENTOR: '+((s.roles&&Object.values(s.roles).find(x=>x&&x.id===member.mentorId)?.name)||(member.mentorId==='hc'?s.hc.name:'STAFF')),c);
  }
  el('div','cs-meta','COACH XP LV '+member.xpLevel+' — '+member.xp+' / '+member.xpToNext+' XP',c);
  const bar=el('div','cs-bar',null,c,{'aria-hidden':'true'});const fill=el('i',null,null,bar);try{fill.style.width=Math.round(member.xpProgress*100)+'%';}catch(_){}
  const actions=el('div','cs-actions',null,c);
  if(member.category==='scouts'){
   if(s.scoutingReady!==false)uiButton('SCOUT NOW',()=>runAction(()=>scoutNow({memberId:member.id})),actions,'Scout prospects in '+member.region);
   else{
    uiButton('SCOUT NOW',null,actions,'Recruiting pool not open yet',true);
    el('div','cs-meta','RECRUITING POOL NOT OPEN YET',c);
   }
   if(member.canPromote&&member.promotionTarget)uiButton('PROMOTE -> '+roleDef(member.promotionTarget).short,()=>runAction(()=>promote(member.id,member.promotionTarget)),actions,'Promote '+member.name+' to '+roleDef(member.promotionTarget).label);
  }
  uiButton('EXTEND +2 YRS',()=>runAction(()=>extend(member.id,2)),actions,'Extend '+member.name+' by two years',member.contractYears>=7);
  if(member.canPromote&&member.promotionTarget&&member.category!=='scouts')uiButton('PROMOTE -> '+roleDef(member.promotionTarget).short,()=>runAction(()=>promote(member.id,member.promotionTarget)),actions,'Promote '+member.name+' to '+roleDef(member.promotionTarget).label);
  if(member.category==='coordinators'){
   const target=promotionTarget(s,member);if(target)uiButton('PROMOTE -> '+roleDef(target).short,()=>runAction(()=>promote(member.id,target)),actions,'Promote '+member.name+' to '+roleDef(target).label,false);
  }
  const fireKey='fire:'+member.id;
  uiButton(pendingConfirm===fireKey?'CONFIRM FIRE':'FIRE',()=>runConfirm(fireKey,'FIRE',()=>fire(member.id)),actions,'Fire '+member.name);
  if(member.canRetire){
   const retireKey='retire:'+member.id;
   uiButton(pendingConfirm===retireKey?'CONFIRM RETIRE':'RETIRE',()=>runConfirm(retireKey,'RETIRE',()=>retire(member.id)),actions,'Retire '+member.name);
  }
  return c;
 }
 function render(){
  const d=root.document;if(!d||!dialog)return;
  const m=master();const v=view(m);
  const shell=d.querySelector('#rbe-coaching-staff .cs-shell');if(!shell)return;
  shell.replaceChildren();
  const head=el('header','cs-head',null,shell);
  const titleWrap=el('div',null,null,head);
  el('div','cs-kicker','FRONT OFFICE / COACHING STAFF',titleWrap);
  el('h1',null,v.connected?'COACHING STAFF — '+v.team.name:'COACHING STAFF',titleWrap);
  if(v.connected)el('div','cs-kicker','YEAR '+v.year+'  •  WEEK '+v.week+'  •  '+v.headCoach.name+' ('+v.headCoach.treeName+' TREE)',titleWrap);
  uiButton('CLOSE',close,head,'Close coaching staff');
  const body=el('div','cs-body',null,shell);
  if(uiRefs&&uiRefs.message){const st=el('div','cs-status '+(uiRefs.type==='ok'?'ok':'error'),uiRefs.message,body,{role:'status'});}
  if(!v.connected){
   el('div','cs-status error','Coaching staff is only available in an active native Coach Mode dynasty. Start or load a Coach Mode save, then open this screen again.',body);
   const foot=el('div','cs-foot',null,shell);el('span',null,'Native Coach Mode staff list, recruiting and player development are the source of truth.',foot);return;
  }
  const kpis=el('div','cs-kpis',null,body);
  function kpi(label,value,note){
   const k=el('div','cs-kpi',null,kpis);el('small',null,label,k);el('strong',null,value,k);el('span',null,note,k);
  }
  kpi('PROGRAM',v.team.name,v.headCoach.name+' • '+v.team.prestige+' PRESTIGE');
  kpi('STAFF PAYROLL','$'+(v.payroll/1000000).toFixed(2)+'M','BUDGET $'+(v.budget/1000000).toFixed(2)+'M • DEAD $'+(v.deadMoney/1000000).toFixed(2)+'M');
  kpi('COACHING CREDITS',String(v.credits)+' CC','HIRING COSTS DEDUCT REAL NATIVE CREDITS');
  kpi('TREE SYNERGY',String(v.effects.sameTreeStaff)+' COACHES ON '+v.headCoach.treeName,'SAME-TREE BONUS TO DEVELOPMENT & RECRUITING');
  const eff=el('div','cs-status','ON-FIELD EFFECTS — PLAYER DEV '+fmtPct(v.effects.avgDevPct)+' AVG  |  RECRUITING BUDGET '+fmtPct(v.effects.recruitingBudgetPct)+'  |  INTEREST '+fmtPct(v.effects.interestGainPct)+'  |  VISITS +'+v.effects.visitBonus+'  |  SCOUTS '+v.effects.scoutPicks+' PICKS / LV '+v.effects.scoutLevel+'\nNATIVE STATE — OC/DC staff maps 102/101, roster xp_gain, recruiting budget/interest modifiers, and pool p.scout are live.',body,{role:'status'});
  // Head coach and tree summary.
  let sec=el('section',null,null,body,{'aria-label':'Head coach and coaching tree'});
  el('h2',null,'HEAD COACH & COACHING TREE',sec);
  const hcGrid=el('div','cs-grid',null,sec);
  card(hcGrid,v.headCoach,{roles:v.roles,hc:v.headCoach},'hc');
  const treeCard=el('article','cs-card',null,hcGrid);
  el('div','cs-role','COACHING TREE / '+v.headCoach.treeName,treeCard);
  el('div','cs-desc',v.headCoach.treeDesc,treeCard);
  const treeWrap=el('div','cs-tree',null,treeCard);
  el('span','cs-tree-item gold','ROOT: '+v.headCoach.name,treeWrap);
  for(const t of v.coachingTree)el('span','cs-tree-item',t.roleShort+' '+t.name+' -> '+(t.mentorName||'HC')+(t.sameTree?' [SAME TREE]':''),treeWrap);
  if(!v.coachingTree.length)el('div','cs-meta','No assistants on staff.',treeCard);
  if(v.treeLog.length){
   el('div','cs-desc','RECENT TREE MOVES',treeCard);
   const treeLog=el('ul','cs-log',null,treeCard);
   for(const e of v.treeLog.slice(0,4))el('li',null,(e.year!=null?'Y'+e.year+' ':'')+e.text,treeLog);
  }
  // Group sections.
  for(const group of v.groups){
   sec=el('section',null,null,body,{'aria-label':group.title});
   el('h2',null,group.title,sec);
   el('div','cs-note',group.note,sec);
   const grid=el('div','cs-grid'+(group.id==='scouts'?' cs-three':''),null,sec);
   for(const mem of group.members)card(grid,mem,{roles:v.roles,hc:v.headCoach,scoutingReady:v.scoutingReady},null);
  }
  // Vacancies and market.
  sec=el('section',null,null,body,{'aria-label':'Vacancies and hiring market'});
  el('h2',null,'VACANCIES & HIRING MARKET',sec);
  if(!v.vacancies.length){
   el('div','cs-note','All 14 staff positions are filled. Fire or retire a coach to open a role and refresh the candidate market.',sec);
  }else{
   for(const vacancy of v.vacancies){
    el('h3',null,vacancy.roleLabel+' — VACANT',sec);
    if(!vacancy.candidates.length){el('div','cs-note','No candidates are listed for this role yet. Close and reopen the screen to refresh.',sec);continue;}
    const grid=el('div','cs-grid cs-three',null,sec);
    for(const c of vacancy.candidates){
     const cardEl=el('article','cs-card',null,grid);
     const rl=el('div','cs-role',null,cardEl);el('span',null,c.roleShort+' CANDIDATE',rl);el('span',null,'#'+c.rating+' OVR',rl);
     el('div','cs-name',c.name,cardEl);
     el('div','cs-meta','AGE '+c.age+'  |  '+c.salaryMillions+'/YR  |  3 YRS',cardEl);
     const b=el('div',null,null,cardEl);
     el('span','cs-badge gold',c.specialtyLabel,b);el('span','cs-badge',c.treeName+' TREE',b);el('span','cs-badge',c.traitName,b);
     el('div','cs-desc',c.specialtyDesc,cardEl);
     const canAfford=v.credits>=c.creditCost;
     el('div','cs-meta','HIRE COST: '+c.creditCost+' CC'+(canAfford?'':' — HAVE '+v.credits+' CC'),cardEl);
     const act=el('div','cs-actions',null,cardEl);
     if(canAfford)uiButton('HIRE — '+c.creditCost+' CC',()=>runAction(()=>hire(vacancy.roleId,c.id,3)),act,'Hire '+c.name+' as '+vacancy.roleLabel);
     else uiButton('NEED '+c.creditCost+' CC',null,act,'Not enough coaching credits to hire '+c.name,true);
    }
   }
  }
  // Log.
  sec=el('section',null,null,body,{'aria-label':'Recent staff log'});
  el('h2',null,'STAFF LOG',sec);
  if(!v.log.length)el('div','cs-note','No staff moves recorded yet.',sec);
  else{
   const logEl=el('ul','cs-log',null,sec);
   for(const entry of v.log.slice(0,10)){
    const li=el('li',null,null,logEl);
    el('b',null,'Y'+entry.year+' W'+entry.week+' — ',li);
    el('span',null,entry.text,li);
   }
  }
  const foot=el('div','cs-foot',null,shell);
  el('span',null,'SAVE: '+KEY+' (native save field) • OC/DC: native stafflist 102/101 • Development: native roster xp_gain & match XP • Recruiting: native budget, interest, visit limit and pool scout levels.',foot);
  try{body.scrollTop=scrollTop;}catch(_){}
 }
 function open(){
  const m=master();
  if(!active(m))return false;
  const d=root.document;if(!d||!d.body)return false;
  close();pendingConfirm=null;css();
  ensure(m);
  dialog=d.createElement('dialog');dialog.id='rbe-coaching-staff';
  dialog.setAttribute('aria-label','Coaching staff');
  const shell=el('div','cs-shell',null,dialog);
  d.body.appendChild(dialog);
  for(const evt of ['cancel','keydown','keyup','keypress','pointerdown','pointerup','mousedown','mouseup','touchstart','touchend'])dialog.addEventListener(evt,e=>{
   if(evt==='cancel'){e.preventDefault();close();return;}
   e.stopPropagation();
  });
  try{dialog.showModal();}catch(_){close();return false;}
  render();
  const closeBtn=dialog.querySelector('.cs-head button');try{closeBtn?.focus?.();}catch(_){}
  return true;
 }
 function canOpen(){return active(master());}
 function refresh(){if(dialog)render();}

 // ---- Public API -----------------------------------------------------------
 root.RBUCoachingStaff={
  KEY,VERSION,OWNER,ROLES,SPECIALTIES,TREES,POSITION_GROUPS,ROLE_ORDER,SCOUT_ROLES,REGION_ORDER,SCOUT_REGIONS,MAX_AGE,
  install,connect:install,active,status,diagnostics,canOpen,open,close,refresh,
  view,state:()=>saved?clone(saved):null,ensure,sync:(m)=>ensure(m),effects,payroll,budget:baseBudget,availableBudget,
  hire,fire,extend,promote,promotionTarget,retire,setScoutRegion,scoutNow,runWeek:processWeek,processWeek,
  salaryFor,creditCostFor,devRateForCoach,rcBudgetBonus,rcInterestBonus,scoutTargetLevel,scoutPicks,treeSynergy,
  _resetForTests(){saved=null;dirty=false;connectErrors=[];hooksInstalled=false;close();}
 };
 install();
})(typeof window!=='undefined'?window:this);
