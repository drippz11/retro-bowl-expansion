import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
const src=f=>readFileSync(new URL('./'+f,import.meta.url),'utf8');
function load(files,extra={}){
 const store=new Map();
 const localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
 const root={localStorage,...extra};
 for(const f of files)runInNewContext(src(f),{window:root});
 return {root,store};
}
const slots='QB RB WR WR WR TE OL OL OL OL OL DL DL DL DL OLB OLB MLB DB DB S S K P'.split(' ');
function team(prefix){return slots.map((pos,i)=>[prefix+'-'+i,'Player'+i,'Name'+i,22]);}

test('college appearance allocation is distinct per roster and keyed by stable player ID',()=>{
 const {root}=load(['appearance.js']);
 const a=root.RBUAppearance;
 const ids=Array.from({length:40},(_,i)=>'cfbd:'+(1000+i*17));
 const one=a.allocate(ids.map(id=>({id})),{kind:'college'});
 assert.equal(one.size,40);
 assert.equal(new Set([...one.values()].map(x=>a.visibleKey('college',x))).size,40);
 for(const x of one.values()){assert.equal(x.face_set,1);assert.equal(x.quality,'fallback');assert.ok(x.skin>=0&&x.skin<=2);assert.ok(x.face_x>=0&&x.face_x<8);}
 // Same player on two different teams with no collision keeps the same face.
 const a1=a.allocate([{id:'cfbd:555'},{id:'cfbd:9001'}],{kind:'college'});
 const a2=a.allocate([{id:'cfbd:555'},{id:'cfbd:7777'}],{kind:'college'});
 assert.equal(a.visibleKey('college',a1.get('cfbd:555')),a.visibleKey('college',a2.get('cfbd:555')));
 // Mixed authored slots are respected.
 const used=[a.visibleKey('college',a1.get('cfbd:555'))];
 const again=a.allocate([{id:'cfbd:555'}],{kind:'college',used});
 assert.notEqual(a.visibleKey('college',again.get('cfbd:555')),used[0]);
});

test('historical NFL opening uses distinct native portraits per club and keeps them across seasons',()=>{
 const {root}=load(['appearance.js','nfl-history.js']);
 const years={};
 for(const y of [2004,2005]){
  years[y]=Array.from({length:32},(_,t)=>team('nfl-'+y+'-'+t));
  // The same 24 stable players on club 0 in both seasons.
  if(y===2005)years[y][0]=team('nfl-2004-0');
 }
 root.RBUNFLRosterIndex=years;
 const a=root.RBUNFLHistory.opening(2004),b=root.RBUNFLHistory.opening(2005);
 assert.ok(a&&b);assert.equal(a.length,32);
 for(const roster of a){
  assert.equal(roster.length,24);
  assert.equal(new Set(roster.map(p=>p.portrait)).size,24);
  assert.ok(roster.every(p=>Number.isInteger(p.portrait)&&p.portrait>=0&&p.portrait<96));
  assert.ok(roster.every(p=>p.appearanceQuality==='fallback'));
 }
 assert.equal(JSON.stringify(a[0].map(p=>p.portrait)),JSON.stringify(b[0].map(p=>p.portrait)));
});

test('appearance overrides persist separately and reset to the fallback face',()=>{
 const {root,store}=load(['appearance.js']);
 const a=root.RBUAppearance,id='cfbd:42';
 const base=a.appearanceFor(id);
 assert.equal(a.setOverride(id,{skin:1,face_x:3,face_y:0,face_set:1}),true);
 const edited=a.appearanceFor(id);
 assert.equal(edited.face_x,3);assert.equal(edited.skin,1);assert.equal(edited.quality,'approximate');assert.equal(edited.overridden,true);
 assert.equal(a.setOverride(id,{skin:9,face_x:99}),false);
 const kept=a.appearanceFor(id);assert.equal(kept.skin,1);assert.equal(kept.face_x,3);
 const stored=JSON.parse(store.get('rb_expansion_appearance_v1'));assert.ok(stored[id]);
 assert.equal(a.resetOverride(id),true);
 assert.deepEqual(Boolean(a.appearanceFor(id).overridden),false);
 assert.deepEqual(a.appearanceFor(id).face_x,base.face_x);
 // NFL override uses native portrait index.
 assert.equal(a.setOverride('nfl:00-0034857',{kind:'nfl',portrait:64,quality:'verified'}),true);
 const nfl=a.appearanceFor('nfl:00-0034857',{kind:'nfl'});
 assert.equal(nfl.portrait,64);assert.equal(nfl.skin,1);assert.equal(nfl.quality,'verified');
});

test('duplicate portrait audit finds repeated visible faces and counts quality classes',()=>{
 const {root}=load(['appearance.js']);
 const a=root.RBUAppearance;
 const r=a.allocate([{id:'x1'},{id:'x2'},{id:'x3'}],{kind:'college'});
 const players=[...r].map(([id,face],i)=>({id,name:'P'+i,appearance:face}));
 players[1].appearance={...players[0].appearance};
 players[2].appearance={...players[2].appearance,quality:'verified'};
 const report=a.audit([{team:'Test',year:2025,players}]);
 assert.equal(report.ok,false);assert.equal(report.duplicates.length,1);assert.deepEqual(Array.from(report.duplicates[0].players),['P0','P1']);
 assert.deepEqual({...report.quality},{verified:1,approximate:0,fallback:2});
});

test('imported college packs reuse the registry and stable IDs',()=>{
 const {root}=load(['appearance.js','historical-exhibition.js']);
 const base=src('imported-rosters.js');
 // Build two valid imported packs through the same validator via curated packs:
 // use the real historical roster shape with imported origin, no portrait field.
 const packFor=(uid,year,ids)=>({version:1,year,teamUid:uid,teamName:'Imported '+uid,coverage:'historical',imported:true,
  players:slots.map((pos,i)=>({id:ids[i],pos,first:'First'+i,last:'Last'+i,age:21,origin:'historical',source:'https://example.org/roster',ratings:{speed:5,strength:5,skill:5,stamina:5}}))});
 const ids=Array.from({length:24},(_,i)=>'cfbd:'+(500+i*31));
 const one=root.RBUHistoricalExhibition.validate(packFor(1000,2024,ids));
 const two=root.RBUHistoricalExhibition.validate(packFor(1001,2025,ids));
 assert.equal(new Set(one.players.map(p=>[p.skin,p.face_y,p.face_x].join(':'))).size,24);
 assert.equal(JSON.stringify(one.players.map(p=>[p.skin,p.face_y,p.face_x])),JSON.stringify(two.players.map(p=>[p.skin,p.face_y,p.face_x])));
 root.RBUAppearance.setOverride(ids[0],{skin:2,face_x:7,face_y:2,face_set:1});
 const edited=root.RBUHistoricalExhibition.validate(packFor(1000,2024,ids));
 assert.equal(edited.players[0].skin,2);assert.equal(edited.players[0].face_x,7);assert.equal(edited.players[0].face_y,2);
 assert.ok(base.length>0);
});
