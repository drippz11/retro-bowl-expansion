import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {menuDOM} from './menu-dom-fixture.mjs';

const SOURCE = readFileSync(new URL('./ryan-playbook.js', import.meta.url), 'utf8');
function makeStorage(store = new Map()) {
  return {store, getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v))};
}
function mount(store = new Map()) {
  const dom = menuDOM(), storage = makeStorage(store);
  const root = {...dom, localStorage: storage, setInterval: () => 1, clearInterval() {}, setTimeout: () => 1, clearTimeout() {}, console, requestAnimationFrame: () => 1, cancelAnimationFrame() {}};
  runInNewContext(SOURCE, {window: root, document: dom.document, console, setTimeout: () => 1, clearTimeout() {}});
  const panel = () => dom.document.body.find(e => e.id === 'rbc-pb-screen');
  return {dom, root, store, panel, api: root.RBC27Playbook};
}
function walk(node, fn) { if (!node) return; fn(node); for (const child of node.children || []) walk(child, fn); }
function buttons(node) { const out = []; walk(node, e => { if (e.tagName === 'button') out.push(e); }); return out; }
function text(node) { const out = []; walk(node, e => { if (typeof e.textContent === 'string' && e.textContent) out.push(e.textContent); }); return out.join(' '); }

test('Playbook Command Center catalog is grouped, valid and larger than the old six calls', () => {
  const {api} = mount();
  const presets = api.presets(), ids = presets.map(p => p.id);
  assert.equal(presets.length, 13);
  assert.deepEqual(Array.from(api.categories()), ['QUICK', 'DROPBACK', 'DEEP', 'BACKFIELD']);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ['SLANTS', 'VERTICALS', 'CURLS', 'OUTS', 'DEEP SHOT', 'QUICK', 'SMASH', 'MESH', 'CROSSERS', 'FLOOD', 'ANGLE WHEEL', 'HB SWING', 'CHECK RELEASE']) assert.ok(ids.includes(id), id);
  for (const p of presets) {
    assert.deepEqual(Object.keys(p.play).sort(), ['rb', 'slot', 'te', 'wr1', 'wr2']);
    for (const route of Object.values(p.play)) assert.ok(api.labels()[route], p.id + ' has unknown route ' + route);
    assert.ok(p.desc.length > 15 && p.best.length > 10, p.id + ' needs help text');
    const validWide = ['slant', 'hitch', 'curl', 'comeback', 'out', 'dig', 'post', 'corner', 'go'];
    const validBack = ['side', 'swing', 'check', 'angle', 'arrow', 'wheel'];
    for (const spot of ['wr1', 'wr2', 'slot', 'te']) assert.ok(validWide.includes(p.play[spot]), p.id + ' ' + spot);
    assert.ok(validBack.includes(p.play.rb), p.id + ' rb');
  }
  const cats = presets.reduce((a, p) => { a[p.cat] = (a[p.cat] || 0) + 1; return a; }, {});
  assert.deepEqual(cats, {QUICK: 4, DROPBACK: 4, DEEP: 3, BACKFIELD: 2});
});

test('staff pick reads the real game situation and recommends a matching concept', () => {
  const {api} = mount();
  const ctx = (down, distance, extra = {}) => ({gmldown: down, gmlyards: distance, gmlquarter: 2, gmlminutes: 5, gmlseconds: 0, gmlpossession: 0, gmlteam_score: [14, 14], gmlscrimmage: 0, ...extra});
  assert.equal(api.recommend(ctx(3, 8)).name, 'CROSSERS');
  assert.equal(api.recommend(ctx(3, 14)).name, 'VERTICALS');
  assert.equal(api.recommend(ctx(4, 2)).name, 'QUICK');
  assert.equal(api.recommend(ctx(4, 7)).name, 'CURLS');
  assert.equal(api.recommend(ctx(4, 12)).name, 'DEEP SHOT');
  assert.equal(api.recommend(ctx(1, 10)).name, 'SMASH');
  assert.equal(api.recommend(ctx(2, 5)).name, 'FLOOD');
  assert.equal(api.recommend(ctx(2, 12)).name, 'VERTICALS');
  assert.equal(api.recommend(ctx(6, 3)).name, 'SLANTS');
  assert.equal(api.recommend(ctx(1, 4, {gmlscrimmage: 40})).name, 'SLANTS');
  assert.equal(api.recommend(ctx(1, 9, {gmlscrimmage: 40})).name, 'QUICK');
  const trail = api.recommend(ctx(3, 8, {gmlquarter: 4, gmlminutes: 1, gmlseconds: 20, gmlteam_score: [14, 17]}));
  assert.equal(trail.name, 'OUTS'); assert.equal(trail.situation.twoMinute, true); assert.ok(trail.situation.tags.includes('TWO MINUTE'));
  assert.equal(api.recommend(ctx(3, 8, {gmlquarter: 4, gmlminutes: 1, gmlseconds: 20, gmlteam_score: [17, 17]})).name, 'CURLS');
  const leadTwo = api.recommend(ctx(1, 10, {gmlquarter: 4, gmlminutes: 1, gmlseconds: 30, gmlteam_score: [17, 14]}));
  assert.equal(leadTwo.name, 'HB SWING'); assert.match(leadTwo.why, /Leading late/i); assert.ok(leadTwo.situation.tags.includes('LEADING'));
  const leadFour = api.recommend(ctx(1, 10, {gmlquarter: 4, gmlminutes: 3, gmlseconds: 0, gmlteam_score: [17, 14]}));
  assert.equal(leadFour.name, 'HB SWING'); assert.ok(leadFour.situation.tags.includes('FOUR MINUTE'));
  const hail = api.recommend(ctx(3, 20, {gmlminutes: 0, gmlseconds: 5, gmlteam_score: [14, 17]}));
  assert.equal(hail.name, 'VERTICALS'); assert.equal(hail.situation.hailMary, true);
  assert.equal(api.readSituation(ctx(1, 10, {gmlscrimmage: -30})).fieldLabel, 'OWN 20');
  assert.equal(api.readSituation(ctx(1, 10, {gmlscrimmage: 40})).fieldLabel, 'OPP 10');
  assert.equal(api.readSituation(ctx(1, 10, {gmlscrimmage: 0})).fieldLabel, 'MIDFIELD');
  assert.match(trail.why, /Sideline|clock/i);
});

test('library groups plays, selects a card and calls the chosen play', () => {
  const {api, panel, store} = mount();
  api.open('library');
  assert.equal(panel().style.display, 'flex');
  assert.equal(panel().attrs['data-tab'], 'library');
  let all = buttons(panel()).filter(b => b.attrs['data-select']);
  assert.equal(all.length, 14); // AUTO plus 13 presets
  assert.equal(all[0].attrs['data-select'], 'AUTO');
  let body = panel().querySelector('.rbc-pb-body');
  body.scrollTop = 420;
  buttons(panel()).find(b => b.textContent === 'DEEP SHOTS').click();
  assert.equal(panel().querySelector('.rbc-pb-body').scrollTop, 0);
  all = buttons(panel()).filter(b => b.attrs['data-select']);
  assert.deepEqual(all.map(b => b.attrs['data-select']), ['VERTICALS', 'DEEP SHOT', 'ANGLE WHEEL']);
  body = panel().querySelector('.rbc-pb-body'); body.scrollTop = 420;
  all.find(b => b.attrs['data-select'] === 'VERTICALS').click();
  assert.equal(panel().querySelector('.rbc-pb-body').scrollTop, 420);
  assert.match(text(panel()), /VERTICALS/);
  assert.match(text(panel()), /Four vertical stems/);
  const run = buttons(panel()).find(b => b.textContent === 'RUN THIS PLAY');
  assert.equal(run.attrs['data-call'], 'VERTICALS');
  run.click();
  assert.equal(api.state().call, 'VERTICALS');
  assert.equal(panel().style.display, 'none');
  assert.equal(JSON.parse(store.get('rbc27-playbook')).call, 'VERTICALS');
  api.open('plan');
  assert.match(text(panel()), /GAME PLAN|STAFF PICK/);
  const auto = buttons(panel()).find(b => b.textContent === 'CALL THIS PLAY');
  assert.ok(auto);
});

test('custom play editor changes routes, loads a concept, resets and persists a called play', () => {
  const store = new Map();
  let m = mount(store), {api, panel} = m;
  api.open('editor');
  assert.equal(panel().attrs['data-tab'], 'editor');
  const routeSelect = () => buttons(panel());
  let selects = [];
  walk(panel(), e => { if (e.tagName === 'select') selects.push(e); });
  const top = selects.find(s => s.attrs['aria-label'] === 'TOP WR route');
  assert.ok(top);
  top.value = 'corner'; top.events.change[0]({});
  assert.equal(api.state().custom['MY PLAY 1'].wr1, 'corner');
  const routeRows = []; walk(panel(), e => { if (e.tagName === 'div' && e.className === 'rbc-pb-route') routeRows.push(e); });
  assert.equal(routeRows.length, 5);
  assert.equal(routeRows[0].children[2].textContent, 'CORNER');
  assert.equal(JSON.parse(store.get('rbc27-playbook')).custom['MY PLAY 1'].wr1, 'corner');
  routeSelect().find(b => b.textContent === 'RESET SLOT').click();
  assert.equal(api.state().custom['MY PLAY 1'].wr1, 'slant');
  selects = []; walk(panel(), e => { if (e.tagName === 'select') selects.push(e); });
  selects.find(s => s.attrs['aria-label'] === 'Preset concept to load').value = 'VERTICALS';
  routeSelect().find(b => b.textContent === 'LOAD INTO SLOT').click();
  assert.equal(api.state().custom['MY PLAY 1'].wr1, 'go');
  assert.equal(api.state().custom['MY PLAY 1'].rb, 'check');
  routeSelect().find(b => b.textContent === 'SAVE & RUN THIS PLAY').click();
  assert.equal(api.state().call, 'MY PLAY 1');
  assert.equal(panel().style.display, 'none');
  m = mount(store);
  assert.equal(m.api.state().call, 'MY PLAY 1');
  assert.equal(m.api.state().custom['MY PLAY 1'].wr1, 'go');
  m.api.open('custom');
  assert.match(text(m.panel()), /MY PLAY 1/);
  const edit = buttons(m.panel()).find(b => b.attrs['aria-label'] === 'Edit MY PLAY 1');
  edit.click();
  assert.equal(m.panel().attrs['data-tab'], 'editor');
});

test('command center uses an original full-screen menu instead of the Vitrilx/native menu kit', () => {
  const {dom, api, panel} = mount();
  assert.ok(SOURCE.includes('Playbook Command Center'));
  assert.ok(!SOURCE.includes('RBC27UI'));
  assert.ok(!SOURCE.includes('rbc-ui-btn'));
  const css = dom.document.getElementById('rbc-pb-css');
  assert.ok(css);
  for (const token of ['#rbc-pb-screen', '.rbc-pb-frame', '.rbc-pb-tabs', '.rbc-pb-card', '.rbc-pb-fieldbox', '@media(max-width:540px)', '@media(max-height:520px)']) assert.ok(css.textContent.includes(token), token);
  api.open('plan');
  const tabs = buttons(panel()).filter(b => b.attrs['data-tab']);
  assert.deepEqual(tabs.map(b => b.attrs['data-tab']), ['plan', 'library', 'custom', 'editor']);
  assert.match(text(panel()), /STAFF PICK/);
  assert.match(text(panel()), /CALL THIS PLAY/);
  tabs.find(b => b.attrs['data-tab'] === 'library').click();
  assert.equal(panel().attrs['data-tab'], 'library');
  tabs.find(b => b.attrs['data-tab'] === 'editor').click();
  assert.equal(panel().attrs['data-tab'], 'editor');
  const exit = buttons(panel()).find(b => b.textContent === 'EXIT');
  exit.click();
  assert.equal(panel().style.display, 'none');
});
