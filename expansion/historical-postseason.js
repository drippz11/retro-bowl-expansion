/* Historical college postseason format adapter.
 * Native Coach Mode already owns the 4-team (2014-2023) and 12-team
 * (2024+) CFP brackets through RBC27Playoffs. This adapter selects the
 * bracket that belongs to the active historical college season so the
 * year's field size is used automatically, including when a dynasty
 * advances from one era into the next. BCS 1998-2013 bowl selection is
 * still reference metadata and is left untouched.
 */
(function(root){
 'use strict';
 function target(year){
  if(!Number.isInteger(year)||year<1998||year>2026)return null;
  if(year>=2014&&year<=2023)return 4;
  if(year>=2024&&year<=2026)return 12;
  return null;
 }
 function seasonYear(master){
  const start=root.RBC27CoachMode?.historicalYear?.();
  if(!Number.isInteger(start)||start>=2026)return null;
  const n=Number(master?.gmlyear);
  return start+(Number.isFinite(n)&&n>=1?Math.floor(n)-1:0);
 }
 function sizeFor(master){
  if(!master||!master.gmlco_mode||master.rbHS||Number(master.gmlqb_mode)||
     root.global?.gmlexhibition||root.global?.rbCollegeExhibition||root.RBC27?.online?.())return null;
  const saved=root.RBC27CoachMode?.saved?.();
  if(!saved||saved.side!=='college')return null;
  const start=root.RBC27CoachMode?.historicalYear?.();
  if(!Number.isInteger(start)||start>=2026)return null;
  return target(seasonYear(master));
 }
 root.RBUHistoricalPostseason={target,seasonYear,sizeFor};
 // Repair a season built before the adapter selected its era format once the
 // save is active. Native schedule generation uses sizeFor directly.
 if(typeof root.setInterval==='function'){
  const timer=root.setInterval(function(){
   try{const m=root.RBC27?.master?.();if(m&&sizeFor(m))root.RBC27Playoffs?.sync?.();}catch(_){}
  },750);
  root.addEventListener?.('pagehide',()=>root.clearInterval(timer));
 }
})(typeof window!=='undefined'?window:globalThis);
