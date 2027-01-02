import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {join} from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
const dir=process.env.RBU_GAME_DIR;
const code=readFileSync(new URL('./historical-college-draft.js',import.meta.url),'utf8');
function context(options={}){
 const root={
  RBC27CoachMode:{historicalYear:()=>options.start??2026},
  RBC27:{value:()=>undefined},
  RBC27ProLeagueCore:{prospect(src){
   const clamp=(v)=>Math.max(1,Math.min(10,Math.round(v)));
   const now=['skill','strength','speed','stamina'].map(k=>clamp(src[k]));
   const drop=2,pdrop=1,bars=now.map(v=>Math.max(1,v-drop));
   const max=['maxSkill','maxStrength','maxSpeed','maxStamina'].map((k,i)=>Math.max(bars[i],Math.min(10,clamp(src[k])-pdrop)));
   const all=bars.concat(max);
   return {name:src.name,pos:src.pos,age:Math.max(21,Math.min(23,Math.round(src.age))),skin:src.skin,bars:all,
    ovr:Math.min(99,Math.round(45+(bars[0]+bars[1]+bars[3])/.55)),
    nflPotential:Math.min(99,Math.round(45+(max[0]+max[1]+max[3])/.55)),
    college:{school:src.school,uid:src.uid,ref:src.ref,stars:src.stars,level:src.level,mine:false,round:0}};
  }}
 };
 if(options.fetch)root.fetch=options.fetch;
 runInNewContext(code,{window:root});
 return root;
}
const classData=(year=2002)=>({version:1,year:year,schools:[
 {uid:1,name:'Florida',level:'p4',source:'https://example.test/florida-'+year,players:[['Rex','Grossman','QB',20],['Low','Age','QB',19],['Bad','Position','XX',21]]},
 {uid:2,name:'Duke',level:'acc',source:'ftp://example.test/duke-'+year,players:[['Shawn','Johnson','DL',21]]}
]});
test('calendar class year follows the Coach Mode start year, not the engine year',()=>{
 const root=context(),H=root.RBUHistoricalCollegeDraft;
 assert.equal(H.MIN_YEAR,1998);assert.equal(H.MAX_YEAR,2025);
 assert.equal(H.startYear({gmlyear:1},{rbHistoricalStartYear:2002}),2002);
 assert.equal(H.classYear({gmlyear:1},{rbHistoricalStartYear:2002}),2002);
 assert.equal(H.classYear({gmlyear:2},{rbHistoricalStartYear:2002}),2003);
 assert.equal(H.classYear({gmlyear:24},{rbHistoricalStartYear:2002}),2025);
 assert.equal(H.calendarYear({gmlyear:1},{rbHistoricalStartYear:2002},24),2025);
 assert.equal(H.calendarYear({gmlyear:1},{rbHistoricalStartYear:2002},25),null);
 assert.equal(H.classYear({gmlyear:25},{rbHistoricalStartYear:2002}),null);
 assert.equal(H.classYear({gmlyear:1},{rbHistoricalStartYear:1998}),1998);
 assert.equal(H.classYear({gmlyear:2},{rbHistoricalStartYear:1998}),1999);
 // College Coach Mode saves have no NFL state start field yet.
 assert.equal(H.classYear({gmlyear:3},{}),null);
 root.RBC27CoachMode.historicalYear=()=>2002;
 assert.equal(H.classYear({gmlyear:3},{}),2004);
 assert.equal(H.classYear({gmlyear:1},{rbHistoricalStartYear:2026}),null);
 assert.equal(H.classYear({gmlyear:1},{}),2002);
 assert.equal(root.RBUHistoricalCollegeDraft.dataUrl(2002),'js/historical-draft-cfb/cfb-class-2002.json');
});
test('real class data loads as historical upperclassmen with stable person refs',()=>{
 const root=context(),H=root.RBUHistoricalCollegeDraft;
 const clean=H.ingest(2002,classData(2002));
 assert.equal(clean.schools.length,2);
 const real=H.prospects(2002);
 assert.equal(real.length,2);
 const qb=real.find(p=>p.name==='Rex Grossman');
 assert.ok(qb);
 assert.equal(qb.pos,'QB');assert.equal(qb.college.school,'Florida');assert.equal(qb.college.uid,1);
 assert.equal(qb.college.ref,'histcfb:1:rexgrossman');assert.equal(qb.college.classYear,2002);
 assert.equal(qb.college.source,'https://example.test/florida-2002');assert.equal(qb.college.historical,true);
 assert.equal(qb.college.openingRoster,true);assert.equal(qb.college.recordAge,20);
 assert.ok(qb.age>=21&&qb.age<=23);assert.equal(qb.bars.length,8);assert.ok(qb.bars.every(v=>v>=1&&v<=10));
 const duke=real.find(p=>p.name==='Shawn Johnson');
 assert.equal(duke.college.source,'');assert.equal(duke.college.level,'g5');
 assert.throws(()=>H.ingest(2002,{version:1,year:2003,schools:classData(2002).schools}),/invalid file/);
 assert.throws(()=>H.ingest(2002,{version:1,year:2002,schools:[]}),/no sourced players/);
 H.ingest(2003,classData(2003));
 assert.equal(H.prospects(2003).find(p=>p.name==='Rex Grossman').college.ref,qb.college.ref);
});
test('historical prospects lead the board and replace duplicate native players',()=>{
 const root=context(),H=root.RBUHistoricalCollegeDraft;
 H.ingest(2002,classData(2002));
 const native=[
  {name:'Rex Grossman',pos:'QB',college:{uid:1,ref:'native-1',openingRoster:true}},
  {name:'Other Player',pos:'WR',college:{uid:1,ref:'native-2'}},
  {name:'Rex Grossman',pos:'QB',college:{uid:99,ref:'native-3'}}
 ];
 const result=H.merge(native,{gmlyear:1},{rbHistoricalStartYear:2002});
 assert.equal(result.available,true);assert.equal(result.year,2002);assert.equal(result.added,2);
 assert.ok(result.list.some(p=>p.name==='Rex Grossman'&&p.college.uid===1&&p.college.historical));
 assert.ok(!result.list.some(p=>p.college.ref==='native-1'),'native duplicate removed');
 assert.ok(result.list.some(p=>p.college.ref==='native-2'),'other school/name kept');
 assert.ok(result.list.some(p=>p.college.ref==='native-3'),'same name at another school kept');
 assert.deepEqual(H.apply(native,{gmlyear:1},{rbHistoricalStartYear:2002}),result.list);
 assert.equal(H.merge(native,{gmlyear:1},{}).list,native,'no historical start leaves native class');
 assert.equal(H.merge(native,{gmlyear:1},{rbHistoricalStartYear:2026}).list,native,'year 2026 uses native class');
 // Missing class (not loaded) leaves native players unchanged.
 assert.equal(H.merge(native,{gmlyear:1},{rbHistoricalStartYear:1998}).list,native);
});
test('class loader caches the JSON, announces readiness, and tolerates network errors',async()=>{
 let calls=0;
 const root=context({fetch:async(url)=>{calls++;assert.equal(url,'js/historical-draft-cfb/cfb-class-2002.json');return {ok:true,status:200,json:async()=>classData(2002)};}});
 const H=root.RBUHistoricalCollegeDraft,seen=[];
 H.onReady(event=>seen.push(event.year));
 assert.equal(H.loaded(2002),null);
 const [a,b]=await Promise.all([H.ensure(2002),H.ensure(2002)]);
 assert.equal(calls,1);assert.equal(a.year,2002);assert.equal(b,a);
 assert.equal(H.status(2002),'ready');assert.equal(H.loaded(2002),a);
 assert.deepEqual(seen,[2002]);assert.equal((await H.ensure(2002)).year,2002);assert.equal(calls,1);
 assert.equal(await H.ensure(1997),null);assert.equal(await H.ensure(2026),null);
 const failed=context({fetch:async()=>({ok:false,status:404})});
 assert.equal(await failed.RBUHistoricalCollegeDraft.ensure(2004),null);
 assert.equal(failed.RBUHistoricalCollegeDraft.status(2004),'unavailable');
 assert.equal(failed.RBUHistoricalCollegeDraft.loaded(2004),null);
 const bad=context({fetch:async()=>({ok:true,status:200,json:async()=>({version:1,year:2005,schools:[]})})});
 assert.equal(await bad.RBUHistoricalCollegeDraft.ensure(2005),null,'invalid class JSON is handled as unavailable');
 assert.equal(bad.RBUHistoricalCollegeDraft.status(2005),'unavailable');
 const offline=context();
 assert.equal(await offline.RBUHistoricalCollegeDraft.ensure(2006),null,'missing fetch is handled as unavailable');
 assert.equal(offline.RBUHistoricalCollegeDraft.status(2006),'unavailable');
});
test('generated historical class files cover every supported start year',{skip:!dir},()=>{
 const root=context();
 const H=root.RBUHistoricalCollegeDraft;
 const index=JSON.parse(readFileSync(join(dir,'js','historical-draft-cfb','index.json'),'utf8'));
 for(let year=1998;year<=2025;year++){
  const row=index.years[String(year)];
  assert.ok(row&&row.schools>=16&&row.players>=260,'year '+year+' has a full real class');
  const data=JSON.parse(readFileSync(join(dir,'js','historical-draft-cfb','cfb-class-'+year+'.json'),'utf8'));
  H.ingest(year,data);
  assert.ok(H.prospects(year).length>=260,'year '+year+' builds a full class');
  const board=H.board(year);
  assert.equal(board.length,260,'year '+year+' has a full 260-player board');
  const counts={};for(const p of board)counts[p.pos]=(counts[p.pos]||0)+1;
  assert.ok(counts.QB>=16,'year '+year+' board includes quarterbacks');
  assert.ok(counts.RB>=20&&counts.WR>=30&&counts.DL>=35&&counts.OL>=30&&counts.DB>=25,'year '+year+' board is position-balanced');
 }
 const names=year=>new Set(H.prospects(year).map(p=>p.name));
 assert.ok(['Rex Grossman'].some(n=>names(2002).has(n)),'2002 class contains a sourced Florida player');
 assert.ok(['Braylon Edwards'].some(n=>names(2004).has(n)),'2004 class contains a sourced Michigan player');
 assert.ok(H.board(2002).some(p=>p.pos==='QB'),'2002 balanced board includes quarterbacks');
 assert.ok(H.board(2002).some(p=>p.pos==='WR')&&H.board(2002).some(p=>p.pos==='RB'),'2002 balanced board includes skill positions');
});
test('patched pro league loads, merges, redraws and labels the historical class',{skip:!dir},()=>{
 const s=readFileSync(join(dir,'js','p832948bb49b860bad2df2547dda42c88f6702c0d5739977782b68e41fda5b86c.js'),'utf8');
 assert.ok(s.includes('/* RBUHistoricalCollegeDraft */'));
 assert.ok(s.includes('root.RBUHistoricalCollegeDraft?.ensureFor?.(cur, state);'));
 assert.ok(s.includes('list = rbuHistoricalDraft.apply(list, m, state) || list;'));
 assert.ok(s.includes("root.addEventListener('rbu-historical-college-class'"));
 assert.ok(s.includes("var rbuChipYear = root.RBUHistoricalCollegeDraft?.calendarYear?.(m, state, rbuCollegeSeason);"));
 assert.ok(s.includes("rbuBoardYear = root.RBUHistoricalCollegeDraft?.calendarYear?.(m, state, rbuCollegeSeason);"));
 assert.ok(s.includes('SOURCED ROSTERS &middot; ESTIMATED RATINGS &middot; PARTIAL COVERAGE'));
 assert.ok(s.includes("'COLLEGE YEAR ' + (rbuBoardYear || b.year) + ' CLASS &middot; '"));
 const index=readFileSync(join(dir,'index.html'),'utf8');
 assert.ok(index.includes('js/expansion-historical-college-draft.js'));
});
