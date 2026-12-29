/* Career Settings presets over the native Career Mode tuning values.
 * Device-local settings only. It changes real Career Mode knobs through
 * RBC27Tuning and never edits saves, rosters or online matches.
 */
(function(root){
 'use strict';
 if(root.RBUCareerSettings)return;
 const KEY='rbu-career-settings-v1';
 const BASE={
  crInjuryBase:.02,crInjuryTired:.06,crPracticeForm:3,crFilmPlaybook:6,crPracticeEnergy:8,crFilmEnergy:4,crStudyEnergy:5,crNilEnergy:6,
  crGoalCoach:4,crGoalMiss:2,crCoachTrustReset:40,
  crSrOfferAt:60,crSrPerGrade:2.5,crSrReachAt:92,crSrVisitBase:10,crPortalCommitAt:50,crPortalVisitInterest:20,crPortalVisitNil:.2,crPortalDecay:12,
  crNilOfferClout:35,crNilPayScale:1,crSrNil:250,crPortalNil:400,crPressSkip:.35,crEventChance:.85
 };
 const PRESETS={
  classic:{label:'CLASSIC',note:'Simple Retro Bowl career',development:1,injuryFrequency:.7,coachTrust:.9,recruitingDifficulty:.9,activityCost:.8,media:false,nil:false,events:.5},
  'road-to-glory':{label:'ROAD TO GLORY',note:'College-focused career',development:1.2,injuryFrequency:.7,coachTrust:.9,recruitingDifficulty:.9,activityCost:1,media:true,nil:true,events:.8},
  superstar:{label:'SUPERSTAR',note:'Professional career focus',development:1.2,injuryFrequency:.6,coachTrust:.85,recruitingDifficulty:.8,activityCost:1,media:true,nil:true,events:.8},
  realistic:{label:'REALISTIC',note:'Balanced authentic career',development:1,injuryFrequency:1,coachTrust:1,recruitingDifficulty:1,activityCost:1,media:true,nil:true,events:1},
  hardcore:{label:'HARDCORE',note:'Hard competition and slower growth',development:.8,injuryFrequency:1.3,coachTrust:1.25,recruitingDifficulty:1.25,activityCost:1.25,media:true,nil:true,events:1},
  sandbox:{label:'SANDBOX',note:'Maximum freedom',development:1.5,injuryFrequency:0,coachTrust:.5,recruitingDifficulty:.5,activityCost:.5,media:true,nil:true,events:1}
 };
 const SCHEMA={
  development:{label:'DEVELOPMENT SPEED',min:.5,max:1.5,step:.05,format:v=>Math.round(v*100)+'%'},
  injuryFrequency:{label:'INJURY FREQUENCY',min:0,max:2,step:.05,format:v=>Math.round(v*100)+'%'},
  coachTrust:{label:'COACH TRUST DIFFICULTY',min:.5,max:1.5,step:.05,format:v=>Math.round(v*100)+'%'},
  recruitingDifficulty:{label:'RECRUITING DIFFICULTY',min:.5,max:1.5,step:.05,format:v=>Math.round(v*100)+'%'},
  activityCost:{label:'WEEKLY ACTIVITY COST',min:.5,max:1.5,step:.05,format:v=>Math.round(v*100)+'%'}
 };
 const TOGGLES=[['media','MEDIA & PRESS CONFERENCES'],['nil','NIL & ENDORSEMENTS'],['events','CAREER EVENTS']];
 const defaults={preset:'realistic',...PRESETS.realistic};
 delete defaults.label;delete defaults.note;
 function clamp(v,lo,hi){return Math.max(lo,Math.min(hi,v));}
 function number(v,fallback){const n=Number(v);return Number.isFinite(n)?n:fallback;}
 function normalizePreset(id){return PRESETS[id]?id:'realistic';}
 function validate(v){
  v=v&&typeof v==='object'?v:{};
  const preset=PRESETS[v.preset]?v.preset:(v.preset==='custom'?'custom':'realistic');
  const out={preset};
  for(const key of Object.keys(SCHEMA)){
   const spec=SCHEMA[key],fallback=defaults[key];
   const n=number(v[key],fallback);
   out[key]=Math.round(clamp(n,spec.min,spec.max)/spec.step)*spec.step;
   out[key]=Number(out[key].toFixed(2));
  }
  out.media=typeof v.media==='boolean'?v.media:defaults.media;
  out.nil=typeof v.nil==='boolean'?v.nil:defaults.nil;
  const ev=number(v.events,defaults.events);
  out.events=ev>1?clamp(ev/100,0,1):clamp(ev,0,1);
  if(preset!=='custom'&&!v._fromPreset)out.preset=preset;
  return out;
 }
 let state=validate({});
 try{const saved=JSON.parse(root.localStorage?.getItem(KEY));if(saved)state=validate(saved);}catch(_){}
 function save(){try{root.localStorage?.setItem(KEY,JSON.stringify(state));}catch(_){}}
 function base(key){
  const shipped=root.RBC27Career?.SHIPPED?.[key];
  return Number.isFinite(Number(shipped))?Number(shipped):BASE[key];
 }
 function effective(s){
  s=validate(s||state);
  const dev=s.development, inj=s.injuryFrequency, trust=s.coachTrust, rec=s.recruitingDifficulty, cost=s.activityCost;
  const values={
   crInjuryBase:base('crInjuryBase')*inj,
   crInjuryTired:base('crInjuryTired')*inj,
   crPracticeForm:base('crPracticeForm')*dev,
   crFilmPlaybook:base('crFilmPlaybook')*dev,
   crPracticeEnergy:base('crPracticeEnergy')*cost,
   crFilmEnergy:base('crFilmEnergy')*cost,
   crStudyEnergy:base('crStudyEnergy')*cost,
   crNilEnergy:base('crNilEnergy')*cost,
   crGoalCoach:base('crGoalCoach')/trust,
   crGoalMiss:base('crGoalMiss')*trust,
   crCoachTrustReset:clamp(base('crCoachTrustReset')*trust,0,100),
   crSrOfferAt:clamp(base('crSrOfferAt')*rec,20,95),
   crSrPerGrade:base('crSrPerGrade')/rec,
   crSrReachAt:clamp(100-(100-base('crSrReachAt'))/rec,50,100),
   crSrVisitBase:base('crSrVisitBase')/rec,
   crPortalCommitAt:clamp(base('crPortalCommitAt')*rec,20,90),
   crPortalVisitInterest:base('crPortalVisitInterest')/rec,
   crPortalVisitNil:base('crPortalVisitNil')/rec,
   crPortalDecay:base('crPortalDecay')*rec,
   crNilOfferClout:s.nil?base('crNilOfferClout'):999,
   crNilPayScale:s.nil?base('crNilPayScale'):0,
   crSrNil:s.nil?base('crSrNil'):0,
   crPortalNil:s.nil?base('crPortalNil'):0,
   crPressSkip:s.media?base('crPressSkip'):1,
   crEventChance:base('crEventChance')*s.events
  };
  Object.keys(values).forEach(k=>{values[k]=Number(Number(values[k]).toFixed(4));});
  return values;
 }
 function apply(s){
  if(root.RBC27?.online?.())return {applied:false,online:true,values:{}};
  const vals=effective(s||state);
  try{
   root.RBC27Tuning=root.RBC27Tuning||{};
   Object.keys(vals).forEach(k=>{root.RBC27Tuning[k]=vals[k];});
  }catch(_){return {applied:false,values:vals};}
  return {applied:true,values:vals};
 }
 function change(patch,redraw){
  const next={...state,...patch};
  if(!('preset' in patch))next.preset='custom';
  state=validate(next);
  save();
  const result=apply();
  if(redraw)draw();
  return result;
 }
 function setPreset(id){
  const key=normalizePreset(id),p=PRESETS[key];
  state=validate({preset:key,development:p.development,injuryFrequency:p.injuryFrequency,coachTrust:p.coachTrust,recruitingDifficulty:p.recruitingDifficulty,activityCost:p.activityCost,media:p.media,nil:p.nil,events:p.events,_fromPreset:true});
  state.preset=key;delete state._fromPreset;
  save();
  const result=apply();
  if(dialog)draw();
  return result;
 }
 function reset(){return setPreset('realistic');}
 function exportSettings(){return JSON.stringify({...state},null,2);}
 function importSettings(text){
  if(typeof text!=='string'&&typeof text!=='object')return false;
  let obj=text;
  try{if(typeof text==='string')obj=JSON.parse(text);}catch(_){return false;}
  if(!obj||typeof obj!=='object'||Array.isArray(obj))return false;
  state=validate(obj,true);save();apply();if(dialog)draw();
  return true;
 }
 let dialog=null;
 function node(tag,text,style){const d=root.document;const e=d.createElement(tag);if(text!==null&&text!==undefined)e.textContent=text;if(style)Object.assign(e.style,style);return e;}
 function close(){if(dialog){dialog.close();dialog.remove();dialog=null;}}
 function draw(){
  if(!dialog)return;
  const d=root.document,w=d.createElement('div');
  const title=node('h2','CAREER SETTINGS',{fontSize:'18px',margin:'0 0 8px'});w.appendChild(title);
  w.appendChild(node('p','Presets and sliders change real Career Mode tuning values. They do not edit saves or online matches.',{fontSize:'11px',lineHeight:'1.5',color:'#ddd',margin:'0 0 12px'}));
  const presetWrap=node('div',null,{display:'flex',flexWrap:'wrap',gap:'6px',marginBottom:'10px'});
  for(const [id,p] of Object.entries(PRESETS)){
   const b=node('button',p.label,{flex:'1 1 30%',padding:'8px 4px',background:state.preset===id?'#80622a':'#42305c',border:'2px solid '+(state.preset===id?'#ffe4a3':'#eee'),color:'white',font:'inherit',fontSize:'10px',cursor:'pointer'});
   b.type='button';b.title=p.note;b.setAttribute('aria-pressed',state.preset===id?'true':'false');
   b.addEventListener('click',()=>setPreset(id));
   presetWrap.appendChild(b);
  }
  w.appendChild(presetWrap);
  const note=node('p',state.preset==='custom'?'CUSTOM SETTINGS':PRESETS[state.preset].label+' — '+PRESETS[state.preset].note,{fontSize:'11px',color:'#ffe4a3',margin:'0 0 10px'});note.setAttribute('data-rbu-preset-note','true');w.appendChild(note);
  for(const [key,spec] of Object.entries(SCHEMA)){
   const label=node('label',null,{display:'block',fontSize:'11px',margin:'0 0 10px'});
   const top=node('span',spec.label+' '+spec.format(state[key]),{display:'block',marginBottom:'4px'});
   label.appendChild(top);
   const input=node('input',null,{width:'100%',accentColor:'#a8d5ae'});input.type='range';input.min=String(spec.min);input.max=String(spec.max);input.step=String(spec.step);input.value=String(state[key]);input.setAttribute('aria-label',spec.label);
   input.addEventListener('input',()=>{const r=change({[key]:Number(input.value)});state=validate(state);top.textContent=spec.label+' '+spec.format(state[key]);const note=w.querySelector('[data-rbu-preset-note]');if(note){note.textContent='CUSTOM SETTINGS';}});
   label.appendChild(input);w.appendChild(label);
  }
  for(const [key,label] of TOGGLES){
   const row=node('label',null,{display:'flex',gap:'10px',alignItems:'center',padding:'7px 0',fontSize:'11px'});
   const input=node('input',null,{width:'18px',height:'18px',accentColor:'#a8d5ae'});input.type='checkbox';input.checked=!!state[key];
   input.addEventListener('change',()=>{change({[key]:input.checked},true);});
   row.append(input,node('span',label));w.appendChild(row);
  }
  w.appendChild(node('p','Tip: use Reset for balanced defaults. Export copies the settings on this device as text.',{fontSize:'10px',color:'#ccc',margin:'8px 0 10px',lineHeight:'1.4'}));
  const actions=node('div',null,{display:'flex',justifyContent:'space-between',alignItems:'center',gap:'8px',marginTop:'10px'});
  const resetBtn=node('button','RESET',{background:'#42305c',border:'2px solid #eee',color:'white',padding:'8px 10px',font:'inherit'});resetBtn.type='button';resetBtn.addEventListener('click',reset);
  const copyBtn=node('button','COPY EXPORT',{background:'#42305c',border:'2px solid #eee',color:'white',padding:'8px 10px',font:'inherit'});copyBtn.type='button';copyBtn.addEventListener('click',()=>{try{root.navigator?.clipboard?.writeText(exportSettings());}catch(_){}});
  const back=node('button','BACK',{background:'#42305c',border:'2px solid #eee',color:'white',padding:'8px 14px',font:'inherit'});back.type='button';back.addEventListener('click',close);
  actions.append(resetBtn,copyBtn,back);w.appendChild(actions);
  d.body.replaceChildren(w);
 }
 function open(){
  if(dialog)return;
  const doc=root.document;if(!doc||!doc.body)return;
  const d=node('dialog',null,{width:'min(440px,90vw)',maxHeight:'90vh',overflow:'auto',boxSizing:'border-box',padding:'18px',background:'#24183f',color:'white',border:'3px solid #eee',fontFamily:'RBUBoot,monospace',boxShadow:'0 8px 30px #000a'});
  d.setAttribute('aria-label','Career settings');
  d.addEventListener('cancel',e=>{e.preventDefault();close();});
  for(const type of ['keydown','keyup','keypress'])d.addEventListener(type,e=>e.stopPropagation());
  dialog=d;draw();doc.body.appendChild(d);d.showModal();
 }
 root.RBUCareerSettings={open,close,get:()=>({...state}),set:change,setPreset,reset,apply,effective,exportSettings,importSettings,PRESETS,SCHEMA,BASE};
 apply();
})(window);
