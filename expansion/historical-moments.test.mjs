import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { execFileSync } from 'node:child_process';
import {fileURLToPath} from 'node:url';

function load(root){
  runInNewContext(readFileSync(new URL('./historical-moments.js', import.meta.url), 'utf8'), { window: root });
  return root.RBUHistoricalMoments;
}

test('historical moments validates and rejects scenario data', () => {
  const root = { localStorage: makeStorage() };
  const api = load(root);
  const valid = api.validateScenario({
    version: 1, type: 'custom', sport: 'nfl', year: 2024, title: 'Custom game',
    teams: { away: { kind: 'nfl', club: 'NYG', name: 'Giants' }, home: { kind: 'nfl', club: 'DAL', name: 'Cowboys' } },
    score: { away: 7, home: 3 }, quarter: 4, clockSeconds: 90, fieldPosition: 40, down: 3, distance: 7,
    timeouts: { away: 1, home: 2 }, rules: 'modern', objectives: ['win-game'], sources: []
  });
  assert.ok(valid);
  assert.equal(valid.rules, 'modern');
  assert.equal(api.validateScenario({ ...valid, objectives: ['bad-goal'] }), null);
  assert.equal(api.validateScenario({ ...valid, rules: 'unknown' }), null);
  assert.equal(api.validateScenario({ ...valid, type: 'historical-moment', sources: [] }), null);
});

test('custom scenarios can be saved, duplicated, exported and imported', () => {
  const root = { localStorage: makeStorage() };
  const api = load(root);
  const saved = api.saveCustomScenario({
    version: 1, type: 'custom', sport: 'college', year: 2023, title: 'Campus test',
    teams: { away: { kind: 'college', uid: 1, name: 'Away U' }, home: { kind: 'college', uid: 2, name: 'Home U' } },
    score: { away: 0, home: 0 }, quarter: 1, clockSeconds: 900, fieldPosition: 25, down: 1, distance: 10,
    timeouts: { away: 3, home: 3 }, rules: 'neutral', objectives: ['win-game'], sources: []
  });
  assert.equal(saved.ok, true);
  assert.equal(api.listCustom().length, 1);
  const duplicate = api.duplicateCustomScenario(saved.scenario.id);
  assert.equal(duplicate.ok, true);
  assert.equal(api.listCustom().length, 2);
  const exported = api.exportScenario(saved.scenario.id);
  assert.equal(exported.ok, true);
  const imported = api.importScenario(exported.text);
  assert.equal(imported.ok, true);
  assert.equal(api.listCustom().length, 3);
  assert.equal(api.deleteCustomScenario(saved.scenario.id).ok, true);
});

test('What If mode preserves the base scenario and labels the result alternate history', () => {
  const root = { localStorage: makeStorage() };
  const api = load(root);
  const base = api.validateScenario({
    version: 1, type: 'historical-moment', sport: 'nfl', year: 2007, title: 'Base moment',
    teams: { away: { kind: 'nfl', club: 'NYG', name: 'Giants' }, home: { kind: 'nfl', club: 'NE', name: 'Patriots' } },
    score: { away: 10, home: 14 }, quarter: 4, clockSeconds: 120, fieldPosition: 50, down: 2, distance: 8,
    timeouts: { away: 1, home: 1 }, rules: 'neutral', objectives: ['complete-comeback'],
    sources: ['https://www.pro-football-reference.com/']
  });
  const result = api.createWhatIf(base, { title: 'What if Giants led?', score: { away: 17, home: 14 }, rules: 'modern' });
  assert.equal(result.ok, true);
  assert.equal(result.scenario.type, 'what-if');
  assert.equal(result.scenario.alternateHistory, true);
  assert.equal(result.scenario.score.away, 17);
  assert.equal(base.score.away, 10);
});

test('completion tracking, rules and tournament generation work', () => {
  const root = { localStorage: makeStorage() };
  const api = load(root);
  const id = 'scenario-test';
  assert.equal(api.recordCompletion(id, 'CLASSIC', 'bronze', { time: 1 }).ok, true);
  assert.equal(api.recordCompletion(id, 'CLASSIC', 'gold', {}).ok, true);
  assert.equal(api.bestMedal(id), 'gold');
  assert.equal(api.progressFor(id).CLASSIC.medal, 'gold');
  const rules = api.resolveRules('home-era', 2007, 2017);
  assert.equal(rules.choice, 'home-era');
  assert.equal(rules.profile, 'home-era-rules');
  const tournament = api.createTournament({ teams: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }] });
  assert.equal(tournament.ok, true);
  assert.equal(tournament.tournament.teamCount, 3);
  assert.equal(tournament.tournament.rounds[0].length, 2);
});

test('catalog entries are valid and incomplete details stay labeled', () => {
  const root = { localStorage: makeStorage() };
  const api = load(root);
  const catalog = api.listCatalog();
  assert.ok(catalog.length >= 4);
  for (const scenario of catalog) {
    assert.ok(api.validateScenario(scenario));
    assert.equal(scenario.verified, false);
    assert.ok(Array.isArray(scenario.incomplete) && scenario.incomplete.length > 0);
  }
});

function makeStorage(){
  const data = new Map();
  return {
    getItem(key){ return data.has(key) ? data.get(key) : null; },
    setItem(key, value){ data.set(key, String(value)); },
    removeItem(key){ data.delete(key); }
  };
}


test('college scenario team identities match the pinned native Teams_CO database', () => {
  const api = load({localStorage: makeStorage()});
  const ids = {'Texas':64,'USC':134,'Boise State':115,'Oklahoma':61,'Notre Dame':99,'Alabama':138,'Auburn':140,'Appalachian State':152,'Michigan':71,'Georgia':142};
  for (const sc of api.listCatalog().filter(s => s.sport === 'college')) {
    for (const team of [sc.teams.away, sc.teams.home]) {
      assert.equal(team.uid, ids[team.name], team.name);
    }
    assert.notEqual(sc.teams.away.uid, sc.teams.home.uid);
  }
});

import {menuDOM} from './menu-dom-fixture.mjs';
test('moment setup from default exhibition to one-shot controller state',async()=>{
 const fixture=JSON.parse(execFileSync('python3',[fileURLToPath(new URL('./test-college-moment-rosters.py',import.meta.url)),'--fixture'],{encoding:'utf8'}));
 for(const scenario of load({}).listCatalog()){
  const root=menuDOM(),fix={away_team:142,home_team:36},master={gmlteamlist:[]};
  const g={gmlexhibition:true,rbCollegeExhibition:true,gmlexh_fix:fix,gmlexh_roster_p0:[],gmlexh_roster_p1:[]};
  let tick,play,started=0,venue=null;
  root.parent=root;
  root.document.documentElement={classList:{toggle(){}}};
  Object.assign(root,{global:g,RBC27:{online:()=>false,master:()=>master,hook:(k,o,f)=>{play=f(()=>started++);}},
   ds_exists:x=>x!=null,ds_list_size:l=>l.length,ds_list_find_value:(l,i)=>l[i],
   ds_map_find_value:(m,k)=>m[k],ds_map_set:(m,k,v)=>m[k]=v,
   room_get_name:()=>'rm_exhibition',g_pBuiltIn:{get_current_room:()=>1},room_goto(){},YYASSET_REF:x=>x,
   setInterval:f=>tick=f,gml_Script_s_get_team_by_id:(m,o,id)=>m.gmlteamlist.find(t=>t.uid===id),
   RBC27HighSchools:{proSelection:()=>venue,startHistoricPro:async ids=>{
    const pair=ids.map(uid=>({uid,rb_high_school:1}));
    master.gmlteamlist.push(...pair);venue={away:pair[0],home:pair[1]};
    [fix.away_team,fix.home_team]=ids;
   }},
   rb_college_exh_rosters(m,o,...teams){
    teams.forEach((team,i)=>{
     const list=g['gmlexh_roster_p'+i],entry=root.RBUHistoricalExhibition.entry(team,list);
     list.length=0;
     if(!entry){list.push({});return;}
     for(const p of entry.players)list.push({...p,rb_expansion_historical_key:entry.key,
      rb_community_exhibition_uid:team.uid,fname:p.rb_community_first,lname:p.rb_community_last,
      rb_depth_pos:p.pos,speed:p.rbSpeed,strength:p.rbStrength,skill:p.rbSkill,stamina:p.rbStamina});
    });
   }});
  load(root);
  for(const name of ['nfl-history','imported-rosters','historical-exhibition','exhibition-year-ui'])
   runInNewContext(readFileSync(new URL('./'+name+'.js',import.meta.url),'utf8'),{window:root});
  const ui=root.RBUExhibitionYearUI,clubs=root.RBUNFLHistory.clubs();
  root.RBUImportedRosterIndex=fixture.index;root.RBUCollegeMomentVariants=fixture.variants;
  root.gml_Script_btn_click_Exhibition_Play=play;
  if(scenario.sport==='nfl'){
   root.RBUNFLRosterIndex={[scenario.year]:clubs.map(club=>Array.from({length:24},(_,i)=>[club+i,'First Last'+i,'Last'+i,35]))};
  }else for(const t of Object.values(scenario.teams))master.gmlteamlist.push({...t,name:t.name.replace('Appalachian','App')});
  assert.ok(ui.queueMoment(scenario));tick();play();assert.equal(started,0);
  await new Promise(resolve=>setImmediate(resolve));tick();
  assert.equal(ui.momentStatus().phase,'ready',ui.momentStatus().message);
  assert.equal(g.gmlexh_roster_p0.length,24);assert.equal(g.gmlexh_roster_p1.length,24);
  if(scenario.sport==='nfl'){
   assert.equal(fix.away_team,900000+clubs.indexOf(scenario.teams.away.club));
   assert.equal(fix.home_team,900000+clubs.indexOf(scenario.teams.home.club));
  }else{
   assert.equal(fix.away_team,scenario.teams.away.uid);
   assert.equal(fix.home_team,scenario.teams.home.uid);
   assert.ok(g.gmlexh_roster_p0.every(p=>p.rb_expansion_historical_key));
   if(scenario.id==='college-2018-cfp-national-championship')assert.equal(g.gmlexh_roster_p1[0].fname+' '+g.gmlexh_roster_p1[0].lname,'Tua Tagovailoa');
  }
  tick();assert.equal(started,1);assert.equal(ui.momentStatus().phase,'launching');
  const c={gmlteam:[{uid:fix.away_team},{uid:fix.home_team}],gmlteam_score:[0,0]};
  assert.equal(ui.beginMoment(c),true);assert.equal(ui.beginMoment(c),false);
  assert.equal(c.gmlstate,2);assert.equal(c.gmlpossession,master.gmlplayerteamindex);
  assert.equal(c.gmlminutes*60+c.gmlseconds,scenario.clockSeconds);assert.equal(c.gmlscrimmage,scenario.fieldPosition-50);assert.equal(c.gmldown,scenario.down);assert.equal(c.gmlyards,scenario.distance);
  if(scenario.id==='nfl-super-bowl-xlii-giants-drive')assert.deepEqual([...c.gmlteam_score,c.gmlquarter,c.gmlminutes,c.gmlseconds,c.gmldown,c.gmlyards,c.gmlscrimmage],[10,14,4,2,39,1,10,-33]);
 }
});
