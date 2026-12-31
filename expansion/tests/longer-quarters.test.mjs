import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {
  MATCH_LENGTHS,
  patchSettings,patchMoraleScale,patchFranchiseValidation
} from '../patch-longer-quarters.mjs';

const SETTINGS_FIXTURE=`  // The clock and save files store minutes minus two. Skip four minutes.
  var MATCH_LENGTHS = Object.freeze([-1, 0, 1, 3]);
  function nextMatchLength(value) {
    return MATCH_LENGTHS[(MATCH_LENGTHS.indexOf(Number(value)) + 1) % MATCH_LENGTHS.length];
  }
  if (root.RBC27?.hook) {
    root.RBC27.hook("s_update_options_exh", "menus/settings", function (native) {
      return function () {
        var result = native.apply(this, arguments);
        var map = optionsMap(), button = inst(100809);
        if (button && map != null && Number(root.ds_map_find_value(map, "exh_op_matchlength")) === 3)
          button.gmltext = "5 Mins";
        return result;
      };
    });
  }
  function update() {
    var page = root.rb_options_page;
    if (page === 0 && Number(master()?.gmlop_matchlength) === 3) {
      var quarters = inst(100301);
      if (quarters) quarters.gmltext = "5 Mins";
    }
  }`;

const MORALE_FIXTURE=`function lengthMult(m) {
  var l = Number(m && m.gmlop_matchlength);
  return l === -1 ? 1.33 : l === 1 ? 0.66 : l === 3 ? 2 / 5 : 1;
}`;

const QUARTER_LABELS=new Map([[-1,'1 Min'],[0,'2 Mins'],[1,'3 Mins'],[3,'5 Mins'],[5,'7 Mins'],[8,'10 Mins'],[10,'12 Mins'],[13,'15 Mins']]);

function settingsHarness(out){
  const hooks={};
  const ctx={
    root:{rb_options_page:0,ds_map_find_value:(map,key)=>map?.[key],RBC27:{hook:(name,owner,fn)=>{hooks[name]=fn;return true;}}},
    master:()=>({gmlop_matchlength:ctx.length}),
    inst:id=>id===100809?ctx.exButton:id===100301?ctx.quarters:null,
    optionsMap:()=>ctx.map,
    length:0,quarters:{gmltext:''},exButton:{gmltext:''},map:null
  };
  vm.runInNewContext(out,ctx);
  return {ctx,hooks};
}

test('quarter length list offers 1, 2, 3, 5, 7, 10, 12 and 15 minute quarters',()=>{
  assert.deepEqual(Array.from(MATCH_LENGTHS),[-1,0,1,3,5,8,10,13]);
  assert.deepEqual(MATCH_LENGTHS.map(value=>value+2),[1,2,3,5,7,10,12,15]);
  const {ctx}=settingsHarness(patchSettings(SETTINGS_FIXTURE));
  const expected=new Map([[-1,0],[0,1],[1,3],[3,5],[5,8],[8,10],[10,13],[13,-1]]);
  for(const [value,next] of expected)assert.equal(ctx.nextMatchLength(value),next,value);
  assert.equal(ctx.nextMatchLength(4),-1,'an unknown value starts again at the first choice');
});

test('patched options and exhibition labels show every quarter length',()=>{
  const out=patchSettings(SETTINGS_FIXTURE);
  assert.match(out,/var MATCH_LENGTHS = Object\.freeze\(\[-1, 0, 1, 3, 5, 8, 10, 13\]\);/);
  assert.doesNotMatch(out,/=== 3\)/);
  assert.doesNotMatch(out,/"5 Mins"/);
  const {ctx,hooks}=settingsHarness(out);
  for(const [value,label] of QUARTER_LABELS){
    ctx.length=value;
    ctx.quarters.gmltext='native label';
    ctx.root.rb_options_page=0;
    ctx.update();
    assert.equal(ctx.quarters.gmltext,value>=3?label:'native label','Options page 0 at '+value);

    ctx.root.rb_options_page=2;
    ctx.quarters.gmltext='other page';
    ctx.update();
    assert.equal(ctx.quarters.gmltext,'other page','other options pages keep their own button text');
  }
  assert.equal(typeof hooks.s_update_options_exh,'function');
  const result={ok:true};
  const wrapped=hooks.s_update_options_exh(()=>result);
  for(const [value,label] of QUARTER_LABELS){
    ctx.map={exh_op_matchlength:value};
    ctx.exButton.gmltext='native label';
    assert.equal(wrapped(),result,'the native result is passed through');
    assert.equal(ctx.exButton.gmltext,value>=3?label:'native label','Exhibition options at '+value);
  }
  ctx.map=null;ctx.exButton=null;
  assert.equal(wrapped(),result,'missing exhibition buttons are ignored');
});

test('patched morale scale divides by the actual quarter length',()=>{
  const out=patchMoraleScale(MORALE_FIXTURE);
  assert.match(out,/return l === -1 \? 1\.33 : l === 1 \? 0\.66 : l >= 3 \? 2 \/ \(2 \+ l\) : 1;/);
  const ctx={};vm.runInNewContext(out,ctx);
  assert.equal(ctx.lengthMult({gmlop_matchlength:-1}),1.33);
  assert.equal(ctx.lengthMult({gmlop_matchlength:0}),1);
  assert.equal(ctx.lengthMult({gmlop_matchlength:1}),0.66);
  for(const length of [3,5,8,10,13])assert.equal(ctx.lengthMult({gmlop_matchlength:length}),2/(2+length),length);
  assert.equal(ctx.lengthMult({gmlop_matchlength:5}),2/7);
  assert.equal(ctx.lengthMult({gmlop_matchlength:13}),2/15);
  assert.equal(ctx.lengthMult(null),1);
});

test('franchise save validation accepts all new quarter lengths and keeps rejecting others',()=>{
  const source="      [-1,0,1,3].includes(s.matchLength)&&typeof s.teamColors==='boolean'&&";
  const out=patchFranchiseValidation(source);
  assert.match(out,/\[-1, 0, 1, 3, 5, 8, 10, 13\]\.includes\(s\.matchLength\)/);
  const listed=out.match(/\[(-?[\d, ]+)\]\.includes/)[1].split(',').map(Number);
  assert.deepEqual(listed,Array.from(MATCH_LENGTHS));
  for(const bad of [-2,2,4,6,7,9,11,12,14])assert.equal(listed.includes(bad),false,bad);
});

test('longer quarter patch fails loudly when a native anchor changes',()=>{
  assert.throws(()=>patchSettings('var MATCH_LENGTHS = [];'),/match length list: anchor changed/);
  assert.throws(()=>patchSettings('var MATCH_LENGTHS = Object.freeze([-1, 0, 1, 3]);'),/exhibition quarter label: anchor changed/);
  assert.throws(()=>patchMoraleScale('return l === 3 ? 2 / 5 : 1;'),/morale length scale: anchor changed/);
  assert.throws(()=>patchFranchiseValidation('[-1,0,1,3].includes(x)'),/franchise save validation: anchor changed/);
});
