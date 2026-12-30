import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const target=process.argv[2];if(!target)throw Error('Provide game JS directory');
const read=name=>JSON.parse(readFileSync(new URL('./data/nfl-era-'+name+'.json',import.meta.url),'utf8'));
const schedules=read('schedules'),drafts=read('drafts');
for(const data of [schedules,drafts]){
 if(data.version!==1||data.license!=='CC-BY-4.0'||!/^https:\/\/github\.com\/nflverse\/nflverse-data\/releases\/download\//.test(data.source)||! /^[0-9a-f]{64}$/.test(data.sourceSha256)||Object.keys(data.seasons||{}).length!==25)throw Error('Invalid historical data snapshot');
}
writeFileSync(join(target,'expansion-nfl-era-pack.js'),'/* Factual nflverse data snapshot; CC BY 4.0. Source and SHA-256 in each manifest. */\nwindow.RBUNFLEraSchedulePack='+JSON.stringify(schedules)+';\nwindow.RBUNFLEraDraftPack='+JSON.stringify(drafts)+';\n');
