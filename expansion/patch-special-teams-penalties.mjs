import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const base=process.argv[2];if(!base)throw Error('Game directory required');
const FILE='p506fdb843a6599f0ac55b881f155bf25102065ab0ea61919fb99367b165fc48f.js';
const path=join(base,'js',FILE);
let s=readFileSync(path,'utf8');
const anchor="    cont.rbKickoffOutOfBoundsPending={\n      football:football,kickingTeam:Number(cont.gmlpossession),awarded:false\n    };\n    kickOutOfBounds=true;";
if(s.includes('rbSpecialTeamsPenalty'))throw Error('Special-teams penalty patch already applied');
if(s.split(anchor).length!==2)throw Error('Kickoff OOB anchor changed in kickoff file');
const added=anchor+"\n    // Expansion: record the on-field kickoff out-of-bounds penalty for the\n    // referee flag, broadcast feed and game history. Native kickoff code\n    // already awards the receiving team once, so this bridge never changes\n    // possession, down or field position.\n    try {\n      if (root.RBULivePenalties && root.RBULivePenalties.recordSpecialTeamsFoul) {\n        root.RBULivePenalties.recordSpecialTeamsFoul('kickoff-out-of-bounds',cont,{\n          fieldSpot:-15, down:1, distance:10, possession:1-Number(cont.gmlpossession||0),\n          resultText:'Kickoff out of bounds. Receiving team awarded the ball at its own 35.'\n        });\n        cont.rbSpecialTeamsPenalty=true;\n      }\n    } catch (_) {}";
s=s.replace(anchor,()=>added);
// Also release the local flag when a drive starts through the public reset.
s=s.replace("  function start(cont,other) {\n    clear();", "  function start(cont,other) {\n    clear();\n    if(cont)cont.rbSpecialTeamsPenalty=false;");
writeFileSync(path,s);
console.log('Patched kickoff file for special-teams penalty presentation.');
