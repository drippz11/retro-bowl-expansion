import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const base=process.argv[2];if(!base)throw Error('Game directory required');
function patch(file,edits){
 const path=join(base,'js',file+'.js');let s=readFileSync(path,'utf8');
 for(const [from,to,count=1] of edits){
  const found=s.split(from).length-1;
  if(found!==count)throw Error('Branding anchor changed ('+found+'/'+count+'): '+from.slice(0,90));
  s=s.split(from).join(to);
 }
 writeFileSync(path,s);
}
patch('pe0e54eff250a5d42da8022798f1ddd9adffde582fcc2f844d3fb23cce2d2032d',[
 ["' - Retro Bowl Ultimate by Jaxson Bunch - Discord: discord.gg/yh7SQ77Snf - Original Ultimate by TFM - Base game by New Star Games - '","' - Retro Bowl Expansion by Drippz 11 - Based on Retro Bowl Ultimate by Jaxson Bunch and the original mod by TFM - Base game by New Star Games - '"]
]);
patch('p64fc5dd02e3276136c8640fb910f773e523a8b04bd4ae4e7c8c26867c9d663ad',[
 ["'Welcome to Retro Bowl Ultimate!","'Welcome to Retro Bowl Expansion!"]
]);
patch('p797e7dd6b3258113143cb5c05b855c3a5586fbffad568d4c4b0789d99ab3fc98',[
 ['"Retro Bowl Ultimate by Jaxson Bunch - Discord discord.gg/yh7SQ77Snf - Original Ultimate by TFM - Base game New Star Games - "','"Retro Bowl Expansion by Drippz 11 - Based on Retro Bowl Ultimate by Jaxson Bunch - Original mod by TFM - Base game by New Star Games - "'],
 ["\"Taz's Retro Bowl Ultimate\"","\"Retro Bowl Expansion\"",2]
]);
patch('pc66f8e715fdfd1751edd375cd7ff425320684beb346ef1736a1c20c62aa53ee2',[
 ['const title = "Retro Bowl Ultimate", shortTitle = "RB ULTIMATE";','const title = "Retro Bowl Expansion", shortTitle = "RBE";']
]);
