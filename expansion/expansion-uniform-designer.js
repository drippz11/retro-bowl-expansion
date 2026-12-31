/* Advanced Uniform Designer. Saved uniform presets with a live pixel preview.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUUniformDesigner)return;
 const KEY='rb_expansion_uniform_designer_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_ud_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 let idCounter=0;
 function newId(prefix){return (prefix||'uniform')+'-'+Date.now().toString(36)+'-'+(++idCounter).toString(36);}
 const TYPES=['home','away','alternate','throwback','color-rush','championship'];
 const FIELDS=[['helmet','HELMET SHELL'],['facemask','FACEMASK'],['jersey','JERSEY'],['numbers','NUMBERS'],['stripe','STRIPE / ACCENT'],['pants','PANTS'],['socks','SOCKS / CLEATS']];
 const DEFAULTS=Object.freeze({helmet:'#1e3a8a',facemask:'#94a3b8',jersey:'#1e3a8a',numbers:'#ffffff',stripe:'#eab308',pants:'#e2e8f0',socks:'#1e3a8a'});
 const PRESET_DEFS=Object.freeze({
  creamsicle:{teamName:"TAMPA BAY '76",presetName:'Bucco Bruce Creamsicle',type:'throwback',helmet:'#ffffff',facemask:'#f97316',jersey:'#fb923c',numbers:'#ffffff',stripe:'#dc2626',pants:'#ffffff',socks:'#fb923c'},
  blackout:{teamName:'',presetName:'Saturday Night Blackout',type:'alternate',helmet:'#090d16',facemask:'#eab308',jersey:'#090d16',numbers:'#eab308',stripe:'#ffffff',pants:'#090d16',socks:'#eab308'}
 });
 function color(v,fallback){const s=String(v==null?'':v).trim();return /^#[0-9a-f]{6}$/i.test(s)?s.toLowerCase():fallback;}
 function validate(u){
  if(!u||typeof u!=='object'||Array.isArray(u))return null;
  const id=String(u.id||'').trim();
  const name=String(u.name||'').trim().slice(0,100);
  if(!id||!name)return null;
  const out={id,name,createdAt:Number(u.createdAt)||Date.now()};
  if(u.type!=null&&TYPES.includes(u.type))out.type=u.type;
  if(u.teamName!=null)out.teamName=String(u.teamName).slice(0,100);
  if(u.presetName!=null)out.presetName=String(u.presetName).slice(0,100);
  for(const k of Object.keys(DEFAULTS))out[k]=color(u[k],DEFAULTS[k]);
  if(u.colors&&Array.isArray(u.colors))out.colors=u.colors.map(String);
  return out;
 }
 function list(type){
  const all=load().map(clone);
  if(type&&type!=='all')return all.filter(x=>x.type===type);
  return all;
 }
 function add(u){const v=validate(u);if(!v)return {ok:false,error:'invalid-uniform'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,uniform:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS=`
dialog#rbud-overlay{position:fixed;inset:0;width:min(940px,96vw);max-width:96vw;height:auto;max-height:92vh;margin:auto;padding:0;border:3px solid #ffb45e;background:linear-gradient(145deg,#14233f,#0b1328);box-shadow:6px 6px 0 #050911;color:#f5f8ff;font-family:RBUBoot,monospace;overflow:auto}
dialog#rbud-overlay::backdrop{background:rgba(8,12,24,.9)}
dialog#rbud-overlay[open]{display:block}
#rbud-overlay *{box-sizing:border-box}
.rbud-panel{width:100%;padding:18px}
.rbud-head{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;border-bottom:2px solid #a9b6ca;padding-bottom:12px;margin-bottom:14px}
.rbud-kicker{color:#f1cb78;font-size:10px;letter-spacing:1px}
.rbud-title{color:#fff;font-size:clamp(16px,2.4vw,22px);margin-top:5px}
.rbud-grid{display:grid;grid-template-columns:220px 1fr;gap:16px;align-items:start}
.rbud-preview{display:flex;flex-direction:column;align-items:center;gap:8px;padding:14px;background:radial-gradient(circle at center,#1e355c,#0a1224);border:2px solid #8393ac}
.rbud-preview svg{width:170px;height:236px}
.rbud-preview-name{font-size:11px;text-align:center;color:#fff;line-height:1.5}
.rbud-preview-sub{font-size:9px;color:#f4d28d;text-align:center}
.rbud-field{display:grid;gap:5px;margin:0 0 10px;font-size:10px;color:#dce5f3}
.rbud-field input,.rbud-field select{width:100%;min-height:36px;padding:7px 8px;background:#0d1b2d;color:#fff;border:2px solid #93a6cf;font:11px RBUBoot,monospace;border-radius:0}
.rbud-controls{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:8px;margin-bottom:12px}
.rbud-color{display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:38px;padding:6px 8px;background:#162846;border:1px solid #8393ac;font-size:9px;color:#dce5f3;cursor:pointer}
.rbud-color input{width:34px;height:26px;padding:0;border:1px solid #fff;background:none;cursor:pointer}
.rbud-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0}
.rbud-btn{background:#253b5b;border:2px solid #c7d1e0;box-shadow:inset 2px 2px #5a708b,0 3px #0b1424;color:#fff;padding:8px 11px;min-height:36px;cursor:pointer;font:10px RBUBoot,monospace;border-radius:0;line-height:1.4}
.rbud-btn.primary{background:#f0cc82;border-color:#fff3cc;color:#142033}
.rbud-btn:hover,.rbud-btn:focus-visible{outline:2px solid #f4d28d;outline-offset:2px}
.rbud-section{font-size:10px;color:#f1cb78;letter-spacing:1px;margin:14px 0 6px}
.rbud-list{display:grid;gap:6px}
.rbud-item{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:8px 10px;background:#162846;border:1px solid #8393ac}
.rbud-item-text{font-size:10px;line-height:1.5;color:#f5f8ff}
.rbud-item-text small{color:#a9b6ca;font-size:9px}
.rbud-note{min-height:18px;margin-top:8px;font-size:10px;line-height:1.5;color:#ffe2b7}
@media(max-width:640px){.rbud-grid{grid-template-columns:1fr}.rbud-preview svg{width:140px;height:194px}}
`;
 function injectCSS(){if(root.document&&root.document.getElementById('rbud-css'))return;const st=root.document.createElement('style');st.id='rbud-css';st.textContent=CSS;root.document.head.appendChild(st);}
 let draft=null,statusNode=null;
 function coachTeam(){
  try{
   const side=root.RBECoachDashboard?.coachSide?.();
   if(side==='nfl'){
    const league=root.RBC27ProLeague;
    return league.team(league.state().user)||'';
   }
   if(side!=='college')return '';
   const m=root.RBC27.master();
   for(let i=0;i<root.ds_list_size(m.gmlteamlist);i++){
    const team=root.ds_list_find_value(m.gmlteamlist,i);
    if(Number(root.ds_map_find_value(team,'uid'))===Number(m.gmlmyteam_id))return root.ds_map_find_value(team,'name')||'';
   }
  }catch(_){}
  return '';
 }
 const normalize=name=>String(name||'').trim().replace(/\s+/g,' ').toUpperCase();
 function kits(name){
  const team=normalize(name);
  if(!team||root.RBC27?.online?.())return [];
  return list().filter(u=>normalize(u.teamName)===team||(!normalize(u.teamName)&&team===normalize(coachTeam())));
 }
 function applyKit(obj,kit){
  if(!kit)return;
  const fields={helmet:'helmet',mask:'facemask',shirt:'jersey',logo:'numbers',sleeve:'stripe',pants:'pants',stripe:'stripe',socks1:'socks',socks2:'stripe'};
  for(const [key,field] of Object.entries(fields))obj['gmlhex_'+key]=color(kit[field],DEFAULTS[field]).replace('#','$').toUpperCase();
 }
 function freshDraft(){return {teamName:'',name:'',presetName:null,type:'home',...DEFAULTS};}
 function buildUI(){
  injectCSS();
  const existing=root.document.getElementById('rbud-overlay');if(existing)return existing;
  const d=root.document,o=d.createElement('dialog');o.id='rbud-overlay';o.setAttribute('aria-label','Uniform Designer');
  o.innerHTML='<div class="rbud-panel"><div class="rbud-head"><div><div class="rbud-kicker">TEAM LOOK</div><div class="rbud-title">UNIFORM DESIGNER</div></div><button type="button" class="rbud-btn" id="rbud-close">BACK</button></div><div class="rbud-grid"><div class="rbud-preview" id="rbud-preview"></div><div><label class="rbud-field">TEAM NAME<input id="rbud-team" maxlength="100" placeholder="Team name" aria-label="Team name"></label><label class="rbud-field">DESIGN NAME<input id="rbud-name" maxlength="100" placeholder="Uniform name" aria-label="Uniform name"></label><label class="rbud-field">UNIFORM TYPE<select id="rbud-type" aria-label="Uniform type"></select></label><div class="rbud-controls" id="rbud-controls"></div><div class="rbud-row" id="rbud-presets"></div><div class="rbud-row"><button type="button" class="rbud-btn primary" id="rbud-save">SAVE DESIGN</button></div><div class="rbud-note" id="rbud-status" role="status"></div></div></div><div class="rbud-section">SAVED DESIGNS</div><div class="rbud-list" id="rbud-list"></div></div>';
  d.body.appendChild(o);
  const typeSel=o.querySelector('#rbud-type');
  for(const t of TYPES){const opt=d.createElement('option');opt.value=t;opt.textContent=t.toUpperCase();typeSel.appendChild(opt);}
  const controls=o.querySelector('#rbud-controls');
  for(const [key,label] of FIELDS){
   const wrap=d.createElement('label');wrap.className='rbud-color';
   const text=d.createElement('span');text.textContent=label;
   const inp=d.createElement('input');inp.type='color';inp.dataset.ukey=key;inp.value=DEFAULTS[key];inp.setAttribute('aria-label',label);
   inp.addEventListener('input',()=>{if(!draft)draft=freshDraft();draft[key]=color(inp.value,DEFAULTS[key]);renderPreview();});
   wrap.append(text,inp);controls.appendChild(wrap);
  }
  o.querySelector('#rbud-team').addEventListener('input',e=>{if(!draft)draft=freshDraft();draft.teamName=e.target.value;renderPreview();});
  o.querySelector('#rbud-name').addEventListener('input',e=>{if(!draft)draft=freshDraft();draft.name=e.target.value;renderPreview();});
  typeSel.addEventListener('change',()=>{if(!draft)draft=freshDraft();draft.type=TYPES.includes(typeSel.value)?typeSel.value:'home';renderPreview();});
  const presets=o.querySelector('#rbud-presets');
  for(const [id,label] of [['creamsicle',"LOAD '76 CREAMSICLE"],['blackout','LOAD MIDNIGHT BLACKOUT']]){
   const b=d.createElement('button');b.type='button';b.className='rbud-btn';b.textContent=label;
   b.addEventListener('click',()=>{
    const preset=PRESET_DEFS[id];if(!preset)return;
    draft={...(draft||freshDraft()),...preset,teamName:coachTeam()||draft.teamName||preset.teamName,name:preset.presetName,presetName:preset.presetName};
    syncInputs();setStatus('Loaded preset: '+preset.presetName+'.');
   });
   presets.appendChild(b);
  }
  o.querySelector('#rbud-save').addEventListener('click',()=>{
   if(!draft)draft=freshDraft();
   const name=(draft.name||'').trim()||'Custom Uniform';
   const payload={id:newId('uniform'),name,teamName:(draft.teamName||'').trim(),type:draft.type,...Object.fromEntries(Object.keys(DEFAULTS).map(k=>[k,draft[k]]))};
   if(draft.presetName)payload.presetName=draft.presetName;
   const result=add(payload);
   if(!result.ok){setStatus(result.error==='storage-unavailable'?'Local storage is unavailable.':'Enter a valid design name and try again.');return;}
   draft.name=name;
   setStatus('Saved design: '+name+'.');
   renderSaved();
  });
  o.querySelector('#rbud-close').addEventListener('click',close);
  o.addEventListener('cancel',e=>{e.preventDefault();close();});
  o.addEventListener('close',()=>{if(root.document?.getElementById('rbud-overlay')===o)close();});
  o.addEventListener('pointerdown',e=>{e.stopPropagation();if(e.target===o)close();});
  for(const ev of ['keydown','keyup','keypress','pointerup','mousedown','mouseup','click'])o.addEventListener(ev,e=>e.stopPropagation());
  setStatusNode(o.querySelector('#rbud-status'));
  return o;
 }
 function setStatusNode(node){statusNode=node||null;}
 function setStatus(text){if(statusNode)statusNode.textContent=String(text||'');}
 function syncInputs(){
  const o=buildUI();if(!draft)draft=freshDraft();
  o.querySelector('#rbud-team').value=draft.teamName||'';
  o.querySelector('#rbud-name').value=draft.name||'';
  o.querySelector('#rbud-type').value=TYPES.includes(draft.type)?draft.type:'home';
  for(const inp of o.querySelectorAll('[data-ukey]'))inp.value=color(draft[inp.dataset.ukey],DEFAULTS[inp.dataset.ukey]);
  renderPreview();
 }
 function renderPreview(){
  const o=buildUI(),wrap=o.querySelector('#rbud-preview'),d=root.document;if(!wrap||!draft)return;
  const c={};for(const k of Object.keys(DEFAULTS))c[k]=color(draft[k],DEFAULTS[k]);
  wrap.innerHTML='<svg viewBox="0 0 160 230" aria-hidden="true"><circle cx="80" cy="34" r="22" fill="'+c.helmet+'" stroke="#334155" stroke-width="2"/><rect x="78" y="12" width="4" height="44" fill="'+c.stripe+'"/><path d="M90 30 H106 V44 H88" fill="none" stroke="'+c.facemask+'" stroke-width="3"/><path d="M45 64 L115 64 L132 95 L112 104 L106 86 L106 136 L54 136 L54 86 L48 104 L28 95 Z" fill="'+c.jersey+'" stroke="'+c.stripe+'" stroke-width="2"/><text x="80" y="112" text-anchor="middle" fill="'+c.numbers+'" font-size="26" font-weight="900" font-family="Arial,monospace">12</text><path d="M55 138 H105 L110 188 H84 L80 160 L76 188 H50 Z" fill="'+c.pants+'" stroke="#334155" stroke-width="1.5"/><line x1="54" y1="140" x2="51" y2="186" stroke="'+c.stripe+'" stroke-width="3"/><line x1="106" y1="140" x2="109" y2="186" stroke="'+c.stripe+'" stroke-width="3"/><rect x="53" y="189" width="20" height="26" fill="'+c.socks+'"/><rect x="87" y="189" width="20" height="26" fill="'+c.socks+'"/></svg>';
  const name=d.createElement('div');name.className='rbud-preview-name';name.textContent=(draft.teamName||'TEAM')+' • '+((draft.type||'home').toUpperCase());
  const sub=d.createElement('div');sub.className='rbud-preview-sub';sub.textContent=draft.name||draft.presetName||'Custom Uniform';
  wrap.append(name,sub);
 }
 function renderSaved(){
  const o=buildUI(),box=o.querySelector('#rbud-list'),d=root.document;box.replaceChildren();
  const savedItems=list();
  if(!savedItems.length){const empty=d.createElement('div');empty.className='rbud-item-text';empty.textContent='No saved designs yet. Create one above.';box.appendChild(empty);return;}
  for(const item of savedItems){
   const row=d.createElement('div');row.className='rbud-item';
   const text=d.createElement('div');text.className='rbud-item-text';text.textContent=item.name+(item.teamName?' • '+item.teamName:'')+' • '+(item.type||'home').toUpperCase();
   const origin=item.presetName&&item.presetName!==item.name?'Preset: '+item.presetName:'';
   if(origin){const sub=d.createElement('small');sub.textContent=origin;text.appendChild(d.createElement('br'));text.appendChild(sub);}
   const actions=d.createElement('div');actions.className='rbud-row';actions.style.margin='0';
   const loadBtn=d.createElement('button');loadBtn.type='button';loadBtn.className='rbud-btn';loadBtn.textContent='LOAD';loadBtn.setAttribute('aria-label','Load design '+item.name);
   loadBtn.addEventListener('click',()=>{
    draft={...freshDraft(),...clone(item),teamName:coachTeam()||item.teamName,type:item.type||'home',name:item.name||item.presetName||'Custom Uniform',presetName:item.presetName||null};
    syncInputs();setStatus('Loaded saved design: '+item.name+'.');
   });
   const delBtn=d.createElement('button');delBtn.type='button';delBtn.className='rbud-btn';delBtn.textContent='DELETE';delBtn.setAttribute('aria-label','Delete design '+item.name);
   delBtn.addEventListener('click',()=>{const r=remove(item.id);setStatus(r.ok?'Design deleted.':'Could not delete design.');renderSaved();});
   actions.append(loadBtn,delBtn);row.append(text,actions);box.appendChild(row);
  }
 }
 function refresh(){if(!draft)draft=freshDraft();const o=buildUI();syncInputs();renderSaved();return o;}
 function show(){
  if(!draft)draft=freshDraft();
  draft.teamName=coachTeam()||draft.teamName;
  const o=buildUI();
  refresh();
  setStatus('Live preview. Saved designs stay on this device.');
  if(!o.open){try{o.showModal();}catch(_){close();return false;}}
  const first=o.querySelector('#rbud-team')||o.querySelector('#rbud-close');
  try{first?.focus?.();}catch(_){}
  return true;
 }
 function close(){
  const o=root.document?.getElementById('rbud-overlay');if(!o)return;
  try{if(o.open)o.close();}catch(_){}
  o.remove();
 }
 function toggle(){const o=buildUI();if(o.open)close();else return show();}
 root.RBUUniformDesigner={coachTeam,kits,applyKit,types:()=>TYPES.slice(),validate,add,remove,list,clear,show,close,toggle,refresh,presets:()=>Object.keys(PRESET_DEFS),colors:()=>({...DEFAULTS})};
})(window);
