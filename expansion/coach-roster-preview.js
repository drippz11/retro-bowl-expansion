/* Optional historical opening-roster preview. It uses the native calendar,
 * conference membership, rules, recruiting and NFL sim. This is not a certified
 * historical franchise. Native IDs and saved roster progression remain authoritative.
 */
(function(root){
 function counts(){
  const result=new Map();
  const add=(uid,y)=>{if(Number.isInteger(y)&&y>=2009&&y<2026){if(!result.has(y))result.set(y,new Set());result.get(y).add(Number(uid));}};
  root.RBUImportedRosters?.ensureFbgmIndex?.();
  for(const [uid,rows] of Object.entries(root.RBUImportedRosterIndex||{}))for(const row of rows)add(uid,row[0]);
  for(const [uid,rows] of Object.entries(root.RBUNFLFBGMRosterIndex||{}))for(const row of rows)add(uid,row[0]);
  for(const p of root.RBUHistoricalPacks||[])add(p.teamUid,p.year);
  return result;
 }
 function count(y){return counts().get(y)?.size||0;}
 function years(){return [...counts()].filter(([_,uids])=>uids.size>=100).map(([y])=>y).sort((a,b)=>a-b);}
 function opening(uid,year){
  if(!years().includes(year))return null;
  const curated=(root.RBUHistoricalPacks||[]).find(p=>p.teamUid===uid&&p.year===year&&p.coverage==='historical');
  const imported=root.RBUImportedRosters?.available(uid).find(p=>p.year===year);
  const pack=curated||imported;
  if(!pack||pack.coverage!=='historical')return null;
  try{return root.RBUHistoricalExhibition.validate(pack).players;}catch(_){return null;}
 }
 function rosterFor(master,team,engineYear){
  if(Number(engineYear)!==1||master?.rbHS||master?.gmlqb_mode||root.global?.gmlexhibition||root.global?.rbCollegeExhibition||root.RBC27?.online?.())return null;
  const year=root.RBC27CoachMode?.historicalYear?.();
  if(!Number.isInteger(year)||year===2026)return null;
  try{return opening(Number(root.ds_map_find_value(team,'uid')),year);}catch(_){return null;}
 }
 function apply(native,source){
  if(!native||!source||native.pos!==source.pos)throw Error('Historical slot mismatch');
  for(const key of ['name','age','rb_community_first','rb_community_last','rb_community_roster','skin','face_y','face_x','face_set','stars','rbSpeed','rbStrength','rbSkill','rbStamina','rbMaxSpeed','rbMaxStrength','rbMaxSkill','rbMaxStamina'])native[key]=source[key];
  native.rb_facescan_id=source.rb_facescan_id||'';
  native.rb_historical_source_id=source.id;
  // Keep native IDs, development state, and native save schema; ratings are estimates.
  native.potential=native.stars;
  native.rb_talent_tier=native.stars;
  return native;
 }
 root.RBUCoachRosterPreview={years,count,opening,rosterFor,apply};
})(window);
