import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('./lineup-lab.js',import.meta.url),'utf8');

function loadPro(){
 let saved=0;
 const positions='QB QB RB RB WR WR WR WR TE TE OL OL OL OL OL OL DL DL DL DL DL OLB OLB OLB MLB MLB DB DB DB DB DB S S K P'.split(' ');
 const mk=(id,pos,ovr)=>({id,name:pos+' Player '+id,pos,ovr,age:24+(id%8),years:1+(id%4),salary:2,skin:id%3,portrait:id,bars:[7,7,7,7,9,9,9,9],nflPotential:90});
 const teams=Array.from({length:32},(_,i)=>positions.map((pos,j)=>mk(i*100+j+1,pos,60+((i*7+j*3)%35))));
 const state={year:2026,week:3,phase:'season',user:0,teams,records:[{w:2,l:1,t:0}]};
 teams[0][0].devTrait='generational';
 const root={
  RBC27ProLeague:{state:()=>state,save:()=>{saved++;}},
  RBC27CoachMode:{side:()=>'nfl'},
  RBC27:{master:()=>null,online:()=>false},
  RBC27Franchise:{club:id=>({code:'T'+id,name:'City',mascot:'Team'+id,primary:'#123456',secondary:'#ffcc00'})}
 };
 root.window=root;
 runInNewContext(source,{window:root,console,setTimeout,clearTimeout,setInterval:()=>0});
 return {api:root.RBC27LineupLab,state,teams,saved:()=>saved};
}
function loadCollege(){
 const maps=new Map(),lists=new Map();let mn=0,ln=0;
 const addMap=o=>{const h=++mn;maps.set(h,o);return h},addList=a=>{const h=++ln;lists.set(h,a);return h};
 const root={
  ds_map_find_value:(h,k)=>maps.get(h)?maps.get(h)[k]:undefined,
  ds_map_set:(h,k,v)=>{if(maps.get(h))maps.get(h)[k]=v;},
  ds_map_exists:(h,k)=>!!maps.get(h)&&maps.get(h)[k]!==undefined,
  ds_list_size:h=>lists.get(h)?lists.get(h).length:0,
  ds_list_find_value:(h,i)=>lists.get(h)?lists.get(h)[i]:undefined,
  localStorage:{getItem:()=>null,setItem:()=>{}}
 };
 root.window=root;
 let saved=null;
 const saveFields={add(){},writeNow:fn=>{fn({string:(k,v)=>{saved={key:k,value:v};}});return true;}};
 const master={gmlco_mode:true,gmlqb_mode:false,rbHS:false,gmlyear:2027,gmlweek:5,gmlmyteam_id:10};
 const team=addMap({uid:10,name:'Testville State',colshirt:'#aa2233',colhelmet:'#112233',colpants:'#ffffff',wins:4,losses:1,offense:6,defense:6});
 master.gmlteamlist=addList([team]);
 const dist=[1,1,1,2,2,2,2,2,3,3,3,4,4,4,4,4,4,4,4,5,5,5,5,5,5,5,5,5,5,6,6,6,6,6,6,6,6,7,7,7,7,7,7,7,7,8,8,8,8,8,8,8,8,8,8,10,10,11,11,2,4,5,6,7,8];
 const handles=[],objs=[];
 dist.forEach((pos,i)=>{
  const o={fname:['A','B','C','D'][i%4],lname:'Player'+i,position:pos,condition:i===3?-5:100,rb_reserve:i>=63,randnum:100+i,skin:i%3,face_x:i%8,face_y:i%5,skill:3+(i%7),speed:3+((i*3)%7),strength:3+((i*5)%7),stamina:3+((i*2)%7),stars:2+(i%7)*0.4,potential:3+(i%5)*0.4,age:18+(i%5),year:1+(i%4),attitude:60+(i*13)%38,injury_week:i===3?2:0,backup:pos%2===0,kr:0,xp_gain:0,xp_dev:1,redshirt:false};
  if(pos===1&&i>0)o.devTrait='generational';
  const h=addMap(o);handles.push(h);objs.push(o);
 });
 master.gmlroster=addList(handles);
 root.RBC27={master:()=>master,online:()=>false,saveFields};
 root.RBC27CoachMode={side:()=>'college'};
 const cloned=objs.map(o=>addMap(Object.assign({},o)));
 const gameRoster=addList(cloned);
 const plain=objs.map(o=>({name:o.fname+' '+o.lname,pos:'QB',stars:o.stars,age:o.age}));
 const aiPlain=objs.map((o,i)=>({name:'Other '+i,pos:'QB',stars:o.stars,age:o.age}));
 runInNewContext(source,{window:root,console,setTimeout,clearTimeout,setInterval:()=>0});
 return {api:root.RBC27LineupLab,master,handles,objs,maps,cloned,gameRoster,plain,aiPlain,saved:()=>saved};
}

test('Lineup Lab source exposes the formation engine, all tabs and real integration hooks',()=>{
 for(const word of ['off_11','off_12','off_21','off_empty','off_third','off_power','def_base','def_nickel','def_dime','def_34','def_goal','OFFENSE','DEFENSE','SPECIAL TEAMS','SPECIALISTS','PRACTICE SQUAD','RESERVES / REDSHIRTS','AUTO-REORDER','LIST VIEW','FIELD VIEW','rbuXfShift','rbuXfGlow','proLineup','proUnitBonus','proSimBonus','proDevelopMult','collegeStrength','collegeUnitRating','pickGamePlayer','pickReturner','applyMatch','xpContextForMap','rm_roster'])assert.ok(source.includes(word),'missing '+word);
 for(const k of ['slotWR','thirdDownRB','powerRB','kickReturner','puntReturner','longSnapper','rushDE','rushDT','slotCB','subLB'])assert.ok(source.includes(k),'missing specialist '+k);
});

test('trait tiers map to Madden cards and XP multipliers Normal 1.0, Star 1.5, Superstar 2.0, X-Factor 3.0',()=>{
 const {api}=loadPro();
 assert.equal(api.xpMultiplierFor('normal'),1);assert.equal(api.xpMultiplierFor('impact'),1.5);assert.equal(api.xpMultiplierFor('star'),1.5);
 assert.equal(api.xpMultiplierFor('superstar'),2);assert.equal(api.xpMultiplierFor('generational'),3);
 assert.equal(api.tierForDev('generational'),'xfactor');assert.equal(api.tierForDev('impact'),'star');
 assert.equal(api.TRAITS.normal.design,'Silver');assert.equal(api.TRAITS.star.design,'Gold');assert.equal(api.TRAITS.superstar.design,'Purple');assert.equal(api.TRAITS.xfactor.design,'Red/Gold');
 assert.equal(api.xpMultiplierFor('xfactor'),3);assert.equal(api.xpMultiplierFor('star'),1.5);
});

test('NFL Lineup Lab builds real formations, specialists, ratings and drives pro lineup, simulation and development',()=>{
 const {api,state,teams,saved}=loadPro();
 assert.equal(api.canOpen(),true);
 assert.equal(api.open({league:'nfl',headless:true}),true);
 const ctx=api.context(),lab=ctx.lab;assert.ok(ctx&&lab);
 assert.equal(Object.keys(lab.formations).length,12);
 for(const def of Object.values(api.FORMATIONS)){
  const form=lab.formations[def.id];assert.ok(form,'formation '+def.id);
  for(const slot of def.slots){const arr=form[slot.id];assert.ok(Array.isArray(arr)&&arr.length>=1&&arr.length<=3,def.id+'.'+slot.id+' depth');}
 }
 // Offensive line slots contain only OL; base defense has 4 DL, 3 LB, 4 DB/S.
 for(const id of lab.formations.off_11.OL||[])assert.ok(teams[0].some(p=>String(p.id)===id&&p.pos==='OL'));
 for(const sid of ['LT','LG','C','RG','RT'])assert.equal(teams[0].find(p=>String(p.id)===lab.formations.off_11[sid][0]).pos,'OL');
 for(const sid of ['LDE','DT1','DT2','RDE'])assert.ok(['DL'].includes(teams[0].find(p=>String(p.id)===lab.formations.def_base[sid][0]).pos));
 for(const key of Object.keys(api.SPECIALIST_SLOTS))assert.ok(lab.specialists[key],'auto specialist '+key);
 const ratings=api.unitRatings();assert.ok(ratings.overall>0&&ratings.offense>0&&ratings.defense>0&&ratings.specialTeams>0);
 const chem=api.chemistry();assert.ok(chem.score>=35&&chem.score<=99);
 // Hooks read the real persisted lineup.
 const lineup=api.proLineup(state,0);assert.equal(lineup.length,24);assert.equal(lineup[0].pos,'QB');
 assert.equal(api.proLineup(state,1),undefined,'AI team must use native lineup');
 assert.equal(typeof api.proUnitBonus(state,0),'number');assert.equal(api.proUnitBonus(state,1),0);
 const chemNow=api.chemistry();
 const unitBonus=api.proUnitBonus(state,0),simBonus=api.proSimBonus(state,0);
 assert.equal(typeof simBonus,'number');assert.ok(Math.abs(unitBonus)>1e-9,'chemistry unit bonus is live, not zero');assert.ok(Math.abs(simBonus)>1e-9,'chemistry simulation edge is live, not zero');
 assert.ok(Math.abs(unitBonus-chemNow.simOvr*0.8)<1e-9,'unit bonus matches the chemistry simOvr edge');
 assert.ok(Math.abs(simBonus-(chemNow.simOvr*0.12+chemNow.xpPct*0.001))<1e-9,'simulation edge matches chemistry simOvr and team XP');
 assert.ok(Math.abs(unitBonus)<=1.2,'unit chemistry bonus stays inside one native star step');assert.ok(Math.abs(simBonus)<=0.2,'simulation chemistry edge stays bounded');
 assert.equal(api.proSimBonus(state,1),0);
 const kicker=ctx.players.find(p=>p.pos==='K');const unfit=api.assign(kicker.id,'off_11','QB');assert.equal(unfit.ok,false);assert.equal(unfit.reason,'position-fit');
 assert.ok(!api.context().lab.formations.off_11.QB.includes(kicker.id),'invalid placement never stays in lineup');
 assert.ok(api.proDevCredit(state,teams[0][0])>2.5,'X-Factor development credit');
 // Manual assignment and snapshots.
 const qb1=ctx.players.find(p=>p.id==='1'),qb2=ctx.players.find(p=>p.id==='2');
 assert.equal(qb1.nativePos||qb1.pos,'QB');
 const res=api.assign(qb2.id,'off_11','QB',0);assert.equal(res.ok,true);
 assert.equal(api.context().lab.formations.off_11.QB[0],qb2.id);
 assert.ok(api.proLineup(state,0)[0]===qb2.raw,'game lineup uses new starter');
 assert.equal(api.chemistry().score>=35,true);
 // Backup depth order is real.
 const up=api.reorder('off_11','QB',qb1.id,-1);assert.equal(up.ok,true);
 assert.equal(api.context().lab.formations.off_11.QB[0],qb1.id);
 // Out-of-position change lowers real overall, natural restores it.
 const before=api.context().players.find(p=>p.id===qb1.id).ovr;
 const moved=api.changePosition(qb1.id,'WR');assert.equal(moved.ok,true);assert.ok(moved.penalty>0);assert.ok(moved.overallAfter<before);
 assert.equal(teams[0][0].pos,'WR');assert.equal(api.context().players.find(p=>p.id===qb1.id).pos,'WR');
 const restored=api.changePosition(qb1.id,'QB');assert.equal(restored.ok,true);assert.equal(restored.overallAfter,before);assert.equal(teams[0][0].rbLineupPenalty,0);
 // Specialist assignment, explicit none and auto.
 const kr=api.setSpecialist('kickReturner',teams[0].find(p=>p.pos==='WR').id);assert.equal(kr.ok,true);
 assert.equal(api.context().lab.specialists.kickReturner,String(teams[0].find(p=>p.pos==='WR').id));
 const none=api.setSpecialist('kickReturner','');assert.equal(none.ok,true);assert.equal(api.context().lab.specialists.kickReturner,'');
 const auto=api.setSpecialist('kickReturner','__auto__');assert.equal(auto.ok,true);assert.ok(api.context().lab.specialists.kickReturner);
 // Formation switch persists and changes active ratings source.
 assert.equal(api.setFormation('defense','def_nickel').ok,true);assert.equal(api.context().lab.active.defense,'def_nickel');
 assert.equal(api.setFormation('defense','not_a_formation').ok,false);
 // Auto-reorder refills all formations with healthy players.
 assert.equal(api.autoReorder().ok,true);
 for(const def of Object.values(api.FORMATIONS))for(const slot of def.slots)assert.ok(api.context().lab.formations[def.id][slot.id].length>=1);
 assert.ok(saved()>0,'pro save hook called');
 // Removing a starter refills the spot and clears specialist forcing.
 const removeId=api.context().lab.formations.off_11.QB[0];
 assert.equal(api.remove(removeId,'off_11').ok,true);
 assert.ok(api.context().lab.formations.off_11.QB.length>=1);
 assert.notEqual(api.context().lab.formations.off_11.QB[0],removeId);
});

test('college Lineup Lab saves in the dynasty save, reads native roster maps and drives gameplay/simulation hooks',()=>{
 const {api,master,handles,objs,maps,cloned,gameRoster,plain,aiPlain,saved}=loadCollege();
 assert.equal(api.open({headless:true}),true);
 const ctx=api.context(),lab=ctx.lab;assert.ok(ctx&&lab);
 for(const def of Object.values(api.FORMATIONS))for(const slot of def.slots)assert.ok(lab.formations[def.id][slot.id].length>=1,def.id+'.'+slot.id);
 // Save field serialized the lab under the shared key.
 assert.equal(saved().key,'rb_lineup_lab_v1');assert.equal(JSON.parse(saved().value).v,1);assert.ok(JSON.parse(saved().value).teams&&Object.keys(JSON.parse(saved().value).teams).some(k=>k.startsWith('col:')));
 // Real reserve flags are excluded from active roster and depth.
 assert.ok(ctx.players.filter(p=>p.reserve).length>0);
 const activeIds=new Set(ctx.players.filter(p=>!p.reserve).map(p=>p.id));
 for(const fid of Object.keys(lab.formations))for(const sid of Object.keys(lab.formations[fid]))for(const id of lab.formations[fid][sid])assert.ok(activeIds.has(id),'reserve in lineup '+fid+'.'+sid);
 // College unit rating, team strength and plain-save strength use the lab only for the user's team.
 assert.equal(typeof api.collegeUnitRating(gameRoster,'offense'),'number');
 const strength=api.collegeStrength(gameRoster,'offense');assert.equal(typeof strength,'number');
 const plainStrength=api.collegeStrength(plain,'offense');assert.equal(typeof plainStrength,'number');assert.ok(Math.abs(plainStrength-strength)<=1.5,'plain saved roster strength uses its own stars near the unit rating');
 assert.equal(api.collegeStrength(aiPlain,'offense'),null,'opponent plain roster is left to the native engine');
 // Game maps can be copies: the picker returns the matching map from the game roster list.
 const qbPick=api.pickGamePlayer(null,null,1,1,gameRoster),qbPick2=api.pickGamePlayer(null,null,1,2,gameRoster);
 assert.ok(cloned.includes(qbPick));assert.ok(cloned.includes(qbPick2));assert.notEqual(qbPick,qbPick2);
 assert.equal(api.pickGamePlayer(null,null,1,1),handles.find((h,i)=>objs[i].position===1),'no roster list uses master map');
 const aiRoster=Array.from({length:8},(_,i)=>maps.get(handles[i]));
 const aiOther=Array.from({length:8},()=>0); // unknown handles never match
 assert.equal(api.pickGamePlayer(null,null,1,1,aiOther),undefined);
 const krPick=api.pickReturner(null,null,gameRoster);assert.ok(cloned.includes(krPick));
 assert.equal(api.pickReturner(null,null,aiOther),undefined);
 // Match apply sets backup and returner flags on the real master maps.
 assert.equal(api.applyMatch(),true);
 const krId=lab.specialists.kickReturner;const krMaster=ctx.players.find(p=>p.id===krId).raw;
 for(const h of handles)assert.equal(maps.get(h).kr,h===krMaster?1:0);
 const starters=new Set();for(const side of ['offense','defense','special'])for(const slot of Object.values(lab.formations[lab.active[side]]))if(slot[0])starters.add(ctx.players.find(p=>p.id===slot[0])?.raw);
 for(const h of handles){const shouldBeBackup=!starters.has(h);if(maps.get(h).backup!==shouldBeBackup)assert.fail('backup flag mismatch');}
 // Development trait + lineup chemistry feed the XP context.
 const qbMap=handles.find((h,i)=>objs[i].position===1&&objs[i].devTrait==='generational');
 assert.ok(qbMap);const xp=api.xpContextForMap(qbMap);assert.ok(xp);assert.equal(xp.tier,'xfactor');assert.equal(xp.multiplier,3);
 assert.ok(xp.xpPct>=-5&&xp.xpPct<=10);assert.ok(master.gmlroster);
 // Assigning a player changes real native flags and the game picker.
 const wrObj=objs.find((o,i)=>o.position===4&&i<58);const wrId=ctx.players.find(p=>p.raw===handles[objs.indexOf(wrObj)]).id;
 const wrHandle=handles[objs.indexOf(wrObj)];
 assert.equal(api.assign(wrId,'off_11','WR1',0).ok,true);
 assert.equal(maps.get(wrHandle).backup,false);assert.equal(ctx.lab.formations.off_11.WR1[0],wrId);
 const picked=api.pickGamePlayer(null,null,4,1,gameRoster);
 assert.equal(maps.get(picked).fname+' '+maps.get(picked).lname,wrObj.fname+' '+wrObj.lname);
 // Position change alters native attributes and overall; restore brings them back.
 const before=api.context().players.find(p=>p.id===wrId).ovr;const baseSkill=wrObj.skill;
 const moved=api.changePosition(wrId,'TE');assert.equal(moved.ok,true);assert.ok(moved.overallAfter<before);assert.equal(wrObj.position,3);assert.ok(wrObj.skill<baseSkill);assert.ok(maps.get(wrHandle).backup===false||maps.get(wrHandle).backup===true);
 const restored=api.changePosition(wrId,'WR');assert.equal(restored.ok,true);assert.equal(wrObj.position,4);assert.equal(wrObj.skill,baseSkill);assert.equal(restored.overallAfter,before);
 // Reserve toggle removes a player from depth and sets native flags.
 assert.equal(api.setReserve(wrId,true).ok,true);assert.equal(maps.get(wrHandle).rb_reserve,true);
 assert.ok(api.context().lab.formations.off_11.WR1[0]!==wrId);
 assert.equal(api.setReserve(wrId,false).ok,true);assert.equal(maps.get(wrHandle).rb_reserve,false);
 assert.equal(api.setFormation('offense','off_empty').ok,true);assert.equal(api.context().lab.active.offense,'off_empty');
 assert.equal(api.autoReorder().ok,true);
 // Raw native patch files are wired when a game directory is provided.
});

test('native and franchise patches keep their hooks after patch-lineup-lab runs',()=>{
 const dir=process.env.RBU_GAME_DIR;
 if(!dir){return;}
 const js=f=>readFileSync(join(dir,'js',f),'utf8');
 const core=js('pb7bd4e3a3472db13b75d214aa17f53f420e711eb70e6bb3d8d9df99cff424289.js');
 assert.ok(core.includes('/* RBC27LineupLabCore */'));assert.ok(core.includes('root.RBC27LineupLab.proLineup(s,id)'));assert.ok(core.includes('proUnitBonus(s,id)'));assert.ok(core.includes('proSimBonus(s,id)'));assert.ok(core.includes('proDevCredit(s,p)'));assert.ok(core.includes('+rbuLabChem'));assert.ok(core.includes('+rbuLabSim'));
 const nat=js('p797e7dd6b3258113143cb5c05b855c3a5586fbffad568d4c4b0789d99ab3fc98.js');
 assert.ok(nat.includes('/* RBC27LineupLabNative */'));assert.ok(nat.includes('rbuLLS.collegeStrength'));assert.ok(nat.includes('rbuLLU.collegeUnitRating'));assert.ok(nat.includes('pickGamePlayer(_inst,_other'));assert.ok(nat.includes('pickReturner(_inst,_other'));assert.ok(nat.includes('applyMatch(_inst,_other)'));
 const pro=js('p832948bb49b860bad2df2547dda42c88f6702c0d5739977782b68e41fda5b86c.js');
 assert.ok(pro.includes('RBC27LineupLabSave'));assert.ok(pro.includes('save: function () { return writeDynasty(); }'));
});
test('entry points embed Lineup Lab and retain the native list fallback',()=>{
 const nfl=readFileSync(new URL('./nfl-franchise.js',import.meta.url),'utf8');
 assert.ok(nfl.includes("root.RBC27LineupLab.renderInto(host,{embedded:true,state:s,league:'nfl',locked,role:prefs.role})"));
 assert.ok(nfl.includes('TRADITIONAL DEPTH CHART (NATIVE VIEW)'));assert.ok(nfl.includes('if(can(\'depthChart\')&&!lab){const b=h(\'button\',\'BENCH\')')&&nfl.includes('if(can(\'depthChart\')&&!lab){const btn=h(\'button\',\'START\')'));assert.ok(nfl.includes('read-only while Lineup Lab is active'));
 assert.ok(nfl.includes('C.toggleStarter(s,p.id,nr)')&&nfl.includes('C.bench(s,p.id,nr)'));
 const dash=readFileSync(new URL('./coach-dashboard.js',import.meta.url),'utf8');
 assert.ok(dash.includes("id:'lineup',label:'LINEUP'")&&dash.includes('root.RBC27LineupLab?.open?.({})'));
 const cfl=readFileSync(new URL('./cfl-mode.js',import.meta.url),'utf8');
 assert.ok(cfl.includes("btn('LINEUP ▶', 'lineup', 178, 227, 96, 26, 8)")&&cfl.includes('save: save'));
});

test('formation cards keep their spacing on wide and narrow fields',()=>{
 const {api}=loadPro();
 for(const f of Object.values(api.FORMATIONS)){
  const pts=f.slots.map(slot=>api.boardPos(slot,f.id));
  assert.equal(pts.length,f.side==='special'?6:11);
  for(const [x,y,width] of [['x','y',10],['mx','my',18.4]]){
   for(const [i,a] of pts.entries()){
    assert.ok(a[x]>=width/2&&a[x]<=100-width/2&&a[y]>=0,f.id);
    for(const b of pts.slice(i+1))assert.ok(Math.abs(a[x]-b[x])>=width||Math.abs(a[y]-b[y])>=.98,f.id);
   }
  }
 }
});
