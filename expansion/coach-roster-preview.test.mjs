import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {join} from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
const dir=process.env.RBU_GAME_DIR;
function context(){
 const root={global:{},RBC27:{online:()=>false},ds_map_find_value:(m,k)=>m[k],RBC27CoachMode:{historicalYear:()=>2025}};
 for(const f of ['historical-rosters.js','historical-exhibition.js','imported-rosters.js','coach-roster-preview.js'])runInNewContext(readFileSync(new URL('./'+f,import.meta.url),'utf8'),{window:root});
 const slots=root.RBUHistoricalExhibition.slots;
 const rows=slots.map((_,i)=>['real:'+i,'Player','Number'+i,20]);
 root.RBUImportedRosterIndex=Object.fromEntries(Array.from({length:100},(_,i)=>[1000+i,[[2025,'School '+i,'cfbd',rows]]]));
 return root;
}
test('preview only uses supported source year and native first-season roster generation',()=>{
 const root=context(),a=root.RBUCoachRosterPreview;
 assert.deepEqual(Array.from(a.years()),[2025]);assert.equal(a.count(2025),100);
 const p=a.rosterFor({}, {uid:1000},1);assert.equal(p.length,24);
 assert.equal(a.rosterFor({}, {uid:999},1),null);
 assert.equal(a.rosterFor({}, {uid:1000},2),null);
 root.global.gmlexhibition=true;assert.equal(a.rosterFor({}, {uid:1000},1),null);root.global.gmlexhibition=false;
 root.RBC27CoachMode.historicalYear=()=>2026;assert.equal(a.rosterFor({}, {uid:1000},1),null);
 const native={id:'native-1',pos:p[0].pos,xp:7,stats:{}};a.apply(native,p[0]);
 assert.equal(native.id,'native-1');assert.equal(native.name,'Player Number0');assert.equal(native.xp,7);
 assert.equal(native.rb_historical_source_id,'real:0');
});
test('historical Coach Mode opening rosters support early start years with partial real coverage',()=>{
 const root=context(),a=root.RBUCoachRosterPreview;
 const rows=root.RBUHistoricalExhibition.slots.map((_,i)=>['real:'+i,'Player','Number'+i,20]);
 const index={};
 for(let i=0;i<16;i++)index[1000+i]=[[1998,'School '+i,'official-school',rows]];
 for(let i=0;i<27;i++)index[2000+i]=[[2002,'School '+i,'official-school',rows]];
 for(let i=0;i<15;i++)index[3000+i]=[[2004,'School '+i,'official-school',rows]];
 root.RBUImportedRosterIndex=index;root.RBUHistoricalPacks=[];root.RBC27CoachMode.historicalYear=()=>1998;
 assert.deepEqual(Array.from(a.years()),[1998,2002]);
 assert.equal(a.count(1998),16);assert.equal(a.count(2002),27);assert.equal(a.count(2004),15);
 assert.equal(a.rosterFor({}, {uid:1000},1).length,24);
 root.RBC27CoachMode.historicalYear=()=>2004;
 assert.equal(a.rosterFor({}, {uid:3000},1),null,'below coverage threshold uses native defaults');
 root.RBC27CoachMode.historicalYear=()=>2002;
 assert.equal(a.rosterFor({}, {uid:2000},1).length,24);
 root.RBC27CoachMode.historicalYear=()=>2007;
 assert.deepEqual(Array.from(a.years()),[1998,2002],'years above source support stay excluded');
});
test('patched native dynasty generator persists real opening names without replacing saved rosters',{skip:!dir},()=>{
 const root=context();
 const native=readFileSync(join(dir,'js','pe0e54eff250a5d42da8022798f1ddd9adffde582fcc2f844d3fb23cce2d2032d.js'),'utf8');
 const begin=native.indexOf('  function historicalCoachOpening('),end=native.indexOf('  // Use the same generated opening athletes',begin);
 assert.ok(begin>=0&&end>begin);
 let serial=0,defaultCalls=0;
 const ctx={root,baseSlots:root.RBUHistoricalExhibition.slots,rb_dynasty_make_player:(_t,pos)=>({id:'native-'+(++serial),pos}),rb_nil_market_value_for_player:()=>0,rb_dynasty_from_team:t=>t.saved,rb_dynasty_save_roster:(t,r)=>{t.saved=JSON.parse(JSON.stringify(r))},ds_map_set:(t,k,v)=>t[k]=v,openingRoster:()=>{defaultCalls++;return [{id:'default'}]}};
 runInNewContext(native.slice(begin,end),ctx);
 const t={uid:1000};
 const players=root.rb_dynasty_generate_roster({},t,1);
 assert.equal(players[0].name,'Player Number0');assert.equal(players.length,24);assert.equal(new Set(players.map(p=>p.id)).size,24);
 t.saved[0].name='User changed';assert.equal(root.rb_dynasty_generate_roster({},t,2)[0].name,'User changed');
 assert.equal(root.rb_dynasty_generate_roster({}, {uid:999},1)[0].id,'default');assert.equal(defaultCalls,1);
});

test('historical Coach Mode save loader retains every supported start era',{skip:!dir},()=>{
 const native=readFileSync(join(dir,'js','p9a0289798ef882515d346a1879af006db8bb28842b11994b0e8d2028eeef5aef.js'),'utf8');
 const matches=native.match(/if \(v && SIDES\[v\.side\]\) saved = \{side: v\.side, role: ROLES\[v\.role\] \? v\.role : '', year:[^}]+\};/g);
 assert.equal(matches?.length,1,'Expected a single patched historical save loader');
 function restore(v){
  const ctx={v,SIDES:{nfl:true,college:true},ROLES:{head:true},saved:null};
  runInNewContext(matches[0],ctx);
  return ctx.saved;
 }
 for(const side of ['nfl','college']){
  for(let year=1998;year<=2026;year++)assert.equal(restore({side,role:'head',year}).year,year,side+' '+year);
  for(const year of [undefined,null,1997,2027,'2004',2004.5,NaN])assert.equal(restore({side,role:'head',year}).year,2026);
 }
 assert.equal(restore({side:'unknown',year:2004}),null);
 assert.equal(restore({side:'nfl',role:'invalid',year:2002}).role,'');
});
import './coach-tools.test.mjs';
