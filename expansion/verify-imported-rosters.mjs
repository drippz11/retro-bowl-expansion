import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const index=process.argv[2];if(!index)throw Error('Historical index path required');
const root={};const load=f=>runInNewContext(readFileSync(f,'utf8'),{window:root});
load(index);load(new URL('./appearance.js',import.meta.url));load(new URL('./imported-rosters.js',import.meta.url));load(new URL('./historical-exhibition.js',import.meta.url));
let count=0;const years=new Set(),audit=[];
for(const uid of Object.keys(root.RBUImportedRosterIndex)){
 const packs=root.RBUImportedRosters.available(Number(uid));
 assert.equal(new Set(packs.map(p=>p.year)).size,packs.length);
 for(const p of packs){
  const validated=root.RBUHistoricalExhibition.validate(p);assert.equal(validated.players.length,24);
  assert.equal(new Set(validated.players.map(v=>[v.skin,v.face_y,v.face_x].join(':'))).size,24);
  assert.equal(new Set(p.players.map(v=>v.id)).size,24);
  audit.push({team:validated.teamName,year:validated.year,players:validated.players.map((v,i)=>({id:p.players[i].id,name:v.name,appearance:v}))});
  years.add(p.year);count++;
 }
}
assert.ok(count>=1087,'Previous published coverage must not shrink');for(const y of [2006,2007,2008])assert.ok(years.has(y),'Official Division II archive seasons missing');for(let y=2020;y<=2025;y++)assert.ok(years.has(y));assert.ok(years.size>6,'No older season added');
const report=root.RBUAppearance.audit(audit);
assert.equal(report.ok,true,'Duplicate portraits in imported historical rosters: '+JSON.stringify(report.duplicates.slice(0,5)));
assert.equal(report.players,count*24);
console.log('Validated',count,'imported historical lineups and distinct portraits; seasons',Array.from(years).sort().join(', '));
console.log('Appearance audit: players',report.players,'quality',JSON.stringify(report.quality),'duplicate rosters',report.duplicates.length);
