import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {replaceOnce,isMain} from './patch-utils.mjs';

// Name typing: the letters sit where they do on a phone keyboard.
// The native on-screen keyboard keeps its digit row, backspace, shift, space and enter keys:
// every row takes 13 key slots (the game's keyboard width).
export const NAME_ROWS=Object.freeze(['QWERTYUIOP','ASDFGHJKL',"-ZXCVBNM'"]);
export const NATIVE_LAYOUT='0123456789\b\\nQWERTYUIOP!/*\\n⇧ASDFGHJKL,.-\\nZXCVBNM \\r';
const OLD_NATIVE_LAYOUT='0123456789\b\\nABCDEFGHIJKLM\\nNOPQRSTUVWXYZ\\n!/*⇧ ,.-\\r';

const NAME_KEYS_OLD=
`    "ABCDEFGHIJKLMNOPQRSTUVWXYZ-' ".split('').forEach(function(c,i){
      out+=H.button(c===' '?'SPACE':c,12+46*(i%10),76+38*Math.floor(i/10),c===' '?88:42,34,
        function(){set(n+(n&&!/[ '-]$/.test(n)?c.toLowerCase():c));},'j-tab');
    });`;
const NAME_KEYS_NEW=
`    ${JSON.stringify(NAME_ROWS)}.forEach(function(row,r){
      row.split('').forEach(function(c,i){
        out+=H.button(c,(r?35:12)+46*i,76+38*r,42,34,function(){set(n+(n&&!/[ '-]$/.test(n)?c.toLowerCase():c));},'j-tab');
      });
    });
    out+=H.button('SPACE',150,192,134,34,n&&!/ $/.test(n)?function(){set(n+' ');}:null,'j-tab');`;

export function patchNamePage(source){
  let out=replaceOnce(source,NAME_KEYS_OLD,NAME_KEYS_NEW,'name page keys');
  out=replaceOnce(out,
    "H.button('CLEAR',12,192,137,34,function(){set('');},'j-flat')+H.button('ERASE',153,192,154,34,function(){set(n.slice(0,-1));})+",
    "H.button('CLEAR',12,192,134,34,function(){set('');},'j-flat')+H.button('ERASE',288,192,88,34,function(){set(n.slice(0,-1));})+",
    'name page erase button');
  out=replaceOnce(out,
    "H.button('DONE',311,192,157,34,n.trim()?",
    "H.button('DONE',380,192,88,34,n.trim()?",
    'name page done button');
  return out;
}

export function patchNativeKeyboard(source){
  return replaceOnce(source,OLD_NATIVE_LAYOUT,NATIVE_LAYOUT,'native keyboard');
}

const FILES={
  namePage:['pc640f446dd2e05921fc9ef41edea06a0ea1b7fd68dbff76b0159a95ac8e06295',patchNamePage],
  keyboard:['p797e7dd6b3258113143cb5c05b855c3a5586fbffad568d4c4b0789d99ab3fc98',patchNativeKeyboard]
};

if(isMain(import.meta.url)){
  const base=process.argv[2];if(!base)throw Error('Game folder required');
  for(const [label,[file,patch]] of Object.entries(FILES)){
    const path=join(base,'js',file+'.js');
    const source=readFileSync(path,'utf8');
    const changed=patch(source);
    if(changed===source)throw Error(label+': no changes made');
    writeFileSync(path,changed);
  }
  console.log('QWERTY name keyboard patched');
}
