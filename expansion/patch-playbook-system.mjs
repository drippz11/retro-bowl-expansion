import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const base=process.argv[2];if(!base)throw Error('Game directory required');
const candidates=['p797e7dd6b3258113143cb5c05b855c3a5586fbffad568d4c4b0789d99ab3fc98.js'];
for(const file of candidates){
 const path=join(base,'js',file);
 let s=readFileSync(path,'utf8');
 const anchor='  passChance: function (down, distance) {';
 if(s.split(anchor).length!==2)throw Error('Playbook passChance anchor changed');
 s=s.replace(anchor,`  passChance: function (down, distance, cont) {
    if (typeof window !== "undefined" && window.RBUPlaybooks) {
      var rbuCall = window.RBUPlaybooks.situation(cont, down, distance);
      if (rbuCall && Number.isFinite(rbuCall.passChance)) return rbuCall.passChance;
    }`);
 s=s.replace('var normal=this.passChance(cont.gmldown,cont.gmlyards);','var normal=this.passChance(cont.gmldown,cont.gmlyards,cont);');
 writeFileSync(path,s);
}
