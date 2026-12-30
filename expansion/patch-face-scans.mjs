import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const base=process.argv[2];if(!base)throw Error('Game directory required');
const file=join(base,'js','pbd1cf27f623bed656246a639bb73b19b48136b5698a1e05e69232bfe7d92d2f3.js');
let s=readFileSync(file,'utf8');
function replace(a,b){if(s.split(a).length!==2)throw Error('Face scan patch anchor changed: '+a.slice(0,100));s=s.replace(a,b);}
// Hand off ids without a supplied bitmap to the expansion generator, keeping the
// real upstream PNG scans untouched and keeping lazy sprite_add/caching.
replace('  function spriteFor(id,base){\n    var image=paths[id];\n    if(!image)return base;',
  '  function spriteFor(id,base,map){\n    var image=paths[id];\n    if(!image)return root.RBUFaceScans&&root.RBUFaceScans.spriteFor?root.RBUFaceScans.spriteFor(id,base,map):base;');
replace('try{return spriteFor(nativeId(map),generic);}catch(_){return generic;}',
  'try{return spriteFor(nativeId(map),generic,map);}catch(_){return generic;}');
writeFileSync(file,s);
