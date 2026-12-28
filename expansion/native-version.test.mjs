import test from 'node:test';
import assert from 'node:assert/strict';
import {patchNativeVersion} from './patch-native-version.mjs';

test('native Options version uses the expansion release without changing the engine version elsewhere',()=>{
 const source='function gml_Script_s_get_gm_version(_inst, _other) {\n  return "0.8.17.1";\n}\nfunction nextScript() {}';
 const changed=patchNativeVersion(source,'0.1');
 assert.match(changed,/return "0\.1";/);
 assert.match(changed,/function nextScript/);
 assert.throws(()=>patchNativeVersion(source,'latest'),/Invalid expansion release/);
 assert.throws(()=>patchNativeVersion('function nextScript() {}','0.1'),/Native version function not found/);
});
