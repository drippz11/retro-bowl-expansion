import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const base=process.argv[2];if(!base)throw Error('Game directory required');
const p=join(base,'js/p797e7dd6b3258113143cb5c05b855c3a5586fbffad568d4c4b0789d99ab3fc98.js');
let s=readFileSync(p,'utf8');
const a="  var stats=RBDefense.formatHudStats(player.gmlpmap);";
if(s.split(a).length!==2)throw Error('Native stat HUD anchor changed');
s=s.replace(a,a+"\n  if(typeof window!=='undefined' && window.RBUPlayerStats?.capture(controller,player,name,stats,!!cpuSide))return;\n  try { var ability=window.RBUPlayerAbilities?.profileAbilities?.(player.id); if(ability?.gamebreaker) name += ' [X '+(ability.gamebreaker.active?'ACTIVE':ability.gamebreaker.progress+'/'+ability.gamebreaker.target)+']'; else if(ability?.abilities?.some(a=>a.tier==='gold')) name += ' [SUPERSTAR]'; } catch (_) {}");
// Preserve the native message instance, alarm, logging and match progression.
// Only suppress drawing once our synchronous replacement actually renders.
const marker='function gml_Script_s_create_match_message(';
const start=s.indexOf(marker);
if(start<0||s.indexOf(marker,start+marker.length)!==-1)throw Error('Native message constructor anchor changed');
const anchor='yyInst(_inst, _other, gmlmsg).gmlcol = gmlcol;';
const pos=s.indexOf(anchor,start);
if(pos<0||s.indexOf(anchor,pos+anchor.length)!==-1)throw Error('Native message drawing anchor changed');
const hook=`
    try {
      if (typeof window !== "undefined" && window.RBUBroadcastPresentation?.nativeAnnouncement?.(Number(argument0), gmltxt, gmlsub_txt, yyInst(_inst, _other, YYASSET_REF(0x00000069)))) {
        yyInst(_inst, _other, gmlmsg).visible = false;
      }
    } catch (rbuPresentationError) {}
`;
s=s.slice(0,pos+anchor.length)+hook+s.slice(pos+anchor.length);
writeFileSync(p,s);
