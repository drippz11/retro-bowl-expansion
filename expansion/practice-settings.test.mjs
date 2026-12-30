import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

function load(root){ runInNewContext(readFileSync(new URL('./practice-settings.js', import.meta.url), 'utf8'), { window: root }); return root.RBUPracticeSettings; }
function storage(){ const data=new Map(); return { getItem(k){return data.has(k)?data.get(k):null;}, setItem(k,v){data.set(k,String(v));}, removeItem(k){data.delete(k);} }; }

test('zero timeouts remain zero', () => {
  const api = load({ localStorage: storage() });
  const v = api.validateSettings({ timeouts: 0 });
  assert.equal(v.timeouts, 0);
});

test('down is restricted to valid values', () => {
  const api = load({ localStorage: storage() });
  assert.equal(api.validateSettings({ down: 3 }).down, 3);
  assert.equal(api.validateSettings({ down: 5 }), null);
  assert.equal(api.validateSettings({ down: 0 }), null);
});

test('distance is validated', () => {
  const api = load({ localStorage: storage() });
  assert.equal(api.validateSettings({ distance: 8 }).distance, 8);
  assert.equal(api.validateSettings({ distance: 0 }), null);
  assert.equal(api.validateSettings({ distance: 100 }), null);
});

test('ball position is validated', () => {
  const api = load({ localStorage: storage() });
  assert.equal(api.validateSettings({ ballPosition: 11 }).ballPosition, 11);
  assert.equal(api.validateSettings({ ballPosition: -1 }), null);
  assert.equal(api.validateSettings({ ballPosition: 101 }), null);
});

test('hash marks use supported values', () => {
  const api = load({ localStorage: storage() });
  assert.equal(api.validateSettings({ hash: 'left' }).hash, 'left');
  assert.equal(api.validateSettings({ hash: 'middle' }).hash, 'middle');
  assert.equal(api.validateSettings({ hash: 'right' }).hash, 'right');
  assert.equal(api.validateSettings({ hash: 'center' }), null);
});

test('missing settings use intended defaults', () => {
  const api = load({ localStorage: storage() });
  const v = api.validateSettings({});
  assert.equal(v.down, 1);
  assert.equal(v.distance, 10);
  assert.equal(v.ballPosition, 50);
  assert.equal(v.hash, 'middle');
  assert.equal(v.timeouts, 3);
  assert.equal(v.unlimitedStamina, true);
});

test('invalid numeric values do not validate', () => {
  const api = load({ localStorage: storage() });
  assert.equal(api.validateSettings({ down: 'abc' }), null);
  assert.equal(api.validateSettings({ distance: NaN }), null);
});

test('stores and retrieves settings', () => {
  const api = load({ localStorage: storage() });
  assert.equal(api.set({ down:4, distance:1, ballPosition:99, hash:'right', quarter:4, timeouts:0, possession:1, defense:'none', autoReset:false }).ok, true);
  const g = api.get();
  assert.equal(g.down, 4);
  assert.equal(g.distance, 1);
  assert.equal(g.ballPosition, 99);
  assert.equal(g.timeouts, 0);
  assert.equal(g.defense, 'none');
});

test('clear reports unavailable storage instead of false success',()=>{
 const api=load({});assert.equal(api.clear().ok,false);
 const working=load({localStorage:storage()});assert.equal(working.set({down:4}).ok,true);assert.equal(working.clear().ok,true);assert.equal(working.get().down,1);
});
test('practice situation changes cannot mutate a normal or online game',()=>{
 const controller={gmldown:1};const root={RBC27:{controller:()=>controller,online:()=>false},global:{gmlexhibition:true}};
 load(root);runInNewContext(readFileSync(new URL('./practice-mode.js',import.meta.url),'utf8'),{window:root});
 assert.equal(root.RBEPracticeMode.applySituation({down:4}).ok,false);assert.equal(controller.gmldown,1);
 root.sessionStorage={getItem:()=> '1'};root.RBC27.online=()=>true;
 assert.equal(root.RBEPracticeMode.applySituation({down:4}).ok,false);assert.equal(controller.gmldown,1);
});
