import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {menuDOM} from './menu-dom-fixture.mjs';

const SOURCE = readFileSync(new URL('./ryan-playbook.js', import.meta.url), 'utf8');
function mount(store = new Map()) {
  const dom = menuDOM(), storage = {getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v))};
  const root = {...dom, localStorage: storage, setInterval: () => 1, clearInterval() {}, setTimeout: () => 1, clearTimeout() {}, requestAnimationFrame: () => 1, cancelAnimationFrame() {}, console};
  runInNewContext(SOURCE, {window: root, document: dom.document, console, setTimeout: () => 1, clearTimeout() {}});
  const panel = () => dom.document.body.find(e => e.id === 'rbc-pb-screen');
  return {dom, root, store, panel, api: root.RBC27Playbook};
}
function walk(node, fn) { if (!node) return; fn(node); for (const child of node.children || []) walk(child, fn); }
function buttons(node) { const out = []; walk(node, e => { if (e.tagName === 'button') out.push(e); }); return out; }
function text(node) { const out = []; walk(node, e => { if (typeof e.textContent === 'string' && e.textContent) out.push(e.textContent); }); return out.join(' '); }

test('copying a preset into a custom slot protects existing saved custom plays', () => {
  const {api, panel} = mount();
  api.open('editor');
  let selects = []; walk(panel(), e => { if (e.tagName === 'select') selects.push(e); });
  const top = selects.find(s => s.attrs['aria-label'] === 'TOP WR route');
  top.value = 'corner'; top.events.change[0]({});
  assert.equal(api.state().custom['MY PLAY 1'].wr1, 'corner');
  buttons(panel()).find(b => b.attrs['data-tab'] === 'library').click();
  buttons(panel()).find(b => b.attrs['data-select'] === 'VERTICALS').click();
  buttons(panel()).find(b => b.textContent === 'EDIT A CUSTOM COPY').click();
  assert.equal(api.state().custom['MY PLAY 1'].wr1, 'corner');
  assert.equal(api.state().custom['MY PLAY 2'].wr1, 'go');
  assert.equal(api.state().custom['MY PLAY 2'].rb, 'check');
  assert.match(text(panel()), /MY PLAY 2 · ROUTE DESIGN/);
  // Copying again uses the last untouched slot, not MY PLAY 1 or MY PLAY 2.
  buttons(panel()).find(b => b.attrs['data-tab'] === 'library').click();
  buttons(panel()).find(b => b.attrs['data-select'] === 'FLOOD').click();
  buttons(panel()).find(b => b.textContent === 'EDIT A CUSTOM COPY').click();
  assert.equal(api.state().custom['MY PLAY 1'].wr1, 'corner');
  assert.equal(api.state().custom['MY PLAY 2'].wr1, 'go');
  assert.equal(api.state().custom['MY PLAY 3'].wr1, 'go');
  assert.equal(api.state().custom['MY PLAY 3'].rb, 'side');
});

test('tick applies native route paths and call AUTO restores every original route', () => {
  const dom = menuDOM(), store = new Map();
  const mkPlayer = (name, pos, y, extra = {}) => ({gmlpmap: name, gmlposition: pos, y, gmlmy_route: {id: 'orig-' + name}, gmlmy_route_name: 'orig-' + name, gmlfacing: 1, rbPlay: null, ...extra});
  const wr1 = mkPlayer('wr1', 4, 100), slot = mkPlayer('slot', 4, 280), wr2 = mkPlayer('wr2', 4, 420);
  const te = mkPlayer('te', 3, 200, {gmlte_blocking: false}), rb = mkPlayer('rb', 2, 300);
  const players = [wr1, slot, wr2, te, rb];
  const controller = {gmldown: 1, gmlyards: 10, gmlquarter: 1, gmlminutes: 5, gmlseconds: 0, gmlscrimmage: -25, gmlpossession: 0, gmlteam_score: [0, 0], gmltimeouts: 3, gmldrivedir: 1, gmlstate: 2, gmlkicking: 0};
  const ball = {gmlstate: 0};
  let uid = 0, tickFn = null;
  const root = {
    ...dom, console, global: {gmlmaster_ball: {}}, localStorage: {getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v))},
    setTimeout: () => 1, clearTimeout() {}, requestAnimationFrame: () => 1, cancelAnimationFrame() {},
    setInterval: fn => { tickFn = fn; return 1; }, clearInterval() {},
    YYASSET_REF: v => v,
    GetWithArray: id => id === 0x69 ? {0: controller} : id === 0x6c ? players.reduce((a, p, i) => (a[i] = p, a), {}) : id === 0x6f ? {0: ball} : {},
    ds_map_find_value: (map, key) => key === 'lname' ? String(map) : null,
    path_duplicate: path => ({path, uid: ++uid}), path_delete() {}, path_exists: p => !!p, path_mirror() {}, path_shift() {}, path_get_x: () => 0,
    path_get_number: () => 0, path_get_point_x: () => 0, path_get_point_y: () => 0
  };
  runInNewContext(SOURCE, {window: root, document: dom.document, console, setTimeout: () => 1, clearTimeout() {}});
  const api = root.RBC27Playbook, button = dom.document.body.find(e => e.id === 'rbc-play-btn');
  assert.ok(typeof tickFn === 'function');
  tickFn();
  assert.equal(button.style.display, 'flex');
  assert.equal(button.textContent, 'PLAYBOOK: AUTO');
  // AUTO leaves every native route alone.
  assert.equal(wr1.gmlmy_route.id, 'orig-wr1'); assert.equal(wr1.rbPlay, null);
  api.call('VERTICALS');
  assert.equal(api.state().call, 'VERTICALS');
  assert.equal(button.textContent, 'PLAYBOOK: VERTICALS');
  assert.equal(wr1.gmlmy_route_name, 'route_streak');
  assert.equal(slot.gmlmy_route_name, 'route_streak');
  assert.equal(wr2.gmlmy_route_name, 'route_streak');
  assert.equal(te.gmlmy_route_name, 'route_post');
  assert.equal(rb.gmlmy_route_name, 'route_fb_2');
  for (const p of players) {
    assert.ok(p.rbPlay && p.rbPlay.startsWith('VERTICALS'), p.gmlpmap + ' stamped');
    assert.notEqual(p.gmlmy_route.id, 'orig-' + p.gmlpmap);
  }
  api.call('AUTO');
  assert.equal(api.state().call, 'AUTO');
  assert.equal(button.textContent, 'PLAYBOOK: AUTO');
  for (const p of players) {
    assert.equal(p.gmlmy_route.id, 'orig-' + p.gmlpmap, p.gmlpmap + ' restored');
    assert.equal(p.gmlmy_route_name, 'orig-' + p.gmlpmap);
    assert.equal(p.rbPlay, null);
  }
  // Outside a live pre-snap the launch button hides.
  controller.gmlstate = 1; api.tick();
  assert.equal(button.style.display, 'none');
  controller.gmlstate = 2; tickFn();
  assert.equal(button.style.display, 'flex');
  // Tab/card controls expose focus keys for keyboard focus restore.
  api.open('library');
  const cards = buttons(dom.document.body.find(e => e.id === 'rbc-pb-screen')).filter(b => b.attrs['data-select']);
  assert.ok(cards.length > 5 && cards.every(b => b.attrs['data-focus'] && b.attrs['data-focus'].startsWith('select:')));
  const tabs = buttons(dom.document.body.find(e => e.id === 'rbc-pb-screen')).filter(b => b.attrs['data-tab']);
  assert.ok(tabs.every(b => b.attrs['data-focus'] === 'tab:' + b.attrs['data-tab']));
});
