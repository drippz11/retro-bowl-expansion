import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export function replaceOnce(source,from,to,label){
  const count=source.split(from).length-1;
  if(count!==1)throw Error(label+': anchor changed ('+count+' matches)');
  return source.replace(from,()=>to);
}

export function isMain(metaUrl){
  return !!process.argv[1]&&resolve(process.argv[1])===fileURLToPath(metaUrl);
}
