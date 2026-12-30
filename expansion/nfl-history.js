/* Historical NFL opening selections (2002-2025 from nflverse weekly rosters;
   earliest complete regular-season week per club). The native franchise owns
   progression. Positions, names and club codes are source data; bars, ages if
   absent, and portraits are estimates. */
(function(root){
 const slots='QB RB WR WR WR TE OL OL OL OL OL DL DL DL DL OLB OLB MLB DB DB S S K P'.split(' ');
 // Club order used by import-nfl-history.py and expansion-nfl-roster-index.js.
 const CLUBS='BUF MIA NE NYJ DEN KC LAC LV BAL CIN CLE PIT HOU IND JAX TEN DAL NYG PHI WAS ARI LA SF SEA CHI DET GB MIN ATL CAR NO TB'.split(' ');
 function years(){return Object.keys(root.RBUNFLRosterIndex||{}).map(Number).filter(y=>opening(y)!==null).sort((a,b)=>a-b);}
 function opening(y){
  const rows=root.RBUNFLRosterIndex?.[y];if(!Array.isArray(rows)||rows.length!==32)return null;
  const ids=new Set(),result=[];
  for(let teamIndex=0;teamIndex<rows.length;teamIndex++){
   const team=rows[teamIndex],teamUid=900000+teamIndex;
   if(!Array.isArray(team)||team.length!==24)return null;
   const roster=[];
   for(const [id,name,last,age] of team){
    if(typeof id!=='string'||!id||ids.has(id)||typeof name!=='string'||!name.trim()||!Number.isInteger(age)||age<18||age>50)return null;
    ids.add(id);
   }
   // Stable IDs pick collision-free native portrait indexes for this roster.
   // These are generic fallbacks, not verified likenesses.
   const faces=root.RBUAppearance?.allocate?root.RBUAppearance.allocate(team.map(([id,name],i)=>({id:String(id),preferredSkin:root.RBUAppearance.historicalSkin?.(name,slots[i],y)})),{kind:'nfl'}):null;
   for(let i=0;i<team.length;i++){
    const [id,name,last,age]=team[i],pos=slots[i];
    const face=faces?.get(String(id))||{portrait:(i+team.length*0)%96,skin:(i+team.length*0)%3,face_x:i%8,face_y:Math.floor(i/8),quality:'fallback'};
    const bars=({QB:[6,6,5,7],RB:[6,6,8,7],WR:[7,5,8,7],TE:[6,7,6,7],OL:[7,8,4,7],DL:[7,8,5,7],OLB:[6,7,6,7],MLB:[6,7,6,7],DB:[6,5,8,7],S:[6,6,7,7],K:[6,6,4,6],P:[6,6,4,6]})[pos];
    const scanId=root.RBC27FaceScans?.rosterId?.(teamUid,name)||'';
    if(scanId)root.RBUFaceScans?.register?.(scanId,{name,pos,skin:face.skin,age,year:y,teamUid,sport:'nfl',source:'https://www.pro-football-reference.com/'});
    roster.push({name,last,pos,age,skin:face.skin,portrait:face.portrait,face_x:face.face_x,face_y:face.face_y,rb_facescan_id:scanId,appearanceQuality:face.quality||'fallback',bars:[...bars,...bars.map(v=>Math.min(10,v+1))],ovr:Math.min(99,Math.round(45+(bars[0]+bars[1]+bars[3])/.55)),rbHistoricalId:id});
   }
   result.push(roster);
  }
  return result;
 }
 root.RBUNFLHistory={years,opening,clubs:()=>CLUBS.slice()};
})(window);
