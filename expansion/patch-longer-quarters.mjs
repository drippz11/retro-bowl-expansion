import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {replaceOnce,isMain} from './patch-utils.mjs';

// Quarter lengths of 1, 2, 3, 5, 7, 10, 12 and 15 minutes. The game stores minutes minus two.
export const MATCH_LENGTHS=Object.freeze([-1,0,1,3,5,8,10,13]);
const LIST='['+MATCH_LENGTHS.join(', ')+']';

export function patchSettings(source){
  let out=replaceOnce(source,
    'var MATCH_LENGTHS = Object.freeze([-1, 0, 1, 3]);',
    'var MATCH_LENGTHS = Object.freeze('+LIST+');',
    'match length list');
  out=replaceOnce(out,
    '        if (button && map != null && Number(root.ds_map_find_value(map, "exh_op_matchlength")) === 3)\n          button.gmltext = "5 Mins";',
    '        var exhibitLength = map != null ? Number(root.ds_map_find_value(map, "exh_op_matchlength")) : NaN;\n        if (button && map != null && exhibitLength >= 3)\n          button.gmltext = (2 + exhibitLength) + " Mins";',
    'exhibition quarter label');
  out=replaceOnce(out,
    '    if (page === 0 && Number(master()?.gmlop_matchlength) === 3) {\n      var quarters = inst(100301);\n      if (quarters) quarters.gmltext = "5 Mins";\n    }',
    '    var matchLength = Number(master()?.gmlop_matchlength);\n    if (page === 0 && matchLength >= 3) {\n      var quarters = inst(100301);\n      if (quarters) quarters.gmltext = (2 + matchLength) + " Mins";\n    }',
    'options quarter label');
  return out;
}

export function patchMoraleScale(source){
  return replaceOnce(source,
    'return l === -1 ? 1.33 : l === 1 ? 0.66 : l === 3 ? 2 / 5 : 1;',
    'return l === -1 ? 1.33 : l === 1 ? 0.66 : l >= 3 ? 2 / (2 + l) : 1;',
    'morale length scale');
}

export function patchFranchiseValidation(source){
  return replaceOnce(source,
    '[-1,0,1,3].includes(s.matchLength)',
    LIST+'.includes(s.matchLength)',
    'franchise save validation');
}

const FILES={
  settings:['pdc8d152e984f876c2244089c26c62ee91ab90c091928a7b68ec3bf76bda0e9ae',patchSettings],
  morale:['pd12eebba77014649d8876d25c0d54db586f2b87635d0d6c0f12d77939b0ded22',patchMoraleScale],
  franchise:['pb7bd4e3a3472db13b75d214aa17f53f420e711eb70e6bb3d8d9df99cff424289',patchFranchiseValidation]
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
  console.log('Longer quarter lengths patched');
}
