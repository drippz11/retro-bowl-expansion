import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, mkdtempSync, mkdirSync, copyFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {runInNewContext} from 'node:vm';
import {patchLeagueArt} from './patch-league-art.mjs';

const source=readFileSync(new URL('./expansion-stadium-creator.js',import.meta.url),'utf8');
const readLocal=f=>readFileSync(new URL('./'+f,import.meta.url),'utf8');

function fakeCanvas(){
 const calls=[];
 const target={};
 const ctx=new Proxy(target,{
  get(t,p){
   if(p==='canvas')return t.canvas||{width:1300,height:237};
   if(p==='measureText')return ()=>({width:12});
   if(p==='getImageData')return ()=>({data:new Uint8ClampedArray([0,0,0,255])});
   return (...args)=>{calls.push([p,...args]);};
  },
  set(t,p,v){t[p]=v;return true;}
 });
 const canvas={width:0,height:0,getContext:()=>ctx,__calls:calls};
 ctx.canvas=canvas;
 return canvas;
}
function setup(side){
 const store=new Map(),fieldRef={field:null},written={};
 const master={gmlco_mode:true,gmlqb_mode:0,gmlmyteam_id:10,gmlcoach_credit:30,gmlmyteam:{name:'Tigers'},gmlteamlist:[{uid:10,name:'Tigers',colshirt:'#aa2233',colhelmet:'#112233'}]};
 const state={user:3,office:{credits:40},teams:Array.from({length:32},()=>[])};
 let nativeSaves=0,roofCalls=0;
 const roofPrevious=()=>{roofCalls++;return {name:'Native Dome',roof:'fixed'};};
 const root={
  navigator:{deviceMemory:2,hardwareConcurrency:4},
  localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k),get length(){return store.size;},key:i=>[...store.keys()][i]},
  document:{hidden:false,addEventListener(){},createElement:tag=>tag==='canvas'?fakeCanvas():{style:{},appendChild(){},setAttribute(){},addEventListener(){}}},
  RBC27:{saveFields:{add:(id,def)=>{fieldRef.field=def;},writeNow:fn=>{const io={string:(k,v)=>{if(v){written.key=k;written.value=v;return v;}return written.value||'';}};fn(io);return true;}},master:()=>master,online:()=>false},
  RBC27CoachMode:{side:()=>side},
  RBC27ProLeague:{state:()=>state,team:id=>['Club 0','Club 1','Club 2','Club 3'][id]||'Club '+id,save:()=>{nativeSaves++;}},
  RBC27Franchise:{club:id=>({name:'Club '+id,mascot:'M'+id,primary:'#123456',secondary:'#ffcc00'})},
  RBC27FranchiseCore:{office:s=>s.office},
  RBECoachDashboard:{coachSide:()=>side},
  RBC27StadiumRoofs:{forMatch:roofPrevious},
  RBC27PerfMode:{on:()=>false},
  RBUPerf:{memory:{lowMemory:()=>true}},
  ds_map_find_value:(m,k)=>m&&m[k],
  ds_list_size:l=>l.length,
  ds_list_find_value:(l,i)=>l[i],
  addEventListener(){},
  setTimeout:fn=>{fn();return 1;},clearTimeout(){},
  CustomEvent:function(type,init){this.type=type;this.detail=init?.detail;},dispatchEvent(){}
 };
 root.window=root;
 runInNewContext(source,{window:root,console,Date,setTimeout:root.setTimeout,clearTimeout:root.clearTimeout});
 return {root,api:root.RBC27StadiumBuilder,master,state,fieldRef,written,store,nativeSaves:()=>nativeSaves,roofCalls:()=>roofCalls};
}
const makeIO=initial=>{let data=initial||'';return {string(k,v){if(v){data=v;return v;}return data;},get data(){return data;}};};

test('stadium prices are tiered and upgrades charge only the new amount',()=>{
 const {api,master}=setup('college');
 assert.equal(api.canOpen(),true);
 assert.equal(api.priceOf({name:'Field',tier:'local',turf:'grass',crowd:'small',roof:'open-air'}),0);
 assert.equal(api.priceOf({name:'Field',tier:'varsity',turf:'grass',crowd:'small',roof:'open-air'}),6);
 assert.equal(api.priceOf({name:'Field',tier:'elite',turf:'artificial-turf',crowd:'sold-out',roof:'dome'}),56);
 assert.equal(api.validate({name:''}),null);
 assert.equal(api.validate({name:'My Field',tier:'bogus',turf:'bogus',crowd:'bogus',roof:'bogus'}).tier,'local');
 const free=api.save({name:'Tiger Field',tier:'local',turf:'grass',crowd:'small',roof:'open-air',endzoneText:'TIGERS'});
 assert.equal(free.ok,true);assert.equal(free.due,0);assert.equal(master.gmlcoach_credit,30);
 const up=api.save({name:'Tiger Field',tier:'varsity',turf:'artificial-turf',crowd:'small',roof:'open-air',endzoneText:'TIGERS'});
 assert.equal(up.ok,true);assert.equal(up.due,10);assert.equal(up.spent,10);assert.equal(master.gmlcoach_credit,20);assert.equal(up.paid,10);
 const down=api.save({name:'Tiger Field',tier:'local',turf:'grass',crowd:'small',roof:'open-air',endzoneText:'TIGERS'});
 assert.equal(down.ok,true);assert.equal(down.due,0);assert.equal(master.gmlcoach_credit,20);assert.equal(down.paid,10);
 const tooMuch=api.save({name:'Tiger Field',tier:'pro',turf:'grass',crowd:'small',roof:'dome'});
 assert.equal(tooMuch.ok,false);assert.equal(tooMuch.error,'not-enough-credits');assert.equal(tooMuch.need,24);assert.equal(tooMuch.have,20);assert.equal(master.gmlcoach_credit,20);
 master.gmlcoach_credit=100;
 const pro=api.save({name:'Tiger Field',tier:'pro',turf:'grass',crowd:'small',roof:'dome'});
 assert.equal(pro.ok,true);assert.equal(pro.due,24);assert.equal(master.gmlcoach_credit,76);assert.equal(pro.paid,34);
 assert.equal(api.nameFor('college'),'TIGER FIELD');assert.equal(api.nameFor('nfl'),'');
 assert.equal(api.currentRecord().roof,'dome');
});

test('NFL Coach Mode uses real office credits and saves per club',()=>{
 const {api,state,nativeSaves}=setup('nfl');
 assert.equal(api.canOpen(),true);
 const res=api.save({name:'City Field',tier:'college',turf:'artificial-turf',crowd:'packed',roof:'open-air'});
 assert.equal(res.ok,true);assert.equal(res.due,14+4+3);assert.equal(state.office.credits,19);assert.ok(nativeSaves()>=1);
 assert.equal(api.nameFor('nfl'),'CITY FIELD');assert.equal(api.context().key,'nfl:3');
 const again=api.save({name:'City Field',tier:'college',turf:'artificial-turf',crowd:'packed',roof:'open-air'});
 assert.equal(again.ok,true);assert.equal(again.due,0);assert.equal(state.office.credits,19);
 state.office.credits=0;
 const poor=api.save({name:'City Field',tier:'elite',turf:'artificial-turf',crowd:'packed',roof:'dome'});
 assert.equal(poor.ok,false);assert.equal(poor.error,'not-enough-credits');assert.equal(state.office.credits,0);
});

test('old saves compact stadium records and lineup labs',()=>{
 const {api}=setup('college');
 const teams={};
 for(let i=0;i<70;i++)teams['college:'+i]={v:1,name:'Field '+i,tier:'varsity',turf:'grass',crowd:'small',roof:'open-air',endzoneText:'X',paid:6,updatedAt:i};
 teams['bad']={name:'Bad'};
 const compact=api.compactStore({v:1,teams,junk:'drop'});
 assert.equal(Object.keys(compact.teams).length,64);assert.equal(compact.teams['bad'],undefined);assert.equal(compact.junk,undefined);assert.ok(compact.teams['college:69']);
 // A real old save load rewrites only the compacted version and removes duplicates.
 const lineup=readLocal('lineup-lab.js');
 assert.match(lineup,/MAX_COLLEGE_LABS=8/);
 assert.match(lineup,/localStorage\?\.removeItem\?\.\(STORE_KEY\)/);
 assert.match(lineup,/compactStore:validStore/);
 const root={localStorage:{getItem:()=>null,setItem(){},removeItem(){}},RBC27:{master:()=>null,online:()=>false,saveFields:{add(){}}},setTimeout:fn=>fn()};
 runInNewContext(lineup,{window:root,console,setTimeout:root.setTimeout,clearTimeout(){}});
 const old={v:1,teams:{}};
 for(let i=0;i<20;i++)old.teams['col:'+i]={v:1,touched:i,formations:{off_11:{QB:[i]}},numbers:{a:i}};
 const small=root.RBC27LineupLab.compactStore(old);
 assert.equal(Object.keys(small.teams).length,8);
 assert.ok(JSON.stringify(small).length<JSON.stringify(old).length*0.55,'old lineups are substantially smaller');
});

test('stadium tile renderer paints turf, end zones, crowd, name and caches one tile on weak devices',()=>{
 const {api,state}=setup('nfl');
 state.office.credits=100;
 const save=api.save({name:'Tiger Dome',tier:'elite',turf:'artificial-turf',crowd:'sold-out',roof:'dome',endzoneText:'TIGERS',endzoneText2:'AWAY',endzoneColor:'red'});
 assert.equal(save.ok,true);
 const venue={home:{uid:900003,name:'Club 3'},away:{uid:900001},neutral:false};
 const base={width:1300,height:237};
 const tile=api.proTile(venue,base);
 assert.ok(tile);assert.equal(tile.width,1300);assert.equal(tile.height,237);
 const calls=tile.__calls||[];
 assert.ok(calls.some(c=>c[0]==='drawImage'&&c[1]===base));
 assert.ok(calls.some(c=>c[0]==='fillText'&&c[1]==='TIGER DOME'));
 assert.ok(calls.some(c=>c[0]==='fillText'&&c[1]==='TIGERS'));
 assert.equal(api.proTile(venue,base),tile,'same config reuses the cached tile');
 assert.equal(api.cacheSize(),1,'weak devices keep at most one tile');
 assert.equal(api.proTile({...venue,neutral:true},base),null);
 assert.equal(api.proTile({...venue,home:{uid:900001}},base),null);
 api.clearCache();assert.equal(api.cacheSize(),0);
 const {api:collegeApi}=setup('college');
 assert.equal(collegeApi.collegeTile(10,{width:2048,height:2048}),null,'no stadium saved yet');
 collegeApi.save({name:'Tiger Field',tier:'college',turf:'grass',crowd:'packed',roof:'open-air',endzoneText:'TIGERS'});
 const collegeTile=collegeApi.collegeTile(10,{width:2048,height:2048});
 assert.ok(collegeTile);
 const crop=(collegeTile.__calls||[]).find(c=>c[0]==='drawImage');
 assert.equal(crop[2],1);assert.equal(crop[3],244);assert.equal(crop[4],1300);assert.equal(crop[5],237);
 assert.equal(collegeApi.collegeTile(11,{width:2048,height:2048}),null);
});

test('dome roofs follow the saved stadium and open-air overrides a native dome',()=>{
 const {api,root,master}=setup('college');
 master.gmlcoach_credit=200;
 assert.equal(api.save({name:'Tiger Dome',tier:'pro',turf:'grass',crowd:'packed',roof:'dome',endzoneText:'TIGERS'}).ok,true);
 const c={gmlteam:[{uid:20},{uid:10}]};
 const custom=root.RBC27StadiumRoofs.forMatch(c);
 assert.ok(custom);assert.equal(custom.roof,'fixed');assert.equal(custom.custom,true);assert.equal(custom.name,'TIGER DOME');
 const away={gmlteam:[{uid:10},{uid:20}]};
 assert.equal(root.RBC27StadiumRoofs.forMatch(away).name,'Native Dome');
 assert.equal(api.save({name:'Tiger Field',tier:'pro',turf:'grass',crowd:'packed',roof:'open-air',endzoneText:'TIGERS'}).ok,true);
 assert.equal(root.RBC27StadiumRoofs.forMatch(c),null);
});

test('stadium builder is loaded, reachable from both Coach Mode and Explore Features, and keeps native picker',()=>{
 const hub=readLocal('feature-hub.js'),dash=readLocal('coach-dashboard.js'),legacy=readLocal('stadium.js'),patch=readLocal('patch-league-art.mjs');
 assert.match(hub,/STADIUM BUILDER/);assert.match(hub,/row==='stadiumBuilder'/);assert.match(hub,/max-aspect-ratio:1\/1/);
 assert.match(dash,/id:'stadium'/);assert.match(dash,/#rbe-coach-top span\{min-width:0;overflow:hidden;text-overflow:ellipsis/);
 assert.match(dash,/grid-template-columns:minmax\(0,1fr\) minmax\(0,1fr\) minmax\(0,3\.6fr\)/);
 assert.match(legacy,/RBC27MyStadium/);assert.ok(!/window\.RBC27Stadium\s*=/.test(legacy));assert.ok(!/setInterval/.test(legacy));
 for(const marker of ['source.forceBase','RBC27StadiumBuilder?.proTile','RBC27StadiumBuilder?.collegeTile','stadiumKey'])
  assert.ok(patch.includes(marker),marker);
 assert.match(source,/RBC27StadiumBuilder=/);assert.match(source,/RBUStadiumCreator=/);
});

test('field patch applies custom tiles on real upstream anchors in a temp tree',()=>{
 const dir=mkdtempSync(join(tmpdir(),'rb-stadium-'));
 mkdirSync(join(dir,'js'));
 copyFileSync(new URL('./logos.js',import.meta.url),join(dir,'js','expansion-logos.js'));
 writeFileSync(join(dir,'js','p2155fe67800f4efef76dfe8cffc3e0fef8fa26653034171126ad3221e03e9eff.js'),
  `function league(){venue:venue(s),primetime:window;function logoUrl(uid){return uid;}}`);
 writeFileSync(join(dir,'js','pa2d6b0df1d17e728942616b09ca168eda9c90770c9ad0380af3a611786163e27.js'),`async function test(){
  const proFieldKey=v=>'pro|';
  async function franchiseTile(venue) { return null; }
  function uploadAtlas(source, weatherLayers) {
    if (!wasGeneric)
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, source.base);
    if (source.tile) { genericTexture = texture; genericGl = gl; }
  }
  async function applyMatch(awayUid, homeUid, context, request) {
    const venue = {};
    try {
      if (venue) {
        const [base,tile,weather] = await Promise.all([
          sharedGenericAtlas(),franchiseTile(venue),loadWeatherTiles()
        ]);
        if (!current()) return;
        uploadAtlas({base,tile,proRows:franchise.hashRows},weather);
      }
      const signature = [awayUid, homeUid, cid || '', isVenueGame, backgroundKey, style,
      ...(exhibitionPostseason ? ['exhibition-postseason'] : []), previewBowl ? 'preview' : 'normal'].join('|');
      if (!isVenueGame) {
        uploadMatchAtlas(displayAtlas(background));
        activeKey = signature;
        console.log(\`[Field] Home field \${homeUid} → \${usedFile}\`);
        return;
      }
    } catch (_) {}
  }
}`);
 patchLeagueArt(dir);
 const patched=readFileSync(join(dir,'js','pa2d6b0df1d17e728942616b09ca168eda9c90770c9ad0380af3a611786163e27.js'),'utf8');
 assert.ok(patched.includes('RBC27StadiumBuilder?.proTile'));
 assert.ok(patched.includes('RBC27StadiumBuilder?.collegeTile'));
 assert.ok(patched.includes('source.forceBase'));
 assert.ok(patched.includes('stadiumKey'));
 assert.ok(patched.includes("stadium:'+stadiumKey"));
 execFileSync(process.execPath,['--check',join(dir,'js','pa2d6b0df1d17e728942616b09ca168eda9c90770c9ad0380af3a611786163e27.js')]);
});
