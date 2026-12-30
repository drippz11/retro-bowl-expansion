/* Historical and all-time exhibition packs.
   Uses the native temporary roster loader, not dynasty save tables. */
(function(root){
 'use strict';
 const slots=['QB','RB','WR','WR','WR','TE','OL','OL','OL','OL','OL','DL','DL','DL','DL','OLB','OLB','MLB','DB','DB','S','S','K','P'];
 const selected=[null,null];let serial=0;
 const stats=['speed','strength','skill','stamina'];
 // Each native row has eight faces. The renderer aliases rows 5 and 6
 // of the first group to one sprite, so only include that sprite once.
 const portraitRows=[[0,0],[0,1],[0,2],[0,3],[0,4],[0,5],[0,7],[0,8],[1,0],[2,0],[2,1],[2,2]];
 const portraitCount=portraitRows.length*8;
 function applyPortraits(pack,players){
  const used=new Set();
  const slotFace=slot=>{const [skin,face_y]=portraitRows[Math.floor(slot/8)];return {skin,face_y,face_x:slot%8,face_set:1};};
  const faceKey=face=>root.RBUAppearance?.visibleKey?root.RBUAppearance.visibleKey('college',face):[face.skin,face.face_y,face.face_x].join(':');
  function place(i,face){
   const key=faceKey(face);
   if(!Number.isInteger(face.skin)||!Number.isInteger(face.face_y)||!Number.isInteger(face.face_x)||face.face_x<0||face.face_x>=8||used.has(key))
    throw Error('Invalid or repeated portrait for '+players[i].name);
   used.add(key);
   Object.assign(players[i],{skin:face.skin,face_y:face.face_y,face_x:face.face_x,face_set:1});
   const id=root.RBC27FaceScans?.rosterId?.(pack.teamUid,players[i].name);
   if(id && pack.players[i].origin==='historical')players[i].rb_facescan_id=id;
  }
  // Keep authored slots stable as new seasons are added. Imported packs use
  // the persistent appearance registry keyed by stable player ID; older packs
  // without the registry keep deterministic, collision-free team defaults.
  const missing=[];
  const sourcedSkin=i=>pack.players[i].origin==='historical'?root.RBUAppearance?.historicalSkin?.(players[i].name,pack.players[i].pos,pack.players[i].selectedSeason??pack.players[i].season??pack.year):undefined;
  pack.players.forEach((p,i)=>{
   if(p.portrait==null||sourcedSkin(i)!=null)missing.push(i);
   else{
    if(!Number.isInteger(p.portrait)||p.portrait<0||p.portrait>=portraitCount)throw Error('Invalid or repeated portrait for '+players[i].name);
    place(i,slotFace(p.portrait));
   }
  });
  if(root.RBUAppearance?.allocate&&missing.length){
   const allocated=root.RBUAppearance.allocate(missing.map(i=>({id:players[i].id,preferredSkin:sourcedSkin(i)??pack.players[i].skin})),{kind:'college',used:[...used]});
   for(const i of missing){
    const a=allocated.get(String(players[i].id));
    if(!a)throw Error('Missing appearance for '+players[i].name);
    place(i,a);
   }
   return;
  }
  const seen=new Set();
  const assignSlot=(i,slot)=>{
   if(!Number.isInteger(slot)||slot<0||slot>=portraitCount)
    throw Error('Invalid or repeated portrait for '+players[i].name);
   const face=slotFace(slot);if(seen.has(faceKey(face)))throw Error('Invalid or repeated portrait for '+players[i].name);
   seen.add(faceKey(face));place(i,face);
  };
  const missingSorted=missing.slice().sort((a,b)=>players[a].name.localeCompare(players[b].name)||players[a].id.localeCompare(players[b].id));
  for(const i of missingSorted){
   const preferred=pack.players[i].skin;
   let seed=pack.teamUid;
   for(const ch of players[i].name)seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0;
   let fallback;
   for(let n=0;n<portraitCount;n++){
    const slot=(seed+n*37)%portraitCount;
    const face=slotFace(slot),key=faceKey(face);
    if(seen.has(key))continue;
    if(fallback==null)fallback=slot;
    if(preferred==null||face.skin===preferred){fallback=slot;break;}
   }
   assignSlot(i,fallback);
  }
 }
 function validate(pack){
  if(!pack||pack.version!==1||(pack.year!=='all-time'&&(!Number.isInteger(pack.year)||pack.year<(Number.isSafeInteger(pack.teamUid)&&pack.teamUid>=900000&&pack.teamUid<900032?1967:1998)||pack.year>2026))||!Number.isSafeInteger(pack.teamUid)||pack.teamUid<0||typeof pack.teamName!=='string'||!pack.teamName.trim()||!['historical','mixed','fictional'].includes(pack.coverage)||!Array.isArray(pack.players)||pack.players.length!==24)throw Error('Invalid roster pack (24 players required)');
  const ids=new Set(),names=new Set();
  if(pack.year==='all-time'&&pack.coverage!=='historical')throw Error('All-time rosters require real historical players');
  const counts=Object.create(null);
  const players=pack.players.map(p=>{
   if(!p||typeof p.id!=='string'||!p.id.trim()||ids.has(p.id)||!slots.includes(p.pos)||typeof p.first!=='string'||!p.first.trim()||typeof p.last!=='string'||!p.last.trim()||p.first.length>40||p.last.length>40||!Number.isInteger(p.age)||p.age<17||p.age>(pack.teamUid>=900000&&pack.teamUid<900032?50:30)||!['historical','fictional'].includes(p.origin))throw Error('Invalid or duplicate player');
   if(p.origin==='historical'&&(typeof p.source!=='string'||!p.source.startsWith('https://')))throw Error('Historical player requires a source URL');
   if(pack.coverage!=='mixed'&&p.origin!==pack.coverage)throw Error('Coverage mismatch');
   if(pack.year==='all-time'){
    const name=(p.first+' '+p.last).normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'');
    if(p.origin!=='historical'||!name||names.has(name)||/^(fictional|fake|placeholder|generated)(?:[:_-]|$)/i.test(p.id))throw Error('Unverified or duplicate all-time player');
    names.add(name);
   }
   const out={id:p.id,pos:p.pos,age:p.age,name:p.first+' '+p.last,rb_community_first:p.first,rb_community_last:p.last,rb_community_roster:1,stars:1};
   let sum=0;
   for(const k of stats){const n=p.ratings?.[k];if(!Number.isInteger(n)||n<1||n>10)throw Error('Ratings must be integers 1–10');const suffix=k[0].toUpperCase()+k.slice(1);out['rb'+suffix]=n;out['rbMax'+suffix]=n;sum+=n;}
   out.stars=Math.max(1,Math.min(5,Math.round(sum/8)));ids.add(p.id);counts[p.pos]=(counts[p.pos]||0)+1;return out;
  });
  for(const pos of new Set(slots))if(counts[pos]!==slots.filter(x=>x===pos).length)throw Error('Wrong position count for '+pos);
  applyPortraits(pack,players);
  return {year:pack.year,teamUid:pack.teamUid,teamName:pack.teamName,coverage:pack.coverage,players};
 }
 function select(side,pack){if(side!==0&&side!==1)throw Error('Invalid side');const entry=validate(pack);selected[side]={...entry,key:++serial};return summary(side);}
 function clear(side){if(side===0||side===1)selected[side]=null;}
 function summary(side){const x=selected[side];return x?{year:x.year,teamUid:x.teamUid,teamName:x.teamName,coverage:x.coverage}:null;}
 function entry(team,list){
  try{
   const g=root.global,R=root.RBC27;
   if(!g?.gmlexhibition||!g.rbCollegeExhibition||!R||R.online()||R.master()?.gmlqb_mode||root.RBC27CareerStart?.practice?.()||root.RBC27CareerStart?.highSchool?.())return null;
   if(Number(root.ds_map_find_value(team,'rb_high_school'))===1){
    const venue=root.RBC27HighSchools?.proSelection?.(),id=Number(root.ds_map_find_value(team,'uid'));
    if(!venue||![venue.away.uid,venue.home.uid].includes(id))return null;
   }
   const side=list===g.gmlexh_roster_p0?0:list===g.gmlexh_roster_p1?1:-1;
   if(side<0)return null;
   const x=selected[side];if(!x||Number(root.ds_map_find_value(team,'uid'))!==x.teamUid)return null;
   return x;
  }catch(_){return null;}
 }
 // Confirm the native loader actually materialized the selected 24-player
 // roster; a nonempty list alone can be a stale/current-year fallback.
 function verifyLoaded(side,list){
  const expected=selected[side];
  try{
   if(!expected){
    if(!root.ds_exists(list,2)||root.ds_list_size(list)<=0)return {ok:false,reason:'Current roster missing'};
    for(let i=0;i<root.ds_list_size(list);i++)if(Number(root.ds_map_find_value(root.ds_list_find_value(list,i),'rb_expansion_historical_key'))>0)return {ok:false,reason:'Stale historical roster remains'};
    return {ok:true,reason:'current'};
   }
   if(!root.ds_exists(list,2)||root.ds_list_size(list)!==expected.players.length)return {ok:false,reason:'Roster size mismatch'};
   for(let i=0;i<expected.players.length;i++){
    const map=root.ds_list_find_value(list,i),p=expected.players[i];
    const get=k=>root.ds_map_find_value(map,k);
    if(!root.ds_exists(map,1)||Number(get('rb_expansion_historical_key'))!==expected.key||
       Number(get('rb_community_exhibition_uid'))!==expected.teamUid||get('fname')!==p.rb_community_first||
       get('lname')!==p.rb_community_last||get('rb_depth_pos')!==p.pos)
      return {ok:false,reason:'Player '+(i+1)+' did not match the selected roster'};
    for(const field of ['skin','face_x','face_y','face_set']){
     if(Number(get(field))!==p[field])return {ok:false,reason:'Player '+(i+1)+' portrait mismatch'};
    }
    if(p.rb_facescan_id && get('rb_facescan_id')!==p.rb_facescan_id)
     return {ok:false,reason:'Player '+(i+1)+' portrait identity mismatch'};
    for(const stat of stats){
     const key='rb'+stat[0].toUpperCase()+stat.slice(1);
     if(Number(get(stat))!==p[key])return {ok:false,reason:'Player '+(i+1)+' rating mismatch'};
    }
   }
   return {ok:true,reason:'verified',count:expected.players.length};
  }catch(_){return {ok:false,reason:'Could not read native lineup'};}
 }
 function signature(){return selected.map(x=>x?.key||0).join(':');}
 const api={validate,select,clear,summary,entry,verifyLoaded,signature,slots:Object.freeze(slots.slice())};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root)root.RBUHistoricalExhibition=api;
})(typeof window!=='undefined'?window:null);
