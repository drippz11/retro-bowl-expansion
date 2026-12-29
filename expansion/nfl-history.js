/* Historical NFL opening selections (2002-2025 from nflverse weekly rosters;
   earliest complete regular-season week per club). The native franchise owns
   progression. Positions, names and club codes are source data; bars, ages if
   absent, and portraits are estimates. */
(function(root){
 const slots='QB RB WR WR WR TE OL OL OL OL OL DL DL DL DL OLB OLB MLB DB DB S S K P'.split(' ');
 function years(){return Object.keys(root.RBUNFLRosterIndex||{}).map(Number).filter(y=>opening(y)!==null).sort((a,b)=>a-b);}
 function opening(y){
  const rows=root.RBUNFLRosterIndex?.[y];if(!Array.isArray(rows)||rows.length!==32)return null;
  const ids=new Set(),result=[];
  for(const team of rows){
   if(!Array.isArray(team)||team.length!==24)return null;
   const roster=[];
   for(let i=0;i<team.length;i++){
    const [id,name,last,age]=team[i],pos=slots[i];
    if(typeof id!=='string'||!id||ids.has(id)||typeof name!=='string'||!name.trim()||!Number.isInteger(age)||age<18||age>50)return null;
    ids.add(id);
    // Do not infer skin tone from a name. Generic sprite assignment is synthetic.
    const bars=({QB:[6,6,5,7],RB:[6,6,8,7],WR:[7,5,8,7],TE:[6,7,6,7],OL:[7,8,4,7],DL:[7,8,5,7],OLB:[6,7,6,7],MLB:[6,7,6,7],DB:[6,5,8,7],S:[6,6,7,7],K:[6,6,4,6],P:[6,6,4,6]})[pos];
    roster.push({name,last,pos,age,skin:i%3,bars:[...bars,...bars.map(v=>Math.min(10,v+1))],ovr:Math.min(99,Math.round(45+(bars[0]+bars[1]+bars[3])/.55)),rbHistoricalId:id});
   }
   result.push(roster);
  }
  return result;
 }
 root.RBUNFLHistory={years,opening};
})(window);
