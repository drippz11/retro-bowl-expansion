import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=f=>readFileSync(new URL('./'+f,import.meta.url),'utf8');
function storage(){const data=new Map();return {getItem(k){return data.has(k)?data.get(k):null;},setItem(k,v){data.set(k,String(v));},removeItem(k){data.delete(k);}};}
function load(file,root){runInNewContext(read(file),{window:root,console});return root;}

test('uniform designer stores complete color presets and the uploaded presets',()=>{
 const root=load('expansion-uniform-designer.js',{localStorage:storage()});const api=root.RBUUniformDesigner;
 assert.deepEqual(Array.from(api.presets()),['creamsicle','blackout']);
 assert.equal(JSON.stringify(api.colors()),JSON.stringify({helmet:'#1e3a8a',facemask:'#94a3b8',jersey:'#1e3a8a',numbers:'#ffffff',stripe:'#eab308',pants:'#e2e8f0',socks:'#1e3a8a'}));
 const normalized=api.validate({id:'u1',name:'Away',teamName:'Test',presetName:'Origin Preset',type:'away',helmet:'#ABC',jersey:'red',facemask:'#123456'});
 assert.equal(normalized.helmet,'#1e3a8a');assert.equal(normalized.jersey,'#1e3a8a');assert.equal(normalized.facemask,'#123456');assert.equal(normalized.presetName,'Origin Preset');
 const added=api.add({id:'u1',name:'Away',teamName:'Test',presetName:'Bucco Bruce Creamsicle',type:'away',helmet:'#aabbcc',facemask:'#abcdef',jersey:'#112233',numbers:'#ffffff',stripe:'#ffcc00',pants:'#445566',socks:'#778899'});
 assert.equal(added.ok,true);assert.equal(api.list().length,1);assert.equal(api.list('away').length,1);assert.equal(api.list('home').length,0);assert.equal(api.list()[0].presetName,'Bucco Bruce Creamsicle');
 assert.equal(api.add({id:'u1',name:'Duplicate'}).ok,false);assert.equal(api.remove('u1').ok,true);assert.equal(api.list().length,0);
 const src=read('expansion-uniform-designer.js');
 for(const marker of ["LOAD '76 CREAMSICLE",'LOAD MIDNIGHT BLACKOUT','rbud-preview','SAVE DESIGN','RBUBoot,monospace','Live preview.',"createElement('dialog')",'showModal',"addEventListener('cancel'"])assert.ok(src.includes(marker),marker);
});

test('College GameDay validates saved segments and reads the stadium preview matchup',()=>{
 const root=load('expansion-college-gameday.js',{localStorage:storage()});const api=root.RBUCollegeGameDay;
 assert.equal(api.setMatchup({home:'Buckeyes',away:'Tigers',stadium:'The Shoe',weather:'Clear'}),true);
 assert.equal(api.currentMatchup().home,'Buckeyes');assert.equal(api.currentMatchup().stadium,'The Shoe');
 assert.equal(api.setMatchup({home:'',away:'Tigers'}),false);
 root.RBEStadiumPreview={readState:()=>({home:'Live Home',away:'Live Away',stadium:'Live Stadium',weather:'Rain',broadcast:'ESPN College'})};
 const live=api.currentMatchup();assert.equal(live.home,'Live Home');assert.equal(live.broadcast,'ESPN College');
 const saved=api.add({id:'g1',type:'host-campus',title:'Campus Show',body:'Live from the quad.'});
 assert.equal(saved.ok,true);assert.equal(api.list().length,1);assert.equal(api.list('rivalry').length,0);
 assert.equal(api.add({id:'g2',type:'unknown',title:'Bad',body:'Bad'}).ok,false);
 const src=read('expansion-college-gameday.js');
 for(const marker of ['RBEStadiumPreview?.readState?.()','headgear','Your headgear pick:','Choose a team for your headgear prediction.','RBUBoot,monospace','ADD SEGMENT','gmlschedule','Segment added:','DELETE',"createElement('dialog')",'showModal',"addEventListener('cancel'"])assert.ok(src.includes(marker),marker);
});

test('College GameDay falls back to the next scheduled native game in Coach Mode',()=>{
 const master={gmlmyteam_id:10,gmlweek:3,gmlteamlist:[{uid:10,name:'Tigers'},{uid:20,name:'Buckeyes'},{uid:30,name:'Rangers'}],gmlschedule:[
  {week:1,away_team:10,home_team:30,away_score:21,home_score:10},
  {week:4,away_team:10,home_team:20,away_score:-1,home_score:-1},
  {week:2,away_team:20,home_team:30,away_score:-1,home_score:-1},
  {week:3,away_team:30,home_team:10,away_score:-1,home_score:-1}
 ]};
 const root={localStorage:storage(),global:{},RBC27:{master:()=>master},ds_map_exists:(m,k)=>!!m&&Object.hasOwn(m,k),ds_map_find_value:(m,k)=>m[k],ds_exists:(a,t)=>Array.isArray(a)&&t===2,ds_list_size:a=>Array.isArray(a)?a.length:0,ds_list_find_value:(a,i)=>Array.isArray(a)?a[i]:undefined};
 load('expansion-college-gameday.js',root);const api=root.RBUCollegeGameDay;
 const first=api.currentMatchup();assert.ok(first);assert.equal(first.away,'Rangers');assert.equal(first.home,'Tigers');assert.equal(first.stakes,'Week 3 regular season');assert.equal(first.source,'schedule');
 master.gmlschedule=master.gmlschedule.filter(g=>g.week!==3);
 const next=api.currentMatchup();assert.equal(next.away,'Tigers');assert.equal(next.home,'Buckeyes');assert.equal(next.stakes,'Week 4 regular season');
 master.gmlmyteam_id=-1;assert.equal(api.currentMatchup(),null);
});

test('trophy room exposes the uploaded save backup and restore controls',()=>{
 const trophy=read('trophy-room.js'),save=read('save-management.js');
 for(const marker of ['SAVE BACKUP & TRANSFER','GENERATE EXPORT CODE','RESTORE SAVE FROM CODE','RBUSaveManagement','area.value=r.text','importAll','Other data on this browser origin is not included or changed.','empty-backup'])assert.ok(trophy.includes(marker),marker);
 assert.ok(save.includes('exportAll'));assert.ok(save.includes('importAll'));assert.ok(save.includes('rbe-save-backup-v1'));assert.ok(save.includes('gameKey'));
});

test('Pages build ships the integrated tools and moved logo source',()=>{
 const pages=readFileSync(new URL('../.github/workflows/pages.yml',import.meta.url),'utf8');
 assert.ok(pages.includes("EXPANSION_RELEASE: '0.21.0'"));
 assert.ok(pages.includes('node --check expansion/logos.js'));
 assert.ok(pages.includes('cp expansion/logos.js site/retro-bowl-ultimate/game/js/expansion-logos.js'));
 assert.ok(!pages.includes('cp logos.js site/'));
 assert.ok(pages.includes('node --test expansion/save-management.test.mjs'));
 assert.ok(pages.includes('cp expansion/save-management.js site/retro-bowl-ultimate/game/js/expansion-save-management.js'));
 assert.ok(pages.includes('node --test expansion/uploads-integration.test.mjs'));
 assert.ok(pages.includes('<script src="js/expansion-save-management.js"></script><script src="js/expansion-trophy-room.js"></script>'));
 const regression=readFileSync(new URL('../.github/workflows/expansion-tests.yml',import.meta.url),'utf8');
 assert.ok(regression.includes('node --test expansion/uploads-integration.test.mjs'));
});


test('Coach GameDay ignores stale exhibition data, reads master fields and skips a bye',()=>{
 const master={gmlmyteam_id:2,gmlweek:4,gmlteamlist:[{uid:1,name:'Visitors'},{uid:2,name:'Hosts'}],gmlschedule:[
  {week:3,away_team:2,home_team:1},{week:5,away_team:1,home_team:2}]};
 const root={RBECoachDashboard:{coachSide:()=> 'college'},RBEStadiumPreview:{readState:()=>({home:'Old',away:'Preview'})},
  RBC27:{master:()=>master},ds_exists:Array.isArray,ds_list_size:a=>a.length,ds_list_find_value:(l,i)=>l[i],
  ds_map_exists:(m,k)=>m!==master&&Object.hasOwn(m,k),ds_map_find_value:(m,k)=>m[k]};
 load('expansion-college-gameday.js',root);
 const m=root.RBUCollegeGameDay.currentMatchup();
 assert.equal(m.home,'Hosts');assert.equal(m.stakes,'Week 5 regular season');
});

test('Coach kits follow the active school and map to the native player palette',()=>{
 const master={gmlmyteam_id:21,gmlteamlist:[{uid:23,name:'Other'},{uid:21,name:'Tennessee Tech'}]};
 const root=load('expansion-uniform-designer.js',{localStorage:storage(),RBECoachDashboard:{coachSide:()=>'college'},RBC27:{master:()=>master},ds_list_size:l=>l.length,ds_list_find_value:(l,i)=>l[i],ds_map_find_value:(m,k)=>m[k]});
 const api=root.RBUUniformDesigner;
 assert.equal(api.coachTeam(),'Tennessee Tech');
 api.add({name:'Night',id:'night',teamName:api.coachTeam(),jersey:'#220066',helmet:'#ffee11'});
 assert.equal(api.kits('Other').length,0);
 const obj={};api.applyKit(obj,api.kits('TENNESSEE TECH')[0]);
 assert.equal(obj.gmlhex_shirt,'$220066');assert.equal(obj.gmlhex_helmet,'$FFEE11');
 master.gmlmyteam_id=23;assert.equal(api.coachTeam(),'Other');
 root.RBC27.online=()=>true;assert.equal(api.kits('Tennessee Tech').length,0);
});

test('Team races are projections and only confirmed honors enter the archive',()=>{
 const p={fname:'Alex',lname:'Gray',age:18,position:1,season_games:3,season_yards:600.134,season_touchdowns:6};
 const m={gmlco_mode:true,gmlyear:2,gmlmyteam:{name:'Tech'},gmlroster:[p,{position:2,lname:'Lee',season_games:1,season_yards:40}],gmlhistory:[{name:'Tech',year:1,subdivision:'FCS',subdivision_champ:'win',won_bowl:-1,conf_champ_win:22},{name:'Tech',year:2,subdivision_champ:'loss'}]};
 const root=load('trophy-room.js',{localStorage:storage(),ds_list_size:l=>l.length,ds_list_find_value:(l,i)=>l[i],ds_map_exists:(o,k)=>k in o,ds_map_find_value:(o,k)=>o[k],gml_Script_s_rookie_age_internal:()=>18});
 const api=root.RBUTrophyRoom,races=api.ballot(m,'college');
 assert.equal(races.length,12);assert.equal(races[4].ranked[0].stats[0],'600 PASS YD');assert.equal(races[1].ranked[0].name,'Alex Gray');assert.equal(races[5].ranked[0].name,'Lee');
 assert.equal(api.list().length,0);
 for(let i=0;i<2;i++){api.capture(m);api.honor(m,p,'cv_QuarterbackPOTY');}
 assert.equal(api.list().length,3);assert.equal(api.list()[2].name,'QUARTERBACK PLAYER OF THE YEAR');
});
