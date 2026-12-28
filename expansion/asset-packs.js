/* Authorized browser asset packs. Packs are validated, stored locally and
 * never copied from or extracted from proprietary game archives.
 */
(function(root){
 'use strict';
 if(root.RBUAssetPacks)return;
 const KEY='rbu-asset-packs-v1';
 const categories=['audio','stadium','uniform','playbook','appearance','dynasty','broadcast','commentary'];
 const kinds=['audio','image','data','texture','uniform','helmet','field','stadium','playbook','formation','face','storyline','roster','broadcast'];
 const safeId=/^[a-z0-9][a-z0-9_-]{1,63}$/;
 const safePath=/^assets\/packs\/[a-z0-9][a-z0-9_/-]*\.(wav|ogg|mp3|png|webp|svg|json)$/i;
 let active={};
 try{const saved=JSON.parse(root.localStorage.getItem(KEY));if(saved&&typeof saved==='object')active=saved.active&&typeof saved.active==='object'?saved.active:{};}catch(_){}
 function validate(pack){
  if(!pack||typeof pack!=='object'||pack.version!==1)throw new Error('Unsupported asset pack version');
  if(typeof pack.id!=='string'||!safeId.test(pack.id))throw new Error('Invalid asset pack id');
  if(typeof pack.name!=='string'||!pack.name.trim())throw new Error('Invalid asset pack name');
  if(!categories.includes(pack.category))throw new Error('Unsupported asset pack category');
  if(!pack.license||pack.license.authorized!==true||typeof pack.license.name!=='string'||!pack.license.name.trim())throw new Error('Asset authorization declaration required');
  if(!Array.isArray(pack.assets)||!pack.assets.length)throw new Error('Asset pack contains no assets');
  const seen=new Set();
  for(const asset of pack.assets){
   if(!asset||typeof asset!=='object'||!kinds.includes(asset.kind))throw new Error('Invalid asset entry');
   if(typeof asset.path!=='string'||!safePath.test(asset.path))throw new Error('Unsafe asset path');
   if(seen.has(asset.path))throw new Error('Duplicate asset path');
   seen.add(asset.path);
  }
  return {version:1,id:pack.id,name:pack.name.trim().slice(0,80),category:pack.category,license:{authorized:true,name:pack.license.name.trim().slice(0,80),url:typeof pack.license.url==='string'?pack.license.url.slice(0,300):''},assets:pack.assets.map(a=>({kind:a.kind,path:a.path,name:typeof a.name==='string'?a.name.slice(0,80):a.path}))};
 }
 function read(){
  let saved={packs:[]};
  try{const v=JSON.parse(root.localStorage.getItem(KEY));if(v&&typeof v==='object')saved={packs:Array.isArray(v.packs)?v.packs:[],active:v.active&&typeof v.active==='object'?v.active:{}};}catch(_){}
  return saved;
 }
 function write(saved){
  root.localStorage.setItem(KEY,JSON.stringify(saved));active=saved.active||{};
 }
 function importJson(text){
  const pack=validate(typeof text==='string'?JSON.parse(text):text);
  const saved=read();
  const packs=saved.packs.filter(p=>p.id!==pack.id);
  packs.push(pack);write({packs,active:saved.active||{}});
  return pack;
 }
 function activate(id){
  const saved=read(),pack=saved.packs.find(p=>p.id===id);
  if(!pack)return false;
  const next={...(saved.active||{})};next[pack.category]=pack.id;
  write({packs:saved.packs,active:next});
  root.dispatchEvent?.(new root.CustomEvent('rbu:asset-pack-active',{detail:{id:pack.id,category:pack.category}}));
  return true;
 }
 function remove(id){
  const saved=read(),pack=saved.packs.find(p=>p.id===id);
  if(!pack)return false;
  const packs=saved.packs.filter(p=>p.id!==id),next={...(saved.active||{})};
  if(next[pack.category]===id)delete next[pack.category];
  write({packs,active:next});return true;
 }
 function activePack(category){const id=active[category];return read().packs.find(p=>p.id===id&&p.category===category)||null;}
 function openPicker(){
  if(!root.document)return false;
  const input=root.document.createElement('input');input.type='file';input.accept='.json,application/json';
  input.setAttribute('aria-label','Import authorized asset pack');
  input.addEventListener('change',()=>{
   const file=input.files?.[0];if(!file)return;
   const reader=new root.FileReader();
   reader.onload=()=>{try{const pack=importJson(String(reader.result));activate(pack.id);root.RBUBroadcastSettings?.notify?.('ASSET PACK IMPORTED: '+pack.name);}catch(error){root.RBUBroadcastSettings?.notify?.(error.message||'ASSET PACK REJECTED');}};
   reader.readAsText(file);
  });
  input.click();return true;
 }
 root.RBUAssetPacks={validate,importJson,activate,remove,openPicker,list:()=>read().packs.map(p=>({...p,assets:p.assets.map(a=>({...a}))})),active:activePack};
})(window);
