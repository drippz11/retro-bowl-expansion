import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

function load(root){ runInNewContext(readFileSync(new URL('./save-management.js', import.meta.url), 'utf8'), { window: root }); return root.RBUSaveManagement; }
function storage(){ const data=new Map(); return { getItem(k){return data.has(k)?data.get(k):null;}, setItem(k,v){data.set(k,String(v));}, removeItem(k){data.delete(k);}, get length(){return data.size;}, key(i){return Array.from(data.keys())[i]??null;} }; }

test('validates save slots', () => {
  const api = load({ localStorage: storage() });
  const valid = api.validateSlot({ id:'s1', name:'Slot 1', data:{a:1} });
  assert.ok(valid);
  assert.equal(api.validateSlot({ id:'', name:'x' }), null);
  assert.equal(api.validateSlot('bad'), null);
});

test('creates, renames, exports and imports slots', () => {
  const root = { localStorage: storage() };
  const api = load(root);
  assert.equal(api.create({ id:'s1', name:'Slot 1', data:{x:2} }).ok, true);
  assert.equal(api.list().length, 1);
  assert.equal(api.rename('s1','Renamed').ok, true);
  assert.equal(api.list()[0].name, 'Renamed');
  const exp = api.export('s1');
  assert.equal(exp.ok, true);
  assert.equal(api.import(exp.text).ok, true);
  assert.equal(api.remove('s1').ok, true);
  assert.equal(api.list().length, 0);
});

test('rejects invalid imports', () => {
  const api = load({ localStorage: storage() });
  assert.equal(api.validateImport('{bad'), null);
  assert.equal(api.validateImport('[]'), null);
  assert.equal(api.validateImport('{"id":"x","name":"y"}').id, 'x');
});
test('exports and restores a scoped local backup code without touching unrelated site data', () => {
 const source=storage();source.setItem('rb_native_save','{"team":"Test"}');source.setItem('rb_expansion_uniform_designer_v1','[{"id":"u1"}]');source.setItem('github_pages_other_project','do-not-export');
 const root={localStorage:source,btoa:s=>Buffer.from(s,'binary').toString('base64'),atob:s=>Buffer.from(s,'base64').toString('binary')};
 const api=load(root);
 const exported=api.exportAll();assert.equal(exported.ok,true);assert.equal(exported.count,2);assert.equal(typeof exported.text,'string');
 const decoded=JSON.parse(Buffer.from(exported.text,'base64').toString('utf8'));
 assert.equal(decoded.format,'rbe-save-backup-v1');assert.equal(decoded.version,1);assert.equal(decoded.keys.rb_native_save,'{"team":"Test"}');assert.equal(decoded.keys.github_pages_other_project,undefined);
 const target=storage();target.setItem('github_pages_other_project','keep-me');target.setItem('rb_other_game_key','keep-game-data');
 const restoredRoot={localStorage:target,btoa:root.btoa,atob:root.atob};const targetApi=load(restoredRoot);
 const restored=targetApi.importAll(exported.text);assert.equal(restored.ok,true);assert.equal(restored.count,2);
 assert.equal(target.getItem('rb_native_save'),'{"team":"Test"}');assert.equal(target.getItem('rb_expansion_uniform_designer_v1'),'[{"id":"u1"}]');
 assert.equal(target.getItem('github_pages_other_project'),'keep-me');assert.equal(target.getItem('rb_other_game_key'),'keep-game-data');
 assert.equal(targetApi.importAll('not-a-backup').ok,false);assert.equal(targetApi.importAll('W10=').ok,false);assert.equal(targetApi.importAll('').ok,false);
 assert.equal(targetApi.importAll(JSON.stringify({ok:1})).ok,false);assert.equal(targetApi.importAll(JSON.stringify({unrelated_key:'nope'})).ok,false);
 assert.equal(targetApi.importAll(JSON.stringify({format:'rbe-save-backup-v1',version:2,keys:{rb_a:'x'}})).ok,false);
 assert.equal(targetApi.importAll(JSON.stringify({rb_extra:'plain-json'})).ok,true);assert.equal(target.getItem('rb_extra'),'plain-json');
 const emptyRoot={localStorage:storage(),btoa:root.btoa,atob:root.atob};const empty=load(emptyRoot).exportAll();assert.equal(empty.ok,false);assert.equal(empty.error,'empty-backup');
});
