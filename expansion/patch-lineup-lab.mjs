// Patches the native game and franchise core so Lineup Lab is the real
// depth chart: pro lineup selection, pro ratings/simulation/development,
// college unit ratings, college strength, on-field player selection, kick
// returner choice and game-time backup/returner tags.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const base=process.argv[2];if(!base)throw Error('Game directory required');
function edit(file,fn){const p=join(base,'js',file);let s=readFileSync(p,'utf8');const next=fn(s);if(next!==s){writeFileSync(p,next);console.log('Patched',file);}else console.log('Already patched',file);}
function must(s,anchor,label){const n=s.split(anchor).length-1;if(n!==1)throw Error(label+' anchor changed ('+n+' matches)');}

// ---- dynasty/pro-league.js: expose an immediate save for Pro League state ----
const P832='p832948bb49b860bad2df2547dda42c88f6702c0d5739977782b68e41fda5b86c.js';
edit(P832,s=>{
 if(s.includes('RBC27LineupLabSave'))return s;
 const a='state: function () { return state; },';
 must(s,a,'Pro league state export');
 return s.replace(a,()=>a+" save: function () { return writeDynasty(); }, /* RBC27LineupLabSave */");
});

// ---- franchise core: pro lineup, ratings, simulation, development credit ----
const CORE='pb7bd4e3a3472db13b75d214aa17f53f420e711eb70e6bb3d8d9df99cff424289.js';
edit(CORE,s=>{
 if(s.includes('/* RBC27LineupLabCore */'))return s;
 // Lineup hook must run before CPU depth intelligence so manual/formation depth wins.
 const lineup='  function lineup(s,id=s.user){\n';
 must(s,lineup,'Franchise lineup');
 s=s.replace(lineup,()=>lineup+
  "    /* RBC27LineupLabCore */\n"+
  "    if(root&&root.RBC27LineupLab&&typeof root.RBC27LineupLab.proLineup==='function'&&id===s.user){\n"+
  "      var rbuLabLineup=null;try{rbuLabLineup=root.RBC27LineupLab.proLineup(s,id);}catch(_){}\n"+
  "      if(Array.isArray(rbuLabLineup)&&rbuLabLineup.length)return rbuLabLineup;\n"+
  "    }\n");
 const ratings='  function teamRatings(s,id,players=lineup(s,id)){\n';
 must(s,ratings,'Franchise teamRatings');
 s=s.replace(ratings,()=>ratings+
  "    var rbuLabChem=0;try{if(root&&root.RBC27LineupLab&&typeof root.RBC27LineupLab.proUnitBonus==='function')rbuLabChem=Number(root.RBC27LineupLab.proUnitBonus(s,id))||0;}catch(_){}\n");
 const ratingsFormula='Math.max(1,Math.min(10,Math.round(7+(average(s,id,unit)-80)/2)))';
 must(s,ratingsFormula,'Franchise teamRatings formula');
 s=s.replace(ratingsFormula,()=>'Math.max(1,Math.min(10,Math.round(7+(average(s,id,unit)-80)/2+rbuLabChem)))');
 const sim='  function simulate(s,id){\n    const avg=average(s,id,lineup(s,id));';
 must(s,sim,'Franchise simulate');
 s=s.replace(sim,()=>"  function simulate(s,id){\n    const avg=average(s,id,lineup(s,id));\n    var rbuLabSim=0;try{if(root&&root.RBC27LineupLab&&typeof root.RBC27LineupLab.proSimBonus==='function')rbuLabSim=Number(root.RBC27LineupLab.proSimBonus(s,id))||0;}catch(_){}");
 const edge='const edge=(avg-72)/7,whole=Math.floor(edge);';
 must(s,edge,'Franchise simulate edge');
 s=s.replace(edge,()=>'const edge=(avg-72)/7+rbuLabSim,whole=Math.floor(edge);');
 const dev='if(canDevelop(p,developmentRole))p.rbDevelopmentGames=(p.rbDevelopmentGames||0)+1;';
 must(s,dev,'Franchise development credit');
 s=s.replace(dev,()=>"if(canDevelop(p,developmentRole))p.rbDevelopmentGames=(p.rbDevelopmentGames||0)+(function(){try{if(root&&root.RBC27LineupLab&&typeof root.RBC27LineupLab.proDevCredit==='function'){var m=Number(root.RBC27LineupLab.proDevCredit(s,p));if(Number.isFinite(m)&&m>0)return m;}}catch(_){}return 1;})();");
 return s;
});

// ---- native game: unit ratings, strength, player picks, kick returner, tags ----
const NATIVE='p797e7dd6b3258113143cb5c05b855c3a5586fbffad568d4c4b0789d99ab3fc98.js';
edit(NATIVE,s=>{
 if(s.includes('/* RBC27LineupLabNative */'))return s;
 const strength='function rb_dynasty_strength(roster,side) {\n';
 must(s,strength,'Native rb_dynasty_strength');
 s=s.replace(strength,()=>strength+
  "  /* RBC27LineupLabNative */\n"+
  "  try { var rbuLLS=(typeof window!=='undefined'&&window.RBC27LineupLab)||null; if(rbuLLS&&typeof rbuLLS.collegeStrength==='function'){var rbuS=rbuLLS.collegeStrength(roster,side);if(rbuS!=null&&Number.isFinite(Number(rbuS)))return Number(rbuS);} } catch(_rbuS) {}\n");
 const unit='function rb_team_native_unit_rating(_inst, _other, roster, side, coordinator) {\n';
 must(s,unit,'Native rb_team_native_unit_rating');
 s=s.replace(unit,()=>unit+
  "  try { var rbuLLU=(typeof window!=='undefined'&&window.RBC27LineupLab)||null; if(rbuLLU&&typeof rbuLLU.collegeUnitRating==='function'){var rbuU=rbuLLU.collegeUnitRating(roster,side);if(rbuU!=null&&Number.isFinite(Number(rbuU))){var rbuTotal=Number(rbuU),rbuCount=1;if(coordinator&&coordinator!==-4&&ds_exists(coordinator,1)){var rbuCoach=Number(ds_map_find_value(coordinator,'rating'));if(Number.isFinite(rbuCoach)&&rbuCoach>0){rbuTotal+=0.5*Math.max(1,Math.min(10,rbuCoach));rbuCount+=0.5;}}return Math.max(1,Math.min(10,Math.round(rbuTotal/rbuCount)));}} } catch(_rbuU) {}\n");
 const fromRoster='function gml_Script_s_get_player_by_position_from_roster(_inst, _other, argument0, argument1, argument2) {\n';
 must(s,fromRoster,'Native player-by-position-from-roster');
 s=s.replace(fromRoster,()=>fromRoster+
  "  try { var rbuLLP=(typeof window!=='undefined'&&window.RBC27LineupLab)||null; if(rbuLLP&&typeof rbuLLP.pickGamePlayer==='function'){var rbuP=rbuLLP.pickGamePlayer(_inst,_other,Number(argument0),Number(argument1),argument2);if(rbuP!=null)return rbuP;} } catch(_rbuP) {}\n");
 const byPos='function gml_Script_s_get_player_by_position(_inst, _other, argument0, argument1) {\n';
 must(s,byPos,'Native player-by-position');
 s=s.replace(byPos,()=>byPos+
  "  try { var rbuLLB=(typeof window!=='undefined'&&window.RBC27LineupLab)||null; if(rbuLLB&&typeof rbuLLB.pickGamePlayer==='function'){var rbuB=rbuLLB.pickGamePlayer(_inst,_other,Number(argument0),Number(argument1));if(rbuB!=null)return rbuB;} } catch(_rbuB) {}\n");
 const kr='function gml_Script_s_get_player_kick_returner(_inst, _other, argument0) {\n';
 must(s,kr,'Native kick returner');
 s=s.replace(kr,()=>kr+
  "  try { var rbuLLK=(typeof window!=='undefined'&&window.RBC27LineupLab)||null; if(rbuLLK&&typeof rbuLLK.pickReturner==='function'){var rbuK=rbuLLK.pickReturner(_inst,_other,argument0);if(rbuK!=null)return rbuK;} } catch(_rbuK) {}\n");
 const tags='  _inst.gmltouchdowns = 0;';
 must(s,tags,'Native controller roster create');
 s=s.replace(tags,()=>
  "  try { if(typeof window!=='undefined'&&window.RBC27LineupLab&&typeof window.RBC27LineupLab.applyMatch==='function')window.RBC27LineupLab.applyMatch(_inst,_other); } catch(_rbuMatch) {}\n"+
  tags);
 return s;
});
console.log('Lineup Lab native patches applied.');

// Resolve signature skills only after native collision checks, before tackle
// animations, stats and dice. A free first contact wins over a strip attempt.
edit(NATIVE,s=>{
 if(s.includes('/* RBE signature contact */'))return s;
 const contact=`/* RBE signature contact */
  var rbeHit = window.RBUPlayerAbilities?.onContact(_inst,__yy__v1191,
    yyInst(_inst,_other,gmlball),yyInst(_inst,_other,gmlcont));
  if(rbeHit==='break'){
    gml_Script_s_set_anim(_inst,__yy__v1191,4);
    _inst.speed=0;
    gml_Script_s_sound_tackle(__yy__v1191,_inst);
    return;
  }
  if(rbeHit==='fumble'){
    gml_Script_s_drop_ball(__yy__v1191,_inst,true);
    gml_Script_s_sound_tackle(__yy__v1191,_inst);
    return;
  }
  `;
 for(const key of ['if (yyfgreater(__yy__v1191.gmljumps, 0)) {','if (!yyGetBool(gml_Script_s_opponent_goalside(__yy__v1191, _inst, _inst))) {']){
  must(s,key,'Carrier contact');s=s.replace(key,()=>contact+key);
 }
 const cpu='this.passAccurate = Math.random() < aimChance;';
 must(s,cpu,'CPU moving throw');
 return s.replace(cpu,'this.passAccurate = window.RBUPlayerAbilities?.perfectThrow(qb,throwingOnMove) || Math.random() < aimChance;');
});

// Read-only menu directory, using the same serial order as franchise creation.
edit(CORE,s=>{
 if(s.includes('abilityTeams:'))return s;
 const key='const api={ensureRosters,loadRosterCsv,';
 must(s,key,'NFL ability directory');
 return s.replace(key,key+'abilityTeams:()=>{let serial=0;return opening.map(team=>team.map(p=>({...p,bars:p.bars.slice(),id:++serial})));},');
});
