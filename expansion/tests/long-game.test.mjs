import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {menuDOM} from '../menu-dom-fixture.mjs';

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const run=(file,root)=>vm.runInNewContext(read(file),{window:root,console});
function makeStorage(map=new Map()){return {map,getItem:k=>map.has(k)?map.get(k):null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};}

function setupEra(options={}){
 const map=options.storage||new Map(),dom=options.dom||null,root={...(dom||{}),localStorage:makeStorage(map),console};
 let archived=null,coachClicks=0,rulesSaved=null,rulesActive=true;
 root.RBUDynastyRules={active:()=>rulesActive,state:()=>({version:1,mode:'native',collegePolicy:'era',custom:{regularOT:10,postseasonOT:15,regularPossession:'both',postseasonPossession:'both'}}),set(next){rulesSaved=next;return true;},year:side=>side==='college'?2014:2014,timeline:y=>({nfl:{games:y<2021?16:17,playoffs:y<2020?12:14,regularOT:y<2017?15:10,postseasonOT:15,regularPossession:y<2012?'sudden':'modified',postseasonPossession:y<2010?'sudden':'modified'}})};
 root.RBUNFLEraData={coverage:y=>y===2002?{regular:256,postseason:11,draft:262,nativeSchedule:false}:y===2026?{regular:272,postseason:13,draft:257,nativeSchedule:true}:null,open:opts=>{archived={kind:'nfl',...opts};return true;}};
 root.RBUCFBCentury={years:()=>[2004,2010,2014,2021],open:opts=>{archived={kind:'college',...opts};return true;}};
 run('coach-eras.js',root);run('era-mode.js',root);
 return {root,map,api:root.RBUFootballEras,coachClicks,archived:()=>archived,rulesSaved:()=>rulesSaved,setActive:v=>{rulesActive=v;}};
}

test('Football Eras exposes six connected eras with real rule profiles and archive links',()=>{
 const {api,root}=setupEra();
 assert.equal(api.eras().length,6);
 assert.deepEqual(Array.from(api.eras().map(e=>e.year)),[2002,2004,2010,2014,2021,2026]);
 assert.deepEqual(Array.from(api.eras().map(e=>e.id)),['2002-brady','2004-dynasty','2010-spread','2014-playoff','2021-nil','2026-modern']);
 assert.equal(api.profile('not-real'),null);
 const p2004=api.profile('2004-dynasty');
 assert.equal(p2004.college.postseason,'BCS');assert.equal(p2004.college.nilEra,false);assert.equal(p2004.college.mandatoryTwoPointFrom,3);assert.equal(p2004.readiness.ready,false);assert.equal(p2004.archive.available,true);
 const p2014=api.profile('2014-playoff');assert.equal(p2014.college.postseason,'4-team CFP');assert.ok(p2014.readiness.missing.includes('conferenceAlignment'));
 const p2021=api.profile('2021-nil');assert.equal(p2021.college.nilEra,true);assert.equal(p2021.college.postseason,'4-team CFP');assert.equal(p2021.college.mandatoryTwoPointFrom,2);
 const p2026=api.profile('2026-modern');assert.equal(p2026.college.postseason,'12-team CFP');assert.equal(p2026.college.nilEra,true);assert.equal(p2026.readiness.ready,true);assert.equal(p2026.readiness.native,true);assert.equal(p2026.archive.available,true);assert.equal(p2026.archive.kind,'nfl');assert.equal(p2026.archive.year,undefined);
 const p2002=api.profile('2002-brady');assert.equal(p2002.nfl.games,16);assert.equal(p2002.nfl.playoffs,12);assert.equal(p2002.archive.available,true);assert.equal(p2002.readiness.ready,false);
 const opened=[];root.RBUNFLEraData.open=o=>{opened.push({kind:'nfl',...o});return true;};root.RBUCFBCentury.open=o=>{opened.push({kind:'college',...o});return true;};
 assert.equal(api.launchArchive('2002-brady').ok,true);assert.equal(opened[0].year,2002);assert.equal(opened[0].kind,'nfl');
 assert.equal(api.launchArchive('2004-dynasty').ok,true);assert.equal(opened[1].year,2004);assert.equal(opened[1].kind,'college');
 assert.equal(api.launchArchive('2026-modern').ok,true);assert.equal(opened[2].year,2026);assert.equal(opened[2].kind,'nfl');
 assert.equal(api.select('2010-spread').ok,true);assert.equal(api.selectedId(),'2010-spread');assert.equal(api.selected().title,'The Spread Revolution');
});

test('Football Eras applies real dynasty rules only in an active dynasty and persists selection',()=>{
 const map=new Map(),{api,rulesSaved,setActive}=setupEra({storage:map});
 assert.equal(api.applyRules('2014-playoff').ok,true);
 const saved=rulesSaved();assert.equal(saved.mode,'yearly');assert.equal(saved.collegePolicy,'era');assert.equal(saved.custom.regularOT,10);
 assert.equal(api.select('2021-nil').ok,true);assert.equal(api.select('bad-era').ok,false);
 setActive(false);assert.equal(api.applyRules('2014-playoff').error,'no-active-dynasty');
 const second=setupEra({storage:map});assert.equal(second.api.selectedId(),'2021-nil');
});

test('Football Eras overlay and Coach Mode handoff render safely',()=>{
 const dom=menuDOM(),{api,root}=setupEra({dom});
 let clicked=0;const row={click(){clicked++;}};
 root.document.body.appendChild({find:()=>null,children:[],id:'rbm',querySelector:s=>s==='[data-row="1"]'?row:null});
 const r=api.launchCoach('2026-modern');assert.equal(r.ok,true);assert.equal(clicked,1);assert.match(r.instruction,/2026/);
 assert.equal(api.show(),true);const overlay=root.document.body.find(e=>e.id==='rbe-football-eras');assert.ok(overlay);
 const text=[];const walk=e=>{if(typeof e.textContent==='string')text.push(e.textContent);for(const c of e.children||[])walk(c);};walk(overlay);
 const joined=text.join(' ');for(const t of ['FOOTBALL ERAS','The Brady Era','The Dynasty Era','The Spread Revolution','The Playoff Era','The NIL Era','The Modern Era'])assert.ok(joined.includes(t),t);
 api.close();assert.equal(root.document.body.find(e=>e.id==='rbe-football-eras'),null);
});

test('Playbook Designer custom schemes change real CPU probabilities, validate, save and round-trip',()=>{
 const map=new Map();
 function load(){const root={localStorage:makeStorage(map),console};root.window=root;run('playbook-system.js',root);return root.RBUPlaybooks;}
 const api=load();
 assert.equal(api.setOffense('balanced'),true);assert.equal(api.setDefense('4-3'),true);
 const c={gmlpossession:0,gmlquarter:1,gmlteam_score:[0,0]};
 const baseline=api.situation(c,1,10).passChance;
 const custom={name:'Galaxy Air Raid',offense:{run:-.2,pass:.2,deep:.25,short:.1,playAction:.15,option:.05},defense:{pressure:.2}};
 const set=api.setCustom(custom);assert.equal(set.ok,true);assert.equal(set.custom.offense.formation,undefined);assert.equal(set.custom.defense.coverage,undefined);assert.equal(set.custom.defense.front,undefined);
 const call=api.situation(c,1,10);assert.ok(call.passChance>baseline);assert.equal(call.scheme,'custom');assert.equal(call.formation,'shotgun');assert.equal(call.pressure,.2);assert.equal(call.defenseScheme,'custom');
 const lowPA={...custom,offense:{...custom.offense,run:-.05,pass:.05,deep:.05,short:.05,playAction:.05}};api.setCustom(lowPA);
 const first=api.situation(c,1,10);api.setCustom({...lowPA,offense:{...lowPA.offense,playAction:.35}});const second=api.situation(c,1,10);assert.ok(second.passChance>first.passChance,'play-action tendency must change early-down pass chance');
 assert.equal(api.recommendFormation(4,1,'custom',{}),'goal-line');assert.equal(api.recommendFormation(2,5,'custom',{}),'shotgun');
 assert.equal(api.setCustom({}).ok,false);assert.equal(api.validateCustom({offense:{},defense:{}}).defense.pressure,0);assert.equal(api.validateCustom({offense:{},defense:{}}).defense.front,undefined);
 const clamped=api.validateCustom({offense:{run:99,pass:-99,formation:'bad'},defense:{pressure:99,coverage:'bad',front:'bad'}});assert.equal(clamped.offense.run,.35);assert.equal(clamped.offense.pass,-.35);assert.equal(clamped.offense.formation,undefined);assert.equal(clamped.defense.pressure,.4);assert.equal(clamped.defense.coverage,undefined);
 const exported=api.exportPlaybook();assert.equal(exported.v,1);assert.equal(exported.offense,'custom');assert.equal(api.resetCustom().ok,true);assert.equal(api.get().offense,'balanced');
 const imported=api.importPlaybook(exported);assert.equal(imported.ok,true);assert.equal(api.get().offense,'custom');assert.equal(api.get().custom.name,'Galaxy Air Raid');
 assert.equal(api.importPlaybook({v:1,offense:'custom',defense:'custom'}).ok,false);
 assert.equal(api.importPlaybook('{bad').ok,false);assert.equal(api.importPlaybook({v:2,offense:'balanced',defense:'4-3'}).ok,false);
 const reloaded=load();assert.equal(reloaded.get().offense,'custom');assert.equal(reloaded.get().custom.offense.deep,.05);assert.equal(reloaded.get().custom.offense.playAction,.35);assert.equal(reloaded.get().custom.offense.formation,undefined);
 const preset=reloaded.importPlaybook({v:1,offense:'air-raid',defense:'tampa-2'});assert.equal(preset.ok,true);assert.equal(reloaded.get().custom,undefined);assert.equal(reloaded.get().offense,'air-raid');assert.equal(reloaded.situation(c,1,10).coverage,'cover2');
});

test('Playbook Designer overlay opens with live controls',()=>{
 const dom=menuDOM(),root={...dom,localStorage:makeStorage(),console};root.window=root;run('playbook-system.js',root);
 assert.equal(root.RBUPlaybooks.show(),true);const overlay=root.document.body.find(e=>e.id==='rbe-playbook-designer');assert.ok(overlay);
 const text=[];const walk=e=>{if(typeof e.textContent==='string')text.push(e.textContent);for(const c of e.children||[])walk(c);};walk(overlay);
 assert.ok(text.join(' ').includes('PLAYBOOK DESIGNER'));assert.equal(root.RBUPlaybooks.designerOpen(),true);root.RBUPlaybooks.close();assert.equal(root.document.body.find(e=>e.id==='rbe-playbook-designer'),null);
});

function setupHub(options={}){
 const map=options.storage||new Map(),dom=options.dom||null,root={...(dom||{}),localStorage:makeStorage(map),console};root.window=root;
 run('expansion-uniform-designer.js',root);run('playbook-system.js',root);run('historical-moments.js',root);run('ability-registry.js',root);
 const fakeAbilities={pack:{v:1,abilities:[]},imported:null,exportPack(){return this.pack;},importPack(text){this.imported=JSON.parse(text);return {ok:true};}};
 root.RBUPlayerAbilities=fakeAbilities;
 run('expansion-community-creations.js',root);
 return {root,map,api:root.RBUCommunityCreations,uniforms:root.RBUUniformDesigner,playbooks:root.RBUPlaybooks,moments:root.RBUHistoricalMoments,reg:root.RBUAbilityRegistry,abilities:fakeAbilities};
}
function seedHub(s){
 s.uniforms.add({id:'u-src',name:'Galaxy Gold',type:'home',teamName:'Test U',helmet:'#102040',facemask:'#cccccc',jersey:'#102040',numbers:'#ffffff',stripe:'#f1cb78',pants:'#ffffff',socks:'#102040'});
 s.playbooks.setCustom({name:'Hub Scheme',offense:{run:-.1,pass:.15,deep:.1,short:.05,playAction:.1,option:.05,formation:'spread'},defense:{pressure:.1,coverage:'cover2',front:'4-2-5'}});
 const scenario={version:1,type:'custom',sport:'college',year:2025,title:'Hub Drive',teams:{away:{kind:'college',uid:1,name:'Away U'},home:{kind:'college',uid:2,name:'Home U'}},score:{away:7,home:7},quarter:4,clockSeconds:45,fieldPosition:40,down:2,distance:6,timeouts:{away:1,home:1},rules:'neutral',objectives:['win-game'],sources:[]};
 assert.equal(s.moments.saveCustomScenario(scenario).ok,true);
 s.abilities.pack={v:1,abilities:[{id:'hub-a1',name:'Route Technician',ability:'route-running',tier:'gold',rating:90,playerId:'p1'}]};
}
test('Community Hub encodes, verifies and imports real uniforms, playbooks, scenarios and ability packs',()=>{
 const s=setupHub();seedHub(s);
 for(const [type,id,name] of [['uniform','hub-uniform-code','Galaxy Gold'],['playbook','hub-playbook-code','Hub Scheme'],['scenario','hub-scenario-code','Hub Drive'],['ability-pack','hub-ability-code','Hub Ability Pack']]){
  const src=s.api.sourceOptions(type);assert.ok(src.length>=1,type);
  const r=s.api.encode({id,type,name,author:'Coach Tester',description:'Share test',data:src[0].data});assert.equal(r.ok,true,type+' encode');assert.ok(r.code.startsWith('RBEC1.'));
  const d=s.api.decode(r.code);assert.equal(d.ok,true,type+' decode');assert.equal(d.record.type,type);assert.equal(d.record.name,name);assert.equal(d.record.author,'Coach Tester');
  const tampered=r.code.slice(0,-1)+(r.code.endsWith('0')?'1':'0');assert.equal(s.api.decode(tampered).ok,false,type+' checksum');
 }
 assert.equal(s.api.decode('BAD.code.123').ok,false);assert.equal(s.api.decode('RBEC1.!!!!.00000000').ok,false);assert.equal(s.api.decode('RBEC1.'+'A'.repeat(90001)+'.00000000').error,'invalid-code');
 // Unknown ability, bad tier, duplicate ids and unsafe keys are rejected before storage or apply.
 const goodPack={v:1,abilities:[{id:'a1',name:'Route Technician',ability:'route-running',tier:'gold',rating:88}]};
 const bad=(data,type='ability-pack')=>s.api.encode({type,name:'Bad',data});
 assert.equal(bad({v:1,abilities:[{...goodPack.abilities[0],ability:'fake-ability'}]}).ok,false);
 assert.equal(bad({v:1,abilities:[{...goodPack.abilities[0],tier:'mythic'}]}).ok,false);
 assert.equal(bad({v:1,abilities:[goodPack.abilities[0],goodPack.abilities[0]]}).ok,false);
 assert.equal(bad(JSON.parse('{"__proto__":{"polluted":true},"v":1,"abilities":[]}')).ok,false);
 assert.equal(bad({v:1,abilities:[{...goodPack.abilities[0],rating:500}]}).ok,false);
 assert.equal(bad({v:1,abilities:[{...goodPack.abilities[0],rating:0}]}).ok,false);
 assert.equal(bad({v:1,abilities:[{...goodPack.abilities[0],name:'N'.repeat(49)}]}).ok,false);
 assert.equal(bad({v:1,abilities:[{...goodPack.abilities[0],id:'I'.repeat(65)}]}).ok,false);
 assert.equal(s.reg.validatePack({v:1,abilities:[{...goodPack.abilities[0],rating:0}]}).ok,false);
 assert.equal(s.reg.validatePack({v:1,abilities:[goodPack.abilities[0]]}).ok,true);
 assert.equal(s.api.encode({type:'team',name:'Old type',data:{}}).ok,false);
 assert.equal(s.api.encode({type:'uniform',name:'Bad uniform',data:[]}).ok,false);
 const partial=s.api.validate({id:'p1',type:'uniform',name:'Partial',data:{id:'partial-uniform',name:'Partial uniform'}});assert.ok(partial&&partial.data.helmet.startsWith('#'));
 assert.equal(({}).polluted,undefined);
 // Apply each real item to the game.
 const uniCode=s.api.encode({id:'hub-uniform-apply',type:'uniform',name:'Galaxy Gold',data:s.api.sourceOptions('uniform')[0].data}).code;
 const uni=s.api.importCode(uniCode,{apply:true});assert.equal(uni.ok,true);assert.equal(uni.applied,true,JSON.stringify(uni.applyResult));assert.ok(s.uniforms.list().some(u=>u.name.includes('Galaxy Gold')));
 const pbCode=s.api.encode({id:'hub-pb-apply',type:'playbook',name:'Hub Scheme',data:s.api.sourceOptions('playbook')[0].data}).code;
 s.playbooks.resetCustom();const pb=s.api.importCode(pbCode,{apply:true});assert.equal(pb.applied,true);assert.equal(s.playbooks.get().offense,'custom');assert.equal(s.playbooks.get().custom.name,'Hub Scheme');
 const beforeScenarios=s.moments.listCustom().length;
 const scCode=s.api.encode({id:'hub-sc-apply',type:'scenario',name:'Hub Drive',data:s.api.sourceOptions('scenario')[0].data}).code;
 const sc=s.api.importCode(scCode,{apply:true});assert.equal(sc.applied,true);assert.equal(s.moments.listCustom().length,beforeScenarios+1);
 const abCode=s.api.encode({id:'hub-ab-apply',type:'ability-pack',name:'Abilities',data:goodPack}).code;
 const ab=s.api.importCode(abCode,{apply:true});assert.equal(ab.applied,true);assert.equal(s.abilities.imported.abilities.length,1);assert.equal(s.abilities.imported.abilities[0].ability,'route-running');
 // Library save, duplicate-id handling, removal and reload persistence.
 const saved=s.api.importCode(abCode);assert.equal(saved.ok,true);assert.equal(saved.saved,true);
 const again=s.api.importCode(abCode);assert.equal(again.ok,true);assert.notEqual(again.record.id,saved.record.id);
 assert.ok(s.api.list('ability-pack').length>=3);
 assert.equal(s.api.remove(saved.record.id).ok,true);assert.equal(s.api.get(saved.record.id),null);
 const reloaded=setupHub({storage:s.map});assert.ok(reloaded.api.list().length>=2,'library must persist across reloads');
 assert.equal(reloaded.api.get(reloaded.api.list()[0].id).name.length>0,true);
});

test('Community Hub overlay creates, copies and imports a share code through the UI',()=>{
 const dom=menuDOM(),s=setupHub({dom});seedHub(s);
 assert.equal(s.api.show(),true);const overlay=s.root.document.body.find(e=>e.id==='rbe-community-hub');assert.ok(overlay);
 const text=[];const walk=e=>{if(typeof e.textContent==='string')text.push(e.textContent);for(const c of e.children||[])walk(c);};walk(overlay);
 assert.ok(text.join(' ').includes('COMMUNITY HUB'));
 const typeSel=overlay.find(e=>e.tagName==='select'&&e.attrs['aria-label']==='Content type');assert.ok(typeSel);
 typeSel.value='playbook';typeSel.events.change[0]({});
 const create=overlay.find(e=>e.tagName==='button'&&e.textContent==='CREATE SHARE CODE');create.click();
 const out=overlay.find(e=>e.attrs['aria-label']==='Share code output');assert.ok(out.value.startsWith('RBEC1.'));
 const code=out.value;const codeIn=overlay.find(e=>e.attrs['aria-label']==='Paste share code');codeIn.value=code;
 const importBtn=overlay.find(e=>e.tagName==='button'&&e.textContent==='IMPORT & APPLY');importBtn.click();
 assert.ok(s.api.list().some(x=>x.type==='playbook'&&x.name==='Hub Scheme'));
 s.api.close();assert.equal(s.root.document.body.find(e=>e.id==='rbe-community-hub'),null);
});

test('Community Hub ability packs match the real ability engine validator and import',()=>{
 const root={localStorage:makeStorage(),console};root.window=root;
 run('ability-registry.js',root);run('expansion-player-abilities.js',root);run('expansion-community-creations.js',root);
 const hub=root.RBUCommunityCreations,engine=root.RBUPlayerAbilities,reg=root.RBUAbilityRegistry;
 const good={id:'a1',name:'Route Technician',ability:'route-running',tier:'gold',rating:88,playerId:'p1'};
 for(const bad of [{...good,rating:0},{...good,rating:100},{...good,name:'N'.repeat(49)},{...good,id:'I'.repeat(65)},{...good,ability:'fake-ability'},{...good,tier:'mythic'}]){
  assert.equal(reg.validatePack({v:1,abilities:[bad]}).ok,false);
  assert.equal(hub.encode({type:'ability-pack',name:'Bad',data:{v:1,abilities:[bad]}}).ok,false);
 }
 const code=hub.encode({id:'real-pack',type:'ability-pack',name:'Real Pack',data:{v:1,abilities:[good]}});assert.equal(code.ok,true);
 const imported=hub.importCode(code.code,{apply:true});assert.equal(imported.ok,true);assert.equal(imported.applied,true,JSON.stringify(imported.applyResult));
 assert.equal(engine.list().length,1);assert.equal(engine.list()[0].id,'a1');assert.equal(engine.list()[0].rating,88);
});

function mockCtx(){
 const calls={text:[],rect:[]};
 return {calls,fillStyle:'',strokeStyle:'',lineWidth:1,font:'',textAlign:'',textBaseline:'',save(){},restore(){},fillRect(...a){calls.rect.push(a);},strokeRect(){},fillText(t,x,y){calls.text.push(String(t));},measureText(t){return {width:String(t).length*10};},createLinearGradient(){return {addColorStop(){}};}};
}
function setupStudio(options={}){
 const dom=options.dom||null,root={...(dom||{}),console};root.window=root;
 if(options.canvas){root.document={createElement(tag){if(tag==='canvas')return options.canvas;return {click(){this.clicked=(this.clicked||0)+1;},remove(){}};},body:{appendChild(){}}};}
 run('game-studio.js',root);return {root,api:root.RBUGameStudio};
}
test('Game Studio builds safe poster models for all five templates and draws pixel graphics',()=>{
 const {api}=setupStudio();const ctx=mockCtx();
 assert.equal(Array.from(api.templates()).join(','),'matchup,score,player,championship,commitment');
 const m=api.model('score',{away:'<b>Away</b>',home:'Home Team',awayScore:9999,homeScore:-4,overtime:'OVERTIME\n',note:'x'.repeat(200)});
 assert.equal(m.awayScore,999);assert.equal(m.homeScore,0);assert.equal(m.winner,'away');assert.equal(m.away,'<b>Away</b>');assert.ok(m.note.length<=90);assert.equal(m.overtime,'OVERTIME');
 assert.equal(api.model('commitment',{stars:99}).stars,5);assert.equal(api.model('unknown',{away:'A',home:'B'}).type,'matchup');
 assert.equal(api.filename('score',{away:'A/B',home:'C D'}),'rbe-score-a-b-c-d.png');
 const samples={matchup:{away:'Away Squad',home:'Home Squad',venue:'Galaxy Stadium'},score:{away:'Away Squad',home:'Home Squad',awayScore:21,homeScore:24,overtime:'OVERTIME'},player:{name:'Malik Star',position:'WR',overall:96,team:'Galaxy',abilities:'Route Technician · Deep Threat'},championship:{champion:'Galaxy Champs',runnerUp:'Rival U',score:'31-24',event:'Championship'},commitment:{player:'Next Star',position:'QB',college:'State U',stars:5}};
 for(const type of api.templates()){const c=mockCtx();const model=api.drawPoster(c,type,samples[type],1200,675);assert.equal(model.type,type);const text=c.calls.text.join(' | ');assert.ok(text.includes('RETRO BOWL EXPANSION'),type);assert.ok(c.calls.rect.length>20,type+' should draw real pixel shapes');if(type==='score'){assert.ok(text.includes('Away Squad')&&text.includes('OVERTIME'));}if(type==='player'){assert.ok(text.includes('Malik Star')&&text.includes('96'));}if(type==='championship'){assert.ok(text.includes('Galaxy Champs'));}if(type==='commitment'){assert.ok(text.includes('Next Star'));}}
 const cLong=mockCtx();api.drawPoster(cLong,'player',{name:'Long Card',team:'A Very Long Team Name For Testing',archetype:'Deep Threat Receiver',abilities:'A'.repeat(120)});const abilityText=cLong.calls.text.find(t=>t.startsWith('AAAA'));assert.ok(abilityText&&abilityText.length<120,'long ability line must fit the card');
 assert.throws(()=>api.drawPoster(null,'score',{}),/canvas/i);
});
test('Game Studio exports PNG data, downloads files and reads the current native match',()=>{
 const ctx=mockCtx(),anchor={clicked:0,click(){this.clicked=(this.clicked||0)+1;},remove(){}};
 const canvas={width:0,height:0,getContext:()=>ctx,toDataURL:()=> 'data:image/png;base64,AAAA'};
 const {api,root}=setupStudio({canvas});
 const url=api.dataUrl('score',{away:'A',home:'B',awayScore:1,homeScore:2});assert.equal(url.ok,true);assert.ok(url.url.startsWith('data:image/png'));assert.equal(url.filename,'rbe-score-a-b.png');
 const dl=api.download('matchup',{away:'A',home:'B'});assert.equal(dl.ok,true);assert.equal(dl.filename,'rbe-matchup-a-b.png');
 root.RBC27={controller:()=>({gmlteam_score:[17,20],gmlquarter:5,gmlteam:[{city:'New York',name:'Giants'},{city:'Dallas',name:'Cowboys'}]})};
 root.ds_map_find_value=(map,key)=>map[key];
 const n=api.nativeMatch();assert.equal(n.ok,true);assert.equal(n.type,'score');assert.equal(n.data.awayScore,17);assert.equal(n.data.homeScore,20);assert.equal(n.data.home,'Dallas Cowboys');assert.equal(n.data.overtime,'OVERTIME');
 root.RBC27.controller=()=>null;assert.equal(api.nativeMatch().ok,false);
});
test('Game Studio overlay opens and tolerates an unavailable preview context',()=>{
 const dom=menuDOM(),{api,root}=setupStudio({dom});
 assert.equal(api.show(),true);const overlay=root.document.body.find(e=>e.id==='rbe-game-studio');assert.ok(overlay);
 const text=[];const walk=e=>{if(typeof e.textContent==='string')text.push(e.textContent);for(const c of e.children||[])walk(c);};walk(overlay);
 assert.ok(text.join(' ').includes('FOOTBALL GAME STUDIO'));assert.ok(text.join(' ').includes('DOWNLOAD PNG'));api.close();assert.equal(root.document.body.find(e=>e.id==='rbe-game-studio'),null);
});

test('Feature Hub and production workflow wire the new longevity and sharing modules',()=>{
 const hub=read('feature-hub.js');
 assert.ok(!hub.includes('GAME STUDIO'));
 const coach=read('coach-dashboard.js');
 for(const token of ["label:'STUDIO UPDATES'",'root.RBUGameStudio','studio(side,false)'])assert.ok(coach.includes(token),token);
 for(const token of ['FOOTBALL ERAS','PLAYBOOK DESIGNER','COMMUNITY HUB','row===\'erasMode\'','row===\'playbookDesigner\'','row===\'communityHub\'','root.RBUFootballEras.show','root.RBUPlaybooks?.show','root.RBUCommunityCreations?.show'])assert.ok(hub.includes(token),token);
 const pages=read('../.github/workflows/pages.yml');
 for(const token of ["EXPANSION_RELEASE: '0.20.0'",'node --test expansion/ryan-playbook.test.mjs','node --test expansion/ryan-native-hook.test.mjs','node --test expansion/playbook-system.test.mjs expansion/playbook-designer-ui.test.mjs','node --test expansion/tests/long-game.test.mjs','node --test expansion/football-intelligence.test.mjs','cp expansion/era-mode.js','cp expansion/game-studio.js','cp expansion/football-intelligence.js','js/expansion-era-mode.js','js/expansion-game-studio.js','js/expansion-community-creations.js','js/expansion-playbook-system.js','js/expansion-football-intelligence.js'])assert.ok(pages.includes(token),token);
 const injection=pages.split('\n').find(l=>l.includes('src="js/expansion-feature-hub.js"'));
 assert.ok(injection&&injection.indexOf('js/expansion-era-mode.js')>=0&&injection.indexOf('js/expansion-era-mode.js')<injection.indexOf('js/expansion-feature-hub.js'));
 assert.ok(injection.indexOf('js/expansion-game-studio.js')>=0&&injection.indexOf('js/expansion-game-studio.js')<injection.indexOf('js/expansion-feature-hub.js'));
});
