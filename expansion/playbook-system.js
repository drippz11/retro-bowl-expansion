/* Situational coaching philosophies for the existing RBDefense CPU engine.
 * It changes normal pass/run call probabilities only; it never teleports
 * players, edits saves or replaces native route/physics code.
 */
(function(root){
 'use strict';
 if(root.RBUPlaybooks)return;
 const KEY='rbu-playbooks-v1';
 const offensive={
  'air-raid':{name:'Air Raid',run:-.12,pass:.16,deep:.08},
  spread:{name:'Spread',run:-.04,pass:.08,deep:.03},
  'west-coast':{name:'West Coast',run:-.02,pass:.04,short:.08},
  'pro-style':{name:'Pro Style',run:.02,pass:.02,playAction:.07},
  'triple-option':{name:'Triple Option',run:.22,pass:-.26,option:.16},
  'power-run':{name:'Power Run',run:.18,pass:-.18,playAction:.06},
  pistol:{name:'Pistol',run:.06,pass:-.03,option:.06},
  'run-and-shoot':{name:'Run and Shoot',run:-.12,pass:.18,deep:.07},
  rpo:{name:'RPO Heavy',run:-.02,pass:.10,playAction:.08},
  balanced:{name:'Balanced',run:-.02,pass:0},
  shotgun:{name:'Shotgun',run:-.06,pass:.10,deep:.04},
  wildcat:{name:'Wildcat',run:.24,pass:-.24,option:.10},
  'goal-line':{name:'Goal Line',run:.30,pass:-.28,playAction:.02},
  'read-option':{name:'Read Option',run:.16,pass:-.12,option:.14}
 };
 const defensive={
  '4-3':{name:'4-3',pressure:0,coverage:'cover3',front:'4-3'},
  '3-4':{name:'3-4',pressure:.03,coverage:'cover3',front:'3-4'},
  '4-2-5':{name:'4-2-5',pressure:.02,coverage:'cover2',front:'4-2-5'},
  '3-3-5':{name:'3-3-5',pressure:.04,coverage:'cover3',front:'3-3-5'},
  multiple:{name:'Multiple Defense',pressure:.03,coverage:'cover1',front:'multiple'},
  'aggressive-blitz':{name:'Aggressive Blitz',pressure:.14,coverage:'man',front:'blitz'},
  'tampa-2':{name:'Tampa 2',pressure:-.01,coverage:'cover2',front:'4-3'},
  'bend-dont-break':{name:'Bend But Don\'t Break',pressure:-.10,coverage:'cover4',front:'4-3'},
  nickel:{name:'Nickel',pressure:.05,coverage:'cover1',front:'4-2-5'},
  dime:{name:'Dime',pressure:.06,coverage:'cover2',front:'3-3-5'},
  'goal-line':{name:'Goal Line Defense',pressure:-.05,coverage:'man',front:'goal-line'}
 };
 const offensiveAlias={'run-heavy':'power-run',option:'triple-option'};
 const defensiveAlias={base:'4-3',man:'aggressive-blitz',cover1:'multiple',cover2:'tampa-2',cover3:'4-3',cover4:'bend-dont-break',blitz:'aggressive-blitz',prevent:'bend-dont-break'};
 let state={offense:'balanced',defense:'4-3'};
 function normalizeOffense(id){return offensive[id]?id:(offensiveAlias[id]||'balanced');}
 function normalizeDefense(id){return defensive[id]?id:(defensiveAlias[id]||'4-3');}
 try{const saved=JSON.parse(root.localStorage.getItem(KEY));if(saved)state={offense:normalizeOffense(saved.offense),defense:normalizeDefense(saved.defense)};}catch(_){}
 function save(){try{root.localStorage.setItem(KEY,JSON.stringify(state));}catch(_){}}
 function clamp(v,lo,hi){return Math.max(lo,Math.min(hi,v));}
 function num(v,fallback){const n=Number(v);return Number.isFinite(n)?n:fallback;}
 function nativeChance(down,distance){
  const y=Math.max(0,Number(distance)||0),d=Number(down)||1;
  if(d===1)return y<=3?.47:.78;
  if(d===2)return y<=3?.37:y<=7?.80:.87;
  if(d===3)return y<=3?.29:y<=6?.88:.94;
  if(d===4)return y<=3?.23:y<=6?.89:.95;
  return .78;
 }
 function timeoutCount(cont,side){
  if(!cont)return null;
  const raw=side===0?cont.gmltimeouts:cont.gmltimeouts_p2;
  if(Array.isArray(raw))return raw.length;
  const n=Number(raw);
  return Number.isFinite(n)&&n>=0?n:null;
 }
 function readSituation(cont,down,distance){
  const d=Math.max(1,Math.min(6,num(down,1)));
  const y=Math.max(0,num(distance,0));
  if(!cont||typeof cont!=='object')return {down:d,distance:y,quarter:1,seconds:null,margin:0,side:null,redZone:false,goalLine:false,overtime:false,twoMinute:false,fourMinute:false,timeouts:null,hailMary:false,tags:[],label:'normal'};
  const q=Math.max(1,num(cont.gmlquarter,1));
  const mins=Number(cont.gmlminutes),secs=Number(cont.gmlseconds);
  const hasClock=Number.isFinite(mins)&&Number.isFinite(secs)&&mins>=0&&secs>=0;
  const seconds=hasClock?mins*60+secs:null;
  const side=(cont.gmlpossession===0||cont.gmlpossession===1)?cont.gmlpossession:null;
  let margin=0;
  if(side!==null&&Array.isArray(cont.gmlteam_score)){
   const a=Number(cont.gmlteam_score[side]),b=Number(cont.gmlteam_score[1-side]);
   if(Number.isFinite(a)&&Number.isFinite(b))margin=a-b;
  }
  const field=num(cont.gmlscrimmage,0);
  const redZone=field>=35,goalLine=field>=45;
  const overtime=q>=5||!!cont.gmlcollege_overtime;
  const regulation=q>=2&&q<=4&&seconds!==null;
  const twoMinute=regulation&&seconds>0&&seconds<=120;
  const fourMinute=regulation&&seconds>120&&seconds<=240;
  const timeouts=side===null?null:timeoutCount(cont,side);
  const hailMary=regulation&&seconds<=10&&margin<=0&&(d>=3||y>=15);
  const tags=[];
  if(redZone)tags.push('red-zone');
  if(goalLine)tags.push('goal-line');
  if(overtime)tags.push('overtime');
  if(twoMinute)tags.push('two-minute');
  if(fourMinute)tags.push('four-minute');
  if(hailMary)tags.push('hail-mary');
  if(d===6)tags.push('two-point');
  if(d===4&&y<=2)tags.push('fourth-short');
  if(d===4&&y>=7)tags.push('fourth-long');
  if(d===3&&y>=8)tags.push('third-long');
  let label=tags[0]||'normal';
  return {down:d,distance:y,quarter:q,seconds,margin,side,redZone,goalLine,overtime,twoMinute,fourMinute,timeouts,hailMary,tags,label};
 }
 function situation(cont,down,distance){
  const info=readSituation(cont,down,distance);
  const d=info.down,y=info.distance;
  let chance=nativeChance(d,y);
  const offense=offensive[state.offense]||offensive.balanced;
  const defense=defensive[state.defense]||defensive['4-3'];
  chance+=offense.pass-offense.run*.45;
  if(d>=3&&y>=8)chance+=.05+(offense.pass||0)*.35;
  if(d===1&&y<=3&&state.offense==='triple-option')chance-=.12;
  if(d===4&&y<=2)chance-=.16;
  if(d===4&&y>=7)chance+=.08;
  if(d===6)chance=clamp(.52+(offense.pass||0)*.45-(offense.run||0)*.25+defense.pressure*.35,.20,.85);
  if(defense.pressure>=.12)chance-=.09;
  if(defense.pressure<=-.10)chance+=.04;
  if(info.redZone&&!info.hailMary){
   chance-=.035;
   if(info.goalLine)chance-=offense.option?.12:.05;
   if(state.offense==='air-raid'||state.offense==='run-and-shoot')chance+=.07;
  }
  if(info.twoMinute&&!info.overtime){
   if(info.margin<0)chance+=info.margin<=-8?.11:.08;
   else if(info.margin===0)chance+=.04;
   else chance-=info.margin<=3?.10:.16;
   if(info.timeouts===0&&info.margin<=0)chance+=.04;
  }
  if(info.fourMinute&&!info.overtime){
   if(info.margin>0)chance-=info.margin<=3?.09:.14;
   else if(info.margin<0)chance+=.05;
  }
  if(info.overtime&&info.margin<=0&&info.seconds!==null&&info.seconds<=40)chance+=.05;
  if(info.hailMary)chance=.97;
  if(info.margin<=-8&&info.quarter>=4&&d>=1)chance+=.06;
  if(info.margin>=16&&info.quarter>=4)chance-=.08;
  if(info.timeouts===0&&info.margin<0&&info.seconds!==null&&info.seconds<=45)chance+=.05;
  chance=clamp(chance,.10,.97);
  return {passChance:chance,formation:recommendFormation(d,y,state.offense,info),coverage:defense.coverage,front:defense.front,pressure:defense.pressure,
   scheme:state.offense,defenseScheme:state.defense,label:info.label,tags:info.tags,redZone:info.redZone,goalLine:info.goalLine,overtime:info.overtime,twoMinute:info.twoMinute,fourMinute:info.fourMinute,hailMary:info.hailMary,margin:info.margin,seconds:info.seconds,timeouts:info.timeouts};
 }
 function recommendFormation(down,distance,scheme,situationInfo){
  const info=situationInfo||{};
  if(info.goalLine||(down===4&&distance<=2&&info.goalLine))return 'goal-line';
  if(down===4&&distance<=2)return 'goal-line';
  if(down===6)return scheme==='power-run'||scheme==='triple-option'?'jumbo':'shotgun';
  if(distance<=3&&down>=3)return scheme==='triple-option'?'pistol':scheme==='power-run'?'i-formation':'singleback';
  if(info.hailMary)return 'trips';
  if(down===1)return scheme==='power-run'?'i-formation':scheme==='triple-option'?'pistol':scheme==='pistol'?'pistol':'shotgun';
  if(distance>=10||down>=3)return scheme==='west-coast'||scheme==='spread'?'trips':scheme==='run-and-shoot'||scheme==='air-raid'?'spread':'trips';
  if(scheme==='power-run')return 'i-formation';
  if(scheme==='air-raid'||scheme==='run-and-shoot')return 'bunch';
  if(scheme==='pro-style')return 'singleback';
  if(scheme==='triple-option'||scheme==='pistol')return 'pistol';
  return 'shotgun';
 }
 let installed=false;
 function install(){
  if(installed)return true;
  const a=root.RBC27,d=root.RBDefense;
  if(typeof a?.layer!=='function'||typeof d?.passChance!=='function')return false;
  const previous=d.passChance;
  const wrapped=function(down,distance,cont){
   const native=previous.apply(this,arguments);
   try{
    if(typeof a.online==='function'&&a.online())return native;
    const c=cont||(typeof a.controller==='function'?a.controller():null);
    if(!c)return native;
    const call=root.RBUPlaybooks.situation(c,down,distance);
    if(call&&Number.isFinite(call.passChance))return call.passChance;
   }catch(_){}
   return native;
  };
  d.passChance=wrapped;
  try{
   if(!a.layer('RBDefense.passChance','expansion/playbook-system',previous)){d.passChance=previous;return false;}
  }catch(_){d.passChance=previous;return false;}
  installed=true;return true;
 }
 root.RBUPlaybooks={
  offensive:Object.keys(offensive).map(id=>({id,name:offensive[id].name})),
  defensive:Object.keys(defensive).map(id=>({id,name:defensive[id].name})),
  nativeChance,readSituation,situation,recommendFormation,install,status:()=>installed?'connected':'waiting-for-engine',
  get:()=>({...state}),
  setOffense(id){const key=offensive[id]?id:offensiveAlias[id];if(!key)return false;state.offense=key;save();return true;},
  setDefense(id){const key=defensive[id]?id:defensiveAlias[id];if(!key)return false;state.defense=key;save();return true;}
 };
 if(!install()&&typeof root.setInterval==='function'){
  let tries=0;
  const timer=root.setInterval(()=>{if(install()||++tries>=80)root.clearInterval(timer);},250);
 }
})(window);
