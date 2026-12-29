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
function tsv(name) {
  const [head,...rows]=readFileSync(join(dir,'html5game/v2/'+name+'_CO.txt'),'utf8').trim().split(/\r?\n/);
  return rows.map(row=>Object.fromEntries(row.split('\t').map((v,i)=>[head.split('\t')[i],v])));
}
function schoolWorld(){
  const m={gmlco_mode:true,gmlyear:1,gmlweek:0,gmlteamlist:tsv('Teams'),
    gmlconferences:tsv('Conferences').map(c=>({gmluid:+c.uid,gmlactive:+c.active,gmltier:+c.tier}))};
  const w={RBC27:{online:()=>false},global:{},ds_exists:(v,t)=>t===2?Array.isArray(v):!!v,
    ds_map_set:(t,k,v)=>t[k]=v,ds_map_find_value:(t,k)=>t[k],ds_map_delete:(t,k)=>delete t[k],
    ds_list_size:l=>l.length,ds_list_find_value:(l,i)=>l[i],array_length:l=>l.length,yyInst:(_m,_n,c)=>c};
  runInNewContext(src('coach-alignment.js'),{window:w,console});
  return {m,w};
}
test('new Coach job offers use the actual 2009 SEC and Big 12 team maps before kickoff',{skip:!dir},()=>{
  const {m,w}=schoolWorld();
  const p={side:'college',year:2009,alignment:'season'};
  w.RBC27CoachMode={applyOpening:master=>w.RBEAlign.apply(master,p)};
  const code=native('p07af9e0');
  const a=code.indexOf('root.gml_Script_s_update_job_offer_buttons = function');
  const b=code.indexOf('      if (target===0 || target===1)',a);
  assert.ok(a>=0&&b>a);
  runInNewContext(code.slice(a,b)+'};',{root:w,...w,getMaster:()=>m,isList:Array.isArray,
    string_hash_to_newline:s=>s,gml_Script_s_team_interested:()=>true});
  const inst={gmlconference:17,gmlbtn:Array.from({length:16},()=>({}))};
  const offers=()=>{w.gml_Script_s_update_job_offer_buttons(inst,inst);return inst.gmlbtn.filter(b=>b.gmlactive).map(b=>b.gmluid);};
  const sec=offers();
  assert.equal(sec.length,12);
  assert.ok(sec.includes(142));
  inst.gmlconference=4;
  const b12=offers();
  assert.equal(b12.length,12);
  for(const id of [61,64,74,129,146,150])assert.ok(!sec.includes(id)&&b12.includes(id));
  assert.equal(m.gmlteamlist.filter(t=>+t.conference===10).length,10);
  const record=m.gmlteamlist.find(t=>+t.uid===64).rb_conference_move;
  assert.ok(JSON.parse(record)[0].applied);
  w.RBEAlign.restore(m);
  assert.equal(+m.gmlteamlist.find(t=>+t.uid===64).conference,17);
});
test('alignment respects mode, season boundaries and rejects partial changes',{skip:!dir},()=>{
  for(const [year,sec,b12,pac] of [[2011,12,10,12],[2012,14,10,12],[2014,14,10,12],[2023,14,14,12],[2024,16,16,8]]) {
    const {m,w}=schoolWorld();
    const pick={side:'college',year,alignment:'season'};
    for(const guard of [{gmlweek:2},{gmlyear:2},{rbHS:true},{gmlqb_mode:1},{rbSetupCommitted:true}]){
      w.RBEAlign.apply({...m,...guard},pick);
    }
    w.RBEAlign.apply(m,{...pick,side:'nfl'});
    w.RBEAlign.apply(m,{...pick,alignment:'modern'});
    assert.ok(!m.gmlteamlist.some(t=>t.rb_conference_move));
    w.RBEAlign.apply(m,pick);
    const members=id=>m.gmlteamlist.filter(t=>+t.conference===id && +t.active).length;
    assert.deepEqual([members(17),members(4),members(10)],[sec,b12,pac]);
  }
  const {m,w}=schoolWorld();
  m.gmlschedule=[{}];
  w.RBC27ScheduleInput={rebuildOpening(){throw Error('Simulator refused league');}};
  w.RBEAlign.apply(m,{side:'college',year:2026,alignment:'2009'});
  assert.ok(!m.gmlteamlist.some(t=>t.rb_conference_move));
  assert.equal(+m.gmlteamlist.find(t=>+t.uid===64).conference,17);
});
