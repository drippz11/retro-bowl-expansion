import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {menuDOM} from './menu-dom-fixture.mjs';

const SOURCE = readFileSync(new URL('./football-intelligence.js', import.meta.url), 'utf8');
const storage = (data = new Map()) => ({data, getItem: k => data.has(k) ? data.get(k) : null, setItem: (k, v) => data.set(k, String(v)), removeItem: k => data.delete(k)});
const text = node => { const out = []; const walk = e => { if (typeof e.textContent === 'string' && e.textContent) out.push(e.textContent); for (const c of e.children || []) walk(c); }; walk(node); return out.join(' '); };
const all = (node, pred) => { const out = []; const walk = e => { if (pred(e)) out.push(e); for (const c of e.children || []) walk(c); }; walk(node); return out; };
function buttons(node) { return all(node, e => e.tagName === 'button'); }
function teamMap(name, extra = {}) { return {name, offense: 8, defense: 7, capacity: 72000, wins: 9, losses: 3, uid: name.length, ...extra}; }
function baseCont(overrides = {}) {
  return {
    gmlteam: [teamMap('Army', {offense: 5, defense: 7, capacity: 38000, wins: 6, losses: 6, uid: 101}), teamMap('Georgia', {offense: 9, defense: 9, capacity: 92746, wins: 11, losses: 1, uid: 202})],
    gmlteam_score: [0, 0], gmlquarter: 1, gmlminutes: 15, gmlseconds: 0, gmldown: 1, gmlyards: 10, gmlscrimmage: -25,
    gmlpossession: 1, gmlhuman_team: 0, gmltimeouts: 3, gmltimeouts_p2: 3, gmlsnaps: 0, gmlstate: 2, gmlkicking: 0,
    gmlteam_roster: [[], []], ...overrides
  };
}
function makeModifiers() {
  const lists = {};
  const api = name => (lists[name] ??= { entries: [], add(id, fn) { const hit = this.entries.find(e => e.id === id); if (hit) hit.fn = fn; else this.entries.push({id, fn}); }, apply(value, ctx) { let v = value; for (const e of this.entries) { const out = e.fn(v, ctx); if (out !== undefined) v = out; } return v; } });
  return {lists, api};
}
function mount(opts = {}) {
  const dom = opts.dom || menuDOM(), mods = makeModifiers(), store = opts.storage || storage();
  const cont = opts.noController ? null : (opts.cont || baseCont());
  const state = {paused: !!opts.paused, pauseCalls: 0, calls: [], setupCalls: 0, timeoutCalls: 0};
  const RBC27 = {controller: () => cont, online: () => !!opts.online, bothHuman: () => !!opts.bothHuman, master: opts.master ? () => opts.master : undefined, modifiers: mods.api};
  const root = {
    ...dom, console, global: opts.global || {}, RBC27, setInterval: () => 1, clearInterval() {}, setTimeout: () => 1, clearTimeout() {}, localStorage: store, performance: {now: () => 0},
    gml_Script_s_set_up_play: (c, other, flag) => { state.setupCalls++; state.calls.push(flag); },
    gml_Script_s_do_timeout: () => { state.timeoutCalls++; },
    gml_Script_s_is_paused_or_just_unpaused: () => state.paused,
    gml_Script_s_pause_toggle: () => { state.pauseCalls++; state.paused = !state.paused; },
    ...(opts.weather ? {RBC27Weather: opts.weather} : {}), ...(opts.roofs ? {RBC27StadiumRoofs: opts.roofs} : {}), ...(opts.night != null ? {RBC27Night: {isNight: () => opts.night}} : {}),
    ...(opts.pregame ? {RBUPregame: opts.pregame} : {}), ...(opts.penaltyHistory ? {RBULivePenalties: {history: () => opts.penaltyHistory}} : {}),
    ...(opts.maps ? {ds_map_find_value: (id, key) => opts.maps[id] ? opts.maps[id][key] : undefined} : {})
  };
  if (opts.RBDefense) root.RBDefense = opts.RBDefense;
  runInNewContext(SOURCE, {window: root, document: dom.document, console, setInterval: root.setInterval, clearInterval: root.clearInterval, setTimeout: root.setTimeout, clearTimeout: root.clearTimeout});
  const api = root.RBUFootballIQ;
  const fn = name => mods.lists[name]?.entries[0]?.fn;
  return {dom, root, api, mods, store, cont, state, fn};
}
const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`);

test('scheme catalog has every requested offense and defense with valid engine fields', () => {
  const {api} = mount({noController: true});
  const off = api.schemes.offense(), def = api.schemes.defense(), ok = api.schemes.offenseKeys, dk = api.schemes.defenseKeys;
  assert.equal(ok.length, 10); assert.equal(dk.length, 15);
  for (const id of ['air-raid', 'spread', 'pro-style', 'west-coast', 'power-run', 'triple-option', 'run-and-shoot', 'rpo', 'pistol', 'multiple']) assert.ok(off[id], id);
  for (const id of ['4-3', '3-4', '4-2-5', '3-3-5', 'nickel', 'dime', 'cover-0', 'cover-1', 'cover-2', 'cover-3', 'cover-4', 'cover-6', 'zone-blitz', 'goal-line', 'prevent']) assert.ok(def[id], id);
  for (const s of Object.values(off)) {
    close(Object.values(s.mix).reduce((a, b) => a + b, 0), 1, 1e-9);
    assert.ok(s.label && s.desc.length > 30); assert.ok(s.aggression >= 0 && s.aggression <= 100);
    assert.ok(Object.keys(s.fit).length >= 5);
  }
  for (const s of Object.values(def)) {
    assert.ok(s.label && s.desc.length > 30); assert.equal(s.cov.length, 5); assert.ok(s.cov.every(v => Number.isFinite(v) && v >= 0));
    assert.ok(['pinched', 'spread', 'under', 'balanced'].includes(s.front)); assert.ok(s.blitz >= -0.1 && s.blitz <= 0.3);
    assert.ok(Object.keys(s.fit).length >= 3);
  }
});

test('team identities make Georgia, Army, Chiefs and Ravens different coaching profiles', () => {
  const {api} = mount({noController: true});
  const army = api.teamProfile({name: 'Army'}), georgia = api.teamProfile({name: 'Georgia'});
  const chiefs = api.teamProfile({name: 'Kansas City Chiefs'}), ravens = api.teamProfile({name: 'Baltimore Ravens'});
  assert.equal(army.offense, 'triple-option'); assert.equal(army.source, 'identity');
  assert.equal(georgia.offense, 'pro-style'); assert.equal(georgia.defense, '3-4');
  assert.notEqual(army.offense + army.defense + army.aggression, georgia.offense + georgia.defense + georgia.aggression);
  assert.equal(chiefs.source, 'identity'); assert.equal(ravens.source, 'identity');
  assert.ok(chiefs.offense !== ravens.offense || chiefs.defense !== ravens.defense || chiefs.aggression !== ravens.aggression);
  const generatedA = api.teamProfile({name: 'Testville State'}), generatedB = api.teamProfile({name: 'Otherton Tech'});
  assert.equal(generatedA.source, 'generated'); assert.ok(generatedA.offense && generatedA.defense);
  assert.ok(generatedA.key !== generatedB.key);
  // Prefix-like names stay separate; exact aliases and duplicate-key fixes resolve.
  for (const name of ['Georgia State', 'Georgia Southern', 'Michigan State', 'Oregon State', 'Washington State']) {
    const p = api.teamProfile({name}); assert.ok(p.key !== 'georgia' && p.key !== 'michigan' && p.key !== 'oregon', name);
  }
  assert.equal(api.teamProfile({name: 'Georgia State'}).source, 'generated');
  assert.equal(api.teamProfile({name: 'Michigan State'}).source, 'generated');
  assert.equal(api.teamProfile({name: 'Oregon State'}).source, 'generated');
  assert.equal(api.teamProfile({name: 'Georgia Tech'}).offense, 'triple-option');
  assert.equal(api.teamProfile({name: 'Georgia Bulldogs'}).key, 'georgia');
  assert.equal(api.teamProfile({name: 'Los Angeles Rams'}).key, 'larams');
  assert.equal(api.teamProfile({name: 'Pittsburgh Steelers'}).key, 'pittsburghnfl');
  assert.notEqual(api.teamProfile({name: 'Pittsburgh Steelers'}).offense, api.teamProfile({name: 'Pittsburgh Panthers'}).offense);
  assert.equal(api.teamProfile({name: 'Cincinnati Bearcats'}).key, 'cincinnatibearcats');
  assert.equal(api.teamProfile({name: 'Cincinnati Bengals'}).key, 'cincinnati');
  assert.notEqual(api.teamProfile({name: 'Cincinnati Bearcats'}).defense, api.teamProfile({name: 'Cincinnati Bengals'}).defense);
  assert.equal(api.teamProfile({name: 'Washington Huskies'}).offense, 'pro-style');
  assert.equal(api.teamProfile({name: 'Washington Commanders'}).key, 'washingtoncommanders');
  // Fit grades are positional and tied to the scheme tables.
  const air = {offense: 'air-raid', defense: '4-3'}, armyFit = api.schemeFit(army, 'RB'), airFit = api.schemeFit(air, 'QB');
  assert.ok(airFit.score > 1); assert.ok(armyFit.score > 1); assert.equal(api.schemeFit(army, 'K').group, 'K');
});

test('CPU play calling reflects scheme, situation, weather, opponent plan and recent calls', () => {
  const {api} = mount({noController: true});
  const army = api.teamProfile({name: 'Army'}), air = api.teamProfile({name: 'Tennessee'});
  const neutral = {down: 1, distance: 10, spot: -25, quarter: 1, clock: 800, scoreDiff: 0};
  const runShare = (profile, rngOff = 0, extra = {}) => { const c = {run: 0}; for (let i = 0; i < 100; i++) { const d = api.chooseOffense({profile, state: neutral, ...extra}, () => (i + rngOff) / 100); c[d.call] = (c[d.call] || 0) + 1; } return c; };
  const armyCalls = runShare(army), airCalls = runShare(air);
  assert.ok(armyCalls.run > airCalls.run + 25, `army ${armyCalls.run} vs air ${airCalls.run}`);
  assert.ok(airCalls.short + airCalls.medium + airCalls.long > armyCalls.short + armyCalls.medium + armyCalls.long);
  // Two-minute drill trailing: deep/medium passing weight rises.
  const twoMin = api.chooseOffense({profile: air, state: {down: 2, distance: 8, spot: -20, quarter: 4, clock: 60, scoreDiff: -4}, recentCalls: ['run', 'run']}, () => 0.99);
  assert.ok(['medium', 'long'].includes(twoMin.call)); assert.match(twoMin.reason, /two-minute/i);
  // Weather run bias moves a neutral profile toward the run.
  const clear = runShare(army, 0), snow = runShare(army, 0, {weather: {effects: {runBias: 0.08}}});
  assert.ok(snow.run >= clear.run);
  // Opponent defensive plan pressure and repetition answers appear in the reason/weights.
  const vsPressure = api.chooseOffense({profile: air, state: neutral, opponentPlan: 'pressure-qb'}, () => 0.5);
  const base = api.chooseOffense({profile: air, state: neutral}, () => 0.5);
  assert.ok(vsPressure.weights.short >= base.weights.short - 0.02);
  const open = api.chooseOffense({profile: {offense: 'multiple', aggression: 50}, state: neutral}, () => 0.5);
  assert.equal(open.call, open.call.toLowerCase()); assert.ok(open.call in open.weights);
  assert.ok(Math.abs(Object.values(open.weights).reduce((a, b) => a + b, 0) - 1) < 0.01);
  // Deterministic for the same inputs and random value.
  const a = api.chooseOffense({profile: army, state: neutral}, () => 0.42), b = api.chooseOffense({profile: army, state: neutral}, () => 0.42);
  assert.deepEqual(a, b);
  // Tempo and personnel change the real call weights.
  const slow = api.chooseOffense({profile: {...army, tempo: 20}, state: neutral}, () => 0.5);
  const fast = api.chooseOffense({profile: {...army, tempo: 90}, state: neutral}, () => 0.5);
  assert.ok(fast.weights.short > slow.weights.short && fast.weights.run < slow.weights.run, 'tempo shifts quick-pass versus run');
  const strongRB = api.chooseOffense({profile: army, state: neutral, personnel: {rbSkill: 9, wrSkill: 5}}, () => 0.5);
  const weakRB = api.chooseOffense({profile: army, state: neutral, personnel: {rbSkill: 3, wrSkill: 5}}, () => 0.5);
  assert.ok(strongRB.weights.run > weakRB.weights.run, 'backfield talent shifts run weight');
  const strongWR = api.chooseOffense({profile: air, state: neutral, personnel: {rbSkill: 9, wrSkill: 9}}, () => 0.5);
  const weakWR = api.chooseOffense({profile: air, state: neutral, personnel: {rbSkill: 9, wrSkill: 3}}, () => 0.5);
  assert.ok(strongWR.weights.long > weakWR.weights.long, 'receiver talent shifts deep-shot weight');
});
test('numeric native team handles resolve distinct team identities', () => {
  const maps = {
    41: {name: 'Georgia', offense: 9, defense: 9, uid: 501, capacity: 92746},
    42: {name: 'Georgia Tech', offense: 6, defense: 6, uid: 502, capacity: 55000}
  };
  const cont = baseCont({gmlteam: [41, 42], gmlhuman_team: 0, gmlpossession: 1});
  const m = mount({cont, maps});
  const away = m.api.profileForTeam(cont, 0), home = m.api.profileForTeam(cont, 1);
  assert.equal(away.name, 'Georgia'); assert.equal(away.key, 'georgia'); assert.equal(away.offense, 'pro-style'); assert.equal(away.defense, '3-4'); assert.equal(away.offenseRating, 9);
  assert.equal(home.name, 'Georgia Tech'); assert.equal(home.key, 'georgiatech'); assert.equal(home.offense, 'triple-option'); assert.equal(home.defense, '4-2-5'); assert.equal(home.offenseRating, 6);
  assert.notEqual(away.key, home.key); assert.notEqual(away.offense + away.defense, home.offense + home.defense);
  assert.equal(m.api.teamProfile(41).source, 'identity'); assert.equal(m.api.teamProfile(41).key, 'georgia');
  assert.equal(m.api.teamProfile(42).key, 'georgiatech');
});

test('fourth-down, timeout and halftime models make situational decisions', () => {
  const {api} = mount({noController: true});
  const aggr = {aggression: 70}, cons = {aggression: 40};
  const st = (o) => ({down: 4, distance: 1, spot: -40, quarter: 1, clock: 600, scoreDiff: 0, ...o});
  assert.equal(api.fourthDownDecision({state: st({spot: 15}), profile: cons}).action, 'go');
  assert.equal(api.fourthDownDecision({state: st({distance: 12, spot: -30}), profile: aggr}).action, 'punt');
  assert.equal(api.fourthDownDecision({state: st({distance: 3, spot: 26, quarter: 4, clock: 100, scoreDiff: 3}), profile: aggr}).action, 'field-goal');
  assert.equal(api.fourthDownDecision({state: st({distance: 5, spot: 25, quarter: 4, clock: 100, scoreDiff: -4}), profile: cons}).action, 'go');
  assert.equal(api.fourthDownDecision({state: st({distance: 4, spot: 40, quarter: 4, clock: 80, scoreDiff: -2}), profile: cons}).action, 'go');
  assert.equal(api.fourthDownDecision({state: st({distance: 10, spot: -20}), profile: cons}).action, 'punt');
  // Timeouts: only close late-game situations.
  const t = (o) => ({gmlquarter: 4, gmlminutes: 0, gmlseconds: 20, gmlteam_score: [0, 7], gmlhuman_team: 0, gmltimeouts: 2, gmltimeouts_p2: 2, ...o});
  assert.equal(api.timeoutRecommendation({cont: t()}), true);
  assert.equal(api.timeoutRecommendation({cont: t({gmlteam_score: [7, 0]})}), false);
  assert.equal(api.timeoutRecommendation({cont: t({gmlquarter: 1})}), false);
  assert.equal(api.timeoutRecommendation({cont: t({gmlseconds: 50})}), false);
  assert.equal(api.timeoutRecommendation({cont: t({gmlteam_score: [0, 14]})}), false);
  assert.equal(api.timeoutRecommendation({cont: t({gmltimeouts: 0, gmltimeouts_p2: 0})}), false);
  assert.equal(api.timeoutRecommendation({cont: t({gmlquarter: 2, gmlteam_score: [0, 0]})}), false);
  // Halftime adjustments react to real first-half production.
  const plays = [
    {quarter: 1, possession: 0, call: 'run', yards: 1}, {quarter: 1, possession: 0, call: 'run', yards: 2}, {quarter: 2, possession: 0, call: 'run', yards: 0},
    {quarter: 1, possession: 0, call: 'long', yards: 2}, {quarter: 1, possession: 0, call: 'long', yards: 1},
    {quarter: 1, possession: 1, call: 'run', yards: 8}, {quarter: 2, possession: 1, call: 'run', yards: 7}, {quarter: 2, possession: 1, call: 'medium', yards: 18}, {quarter: 2, possession: 1, call: 'medium', yards: 15}
  ];
  const half = api.halftimePlan(plays);
  assert.ok(half[0].offense.callMultipliers.run < 1); assert.ok(half[0].offense.callMultipliers.long < 1);
  assert.ok(half[1].offense.callMultipliers.run > 1); assert.ok(half[0].defense.coverageBias[3] > 0);
  assert.ok(half[0].offense.notes.length && half[0].defense.notes.length);
});

test('weather and indoor models produce real, different conditions and effects', () => {
  const {api} = mount({noController: true});
  const clear = api.weatherModel({seed: 7, climate: 'mild'}), rain = api.weatherModel({seed: 7, nativeType: 'rain', nativeLevel: 'pouring'}), snow = api.weatherModel({seed: 7, nativeType: 'snow'});
  const indoor = api.weatherModel({seed: 7, indoor: true, stadium: 'Dome', nativeType: 'snow'});
  assert.equal(rain.label, 'HEAVY RAIN'); assert.equal(snow.label, 'SNOW'); assert.ok(clear.label === 'CLEAR' || clear.label === 'WINDY');
  assert.ok(rain.effects.passAccuracy <= clear.effects.passAccuracy && rain.effects.passAccuracy < -0.04); assert.ok(rain.effects.kickDifficulty >= 4);
  assert.ok(snow.effects.passAccuracy < 0 && snow.effects.runBias > 0);
  assert.equal(indoor.id, 'indoor'); assert.equal(indoor.indoor, true); assert.deepEqual({...indoor.effects}, {passAccuracy: 0, kickDifficulty: 0, runBias: 0});
  assert.equal(indoor.effects.passAccuracy, 0, 'indoor ignores outdoor weather');
  assert.equal(api.weatherModel({nativeType: 'rain', night: true}).night, true);
  assert.match(api.weatherLine(rain), /HEAVY RAIN/); assert.match(api.weatherLine(indoor), /INDOORS/);
  // Live weather uses native type, roof and night state.
  const cont = baseCont(); let type = 'snow', level = 'heavy';
  const live = mount({cont, weather: {type: () => type, level: () => level}, roofs: {forMatch: () => ({name: 'Georgia Dome', roof: 'fixed'})}, night: true});
  const w = live.api.weatherFor(cont); assert.equal(w.indoor, true); assert.equal(w.effects.passAccuracy, 0); assert.equal(w.night, true);
  const outdoor = mount({cont, weather: {type: () => type, level: () => level}, night: false});
  const o = outdoor.api.weatherFor(cont); assert.equal(o.indoor, false); assert.equal(o.label, 'SNOW'); assert.ok(o.effects.kickDifficulty > 0);
});

test('home-field crowd model reacts to venue, record, stakes, score and down', () => {
  const {api} = mount({noController: true});
  const big = baseCont({gmlteam: [teamMap('Army', {capacity: 35000, wins: 2, losses: 10, uid: 1}), teamMap('Georgia', {capacity: 92746, wins: 12, losses: 0, uid: 2})]});
  const quiet = api.crowdFor(big), loud = api.crowdFor(big, {momentum: 15});
  assert.ok(loud.noise > quiet.noise);
  assert.ok(quiet.attendance > 60000 && quiet.attendance <= 92746);
  // Critical away down: 3rd/4th down noise higher than a neutral 1st down.
  const third = baseCont({gmlteam_score: [14, 20], gmlquarter: 4, gmlseconds: 90, gmldown: 3, gmlyards: 9, gmlscrimmage: -30, gmlpossession: 0, gmlteam_team: []});
  const first = baseCont({gmlteam_score: [14, 20], gmlquarter: 4, gmlseconds: 90, gmldown: 1, gmlyards: 10, gmlscrimmage: -30, gmlpossession: 0});
  assert.ok(api.crowdFor(third).noise > api.crowdFor(first).noise);
  assert.ok(api.crowdNoise(third, 0) > api.crowdNoise(third, 1), 'away offense hears louder crowd');
  // Blowout loss quiets the home crowd.
  const blowout = baseCont({gmlteam_score: [35, 7], gmlquarter: 4, gmlseconds: 120, gmldown: 1, gmlyards: 10, gmlpossession: 0});
  assert.ok(api.crowdFor(blowout).noise < api.crowdFor(third).noise);
  // Rivalry and playoffs add noise; neutral site treats both teams equally.
  const neutral = baseCont({gmlneutral: true, gmlteam_score: [7, 7], gmlquarter: 4, gmlseconds: 100, gmldown: 3, gmlyards: 7, gmlpossession: 0});
  const nc = api.crowdFor(neutral); assert.equal(nc.homeSide, null); assert.equal(nc.neutral, true);
  assert.equal(api.crowdNoise(neutral, 0), api.crowdNoise(neutral, 1));
  const playoff = api.crowdFor(baseCont({gmlplayoffs: true})); const normal = api.crowdFor(baseCont());
  assert.ok(playoff.noise >= normal.noise);
  // The penalty system uses the same crowd source when available.
  const pDom = menuDOM();
  // riskContext integration is covered in the penalty system suite; here we only check the exported source.
  assert.equal(typeof api.crowdFor, 'function');
});

test('play-call tracker resolves gains, touchdowns, turnovers, drives and red-zone trips', () => {
  const {api} = mount({noController: true});
  const t = api.createTracker();
  const roster = [[], []];
  const qb = {position: 1, fname: 'A', lname: 'QB', stat_int: 0, stat_fumbles: 0}, def = {position: 8, fname: 'D', lname: 'CB', stat_int: 0};
  roster[0].push(qb, def);
  const c = baseCont({gmlteam_roster: roster, gmlteam_score: [0, 0], gmlquarter: 1, gmlminutes: 14, gmlseconds: 10, gmldown: 1, gmlyards: 10, gmlscrimmage: -25, gmlpossession: 0, gmlsnaps: 0});
  let r = api.trackerObserve(t, c); assert.equal(r.reset, true); assert.equal(r.newSnap.spot, -25); assert.equal(t.trackedSnaps, 1);
  // Live-ball and paused states are not sampled as new snaps.
  Object.assign(c, {gmlstate: 3, gmlsnaps: 0, gmlscrimmage: -10});
  r = api.trackerObserve(t, c); assert.equal(r.newSnap, null); assert.equal(r.resolved, null); assert.equal(t.trackedSnaps, 1);
  Object.assign(c, {gmlstate: 2, gmlsnaps: 0, gmlscrimmage: -25});
  // 50 yard completion to the opponent 25 (+50), first down.
  Object.assign(c, {gmlminutes: 13, gmlseconds: 50, gmlscrimmage: 25, gmldown: 1, gmlyards: 10, gmlsnaps: 1});
  r = api.trackerObserve(t, c); assert.equal(r.resolved.yards, 50); assert.equal(r.resolved.result, 'first-down');
  // Red zone entry (+9) and touchdown pass.
  Object.assign(c, {gmlminutes: 13, gmlseconds: 20, gmlscrimmage: 34, gmldown: 1, gmlyards: 10, gmlsnaps: 2});
  r = api.trackerObserve(t, c); assert.equal(r.resolved.yards, 9); assert.equal(t.redZone.trips[0], 1); assert.equal(t.currentDrive.redZone, true);
  Object.assign(c, {gmlminutes: 12, gmlseconds: 55, gmlscrimmage: -25, gmldown: 1, gmlyards: 10, gmlpossession: 1, gmlteam_score: [7, 0], gmlsnaps: 3});
  r = api.trackerObserve(t, c); assert.equal(r.resolved.result, 'touchdown'); assert.equal(r.resolved.points, 7); assert.equal(t.quarterScores[0][0], 7);
  assert.equal(t.currentDrive.team, 1); assert.equal(t.redZone.scores[0], 1); assert.equal(t.drives.length, 1); assert.equal(t.drives[0].result, 'TD');
  // Field goal by the home team, then a first down.
  Object.assign(c, {gmlminutes: 11, gmlseconds: 30, gmlscrimmage: -30, gmldown: 1, gmlyards: 10, gmlpossession: 0, gmlteam_score: [7, 3], gmlsnaps: 4});
  r = api.trackerObserve(t, c); assert.equal(r.resolved.result, 'field-goal'); assert.equal(r.resolved.points, 3);
  Object.assign(c, {gmlminutes: 10, gmlseconds: 50, gmlscrimmage: 20, gmldown: 1, gmlyards: 10, gmlsnaps: 5});
  r = api.trackerObserve(t, c); assert.equal(r.resolved.result, 'first-down');
  // Interception by the defense (next possession changes with a pick stat, no score).
  qb.stat_int = 1; c.gmlteam_roster[1].push({position: 7, fname: 'L', lname: 'LB', stat_int: 1, stat_tackles: 0});
  Object.assign(c, {gmlminutes: 10, gmlseconds: 15, gmlscrimmage: -25, gmldown: 1, gmlyards: 10, gmlpossession: 1, gmlsnaps: 6});
  r = api.trackerObserve(t, c); assert.equal(r.resolved.result, 'turnover'); assert.equal(r.resolved.yards, null);
  // A new game resets the tracker.
  const fresh = baseCont({gmlteam: [teamMap('Miami', {uid: 303}), teamMap('Ohio State', {uid: 404})], gmlsnaps: 0, gmlquarter: 1, gmlminutes: 15, gmlseconds: 0});
  const rr = api.trackerObserve(t, fresh); assert.equal(rr.reset, true); assert.equal(t.plays.length, 0);
});
test('tracker infers run and pass from native play-type stats and defense reads tracked tendencies', () => {
  const {api} = mount({noController: true});
  const qb = {position: 1, fname: 'Q', lname: 'B', stat_attempts: 0, stat_rush_attempts: 0}, rb = {position: 2, fname: 'R', lname: 'B', stat_rush_attempts: 0};
  const c = baseCont({gmlteam_roster: [[qb, rb], []], gmlsnaps: 0, gmlpossession: 0, gmlquarter: 1, gmlminutes: 14, gmlseconds: 0, gmldown: 1, gmlyards: 10, gmlscrimmage: -25});
  const t = api.createTracker(); api.trackerObserve(t, c);
  qb.stat_attempts = 1; c.gmlminutes = 13; c.gmlseconds = 50; c.gmlscrimmage = -20; c.gmldown = 2; c.gmlyards = 5; c.gmlsnaps = 1;
  let r = api.trackerObserve(t, c); assert.equal(r.resolved.playType, 'pass');
  rb.stat_rush_attempts = 1; c.gmlminutes = 13; c.gmlseconds = 20; c.gmlscrimmage = -15; c.gmldown = 1; c.gmlyards = 10; c.gmlsnaps = 2;
  r = api.trackerObserve(t, c); assert.equal(r.resolved.playType, 'run');
  // Defense adaptation uses tracked play types even when no call log exists.
  const cont = baseCont({gmlpossession: 0, gmlhuman_team: 0}); const m = mount({cont}); const rt = m.api._debug.runtimeFor(cont);
  const row = [20, 20, 30, 30, 0]; const base = m.fn('defense.coverageWeights')(row, {cont, situation: 'first10'});
  rt.tracker.plays = [{possession: 0, playType: 'run'}, {possession: 0, playType: 'run'}, {possession: 0, playType: 'run'}];
  const shifted = m.fn('defense.coverageWeights')(row, {cont, situation: 'first10'});
  assert.deepEqual(Array.from(m.api._debug.recentOffenseTendency(rt, 0, 5)), ['run', 'run', 'run']);
  assert.ok(shifted[0] + shifted[1] > base[0] + base[1]);
  rt.tracker.plays = [{possession: 0, playType: 'pass'}, {possession: 0, playType: 'pass'}, {possession: 0, playType: 'pass'}, {possession: 0, playType: 'pass'}];
  const passShift = m.fn('defense.coverageWeights')(row, {cont, situation: 'first10'});
  assert.ok(passShift[2] + passShift[3] > base[2] + base[3]);
});
function rosterFixture() {
  const away = [
    {position: 1, fname: 'A', lname: 'Quarterback', skill: 7, speed: 5, strength: 5, condition: 100, stat_complete: 8, stat_attempts: 14, stat_yards: 120, stat_touchdowns: 1, stat_int: 0, stat_sacks: 1, stat_rush_attempts: 5, stat_rush_yards: 30, stat_rush_touchdowns: 0, stat_fumbles: 0},
    {position: 2, fname: 'B', lname: 'Back', skill: 7, speed: 6, strength: 7, condition: 82, stat_rush_attempts: 18, stat_rush_yards: 95, stat_rush_touchdowns: 1, stat_attempts: 2, stat_yards: 12, stat_touchdowns: 0, stat_fumbles: 1},
    {position: 4, fname: 'W', lname: 'Wide', skill: 7, speed: 8, strength: 5, condition: 90, stat_attempts: 4, stat_yards: 70, stat_touchdowns: 1, stat_fumbles: 0},
    {position: 6, fname: 'D', lname: 'End', skill: 7, speed: 5, strength: 8, condition: 95, stat_tackles: 6, stat_sacks: 2, stat_int: 0, stat_fumbles: 1},
    {position: 8, fname: 'C', lname: 'Corner', skill: 6, speed: 8, strength: 5, condition: -2, stat_tackles: 4, stat_sacks: 0, stat_int: 1, stat_fumbles: 0}
  ];
  const home = [
    {position: 1, fname: 'G', lname: 'GeorgiaQb', skill: 8, speed: 6, strength: 5, condition: 96, stat_complete: 15, stat_attempts: 22, stat_yards: 210, stat_touchdowns: 2, stat_int: 1, stat_sacks: 2, stat_rush_attempts: 4, stat_rush_yards: 15, stat_rush_touchdowns: 0, stat_fumbles: 0},
    {position: 2, fname: 'R', lname: 'Runner', skill: 7, speed: 7, strength: 6, condition: 88, stat_rush_attempts: 12, stat_rush_yards: 55, stat_rush_touchdowns: 1, stat_attempts: 1, stat_yards: 4, stat_touchdowns: 0, stat_fumbles: 0},
    {position: 3, fname: 'T', lname: 'Tight', skill: 6, speed: 5, strength: 7, condition: 100, stat_attempts: 3, stat_yards: 40, stat_touchdowns: 1, stat_fumbles: 0},
    {position: 7, fname: 'L', lname: 'Linebacker', skill: 7, speed: 6, strength: 7, condition: 93, stat_tackles: 9, stat_sacks: 1, stat_int: 0, stat_fumbles: 0},
    {position: 9, fname: 'S', lname: 'Safety', skill: 7, speed: 7, strength: 5, condition: 91, stat_tackles: 5, stat_sacks: 0, stat_int: 1, stat_fumbles: 0},
    {position: 8, fname: 'C', lname: 'Corner', skill: 6, speed: 8, strength: 5, condition: -2, stat_tackles: 0, stat_sacks: 0, stat_int: 0, stat_fumbles: 0}
  ];
  return [away, home];
}
test('Film Room builds from native player stats, penalties, drives and tracked calls', () => {
  const penalties = [
    {side: 0, label: 'Holding', yards: 10, accepted: true, quarter: 2, minutes: 5, seconds: 12},
    {side: 1, label: 'Pass interference', yards: 15, declined: true, quarter: 2, minutes: 1, seconds: 0},
    {side: 1, label: 'Offside', yards: 5, accepted: false, quarter: 3, minutes: 4, seconds: 0},
    {side: 0, label: 'Face mask', yards: 15, overturned: true, quarter: 3, minutes: 2, seconds: 0},
    {side: 0, label: 'Offsetting holding', yards: 10, accepted: true, offsetting: true, quarter: 3, minutes: 1, seconds: 30},
    {side: 1, label: 'Offsetting face mask', yards: 15, accepted: true, offsetting: true, quarter: 3, minutes: 1, seconds: 30},
    {side: 1, label: 'Special teams coverage foul', yards: 5, accepted: true, recordedOnly: true, quarter: 4, minutes: 6, seconds: 0},
    {side: 1, label: 'Roughing the passer', yards: 15, accepted: true, quarter: 4, minutes: 2, seconds: 0}
  ];
  const cont = baseCont({gmlteam_roster: rosterFixture(), gmlteam_score: [0, 0], gmlquarter: 1, gmlminutes: 14, gmlseconds: 10, gmldown: 1, gmlyards: 10, gmlscrimmage: -25, gmlpossession: 0, gmlsnaps: 0});
  const {api} = mount({cont, penaltyHistory: penalties});
  const t = api.createTracker();
  api.trackerObserve(t, cont);
  Object.assign(cont, {gmlminutes: 13, gmlseconds: 50, gmlscrimmage: 35, gmldown: 1, gmlyards: 10, gmlsnaps: 1});
  api.trackerObserve(t, cont);
  Object.assign(cont, {gmlminutes: 13, gmlseconds: 20, gmlscrimmage: -25, gmldown: 1, gmlyards: 10, gmlpossession: 1, gmlteam_score: [7, 0], gmlsnaps: 2});
  api.trackerObserve(t, cont);
  const r = {tracker: t, callLog: [
    {snapNo: 0, team: 0, call: 'run', quarter: 1, down: 1, spot: -25, distance: 10},
    {snapNo: 2, team: 1, call: 'short', quarter: 1, down: 1, spot: -25, distance: 10},
    {snapNo: 3, team: 1, call: 'long', quarter: 1, down: 2, spot: -20, distance: 7}
  ], momentum: 5};
  const film = api.buildFilmRoom(cont, r);
  assert.equal(film.awayName, 'Army'); assert.equal(film.homeName, 'Georgia'); assert.deepEqual(Array.from(film.abbrs), ['ARMY', 'GEOR']);
  assert.deepEqual(Array.from(film.score), [7, 0]); assert.equal(film.trackedSnaps, 3);
  assert.equal(film.rosterAvailable[0], true); assert.equal(film.rosterAvailable[1], true);
  const away = film.teamStats[0], home = film.teamStats[1];
  assert.equal(away.passYds, 120); assert.equal(away.comp, 8); assert.equal(away.att, 14); assert.equal(away.rushYds, 125); assert.equal(away.sacksAllowed, 1);
  assert.equal(away.takeaways, 1); assert.equal(away.offensiveFumbles, 1); assert.equal(home.passYds, 210); assert.equal(home.rushYds, 70); assert.equal(home.sacksAllowed, 2); assert.equal(home.takeaways, 1);
  assert.equal(film.leadersFlat.passing[0].name, 'G GeorgiaQb'); assert.ok(film.leadersFlat.passing.length >= 2);
  assert.ok(film.leadersFlat.rushing.some(x => x.name === 'B Back')); assert.ok(film.leadersFlat.receiving.some(x => x.name === 'W Wide')); assert.ok(film.leadersFlat.defense.some(x => x.name === 'L Linebacker'));
  assert.ok(film.grades.length >= 4); assert.ok(film.grades[0].grade > 0); assert.ok(film.grades.every(g => typeof g.grade === 'number' && g.name && g.summary));
  assert.ok(film.playerOfGame && film.playerOfGame.name); assert.ok(['ARMY', 'GEOR'].includes(film.playerOfGame.team));
  assert.equal(film.scoring.length, 1); assert.equal(film.scoring[0].team, 'ARMY'); assert.equal(film.scoring[0].result, 'touchdown'); assert.equal(film.scoring[0].points, 7);
  assert.deepEqual(Array.from(film.quarterScores[0]), [7, 0]); assert.equal(film.thirdDown.away.att, 0);
  assert.equal(film.redZone.away.trips, 1); assert.equal(film.redZone.away.scores, 1);
  assert.equal(film.drives.length, 1); assert.equal(film.drives[0].team, 'ARMY'); assert.equal(film.drives[0].result, 'TD'); assert.equal(film.drives[0].points, 7); assert.ok(film.drives[0].yards >= 60);
  assert.ok(film.keyPlays.length >= 1); assert.ok(film.plays.length >= 2); assert.ok(film.plays.some(p => p.call === 'run')); assert.ok(film.plays.some(p => p.text.includes('1ST')));
  assert.equal(film.penalties.away.count, 1); assert.equal(film.penalties.away.yards, 10); assert.equal(film.penalties.home.count, 1); assert.equal(film.penalties.home.yards, 15);
  assert.ok(film.penalties.list.some(p => p.status === 'DECLINED')); assert.ok(film.penalties.list.some(p => p.status === 'OVERTURNED')); assert.ok(film.penalties.list.some(p => p.status === 'NOT ENFORCED')); assert.ok(film.penalties.list.some(p => p.status === 'ENFORCED' && p.team === 'ARMY'));
  assert.equal(film.penalties.list.filter(p => p.status === 'OFFSETTING').length, 2); assert.ok(film.penalties.list.some(p => p.status === 'RECORDED ONLY' && p.team === 'GEOR'));
  assert.equal(film.penalties.away.count, 1); assert.equal(film.penalties.home.count, 1, 'offsetting and recorded-only events are not enforced penalties');
  assert.equal(film.tendencies.calls[0].run, 1); assert.equal(film.tendencies.calls[1].short, 1); assert.equal(film.tendencies.calls[1].long, 1);
  assert.deepEqual(film.weather, api.weatherFor(cont)); assert.ok(film.crowd.noise >= 10);
  // Persist and reload from the same storage.
  assert.equal(api.saveLastFilmRoom(film), true);
  const store = {data: new Map()}; const keep = mount({noController: true}); store.data = keep.store.data;
  assert.equal(keep.api.lastFilmRoom(), null);
  const first = mount({cont}); assert.equal(first.api.saveLastFilmRoom(film), true);
  const second = mount({dom: first.dom, storage: first.store}); const saved = second.api.lastFilmRoom();
  assert.equal(saved.version, 1); assert.deepEqual(Array.from(saved.score), [7, 0]); assert.equal(saved.teamStats[0].passYds, 120); assert.ok(saved.plays.length <= 60); assert.ok(saved.penalties.list.length <= 14);
});
test('runtime installs real modifiers only and CPU offense.call uses scheme with guards', () => {
  const {api, mods, fn, cont, state} = mount();
  const names = Object.keys(mods.lists);
  for (const n of ['offense.call', 'defense.coverageWeights', 'defense.front', 'defense.blitzChance', 'timeout.cpuCall', 'pass.cpuAccuracy', 'kick.cpuDifficultyDistance', 'pass.prepare', 'blocking.resistance', 'development.matchXp']) assert.ok(names.includes(n), n);
  assert.ok(!names.includes('receiverRead'), 'no fake receiverRead modifier');
  assert.equal(api.install(), true); assert.equal(mods.lists['offense.call'].entries.length, 1, 'install is idempotent');
  // CPU offense (Georgia, home, possession 1) returns a valid call on auto.
  const call = fn('offense.call')('auto', {cont}); assert.ok(['run', 'short', 'medium', 'long'].includes(call));
  assert.equal(fn('offense.call')('long', {cont}), 'long');
  // Repeat calls accumulate into the call log.
  cont.gmlsnaps = 1; cont.gmldown = 2; cont.gmlyards = 6; fn('offense.call')('auto', {cont});
  const r = api._debug.runtimeFor(cont); assert.ok(r.callLog.length >= 1); assert.ok(r.callLog.every(e => e.team === 1 && ['run', 'short', 'medium', 'long'].includes(e.call)));
  // Human offense stays auto until the sideline caller picks.
  cont.gmlpossession = 0; cont.gmlsnaps = 2; cont.gmldown = 1; cont.gmlyards = 10;
  assert.equal(fn('offense.call')('auto', {cont}), 'auto');
  const pick = api.pickSidelineCall(cont, 'run'); assert.equal(pick.ok, true); assert.equal(pick.call, 'run'); assert.equal(state.setupCalls, 1);
  assert.equal(fn('offense.call')('auto', {cont}), 'run'); assert.equal(fn('offense.call')('deep', {cont}), 'deep');
  cont.gmlsnaps = 3; assert.equal(fn('offense.call')('auto', {cont}), 'auto', 'call clears after the snap');
  assert.equal(api.pickSidelineCall(cont, 'invalid').ok, false);
  // Online and practice disable the CPU hook.
  const online = mount({online: true}); assert.equal(online.fn('offense.call')('auto', {cont: baseCont({gmlpossession: 1})}), 'auto');
  const practice = mount({global: {gmlgamepractice: true}}); assert.equal(practice.fn('offense.call')('auto', {cont: baseCont({gmlpossession: 1})}), 'auto');
  assert.equal(practice.api.pickSidelineCall(baseCont({gmlpossession: 0}), 'run').ok, false);
});
test('defensive hooks shift coverage, front and pressure for schemes, plans and repetition', () => {
  const cont = baseCont({gmlpossession: 0, gmlhuman_team: 0}); // human offense, CPU Georgia 3-4 defense
  const m = mount({cont});
  const row = [20, 20, 30, 30, 0];
  const base = m.fn('defense.coverageWeights')(row, {cont, situation: 'first10'});
  close(base.reduce((a, b) => a + b, 0), 100, 0.01); assert.equal(base[4], 0); assert.ok(base.every(v => v >= 0));
  assert.ok(base[0] > 20 && base[2] < 40 || base[1] > 20, '3-4 scheme shifts weights toward its shell');
  assert.deepEqual(m.fn('defense.coverageWeights')([1, 2], {cont}), [1, 2]); assert.deepEqual(m.fn('defense.coverageWeights')([1, Number.NaN, 1, 1, 0], {cont}), [1, Number.NaN, 1, 1, 0]);
  assert.equal(m.fn('defense.front')(m.fn('defense.front')('balanced', {cont, situation: 'first10'}), {cont, situation: 'goalLine'}), 'pinched');
  assert.equal(m.fn('defense.front')('balanced', {cont, situation: 'first10'}), 'under', '3-4 native scheme front');
  assert.equal(m.fn('defense.front')('pinched', {cont, situation: 'thirdShort'}), 'pinched', 'short-yardage native front is preserved');
  assert.equal(m.fn('defense.front')('spread', {cont, situation: 'twoMinute'}), 'spread', 'passing-down native front is preserved');
  const blitz = m.fn('defense.blitzChance')(0.2, {cont}); assert.ok(blitz > 0.2 && blitz <= 0.9);
  // CPU replay-habit adjustment after repeated runs.
  const r = m.api._debug.runtimeFor(cont); for (let i = 0; i < 4; i++) r.callLog.push({team: 0, call: 'run', snapNo: i});
  const vsRuns = m.fn('defense.coverageWeights')(row, {cont, situation: 'first10'});
  assert.ok(vsRuns[0] + vsRuns[1] > base[0] + base[1], 'cover 0/1 rise against repeated runs'); assert.ok(vsRuns[2] < base[2]);
  // Human defense plan changes the same real hooks.
  const h = mount({cont: baseCont({gmlpossession: 1, gmlhuman_team: 0})});
  assert.equal(h.api.setPlanPart(h.cont, 'defense', 'pressure-qb').ok, true);
  const pressure = h.fn('defense.coverageWeights')([20, 20, 30, 30, 0], {cont: h.cont, situation: 'first10'});
  assert.ok(pressure[0] > 20 && pressure[1] > 20); close(pressure.reduce((a, b) => a + b, 0), 100, 0.01); assert.equal(pressure[4], 0);
  close(h.fn('defense.blitzChance')(0.2, {cont: h.cont}), 0.3); assert.equal(h.fn('defense.front')('balanced', {cont: h.cont}), 'spread');
  h.api.setPlanPart(h.cont, 'defense', 'prevent-deep');
  const prevent = h.fn('defense.coverageWeights')([20, 20, 30, 30, 0], {cont: h.cont, situation: 'first10'});
  assert.ok(prevent[2] + prevent[3] > 60); close(h.fn('defense.blitzChance')(0.2, {cont: h.cont}), 0.14);
  h.api.setPlanPart(h.cont, 'defense', 'prevent-deep'); assert.equal(h.fn('defense.front')('balanced', {cont: h.cont}), 'spread');
  h.api.setPlanPart(h.cont, 'defense', 'stop-run'); assert.equal(h.fn('defense.front')('balanced', {cont: h.cont}), 'pinched'); close(h.fn('defense.blitzChance')(0.2, {cont: h.cont}), 0.225);
  h.api.setPlanPart(h.cont, 'defense', 'pressure-qb'); close(h.fn('defense.blitzChance')(0.88, {cont: h.cont}), 0.9);
  h.api.setPlanPart(h.cont, 'defense', 'balanced'); assert.deepEqual(Array.from(h.fn('defense.coverageWeights')([20, 20, 30, 30, 0], {cont: h.cont})), [20, 20, 30, 30, 0]);
  // A CPU prevent scheme keeps real prevent weight on a prevent-allowed row.
  let preventName = null;
  for (let i = 0; i < 300 && !preventName; i++) { const name = 'Prevent Test ' + i; if (m.api.teamProfile({name}).defense === 'prevent') preventName = name; }
  assert.ok(preventName, 'generated prevent team exists');
  const pc = baseCont({gmlteam: [teamMap('Army'), {name: preventName}], gmlpossession: 0, gmlhuman_team: 0});
  const pm = mount({cont: pc}); const twoMin = pm.fn('defense.coverageWeights')([10, 10, 15, 45, 20], {cont: pc, situation: 'twoMinute'});
  assert.ok(twoMin[4] > 20, 'prevent scheme raises the prevent weight when the native row allows prevent'); close(twoMin.reduce((a, b) => a + b, 0), 100, 0.01);
});
test('weather and home-field modifiers use native passing, kicking and comfort hooks', () => {
  const cont = baseCont({gmlpossession: 1, gmlhuman_team: 0}); // Georgia home offense
  const rain = mount({cont, weather: {type: () => 'rain', level: () => 'pouring'}});
  assert.ok(rain.fn('pass.cpuAccuracy')(0.8, {cont}) < 0.76); close(rain.fn('pass.cpuAccuracy')(0.8, {cont}), 0.75, 0.011);
  close(rain.fn('kick.cpuDifficultyDistance')(45, {cont}), 41, 1e-9);
  // Indoor venue removes the outdoor weather effects.
  const indoor = mount({cont, weather: {type: () => 'rain', level: () => 'pouring'}, roofs: {forMatch: () => ({roof: 'fixed', name: 'Dome'})}});
  close(indoor.fn('pass.cpuAccuracy')(0.8, {cont}), 0.8, 1e-9); close(indoor.fn('kick.cpuDifficultyDistance')(45, {cont}), 45, 1e-9);
  // Away offense loses accuracy in the loud road stadium.
  const awayCont = baseCont({gmlpossession: 0, gmlhuman_team: 0});
  const away = mount({cont: awayCont, weather: {type: () => 'clear'}});
  const awayVal = away.fn('pass.cpuAccuracy')(0.8, {cont: awayCont}); assert.ok(awayVal < 0.8 && awayVal > 0.74);
  // Human QB comfort composes with existing ability boosts and plans instead of overwriting them.
  const m = mount({cont: baseCont({gmlpossession: 0, gmlhuman_team: 0}), weather: {type: () => 'clear'}});
  const qb = {gmlposition: 1, gmlskill: 8.4, rbAbilityBaseSkill: 8};
  const wx = m.api.weatherFor(m.cont);
  m.fn('pass.prepare')(0, {cont: m.cont, qb});
  assert.ok(qb.gmlskill < 8.4 && qb.gmlskill > 8.0, 'weather/crowd multiplies the already boosted skill'); close(qb.gmlskill, 8.4 * (1 + wx.effects.passAccuracy * 0.6 - (m.api.crowdFor(m.cont).noise / 100) * 0.015), 1e-9);
  const cpuQb = {gmlposition: 1, gmlskill: 8}; const cpuCont = baseCont({gmlpossession: 1, gmlhuman_team: 0});
  m.fn('pass.prepare')(0, {cont: cpuCont, qb: cpuQb}); assert.equal(cpuQb.gmlskill, 8);
  const qbBalanced = {gmlposition: 1, gmlskill: 8}; m.fn('pass.prepare')(0, {cont: m.cont, qb: qbBalanced});
  m.api.setPlanPart(m.cont, 'offense', 'quick-pass');
  const qb2 = {gmlposition: 1, gmlskill: 8}; m.fn('pass.prepare')(0, {cont: m.cont, qb: qb2});
  close(qb2.gmlskill, qbBalanced.gmlskill + 8 * 0.007, 1e-9);
  // Repeated throws never compound our multiplier.
  const repeatQb = {gmlposition: 1, gmlskill: 8}; for (let i = 0; i < 20; i++) m.fn('pass.prepare')(0, {cont: m.cont, qb: repeatQb});
  close(repeatQb.gmlskill, 8 * (1 + wx.effects.passAccuracy * 0.6 - (m.api.crowdFor(m.cont).noise / 100) * 0.015 + 0.007), 1e-6);
  m.api.setPlanPart(m.cont, 'offense', 'balanced'); const balancedAgain = m.fn('pass.prepare')(0, {cont: m.cont, qb: repeatQb});
  close(repeatQb.gmlskill, 8 * (1 + wx.effects.passAccuracy * 0.6 - (m.api.crowdFor(m.cont).noise / 100) * 0.015), 1e-6);
  // An existing ability boost is kept on each throw without stacking.
  const abilityQb = {gmlposition: 1, gmlskill: 8 * 1.15, rbAbilityBaseSkill: 8};
  const abilityFactor = 1 + wx.effects.passAccuracy * 0.6 - (m.api.crowdFor(m.cont).noise / 100) * 0.015;
  for (let i = 0; i < 5; i++) { abilityQb.gmlskill = 8 * 1.15; m.fn('pass.prepare')(0, {cont: m.cont, qb: abilityQb}); close(abilityQb.gmlskill, 8 * 1.15 * abilityFactor, 1e-6); }
  const home = mount({cont: baseCont({gmlpossession: 1, gmlhuman_team: 1}), roofs: {forMatch: () => ({roof: 'fixed', name: 'Dome'})}});
  const homeQb = {gmlposition: 1, gmlskill: 8}; home.fn('pass.prepare')(0, {cont: home.cont, qb: homeQb});
  assert.ok(homeQb.gmlskill > 8, 'home QB gets composure bonus');
  // Online disables these hooks.
  const online = mount({cont, online: true, weather: {type: () => 'rain', level: () => 'pouring'}});
  assert.equal(online.fn('pass.cpuAccuracy')(0.8, {cont}), 0.8); assert.equal(online.fn('kick.cpuDifficultyDistance')(45, {cont}), 45);
});
test('blocking, receiver plan modifiers and scheme-fit development XP are real and scoped', () => {
  const cont = baseCont({gmlpossession: 0, gmlhuman_team: 0}); const m = mount({cont});
  const player = {gmloffense: 1};
  m.api.setPlanPart(cont, 'offense', 'establish-run');
  close(m.fn('blocking.resistance')(1, {cont, player, run: true}), 1.045); assert.equal(m.fn('blocking.resistance')(1, {cont, player, run: false}), 1);
  m.api.setPlanPart(cont, 'offense', 'quick-pass');
  close(m.fn('blocking.resistance')(1, {cont, player, run: false}), 1.035); assert.equal(m.fn('blocking.resistance')(1, {cont, player, run: true}), 1);
  assert.equal(m.fn('blocking.resistance')(1, {cont, player: {}, run: false}), 1);
  const cpuOff = baseCont({gmlpossession: 1, gmlhuman_team: 0});
  m.api.setPlanPart(cpuOff, 'defense', 'pressure-qb');
  close(m.fn('blocking.resistance')(1, {cont: cpuOff, player, run: false}), 0.95); assert.equal(m.fn('blocking.resistance')(1, {cont: cpuOff, player, run: true}), 1);
  // Receiver read quality via the real RBDefense.receiverRead wrapper.
  let nativeCalls = 0;
  const def = {receiverRead(player, defenders, qb, c) { nativeCalls++; return {quality: 50, dangerous: false, projectedSeparation: 60}; }};
  const w = mount({cont, RBDefense: def}); assert.equal(def.receiverRead.__rbufiq, true);
  w.api.setPlanPart(cont, 'offense', 'strike-deep');
  assert.equal(def.receiverRead(player, [], {}, cont).quality, 56);
  w.api.setPlanPart(cont, 'offense', 'target-weak-cb'); assert.equal(def.receiverRead(player, [], {}, cont).quality, 58);
  const defCont = baseCont({gmlpossession: 1, gmlhuman_team: 0}); w.api.setPlanPart(defCont, 'defense', 'prevent-deep');
  assert.equal(def.receiverRead(player, [], {}, defCont).quality, 45);
  w.api.setPlanPart(defCont, 'defense', 'tight-coverage'); assert.equal(def.receiverRead(player, [], {}, defCont).quality, 47.5);
  w.api.setPlanPart(defCont, 'defense', 'balanced'); assert.equal(def.receiverRead(player, [], {}, defCont).quality, 50);
  assert.equal(w.api._debug.wrapReceiverRead(), false, 'wrapper installs once'); assert.equal(nativeCalls, 5);
  // Development XP uses master ownership and team identity; other players and online are unchanged.
  const prospect = {position: 1, fname: 'Pro', lname: 'Spect', skill: 6};
  const master = {gmlmyteam_id: 202, gmlteamlist: [teamMap('Army', {uid: 101}), teamMap('Georgia', {uid: 202})], gmlroster: [prospect]};
  const dev = mount({noController: true, master});
  const boosted = dev.fn('development.matchXp')(100, {master, player: prospect, played: true}); assert.ok(boosted > 100 && boosted <= 105);
  assert.equal(dev.fn('development.matchXp')(100, {master, player: {position: 1}, played: true}), 100, 'non-roster player is unchanged');
  const onlineDev = mount({noController: true, master, online: true}); assert.equal(onlineDev.fn('development.matchXp')(100, {master, player: prospect, played: true}), 100);
});
test('CPU timeout hook evaluates from the CPU team perspective and respects existing calls', () => {
  const cont = baseCont({gmlquarter: 4, gmlminutes: 0, gmlseconds: 20, gmlteam_score: [7, 0], gmlhuman_team: 0, gmltimeouts: 2, gmltimeouts_p2: 2});
  const m = mount({cont});
  assert.equal(m.fn('timeout.cpuCall')(false, {cont}), true); assert.equal(m.fn('timeout.cpuCall')(true, {cont}), true);
  cont.gmlteam_score = [14, 0]; assert.equal(m.fn('timeout.cpuCall')(false, {cont}), false, 'not when down two scores');
  cont.gmlteam_score = [0, 7]; assert.equal(m.fn('timeout.cpuCall')(false, {cont}), false, 'CPU leading does not stop the clock for the opponent');
  cont.gmlteam_score = [7, 0]; cont.gmlseconds = 50; assert.equal(m.fn('timeout.cpuCall')(false, {cont}), false);
  cont.gmlseconds = 20; cont.gmltimeouts = 3; cont.gmltimeouts_p2 = 0; assert.equal(m.fn('timeout.cpuCall')(false, {cont}), false, 'CPU side has no timeouts even when the human side does');
  cont.gmltimeouts = 0; cont.gmltimeouts_p2 = 2; assert.equal(m.fn('timeout.cpuCall')(false, {cont}), true, 'CPU side has timeouts');
  assert.equal(mount({cont, online: true}).fn('timeout.cpuCall')(false, {cont}), false);
});
test('feature hub FOOTBALL IQ card closes the hub and opens the Football IQ Film Room', () => {
  const m = mount({noController: true});
  runInNewContext(readFileSync(new URL('./feature-hub.js', import.meta.url), 'utf8'), {window: m.root, console});
  assert.equal(m.root.RBEFeatureHub.guide(), true);
  assert.ok(all(m.dom.document.body, e => e.textContent === 'FOOTBALL IQ').length >= 1);
  const open = buttonByText(m.dom.document.body, 'OPEN FOOTBALL IQ'); assert.ok(open); open.click();
  const overlay = m.dom.document.getElementById('rbufiq-overlay'); assert.ok(overlay); assert.equal(overlay.style.display, 'flex');
  assert.ok(text(overlay).includes('FOOTBALL IQ • HUB')); assert.ok(text(overlay).includes('No tracked game is saved yet'));
  assert.equal(m.dom.document.body.children.some(e => e.className === 'rbe-feature-hub'), false, 'feature hub closes after routing');
});
function clickTab(dom, tab) { const o = dom.document.getElementById('rbufiq-overlay'); const t = all(o, e => e.tagName === 'button' && e.attrs && e.attrs['data-tab'] === tab)[0]; assert.ok(t, 'tab ' + tab); t.click(); return o; }
function buttonByText(node, label) { return buttons(node).find(b => b.textContent === label); }
test('Football IQ hub overlay shows schemes and saved film room without dead controls', () => {
  const {api, dom, store} = mount({noController: true});
  assert.equal(api.show('schemes'), true); const overlay = dom.document.getElementById('rbufiq-overlay');
  assert.equal(overlay.style.display, 'flex'); const hubText = text(overlay);
  assert.ok(hubText.includes('FOOTBALL IQ • HUB')); assert.ok(hubText.includes('OFFENSIVE SCHEMES')); assert.ok(hubText.includes('TRIPLE OPTION')); assert.ok(hubText.includes('ZONE BLITZ'));
  assert.ok(hubText.includes('Not yet wired here')); assert.ok(buttonByText(overlay, 'CLOSE'));
  clickTab(dom, 'plan'); assert.ok(text(overlay).includes('LIVE TOOLS NEED A GAME'));
  clickTab(dom, 'film'); assert.ok(text(overlay).includes('No tracked game is saved yet'));
  assert.equal(api.close(), true); assert.equal(overlay.style.display, 'none');
  // Saved film renders the complete report in the hub.
  const cont = baseCont({gmlteam_roster: rosterFixture(), gmlteam_score: [7, 3], gmlquarter: 4, gmlminutes: 0, gmlseconds: 0});
  const live = mount({cont}); const t = live.api.createTracker(); live.api.trackerObserve(t, cont);
  const film = live.api.buildFilmRoom(cont, {tracker: t, callLog: [], momentum: 0});
  live.api.saveLastFilmRoom(film);
  const hub = mount({noController: true, dom: live.dom, storage: live.store});
  hub.api.show('film');
  const filmText = text(live.dom.document.getElementById('rbufiq-overlay'));
  assert.ok(filmText.includes('FINAL FILM ROOM')); assert.ok(filmText.includes('TEAM STATISTICS')); assert.ok(filmText.includes('PLAYER OF THE GAME')); assert.ok(filmText.includes('PLAY-CALLING TENDENCIES')); assert.ok(filmText.includes('Tracked 1 snaps'));
});
test('live match tick shows conditions banner, IQ button, and pauses/resumes through native pause', () => {
  const cont = baseCont({gmlteam_roster: rosterFixture(), gmlpossession: 1, gmlteam_score: [0, 0], gmlquarter: 1, gmlminutes: 15, gmlseconds: 0});
  const m = mount({cont, weather: {type: () => 'rain', level: () => 'pouring'}, pregame: {active: () => false}});
  m.root.RBUPregame = {active: () => false};
  assert.equal(m.api.status().live, true); assert.equal(m.api.tick(), true);
  const fab = m.dom.document.body.children.find(e => e.id === 'rbufiq-fab'), banner = m.dom.document.body.children.find(e => e.id === 'rbufiq-banner');
  assert.ok(fab && banner); assert.equal(fab.style.display, 'flex');
  const bannerText = text(banner).toUpperCase(); assert.ok(bannerText.includes('ARMY (TRIPLE OPTION / 4-3) AT GEORGIA (PRO STYLE / 3-4)'), text(banner)); assert.ok(bannerText.includes('HEAVY RAIN')); assert.ok(bannerText.includes('TAP IQ FOR GAME PLAN'));
  // Opening pauses the native game once and hides the button; closing resumes.
  fab.click(); assert.equal(m.api.isOpen(), true); assert.equal(m.state.pauseCalls, 1); assert.equal(m.state.paused, true); assert.equal(fab.style.display, 'none');
  const overlay = m.dom.document.getElementById('rbufiq-overlay');
  let planText = text(overlay); for (const part of ['OPPONENT SCOUTING • GEORGIA', '11-1', 'PRO STYLE offense', 'KEY PLAYERS', 'INJURY REPORT', 'OUT: C Corner', 'PROJECTED STARTERS']) assert.ok(planText.includes(part), 'plan missing ' + part + ' in: ' + planText.slice(0, 1800));
  // Changing game plan priorities stores real plans.
  const selects = all(overlay, e => e.tagName === 'select'); assert.equal(selects.length, 2); assert.equal(selects[0].attrs['data-plan'], 'offense'); assert.equal(selects[1].attrs['data-plan'], 'defense');
  selects[0].value = 'establish-run'; selects[0].onchange();
  assert.equal(m.api.planFor(cont).offense, 'establish-run'); assert.ok(text(overlay).includes('ESTABLISH THE RUN: Run blocking +4.5%'));
  const selects2 = all(overlay, e => e.tagName === 'select'); selects2[1].value = 'pressure-qb'; selects2[1].onchange();
  assert.equal(m.api.planFor(cont).defense, 'pressure-qb');
  buttonByText(overlay, 'CLEAR PLAN').click(); assert.equal(m.api.planFor(cont).offense, 'balanced'); assert.ok(text(overlay).includes('Game plan reset to balanced.'));
  // Sideline tab while the CPU has the ball has no active play-call buttons.
  clickTab(m.dom, 'sideline'); assert.ok(text(overlay).includes('SIDELINE COMMAND')); assert.ok(text(overlay).includes('Play-call buttons are available when your offense has the ball')); assert.ok(text(overlay).includes('LOWEST CONDITION')); assert.ok(text(overlay).includes('OUT: C Corner'));
  // Hand the ball to the human offense: call buttons work and redraw the real play.
  cont.gmlpossession = 0; cont.gmlsnaps = 1; clickTab(m.dom, 'sideline');
  const runBtn = buttonByText(overlay, 'RUN'); assert.ok(runBtn); assert.equal(runBtn.disabled, false);
  const beforeSetup = m.state.setupCalls; runBtn.click();
  assert.equal(m.state.setupCalls, beforeSetup + 1); assert.equal(m.api.isOpen(), false); assert.equal(m.state.pauseCalls, 2); assert.equal(m.state.paused, false);
  // The pick is seen by offense.call until the snap.
  assert.equal(m.fn('offense.call')('auto', {cont}), 'run');
  // Close reveals the FAB on the next tick and the banner hides on snap change.
  m.api.tick(); assert.equal(m.dom.document.body.children.find(e => e.id === 'rbufiq-fab').style.display, 'flex');
  assert.equal(m.dom.document.body.children.some(e => e.id === 'rbufiq-banner'), false, 'banner hides after the first snap');
  // Reopen sideline: timeout button reflects real team timeouts and calls the native script.
  m.api.show('sideline'); clickTab(m.dom, 'sideline');
  cont.gmltimeouts = 0; cont.gmltimeouts_p2 = 0; m.api.render();
  let toBtn = buttons(overlay).find(b => b.textContent.startsWith('CALL TIMEOUT')); assert.ok(toBtn); assert.equal(toBtn.disabled, true);
  cont.gmltimeouts = 2; m.api.render(); toBtn = buttons(overlay).find(b => b.textContent.startsWith('CALL TIMEOUT')); assert.equal(toBtn.disabled, false);
  toBtn.click(); assert.equal(m.state.timeoutCalls, 1); assert.ok(text(overlay).includes('Timeout request sent.'));
  // Live Film Room and Schemes tabs render from the live game.
  clickTab(m.dom, 'film'); const filmText = text(overlay); assert.ok(filmText.includes('LIVE FILM ROOM • ARMY AT GEORGIA')); assert.ok(filmText.includes('TEAM STATISTICS')); assert.ok(filmText.includes('PLAYER STATISTICS')); assert.ok(filmText.includes('sampled from pre-snap game state'));
  clickTab(m.dom, 'schemes'); const schemeText = text(overlay); assert.ok(schemeText.includes('MATCHUP IDENTITIES')); assert.ok(schemeText.includes('AWAY • Army')); assert.ok(schemeText.includes('HOME • Georgia')); assert.ok(schemeText.includes('ACTIVE'));
});
test('live UI guards: pre-paused native game, boot overlay, online and practice hide tools', () => {
  const cont = baseCont({gmlpossession: 1});
  const pre = mount({cont, paused: true}); pre.api.show('plan'); assert.equal(pre.state.pauseCalls, 0, 'does not double-toggle an already paused game');
  pre.api.close(); assert.equal(pre.state.paused, true); assert.equal(pre.state.pauseCalls, 0);
  const boot = mount({cont}); const bootEl = boot.dom.document.createElement('div'); bootEl.id = 'rbu-boot'; boot.dom.document.body.appendChild(bootEl);
  assert.equal(boot.api.tick(), false); assert.equal(boot.dom.document.body.children.some(e => e.id === 'rbufiq-fab'), false);
  const online = mount({cont, online: true}); assert.equal(online.api.tick(), false); assert.equal(online.api.show('plan'), true); assert.ok(text(online.dom.document.getElementById('rbufiq-overlay')).includes('LIVE TOOLS NEED A GAME'));
  const practice = mount({cont, global: {gmlgamepractice: true}}); assert.equal(practice.api.tick(), false);
  const pregame = mount({cont, pregame: {active: () => true}}); pregame.api.tick(); assert.equal(pregame.dom.document.body.children.some(e => e.id === 'rbufiq-banner'), false, 'banner waits for pregame presentation to finish');
  // The FAB and banner reappear after the pregame screen closes.
  pregame.root.RBUPregame.active = () => false; pregame.api.tick(); assert.ok(pregame.dom.document.body.children.some(e => e.id === 'rbufiq-banner'));
  // Saved film from a finished game is stored automatically at Q4 0:00.
  const finalCont = baseCont({gmlteam_roster: rosterFixture(), gmlteam_score: [7, 3], gmlquarter: 4, gmlminutes: 0, gmlseconds: 0, gmlsnaps: 5, gmlpossession: 1});
  const fin = mount({cont: finalCont}); fin.api.tick(); const r = fin.api._debug.runtimeFor(finalCont); assert.equal(r.savedFinal, true); assert.ok(fin.api.lastFilmRoom()); assert.equal(fin.api.lastFilmRoom().final, true);
  // Overtime or a changed final score saves the Film Room again.
  Object.assign(finalCont, {gmlquarter: 5, gmlminutes: 0, gmlseconds: 0, gmlteam_score: [13, 3], gmlsnaps: 8}); fin.api.tick();
  assert.equal(fin.api.lastFilmRoom().quarter, 5); assert.equal(fin.api.lastFilmRoom().score[0], 13); assert.equal(fin.api.lastFilmRoom().final, true);
  const firstKey = r.savedFinalKey; assert.ok(firstKey && firstKey.includes('13|3|8'));
});
