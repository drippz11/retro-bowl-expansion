import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const base=process.argv[2]; if(!base) throw Error('Game folder required');
function patch(file,edits){const p=join(base,'js',file+'.js');let s=readFileSync(p,'utf8');for(const [a,b] of edits){if(s.split(a).length!==2)throw Error('Anchor changed: '+a.slice(0,80));s=s.replace(a,b);}writeFileSync(p,s);}
patch('p4cb33e51cdc912fe29c0f99323ded7ba93eb1d1754cabf1c5a79df75d0e432dd',[
 ["      m.gmlop_difficulty = 2; // Old Dynamic saves migrate to Medium.\n      return 2;",
  "      m.gmlop_difficulty = 4; // Default to Heisman.\n      return 4;"]
]);
// franchise match default difficulty
const f='p2155fe67800f4efef76dfe8cffc3e0fef8fa26653034171126ad3221e03e9eff';
let s=readFileSync(join(base,'js',f+'.js'),'utf8');
s=s.replace('d.set(s.difficulty??2);','d.set(s.difficulty??4);');
writeFileSync(join(base,'js',f+'.js'),s);
console.log('done');
