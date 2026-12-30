import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {runInNewContext} from 'node:vm';
test('real archive supports historical conference membership, safe moves and on-demand schedules',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'rbe-cfb-'));
 try{
  execFileSync('python3',[fileURLToPath(new URL('./import-cfb-century.py',import.meta.url)),'--zip',fileURLToPath(new URL('../century-of-college-football-main.zip',import.meta.url)),'--output',dir]);
  let requests=0;
  const root={fetch:async path=>{requests++;return {ok:true,json:async()=>JSON.parse(readFileSync(join(dir,path.replace('js/','')),'utf8'))};}};
  runInNewContext(readFileSync(join(dir,'expansion-cfb-century-index.js'),'utf8'),{window:root});
  runInNewContext(readFileSync(new URL('./cfb-century.js',import.meta.url),'utf8'),{window:root});
  const a=root.RBUCFBCentury;
  assert.equal(a.years().length,101);assert.equal(a.members(2009,'SEC').length,12);assert.equal(a.members(2024,'SEC').length,16);
  assert.equal(a.teamConference(2009,'Texas A&M'),'Big 12');
  const teams=a.members(2024,'SEC').map((name,id)=>({name,id,conference:17}));
  const choices={teams,conferences:[{id:17,name:'Southeastern Conference',tier:1},{id:4,name:'Big 12 Conference',tier:1}]};
  const plan=a.historicalPlan(2009,'SEC',choices);
  assert.equal(plan.ok,true,plan.reason);assert.deepEqual(Array.from(plan.moves,m=>m.name).sort(),['Missouri','Oklahoma','Texas','Texas A&M']);assert.ok(plan.moves.every(m=>m.to===4));assert.equal(plan.memberCount,12);
  assert.equal(a.historicalPlan(2009,'SEC',{...choices,teams:teams.filter(t=>t.name!=='Georgia')}).ok,false);
  assert.equal(a.historicalPlan(2009,'SEC',{...choices,teams:[...teams,{name:'Unknown school',id:999,conference:17}]}).ok,false);
  assert.equal(a.historicalPlan(2009,'SEC',{...choices,teams:teams.map(t=>({...t,pending:t.name==='Texas'?{to:4}:null}))}).ok,false);
  assert.equal(requests,0);const games=await a.schedule(2009);assert.equal(games.length,root.RBUCFBCenturyIndex.seasons[2009].games);assert.ok(games.every(g=>g.date&&g.home&&g.away));assert.equal(await a.schedule(2009),games);assert.equal(requests,1);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
