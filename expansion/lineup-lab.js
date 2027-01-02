/* Lineup Lab: Madden-style, formation-based Coach Mode lineup and depth chart
 * for NFL, UFL, CFL, college and high school. Every assignment is persisted in
 * the real save/league state and read by the native gameplay and simulation
 * hooks (proLineup / collegeStrength / collegeUnitRating / pickGamePlayer).
 * Traditional roster list remains available as an alternate view. */
(function(root){
 'use strict';
 if(!root||root.RBC27LineupLab)return;
 const VERSION=1, KEY='rb_lineup_lab_v1', SAVE_ID='lineupLab', OWNER='expansion/lineup-lab', STORE_KEY='rbu-lineup-lab-v1', MAX_COLLEGE_LABS=8;
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,Number.isFinite(Number(v))?Number(v):lo));
 const round=(v,d)=>{const m=Math.pow(10,d==null?0:d);return Math.round((Number(v)||0)*m)/m;};
 const num=(v,d)=>{const n=Number(v);return Number.isFinite(n)?n:d;};
 const txt=(v,d)=>{const s=v==null?'':String(v).trim();return s||(d||'');};
 const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const hash32=str=>{let h=2166136261>>>0;str=String(str);for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}return h>>>0;};
 const slug=s=>String(s||'').toLowerCase().normalize?String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,'-'):String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,'-');
 const doc=()=>root.document||null;
 function log(){try{console.warn.apply(console,['[Lineup Lab]'].concat([].slice.call(arguments)));}catch(_){}}

 // ---- native map/list access ------------------------------------------------
 function nSize(h){try{return h==null||h===-4?0:Number(root.ds_list_size(h))||0;}catch(_){return 0;}}
 function nAt(h,i){try{return h==null||h===-4?undefined:root.ds_list_find_value(h,i);}catch(_){return undefined;}}
 function nGet(m,k){
  if(m==null||m===-4)return undefined;
  try{if(typeof root.ds_map_find_value==='function'){const v=root.ds_map_find_value(m,k);if(v!==undefined)return v;}}catch(_){}
  try{return typeof m==='object'?m[k]:undefined;}catch(_){return undefined;}
 }
 function nSet(m,k,v){
  if(m==null||m===-4)return false;
  try{if(typeof root.ds_map_set==='function'){root.ds_map_set(m,k,v);return true;}}catch(_){}
  try{if(typeof m==='object'){m[k]=v;return true;}}catch(_){}
  return false;
 }
 function nExists(m,k){try{if(typeof root.ds_map_exists==='function')return !!root.ds_map_exists(m,k);}catch(_){}return nGet(m,k)!==undefined;}
 function listItems(h){
  if(Array.isArray(h))return h.slice();
  const out=[];const n=nSize(h);for(let i=0;i<n;i++)out.push(nAt(h,i));
  return out;
 }
 function mapNum(m,k,d){return clamp(nGet(m,k),-1e9,1e9)===nGet(m,k)&&Number.isFinite(Number(nGet(m,k)))?Number(nGet(m,k)):(d==null?0:d);}
 function colour(v,fallback){
  if(typeof v==='string'){
   const s=v.trim();if(/^#[0-9a-f]{6}$/i.test(s))return s;if(/^\$[0-9a-f]{6}$/i.test(s))return '#'+s.slice(1);
   if(/^[0-9a-f]{6}$/i.test(s))return '#'+s;
  }
  if(typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=16777215){
   return '#'+[v&255,(v>>8)&255,(v>>16)&255].map(n=>n.toString(16).padStart(2,'0')).join('');
  }
  return fallback||'#1d4ed8';
 }
 function contrast(hex){
  const s=colour(hex,'#1d4ed8');const r=parseInt(s.slice(1,3),16),g=parseInt(s.slice(3,5),16),b=parseInt(s.slice(5,7),16);
  return (0.2126*r+0.7152*g+0.0722*b)>150?'#07111f':'#ffffff';
 }
 function room(){try{return root.room_get_name?.(root.g_pBuiltIn?.get_current_room?.())||'';}catch(_){return '';}}

 // ---- positions, traits, formations ----------------------------------------
 const POS_NUM={1:'QB',2:'RB',3:'TE',4:'WR',5:'OL',6:'DL',7:'LB',8:'DB',9:'DB',10:'K',11:'P'};
 const POS_LABEL={QB:'QB',RB:'RB',WR:'WR',TE:'TE',OL:'OL',DL:'DL',LB:'LB',OLB:'OLB',MLB:'MLB',DB:'CB',S:'S',K:'K',P:'P'};
 const PRO_POSITIONS=['QB','RB','WR','TE','OL','DL','OLB','MLB','DB','S','K','P'];
 const COLLEGE_POSITIONS=[['QB',1],['RB',2],['WR',4],['TE',3],['OL',5],['DL',6],['LB',7],['DB',8],['K',10],['P',11]];
 const TRAITS={
  normal:{id:'normal',label:'NORMAL',name:'Normal',mult:1,dot:'#c0c7d1',icon:'●',design:'Silver'},
  star:{id:'star',label:'STAR',name:'Star',mult:1.5,dot:'#ffd166',icon:'★',design:'Gold'},
  superstar:{id:'superstar',label:'SUPERSTAR',name:'Superstar',mult:2,dot:'#b07cff',icon:'◆',design:'Purple'},
  xfactor:{id:'xfactor',label:'X-FACTOR',name:'X-Factor',mult:3,dot:'#ff6a4d',icon:'XF',design:'Red/Gold'}
 };
 const DEV_TO_TIER={normal:'normal',impact:'star',star:'star',superstar:'superstar',generational:'xfactor'};
 const TIER_MULT={normal:1,star:1.5,superstar:2,xfactor:3};

 const FORMATIONS={
  off_11:{id:'off_11',side:'offense',label:'11 PERSONNEL',short:'11 PERS',desc:'1 RB · 1 TE · 3 WR — base offense',
   slots:[
    {id:'QB',label:'QB',slotPos:'QB',x:50,y:23},{id:'RB',label:'RB',slotPos:'RB',x:50,y:84},
    {id:'WR1',label:'WR1',slotPos:'WR',x:10,y:11},{id:'WR2',label:'WR2',slotPos:'WR',x:90,y:11},
    {id:'WR3',label:'SLOT WR',slotPos:'WR',x:22,y:43},{id:'TE',label:'TE',slotPos:'TE',x:79,y:43},
    {id:'LT',label:'LT',slotPos:'OL',x:30,y:61},{id:'LG',label:'LG',slotPos:'OL',x:40,y:61},
    {id:'C',label:'C',slotPos:'OL',x:50,y:61},{id:'RG',label:'RG',slotPos:'OL',x:60,y:61},{id:'RT',label:'RT',slotPos:'OL',x:70,y:61}
   ]},
  off_12:{id:'off_12',side:'offense',label:'12 PERSONNEL',short:'12 PERS',desc:'1 RB · 2 TE · 2 WR — heavy run/pass',
   slots:[
    {id:'QB',label:'QB',slotPos:'QB',x:50,y:21},{id:'RB',label:'RB',slotPos:'RB',x:50,y:84},
    {id:'WR1',label:'WR1',slotPos:'WR',x:9,y:12},{id:'WR2',label:'WR2',slotPos:'WR',x:91,y:12},
    {id:'TE1',label:'TE1',slotPos:'TE',x:74,y:40},{id:'TE2',label:'TE2',slotPos:'TE',x:87,y:58},
    {id:'LT',label:'LT',slotPos:'OL',x:29,y:62},{id:'LG',label:'LG',slotPos:'OL',x:39,y:62},
    {id:'C',label:'C',slotPos:'OL',x:49,y:62},{id:'RG',label:'RG',slotPos:'OL',x:59,y:62},{id:'RT',label:'RT',slotPos:'OL',x:69,y:62}
   ]},
  off_21:{id:'off_21',side:'offense',label:'21 PERSONNEL',short:'21 PERS',desc:'2 RB · 1 TE · 2 WR — downhill',
   slots:[
    {id:'QB',label:'QB',slotPos:'QB',x:50,y:21},{id:'RB1',label:'RB',slotPos:'RB',x:37,y:84},
    {id:'RB2',label:'FB',slotPos:'RB',x:64,y:84},{id:'WR1',label:'WR1',slotPos:'WR',x:9,y:16},
    {id:'WR2',label:'WR2',slotPos:'WR',x:91,y:16},{id:'TE',label:'TE',slotPos:'TE',x:79,y:46},
    {id:'LT',label:'LT',slotPos:'OL',x:29,y:61},{id:'LG',label:'LG',slotPos:'OL',x:39,y:61},
    {id:'C',label:'C',slotPos:'OL',x:49,y:61},{id:'RG',label:'RG',slotPos:'OL',x:59,y:61},{id:'RT',label:'RT',slotPos:'OL',x:69,y:61}
   ]},
  off_empty:{id:'off_empty',side:'offense',label:'EMPTY 10',short:'EMPTY',desc:'5 receivers spread — pass first',
   slots:[
    {id:'QB',label:'QB',slotPos:'QB',x:50,y:14},{id:'WR1',label:'WR1',slotPos:'WR',x:8,y:22},
    {id:'WR2',label:'WR2',slotPos:'WR',x:92,y:22},{id:'SLOT1',label:'SLOT',slotPos:'FLEX',x:25,y:45},
    {id:'SLOT2',label:'SLOT',slotPos:'FLEX',x:75,y:45},{id:'WR3',label:'WR3',slotPos:'WR',x:50,y:54},
    {id:'LT',label:'LT',slotPos:'OL',x:27,y:73},{id:'LG',label:'LG',slotPos:'OL',x:38,y:73},
    {id:'C',label:'C',slotPos:'OL',x:49,y:73},{id:'RG',label:'RG',slotPos:'OL',x:60,y:73},{id:'RT',label:'RT',slotPos:'OL',x:71,y:73}
   ]},
  off_third:{id:'off_third',side:'offense',label:'3RD DOWN',short:'3RD DOWN',desc:'Third-down back and slot receiver package',
   slots:[
    {id:'QB',label:'QB',slotPos:'QB',x:50,y:23},{id:'RB',label:'3RD DOWN RB',slotPos:'RB',x:50,y:84},
    {id:'WR1',label:'WR1',slotPos:'WR',x:10,y:11},{id:'WR2',label:'WR2',slotPos:'WR',x:90,y:11},
    {id:'WR3',label:'SLOT WR',slotPos:'WR',x:22,y:43},{id:'TE',label:'TE',slotPos:'TE',x:79,y:43},
    {id:'LT',label:'LT',slotPos:'OL',x:30,y:61},{id:'LG',label:'LG',slotPos:'OL',x:40,y:61},
    {id:'C',label:'C',slotPos:'OL',x:50,y:61},{id:'RG',label:'RG',slotPos:'OL',x:60,y:61},{id:'RT',label:'RT',slotPos:'OL',x:70,y:61}
   ]},
  off_power:{id:'off_power',side:'offense',label:'POWER / GOAL LINE',short:'POWER',desc:'Power back, fullback and two tight ends',
   slots:[
    {id:'QB',label:'QB',slotPos:'QB',x:50,y:17},{id:'RB1',label:'POWER RB',slotPos:'RB',x:35,y:84},
    {id:'RB2',label:'FB',slotPos:'RB',x:66,y:84},{id:'WR1',label:'WR',slotPos:'WR',x:9,y:30},
    {id:'TE1',label:'TE1',slotPos:'TE',x:74,y:42},{id:'TE2',label:'TE2',slotPos:'TE',x:88,y:56},
    {id:'LT',label:'LT',slotPos:'OL',x:29,y:62},{id:'LG',label:'LG',slotPos:'OL',x:39,y:62},
    {id:'C',label:'C',slotPos:'OL',x:49,y:62},{id:'RG',label:'RG',slotPos:'OL',x:59,y:62},{id:'RT',label:'RT',slotPos:'OL',x:69,y:62}
   ]},
  def_base:{id:'def_base',side:'defense',label:'4-3 BASE',short:'4-3',desc:'4 DL · 3 LB · 2 CB · 2 S',
   slots:[
    {id:'CB1',label:'CB1',slotPos:'DB',x:8,y:12},{id:'CB2',label:'CB2',slotPos:'DB',x:92,y:12},
    {id:'LDE',label:'LDE',slotPos:'DL',x:13,y:38},{id:'DT1',label:'DT1',slotPos:'DL',x:32,y:50},
    {id:'DT2',label:'DT2',slotPos:'DL',x:68,y:50},{id:'RDE',label:'RDE',slotPos:'DL',x:87,y:38},
    {id:'WLB',label:'WLB',slotPos:'LB',x:21,y:69},{id:'MLB',label:'MLB',slotPos:'LB',x:50,y:65},{id:'SLB',label:'SLB',slotPos:'LB',x:79,y:69},
    {id:'FS',label:'FS',slotPos:'S',x:33,y:89},{id:'SS',label:'SS',slotPos:'S',x:67,y:89}
   ]},
  def_nickel:{id:'def_nickel',side:'defense',label:'NICKEL 4-2-5',short:'NICKEL',desc:'Slot corner and sub linebacker package',
   slots:[
    {id:'CB1',label:'CB1',slotPos:'DB',x:8,y:12},{id:'CB2',label:'CB2',slotPos:'DB',x:92,y:12},
    {id:'CB3',label:'SLOT CB',slotPos:'DB',x:79,y:45},
    {id:'LDE',label:'RUSH DE',slotPos:'DL',x:12,y:40},{id:'DT1',label:'RUSH DT',slotPos:'DL',x:33,y:50},
    {id:'DT2',label:'DT2',slotPos:'DL',x:67,y:50},{id:'RDE',label:'RDE',slotPos:'DL',x:88,y:40},
    {id:'WLB',label:'SUB LB',slotPos:'LB',x:33,y:70},{id:'MLB',label:'MLB',slotPos:'LB',x:57,y:70},
    {id:'FS',label:'FS',slotPos:'S',x:33,y:89},{id:'SS',label:'SS',slotPos:'S',x:67,y:89}
   ]},
  def_dime:{id:'def_dime',side:'defense',label:'DIME 4-1-6',short:'DIME',desc:'Six defensive backs — passing downs',
   slots:[
    {id:'CB1',label:'CB1',slotPos:'DB',x:8,y:12},{id:'CB2',label:'CB2',slotPos:'DB',x:92,y:12},
    {id:'CB3',label:'SLOT CB',slotPos:'DB',x:25,y:44},{id:'CB4',label:'CB4',slotPos:'DB',x:75,y:44},
    {id:'LDE',label:'RUSH DE',slotPos:'DL',x:12,y:62},{id:'DT1',label:'RUSH DT',slotPos:'DL',x:34,y:64},
    {id:'DT2',label:'DT2',slotPos:'DL',x:66,y:64},{id:'RDE',label:'RDE',slotPos:'DL',x:88,y:62},
    {id:'LB',label:'SUB LB',slotPos:'LB',x:50,y:72},
    {id:'FS',label:'FS',slotPos:'S',x:35,y:89},{id:'SS',label:'SS',slotPos:'S',x:65,y:89}
   ]},
  def_34:{id:'def_34',side:'defense',label:'3-4 BASE',short:'3-4',desc:'3 DL · 4 LB · 2 CB · 2 S',
   slots:[
    {id:'CB1',label:'CB1',slotPos:'DB',x:8,y:12},{id:'CB2',label:'CB2',slotPos:'DB',x:92,y:12},
    {id:'LDE',label:'LDE',slotPos:'DL',x:18,y:41},{id:'NT',label:'NT',slotPos:'DL',x:50,y:49},{id:'RDE',label:'RDE',slotPos:'DL',x:82,y:41},
    {id:'WLB',label:'WLB',slotPos:'LB',x:13,y:67},{id:'ILB1',label:'ILB',slotPos:'LB',x:37,y:67},
    {id:'ILB2',label:'ILB',slotPos:'LB',x:63,y:67},{id:'SLB',label:'SLB',slotPos:'LB',x:87,y:67},
    {id:'FS',label:'FS',slotPos:'S',x:33,y:89},{id:'SS',label:'SS',slotPos:'S',x:67,y:89}
   ]},
  def_goal:{id:'def_goal',side:'defense',label:'GOAL LINE 5-3',short:'GOAL LINE',desc:'Five down linemen and three linebackers',
   slots:[
    {id:'CB1',label:'CB1',slotPos:'DB',x:8,y:16},{id:'CB2',label:'CB2',slotPos:'DB',x:92,y:16},
    {id:'LDE',label:'LDE',slotPos:'DL',x:8,y:49},{id:'DT1',label:'DT1',slotPos:'DL',x:28,y:51},
    {id:'NT',label:'NT',slotPos:'DL',x:50,y:53},{id:'DT2',label:'DT2',slotPos:'DL',x:72,y:51},{id:'RDE',label:'RDE',slotPos:'DL',x:92,y:49},
    {id:'WLB',label:'WLB',slotPos:'LB',x:24,y:70},{id:'MLB',label:'MLB',slotPos:'LB',x:50,y:70},{id:'SLB',label:'SLB',slotPos:'LB',x:76,y:70},
    {id:'SS',label:'SS',slotPos:'S',x:50,y:89}
   ]},
  st:{id:'st',side:'special',label:'SPECIAL TEAMS',short:'SPECIAL TEAMS',desc:'Kicking, returns and long snapping',
   slots:[
    {id:'K',label:'K',slotPos:'K',x:18,y:20},{id:'P',label:'P',slotPos:'P',x:82,y:20},
    {id:'LS',label:'LONG SNAPPER',slotPos:'LS',x:50,y:43},{id:'GUNNER',label:'GUNNER',slotPos:'GUNNER',x:20,y:72},
    {id:'KR',label:'KICK RETURNER',slotPos:'RET',x:46,y:80},{id:'PR',label:'PUNT RETURNER',slotPos:'RET',x:80,y:72}
   ]}
 };
 const SIDE_FORMS={offense:['off_11','off_12','off_21','off_empty','off_third','off_power'],defense:['def_base','def_nickel','def_dime','def_34','def_goal'],special:['st']};
 const SPECIALIST_DEFS=[
  {key:'slotWR',label:'SLOT RECEIVER',short:'SLOT WR',side:'offense',desc:'Starts in the slot for 11 Personnel, Empty and 3rd Down.'},
  {key:'thirdDownRB',label:'THIRD-DOWN BACK',short:'3RD DOWN RB',side:'offense',desc:'Pass-catching back in the 3RD DOWN package.'},
  {key:'powerRB',label:'POWER BACK',short:'POWER RB',side:'offense',desc:'Short-yardage and goal-line back in POWER / GOAL LINE.'},
  {key:'kickReturner',label:'KICK RETURNER',short:'KICK RET',side:'special',desc:'Primary returner. Sets the native returner flag in College and High School gameplay.'},
  {key:'puntReturner',label:'PUNT RETURNER',short:'PUNT RET',side:'special',desc:'Punt return unit. The native engine uses one returner slot for returns.'},
  {key:'longSnapper',label:'LONG SNAPPER',short:'LONG SNAP',side:'special',desc:'Long-snap unit and special-teams rating. The native engine has no separate long-snapper entity.'},
  {key:'rushDE',label:'RUSH DEFENSIVE END',short:'RUSH DE',side:'defense',desc:'Edge rusher in NICKEL and DIME packages.'},
  {key:'rushDT',label:'RUSH DEFENSIVE TACKLE',short:'RUSH DT',side:'defense',desc:'Interior rusher in NICKEL and DIME packages.'},
  {key:'slotCB',label:'SLOT CORNERBACK',short:'SLOT CB',side:'defense',desc:'Nickel and dime slot corner.'},
  {key:'subLB',label:'SUB LINEBACKER',short:'SUB LB',side:'defense',desc:'Coverage linebacker in NICKEL and DIME packages.'}
 ];
 const SPEC_BY_KEY={};SPECIALIST_DEFS.forEach(s=>SPEC_BY_KEY[s.key]=s);
 const SPECIALIST_SLOTS={
  slotWR:{off_11:'WR3',off_empty:'SLOT1',off_third:'WR3'},thirdDownRB:{off_third:'RB'},powerRB:{off_power:'RB1'},
  kickReturner:{st:'KR'},puntReturner:{st:'PR'},longSnapper:{st:'LS'},
  rushDE:{def_nickel:'RDE',def_dime:'RDE'},rushDT:{def_nickel:'DT1',def_dime:'DT1'},
  slotCB:{def_nickel:'CB3',def_dime:'CB3'},subLB:{def_nickel:'WLB',def_dime:'LB'}
 };
 const SLOT_SPECIALIST={};
 Object.keys(SPECIALIST_SLOTS).forEach(k=>{for(const [fid,sid] of Object.entries(SPECIALIST_SLOTS[k])){if(!SLOT_SPECIALIST[fid])SLOT_SPECIALIST[fid]={};SLOT_SPECIALIST[fid][sid]=k;}});

 // ---- position helpers ------------------------------------------------------
 function coachSide(){
  try{const c=root.RBC27CoachMode;return c?.side?.()||c?.saved?.()?.side||null;}catch(_){return null;}
 }
 function posSide(pos){
  if(pos==='K'||pos==='P')return 'special';
  if(['QB','RB','WR','TE','OL'].includes(pos))return 'offense';
  if(['DL','OLB','MLB','DB','S','LB'].includes(pos))return 'defense';
  return null;
 }
 function collegeGroup(pos){
  if(typeof pos==='number'||/^\d+$/.test(String(pos))){return POS_NUM[clamp(Number(pos),1,11)]||'ATH';}
  const s=String(pos||'').toUpperCase();
  if(s==='CB'||s==='S'||s==='FS'||s==='SS')return 'DB';
  if(s==='OLB'||s==='MLB'||s==='EDGE')return 'LB';
  return s;
 }
 function collegeNum(pos){
  if(typeof pos==='number'||/^\d+$/.test(String(pos)))return clamp(Number(pos),1,11);
  const g=collegeGroup(pos);
  return {QB:1,RB:2,TE:3,WR:4,OL:5,DL:6,LB:7,DB:8,K:10,P:11}[g]||1;
 }
 function positionPenalty(kind,from,to){
  if(!from||!to)return 0;
  if(kind==='pro'){
   const a=String(from).toUpperCase(),b=String(to).toUpperCase();if(a===b)return 0;
   const ex={'WR|TE':3,'TE|WR':3,'RB|WR':5,'WR|RB':5,'RB|TE':4,'TE|RB':4,'DL|OLB':3,'OLB|DL':3,'OLB|MLB':2,'MLB|OLB':2,'DB|S':1,'S|DB':1,'K|P':2,'P|K':2};
   if(ex[a+'|'+b]!=null)return ex[a+'|'+b];
   if((a==='DB'||a==='S')&&(b==='DB'||b==='S'))return 1;
   if((a==='OLB'||a==='MLB')&&(b==='OLB'||b==='MLB'))return 2;
   if((a==='K'||a==='P')||(b==='K'||b==='P'))return 16;
   if(posSide(a)&&posSide(a)===posSide(b)){if(a==='OL'||b==='OL')return 10;if(a==='QB'||b==='QB')return 9;return 7;}
   return 15;
  }
  const a=collegeGroup(from),b=collegeGroup(to);if(a===b)return 0;
  const ex={'WR|TE':3,'TE|WR':3,'RB|WR':5,'WR|RB':5,'RB|TE':4,'TE|RB':4,'DL|LB':3,'LB|DL':3,'LB|DB':3,'DB|LB':3,'DL|DB':8,'DB|DL':8,'DB|WR':12,'WR|DB':12,'RB|DB':15,'DB|RB':15,'OL|DL':14,'DL|OL':14,'OL|LB':14,'LB|OL':14,'OL|DB':15,'DB|OL':15};
  if(ex[a+'|'+b]!=null)return ex[a+'|'+b];
  if((a==='K'||a==='P')||(b==='K'||b==='P'))return 16;
  if(posSide(a)&&posSide(a)===posSide(b)){if(a==='OL'||b==='OL')return 10;if(a==='QB'||b==='QB')return 9;return 7;}
  return 15;
 }
 function displayPos(kind,pos){
  if(kind==='college')return collegeGroup(pos);
  return POS_LABEL[pos]||pos||'ATH';
 }
 function slotColNum(slot){
  const map={QB:1,RB:2,WR:4,TE:3,OL:5,DL:6,LB:7,DB:8,S:8,K:10,P:11};
  if(slot.slotPos==='FLEX')return null;
  if(slot.slotPos==='LS'||slot.slotPos==='RET'||slot.slotPos==='GUNNER')return null;
  return map[slot.slotPos]??null;
 }
 function slotAllowedPro(slot){
  const id=slot.id,sp=slot.slotPos;
  if(sp==='DL')return /^(LDE|RDE)$/.test(id)?['DL','OLB']:['DL'];
  if(sp==='LB')return ['OLB','MLB'];
  if(sp==='DB')return ['DB'];
  if(sp==='S')return ['S'];
  if(sp==='FLEX')return ['WR','TE'];
  if(sp==='LS')return ['OL','TE'];
  if(sp==='RET'||sp==='GUNNER')return PRO_POSITIONS.filter(p=>!['OL','DL','K','P'].includes(p));
  return sp?[sp]:[];
 }
 function slotTargetPos(ctx,slot){
  if(ctx.kind==='pro'){
   const sp=slot.slotPos,id=slot.id;
   if(sp==='DL')return 'DL';if(sp==='LB')return (id==='MLB'||id==='ILB1'||id==='ILB2'||id==='LB')?'MLB':'OLB';
   if(sp==='DB')return 'DB';if(sp==='S')return 'S';if(sp==='FLEX')return 'WR';if(sp==='LS')return 'TE';
   if(sp==='RET'||sp==='GUNNER')return null;return sp||null;
  }
  if(slot.slotPos==='FLEX')return 4;
  if(slot.slotPos==='LS')return 3;
  if(slot.slotPos==='RET'||slot.slotPos==='GUNNER')return null;
  return slotColNum(slot);
 }
 function slotAccepts(ctx,slot,player){
  if(!player)return false;
  if(slot.slotPos==='RET'||slot.slotPos==='GUNNER'||slot.slotPos==='LS'){
   if(slot.slotPos==='LS'&&ctx.kind==='pro')return player.pos==='OL'||player.pos==='TE'||slot._fallback===true;
   if(ctx.kind==='college'&&slot.slotPos==='LS')return player.posNum===5||player.posNum===3;
   if(ctx.kind==='pro'&&(slot.slotPos==='RET'||slot.slotPos==='GUNNER'))return PRO_POSITIONS.includes(player.pos)&&!['OL','DL','K','P'].includes(player.pos);
   return ctx.kind==='college'; // LS handled above, RET/GUNNER may use any active map
  }
  if(ctx.kind==='college'){
   if(slot.slotPos==='FLEX')return player.posNum===4||player.posNum===3;
   return player.posNum===slotColNum(slot);
  }
  return slotAllowedPro(slot).includes(player.pos);
 }
 function slotFit(ctx,slot,p){
  if(!slotAccepts(ctx,slot,p))return -1;
  if(ctx.kind==='pro'){
   const A=slotAllowedPro(slot);const i=A.indexOf(p.pos);let f=i<0?0.6:(i===0?2:1.6);
   if(slot.slotPos==='RET'||slot.slotPos==='GUNNER'){f=1;const s=num((p.attrs||{}).speed,p.ovr/10);f+=s*0.12;if(['WR','RB','DB','S'].includes(p.pos))f+=0.35;}
   if(slot.slotPos==='LB'&&slot.id==='MLB'&&p.pos==='MLB')f=2.1;
   if(slot.slotPos==='LB'&&slot.id==='WLB'&&p.pos==='OLB')f=2.1;
   return f;
  }
  if(slot.slotPos==='FLEX'){if(p.posNum===4)return 2;if(p.posNum===3)return 1.8;return -1;}
  if(slot.slotPos==='LS'){if(p.posNum===5)return 2;if(p.posNum===3)return 1.8;return 0.4;}
  if(slot.slotPos==='RET'||slot.slotPos==='GUNNER'){
   let f=1+num((p.attrs||{}).speed,p.ovr/10)*0.12;if([2,4,8].includes(p.posNum))f+=0.35;return f;
  }
  return 2;
 }

 // ---- contexts --------------------------------------------------------------
 function proContext(league,L,state,club){return {kind:'pro',league,state,club:Number(club),L,C:root.RBC27FranchiseCore||null,logoTries:0};}
 function findCollegeTeam(m){
  const uid=Number(nGet(m,'gmlmyteam_id')??m.gmlmyteam_id);
  const list=listItems(m.gmlteamlist);
  let hit=null;
  if(Number.isFinite(uid))hit=list.find(t=>Number(nGet(t,'uid'))===uid);
  if(!hit){const t=nGet(m,'gmlmyteam');if(t&&t!==-4&&typeof t==='object'&&nExists(t,'uid'))hit=t;}
  return {team:hit||null,uid:Number.isFinite(uid)?uid:(hit?Number(nGet(hit,'uid'))||0:0)};
 }
 function collegeContext(m){
  const found=findCollegeTeam(m);
  const hs=!!m.rbHS;
  return {kind:'college',league:hs?'hs':'college',state:null,master:m,teamMap:found.team,teamUid:found.uid,C:null};
 }
 function candidateContext(opts){
  opts=opts||{};
  const forced=opts.league;
  if(forced==='cfl'||forced==='ufl'){
   const L=root[forced==='cfl'?'RBC27CFL':'RBC27UFL'];const st=L?.state?.();
   if(st&&Array.isArray(st.teams)&&st.teams[Number(st.user)])return proContext(forced,L,st,st.user);
   return null;
  }
  const online=!!(root.RBC27?.online?.());
  const exhibit=!!(root.global?.gmlexhibition||root.global?.rbCollegeExhibition);
  const side=coachSide();
  if(!online&&!exhibit&&(forced==='nfl'||side==='nfl'||opts.embedded)){
   const L=root.RBC27ProLeague,st=opts.embedded&&opts.state?opts.state:L?.state?.();
   if(st&&Array.isArray(st.teams)&&st.teams[Number(st.user)]){
    if(opts.embedded||side==='nfl'||forced==='nfl')return proContext('nfl',L,st,st.user);
   }
   if(forced==='nfl'||side==='nfl'||opts.embedded)return null;
  }
  const m=root.RBC27?.master?.();
  if(!m||online||exhibit||!m.gmlco_mode||Number(m.gmlqb_mode))return null;
  if(m.gmlroster==null||m.gmlroster===-4)return null;
  if(!listItems(m.gmlroster).length)return null;
  return collegeContext(m);
 }

 // ---- players ---------------------------------------------------------------
 function collegeStableId(map){
  const first=txt(nGet(map,'fname')),last=txt(nGet(map,'lname'));
  const name=(first+' '+last).trim()||txt(nGet(map,'name'),'Player');
  const pos=num(nGet(map,'position'),0),rand=nGet(map,'randnum'),skin=nGet(map,'skin'),fx=nGet(map,'face_x'),fy=nGet(map,'face_y');
  // Position is mutable (position changes), so the stable id must never include it.
  return 'c:'+slug(name).slice(0,28)+'|'+hash32([name,rand,skin,fx,fy].join('~')).toString(36);
 }
 function nativeCollegeAttrs(map){
  const a={skill:clamp(nGet(map,'skill'),0,10),strength:clamp(nGet(map,'strength'),0,10),speed:clamp(nGet(map,'speed'),0,10),stamina:clamp(nGet(map,'stamina'),0,10)};
  return a;
 }
 function nativeCollegeRating(map){
  const a=nativeCollegeAttrs(map);
  return clamp(Math.round((a.skill+a.strength+a.speed+a.stamina)/4),1,10);
 }
 function collegeStrengthUnits(map){
  const a=nativeCollegeAttrs(map);
  return clamp((a.skill+a.strength+a.speed+a.stamina)/4,1,10);
 }
 function proAttrs(ctx,raw){
  let vals=null;
  try{if(ctx.C?.abilities&&ctx.C?.rating)vals=ctx.C.abilities(raw,ctx.C.rating(raw));}catch(_){}
  let base;
  if(Array.isArray(vals)&&vals.length>=4){base=vals.slice(0,4).map(v=>clamp(v,1,10));}
  else{
   const ovr=num(raw.ovr,70);base=[0,1,2,3].map(i=>clamp(round((ovr-30+((hash32(String(raw.id)+':'+i)%13)-6)*2)/10,1),1,10));
  }
  return {skill:base[0],strength:base[1],speed:base[2],stamina:base[3]};
 }
 function collectPlayers(ctx){
  const out=[];
  if(ctx.kind==='pro'){
   const roster=Array.isArray(ctx.state.teams?.[ctx.club])?ctx.state.teams[ctx.club]:[];
   const active=roster.filter(p=>p&&!p.retired&&num(p.years,1)>0);
   const src=active.length?active:roster.filter(p=>p&&!p.retired);
   let portraitFn=null;try{portraitFn=ctx.C?.portrait;}catch(_){}
   for(const raw of src){
    if(!raw||raw.id==null)continue;
    let port={};try{if(typeof portraitFn==='function')port=portraitFn(raw)||{};}catch(_){}
    const pos=String(raw.pos||'ATH').toUpperCase();
    const natural=String(raw.rbNaturalPos||pos).toUpperCase();
    const attrs=proAttrs(ctx,raw);
    const ovr=clamp(Math.round(num(raw.ovr,70)),1,99);
    out.push({id:String(raw.id),abilityId:root.RBUPlayerAbilities?.proId?.(raw.id,raw.name)||'pro:'+raw.id,nativeId:raw.id,name:txt(raw.name,'Player '+(raw.id)),pos,naturalPos:natural,
     baseOvr:num(raw.rbNaturalOvr,ovr),ovr,age:num(raw.age,24),years:num(raw.years,1),salary:num(raw.salary,0),number:raw.number??raw.jersey??null,
     skin:clamp(port.skin!=null?port.skin:nGet(raw,'skin'),0,2),face_x:num(port.face_x,nGet(raw,'face_x')),face_y:num(port.face_y,nGet(raw,'face_y')),
     attrs,raw,map:null,injured:false,injuryWeeks:0,condition:100,fatigue:clamp(raw.fatigue,0,100),morale:raw.rbMorale??raw.morale??null,reserve:false,posNum:collegeNum(pos)});
   }
   return out;
  }
  const maps=listItems(ctx.master.gmlroster);
  const seen=new Set();
  for(const map of maps){
   if(map==null||map===-4)continue;
   const id=collegeStableId(map);if(seen.has(id))continue;seen.add(id);
   const first=txt(nGet(map,'fname')),last=txt(nGet(map,'lname'));
   const name=txt(nGet(map,'name'),(first+' '+last).trim()||'Player');
   const posNum=clamp(Number(nGet(map,'position'))||1,1,11);
   const pos=POS_NUM[posNum]||'ATH';
   const natNum=clamp(Number(nGet(map,'rb_lineup_natural_pos'))||posNum,1,11);
   const natural=POS_NUM[natNum]||pos;
   const attrs=nativeCollegeAttrs(map);
   const ovr=clamp(Math.round((attrs.skill+attrs.strength+attrs.speed+attrs.stamina)/4*10),1,99);
   let baseOvr=ovr;
   if(nGet(map,'rb_lineup_natural_pos')!=null){
    let bsum=0,bn=0;for(const k of ['skill','strength','speed','stamina']){const b=nGet(map,'rb_lineup_base_'+k);if(b!=null&&Number.isFinite(Number(b))){bsum+=clamp(Number(b),0,10);bn++;}}
    if(bn===4)baseOvr=clamp(Math.round(bsum/4*10),1,99);
   }
   const condRaw=nGet(map,'condition');const condition=Number.isFinite(Number(condRaw))?Number(condRaw):100;
   const injRaw=nGet(map,'injury_week')??nGet(map,'injuredWeeks')??nGet(map,'injury_weeks')??nGet(map,'injured_weeks');
   const injuryWeeks=Math.max(0,Math.round(num(injRaw,0)));
   const injured=injuryWeeks>0||condition<0;
   const reserve=!!(nGet(map,'rb_reserve')||nGet(map,'redshirt'));
   const attRaw=nGet(map,'attitude');
   const numberRaw=nGet(map,'number')??nGet(map,'jersey')??nGet(map,'jersey_number')??nGet(map,'uniform_number');
   out.push({id,abilityId:null,nativeId:null,name,pos,naturalPos:natural,baseOvr,ovr,age:num(nGet(map,'age'),20),years:num(nGet(map,'year')??nGet(map,'class_year'),1),salary:0,
    number:numberRaw??null,skin:clamp(nGet(map,'skin'),0,2),face_x:num(nGet(map,'face_x')),face_y:num(nGet(map,'face_y')),skinRaw:nGet(map,'skin'),
    attrs,raw:map,map,posNum,naturalPosNum:natNum,injured,injuryWeeks,condition,fatigue:clamp(100-condition,0,100),
    morale:Number.isFinite(Number(attRaw))&&attRaw!==null&&attRaw!==''?clamp(Number(attRaw),0,100):null,reserve,reserveKind:nGet(map,'redshirt')?'REDSHIRT':'RESERVE'});
  }
  return out;
 }
 function activePlayers(ctx){return (ctx.players||[]).filter(p=>p&&!p.reserve);}
 function playerById(ctx,id){if(id==null)return null;const s=String(id);return (ctx.players||[]).find(p=>p.id===s)||null;}
 function playerMap(ctx,p){return p&&p.raw&&ctx.kind==='college'?p.raw:null;}

 // ---- identity, traits, abilities, morale, chemistry ------------------------
 function fallbackDevTrait(id){
  const r=hash32('trait:'+String(id))%100;return r<60?'normal':r<86?'star':r<98?'superstar':'generational';
 }
 function nativeTraitHint(ctx,p){
  let v=null;
  try{if(ctx.kind==='pro')v=p.raw?.devTrait??p.raw?.rbDevTrait??p.raw?.rb_dev_trait??p.raw?.developmentTrait;else v=nGet(p.raw,'devTrait')??nGet(p.raw,'dev_trait')??nGet(p.raw,'rb_dev_trait')??nGet(p.raw,'rbDevTrait');}catch(_){}
  if(v==null)return null;const s=String(v).toLowerCase().replace(/[^a-z]/g,'');
  if(s==='xfactor'||s==='x-factor'||s==='generational')return 'generational';
  if(['normal','impact','star','superstar'].includes(s))return s;
  return null;
 }
 function identityInfo(ctx,p){
  if(!p)return {};if(p._ident)return p._ident;
  const A=root.RBUPlayerAbilities;let ident=null;
  try{
   if(A){
    if(ctx.kind==='college'&&A.identityForPlayer)ident=A.identityForPlayer({gmlpmap:p.raw},p.abilityId||undefined);
    else if(A.identityFor)ident=A.identityFor(ctx.kind==='pro'?p.abilityId:p.id,{name:p.name,position:ctx.kind==='pro'?p.pos:collegeGroup(p.pos),overall:p.ovr,devTrait:nativeTraitHint(ctx,p)||undefined});
   }
  }catch(_){}
  if(ident){
   const hint=nativeTraitHint(ctx,p);
   if(hint&&DEV_TO_TIER[hint]){
    const tier=DEV_TO_TIER[hint],mult=TIER_MULT[tier];
    if(ident.devTrait!==hint||Number(ident.devTraitGrowth)!==mult)ident=Object.assign({},ident,{devTrait:hint,devTraitName:TRAITS[tier].name,devTraitGrowth:mult});
   }
  }
  if(!ident){
   const devId=nativeTraitHint(ctx,p)||fallbackDevTrait(ctx.kind==='college'?p.id:('pro:'+p.id));
   const growth={normal:1,impact:1.5,star:1.5,superstar:2,generational:3}[devId]||1;
   ident={playerId:p.id,devTrait:devId,devTraitName:devId,growth,confidence:68+hash32('conf:'+p.id)%22,tendency:null,personality:null,overallCap:Math.min(99,p.ovr+{normal:4,impact:7,star:10,superstar:13,generational:16}[devId]||4),
    physical:[['Skill',p.attrs.skill||5],['Strength',p.attrs.strength||5],['Speed',p.attrs.speed||5],['Stamina',p.attrs.stamina||5]].map(([name,v])=>({name,value:Math.round(v*10),cap:Math.min(99,Math.round(v*10)+15)})),mental:[],devTraitGrowth:growth};
  }
  p._ident=ident;p.abilityId=p.abilityId||ident.playerId||null;return ident;
 }
 function traitInfo(ctx,p,prof){
  const ident=identityInfo(ctx,p);
  let dev=ident.devTrait||nativeTraitHint(ctx,p)||fallbackDevTrait(p.id);
  if(!(dev in DEV_TO_TIER))dev='normal';
  let tier=DEV_TO_TIER[dev]||'normal',source=dev;
  if(prof&&(prof.gamebreaker||prof.designation==='GAMEBREAKER')){tier='xfactor';source='gamebreaker';}
  const base=TRAITS[tier]||TRAITS.normal;
  return Object.assign({},base,{devTrait:dev,source,mult:TIER_MULT[tier]||base.mult,identity:ident,name:base.name});
 }
 function abilityName(id){
  try{const info=root.RBUPlayerAbilities?.info?.(id);if(info&&info.name)return String(info.name).toUpperCase();}catch(_){}
  return String(id||'').replace(/-/g,' ').toUpperCase();
 }
 function profileFor(ctx,p){
  if(!p)return {abilities:[],gamebreaker:null,designation:null};
  if(p._prof)return p._prof;
  const A=root.RBUPlayerAbilities;let prof=null;
  try{
   if(ctx.kind==='college'&&A?.nativeProfile)prof=A.nativeProfile({gmlpmap:p.raw});
   else if(ctx.kind==='pro'&&A?.profileAbilities){
    prof=A.profileAbilities(p.abilityId||('pro:'+p.id));
    if(!A.customized?.(p.abilityId)&&(!prof||!prof.abilities||!prof.abilities.length)&&!prof?.gamebreaker){
     let hist=null;try{hist=root.RBUAbilityRegistry?.historicalFor?.(p.name,p.pos);}catch(_){}
     if(hist&&hist.abilities&&hist.abilities.length){
      const order={gamebreaker:5,platinum:4,gold:3,silver:2,bronze:1};
      prof={abilities:hist.abilities.map(a=>({ability:a.ability,tier:a.tier,rating:a.rating,name:abilityName(a.ability)})).sort((a,b)=>(order[b.tier]||0)-(order[a.tier]||0)),
       gamebreaker:null,designation:hist.abilities.some(a=>['gold','platinum','gamebreaker'].includes(a.tier))?'SUPERSTAR':'ABILITIES'};
     }
    }
   }
  }catch(_){}
  prof=prof||{abilities:[],gamebreaker:null,designation:null};
  if(!Array.isArray(prof.abilities))prof.abilities=[];
  p._prof=prof;return prof;
 }
 function xpMultForDev(dev){const tier=DEV_TO_TIER[dev]||'normal';return TIER_MULT[tier]||1;}
 function moraleInfo(ctx,p){
  let val=null;
  if(p.morale!=null&&Number.isFinite(Number(p.morale)))val=clamp(p.morale,0,100);
  if(val==null){const ident=identityInfo(ctx,p);val=Number.isFinite(Number(ident.confidence))?clamp(ident.confidence,0,100):70;}
  const pct=clamp(round((val-68)/3,0),-10,10);
  return {value:Math.round(val),pct,label:(pct>0?'+':'')+pct+'%'};
 }
 function activeStarterPlayers(ctx,lab){
  const out=[];if(!lab||!lab.formations)return out;
  for(const side of ['offense','defense']){
   const fid=lab.active?.[side],def=FORMATIONS[fid],form=lab.formations[fid];if(!def||!form)continue;
   for(const slot of def.slots){
    const ids=Array.isArray(form[slot.id])?form[slot.id]:[];
    for(const id of ids){const p=playerById(ctx,id);if(p&&!p.reserve&&!p.injured){out.push(p);break;}}
   }
  }
  return out;
 }
 function chemistryForLab(ctx,lab){
  const starters=activeStarterPlayers(ctx,lab);
  if(!starters.length)return {score:60,xpPct:0,simOvr:0,bonusStars:0,avgMorale:70,players:0};
  let avgMorale=0,veterans=0;const tends=[],pers=[];
  for(const p of starters){const ident=identityInfo(ctx,p);avgMorale+=moraleInfo(ctx,p).value;if((num(p.years,0)>=2)||num(p.age,0)>=25)veterans++;if(ident.tendency)tends.push(ident.tendency);if(ident.personality)pers.push(ident.personality);}
  avgMorale/=starters.length;
  function pairCount(list){const c={};let pairs=0;for(const v of list){pairs+=c[v]||0;c[v]=(c[v]||0)+1;}return pairs;}
  const tp=pairCount(tends),pp=pairCount(pers);
  const score=clamp(Math.round(50+Math.min(14,pp*1.2)+Math.min(12,tp*0.6)+Math.min(9,veterans*0.55)+(avgMorale-65)*0.35),35,99);
  const xpPct=clamp(Math.round((score-60)/4),-5,10);
  const simOvr=clamp(round((score-70)/20,1),-1.5,1.5);
  const bonusStars=round(simOvr/2,1);
  return {score,xpPct,simOvr,bonusStars,avgMorale:Math.round(avgMorale),players:starters.length};
 }

 // ---- lab storage -----------------------------------------------------------
 let collegeStore=null, collegeStoreLoaded=false, saveFieldConnected=false;
 function validStore(raw){
  const out={v:VERSION,teams:{}};
  if(!raw||typeof raw!=='object'||!raw.teams||typeof raw.teams!=='object')return out;
  const entries=[];
  for(const [k,v] of Object.entries(raw.teams)){
   if(v&&typeof v==='object'&&v.formations)entries.push([k,v,Number(v.touched)||0]);
  }
  // Long coaching careers can leave many old team labs in the save. Keep the
  // most recently used labs so old saves do not carry dead lineup data.
  entries.sort((a,b)=>b[2]-a[2]||String(a[0]).localeCompare(String(b[0])));
  for(const [k,v] of entries.slice(0,MAX_COLLEGE_LABS))out.teams[k]=v;
  return out;
 }
 function registerSaveField(){
  const sf=root.RBC27?.saveFields;
  if(!sf||typeof sf.add!=='function'||sf.__rbuLineupLab)return !!sf?.__rbuLineupLab;
  try{
   sf.add(SAVE_ID,{fresh(){collegeStore=validStore(null);collegeStoreLoaded=true;},
    save(io){try{io.string(KEY,JSON.stringify(collegeStore||validStore(null)));}catch(_){}},
    load(io){
     let raw='';try{raw=io.string(KEY,'');}catch(_){raw='';}
     let parsed=null;try{parsed=JSON.parse(raw||'null');}catch(_){parsed=null;}
     const before=parsed&&parsed.teams?JSON.stringify(parsed.teams):'';
     collegeStore=validStore(parsed);collegeStoreLoaded=true;
     try{root.localStorage?.removeItem?.(STORE_KEY);}catch(_){}
     if(before&&before!==JSON.stringify(collegeStore.teams)&&typeof root.setTimeout==='function'){
      root.setTimeout(()=>{try{const sf=root.RBC27?.saveFields;if(sf&&typeof sf.writeNow==='function')sf.writeNow(out=>out.string(KEY,JSON.stringify(collegeStore||validStore(null))));}catch(_){}},0);
     }
    }});
   try{sf.__rbuLineupLab=true;}catch(_){}
   saveFieldConnected=true;
  }catch(e){saveFieldConnected=false;log('save field unavailable',e);}
  return saveFieldConnected;
 }
 function readCollegeStore(){
  if(collegeStoreLoaded&&collegeStore)return collegeStore;
  registerSaveField();
  if(collegeStoreLoaded&&collegeStore)return collegeStore;
  let raw=null;try{raw=JSON.parse(root.localStorage?.getItem?.(STORE_KEY)||'null');}catch(_){}
  collegeStore=validStore(raw);collegeStoreLoaded=true;return collegeStore;
 }
 function collegeTeamKey(ctx){return (ctx.league==='hs'?'hs:':'col:')+String(ctx.teamUid);}
 function readStoredLab(ctx,readOnly){
  if(ctx.kind==='pro'){
   const holder=ctx.state.rbLineupLab;
   if(!holder||typeof holder!=='object')return null;
   const clubs=holder.clubs&&typeof holder.clubs==='object'?holder.clubs:null;
   if(!clubs)return null;
   const lab=clubs[String(ctx.club)];
   return lab&&typeof lab==='object'&&lab.formations?lab:null;
  }
  const store=readCollegeStore();const lab=store.teams[collegeTeamKey(ctx)];
  if(lab&&typeof lab==='object'&&lab.formations)return lab;
  return null;
 }
 function storeLab(ctx,lab){
  ctx.lab=lab;
  if(ctx.kind==='pro'){
   let holder=ctx.state.rbLineupLab;
   if(!holder||typeof holder!=='object'||!holder.clubs||typeof holder.clubs!=='object')holder=ctx.state.rbLineupLab={v:VERSION,clubs:{}};
   holder.v=VERSION;holder.clubs[String(ctx.club)]=lab;
  }else{
   const store=readCollegeStore();try{lab.touched=Date.now();}catch(_){}store.teams[collegeTeamKey(ctx)]=lab;
  }
 }
 function persistLab(ctx){
  if(ctx.kind==='pro'){
   try{if(ctx.league==='nfl')root.RBC27ProLeague?.save?.();else ctx.L?.save?.();}catch(_){}
   return;
  }
  let wrote=false;try{const sf=root.RBC27?.saveFields;if(sf&&typeof sf.writeNow==='function'){wrote=sf.writeNow(io=>io.string(KEY,JSON.stringify(collegeStore||validStore(null))));}}catch(_){}
  if(!saveFieldConnected||!wrote){try{if(root.localStorage?.setItem)root.localStorage.setItem(STORE_KEY,JSON.stringify(collegeStore||validStore(null)));}catch(_){}}
 }

 // ---- numbers ---------------------------------------------------------------
 function numberRange(pos){
  if(pos==='QB'||pos==='K'||pos==='P')return [1,19];
  if(pos==='RB'||pos==='DB'||pos==='S'||pos==='LB')return [20,49];
  if(pos==='WR'||pos==='TE')return [80,89];
  if(pos==='OL'||pos==='DL'||pos==='OLB'||pos==='MLB')return [50,79];
  return [1,99];
 }
 function assignNumbers(ctx,lab){
  if(!lab.numbers||typeof lab.numbers!=='object')lab.numbers={};
  const used=new Set();
  for(const p of ctx.players){
   if(p.number!=null&&Number.isFinite(Number(p.number))){const n=Math.round(Number(p.number));if(n>=0&&n<=99){lab.numbers[p.id]=n;used.add(n);}}
  }
  for(const p of ctx.players){
   const cur=lab.numbers[p.id];if(Number.isFinite(Number(cur))&&Number(cur)>=0&&Number(cur)<=99){used.add(Number(cur));continue;}
   const r=numberRange(ctx.kind==='pro'?p.pos:collegeGroup(p.pos));let pick=null;
   for(let k=0;k<80;k++){const n=r[0]+((hash32(p.id+':num')+k*7)%(r[1]-r[0]+1));if(!used.has(n)){pick=n;break;}}
   if(pick==null){for(let n=1;n<=99;n++){if(!used.has(n)){pick=n;break;}}}
   if(pick==null)pick=1+(hash32(p.id)%99);
   lab.numbers[p.id]=pick;used.add(pick);
  }
 }
 function numberFor(ctx,p){const n=ctx.lab?.numbers?.[p.id];return n==null?(1+hash32(p.id)%99):n;}

 // ---- specialists -----------------------------------------------------------
 function specialistEligible(ctx,key,p){
  if(!p||p.reserve)return false;
  const pro=p.pos,cn=p.posNum;
  if(key==='slotWR')return ctx.kind==='pro'?pro==='WR':cn===4;
  if(key==='thirdDownRB'||key==='powerRB')return ctx.kind==='pro'?pro==='RB':cn===2;
  if(key==='kickReturner'||key==='puntReturner')return ctx.kind==='pro'?PRO_POSITIONS.includes(pro)&&!['OL','DL','K','P'].includes(pro):[2,3,4,7,8].includes(cn);
  if(key==='longSnapper')return ctx.kind==='pro'?['OL','TE'].includes(pro):cn===5||cn===3;
  if(key==='rushDE')return ctx.kind==='pro'?['DL','OLB'].includes(pro):cn===6;
  if(key==='rushDT')return ctx.kind==='pro'?pro==='DL':cn===6;
  if(key==='slotCB')return ctx.kind==='pro'?pro==='DB':cn===8;
  if(key==='subLB')return ctx.kind==='pro'?['OLB','MLB'].includes(pro):cn===7;
  return false;
 }
 function specialistFit(ctx,key,p){
  const a=p.attrs||{},ovr=num(p.ovr,70),speed=num(a.speed,ovr/10),skill=num(a.skill,ovr/10),str=num(a.strength,ovr/10);
  if(key==='slotWR')return ovr*0.5+skill*2.2+speed*1.6;
  if(key==='thirdDownRB')return ovr*0.4+speed*2+skill*2.2;
  if(key==='powerRB')return ovr*0.45+str*3.2+skill*0.6;
  if(key==='kickReturner'||key==='puntReturner')return speed*4+skill*1.2+ovr*0.25+([2,4,8].includes(ctx.kind==='college'?p.posNum:({WR:4,RB:2,DB:8,S:8}[p.pos]||0))?3:0);
  if(key==='longSnapper')return (ctx.kind==='pro'?(p.pos==='OL'?22:p.pos==='TE'?18:0):(p.posNum===5?22:p.posNum===3?18:0))+ovr*0.25;
  if(key==='rushDE')return skill*2+speed*2.4+str*0.8+ovr*0.25+((ctx.kind==='pro'?['DL','OLB'].includes(p.pos):p.posNum===6)?10:0);
  if(key==='rushDT')return str*2.6+skill*2.2+speed*0.6+ovr*0.2+((ctx.kind==='pro'?p.pos==='DL':p.posNum===6)?12:0);
  if(key==='slotCB')return speed*2.4+skill*2+ovr*0.3+((ctx.kind==='pro'?p.pos==='DB':p.posNum===8)?12:0);
  if(key==='subLB')return skill*2.2+speed*1.7+str*1.2+ovr*0.3+((ctx.kind==='pro'?['OLB','MLB'].includes(p.pos):p.posNum===7)?12:0);
  return ovr;
 }
 function formationStarters(ctx,lab,formId){
  const out=[];const def=FORMATIONS[formId],form=lab.formations?.[formId];if(!def||!form)return out;
  for(const slot of def.slots){const ids=Array.isArray(form[slot.id])?form[slot.id]:[];for(const id of ids){const p=playerById(ctx,id);if(p&&!p.reserve){out.push(p);break;}}}
  return out;
 }
 function defaultSpecialist(ctx,lab,key){
  const cands=activePlayers(ctx).filter(p=>specialistEligible(ctx,key,p)).sort((a,b)=>specialistFit(ctx,key,b)-specialistFit(ctx,key,a)||b.ovr-a.ovr);
  if(!cands.length)return null;
  const avoid=new Set();
  if(key==='slotWR'){const f=formationStarters(ctx,lab,'off_11');const wr=f.filter(p=>(ctx.kind==='pro'?p.pos==='WR':p.posNum===4));if(wr.length>2)avoid.add(wr[0].id),avoid.add(wr[1].id);}
  if(key==='thirdDownRB'||key==='powerRB'){const f=formationStarters(ctx,lab,'off_11');const rb=f.find(p=>(ctx.kind==='pro'?p.pos==='RB':p.posNum===2));if(rb&&cands.length>1)avoid.add(rb.id);}
  if(key==='kickReturner'){const other=lab.specialists?.puntReturner;if(other&&cands.length>1)avoid.add(other);}
  if(key==='puntReturner'){const other=lab.specialists?.kickReturner;if(other&&cands.length>1)avoid.add(other);}
  if(key==='rushDT'){const other=lab.specialists?.rushDE;if(other&&cands.length>1)avoid.add(other);}
  if(key==='slotCB'){const f=formationStarters(ctx,lab,'def_base').filter(p=>(ctx.kind==='pro'?p.pos==='DB':p.posNum===8));f.slice(0,2).forEach(p=>avoid.add(p.id));}
  if(key==='subLB'){const f=formationStarters(ctx,lab,'def_base').filter(p=>(ctx.kind==='pro'?['OLB','MLB'].includes(p.pos):p.posNum===7));f.forEach(p=>avoid.add(p.id));}
  return cands.find(p=>!avoid.has(p.id))||cands[0];
 }
 function specialistCandidates(ctx,key){
  return activePlayers(ctx).filter(p=>specialistEligible(ctx,key,p)).sort((a,b)=>specialistFit(ctx,key,b)-specialistFit(ctx,key,a)||b.ovr-a.ovr||a.id.localeCompare(b.id));
 }
 function ensureSpecialists(ctx,lab){
  if(!lab.specialists||typeof lab.specialists!=='object')lab.specialists={};
  for(const def of SPECIALIST_DEFS){
   const key=def.key,v=lab.specialists[key];
   if(v==='')continue;
   const p=v!=null?playerById(ctx,v):null;
   if(p&&!p.reserve&&specialistEligible(ctx,key,p))continue;
   const best=defaultSpecialist(ctx,lab,key);
   lab.specialists[key]=best?best.id:'';
  }
 }
 function forcedSpecialist(ctx,lab,formId,slotId){
  const key=SLOT_SPECIALIST[formId]?.[slotId];if(!key)return null;
  const id=lab.specialists?.[key];if(!id)return null;
  const p=playerById(ctx,id);if(!p||p.reserve||p.injured||!specialistEligible(ctx,key,p))return null;
  const slot=FORMATIONS[formId].slots.find(s=>s.id===slotId);
  return slot&&slotAccepts(ctx,slot,p)?p:null;
 }

 // ---- depth filling ---------------------------------------------------------
 function nativeRankMap(ctx){
  if(ctx._nativeRank)return ctx._nativeRank;
  const map=new Map();let idx=0;
  if(ctx.kind==='pro'){
   let ordered=null;
   try{if(ctx.C?.lineup)ordered=ctx.C.lineup(ctx.state,ctx.club);}catch(_){}
   if(Array.isArray(ordered))for(const p of ordered){const pid=String(p?.id);if(!map.has(pid))map.set(pid,idx++);}
   const roster=Array.isArray(ctx.state.teams?.[ctx.club])?ctx.state.teams[ctx.club]:[];
   const order=PRO_POSITIONS;
   roster.filter(p=>p&&!p.retired).slice().sort((a,b)=>order.indexOf(String(a.pos).toUpperCase())-order.indexOf(String(b.pos).toUpperCase())||num(b.ovr,0)-num(a.ovr,0)||String(a.id).localeCompare(String(b.id)))
    .forEach(p=>{const pid=String(p.id);if(!map.has(pid))map.set(pid,idx++);});
  }else{
   const maps=listItems(ctx.master.gmlroster);
   const ranked=maps.map((m,i)=>({m,i,backup:nGet(m,'backup')===true?1:0})).sort((a,b)=>a.backup-b.backup||a.i-b.i);
   for(const row of ranked){
    const p=playerById(ctx,collegeStableId(row.m));if(p&&!map.has(p.id))map.set(p.id,idx++);
   }
  }
  ctx._nativeRank=map;return map;
 }
 function candidateRank(ctx,slot,a,b,mode){
  const fa=slotFit(ctx,slot,a),fb=slotFit(ctx,slot,b);if(fb!==fa)return fb-fa;
  const ha=a.injured?0:1,hb=b.injured?0:1;if(hb!==ha)return hb-ha;
  if(mode==='auto'){
   if(b.ovr!==a.ovr)return b.ovr-a.ovr;
   const ma=moraleInfo(ctx,a).value,mb=moraleInfo(ctx,b).value;if(mb!==ma)return mb-ma;
   if(a.fatigue!==b.fatigue)return a.fatigue-b.fatigue;
   return String(a.id).localeCompare(String(b.id));
  }
  const ri=nativeRankMap(ctx),ra=ri.has(a.id)?ri.get(a.id):9999,rb=ri.has(b.id)?ri.get(b.id):9999;
  if(ra!==rb)return ra-rb;
  if(b.ovr!==a.ovr)return b.ovr-a.ovr;
  return String(a.id).localeCompare(String(b.id));
 }
 function fillSpots(ctx,formId,lab,opts){
  const def=FORMATIONS[formId],form=lab.formations[formId];if(!def||!form)return;
  const active=activePlayers(ctx),mode=opts?.mode||'native',useSpec=opts?.specialists!==false;
  const used=new Set();for(const slot of def.slots)for(const id of (form[slot.id]||[]))used.add(String(id));
  function eligible(slot){return active.filter(p=>!used.has(p.id)&&!p.injured&&slotAccepts(ctx,slot,p));}
  // First: empty starters (forced specialist first)
  for(const slot of def.slots){
   if((form[slot.id]||[]).length)continue;
   let pick=null;
   if(useSpec){const forced=forcedSpecialist(ctx,lab,formId,slot.id);if(forced&&!used.has(forced.id))pick=forced;}
   if(!pick){const cands=eligible(slot).sort((a,b)=>candidateRank(ctx,slot,a,b,mode));pick=cands[0]||null;}
   if(!pick){const any=active.filter(p=>!used.has(p.id)&&!p.injured).sort((a,b)=>b.ovr-a.ovr||a.id.localeCompare(b.id));pick=any[0]||null;}
   if(pick){form[slot.id]=[pick.id];used.add(pick.id);}
  }
  // Second: backups under every starter
  for(const slot of def.slots){
   const max=slot.maxDepth||3,arr=form[slot.id]||(form[slot.id]=[]);
   while(arr.length<max){
    const cands=eligible(slot).sort((a,b)=>candidateRank(ctx,slot,a,b,mode));const pick=cands[0];if(!pick)break;
    arr.push(pick.id);used.add(pick.id);
   }
  }
 }
 function fillFormation(ctx,lab,formId,opts){
  const def=FORMATIONS[formId];if(!def)return;
  lab.formations[formId]={};for(const slot of def.slots)lab.formations[formId][slot.id]=[];
  fillSpots(ctx,formId,lab,opts);
 }
 function fillAll(ctx,lab,opts){
  for(const fid of Object.keys(FORMATIONS))fillFormation(ctx,lab,fid,opts||{mode:'native'});
 }
 function sanitizeLab(ctx,lab,opts){
  opts=opts||{};const active=activePlayers(ctx),byId=new Map(active.map(p=>[p.id,p]));
  if(!lab.formations||typeof lab.formations!=='object')lab.formations={};
  for(const [formId,def] of Object.entries(FORMATIONS)){
   const old=lab.formations[formId]&&typeof lab.formations[formId]==='object'?lab.formations[formId]:{};
   const form={};const used=new Set();
   for(const slot of def.slots){
    const arr=[],max=slot.maxDepth||3;
    for(const rawId of (Array.isArray(old[slot.id])?old[slot.id]:[])){
     const p=byId.get(String(rawId));if(!p||used.has(p.id)||!slotAccepts(ctx,slot,p))continue;
     arr.push(p.id);used.add(p.id);if(arr.length>=max)break;
    }
    form[slot.id]=arr;
   }
   lab.formations[formId]=form;
   if(opts.fill!==false)fillSpots(ctx,formId,lab,{mode:opts.mode||'auto',specialists:opts.specialists!==false});
  }
  for(const fid of Object.keys(lab.formations))if(!FORMATIONS[fid])delete lab.formations[fid];
  if(!lab.active||typeof lab.active!=='object')lab.active={};
  if(!FORMATIONS[lab.active.offense]||FORMATIONS[lab.active.offense].side!=='offense')lab.active.offense='off_11';
  if(!FORMATIONS[lab.active.defense]||FORMATIONS[lab.active.defense].side!=='defense')lab.active.defense='def_base';
  if(!FORMATIONS[lab.active.special]||FORMATIONS[lab.active.special].side!=='special')lab.active.special='st';
  if(!lab.specialists||typeof lab.specialists!=='object')lab.specialists={};
  for(const def of SPECIALIST_DEFS){const v=lab.specialists[def.key];if(v==='')continue;if(v==null)continue;const p=byId.get(String(v));if(!p||!specialistEligible(ctx,def.key,p))lab.specialists[def.key]=null;}
  if(opts.ensure!==false)ensureSpecialists(ctx,lab);
  if(!lab.numbers||typeof lab.numbers!=='object')lab.numbers={};
  assignNumbers(ctx,lab);
 }
 function defaultLab(ctx){
  refreshPlayers(ctx);
  const lab={v:VERSION,formations:{},active:{offense:'off_11',defense:'def_base',special:'st'},specialists:{},numbers:{}};
  ctx.lab=lab;assignNumbers(ctx,lab);
  // Native order first: start from the team's existing depth chart.
  for(const fid of Object.keys(FORMATIONS))fillFormation(ctx,lab,fid,{mode:'native',specialists:false});
  for(const key of Object.keys(SPECIALIST_SLOTS)){const best=defaultSpecialist(ctx,lab,key);lab.specialists[key]=best?best.id:'';}
  // Apply specialists to their specialist packages and base slot spots.
  for(const fid of Object.keys(FORMATIONS))if(fid!=='off_11'&&fid!=='def_base'&&fid!=='off_12'&&fid!=='off_21'&&fid!=='def_34'&&fid!=='def_goal')fillFormation(ctx,lab,fid,{mode:'native',specialists:true});
  sanitizeLab(ctx,lab,{fill:true,mode:'native'});
  return lab;
 }
 function ensureLab(ctx,opts){
  opts=opts||{};const readOnly=!!opts.readOnly;refreshPlayers(ctx);
  let lab=readStoredLab(ctx,true);let created=false;
  if(!lab){if(readOnly)return null;lab=defaultLab(ctx);created=true;}
  else{
   ctx.lab=lab;
   if(!lab.active)lab.active={offense:'off_11',defense:'def_base',special:'st'};
   if(!lab.specialists)lab.specialists={};
   sanitizeLab(ctx,lab,{fill:true,mode:opts.mode||'auto'});
  }
  if(!readOnly){storeLab(ctx,lab);if(created||opts.sync!==false)syncCtx(ctx);}
  return lab;
 }

 // ---- native sync and lineup operations -------------------------------------
 function refreshPlayers(ctx){ctx.players=collectPlayers(ctx);ctx._nativeRank=null;}
 function depthIds(ctx,lab){
  const ids=[],seen=new Set();
  for(const key of ['offense','defense','special']){
   const fid=lab.active?.[key],def=FORMATIONS[fid],form=lab.formations?.[fid];if(!def||!form)continue;
   for(const slot of def.slots){for(const id of (form[slot.id]||[])){if(!seen.has(String(id))){seen.add(String(id));ids.push(id);}break;}}
  }
  const active=activePlayers(ctx).slice().sort((a,b)=>{
   const pa=ctx.kind==='pro'?PRO_POSITIONS.indexOf(a.pos):a.posNum,pb=ctx.kind==='pro'?PRO_POSITIONS.indexOf(b.pos):b.posNum;
   return pa-pb||b.ovr-a.ovr||a.id.localeCompare(b.id);
  });
  for(const p of active)if(!seen.has(p.id)){seen.add(p.id);ids.push(p.id);}
  return ids;
 }
 function applyCollegeNative(ctx){
  if(ctx.kind!=='college'||!ctx.master)return false;
  const lab=ctx.lab||readStoredLab(ctx,true);if(!lab)return false;
  const starterMaps=new Set(),starterIds=new Set();
  for(const side of ['offense','defense','special']){
   const fid=lab.active?.[side],def=FORMATIONS[fid],form=lab.formations?.[fid];if(!def||!form)continue;
   for(const slot of def.slots){
    const ids=Array.isArray(form[slot.id])?form[slot.id]:[];
    for(const id of ids){const p=playerById(ctx,id)||null;if(p&&p.map&&!p.reserve&&!p.injured){starterMaps.add(p.map);starterIds.add(p.id);break;}}
   }
  }
  let returner=null;const rid=lab.specialists?.kickReturner;
  if(rid){const p=playerById(ctx,rid);if(p&&p.map&&!p.reserve&&!p.injured)returner=p.map;}
  if(!returner){const kr=lab.formations?.st?.KR;if(Array.isArray(kr))for(const id of kr){const p=playerById(ctx,id);if(p&&p.map&&!p.injured){returner=p.map;break;}}}
  const roster=listItems(ctx.master.gmlroster);
  for(const map of roster){
   if(map==null||map===-4)continue;
   const pid=collegeStableId(map);
   nSet(map,'backup',starterMaps.has(map)||starterIds.has(pid)?false:true);
   nSet(map,'kr',returner&&map===returner?1:0);
  }
  return true;
 }
 function syncCtx(ctx){
  if(!ctx||!ctx.lab)return false;
  if(ctx.kind==='pro'){
   const ids=depthIds(ctx,ctx.lab);
   try{ctx.state.rbDepthChart={club:ctx.club,ids:ids.map(id=>{const p=playerById(ctx,id);return p&&ctx.kind==='pro'?p.raw.id:id;}).filter(v=>v!=null)};}catch(_){}
   persistLab(ctx);
  }else{
   applyCollegeNative(ctx);persistLab(ctx);
  }
  return true;
 }
 function starterForSlot(ctx,form,slot){
  const ids=Array.isArray(form?.[slot.id])?form[slot.id]:[];
  for(const id of ids){const p=playerById(ctx,id);if(p&&!p.reserve&&!p.injured)return p;}
  for(const id of ids){const p=playerById(ctx,id);if(p&&!p.reserve)return p;}
  return null;
 }
 function placePlayer(ctx,lab,formId,slotId,pid,index){
  const def=FORMATIONS[formId];if(!def||!lab.formations?.[formId])return false;
  const slot=def.slots.find(s=>s.id===slotId);if(!slot)return false;
  const p=playerById(ctx,pid);if(!p||p.reserve)return false;
  const form=lab.formations[formId];
  for(const s of def.slots){if(Array.isArray(form[s.id]))form[s.id]=form[s.id].filter(id=>String(id)!==String(pid));}
  const target=Array.isArray(form[slotId])?form[slotId]:(form[slotId]=[]);
  const at=Math.max(0,Math.min(target.length,Math.round(Number(index)||0)));
  target.splice(at,0,p.id);
  const max=slot.maxDepth||3;while(target.length>max)target.pop();
  return true;
 }
 function locatePlayer(ctx,lab,pid,formId){
  const list=formId?[formId]:[lab.active?.offense,lab.active?.defense,lab.active?.special].filter(Boolean);
  for(const fid of list){
   const def=FORMATIONS[fid],form=lab.formations?.[fid];if(!def||!form)continue;
   for(const slot of def.slots){const arr=Array.isArray(form[slot.id])?form[slot.id]:[];const i=arr.findIndex(id=>String(id)===String(pid));if(i>=0)return {formId:fid,slotId:slot.id,index:i,slot};}
  }
  return null;
 }
 function applySpecialistMappings(ctx,lab,key,skipFormId){
  const id=lab.specialists?.[key];if(!id||id==='')return;
  const p=playerById(ctx,id);if(!p||p.reserve||!specialistEligible(ctx,key,p))return;
  for(const [fid,sid] of Object.entries(SPECIALIST_SLOTS[key]||{})){
   if(fid===skipFormId)continue;
   const slot=FORMATIONS[fid]?.slots.find(s=>s.id===sid);if(!slot||!slotAccepts(ctx,slot,p))continue;
   placePlayer(ctx,lab,fid,sid,p.id,0);
  }
 }
 function syncSpecialistFromSlot(ctx,lab,formId,slotId){
  const key=SLOT_SPECIALIST[formId]?.[slotId];if(!key)return null;
  const slot=FORMATIONS[formId].slots.find(s=>s.id===slotId);
  const starter=slot?starterForSlot(ctx,lab.formations[formId],slot):null;
  lab.specialists[key]=starter?starter.id:'';
  return key;
 }
 function assignInternal(ctx,pid,formId,slotId,index){
  if(!ctx||!ctx.lab)return {ok:false,reason:'no-lineup'};
  const def=FORMATIONS[formId],slot=def?.slots.find(s=>s.id===slotId);if(!def||!slot)return {ok:false,reason:'invalid-slot'};
  const p=playerById(ctx,pid);if(!p)return {ok:false,reason:'missing-player'};
  if(!placePlayer(ctx,ctx.lab,formId,slotId,p.id,index==null?0:index))return {ok:false,reason:'not-placed'};
  const key=syncSpecialistFromSlot(ctx,ctx.lab,formId,slotId);if(key)applySpecialistMappings(ctx,ctx.lab,key);
  sanitizeLab(ctx,ctx.lab,{fill:true,mode:'auto'});
  syncCtx(ctx);
  const fitted=Array.isArray(ctx.lab.formations[formId]?.[slotId])&&ctx.lab.formations[formId][slotId].some(id=>String(id)===String(p.id));
  if(!fitted)return {ok:false,reason:'position-fit',player:p,formId,slotId};
  return {ok:true,player:p,formId,slotId};
 }
 function removeInternal(ctx,pid,formId){
  if(!ctx||!ctx.lab)return {ok:false,reason:'no-lineup'};
  const def=FORMATIONS[formId],form=ctx.lab.formations?.[formId];if(!def||!form)return {ok:false,reason:'invalid-formation'};
  for(const s of def.slots)if(Array.isArray(form[s.id]))form[s.id]=form[s.id].filter(id=>String(id)!==String(pid));
  for(const key of Object.keys(SPECIALIST_SLOTS)){if(ctx.lab.specialists?.[key]===String(pid)&&SPECIALIST_SLOTS[key][formId]&&form[SPECIALIST_SLOTS[key][formId]]&&!(form[SPECIALIST_SLOTS[key][formId]]||[]).includes(String(pid)))ctx.lab.specialists[key]='';}
  sanitizeLab(ctx,ctx.lab,{fill:true,mode:'auto'});
  syncCtx(ctx);
  return {ok:true};
 }
 function bestSlotForPlayer(ctx,lab,formId,p){
  const def=FORMATIONS[formId];if(!def)return null;
  let best=null,score=-1;
  for(const slot of def.slots){const f=slotFit(ctx,slot,p);if(f>score||(f===score&&best&&(lab.formations[formId]?.[slot.id]||[]).length<(lab.formations[formId]?.[best.id]||[]).length)){score=f;best=slot;}}
  return score>=0?best:null;
 }
 function addToFormationInternal(ctx,pid,formId){
  const p=playerById(ctx,pid);if(!p)return {ok:false,reason:'missing-player'};
  let slot=bestSlotForPlayer(ctx,ctx.lab,formId,p);
  if(!slot){const def=FORMATIONS[formId];if(!def)return {ok:false,reason:'invalid-formation'};
   const side=def.side;const same=def.slots.find(s=>{const t=slotTargetPos(ctx,s);if(t==null)return false;return (ctx.kind==='pro'?posSide(p.pos)===posSide(t):posSide(collegeGroup(p.posNum))===posSide(collegeGroup(t)));});
   if(!same)return {ok:false,reason:'no-position-fit'};
   const t=slotTargetPos(ctx,same);const ch=changePositionInternal(ctx,pid,t,{skipSync:true});if(!ch.ok)return ch;slot=same;
  }
  return assignInternal(ctx,pid,formId,slot.id,0);
 }
 function changePositionInternal(ctx,pid,newPos,opts){
  opts=opts||{};if(!ctx||!ctx.lab)return {ok:false,reason:'no-lineup'};
  const p=playerById(ctx,pid);if(!p)return {ok:false,reason:'missing-player'};
  const before=num(p.ovr,70);
  if(ctx.kind==='pro'){
   const raw=p.raw;const natural=String(raw.rbNaturalPos||raw.pos||'').toUpperCase();const target=String(newPos||'').toUpperCase();
   if(!PRO_POSITIONS.includes(target))return {ok:false,reason:'invalid-position'};
   const baseOvr=num(raw.rbNaturalOvr, num(raw.ovr,70));
   if(!raw.rbNaturalPos){raw.rbNaturalPos=natural;raw.rbNaturalOvr=baseOvr;}
   const penalty=target===natural?0:positionPenalty('pro',natural,target);
   raw.pos=target;raw.ovr=clamp(Math.round((target===natural?baseOvr:baseOvr-penalty)),1,99);raw.rbLineupPenalty=penalty;
   refreshPlayers(ctx);
   const np=playerById(ctx,pid);
   sanitizeLab(ctx,ctx.lab,{fill:true,mode:'auto'});
   if(!opts.skipSync)syncCtx(ctx);
   return {ok:true,player:np,penalty,natural,position:target,overallBefore:before,overallAfter:np?np.ovr:raw.ovr};
  }
  const map=p.map;if(!map)return {ok:false,reason:'missing-map'};
  const curNum=clamp(Number(nGet(map,'position'))||1,1,11);const naturalNum=clamp(Number(nGet(map,'rb_lineup_natural_pos'))||curNum,1,11);
  const targetNum=collegeNum(newPos);if(!(targetNum>=1&&targetNum<=11))return {ok:false,reason:'invalid-position'};
  if(nGet(map,'rb_lineup_natural_pos')==null)nSet(map,'rb_lineup_natural_pos',naturalNum);
  for(const k of ['skill','strength','speed','stamina'])if(nGet(map,'rb_lineup_base_'+k)==null)nSet(map,'rb_lineup_base_'+k,clamp(nGet(map,k),0,10));
  const penalty=targetNum===naturalNum?0:positionPenalty('college',naturalNum,targetNum);
  for(const k of ['skill','strength','speed','stamina']){const base=clamp(nGet(map,'rb_lineup_base_'+k),0,10);const val=targetNum===naturalNum?base:Math.max(1,Math.min(10,round(base-penalty/10,2)));nSet(map,k,val);}
  nSet(map,'position',targetNum);nSet(map,'rb_depth_pos',displayPos('college',targetNum));nSet(map,'rb_lineup_penalty',penalty);
  refreshPlayers(ctx);const np=playerById(ctx,pid);
  sanitizeLab(ctx,ctx.lab,{fill:true,mode:'auto'});
  if(!opts.skipSync)syncCtx(ctx);
  return {ok:true,player:np,penalty,natural:naturalNum,position:targetNum,overallBefore:before,overallAfter:np?np.ovr:before};
 }
 function setFormationInternal(ctx,side,formId){
  if(!ctx||!ctx.lab)return {ok:false,reason:'no-lineup'};
  const def=FORMATIONS[formId];if(!def||def.side!==side)return {ok:false,reason:'invalid-formation'};
  ctx.lab.active[side]=formId;syncCtx(ctx);return {ok:true,formId};
 }
 function setSpecialistInternal(ctx,key,value){
  if(!ctx||!ctx.lab||!SPEC_BY_KEY[key])return {ok:false,reason:'invalid-specialist'};
  if(value==='__auto__'||value==null){delete ctx.lab.specialists[key];ensureSpecialists(ctx,ctx.lab);}
  else if(value===''){ctx.lab.specialists[key]='';}
  else{const p=playerById(ctx,value);if(!p||!specialistEligible(ctx,key,p))return {ok:false,reason:'ineligible'};ctx.lab.specialists[key]=p.id;}
  const id=ctx.lab.specialists[key];
  if(id&&id!=='__auto__')applySpecialistMappings(ctx,ctx.lab,key);
  sanitizeLab(ctx,ctx.lab,{fill:true,mode:'auto'});
  syncCtx(ctx);
  return {ok:true,key,playerId:id};
 }
 function autoReorderInternal(ctx){
  if(!ctx||!ctx.lab)return {ok:false,reason:'no-lineup'};
  for(const fid of Object.keys(FORMATIONS))fillFormation(ctx,ctx.lab,fid,{mode:'auto',specialists:true});
  // Refresh auto specialists from the optimized lineup; keep explicit NONE and manual specialist picks.
  for(const def of SPECIALIST_DEFS){
   const key=def.key,v=ctx.lab.specialists?.[key];if(v==='')continue;
   if(v==null||v==='__auto__'){ctx.lab.specialists[key]=undefined;}
  }
  sanitizeLab(ctx,ctx.lab,{fill:true,mode:'auto'});
  syncCtx(ctx);
  return {ok:true};
 }
 function previewMoveInternal(ctx,pid,slotId,formId){
  const lab=ctx.lab,def=FORMATIONS[formId||lab.active?.offense];if(!def)return null;
  const slot=def.slots.find(s=>s.id===slotId);if(!slot)return null;const p=playerById(ctx,pid);if(!p)return null;
  const accepts=slotAccepts(ctx,slot,p);
  const target=slotTargetPos(ctx,slot);
  if(accepts||target==null)return {player:p,slot,outOfPosition:false,penalty:0,posChange:null,ovrBefore:p.ovr,ovrAfter:p.ovr};
  const natural=p.naturalPos||p.pos;const cur=p.pos;
  const penalty=positionPenalty(ctx.kind,natural,ctx.kind==='college'?target:target);
  const ovrAfter=clamp(Math.round(num(p.baseOvr,p.ovr)-penalty),1,99);
  return {player:p,slot,outOfPosition:true,penalty,posChange:ctx.kind==='college'?collegeNum(target):target,ovrBefore:p.ovr,ovrAfter};
 }
 function unitRatings(ctx){
  const lab=ctx.lab;if(!lab)return {overall:0,offense:0,defense:0,specialTeams:0};
  function avg(fid){
   const def=FORMATIONS[fid],form=lab.formations?.[fid];if(!def||!form)return 0;let total=0,count=0;
   for(const slot of def.slots){const p=starterForSlot(ctx,form,slot);if(p){total+=p.ovr;count++;}}
   return count?Math.round(total/count):0;
  }
  const off=avg(lab.active?.offense),def=avg(lab.active?.defense),st=avg(lab.active?.special||'st');
  const overall=(off&&def)?Math.round(off*0.45+def*0.45+(st||def)*0.10):(off||def||st||0);
  return {overall,offense:off,defense:def,specialTeams:st};
 }

 // ---- gameplay and simulation hooks ----------------------------------------
 function proContextFromState(state,club,league){
  if(!state||!Array.isArray(state.teams))return null;
  const id=Number(club);const team=state.teams[id];if(!team)return null;
  let lg=league;
  if(!lg){try{if(root.RBC27ProLeague?.state?.()===state)lg='nfl';else if(root.RBC27CFL?.state?.()===state)lg='cfl';else if(root.RBC27UFL?.state?.()===state)lg='ufl';}catch(_){}lg=lg||'nfl';}
  const L=lg==='nfl'?root.RBC27ProLeague:lg==='cfl'?root.RBC27CFL:root.RBC27UFL;
  return proContext(lg,L,state,id);
 }
 function buildProLineup(ctx,lab){
  const active=activePlayers(ctx),used=new Set(),out=[];
  function add(p){if(p&&p.raw&&!used.has(String(p.id))){used.add(String(p.id));out.push(p.raw);return true;}return false;}
  function sideStarter(side){
   const fid=lab.active?.[side],def=FORMATIONS[fid],form=lab.formations?.[fid];if(!def||!form)return null;
   for(const slot of def.slots){const p=starterForSlot(ctx,form,slot);if(p&&!used.has(p.id))return p;}
   return null;
  }
  for(let i=0;i<11;i++){const p=sideStarter('offense');if(!add(p))break;}
  for(let i=0;i<11;i++){const p=sideStarter('defense');if(!add(p))break;}
  const stForm=lab.formations?.['st'];
  const stDef=FORMATIONS.st;
  function stSlot(slotId){const slot=stDef.slots.find(s=>s.id===slotId);return stForm&&slot?starterForSlot(ctx,stForm,slot):null;}
  let k=stSlot('K'),p=stSlot('P');
  if(!k||used.has(k.id))k=active.find(x=>x.pos==='K'&&!used.has(x.id))||null;
  if(!p||used.has(p.id)||p.id===k?.id)p=active.find(x=>x.pos==='P'&&!used.has(x.id)&&x.id!==k?.id)||null;
  if(k)add(k);
  if(p)add(p);
  const rest=active.slice().sort((a,b)=>b.ovr-a.ovr||a.id.localeCompare(b.id));
  for(const x of rest){if(out.length>=24)break;add(x);}
  // Keep QB, K and P near the front compatibility order: the native engine scans by position, not order.
  return out.slice(0,24);
 }
 function proLineup(state,club){
  try{
   if(!state||!state.rbLineupLab)return undefined;
   const ctx=proContextFromState(state,club);if(!ctx)return undefined;
   const stored=readStoredLab(ctx,true);if(!stored)return undefined;
   ctx.lab=stored;refreshPlayers(ctx);
   sanitizeLab(ctx,stored,{fill:true,mode:'auto'});
   const list=buildProLineup(ctx,stored);
   return list.length?list:undefined;
  }catch(e){log('proLineup failed',e);return undefined;}
 }
 function proChem(state,club){
  try{
   const c=proContextFromState(state,club);if(!c||!state.rbLineupLab)return null;
   const lab=readStoredLab(c,true);if(!lab)return null;
   c.lab=lab;refreshPlayers(c);
   sanitizeLab(c,lab,{fill:true,mode:'auto'});
   return chemistryForLab(c,lab);
  }catch(_){return null;}
 }
 function proUnitBonus(state,club,unit){
  const chem=proChem(state,club);if(!chem)return 0;
  // Native teamRatings adds a unit bonus in its own rating points. Convert the 0-99 chemistry edge to that scale.
  const scale=unit==='special'?0.6:0.8;
  return chem.simOvr*scale;
 }
 function proSimBonus(state,club){
  const chem=proChem(state,club);if(!chem)return 0;
  return chem.simOvr*0.12+chem.xpPct*0.001;
 }
 function collegeCtxFromMaster(master){return collegeContext(master||root.RBC27?.master?.());}
 function rosterOverlap(ctx,items){
  if(!items||!items.length)return 0;
  const masterItems=listItems(ctx.master.gmlroster);const mapSet=new Set(masterItems),ids=new Set(),names=new Set();
  for(const m of masterItems){if(!m||m===-4)continue;try{ids.add(collegeStableId(m));}catch(_){}const n=(txt(nGet(m,'fname'))+' '+txt(nGet(m,'lname'))).trim()||txt(nGet(m,'name'));if(n)names.add(n);}
  let hits=0;
  for(const it of items){
   if(!it||it===-4)continue;
   if(mapSet.has(it)){hits++;continue;}
   let id='';try{id=collegeStableId(it);}catch(_){}
   const n=(txt(nGet(it,'fname'))+' '+txt(nGet(it,'lname'))).trim()||txt(nGet(it,'name'));
   if((id&&ids.has(id))||(n&&names.has(n)))hits++;
  }
  return hits;
 }
 function userStarterInfos(ctx,lab,side){
  const key=side==='defense'?'defense':'offense';const fid=lab.active?.[key],def=FORMATIONS[fid],form=lab.formations?.[fid];if(!def||!form)return [];
  const out=[];
  for(const slot of def.slots){
   const ids=Array.isArray(form[slot.id])?form[slot.id]:[];
   const p=ids.map(id=>playerById(ctx,id)).find(x=>x&&x.map&&!x.injured)||ids.map(id=>playerById(ctx,id)).find(x=>x&&x.map);
   if(p&&p.map)out.push(p);
  }
  return out;
 }
 function collegeStrength(roster,side){
  try{
   const m=root.RBC27?.master?.();if(!m||!m.gmlco_mode)return null;
   const ctx=collegeCtxFromMaster(m);if(!ctx.teamMap)return null;
   const rawItems=listItems(roster);if(!rawItems.length)return null;
   const overlap=rosterOverlap(ctx,rawItems);if(!overlap||overlap<Math.min(5,rawItems.length))return null;
   const lab=readStoredLab(ctx,true);if(!lab)return null;
   refreshPlayers(ctx);sanitizeLab(ctx,lab,{fill:true,mode:'auto'});
   const starters=userStarterInfos(ctx,lab,side);if(starters.length<5)return null;
   const mapMode=rawItems.some(x=>typeof x==='number'||(x&&typeof x==='object'&&nGet(x,'position')!==undefined&&nGet(x,'pos')===undefined));
   let sum=0,count=0;
   if(mapMode){for(const p of starters){sum+=collegeStrengthUnits(p.map);count++;}}
   else{
    const byName=new Map();for(const it of rawItems){const n=(txt(nGet(it,'fname'))+' '+txt(nGet(it,'lname'))).trim()||txt(nGet(it,'name'));if(n&&!byName.has(n))byName.set(n,it);}
    for(const p of starters){
     const it=byName.get(p.name);let units=collegeStrengthUnits(p.map);
     if(it&&nGet(it,'stars')!=null&&Number.isFinite(Number(nGet(it,'stars')))&&Number(nGet(it,'stars'))>0)units=clamp(Number(nGet(it,'stars')),0.5,5)*2;
     sum+=units;count++;
    }
   }
   if(!count)return null;
   const chem=chemistryForLab(ctx,lab);
   return clamp(round((sum/count)+chem.bonusStars*0.12,2),1,10);
  }catch(e){log('collegeStrength failed',e);return null;}
 }
 function collegeUnitRating(roster,side){
  try{
   const m=root.RBC27?.master?.();if(!m||!m.gmlco_mode)return null;
   const ctx=collegeCtxFromMaster(m);if(!ctx.teamMap)return null;
   const items=listItems(roster);if(!items.length)return null;
   const overlap=rosterOverlap(ctx,items);if(!overlap||overlap<Math.min(5,items.length))return null;
   const lab=readStoredLab(ctx,true);if(!lab)return null;
   refreshPlayers(ctx);sanitizeLab(ctx,lab,{fill:true,mode:'auto'});
   const starters=userStarterInfos(ctx,lab,side);if(starters.length<5)return null;
   let sum=0,count=0;for(const p of starters){sum+=nativeCollegeRating(p.map);count++;}
   return count?sum/count:null;
  }catch(e){log('collegeUnitRating failed',e);return null;}
 }
 function pickCollegePlayerByPosition(ctx,lab,posNum,ordinal){
  const want=clamp(Number(posNum)||1,1,11),ord=Math.max(1,Math.round(Number(ordinal)||1));
  const posMatch=n=>{const n2=clamp(Number(n)||1,1,11);if(want===9)return n2===9||n2===8;return n2===want;};
  const side=want<=5?'offense':want>=6&&want<=9?'defense':'special';
  let fid=lab.active?.[side];
  if(side==='special')fid='st';
  if(want===10||want===11){/* K and P appear in the ST formation */}
  const def=FORMATIONS[fid],form=lab.formations?.[fid];
  const ordered=[];const seen=new Set();
  function push(p){if(p&&p.map&&!p.reserve&&!seen.has(p.id)){seen.add(p.id);ordered.push(p);}}
  if(def&&form){
   for(const slot of def.slots){
    if(side==='special'&&want===10&&slot.slotPos!=='K')continue;
    if(side==='special'&&want===11&&slot.slotPos!=='P')continue;
    const p=starterForSlot(ctx,form,slot);
    if(p&&posMatch(p.posNum))push(p);
    if((side==='offense'||side==='defense')&&slot.slotPos!=='K'&&slot.slotPos!=='P'){
     // slot already handled; actual player position controls inclusion above
    }
   }
  }
  const active=activePlayers(ctx).filter(p=>posMatch(p.posNum)&&!p.injured);
  const rank=nativeRankMap(ctx);
  const rest=active.filter(p=>!seen.has(p.id)).sort((a,b)=>{
   const ra=rank.has(a.id)?rank.get(a.id):9999,rb=rank.has(b.id)?rank.get(b.id):9999;
   if(ra!==rb)return ra-rb;return b.ovr-a.ovr||a.id.localeCompare(b.id);
  });
  for(const p of rest)push(p);
  // Injured players are still selectable after all healthy players, matching native fallback behavior.
  if(ordered.length<ord){
   const late=activePlayers(ctx).filter(p=>posMatch(p.posNum)&&p.injured&&!seen.has(p.id)).sort((a,b)=>b.ovr-a.ovr);
   for(const p of late)push(p);
  }
  const hit=ordered[ord-1];return hit||undefined;
 }
 function rosterItemForPlayer(items,p){
  if(!items||!p)return undefined;
  let hit=items.find(it=>it===p.map);if(hit)return hit;
  hit=items.find(it=>{try{return collegeStableId(it)===p.id;}catch(_){return false;}});if(hit)return hit;
  return items.find(it=>((txt(nGet(it,'fname'))+' '+txt(nGet(it,'lname'))).trim()||txt(nGet(it,'name')))===p.name);
 }
 function pickGamePlayer(inst,other,position,ordinal,rosterArg){
  try{
   const m=root.RBC27?.master?.();if(!m||!m.gmlco_mode)return undefined;
   const ctx=collegeCtxFromMaster(m);if(!ctx.teamMap)return undefined;
   let items=null;
   if(rosterArg!=null&&rosterArg!==-4){
    items=listItems(rosterArg);if(!items.length)return undefined;
    const ov=rosterOverlap(ctx,items);if(!ov||ov<Math.min(5,items.length))return undefined; // opponent or non-user list
   }
   const lab=readStoredLab(ctx,true);if(!lab)return undefined;
   refreshPlayers(ctx);sanitizeLab(ctx,lab,{fill:true,mode:'auto'});
   const chosen=pickCollegePlayerByPosition(ctx,lab,position,ordinal);if(!chosen)return undefined;
   if(items){const hit=rosterItemForPlayer(items,chosen);return hit||undefined;}
   return chosen.map;
  }catch(e){log('pickGamePlayer failed',e);return undefined;}
 }
 function pickReturner(inst,other,rosterArg){
  try{
   const m=root.RBC27?.master?.();if(!m||!m.gmlco_mode)return undefined;
   const ctx=collegeCtxFromMaster(m);if(!ctx.teamMap)return undefined;
   const items=listItems(rosterArg);
   if(!items.length)return undefined;
   const ov=rosterOverlap(ctx,items);if(!ov||ov<Math.min(5,items.length))return undefined;
   const lab=readStoredLab(ctx,true);if(!lab)return undefined;
   refreshPlayers(ctx);sanitizeLab(ctx,lab,{fill:true,mode:'auto'});
   let p=null;const rid=lab.specialists?.kickReturner;
   if(rid){const x=playerById(ctx,rid);if(x&&x.map&&!x.reserve&&!x.injured)p=x;}
   if(!p){const kr=lab.formations?.st?.KR;if(Array.isArray(kr)){for(const id of kr){const x=playerById(ctx,id);if(x&&x.map&&!x.injured){p=x;break;}}}}
   if(!p)return undefined;
   const hit=rosterItemForPlayer(items,p);return hit||undefined;
  }catch(e){log('pickReturner failed',e);return undefined;}
 }
 function applyMatch(inst,other){
  try{
   const m=root.RBC27?.master?.();if(!m||!m.gmlco_mode||!m.gmlroster)return false;
   const ctx=collegeCtxFromMaster(m);if(!ctx.teamMap)return false;
   const lab=readStoredLab(ctx,true);if(!lab)return false;
   refreshPlayers(ctx);sanitizeLab(ctx,lab,{fill:true,mode:'auto'});
   return applyCollegeNative(ctx);
  }catch(e){log('applyMatch failed',e);return false;}
 }
 function xpContextForMap(map,abilityId){
  try{
   const m=root.RBC27?.master?.();if(!m||!m.gmlco_mode||!map)return null;
   const ctx=collegeCtxFromMaster(m);if(!ctx.teamMap)return null;
   const roster=listItems(m.gmlroster);let rosterHas=false;try{const mid=collegeStableId(map);rosterHas=roster.some(x=>x===map||collegeStableId(x)===mid);}catch(_){}if(!rosterHas)return null;
   const lab=readStoredLab(ctx,true);if(!lab)return null;
   refreshPlayers(ctx);sanitizeLab(ctx,lab,{fill:true,mode:'auto'});
   const id=collegeStableId(map);const p=playerById(ctx,id)||ctx.players.find(x=>x.raw===map)||null;if(!p)return null;
   const prof=profileFor(ctx,p),profT=TRAITS.xfactor,traits=traitInfo(ctx,p,prof);
   // Development trait drives the 1.0x/1.5x/2.0x/3.0x XP multiplier; active Gamebreaker status maps to X-Factor too.
   const chem=chemistryForLab(ctx,lab);
   return {playerId:p.id,playerName:p.name,teamUid:ctx.teamUid,devTrait:traits.devTrait,tier:traits.id,
    multiplier:TIER_MULT[traits.id]||1,xpMultiplier:TIER_MULT[traits.id]||1,chemistry:chem.score,xpPct:chem.xpPct,chemFactor:1+chem.xpPct/100,
    morale:moraleInfo(ctx,p).value,moralePct:moraleInfo(ctx,p).pct,moraleFactor:1+moraleInfo(ctx,p).pct/100,chemistryPct:chem.xpPct};
  }catch(e){return null;}
 }

 function reorderInternal(ctx,formId,slotId,pid,dir){
  const def=FORMATIONS[formId],form=ctx.lab?.formations?.[formId];if(!def||!form)return {ok:false,reason:'invalid-slot'};
  const slot=def.slots.find(s=>s.id===slotId);if(!slot)return {ok:false,reason:'invalid-slot'};
  const arr=form[slotId]||[];const i=arr.findIndex(id=>String(id)===String(pid));if(i<0)return {ok:false,reason:'not-in-slot'};
  const j=i+(Number(dir)<0?-1:1);if(j<0||j>=arr.length)return {ok:false,reason:'edge'};
  const tmp=arr[i];arr[i]=arr[j];arr[j]=tmp;
  const key=syncSpecialistFromSlot(ctx,ctx.lab,formId,slotId);if(key)applySpecialistMappings(ctx,ctx.lab,key);
  sanitizeLab(ctx,ctx.lab,{fill:true,mode:'auto'});syncCtx(ctx);return {ok:true};
 }
 function psAvailable(ctx){
  if(!ctx)return false;
  if(ctx.kind==='pro')return ctx.league==='nfl'&&!!(root.RBC27DynastyIntel||root.RBC27FrontOfficeCore);
  return true;
 }
 function setCollegeReserveInternal(ctx,pid,reserve){
  const p=playerById(ctx,pid);if(!p||!p.map)return {ok:false,reason:'missing-player'};
  nSet(p.map,'rb_reserve',!!reserve);nSet(p.map,'redshirt',false);
  if(!reserve)nSet(p.map,'backup',true);
  refreshPlayers(ctx);sanitizeLab(ctx,ctx.lab,{fill:true,mode:'auto'});syncCtx(ctx);
  return {ok:true,reserve:!!reserve};
 }
 function proPSAction(ctx,action,pid){
  if(ctx.kind!=='pro'||ctx.league!=='nfl')return {ok:false,reason:'not-supported'};
  const s=ctx.state,I=root.RBC27DynastyIntel;
  if(!s||!I)return {ok:false,reason:'no-front-office'};
  const club=ctx.club;let res={ok:false,reason:'unavailable'};
  try{
   if(action==='promote'&&I.promotePracticeSquad)res=I.promotePracticeSquad(s,club,pid,{});
   else if(action==='demote'&&I.demoteToPracticeSquad)res=I.demoteToPracticeSquad(s,club,pid);
   else if(action==='sign'&&I.signPracticeSquad)res=I.signPracticeSquad(s,club,pid);
  }catch(e){res={ok:false,reason:String(e&&e.message||e)};}
  if(res&&res.ok){refreshPlayers(ctx);sanitizeLab(ctx,ctx.lab,{fill:true,mode:'auto'});syncCtx(ctx);}
  return res||{ok:false,reason:'unavailable'};
 }
 function psList(ctx){
  if(ctx.kind==='pro'){
   if(ctx.league!=='nfl')return [];
   try{const I=root.RBC27DynastyIntel?.ensure?.(ctx.state);return (I?.practiceSquad?.[ctx.club]||[]).slice();}catch(_){return [];}
  }
  return ctx.players.filter(p=>p.reserve);
 }
 function psMarket(ctx){
  if(ctx.kind!=='pro'||ctx.league!=='nfl')return [];
  const s=ctx.state,FO=root.RBC27FrontOffice;const listed=new Set((s.teams||[]).flat().filter(Boolean).map(p=>p.id));
  const ps=new Set(psList(ctx).map(p=>p.id));
  return (s.market||[]).filter(p=>p&&!p.retired&&Number(p.years)>0&&!p.rbPracticeSquad&&!listed.has(p.id)&&!ps.has(p.id)&&Number(p.age)<=26&&Number(p.ovr)>=50&&Number(p.ovr)<=76)
   .sort((a,b)=>num(b.ovr,0)-num(a.ovr,0)||num(a.age,99)-num(b.age,99)||a.id-b.id);
 }

 // ---- presentation helpers --------------------------------------------------
 function leagueLabel(ctx){return ctx.league==='nfl'?'NFL':ctx.league==='cfl'?'CFL':ctx.league==='ufl'?'UFL':ctx.league==='hs'?'HIGH SCHOOL':'COLLEGE';}
 function teamInfo(ctx){
  if(ctx._teamInfo)return ctx._teamInfo;
  let info={name:'Team',short:'TEAM',primary:'#1e3a8a',secondary:'#ffd166',accent:'#ffd166',logo:null,logoPending:false};
  try{
   if(ctx.kind==='college'){
    const t=ctx.teamMap||{};const name=txt(nGet(t,'name'),ctx.league==='hs'?'Varsity':'College Team');
    const initials=name.split(/\s+/).filter(Boolean).map(w=>w[0]).join('').slice(0,3).toUpperCase()||'TEAM';
    info={name,short:txt(nGet(t,'abbr')||nGet(t,'code')||nGet(t,'short_name'),initials),primary:colour(nGet(t,'colshirt'),'#1e3a8a'),secondary:colour(nGet(t,'colhelmet'),'#eab308'),accent:colour(nGet(t,'coltertiary'),'#ffd166'),logo:null,logoPending:false};
    if(info.primary===info.secondary)info.secondary=colour(nGet(t,'colpants'),'#f8fafc');
   }else if(ctx.league==='nfl'){
    let club=null;try{club=root.RBC27Franchise?.club?.(ctx.club)||null;}catch(_){}
    const name=club?(txt(club.name)+' '+txt(club.mascot)).trim():('Club '+(ctx.club+1));
    const short=String(club?.code||('C'+ctx.club)).replace(/^\$/,'').slice(0,3).toUpperCase();
    let logo=null;const FM=root.RBC27FranchiseMatch;const uid=900000+ctx.club;
    try{if(FM?.logoUrl)logo=FM.logoUrl(uid)||null;}catch(_){}
    info={name,short,primary:colour(club?.primary,'#1d4ed8'),secondary:colour(club?.secondary,'#ffd166'),accent:colour(club?.secondary,'#ffd166'),logo,logoPending:false};
    if(!logo&&FM?.logoUrlReady){info.logoPending=true;try{FM.logoUrlReady(uid).then(u=>{if(u){info.logo=u;info.logoPending=false;if(S&&S.ctx===ctx){const img=doc()?.querySelector?.('.rbu-lineup-logo img[data-logo="team"]');if(img)img.src=u;}}}).catch(()=>{});}catch(_){}}
   }else{
    let team=null;try{team=ctx.L?.club?.(ctx.club)||ctx.L?.team?.(ctx.club);}catch(_){}
    const name=team?(txt(team.name)+' '+txt(team.mascot)).trim():('Club '+(ctx.club+1));
    const code=String(team?.code||('C'+ctx.club)).replace(/^\$/,'');
    let logo=null;
    try{logo=root.RBC27Logos?.url?.({code:team?.code||code,name:team?.name||name,mascot:team?.mascot||'',primary:colour(team?.primary,'#1d4ed8'),secondary:colour(team?.secondary,'#ffd166')})||null;}catch(_){}
    info={name,short:code.slice(0,4).toUpperCase(),primary:colour(team?.primary,'#1d4ed8'),secondary:colour(team?.secondary,'#ffd166'),accent:colour(team?.secondary,'#ffd166'),logo,logoPending:false};
   }
  }catch(_){}
  ctx._teamInfo=info;return info;
 }
 function recordFor(ctx){
  try{
   if(ctx.kind==='pro'){
    const s=ctx.state;const r=(s.records&&(s.records[ctx.club]||s.records[String(ctx.club)]))||(s.standings&&(s.standings[ctx.club]||s.standings[String(ctx.club)]))||null;
    if(r){const w=r.w??r.wins??r.win,l=r.l??r.losses??r.loss,t=r.t??r.ties??r.tie;if(Number.isFinite(Number(w))&&Number.isFinite(Number(l)))return Number(w)+'-'+Number(l)+(Number(t)?'-'+Number(t):'');}
    return '';
   }
   const t=ctx.teamMap||{};const w=nGet(t,'wins')??nGet(t,'win')??nGet(t,'w');const l=nGet(t,'losses')??nGet(t,'loss')??nGet(t,'l');
   if(Number.isFinite(Number(w))&&Number.isFinite(Number(l))&&w!==undefined&&l!==undefined)return Number(w)+'-'+Number(l);
  }catch(_){}
  return '';
 }
 function seasonLabel(ctx){
  if(ctx.kind==='college'){const m=ctx.master||{};const y=num(m.gmlyear,1),w=num(m.gmlweek,1);return 'YEAR '+y+' · WEEK '+w;}
  const s=ctx.state||{};const ph=txt(s.phase,'season');const year=num(s.year,2026),week=num(s.week,0);
  return year+' SEASON · '+(ph==='season'?('WEEK '+week):ph.toUpperCase());
 }
 function portraitUrl(ctx,p){
  if(!ctx._portraits)ctx._portraits=new Map();
  const key=String(p.id)+'|'+p.skin+'|'+Math.round(num(p.age,20));
  if(ctx._portraits.has(key))return ctx._portraits.get(key);
  let url=null;
  try{
   const FS=root.RBUFaceScans,d=doc();if(!FS?.pixelsFor||!d?.createElement)return null;
   const pid=p.abilityId||root.RBUPlayerAbilities?.nativePlayerId?.({gmlpmap:p.raw})||p.id;
   const px=(FS.rosterPixels||FS.pixelsFor)(pid,{skin:p.skin,age:num(p.age,20),name:p.name,position:ctx.kind==='college'?collegeGroup(p.posNum):p.pos});
   if(!px)return null;const w=FS.rosterPixels?35:27,h=FS.rosterPixels?37:33,c=d.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');const im=g.createImageData(w,h);im.data.set(px);
   // Resolve native jersey masks on our copy, keeping the cached face reusable.
   const info=teamInfo(ctx),d8=im.data;
   const palette=[info.primary,info.secondary,info.accent].map(hex=>parseInt(hex.slice(1),16));
   for(let i=0;i<d8.length;i+=4){
    const rgb=(d8[i]<<16)|(d8[i+1]<<8)|d8[i+2];
    const tint=rgb===0x00ff00?palette[0]:rgb===0xff00ff?palette[1]:rgb===0xff0000?palette[2]:null;
    if(tint!==null){d8[i]=tint>>16;d8[i+1]=(tint>>8)&255;d8[i+2]=tint&255;}
   }
   g.putImageData(im,0,0);url=c.toDataURL('image/png');
  }catch(_){url=null;}
  ctx._portraits.set(key,url);return url;
 }
 function traitBadgeHtml(tr){
  return '<span class="rbu-trait rbu-trait-'+tr.id+'" title="'+esc(tr.name+' development · XP ×'+tr.mult.toFixed(1))+'" data-trait="'+tr.id+'">'+(tr.id==='xfactor'?'<span class="rbu-xf-flash">XF</span>':tr.icon)+' <em>'+esc(tr.label)+'</em></span>';
 }
 function topAbility(ctx,p,prof){
  if(prof?.gamebreaker){let name='GAMEBREAKER';try{const g=prof.gamebreaker;if(g&&typeof g==='object')name=abilityName(g.ability||g.id||g.name||'gamebreaker');else if(typeof g==='string')name=abilityName(g);}catch(_){}
   return {text:name,kind:'xfactor'};}
  const a=prof?.abilities?.[0];if(!a)return null;
  const nm=abilityName(a.ability||a.id||a);return {text:nm,kind:a.tier||'ability',tier:a.tier||''};
 }
 function statusChips(ctx,p,fatigueOnly){
  const chips=[];const mor=moraleInfo(ctx,p);
  if(p.injured)chips.push('<span class="rbu-chip rbu-chip-inj">INJ'+(p.injuryWeeks?' '+p.injuryWeeks+'W':'')+'</span>');
  const fat=clamp(p.fatigue,0,100);if(fat>=20)chips.push('<span class="rbu-chip '+(fat>=55?'rbu-chip-fat':'rbu-chip-tired')+'">FAT '+Math.round(fat)+'%</span>');
  if(!fatigueOnly&&mor.pct!==0)chips.push('<span class="rbu-chip '+(mor.pct>0?'rbu-chip-good':'rbu-chip-bad')+'">MOR '+(mor.pct>0?'+':'')+mor.pct+'%</span>');
  if(!fatigueOnly&&p.reserve)chips.push('<span class="rbu-chip rbu-chip-res">'+esc(p.reserveKind||'RESERVE')+'</span>');
  return chips.join('');
 }
 function posColor(pos){
  const s=posSide(pos);return s==='offense'?'off':s==='defense'?'def':'st';
 }

 function proDevelopMult(state, raw){
  try{
   if(!state||!state.rbLineupLab||!raw)return 1;
   const ctx=proContextFromState(state,state.user);if(!ctx)return 1;
   const stored=readStoredLab(ctx,true);if(!stored)return 1;
   ctx.lab=stored;refreshPlayers(ctx);
   const p=playerById(ctx,String(raw.id));if(!p||p.reserve)return 1;
   const prof=profileFor(ctx,p),tr=traitInfo(ctx,p,prof),chem=chemistryForLab(ctx,stored),mor=moraleInfo(ctx,p);
   return clamp(round(tr.mult*(1+chem.xpPct/100)*(1+mor.pct/100),2),0.5,4.2);
  }catch(_){return 1;}
 }
 // ---- UI session ------------------------------------------------------------
 let S=null, dragPayload=null;
 function canEdit(){return !!(S&&!S.opts.locked&&!S.opts.readOnly);}
 function currentFormation(ctx,lab){
  if(!lab)return 'off_11';
  if(S?.tab==='defense')return lab.active?.defense||'def_base';
  if(S?.tab==='special')return 'st';
  if(S?.tab==='specialists')return 'st';
  return lab.active?.offense||'off_11';
 }
 function liveCtx(){
  if(!S)return null;const c=S.ctx;
  try{
   if(c.kind==='pro'){
    let st=null;try{st=c.L?.state?.();}catch(_){}
    if(!st||!Array.isArray(st.teams)||!st.teams[c.club])st=c.state;
    if(!st||!Array.isArray(st.teams)||!st.teams[c.club])return null;
    c.state=st;c.C=c.C||root.RBC27FranchiseCore;
    const lab=st.rbLineupLab?.clubs?.[String(c.club)];
    if(lab&&lab.formations)c.lab=lab;
    if(!c.lab||!c.lab.formations)return null;
    refreshPlayers(c);return c;
   }
   const m=root.RBC27?.master?.()||c.master;if(!m)return null;
   c.master=m;const lab=readStoredLab(c,true);if(lab&&lab.formations)c.lab=lab;
   if(!c.lab||!c.lab.formations)return null;
   refreshPlayers(c);return c;
  }catch(_){return null;}
 }
 function teardown(s){
  if(!s)return;
  if(s.toastTimer){try{clearTimeout(s.toastTimer);}catch(_){}s.toastTimer=null;}
  if(s.el&&s.el.parentNode&&s.mode==='dialog'){try{s.el.parentNode.removeChild(s.el);}catch(_){}}
  if(S===s)S=null;
  if(!s.closedHook){s.closedHook=true;try{s.opts.onClose?.();}catch(_){}}
 }
 function closeSession(){
  if(!S)return false;const s=S;const dlg=s.el;
  if(s.mode==='dialog'&&dlg){try{if(dlg.open&&typeof dlg.close==='function')dlg.close();}catch(_){}teardown(s);}
  else{teardown(s);}
  return true;
 }
 function open(opts){
  opts=opts||{};
  if(S){const prev=S;if(prev.mode==='dialog'&&prev.el){try{if(prev.el.open)prev.el.close();}catch(_){}teardown(prev);}else teardown(prev);}
  let ctx=opts.context||null;
  if(!ctx){try{ctx=candidateContext(opts);}catch(e){ctx=null;}}
  if(!ctx)return false;
  try{
   if(ctx.kind==='pro'){ctx.state=(ctx.L&&typeof ctx.L.state==='function'?ctx.L.state():null)||ctx.state;ctx.C=ctx.C||root.RBC27FranchiseCore;}
   ensureLab(ctx,{sync:true});
  }catch(e){log('open failed',e);return false;}
  S={ctx,opts,tab:opts.tab||'offense',view:opts.view||'field',selected:null,moving:null,toast:null,mode:'dialog',el:null,shell:null};
  if(opts.headless)return true;
  const d=doc();if(!d||!d.body)return true;
  const dlg=d.createElement('dialog');dlg.className='rbu-lineup-pixel';
  const embedded=!!opts.embedded;
  if(embedded){dlg.className+=' rbu-lineup-dialog-embed';}
  dlg.setAttribute('aria-label','Lineup Lab');
  dlg.innerHTML='<div class="rbu-lineup-shell" data-shell role="document"></div>';
  d.body.appendChild(dlg);S.el=dlg;S.shell=dlg.querySelector('[data-shell]');
  bindEvents(dlg);render();
  try{if(!embedded&&typeof dlg.showModal==='function')dlg.showModal();else if(typeof dlg.show==='function')dlg.show();}catch(_){dlg.setAttribute('open','');}
  return true;
 }
 function renderInto(host,opts){
  if(!host)return false;opts=Object.assign({},opts||{},{});
  let ctx=opts.context||null;
  if(!ctx){try{ctx=candidateContext({embedded:true,state:opts.state,league:opts.league,embedded:true});}catch(e){ctx=null;}}
  if(!ctx)return false;
  try{ensureLab(ctx,{sync:opts.sync!==false});}catch(e){log('renderInto failed',e);return false;}
  if(S&&S.mode==='embed'&&S.el){teardown(S);}
  S={ctx,opts:Object.assign({embedded:true},opts),tab:opts.tab||'offense',view:opts.view||'field',selected:null,moving:null,toast:null,mode:'embed',el:host,shell:null};
  host.innerHTML='<div class="rbu-lineup-shell rbu-lineup-embed" data-shell role="region" aria-label="Lineup Lab"></div>';
  S.shell=host.querySelector('[data-shell]');bindEvents(host);render();return true;
 }
 function canOpen(){try{return !!candidateContext();}catch(_){return false;}}
 function isOpen(){return !!(S&&S.mode==='dialog'&&S.el&&(S.el.open===undefined||S.el.open));}
 function say(msg,kind){
  if(!S)return;S.toast={msg:String(msg||''),kind:kind||'ok'};
  if(S.headless)return;
  if(S.toastTimer){try{clearTimeout(S.toastTimer);}catch(_){}S.toastTimer=null;}
  S.toastTimer=setTimeout(()=>{if(!S)return;S.toast=null;const t=S.shell?.querySelector?.('.rbu-lineup-toast');if(t){t.textContent='';t.className='rbu-lineup-toast';}S.toastTimer=null;},3600);
 }
 function guard(){if(!canEdit()){say('VIEW ONLY — YOUR ROLE CANNOT EDIT THE DEPTH CHART','warn');render();return false;}return true;}
 function psTabAvailable(ctx){return psAvailable(ctx);}
 function tabDefs(ctx){
  const tabs=[{id:'offense',label:'OFFENSE'},{id:'defense',label:'DEFENSE'},{id:'special',label:'SPECIAL TEAMS'},{id:'specialists',label:'SPECIALISTS'}];
  if(psTabAvailable(ctx))tabs.push({id:'ps',label:ctx.kind==='pro'?'PRACTICE SQUAD':'RESERVES / REDSHIRTS'});
  return tabs;
 }
 function displayPosFor(ctx,p){return displayPos(ctx.kind,p.pos);}
 function playerPosLabel(ctx,p){return ctx.kind==='pro'?displayPos('pro',p.pos):displayPos('college',p.posNum);}

 // ---- cards -----------------------------------------------------------------
 function cardHtml(ctx,lab,p,opts){
  opts=opts||{};const prof=profileFor(ctx,p),tr=traitInfo(ctx,p,prof),ab=topAbility(ctx,p,prof),url=portraitUrl(ctx,p);
  const num=numberFor(ctx,p),inj=p.injured,editable=canEdit();
  const signature=prof.abilities?.find(a=>root.RBUAbilityRegistry?.get?.(a.ability)?.signature);
  const mark=signature?'<span class="skill-mark" title="'+esc(abilityName(signature.ability))+'">◆</span>':'';
  const legal=opts.slot?slotFit(ctx,opts.slot,p)>=0:true;
  const face=url?'<img src="'+esc(url)+'" alt="" draggable="false">':'<span class="rbu-lineup-face-fallback">'+esc(String(p.name||'?').split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase()||'?')+'</span>';
  return '<div class="rbu-lineup-card pos-'+posColor(displayPosFor(ctx,p))+' trait-'+tr.id+(inj?' is-injured':'')+(legal?'':' is-outofpos')+'" role="button" tabindex="0" data-act="profile" data-player="'+esc(p.id)+'" data-drag-player="'+esc(p.id)+'" draggable="'+(editable?'true':'false')+'"'+(opts.formId?' data-drag-form="'+esc(opts.formId)+'"':'')+(opts.slot?' data-drag-slot="'+esc(opts.slot.id)+'"':'')+' aria-label="'+esc(p.name+', '+playerPosLabel(ctx,p)+', '+p.ovr+' overall, '+tr.name)+'">'+
   '<div class="rbu-lineup-card-head"><span class="lineup-rating '+(p.ovr>=90?'ovr-elite':p.ovr>=80?'ovr-good':'ovr-base')+'" aria-label="Overall '+p.ovr+'">'+p.ovr+'</span><span class="rbu-lineup-face">'+face+'</span>'+mark+'<span class="rbu-lineup-jersey">#'+num+'</span><span class="rbu-lineup-pos">'+esc(playerPosLabel(ctx,p))+'</span></div>'+
   '<div class="rbu-lineup-card-name" title="'+esc(p.name)+'">'+esc(jerseyName(p.name))+'</div>'+
   '<div class="rbu-lineup-card-ovr"><b>'+p.ovr+'</b> OVR <span class="rbu-lineup-nat">'+esc(ctx.kind==='college'?playerPosLabel(ctx,p):p.pos)+'</span></div>'+
   '<div class="rbu-lineup-card-tags">'+traitBadgeHtml(tr)+'<span class="rbu-xp">XP ×'+tr.mult.toFixed(1)+'</span></div>'+
   (ab?'<div class="rbu-lineup-ability'+(ab.kind==='xfactor'?' is-xf':'')+'" title="'+esc(ab.text)+'">'+esc(ab.text)+'</div>':'<div class="rbu-lineup-ability is-none">NO ABILITY</div>')+
   '<div class="rbu-lineup-chips">'+statusChips(ctx,p)+'</div>'+
   '</div>';
 }
 function backupRowHtml(ctx,lab,p,opts){
  const prof=profileFor(ctx,p),tr=traitInfo(ctx,p,prof),editable=canEdit();
  return '<div class="rbu-lineup-backup-row'+(p.injured?' is-injured':'')+'" role="button" tabindex="0" data-act="profile" data-player="'+esc(p.id)+'" data-drag-player="'+esc(p.id)+'" data-drag-form="'+esc(opts.formId)+'" data-drag-slot="'+esc(opts.slotId)+'" data-drag-depth="'+opts.depthIndex+'" data-backup-row data-drop-form="'+esc(opts.formId)+'" data-drop-slot="'+esc(opts.slotId)+'" data-depth-index="'+opts.depthIndex+'" draggable="'+(editable?'true':'false')+'">'+
   '<span class="bk-depth">'+opts.depthIndex+'</span><span class="bk-pos">'+esc(playerPosLabel(ctx,p))+'</span><b class="bk-name" title="'+esc(p.name)+'">'+esc(jerseyName(p.name))+'</b><span class="bk-ovr">'+p.ovr+'</span>'+
   (tr.id!=='normal'?'<span class="bk-trait rbu-bk-'+tr.id+'" title="'+esc(tr.name)+'">'+tr.icon+'</span>':'')+
   (p.injured?'<span class="bk-inj">INJ</span>':'')+
   (editable?'<span class="bk-btns"><button type="button" data-act="depth-up" data-player="'+esc(p.id)+'" data-form="'+esc(opts.formId)+'" data-slot="'+esc(opts.slotId)+'" title="Move up in depth">▲</button><button type="button" data-act="depth-down" data-player="'+esc(p.id)+'" data-form="'+esc(opts.formId)+'" data-slot="'+esc(opts.slotId)+'" title="Move down in depth">▼</button></span>':'')+
   '</div>';
 }
 // Coordinates are presentation only. Each row is a depth band from the line.
 function boardPos(slot,fid){
  const id=slot.id,side=FORMATIONS[fid].side;
  const columns=(ids,xs)=>xs[ids.indexOf(id)];
  const row=(x,y,mx=x,my=y)=>({x,y,mx,my});
  if(side==='offense'){
   const line=columns(['LT','LG','C','RG','RT'],[-2,-1,0,1,2]);
   if(line!=null)return row(50+line*11,0,50+line*19.5,1);
   if(id==='QB')return row(50,1,50,2);
   if(id==='RB')return row(fid==='off_third'?37:63,1.16,fid==='off_third'?24:76,2.16);
   if(id==='RB1')return row(50,2,25,2.28);
   if(id==='RB2')return row(63,1.48,75,2.28);
   if(id==='WR1')return row(6,0,11,0);
   if(id==='WR2')return row(94,.14,89,0);
   if(id==='TE'||id==='TE1')return row(83,0,70,0);
   if(id==='TE2')return row(17,fid==='off_power'?0:.16,30,0);
   if(fid==='off_empty'){
    if(id==='WR3')return row(28,1.05,50,0);
    return id==='SLOT1'?row(17,.16,30,0):row(83,.16,70,0);
   }
   return row(17,.16,30,0);
  }
  if(side==='defense'){
   const front=FORMATIONS[fid].slots.filter(s=>s.slotPos==='DL');
   if(front.includes(slot)){
    const offset=front.indexOf(slot)-(front.length-1)/2;
    return row(50+offset*(front.length===3?17:13),0,50+offset*19,0);
   }
   if(id==='FS'||id==='SS')return row(fid==='def_goal'?50:id==='FS'?32:68,2,fid==='def_goal'?50:id==='FS'?29:71,2.2);
   if(id==='CB1'||id==='CB2')return row(id==='CB1'?7:93,.32,id==='CB1'?11:89,fid==='def_34'?0:1.12);
   if(id==='CB3'||id==='CB4')return row(id==='CB3'?22:78,1.06,id==='CB3'?30:70,1.12);
   const lbs=FORMATIONS[fid].slots.filter(s=>s.slotPos==='LB');
   const off=lbs.indexOf(slot)-(lbs.length-1)/2;
   return row(50+off*16,1,fid==='def_34'?50+off*25:fid==='def_nickel'?(id==='WLB'?50:70):50+off*19,1.12);
  }
  return row(...({K:[31,1],P:[69,1],LS:[50,0],GUNNER:[12,0],KR:[33,2],PR:[67,2]})[id]);
 }
 function jerseyName(name){
  const parts=String(name).trim().split(/\s+/);
  if(parts.length<2)return name;
  const last=parts.pop();
  return parts[0][0]+'. '+(/^(jr\.?|sr\.?|II|III|IV)$/i.test(last)?parts.at(-1)+' ':'')+last;
 }
 function slotHtml(ctx,lab,formId,slot){
  const form=lab.formations?.[formId]||{};const arr=Array.isArray(form[slot.id])?form[slot.id]:[];
  const starter=starterForSlot(ctx,form,slot);const backups=arr.filter(id=>!starter||String(id)!==String(starter.id)).map(id=>playerById(ctx,id)).filter(Boolean);
  const specKey=SLOT_SPECIALIST[formId]?.[slot.id];const forced=specKey&&starter&&lab.specialists?.[specKey]===starter.id;
  const moving=S&&S.moving,pos=boardPos(slot,formId);
  const specShort=forced?(SPEC_BY_KEY[specKey]?.short||''):'',ord=Math.round(pos.y)+1;
  return '<div class="rbu-lineup-slot'+(moving?' is-moving':'')+(specKey?' has-specialty':'')+'" style="--sx:'+pos.x+'%;--sy:'+pos.y+';--mx:'+pos.mx+'%;--my:'+pos.my+';--ord:'+ord+'" data-form="'+esc(formId)+'" data-slot="'+esc(slot.id)+'" data-drop-form="'+esc(formId)+'" data-drop-slot="'+esc(slot.id)+'">'+
   '<div class="rbu-lineup-slot-label">'+esc(slot.label)+(specShort&&specShort.toUpperCase()!==String(slot.label).toUpperCase()?' <i>'+esc(specShort)+'</i>':'')+'</div>'+
   (starter?cardHtml(ctx,lab,starter,{formId,slot}):'<div class="rbu-lineup-empty" data-act="empty-slot" data-form="'+esc(formId)+'" data-slot="'+esc(slot.id)+'"><b>EMPTY</b><span>DROP / TAP</span></div>')+
   '<div class="rbu-lineup-backups">'+backups.map((p,i)=>backupRowHtml(ctx,lab,p,{formId,slotId:slot.id,depthIndex:i+1})).join('')+'</div>'+
   '</div>';
 }
 function fieldHtml(ctx,lab){
  const fid=currentFormation(ctx,lab),def=FORMATIONS[fid];if(!def)return '';
  // Keep the simulation's formation and assignment order intact.
  const order=['LT','LG','C','RG','RT','TE','TE1','SLOT1','WR1','RB','RB1','QB','RB2','WR3','SLOT2','TE2','WR4','WR5','WR2'];
  const slots=def.slots.slice();
  if(def.side==='offense')slots.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));
  const info=teamInfo(ctx),short=esc(String(info.short||'TEAM').slice(0,4));
  const marks=[];
  for(let i=1;i<=9;i++){const yard=50-Math.abs(i-5)*5;marks.push('<div class="rbu-lineup-yard" style="top:'+(i*10)+'%"><span>'+(yard===50?'50':yard)+'</span></div>');}
  return '<div class="rbu-lineup-field-wrap"><div class="rbu-lineup-field lineup-board field-'+esc(def.side)+'" data-field="'+esc(fid)+'" aria-label="'+esc(def.label+' formation')+'">'+
   '<div class="rbu-lineup-endzone ez-top">'+esc(def.label)+'</div>'+marks.join('')+
   slots.map(slot=>slotHtml(ctx,lab,fid,slot)).join('')+
   '<div class="rbu-lineup-endzone ez-bottom">'+short+' · '+esc(def.short)+'</div></div></div>';
 }
 function posSort(ctx,p){
  if(ctx.kind==='pro'){const i=PRO_POSITIONS.indexOf(p.pos);return i<0?99:i;}
  return {QB:0,RB:1,WR:2,TE:3,OL:4,DL:5,LB:6,DB:7,K:8,P:9}[collegeGroup(p.posNum)]??50;
 }
 function sortedPlayers(ctx,list){return list.slice().sort((a,b)=>posSort(ctx,a)-posSort(ctx,b)||b.ovr-a.ovr||a.name.localeCompare(b.name)||a.id.localeCompare(b.id));}
 function listHtml(ctx,lab){
  const fid=currentFormation(ctx,lab),def=FORMATIONS[fid],form=lab.formations?.[fid]||{};const editable=canEdit();
  let depth='<div class="rbu-lineup-depth-list">';
  for(const slot of def.slots){
   const starter=starterForSlot(ctx,form,slot);const arr=Array.isArray(form[slot.id])?form[slot.id]:[];
   depth+='<div class="rbu-lineup-depth-row"><div class="rbu-lineup-depth-slot"><b>'+esc(slot.label)+'</b><span>'+esc(slot.slotPos)+'</span></div><div class="rbu-lineup-depth-players">';
   if(!starter)depth+='<span class="rbu-lineup-depth-empty">EMPTY</span>';
   let dn=0;const seen=new Set();
   if(starter){seen.add(String(starter.id));dn++;depth+='<div class="rbu-lineup-depth-player is-starter" role="button" tabindex="0" data-act="profile" data-player="'+esc(starter.id)+'"><em>'+dn+'</em><b>'+esc(starter.name)+'</b><span>'+esc(playerPosLabel(ctx,starter))+'</span><span>'+starter.ovr+' OVR</span>'+statusChips(ctx,starter,true)+'</div>';}
   for(const p of arr.map(id=>playerById(ctx,id)).filter(Boolean)){
    if(seen.has(String(p.id)))continue;seen.add(String(p.id));dn++;
    depth+='<div class="rbu-lineup-depth-player" role="button" tabindex="0" data-act="profile" data-player="'+esc(p.id)+'"><em>'+dn+'</em><b>'+esc(p.name)+'</b><span>'+esc(playerPosLabel(ctx,p))+'</span><span>'+p.ovr+' OVR</span>'+statusChips(ctx,p,true)+(editable?'<button type="button" class="rbu-lineup-mini" data-act="depth-up" data-player="'+esc(p.id)+'" data-form="'+esc(fid)+'" data-slot="'+esc(slot.id)+'" title="Move up">▲</button><button type="button" class="rbu-lineup-mini" data-act="depth-down" data-player="'+esc(p.id)+'" data-form="'+esc(fid)+'" data-slot="'+esc(slot.id)+'" title="Move down">▼</button>':'')+'</div>';
   }
   depth+='</div></div>';
  }
  depth+='</div>';
  const all=sortedPlayers(ctx,ctx.players.filter(p=>!p.reserve)).concat(ctx.players.filter(p=>p.reserve).sort((a,b)=>a.name.localeCompare(b.name)));
  let rows='';
  for(const p of all){
   const prof=profileFor(ctx,p),tr=traitInfo(ctx,p,prof),ab=topAbility(ctx,p,prof),mor=moraleInfo(ctx,p);
   const loc=locatePlayer(ctx,lab,p.id);
   const path=loc?FORMATIONS[loc.formId].short+' · '+loc.slot.label+' #'+(loc.index+1):(p.reserve?(p.reserveKind||'RESERVE'):'BENCH');
   rows+='<tr class="rbu-lineup-roster-row pos-'+posColor(displayPosFor(ctx,p))+(loc?' is-in-lineup':'')+'" data-act="profile" data-player="'+esc(p.id)+'" tabindex="0"><td class="num">#'+numberFor(ctx,p)+'</td><td class="nm"><b>'+esc(p.name)+'</b>'+statusChips(ctx,p,true)+'</td><td>'+esc(playerPosLabel(ctx,p))+'</td><td class="ovr"><b>'+p.ovr+'</b></td><td>'+traitBadgeHtml(tr)+'</td><td class="ab">'+esc(ab?ab.text:'—')+'</td><td>'+(mor.pct>0?'+':'')+mor.pct+'%</td><td>'+path+'</td><td><button type="button" class="rbu-lineup-btn-mini" data-act="profile" data-player="'+esc(p.id)+'">VIEW</button></td></tr>';
  }
  return '<div class="rbu-lineup-list"><section class="rbu-lineup-depth-section"><h3>'+esc(def.label)+' DEPTH CHART</h3>'+depth+'</section>'+
   '<section class="rbu-lineup-roster-section"><h3>TRADITIONAL ROSTER LIST <small>'+all.length+' players · click a row for the full profile</small></h3><div class="rbu-lineup-table-wrap"><table class="rbu-lineup-table"><thead><tr><th>#</th><th>PLAYER</th><th>POS</th><th>OVR</th><th>DEVELOPMENT</th><th>TOP ABILITY</th><th>MORALE</th><th>DEPTH</th><th></th></tr></thead><tbody>'+rows+'</tbody></table></div></section></div>';
 }
 function benchHtml(ctx,lab){
  const fid=currentFormation(ctx,lab),def=FORMATIONS[fid],form=lab.formations?.[fid];if(!def||!form)return '';
  const inForm=new Set();for(const s of def.slots)for(const id of (form[s.id]||[]))inForm.add(String(id));
  const bench=sortedPlayers(ctx,ctx.players.filter(p=>!p.reserve&&!inForm.has(p.id)));
  if(!bench.length)return '<div class="rbu-lineup-bench is-empty" data-drop-bench="'+esc(fid)+'"><span class="rbu-lineup-bench-title">BENCH</span><span class="rbu-lineup-bench-empty">Everyone on the active roster is in this formation.</span></div>';
  const editable=canEdit();
  let html='<div class="rbu-lineup-bench" data-drop-bench="'+esc(fid)+'"><div class="rbu-lineup-bench-head"><span class="rbu-lineup-bench-title">BENCH <small>'+bench.length+' not in '+esc(def.short)+'</small></span><span class="rbu-lineup-bench-hint">Drag onto a depth spot, or tap a player to add or change position. Drop here to bench a player.</span></div><div class="rbu-lineup-bench-grid">';
  for(const p of bench){
   const tr=traitInfo(ctx,p,profileFor(ctx,p));
   html+='<div class="rbu-lineup-bench-card pos-'+posColor(displayPosFor(ctx,p))+' trait-'+tr.id+(p.injured?' is-injured':'')+'" role="button" tabindex="0" data-act="profile" data-player="'+esc(p.id)+'" data-drag-player="'+esc(p.id)+'" draggable="'+(editable?'true':'false')+'" title="'+esc(p.name+' · '+playerPosLabel(ctx,p)+' · '+p.ovr+' OVR')+'"><span class="bc-pos">'+esc(playerPosLabel(ctx,p))+'</span><b>'+esc(p.name)+'</b><span class="bc-ovr">'+p.ovr+'</span><span class="rbu-trait-dot rbu-bk-'+tr.id+'">'+tr.icon+'</span>'+(p.injured?'<span class="bc-inj">INJ</span>':'')+'</div>';
  }
  html+='</div></div>';return html;
 }

 function specialistsHtml(ctx,lab){
  const editable=canEdit();const chem=chemistryForLab(ctx,lab);
  let html='<div class="rbu-lineup-spec-head"><div><h3>SPECIALIST PACKAGES</h3><p>'+(ctx.kind==='pro'?'Each specialist controls the matching package slot. Active formation starters drive chemistry, ratings and simulation; the returner, gunner and long-snapper choices set the special-teams unit and are recorded for pro special teams.':'Each specialist is saved in the lineup and controls the matching package slot. College and high-school gameplay picks the kick returner and package players from these assignments; chemistry and XP use the active formation starters.')+'</p></div><div class="rbu-lineup-summary-pills"><span class="rbu-lineup-pill">CHEMISTRY <b>'+chem.score+'</b></span><span class="rbu-lineup-pill">TEAM XP <b>'+(chem.xpPct>=0?'+':'')+chem.xpPct+'%</b></span><span class="rbu-lineup-pill">SIM BONUS <b>'+(chem.simOvr>=0?'+':'')+chem.simOvr.toFixed(1)+'</b></span></div></div><div class="rbu-lineup-spec-grid">';
  for(const def of SPECIALIST_DEFS){
   const key=def.key,cur=lab.specialists?.[key];const auto=defaultSpecialist(ctx,lab,key),autoId=auto?auto.id:'';
   const value=cur===''?'':(cur&&cur===autoId?'__auto__':(cur||'__auto__'));
   const chosen=cur===''?null:(cur&&cur!=='__auto__'?playerById(ctx,cur):null);
   const shown=cur===''?null:(chosen||auto);
   const cands=specialistCandidates(ctx,key);const fit=shown?Math.round(specialistFit(ctx,key,shown)):0;
   const mapTxt=Object.entries(SPECIALIST_SLOTS[key]||{}).map(([fid,sid])=>{const d=FORMATIONS[fid];return d?d.short+' '+sid:'';}).filter(Boolean).join(' · ');
   let opts='<option value="__auto__"'+(value==='__auto__'?' selected':'')+'>AUTO — '+(auto?esc(auto.name+' ('+auto.ovr+' OVR)'):'no eligible player')+'</option><option value=""'+(value===''?' selected':'')+'>NONE — use normal depth</option>';
   for(const c of cands){const ppos=playerPosLabel(ctx,c);opts+='<option value="'+esc(c.id)+'"'+(value===c.id?' selected':'')+'>'+esc(c.name)+' · '+esc(ppos)+' · '+c.ovr+' OVR · fit '+Math.round(specialistFit(ctx,key,c))+'</option>';}
   if(chosen&&!cands.some(c=>c.id===chosen.id))opts+='<option value="'+esc(chosen.id)+'" selected>'+esc(chosen.name)+' · '+chosen.ovr+' OVR</option>';
   html+='<section class="rbu-lineup-spec-card'+(value===''?' is-none':'')+'" data-spec="'+esc(key)+'">'+
    '<div class="rbu-lineup-spec-title"><span class="rbu-lineup-spec-side side-'+esc(def.side)+'">'+esc(def.side)+'</span><h4>'+esc(def.label)+'</h4></div>'+
    '<p class="rbu-lineup-spec-desc">'+esc(def.desc)+'</p>'+
    '<div class="rbu-lineup-spec-pick">'+(shown?'<span class="rbu-pp">'+(shown.ovr)+'</span><div><b>'+esc(shown.name)+'</b><small>'+esc(playerPosLabel(ctx,shown))+' · '+esc(traitInfo(ctx,shown,profileFor(ctx,shown)).name)+' · fit '+fit+'</small></div>'+(chosen&&editable?'<button type="button" class="rbu-lineup-btn-mini" data-act="profile" data-player="'+esc(shown.id)+'">PROFILE</button>':'<span class="rbu-lineup-auto-tag">'+(chosen?'MANUAL':'AUTO')+'</span>'):'<div class="rbu-lineup-none-pick"><b>NO SPECIALIST</b><small>Normal formation depth is used.</small></div>')+'</div>'+
    '<label class="rbu-lineup-spec-label">ASSIGNMENT<select data-spec-select="'+esc(key)+'"'+(editable?'':' disabled')+'>'+opts+'</select></label>'+
    '<div class="rbu-lineup-spec-map">PACKAGE SLOTS: '+esc(mapTxt||'—')+'</div>'+
    '</section>';
  }
  html+='</div>';return html;
 }
 function psHtml(ctx,lab){
  const editable=canEdit();
  if(ctx.kind==='pro'){
   const list=psList(ctx);const market=psMarket(ctx);
   let html='<div class="rbu-lineup-ps"><section class="rbu-lineup-ps-section"><h3>PRACTICE SQUAD <small>'+list.length+' / 16</small></h3><p class="rbu-lineup-ps-note">Practice squad players are stored in the league front-office state. Promotions move a player to the active roster, subject to the 30-player limit and salary cap, and use the real transaction log.</p>';
   if(!list.length)html+='<div class="rbu-lineup-ps-empty">No players on the practice squad.</div>';
   else{html+='<div class="rbu-lineup-ps-grid">';for(const p of list){html+='<div class="rbu-lineup-ps-card"><div class="ps-num">#'+(p.number??p.id)+'</div><div class="ps-info"><b>'+esc(p.name||'Player')+'</b><small>'+esc(p.pos||'ATH')+' · AGE '+num(p.age,0)+' · '+num(p.ovr,0)+' OVR · $'+num(p.rbPSSalary||p.salary,0)+'M</small></div>'+(editable?'<button type="button" class="rbu-lineup-btn" data-act="ps-promote" data-pid="'+esc(p.id)+'">PROMOTE</button>':'')+'</div>';}html+='</div>';}
   html+='</section><section class="rbu-lineup-ps-section"><h3>SIGN FROM FREE AGENCY <small>'+market.length+' eligible</small></h3><p class="rbu-lineup-ps-note">Eligible free agents are age 26 or younger and rated 50–76 overall. Signing removes the player from the market and adds him to the practice squad.</p>';
   if(!market.length)html+='<div class="rbu-lineup-ps-empty">No eligible free agents are available.</div>';
   else{html+='<div class="rbu-lineup-ps-grid">';for(const p of market.slice(0,32)){html+='<div class="rbu-lineup-ps-card"><div class="ps-num">'+esc(p.pos||'ATH')+'</div><div class="ps-info"><b>'+esc(p.name||'Player')+'</b><small>AGE '+num(p.age,0)+' · '+num(p.ovr,0)+' OVR · $'+num(p.salary,0)+'M</small></div>'+(editable?'<button type="button" class="rbu-lineup-btn" data-act="ps-sign" data-pid="'+esc(p.id)+'">SIGN PS</button>':'')+'</div>';}html+='</div>';}
   html+='</section></div>';return html;
  }
  const reserves=ctx.players.filter(p=>p.reserve);const active=sortedPlayers(ctx,ctx.players.filter(p=>!p.reserve));
  let html='<div class="rbu-lineup-ps"><section class="rbu-lineup-ps-section"><h3>RESERVES / REDSHIRTS <small>'+reserves.length+' players</small></h3><p class="rbu-lineup-ps-note">Reserves and redshirts keep their native roster flags. They do not dress for games and cannot hold a depth spot. Activate a player to return him to the active roster.</p>';
  if(!reserves.length)html+='<div class="rbu-lineup-ps-empty">No reserves or redshirts.</div>';
  else{html+='<div class="rbu-lineup-ps-grid">';for(const p of sortedPlayers(ctx,reserves)){const tr=traitInfo(ctx,p,profileFor(ctx,p));html+='<div class="rbu-lineup-ps-card"><div class="ps-num">'+esc(playerPosLabel(ctx,p))+'</div><div class="ps-info"><b>'+esc(p.name)+'</b><small>'+esc(p.reserveKind||'RESERVE')+' · '+p.ovr+' OVR · '+esc(tr.name)+' · '+esc(p.age+' yrs')+'</small></div>'+(editable?'<button type="button" class="rbu-lineup-btn" data-act="ps-activate" data-pid="'+esc(p.id)+'">ACTIVATE</button>':'')+'<button type="button" class="rbu-lineup-btn-mini" data-act="profile" data-player="'+esc(p.id)+'">VIEW</button></div>';}html+='</div>';}
  html+='</section><section class="rbu-lineup-ps-section"><h3>ACTIVE ROSTER <small>'+active.length+' players · reserve an active player from his profile</small></h3><div class="rbu-lineup-ps-grid ps-scroll">';
  for(const p of active){const loc=locatePlayer(ctx,lab,p.id);html+='<div class="rbu-lineup-ps-card"><div class="ps-num">'+esc(playerPosLabel(ctx,p))+'</div><div class="ps-info"><b>'+esc(p.name)+'</b><small>'+p.ovr+' OVR · '+(loc?'DEPTH '+loc.slot.label+' #'+(loc.index+1):'BENCH')+'</small></div><button type="button" class="rbu-lineup-btn-mini" data-act="profile" data-player="'+esc(p.id)+'">PROFILE</button>'+(editable?'<button type="button" class="rbu-lineup-btn" data-act="reserve-on" data-pid="'+esc(p.id)+'">RESERVE</button>':'')+'</div>';}
  html+='</div></section></div>';return html;
 }

 function profileHtml(ctx,lab){
  if(!S.selected)return '';const p=playerById(ctx,S.selected);if(!p){S.selected=null;return '';}
  const prof=profileFor(ctx,p),tr=traitInfo(ctx,p,prof),mor=moraleInfo(ctx,p),chem=chemistryForLab(ctx,lab);
  const fid=currentFormation(ctx,lab),def=FORMATIONS[fid],form=lab.formations?.[fid]||{};
  const locCur=locatePlayer(ctx,lab,p.id,fid),anyLoc=locatePlayer(ctx,lab,p.id);
  const editable=canEdit(),url=portraitUrl(ctx,p),pos=playerPosLabel(ctx,p),jersey=numberFor(ctx,p);
  const natural=ctx.kind==='pro'?p.naturalPos:displayPos('college',p.naturalPosNum||p.posNum);
  const outOfPos=ctx.kind==='pro'?p.pos!==p.naturalPos:p.posNum!==p.naturalPosNum;
  const isPro=ctx.kind==='pro';
  let actions='<button type="button" class="rbu-lineup-btn rbu-lineup-btn-primary" data-act="equip">EDIT ABILITIES</button>';
  if(anyLoc&&anyLoc.index>0)actions+='<button type="button" class="rbu-lineup-btn rbu-lineup-btn-primary" data-act="make-starter" data-player="'+esc(p.id)+'" data-form="'+esc(anyLoc.formId)+'" data-slot="'+esc(anyLoc.slotId)+'"'+(editable?'':' disabled')+'>MAKE STARTER</button>';
  if(anyLoc)actions+='<button type="button" class="rbu-lineup-btn" data-act="bench" data-player="'+esc(p.id)+'" data-form="'+esc(anyLoc.formId)+'"'+(editable?'':' disabled')+'>BENCH</button>';
  if(!locCur)actions+='<button type="button" class="rbu-lineup-btn" data-act="add-lineup" data-player="'+esc(p.id)+'"'+(editable?'':' disabled')+'>ADD TO LINEUP</button>';
  if(editable)actions+='<button type="button" class="rbu-lineup-btn" data-act="pick-spot" data-player="'+esc(p.id)+'">PICK A SPOT</button>';
  const face=url?'<img src="'+esc(url)+'" alt="">':'<span class="rbu-lineup-profile-fallback">'+esc(p.name.split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase())+'</span>';
  const effXp=round(tr.mult*(1+chem.xpPct/100)*(1+mor.pct/100),2);
  let abil='';
  if(prof.gamebreaker){const g=prof.gamebreaker;const gn=typeof g==='string'?abilityName(g):abilityName(g.ability||g.id||g.name||'gamebreaker');abil+='<div class="rbu-lineup-ability-row is-gamebreaker"><span class="rbu-lineup-ab-badge is-xf">GAMEBREAKER</span><b>'+esc(gn)+'</b></div>';}
  const seenAb=new Set();
  for(const a of (prof.abilities||[])){
   const obj=a&&typeof a==='object'?a:null;const nm=abilityName(obj?(obj.name||obj.ability||obj.id):a);if(!nm||seenAb.has(nm+'|'+(obj&&obj.tier||'')))continue;seenAb.add(nm+'|'+(obj&&obj.tier||''));
   const tier=String(obj&&(obj.tier||obj.rating)||'ability').toLowerCase().replace(/[^a-z0-9]/g,'')||'ability';
   abil+='<div class="rbu-lineup-ability-row"><span class="rbu-lineup-ab-badge ab-'+esc(tier)+'">'+esc(tier.toUpperCase())+'</span><b>'+esc(nm)+'</b></div>';
  }
  if(!abil)abil='<div class="rbu-lineup-ability-row is-empty">No active abilities yet. Abilities unlock through the player ability system.</div>';
  let attrs='';for(const pair of [['SKILL','skill'],['STRENGTH','strength'],['SPEED','speed'],['STAMINA','stamina']]){const v=clamp(num(p.attrs&&p.attrs[pair[1]],5),0,10);attrs+='<div class="rbu-lineup-attr"><span>'+pair[0]+'</span><div class="rbu-lineup-bar"><i style="width:'+(v*10)+'%"></i></div><b>'+Math.round(v*10)+'</b></div>';}
  let spots='';for(const slot of def.slots){const arr=Array.isArray(form[slot.id])?form[slot.id]:[];const idx=arr.findIndex(id=>String(id)===String(p.id));const accepts=slotAccepts(ctx,slot,p);const targetPos=slotTargetPos(ctx,slot);const needTxt=accepts?'':(ctx.kind==='pro'?String(targetPos||'OTHER'):('POSITION '+String(targetPos||'OTHER')));
   spots+='<button type="button" class="rbu-lineup-spot'+(idx>=0?' is-current':'')+(accepts?'':' is-out')+'"'+(accepts?' data-act="place" data-form="'+esc(fid)+'" data-slot="'+esc(slot.id)+'"':'')+' disabled title="'+esc(accepts?(editable?'Tap to place at this depth spot':'View only'):('Change position to '+needTxt+' to use this spot'))+'"><b>'+esc(slot.label)+'</b><span>'+(idx>=0?'DEPTH #'+(idx+1):(accepts?'FITS':('NEEDS '+needTxt)))+'</span></button>';}
  const paths=[];for(const fid2 of Object.keys(FORMATIONS)){const f2=lab.formations?.[fid2];if(!f2)continue;for(const slot of FORMATIONS[fid2].slots){const arr=Array.isArray(f2[slot.id])?f2[slot.id]:[];const idx=arr.findIndex(id=>String(id)===String(p.id));if(idx>=0)paths.push({fid2,slot,idx});}}
  paths.sort((a,b)=>a.idx-b.idx||a.fid2.localeCompare(b.fid2));
  let pathHtml='';for(const x of paths)pathHtml+='<span class="rbu-lineup-path'+(x.idx===0?' is-starter':'')+'"><b>'+esc(FORMATIONS[x.fid2].short)+'</b> '+esc(x.slot.label)+' <em>#'+(x.idx+1)+'</em></span>';
  if(!pathHtml)pathHtml='<span class="rbu-lineup-path is-none">Not in any formation · on the bench</span>';
  const pOpts=isPro?PRO_POSITIONS:['QB','RB','WR','TE','OL','DL','LB','DB','K','P'];
  const curVal=isPro?p.pos:collegeGroup(p.posNum);
  let posOpt='';for(const o of pOpts){const isNat=isPro?o===p.naturalPos:o===collegeGroup(p.naturalPosNum??p.posNum);posOpt+='<option value="'+esc(o)+'"'+(o===curVal?' selected':'')+'>'+esc(o)+(isNat?' (NATURAL)':'')+'</option>';}
  let reserveBtn='';
  if(ctx.kind==='college'&&editable)reserveBtn=p.reserve?'<button type="button" class="rbu-lineup-btn" data-act="reserve-off" data-pid="'+esc(p.id)+'">ACTIVATE TO ROSTER</button>':'<button type="button" class="rbu-lineup-btn" data-act="reserve-on" data-pid="'+esc(p.id)+'">MOVE TO RESERVES</button>';
  const specRoles=SPECIALIST_DEFS.filter(d=>specialistEligible(ctx,d.key,p)).map(d=>'<span class="rbu-lineup-role">'+esc(d.short)+'</span>').join('');
  const salaryTxt=isPro&&p.raw?'$'+num(p.salary,0)+'M · '+num(p.years,0)+' yrs':(!isPro?('Class yr '+num(p.years,1)):'');
  return '<div class="rbu-lineup-modal" data-modal="profile" role="dialog" aria-modal="true" aria-label="Player profile">'+
   '<div class="rbu-lineup-modal-card" role="document"><button type="button" class="rbu-lineup-modal-x" data-act="close-profile" aria-label="Close player profile">✕</button>'+
   '<div class="rbu-lineup-profile-head pos-'+posColor(pos)+' trait-'+tr.id+'">'+
    '<div class="rbu-lineup-profile-face">'+face+'<span class="rbu-lineup-profile-num">#'+jersey+'</span></div>'+
    '<div class="rbu-lineup-profile-name"><div class="rbu-lineup-profile-pos">'+esc(pos)+' · '+esc(tr.name)+'</div><h2>'+esc(p.name)+'</h2><div class="rbu-lineup-profile-bio">AGE '+num(p.age,20)+' · '+esc(salaryTxt)+' · '+esc(leagueLabel(ctx))+'</div><div class="rbu-lineup-profile-tags">'+traitBadgeHtml(tr)+'<span class="rbu-xp rbu-xp-big">XP ×'+tr.mult.toFixed(1)+'</span>'+(outOfPos?'<span class="rbu-chip rbu-chip-inj">OUT OF POSITION</span>':'')+(p.injured?'<span class="rbu-chip rbu-chip-inj">INJURED '+p.injuryWeeks+'W</span>':'')+'</div></div>'+
    '<div class="rbu-lineup-profile-ovr"><b>'+p.ovr+'</b><span>OVERALL</span><small>BASE '+p.baseOvr+(outOfPos?' · NAT '+esc(natural):'')+'</small></div>'+
   '</div>'+
   '<div class="rbu-lineup-profile-actions">'+actions+reserveBtn+'</div>'+
   '<div class="rbu-lineup-profile-grid">'+
    '<section><h4>DEVELOPMENT &amp; XP</h4><div class="rbu-lineup-devbox">'+traitBadgeHtml(tr)+'<div><b>'+esc(tr.name)+' development</b><small>Development XP multiplier ×'+tr.mult.toFixed(1)+' · with chemistry '+(chem.xpPct>=0?'+':'')+chem.xpPct+'% and morale '+(mor.pct>=0?'+':'')+mor.pct+'% → effective ×'+effXp.toFixed(2)+'</small></div></div><p class="rbu-lineup-hint">Normal 1.0x · Star 1.5x · Superstar 2.0x · X-Factor 3.0x. Gamebreaker status upgrades a player to X-Factor.</p></section>'+
    '<section><h4>TEAM CHEMISTRY &amp; MORALE</h4><div class="rbu-lineup-metrics"><div><span>CHEMISTRY</span><b>'+chem.score+'</b></div><div><span>TEAM XP</span><b>'+(chem.xpPct>=0?'+':'')+chem.xpPct+'%</b></div><div><span>SIM BONUS</span><b>'+(chem.simOvr>=0?'+':'')+chem.simOvr.toFixed(1)+'</b></div><div><span>MORALE</span><b>'+mor.value+' ('+(mor.pct>=0?'+':'')+mor.pct+'%)</b></div></div><p class="rbu-lineup-hint">Chemistry comes from active formation starters: tendencies, personalities, veterans and morale. It changes XP gain and simulation strength.</p></section>'+
    '<section class="rbu-lineup-profile-attrs"><h4>ATTRIBUTES</h4>'+attrs+'</section>'+
    '<section><h4>ABILITIES</h4><div class="rbu-lineup-ability-list">'+abil+'</div>'+(specRoles?'<div class="rbu-lineup-roles"><span>SPECIALIST ROLES:</span>'+specRoles+'</div>':'')+'</section>'+
    '<section class="rbu-lineup-profile-spots"><h4>DEPTH SPOTS — '+esc(def.label)+'</h4><div class="rbu-lineup-spot-grid">'+spots+'</div><div class="rbu-lineup-poschange"><label>CHANGE POSITION<select data-pos-select="'+esc(p.id)+'"'+(editable?'':' disabled')+'>'+posOpt+'</select></label><p class="rbu-lineup-hint">Out-of-position players lose overall and attributes. Pick their natural position to restore them. Depth spots refill automatically.</p></div></section>'+
    '<section class="rbu-lineup-profile-paths"><h4>DEPTH PATH</h4><div class="rbu-lineup-paths">'+pathHtml+'</div></section>'+
   '</div></div></div>';
 }

 function shellHtml(ctx,lab){
  const info=teamInfo(ctx),rec=recordFor(ctx),r=unitRatings(ctx),chem=chemistryForLab(ctx,lab);
  const tabs=tabDefs(ctx);if(!tabs.some(t=>t.id===S.tab))S.tab=tabs[0].id;
  const edit=canEdit();let body='';
  if(S.tab==='specialists')body=specialistsHtml(ctx,lab);
  else if(S.tab==='ps')body=psHtml(ctx,lab);
  else{
   const side=S.tab==='special'?'special':S.tab;const fid=currentFormation(ctx,lab),def=FORMATIONS[fid];
   let chips='';for(const id of SIDE_FORMS[side]){const d=FORMATIONS[id];chips+='<button type="button" class="rbu-lineup-chip-btn'+(id===fid?' is-active':'')+'" data-act="formation" data-side="'+side+'" data-form="'+id+'" aria-pressed="'+(id===fid?'true':'false')+'">'+esc(d.label)+'</button>';}
   const tog='<button type="button" class="rbu-lineup-btn" data-act="view">'+(S.view==='field'?'LIST VIEW':'FIELD VIEW')+'</button>';
   const moving=S.moving?playerById(ctx,S.moving):null;
   body='<div class="rbu-lineup-formbar"><div class="rbu-lineup-formation-chips" role="group" aria-label="Formations">'+chips+'</div><div class="rbu-lineup-formbar-right">'+tog+'<span class="rbu-lineup-pill">CHEMISTRY <b>'+chem.score+'</b></span><span class="rbu-lineup-pill">MORALE <b>'+chem.avgMorale+'</b></span><span class="rbu-lineup-pill">TEAM XP <b>'+(chem.xpPct>=0?'+':'')+chem.xpPct+'%</b></span><span class="rbu-lineup-pill">SIM <b>'+(chem.simOvr>=0?'+':'')+chem.simOvr.toFixed(1)+'</b></span></div></div>'+
    '<div class="rbu-lineup-formdesc"><b>'+esc(def.label)+'</b><span>'+esc(def.desc)+'</span></div>'+
    (moving?'<div class="rbu-lineup-moving-banner"><b>MOVING '+esc(moving.name)+'</b><span>Tap a depth spot any formation on the field, or tap the bench to remove him.</span><button type="button" class="rbu-lineup-btn-mini" data-act="cancel-move">CANCEL</button></div>':'')+
    (S.view==='field'?fieldHtml(ctx,lab)+benchHtml(ctx,lab):listHtml(ctx,lab));
  }
  const back=S.mode==='dialog'?'<button type="button" class="rbu-lineup-btn rbu-lineup-back" data-act="close">BACK</button>':(S.opts.showBack?'<button type="button" class="rbu-lineup-btn rbu-lineup-back" data-act="close">BACK</button>':'');
  return '<div class="rbu-lineup-top" style="--team-p:'+info.primary+';--team-s:'+info.secondary+';--team-ink:'+contrast(info.primary)+'">'+
   '<div class="rbu-lineup-brand"><div class="rbu-lineup-logo">'+(info.logo?'<img data-logo="team" src="'+esc(info.logo)+'" alt="'+esc(info.name)+' logo">':'<span class="rbu-lineup-shield">'+esc(info.short)+'</span>')+'</div><div class="rbu-lineup-brandtext"><div class="rbu-lineup-league">'+esc(leagueLabel(ctx))+' · '+esc(seasonLabel(ctx))+(rec?' · '+esc(rec):'')+(S.opts.locked?' · VIEW ONLY':'')+'</div><h1>'+esc(info.name)+'</h1><div class="rbu-lineup-tagline">LINEUP LAB · FORMATION DEPTH CHART</div></div></div>'+
   '<div class="rbu-lineup-ovr"><div><span>TEAM</span><b>'+r.overall+'</b></div><div><span>OFF</span><b>'+r.offense+'</b></div><div><span>DEF</span><b>'+r.defense+'</b></div><div><span>ST</span><b>'+r.specialTeams+'</b></div></div>'+
   '<div class="rbu-lineup-actions"><button type="button" class="rbu-lineup-btn rbu-lineup-auto" data-act="auto"'+(edit?'':' disabled')+' title="Refill every formation with the best healthy players by fit, overall and morale">AUTO-REORDER</button>'+back+'</div></div>'+
   '<nav class="rbu-lineup-tabs" role="tablist">'+tabs.map(t=>'<button type="button" role="tab" aria-selected="'+(t.id===S.tab?'true':'false')+'" class="rbu-lineup-tab'+(t.id===S.tab?' is-active':'')+'" data-act="tab" data-tab="'+t.id+'">'+esc(t.label)+'</button>').join('')+'</nav>'+
   '<div class="rbu-lineup-body" role="tabpanel">'+body+'</div>'+profileHtml(ctx,lab)+
   '<div class="rbu-lineup-toast'+(S.toast?' is-on '+(S.toast.kind==='warn'?'is-warn':S.toast.kind==='err'?'is-err':''):'')+'" role="status" aria-live="polite">'+(S.toast?esc(S.toast.msg):'')+'</div>';
 }
 function render(){
  if(!S||S.headless)return;
  const ctx=liveCtx();
  if(!ctx){if(S.shell)S.shell.innerHTML='<div class="rbu-lineup-ended"><h2>LINEUP LAB</h2><p>This lineup session is no longer active. Close this window and open it again from Coach Mode.</p><div><button type="button" class="rbu-lineup-btn" data-act="close">CLOSE</button></div></div>';return;}
  let lab=ctx.lab;if(!lab||!lab.formations){try{lab=ensureLab(ctx,{sync:true});}catch(_){}if(!lab){if(S.shell)S.shell.innerHTML='<div class="rbu-lineup-ended"><h2>LINEUP LAB</h2><p>The lineup could not load.</p><div><button type="button" class="rbu-lineup-btn" data-act="close">CLOSE</button></div></div>';return;}}
  if(S.selected&&!playerById(ctx,S.selected))S.selected=null;
  if(S.moving&&!playerById(ctx,S.moving))S.moving=null;
  if(S.shell){S.shell.innerHTML=shellHtml(ctx,lab);try{const info=teamInfo(ctx);S.shell.style.setProperty('--team-p',info.primary);S.shell.style.setProperty('--team-s',info.secondary);}catch(_){}}
 }

 // ---- events -----------------------------------------------------------------
 function rawPid(id){const s=String(id);return /^-?\d+$/.test(s)?Number(s):s;}
 function psReason(r){
  const m={'roster-full':'Active roster is full (30 players). Free a reserve spot first.','practice-squad-full':'Practice squad is full (16 players).','not-eligible':'Player is not eligible for the practice squad.','not-a-free-agent':'Player is no longer a free agent.','already-rostered':'Player is already on a roster.','not-on-practice-squad':'Player is not on the practice squad.','starter-cannot-be-demoted':'A starter cannot be demoted to the practice squad.','cap-or-roster':'The move does not fit the salary cap or roster limit.','roster-need':'The active roster would lose a required position.','not-active':'Player is not on the active roster.','not-supported':'This league does not use the NFL practice squad.'};
  return m[r]||String(r||'Move failed');
 }
 function handleClick(e){
  if(!S)return;const ctx=liveCtx();if(!ctx)return;
  const t=e.target;
  if(t&&t.matches&&t.matches('[data-modal="profile"]')){S.selected=null;render();return;}
  const slotEl=t&&t.closest?t.closest('.rbu-lineup-slot[data-drop-slot]'):null;
  const benchEl=t&&t.closest?t.closest('[data-drop-bench]'):null;
  if(S.moving){
   if(t&&t.closest&&t.closest('[data-act="cancel-move"]')){S.moving=null;render();return;}
   if(slotEl){if(!guard())return;const res=assignInternal(ctx,S.moving,slotEl.dataset.dropForm,slotEl.dataset.dropSlot,dropDepth(t));const pp=playerById(ctx,S.moving);S.moving=null;S.selected=null;if(res.ok){say((pp?pp.name:'Player')+' moved to '+slotEl.dataset.dropSlot+'.','ok');}else if(res.reason==='position-fit'){say('POSITION FIT: change '+(pp?pp.name:'Player')+"'s position first to use that spot.",'warn');}else{say('Could not move player.','warn');}render();return;}
   if(benchEl&&benchEl.dataset.dropBench){if(!guard())return;const pp=playerById(ctx,S.moving);removeInternal(ctx,S.moving,benchEl.dataset.dropBench);S.moving=null;say((pp?pp.name:'Player')+' moved to the bench.','ok');render();return;}
  }
  const actEl=t&&t.closest?t.closest('[data-act]'):null;if(!actEl)return;
  if(actEl.disabled)return;
  const act=actEl.dataset.act;
  if(act==='close'){closeSession();return;}
  if(act==='equip'){
   const p=playerById(ctx,S.selected);
   if(p)root.RBUAbilityEditor?.show?.({id:ctx.kind==='pro'?p.abilityId:root.RBUPlayerAbilities?.nativePlayerId({gmlpmap:p.raw}),roster:abilityRoster(ctx),onClose:()=>{for(const row of ctx.players||[])delete row._prof;if(S)render();}});
   return;
  }
  if(act==='close-profile'){S.selected=null;render();return;}
  if(act==='tab'){S.tab=actEl.dataset.tab;S.selected=null;S.moving=null;render();return;}
  if(act==='view'){S.view=S.view==='field'?'list':'field';S.moving=null;render();return;}
  if(act==='profile'){S.selected=actEl.dataset.player;render();return;}
  if(act==='empty-slot'){say('Drag a player here, or open a player profile and choose this depth spot.','warn');render();return;}
  if(act==='cancel-move'){S.moving=null;render();return;}
  if(!guard())return;
  if(act==='auto'){autoReorderInternal(ctx);S.selected=null;say('AUTO-REORDER: every formation refilled by position fit, health, overall and morale.','ok');render();return;}
  if(act==='formation'){const res=setFormationInternal(ctx,actEl.dataset.side,actEl.dataset.form);if(res.ok){S.tab=actEl.dataset.side==='special'?'special':actEl.dataset.side;say(FORMATIONS[res.formId].label+' is now the active '+actEl.dataset.side+' formation.','ok');}render();return;}
  if(act==='make-starter'){const res=assignInternal(ctx,actEl.dataset.player,actEl.dataset.form,actEl.dataset.slot,0);const pp=playerById(ctx,actEl.dataset.player);S.selected=null;say(res.ok?(pp?pp.name+' is now the starter at '+actEl.dataset.slot+'.':'Starter updated.'):'Could not set starter.','ok');render();return;}
  if(act==='depth-up'||act==='depth-down'){const res=reorderInternal(ctx,actEl.dataset.form,actEl.dataset.slot,actEl.dataset.player,act==='depth-up'?-1:1);if(!res.ok&&res.reason==='edge')say('Already at the edge of this depth spot.','warn');render();return;}
  if(act==='bench'){const pp=playerById(ctx,actEl.dataset.player);removeInternal(ctx,actEl.dataset.player,actEl.dataset.form||currentFormation(ctx,ctx.lab));S.selected=null;say((pp?pp.name:'Player')+' moved to the bench.','ok');render();return;}
  if(act==='add-lineup'){const res=addToFormationInternal(ctx,actEl.dataset.player,currentFormation(ctx,ctx.lab));const pp=playerById(ctx,actEl.dataset.player);S.selected=null;say(res.ok?((pp?pp.name:'Player')+' added to the lineup.'):('Could not add to lineup: '+String(res.reason||'no fit')),'ok');render();return;}
  if(act==='pick-spot'){S.view='field';S.moving=actEl.dataset.player;S.selected=null;const pp=playerById(ctx,actEl.dataset.player);say('Tap any depth spot to place '+(pp?pp.name:'this player')+', or tap the bench to remove him.','ok');render();return;}
  if(act==='place'){const pid=S.selected||actEl.dataset.player;const res=assignInternal(ctx,pid,actEl.dataset.form,actEl.dataset.slot,0);const pp=playerById(ctx,pid);S.selected=null;S.moving=null;if(res.ok){say((pp?pp.name:'Player')+' moved to '+actEl.dataset.slot+'.','ok');}else if(res.reason==='position-fit'){say('POSITION FIT: change '+(pp?pp.name:'Player')+"'s position first to use that spot.",'warn');}else{say('Could not move player.','warn');}render();return;}
  if(act==='ps-promote'||act==='ps-demote'||act==='ps-sign'){const kind=act.slice(3);const res=proPSAction(ctx,kind,rawPid(actEl.dataset.pid));if(res.ok){const nm=res.player?.name||'Player';say((kind==='promote'?nm+' promoted to the active roster.':kind==='demote'?nm+' moved to the practice squad.':nm+' signed to the practice squad.')+(res.released?(' Released '+res.released.name+'.'):''),'ok');}else say(psReason(res.reason),'err');render();return;}
  if(act==='reserve-on'||act==='reserve-off'||act==='ps-activate'){const pid=actEl.dataset.pid||actEl.dataset.player;const reserve=act!=='reserve-off'&&act!=='ps-activate';const res=setCollegeReserveInternal(ctx,pid,reserve);const pp=playerById(ctx,pid);if(act==='ps-activate'){say((pp?pp.name:'Player')+' activated to the active roster.','ok');}else say((pp?pp.name:'Player')+(reserve?' moved to reserves.':' activated to the active roster.'),'ok');render();return;}
 }
 function handleChange(e){
  if(!S)return;const ctx=liveCtx();if(!ctx)return;const t=e.target;if(!t||!t.matches)return;
  if(t.matches('[data-spec-select]')){
   if(!guard())return;const key=t.dataset.specSelect,val=t.value;const res=setSpecialistInternal(ctx,key,val===''?'':((val==='__auto__')?'__auto__':val));
   if(res.ok){const def=SPEC_BY_KEY[key];const chosen=res.playerId?playerById(ctx,res.playerId):null;say(def.label+': '+(res.playerId===''?'NONE — normal depth used.':(chosen?chosen.name+' assigned.':'AUTO — best fit selected.'))+'','ok');}else say('Could not assign specialist: '+String(res.reason||'ineligible'),'err');
   render();return;
  }
  if(t.matches('[data-pos-select]')){
   if(!guard())return;const pid=S.selected;const res=changePositionInternal(ctx,pid,t.value);
   if(res.ok){const nm=res.player?res.player.name:'Player';say(nm+' is now '+playerPosLabel(ctx,res.player)+' at '+res.overallAfter+' OVR'+(res.overallAfter<res.overallBefore?' ('+res.penalty+' overall out-of-position penalty).':'.'),'ok');}
   else say('Could not change position: '+String(res.reason||'failed'),'err');
   render();return;
  }
 }
 function closestDrop(el){if(!el||!el.closest)return null;return el.closest('[data-drop-form]')||el.closest('[data-drop-bench]');}
 function handleDragStart(e){
  if(!S||!canEdit()){e.preventDefault();return;}
  const el=e.target&&e.target.closest?e.target.closest('[data-drag-player]'):null;if(!el){return;}
  dragPayload={playerId:el.dataset.dragPlayer,formId:el.dataset.dragForm||null,slotId:el.dataset.dragSlot||null};
  try{e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(dragPayload.playerId));}catch(_){}
  try{el.classList.add('is-dragging');}catch(_){}
  if(S.moving)S.moving=null;
 }
 function handleDragOver(e){
  if(!dragPayload||!S||!canEdit())return;
  const target=closestDrop(e.target);if(!target)return;
  e.preventDefault();try{e.dataTransfer.dropEffect='move';}catch(_){}
  const prev=S.shell?.querySelector?.('.is-dragover');if(prev&&prev!==target)prev.classList.remove('is-dragover');
  target.classList.add('is-dragover');
 }
 function dropDepth(target){
  const backup=target.closest?.('[data-backup-row]');
  return backup?clamp(Number(backup.dataset.depthIndex)||1,1,3):0;
 }
 function handleDrop(e){
  if(!dragPayload||!S||!canEdit())return;
  const target=closestDrop(e.target);if(!target)return;e.preventDefault();
  const payload=dragPayload;dragPayload=null;const ctx=liveCtx();if(!ctx)return;
  S.shell?.querySelectorAll?.('.is-dragover').forEach(x=>x.classList.remove('is-dragover'));
  S.shell?.querySelectorAll?.('.is-dragging').forEach(x=>x.classList.remove('is-dragging'));
  const pp=playerById(ctx,payload.playerId);const nm=pp?pp.name:'Player';
  if(target.dataset.dropBench){removeInternal(ctx,payload.playerId,target.dataset.dropBench);say(nm+' moved to the bench.','ok');render();return;}
  const formId=target.dataset.dropForm,slotId=target.dataset.dropSlot;if(!formId||!slotId)return;
  const depthIndex=dropDepth(e.target);
  const res=assignInternal(ctx,payload.playerId,formId,slotId,depthIndex);
  say(res.ok?(nm+' moved to '+(depthIndex>0?'depth #'+(depthIndex+1)+' at ':'')+slotId+'.'):(res.reason==='position-fit'?'POSITION FIT: '+nm+" cannot play "+slotId+'. Change position first.':'Could not place '+nm+'.'),res.ok?'ok':'warn');
  render();
 }
 function handleDragEnd(){dragPayload=null;if(!S||!S.shell)return;try{S.shell.querySelectorAll('.is-dragging,.is-dragover').forEach(x=>x.classList.remove('is-dragging','is-dragover'));}catch(_){}}
 function bindEvents(host){
  if(!host||host.__rbuLineupBound)return;try{host.__rbuLineupBound=true;}catch(_){}
  host.addEventListener('click',handleClick);
  host.addEventListener('change',handleChange);
  host.addEventListener('dragstart',handleDragStart);
  host.addEventListener('dragover',handleDragOver);
  host.addEventListener('drop',handleDrop);
  host.addEventListener('dragend',handleDragEnd);
  host.addEventListener('keydown',function(e){
   if(e.key!=='Enter'&&e.key!==' ')return;const t=e.target;if(!t||!t.matches)return;
   if(t.matches('[data-act="profile"][role="button"], .rbu-lineup-depth-player[data-act="profile"], .rbu-lineup-roster-row[data-act="profile"]')){e.preventDefault();try{t.click();}catch(_){}}
  });
 }

 // ---- public API -------------------------------------------------------------
 function requireCtx(){return liveCtx();}
 function ensurePublic(opts){
  opts=opts||{};let ctx=opts.context||null;
  if(!ctx){try{ctx=candidateContext(opts);}catch(_){ctx=null;}}
  if(!ctx)return null;
  try{if(ctx.kind==='pro'){ctx.state=(ctx.L&&typeof ctx.L.state==='function'?ctx.L.state():null)||ctx.state;ctx.C=ctx.C||root.RBC27FranchiseCore;}return ensureLab(ctx,{sync:opts.sync!==false,mode:opts.mode});}catch(_){return null;}
 }
 function applyCollegeNativePublic(ctxOrMaster){
  let ctx=ctxOrMaster&&ctxOrMaster.kind==='college'?ctxOrMaster:null;
  if(!ctx){const m=ctxOrMaster&&ctxOrMaster.gmlroster!==undefined?ctxOrMaster:root.RBC27?.master?.();if(!m)return false;ctx=collegeCtxFromMaster(m);}
  if(!ctx||!ctx.teamMap)return false;
  const lab=readStoredLab(ctx,true);if(!lab)return false;
  ctx.lab=lab;refreshPlayers(ctx);sanitizeLab(ctx,lab,{fill:true,mode:'auto'});
  return applyCollegeNative(ctx);
 }
 function abilityRoster(ctx=liveCtx()||candidateContext()){
  if(!ctx)return [];
  const colors=teamInfo(ctx);
  return collectPlayers(ctx).map(p=>ctx.kind==='pro'?{colors,id:p.abilityId,name:p.name,pos:p.pos,ovr:p.ovr,number:p.number,skin:p.skin,age:p.age}:{colors,map:p.raw});
 }
 const api={
  boardPos,abilityRoster,
  VERSION,FORMATIONS,SPECIALIST_DEFS,SPECIALIST_SLOTS,TRAITS,DEV_TO_TIER,TIER_MULT,
  PRO_POSITIONS,COLLEGE_POSITIONS,
  open,close:closeSession,renderInto,canOpen,isOpen,context:function(){return S?liveCtx():null;},ensure:ensurePublic,
  assign:function(playerId,formId,slotId,index){if(!S)return {ok:false,reason:'not-open'};if(!canEdit())return {ok:false,reason:'locked'};const ctx=liveCtx();if(!ctx)return {ok:false,reason:'no-context'};return assignInternal(ctx,playerId,formId,slotId,index);},
  remove:function(playerId,formId){if(!S)return {ok:false,reason:'not-open'};if(!canEdit())return {ok:false,reason:'locked'};const ctx=liveCtx();if(!ctx)return {ok:false,reason:'no-context'};return removeInternal(ctx,playerId,formId||currentFormation(ctx,ctx.lab));},
  add:function(playerId,formId){if(!S)return {ok:false,reason:'not-open'};if(!canEdit())return {ok:false,reason:'locked'};const ctx=liveCtx();if(!ctx)return {ok:false,reason:'no-context'};return addToFormationInternal(ctx,playerId,formId||currentFormation(ctx,ctx.lab));},
  autoReorder:function(){if(!S)return {ok:false,reason:'not-open'};if(!canEdit())return {ok:false,reason:'locked'};const ctx=liveCtx();if(!ctx)return {ok:false,reason:'no-context'};return autoReorderInternal(ctx);},
  changePosition:function(playerId,newPos){if(!S)return {ok:false,reason:'not-open'};if(!canEdit())return {ok:false,reason:'locked'};const ctx=liveCtx();if(!ctx)return {ok:false,reason:'no-context'};return changePositionInternal(ctx,playerId,newPos);},
  setFormation:function(side,formId){if(!S)return {ok:false,reason:'not-open'};if(!canEdit())return {ok:false,reason:'locked'};const ctx=liveCtx();if(!ctx)return {ok:false,reason:'no-context'};return setFormationInternal(ctx,side,formId);},
  setSpecialist:function(key,value){if(!S)return {ok:false,reason:'not-open'};if(!canEdit())return {ok:false,reason:'locked'};const ctx=liveCtx();if(!ctx)return {ok:false,reason:'no-context'};return setSpecialistInternal(ctx,key,value);},
  reorder:function(formId,slotId,playerId,dir){if(!S)return {ok:false,reason:'not-open'};if(!canEdit())return {ok:false,reason:'locked'};const ctx=liveCtx();if(!ctx)return {ok:false,reason:'no-context'};return reorderInternal(ctx,formId,slotId,playerId,dir);},
  previewMove:function(playerId,slotId,formId){const ctx=requireCtx();if(!ctx)return null;return previewMoveInternal(ctx,playerId,slotId,formId);},
  unitRatings:function(){const ctx=requireCtx();return ctx?unitRatings(ctx):{overall:0,offense:0,defense:0,specialTeams:0};},
  chemistry:function(){const ctx=requireCtx();return ctx?chemistryForLab(ctx,ctx.lab):null;},
  moraleFor:function(playerId){const ctx=requireCtx();if(!ctx)return null;const p=playerById(ctx,playerId);return p?moraleInfo(ctx,p):null;},
  traitInfo:function(playerId){const ctx=requireCtx();if(!ctx)return null;const p=playerById(ctx,playerId);if(!p)return null;const prof=profileFor(ctx,p);const tr=traitInfo(ctx,p,prof);return {id:tr.id,label:tr.label,name:tr.name,mult:tr.mult,dot:tr.dot,icon:tr.icon,design:tr.design,devTrait:tr.devTrait,source:tr.source,xpMultiplier:tr.mult};},
  tierForDev:function(dev){return DEV_TO_TIER[String(dev||'normal').toLowerCase()]||null;},
  xpMultiplierFor:function(devOrTrait){const k=String(devOrTrait||'normal').toLowerCase();if(TIER_MULT[k]!=null)return TIER_MULT[k];if(DEV_TO_TIER[k])return TIER_MULT[DEV_TO_TIER[k]];return 1;},
  profileFor:function(playerId){const ctx=requireCtx();if(!ctx)return null;const p=playerById(ctx,playerId);return p?profileFor(ctx,p):null;},
  psList:function(){const ctx=requireCtx();return ctx?psList(ctx):[];},
  psMarket:function(){const ctx=requireCtx();return ctx?psMarket(ctx):[];},
  promotePS:function(playerId){if(!S)return {ok:false,reason:'not-open'};const ctx=liveCtx();if(!ctx)return {ok:false,reason:'no-context'};return proPSAction(ctx,'promote',playerId);},
  demotePS:function(playerId){if(!S)return {ok:false,reason:'not-open'};const ctx=liveCtx();if(!ctx)return {ok:false,reason:'no-context'};return proPSAction(ctx,'demote',playerId);},
  signPS:function(playerId){if(!S)return {ok:false,reason:'not-open'};const ctx=liveCtx();if(!ctx)return {ok:false,reason:'no-context'};return proPSAction(ctx,'sign',playerId);},
  setReserve:function(playerId,reserve){if(!S)return {ok:false,reason:'not-open'};const ctx=liveCtx();if(!ctx)return {ok:false,reason:'no-context'};if(ctx.kind!=='college')return {ok:false,reason:'not-supported'};return setCollegeReserveInternal(ctx,playerId,reserve);},
  xpContextForMap,
  proLineup,proUnitBonus,proSimBonus,proDevelopMult,proDevCredit:proDevelopMult,
  collegeStrength,collegeUnitRating,pickGamePlayer,pickReturner,applyMatch,applyCollegeNative:applyCollegeNativePublic,
  compactStore:validStore,
  leagueLabel,teamInfo
 };
 root.RBC27LineupLab=api;

 // ---- auto-open over the native roster screen in Coach Mode ------------------
 let lastRoom='',autoArmed=true;
 function overlayShouldOpen(){
  try{
   if(!root.RBC27?.master)return false;
   const m=root.RBC27.master();if(!m||!m.gmlco_mode||Number(m.gmlqb_mode))return false;
   if(root.RBC27?.online?.())return false;
   if(root.global&&(root.global.gmlexhibition||root.global.rbCollegeExhibition||root.global.rbLeagueBrowse))return false;
   if(m.gmlroster==null||m.gmlroster===-4)return false;
   for(const k of ['gmldraft','gml_draft','gmlstore','gmlshop','gmlroster_store','gmlfreeagent','gmltrade','gml_online'])if(nGet(m,k))return false;
   return canOpen();
  }catch(_){return false;}
 }
 function overlayPoll(){
  try{
   if(!root.room_get_name||!root.g_pBuiltIn)return;
   const rn=String(root.room_get_name(root.g_pBuiltIn.get_current_room?.())||'');
   if(rn==='rm_roster'){
    if(lastRoom!=='rm_roster'&&autoArmed){autoArmed=false;if(overlayShouldOpen()){
     const ok=open({auto:true});
     if(!ok)autoArmed=true;
    }}
   }else if(rn!==lastRoom){autoArmed=true;}
   lastRoom=rn;
  }catch(_){}
 }
 try{if(typeof root.setInterval==='function'&&doc())root.setInterval(overlayPoll,450);}catch(_){}

 // ---- styles ----------------------------------------------------------------
 const CSS_TEXT=`
 dialog.rbu-lineup-pixel{position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#070c15;color:#f4f7fb;overflow:hidden;z-index:80}
 dialog.rbu-lineup-pixel::backdrop{background:rgba(2,6,12,.92)}
 dialog.rbu-lineup-pixel[open]{display:block}
 .rbu-lineup-shell{--bg:#08101c;--panel:#0e1a2c;--panel2:#122238;--line:#27405f;--line2:#36587f;--gold:#ffd166;--ink:#eef4fc;--muted:#9cb1cc;--good:#6ee7a8;--bad:#ff7b72;position:relative;width:100%;height:100%;display:flex;flex-direction:column;background:linear-gradient(180deg,#0a1424 0%,#070d18 100%);color:var(--ink);font-family:"Press Start 2P","VT323",ui-monospace,"Courier New",monospace;font-size:11px;line-height:1.55;box-sizing:border-box;overflow:hidden;text-align:left;-webkit-font-smoothing:none}
 .rbu-lineup-shell *{box-sizing:border-box}
 .rbu-lineup-embed{height:auto;min-height:700px;border:3px solid #2a466b;border-radius:6px;overflow:visible;overflow-x:hidden;box-shadow:0 6px 0 #03070f}
 .rbu-lineup-embed .rbu-lineup-body{overflow:visible;flex:none}
 .rbu-lineup-top{display:flex;align-items:center;gap:12px;padding:10px 14px;background:linear-gradient(100deg,var(--team-p) 0%,#0b1526 68%),var(--team-p);border-bottom:3px solid #03070f;box-shadow:0 3px 0 #000;flex-wrap:wrap}
 .rbu-lineup-brand{display:flex;align-items:center;gap:10px;min-width:260px;flex:1 1 300px}
 .rbu-lineup-logo{width:58px;height:58px;flex:0 0 58px;border:3px solid var(--team-s);border-radius:6px;background:#0a1220;display:flex;align-items:center;justify-content:center;overflow:hidden;box-shadow:0 3px 0 #02050c}
 .rbu-lineup-logo img{width:100%;height:100%;object-fit:contain;image-rendering:pixelated;background:#fff}
 .rbu-lineup-shield{display:flex;align-items:center;justify-content:center;width:100%;height:100%;background:var(--team-p);color:var(--team-ink);font-size:13px;font-weight:900;letter-spacing:1px;text-align:center;padding:3px;text-shadow:1px 1px 0 rgba(0,0,0,.35)}
 .rbu-lineup-brandtext{min-width:0}
 .rbu-lineup-league{font-size:8px;color:#ffe6a6;letter-spacing:1px;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 .rbu-lineup-brand h1{margin:3px 0 2px;font-size:15px;letter-spacing:.5px;color:#fff;text-shadow:2px 2px 0 #03070f;line-height:1.3;overflow-wrap:anywhere}
 .rbu-lineup-tagline{font-size:7px;color:#bcd2ee;letter-spacing:1px}
 .rbu-lineup-ovr{display:flex;gap:4px;flex:0 0 auto}
 .rbu-lineup-ovr>div{min-width:58px;padding:5px 6px;background:#081120;border:2px solid var(--team-s);border-radius:4px;text-align:center;box-shadow:0 3px 0 #03070f}
 .rbu-lineup-ovr span{display:block;font-size:7px;color:#ffd98a;letter-spacing:1px}
 .rbu-lineup-ovr b{display:block;font-size:16px;color:#fff;margin-top:2px;text-shadow:1px 1px 0 #000}
 .rbu-lineup-actions{display:flex;gap:6px;align-items:center;flex:0 0 auto}
 .rbu-lineup-btn,.rbu-lineup-chip-btn,.rbu-lineup-tab,.rbu-lineup-btn-mini,.rbu-lineup-mini{font-family:inherit;cursor:pointer}
 .rbu-lineup-btn{background:linear-gradient(#2a4a73,#17304f);color:#fff;border:2px solid #416894;border-radius:4px;padding:8px 9px;font-size:9px;letter-spacing:.5px;box-shadow:0 3px 0 #03070f;text-transform:uppercase;line-height:1.2}
 .rbu-lineup-btn:hover:not(:disabled){background:linear-gradient(#3a6193,#1c3a60);transform:translateY(-1px)}
 .rbu-lineup-btn:active:not(:disabled){transform:translateY(2px);box-shadow:0 1px 0 #03070f}
 .rbu-lineup-btn:disabled,.rbu-lineup-btn-mini:disabled{opacity:.4;cursor:not-allowed}
 .rbu-lineup-auto{background:linear-gradient(#ffd980,#d99a2b);color:#241200;border-color:#fff0bd;text-shadow:none;font-weight:700}
 .rbu-lineup-auto:hover:not(:disabled){background:linear-gradient(#ffe7a8,#e5a83a)}
 .rbu-lineup-back{background:linear-gradient(#27405f,#13253d)}
 .rbu-lineup-btn-primary{background:linear-gradient(#b8f5d1,#4fc78a);color:#062015;border-color:#e4fff0;font-weight:700}
 .rbu-lineup-btn-primary:hover:not(:disabled){background:linear-gradient(#d6ffe6,#63d79a)}
 .rbu-lineup-tabs{display:flex;gap:4px;padding:7px 12px 0;background:#060c16;border-bottom:3px solid #223b59;overflow-x:auto;flex:0 0 auto}
 .rbu-lineup-tab{flex:0 0 auto;background:#111f34;color:#a9c0dd;border:2px solid #294568;border-bottom:0;border-radius:5px 5px 0 0;padding:8px 11px;font-size:9px;letter-spacing:.5px;white-space:nowrap}
 .rbu-lineup-tab:hover{color:#fff;background:#1a304d}
 .rbu-lineup-tab.is-active{background:linear-gradient(#2e5a8f,#1b3a61);color:#fff;border-color:#6c9cd4;box-shadow:inset 0 2px 0 #9cc8f7}
 .rbu-lineup-body{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;padding:10px 12px 70px;scrollbar-color:#34547c #08101c}
 .rbu-lineup-formbar{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px}
 .rbu-lineup-formation-chips{display:flex;gap:5px;flex-wrap:wrap}
 .rbu-lineup-chip-btn{background:#0f1e33;border:2px solid #2b486c;color:#c3d7ef;border-radius:4px;padding:6px 8px;font-size:8px;letter-spacing:.5px;box-shadow:0 2px 0 #03070f}
 .rbu-lineup-chip-btn:hover{color:#fff;border-color:#4f79aa}
 .rbu-lineup-chip-btn.is-active{background:linear-gradient(#ffd980,#dfa433);color:#281400;border-color:#fff2c4;font-weight:700}
 .rbu-lineup-formbar-right{display:flex;gap:5px;flex-wrap:wrap;align-items:center}
 .rbu-lineup-pill{display:inline-flex;gap:4px;align-items:center;background:#0c1a2d;border:1px solid #2c4a6e;border-radius:3px;padding:4px 6px;font-size:8px;color:#a8c1de;white-space:nowrap}
 .rbu-lineup-pill b{color:#ffd980;font-size:9px}
 .rbu-lineup-formdesc{display:flex;gap:8px;align-items:center;font-size:8px;background:#0b1729;border-left:3px solid var(--team-s);padding:5px 8px;margin-bottom:8px;color:#b9cfe8}
 .rbu-lineup-formdesc b{color:#fff;letter-spacing:.5px;white-space:nowrap}
 .rbu-lineup-moving-banner{display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:linear-gradient(#4a3510,#2d2009);border:2px solid #ffd166;color:#ffe8ae;padding:6px 8px;border-radius:4px;font-size:9px;margin-bottom:8px}
 .rbu-lineup-moving-banner b{color:#fff}
 .rbu-lineup-field-wrap{width:100%;overflow:hidden}
 .rbu-lineup-field{position:relative;width:100%;max-width:1160px;height:900px;margin:0 auto;background:radial-gradient(ellipse at 50% 45%,#1f5133 0%,#143c27 55%,#0c2a1b 100%);border:3px solid #3f7a4c;border-radius:6px;box-shadow:inset 0 0 0 3px rgba(0,0,0,.35),0 5px 0 #03070f;overflow:hidden}
 .rbu-lineup-field::before{content:"";position:absolute;inset:14px;border:2px solid rgba(255,255,255,.16);pointer-events:none}
 .rbu-lineup-yard{position:absolute;left:0;right:0;height:1px;background:rgba(255,255,255,.13);pointer-events:none}
 .rbu-lineup-yard span{position:absolute;left:5px;top:-7px;font-size:7px;color:rgba(255,255,255,.3)}
 .rbu-lineup-endzone{position:absolute;left:0;right:0;top:4px;text-align:center;font-size:8px;color:rgba(255,255,255,.34);letter-spacing:1px;pointer-events:none;text-shadow:1px 1px 0 rgba(0,0,0,.4)}
 .rbu-lineup-slot{position:absolute;transform:translate(-50%,-50%);width:clamp(96px,12.2vw,132px);display:flex;flex-direction:column;align-items:center;z-index:2}
 .rbu-lineup-slot.is-moving{cursor:crosshair}
 .rbu-lineup-slot.is-moving .rbu-lineup-card{outline:2px dashed #ffd166;outline-offset:2px}
 .rbu-lineup-slot.is-dragover{outline:3px dashed #ffd166;outline-offset:2px;border-radius:4px}
 .rbu-lineup-slot-label{font-size:8.5px;color:#ffe8ae;background:rgba(4,12,20,.88);border:1px solid #3b6380;border-radius:2px;padding:1px 4px;margin-bottom:2px;text-align:center;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;letter-spacing:.5px;text-shadow:1px 1px 0 #000}
 .rbu-lineup-slot-label i{font-style:normal;color:#ffd166;font-size:6px}
 .rbu-lineup-card{width:100%;position:relative;border:2px solid #2b4566;border-top:4px solid var(--trait,#c0c7d1);border-left:4px solid var(--pos,#3b82f6);border-radius:4px;background:linear-gradient(180deg,#172b45 0%,#0c192b 100%);color:#f2f7ff;padding:4px 4px 3px;cursor:grab;box-shadow:0 3px 0 #02060d;text-align:left;user-select:none;transition:transform .08s ease,box-shadow .08s ease;min-height:96px;overflow:hidden}
 .rbu-lineup-card:hover{transform:translateY(-2px);box-shadow:0 5px 0 #02060d,0 0 0 2px rgba(255,209,102,.35);z-index:5}
 .rbu-lineup-card:focus-visible,.rbu-lineup-backup-row:focus-visible,.rbu-lineup-bench-card:focus-visible,.rbu-lineup-depth-player:focus-visible{outline:2px solid #ffd166;outline-offset:2px}
 .rbu-lineup-card.pos-off{--pos:#3b9cff}
 .rbu-lineup-card.pos-def{--pos:#ff6b5e}
 .rbu-lineup-card.pos-st{--pos:#7ee08c}
 .rbu-lineup-card.trait-normal{--trait:#c7d0dc}
 .rbu-lineup-card.trait-star{--trait:#ffcf4d}
 .rbu-lineup-card.trait-superstar{--trait:#a56bff;background:linear-gradient(180deg,#221739 0%,#100b1e 100%);border-color:#5b3b8f}
 .rbu-lineup-card.trait-xfactor{--trait:#ff6a4d;border-color:#ffb34d;background:linear-gradient(180deg,#3a1815 0%,#1b0b0b 100%);animation:rbuXfGlow 2.2s ease-in-out infinite}
 .rbu-lineup-card.is-injured{opacity:.72;filter:saturate(.6)}
 .rbu-lineup-card.is-outofpos{border-bottom:2px dashed #ff9f43}
 .rbu-lineup-card.is-dragging{opacity:.45}
 .rbu-lineup-card-head{display:flex;align-items:flex-start;gap:3px;height:36px;position:relative}
 .rbu-lineup-face{width:34px;height:40px;flex:0 0 34px;border:1px solid #3b5b80;border-radius:2px;background:linear-gradient(#314b6a,#1a2d47);overflow:hidden;display:flex;align-items:center;justify-content:center;image-rendering:pixelated}
 .rbu-lineup-face img{width:100%;height:100%;object-fit:cover;image-rendering:pixelated;display:block}
 .rbu-lineup-face-fallback{font-size:9px;color:#dbe8f8}
 .rbu-lineup-jersey{margin-left:auto;font-size:8px;color:#ffd980;background:#0a1524;border:1px solid #324f73;border-radius:2px;padding:1px 3px;position:absolute;right:0;top:18px;line-height:1.3}
 .rbu-lineup-pos{font-size:8px;color:#d6e6f8;background:#0b1729;border:1px solid #324f73;padding:1px 3px;border-radius:2px;position:absolute;right:0;top:0;line-height:1.3}
 .rbu-lineup-card-name{font-size:10.5px;color:#fff;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:0;text-shadow:1px 1px 0 #000}
 .rbu-lineup-card-ovr{font-size:8.5px;color:#bcd2ea;margin-top:1px}
 .rbu-lineup-card-ovr b{color:#fff;font-size:13px;margin-right:1px}
 .rbu-lineup-nat{float:right;color:#ffd980;font-size:6px}
 .rbu-lineup-card-tags{display:flex;align-items:center;gap:2px;margin-top:2px;overflow:hidden}
 .rbu-xp{font-size:7.5px;color:#ffe6a6;background:#1b1608;border:1px solid #705a24;border-radius:2px;padding:1px 2px;white-space:nowrap}
 .rbu-lineup-ability{font-size:7.5px;margin-top:2px;color:#9be7ff;background:#08202e;border:1px solid #1f546b;border-radius:2px;padding:1px 3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:0;text-transform:uppercase}
 .rbu-lineup-ability.is-none{color:#6f86a3;background:#0c1726;border-color:#243a56}
 .rbu-lineup-ability.is-xf{color:#2a0900;background:linear-gradient(90deg,#ffd166,#ff8a5c);border-color:#fff0bd;font-weight:700}
 .rbu-lineup-chips{display:flex;flex-wrap:wrap;gap:2px;margin-top:2px;min-height:0}
 .rbu-chip{display:inline-block;font-size:7.5px;padding:1px 3px;border-radius:2px;border:1px solid #3c597c;background:#0d1c31;color:#c6d9ef;white-space:nowrap;line-height:1.4;vertical-align:middle;font-weight:400;letter-spacing:0}
 .rbu-chip-inj{background:#4b1010;border-color:#ff6b5e;color:#ffd7d2}
 .rbu-chip-fat{background:#4a2a06;border-color:#ffb347;color:#ffe2b5}
 .rbu-chip-tired{background:#2f2a0c;border-color:#c9b24a;color:#f4e9a8}
 .rbu-chip-good{background:#0b3021;border-color:#4ecb8b;color:#baf7d8}
 .rbu-chip-bad{background:#3d1420;border-color:#e76b8a;color:#ffd0dc}
 .rbu-chip-res{background:#1e1b3b;border-color:#8b7ce8;color:#d9d2ff}
 .rbu-trait{display:inline-flex;align-items:center;gap:2px;font-size:7.5px;padding:1px 3px;border-radius:2px;border:1px solid;line-height:1.35;white-space:nowrap;font-weight:700;letter-spacing:0;flex:0 0 auto}
 .rbu-trait em{font-style:normal;font-size:7px}
 .rbu-trait-normal{background:linear-gradient(180deg,#eef2f7,#b5c0cd);color:#172231;border-color:#f8fafc}
 .rbu-trait-star{background:linear-gradient(180deg,#ffe9a1,#e6ae2f);color:#3a2400;border-color:#fff6d6}
 .rbu-trait-superstar{background:linear-gradient(180deg,#a274ff,#5b2fc9);color:#fff;border-color:#dcc6ff}
 .rbu-trait-xfactor{background:linear-gradient(110deg,#ff3b2f 0%,#ffd166 35%,#ff3b2f 70%,#ffd166 100%);background-size:220% 100%;color:#2a0700;border-color:#fff0b3;animation:rbuXfShift 2.4s linear infinite;box-shadow:0 0 7px rgba(255,96,64,.8)}
 .rbu-xf-flash{font-weight:900}
 .rbu-lineup-backups{width:100%;display:flex;flex-direction:column;gap:2px;margin-top:3px}
 .rbu-lineup-backup-row{display:flex;align-items:center;gap:2px;background:rgba(7,16,29,.96);border:1px solid #2b4769;border-radius:2px;padding:1px 2px;font-size:7.5px;color:#cfe0f3;cursor:grab;min-height:17px;line-height:1.3;position:relative}
 .rbu-lineup-backup-row:hover{border-color:#5f8dc0;background:#10233b;z-index:4}
 .rbu-lineup-backup-row.is-dragover{outline:2px dashed #ffd166}
 .rbu-lineup-backup-row.is-injured{opacity:.65}
 .rbu-lineup-backup-row .bk-depth{color:#ffd980;font-size:7px;flex:0 0 auto}
 .rbu-lineup-backup-row .bk-pos{color:#8fb3d8;font-size:7px;flex:0 0 auto}
 .rbu-lineup-backup-row .bk-name{flex:1 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700;color:#eef5ff}
 .rbu-lineup-backup-row .bk-ovr{color:#fff;flex:0 0 auto}
 .rbu-lineup-backup-row .bk-trait{flex:0 0 auto}
 .rbu-bk-xfactor{color:#ff8f6b}
 .rbu-bk-superstar{color:#c49cff}
 .rbu-bk-star{color:#ffd166}
 .rbu-bk-normal{color:#c7d0dc}
 .rbu-bk-inj{color:#ff8c82;flex:0 0 auto}
 .bk-btns{display:flex;gap:1px;flex:0 0 auto}
 .bk-btns button{font-family:inherit;font-size:7px;line-height:1;padding:2px 2px;background:#1a3352;color:#dbeafe;border:1px solid #3d628d;border-radius:1px;cursor:pointer}
 .bk-btns button:hover{background:#2a507d}
 .rbu-lineup-empty{width:100%;min-height:86px;border:2px dashed #57718f;border-radius:4px;background:rgba(5,14,25,.72);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;color:#a9c3de;font-size:8.5px;text-align:center;padding:4px;cursor:pointer}
 .rbu-lineup-empty:hover{border-color:#ffd166;color:#fff}
 .rbu-lineup-empty span{font-size:7px;color:#7f9ab7}
 .rbu-lineup-bench{max-width:1160px;margin:10px auto 0;background:#0a1627;border:2px solid #274462;border-radius:5px;padding:7px;box-shadow:0 4px 0 #03070f}
 .rbu-lineup-bench.is-dragover{border-color:#ffd166;box-shadow:0 0 0 2px rgba(255,209,102,.4)}
 .rbu-lineup-bench-head{display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px}
 .rbu-lineup-bench-title{font-size:9px;color:#ffd980;letter-spacing:1px}
 .rbu-lineup-bench-title small{color:#9db6d4;font-size:7px;letter-spacing:0;margin-left:4px}
 .rbu-lineup-bench-hint{font-size:7px;color:#8ea9c8}
 .rbu-lineup-bench-empty{font-size:8px;color:#9db6d4}
 .rbu-lineup-bench-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:4px;max-height:190px;overflow-y:auto;padding-right:2px}
 .rbu-lineup-bench-card{display:flex;align-items:center;gap:4px;background:linear-gradient(180deg,#14263e,#0d1a2e);border:1px solid #2e4c70;border-left:3px solid var(--pos,#3b82f6);border-radius:3px;padding:4px 5px;font-size:7px;color:#e8f1fc;cursor:grab;min-width:0}
 .rbu-lineup-bench-card.pos-off{--pos:#3b9cff}.rbu-lineup-bench-card.pos-def{--pos:#ff6b5e}.rbu-lineup-bench-card.pos-st{--pos:#7ee08c}
 .rbu-lineup-bench-card:hover{border-color:#6b9bd1;background:#1a3352}
 .rbu-lineup-bench-card b{flex:1 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700}
 .rbu-lineup-bench-card .bc-pos{color:#9cc3ec;font-size:6px;flex:0 0 auto}
 .rbu-lineup-bench-card .bc-ovr{color:#ffd980;flex:0 0 auto;font-weight:700}
 .rbu-lineup-bench-card .bc-inj{color:#ff8c82}
 .rbu-lineup-bench-card.is-dragging{opacity:.4}
 .rbu-lineup-bench-card.trait-xfactor{border-color:#ffb34d;box-shadow:0 0 6px rgba(255,106,77,.45)}
 .rbu-lineup-bench-card.trait-superstar{border-color:#7c5ac7}
 .rbu-trait-dot{flex:0 0 auto;font-size:7px}
 .rbu-lineup-list{max-width:1160px;margin:0 auto;display:flex;flex-direction:column;gap:10px}
 .rbu-lineup-list h3,.rbu-lineup-spec-head h3,.rbu-lineup-ps-section h3,.rbu-lineup-modal h4{margin:0 0 6px;font-size:10px;color:#ffd980;letter-spacing:1px;font-weight:700}
 .rbu-lineup-list h3 small,.rbu-lineup-ps-section h3 small{color:#9eb8d6;font-size:7px;letter-spacing:0;font-weight:400;margin-left:4px}
 .rbu-lineup-depth-section,.rbu-lineup-roster-section{background:#0a1627;border:2px solid #274462;border-radius:5px;padding:8px;box-shadow:0 4px 0 #03070f}
 .rbu-lineup-depth-row{display:flex;gap:8px;border-bottom:1px solid #1d3550;padding:4px 0;align-items:flex-start}
 .rbu-lineup-depth-row:last-child{border-bottom:0}
 .rbu-lineup-depth-slot{flex:0 0 110px;display:flex;flex-direction:column;gap:2px;font-size:8px;color:#fff}
 .rbu-lineup-depth-slot span{font-size:6px;color:#8ea9c8}
 .rbu-lineup-depth-players{display:flex;flex-wrap:wrap;gap:4px;flex:1 1 auto;min-width:0}
 .rbu-lineup-depth-player{display:inline-flex;align-items:center;gap:4px;background:#12243b;border:1px solid #2f4e73;border-radius:3px;padding:3px 5px;font-size:7px;color:#dce9f8;cursor:pointer;flex-wrap:wrap}
 .rbu-lineup-depth-player.is-starter{background:#173457;border-color:#6ca3dc;color:#fff}
 .rbu-lineup-depth-player em{font-style:normal;color:#ffd980;font-size:6px}
 .rbu-lineup-depth-player span{color:#b8cfe8;font-size:6px}
 .rbu-lineup-depth-empty{font-size:7px;color:#ff9f8f}
 .rbu-lineup-mini,.rbu-lineup-btn-mini{font-family:inherit;font-size:6px;background:#1a3352;color:#dbeafe;border:1px solid #3d628d;border-radius:2px;padding:2px 4px;cursor:pointer;line-height:1.3}
 .rbu-lineup-mini:hover,.rbu-lineup-btn-mini:hover{background:#2a507d}
 .rbu-lineup-table-wrap{width:100%;overflow-x:auto}
 .rbu-lineup-table{width:100%;border-collapse:collapse;font-size:7px;min-width:760px}
 .rbu-lineup-table th{text-align:left;color:#ffd980;background:#0d1e34;padding:5px 4px;border-bottom:2px solid #2e4c70;font-size:6px;letter-spacing:1px;white-space:nowrap}
 .rbu-lineup-table td{padding:4px 4px;border-bottom:1px solid #1c324b;vertical-align:middle;color:#d5e4f5}
 .rbu-lineup-roster-row{cursor:pointer}
 .rbu-lineup-roster-row:hover td{background:#132a45}
 .rbu-lineup-roster-row.is-in-lineup td.nm b{color:#fff}
 .rbu-lineup-table td.num{color:#ffd980;white-space:nowrap}
 .rbu-lineup-table td.nm b{margin-right:3px;color:#e9f2fd}
 .rbu-lineup-table td.ovr b{font-size:10px;color:#fff}
 .rbu-lineup-table td.ab{color:#9be7ff;max-width:140px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 .rbu-lineup-table .rbu-trait em{display:none}
 .rbu-lineup-spec-head{display:flex;justify-content:space-between;gap:10px;align-items:flex-start;flex-wrap:wrap;margin-bottom:8px}
 .rbu-lineup-spec-head p{margin:0;font-size:8px;color:#a9c1dd;max-width:720px;line-height:1.6}
 .rbu-lineup-summary-pills{display:flex;gap:5px;flex-wrap:wrap}
 .rbu-lineup-spec-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:8px}
 .rbu-lineup-spec-card{background:linear-gradient(180deg,#0f2036,#0a1627);border:2px solid #29476a;border-radius:5px;padding:8px;box-shadow:0 4px 0 #03070f;display:flex;flex-direction:column;gap:6px}
 .rbu-lineup-spec-card.is-none{border-style:dashed;opacity:.9}
 .rbu-lineup-spec-title{display:flex;align-items:center;gap:6px}
 .rbu-lineup-spec-title h4{margin:0;font-size:10px;color:#fff;letter-spacing:.5px}
 .rbu-lineup-spec-side{font-size:6px;text-transform:uppercase;padding:2px 4px;border-radius:2px;border:1px solid #44688f;color:#d7e8fb;background:#12283f;letter-spacing:.5px}
 .rbu-lineup-spec-side.side-offense{border-color:#3b9cff;color:#c7e5ff}.rbu-lineup-spec-side.side-defense{border-color:#ff6b5e;color:#ffd6d1}.rbu-lineup-spec-side.side-special{border-color:#7ee08c;color:#ccf5d3}
 .rbu-lineup-spec-desc{margin:0;font-size:7px;color:#9eb8d6;line-height:1.6}
 .rbu-lineup-spec-pick{display:flex;align-items:center;gap:7px;background:#081425;border:1px solid #2b486b;border-radius:4px;padding:6px}
 .rbu-lineup-spec-pick b{display:block;font-size:9px;color:#fff}
 .rbu-lineup-spec-pick small{display:block;font-size:7px;color:#9db8d6}
 .rbu-lineup-spec-pick .rbu-pp{font-size:12px;color:#ffd980;background:#13253a;border:1px solid #3a5c85;border-radius:3px;padding:3px 5px;min-width:30px;text-align:center}
 .rbu-lineup-spec-pick>div{flex:1 1 auto;min-width:0}
 .rbu-lineup-auto-tag{font-size:6px;color:#0c2218;background:#7ee08c;border-radius:2px;padding:2px 4px;font-weight:700;letter-spacing:.5px}
 .rbu-lineup-none-pick b{display:block;font-size:8px;color:#ffb0a6}.rbu-lineup-none-pick small{font-size:7px;color:#9db8d6}
 .rbu-lineup-spec-label{display:flex;flex-direction:column;gap:3px;font-size:6px;color:#9eb8d6;letter-spacing:1px}
 .rbu-lineup-spec-label select,.rbu-lineup-poschange select{font-family:inherit;font-size:8px;padding:6px 6px;background:#0a182b;color:#eef5ff;border:2px solid #34567f;border-radius:3px;width:100%;cursor:pointer}
 .rbu-lineup-spec-map{font-size:6px;color:#8fa9c6;letter-spacing:0}
 .rbu-lineup-ps{max-width:1160px;margin:0 auto;display:flex;flex-direction:column;gap:10px}
 .rbu-lineup-ps-section{background:#0a1627;border:2px solid #274462;border-radius:5px;padding:8px;box-shadow:0 4px 0 #03070f}
 .rbu-lineup-ps-note{margin:0 0 7px;font-size:7px;color:#9eb8d6;line-height:1.6}
 .rbu-lineup-ps-empty{font-size:8px;color:#9eb8d6;padding:10px;border:1px dashed #35557b;border-radius:4px;text-align:center}
 .rbu-lineup-ps-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(285px,1fr));gap:5px}
 .rbu-lineup-ps-grid.ps-scroll{max-height:300px;overflow-y:auto;padding-right:2px}
 .rbu-lineup-ps-card{display:flex;align-items:center;gap:6px;background:#102137;border:1px solid #2c4b70;border-radius:4px;padding:5px 6px;min-width:0}
 .rbu-lineup-ps-card .ps-num{font-size:8px;color:#ffd980;background:#0a1627;border:1px solid #34557d;border-radius:3px;padding:3px 4px;min-width:28px;text-align:center}
 .rbu-lineup-ps-card .ps-info{flex:1 1 auto;min-width:0}
 .rbu-lineup-ps-card .ps-info b{display:block;font-size:8px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 .rbu-lineup-ps-card .ps-info small{display:block;font-size:6px;color:#9fb9d7}
 .rbu-lineup-modal{position:absolute;inset:0;z-index:60;background:rgba(2,6,12,.84);display:flex;align-items:flex-start;justify-content:center;padding:16px;overflow-y:auto}
 .rbu-lineup-embed .rbu-lineup-modal{position:fixed;z-index:120}
 .rbu-lineup-modal-card{position:relative;width:100%;max-width:1020px;background:linear-gradient(180deg,#0f2036,#091525);border:3px solid var(--team-s,#ffd166);border-radius:6px;box-shadow:0 8px 0 #02050b,0 0 0 3px #03070f;padding:10px;margin:auto 0}
 .rbu-lineup-modal-x{position:absolute;right:7px;top:7px;z-index:2;font-family:inherit;font-size:11px;background:#3b1420;color:#ffd8d2;border:2px solid #a94757;border-radius:3px;padding:4px 6px;cursor:pointer}
 .rbu-lineup-modal-x:hover{background:#5a1c2c}
 .rbu-lineup-profile-head{display:flex;gap:10px;align-items:center;padding:8px 44px 8px 8px;border-radius:4px;border:2px solid #2c4b70;border-left:5px solid var(--pos,#3b82f6);background:linear-gradient(100deg,#17304e,#0b1829);flex-wrap:wrap}
 .rbu-lineup-profile-head.pos-off{--pos:#3b9cff}.rbu-lineup-profile-head.pos-def{--pos:#ff6b5e}.rbu-lineup-profile-head.pos-st{--pos:#7ee08c}
 .rbu-lineup-profile-head.trait-xfactor{border-color:#ffb34d;background:linear-gradient(100deg,#3a1815,#180b0b)}
 .rbu-lineup-profile-head.trait-superstar{border-color:#7c5ac7;background:linear-gradient(100deg,#24183c,#100b1e)}
 .rbu-lineup-profile-face{position:relative;width:104px;height:126px;flex:0 0 104px;border:2px solid #ffd166;border-radius:4px;background:#152a44;overflow:hidden;image-rendering:pixelated;display:flex;align-items:center;justify-content:center}
 .rbu-lineup-profile-face img{width:100%;height:100%;object-fit:cover;image-rendering:pixelated;display:block}
 .rbu-lineup-profile-fallback{font-size:24px;color:#eaf2ff}
 .rbu-lineup-profile-num{position:absolute;left:3px;bottom:3px;font-size:8px;color:#ffd980;background:rgba(5,13,24,.9);border:1px solid #3d5f86;border-radius:2px;padding:2px 4px}
 .rbu-lineup-profile-name{flex:1 1 220px;min-width:0}
 .rbu-lineup-profile-pos{font-size:8px;color:#ffe3a3;letter-spacing:1px}
 .rbu-lineup-profile-name h2{margin:3px 0 4px;font-size:16px;color:#fff;line-height:1.35;text-shadow:2px 2px 0 #03070f;overflow-wrap:anywhere}
 .rbu-lineup-profile-bio{font-size:7px;color:#a9c3df;margin-bottom:5px}
 .rbu-lineup-profile-tags{display:flex;flex-wrap:wrap;gap:4px;align-items:center}
 .rbu-xp-big{font-size:8px;padding:3px 5px;border-color:#a4832f;color:#ffe6a6}
 .rbu-lineup-profile-ovr{flex:0 0 auto;text-align:center;background:#081322;border:2px solid #ffd166;border-radius:4px;padding:6px 10px;box-shadow:0 3px 0 #02060d}
 .rbu-lineup-profile-ovr b{display:block;font-size:26px;color:#fff;line-height:1.1;text-shadow:2px 2px 0 #000}
 .rbu-lineup-profile-ovr span{display:block;font-size:7px;color:#ffd980;letter-spacing:1px}
 .rbu-lineup-profile-ovr small{display:block;font-size:6px;color:#9db8d6;margin-top:3px}
 .rbu-lineup-profile-actions{display:flex;flex-wrap:wrap;gap:5px;margin:8px 0 0}
 .rbu-lineup-profile-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:8px}
 .rbu-lineup-profile-grid>section{background:#0a1729;border:2px solid #264464;border-radius:4px;padding:7px;min-width:0}
 .rbu-lineup-profile-grid h4{font-size:8px;margin-bottom:5px;color:#ffd980;letter-spacing:1px}
 .rbu-lineup-devbox{display:flex;gap:7px;align-items:center;flex-wrap:wrap}
 .rbu-lineup-devbox b{display:block;font-size:8px;color:#fff}
 .rbu-lineup-devbox small{display:block;font-size:7px;color:#a6c0dd;line-height:1.6}
 .rbu-lineup-hint{font-size:7px;color:#8faac8;margin:5px 0 0;line-height:1.6}
 .rbu-lineup-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}
 .rbu-lineup-metrics>div{background:#081323;border:1px solid #254463;border-radius:3px;padding:4px 5px}
 .rbu-lineup-metrics span{display:block;font-size:6px;color:#93aecb;letter-spacing:1px}
 .rbu-lineup-metrics b{display:block;font-size:9px;color:#fff;margin-top:2px}
 .rbu-lineup-attr{display:flex;align-items:center;gap:5px;margin-bottom:5px;font-size:7px;color:#bcd2ea}
 .rbu-lineup-attr span{flex:0 0 62px;font-size:6px}
 .rbu-lineup-attr b{flex:0 0 22px;color:#fff;text-align:right;font-size:7px}
 .rbu-lineup-bar{flex:1 1 auto;height:9px;background:#07111f;border:1px solid #2a496b;border-radius:2px;overflow:hidden}
 .rbu-lineup-bar i{display:block;height:100%;background:repeating-linear-gradient(90deg,#5fd1ff 0,#5fd1ff 5px,#2b81b8 5px,#2b81b8 6px)}
 .rbu-lineup-ability-list{display:flex;flex-direction:column;gap:4px}
 .rbu-lineup-ability-row{display:flex;align-items:center;gap:5px;background:#081425;border:1px solid #254463;border-radius:3px;padding:4px 5px;font-size:7px;flex-wrap:wrap}
 .rbu-lineup-ability-row b{color:#dff3ff;font-weight:500;letter-spacing:0;font-size:7px}
 .rbu-lineup-ability-row.is-gamebreaker{border-color:#ffb34d;background:linear-gradient(90deg,#3a1a10,#241008)}
 .rbu-lineup-ability-row.is-empty{color:#89a4c2;font-size:7px}
 .rbu-lineup-ab-badge{font-size:6px;padding:2px 4px;border-radius:2px;border:1px solid #3d648d;background:#132b45;color:#cfe6fb;letter-spacing:.5px;flex:0 0 auto}
 .rbu-lineup-ab-badge.is-xf{background:linear-gradient(90deg,#ffd166,#ff7b54);color:#2a0900;border-color:#fff1c2;font-weight:700}
 .rbu-lineup-ab-badge.ab-gold,.rbu-lineup-ab-badge.ab-platinum{background:linear-gradient(#ffe9a1,#e6ae2f);color:#3a2400;border-color:#fff6d6}
 .rbu-lineup-ab-badge.ab-silver{background:linear-gradient(#eef2f7,#b5c0cd);color:#172231;border-color:#fff}
 .rbu-lineup-ab-badge.ab-bronze{background:#7c4a2c;color:#ffe6d2;border-color:#c5865d}
 .rbu-lineup-roles{margin-top:6px;display:flex;flex-wrap:wrap;gap:3px;align-items:center;font-size:6px;color:#8faac8}
 .rbu-lineup-role{font-size:6px;padding:2px 4px;border:1px solid #35577e;border-radius:2px;background:#10233a;color:#bcd9f5}
 .rbu-lineup-spot-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:4px}
 .rbu-lineup-spot{font-family:inherit;display:flex;flex-direction:column;gap:2px;align-items:flex-start;background:#0e2138;border:1px solid #315274;border-radius:3px;padding:4px 5px;cursor:pointer;color:#e5f0fc;min-width:0}
 .rbu-lineup-spot b{font-size:7px;letter-spacing:0;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
 .rbu-lineup-spot span{font-size:6px;color:#8fd0ff;letter-spacing:0}
 .rbu-lineup-spot:hover:not(:disabled){border-color:#6b9bd1;background:#173457}
 .rbu-lineup-spot.is-current{border-color:#ffd166;background:#2e2a12;box-shadow:inset 0 0 0 1px #ffd166}
 .rbu-lineup-spot.is-current span{color:#ffe6a6}
 .rbu-lineup-spot.is-out span{color:#ffb38a}
 .rbu-lineup-spot:disabled{opacity:.5;cursor:not-allowed}
 .rbu-lineup-poschange{margin-top:7px}
 .rbu-lineup-poschange label{display:flex;flex-direction:column;gap:3px;font-size:6px;color:#9eb8d6;letter-spacing:1px}
 .rbu-lineup-paths{display:flex;flex-wrap:wrap;gap:4px}
 .rbu-lineup-path{font-size:6px;padding:3px 4px;border:1px solid #2f5075;border-radius:2px;background:#0d2036;color:#b8d3ef}
 .rbu-lineup-path b{color:#fff}
 .rbu-lineup-path em{font-style:normal;color:#ffd980}
 .rbu-lineup-path.is-starter{border-color:#4b83bb;background:#143255}
 .rbu-lineup-path.is-none{color:#8faac8;border-style:dashed}
 .rbu-lineup-toast{position:absolute;left:50%;bottom:12px;transform:translateX(-50%) translateY(16px);max-width:min(92vw,720px);background:#102a1e;border:2px solid #59d695;color:#d8ffe9;padding:7px 11px;border-radius:4px;font-size:8px;line-height:1.5;box-shadow:0 4px 0 #02060d;opacity:0;pointer-events:none;transition:opacity .15s ease,transform .15s ease;z-index:90;text-align:center}
 .rbu-lineup-toast.is-on{opacity:1;transform:translateX(-50%) translateY(0)}
 .rbu-lineup-toast.is-warn{background:#3a2c0c;border-color:#ffd166;color:#fff0c2}
 .rbu-lineup-toast.is-err{background:#3d141c;border-color:#ff7b72;color:#ffe0dc}
 .rbu-lineup-ended{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:20px;text-align:center;font-size:10px;color:#d8e8fa}
 .rbu-lineup-ended h2{color:#ffd166;font-size:14px;margin:0}
 @keyframes rbuXfShift{0%{background-position:0% 50%}100%{background-position:220% 50%}}
 @keyframes rbuXfGlow{0%,100%{box-shadow:0 3px 0 #02060d,0 0 0 0 rgba(255,106,77,.15)}50%{box-shadow:0 3px 0 #02060d,0 0 12px 2px rgba(255,140,80,.55)}}
 @media (prefers-reduced-motion:reduce){.rbu-lineup-card.trait-xfactor,.rbu-trait-xfactor{animation:none}.rbu-lineup-card{transition:none}}
 @media (max-width:820px){
  .rbu-lineup-top{padding:7px 8px;gap:7px}.rbu-lineup-brand{flex-basis:100%;min-width:0}.rbu-lineup-logo{width:44px;height:44px;flex-basis:44px;border-width:2px}.rbu-lineup-brand h1{font-size:12px}.rbu-lineup-league{font-size:7px}.rbu-lineup-tagline{display:none}
  .rbu-lineup-ovr{order:3;flex:1 1 100%;gap:3px}.rbu-lineup-ovr>div{flex:1 1 0;min-width:0;padding:3px 2px}.rbu-lineup-ovr b{font-size:13px}.rbu-lineup-ovr span{font-size:6px}
  .rbu-lineup-actions{order:2;margin-left:auto;gap:4px}.rbu-lineup-actions .rbu-lineup-btn{padding:6px 7px;font-size:7px}
  .rbu-lineup-tabs{padding:5px 6px 0;gap:3px}.rbu-lineup-tab{padding:6px 7px;font-size:7px}
  .rbu-lineup-body{padding:7px 6px 64px}.rbu-lineup-formbar{gap:5px}.rbu-lineup-formbar-right{gap:3px}.rbu-lineup-pill{font-size:6px;padding:3px 4px}.rbu-lineup-pill b{font-size:7px}
  .rbu-lineup-formdesc{font-size:7px;flex-wrap:wrap;gap:3px}.rbu-lineup-chip-btn{font-size:7px;padding:5px 6px}
  .rbu-lineup-field{height:700px;border-width:2px}.rbu-lineup-field::before{inset:7px}.rbu-lineup-endzone{font-size:6px;top:2px}.rbu-lineup-yard span{font-size:6px}
  .rbu-lineup-slot{width:clamp(78px,15vw,104px)}.rbu-lineup-slot-label{font-size:7px;padding:1px 2px}.rbu-lineup-slot-label i{display:none}
  .rbu-lineup-card{padding:2px 3px;min-height:0;border-width:1px;border-top-width:3px;border-left-width:3px;box-shadow:0 2px 0 #02060d}.rbu-lineup-card-head{height:27px;gap:2px}.rbu-lineup-face{width:25px;height:29px;flex-basis:25px;border-width:1px}.rbu-lineup-pos{font-size:6px;padding:0 2px}.rbu-lineup-jersey{font-size:6px;padding:0 2px;top:14px}.rbu-lineup-card-name{font-size:8.5px}.rbu-lineup-card-ovr{font-size:7px}.rbu-lineup-card-ovr b{font-size:10px}.rbu-lineup-nat{display:none}.rbu-lineup-ability{display:none}.rbu-lineup-card-tags{flex-wrap:wrap}.rbu-lineup-card .rbu-trait em{display:none}.rbu-xp{font-size:6px;padding:1px 2px}.rbu-lineup-backups{display:flex;gap:1px;margin-top:1px}.rbu-lineup-backup-row{font-size:6px;min-height:13px;padding:0 2px;gap:1px}.rbu-lineup-backup-row .bk-pos{display:none}.rbu-lineup-backup-row .bk-btns{display:none}.rbu-lineup-empty{min-height:54px;font-size:7px}.rbu-lineup-empty span{display:none}
  .rbu-lineup-bench-grid{grid-template-columns:repeat(auto-fill,minmax(140px,1fr));max-height:160px}.rbu-lineup-bench-hint{display:none}
  .rbu-lineup-spec-grid,.rbu-lineup-ps-grid{grid-template-columns:1fr}.rbu-lineup-spec-head p{font-size:7px}
  .rbu-lineup-modal{padding:6px;align-items:flex-start}.rbu-lineup-modal-card{padding:7px}.rbu-lineup-profile-head{padding:6px 34px 6px 6px;gap:7px}.rbu-lineup-profile-face{width:72px;height:88px;flex-basis:72px}.rbu-lineup-profile-name h2{font-size:12px}.rbu-lineup-profile-ovr b{font-size:19px}.rbu-lineup-profile-grid{grid-template-columns:1fr}.rbu-lineup-spot-grid{grid-template-columns:repeat(auto-fill,minmax(82px,1fr))}.rbu-lineup-table{min-width:660px}.rbu-lineup-depth-slot{flex-basis:74px;font-size:7px}
 }
 @media (max-width:430px){.rbu-lineup-field{height:660px}.rbu-lineup-slot{width:72px}.rbu-lineup-slot-label{font-size:6.5px}.rbu-lineup-face{width:24px;height:28px;flex-basis:24px}.rbu-lineup-card-name{font-size:8px}.rbu-lineup-jersey{top:13px}.rbu-lineup-card-ovr b{font-size:9px}.rbu-lineup-card-pos{display:none}.rbu-lineup-backup-row{font-size:5.5px;min-height:12px}}
 .rbu-lineup-shell{container-type:inline-size;--bg:#07101e;--panel:#0c1a2e;--panel2:#10233d;--line:#27466c;--line2:#3b6494;--gold:#ffd166;--ink:#eef4fc;--muted:#9cb1cc;--good:#6ee7a8;--bad:#ff7b72;font-family:"Arial","Helvetica Neue",Helvetica,sans-serif;font-size:12px;line-height:1.4;-webkit-font-smoothing:antialiased;background:radial-gradient(circle at 50% 0%,#122b4d 0%,#081321 55%,#050b14 100%);color:var(--ink)}
 .rbu-lineup-embed{height:auto;min-height:700px;border:0;border-radius:0;box-shadow:none;background:transparent}
 .rbu-lineup-embed .rbu-lineup-body{overflow:visible;flex:none}
 .rbu-lineup-shell .rbu-lineup-top{background:linear-gradient(115deg,rgba(255,255,255,.12),transparent 38%),repeating-linear-gradient(135deg,rgba(255,255,255,.045) 0 2px,transparent 2px 14px),linear-gradient(100deg,var(--team-p,#0b2265) 0%,#0a1730 72%,#070f1c 100%);border:0;border-bottom:3px solid var(--team-s,#ffd166);box-shadow:0 4px 18px rgba(0,0,0,.45);padding:12px 18px;gap:14px}
 .rbu-lineup-logo{width:62px;height:62px;flex-basis:62px;border:2px solid var(--team-s,#ffd166);border-radius:8px;background:#0b1628;box-shadow:0 3px 0 rgba(0,0,0,.45)}
 .rbu-lineup-logo img{background:#fff;image-rendering:auto}
 .rbu-lineup-league{font:700 10px Arial,sans-serif;color:#ffdf9b;letter-spacing:1.4px}
 .rbu-lineup-brand h1{margin:1px 0 2px;font:900 clamp(19px,2.1cqw,28px)/1.1 Arial,sans-serif;letter-spacing:.2px;text-transform:uppercase;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.4);overflow-wrap:anywhere}
 .rbu-lineup-tagline{font:600 9px Arial,sans-serif;letter-spacing:1.6px;color:rgba(255,255,255,.68)}
 .rbu-lineup-ovr{gap:5px}
 .rbu-lineup-ovr>div{min-width:56px;background:rgba(4,10,20,.72);border:1px solid rgba(255,255,255,.24);border-radius:6px;padding:5px 8px;box-shadow:0 2px 0 rgba(0,0,0,.4)}
 .rbu-lineup-ovr>div:first-child{background:linear-gradient(#1a8c56,#0f5c37);border-color:#6fe0a2}
 .rbu-lineup-ovr span{font:700 8px Arial,sans-serif;color:#ffe3a3;letter-spacing:1px}
 .rbu-lineup-ovr b{font:900 20px/1 Arial,sans-serif;margin-top:3px;color:#fff}
 .rbu-lineup-btn,.rbu-lineup-chip-btn,.rbu-lineup-tab,.rbu-lineup-btn-mini,.rbu-lineup-mini{font-family:"Arial","Helvetica Neue",sans-serif}
 .rbu-lineup-btn{border-radius:5px;border:1px solid rgba(255,255,255,.28);background:linear-gradient(#27415f,#14263d);font:700 10px Arial,sans-serif;padding:8px 12px;box-shadow:0 2px 0 rgba(0,0,0,.35);letter-spacing:.3px}
 .rbu-lineup-btn:hover:not(:disabled){background:linear-gradient(#345675,#1a314e)}
 .rbu-lineup-auto{background:linear-gradient(#ffe08a,#e2a72f)!important;color:#241400!important;border-color:#fff3c4!important;text-shadow:none}
 .rbu-lineup-back{background:linear-gradient(#223a57,#102037)}
 .rbu-lineup-shell .rbu-lineup-tabs{background:linear-gradient(180deg,#0d1d34,#08111f);padding:0 16px;gap:2px;border:0;border-bottom:1px solid #263f60;flex-wrap:wrap}
 .rbu-lineup-tabs .rbu-lineup-tab{font:800 12px/1 Arial,sans-serif;letter-spacing:.8px;text-transform:uppercase;color:#a9bfdc;background:transparent;border:0;border-bottom:3px solid transparent;border-radius:0;padding:12px 15px 10px}
 .rbu-lineup-tabs .rbu-lineup-tab:hover{color:#fff;background:rgba(255,255,255,.05)}
 .rbu-lineup-tabs .rbu-lineup-tab.is-active{background:rgba(255,209,102,.1);color:#ffd166;border-bottom-color:#ffd166;box-shadow:none}
 .rbu-lineup-shell .rbu-lineup-body{padding:12px 16px 80px;background:transparent;scrollbar-color:#34547c #08101c}
 .rbu-lineup-shell .rbu-lineup-body:has(.lineup-board){background:transparent}
 .rbu-lineup-body .rbu-lineup-formbar{gap:8px;margin-bottom:7px}
 .rbu-lineup-chip-btn{background:#0f2037;border:1px solid #315176;color:#bdd3ee;border-radius:5px;padding:6px 10px;font:700 10px Arial,sans-serif;box-shadow:none}
 .rbu-lineup-chip-btn:hover{border-color:#5c8dc4;color:#fff}
 .rbu-lineup-chip-btn.is-active{background:linear-gradient(#ffe08a,#e2a72f);color:#261500;border-color:#fff2c2;box-shadow:0 2px 0 rgba(0,0,0,.3)}
 .rbu-lineup-pill{background:#0b182b;border:1px solid #2c4a6e;border-radius:4px;padding:5px 7px;font:600 9px Arial,sans-serif;color:#a9c1de}
 .rbu-lineup-pill b{font:800 10px Arial,sans-serif;color:#ffd980}
 .rbu-lineup-body:has(.lineup-board) .rbu-lineup-formdesc{background:linear-gradient(90deg,rgba(8,18,33,.95),rgba(8,18,33,.55));border:1px solid #263f60;border-left:3px solid var(--team-s,#ffd166);border-radius:5px;color:#bfd4ee;font:600 10px Arial,sans-serif;padding:7px 10px;margin-bottom:10px;gap:6px}
 .rbu-lineup-formdesc b{font:800 11px Arial,sans-serif;color:#fff;letter-spacing:.5px}
 .rbu-lineup-field-wrap{width:100%;padding:0;overflow:visible}
 .rbu-lineup-field-wrap .lineup-board{display:block;position:relative;width:100%;max-width:1280px;height:700px;margin:0 auto;padding:0;overflow:hidden;font-family:Arial,Helvetica,sans-serif;border:2px solid #0b1a2c;border-radius:10px;background:radial-gradient(ellipse at 50% 45%,rgba(255,255,255,.10),transparent 68%),linear-gradient(180deg,rgba(0,0,0,.35),transparent 8%,transparent 92%,rgba(0,0,0,.4)),repeating-linear-gradient(180deg,#1c6d45 0 35px,#17603c 35px 70px);box-shadow:0 8px 22px rgba(0,0,0,.5),inset 0 0 0 2px rgba(255,255,255,.08)}
 .lineup-board::before{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(90deg,rgba(255,255,255,.045) 0 1px,transparent 1px 5%);z-index:0}
 .lineup-board::after{content:"";position:absolute;left:28px;right:28px;top:26px;bottom:26px;border:2px solid rgba(255,255,255,.28);pointer-events:none;z-index:0}
 .lineup-board .rbu-lineup-endzone{position:absolute;left:0;right:0;height:26px;display:flex;align-items:center;justify-content:center;font:800 10px/1 Arial,sans-serif;letter-spacing:2.5px;color:rgba(255,255,255,.74);background:linear-gradient(90deg,rgba(0,0,0,.55),rgba(0,0,0,.25) 50%,rgba(0,0,0,.55));pointer-events:none;z-index:0;text-shadow:0 1px 2px rgba(0,0,0,.5);text-transform:uppercase}
 .lineup-board .rbu-lineup-endzone.ez-top{top:0;bottom:auto;border-bottom:1px solid rgba(255,255,255,.25)}
 .lineup-board .rbu-lineup-endzone.ez-bottom{top:auto;bottom:0;justify-content:flex-start;padding-left:28px;border-top:1px solid rgba(255,255,255,.25)}
 .lineup-board .rbu-lineup-yard{position:absolute;left:28px;right:28px;height:2px;background:rgba(255,255,255,.22);pointer-events:none;z-index:0}
 .lineup-board .rbu-lineup-yard::before,.lineup-board .rbu-lineup-yard::after{content:"";position:absolute;left:0;right:0;height:7px;background:repeating-linear-gradient(90deg,rgba(255,255,255,.34) 0 2px,transparent 2px 5%)}
 .lineup-board .rbu-lineup-yard::before{top:-7px}
 .lineup-board .rbu-lineup-yard::after{bottom:-7px}
 .lineup-board .rbu-lineup-yard span{position:absolute;left:50%;top:-15px;transform:translateX(-50%);font:800 10px Arial,sans-serif;color:rgba(255,255,255,.46);text-shadow:0 1px 1px rgba(0,0,0,.45)}
 .lineup-board .rbu-lineup-slot{position:absolute;left:var(--sx,50%);top:var(--sy,50%);transform:translateX(-50%);width:clamp(86px,9.2cqw,118px);min-width:0;display:flex;flex-direction:column;align-items:stretch;z-index:2;filter:none}
 .lineup-board .rbu-lineup-slot.is-dragover{outline:2px dashed #ffd166;outline-offset:3px;border-radius:6px}
 .lineup-board .rbu-lineup-slot.is-moving .rbu-lineup-card{outline:2px dashed #ffd166;outline-offset:2px}
 .lineup-board .rbu-lineup-slot-label{order:0;width:auto;max-width:100%;margin:0 auto 4px;background:rgba(4,11,20,.88);color:#ffd88a;border:1px solid rgba(255,255,255,.22);border-radius:3px;padding:1px 6px;font:800 9px/1.45 Arial,sans-serif;letter-spacing:.5px;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 1px #000}
 .lineup-board .rbu-lineup-slot-label i{font:700 8px Arial,sans-serif;color:#b7d8ff;margin-left:2px}
 .lineup-board .rbu-lineup-card{padding:0;min-height:0;animation:none;overflow:hidden;background:linear-gradient(180deg,#13243b,#091321);border:1px solid #35557d;border-top:3px solid var(--trait,#c7d0dc);border-radius:6px;box-shadow:0 4px 10px rgba(0,0,0,.5);transition:transform .1s ease,box-shadow .1s ease}
 .lineup-board .rbu-lineup-card:hover{transform:translateY(-2px);box-shadow:0 8px 16px rgba(0,0,0,.55),0 0 0 1px rgba(255,209,102,.5);z-index:6}
 .lineup-board .rbu-lineup-card.trait-superstar{border-top-color:#a56bff;background:linear-gradient(180deg,#241638,#0b101e)}
 .lineup-board .rbu-lineup-card.trait-xfactor{border-top-color:#ff6a4d;background:linear-gradient(180deg,#341712,#0c101c);box-shadow:0 0 12px rgba(255,106,77,.4)}
 .lineup-board .rbu-lineup-card.trait-star{border-top-color:#ffcf4d}
 .lineup-board .rbu-lineup-card-head{position:relative;width:100%;height:clamp(72px,7.4cqw,92px);overflow:hidden;background:radial-gradient(circle at 50% 28%,rgba(255,255,255,.18),transparent 58%),repeating-linear-gradient(135deg,rgba(255,255,255,.05) 0 2px,transparent 2px 12px),linear-gradient(165deg,var(--team-p,#1d3f66),#0a1424 82%)}
 .lineup-board .rbu-lineup-face{position:absolute;inset:0;width:100%;height:100%;flex:none;border:0;border-radius:0;background:none;display:flex;align-items:flex-end;justify-content:center}
 .lineup-board .rbu-lineup-face img{width:100%;height:100%;object-fit:contain;object-position:center bottom;image-rendering:auto}
 .lineup-board .rbu-lineup-face-fallback{font:900 clamp(22px,2.8cqw,34px)/1 Arial,sans-serif;color:rgba(255,255,255,.9);align-self:center;text-shadow:0 2px 4px rgba(0,0,0,.4)}
 .lineup-board .lineup-rating{position:absolute;z-index:2;top:5px;right:5px;min-width:29px;text-align:center;background:linear-gradient(#227a4b,#0f5430);border:1px solid rgba(255,255,255,.45);color:#fff;border-radius:4px;font:900 15px/1.4 Arial,sans-serif;padding:0 4px;box-shadow:0 2px 0 rgba(0,0,0,.35)}
 .lineup-board .lineup-rating.ovr-elite{background:linear-gradient(#ffd86b,#d89c1f);color:#2a1800;border-color:#fff6d5}
 .lineup-board .lineup-rating.ovr-good{background:linear-gradient(#2f9a60,#156b3f);color:#fff;border-color:#8ae5b5}
 .lineup-board .lineup-rating.ovr-base{background:linear-gradient(#3b5d86,#1f395b);border-color:#88aad0}
 .lineup-board .rbu-lineup-pos{display:block;position:absolute;z-index:2;top:6px;left:6px;right:auto;background:rgba(4,10,19,.82);border:1px solid rgba(255,255,255,.3);color:#ffd88a;border-radius:3px;font:800 9px/1.4 Arial,sans-serif;padding:0 5px;letter-spacing:.4px}
 .lineup-board .rbu-lineup-jersey{display:block;position:absolute;z-index:2;left:6px;bottom:5px;right:auto;top:auto;background:rgba(4,10,19,.82);border:1px solid rgba(255,255,255,.22);color:#fff;border-radius:3px;font:700 9px/1.4 Arial,sans-serif;padding:0 4px;margin:0}
 .lineup-board .rbu-lineup-card-name{font:800 10px/1.6 Arial,sans-serif;text-transform:uppercase;letter-spacing:.2px;color:#fff;background:linear-gradient(180deg,#10213a,#081221);margin:0;padding:3px 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:left;text-shadow:0 1px 1px #000}
 .lineup-board .rbu-lineup-card :is(.rbu-lineup-card-ovr,.rbu-lineup-card-tags,.rbu-lineup-ability,.rbu-lineup-chips){display:none}
 .lineup-board .is-injured .rbu-lineup-card-name:before{content:"INJ ";color:#ff867b}
 .lineup-board .rbu-lineup-backups{width:100%;display:flex;flex-direction:column;gap:0;margin:0;border-radius:0 0 5px 5px;overflow:hidden}
 .lineup-board .rbu-lineup-backup-row{width:100%;display:flex;align-items:center;gap:3px;background:#0c192b;color:#d3e2f5;border:0;border-top:1px solid #203750;border-radius:0;padding:1px 5px;font:700 9px/1.5 Arial,sans-serif;min-height:16px}
 .lineup-board .rbu-lineup-backup-row:nth-child(even){background:#10213a}
 .lineup-board .rbu-lineup-backup-row:nth-child(n+2){display:none}
 .lineup-board .rbu-lineup-backup-row .bk-depth{color:#7f9dbf;font-size:8px;flex:0 0 auto}
 .lineup-board .rbu-lineup-backup-row .bk-pos,.lineup-board .rbu-lineup-backup-row .bk-trait{display:none}
 .lineup-board .rbu-lineup-backup-row .bk-name{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#dce9fa}
 .lineup-board .rbu-lineup-backup-row .bk-ovr{color:#ffd980;flex:0 0 auto;font-size:9px}
 .lineup-board .rbu-lineup-backup-row .bk-btns{display:flex;gap:1px;flex:0 0 auto}
 .lineup-board .bk-btns button{font:700 7px/1 Arial,sans-serif;padding:2px 2px;background:#17314f;color:#dbeafe;border:1px solid #3a5e88;border-radius:2px;cursor:pointer}
 .lineup-board .rbu-lineup-empty{min-height:90px;width:100%;border:2px dashed rgba(255,255,255,.35);border-radius:6px;background:rgba(5,14,25,.7);color:#dbeafe;font:700 10px Arial,sans-serif}
 .rbu-lineup-bench{max-width:1280px;margin:12px auto 0;background:linear-gradient(180deg,#0b192c,#07111e);border:1px solid #294568;border-radius:8px;padding:10px 12px;box-shadow:0 6px 16px rgba(0,0,0,.4)}
 .rbu-lineup-bench-title{font:800 11px Arial,sans-serif;color:#ffdc8a;letter-spacing:1px}
 .rbu-lineup-bench-title small,.rbu-lineup-bench-hint{font:500 9px Arial,sans-serif;color:#94aecb}
 .rbu-lineup-bench-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:4px;max-height:190px;overflow-y:auto;padding-right:2px}
 .rbu-lineup-bench-card{background:linear-gradient(180deg,#13273f,#0b192b);border:1px solid #2b4b6f;border-left:3px solid var(--pos,#3b82f6);border-radius:4px;font:700 10px Arial,sans-serif;padding:4px 6px;color:#e8f1fc}
 @container (max-width:900px){
  .rbu-lineup-field-wrap .lineup-board{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:center;gap:12px 1.6%;height:auto;padding:16px 2% 18px;background:radial-gradient(ellipse at 50% 40%,rgba(255,255,255,.08),transparent 70%),repeating-linear-gradient(180deg,#1c6d45 0 35px,#17603c 35px 70px)}
  .lineup-board .rbu-lineup-endzone,.lineup-board .rbu-lineup-yard{display:none}
  .lineup-board .rbu-lineup-slot{position:relative;left:auto;top:auto;transform:none;width:15%;order:var(--ord,1)}
  .lineup-board .rbu-lineup-card-head{height:clamp(66px,9.6cqw,96px)}
  .lineup-board .rbu-lineup-backup-row{flex-wrap:nowrap}
  .lineup-board .bk-btns{width:auto}
  .rbu-lineup-shell .rbu-lineup-top{padding:5px 8px;gap:6px}
  .rbu-lineup-shell .rbu-lineup-brand{min-width:130px;flex:1 1 140px}
  .rbu-lineup-shell .rbu-lineup-logo{width:38px;height:38px;flex-basis:38px}
  .rbu-lineup-shell .rbu-lineup-brand h1{font-size:14px}
  .rbu-lineup-tabs .rbu-lineup-tab{padding:9px 10px;font-size:10px}
 }
 @container (max-width:660px){
  .lineup-board .rbu-lineup-slot{width:31%}
  .rbu-lineup-shell .rbu-lineup-actions{margin-left:auto}
  .rbu-lineup-tabs .rbu-lineup-tab{padding:8px;font-size:9px}
 }
 @media(max-width:820px){
  .rbu-lineup-shell .rbu-lineup-top{padding:8px 10px;gap:8px}
  .rbu-lineup-shell .rbu-lineup-brand{flex-basis:100%;min-width:0}
  .rbu-lineup-shell .rbu-lineup-logo{width:42px;height:42px;flex-basis:42px}
  .rbu-lineup-shell .rbu-lineup-brand h1{font-size:15px}
  .rbu-lineup-shell .rbu-lineup-tagline{display:none}
  .rbu-lineup-shell .rbu-lineup-ovr{order:3;flex:1 1 100%;gap:4px}
  .rbu-lineup-shell .rbu-lineup-ovr>div{flex:1;min-width:0;padding:4px}
  .rbu-lineup-shell .rbu-lineup-ovr b{font-size:14px}
  .rbu-lineup-shell .rbu-lineup-actions{order:2;margin-left:auto;gap:4px}
  .rbu-lineup-shell .rbu-lineup-actions .rbu-lineup-btn{padding:6px 8px;font-size:9px}
  .rbu-lineup-shell .rbu-lineup-tabs{padding:0 6px;gap:0}
  .rbu-lineup-shell .rbu-lineup-body{padding:8px 8px 64px}
  .rbu-lineup-bench{padding:8px}
  .rbu-lineup-bench-grid{grid-template-columns:repeat(auto-fill,minmax(140px,1fr));max-height:160px}
  .rbu-lineup-bench-hint{display:none}
 }
 @media(max-height:500px) and (orientation:landscape){
  .rbu-lineup-shell .rbu-lineup-top{padding:4px 8px;gap:5px}
  .rbu-lineup-shell .rbu-lineup-brand{min-width:0;flex:1}
  .rbu-lineup-shell .rbu-lineup-logo{width:32px;height:32px;flex-basis:32px}
  .rbu-lineup-shell .rbu-lineup-brand h1{font-size:12px}
  .rbu-lineup-shell .rbu-lineup-league,.rbu-lineup-shell .rbu-lineup-tagline{display:none}
  .rbu-lineup-shell .rbu-lineup-ovr>div{min-width:32px;padding:2px 4px}
  .rbu-lineup-shell .rbu-lineup-ovr b{font-size:12px;margin:0}
  .rbu-lineup-shell .rbu-lineup-tabs{padding:0 6px}
  .rbu-lineup-tabs .rbu-lineup-tab{padding:6px 8px;font-size:9px}
  .rbu-lineup-shell .rbu-lineup-body{padding:6px 8px 50px}
 }
 .rbu-lineup-field-wrap .lineup-board{--portrait:clamp(64px,6.4cqw,89px);--step:calc(var(--portrait) + 92px);--bands:3;display:block;padding:0;height:calc(64px + var(--step)*var(--bands));background:radial-gradient(ellipse at top,#1b886e55,transparent 68%),repeating-linear-gradient(0deg,#0e4239 0 5%,#10493c 5% 10%);box-shadow:inset 0 0 60px #031522a6,0 8px 30px #0006}
 .lineup-board:is([data-field="off_11"],[data-field="off_third"],[data-field="off_empty"]){--bands:2.2}
 .lineup-board .rbu-lineup-slot{left:var(--sx);top:calc(34px + var(--sy)*var(--step));width:10%;position:absolute;transform:translateX(-50%);gap:0}
 .lineup-board .rbu-lineup-endzone{display:flex;background:#081d2bee;color:#b4efdb}
 .lineup-board .rbu-lineup-yard{display:block;opacity:.56}
 .lineup-board .rbu-lineup-yard span{left:1%;font-style:italic}
 .lineup-board .rbu-lineup-slot-label{background:#07141d;color:#fff;border:0;letter-spacing:.8px;padding:2px 5px;font:900 10px/14px Arial;margin:0 auto 3px}
 .lineup-board .rbu-lineup-slot-label i{display:none}
 .lineup-board .rbu-lineup-card-head{height:var(--portrait);background:linear-gradient(130deg,#ffffff20,transparent 56%),repeating-linear-gradient(130deg,#ffffff0d 0 9px,transparent 9px 19px),linear-gradient(135deg,#6bc2f3,#2d83bd)}
 .lineup-board .rbu-lineup-face img,.rbu-lineup-face img{image-rendering:pixelated}
 .lineup-board .rbu-lineup-face img{height:96%;width:100%;align-self:flex-end;object-fit:contain}
 .lineup-board .rbu-lineup-card-head .lineup-rating{font:900 clamp(11px,1.15cqw,16px)/1 Arial;min-width:0;padding:3px;top:3px;right:3px}
 .lineup-board .rbu-lineup-card-head .rbu-lineup-pos{display:none}
 .lineup-board .rbu-lineup-card-head .rbu-lineup-jersey{top:4px;left:3px;bottom:auto;padding:0 2px}
 .lineup-board .rbu-lineup-card-name{font:800 clamp(9px,.91cqw,12px)/20px Arial;text-align:center;text-transform:uppercase;padding:0 2px}
 .lineup-board .rbu-lineup-backup-row:nth-child(2){display:flex}
 .lineup-board .rbu-lineup-backup-row{height:19px;min-height:0;flex-wrap:nowrap;gap:2px;padding:1px 4px;font:700 10px/16px Arial;cursor:pointer}
 .lineup-board .rbu-lineup-backup-row .bk-btns{display:none}
 .lineup-board .rbu-lineup-backup-row:hover{background:#23547d}
 .lineup-board .rbu-lineup-empty{min-height:calc(var(--portrait) + 22px)}
 .lineup-board .rbu-lineup-slot:focus-within .rbu-lineup-card{outline:2px solid #ffe46b}
 .rbu-lineup-shell .rbu-lineup-top{padding-top:10px;padding-bottom:10px}
 @container (max-width:760px){
  .rbu-lineup-field-wrap .lineup-board{--bands:3.35;--portrait:clamp(52px,13cqw,80px);--step:calc(var(--portrait) + 86px)}
  .lineup-board .rbu-lineup-slot{left:var(--mx);top:calc(32px + var(--my)*var(--step));width:18.4%}
  .lineup-board .rbu-lineup-card-head .rbu-lineup-jersey,.lineup-board .bk-depth{display:none}
  .lineup-board .rbu-lineup-backup-row{font-size:9px;padding:1px 2px}
  .lineup-board .rbu-lineup-card-head .lineup-rating{font-size:10px;padding:2px;top:1px;right:1px}
  .lineup-board .rbu-lineup-slot-label{letter-spacing:0;font-size:9px;padding:2px}
 }

 .rbu-lineup-profile-face img{object-fit:contain;object-position:center bottom}
 .lineup-board .skill-mark{position:absolute;left:3px;bottom:3px;color:#ffdc56;background:#161628;font:900 12px/16px Arial;width:16px;text-align:center;border-radius:3px}
 .lineup-board .rbu-lineup-backup-row:is(:hover,:focus-within) .bk-btns{display:flex}
 .lineup-board .rbu-lineup-backup-row:is(:hover,:focus-within) .bk-depth{display:none}
 @container(max-width:660px){
  .rbu-lineup-shell .rbu-lineup-tabs,.rbu-lineup-shell .rbu-lineup-chips-row{flex-wrap:nowrap;overflow-x:auto}
  .rbu-lineup-shell .rbu-lineup-tabs button{flex:none}
  .rbu-lineup-body:has(.lineup-board) .rbu-lineup-formdesc{display:none}
  .lineup-board .rbu-lineup-backup-row:is(:hover,:focus-within) .bk-btns{display:none}
 }
 `;
 function ensureCss(){
  try{const d=doc();if(!d||!d.head||d.getElementById('rbu-lineup-lab-style'))return;const st=d.createElement('style');st.id='rbu-lineup-lab-style';st.textContent=CSS_TEXT;d.head.appendChild(st);}catch(_){}
 }
 ensureCss();

})(window);
