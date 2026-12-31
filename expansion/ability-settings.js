/* Abilities & Gamebreakers settings. Persists locally, validates every value,
   exposes Balanced default and five presets. Engine reads get() at use time. */
(function(root){
 'use strict';
 if(root.RBUAbilitySettings)return;
 const KEY='rb_expansion_ability_settings_v1';
 const OWNER='expansion/ability-settings';
 const FALLBACK={enabled:true,gamebreakers:true,physical:true,mental:true,momentum:true,wearAndTear:true,confidence:true,indicators:true,practiceAbilities:false,activationDifficulty:'normal',effectStrength:1,cpuStrength:1};
 let memory=null,panel=null,statusText='';
 function reg(){return root.RBUAbilityRegistry||null;}
 function defaults(){try{return reg()?.defaultSettings?.()||Object.assign({},FALLBACK);}catch(_){return Object.assign({},FALLBACK);}}
 function validate(input,current){
  try{if(reg()?.validateSettings)return reg().validateSettings(input,current);}catch(_){}
  const base=defaults();
  const apply=(src)=>{if(!src||typeof src!=='object'||Array.isArray(src))return;for(const k of Object.keys(base))if(Object.hasOwn(src,k)){
   if(typeof base[k]==='boolean'){if(typeof src[k]==='boolean')base[k]=src[k];}
   else if(typeof base[k]==='number'){const n=Number(src[k]);if(Number.isFinite(n))base[k]=Math.max(0.25,Math.min(2,n));}
   else if(k==='activationDifficulty'&&['easy','normal','hard'].includes(src[k]))base[k]=src[k];
  }};
  apply(current);apply(input);return base;
 }
 function storage(){
  try{const s=root.localStorage;if(s){const k='__rbe_as_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}
  return null;
 }
 let cache=null;
 function read(){
  if(cache)return cache;
  const s=storage();if(s){try{const raw=s.getItem(KEY);if(raw)cache=validate(JSON.parse(raw));}catch(_){}}
  if(!cache)cache=memory?validate(memory):defaults();
  return cache;
 }
 function write(v){cache=validate(v);memory=cache;const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(cache));return true;}catch(_){return false;}}
 function get(){return Object.assign({},read());}
 function set(patch){
  if(!patch||typeof patch!=='object'||Array.isArray(patch))return {ok:false,error:'invalid-settings'};
  const allowed=Object.keys(defaults());const clean={};for(const k of Object.keys(patch))if(allowed.includes(k))clean[k]=patch[k];
  if(!Object.keys(clean).length)return {ok:false,error:'no-known-settings'};
  const next=validate(clean,get());
  const saved=write(next);return {ok:true,settings:get(),persisted:saved};
 }
 function presetList(){try{return reg()?.presets?.()||{};}catch(_){return {};}}
 function applyPreset(id){
  const p=presetList()[id];if(!p)return {ok:false,error:'unknown-preset'};
  const saved=write(p.settings);return {ok:true,preset:id,settings:get(),persisted:saved};
 }
 function reset(){const saved=write(defaults());return {ok:true,settings:get(),persisted:saved};}
 function clear(){try{root.localStorage?.removeItem?.(KEY);}catch(_){}cache=defaults();memory=null;return {ok:true};}
 function presetIds(){return Object.keys(presetList());}
 // ---- Accessible pixel UI ---------------------------------------------------
 function css(){
  const d=root.document;if(!d?.head||d.getElementById('rbe-ability-settings-css'))return;
  const st=d.createElement('style');st.id='rbe-ability-settings-css';
  st.textContent=`
#rbe-ability-settings{position:fixed;inset:0;margin:auto;padding:0;border:3px solid #f1cb78;background:linear-gradient(145deg,#101a2e,#0b1324);color:#f5f8ff;width:min(760px,96vw);max-height:92vh;box-sizing:border-box;font:12px RBUBoot,monospace;line-height:1.4;z-index:85;overflow:hidden;box-shadow:0 0 0 2px #060b16,6px 6px 0 rgba(0,0,0,.45)}
#rbe-ability-settings .as-shell{display:flex;flex-direction:column;height:100%;max-height:92vh}
#rbe-ability-settings .as-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;border-bottom:2px solid #687c9b;background:#0d1a30}
#rbe-ability-settings h1{margin:0;font-size:17px;letter-spacing:1px;color:#f1cb78}
#rbe-ability-settings .as-sub{color:#b8d8ff;font-size:10px}
#rbe-ability-settings .as-body{overflow:auto;padding:12px 14px 16px;min-height:0;flex:1 1 auto}
#rbe-ability-settings h2{margin:12px 0 6px;font-size:12px;color:#f1cb78;letter-spacing:1px}
#rbe-ability-settings h2:first-child{margin-top:0}
#rbe-ability-settings .as-presets{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:6px}
#rbe-ability-settings .as-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid #24385a;font-size:11px}
#rbe-ability-settings .as-row label{cursor:pointer}
#rbe-ability-settings .as-row small{display:block;color:#b8d8ff;font-size:9px}
#rbe-ability-settings .as-row select{background:#0f1a2e;color:#fff;border:1px solid #687c9b;font:10px RBUBoot,monospace;padding:4px;min-height:30px}
#rbe-ability-settings .as-btn{border:2px solid #fff;border-radius:0;background:#1f2a44;color:#fff;padding:6px 9px;font:10px RBUBoot,monospace;box-shadow:inset 2px 2px #7f8ea8,inset -2px -2px #0a0f1c;cursor:pointer;line-height:1.25;min-height:34px}
#rbe-ability-settings .as-btn:hover,#rbe-ability-settings .as-btn:focus-visible{background:#2f3f66;color:#ffdc8a;outline:2px solid #fff;outline-offset:1px}
#rbe-ability-settings .as-btn[aria-pressed=true]{background:#f0cc82;color:#142033;border-color:#fff3cc}
#rbe-ability-settings .as-status{border:2px solid #687c9b;background:#102842;padding:6px 8px;margin-bottom:8px;font-size:10px;color:#d1fae5}
#rbe-ability-settings .as-foot{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;padding:9px 14px;border-top:2px solid #687c9b;background:#0d1a30;color:#b8d8ff;font-size:9px}
#rbe-ability-settings .as-foot-actions{display:flex;gap:6px;flex-wrap:wrap}
@media(max-width:420px){#rbe-ability-settings h1{font-size:14px}#rbe-ability-settings .as-body{padding:10px}#rbe-ability-settings .as-presets{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;
  d.head.appendChild(st);
 }
 function el(tag,cls,text,parent,attrs){
  const d=root.document,e=d.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=String(text);
  if(attrs)for(const k of Object.keys(attrs)){if(k==='onClick')e.addEventListener('click',attrs[k]);else e.setAttribute(k,attrs[k]);}
  if(parent)parent.appendChild(e);return e;
 }
 function close(){if(!panel)return false;const old=panel;panel=null;try{if(old.open)old.close();}catch(_){}try{old.remove();}catch(_){}return true;}
 function show(){
  const d=root.document;if(!d?.body)return false;
  close();css();
  const p=panel=d.createElement('dialog');p.id='rbe-ability-settings';p.setAttribute('aria-label','Abilities and Gamebreakers settings');
  const shell=el('div','as-shell',null,p);
  const head=el('div','as-head',null,shell);
  const title=el('div',null,null,head);el('div','as-sub','OPTIONS / ABILITIES',title);el('h1',null,'ABILITIES & GAMEBREAKERS',title);
  el('button','as-btn','CLOSE',head,{type:'button','aria-label':'Close ability settings',onClick:close});
  const body=el('div','as-body',null,shell);
  const foot=el('div','as-foot',null,shell);el('span',null,'Saved locally. Balanced is the default expanded experience.',foot);
  const footActs=el('div','as-foot-actions',null,foot);
  el('button','as-btn','RESET DEFAULTS',footActs,{type:'button',onClick:()=>{reset();statusText='Settings reset to Balanced defaults.';render();}});
  function render(){
   body.replaceChildren();
   const s=get();
   if(statusText)el('div','as-status',statusText,body,{role:'status'});
   el('h2',null,'PRESETS',body);
   const presetsWrap=el('div','as-presets',null,body);
   const ps=presetList();
   for(const id of Object.keys(ps)){
    const pr=ps[id];
    const b=el('button','as-btn',pr.name,presetsWrap,{type:'button',title:pr.description,'aria-label':'Use '+pr.name+' preset',onClick:()=>{applyPreset(id);statusText=pr.name+' preset applied.';render();}});
    b.setAttribute('aria-pressed', id==='balanced'&&s.enabled&&s.effectStrength===1&&s.activationDifficulty==='normal'?'true':'false');
   }
   el('h2',null,'FEATURE TOGGLES',body);
   const toggles=[
    ['enabled','Abilities','Turns all ability modifiers on or off.'],
    ['gamebreakers','Gamebreakers','X-Factor cards, match-scoped activation and CPU Gamebreakers.'],
    ['physical','Physical Abilities','Physical skills and traits.'],
    ['mental','Mental Abilities','Composure, leadership, football IQ and mental traits.'],
    ['momentum','Momentum','Shift gameplay slightly with big plays and turnovers.'],
    ['wearAndTear','Wear and Tear','Heavy workloads reduce late-game burst unless a player has recovery.'],
    ['confidence','Player Confidence','Confidence changes consistency after big plays and mistakes.'],
    ['indicators','Ability Indicators','X-Factor cards, field markers, HUD badges and hold-V Vision.'],
    ['practiceAbilities','Practice Ability Testing','Test abilities in Practice without saving progress or franchise stats.']
   ];
   for(const [key,label,help] of toggles){
    const row=el('div','as-row',null,body);
    const lab=el('label',null,null,row,{for:'rbe-as-'+key});
    el('span',null,label,lab);el('small',null,help,lab);
    const input=el('input',null,null,row,{type:'checkbox',id:'rbe-as-'+key,'aria-label':label});
    input.checked=!!s[key];
    input.addEventListener('change',()=>{const patch={};patch[key]=!!input.checked;set(patch);statusText=label+': '+(input.checked?'ON':'OFF');render();});
   }
   el('h2',null,'BALANCING',body);
   const diffRow=el('div','as-row',null,body);
   const dl=el('label',null,null,diffRow,{for:'rbe-as-difficulty'});el('span',null,'ACTIVATION DIFFICULTY',dl);el('small',null,'Easy lowers the count. Hard raises it.',dl);
   const ds=el('select',null,null,diffRow,{id:'rbe-as-difficulty','aria-label':'Activation difficulty'});
   for(const [v,l] of [['easy','EASY'],['normal','NORMAL'],['hard','HARD']]){const o=el('option',null,l,ds);o.value=v;}
   ds.value=s.activationDifficulty;
   ds.addEventListener('change',()=>{set({activationDifficulty:ds.value});statusText='Activation difficulty: '+ds.value.toUpperCase();render();});
   for(const [key,label,help] of [['effectStrength','ABILITY EFFECT STRENGTH','Scales all ability bonuses. 1.00 is Balanced.'],['cpuStrength','CPU ABILITY STRENGTH','Scales defender and CPU ability bonuses. 1.00 is Balanced.']]){
    const row=el('div','as-row',null,body);
    const lab=el('label',null,null,row,{for:'rbe-as-'+key});el('span',null,label,lab);el('small',null,help,lab);
    const sel=el('select',null,null,row,{id:'rbe-as-'+key,'aria-label':label});
    for(const v of [0.75,1,1.15,1.3]){const o=el('option',null,v.toFixed(2),sel);o.value=String(v);}
    sel.value=String(s[key]);
    sel.addEventListener('change',()=>{const patch={};patch[key]=Number(sel.value);set(patch);statusText=label+': '+Number(sel.value).toFixed(2);render();});
   }
   el('p','as-sub','Classic Retro Bowl disables the expanded ability systems. Balanced is the default. Practice testing stays match-scoped and never writes franchise statistics.',body);
  }
  p.appendChild(shell);d.body.appendChild(p);
  try{if(p.showModal)p.showModal();}catch(_){}
  p.addEventListener('cancel',e=>{e.preventDefault();close();});
  for(const evt of ['keydown','keyup','keypress','pointerdown','pointerup','mousedown','mouseup','touchstart','touchend'])p.addEventListener(evt,e=>e.stopPropagation());
  render();return true;
 }
 function toggle(){const d=root.document;return d?.getElementById?.('rbe-ability-settings')?close():show();}
 root.RBUAbilitySettings={key:KEY,owner:OWNER,get,set,reset,clear,presets:presetList,presetIds,applyPreset,defaults,validate,show,close,toggle};
})(typeof window!=='undefined'?window:globalThis);
