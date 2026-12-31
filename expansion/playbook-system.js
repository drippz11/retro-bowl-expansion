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
 const offenseNotes={
  'air-raid':{tag:'SPREAD',desc:'Four-wide passing attack with deep shots and quick rhythm throws. Best when you trust the quarterback and want to throw on early downs.'},
  spread:{tag:'TEMPO',desc:'Spread the defense across the field and let the quarterback find the open window. A balanced modern passing look.'},
  'west-coast':{tag:'TIMING',desc:'Short, timed throws that replace the run game. Uses quick game and play action to move the chains.'},
  'pro-style':{tag:'BALANCED',desc:'Multiple formations with play action and a steady run-pass mix. A classic NFL system.'},
  'triple-option':{tag:'OPTION',desc:'Heavy run tendency with option reads. Leans on the ground and asks the defense to stay disciplined.'},
  'power-run':{tag:'POWER',desc:'Downhill running and play-action shots. Controls the clock and wears down the defensive front.'},
  pistol:{tag:'PISTOL',desc:'Shotgun-like spacing with downhill run options. Mixes inside runs with option looks.'},
  'run-and-shoot':{tag:'AIR',desc:'Four-receiver spread with deep choice routes. High pass tendency and big-play intent.'},
  rpo:{tag:'RPO',desc:'Run-pass option looks that stress linebackers. Quick throws and play action raise the pass call on early downs.'},
  balanced:{tag:'CORE',desc:'Even run-pass split with no strong lean. A safe starting point for any roster.'},
  shotgun:{tag:'GUN',desc:'Spread spacing from the gun. A modest pass lean with quick reads and deep shots.'},
  wildcat:{tag:'WILD',desc:'Direct-snap running attack. Very heavy run tendency with a reduced pass call.'},
  'goal-line':{tag:'SHORT',desc:'Jumbo short-yardage package. Pounds the ball inside the five.'},
  'read-option':{tag:'ZONE',desc:'Zone-read runs with a pass option attached. Keeps the defense guessing on the edge.'}
 };
 const defenseNotes={
  '4-3':{tag:'BASE',desc:'Four down linemen and three linebackers. A sound base front with Cover 3 behind it.'},
  '3-4':{tag:'BASE',desc:'Three down linemen and four linebackers. Solid against the run and versatile on the blitz.'},
  '4-2-5':{tag:'NICKEL',desc:'Extra defensive back with four linemen. Built for spread and passing offenses.'},
  '3-3-5':{tag:'ODD',desc:'Odd front with extra speed on the field. Handles spread looks and option attacks.'},
  multiple:{tag:'HYBRID',desc:'Disguised fronts and Cover 1 coverage. Changes the picture after the snap.'},
  'aggressive-blitz':{tag:'PRESSURE',desc:'Heavy pressure with man coverage behind it. Sends extra defenders and raises the risk.'},
  'tampa-2':{tag:'ZONE',desc:'Cover 2 shell with a middle linebacker running the deep middle. Takes away short throws.'},
  'bend-dont-break':{tag:'SOFT',desc:'Deep Cover 4 shell that keeps everything in front. Gives up short yards to protect the deep ball.'},
  nickel:{tag:'SPEED',desc:'Nickel package with Cover 1. Matches extra receivers with a fast front.'},
  dime:{tag:'PASS',desc:'Six defensive backs with a light front. Built for obvious passing downs.'},
  'goal-line':{tag:'SHORT',desc:'Heavy goal-line front with man coverage. Clogs the line on short-yardage snaps.'}
 };
 const offensiveAlias={'run-heavy':'power-run',option:'triple-option'};
 const defensiveAlias={base:'4-3',man:'aggressive-blitz',cover1:'multiple',cover2:'tampa-2',cover3:'4-3',cover4:'bend-dont-break',blitz:'aggressive-blitz',prevent:'bend-dont-break'};
 let state={offense:'balanced',defense:'4-3'};
 function clone(v){return JSON.parse(JSON.stringify(v));}
 function normalizeOffense(id){return offensive[id]?id:(offensiveAlias[id]||'balanced');}
 function normalizeDefense(id){return defensive[id]?id:(defensiveAlias[id]||'4-3');}
 function clamp(v,lo,hi){return Math.max(lo,Math.min(hi,v));}
 function num(v,fallback){const n=Number(v);return Number.isFinite(n)?n:fallback;}
 function text(v,max){if(typeof v!=='string')return '';return v.trim().slice(0,max);}
 function validateCustom(input){
  if(!input||typeof input!=='object'||Array.isArray(input))return null;
  const o=input.offense,d=input.defense;
  if(!o||typeof o!=='object'||Array.isArray(o)||!d||typeof d!=='object'||Array.isArray(d))return null;
  const r=(v,lo,hi,fallback)=>{const n=Number(v);return Number.isFinite(n)?Math.round(clamp(n,lo,hi)*100)/100:fallback;};
  return {name:text(input.name,40)||'Custom Scheme',offense:{name:text(o.name,40)||text(input.name,40)||'Custom Offense',run:r(o.run,-.35,.35,0),pass:r(o.pass,-.35,.35,0),deep:r(o.deep,0,.35,0),short:r(o.short,0,.35,0),playAction:r(o.playAction,0,.35,0),option:r(o.option,0,.35,0)},defense:{name:text(d.name,40)||'Custom Defense',pressure:r(d.pressure,-.25,.4,0)}};
 }
 function validatePlaybook(input){
  let raw=input;if(typeof raw==='string'){if(raw.length>20000)return null;try{raw=JSON.parse(raw);}catch(_){return null;}}
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
  if(raw.v!=null&&raw.v!==1)return null;
  let custom=raw.custom!=null?validateCustom(raw.custom):null;
  if(raw.custom!=null&&!custom)return null;
  let off=raw.offense,def=raw.defense;
  if(off==='custom'||def==='custom'){
   if(!custom)return null;
   off='custom';def='custom';
  }else{
   off=offensive[off]?off:(offensiveAlias[off]||null);
   def=defensive[def]?def:(defensiveAlias[def]||null);
   if(!off||!def)return null;
  }
  return {v:1,name:text(raw.name,60)||(custom?custom.name:off+' / '+def),offense:off,defense:def,...(custom?{custom}:{})};
 }
 function loadState(){try{const saved=JSON.parse(root.localStorage.getItem(KEY));if(saved&&typeof saved==='object'){const c=saved.custom?validateCustom(saved.custom):null;state={offense:normalizeOffense(saved.offense),defense:normalizeDefense(saved.defense),...(c?{custom:c}:{})};if(saved.offense==='custom'&&c)state.offense='custom';if(saved.defense==='custom'&&c)state.defense='custom';}}catch(_){}}
 loadState();
 function save(){try{root.localStorage.setItem(KEY,JSON.stringify(state));}catch(_){}}
 function offenseFor(){return state.offense==='custom'&&state.custom?.offense?state.custom.offense:(offensive[state.offense]||offensive.balanced);}
 function defenseFor(){return state.defense==='custom'&&state.custom?.defense?{...state.custom.defense,coverage:'cover3',front:'4-3'}:(defensive[state.defense]||defensive['4-3']);}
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
  const offense=offenseFor();
  const defense=defenseFor();
  chance+=offense.pass-offense.run*.45;
  if(d>=3&&y>=8)chance+=.05+(offense.pass||0)*.35+(offense.deep||0)*.30;
  if(d>=3&&y<=6)chance-=(offense.short||0)*.25;
  if(d<=2&&y<=10)chance+=(offense.playAction||0)*.20;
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
   scheme:state.offense,defenseScheme:state.defense,customScheme:state.offense==='custom'?state.custom?.name||'':undefined,label:info.label,tags:info.tags,redZone:info.redZone,goalLine:info.goalLine,overtime:info.overtime,twoMinute:info.twoMinute,fourMinute:info.fourMinute,hailMary:info.hailMary,margin:info.margin,seconds:info.seconds,timeouts:info.timeouts};
 }
 function recommendFormation(down,distance,scheme,situationInfo){
  const info=situationInfo||{};
  if(info.goalLine||(down===4&&distance<=2))return 'goal-line';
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

 // ---- command center UI -------------------------------------------------
 const CSS=[
  '#rbe-playbook-designer{position:fixed;inset:0;margin:auto;width:min(1140px,98vw);height:min(740px,95vh);max-height:95vh;padding:0;border:0;background:transparent;color:#eef8ff;font-family:Bahnschrift,"Arial Narrow","Roboto Condensed",Arial,sans-serif;letter-spacing:.02em;overflow:hidden;outline:none}',
  '#rbe-playbook-designer::backdrop{background:rgba(2,6,13,.84)}',
  '#rbe-playbook-designer *{box-sizing:border-box}',
  '.pbd-shell{display:flex;flex-direction:column;width:100%;height:100%;background:linear-gradient(145deg,#0b1c2e 0%,#071321 58%,#060e19 100%);border:1px solid rgba(112,188,236,.34);border-top:3px solid #4ee3ff;box-shadow:0 26px 70px rgba(0,0,0,.74),0 0 0 1px rgba(0,0,0,.75);overflow:hidden;position:relative;outline:none}',
  '.pbd-shell:before{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(90deg,rgba(255,255,255,.018) 0 1px,transparent 1px 80px);z-index:0}',
  '.pbd-top{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:15px 18px 13px;border-bottom:1px solid rgba(112,188,236,.22);position:relative;z-index:1;background:linear-gradient(90deg,rgba(14,43,68,.8),rgba(6,17,29,.35))}',
  '.pbd-brand{display:flex;align-items:center;gap:12px;min-width:0}',
  '.pbd-mark{width:42px;height:42px;flex:0 0 auto;display:grid;place-items:center;border:1px solid rgba(78,227,255,.55);background:linear-gradient(145deg,#143b5e,#081a2b);color:#4ee3ff;font:900 18px/1 Bahnschrift,Arial,sans-serif;clip-path:polygon(0 0,100% 0,100% 70%,70% 100%,0 100%)}',
  '.pbd-eyebrow{font:800 9.5px/1.2 "Arial Narrow",Arial,sans-serif;letter-spacing:.23em;color:#78b8d8;text-transform:uppercase;margin-bottom:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '.pbd-title{margin:0;font:900 clamp(18px,2.4vw,26px)/1.05 Bahnschrift,"Arial Narrow",Arial,sans-serif;letter-spacing:.03em;color:#f4fbff;text-transform:uppercase;white-space:nowrap}',
  '.pbd-title span{color:#4ee3ff;font-weight:700;margin-left:7px}',
  '.pbd-headside{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:8px;flex:0 0 auto;max-width:54%}',
  '.pbd-chip{display:inline-flex;align-items:center;min-height:22px;padding:3px 7px;border:1px solid rgba(78,227,255,.45);background:rgba(6,26,42,.82);color:#9feaff;font:800 9px/1.1 "Arial Narrow",Arial,sans-serif;letter-spacing:.11em;text-transform:uppercase;white-space:nowrap}',
  '.pbd-chip.is-soft{border-color:rgba(147,177,199,.32);color:#b7cfdf;background:rgba(6,17,29,.6)}',
  '.pbd-chip.is-live{border-color:#bcff4d;background:#bcff4d;color:#071321}',
  '.pbd-chip.is-warn{border-color:#ffbd4a;color:#ffd98a}',
  '.pbd-tabs{display:flex;gap:2px;padding:0 18px;background:rgba(3,10,18,.62);border-bottom:1px solid rgba(112,188,236,.2);position:relative;z-index:1;overflow-x:auto;scrollbar-width:none;flex:0 0 auto}',
  '.pbd-tabs::-webkit-scrollbar{display:none}',
  '.pbd-tab{appearance:none;-webkit-appearance:none;border:0;border-bottom:2px solid transparent;background:transparent;color:#7fa7c4;padding:12px 14px 10px;min-height:42px;font:800 11px/1 Bahnschrift,"Arial Narrow",Arial,sans-serif;letter-spacing:.11em;text-transform:uppercase;cursor:pointer;white-space:nowrap;display:flex;align-items:center;gap:7px;flex:0 0 auto}',
  '.pbd-tab b{font:800 9px/1 ui-monospace,Consolas,monospace;color:#5e8dab;border:1px solid rgba(125,178,214,.35);padding:2px 4px;border-radius:2px}',
  '.pbd-tab:hover{color:#d5efff}',
  '.pbd-tab.is-active{color:#fff;border-bottom-color:#4ee3ff;background:linear-gradient(180deg,transparent,rgba(78,227,255,.1))}',
  '.pbd-tab.is-active b{color:#061321;background:#4ee3ff;border-color:#4ee3ff}',
  '.pbd-body{flex:1;min-height:0;overflow:auto;padding:16px 18px 14px;position:relative;z-index:1;scrollbar-color:#315c7a #071321}',
  '.pbd-body::-webkit-scrollbar{width:8px;height:8px}.pbd-body::-webkit-scrollbar-thumb{background:#2f5d7e;border-radius:4px}.pbd-body::-webkit-scrollbar-track{background:#071321}',
  '.pbd-split{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(280px,.85fr);gap:14px;align-items:start}',
  '.pbd-panel{background:linear-gradient(155deg,rgba(15,39,62,.86),rgba(7,20,35,.92));border:1px solid rgba(112,188,236,.25);border-radius:3px;padding:14px;position:relative;min-width:0}',
  '.pbd-panel:before{content:"";position:absolute;left:0;top:0;width:34px;height:2px;background:#4ee3ff}',
  '.pbd-kicker{font:800 9.5px/1.2 "Arial Narrow",Arial,sans-serif;letter-spacing:.18em;color:#6fc9e8;text-transform:uppercase;margin-bottom:7px}',
  '.pbd-h2{margin:0 0 10px;font:900 clamp(17px,2vw,24px)/1.05 Bahnschrift,"Arial Narrow",Arial,sans-serif;letter-spacing:.03em;color:#f3fbff;text-transform:uppercase;overflow-wrap:anywhere}',
  '.pbd-h3{margin:0 0 8px;font:800 11px/1.3 Bahnschrift,"Arial Narrow",Arial,sans-serif;letter-spacing:.09em;color:#e7f6ff;text-transform:uppercase}',
  '.pbd-p{margin:0 0 10px;font:500 12.5px/1.5 "Arial Narrow",Arial,sans-serif;color:#b9d3e5;letter-spacing:.015em}',
  '.pbd-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(152px,1fr));gap:9px}',
  '.pbd-card{appearance:none;-webkit-appearance:none;display:flex;flex-direction:column;align-items:stretch;gap:7px;text-align:left;padding:9px;background:linear-gradient(160deg,#0f273e,#0a1a2b);border:1px solid rgba(112,188,236,.25);border-radius:2px;color:#eaf7ff;cursor:pointer;min-width:0;font-family:inherit;transition:border-color .12s ease,transform .12s ease,box-shadow .12s ease}',
  '.pbd-card:hover,.pbd-card:focus-visible{border-color:#4ee3ff;transform:translateY(-1px);box-shadow:0 7px 16px rgba(0,0,0,.35);outline:none}',
  '.pbd-card:focus-visible{box-shadow:0 0 0 2px #071321,0 0 0 4px #4ee3ff}',
  '.pbd-card.is-selected{border-color:#4ee3ff;box-shadow:inset 0 0 0 1px rgba(78,227,255,.5),0 0 16px rgba(78,227,255,.16);background:linear-gradient(160deg,#123451,#0b2034)}',
  '.pbd-card.is-active{border-color:rgba(188,255,77,.65)}',
  '.pbd-card.is-selected.is-active{border-color:#4ee3ff}',
  '.pbd-card-top{display:flex;align-items:center;justify-content:space-between;gap:5px;min-height:19px}',
  '.pbd-card-tag{font:800 8.5px/1.1 "Arial Narrow",Arial,sans-serif;letter-spacing:.13em;color:#68c8e8;text-transform:uppercase}',
  '.pbd-card-name{font:900 14px/1.1 Bahnschrift,"Arial Narrow",Arial,sans-serif;letter-spacing:.035em;color:#f5fcff;text-transform:uppercase;overflow-wrap:anywhere}',
  '.pbd-card-sub{font:600 10px/1.3 "Arial Narrow",Arial,sans-serif;color:#91b4ca;letter-spacing:.04em;text-transform:uppercase;overflow-wrap:anywhere}',
  '.pbd-card-bars{display:flex;flex-direction:column;gap:4px;margin-top:1px}',
  '.pbd-minirow{display:flex;align-items:center;gap:5px;font:700 8.5px/1 "Arial Narrow",Arial,sans-serif;letter-spacing:.07em;color:#9fc0d5;text-transform:uppercase}',
  '.pbd-minirow span{width:34px;flex:0 0 auto}',
  '.pbd-minirow i{flex:1;height:4px;background:rgba(5,15,26,.9);position:relative;display:block;overflow:hidden}',
  '.pbd-minirow i em{position:absolute;top:0;bottom:0;background:#4ee3ff;display:block}',
  '.pbd-minirow b{width:34px;flex:0 0 auto;text-align:right;color:#dff5ff;font-weight:800}',
  '.pbd-card-front{display:flex;align-items:center;gap:5px;padding:5px 6px;background:rgba(4,14,25,.55);border:1px solid rgba(112,188,236,.16);min-height:30px}',
  '.pbd-front-row{display:flex;align-items:center;gap:3px;flex:1}',
  '.pbd-front-dot{width:7px;height:7px;border-radius:50%;background:#4ee3ff;box-shadow:0 0 0 1px rgba(0,0,0,.7)}',
  '.pbd-front-dot.is-lb{background:#bcff4d;border-radius:1px}',
  '.pbd-front-dot.is-db{background:#ffbd4a;border-radius:50%;width:6px;height:6px}',
  '.pbd-card-front small{font:800 8.5px/1 "Arial Narrow",Arial,sans-serif;letter-spacing:.08em;color:#a6c6d9;text-transform:uppercase;white-space:nowrap}',
  '.pbd-detail{min-width:0;position:sticky;top:0;max-height:calc(95vh - 205px);overflow:auto;scrollbar-width:thin;scrollbar-color:#315c7a #071321}',
  '.pbd-detail .pbd-actions{position:sticky;bottom:-2px;z-index:2;margin-top:4px;padding:10px 0 2px;background:linear-gradient(180deg,rgba(8,27,45,0),rgba(8,27,45,.96) 32%)}',
  '.pbd-detail-top{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}',
  '.pbd-best{border-left:2px solid #bcff4d;padding:6px 9px;background:rgba(5,17,27,.55);font:700 10.5px/1.45 "Arial Narrow",Arial,sans-serif;letter-spacing:.035em;color:#c9e5ef;margin:0 0 10px}',
  '.pbd-bars{display:flex;flex-direction:column;gap:7px;margin:0 0 12px}',
  '.pbd-barrow{display:grid;grid-template-columns:92px minmax(0,1fr) 42px;align-items:center;gap:8px;font:700 10px/1.2 "Arial Narrow",Arial,sans-serif;letter-spacing:.08em;color:#a8c8dc;text-transform:uppercase}',
  '.pbd-barrow b{text-align:right;color:#eefaff;font-weight:900;font-size:10.5px}',
  '.pbd-delta{height:8px;background:rgba(4,14,25,.9);position:relative;display:block;border:1px solid rgba(112,188,236,.14)}',
  '.pbd-delta:after{content:"";position:absolute;left:50%;top:-2px;bottom:-2px;width:1px;background:rgba(255,255,255,.35)}',
  '.pbd-delta em{position:absolute;top:0;bottom:0;display:block;background:#4ee3ff}',
  '.pbd-delta em.is-neg{background:#ff8a6b}',
  '.pbd-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px}',
  '.pbd-btn{appearance:none;-webkit-appearance:none;position:relative;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:40px;padding:9px 14px;border:1px solid rgba(136,202,235,.44);background:linear-gradient(180deg,#143451,#0b2238);color:#eaf7ff;font:800 10.5px/1.1 Bahnschrift,"Arial Narrow",Arial,sans-serif;letter-spacing:.09em;text-transform:uppercase;cursor:pointer;touch-action:manipulation;clip-path:polygon(0 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%)}',
  '.pbd-btn:hover,.pbd-btn:focus-visible{border-color:#4ee3ff;background:linear-gradient(180deg,#1a4469,#0c2a45);outline:none}',
  '.pbd-btn:focus-visible{box-shadow:0 0 0 2px #071321,0 0 0 4px #4ee3ff}',
  '.pbd-btn.is-primary{border-color:#4ee3ff;background:linear-gradient(180deg,#73edff,#31c9e8);color:#04121f;font-weight:900}',
  '.pbd-btn.is-primary:hover,.pbd-btn.is-primary:focus-visible{background:linear-gradient(180deg,#b1f7ff,#5bdef7)}',
  '.pbd-btn.is-exit{padding:8px 12px;min-height:36px;border-color:rgba(255,157,111,.5);background:rgba(34,15,15,.6);color:#ffd7c6}',
  '.pbd-btn.is-small{min-height:34px;padding:7px 11px;font-size:9.5px}',
  '.pbd-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px 12px;margin:0 0 12px}',
  '.pbd-field{display:flex;flex-direction:column;gap:5px;min-width:0}',
  '.pbd-field label{display:flex;align-items:center;justify-content:space-between;gap:6px;font:800 9px/1.2 "Arial Narrow",Arial,sans-serif;letter-spacing:.12em;color:#8eb5cd;text-transform:uppercase}',
  '.pbd-field label b{color:#eafaff;font-weight:900;letter-spacing:.04em;white-space:nowrap}',
  '.pbd-field select,.pbd-field input[type=text],.pbd-field input[type=number],.pbd-select{width:100%;min-height:40px;padding:8px 10px;background:#071a2b;color:#f1fbff;border:1px solid rgba(112,188,236,.42);border-radius:2px;font:700 11px/1.2 Bahnschrift,"Arial Narrow",Arial,sans-serif;letter-spacing:.04em}',
  '.pbd-field select:focus-visible,.pbd-field input:focus-visible,.pbd-select:focus-visible{outline:2px solid #4ee3ff;outline-offset:1px}',
  '.pbd-field input[type=range]{width:100%;min-height:28px;accent-color:#4ee3ff;margin:0;padding:0;background:transparent}',
  '.pbd-clock{display:grid;grid-template-columns:1fr 1fr;gap:7px}',
  '.pbd-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0 0 11px}',
  '.pbd-metric{display:flex;flex-direction:column;gap:4px;padding:10px 9px 8px;background:rgba(4,14,25,.72);border:1px solid rgba(112,188,236,.2);min-width:0}',
  '.pbd-metric small{font:800 8px/1.2 "Arial Narrow",Arial,sans-serif;letter-spacing:.13em;color:#7fa6c0;text-transform:uppercase}',
  '.pbd-metric b{font:900 19px/1 Bahnschrift,"Arial Narrow",Arial,sans-serif;color:#fff;letter-spacing:.02em;white-space:nowrap}',
  '.pbd-metric span{font:600 9.5px/1.3 "Arial Narrow",Arial,sans-serif;color:#9cbfd3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '.pbd-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 11px}',
  '.pbd-advice{border-left:2px solid #4ee3ff;padding:8px 10px;background:rgba(5,17,27,.58);font:600 11px/1.5 "Arial Narrow",Arial,sans-serif;color:#c7e2f0;margin:0 0 10px}',
  '.pbd-lab-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px 14px;margin:0 0 12px}',
  '.pbd-namefield{grid-column:1/-1}',
  '.pbd-footer{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:9px 18px;border-top:1px solid rgba(112,188,236,.2);background:rgba(3,10,18,.72);position:relative;z-index:1;flex:0 0 auto;min-height:38px}',
  '.pbd-status{margin:0;font:700 10px/1.3 "Arial Narrow",Arial,sans-serif;letter-spacing:.06em;color:#b9d3e5;text-transform:uppercase;overflow-wrap:anywhere}',
  '.pbd-status.is-ok{color:#d7ff9f}.pbd-status.is-warn{color:#ffd58a}',
  '.pbd-foot-note{font:700 9px/1.3 "Arial Narrow",Arial,sans-serif;letter-spacing:.1em;color:#5d8aa8;text-transform:uppercase;white-space:nowrap}',
  '@media(max-width:700px){.pbd-split{grid-template-columns:minmax(0,1fr)}.pbd-detail{position:static;max-height:none;overflow:visible}.pbd-detail .pbd-actions{position:static;background:none;padding:0}}',
  '@media(max-width:840px){.pbd-top{padding:12px 14px 11px;align-items:flex-start}.pbd-headside{max-width:56%;gap:6px}.pbd-headside>.pbd-chip{display:none}.pbd-title{font-size:clamp(16px,4.5vw,22px);white-space:normal}.pbd-eyebrow{font-size:8.5px;letter-spacing:.16em}.pbd-body{padding:13px 14px 12px}.pbd-tabs{padding:0 10px}.pbd-tab{padding:11px 11px 9px;font-size:10px}.pbd-footer{padding:8px 14px}}',
  '@media(max-width:540px){#rbe-playbook-designer{width:99vw;height:97vh}.pbd-mark{width:36px;height:36px;font-size:15px}.pbd-brand{gap:9px}.pbd-title{font-size:16px;line-height:1.02}.pbd-eyebrow{display:none}.pbd-headside{max-width:46%}.pbd-headside .pbd-btn{min-height:34px;padding:7px 10px}.pbd-body{padding:11px 10px 10px}.pbd-panel{padding:11px}.pbd-cards{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.pbd-card{padding:7px;gap:5px}.pbd-card-name{font-size:12px}.pbd-form,.pbd-lab-grid{grid-template-columns:minmax(0,1fr)}.pbd-metrics{grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}.pbd-metric{padding:7px 6px}.pbd-metric b{font-size:15px}.pbd-metric span{font-size:8.5px;white-space:normal}.pbd-barrow{grid-template-columns:78px minmax(0,1fr) 38px;font-size:9px}.pbd-btn{min-height:42px;padding:9px 11px;font-size:10px}.pbd-btn.is-small{min-height:38px}.pbd-tab b{display:none}.pbd-tab{padding:11px 10px 9px}.pbd-footer{padding:8px 10px}.pbd-foot-note{display:none}.pbd-select{min-height:42px}}',
  '@media(max-height:520px){#rbe-playbook-designer{height:97vh}.pbd-split{grid-template-columns:minmax(0,1fr)}.pbd-detail{position:static;max-height:none;overflow:visible}.pbd-detail .pbd-actions{position:static;background:none;padding:0}.pbd-top{padding:9px 14px 8px}.pbd-eyebrow{display:none}.pbd-body{padding:10px 14px}}',
  '@media(prefers-reduced-motion:reduce){.pbd-card{transition:none}}'
 ].join('');
 let panel=null,ui=null,bodyNode=null,statusNode=null,statusTimer=0;
 function close(){
  if(statusTimer){if(typeof clearTimeout==='function')clearTimeout(statusTimer);statusTimer=0;}
  ui=null;bodyNode=null;statusNode=null;
  if(panel){const old=panel;panel=null;try{if(old.open)old.close();}catch(_){}try{old.remove();}catch(_){}return true;}
  return false;
 }
 function fieldSpot(field){
  if(field===0)return 'MIDFIELD';
  return field<0?'OWN '+Math.max(1,Math.min(50,50+Math.round(field))):'OPP '+Math.max(1,Math.min(50,50-Math.round(field)));
 }
 function marginText(m){return m===0?'TIED':(m>0?'LEADING BY '+m:'TRAILING BY '+Math.abs(m));}
 function pct(v){const n=Math.round(Number(v)*100);return (n>0?'+':'')+n+'%';}
 function downLabel(d){return d===6?'TWO-POINT':({1:'1ST',2:'2ND',3:'3RD',4:'4TH'}[d]||'1ST');}
 function defaultDraft(){
  const c=state.custom;
  return {name:c?.name||'My Custom Scheme',offense:{name:'Custom Offense',run:c?.offense?.run??0,pass:c?.offense?.pass??0,deep:c?.offense?.deep??.05,short:c?.offense?.short??0,playAction:c?.offense?.playAction??.05,option:c?.offense?.option??.05},defense:{name:'Custom Defense',pressure:c?.defense?.pressure??0}};
 }
 function el(tag,cls,text,attrs,parent){
  const e=root.document.createElement(tag);
  if(cls)e.className=cls;
  if(text!=null)e.textContent=String(text);
  if(attrs)for(const k of Object.keys(attrs)){
   const v=attrs[k];
   if(k==='onClick')e.addEventListener('click',ev=>{if(ev&&ev.stopPropagation)ev.stopPropagation();v(ev);});
   else if(k==='onInput')e.addEventListener('input',ev=>v(ev));
   else if(k==='onChange')e.addEventListener('change',ev=>v(ev));
   else if(k==='value'){e.value=v;e.setAttribute('value',String(v));}
   else if(k==='checked'){e.checked=!!v;}
   else if(v!=null)e.setAttribute(k,String(v));
  }
  if(parent)parent.appendChild(e);
  return e;
 }
 function btn(parent,label,cls,fn,attrs){
  const a={type:'button',onClick:fn,...(attrs||{})};
  return el('button','pbd-btn '+(cls||''),label,a,parent);
 }
 function chip(parent,text,cls){return el('span','pbd-chip '+(cls||''),text,null,parent);}
 function clearNode(parent){
  if(parent.replaceChildren)parent.replaceChildren();
  else while(parent.firstChild)parent.removeChild(parent.firstChild);
 }
 function section(parent,kicker,title,desc){
  el('div','pbd-kicker',kicker,null,parent);
  if(title)el('h2','pbd-h2',title,null,parent);
  if(desc)el('p', 'pbd-p',desc,null,parent);
 }
 function actionRow(parent){return el('div','pbd-actions',null,null,parent);}

 function deltaRow(parent,label,value,maxAbs){
  const row=el('div','pbd-barrow',null,null,parent);
  el('span',null,label,null,row);
  const track=el('span','pbd-delta',null,null,row);
  const fill=el('em',value<0?'is-neg':'',null,null,track);
  const width=Math.min(50,Math.round(Math.abs(value)/maxAbs*50));
  fill.style.width=width+'%';
  fill.style.left=value<0?(50-width)+'%':'50%';
  el('b',null,pct(value),null,row);
  return row;
 }
 function cardMiniBar(parent,label,value,maxAbs){
  const row=el('div','pbd-minirow',null,null,parent);
  el('span',null,label,null,row);
  const track=el('i',null,null,null,row);
  const fill=el('em',null,null,null,track);
  fill.style.width=Math.min(100,Math.round(Math.abs(value)/maxAbs*100))+'%';
  fill.style.left=value<0?'0':'0';
  if(value<0)fill.style.background='#ff8a6b';
  el('b',null,pct(value),null,row);
 }
 function frontShape(front){
  if(front==='3-4')return [3,4];
  if(front==='4-2-5')return [4,2];
  if(front==='3-3-5')return [3,3];
  if(front==='goal-line')return [5,3];
  return [4,3];
 }
 function formationArt(parent,def){
  const art=el('div','pbd-card-front',null,null,parent);
  const shape=frontShape(def.front);
  const line=el('div','pbd-front-row',null,null,art);
  for(let i=0;i<shape[0];i++)el('span','pbd-front-dot',null,null,line);
  const lb=el('div','pbd-front-row',null,null,art);
  for(let i=0;i<shape[1];i++)el('span','pbd-front-dot is-lb',null,null,lb);
  const db=el('span','pbd-front-dot is-db',null,null,art);
  el('small',null,String(def.coverage||'').toUpperCase(),null,art);
  return art;
 }
 function cardButton(parent,cls,label,fn,attrs){
  const a={type:'button',onClick:fn,'aria-label':label,...(attrs||{})};
  return el('button','pbd-card '+(cls||''),null,a,parent);
 }
 function refreshHead(){
  if(!ui||!ui.headSide)return;
  clearNode(ui.headSide);
  const offActive=state.offense==='custom'?(state.custom?.name||'Custom'):(offensive[state.offense]?.name||state.offense);
  const defActive=state.defense==='custom'?(state.custom?.name||'Custom'):(defensive[state.defense]?.name||state.defense);
  chip(ui.headSide,'OFF: '+offActive,'is-soft');
  chip(ui.headSide,'DEF: '+defActive,'is-soft');
  chip(ui.headSide,'CPU ENGINE '+(installed?'LIVE':'STANDBY'),installed?'is-live':'is-warn');
  btn(ui.headSide,'EXIT','is-exit',close,{'aria-label':'Close Playbook Designer'});
 }
 function setStatus(message,kind){
  if(!statusNode)return;
  statusNode.textContent=message;
  statusNode.className='pbd-status'+(kind?' is-'+kind:'');
  if(statusTimer){if(typeof clearTimeout==='function')clearTimeout(statusTimer);statusTimer=0;}
 }
 function render(){
  if(!ui||!bodyNode)return;
  const prevScroll=ui._renderedTab===ui.tab?(bodyNode.scrollTop||0):0;
  const doc=root.document,ae=doc&&doc.activeElement,fk=ae&&ae!==ui.shell&&ae.getAttribute?ae.getAttribute('data-focus'):null;
  clearNode(bodyNode);
  ui.tabButtons.forEach(b=>{const on=b._tab===ui.tab;b.className='pbd-tab'+(on?' is-active':'');b.setAttribute('aria-selected',on?'true':'false');});
  if(ui.tab==='offense')renderOffense();
  else if(ui.tab==='defense')renderDefense();
  else if(ui.tab==='game-plan')renderGamePlan();
  else renderSchemeLab();
  refreshHead();
  ui._renderedTab=ui.tab;
  if(bodyNode)bodyNode.scrollTop=prevScroll;
  const target=fk&&doc&&doc.querySelector?doc.querySelector('[data-focus="'+fk.replace(/"/g,'')+'"]'):null;
  if(target&&target.focus){try{target.focus({preventScroll:true});}catch(_){try{target.focus();}catch(_){}}}
  else if(ui.shell&&ui.shell.focus){try{ui.shell.focus({preventScroll:true});}catch(_){try{ui.shell.focus();}catch(_){}}}
 }
 function switchTab(tab){if(!ui)return;ui.tab=tab;render();}

 function renderOffense(){
  const split=el('div','pbd-split',null,null,bodyNode);
  const left=el('div','pbd-panel',null,null,split);
  section(left,'OFFENSE PLAYBOOKS','CHOOSE A SYSTEM','Fourteen offensive systems. Pick a card to inspect its real CPU tendency changes, then apply it.');
  const grid=el('div','pbd-cards',null,null,left);
  Object.keys(offensive).forEach(id=>{
   const o=offensive[id],meta=offenseNotes[id]||{tag:'SYSTEM',desc:''};
   const card=cardButton(grid,(ui.off===id?'is-selected ':'')+(state.offense===id?'is-active':''),o.name,()=>{ui.off=id;render();},{'data-off':id,'data-focus':'off:'+id,'aria-pressed':ui.off===id?'true':'false'});
   const top=el('div','pbd-card-top',null,null,card);
   el('span','pbd-card-tag',meta.tag,null,top);
   if(state.offense===id)chip(top,'ACTIVE','is-live');
   el('b','pbd-card-name',o.name,null,card);
   el('span','pbd-card-sub',(o.pass>0?'Pass-first':o.run>0?'Run-first':'Balanced')+' · '+meta.tag.toLowerCase(),null,card);
   const bars=el('div','pbd-card-bars',null,null,card);
   if(o.pass)cardMiniBar(bars,'PASS',o.pass,.35);
   if(o.run)cardMiniBar(bars,'RUN',o.run,.35);
   if(o.deep)cardMiniBar(bars,'DEEP',o.deep,.35);
   if(o.playAction)cardMiniBar(bars,'PA',o.playAction,.35);
   if(o.option)cardMiniBar(bars,'OPT',o.option,.35);
   if(o.short)cardMiniBar(bars,'SHORT',o.short,.35);
  });
  const right=el('div','pbd-panel pbd-detail',null,null,split);
  const sel=offensive[ui.off]||offensive.balanced,meta=offenseNotes[ui.off]||{tag:'SYSTEM',desc:''};
  el('div','pbd-kicker','OFFENSE DETAIL',null,right);
  const dt=el('div','pbd-detail-top',null,null,right);
  el('h2','pbd-h2',sel.name,null,dt);
  if(state.offense===ui.off)chip(dt,'ACTIVE','is-live');else if(state.offense==='custom')chip(dt,'CUSTOM ACTIVE','is-soft');
  el('p','pbd-p',meta.desc,null,right);
  const bars=el('div','pbd-bars',null,null,right);
  deltaRow(bars,'Run lean',sel.run||0,.35);
  deltaRow(bars,'Pass lean',sel.pass||0,.35);
  deltaRow(bars,'Deep shots',sel.deep||0,.35);
  deltaRow(bars,'Quick game',sel.short||0,.35);
  deltaRow(bars,'Play action',sel.playAction||0,.35);
  deltaRow(bars,'Option',sel.option||0,.35);
  el('div','pbd-best','REAL EFFECT: changes offline CPU pass/run call chance through RBDefense.passChance. Formation choice follows this system and the game situation.',null,right);
  const actions=actionRow(right);
  btn(actions,'APPLY OFFENSE','is-primary',()=>{
   const ok=root.RBUPlaybooks.setOffense(ui.off);
   render();setStatus(ok?'Offense applied: '+(offensive[ui.off]?.name||ui.off)+'. This now changes offline CPU play calling.':'Could not apply offense.',ok?'ok':'warn');
  },{'data-apply-off':ui.off,'data-focus':'apply-off:'+ui.off});
  btn(actions,'OPEN GAME PLAN',null,()=>switchTab('game-plan'));
  btn(actions,'CUSTOM SCHEME',null,()=>switchTab('scheme-lab'));
 }

 function renderDefense(){
  const split=el('div','pbd-split',null,null,bodyNode);
  const left=el('div','pbd-panel',null,null,split);
  section(left,'DEFENSE PLAYBOOKS','CHOOSE A FRONT','Eleven defensive packages with real pressure, front and coverage settings. Pick a card to inspect it, then apply it.');
  const grid=el('div','pbd-cards',null,null,left);
  Object.keys(defensive).forEach(id=>{
   const d=defensive[id],meta=defenseNotes[id]||{tag:'DEFENSE',desc:''};
   const card=cardButton(grid,(ui.def===id?'is-selected ':'')+(state.defense===id?'is-active':''),d.name,()=>{ui.def=id;render();},{'data-def':id,'data-focus':'def:'+id,'aria-pressed':ui.def===id?'true':'false'});
   const top=el('div','pbd-card-top',null,null,card);
   el('span','pbd-card-tag',meta.tag,null,top);
   if(state.defense===id)chip(top,'ACTIVE','is-live');
   el('b','pbd-card-name',d.name,null,card);
   el('span','pbd-card-sub','Front '+String(d.front).toUpperCase()+' · '+String(d.coverage).toUpperCase(),null,card);
   formationArt(card,d);
   const bars=el('div','pbd-card-bars',null,null,card);
   cardMiniBar(bars,'PRESS',d.pressure||0,.4);
  });
  const right=el('div','pbd-panel pbd-detail',null,null,split);
  const sel=defensive[ui.def]||defensive['4-3'],meta=defenseNotes[ui.def]||{tag:'DEFENSE',desc:''};
  el('div','pbd-kicker','DEFENSE DETAIL',null,right);
  const dt=el('div','pbd-detail-top',null,null,right);
  el('h2','pbd-h2',sel.name,null,dt);
  if(state.defense===ui.def)chip(dt,'ACTIVE','is-live');else if(state.defense==='custom')chip(dt,'CUSTOM ACTIVE','is-soft');
  el('p','pbd-p',meta.desc,null,right);
  formationArt(right,sel);
  const bars=el('div','pbd-bars',null,null,right);
  deltaRow(bars,'Pressure',sel.pressure||0,.4);
  const metrics=el('div','pbd-metrics pbd-def-metrics',null,null,right);
  const m1=el('div','pbd-metric',null,null,metrics);el('small',null,'FRONT',null,m1);el('b',null,String(sel.front).toUpperCase(),null,m1);el('span',null,'defensive front',null,m1);
  const m2=el('div','pbd-metric',null,null,metrics);el('small',null,'SHELL',null,m2);el('b',null,String(sel.coverage).toUpperCase(),null,m2);el('span',null,'pass coverage',null,m2);
  const m3=el('div','pbd-metric',null,null,metrics);el('small',null,'PRESSURE',null,m3);el('b',null,pct(sel.pressure||0),null,m3);el('span',null,'pass-chance shift',null,m3);
  el('div','pbd-best','REAL EFFECT: the pressure value shifts CPU pass chance, and the front and coverage labels feed the defensive identity shown in game planning.',null,right);
  const actions=actionRow(right);
  btn(actions,'APPLY DEFENSE','is-primary',()=>{
   const ok=root.RBUPlaybooks.setDefense(ui.def);
   render();setStatus(ok?'Defense applied: '+(defensive[ui.def]?.name||ui.def)+'. This now changes offline CPU play calling.':'Could not apply defense.',ok?'ok':'warn');
  },{'data-apply-def':ui.def,'data-focus':'apply-def:'+ui.def});
  btn(actions,'OPEN GAME PLAN',null,()=>switchTab('game-plan'));
 }

 function simController(sim){
  const scores=sim.margin>=0?[14+sim.margin,14]:[14,14-sim.margin];
  return {gmlquarter:sim.quarter,gmlminutes:sim.minutes,gmlseconds:sim.seconds,gmlscrimmage:sim.field,gmlpossession:0,gmlteam_score:scores,gmltimeouts:sim.timeouts,gmltimeouts_p2:3};
 }
 function simAdvice(call,sim){
  if(call.hailMary)return 'Hail Mary window: the engine raises the pass call to nearly certain. Protect the quarterback and send everyone deep.';
  if(call.tags.includes('red-zone'))return 'The field is compressed. Red-zone logic lowers pass calls and leans on the run and option game near the goal line.';
  if(call.twoMinute)return call.margin<0?'Two-minute drill while trailing: the CPU raises pass chances and conserves clock.':call.margin>0?'Two-minute lead: the CPU protects the ball and drains clock.':'Tied in the two-minute window: the CPU stays balanced with a small pass lean.';
  if(call.fourMinute&&call.margin>0)return 'Four-minute lead: the offense leans on the run to burn clock.';
  if(call.formation==='goal-line')return 'Short-yardage look: the formation compresses to the goal line.';
  return 'Normal down-and-distance logic. The selected offense, defense and game situation set the final pass chance.';
 }
 function renderGamePlan(){
  if(!ui.sim)ui.sim={down:3,distance:8,field:0,quarter:4,minutes:4,seconds:0,margin:-3,timeouts:2};
  const sim=ui.sim,split=el('div','pbd-split',null,null,bodyNode);
  const left=el('div','pbd-panel',null,null,split);
  section(left,'SITUATIONAL ENGINE','LIVE GAME PLAN','Move the game situation and see how the real CPU pass-call engine responds. Nothing here changes your saved playbook.');
  const form=el('div','pbd-form',null,null,left);
  function fieldWrap(labelText){const w=el('div','pbd-field',null,null,form);const l=el('label',null,null,null,w);el('span',null,labelText,null,l);const val=el('b',null,'',null,l);return {w,l,val};}
  const downF=fieldWrap('DOWN');
  const downSel=el('select',null,null,{'aria-label':'Simulation down'},downF.w);
  [[1,'1ST DOWN'],[2,'2ND DOWN'],[3,'3RD DOWN'],[4,'4TH DOWN'],[6,'TWO-POINT TRY']].forEach(o=>el('option',null,o[1],{value:String(o[0])},downSel));
  downSel.value=String(sim.down);
  const distF=fieldWrap('DISTANCE');
  const dist=el('input',null,null,{type:'range',min:'1',max:'25',step:'1','aria-label':'Simulation distance'},distF.w);
  dist.value=String(sim.distance);
  const fieldF=fieldWrap('BALL ON');
  const field=el('input',null,null,{type:'range',min:'-50',max:'50',step:'1','aria-label':'Simulation field position'},fieldF.w);
  field.value=String(sim.field);
  const quarterF=fieldWrap('QUARTER');
  const quarter=el('select',null,null,{'aria-label':'Simulation quarter'},quarterF.w);
  [1,2,3,4,5].forEach(q=>el('option',null,q===5?'OVERTIME':'Q'+q,{value:String(q)},quarter));
  quarter.value=String(sim.quarter);
  const clockF=fieldWrap('CLOCK');
  const clockWrap=el('div','pbd-clock',null,null,clockF.w);
  const mins=el('input',null,null,{type:'number',min:'0',max:'15',step:'1','aria-label':'Simulation clock minutes',placeholder:'MIN'},clockWrap);
  const secs=el('input',null,null,{type:'number',min:'0',max:'59',step:'1','aria-label':'Simulation clock seconds',placeholder:'SEC'},clockWrap);
  mins.value=String(sim.minutes);secs.value=String(sim.seconds);
  const marginF=fieldWrap('SCORE MARGIN');
  const margin=el('input',null,null,{type:'range',min:'-21',max:'21',step:'1','aria-label':'Simulation score margin'},marginF.w);
  margin.value=String(sim.margin);
  const toF=fieldWrap('TIMEOUTS LEFT');
  const to=el('input',null,null,{type:'range',min:'0',max:'3',step:'1','aria-label':'Simulation timeouts'},toF.w);
  to.value=String(sim.timeouts);
  function syncLabels(){
   downF.val.textContent=downLabel(sim.down);
   distF.val.textContent=sim.distance+' '+(sim.distance===1?'yard':'yards');
   fieldF.val.textContent=fieldSpot(sim.field);
   quarterF.val.textContent=sim.quarter>=5?'OVERTIME':'Q'+sim.quarter;
   clockF.val.textContent=sim.minutes+':'+(sim.seconds<10?'0':'')+sim.seconds;
   marginF.val.textContent=marginText(sim.margin);
   toF.val.textContent=sim.timeouts+' left';
  }
  const right=el('div','pbd-panel',null,null,split);
  el('div','pbd-kicker','SIMULATION OUTPUT',null,right);
  const outTitle=el('h2','pbd-h2','',null,right);
  const metrics=el('div','pbd-metrics',null,null,right);
  function metricBox(label){const m=el('div','pbd-metric',null,null,metrics);el('small',null,label,null,m);const b=el('b',null,'-',null,m);const s=el('span',null,'',null,m);return {m,b,s};}
  const passM=metricBox('PASS CHANCE'),runM=metricBox('RUN CHANCE'),formM=metricBox('FORMATION');
  const metrics2=el('div','pbd-metrics',null,null,right);
  function metricBox2(label){const m=el('div','pbd-metric',null,null,metrics2);el('small',null,label,null,m);const b=el('b',null,'-',null,m);const s=el('span',null,'',null,m);return {m,b,s};}
  const coverM=metricBox2('COVERAGE'),frontM=metricBox2('FRONT'),pressM=metricBox2('PRESSURE');
  const tags=el('div','pbd-chips',null,null,right);
  const advice=el('div','pbd-advice',null,null,right);
  const schemeNote=el('p','pbd-p',null,null,right);
  const actions=actionRow(right);
  btn(actions,'OPEN OFFENSE PLAYBOOKS',null,()=>switchTab('offense'));
  btn(actions,'OPEN DEFENSE PLAYBOOKS',null,()=>switchTab('defense'));
  btn(actions,'CUSTOM SCHEME',null,()=>switchTab('scheme-lab'));
  function update(){
   syncLabels();
   const cont=simController(sim),call=situation(cont,sim.down,sim.distance);
   outTitle.textContent=downLabel(sim.down)+' & '+(sim.distance>=99?'GOAL':sim.distance)+' · '+(sim.quarter>=5?'OT':'Q'+sim.quarter+' '+sim.minutes+':'+(sim.seconds<10?'0':'')+sim.seconds)+' · '+marginText(sim.margin);
   passM.b.textContent=Math.round(call.passChance*100)+'%';passM.s.textContent='CPU pass call';
   runM.b.textContent=(100-Math.round(call.passChance*100))+'%';runM.s.textContent='CPU run call';
   formM.b.textContent=String(call.formation||'-').toUpperCase();formM.s.textContent='recommended look';
   coverM.b.textContent=String(call.coverage||'-').toUpperCase();coverM.s.textContent='defensive shell';
   frontM.b.textContent=String(call.front||'-').toUpperCase();frontM.s.textContent='defensive front';
   pressM.b.textContent=pct(call.pressure||0);pressM.s.textContent='pass-chance shift';
   clearNode(tags);
   if(!call.tags.length)chip(tags,'NORMAL DOWN','is-soft');
   else call.tags.forEach(t=>chip(tags,t.replace(/-/g,' ').toUpperCase(),'is-soft'));
   advice.textContent=simAdvice(call,sim);
   const offName=call.customScheme||offensive[call.scheme]?.name||call.scheme;
   const defName=call.defenseScheme==='custom'?(state.custom?.name||'Custom Defense'):(defensive[call.defenseScheme]?.name||call.defenseScheme);
   schemeNote.textContent='ACTIVE SCHEME: '+offName+' offense · '+defName+' defense'+(call.customScheme?' (custom)':'');
  }
  function changed(){
   update();
  }
  downSel.addEventListener('change',()=>{sim.down=clamp(Number(downSel.value)||3,1,6);changed();});
  dist.addEventListener('input',()=>{sim.distance=clamp(Math.round(Number(dist.value)||1),1,25);dist.value=String(sim.distance);changed();});
  field.addEventListener('input',()=>{sim.field=clamp(Math.round(Number(field.value)||0),-50,50);field.value=String(sim.field);changed();});
  quarter.addEventListener('change',()=>{sim.quarter=clamp(Math.round(Number(quarter.value)||1),1,5);quarter.value=String(sim.quarter);changed();});
  function clockInput(which,event){
   const src=event&&event.target?event.target:(which==='min'?mins:secs);
   let v=Math.round(Number(src&&src.value));
   if(!Number.isFinite(v))v=0;
   if(which==='min'){sim.minutes=clamp(v,0,15);mins.value=String(sim.minutes);}else{sim.seconds=clamp(v,0,59);secs.value=String(sim.seconds);}
   changed();
  }
  mins.addEventListener('input',e=>clockInput('min',e));
  secs.addEventListener('input',e=>clockInput('sec',e));
  margin.addEventListener('input',()=>{sim.margin=clamp(Math.round(Number(margin.value)||0),-21,21);margin.value=String(sim.margin);changed();});
  to.addEventListener('input',()=>{sim.timeouts=clamp(Math.round(Number(to.value)||0),0,3);to.value=String(sim.timeouts);changed();});
  update();
 }

 function previewDraft(draft){
  const custom=validateCustom(draft);if(!custom)return null;
  const old=state;state={offense:'custom',defense:'custom',custom};
  try{const base={gmlpossession:0,gmlquarter:1,gmlteam_score:[0,0]};return {custom,third:situation(base,3,8),first:situation(base,1,10),short:situation(base,3,2)};}
  finally{state=old;}
 }
 function renderSchemeLab(){
  if(!ui.draft)ui.draft=defaultDraft();
  const draft=ui.draft,split=el('div','pbd-split',null,null,bodyNode);
  const left=el('div','pbd-panel',null,null,split);
  section(left,'SCHEME LAB','BUILD YOUR OWN SYSTEM','Tune the real CPU modifiers with sliders. Apply the custom scheme to make these values active in offline games.');
  const form=el('div','pbd-lab-grid',null,null,left);
  const nameF=el('div','pbd-field pbd-namefield',null,null,form);
  const nameLabel=el('label',null,null,null,nameF);el('span',null,'SCHEME NAME',null,nameLabel);
  const nameInput=el('input',null,null,{type:'text',maxlength:'40','aria-label':'Scheme name',placeholder:'Scheme name'},nameF);
  nameInput.value=draft.name||'My Custom Scheme';
  nameInput.addEventListener('input',()=>{draft.name=text(nameInput.value,40)||'My Custom Scheme';refresh();});
  const sliders=[];
  function slider(field,labelText,min,max,step){
   const wrap=el('div','pbd-field',null,null,form);
   const label=el('label',null,null,null,wrap);el('span',null,labelText,null,label);const out=el('b',null,'',null,label);
   const input=el('input',null,null,{type:'range',min:String(min),max:String(max),step:String(step),'aria-label':labelText},wrap);
   input.value=String(Math.round(Number(field)*100));
   input.addEventListener('input',()=>{const v=clamp(Number(input.value)||0,min,max);draft.offense[field]=Math.round(v)/100;out.textContent=pct(v/100);refresh();});
   out.textContent=pct(Number(field));
   sliders.push({field,input,out,min,max});
   return input;
  }
  slider('run','Run tendency',-35,35,5);
  slider('pass','Pass tendency',-35,35,5);
  slider('deep','Deep shot tendency',0,35,5);
  slider('short','Quick game tendency',0,35,5);
  slider('playAction','Play-action tendency',0,35,5);
  slider('option','Option tendency',0,35,5);
  // Defensive pressure lives on draft.defense.
  const pWrap=el('div','pbd-field',null,null,form);
  const pLabel=el('label',null,null,null,pWrap);el('span',null,'Defensive pressure',null,pLabel);const pOut=el('b',null,pct(draft.defense.pressure),null,pLabel);
  const pressure=el('input',null,null,{type:'range',min:'-25',max:'40',step:'5','aria-label':'Defensive pressure'},pWrap);
  pressure.value=String(Math.round(Number(draft.defense.pressure)*100));
  pressure.addEventListener('input',()=>{const v=clamp(Number(pressure.value)||0,-25,40);draft.defense.pressure=Math.round(v)/100;pOut.textContent=pct(v/100);refresh();});
  const presetRow=el('div','pbd-field',null,null,form);
  const prLabel=el('label',null,null,null,presetRow);el('span',null,'Load from offense preset',null,prLabel);
  const presetSelect=el('select','pbd-select',null,{'aria-label':'Load offense tendencies from preset'},presetRow);
  Object.keys(offensive).forEach(id=>el('option',null,offensive[id].name,{value:id},presetSelect));
  presetSelect.value=offensive[ui.off]?ui.off:'balanced';
  const actions=actionRow(left);
  btn(actions,'LOAD PRESET VALUES',null,()=>{
   const src=offensive[presetSelect.value];if(!src)return;
   ['run','pass','deep','short','playAction','option'].forEach(k=>{draft.offense[k]=Number(src[k]||0);});
   ui.draft=draft;render();setStatus('Loaded '+src.name+' tendencies into the custom scheme editor.');
  },{'data-focus':'load-preset'});
  btn(actions,'APPLY CUSTOM SCHEME','is-primary',()=>{
   const r=root.RBUPlaybooks.setCustom({name:nameInput.value||'Custom Scheme',offense:{name:'Custom Offense',run:draft.offense.run,pass:draft.offense.pass,deep:draft.offense.deep,short:draft.offense.short,playAction:draft.offense.playAction,option:draft.offense.option},defense:{name:'Custom Defense',pressure:draft.defense.pressure}});
   if(r.ok){ui.tab='scheme-lab';ui.draft=defaultDraft();render();setStatus('Custom scheme applied and saved. It now changes offline CPU play calling.','ok');}
   else setStatus('Could not save custom scheme. Check the values and try again.','warn');
  },{'data-apply-custom':'true','data-focus':'apply-custom'});
  btn(actions,'CLEAR CUSTOM',null,()=>{
   root.RBUPlaybooks.resetCustom();ui.draft=defaultDraft();render();setStatus('Custom scheme cleared. Preset scheme restored.');
  },{'data-focus':'clear-custom'});
  const right=el('div','pbd-panel pbd-detail',null,null,split);
  el('div','pbd-kicker','LIVE OUTPUT',null,right);
  const previewTitle=el('h2','pbd-h2','CUSTOM PREVIEW',null,right);
  const previewNote=el('div','pbd-best','Preview uses your draft values before saving. Press APPLY CUSTOM SCHEME to make them active.',null,right);
  const metrics=el('div','pbd-metrics',null,null,right);
  function box(label){const m=el('div','pbd-metric',null,null,metrics);el('small',null,label,null,m);const b=el('b',null,'-',null,m);const s=el('span',null,'',null,m);return {m,b,s};}
  const third=box('3RD & 8 PASS'),first=box('1ST & 10 PASS'),short=box('3RD & 2 PASS');
  const metrics2=el('div','pbd-metrics',null,null,right);
  function box2(label){const m=el('div','pbd-metric',null,null,metrics2);el('small',null,label,null,m);const b=el('b',null,'-',null,m);const s=el('span',null,'',null,m);return {m,b,s};}
  const press=box2('PRESSURE'),formation=box2('FORMATION'),schemeState=box2('STATUS');
  const previewBars=el('div','pbd-bars',null,null,right);
  const deltaRows=[
   ['Run lean',()=>draft.offense.run,0],['Pass lean',()=>draft.offense.pass,0],['Deep shots',()=>draft.offense.deep,0],
   ['Quick game',()=>draft.offense.short,0],['Play action',()=>draft.offense.playAction,0],['Option',()=>draft.offense.option,0],['Pressure',()=>draft.defense.pressure,0]
  ].map(([label,get])=>{const row=el('div','pbd-barrow',null,null,previewBars);el('span',null,label,null,row);const track=el('span','pbd-delta',null,null,row);const fill=el('em',null,null,null,track);const val=el('b',null,'-',null,row);return {label,get,fill,val};});
  function refresh(){
   const pre=previewDraft(draft),valid=validateCustom(draft)||draft;
   deltaRows.forEach(r=>{
    const v=Number(r.get()||0),max=r.label==='Pressure'?.4:.35;
    const w=Math.min(50,Math.round(Math.abs(v)/max*50));
    r.fill.style.width=w+'%';r.fill.style.left=v<0?(50-w)+'%':'50%';r.fill.className=v<0?'is-neg':'';
    r.val.textContent=pct(v);
   });
   sliders.forEach(s=>{s.input.value=String(Math.round(Number(draft.offense[s.field]||0)*100));s.out.textContent=pct(draft.offense[s.field]||0);});
   pressure.value=String(Math.round(Number(draft.defense.pressure||0)*100));pOut.textContent=pct(draft.defense.pressure||0);
   if(!pre){previewTitle.textContent='CUSTOM PREVIEW';third.b.textContent='-';first.b.textContent='-';short.b.textContent='-';press.b.textContent='-';formation.b.textContent='-';schemeState.b.textContent='INVALID';return;}
   previewTitle.textContent=(valid.name||'Custom Scheme').toUpperCase();
   third.b.textContent=Math.round(pre.third.passChance*100)+'%';third.s.textContent='pass call · '+String(pre.third.formation||'').toUpperCase();
   first.b.textContent=Math.round(pre.first.passChance*100)+'%';first.s.textContent='pass call · '+String(pre.first.formation||'').toUpperCase();
   short.b.textContent=Math.round(pre.short.passChance*100)+'%';short.s.textContent='pass call · '+String(pre.short.formation||'').toUpperCase();
   press.b.textContent=pct(valid.defense.pressure||0);press.s.textContent='pass-chance shift';
   formation.b.textContent=String(pre.third.formation||'').toUpperCase();formation.s.textContent='3rd & 8 look';
   schemeState.b.textContent=state.offense==='custom'?'ACTIVE':'DRAFT';schemeState.s.textContent=state.offense==='custom'?'saved custom scheme':'not applied yet';
   previewNote.textContent=state.offense==='custom'&&state.custom&&state.custom.name===valid.name?'This custom scheme is active and saved.':'Preview uses your draft values before saving. Press APPLY CUSTOM SCHEME to make them active.';
  }
  refresh();
 }

 function show(){
  const doc=root.document;if(!doc?.body||typeof doc.createElement!=='function')return false;
  close();
  if(!doc.getElementById('rbe-playbook-designer-css')){
   const st=doc.createElement('style');st.id='rbe-playbook-designer-css';st.textContent=CSS;doc.head.appendChild(st);
  }
  const dlg=panel=el('dialog',null,null,null,doc.body);
  dlg.id='rbe-playbook-designer';dlg.setAttribute('aria-label','Playbook Designer Command Center');
  dlg.addEventListener('cancel',e=>{e.preventDefault();close();});
  for(const type of ['keydown','keyup','keypress'])dlg.addEventListener(type,e=>e.stopPropagation());
  try{dlg.showModal?.();}catch(_){}
  const shell=el('div','pbd-shell',null,{'tabindex':'-1'},dlg);
  const top=el('div','pbd-top',null,null,shell);
  const brand=el('div','pbd-brand',null,null,top);
  el('div','pbd-mark','PB',{'aria-hidden':'true'},brand);
  const titleBox=el('div',null,null,null,brand);
  el('div','pbd-eyebrow','RETRO BOWL EXPANSION · OFFENSE / DEFENSE / GAME PLAN',null,titleBox);
  const h1=el('h1','pbd-title','PLAYBOOK DESIGNER',null,titleBox);
  el('span',null,'COMMAND CENTER',null,h1);
  const headSide=el('div','pbd-headside',null,null,top);
  const tabs=el('div','pbd-tabs',null,{role:'tablist','aria-label':'Playbook Designer sections'},shell);
  bodyNode=el('div','pbd-body',null,null,shell);
  const footer=el('div','pbd-footer',null,null,shell);
  statusNode=el('p','pbd-status','Saved schemes change real offline CPU pass-call chances.',{'aria-live':'polite'},footer);
  el('span','pbd-foot-note','PLAYBOOK DESIGNER · RETRO BOWL EXPANSION',null,footer);
  const initialOff=state.offense==='custom'?'balanced':state.offense;
  const initialDef=state.defense==='custom'?'4-3':state.defense;
  ui={tab:'offense',off:offensive[initialOff]?initialOff:'balanced',def:defensive[initialDef]?initialDef:'4-3',draft:defaultDraft(),sim:{down:3,distance:8,field:0,quarter:4,minutes:4,seconds:0,margin:-3,timeouts:2},shell,headSide,tabButtons:[]};
  const tabDefs=[['offense','01','OFFENSE PLAYBOOKS',Object.keys(offensive).length],['defense','02','DEFENSE PLAYBOOKS',Object.keys(defensive).length],['game-plan','03','GAME PLAN','LIVE'],['scheme-lab','04','SCHEME LAB','CUSTOM']];
  tabDefs.forEach(d=>{
   const b=el('button','pbd-tab',null,{type:'button',role:'tab','data-tab':d[0],'data-focus':'tab:'+d[0],'aria-selected':'false'},tabs);
   b._tab=d[0];
   el('b',null,d[1],null,b);el('span',null,d[2],null,b);
   const badge=el('b',null,d[3],null,b);badge.className='';
   b.addEventListener('click',ev=>{if(ev&&ev.stopPropagation)ev.stopPropagation();switchTab(d[0]);});
   ui.tabButtons.push(b);
  });
  render();
  return true;
 }

 root.RBUPlaybooks={
  show,close,designerOpen:()=>!!panel,
  offensive:Object.keys(offensive).map(id=>({id,name:offensive[id].name})),
  defensive:Object.keys(defensive).map(id=>({id,name:defensive[id].name})),
  nativeChance,readSituation,situation,recommendFormation,install,status:()=>installed?'connected':'waiting-for-engine',
  get:()=>({...state,custom:state.custom?clone(state.custom):undefined}),
  setOffense(id){if(id==='custom'&&state.custom?.offense){state.offense='custom';save();return true;}const key=offensive[id]?id:offensiveAlias[id];if(!key)return false;state.offense=key;save();return true;},
  setDefense(id){if(id==='custom'&&state.custom?.defense){state.defense='custom';save();return true;}const key=defensive[id]?id:defensiveAlias[id];if(!key)return false;state.defense=key;save();return true;},
  validateCustom,validatePlaybook,
  setCustom(input){const custom=validateCustom(input);if(!custom)return {ok:false,error:'invalid-custom-scheme'};state={offense:'custom',defense:'custom',custom};save();return {ok:true,custom:clone(custom),state:clone(state)};},
  resetCustom(){delete state.custom;if(state.offense==='custom')state.offense='balanced';if(state.defense==='custom')state.defense='4-3';save();return {ok:true,state:clone(state)};},
  exportPlaybook(){const name=state.custom?.name||((offensive[state.offense]?.name||state.offense)+' / '+(defensive[state.defense]?.name||state.defense));return {v:1,name,...clone(state)};},
  importPlaybook(input){const data=validatePlaybook(input);if(!data)return {ok:false,error:'invalid-playbook'};state={offense:data.offense,defense:data.defense,...(data.custom?{custom:data.custom}:{})};save();return {ok:true,state:clone(state)};}
 };
 if(!install()&&typeof root.setInterval==='function'){
  let tries=0;
  const timer=root.setInterval(()=>{if(install()||++tries>=80)root.clearInterval(timer);},250);
 }
})(window);
