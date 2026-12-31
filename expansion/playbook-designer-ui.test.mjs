import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {menuDOM} from './menu-dom-fixture.mjs';

const SOURCE = readFileSync(new URL('./playbook-system.js', import.meta.url), 'utf8');
function mount(store = new Map()) {
  const dom = menuDOM();
  const root = {...dom, localStorage: {getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v))}, setInterval: () => 1, clearInterval() {}, setTimeout: () => 1, clearTimeout() {}, console};
  root.window = root;
  runInNewContext(SOURCE, {window: root, console});
  return {dom, root, store, api: root.RBUPlaybooks, dialog: () => dom.document.body.find(e => e.id === 'rbe-playbook-designer')};
}
function walk(node, fn) { if (!node) return; fn(node); for (const child of node.children || []) walk(child, fn); }
function all(node, predicate) { const out = []; walk(node, e => { if (predicate(e)) out.push(e); }); return out; }
function text(node) { return all(node, e => typeof e.textContent === 'string' && e.textContent).map(e => e.textContent).join(' '); }
function tab(dlg, name) { return all(dlg, e => e.attrs && e.attrs['data-tab'] === name).find(e => e.tagName === 'button'); }
function metric(dlg, label) {
  const m = all(dlg, e => e.className.split(' ').includes('pbd-metric') && e.children.some(c => c.tagName === 'small' && c.textContent === label));
  return m.length ? m[0].children.find(c => c.tagName === 'b').textContent : null;
}
function fire(node, type, extra = {}) { node.events[type][0]({target: node, ...extra}); }

test('Playbook Designer opens as an original command center with four full tabs and no native menu kit', () => {
  const {dom, api, dialog} = mount();
  assert.equal(api.show(), true);
  const dlg = dialog();
  assert.ok(dlg && dlg.open);
  assert.ok(SOURCE.includes('Playbook Designer Command Center'));
  assert.ok(!SOURCE.includes('RBC27UI'));
  assert.ok(!SOURCE.includes('rbc-ui-'));
  const css = dom.document.getElementById('rbe-playbook-designer-css');
  assert.ok(css);
  for (const token of ['#rbe-playbook-designer', '.pbd-shell', '.pbd-tabs', '.pbd-cards', '.pbd-card-bars', '.pbd-card-front', '@media(max-width:840px)', '@media(max-width:540px)', '@media(max-height:520px)']) assert.ok(css.textContent.includes(token), token);
  assert.ok(all(dlg, e => e.tagName === 'h1').some(e => e.textContent === 'PLAYBOOK DESIGNER'));
  const tabs = all(dlg, e => e.attrs && e.attrs['data-tab']).map(e => e.attrs['data-tab']);
  assert.deepEqual(tabs, ['offense', 'defense', 'game-plan', 'scheme-lab']);
  assert.equal(all(dlg, e => e.attrs && e.attrs['data-off']).length, 14);
  assert.ok(all(dlg, e => e.attrs && e.attrs['data-off']).every(e => e.attrs['data-focus'] === 'off:' + e.attrs['data-off']));
  assert.ok(all(dlg, e => e.attrs && e.attrs['data-tab']).every(e => e.attrs['data-focus'] === 'tab:' + e.attrs['data-tab']));
  assert.equal(all(dlg, e => e.attrs && e.attrs['data-off'] === 'balanced')[0].className.includes('is-active'), true);
  assert.match(text(dlg), /CHOOSE A SYSTEM/);
  assert.match(text(dlg), /Balanced/);
  tab(dlg, 'defense').click();
  assert.equal(all(dlg, e => e.attrs && e.attrs['data-def']).length, 11);
  assert.match(text(dlg), /CHOOSE A FRONT/);
  const exit = all(dlg, e => e.tagName === 'button' && e.attrs['aria-label'] === 'Close Playbook Designer')[0];
  exit.click();
  assert.equal(api.designerOpen(), false);
  assert.equal(dialog(), null);
  assert.equal(api.show(), true);
  assert.equal(api.designerOpen(), true);
});

test('offense and defense cards select, show real metadata and apply to live state', () => {
  const {api, dialog, store} = mount();
  api.show();
  let dlg = dialog();
  const listBody = all(dlg, e => e.className.split(' ').includes('pbd-body'))[0];
  listBody.scrollTop = 260;
  all(dlg, e => e.attrs && e.attrs['data-off'] === 'air-raid' && e.tagName === 'button')[0].click();
  dlg = dialog();
  assert.equal(all(dlg, e => e.className.split(' ').includes('pbd-body'))[0].scrollTop, 260);
  assert.ok(all(dlg, e => e.tagName === 'h2').some(e => e.textContent === 'Air Raid'));
  assert.match(text(dlg), /Four-wide passing attack/);
  let apply = all(dlg, e => e.attrs && e.attrs['data-apply-off'] === 'air-raid')[0];
  assert.ok(apply);
  apply.click();
  assert.equal(api.get().offense, 'air-raid');
  assert.equal(JSON.parse(store.get('rbu-playbooks-v1')).offense, 'air-raid');
  dlg = dialog();
  tab(dlg, 'defense').click();
  dlg = dialog();
  assert.equal(all(dlg, e => e.className.split(' ').includes('pbd-body'))[0].scrollTop, 0);
  all(dlg, e => e.attrs && e.attrs['data-def'] === 'aggressive-blitz' && e.tagName === 'button')[0].click();
  dlg = dialog();
  assert.ok(all(dlg, e => e.tagName === 'h2').some(e => e.textContent === 'Aggressive Blitz'));
  assert.match(text(dlg), /extra rusher|blitz/i);
  assert.equal(metric(dlg, 'PRESSURE'), '+14%');
  apply = all(dlg, e => e.attrs && e.attrs['data-apply-def'] === 'aggressive-blitz')[0];
  apply.click();
  assert.equal(api.get().defense, 'aggressive-blitz');
  assert.equal(JSON.parse(store.get('rbu-playbooks-v1')).defense, 'aggressive-blitz');
  // Reloading restores both applied schemes.
  const again = mount(store);
  assert.equal(again.api.get().offense, 'air-raid');
  assert.equal(again.api.get().defense, 'aggressive-blitz');
});

test('Game Plan simulator reads down, distance, field, clock and margin live', () => {
  const {api, dialog} = mount();
  api.show();
  let dlg = dialog();
  tab(dlg, 'game-plan').click();
  dlg = dialog();
  assert.match(text(dlg), /LIVE GAME PLAN/);
  assert.match(text(dlg), /3RD & 8/);
  assert.match(text(dlg), /ACTIVE SCHEME: Balanced offense/);
  const down = all(dlg, e => e.tagName === 'select' && e.attrs['aria-label'] === 'Simulation down')[0];
  down.value = '4'; fire(down, 'change');
  assert.match(text(dlg), /4TH & 8/);
  assert.match(text(dlg), /FOURTH LONG/);
  const dist = all(dlg, e => e.tagName === 'input' && e.attrs['aria-label'] === 'Simulation distance')[0];
  dist.value = '1'; fire(dist, 'input');
  assert.match(text(dlg), /4TH & 1/);
  const shortPass = metric(dlg, 'PASS CHANCE');
  dist.value = '20'; fire(dist, 'input');
  const longPass = metric(dlg, 'PASS CHANCE');
  assert.ok(parseInt(longPass, 10) > parseInt(shortPass, 10), shortPass + ' -> ' + longPass);
  down.value = '1'; fire(down, 'change');
  const field = all(dlg, e => e.tagName === 'input' && e.attrs['aria-label'] === 'Simulation field position')[0];
  field.value = '40'; fire(field, 'input');
  dist.value = '3'; fire(dist, 'input');
  assert.match(text(dlg), /RED ZONE/);
  assert.match(text(dlg), /OPP 10/);
  const mins = all(dlg, e => e.tagName === 'input' && e.attrs['aria-label'] === 'Simulation clock minutes')[0];
  const secs = all(dlg, e => e.tagName === 'input' && e.attrs['aria-label'] === 'Simulation clock seconds')[0];
  mins.value = '1'; fire(mins, 'input'); secs.value = '10'; fire(secs, 'input');
  assert.match(text(dlg), /Q4 1:10/);
  assert.match(text(dlg), /TWO MINUTE/);
  const margin = all(dlg, e => e.tagName === 'input' && e.attrs['aria-label'] === 'Simulation score margin')[0];
  margin.value = '7'; fire(margin, 'input');
  assert.match(text(dlg), /LEADING BY 7/);
});

test('Scheme Lab sliders preview and save a real custom scheme that survives reload', () => {
  const store = new Map();
  const {api, dialog} = mount(store);
  api.show();
  let dlg = dialog();
  tab(dlg, 'scheme-lab').click();
  dlg = dialog();
  assert.match(text(dlg), /BUILD YOUR OWN SYSTEM/);
  assert.equal(all(dlg, e => e.tagName === 'input' && e.attrs['type'] === 'range').length, 7);
  const name = all(dlg, e => e.tagName === 'input' && e.attrs['aria-label'] === 'Scheme name')[0];
  name.value = 'Blitz City'; fire(name, 'input');
  const pass = all(dlg, e => e.tagName === 'input' && e.attrs['aria-label'] === 'Pass tendency')[0];
  pass.value = '25'; fire(pass, 'input');
  const pressure = all(dlg, e => e.tagName === 'input' && e.attrs['aria-label'] === 'Defensive pressure')[0];
  pressure.value = '20'; fire(pressure, 'input');
  assert.match(text(dlg), /BLITZ CITY/);
  assert.equal(metric(dlg, 'PRESSURE'), '+20%');
  assert.match(text(dlg), /3RD & 8 PASS/);
  const preset = all(dlg, e => e.tagName === 'select' && e.attrs['aria-label'] === 'Load offense tendencies from preset')[0];
  preset.value = 'air-raid';
  all(dlg, e => e.tagName === 'button' && e.textContent === 'LOAD PRESET VALUES')[0].click();
  dlg = dialog();
  assert.equal(all(dlg, e => e.tagName === 'input' && e.attrs['aria-label'] === 'Pass tendency')[0].value, '16');
  // Return to custom values before saving.
  const pass2 = all(dlg, e => e.tagName === 'input' && e.attrs['aria-label'] === 'Pass tendency')[0];
  pass2.value = '25'; fire(pass2, 'input');
  const name2 = all(dlg, e => e.tagName === 'input' && e.attrs['aria-label'] === 'Scheme name')[0];
  name2.value = 'Blitz City'; fire(name2, 'input');
  const pressure2 = all(dlg, e => e.tagName === 'input' && e.attrs['aria-label'] === 'Defensive pressure')[0];
  pressure2.value = '20'; fire(pressure2, 'input');
  all(dlg, e => e.tagName === 'button' && e.attrs['data-apply-custom'] === 'true')[0].click();
  assert.equal(api.get().offense, 'custom');
  assert.equal(api.get().defense, 'custom');
  assert.equal(api.get().custom.name, 'Blitz City');
  assert.equal(api.get().custom.offense.pass, 0.25);
  assert.equal(api.get().custom.defense.pressure, 0.2);
  const saved = JSON.parse(store.get('rbu-playbooks-v1'));
  assert.equal(saved.custom.name, 'Blitz City');
  assert.equal(saved.offense, 'custom');
  const again = mount(store);
  assert.equal(again.api.get().offense, 'custom');
  assert.equal(again.api.get().custom.name, 'Blitz City');
  again.api.show();
  const dlg2 = again.dialog();
  tab(dlg2, 'game-plan').click();
  assert.match(text(again.dialog()), /Blitz City offense/);
  tab(again.dialog(), 'scheme-lab').click();
  all(again.dialog(), e => e.tagName === 'button' && e.textContent === 'CLEAR CUSTOM')[0].click();
  assert.equal(again.api.get().offense, 'balanced');
  assert.equal(again.api.get().defense, '4-3');
  assert.equal(again.api.get().custom, undefined);
});
