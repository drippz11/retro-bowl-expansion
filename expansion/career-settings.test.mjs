import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('./career-settings.js',import.meta.url),'utf8');
const SHIPPED={crInjuryBase:.04,crInjuryTired:.08,crPracticeForm:5,crFilmPlaybook:8,crPracticeEnergy:10,crFilmEnergy:6,crStudyEnergy:7,crNilEnergy:8,crGoalCoach:4,crGoalMiss:2,crCoachTrustReset:40,crSrOfferAt:60,crSrPerGrade:3,crSrReachAt:92,crSrVisitBase:10,crPortalCommitAt:50,crPortalVisitInterest:20,crPortalVisitNil:.25,crPortalDecay:12,crNilOfferClout:35,crNilPayScale:1,crSrNil:250,crPortalNil:400,crPressSkip:.35,crEventChance:.85};
function setup(storage=new Map(),tuning={},online=false){
 const root={localStorage:{getItem:k=>storage.has(k)?storage.get(k):null,setItem:(k,v)=>storage.set(k,v)},navigator:{},RBC27:{online:()=>online},RBC27Career:{SHIPPED},RBC27Tuning:tuning};
 runInNewContext(source,{window:root,console});
 return {api:root.RBUCareerSettings,root,tuning,storage};
}
test('career settings reads shipped values and applies real career tuning for every preset',()=>{
 const {api,tuning}=setup();
 assert.equal(api.get().preset,'realistic');
 assert.equal(tuning.crPracticeForm,5);assert.equal(tuning.crInjuryBase,.04);assert.equal(tuning.crSrOfferAt,60);assert.equal(tuning.crEventChance,.85);
 let r=api.setPreset('hardcore');
 assert.equal(r.applied,true);assert.equal(api.get().preset,'hardcore');
 assert.equal(tuning.crPracticeForm,4);assert.equal(tuning.crFilmPlaybook,6.4);assert.equal(tuning.crInjuryBase,.052);assert.equal(tuning.crGoalCoach,3.2);assert.equal(tuning.crGoalMiss,2.5);assert.equal(tuning.crSrOfferAt,75);assert.equal(tuning.crPortalCommitAt,62.5);assert.equal(tuning.crPracticeEnergy,12.5);
 r=api.setPreset('sandbox');
 assert.equal(tuning.crInjuryBase,0);assert.equal(tuning.crPracticeForm,7.5);assert.equal(tuning.crSrOfferAt,30);assert.equal(tuning.crSrPerGrade,6);assert.equal(tuning.crGoalCoach,8);assert.equal(tuning.crGoalMiss,1);assert.equal(tuning.crPracticeEnergy,5);
 for(const id of ['classic','road-to-glory','superstar','realistic','hardcore','sandbox']){
  const out=api.setPreset(id);assert.equal(out.applied,true,id);assert.equal(api.get().preset,id);assert.ok(Number.isFinite(tuning.crPracticeForm));
 }
});
test('career settings validates ranges, toggles real media, NIL and event behavior',()=>{
 const {api,tuning}=setup();
 assert.equal(api.setPreset('realistic').applied,true);
 api.set({development:9,injuryFrequency:-3,coachTrust:.2,recruitingDifficulty:7,activityCost:0});
 assert.equal(api.get().preset,'custom');assert.equal(api.get().development,1.5);assert.equal(api.get().injuryFrequency,0);assert.equal(api.get().coachTrust,.5);assert.equal(api.get().recruitingDifficulty,1.5);assert.equal(api.get().activityCost,.5);
 api.set({media:false,nil:false,events:.5});
 assert.equal(tuning.crPressSkip,1);assert.equal(tuning.crNilOfferClout,999);assert.equal(tuning.crNilPayScale,0);assert.equal(tuning.crSrNil,0);assert.equal(tuning.crPortalNil,0);assert.equal(tuning.crEventChance,.425);
 api.set({media:true,nil:true,events:1});
 assert.equal(tuning.crPressSkip,.35);assert.equal(tuning.crNilOfferClout,35);assert.equal(tuning.crSrNil,250);assert.equal(tuning.crEventChance,.85);
});
test('career settings persist, export and import safely and skip online matches',()=>{
 const storage=new Map(),tuning={};
 let s=setup(storage,tuning);
 s.api.setPreset('superstar');
 assert.equal(s.api.get().preset,'superstar');
 const text=s.api.exportSettings();assert.equal(JSON.parse(text).preset,'superstar');
 const s2=setup(storage,{});
 assert.equal(s2.api.get().preset,'superstar');assert.equal(s2.tuning.crPracticeForm,6);
 assert.equal(s2.api.importSettings('{bad json'),false);assert.equal(s2.api.importSettings('[1,2]'),false);
 assert.equal(s2.api.importSettings(JSON.stringify({preset:'classic',development:1.1,injuryFrequency:.5,coachTrust:1,recruitingDifficulty:1,activityCost:1,media:true,nil:false,events:.4})),true);
 assert.equal(s2.api.get().preset,'classic');assert.equal(s2.api.get().injuryFrequency,.5);assert.equal(s2.api.get().nil,false);
 const before=JSON.stringify(s2.tuning);
 const s3=setup(new Map(),{crPracticeForm:5},true);
 const out=s3.api.setPreset('hardcore');assert.equal(out.applied,false);assert.equal(out.online,true);assert.equal(s3.tuning.crPracticeForm,5);
 assert.notEqual(before,'');
 s2.api.reset();assert.equal(s2.api.get().preset,'realistic');
});
test('career settings are copied, loaded and linked from native options',()=>{
 const pages=readFileSync(new URL('../.github/workflows/pages.yml',import.meta.url),'utf8');
 assert.ok(pages.includes('cp expansion/career-settings.js site/retro-bowl-ultimate/game/js/expansion-career-settings.js'));
 assert.ok(pages.includes('node --test expansion/career-settings.test.mjs'));
 assert.ok(pages.includes('js/expansion-career-settings.js"></script>'));
 const patch=readFileSync(new URL('./patch-broadcast-settings.mjs',import.meta.url),'utf8');
 assert.ok(patch.includes('CareerSettings')&&patch.includes('RBUCareerSettings?.open'));
 for(const label of ['CLASSIC','ROAD TO GLORY','SUPERSTAR','REALISTIC','HARDCORE','SANDBOX'])assert.ok(source.includes(label),label);
});
