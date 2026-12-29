import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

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
