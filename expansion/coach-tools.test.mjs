import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
const dir=process.env.RBU_GAME_DIR;
function src(file){return readFileSync(new URL('./'+file,import.meta.url),'utf8');}
function native(prefix) {
  const js=join(dir,'js');
  const file=readdirSync(js).find(f=>f.startsWith(prefix)&&f.endsWith('.js'));
  return readFileSync(join(js,file),'utf8');
}
function franchise() {
  const w={};
  runInNewContext(native('pb7bd4'),{window:w});
  w.RBC27FranchiseCore.loadRosterCsv(readFileSync(join(dir,'html5game/v2/nfl_rosters.csv'),'utf8'));
  runInNewContext(src('fantasy-draft.js'),{window:w});
  return w;
}
test('snake draft uses all opening players, survives save/load, advances the real NFL calendar',{skip:!dir},()=>{
  const w=franchise(),C=w.RBC27FranchiseCore;
  for(const [seed,club] of [[901,17],[18,31],[93759,0]]) {
    const s=C.create(-1,'NFL',seed);
    const untouched=JSON.stringify(s);
    const d=w.RBEFantasy.create(s,club);
    assert.equal(d.log.length,d.order.indexOf(club));
    assert.equal(d.commit(),false);
    assert.equal(d.pick(-5),false);
    const qb=[...d.available.values()].find(p=>p.pos==='QB');
    assert.ok(d.pick(qb.id));
    assert.equal(d.needs.QB,0);
    assert.equal(d.pick(qb.id),false);
    assert.equal(d.pick([...d.available.values()].find(p=>p.pos==='QB')?.id??-1),false);
    const ids=()=>d.log.map(row=>row.p.id).join();
    const first=ids();
    assert.ok(d.undo());
    assert.ok(d.pick(qb.id));
    assert.equal(ids(),first);
    assert.ok(d.pick(null,true));
    assert.ok(d.undo());
    assert.equal(ids(),first);
    assert.ok(d.pick(null,true));
    assert.equal(JSON.stringify(s),untouched);
    assert.equal(d.log.length,768);
    for(let i=0;i<768;i++)assert.equal(d.log[i].team,d.order[i%64<32?i%32:31-i%32]);
    assert.ok(d.commit());assert.equal(d.commit(),false);
    assert.equal(s.teams[club][0].id,qb.id);
    assert.equal(new Set(s.teams.flat().map(p=>p.id)).size,768);
    assert.throws(()=>w.RBEFantasy.create(s,club));
    s.rbSim='shared';C.coachEconomy(s,true,true);
    for(const team of s.teams) {
      assert.equal(team.length,24);
      assert.equal(C.needs(team).length,0);
      assert.ok(C.payroll(team)<=C.ceiling(s));
    }
    const restored=C.validate(JSON.parse(JSON.stringify(s)));
    assert.equal(restored.rbFantasy.picks.join(),ids());
    C.advance(restored);
    assert.equal(restored.week,2);
  }
});
test('invalid or duplicate NFL identities cannot start a redraft',{skip:!dir},()=>{
  const w=franchise(),s=w.RBC27FranchiseCore.create(-1,'NFL',847);
  s.teams[0][0].id=s.teams[1][0].id;
  assert.throws(()=>w.RBEFantasy.create(s,0));
  s.teams.pop();
  assert.throws(()=>w.RBEFantasy.create(s,0));
});
