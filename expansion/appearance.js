/* Persistent player appearance registry.
 * Native pixel-art face slots are assigned from stable player IDs, not names or
 * team slots. Default faces are generic fallbacks, not verified likenesses.
 * User overrides live in a separate storage key so roster updates keep them. */
(function(root){
 'use strict';
 const KEY='rb_expansion_appearance_v1';
 // College portraits: 12 rows of 8 faces. Rows 5 and 6 of group 0 draw the
 // same native sprite, so face_y 6 is omitted here.
 const rows=[[0,0],[0,1],[0,2],[0,3],[0,4],[0,5],[0,7],[0,8],[1,0],[2,0],[2,1],[2,2]];
 const collegeSlots=rows.length*8;
 const skinSpan=[[0,64],[64,8],[72,24]];
 const QUALITIES=['verified','approximate','fallback'];
 function hash(s){
  let h=2166136261>>>0;
  for(const ch of String(s)){h^=ch.codePointAt(0);h=Math.imul(h,16777619)>>>0;}
  return h>>>0;
 }
 function collegeSlot(slot){
  slot=((Number(slot)%collegeSlots)+collegeSlots)%collegeSlots;
  const [skin,face_y]=rows[Math.floor(slot/8)];
  return {slot,skin,face_x:slot%8,face_y,face_set:1};
 }
 // Native NFL portrait index: 0-63 skin 0, 64-71 skin 1, 72-95 skin 2.
 function nflPortrait(slot){
  slot=((Number(slot)%96)+96)%96;
  const skin=slot<64?0:slot<72?1:2,cell=slot-skinSpan[skin][0],row=Math.floor(cell/8);
  return {slot,portrait:slot,skin,face_x:cell%8,face_y:row>=6?row+1:row,face_set:0};
 }
 function storage(){
  try{const s=root.localStorage;if(s){const k='__rbe_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}
  return null;
 }
 const memory={};
 function load(){
  const s=storage();if(!s)return memory;
  try{const v=JSON.parse(s.getItem(KEY)||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}catch(_){return {};}
 }
 function save(data){
  const s=storage();
  if(s){try{s.setItem(KEY,JSON.stringify(data));return true;}catch(_){}}
  for(const k of Object.keys(memory))delete memory[k];
  Object.assign(memory,data);return false;
 }
 function validPosition(kind,o){
  const out={};
  if(kind==='nfl'){
   if(Number.isInteger(o.portrait)&&o.portrait>=0&&o.portrait<96)out.portrait=o.portrait;
   return out;
  }
  if([0,1,2].includes(o.skin))out.skin=o.skin;
  if(Number.isInteger(o.face_x)&&o.face_x>=0&&o.face_x<8)out.face_x=o.face_x;
  if(Number.isInteger(o.face_y)&&o.face_y>=0&&o.face_y<=8)out.face_y=o.face_y;
  if(o.face_set===1)out.face_set=1;
  return out;
 }
 // Explicit, photo-referenced approximations for retired quarterbacks.
 // Scope by position and NFL career seasons; never derive skin from a name.
 // Reference: https://www.giants.com/photos/photos-qb-eli-manning
 // Reference: https://www.giants.com/photos/photos-eli-peyton-manning
 // A native generic face is not a verified facial likeness.
 function historicalSkin(name,pos,year){
  const key=String(name||'').trim().toLowerCase();
  if(pos!=='QB'||!Number.isInteger(year))return undefined;
  if(/^stetson bennett(?: iv)?$/.test(key)&&year>=2017&&year<=2026)return 2;
  if(key==='eli manning'&&year>=2004&&year<=2019)return 2;
  if(key==='peyton manning'&&year>=1998&&year<=2015)return 2;
  if(key==='tom brady'&&year>=2000&&year<=2022)return 2;
  return undefined;
 }
 function matches(id,kind,preferredSkin){
  const slot=hash(id)%96;
  if(kind==='nfl'){const span=skinSpan[preferredSkin];const a=nflPortrait(span?span[0]+hash(id)%span[1]:slot);return {...a,quality:span?'approximate':'fallback'};}
  let base;
  if(preferredSkin===0||preferredSkin===1||preferredSkin===2){const [lo,n]=skinSpan[preferredSkin];base=lo+hash(id)%n;}
  else base=slot;
  const a=collegeSlot(base);return {skin:a.skin,face_x:a.face_x,face_y:a.face_y,face_set:1,quality:'fallback'};
 }
 function override(id){
  const o=load()[String(id)];
  return o&&typeof o==='object'?o:null;
 }
 function appearanceFor(id,options){
  const kind=options?.kind==='nfl'?'nfl':'college';
  const a=matches(String(id),kind,options?.preferredSkin);
  const o=override(id);
  if(!o)return a;
  const valid=validPosition(kind,o);
  const out={...a,...valid};
  if(kind==='nfl'&&valid.portrait!=null){const p=nflPortrait(valid.portrait);out.skin=p.skin;out.face_x=p.face_x;out.face_y=p.face_y;}
  out.quality=QUALITIES.includes(o.quality)&&o.quality!=='fallback'?o.quality:'approximate';
  out.overridden=true;
  return out;
 }
 function setOverride(id,patch){
  const kind=patch?.kind==='nfl'?'nfl':'college';
  const data=load(),key=String(id),current=data[key]&&typeof data[key]==='object'?{...data[key]}:{};
  const clean=validPosition(kind,patch||{});
  const attempted=['portrait','skin','face_x','face_y','face_set'].some(k=>k in (patch||{}));
  if(attempted&&!Object.keys(clean).length&&!QUALITIES.includes(patch?.quality))return false;
  if(!Object.keys(clean).length&&!QUALITIES.includes(patch?.quality))return false;
  Object.assign(current,clean);
  if(QUALITIES.includes(patch?.quality))current.quality=patch.quality;
  else if(!current.quality)current.quality='approximate';
  // Keep an explicit kind so a reset or later edit validates the same layout.
  current.kind=kind;
  data[key]=current;save(data);return true;
 }
 function resetOverride(id){
  const data=load(),key=String(id);
  if(!(key in data))return false;
  delete data[key];save(data);return true;
 }
 function allOverrides(){return load();}
 function visibleKey(kind,a){
  if(kind==='nfl')return 'p:'+(((Number(a.portrait||0)%96)+96)%96);
  const skin=[0,1,2].includes(a.skin)?a.skin:0;
  const fy=Number.isInteger(a.face_y)?a.face_y:0;
  const fx=Number.isInteger(a.face_x)&&a.face_x>=0&&a.face_x<8?a.face_x:0;
  // Both native renderers alias rows 5 and 6 of skin group 0 to one sprite.
  return 's:'+skin+':'+(skin===0&&fy===6?5:fy)+':'+fx;
 }
 function allocate(items,options){
  const kind=options?.kind==='nfl'?'nfl':'college';
  const used=new Set((options?.used||[]).map(String));
  const result=new Map();
  const pending=[];
  for(const item of items||[]){
   const id=String(item.id);
   if(!id||result.has(id))continue;
   const o=override(id);
   if(o){
    const a=appearanceFor(id,{kind,preferredSkin:item.preferredSkin});
    result.set(id,a);
    used.add(visibleKey(kind,a));
   }else pending.push({id,preferredSkin:item.preferredSkin});
  }
  pending.sort((a,b)=>Number([0,1,2].includes(b.preferredSkin))-Number([0,1,2].includes(a.preferredSkin))||(a.id<b.id?-1:a.id>b.id?1:0));
  for(const item of pending){
   const preferred=[0,1,2].includes(item.preferredSkin)?item.preferredSkin:null;
   let chosen=null;
   for(let n=0;n<96&&!chosen;n++){
    let base;
    if(preferred!=null)base=skinSpan[preferred][0]+(hash(item.id)+n*37)%skinSpan[preferred][1];
    else base=(hash(item.id)+n*37)%96;
    const a=kind==='nfl'?nflPortrait(base):collegeSlot(base);
    const key=visibleKey(kind,a);
    if(used.has(key))continue;
    used.add(key);
    const out=kind==='nfl'?{...a,quality:preferred!=null?'approximate':'fallback'}:{skin:a.skin,face_x:a.face_x,face_y:a.face_y,face_set:1,quality:'fallback'};
    chosen=out;
   }
   if(!chosen)throw Error('No free portrait slot for '+item.id);
   result.set(item.id,chosen);
  }
  return result;
 }
 function audit(rosters){
  const quality={verified:0,approximate:0,fallback:0},duplicates=[];
  let players=0;
  for(const roster of rosters||[]){
   const seen=new Map();
   for(const p of roster.players||[]){
    const a=p.appearance||p;
    const kind=a.portrait!=null?'nfl':'college';
    const q=QUALITIES.includes(a.quality)?a.quality:'fallback';
    quality[q]++;players++;
    const key=visibleKey(kind,a);
    if(!seen.has(key))seen.set(key,[]);
    seen.get(key).push(p.name||p.id||'unknown');
   }
   for(const [key,names] of seen)if(names.length>1)duplicates.push({team:roster.team||'',year:roster.year??'',key,players:names});
  }
  return {rosters:(rosters||[]).length,players,quality,duplicates,ok:duplicates.length===0};
 }
 const api={rows:Object.freeze(rows.map(r=>r.slice())),hash,historicalSkin,slots:96,quality:QUALITIES.slice(),appearanceFor,allocate,override,setOverride,resetOverride,allOverrides,visibleKey,audit};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root)root.RBUAppearance=api;
})(typeof window!=='undefined'?window:null);
