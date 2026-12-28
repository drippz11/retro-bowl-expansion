import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export function patchNativeVersion(source,release){
 if(typeof release!=='string'||!/^\d+\.\d+(?:\.\d+)?$/.test(release))throw Error('Invalid expansion release');
 const start=source.indexOf('function gml_Script_s_get_gm_version');
 const end=source.indexOf('\nfunction ',start+1);
 if(start<0||end<0)throw Error('Native version function not found');
 const block=source.slice(start,end);
 const matches=block.match(/return\s+"[^"]+"\s*;/g)||[];
 if(matches.length!==1)throw Error('Unexpected native version function');
 return source.slice(0,start)+block.replace(matches[0],'return '+JSON.stringify(release)+';')+source.slice(end);
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 const base=process.argv[2];if(!base)throw Error('Game directory required');
 const release=process.env.EXPANSION_RELEASE||'0.1';
 const path=join(base,'js/p797e7dd6b3258113143cb5c05b855c3a5586fbffad568d4c4b0789d99ab3fc98.js');
 writeFileSync(path,patchNativeVersion(readFileSync(path,'utf8'),release));
}
