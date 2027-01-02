import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';

const SOURCE = readFileSync(new URL('./professional.js', import.meta.url), 'utf8');
const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`);

function makeModifiers() {
  const lists = {};
  const api = name => (lists[name] ??= {
    entries: [],
    add(id, fn) { const hit = this.entries.find(e => e.id === id); if (hit) hit.fn = fn; else this.entries.push({id, fn}); },
    apply(value, ctx) { let v = value; for (const e of this.entries) { const out = e.fn(v, ctx); if (out !== undefined) v = out; } return v; }
  });
  return {lists, api};
}

function fakeIQ() {
  return {
    profileForTeam: (c, side) => side === 0
      ? {offense: 'multiple', defense: '4-3', aggression: 55, tempo: 60, offenseRating: 6, defenseRating: 5}
      : {offense: 'air-raid', defense: '4-3', aggression: 65, tempo: 70, offenseRating: 8, defenseRating: 6},
    weatherFor: () => ({id: 'clear', label: 'CLEAR', indoor: false, tempF: 68, windMph: 4, effects: {passAccuracy: 0, kickDifficulty: 0, runBias: 0}}),
    crowdFor: () => ({noise: 55, homeSide: 1, neutral: false, homeAdvantage: 0.55}),
    collectRoster: (c, side) => side === 0
      ? [{pos: 'DL', power: 4}, {pos: 'RB', skill: 7}, {pos: 'WR', skill: 6}]
      : [{pos: 'DL', power: 8}, {pos: 'DL', power: 8}, {pos: 'DL', power: 8}, {pos: 'DL', power: 8}, {pos: 'RB', skill: 9}, {pos: 'WR', skill: 8}]
  };
}

function baseCont(overrides = {}) {
  return {
    gmlteam: [{name: 'Army', uid: 1}, {name: 'Georgia', uid: 2}],
    gmlteam_score: [7, 10], gmlpossession: 0, gmlhuman_team: 0, gmldown: 3, gmlyards: 8,
    gmlscrimmage: -25, gmlquarter: 4, gmlminutes: 1, gmlseconds: 30, gmlsnaps: 12,
    gmlstate: 2, gmlkicking: 0, gmltimeouts: 3, gmlplay_start: 1000, ...overrides
  };
}

function mount(opts = {}) {
  const {lists, api: mods} = makeModifiers();
  const state = {setting: opts.setting ?? 5, online: !!opts.online, both: !!opts.bothHuman, cont: opts.cont || baseCont()};
  const offPlayers = opts.offPlayers || [];
  const defPlayers = opts.defPlayers || [];
  const formation = opts.formation || function formation() { return 'native'; };
  const scripts = opts.scripts || [formation];
  const sandbox = {
    console,
    Math: Object.assign(Object.create(Math), {random: typeof opts.random === 'function' ? opts.random : () => opts.random ?? 0.9}),
    RBC27: {controller: () => state.cont, online: () => state.online, bothHuman: () => state.both, modifiers: mods},
    RBC27Difficulty: {setting: () => state.setting},
    RBDefense: opts.RBDefense || {selected: null, liveSnap: false},
    RBGameplayRatings: opts.RBGameplayRatings || {power: p => p.power ?? 5},
    YYASSET_REF: id => id,
    GetWithArray: id => id === 0x6c ? offPlayers : id === 0x6d ? defPlayers : (Array.isArray(id) ? id : []),
    // Engine GML point_direction mirrors y (y grows down): up is 90, down is 270.
    point_direction: (x1, y1, x2, y2) => {
      const dx = x2 - x1, dy = y2 - y1;
      if (dx === 0 && dy === 0) return 0;
      return (360 - Math.atan2(dy, dx) * 180 / Math.PI) % 360;
    },
    g_pBuiltIn: {get_current_time: () => opts.now ?? 4000},
    gml_Script_s_choose_defensive_formation: formation,
    JSON_game: {Scripts: scripts}
  };
  if (opts.footballIq !== false) sandbox.RBFootballIQ = opts.footballIq || fakeIQ();
  if (opts.weather) sandbox.RBFootballIQ = Object.assign(sandbox.RBFootballIQ || fakeIQ(), {weatherFor: () => opts.weather});
  if (opts.crowd) sandbox.RBFootballIQ = Object.assign(sandbox.RBFootballIQ || fakeIQ(), {crowdFor: () => opts.crowd});
  sandbox.window = sandbox;
  runInNewContext(SOURCE, sandbox);
  const api = sandbox.RBC27Professional;
  return {sandbox, lists, mods, state, api, d: api?._debug, offPlayers, defPlayers, formation, scripts};
}

const players = () => {
  const qb = {gmloffense: true, gmlposition: 1, gmlpmap: -4, x: 300, y: 300, power: 5, skill: 5, stamina: 5, strength: 5};
  const wr = {gmloffense: true, gmlposition: 4, gmlpmap: 101, x: 500, y: 240, power: 5, skill: 8, stamina: 8, strength: 5, gmlmy_route_name: 'route_post'};
  const wr2 = {gmloffense: true, gmlposition: 4, gmlpmap: 102, x: 500, y: 360, power: 5, skill: 6, stamina: 7, strength: 5, gmlmy_route_name: 'route_slant'};
  const dl = {gmloffense: false, gmlposition: 6, gmlpmap: -4, x: 330, y: 300, power: 8, skill: 8, stamina: 8, strength: 8, hspeed: 0, vspeed: 0};
  const db = {gmloffense: false, gmlposition: 8, gmlpmap: -4, x: 450, y: 240, power: 5, skill: 8, stamina: 8, strength: 5};
  return {qb, wr, wr2, dl, db, ol: {gmloffense: true, gmlposition: 5, gmlpmap: -4, power: 5, skill: 5, stamina: 5, strength: 5}, rb: {gmloffense: true, gmlposition: 2, gmlpmap: -4, power: 4, skill: 5, stamina: 5, strength: 4}};
};

test('Professional registers all gameplay modifiers and is gated to the fifth difficulty offline', () => {
  const m = mount({offPlayers: [players().qb], defPlayers: [players().dl]});
  for (const name of ['pass.released', 'pass.cpuAccuracy', 'blocking.resistance', 'tackle.strength', 'ratings.matchSetup',
    'catch.tipped', 'defense.coverageWeights', 'defense.front', 'defense.blitzChance', 'defense.shade',
    'run.readDelay', 'run.scrambleDelay', 'run.interceptShare', 'run.pursuit', 'defense.recoveryFrames',
    'offense.call', 'play.resolved']) assert.equal(m.lists[name]?.entries?.length, 1, name);
  assert.equal(m.api.selected(), true);
  assert.equal(m.api.active(), true);
  m.state.online = true; assert.equal(m.api.active(), false);
  m.state.online = false; m.state.setting = 4; assert.equal(m.api.active(), false);
  m.state.setting = 5; m.state.both = true; assert.equal(m.api.active(), false);
  m.state.both = false; assert.equal(m.api.active(), true);
});

test('pressure throw error is bounded and scales with pressure, skill, fatigue, weather and home-field advantage', () => {
  const {d} = mount();
  const base = {pressure: 0.8, skill: 5, fitness: 1, weather: {indoor: false, windMph: 0, effects: {passAccuracy: 0}},
    crowd: {noise: 60, homeSide: 1}, homeSide: null, offSide: 0, roll: 0.9};
  assert.equal(d.throwError({...base, pressure: 0}), 0);
  const avg = Math.abs(d.throwError(base));
  const elite = Math.abs(d.throwError({...base, skill: 9}));
  const weak = Math.abs(d.throwError({...base, skill: 2}));
  assert.ok(avg > 0);
  assert.ok(elite < avg, 'elite QB should miss by less');
  assert.ok(weak > avg, 'weak QB should miss by more');
  assert.ok(Math.abs(d.throwError({...base, pressure: 0.35})) < avg, 'less pressure should mean less error');
  assert.ok(Math.abs(d.throwError({...base, fitness: 0.55})) > avg, 'fatigue should increase error');
  const snow = {id: 'snow', indoor: false, windMph: 18, effects: {passAccuracy: -0.055}};
  assert.ok(Math.abs(d.throwError({...base, weather: snow})) > avg, 'snow/wind should increase error');
  const away = Math.abs(d.throwError({...base, homeSide: 1, offSide: 0, crowd: {noise: 90}}));
  const home = Math.abs(d.throwError({...base, homeSide: 1, offSide: 1, crowd: {noise: 90}}));
  assert.ok(away > home, 'away crowd noise should hurt more than home');
  assert.equal(d.throwError({...base, homeSide: null, neutral: true}), avg, 'neutral site has no crowd modifier');
  const maxed = d.throwError({...base, pressure: 1, skill: 1, fitness: 0.35, weather: {indoor: false, windMph: 45, effects: {passAccuracy: -0.08}},
    crowd: {noise: 100}, homeSide: 1, offSide: 0, roll: 0.99999});
  assert.ok(Math.abs(maxed) <= 8.000001, 'error is capped at 8 degrees');
});

test('pass rush, tackling and pursuit factors keep weak and elite players far apart', () => {
  const {d} = mount();
  const eliteRush = d.passBlockFactor(9, 3, 0.9), weakRush = d.passBlockFactor(3, 9, 1);
  assert.ok(eliteRush < 0.75, `elite rusher should collapse weak protection (${eliteRush})`);
  assert.ok(weakRush > 0.9, `weak rusher should not beat elite protection (${weakRush})`);
  assert.ok(d.passBlockFactor(7, 5, 0.7) < d.passBlockFactor(7, 5, 1), 'tired blocker holds less');
  assert.ok(d.passBlockFactor(7, 5, 1) <= 0.96 && d.passBlockFactor(7, 5, 1) >= 0.68);
  assert.ok(d.tackleFactor(9, 3, 1, 1) > d.tackleFactor(5, 5, 1, 1));
  assert.ok(d.tackleFactor(5, 5, 1, 1) > d.tackleFactor(3, 9, 1, 1));
  assert.ok(d.tackleFactor(3, 9, 1, 1) < 1);
  assert.ok(d.tackleFactor(9, 1, 1, 1) <= 1.28 && d.tackleFactor(1, 9, 1, 1) >= 0.82);
  for (const fn of [d.scrambleFactor, d.readFactor, d.recoveryFactor]) {
    assert.ok(fn(9, 1, false) < fn(3, 1, false), fn.name + ' elite reacts faster');
    assert.ok(fn(6, 1, true) < fn(6, 1, false), fn.name + ' repetition speeds recognition');
  }
  assert.ok(d.recoveryFactor(5, 0.5, false) > d.recoveryFactor(5, 1, false), 'tired defender recovers slower');
  assert.ok(d.pursuitBurst(9, 1, false) > d.pursuitBurst(3, 0.6, false));
  assert.ok(d.pursuitBurst(10, 1, true) <= 0.075);
  assert.ok(d.rushAccelFactor(9, 1) > d.rushAccelFactor(3, 1));
});

test('CPU offense uses team identity, clock, score, down/distance and avoids repeating calls', () => {
  const {d} = mount();
  const base = {profile: {offense: 'multiple', aggression: 50, offenseRating: 6, defenseRating: 6},
    state: {down: 1, distance: 10, spot: -25, quarter: 1, clock: 800, scoreDiff: 0},
    recentCalls: [], defenseTendency: {}, roll: 0.5};
  const triple = d.cpuOffenseCall({...base, profile: {offense: 'triple-option', aggression: 50, offenseRating: 6}, roll: 0.95});
  const raid = d.cpuOffenseCall({...base, profile: {offense: 'air-raid', aggression: 60, offenseRating: 6}, roll: 0.95});
  assert.ok(triple.weights.run > raid.weights.run, 'triple-option should lean run');
  assert.ok(raid.weights.short + raid.weights.medium > raid.weights.run, 'air-raid should lean pass');
  assert.equal(triple.weights.short + triple.weights.medium + triple.weights.long + triple.weights.run > 0.99, true);

  const leading = d.cpuOffenseCall({...base, profile: {offense: 'air-raid', aggression: 70, offenseRating: 8},
    state: {down: 2, distance: 7, spot: 10, quarter: 4, clock: 60, scoreDiff: 3},
    recentCalls: ['long', 'long', 'long'], roll: 0.1});
  assert.equal(leading.call, 'run', 'leading late should burn clock');
  assert.ok(leading.weights.run > leading.weights.short && leading.weights.run > leading.weights.medium);
  const trailing = d.cpuOffenseCall({...base, profile: {offense: 'power-run', aggression: 50, offenseRating: 6},
    state: {down: 3, distance: 10, spot: 20, quarter: 4, clock: 45, scoreDiff: -4},
    recentCalls: ['run', 'run', 'run'], roll: 0.95});
  assert.notEqual(trailing.call, 'run', 'trailing late should pass');
  assert.ok(trailing.weights.run <= 0.05, 'run is nearly removed in a two-minute comeback');

  const repeated = d.cpuOffenseCall({...base, profile: {offense: 'pro-style', aggression: 55, offenseRating: 6},
    recentCalls: ['short', 'short', 'short', 'short', 'short'], roll: 0.2});
  assert.notEqual(repeated.call, 'short', 'repeated play call should be countered by another call');
  assert.ok(repeated.weights.short < Math.max(repeated.weights.run, repeated.weights.medium, repeated.weights.long));

  const thirdShort = d.cpuOffenseCall({...base, profile: {offense: 'air-raid', aggression: 60, offenseRating: 6},
    state: {down: 3, distance: 2, spot: 0, quarter: 1, clock: 700, scoreDiff: 0}, roll: 0.5});
  const thirdLong = d.cpuOffenseCall({...base, profile: {offense: 'air-raid', aggression: 60, offenseRating: 6},
    state: {down: 3, distance: 12, spot: 0, quarter: 1, clock: 700, scoreDiff: 0}, roll: 0.5});
  assert.ok(thirdShort.weights.run + thirdShort.weights.short > thirdLong.weights.run + thirdLong.weights.short);
  const redZone = d.cpuOffenseCall({...base, profile: {offense: 'air-raid', aggression: 60, offenseRating: 6},
    state: {down: 1, distance: 10, spot: 40, quarter: 1, clock: 500, scoreDiff: 0}, roll: 0.5});
  const openField = d.cpuOffenseCall({...base, profile: {offense: 'air-raid', aggression: 60, offenseRating: 6},
    state: {down: 1, distance: 10, spot: -25, quarter: 1, clock: 500, scoreDiff: 0}, roll: 0.5});
  assert.ok(redZone.weights.run > openField.weights.run);
  assert.ok(redZone.weights.long < openField.weights.long);
  const weather = d.cpuOffenseCall({...base, profile: {offense: 'spread', aggression: 55, offenseRating: 6},
    weather: {effects: {runBias: 0.09}}, roll: 0.5});
  const dry = d.cpuOffenseCall({...base, profile: {offense: 'spread', aggression: 55, offenseRating: 6},
    weather: {effects: {runBias: 0}}, roll: 0.5});
  assert.ok(weather.weights.run > dry.weights.run, 'bad weather should raise run bias');
});

test('CPU offense attacks the user defense tendencies instead of running into them', () => {
  const {d} = mount();
  const input = {base: 'auto', profile: {offense: 'pro-style', aggression: 55, offenseRating: 6, defenseRating: 6},
    state: {down: 2, distance: 8, spot: 0, quarter: 1, clock: 700, scoreDiff: 0}, roll: 0.5};
  const none = d.cpuOffenseCall({...input, defenseTendency: {samples: 0}});
  const pressure = d.cpuOffenseCall({...input, defenseTendency: d.analyzeDefenseSamples([
    {coverage: 2, blitz: true, front: 'spread', controlledPos: 6},
    {coverage: 2, blitz: true, front: 'spread', controlledPos: 6},
    {coverage: 2, blitz: true, front: 'spread', controlledPos: 6}
  ])});
  assert.ok(pressure.weights.short > none.weights.short, 'blitz should push quick passes');
  assert.ok(pressure.weights.run > none.weights.run, 'blitz should also allow draws');
  assert.ok(pressure.weights.long < none.weights.long || pressure.reason.includes('pressure'));
  const repeatedCoverage = d.cpuOffenseCall({...input, defenseTendency: d.analyzeDefenseSamples([
    {coverage: 0, blitz: false, front: 'balanced', controlledPos: null},
    {coverage: 0, blitz: false, front: 'balanced', controlledPos: null},
    {coverage: 0, blitz: false, front: 'balanced', controlledPos: null}
  ])});
  assert.ok(repeatedCoverage.weights.short > none.weights.short, 'repeated Cover 0 should be attacked quickly');
  const frontPinched = d.cpuOffenseCall({...input, defenseTendency: d.analyzeDefenseSamples([
    {coverage: 1, blitz: false, front: 'pinched', controlledPos: null},
    {coverage: 1, blitz: false, front: 'pinched', controlledPos: null},
    {coverage: 1, blitz: false, front: 'pinched', controlledPos: null}
  ])});
  assert.ok(frontPinched.weights.medium > none.weights.medium, 'loaded box should invite play-action');
  const userDb = d.cpuOffenseCall({...input, defenseTendency: d.analyzeDefenseSamples([
    {coverage: 3, blitz: false, front: 'balanced', controlledPos: 8},
    {coverage: 3, blitz: false, front: 'balanced', controlledPos: 8},
    {coverage: 3, blitz: false, front: 'balanced', controlledPos: 8}
  ])});
  assert.ok(userDb.weights.run > none.weights.run, 'user controlling a safety should invite runs');
});

test('defensive tendency analysis reads routes, targets, holds and runs', () => {
  const {d} = mount();
  const deepPass = n => ({kind: 'pass', targetKey: 'p101', routes: ['route_post', 'route_slant'], routeName: 'route_post', depth: 'deep', concept: 'postDig', holdMs: 3000, snap: n});
  const t = d.analyzeTendency([deepPass(1), deepPass(2), deepPass(3)], [deepPass(1), deepPass(2), deepPass(3)]);
  assert.equal(t.repeatedTarget, true);
  assert.equal(t.repeatedDeep, true);
  assert.equal(t.repeatedConcept, true);
  assert.equal(t.targetShare, 1);
  assert.ok(t.avgHoldMs >= 2999);
  const cov = d.coverageFactors(t);
  assert.ok(cov[3] > cov[1], 'deep repetition should load deeper coverage');
  assert.ok(cov[2] > cov[0]);
  const row = [20, 20, 40, 20, 0];
  const out = d.applyCoverageFactors(row, cov);
  assert.equal(out.length, 5);
  assert.equal(out[4], 0, 'prevent stays off when not allowed');
  assert.ok(out[3] / row[3] > out[1] / row[1]);
  assert.ok(d.blitzDelta(t) >= 0.14, 'long holds should raise blitz rate');
  assert.equal(d.frontFor(t, 'balanced'), 'spread');
  assert.equal(d.shadeWeight(t) >= 0.55, true, 'favorite target should get safety shade');

  const runs = [1, 2, 3].map(n => ({kind: 'run', side: 'left', snap: n}));
  const rt = d.analyzeTendency(runs, []);
  assert.equal(rt.runRate, 1);
  assert.equal(rt.consecutiveRuns, 3);
  assert.equal(d.frontFor(rt, 'balanced'), 'pinched');
  assert.ok(d.coverageFactors(rt)[1] > 0);
  assert.ok(d.blitzDelta(rt) > 0);

  const shortPass = n => ({kind: 'pass', targetKey: 'p102', routes: ['route_slant', 'route_flat'], routeName: 'route_slant', depth: 'short', holdMs: 1100, snap: n});
  const st = d.analyzeTendency([shortPass(1), shortPass(2), shortPass(3)], [shortPass(1), shortPass(2), shortPass(3)]);
  assert.equal(st.repeatedShort, true);
  assert.equal(d.routeDepth('route_slant'), 'short');
  assert.equal(d.routeDepth('route_post'), 'deep');
  assert.equal(d.routeDepth('route_dig'), 'cross');
  assert.ok(d.coverageFactors(st)[2] > 0);
  const ds = d.analyzeDefenseSamples([
    {coverage: 2, blitz: false, front: 'balanced', controlledPos: 7},
    {coverage: 2, blitz: true, front: 'spread', controlledPos: 7},
    {coverage: 2, blitz: true, front: 'spread', controlledPos: 7}
  ]);
  assert.equal(ds.samples, 3);
  assert.equal(ds.zoneRate, 1);
  assert.equal(ds.sameCoverageStreak, 3);
  assert.equal(ds.blitzRate, 2 / 3);
  assert.equal(ds.controlledPos, 7);
  assert.equal(ds.controlStreak, 3);
});

test('disguised blitz probability rises with defensive quality and repetition', () => {
  const {d} = mount();
  const weak = d.disguiseChance({aggression: 45, defenseRating: 2}, {samples: 0});
  const elite = d.disguiseChance({aggression: 70, defenseRating: 9}, {samples: 0});
  assert.ok(weak >= 0.25 && elite <= 0.8);
  assert.ok(elite > weak);
  const repeated = d.disguiseChance({aggression: 70, defenseRating: 9}, {passRate: 0.7, repeatedDeep: true, repeatedTarget: true});
  assert.ok(repeated > elite);
});

test('user passing records routes/targets and pressure changes throw direction only under Professional', () => {
  const p = players();
  const m = mount({offPlayers: [p.qb, p.wr, p.wr2], defPlayers: [p.dl, p.db]});
  const ball = {gmlstate: 3, gmldirec: 0, x: 300, y: 300};
  m.mods('pass.released').apply(false, {ball});
  assert.ok(Math.abs(ball.gmldirec) > 0.5, 'pressure should move a throw off line');
  const t = m.api.tendency();
  assert.equal(t.passSamples, 1);
  assert.equal(t.lastTargetKey, 'p101');
  assert.equal(t.lastRouteName, 'route_post');
  assert.equal(t.lastTargetPos, 4);

  const far = mount({offPlayers: [p.qb, p.wr], defPlayers: [{...p.dl, x: 900}]});
  const clean = {gmlstate: 3, gmldirec: 0, x: 300, y: 300};
  far.mods('pass.released').apply(false, {ball: clean});
  assert.equal(clean.gmldirec, 0, 'clean pocket leaves aim untouched');

  // A blocker holding a nearby rusher is a clean pocket, not pressure.
  const blocked = mount({offPlayers: [p.qb, p.wr], defPlayers: [{...p.dl, gmltackling: 77}, {...p.db, x: 900}]});
  const held = {gmlstate: 3, gmldirec: 0, x: 300, y: 300};
  blocked.mods('pass.released').apply(false, {ball: held});
  assert.equal(held.gmldirec, 0, 'engaged rusher does not cause pressure error');
  assert.equal(blocked.api.tendency().samples, 1, 'pass is still recorded for adaptation');

  const heisman = mount({setting: 4, offPlayers: [p.qb, p.wr, p.wr2], defPlayers: [p.dl, p.db]});
  const hball = {gmlstate: 3, gmldirec: 0, x: 300, y: 300};
  heisman.mods('pass.released').apply(false, {ball: hball});
  assert.equal(hball.gmldirec, 0);

  const online = mount({online: true, offPlayers: [p.qb, p.wr, p.wr2], defPlayers: [p.dl, p.db]});
  const oball = {gmlstate: 3, gmldirec: 0, x: 300, y: 300};
  online.mods('pass.released').apply(false, {ball: oball});
  assert.equal(oball.gmldirec, 0);

  const m2 = mount({offPlayers: [p.qb, p.wr, p.wr2], defPlayers: [p.dl, p.db]});
  const b2 = {gmlstate: 3, gmldirec: 0, x: 300, y: 300, rbLobMode: true};
  m2.mods('pass.released').apply(false, {ball: b2});
  assert.ok(Math.abs(b2.gmldirec) <= 8.000001);
});

test('pass target tracking uses native atan2 aim, not mirrored GML point_direction', () => {
  const p = players();
  const aim = Math.atan2(p.wr.y - 300, p.wr.x - 300) * 180 / Math.PI;
  assert.ok(aim < -10, 'receiver above the QB has a negative native atan2 angle');
  const m = mount({offPlayers: [p.qb, p.wr, p.wr2], defPlayers: [{...p.dl, x: 900}, {...p.db, x: 900}]});
  const ball = {gmlstate: 3, gmldirec: aim, x: 300, y: 300};
  m.mods('pass.released').apply(false, {ball});
  assert.equal(ball.gmldirec, aim, 'clean pocket leaves aim untouched');
  const t = m.api.tendency();
  assert.equal(t.passSamples, 1);
  assert.equal(t.lastTargetKey, 'p101', 'aimed receiver above the QB must be recorded, not the mirrored one');
  assert.equal(t.lastRouteName, 'route_post');
});

test('CPU pass-rush boost follows the defensive side on every play setup', () => {
  const p = players();
  const m = mount({offPlayers: [p.qb], defPlayers: [p.dl]});
  const dl = p.dl, base = 0.05;
  const userBall = baseCont({gmlpossession: 0, gmlhuman_team: 0});
  dl.gmlmy_accel = base;
  const out = m.mods('ratings.matchSetup').apply(0.5, {cont: userBall, player: dl});
  assert.equal(out, 0.5, 'modifier returns the native result');
  const expected = base * m.d.rushAccelFactor(8, m.d.fitness(dl));
  close(dl.gmlmy_accel, expected);
  assert.ok(dl.gmlmy_accel > base, 'CPU defensive lineman gets the rush acceleration boost');
  // CPU offense: the defense on the field is the user's, so it gets no boost.
  const cpuBall = baseCont({gmlpossession: 1, gmlhuman_team: 0});
  const userDl = {...p.dl, gmlmy_accel: base};
  m.mods('ratings.matchSetup').apply(0.5, {cont: cpuBall, player: userDl});
  assert.equal(userDl.gmlmy_accel, base);
  // Offensive players and non-linemen are unaffected.
  const ol = {...p.ol, gmlmy_accel: base};
  m.mods('ratings.matchSetup').apply(0.5, {cont: userBall, player: ol});
  assert.equal(ol.gmlmy_accel, base);
  const lb = {...p.dl, gmlposition: 5, gmlmy_accel: base};
  m.mods('ratings.matchSetup').apply(0.5, {cont: userBall, player: lb});
  assert.equal(lb.gmlmy_accel, base);
  // Play setup runs again on later snaps (including the first user drive after
  // a CPU opening kickoff), always from the native acceleration base.
  dl.gmlmy_accel = base;
  m.mods('ratings.matchSetup').apply(0.5, {cont: userBall, player: dl});
  close(dl.gmlmy_accel, expected);
});

test('pressure lowers CPU pass accuracy and weather-tipped catches only apply in Professional', () => {
  const p = players();
  const cpu = baseCont({gmlpossession: 1, gmlhuman_team: 0});
  const m = mount({cont: cpu, offPlayers: [p.qb, p.wr], defPlayers: [p.dl]});
  const reduced = m.mods('pass.cpuAccuracy').apply(0.5, {});
  assert.ok(reduced < 0.5 && reduced > 0.35, `CPU accuracy should drop modestly (${reduced})`);
  const far = mount({cont: cpu, offPlayers: [p.qb], defPlayers: [{...p.dl, x: 900}]});
  assert.equal(far.mods('pass.cpuAccuracy').apply(0.5, {}), 0.5);
  const user = mount({offPlayers: [p.qb, p.wr], defPlayers: [p.dl]});
  assert.equal(user.mods('pass.cpuAccuracy').apply(0.5, {}), 0.5, 'user offense is not touched by CPU accuracy modifier');
  let roll = 0;
  const wet = mount({random: () => ((roll++ % 100) / 100), weather: {id: 'snow', indoor: false, windMph: 15, effects: {passAccuracy: -0.055}}, offPlayers: [p.qb, p.wr, p.wr2], defPlayers: [p.dl, p.db]});
  let flipped = 0;
  for (let i = 0; i < 200; i++) if (wet.mods('catch.tipped').apply(false, {inst: p.wr})) flipped++;
  assert.ok(flipped > 0 && flipped < 40, `snow should cause a small number of bobbles (${flipped}/200)`);
  const dry = mount({offPlayers: [p.qb, p.wr], defPlayers: [p.dl]});
  assert.equal(dry.mods('catch.tipped').apply(false, {inst: p.wr}), false);
});

test('runtime blocking, tackling, pursuit and recognition modifiers respect sides and difficulty', () => {
  const p = players();
  const m = mount({offPlayers: [p.qb, p.wr, p.ol, p.rb], defPlayers: [p.dl, p.db]});
  const cont = m.state.cont;
  const block = m.mods('blocking.resistance').apply(100, {player: p.ol, cont, run: false});
  assert.ok(block < 96 && block > 68, `human pass pro should be reduced (${block})`);
  assert.equal(m.mods('blocking.resistance').apply(100, {player: p.ol, cont, run: true}), 100, 'run blocking unchanged');
  const cpuOff = baseCont({gmlpossession: 1});
  assert.equal(m.mods('blocking.resistance').apply(100, {player: p.ol, cont: cpuOff, run: false}), 100, 'CPU pass pro unchanged');
  const tackle = m.mods('tackle.strength').apply(1, {attacker: p.dl, target: p.rb, cont, ball: null});
  assert.ok(tackle > 1 && tackle <= 1.28, `CPU defender wrap-up should be stronger (${tackle})`);
  assert.equal(m.mods('tackle.strength').apply(1, {attacker: p.db, target: p.qb, cont: cpuOff, ball: null}), 1, 'CPU ball carrier untouched');
  const rec = m.mods('defense.recoveryFrames').apply(10, {player: p.db, cont, target: p.wr});
  assert.ok(rec <= 10 && rec >= 2);
  const read = m.mods('run.readDelay').apply(14, {player: p.db, cont, carrier: p.rb});
  assert.ok(read < 14 && read >= 6, `rated defender should read run sooner (${read})`);
  const scram = m.mods('run.scrambleDelay').apply(30, {player: p.db, cont, carrier: p.qb});
  assert.ok(scram < 30 && scram >= 15, `rated defender should rally to scramble sooner (${scram})`);
  const share = m.mods('run.interceptShare').apply(0.35, {player: p.db, cont, carrier: p.rb, run: true});
  assert.ok(share > 0.35 && share <= 0.72);
  assert.equal(m.mods('run.interceptShare').apply(0.35, {player: p.db, cont, carrier: p.rb, run: false}), 0.35);
  // Restore speed for a valid pursuit burst.
  p.db.rbRunRead = {frames: 12, delay: 8};
  p.db.hspeed = 2; p.db.vspeed = 0; p.db.gmlmy_accel = 0.08; p.db.gmljforce = 1;
  const before = p.db.hspeed;
  m.mods('run.pursuit').apply(undefined, {player: p.db, cont, ball: {gmlis_dead: false, gmlstate: 5, gmlholder: p.rb}});
  assert.ok(p.db.hspeed > before, 'rated pursuer gets a small closing burst after the read');
  const h = mount({setting: 4, offPlayers: [p.qb], defPlayers: [p.dl]});
  assert.equal(h.mods('defense.recoveryFrames').apply(10, {player: p.db, cont, target: p.wr}), 10);
  assert.equal(h.mods('run.readDelay').apply(14, {player: p.db, cont, carrier: p.rb}), 14);
});

test('CPU offensive play calling modifier is wired for CPU offense only and logs its reason', () => {
  const p = players();
  const user = baseCont();
  const cpu = baseCont({gmlpossession: 1, gmlhuman_team: 0, gmlsnaps: 20});
  const m = mount({cont: cpu, offPlayers: [p.qb], defPlayers: [p.dl]});
  m.d.seed(cpu, {defenseSamples: [
    {coverage: 2, blitz: true, front: 'spread', controlledPos: 6},
    {coverage: 2, blitz: true, front: 'spread', controlledPos: 6},
    {coverage: 2, blitz: true, front: 'spread', controlledPos: 6}
  ]});
  const call = m.mods('offense.call').apply('auto', {cont: cpu});
  assert.ok(['run', 'short', 'medium', 'long'].includes(call), call);
  const st = m.d.stateFor(cpu);
  assert.equal(st.lastCall.call, call);
  assert.ok(st.lastCall.reason.length > 0);
  assert.equal(m.mods('offense.call').apply('auto', {cont: user}), 'auto', 'user offense is never changed');
  m.state.setting = 4;
  assert.equal(m.mods('offense.call').apply('auto', {cont: cpu}), 'auto');
  m.state.setting = 5; m.state.both = true;
  assert.equal(m.mods('offense.call').apply('auto', {cont: cpu}), 'auto');
});

test('CPU defense adapts in the live modifiers to repeated user passes and runs', () => {
  const p = players();
  const m = mount({offPlayers: [p.qb, p.wr, p.wr2], defPlayers: [p.dl, p.db]});
  const cont = m.state.cont;
  const deep = n => ({kind: 'pass', targetKey: 'p101', routes: ['route_post', 'route_slant'], routeName: 'route_post', depth: 'deep', holdMs: 3000, snap: n});
  m.d.seed(cont, {plays: [deep(1), deep(2), deep(3)], passes: [deep(1), deep(2), deep(3)]});
  const row = [0, 20, 50, 30, 0];
  const adapted = m.mods('defense.coverageWeights').apply(row.slice(), {cont});
  assert.ok(adapted[2] > row[2] && adapted[3] > row[3]);
  assert.equal(adapted[4], 0);
  assert.equal(m.mods('defense.front').apply('balanced', {cont}), 'spread');
  assert.ok(m.mods('defense.blitzChance').apply(0.3, {cont}) > 0.3);
  const shade = m.mods('defense.shade').apply(null, {cont, safety: p.db});
  assert.ok(shade && shade.receiver === p.wr && shade.weight > 0.5);
  const cpuOff = baseCont({gmlpossession: 1});
  assert.deepEqual(m.mods('defense.coverageWeights').apply(row.slice(), {cont: cpuOff}), row, 'CPU offense does not get defensive adaptation');
  assert.equal(m.mods('defense.front').apply('balanced', {cont: cpuOff}), 'balanced');
  assert.equal(m.mods('defense.shade').apply(null, {cont: cpuOff}), null);

  const runs = mount({offPlayers: [p.qb, p.wr, p.rb], defPlayers: [p.dl, p.db]});
  runs.d.seed(runs.state.cont, {plays: [1, 2, 3].map(n => ({kind: 'run', side: 'left', snap: n})), passes: []});
  assert.equal(runs.mods('defense.front').apply('balanced', {cont: runs.state.cont}), 'pinched');
  const rrow = runs.mods('defense.coverageWeights').apply([0, 20, 50, 30, 0], {cont: runs.state.cont});
  assert.ok(rrow[1] > 20 && rrow[3] > 30);
});

test('play.resolved records user runs and user defensive calls for adaptation', () => {
  const p = players();
  const user = baseCont({gmlsnaps: 30});
  const m = mount({cont: user, offPlayers: [p.qb, p.rb], defPlayers: [p.dl, p.db]});
  m.mods('play.resolved').apply(false, {cont: user, holder: p.rb, ball: {gmlholder: p.rb, gmlstate: 5}, state: 5});
  assert.equal(m.api.tendency().samples, 1);
  assert.equal(m.api.tendency().runRate, 1);
  const cpu = baseCont({gmlpossession: 1, gmlsnaps: 31, rbDefenseCoverage: 2, rbDefenseBlitz: {name: 'slot-pressure', slots: [7]}, rbDefenseLooks: {front: 'spread'}});
  m.state.cont = cpu;
  m.sandbox.RBDefense.selected = {gmlposition: 7};
  m.mods('offense.call').apply('auto', {cont: cpu});
  // The live selection can clear at the end of a play; the user's defender
  // picked before the snap must still be recorded for the next call.
  m.sandbox.RBDefense.selected = null;
  m.mods('play.resolved').apply(false, {cont: cpu, holder: p.qb, ball: {gmlholder: p.qb, gmlstate: 5}, state: 5});
  const dt = m.api.defenseTendency(cpu);
  assert.equal(dt.samples, 1);
  assert.equal(dt.lastCoverage, 2);
  assert.equal(dt.lastBlitz, true);
  assert.equal(dt.front, 'spread');
  assert.equal(dt.controlledPos, 7);
});

test('disguise wrapper updates the engine script table and hides called blitzers', () => {
  const p = players();
  const m = mount({random: 0.01, offPlayers: [p.qb], defPlayers: [p.dl], formation() { return 'native'; }});
  assert.notEqual(m.sandbox.gml_Script_s_choose_defensive_formation, m.formation);
  assert.equal(m.scripts[0], m.sandbox.gml_Script_s_choose_defensive_formation);
  const cont = m.state.cont;
  cont.rbDefenseBlitz = {name: 'mike-a-gap', slots: [10]};
  m.sandbox.gml_Script_s_choose_defensive_formation();
  assert.equal(cont.rbDefenseDisguise, true);
  cont.rbDefenseBlitz = {name: 'none', slots: []};
  m.sandbox.gml_Script_s_choose_defensive_formation();
  assert.equal(cont.rbDefenseDisguise, false);
  m.state.setting = 4;
  cont.rbDefenseBlitz = {name: 'mike-a-gap', slots: [10]};
  m.sandbox.gml_Script_s_choose_defensive_formation();
  assert.equal(cont.rbDefenseDisguise, false, 'disguise only under Professional');
});

test('patched difficulty layer supports Professional, saves and legacy saves without breaking Heisman Realism', () => {
  const gameDir = process.env.RBU_GAME_DIR;
  if (!gameDir) return; // optional integration check; CI and local test runs set RBU_GAME_DIR.
  const file = join(gameDir, 'js', 'p4cb33e51cdc912fe29c0f99323ded7ba93eb1d1754cabf1c5a79df75d0e432dd.js');
  if (!existsSync(file)) return;
  const src = readFileSync(file, 'utf8');
  assert.ok(src.includes('rbe-professional'), 'difficulty module must be patched in the built game');
  const hooks = {}, saveAdded = {}, filters = {};
  const master = {gmlop_difficulty: 3, gmlteam_offense: [3, 3], gmlteam_defense: [3, 3]};
  let online = false;
  const RBC27 = {online: () => online, hook: (n, o, f) => { (hooks[n] ??= []).push(f); },
    saveFields: {add: (n, v) => saveAdded[n] = v, filter: (n, f) => filters[n] = f}, matchEnd: {listen() {}}, knobs() {}};
  const root = {RBC27, RBDefense: {difficultyLevel: () => 4},
    RBC27Realism: {level: () => 3.9, brainLevel: () => 4, active: () => true},
    RBC27Knobs: {knob: () => true}, YYASSET_REF: () => 0x62, GetWithArray: () => [master],
    ds_map_find_value: () => undefined, ds_exists: () => false};
  root.window = root;
  runInNewContext(src, root);
  const D = root.RBC27Difficulty;
  assert.equal(D.set(5), true);
  assert.equal(master.rbProfessional, true);
  assert.equal(master.rbRealism, true);
  assert.equal(master.rbRealismBase, 4);
  assert.equal(master.gmlop_difficulty, 3, 'native engine stays off Heisman flat-cheat checks');
  assert.equal(D.setting(), 5);
  assert.equal(D.realismOn(), true);
  assert.equal(D.professional(), true);
  assert.equal(D.realismLabel(), 'ALWAYS ON');
  assert.equal(D.defender({}), 2, 'user defender assistance is cut');
  assert.equal(D.brain({}), 4);
  assert.equal(D.heismanRules({}), false);
  assert.equal(D.rows({}), 3);
  D.toggleRealism();
  assert.equal(D.setting(), 5, 'Realism cannot be switched off in Professional');
  const io = {data: {}, real(k, v) { this.data[k] = v; }};
  saveAdded.realism.save(io);
  assert.deepEqual(io.data, {rb_realism: 1, rb_realism_base: 5});
  const load = (data, op) => { const i = {data, real(k, d) { return this.data[k] ?? d; }}; return [filters.op_difficulty(op, i), {pro: master.rbProfessional, base: master.rbRealismBase, real: master.rbRealism, set: D.setting()}]; };
  assert.deepEqual(load({rb_realism: 1, rb_realism_base: 5}, 3), [3, {pro: true, base: 4, real: true, set: 5}]);
  assert.deepEqual(load({rb_realism: 1, rb_realism_base: 4}, 3), [3, {pro: false, base: 4, real: true, set: 4}]);
  assert.deepEqual(load({rb_realism: 0, rb_realism_base: 2}, 2), [2, {pro: false, base: 2, real: false, set: 2}]);
  // Existing save with no base keeps old Realism meaning.
  assert.equal(load({rb_realism: 1}, 3)[0], 3);
  // Owner hooks: cycle from Professional goes back to regular Freshman with Realism off.
  D.set(5);
  hooks.btn_click_OptionsDifficulty[0]()(null, null);
  assert.equal(D.setting(), 1);
  assert.equal(D.realismOn(), false);
  assert.equal(master.rbProfessional, false);
  // 4 -> 5 cycle enables Professional.
  D.set(4); hooks.btn_click_OptionsDifficulty[0]()(null, null);
  assert.equal(D.setting(), 5);
  assert.equal(D.realismOn(), true);
  const wrap = hooks.s_get_difficulty_str[0]((inst, other, n) => ['', 'Freshman', 'Varsity', 'All-American', 'Heisman'][n] || '?');
  assert.equal(wrap(null, null, 5), 'Professional');
  assert.equal(wrap(null, null, 0), 'Professional');
  assert.equal(wrap(null, null, 4), 'Heisman');
  // Set-before-toggle restores and franchise staging keep Heisman Realism on.
  D.set(5); D.set(4);
  assert.equal(D.setting(), 4); assert.equal(D.realismOn(), false, 'leaving Professional clears Realism');
  if (D.realismOn() !== true) D.toggleRealism();
  assert.equal(D.setting(), 4); assert.equal(D.realismOn(), true, 'restoring a Realism save turns Realism back on');
  D.set(5); assert.equal(D.setting(), 5); assert.equal(D.realismOn(), true);
  // Local two-human keeps native behavior and never counts as Professional.
  assert.equal(D.setting(), 5);
  root.RBC27.bothHuman = () => true;
  assert.equal(D.professional(), false);
  assert.equal(D.defender({}), 4, 'two-human defender assistance stays native');
  assert.equal(D.brain({}), 4, 'two-human brain stays native Realism');
  root.RBC27.bothHuman = () => false;
  assert.equal(D.professional(), true);
  online = true;
  assert.equal(D.setting(), 3, 'online H2H ignores Professional');
  assert.equal(D.defender({}), 4);
  assert.equal(D.professional(), false);
  online = false;
  // The patched defense rework is present too.
  const defSrc = readFileSync(join(gameDir, 'js', 'p88ded8c1d4cc4b125e307eb8ea839bc47e3c89728784adfd35d5be0e5229aa05.js'), 'utf8');
  assert.ok(defSrc.includes('run.scrambleDelay'));
  assert.ok(defSrc.includes('defense.recoveryFrames'));
  assert.ok(defSrc.includes('rbDefenseDisguise'));
  const profSrc = readFileSync(join(gameDir, 'js', 'p2237e5119b2afe26dd344ec8fa24a744014cf51acb6d894fdea15e86935169d6.js'), 'utf8');
  assert.ok(profSrc.includes('if (n === 5) n = 4'));
});

test('patched native save, franchise staging and options modules keep Professional integration intact', () => {
  const gameDir = process.env.RBU_GAME_DIR;
  if (!gameDir) return;
  const js = name => join(gameDir, 'js', name);
  const stageFile = js('p2155fe67800f4efef76dfe8cffc3e0fef8fa26653034171126ad3221e03e9eff.js');
  const optFile = js('pdc8d152e984f876c2244089c26c62ee91ab90c091928a7b68ec3bf76bda0e9ae.js');
  const levelFile = js('p64fc5dd02e3276136c8640fb910f773e523a8b04bd4ae4e7c8c26867c9d663ad.js');
  const coreFile = js('pb7bd4e3a3472db13b75d214aa17f53f420e711eb70e6bb3d8d9df99cff424289.js');
  if (![stageFile, optFile, levelFile, coreFile].every(existsSync)) return;
  const order = (src, first, second, label) => {
    const a = src.indexOf(first), b = src.indexOf(second);
    assert.ok(a >= 0, `${label}: missing first anchor`);
    assert.ok(b > a, `${label}: ${second} must come after ${first}`);
  };
  const stage = readFileSync(stageFile, 'utf8');
  assert.ok(stage.includes('rbe-professional'));
  const wantPro = 'var wantRealism=Number(s.difficulty)===5?true:!!s.realism;';
  order(stage, wantPro, 'd.set(s.difficulty??4);', 'stage compute');
  order(stage, 'd.set(s.difficulty??4);', 'if(d.realismOn()!==wantRealism)d.toggleRealism();', 'stage apply');
  order(stage, 'd.set(run.previous.setting);', 'if(d.realismOn()!==run.previous.realism)d.toggleRealism();', 'stage finish');
  assert.ok(!stage.includes('if(d.realismOn()!==!!s.realism)d.toggleRealism();'), 'old toggle-then-set stage order must be gone');

  const opt = readFileSync(optFile, 'utf8');
  assert.ok(opt.includes('rbe-professional'));
  order(opt, 'd.set(state.difficulty);', 'var wantRealism = Number(state.difficulty) === 5 ? true : !!state.realism;', 'options open compute');
  order(opt, 'var wantRealism = Number(state.difficulty) === 5 ? true : !!state.realism;', 'if (d.realismOn() !== wantRealism) d.toggleRealism();', 'options open apply');
  order(opt, 'd.set(ctx.previous.difficulty);', 'if (d.realismOn() !== ctx.previous.realism) d.toggleRealism();', 'options restore');
  assert.ok(!opt.includes('if (d.realismOn() !== !!state.realism) d.toggleRealism();'), 'old toggle-then-set options order must be gone');

  const level = readFileSync(levelFile, 'utf8');
  assert.ok(level.includes('rbe-professional'));
  order(level, 'if(h.difficulty!=null)d.set(h.difficulty);', "if(typeof want==='boolean'&&want!==d.realismOn())d.toggleRealism();", 'career level order');
  assert.ok(!level.includes("if(typeof h.realism==='boolean'&&h.realism!==d.realismOn())d.toggleRealism();"), 'old career toggle-first order must be gone');

  const core = readFileSync(coreFile, 'utf8');
  assert.ok(core.includes('rbe-professional') && core.includes('[1,2,3,4,5].includes(s.difficulty)'));
  const mod = {exports: {}};
  const root = {RBUNFLEraData: null};
  root.window = root;
  runInNewContext(core, {module: mod, exports: mod.exports, console, window: root});
  const C = mod.exports;
  const csvFile = join(gameDir, 'html5game', 'v2', 'nfl_rosters.csv');
  if (!existsSync(csvFile) || typeof C.loadRosterCsv !== 'function') return;
  C.loadRosterCsv(readFileSync(csvFile, 'utf8'));
  const pro = C.create(0, 'Coach', 12345, 5);
  assert.equal(pro.difficulty, 5);
  assert.equal(pro.realism, true, 'new Professional franchise saves always store Realism on');
  const copy = JSON.parse(JSON.stringify(pro));
  assert.equal(C.validate(copy).difficulty, 5, 'Pro Franchise validator accepts difficulty 5');
  copy.realism = false;
  assert.throws(() => C.validate(copy), /Invalid franchise setup/, 'difficulty 5 without Realism is rejected');
  const regular = C.create(1, 'Coach', 54321, 4);
  assert.equal(regular.realism, false);
  assert.equal(C.validate(JSON.parse(JSON.stringify(regular))).difficulty, 4, 'existing difficulties still validate');
});

test('every requested menu source includes a Professional selector', () => {
  const practice = readFileSync(new URL('./practice-mode.js', import.meta.url), 'utf8');
  assert.ok(practice.includes("[5,'PROFESSIONAL']"));
  assert.ok(practice.includes('rbe-practice-difficulty'));
  assert.ok(practice.includes('rbe-pm-difficulty'));
  assert.ok(practice.includes('setPracticeDifficulty'));
  const exhibition = readFileSync(new URL('./exhibition-year-ui.js', import.meta.url), 'utf8');
  assert.ok(exhibition.includes("['','FRESHMAN','VARSITY','ALL-AMERICAN','HEISMAN','PROFESSIONAL']"));
  assert.ok(exhibition.includes('rbe-exhibition-difficulty'));
  assert.ok(exhibition.includes('cycleDifficulty'));
  const css = readFileSync(new URL('./exhibition-matchup.css', import.meta.url), 'utf8');
  assert.ok(css.includes('button:nth-child(3)'));
  assert.ok(css.includes('button:nth-child(2)'));
  const hub = readFileSync(new URL('./feature-hub.js', import.meta.url), 'utf8');
  assert.ok(hub.includes('rbe-moment-difficulty'));
  assert.ok(hub.includes("[5,'PROFESSIONAL']"));
  assert.ok(hub.includes("'PROFESSIONAL':'CLASSIC'"));
  const moments = readFileSync(new URL('./historical-moments.js', import.meta.url), 'utf8');
  assert.ok(moments.includes("'PROFESSIONAL'"));
  assert.ok(moments.includes("PROFESSIONAL:'PRO'"));
  const patch = readFileSync(new URL('./patch-professional.mjs', import.meta.url), 'utf8');
  for (const key of ['PROFESSIONAL', 'rbProfessional', 'ALWAYS ON', 'rb_realism_base=5', 'd.difficulty=d.difficulty%5+1', 'careerDifficulty()%5+1', "H.button('PROFESSIONAL'", 'box(10,34,460,76)', 'Number(difficulty)===5', 'wantRealism', "var want=Number(h.difficulty)===5?true:h.realism;"]) assert.ok(patch.includes(key), key);
});

test('Professional raises closing speed across the CPU defense without accumulating boosts',()=>{
 const m=mount(), cont=m.state.cont;
 for(const pos of [6,7,8,9]){
  const player={...players().db,gmlposition:pos,gmlmy_accel:0.08,gmlspeed:9};
  const setup=()=>m.mods('ratings.matchSetup').apply(null,{player,cont});
  setup();
  const first=player.gmlmy_accel;
  assert.ok(first>0.087 && first<=0.096);
  for(let i=0;i<100;i++)setup();
  close(player.gmlmy_accel,first);
  m.state.setting=4;setup();close(player.gmlmy_accel,0.08);
  m.state.setting=5;cont.gmlpossession=1;setup();close(player.gmlmy_accel,0.08);
  cont.gmlpossession=0;
  m.state.online=true;setup();close(player.gmlmy_accel,0.08);m.state.online=false;
  m.state.both=true;setup();close(player.gmlmy_accel,0.08);m.state.both=false;
 }
});
test('Professional closes on completed passes and shortens recognition delays',()=>{
 const p=players(),m=mount({offPlayers:[p.wr],defPlayers:[p.db]}),cont=m.state.cont;
 Object.assign(p.db,{hspeed:2,vspeed:0,gmlmy_accel:0.08,gmljforce:1});
 const ctx={player:p.db,cont,ball:{gmlis_dead:false,gmlstate:5,gmlholder:p.wr}};
 m.mods('run.pursuit').apply(null,ctx);
 assert.ok(p.db.hspeed>2);
 assert.ok(m.mods('defense.recoveryFrames').apply(10,ctx)<=7);
 assert.ok(m.mods('run.readDelay').apply(14,{...ctx,carrier:p.rb})<=10);
 assert.ok(m.mods('defense.blitzChance').apply(0.3,{cont})>=0.38);
});
test('built Realism pace is separate for Professional and restores on exit',()=>{
 const dir=process.env.RBU_GAME_DIR;
 if(!dir)return;
 const path=join(dir,'js','p2237e5119b2afe26dd344ec8fa24a744014cf51acb6d894fdea15e86935169d6.js');
 let pro=false;
 const root={RBC27:{knobs(){},online:()=>false},RBDefense:{},RBC27Difficulty:{professional:()=>pro,setting:()=>pro?5:4,realismOn:()=>true}};
 runInNewContext(readFileSync(path,'utf8'),{window:root});
 const api=root.RBC27Realism,base=Array.from(api.buffTable());
 pro=true;const pace=Array.from(api.buffTable());
 assert.ok(pace.every((v,i)=>v>base[i]&&v<=1.5));
 assert.ok(api.lerp(pace,3.9)>api.lerp(base,3.9)*1.25);
 pro=false;assert.deepEqual(Array.from(api.buffTable()),base);
});

test('pass reads and line pressure scale by level without changing runs or multiplayer',()=>{
 const {db,ol}=players(),m=mount(),cont=m.state.cont;
 const protection=run=>m.mods('blocking.resistance').apply(100,{player:ol,cont,run});
 let last=0,previous=100;
 for(let level=1;level<=5;level++){
  m.state.setting=level;
  const read=m.api.coverageRead(cont,db),block=protection(false);
  assert.ok(read>last && block<previous);
  assert.equal(protection(true),100);
  last=read;previous=block;
 }
 for(const key of ['online','both']){
  m.state[key]=true;
  assert.equal(m.api.coverageRead(cont,db),0);assert.equal(protection(false),100);
  m.state[key]=false;
 }
 cont.gmlpossession=1;
 assert.equal(m.api.coverageRead(cont,db),0);
});

test('built deep safety carries verticals earlier without biting on a checkdown; LB reads a throw',()=>{
 const dir=process.env.RBU_GAME_DIR;if(!dir)return;
 const file=join(dir,'js','p88ded8c1d4cc4b125e307eb8ea839bc47e3c89728784adfd35d5be0e5229aa05.js');
 const m=mount(),c=m.state.cont;
 const safety={x:1520,y:384,gmlinum:11,gmlposition:9,gmlskill:8};
 const lb={x:1390,y:390,gmlinum:6,gmlposition:7,gmlskill:8};
 const wr={x:1415,y:360,gmlposition:4,hspeed:2},rb={x:1330,y:390,gmlposition:2,hspeed:0};
 Object.assign(c,{rbDefenseCoverage:2,gmlx_scrim:1300,gmldrivedir:1});
 wr.gmloffense=rb.gmloffense=true;
 const root={RBDefense:{},RBC27Professional:m.api,YYASSET_REF:x=>x,GetWithArray:id=>id===108?[rb,wr]:[]};
 const src=readFileSync(file,'utf8').replace('  function breakOnPass(', '  root.read={breakOnPass,deepSafetyMove,zoneSpec,dbReactionFrames}; function breakOnPass(');
 runInNewContext(src,{window:root});
 const d=root.read;
 const check=routes=>{d.deepSafetyMove(safety,c,routes,d.zoneSpec(safety,c));return safety.rbDefenseZoneMatch;};
 assert.equal(check([rb]),null);
 assert.equal(check([rb,wr]),wr);
 assert.equal(d.breakOnPass(safety,c,{}, {x:1330,y:390,frames:3,age:38}),false);
 const pro=d.dbReactionFrames(lb,c);
 const throwAtSlot=age=>d.breakOnPass(lb,c,{}, {x:1425,y:360,frames:4,age});
 assert.equal(throwAtSlot(pro-1),false);
 assert.equal(throwAtSlot(pro),true);
 m.state.setting=4;
 assert.ok(pro<d.dbReactionFrames(lb,c));
});
