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
 let panel=null;

 function close(){if(panel){const old=panel;panel=null;try{if(old.open)old.close();}catch(_){}try{old.remove();}catch(_){}return true;}return false;}
 function show(){
  const doc=root.document;if(!doc?.body||typeof doc.createElement!=='function')return false;
  close();
  if(!doc.getElementById('rbe-playbook-designer-css')){
   const st=doc.createElement('style');st.id='rbe-playbook-designer-css';
   st.textContent='#rbe-playbook-designer{position:fixed;inset:0;margin:auto;width:min(760px,97vw);max-height:94vh;padding:0;border:3px solid #f1cb78;background:linear-gradient(145deg,#111c32,#0b1222);color:#f4f8ff;font:12px monospace;z-index:85;overflow:hidden;box-shadow:0 0 0 2px #060b16,7px 7px 0 rgba(0,0,0,.45)}#rbe-playbook-designer .pbd-shell{display:flex;flex-direction:column;max-height:94vh}#rbe-playbook-designer .pbd-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:11px 13px;background:#0d1a30;border-bottom:2px solid #687c9b}#rbe-playbook-designer h1{margin:0;font-size:15px;color:#f1cb78}#rbe-playbook-designer .pbd-body{padding:11px 13px 16px;overflow:auto;min-height:0}#rbe-playbook-designer .pbd-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:9px}#rbe-playbook-designer label{display:grid;gap:4px;font-size:10px;color:#dce5f3}#rbe-playbook-designer input,#rbe-playbook-designer select{background:#0f1a2e;color:#fff;border:1px solid #8aa0c2;font:11px monospace;padding:5px;min-height:32px;box-sizing:border-box;width:100%}#rbe-playbook-designer input[type=range]{padding:0}#rbe-playbook-designer .pbd-btn{border:2px solid #fff;border-radius:0;background:#1f2a44;color:#fff;padding:7px 10px;font:10px monospace;cursor:pointer;min-height:34px;margin:4px 5px 0 0}#rbe-playbook-designer .pbd-btn.primary{background:#f0cc82;color:#142033}#rbe-playbook-designer .pbd-status{border:2px solid #687c9b;background:#102842;padding:7px 8px;margin:8px 0;font-size:10px;color:#d1fae5}#rbe-playbook-designer .pbd-card{border:2px solid #8aa0c2;background:#12213a;padding:10px;margin:8px 0}#rbe-playbook-designer h2{margin:0 0 6px;font-size:11px;color:#ffdc8a}@media(max-width:480px){#rbe-playbook-designer h1{font-size:12px}}';
   doc.head.appendChild(st);
  }
  const el=(tag,cls,text,parent,attrs)=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=String(text);if(attrs)for(const k of Object.keys(attrs)){if(k==='onClick')e.addEventListener('click',attrs[k]);else if(k==='value')e.value=attrs[k];else e.setAttribute(k,attrs[k]);}if(parent)parent.appendChild(e);return e;};
  const dlg=panel=el('dialog',null,null,doc.body);dlg.id='rbe-playbook-designer';dlg.setAttribute('aria-label','Playbook Designer');dlg.addEventListener('cancel',e=>{e.preventDefault();close();});try{dlg.showModal?.();}catch(_){}
  const shell=el('div','pbd-shell',null,dlg),head=el('div','pbd-head',null,shell);
  el('h1',null,'PLAYBOOK DESIGNER',head);el('button','pbd-btn',"CLOSE",head,{onClick:close});
  const body=el('div','pbd-body',null,shell),status=el('div','pbd-status','Custom schemes change real offline CPU pass-call probabilities through run, pass, deep, quick, play-action, option and pressure tendencies. They do not draw routes, assign blockers or set coverage shells.',body);
  const card=el('div','pbd-card',null,body);el('h2',null,'CUSTOM SCHEME',card);
  const name=el('input',null,null,card,{type:'text',maxlength:'40','aria-label':'Scheme name',placeholder:'Scheme name'});name.value=state.custom?.name||'My Custom Scheme';
  const grid=el('div','pbd-grid',null,card);
  const field=(parent,labelText,type,value,min,max,step)=>{const l=el('label',null,labelText+' ',parent);const i=el('input',null,null,l,{type,min:String(min),max:String(max),step:String(step),'aria-label':labelText});i.value=String(value);return i;};
  const off=state.custom?.offense||{name:'Custom Offense',run:0,pass:0,deep:.05,short:0,playAction:.05,option:.05};
  const def=state.custom?.defense||{name:'Custom Defense',pressure:0};
  const pct=v=>Math.round(Number(v)*100);
  const run=field(grid,'Run tendency','range',pct(off.run),-35,35,5),pass=field(grid,'Pass tendency','range',pct(off.pass),-35,35,5),deep=field(grid,'Deep shot tendency','range',pct(off.deep),0,35,5),short=field(grid,'Quick game tendency','range',pct(off.short),0,35,5),pa=field(grid,'Play-action tendency','range',pct(off.playAction),0,35,5),option=field(grid,'Option tendency','range',pct(off.option),0,35,5);
  const pressure=field(grid,'Defensive pressure','range',pct(def.pressure),-25,40,5);
  const actions=el('div','pbd-row',null,card);
  const preview=el('div','pbd-status','',body);
  const read=()=>({name:name.value||'Custom Scheme',offense:{name:'Custom Offense',run:Number(run.value)/100,pass:Number(pass.value)/100,deep:Number(deep.value)/100,short:Number(short.value)/100,playAction:Number(pa.value)/100,option:Number(option.value)/100},defense:{name:'Custom Defense',pressure:Number(pressure.value)/100}});
  function refresh(){try{const test=situation({gmlpossession:0,gmlquarter:1,gmlteam_score:[0,0]},3,8);preview.textContent='Saved scheme: '+(state.custom?.name||state.offense+' / '+state.defense)+' · third and 8 pass chance '+Math.round(test.passChance*100)+'%. Press APPLY CUSTOM SCHEME to save edits.';}catch(_){preview.textContent='Saved scheme preview unavailable.';}}
  el('button','pbd-btn primary','APPLY CUSTOM SCHEME',actions,{onClick:()=>{const r=root.RBUPlaybooks.setCustom(read());status.textContent=r.ok?'Custom scheme applied and saved. It now changes offline CPU play calling.':'Could not save custom scheme.';if(r.ok)refresh();}});
  el('button','pbd-btn','CLEAR CUSTOM',actions,{onClick:()=>{const r=root.RBUPlaybooks.resetCustom();status.textContent=r.ok?'Custom scheme cleared. Preset scheme restored.':'Could not clear scheme.';}});
  const presetCard=el('div','pbd-card',null,body);el('h2',null,'PRESET SCHEMES',presetCard);
  const offSelect=el('select',null,null,el('label',null,'Offense ',el('div','pbd-grid',null,presetCard)),{'aria-label':'Offense preset'});for(const id of Object.keys(offensive))el('option',null,offensive[id].name,offSelect,{value:id});offSelect.value=state.offense!=='custom'?state.offense:'balanced';
  const defSelect=el('select',null,null,el('label',null,'Defense ',el('div','pbd-grid',null,presetCard)),{'aria-label':'Defense preset'});for(const id of Object.keys(defensive))el('option',null,defensive[id].name,defSelect,{value:id});defSelect.value=state.defense!=='custom'?state.defense:'4-3';
  el('button','pbd-btn','USE PRESETS',presetCard,{onClick:()=>{const a=root.RBUPlaybooks.setOffense(offSelect.value),b=root.RBUPlaybooks.setDefense(defSelect.value);status.textContent=a&&b?'Preset schemes applied and saved.':'Could not apply presets.';}});
  refresh();return true;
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
