/* Community Hub. Offline share codes for real saved content: uniforms,
   playbooks, custom scenarios and ability packs. Every code and payload is
   validated before it is stored or applied. No code is executed. */
(function(root){
 'use strict';
 if(root.RBUCommunityCreations)return;
 const KEY='rb_expansion_community_hub_v1';
 const TYPES=Object.freeze(['uniform','playbook','scenario','ability-pack']);
 const TYPE_LABELS=Object.freeze({uniform:'Uniform',playbook:'Playbook',scenario:'Custom scenario','ability-pack':'Ability pack'});
 const PREFIX='RBEC1';
 const MAX_CODE=90000,MAX_BYTES=48000,MAX_ITEMS=300;
 let panel=null;

 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_hub_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function now(){try{return Date.now();}catch(_){return 0;}}
 function clone(v){return JSON.parse(JSON.stringify(v));}
 function safeText(v,max){if(typeof v!=='string')return '';return v.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,max);}
 function safeId(v){if(typeof v!=='string')return '';const t=v.trim();return /^[A-Za-z0-9][A-Za-z0-9:_-]{0,79}$/.test(t)?t:'';}
 function newId(type){return String(type||'item')+'-'+now().toString(36)+'-'+Math.floor(Math.random()*1e6).toString(36);}
 function unsafeKeys(value,depth){
  if(depth>8)return true;
  if(value==null||typeof value!=='object')return false;
  if(Array.isArray(value)){if(value.length>MAX_ITEMS)return true;return value.some(v=>unsafeKeys(v,depth+1));}
  const keys=Object.keys(value);if(keys.length>120)return true;
  for(const k of keys){if(k==='__proto__'||k==='prototype'||k==='constructor'||k==='__defineGetter__'||k==='__defineSetter__')return true;if(unsafeKeys(value[k],depth+1))return true;}
  return false;
 }
 function uniformData(data){
  const api=root.RBUUniformDesigner;if(!api?.validate)return null;
  if(!data||typeof data!=='object'||Array.isArray(data))return null;
  const copy=clone(data);if(!copy.id)copy.id='shared-uniform';if(!copy.name)copy.name='Shared uniform';
  const v=api.validate(copy);return v?clone(v):null;
 }
 function playbookData(data){
  const api=root.RBUPlaybooks;if(!api?.validatePlaybook)return null;
  const v=api.validatePlaybook(data);return v?clone(v):null;
 }
 function scenarioData(data){
  const api=root.RBUHistoricalMoments;if(!api?.validateScenario)return null;
  if(!data||typeof data!=='object'||Array.isArray(data))return null;
  const copy=clone(data);copy.type=copy.type||'custom';
  const v=api.validateScenario(copy);return v?clone(v):null;
 }
 function abilityPackData(data){
  const reg=root.RBUAbilityRegistry;if(!reg?.validatePack)return null;
  let raw=data;if(typeof raw==='string'){if(raw.length>MAX_BYTES*2)return null;try{raw=JSON.parse(raw);}catch(_){return null;}}
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.v!==1||!Array.isArray(raw.abilities)||raw.abilities.length>MAX_ITEMS)return null;
  if(unsafeKeys(raw,0))return null;
  const checked=reg.validatePack({v:1,abilities:raw.abilities});
  if(!checked||!checked.ok)return null;
  return {v:1,abilities:checked.pack.abilities.map(a=>clone(a))};
 }
 function sanitizeData(type,data){
  if(data==null||typeof data!=='object'||Array.isArray(data)||unsafeKeys(data,0))return null;
  if(type==='uniform')return uniformData(data);
  if(type==='playbook')return playbookData(data);
  if(type==='scenario')return scenarioData(data);
  if(type==='ability-pack')return abilityPackData(data);
  return null;
 }
 function validateRecord(r){
  if(!r||typeof r!=='object'||Array.isArray(r)||unsafeKeys(r,0))return null;
  const type=String(r.type||'');if(!TYPES.includes(type))return null;
  const name=safeText(r.name,80);if(!name)return null;
  const data=sanitizeData(type,r.data);if(!data)return null;
  const id=safeId(r.id)||newId(type),author=safeText(r.author,40)||'Community coach',description=safeText(r.description,240);
  const createdAt=Number.isFinite(Number(r.createdAt))&&Number(r.createdAt)>0?Math.floor(Number(r.createdAt)):now();
  return {id,type,name,author,description,data,createdAt};
 }
 // Validate a legacy data-only record without changing its old storage.
 function validate(c){return validateRecord({id:c?.id,type:c?.type,name:c?.name,author:c?.author,description:c?.description,createdAt:c?.createdAt,data:c?.data||(c?.payload??null)});}
 function load(){
  const s=storage();if(!s)return [];
  try{const raw=JSON.parse(s.getItem(KEY)||'[]');if(!Array.isArray(raw))return [];return raw.map(validateRecord).filter(Boolean);}catch(_){return [];}
 }
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function list(type){const all=load().map(clone);return type?all.filter(x=>x.type===String(type)):all;}
 function get(id){return list().find(x=>x.id===String(id))||null;}
 function uniqueId(type,id){const all=load(),wanted=safeId(id)||newId(type);if(!all.some(x=>x.id===wanted))return wanted;for(let i=1;i<1000;i++){const candidate=wanted+'-shared-'+i;if(!all.some(x=>x.id===candidate))return candidate;}return newId(type);}
 function add(record){const rec=validateRecord(record);if(!rec)return {ok:false,error:'invalid-record'};const all=load();if(all.some(x=>x.id===rec.id))return {ok:false,error:'duplicate-id'};all.push(rec);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,record:clone(rec)};}
 function remove(id){const all=load(),next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const B64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
 function utf8Bytes(str){
  const out=[];
  for(let i=0;i<str.length;i++){
   let c=str.charCodeAt(i);
   if(c>=0xd800&&c<=0xdbff&&i+1<str.length){const c2=str.charCodeAt(i+1);if(c2>=0xdc00&&c2<=0xdfff){c=0x10000+((c-0xd800)<<10)+(c2-0xdc00);i++;}}
   if(c<0x80)out.push(c);
   else if(c<0x800)out.push(0xc0|(c>>6),0x80|(c&63));
   else if(c<0x10000)out.push(0xe0|(c>>12),0x80|((c>>6)&63),0x80|(c&63));
   else out.push(0xf0|(c>>18),0x80|((c>>12)&63),0x80|((c>>6)&63),0x80|(c&63));
  }
  return out;
 }
 function bytesUtf8(bytes){
  let out='';
  for(let i=0;i<bytes.length;){
   const b=bytes[i++];
   if(b>=0xf0&&b<=0xf7){if(i+3>bytes.length)return null;const c=((b&7)<<18)|((bytes[i]&63)<<12)|((bytes[i+1]&63)<<6)|(bytes[i+2]&63);i+=3;if(c>0x10ffff)return null;out+=String.fromCodePoint(c);}
   else if(b>=0xe0){if(i+2>bytes.length)return null;const c=((b&15)<<12)|((bytes[i]&63)<<6)|(bytes[i+1]&63);i+=2;if(c>=0xd800&&c<=0xdfff)return null;out+=String.fromCharCode(c);}
   else if(b>=0xc0){if(i+1>bytes.length)return null;const c=((b&31)<<6)|(bytes[i]&63);i++;out+=String.fromCharCode(c);}
   else if(b<0x80)out+=String.fromCharCode(b);
   else return null;
  }
  return out;
 }
 function b64url(bytes){
  let out='';
  for(let i=0;i<bytes.length;i+=3){
   const a=bytes[i],b=i+1<bytes.length?bytes[i+1]:0,c=i+2<bytes.length?bytes[i+2]:0;
   out+=B64[a>>2]+B64[((a&3)<<4)|(b>>4)];
   if(i+1<bytes.length)out+=B64[((b&15)<<2)|(c>>6)];
   if(i+2<bytes.length)out+=B64[c&63];
  }
  return out;
 }
 function unb64url(text){
  if(typeof text!=='string'||!text||text.length%4===1||!/^[A-Za-z0-9_-]+$/.test(text))return null;
  const out=[];
  for(let i=0;i<text.length;i+=4){
   const a=B64.indexOf(text[i]),b=B64.indexOf(text[i+1]),c=i+2<text.length?B64.indexOf(text[i+2]):-1,d=i+3<text.length?B64.indexOf(text[i+3]):-1;
   if(a<0||b<0)return null;
   out.push((a<<2)|(b>>4));
   if(c>=0)out.push(((b&15)<<4)|(c>>2));
   if(c>=0&&d>=0)out.push(((c&3)<<6)|d);
  }
  return out;
 }
 function checksum(bytes){let h=0x811c9dc5;for(const b of bytes){h^=b;h=Math.imul(h,0x01000193)>>>0;}return ('00000000'+h.toString(16)).slice(-8);}
 function encode(record){
  const rec=validateRecord(record);if(!rec)return {ok:false,error:'invalid-record'};
  const json=JSON.stringify({v:1,id:rec.id,type:rec.type,name:rec.name,author:rec.author,description:rec.description,data:rec.data,createdAt:rec.createdAt});
  const bytes=utf8Bytes(json);if(bytes.length>MAX_BYTES)return {ok:false,error:'too-large'};
  return {ok:true,code:PREFIX+'.'+b64url(bytes)+'.'+checksum(bytes)};
 }
 function decode(code){
  if(typeof code!=='string')return {ok:false,error:'invalid-code'};
  const clean=code.trim();if(!clean||clean.length>MAX_CODE)return {ok:false,error:'invalid-code'};
  const parts=clean.split('.');if(parts.length!==3||parts[0]!==PREFIX)return {ok:false,error:'invalid-code'};
  const bytes=unb64url(parts[1]);if(!bytes||bytes.length>MAX_BYTES)return {ok:false,error:'invalid-code'};
  if(checksum(bytes)!==parts[2].toLowerCase())return {ok:false,error:'checksum-failed'};
  let raw;try{raw=JSON.parse(bytesUtf8(bytes));}catch(_){return {ok:false,error:'invalid-code'};}
  if(!raw||raw.v!==1||unsafeKeys(raw,0))return {ok:false,error:'invalid-payload'};
  const rec=validateRecord({id:raw.id,type:raw.type,name:raw.name,author:raw.author,description:raw.description,data:raw.data,createdAt:raw.createdAt});
  if(!rec)return {ok:false,error:'invalid-payload'};
  return {ok:true,record:rec};
 }
 function create(record){return encode(record);}
 function apply(record){
  const rec=validateRecord(record);if(!rec)return {ok:false,error:'invalid-record'};
  try{
   if(rec.type==='uniform'){
    const api=root.RBUUniformDesigner;if(!api?.add)return {ok:false,error:'zone-unavailable',message:'Uniform Designer is unavailable.'};
    const data=clone(rec.data);let res=api.add(data);
    if(!res?.ok&&res?.error==='duplicate-id'){data.id=data.id+'-shared-'+now().toString(36);data.name=safeText(data.name,80)+' (Shared)';res=api.add(data);}
    return res?.ok?{ok:true,type:rec.type,message:'Uniform saved to Uniform Designer.'}:{ok:false,error:res?.error||'apply-failed',message:'Could not add uniform.'};
   }
   if(rec.type==='playbook'){
    const api=root.RBUPlaybooks;if(!api?.importPlaybook)return {ok:false,error:'zone-unavailable',message:'Playbook engine is unavailable.'};
    const res=api.importPlaybook(clone(rec.data));return res?.ok?{ok:true,type:rec.type,message:'Playbook applied and saved.'}:{ok:false,error:res?.error||'apply-failed',message:'Could not apply playbook.'};
   }
   if(rec.type==='scenario'){
    const api=root.RBUHistoricalMoments;if(!api?.importScenario)return {ok:false,error:'zone-unavailable',message:'Historic Moments is unavailable.'};
    const res=api.importScenario(JSON.stringify(clone(rec.data)));return res?.ok?{ok:true,type:rec.type,message:'Scenario imported to Historic Moments.'}:{ok:false,error:res?.error||'apply-failed',message:String(res?.error||'Could not import scenario.')};
   }
   if(rec.type==='ability-pack'){
    const api=root.RBUPlayerAbilities;if(!api?.importPack)return {ok:false,error:'zone-unavailable',message:'Ability editor is unavailable.'};
    const res=api.importPack(JSON.stringify(clone(rec.data)));return res?.ok?{ok:true,type:rec.type,message:'Ability pack imported. It replaces your current ability assignments.'}:{ok:false,error:res?.error||'apply-failed',message:'Could not import ability pack.'};
   }
  }catch(e){return {ok:false,error:'apply-failed',message:'Could not apply this item.'};}
  return {ok:false,error:'unsupported-type',message:'This item type cannot be applied.'};
 }
 function importCode(code,options){
  const dec=decode(code);if(!dec.ok)return {ok:false,error:dec.error};
  const opts=options||{},record=clone(dec.record);record.id=uniqueId(record.type,record.id);
  const added=add(record);if(!added.ok)return {ok:false,error:added.error||'library-failed'};
  const applied=opts.apply?apply(record):null;
  return {ok:true,record:clone(record),saved:true,applied:applied?!!applied.ok:false,applyResult:applied};
 }
 function sourceOptions(type){
  try{
   if(type==='uniform')return (root.RBUUniformDesigner?.list?.()||[]).map(u=>({key:u.id,label:u.name+(u.teamName?' · '+u.teamName:''),name:u.name,data:clone(u)}));
   if(type==='playbook'){const api=root.RBUPlaybooks;if(!api?.exportPlaybook)return [];const data=api.exportPlaybook();return [{key:'current',label:data.name||'Current playbook',name:data.name||'Current playbook',data}];}
   if(type==='scenario'){const api=root.RBUHistoricalMoments;if(!api?.listCustom)return [];return api.listCustom().map(s=>({key:s.id,label:s.title||s.id,name:s.title||s.id,data:clone(s)}));}
   if(type==='ability-pack'){const api=root.RBUPlayerAbilities;if(!api?.exportPack)return [];const data=api.exportPack();return [{key:'current',label:'Current ability assignments ('+data.abilities.length+')',name:'Ability pack',data}];}
  }catch(_){}
  return [];
 }
 function copyText(text,done){
  try{const clip=root.navigator?.clipboard;if(clip?.writeText){const p=clip.writeText(text);if(p&&typeof p.then==='function'){p.then(()=>done?.(true),()=>done?.(false));return true;}done?.(true);return true;}}catch(_){}
  done?.(false);return false;
 }
 const CSS='#rbe-community-hub{position:fixed;inset:0;margin:auto;width:min(900px,97vw);max-height:95vh;padding:0;border:3px solid #f1cb78;background:linear-gradient(145deg,#111c32,#0b1222);color:#f4f8ff;font:12px monospace;z-index:86;overflow:hidden;box-shadow:0 0 0 2px #060b16,7px 7px 0 rgba(0,0,0,.45)}#rbe-community-hub *{box-sizing:border-box}#rbe-community-hub .ch-shell{display:flex;flex-direction:column;max-height:95vh}#rbe-community-hub .ch-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:11px 13px;background:#0d1a30;border-bottom:2px solid #687c9b}#rbe-community-hub .ch-kicker{font-size:9px;color:#b8d8ff;letter-spacing:1px}#rbe-community-hub h1{margin:2px 0 0;font-size:16px;color:#f1cb78;letter-spacing:1px}#rbe-community-hub .ch-body{padding:11px 13px 16px;overflow:auto;flex:1 1 auto;min-height:0}#rbe-community-hub .ch-card{border:2px solid #8aa0c2;background:#12213a;padding:11px;margin:8px 0}#rbe-community-hub h2{margin:0 0 6px;font-size:12px;color:#ffdc8a;letter-spacing:.5px}#rbe-community-hub p{margin:5px 0;color:#c7d8ee;font-size:10px;line-height:1.5}#rbe-community-hub .ch-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px}#rbe-community-hub label{display:grid;gap:4px;font-size:10px;color:#dce5f3}#rbe-community-hub input,#rbe-community-hub select,#rbe-community-hub textarea{background:#0f1a2e;color:#fff;border:1px solid #8aa0c2;font:11px monospace;padding:6px;min-height:34px;width:100%}#rbe-community-hub textarea{min-height:84px;resize:vertical;word-break:break-all}#rbe-community-hub .ch-btn{border:2px solid #fff;border-radius:0;background:#1f2a44;color:#fff;padding:7px 10px;font:10px monospace;cursor:pointer;min-height:34px;margin:6px 5px 0 0}#rbe-community-hub .ch-btn.primary{background:#f0cc82;color:#142033}#rbe-community-hub .ch-status{border:2px solid #687c9b;background:#102842;padding:7px 9px;margin:8px 0;font-size:10px;color:#d1fae5;min-height:32px}#rbe-community-hub .ch-row{border:1px solid #4f6c96;background:#0f1c33;padding:8px;margin:6px 0}#rbe-community-hub .ch-name{color:#f1cb78;font-size:12px}#rbe-community-hub .ch-meta{color:#b8d8ff;font-size:9px;margin:2px 0}@media(max-width:480px){#rbe-community-hub h1{font-size:13px}#rbe-community-hub .ch-body{padding:9px}}';
 function close(){if(!panel)return false;const old=panel;panel=null;try{if(old.open)old.close();}catch(_){}try{old.remove();}catch(_){}return true;}
 function show(){
  const doc=root.document;if(!doc?.body||typeof doc.createElement!=='function')return false;
  close();
  if(!doc.getElementById('rbe-community-hub-css')){const st=doc.createElement('style');st.id='rbe-community-hub-css';st.textContent=CSS;doc.head.appendChild(st);}
  const el=(tag,cls,text,parent,attrs)=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=String(text);if(attrs)for(const k of Object.keys(attrs)){if(k==='onClick')e.addEventListener('click',attrs[k]);else if(k==='value')e.value=attrs[k];else e.setAttribute(k,attrs[k]);}if(parent)parent.appendChild(e);return e;};
  const dlg=panel=el('dialog',null,null,doc.body);dlg.id='rbe-community-hub';dlg.setAttribute('aria-label','Community Hub');dlg.addEventListener('cancel',e=>{e.preventDefault();close();});try{dlg.showModal?.();}catch(_){}
  const shell=el('div','ch-shell',null,dlg),head=el('div','ch-head',null,shell),title=el('div',null,null,head);
  el('div','ch-kicker','FOOTBALL EXPANSION / SHARE CODES',title);el('h1',null,'COMMUNITY HUB',title);el('button','ch-btn','CLOSE',head,{onClick:close});
  const body=el('div','ch-body',null,shell);
  el('p',null,'Share uniforms, playbooks, custom scenarios and ability packs with offline codes. Codes hold validated JSON only. Nothing is sent to a server and imported code is never executed.',body);
  const status=el('div','ch-status','Ready. Create a code to share your work, or paste a code from a friend.',body);status.setAttribute('role','status');
  const say=(text)=>{status.textContent=String(text);};
  // Create a share code from real saved content.
  const createCard=el('div','ch-card',null,body);el('h2',null,'CREATE SHARE CODE',createCard);
  const cgrid=el('div','ch-grid',null,createCard);
  const typeLabel=el('label',null,'Content type ',cgrid),typeSel=el('select',null,null,typeLabel,{'aria-label':'Content type'});for(const t of TYPES)el('option',null,TYPE_LABELS[t],typeSel,{value:t});typeSel.value=TYPES[0];
  const srcLabel=el('label',null,'Saved item ',cgrid),srcSel=el('select',null,null,srcLabel,{'aria-label':'Saved item'});
  const nameLabel=el('label',null,'Share title ',cgrid),nameInput=el('input',null,null,nameLabel,{type:'text',maxlength:'80','aria-label':'Share title',placeholder:'Optional title'});nameInput.value='';
  const authorLabel=el('label',null,'Author name ',cgrid),authorInput=el('input',null,null,authorLabel,{type:'text',maxlength:'40','aria-label':'Author name',placeholder:'Your coach name'});authorInput.value='';
  const descLabel=el('label',null,'Short note ',cgrid),descInput=el('input',null,null,descLabel,{type:'text',maxlength:'240','aria-label':'Short note',placeholder:'Optional description'});descInput.value='';
  const codeOut=el('textarea',null,null,createCard,{'aria-label':'Share code output',readonly:'readonly',placeholder:'Your share code appears here.'});
  function fillSources(){srcSel.replaceChildren?.();const opts=sourceOptions(typeSel.value);if(!opts.length){el('option',null,'No saved '+TYPE_LABELS[typeSel.value].toLowerCase()+' yet',srcSel,{value:''});return;}for(const o of opts)el('option',null,o.label,srcSel,{value:o.key});}
  typeSel.addEventListener('change',fillSources);fillSources();
  el('button','ch-btn primary','CREATE SHARE CODE',createCard,{onClick:()=>{
   try{
    const type=typeSel.value,opts=sourceOptions(type),picked=opts.find(o=>o.key===srcSel.value)||opts[0];
    if(!picked){say('Save a '+TYPE_LABELS[type].toLowerCase()+' first, then create its share code.');return;}
    const record={type,name:nameInput.value||picked.name,author:authorInput.value,description:descInput.value,data:picked.data};
    const r=encode(record);codeOut.value=r.ok?r.code:'';say(r.ok?'Share code ready. Copy it and send it to another coach.':(r.error==='too-large'?'This item is too large for a share code.':'This item could not be encoded. Check the saved data.'));if(r.ok){copyText(r.code,ok=>say(ok?'Share code ready and copied.':'Share code ready. Select the code and copy it with your device keyboard.'));}
   }catch(_){say('Could not create a share code.');}
  }});
  el('button','ch-btn','COPY CODE',createCard,{onClick:()=>{const text=codeOut.value||'';if(!text){say('Create a share code first.');return;}copyText(text,ok=>{if(ok)say('Share code copied.');else{try{codeOut.select?.();}catch(_){}say('Copy was blocked. The code is selected. Copy it with your device keyboard.');}});}});
  // Import a share code.
  const importCard=el('div','ch-card',null,body);el('h2',null,'IMPORT A SHARE CODE',importCard);
  const codeIn=el('textarea',null,null,importCard,{'aria-label':'Paste share code',placeholder:'Paste a RBEC1 share code here.'});codeIn.value='';
  el('button','ch-btn primary','IMPORT & APPLY',importCard,{onClick:()=>{
   const r=importCode(codeIn.value,{apply:true});if(!r.ok){say('Import failed: '+(r.error==='checksum-failed'?'the code is damaged or incomplete.':'this is not a valid share code.'));return;}
   const applied=r.applyResult;say('Imported '+TYPE_LABELS[r.record.type].toLowerCase()+' "'+r.record.name+'" to your library. '+(applied?.message||(applied?.ok?'Applied to the game.':'It was saved only.')));codeIn.value='';renderLibrary();
  }});
  el('button','ch-btn','IMPORT TO LIBRARY',importCard,{onClick:()=>{
   const r=importCode(codeIn.value,{apply:false});if(!r.ok){say('Import failed: '+(r.error==='checksum-failed'?'the code is damaged or incomplete.':'this is not a valid share code.'));return;}
   say('Saved "'+r.record.name+'" to your local library. Use APPLY in the library when you want it in the game.');codeIn.value='';renderLibrary();
  }});
  // Local library.
  const libCard=el('div','ch-card',null,body);el('h2',null,'MY COMMUNITY LIBRARY',libCard);const libList=el('div',null,null,libCard);
  function renderLibrary(){
   libList.replaceChildren?.();const items=list();
   if(!items.length){el('p',null,'No saved community items yet. Imported codes appear here.',libList);return;}
   for(const item of items){
    const row=el('div','ch-row',null,libList);
    el('div','ch-name',item.name,row);
    el('div','ch-meta',TYPE_LABELS[item.type]+' · by '+item.author+(item.description?' · '+item.description:''),row);
    el('button','ch-btn primary','APPLY',row,{onClick:()=>{const r=apply(item);say(r.message||(r.ok?'Applied to the game.':'Could not apply this item.'));}});
    el('button','ch-btn','COPY CODE',row,{onClick:()=>{const r=encode(item);if(r.ok)copyText(r.code,ok=>say(ok?'Share code copied.':'Copy was blocked. Open the item and use COPY CODE in CREATE to select the code.'));else say('Could not encode this item.');}});
    el('button','ch-btn','REMOVE',row,{onClick:()=>{const r=remove(item.id);say(r.ok?'Removed from your library.':'Could not remove this item.');renderLibrary();}});
   }
  }
  renderLibrary();
  el('p',null,'Codes work offline. A damaged, unsafe or oversized code is rejected before it can change saved data.',body);
  return true;
 }
 function toggle(){if(panel)close();else show();}
 function refresh(){if(panel){const old=panel;panel=null;try{old.remove();}catch(_){}show();}}
 root.RBUCommunityCreations={types:()=>TYPES.slice(),typeLabels:()=>({...TYPE_LABELS}),validate,encode,decode,create,apply,importCode,sourceOptions,add,remove,list,get,clear,show,toggle,close,refresh};
 root.RBUCommunityHub=root.RBUCommunityCreations;
})(window);
