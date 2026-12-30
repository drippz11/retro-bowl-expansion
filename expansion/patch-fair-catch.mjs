import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const base=process.argv[2];if(!base)throw Error('Game directory required');
const FILE='p5db43cb599862baefc23c14f5ba7bc8545bb50c9791e17f59071330acc49a23e.js';
const path=join(base,'js',FILE);
let s=readFileSync(path,'utf8');
const anchor="    if(tx.phase==='return' && b.gmlis_dead) {\n      // Native ball alarm will complete the play.\n    }";
if(s.includes('rbFairCatchDone'))throw Error('Fair catch patch already applied');
if(s.split(anchor).length!==2)throw Error('Fair catch anchor changed in live punt file');
const added=`    if(tx.phase==='return' && tx.rbFairCatch && !tx.rbFairCatchDone) {
      // User signaled a fair catch while this punt was in flight. End the play
      // at the catch spot through the same possession/spot transaction used by
      // a normal dead-ball return, with no return yardage.
      var rbFcReturner=tx.ballCarrier||first(b.gmlholder);
      if(rbFcReturner && tx.returnPlayers && tx.returnPlayers.indexOf(rbFcReturner)>=0) {
        tx.rbFairCatchDone=true;
        rbFcReturner.gmljforce=0;
        b.gmlxdead=rbFcReturner.x;
        b.gmlydead=rbFcReturner.y;
        if(cont.alarm)cont.alarm[0]=0;
        spot(cont,null,tx);
        return;
      }
    }
${anchor}`;
s=s.replace(anchor,()=>added);
writeFileSync(path,s);
console.log('Patched live punt file for fair catch.');
