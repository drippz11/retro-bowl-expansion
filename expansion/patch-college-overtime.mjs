import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const base=process.argv[2];if(!base)throw Error('Game directory required');

// Historical college Coach Mode overtime rules. The native game uses current
// 2021+ rules (PAT choice in OT 1, forced 2-point from OT 2, alternating
// 2-point tries from OT 3). Each condition below asks the selected season's
// profile first and keeps the native rule when no historical year is active:
//   1998-2018: PAT choice through OT 2, forced 2-point from OT 3, no shootout
//   2019-2020: PAT choice through OT 2, forced 2-point from OT 3, shootout from OT 5
//   2021-2026: native current rules
// Only Coach Mode college dynasties with a historical start year are affected.
function patch(file,edits){
 const path=join(base,'js',file);
 let s=readFileSync(path,'utf8');
 for(const [from,to] of edits){
  if(s.split(from).length!==2)throw Error('College overtime anchor changed ('+file.slice(0,8)+'): '+from.slice(0,120));
  s=s.replace(from,()=>to);
 }
 writeFileSync(path,s);
}

const P797='p797e7dd6b3258113143cb5c05b855c3a5586fbffad568d4c4b0789d99ab3fc98.js';
const P6='p6a43e3911f8509d1fd90433c1816063df6e14acbfa738ae958f5acc4163b00b7.js';
const PD='pd45ea7930cdc9cef9ac908f7eea0e422edebd2f85460103c6ae95e823b630e2e.js';

patch(P797,[
 // Start of an overtime possession: drive from the 25, or a one-play try in the shootout.
 ['_inst.gmldown = Number(_inst.gmlcollege_overtime_round) >= 3 ? 6 : 1;',
  "_inst.gmldown = (window.RBUDynastyRules?.collegeOtShootout?.(_inst.gmlcollege_overtime_round) ?? Number(_inst.gmlcollege_overtime_round) >= 3) ? 6 : 1;"],
 ['    if (yyfgreaterequal(_inst.gmlcollege_overtime_round, 3)) {',
  '    if (window.RBUDynastyRules?.collegeOtShootout?.(_inst.gmlcollege_overtime_round) ?? Number(_inst.gmlcollege_overtime_round) >= 3) {'],
 // PAT kick vs two-point choice after a touchdown.
 ['if (yyfequal(_inst.gmlcollege_overtime_round, 1)) {',
  'if (window.RBUDynastyRules?.collegeOtPatChoice?.(_inst.gmlcollege_overtime_round) ?? Number(_inst.gmlcollege_overtime_round) === 1) {'],
 // Native automatic two-point conversion from overtime round 2.
 ['if (yyGetBool(_inst.gmlcollege_overtime) && yyGetBool(yyfgreaterequal(_inst.gmlcollege_overtime_round, 2))) {',
  'if (yyGetBool(_inst.gmlcollege_overtime) && (window.RBUDynastyRules?.collegeOtForcedTwo?.(_inst.gmlcollege_overtime_round) ?? Number(_inst.gmlcollege_overtime_round) >= 2)) {'],
 // Field goals stay available in drive overtime rounds, never in the shootout.
 ['if (yyfgreater(_inst.gmlcollege_overtime_round, 2)) {',
  'if (window.RBUDynastyRules?.collegeOtShootout?.(_inst.gmlcollege_overtime_round) ?? Number(_inst.gmlcollege_overtime_round) > 2) {'],
 // CPU touchdown conversion: kick when the year allows a PAT choice, otherwise try two.
 ['    var points = round === 1 ? 1 : (Math.random() < 0.58 ? 2 : 0);',
  "    var patChoice = window.RBUDynastyRules?.collegeOtPatChoice?.(round) ?? (round === 1);\n    var points = patChoice ? 1 : (Math.random() < 0.58 ? 2 : 0);"]
]);

patch(P6,[
 // PAT kick formation is not used when the year forces a two-point try.
 ['if(kind===2 && c.gmlcollege_overtime && Number(c.gmlcollege_overtime_round)>=2)return false;',
  'if(kind===2 && c.gmlcollege_overtime && (root.RBUDynastyRules?.collegeOtForcedTwo?.(Number(c.gmlcollege_overtime_round)) ?? Number(c.gmlcollege_overtime_round)>=2))return false;'],
 // A forced overtime two-point try belongs to the simulated offense.
 ['return down!==6 || !!(cont.gmlcollege_overtime && Number(cont.gmlcollege_overtime_round)>=2) ||',
  'return down!==6 || !!(cont.gmlcollege_overtime && (root.RBUDynastyRules?.collegeOtForcedTwo?.(Number(cont.gmlcollege_overtime_round)) ?? Number(cont.gmlcollege_overtime_round)>=2)) ||']
]);

patch(PD,[
 // Live CPU two-point defense starts only when the year forces a two-point try.
 ['!simCpuTwoPoint(cont)&&Number(cont.gmlcollege_overtime_round)>=2&&this.opponent(cont)) {',
  '!simCpuTwoPoint(cont)&&(root.RBUDynastyRules?.collegeOtForcedTwo?.(Number(cont.gmlcollege_overtime_round)) ?? Number(cont.gmlcollege_overtime_round)>=2)&&this.opponent(cont)) {']
]);
