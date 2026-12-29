import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {patchHistoricalPostseason} from './patch-historical-postseason.mjs';

function load(root){
 runInNewContext(readFileSync(new URL('./historical-postseason.js',import.meta.url),'utf8'),{window:root});
 return root.RBUHistoricalPostseason;
}
test('historical college postseason sizes follow the CFP era',()=>{
 const master={gmlco_mode:true,gmlyear:1};let saved={side:'college',year:2014};
 const root={global:{},RBC27:{online:()=>false},RBC27CoachMode:{saved:()=>saved,historicalYear:()=>saved&&saved.year}};
 const a=load(root);
 for(const y of [1998,2009,2013])assert.equal(a.target(y),null);
 for(const y of [2014,2018,2023])assert.equal(a.target(y),4);
 for(const y of [2024,2025,2026])assert.equal(a.target(y),12);
 assert.equal(a.sizeFor(master),4);
 master.gmlyear=10;assert.equal(a.sizeFor(master),4);master.gmlyear=11;assert.equal(a.sizeFor(master),12);master.gmlyear=1;
 saved={side:'college',year:2025};assert.equal(a.sizeFor(master),12);
 saved={side:'college',year:2026};assert.equal(a.sizeFor(master),null);
 saved={side:'college',year:2009};assert.equal(a.sizeFor(master),null);
 saved={side:'college',year:2018};root.global.gmlexhibition=true;assert.equal(a.sizeFor(master),null);
 root.global.gmlexhibition=false;root.global.rbCollegeExhibition=true;assert.equal(a.sizeFor(master),null);
 root.global.rbCollegeExhibition=false;master.rbHS=true;assert.equal(a.sizeFor(master),null);
 master.rbHS=false;saved={side:'nfl',year:2018};assert.equal(a.sizeFor(master),null);
 saved={side:'college',year:2021};master.gmlqb_mode=1;assert.equal(a.sizeFor(master),null);
 master.gmlqb_mode=0;root.RBC27.online=()=>true;assert.equal(a.sizeFor(master),null);
});
test('native playoff adapter patches format choice, syncing and the era-locked Options row',()=>{
 const pc=[
  '  function chosen(m) { return on() ? Core.size(m && m.rbPlayoffSize) : Core.DEFAULT; }',
  '  function cycle() {\n    var m = master();\n    if (!m || m.rbHS || !on()) return;',
  '  // ---- Picking a size ------------------------------------------------------',
  '  root.RBC27Playoffs = {\n    owner: OWNER,'
 ].join('\n');
 const opt="when: function () { return !franchiseOptions && !playerCareer() && !!(root.RBC27Playoffs && root.RBC27Playoffs.on()); }}";
 const out=patchHistoricalPostseason(pc,opt);
 assert.match(out.pc29,/RBUHistoricalPostseason\?\.sizeFor/);
 assert.match(out.pc29,/sync: sync/);
 assert.match(out.pdc8d,/!root\.RBUHistoricalPostseason\?\.sizeFor\?\.\(root\.RBC27\.master\(\)\)/);
 assert.throws(()=>patchHistoricalPostseason('',opt),/anchor changed/i);
});
