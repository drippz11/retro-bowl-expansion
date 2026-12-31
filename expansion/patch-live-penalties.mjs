import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const base=process.argv[2];if(!base)throw Error('Game directory required');
const PUNT='p5db43cb599862baefc23c14f5ba7bc8545bb50c9791e17f59071330acc49a23e.js';
const CORE='p797e7dd6b3258113143cb5c05b855c3a5586fbffad568d4c4b0789d99ab3fc98.js';
const MARKER='RBU special teams: atomic';

function applyEdits(file,edits){
 const path=join(base,'js',file);
 let s=readFileSync(path,'utf8');
 if(s.includes(MARKER))throw Error('Live penalties patch already applied to '+file);
 for(const [anchor,replacement,label] of edits){
  if(s.split(anchor).length!==2)throw Error(label+' anchor changed in '+file);
  s=s.replace(anchor,()=>replacement);
 }
 writeFileSync(path,s);
 console.log('Patched '+file+' for atomic special-teams penalties.');
}

// Live punt: every normal, sideline, fair-catch and touchback punt ends in
// spot(cont,other,tx). Resolve one special-teams roll before the native result
// changes possession, spot or stats. If handled, clean up the punt transaction
// and let the engine start the next formation; otherwise native runs unchanged.
const puntAnchor="  function spot(cont,other,tx) {";
const puntInsert=`
    // RBU special teams: atomic penalty draw/enforcement before the native punt result.
    try {
      var rbPuntApi=window.RBULivePenalties;
      if (rbPuntApi && typeof rbPuntApi.resolveSpecialTeams === 'function' && cont && tx) {
        var rbPuntSpot=num(tx.spot,Number(cont.gmlscrimmage)||0);
        var rbPuntPrevious={spot:rbPuntSpot,down:4,
          distance:Math.min(10,Math.max(1,50-rbPuntSpot)),possession:Number(tx.kickingTeam)};
        var rbPuntResult=rbPuntApi.resolveSpecialTeams(cont,{
          kind:'punt',
          previous:rbPuntPrevious,
          key:'punt:'+num(tx.started,0)+':'+Number(tx.kickingTeam)+':'+rbPuntPrevious.spot,
          beforeApply:function(){
            rbPuntApi.resetSpecialTeams(cont);
            if(cont.rbLivePunt===tx)cont.rbLivePunt=null;
            cont.gmldrivedir=puntReceiverDrive(cont,tx);
          }
        });
        if(rbPuntResult && rbPuntResult.handled) return;
      }
    } catch (_) {}`;

// Field goal: native s_start_replay(6) is a made kick and (7) is a miss,
// before s_end_replay calls s_action_result and awards points or possession.
const fgAnchor="function gml_Script_s_start_replay(_inst, _other, argument0) {";
const fgInsert=`
  // RBU special teams: atomic field-goal penalty draw before replay/score.
  try {
    var rbFgApi=window.RBULivePenalties;
    if (rbFgApi && typeof rbFgApi.resolveSpecialTeams === 'function' && _inst) {
      var rbFgKicking=Number(_inst.gmlkicking||0);
      var rbFgArg=Number(argument0);
      var rbFgDown=Number(_inst.gmldown);
      if (rbFgKicking === 1 && (rbFgArg === 6 || rbFgArg === 7) && [1,2,3,4].indexOf(rbFgDown) >= 0) {
        var rbFgSpot=Number(_inst.gmlscrimmage);
        var rbFgPrevious={spot:rbFgSpot,down:rbFgDown,
          distance:Math.min(Math.max(1,Number(_inst.gmlyards)||10),Math.max(1,50-rbFgSpot)),
          possession:Number(_inst.gmlpossession)};
        var rbFgResult=rbFgApi.resolveSpecialTeams(_inst,{
          kind:'field-goal',
          previous:rbFgPrevious,
          key:'field-goal:'+Number(_inst.gmlkicks||0)+':'+rbFgPrevious.possession+':'+rbFgPrevious.spot+':'+rbFgDown+':'+rbFgArg,
          beforeApply:function(){rbFgApi.resetSpecialTeams(_inst);}
        });
        if (rbFgResult && rbFgResult.handled) return;
      }
    }
  } catch (_) {}`;

// Kickoff return: the native controller alarm settles the return spot, then
// calls s_start_replay(0). Resolve one special-teams roll before the replay.
// Sideline kickoffs (state 8) and touchbacks (state 20) keep the native OOB
// bridge and are never touched here.
const kickReturnAnchor="          _inst.gmlscrimmage = yyftime(__yy_gml_errCheck(_inst.gmldrivedir), __yy_gml_errCheck(yyfdivide(__yy_gml_errCheck(yyfminus(__yy_gml_errCheck(yyInst(_inst, _other, gmlball).gmlxdead), 1300)), 20)));\n          gml_Script_s_start_replay(_inst, _other, 0);\n          return;";
const kickReturnInsert=`
          // RBU special teams: atomic kick-return penalty before the native replay.
          try {
            var rbKickApi=window.RBULivePenalties;
            if (rbKickApi && typeof rbKickApi.resolveSpecialTeams === 'function' && _inst &&
                !_inst.rbLivePunt && !_inst.rbKickoffOutOfBoundsPending) {
              var rbKickBall=window.RBDefense && typeof window.RBDefense.ball === 'function' ? window.RBDefense.ball() : null;
              var rbKickBallState=rbKickBall ? Number(rbKickBall.gmlstate) : -1;
              if (rbKickBallState !== 8 && rbKickBallState !== 20) {
                var rbKickSpot=Number(_inst.gmlscrimmage);
                var rbKickPrevious={spot:rbKickSpot,down:1,
                  distance:Math.min(10,Math.max(1,50-rbKickSpot)),possession:Number(_inst.gmlpossession)};
                if ([0,1].indexOf(rbKickPrevious.possession) >= 0 && Number.isFinite(rbKickPrevious.spot)) {
                  var rbKickResult=rbKickApi.resolveSpecialTeams(_inst,{
                    kind:'kick-return',
                    previous:rbKickPrevious,
                    key:'kick-return:'+Number(_inst.gmlquarter||0)+':'+Number(_inst.gmlminutes||0)+':'+Number(_inst.gmlseconds||0)+':'+rbKickPrevious.possession+':'+rbKickPrevious.spot,
                    beforeApply:function(){rbKickApi.resetSpecialTeams(_inst);}
                  });
                  if (rbKickResult && rbKickResult.handled) return;
                }
              }
            }
          } catch (_) {}`;
const kickReturnReplacement=kickReturnAnchor.split("\n          gml_Script_s_start_replay")[0]+kickReturnInsert+"\n          gml_Script_s_start_replay(_inst, _other, 0);\n          return;";

// Kickoff return touchdown: case 0 calls s_start_replay(1) for a touchdown.
// Only kickoff returns (s_is_kickoff true) are handled; ordinary scrimmage
// touchdowns and turnovers stay on the native path.
const kickReturnTdAnchor="        {\n          gml_Script_s_start_replay(_inst, _other, 1);\n        }";
const kickReturnTdInsert=`
          // RBU special teams: atomic kick-return touchdown penalty before replay/score.
          try {
            var rbKrtApi=window.RBULivePenalties;
            if (rbKrtApi && typeof rbKrtApi.resolveSpecialTeams === 'function' && _inst &&
                !_inst.rbLivePunt && !_inst.rbKickoffOutOfBoundsPending &&
                gml_Script_s_is_kickoff(_inst, _other, true)) {
              var rbKrtBall=window.RBDefense && typeof window.RBDefense.ball === 'function' ? window.RBDefense.ball() : null;
              var rbKrtX=rbKrtBall ? Number(rbKrtBall.gmlxdead) : NaN;
              if (!(rbKrtX > 1) && rbKrtBall) rbKrtX=Number(rbKrtBall.x);
              var rbKrtDir=Number(_inst.gmldrivedir)===-1?-1:1;
              var rbKrtSpot=Number.isFinite(rbKrtX) && rbKrtX > 1 ? Math.max(-49, Math.min(49, rbKrtDir * ((rbKrtX - 1300) / 20))) : Number(_inst.gmlscrimmage);
              var rbKrtPrevious={spot:rbKrtSpot,down:1,
                distance:Math.min(10,Math.max(1,50-rbKrtSpot)),possession:Number(_inst.gmlpossession)};
              if ([0,1].indexOf(rbKrtPrevious.possession) >= 0 && Number.isFinite(rbKrtPrevious.spot)) {
                var rbKrtResult=rbKrtApi.resolveSpecialTeams(_inst,{
                  kind:'kick-return',
                  previous:rbKrtPrevious,
                  key:'kick-return-td:'+Number(_inst.gmlquarter||0)+':'+Number(_inst.gmlminutes||0)+':'+Number(_inst.gmlseconds||0)+':'+rbKrtPrevious.possession+':'+rbKrtPrevious.spot,
                  beforeApply:function(){rbKrtApi.resetSpecialTeams(_inst);}
                });
                if (rbKrtResult && rbKrtResult.handled) return;
              }
            }
          } catch (_) {}`;
const kickReturnTdReplacement=kickReturnTdAnchor.split("\n          gml_Script_s_start_replay")[0]+kickReturnTdInsert+"\n          gml_Script_s_start_replay(_inst, _other, 1);\n        }";

applyEdits(PUNT,[[puntAnchor,puntAnchor+puntInsert,'Live punt spot']]);
applyEdits(CORE,[
 [fgAnchor,fgAnchor+fgInsert,'Field-goal replay'],
 [kickReturnAnchor,kickReturnReplacement,'Kick-return alarm'],
 [kickReturnTdAnchor,kickReturnTdReplacement,'Kick-return touchdown']
]);
