import {existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
const game=process.argv[2];if(!game)throw Error('Game directory required');
const dir=join(game,'js','historical-draft-cfb'),indexFile=join(dir,'index.json');
if(!existsSync(indexFile))throw Error('Missing historical draft class index: '+indexFile);
const index=JSON.parse(readFileSync(indexFile,'utf8'));
if(index.version!==1||!index.years)throw Error('Invalid historical draft class index');
const POS=new Set(['QB','RB','WR','TE','OL','DL','OLB','MLB','DB','S','K','P']);
let totalPlayers=0,totalSchools=0;
for(let year=1998;year<=2025;year++){
 const row=index.years[String(year)],file=join(dir,'cfb-class-'+year+'.json');
 if(!row||!existsSync(file))throw Error('Missing historical draft class for '+year);
 if(row.schools<16||row.players<260)throw Error('Short historical draft class for '+year+': '+JSON.stringify(row));
 const data=JSON.parse(readFileSync(file,'utf8'));
 if(data.version!==1||data.year!==year||!Array.isArray(data.schools))throw Error('Invalid class file '+year);
 let count=0;
 for(const school of data.schools){
  if(!Number.isInteger(school.uid)||!school.name||!/^https:\/\//.test(String(school.source))||!['p4','g5','fcs','d2'].includes(school.level))
   throw Error('Invalid school metadata in '+year+': '+school.name);
  if(!Array.isArray(school.players)||!school.players.length)throw Error('Empty school in '+year+': '+school.name);
  for(const p of school.players){
   if(!Array.isArray(p)||p.length!==4||typeof p[0]!=='string'||!p[0]||typeof p[1]!=='string'||!p[1]||!POS.has(p[2])||!Number.isInteger(p[3])||p[3]<20||p[3]>24)
    throw Error('Invalid player row in '+year+' '+school.name+': '+JSON.stringify(p));
   count++;
  }
 }
 if(count!==row.players)throw Error('Player count mismatch for '+year+': '+count+' vs '+row.players);
 totalPlayers+=count;totalSchools+=data.schools.length;
}
const classOf=year=>JSON.parse(readFileSync(join(dir,'cfb-class-'+year+'.json'),'utf8'));
const has=(data,school,last)=>data.schools.some(s=>s.name.includes(school)&&s.players.some(p=>p[1]===last));
if(!has(classOf(2002),'Florida','Grossman'))throw Error('Verified 2002 Florida player missing from class');
if(!has(classOf(2004),'Michigan','Edwards'))throw Error('Verified 2004 Michigan player missing from class');
if(!existsSync(join(game,'js','expansion-historical-college-draft.js')))throw Error('Missing historical college draft runtime script');
const html=readFileSync(join(game,'index.html'),'utf8');
if(!html.includes('js/expansion-historical-college-draft.js'))throw Error('Historical college draft runtime script not injected');
const pro=readFileSync(join(game,'js','p832948bb49b860bad2df2547dda42c88f6702c0d5739977782b68e41fda5b86c.js'),'utf8');
if(!pro.includes('rbuHistoricalDraft.apply(list, m, state)'))throw Error('Pro league historical draft overlay is not patched');
console.log('Historical college draft classes verified:',Object.keys(index.years).length,'seasons,',totalSchools,'school-seasons,',totalPlayers,'upperclassmen; 2002 and 2004 sourced players present.');
