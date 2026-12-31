/* Save management foundation. Stores named save slots locally, validates
   imported save data and can export or restore a scoped local backup code. */
(function(root){
 'use strict';
 if(root.RBUSaveManagement)return;
 const KEY='rb_expansion_saves_v1';
 const BACKUP_FORMAT='rbe-save-backup-v1';
 const KEY_PREFIXES=Object.freeze(['rb_','rb-','rbe-','rbe_','rbu-','rbu_','rbc27-','rbc27_','RBC27_','RBE','RetroBowlExpansion.','rbDynastyIntel','savedata']);
 function gameKey(key){return typeof key==='string'&&KEY_PREFIXES.some(prefix=>key.startsWith(prefix));}
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_save_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function validateSlot(slot){
  if(!slot||typeof slot!=='object'||Array.isArray(slot))return null;
  const id=String(slot.id||'').trim();
  const name=String(slot.name||'').trim();
  if(!id||!name)return null;
  const out={id,name,createdAt:Number(slot.createdAt)||Date.now(),data:slot.data&&typeof slot.data==='object'?clone(slot.data):{}};
  if(slot.updatedAt!=null)out.updatedAt=Number(slot.updatedAt);
  return out;
 }
 function validateImport(text){
  try{const v=JSON.parse(text);if(!v||typeof v!=='object'||Array.isArray(v))return null;return v;}catch(_){return null;}
 }
 function list(){return load().map(clone);}
 function create(slot){const v=validateSlot(slot);if(!v)return {ok:false,error:'invalid-slot'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,slot:clone(v)};}
 function rename(id,name){const all=load();const i=all.findIndex(x=>x.id===String(id));if(i<0)return {ok:false,error:'not-found'};const v=validateSlot({...all[i],name});if(!v)return {ok:false,error:'invalid-name'};all[i]=v;if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,slot:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function exportSlot(id){const slot=load().find(x=>x.id===String(id));if(!slot)return {ok:false,error:'not-found'};return {ok:true,text:JSON.stringify(slot)};}
 function importSlot(text){const data=validateImport(text);if(!data)return {ok:false,error:'invalid-json'};const slot=validateSlot(data);if(!slot)return {ok:false,error:'invalid-slot'};const all=load();const i=all.findIndex(x=>x.id===slot.id);if(i>=0)all[i]=slot;else all.push(slot);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,slot:clone(slot)};}
 function clear(){save([]);return {ok:true};}
 function encodeBackup(text){if(typeof root.btoa==='function')return root.btoa(unescape(encodeURIComponent(text)));return text;}
 function decodeBackup(code){
  const raw=String(code||'').trim();if(!raw)return null;
  let text=raw;
  if(typeof root.atob==='function'){
   try{text=decodeURIComponent(escape(root.atob(raw)));}catch(_){text=raw;}
  }
  try{return JSON.parse(text);}catch(_){return null;}
 }
 function exportAll(){
  const s=storage();if(!s)return {ok:false,error:'storage-unavailable'};
  const dump={};
  try{
   const len=Number(s.length);
   if(Number.isFinite(len)&&len>=0&&typeof s.key==='function'){
    for(let i=0;i<len;i++){const k=s.key(i);if(gameKey(k)){const v=s.getItem(k);if(typeof v==='string')dump[k]=v;}}
   }else if(typeof s.getItem==='function'){
    for(const k of Object.keys(s)){if(gameKey(k)){const v=s.getItem(k);if(typeof v==='string')dump[k]=v;}}
   }
   const count=Object.keys(dump).length;
   if(!count)return {ok:false,error:'empty-backup'};
   const payload={format:BACKUP_FORMAT,version:1,createdAt:new Date().toISOString(),keys:dump};
   return {ok:true,text:encodeBackup(JSON.stringify(payload)),count};
  }catch(_){return {ok:false,error:'encode-failed'};}
 }
 function backupKeys(data){
  if(!data||typeof data!=='object'||Array.isArray(data))return null;
  let dump=data;
  if(Object.hasOwn(data,'format')){
   if(data.format!==BACKUP_FORMAT||data.version!==1||!data.keys||typeof data.keys!=='object'||Array.isArray(data.keys))return null;
   dump=data.keys;
  }
  const entries=Object.entries(dump);
  if(!entries.length)return null;
  for(const [k,v] of entries)if(!gameKey(k)||typeof v!=='string')return null;
  return dump;
 }
 function importAll(code){
  const s=storage();if(!s)return {ok:false,error:'storage-unavailable'};
  const dump=backupKeys(decodeBackup(code));
  if(!dump)return {ok:false,error:'invalid-backup'};
  const entries=Object.entries(dump);
  try{for(const [k,v] of entries)s.setItem(k,v);return {ok:true,count:entries.length};}
  catch(_){return {ok:false,error:'storage-unavailable'};}
 }
 root.RBUSaveManagement={validateSlot,validateImport,create,rename,remove,list,export:exportSlot,import:importSlot,clear,exportAll,importAll};
})(window);
