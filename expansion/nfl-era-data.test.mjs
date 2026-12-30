import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=f=>readFileSync(new URL('./'+f,import.meta.url),'utf8');
function setup(){
 const root={RBUNFLEraSchedulePack:JSON.parse(read('data/nfl-era-schedules.json')),RBUNFLEraDraftPack:JSON.parse(read('data/nfl-era-drafts.json'))};
 runInNewContext(read('nfl-era-data.js'),{window:root});
 return {root,api:root.RBUNFLEraData};
}
test('all 25 seasons have source-attributed fixtures and draft records',()=>{
 const {root,api}=setup();
 let games=0,drafts=0;
 for(let y=2002;y<=2026;y++){
  const c=api.coverage(y);assert.ok(c.regular>=256);assert.ok(c.draft>=250);
  games+=c.regular+c.postseason;drafts+=c.draft;
 }
 assert.equal(games,6771);assert.equal(drafts,6401);
 assert.equal(root.RBUNFLEraSchedulePack.license,'CC-BY-4.0');
 assert.match(root.RBUNFLEraDraftPack.sourceSha256,/^[a-f0-9]{64}$/);
});
test('true historical fixture counts, relocated teams and known draft records',()=>{
 const {api}=setup();
 assert.equal(api.coverage(2002).regular,256);
 assert.equal(api.coverage(2021).regular,272);
 assert.equal(api.coverage(2022).regular,271);
 assert.ok(api.getSchedule(2002,'LV').some(g=>g.away==='OAK'||g.home==='OAK'));
 const p=api.getDraft(2002)[0];assert.equal(p.name,'David Carr');assert.equal(p.team,'HOU');assert.equal(p.pick,1);
 assert.equal(api.getDraft(2025)[0].name,'Cam Ward');
});
test('native fixture arrays use actual matchups, 18 weeks, empty simulated scores and correct franchise IDs',()=>{
 const {api}=setup();
 for(let y=2021;y<=2026;y++){
  const weeks=api.calendar({rbHistoricalStartYear:y,year:1});
  assert.equal(weeks.length,18);
  assert.equal(weeks.flat().length,y===2022?271:272);
  const clubs=api.clubs(),historic=api.getSchedule(y).filter(g=>g.type==='REG');
  for(let i=0;i<weeks.length;i++){
   for(const f of weeks[i]){
    assert.equal(f.a,null);assert.equal(f.h,null);
    assert.ok(historic.some(g=>g.week===i+1&&g.away===clubs[f.away]&&g.home===clubs[f.home]));
   }
  }
 }
});
test('older calendars, modern sandbox, and out-of-range data do not replace native schedule',()=>{
 const {api}=setup();
 assert.equal(api.calendar({rbHistoricalStartYear:2002,year:1}),null);
 assert.equal(api.calendar({year:1}),null);
 assert.equal(api.calendar({rbHistoricalStartYear:2021,year:7}),null);
 assert.equal(api.yearOf({rbHistoricalStartYear:2021,year:2}),2022);
 assert.equal(api.calendar({rbHistoricalStartYear:2021,year:2}).flat().length,271);
});
test('malformed and duplicated matchups fail closed rather than changing the native season',()=>{
 const {api,root}=setup();
 root.RBUNFLEraSchedulePack.seasons['2021'][0]=root.RBUNFLEraSchedulePack.seasons['2021'][1];
 assert.equal(api.calendar({rbHistoricalStartYear:2021,year:1}),null);
});
test('patched native franchise creates, validates and advances an imported season', {skip:!process.env.RBU_GAME_DIR},()=>{
 const {root,api}=setup();
 runInNewContext(readFileSync(process.env.RBU_GAME_DIR+'/js/pb7bd4e3a3472db13b75d214aa17f53f420e711eb70e6bb3d8d9df99cff424289.js','utf8'),{window:root});
 const core=root.RBC27FranchiseCore;
 root.RBUNFLHistory={opening:()=>Array.from({length:32},(_,club)=>Array.from(core.slots,(pos,i)=>({name:'Test '+club+' '+i,pos,age:25,ovr:78,skin:0,portrait:0,bars:[6,6,6,6,7,7,7,7]})))};
 const state=core.create(0,'Test Coach',42,2,0,2021);
 assert.equal(state.rbHistoricalStartYear,2021);
 assert.equal(JSON.stringify(state.weeks),JSON.stringify(api.calendar(state)));
 core.validate(state);
 core.advance(state);
 core.validate(state);
 assert.equal(state.week,2);
 assert.ok(state.weeks[0].every(g=>Number.isInteger(g.a)&&Number.isInteger(g.h)));
 assert.ok(state.weeks[1].every(g=>g.a===null&&g.h===null));
});
