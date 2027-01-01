/* Stadium Builder for active Coach Mode dynasties (college + NFL).
   Saves per team in RBC27.saveFields. Charges the real native wallet only for
   the increase over the amount already paid. Paints the live field tile and
   feeds dome roofs into RBC27StadiumRoofs. */
(function(root){
 'use strict';
 if(!root||root.RBC27StadiumBuilder)return;
 const VERSION=1, KEY='rb_stadium_builder_v1', SAVE_ID='stadiumBuilder';
 const LEGACY_LIST='rb_expansion_stadium_creator_v1', LEGACY_CONFIG='rbc27-stadium';
 const MAX_TEAMS=64, TILE_W=1300, TILE_H=237, FIELD_Y=33, FIELD_H=169;
 const TIERS=[
  {id:'local',label:'LOCAL FIELD',cost:0,desc:'Plain end zones and simple grass.'},
  {id:'varsity',label:'VARSITY',cost:6,desc:'Clean trim and painted end zones.'},
  {id:'college',label:'COLLEGE',cost:14,desc:'Crisp stripes, corners and stronger trim.'},
  {id:'pro',label:'PRO',cost:24,desc:'Pro double trim and bright end-zone finish.'},
  {id:'elite',label:'ELITE',cost:36,desc:'Gold trim and an elite stadium finish.'}
 ];
 const TURFS=[
  {id:'grass',label:'NATURAL GRASS',cost:0},
  {id:'artificial-turf',label:'ARTIFICIAL TURF',cost:4}
 ];
 const CROWDS=[
  {id:'small',label:'SMALL CROWD',cost:0},
  {id:'packed',label:'PACKED',cost:3},
  {id:'sold-out',label:'SOLD OUT',cost:6}
 ];
 const ROOFS=[
  {id:'open-air',label:'OPEN AIR',cost:0},
  {id:'dome',label:'DOME',cost:10}
 ];
 const ENDZONE_COLORS=[
  {id:'team',label:'TEAM COLOR',hex:''},
  {id:'red',label:'RED',hex:'#8c1d18'},
  {id:'orange',label:'ORANGE',hex:'#d35400'},
  {id:'gold',label:'GOLD',hex:'#c99700'},
  {id:'green',label:'GREEN',hex:'#1e6b30'},
  {id:'teal',label:'TEAL',hex:'#0f766e'},
  {id:'blue',label:'BLUE',hex:'#154aa8'},
  {id:'navy',label:'NAVY',hex:'#0b1f4d'},
  {id:'purple',label:'PURPLE',hex:'#4b1d7a'},
  {id:'pink',label:'PINK',hex:'#b0246b'},
  {id:'black',label:'BLACK',hex:'#111111'},
  {id:'gray',label:'GRAY',hex:'#6b7078'}
 ];
 const TIER={},TURF={},CROWD={},ROOF={},COLOR={};
 TIERS.forEach(x=>TIER[x.id]=x);TURFS.forEach(x=>TURF[x.id]=x);CROWDS.forEach(x=>CROWD[x.id]=x);ROOFS.forEach(x=>ROOF[x.id]=x);ENDZONE_COLORS.forEach(x=>COLOR[x.id]=x);
 let store={v:VERSION,teams:{}},loaded=false,fieldConnected=false,writing=false;
 const tileCache=new Map();
 const doc=root.document;
 let dialog=null,refs=null,draft=null,previewTimer=null,statusText='';

 function cleanText(value,max){
  return String(value==null?'':value).replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,max==null?32:max);
 }
 function pick(table,value,fallback){
  const key=String(value==null?'':value).trim().toLowerCase();
  return table[key]?key:fallback;
 }
 function paletteHex(id){
  const entry=COLOR[pick(COLOR,id,'team')]||COLOR.team;
  return entry.hex||'';
 }
 function normalize(raw,opts){
  const o=opts||{};
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
  const name=cleanText(raw.name,32).toUpperCase();
  if(!name&&!o.defaultName)return null;
  const endzoneText=cleanText(raw.endzoneText,12).toUpperCase();
  const endzoneText2=cleanText(raw.endzoneText2,12).toUpperCase();
  const out={
   v:VERSION,
   name:name||'MY STADIUM',
   tier:pick(TIER,raw.tier||raw.quality||raw.level,'local'),
   turf:pick(TURF,raw.turf||raw.surface,'grass'),
   crowd:pick(CROWD,raw.crowd,'small'),
   roof:pick(ROOF,raw.roof||raw.config,'open-air'),
   endzoneText,
   endzoneText2,
   endzoneColor:pick(COLOR,raw.endzoneColor||raw.color,'team')
  };
  if(Number.isFinite(Number(raw.paid)))out.paid=Math.max(0,Math.round(Number(raw.paid)));
  if(Number.isFinite(Number(raw.updatedAt)))out.updatedAt=Math.max(0,Math.round(Number(raw.updatedAt)));
  return out;
 }
 function validate(raw){return normalize(raw);}
 function costOf(key,id,fallback){
  const table=key==='tier'?TIER:key==='turf'?TURF:key==='crowd'?CROWD:ROOF;
  const entry=table[id]||table[fallback];
  return entry?entry.cost:0;
 }
 function priceOf(raw){
  const cfg=normalize(raw,{defaultName:true});
  if(!cfg)return 0;
  return costOf('tier',cfg.tier,'local')+costOf('turf',cfg.turf,'grass')+costOf('crowd',cfg.crowd,'small')+costOf('roof',cfg.roof,'open-air');
 }
 function dueFor(raw,saved){
  const total=priceOf(raw),paid=Math.max(0,Math.round(Number(saved&&saved.paid)||0));
  return Math.max(0,total-paid);
 }
 function validStore(raw){
  const out={v:VERSION,teams:{}};
  if(!raw||typeof raw!=='object'||!raw.teams||typeof raw.teams!=='object')return out;
  const entries=[];
  for(const [key,value] of Object.entries(raw.teams)){
   if(!/^(college|nfl):\d+$/.test(key))continue;
   const cfg=normalize(value,{defaultName:true});
   if(!cfg)continue;
   cfg.paid=Math.max(0,Math.round(Number(value.paid)||0));
   cfg.updatedAt=Math.max(0,Math.round(Number(value.updatedAt)||0));
   entries.push([key,cfg]);
  }
  // Old saves can carry many stale team records. Keep only the newest ones.
  entries.sort((a,b)=>(b[1].updatedAt||0)-(a[1].updatedAt||0));
  for(const [key,cfg] of entries.slice(0,MAX_TEAMS))out.teams[key]=cfg;
  return out;
 }
 function serialize(){return JSON.stringify(store||{v:VERSION,teams:{}});}
 function ensureField(){
  const sf=root.RBC27&&root.RBC27.saveFields;
  if(!sf||typeof sf.add!=='function')return false;
  if(fieldConnected&&sf.__rbuStadiumBuilder)return true;
  try{
   sf.add(SAVE_ID,{
    fresh(){store={v:VERSION,teams:{}};loaded=true;},
    save(io){try{io.string(KEY,serialize());}catch(_){}},
    load(io){
     let raw='';try{raw=io.string(KEY,'');}catch(_){raw='';}
     let parsed=null;try{parsed=JSON.parse(raw||'null');}catch(_){parsed=null;}
     const before=parsed?JSON.stringify(parsed):'';
     store=validStore(parsed);loaded=true;
     if(before&&before!==serialize()&&typeof root.setTimeout==='function'){
      root.setTimeout(flush,0);
     }
    }
   });
   try{sf.__rbuStadiumBuilder=true;}catch(_){}
   fieldConnected=true;
  }catch(e){fieldConnected=false;try{console.warn('[Stadium Builder] save field unavailable',e);}catch(_){}}
  return fieldConnected;
 }
 function flush(){
  if(writing)return false;
  const sf=root.RBC27&&root.RBC27.saveFields;
  if(!sf||typeof sf.writeNow!=='function')return false;
  try{
   writing=true;
   return !!sf.writeNow(io=>io.string(KEY,serialize()));
  }catch(_){return false;}
  finally{writing=false;}
 }
 function readMap(map,key){
  if(!map||typeof map!=='object')return undefined;
  if(Object.prototype.hasOwnProperty.call(map,key))return map[key];
  try{return root.ds_map_find_value?root.ds_map_find_value(map,key):undefined;}catch(_){return undefined;}
 }
 function collegeTeam(m,id){
  const list=m&&m.gmlteamlist;
  let count=0;
  try{count=root.ds_list_size?root.ds_list_size(list):(Array.isArray(list)?list.length:0);}catch(_){count=Array.isArray(list)?list.length:0;}
  for(let i=0;i<count;i++){
   let team=null;
   try{team=root.ds_list_find_value?root.ds_list_find_value(list,i):(Array.isArray(list)?list[i]:null);}catch(_){team=null;}
   if(team&&Number(readMap(team,'uid'))===Number(id))return team;
  }
  return null;
 }
 function safeHex(value){
  if(typeof value!=='string')return '';
  const s=value.trim();
  if(/^#[0-9a-f]{6}$/i.test(s))return s.toLowerCase();
  if(/^#[0-9a-f]{3}$/i.test(s))return ('#'+s[1]+s[1]+s[2]+s[2]+s[3]+s[3]).toLowerCase();
  return '';
 }
 function fallbackColor(name){
  let h=0;const s=String(name||'');
  for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;
  const colors=['#1d4fa0','#8c1d18','#1e6b30','#4b1d7a','#d35400','#0f766e','#b0246b','#154aa8'];
  return colors[h%colors.length];
 }
 function context(){
  try{
   if(root.RBC27?.online?.())return null;
   if(root.global?.gmlexhibition||root.global?.rbCollegeExhibition)return null;
   const side=root.RBECoachDashboard?.coachSide?.()||root.RBC27CoachMode?.side?.();
   if(side==='college'){
    const m=root.RBC27?.master?.();
    if(!m||!m.gmlco_mode||m.rbHS||Number(m.gmlqb_mode)||root.RBC27Career?.signedPlayer?.(m))return null;
    const id=Number(m.gmlmyteam_id);
    if(!Number.isInteger(id)||id<0)return null;
    const team=collegeTeam(m,id);
    const teamName=cleanText(readMap(team,'name')||readMap(m.gmlmyteam,'name')||'COLLEGE',40)||'COLLEGE';
    const rawColor=readMap(team,'colshirt')||readMap(team,'colhelmet');
    const teamColor=safeHex(rawColor)||fallbackColor(teamName);
    const secondaryColor=safeHex(readMap(team,'colhelmet'))||'#ffcc00';
    return {
     side:'college',teamId:id,teamName,key:'college:'+id,teamColor,secondaryColor,
     wallet(){
      if(!Number.isFinite(Number(m.gmlcoach_credit)))return null;
      return {get credits(){return Math.max(0,Math.round(Number(m.gmlcoach_credit)||0));},set(v){m.gmlcoach_credit=Math.max(0,Math.round(Number(v)||0));}};
     }
    };
   }
   if(side==='nfl'){
    const state=root.RBC27ProLeague?.state?.();
    if(!state||!Number.isInteger(Number(state.user))||Number(state.user)<0||Number(state.user)>=32)return null;
    const id=Number(state.user);
    let club=null;try{club=root.RBC27Franchise?.club?.(id)||null;}catch(_){club=null;}
    const teamName=cleanText(root.RBC27ProLeague?.team?.(id)||club?.name||('CLUB '+(id+1)),40)||('CLUB '+(id+1));
    const teamColor=safeHex(club?.primary)||fallbackColor(teamName);
    const secondaryColor=safeHex(club?.secondary)||'#ffcc00';
    return {
     side:'nfl',teamId:id,teamName,key:'nfl:'+id,teamColor,secondaryColor,
     wallet(){
      let office=null;
      try{office=root.RBC27FranchiseCore?.office?.(state)||state.office||null;}catch(_){office=state.office||null;}
      if(!office||!Number.isFinite(Number(office.credits)))return null;
      return {get credits(){return Math.max(0,Math.round(Number(office.credits)||0));},set(v){office.credits=Math.max(0,Math.round(Number(v)||0));}};
     }
    };
   }
  }catch(_){}
  return null;
 }
 function canOpen(){return !!context();}
 function defaultDraft(ctx){
  const short=cleanText(ctx.teamName,12).toUpperCase();
  return {
   v:VERSION,name:cleanText(ctx.teamName,32).toUpperCase()||'MY STADIUM',
   tier:'local',turf:'grass',crowd:'small',roof:'open-air',
   endzoneText:short,endzoneText2:'',endzoneColor:'team'
  };
 }
 function legacyDraft(ctx){
  const base=defaultDraft(ctx);
  try{
   const rawConfig=root.localStorage?.getItem?.(LEGACY_CONFIG);
   if(rawConfig){
    const c=JSON.parse(rawConfig);
    if(c&&typeof c==='object'){
     const left=cleanText(c.left,12).toUpperCase(),right=cleanText(c.right,12).toUpperCase();
     if(left)base.endzoneText=left;
     if(right)base.endzoneText2=right;
     const hex=safeHex(c.color);
     if(hex){const found=ENDZONE_COLORS.find(x=>x.hex===hex);if(found)base.endzoneColor=found.id;}
     if(left||right||hex)return base;
    }
   }
   const rawList=root.localStorage?.getItem?.(LEGACY_LIST);
   if(rawList){
    const all=JSON.parse(rawList);
    if(Array.isArray(all)&&all.length){
     const item=all.find(x=>x&&typeof x==='object'&&cleanText(x.name,32))||all[0];
     if(item){
      base.name=cleanText(item.name,32).toUpperCase()||base.name;
      if(item.surface==='artificial-turf')base.turf='artificial-turf';
      if(item.config==='dome')base.roof='dome';
      if(item.endzone)base.endzoneText=cleanText(item.endzone,12).toUpperCase();
      if(item.midfield)base.endzoneText2=cleanText(item.midfield,12).toUpperCase();
      return base;
     }
    }
   }
  }catch(_){}
  return null;
 }
 function recordFor(ctx){
  ensureField();
  const key=ctx.key;
  return store.teams[key]?JSON.parse(JSON.stringify(store.teams[key])):null;
 }
 function currentRecord(){
  const ctx=context();return ctx?recordFor(ctx):null;
 }
 function nameFor(side){
  const ctx=context();
  if(!ctx||(side&&ctx.side!==side))return '';
  const rec=recordFor(ctx);
  return rec?rec.name:'';
 }
 function creditBalance(){const ctx=context();const wallet=ctx&&ctx.wallet();return wallet?wallet.credits:0;}
 function save(input){
  installRoofHook();
  const ctx=context();
  if(!ctx)return {ok:false,error:'no-coach-mode'};
  const cfg=normalize(input);
  if(!cfg||!cleanText(input&&input.name,32))return {ok:false,error:'invalid-stadium'};
  ensureField();
  if(!fieldConnected)return {ok:false,error:'save-unavailable'};
  const wallet=ctx.wallet();
  if(!wallet)return {ok:false,error:'wallet-unavailable'};
  const prev=store.teams[ctx.key]||null;
  const priorPaid=Math.max(0,Math.round(Number(prev&&prev.paid)||0));
  const total=priceOf(cfg);
  const due=Math.max(0,total-priorPaid);
  const have=wallet.credits;
  if(due>have)return {ok:false,error:'not-enough-credits',need:due,have,cost:total,paid:priorPaid,due};
  const before=serialize();
  const record=Object.assign({},cfg,{paid:Math.max(priorPaid,total),updatedAt:Date.now()});
  const priorCredits=have;
  store.teams[ctx.key]=record;
  wallet.set(have-due);
  if(!flush()){
   wallet.set(priorCredits);
   try{store=JSON.parse(before);}catch(_){store=validStore(null);}
   return {ok:false,error:'save-unavailable'};
  }
  clearCache();
  if(ctx.side==='nfl'){try{root.RBC27ProLeague?.save?.();}catch(_){}}
  try{root.localStorage?.removeItem?.(LEGACY_LIST);}catch(_){}
  try{root.dispatchEvent?.(new CustomEvent('rbe-stadium-changed',{detail:{side:ctx.side,teamId:ctx.teamId,stadium:clean(record)}}));}catch(_){}
  return {ok:true,stadium:clean(record),cost:total,paid:record.paid,due,spent:due,credits:have-due};
 }
 function clean(rec){
  const cfg=normalize(rec,{defaultName:true});return cfg?JSON.parse(JSON.stringify(cfg)):null;
 }
 function signature(cfg){
  const c=normalize(cfg,{defaultName:true});
  if(!c)return 'none';
  return [c.tier,c.turf,c.crowd,c.roof,c.endzoneText,c.endzoneText2,c.endzoneColor,c.name].join('|');
 }
 function lowMemory(){
  try{
   if(root.RBUPerf?.memory?.lowMemory?.())return true;
   const dm=Number(root.navigator?.deviceMemory);
   if(Number.isFinite(dm)&&dm>0&&dm<=2)return true;
   const hc=Number(root.navigator?.hardwareConcurrency);
   if(Number.isFinite(hc)&&hc>0&&hc<=2)return true;
   if(root.RBC27PerfMode?.on?.())return true;
  }catch(_){}
  return false;
 }
 function cacheLimit(){return lowMemory()?1:4;}
 function cacheGet(key){
  if(!tileCache.has(key))return null;
  const value=tileCache.get(key);tileCache.delete(key);tileCache.set(key,value);
  return value;
 }
 function cacheSet(key,value){
  tileCache.delete(key);tileCache.set(key,value);
  while(tileCache.size>cacheLimit())tileCache.delete(tileCache.keys().next().value);
 }
 function clearCache(){tileCache.clear();}
 function cacheSize(){return tileCache.size;}
 function createCanvas(w,h){
  if(!doc||typeof doc.createElement!=='function')return null;
  const c=doc.createElement('canvas');c.width=w;c.height=h;return c;
 }
 function hashSeed(text){
  let h=2166136261>>>0;const s=String(text||'');
  for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}
  return h||1;
 }
 function rng(seed){
  let s=seed>>>0||1;
  return function(){s^=s<<13;s^=s>>>17;s^=s<<5;return ((s>>>0)%10000)/10000;};
 }
 function contrast(hex){
  const c=safeHex(hex)||'#154aa8';
  const r=parseInt(c.slice(1,3),16),g=parseInt(c.slice(3,5),16),b=parseInt(c.slice(5,7),16);
  return (r*0.299+g*0.587+b*0.114)>150?'#111111':'#ffffff';
 }
 function mix(hex,alpha,over){
  const c=safeHex(hex)||'#154aa8';
  const r=parseInt(c.slice(1,3),16),g=parseInt(c.slice(3,5),16),b=parseInt(c.slice(5,7),16);
  return 'rgba('+r+','+g+','+b+','+alpha+')';
 }
 function drawEmptyField(ctx){
  if(!ctx)return;
  ctx.fillStyle='#132033';ctx.fillRect(0,0,TILE_W,TILE_H);
  ctx.fillStyle='#1d6b3a';ctx.fillRect(0,FIELD_Y,TILE_W,FIELD_H);
  ctx.globalAlpha=0.10;ctx.fillStyle='#ffffff';
  for(let x=0;x<TILE_W;x+=65)if((Math.floor(x/65)%2)===0)ctx.fillRect(x,FIELD_Y,65,FIELD_H);
  ctx.globalAlpha=1;ctx.fillStyle='rgba(255,255,255,.8)';
  for(let x=151;x<=1150;x+=50)ctx.fillRect(x,FIELD_Y,2,FIELD_H);
  ctx.fillStyle='#111827';ctx.fillRect(51,FIELD_Y,100,FIELD_H);ctx.fillRect(1152,FIELD_Y,100,FIELD_H);
 }
 function drawCrowd(ctx,cfg,teamColor,secondary){
  const density=cfg.crowd==='sold-out'?0.74:cfg.crowd==='packed'?0.44:0.16;
  const random=rng(hashSeed(signature(cfg)+'crowd'));
  const colors=[teamColor,secondary,'#f5f7fb','#25324d'];
  for(const [y0,hh] of [[1,30],[TILE_H-31,30]]){
   ctx.fillStyle='#0b1322';ctx.fillRect(0,y0,TILE_W,hh);
   for(let y=y0+2;y<y0+hh-2;y+=4){
    for(let x=3;x<TILE_W-3;x+=4){
     if(random()>density)continue;
     ctx.fillStyle=colors[Math.floor(random()*colors.length)]||'#ffffff';
     ctx.fillRect(x,y,3,3);
    }
   }
  }
 }
 function paintOver(ctx,cfg,opts){
  if(!ctx)return;
  const o=opts||{};
  const teamColor=o.teamColor||'#1d4fa0';
  const secondary=o.secondaryColor||'#ffcc00';
  const tier=cfg.tier||'local';
  const zoneColor=cfg.endzoneColor==='team'?teamColor:(paletteHex(cfg.endzoneColor)||teamColor);
  const endText=cleanText(cfg.endzoneText,12).toUpperCase();
  const endText2=cleanText(cfg.endzoneText2,12).toUpperCase();
  drawCrowd(ctx,cfg,teamColor,secondary);
  // Turf tint and texture. Preserve the native yard lines underneath.
  ctx.save();
  ctx.beginPath();ctx.rect(151,FIELD_Y,999,FIELD_H);ctx.clip();
  try{ctx.globalCompositeOperation='color';}catch(_){}
  ctx.fillStyle=cfg.turf==='artificial-turf'?'#0d7f86':'#1d7a3d';
  ctx.fillRect(151,FIELD_Y,999,FIELD_H);
  ctx.globalCompositeOperation='source-over';
  if(cfg.turf==='artificial-turf'){
   ctx.fillStyle='rgba(255,255,255,.045)';
   for(let y=FIELD_Y+8;y<FIELD_Y+FIELD_H;y+=18)ctx.fillRect(151,y,999,2);
   ctx.fillStyle='rgba(0,0,0,.08)';
   for(let x=151;x<1150;x+=100)ctx.fillRect(x,FIELD_Y,2,FIELD_H);
  }else{
   ctx.fillStyle='rgba(255,255,255,.055)';
   for(let x=151;x<1150;x+=62)if((Math.floor((x-151)/62)%2)===0)ctx.fillRect(x,FIELD_Y,62,FIELD_H);
   if(tier==='local'){
    const random=rng(hashSeed(signature(cfg)+'wear'));
    ctx.fillStyle='rgba(84,62,28,.10)';
    for(let i=0;i<14;i++){
     const w=20+Math.floor(random()*55),h=8+Math.floor(random()*18);
     ctx.fillRect(170+Math.floor(random()*900),FIELD_Y+12+Math.floor(random()*(FIELD_H-h-24)),w,h);
    }
   }
  }
  ctx.restore();
  // End zones.
  const zones=[
   {x:51,y:FIELD_Y,w:100,h:FIELD_H,text:endText2||endText,angle:-Math.PI/2},
   {x:1152,y:FIELD_Y,w:100,h:FIELD_H,text:endText,angle:Math.PI/2}
  ];
  const borderWidth=tier==='local'?0:tier==='varsity'?2:tier==='college'?3:tier==='pro'?4:5;
  for(const zone of zones){
   ctx.save();
   ctx.beginPath();ctx.rect(zone.x,zone.y,zone.w,zone.h);ctx.clip();
   ctx.fillStyle=zoneColor;ctx.fillRect(zone.x,zone.y,zone.w,zone.h);
   ctx.fillStyle=tier==='elite'?'rgba(255,220,130,.16)':'rgba(255,255,255,.08)';
   for(let d=-zone.h;d<zone.w+zone.h;d+=24){
    ctx.beginPath();ctx.moveTo(zone.x,zone.y+d);ctx.lineTo(zone.x+zone.w,zone.y+d-zone.w);ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=8;ctx.stroke();
   }
   if(borderWidth>0){
    ctx.strokeStyle=tier==='elite'?'#ffdc82':secondary;
    ctx.lineWidth=borderWidth;
    const inset=borderWidth/2+2;
    ctx.strokeRect(zone.x+inset,zone.y+inset,zone.w-inset*2,zone.h-inset*2);
    if(tier==='pro'||tier==='elite'){
     ctx.strokeStyle=tier==='elite'?'#ffffff':'rgba(255,255,255,.55)';
     ctx.lineWidth=1;
     ctx.strokeRect(zone.x+inset+5,zone.y+inset+5,zone.w-inset*2-10,zone.h-inset*2-10);
    }
   }
   if(tier==='college'||tier==='pro'||tier==='elite'){
    ctx.fillStyle=tier==='elite'?'#ffdc82':'#ffffff';
    const s=6;
    for(const [cx,cy] of [[zone.x+10,zone.y+10],[zone.x+zone.w-16,zone.y+10],[zone.x+10,zone.y+zone.h-16],[zone.x+zone.w-16,zone.y+zone.h-16]])ctx.fillRect(cx,cy,s,s);
   }
   const label=cleanText(zone.text,12).toUpperCase();
   if(label){
    const size=Math.max(11,Math.min(22,Math.floor((zone.h-28)/(Math.max(1,label.length)*0.58))));
    ctx.translate(zone.x+zone.w/2,zone.y+zone.h/2);
    ctx.rotate(zone.angle);
    ctx.font='900 '+size+'px "Press Start 2P",monospace';
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle=contrast(zoneColor);
    try{ctx.strokeStyle='rgba(0,0,0,.38)';ctx.lineWidth=2;if(ctx.strokeText)ctx.strokeText(label,0,0,zone.h-22);}catch(_){}
    ctx.fillText(label,0,0,zone.h-22);
   }
   ctx.restore();
  }
  // Stadium name banner on the top sideline.
  const banner=cleanText(cfg.name,32).toUpperCase();
  if(banner){
   const width=Math.min(520,Math.max(110,banner.length*8+22));
   const x=Math.round((TILE_W-width)/2),y=4,h=22;
   ctx.fillStyle='rgba(7,13,26,.86)';ctx.fillRect(x,y,width,h);
   ctx.strokeStyle=tier==='elite'?'#ffdc82':secondary;ctx.lineWidth=2;ctx.strokeRect(x+1,y+1,width-2,h-2);
   ctx.fillStyle='#ffffff';ctx.font='700 12px "Press Start 2P",monospace';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillText(banner,TILE_W/2,y+h/2+1,width-14);
  }
  if(cfg.roof==='dome'){
   ctx.fillStyle='rgba(0,0,0,.22)';ctx.fillRect(0,0,TILE_W,5);ctx.fillRect(0,TILE_H-5,TILE_W,5);
  }
 }
 function renderTile(cfg,base,opts){
  const canvas=createCanvas(TILE_W,TILE_H);
  if(!canvas)return null;
  const ctx=canvas.getContext('2d');
  if(!ctx)return null;
  try{ctx.imageSmoothingEnabled=false;}catch(_){}
  try{
   const o=opts||{};
   if(base){
    if(o.sx==null)ctx.drawImage(base,0,0,TILE_W,TILE_H);
    else ctx.drawImage(base,o.sx,o.sy,o.sw||TILE_W,o.sh||TILE_H,0,0,TILE_W,TILE_H);
   }else drawEmptyField(ctx);
   paintOver(ctx,cfg,o);
  }catch(e){try{console.warn('[Stadium Builder] tile paint failed',e);}catch(_){}}
  return canvas;
 }
 function collegeKey(homeUid){
  const ctx=context();
  if(!ctx||ctx.side!=='college'||Number(homeUid)!==ctx.teamId)return '';
  const rec=recordFor(ctx);
  return rec?signature(rec):'';
 }
 function proKey(venue){
  if(!venue||venue.neutral||venue.leagueArt)return '';
  const ctx=context();
  if(!ctx||ctx.side!=='nfl')return '';
  if(Number(venue.home&&venue.home.uid)!==900000+ctx.teamId)return '';
  const rec=recordFor(ctx);
  return rec?signature(rec):'';
 }
 function collegeTile(homeUid,atlas){
  const ctx=context();
  if(!ctx||ctx.side!=='college'||Number(homeUid)!==ctx.teamId)return null;
  const rec=recordFor(ctx);
  if(!rec)return null;
  const cacheKey='college|'+ctx.key+'|'+signature(rec);
  const hit=cacheGet(cacheKey);
  if(hit)return hit;
  const tile=renderTile(rec,atlas&&atlas.width?atlas:null,{sx:1,sy:244,sw:TILE_W,sh:TILE_H,teamColor:ctx.teamColor,secondaryColor:ctx.secondaryColor});
  if(tile)cacheSet(cacheKey,tile);
  return tile;
 }
 function proTile(venue,baseTile){
  const ctx=context();
  if(!ctx||ctx.side!=='nfl'||!venue||venue.neutral||venue.leagueArt)return null;
  if(Number(venue.home&&venue.home.uid)!==900000+ctx.teamId)return null;
  const rec=recordFor(ctx);
  if(!rec)return null;
  const cacheKey='pro|'+ctx.key+'|'+signature(rec)+'|'+(venue.home?.name||'');
  const hit=cacheGet(cacheKey);
  if(hit)return hit;
  const tile=renderTile(rec,baseTile&&baseTile.width?baseTile:null,{teamColor:ctx.teamColor,secondaryColor:ctx.secondaryColor});
  if(tile)cacheSet(cacheKey,tile);
  return tile;
 }
 function installRoofHook(){
  const api=root.RBC27StadiumRoofs;
  if(!api||typeof api.forMatch!=='function'||api.__rbuBuilderRoof)return !!(api&&api.__rbuBuilderRoof);
  const previous=api.forMatch;
  api.forMatch=function(c){
   try{
    if(!c||!c.gmlteam)return previous.apply(this,arguments);
    const away=Number(readMap(c.gmlteam[0],'uid')),home=Number(readMap(c.gmlteam[1],'uid'));
    const ctx=context();
    if(ctx&&ctx.side==='college'&&home===ctx.teamId){
     const rec=recordFor(ctx);
     if(rec){
      if(rec.roof==='dome')return {name:rec.name,roof:'fixed',teams:[home],custom:true};
      return null;
     }
    }
    if(ctx&&ctx.side==='nfl'&&home===900000+ctx.teamId){
     let neutral=false;
     try{const venue=root.RBC27FranchiseMatch?.field?.(away,home);if(venue)neutral=!!venue.neutral;}catch(_){}
     if(!neutral){
      const rec=recordFor(ctx);
      if(rec){
       if(rec.roof==='dome')return {name:rec.name,roof:'fixed',teams:[home],custom:true};
       return null;
      }
     }
    }
   }catch(_){}
   return previous.apply(this,arguments);
  };
  try{api.__rbuBuilderRoof=true;}catch(_){}
  return true;
 }
 function installHooks(){
  if(installRoofHook())return;
  // Native roof data can load after this module on a slow phone. Retry on the
  // next real interaction instead of adding another startup polling loop.
  const retry=()=>{
   if(!installRoofHook())return;
   try{root.document?.removeEventListener?.('pointerdown',retry,true);root.document?.removeEventListener?.('keydown',retry,true);}catch(_){}
  };
  try{root.document?.addEventListener?.('pointerdown',retry,true);root.document?.addEventListener?.('keydown',retry,true);}catch(_){}
 }
 function paintLegacy(source){return source;}
 // ---- UI -------------------------------------------------------------------
 function injectCss(){
  if(!doc||!doc.head||doc.getElementById('rbu-stadium-builder-css'))return;
  const st=doc.createElement('style');st.id='rbu-stadium-builder-css';
  st.textContent=`
dialog.rbu-stadium-builder{width:min(94vw,780px);max-height:92dvh;overflow:auto;padding:0;border:3px solid #ffdc82;border-radius:0;background:linear-gradient(160deg,#241744,#0b1830);color:#fff;font:12px/1.45 RBUBoot,monospace;box-shadow:0 10px 34px rgba(0,0,0,.65)}
dialog.rbu-stadium-builder::backdrop{background:rgba(3,8,18,.82)}
.rbu-stadium-builder .sb-wrap{padding:14px 16px 18px;display:grid;gap:12px}
.rbu-stadium-builder .sb-head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:6px 12px;border-bottom:1px solid #5e4b8a;padding-bottom:8px}
.rbu-stadium-builder h2{margin:0;color:#ffdc82;font-size:16px;line-height:1.3}
.rbu-stadium-builder .sb-sub{color:#cbd7ef;font-size:10px}
.rbu-stadium-builder .sb-credits{color:#9fe6b1;font-size:11px;white-space:nowrap}
.rbu-stadium-builder canvas{display:block;width:100%;height:auto;aspect-ratio:1300/237;background:#10203a;border:2px solid #5b77a6;image-rendering:pixelated}
.rbu-stadium-builder .sb-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 14px}
.rbu-stadium-builder .sb-field{display:grid;gap:4px;min-width:0;color:#d7e3f8;font-size:10px;letter-spacing:.3px}
.rbu-stadium-builder input,.rbu-stadium-builder select{width:100%;min-height:42px;box-sizing:border-box;padding:8px 9px;border:2px solid #6f87b7;border-radius:0;background:#0d1a31;color:#fff;font:13px/1.2 RBUBoot,monospace}
.rbu-stadium-builder input:focus,.rbu-stadium-builder select:focus{outline:2px solid #ffdc82;outline-offset:1px}
.rbu-stadium-builder .sb-cost{display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px 12px;padding:9px 10px;background:#0a1428;border:2px solid #3f5f91;color:#ffdc82;font-size:11px}
.rbu-stadium-builder .sb-cost small{display:block;color:#b9c8e3;font-size:9px}
.rbu-stadium-builder .sb-status{min-height:18px;color:#9fe6b1;font-size:10px;line-height:1.5}
.rbu-stadium-builder .sb-status.is-error{color:#ff9c9c}
.rbu-stadium-builder .sb-actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px}
.rbu-stadium-builder button{min-height:44px;padding:10px 14px;border:2px solid #fff;border-radius:0;background:#3b2a61;color:#fff;font:11px/1.2 RBUBoot,monospace;cursor:pointer;touch-action:manipulation}
.rbu-stadium-builder button:hover,.rbu-stadium-builder button:focus-visible{background:#59418c}
.rbu-stadium-builder button.sb-save{background:#17604a;border-color:#9fe6b1}
.rbu-stadium-builder button.sb-save:hover{background:#1f7d60}
@media (max-width:560px){
 .rbu-stadium-builder .sb-grid{grid-template-columns:minmax(0,1fr)}
 .rbu-stadium-builder .sb-actions{display:grid;grid-template-columns:1fr 1fr}
 .rbu-stadium-builder .sb-actions button{width:100%}
}
`;
  doc.head.appendChild(st);
 }
 function h(tag,cls,text){
  const el=doc.createElement(tag);
  if(cls)el.className=cls;
  if(text!=null)el.textContent=text;
  return el;
 }
 function selectControl(name,options,value){
  const sel=doc.createElement('select');
  sel.name=name;sel.setAttribute('aria-label',name);
  for(const item of options){
   const opt=doc.createElement('option');
   opt.value=item.id;
   opt.textContent=item.label+(item.cost?'  +'+item.cost+' CC':'');
   sel.appendChild(opt);
  }
  sel.value=value;
  return sel;
 }
 function inputControl(name,value,maxLength,placeholder){
  const input=doc.createElement('input');
  input.type='text';input.name=name;input.maxLength=maxLength;input.value=value||'';
  input.placeholder=placeholder||'';input.setAttribute('aria-label',name);
  input.autocomplete='off';
  return input;
 }
 function readForm(){
  if(!refs)return draft||{};
  return {
   v:VERSION,
   name:refs.name.value,
   tier:refs.tier.value,
   turf:refs.turf.value,
   crowd:refs.crowd.value,
   roof:refs.roof.value,
   endzoneText:refs.endzoneText.value,
   endzoneText2:refs.endzoneText2.value,
   endzoneColor:refs.endzoneColor.value
  };
 }
 function setStatus(text,error){
  statusText=text||'';
  if(!refs)return;
  refs.status.textContent=statusText;
  refs.status.className='sb-status'+(error?' is-error':'');
 }
 function updateCost(){
  const cfg=normalize(readForm(),{defaultName:true})||draft;
  const total=priceOf(cfg);
  const savedRec=currentRecord();
  const paid=Math.max(0,Number(savedRec&&savedRec.paid)||0);
  const due=Math.max(0,total-paid);
  if(refs){
   refs.costTotal.textContent='TOTAL '+total+' CC';
   refs.costDue.textContent='DUE NOW '+due+' CC';
   refs.costPaid.textContent='Already paid for this stadium: '+paid+' CC';
   refs.credits.textContent='CREDITS: '+creditBalance()+' CC';
  }
 }
 function drawPreview(){
  if(!refs||!draft)return;
  const ctxPreview=context();
  const cfg=normalize(readForm(),{defaultName:true})||draft;
  const tile=renderTile(cfg,null,{
   teamColor:ctxPreview?.teamColor||'#1d4fa0',
   secondaryColor:ctxPreview?.secondaryColor||'#ffcc00'
  });
  if(!tile||!refs.preview)return;
  const c=refs.preview;
  c.width=650;c.height=Math.round(650*TILE_H/TILE_W);
  const cctx=c.getContext('2d');
  if(!cctx)return;
  try{cctx.imageSmoothingEnabled=false;cctx.drawImage(tile,0,0,c.width,c.height);}catch(_){}
 }
 function schedulePreview(){
  if(typeof root.setTimeout!=='function'){drawPreview();return;}
  if(previewTimer!=null)root.clearTimeout(previewTimer);
  previewTimer=root.setTimeout(()=>{previewTimer=null;drawPreview();},60);
 }
 function close(){
  if(previewTimer!=null&&typeof root.clearTimeout==='function'){root.clearTimeout(previewTimer);previewTimer=null;}
  const old=dialog;dialog=null;refs=null;
  if(old){try{if(old.open)old.close();}catch(_){}try{old.remove?.();}catch(_){}}
 }
 function open(){
  installRoofHook();
  const ctx=context();
  if(!ctx||!doc||!doc.body)return false;
  ensureField();
  injectCss();
  close();
  const savedRec=recordFor(ctx);
  draft=Object.assign(defaultDraft(ctx),legacyDraft(ctx)||{},savedRec?clean(savedRec):{});
  if(!draft.name)draft.name=defaultDraft(ctx).name;
  dialog=doc.createElement('dialog');
  dialog.className='rbu-stadium-builder';
  dialog.setAttribute('aria-label','Stadium Builder');
  const wrap=h('div','sb-wrap');
  const head=h('div','sb-head');
  const titleBox=h('div');
  titleBox.appendChild(h('h2',null,'STADIUM BUILDER'));
  titleBox.appendChild(h('div','sb-sub',ctx.teamName+'  •  '+(ctx.side==='college'?'COLLEGE COACH MODE':'NFL COACH MODE')));
  head.appendChild(titleBox);
  const statusRight=h('div','sb-credits','CREDITS: '+creditBalance()+' CC');
  head.appendChild(statusRight);
  wrap.appendChild(head);
  wrap.appendChild(h('div','sb-sub','Build your home field. Better features cost more CC. You pay only the increase over what this stadium already cost.'));
  const preview=h('canvas');preview.setAttribute('aria-label','Stadium field preview');
  wrap.appendChild(preview);
  const grid=h('div','sb-grid');
  function field(labelText,node){
   const label=h('label','sb-field');
   label.appendChild(h('span',null,labelText));
   label.appendChild(node);
   grid.appendChild(label);
   return node;
  }
  const nameInput=field('STADIUM NAME',inputControl('Stadium name',draft.name,32,'My Stadium'));
  const tier=field('STADIUM QUALITY',selectControl('Stadium quality',TIERS,draft.tier));
  const turf=field('TURF',selectControl('Turf',TURFS,draft.turf));
  const crowd=field('CROWD',selectControl('Crowd',CROWDS,draft.crowd));
  const roof=field('ROOF',selectControl('Roof',ROOFS,draft.roof));
  const color=field('END ZONE COLOR',selectControl('End zone color',ENDZONE_COLORS,draft.endzoneColor));
  const endzoneText=field('END ZONE TEXT',inputControl('End zone text',draft.endzoneText,12,'TIGERS'));
  const endzoneText2=field('OTHER END ZONE (OPTIONAL)',inputControl('Other end zone text',draft.endzoneText2,12,'Leave blank to match'));
  wrap.appendChild(grid);
  const cost=h('div','sb-cost');
  const costLeft=h('div');
  const costTotal=h('strong',null,'TOTAL 0 CC');
  const costPaid=h('small',null,'Already paid for this stadium: 0 CC');
  costLeft.appendChild(costTotal);costLeft.appendChild(costPaid);
  const costRight=h('strong',null,'DUE NOW 0 CC');
  cost.appendChild(costLeft);cost.appendChild(costRight);
  wrap.appendChild(cost);
  const status=h('div','sb-status');status.setAttribute('role','status');
  wrap.appendChild(status);
  const actions=h('div','sb-actions');
  const saveBtn=h('button','sb-save','SAVE STADIUM');saveBtn.type='button';
  const closeBtn=h('button',null,'CLOSE');closeBtn.type='button';
  actions.appendChild(saveBtn);actions.appendChild(closeBtn);
  wrap.appendChild(actions);
  dialog.appendChild(wrap);
  doc.body.appendChild(dialog);
  refs={name:nameInput,tier,turf,crowd,roof,endzoneColor:color,endzoneText,endzoneText2,preview,
   costTotal,costPaid,costDue:costRight,credits:statusRight,status};
  const refresh=()=>{updateCost();schedulePreview();};
  dialog.addEventListener('input',refresh);
  dialog.addEventListener('change',refresh);
  saveBtn.onclick=()=>{
   const cfg=readForm();
   const res=save(cfg);
   if(!res.ok){
    if(res.error==='not-enough-credits')setStatus('NOT ENOUGH CREDITS — NEED '+res.need+' CC, HAVE '+res.have+' CC',true);
    else if(res.error==='invalid-stadium')setStatus('ENTER A STADIUM NAME',true);
    else if(res.error==='wallet-unavailable')setStatus('COACHING CREDITS ARE UNAVAILABLE IN THIS SAVE',true);
    else if(res.error==='save-unavailable')setStatus('COULD NOT SAVE THE STADIUM. TRY AGAIN.',true);
    else setStatus('STADIUM BUILDER IS AVAILABLE IN AN ACTIVE COACH MODE DYNASTY',true);
    return;
   }
   const savedRec=currentRecord();
   draft=Object.assign(defaultDraft(ctx),savedRec?clean(savedRec):{});
   nameInput.value=draft.name;tier.value=draft.tier;turf.value=draft.turf;crowd.value=draft.crowd;roof.value=draft.roof;
   color.value=draft.endzoneColor;endzoneText.value=draft.endzoneText;endzoneText2.value=draft.endzoneText2;
   setStatus(res.spent>0?'STADIUM SAVED — '+res.spent+' CC SPENT':'STADIUM SAVED',false);
   updateCost();drawPreview();
  };
  closeBtn.onclick=close;
  dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  for(const event of ['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend','click','keydown','keyup'])
   dialog.addEventListener(event,e=>e.stopPropagation());
  try{dialog.showModal();}catch(_){try{dialog.setAttribute('open','');}catch(_){return false;}}
  // Avoid an early timers-only open returning false because preview needs layout.
  updateCost();drawPreview();
  return true;
 }
 function toggle(){if(dialog)close();else open();}
 function show(){return open();}
 function refresh(){if(dialog){updateCost();drawPreview();}}
 function list(){
  ensureField();
  return Object.entries(store.teams).map(([key,value])=>({key,...clean(value)}));
 }
 root.RBC27StadiumBuilder={VERSION,TIERS:(()=>TIERS.map(x=>({...x})))(),TURFS:(()=>TURFS.map(x=>({...x})))(),CROWDS:(()=>CROWDS.map(x=>({...x})))(),ROOFS:(()=>ROOFS.map(x=>({...x})))(),ENDZONE_COLORS:(()=>ENDZONE_COLORS.map(x=>({...x})))(),
  normalize,validate,priceOf,dueFor,save,canOpen,open,close,toggle,refresh,show,list,
  context,currentRecord,saved:currentRecord,nameFor,creditBalance,
  collegeKey,proKey,collegeTile,proTile,paintLegacy,clearCache,cacheSize,installRoofHook,
  compactStore:validStore,KEY,SAVE_ID};
 root.RBUStadiumCreator=root.RBC27StadiumBuilder;
 ensureField();installHooks();
 if(root.addEventListener)root.addEventListener('pagehide',clearCache);
 if(doc?.addEventListener)doc.addEventListener('visibilitychange',()=>{if(doc.hidden)clearCache();});
})(window);
