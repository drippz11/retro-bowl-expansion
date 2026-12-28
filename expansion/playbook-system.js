/* Situational playbook adapter for the existing RBDefense CPU engine.
 * It changes normal pass/run call probabilities only; it never teleports
 * players, edits saves or replaces native route/physics code.
 */
(function(root){
 'use strict';
 if(root.RBUPlaybooks)return;
 const KEY='rbu-playbooks-v1';
 const offensive={
  balanced:{name:'Balanced',run:-0.02,pass:0},
  spread:{name:'Spread',run:-0.04,pass:.08},
  'west-coast':{name:'West Coast',run:-.02,pass:.04},
  'air-raid':{name:'Air Raid',run:-.12,pass:.16},
  'run-heavy':{name:'Run Heavy',run:.14,pass:-.12},
  option:{name:'Option',run:.10,pass:-.10}
 };
 const defensive={
  base:{name:'Base 4-3',pressure:0,coverage:'cover3'},
  man:{name:'Man Coverage',pressure:.05,coverage:'man'},
  cover1:{name:'Cover 1',pressure:.04,coverage:'cover1'},
  cover2:{name:'Cover 2',pressure:-.02,coverage:'cover2'},
  cover3:{name:'Cover 3',pressure:-.04,coverage:'cover3'},
  cover4:{name:'Cover 4',pressure:-.06,coverage:'cover4'},
  blitz:{name:'Blitz Package',pressure:.14,coverage:'man'},
  prevent:{name:'Prevent',pressure:-.12,coverage:'cover4'}
 };
 let state={offense:'balanced',defense:'base'};
 try{const saved=JSON.parse(root.localStorage.getItem(KEY));if(saved&&offensive[saved.offense])state.offense=saved.offense;if(saved&&defensive[saved.defense])state.defense=saved.defense;}catch(_){}
 function save(){try{root.localStorage.setItem(KEY,JSON.stringify(state));}catch(_){}}
 function clamp(v,lo,hi){return Math.max(lo,Math.min(hi,v));}
 function nativeChance(down,distance){
  const y=Math.max(0,Number(distance)||0),d=Number(down)||1;
  if(d===1)return y<=3?.47:.78;
  if(d===2)return y<=3?.37:y<=7?.80:.87;
  if(d===3)return y<=3?.29:y<=6?.88:.94;
  if(d===4)return y<=3?.23:y<=6?.89:.95;
  return .78;
 }
 function situation(cont,down,distance){
  const d=Number(down)||1,y=Math.max(0,Number(distance)||0);
  let chance=nativeChance(d,y);
  const offense=offensive[state.offense]||offensive.balanced;
  const defense=defensive[state.defense]||defensive.base;
  chance+=offense.pass-offense.run*.45;
  if(d>=3&&y>=8)chance+=.05+offense.pass*.35;
  if(d===1&&y<=3&&state.offense==='option')chance-=.12;
  if(d===4&&y<=2)chance-=.16;
  if(d===4&&y>=7)chance+=.08;
  if(defense.pressure>=.12)chance-=.09;
  if(defense.pressure<=-.10)chance+=.04;
  if(cont&&Array.isArray(cont.gmlteam_score)){
   const side=Number(cont.gmlpossession);
   if([0,1].includes(side)){
    const margin=Number(cont.gmlteam_score[side])-Number(cont.gmlteam_score[1-side]);
    const q=Number(cont.gmlquarter)||1;
    if(q>=4&&margin<=-8)chance+=.10;
    if(q>=4&&margin>=16)chance-=.08;
   }
  }
  chance=clamp(chance,.10,.97);
  return {passChance:chance,formation:recommendFormation(d,y,state.offense),coverage:defense.coverage,pressure:defense.pressure};
 }
 function recommendFormation(down,distance,scheme){
  if(down===4&&distance<=2)return 'goal-line';
  if(distance<=3&&down>=3)return scheme==='option'?'pistol':'singleback';
  if(down===1)return scheme==='run-heavy'?'i-formation':scheme==='option'?'pistol':'shotgun';
  if(distance>=10||down>=3)return scheme==='west-coast'||scheme==='spread'?'trips':'spread';
  if(scheme==='run-heavy')return 'i-formation';
  if(scheme==='air-raid')return 'bunch';
  return 'shotgun';
 }
 root.RBUPlaybooks={
  offensive:Object.keys(offensive).map(id=>({id,name:offensive[id].name})),
  defensive:Object.keys(defensive).map(id=>({id,name:defensive[id].name})),
  nativeChance,situation,recommendFormation,
  get:()=>({...state}),
  setOffense(id){if(!offensive[id])return false;state.offense=id;save();return true;},
  setDefense(id){if(!defensive[id])return false;state.defense=id;save();return true;}
 };
})(window);
