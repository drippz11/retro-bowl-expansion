import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=f=>readFileSync(new URL('./'+f,import.meta.url),'utf8');
function setup(){
 let current='rm_home', side='college', online=false, signed=false, modal=false, calls=[];
 const nodes=new Map();
 const make=tag=>({tag,children:[],attrs:{},style:{},hidden:false,events:{},getClientRects(){return this.hidden?[]:[{}];},getAttribute(k){return this.attrs[k];},setAttribute(k,v){this.attrs[k]=String(v);},appendChild(e){this.children.push(e);if(e.id)nodes.set(e.id,e);return e;},replaceChildren(){this.children=[];},addEventListener(k,f){this.events[k]=f;}});
 const body=make('body'),head=make('head'),canvas=make('canvas');canvas.getBoundingClientRect=()=>({left:50,top:70,width:900,height:500});
 const document={body,head,createElement:make,getElementById:id=>nodes.get(id),querySelector:q=>q==='dialog[open]'?(modal?{}:null):q.includes('canvas')?canvas:null,querySelectorAll:()=>[]};
 const master={gmlco_mode:true,gmlqb_mode:0};
 const service=id=>({canOpen:()=>true,open:()=>{calls.push(id);return true;}});
 const root={document,global:{},getComputedStyle:()=>({display:'block',visibility:'visible',opacity:'1'}),room_get_name:()=>current,g_pBuiltIn:{get_current_room:()=>0},
  RBC27:{master:()=>master,online:()=>online},RBC27CoachMode:{saved:()=>side?{side}:null},RBC27Career:{signedPlayer:()=>signed},RBUDynastyRules:service('rules'),RBURecruitingCentral:service('recruiting'),RBUNFLFranchise:service('franchise'),RBUCoachingStaff:service('staff'),RBC27DynastyIntel:service('dynasty'),RBEWorldView:service('world'),RBC27LineupLab:service('lineup'),RBC27StadiumBuilder:service('stadium')};
 runInNewContext(read('coach-dashboard.js'),{window:root,console});
 return {root,master,document,nodes,calls,nav:root.RBECoachDashboard,room:v=>current=v,side:v=>side=v,online:v=>online=v,signed:v=>signed=v,modal:v=>modal=v};
}
test('Coach Mode dashboard routes only relevant tools to college and NFL homes',()=>{
 const x=setup(),{nav}=x;
 assert.equal(nav.activeSide(),'college');assert.deepEqual(Array.from(nav.tools('college'),v=>v.id),['rules','lineup','recruiting','staff','stadium','world']);
 x.side('nfl');assert.equal(nav.activeSide(),null);
 x.room('rm_franchise_hub');assert.equal(nav.activeSide(),'nfl');assert.deepEqual(Array.from(nav.tools('nfl'),v=>v.id),['rules','lineup','franchise','stadium','dynasty','world']);
 for(const room of ['rm_franchise_roster','rm_game','rm_options','rm_exhibition','rm_details']){x.room(room);assert.equal(nav.activeSide(),null);}
 x.room('rm_home');x.side('college');x.signed(true);assert.equal(nav.activeSide(),null);x.signed(false);
 x.master.gmlqb_mode=1;assert.equal(nav.activeSide(),null);x.master.gmlqb_mode=0;x.master.rbHS=true;assert.equal(nav.activeSide(),null);x.master.rbHS=false;
 x.root.global.gmlexhibition=true;assert.equal(nav.activeSide(),null);x.root.global.gmlexhibition=false;
 x.online(true);assert.equal(nav.activeSide(),null);x.online(false);
 x.side(null);assert.equal(nav.activeSide(),null);
});
test('dashboard stays hidden during loading, overlays and modal dialogs, then restores without duplicates',()=>{
 const x=setup(),{nav,document,nodes}=x;
 const loading=document.createElement('div');loading.id='rbu-boot';document.body.appendChild(loading);
 nav.update();assert.equal(nodes.has('rbe-coach-dashboard'),false);
 loading.hidden=true;nav.update();const strip=nodes.get('rbe-coach-dashboard');assert.ok(strip&&!strip.hidden);
 assert.equal(strip.style.top,'461px');assert.equal(strip.style.left,'500px');assert.equal(strip.style.height,'37px');assert.equal(strip.children.length,7);
 const buttons=strip.children.filter(e=>e.tag==='button');assert.deepEqual(buttons.map(e=>e.attrs['aria-label']),['RULES','LINEUP','RECRUITING','STAFF','STADIUM','CAMPUS']);
 buttons[2].events.click();assert.deepEqual(x.calls,['recruiting']);assert.equal(strip.hidden,true);
 x.modal(true);nav.update();assert.equal(strip.hidden,true);x.modal(false);nav.update();assert.equal(strip.hidden,false);
 const home=document.createElement('div');home.id='rbc-home';document.body.appendChild(home);nav.update();assert.equal(strip.hidden,true);home.hidden=true;
 nav.update();assert.equal(strip.hidden,false);assert.equal(document.body.children.filter(e=>e.id===strip.id).length,1);
 x.room('rm_options');nav.update();assert.equal(strip.hidden,true);buttons[2].events.click();assert.deepEqual(x.calls,['recruiting']);
});
test('Game Day keeps broadcast and career-only settings; deployment loads launcher',()=>{
 const patch=read('patch-broadcast-settings.mjs');
 assert.match(patch,/slot: "BroadcastPackage"/);assert.match(patch,/slot: "CareerSettings".*return playerCareer\(\)/);
 for(const id of ['WorldView','NflFranchise','RecruitingCentral','DynastyRules'])assert.ok(!patch.includes('slot: "'+id+'"'));
 const workflow=readFileSync(new URL('../.github/workflows/pages.yml',import.meta.url),'utf8');
 assert.match(workflow,/cp expansion\/coach-dashboard.js/);assert.match(workflow,/js\/expansion-coach-dashboard.js"><\/script>/);
});


test('GameDay routes college only and the roster editor opens in both leagues',()=>{
 const {root,nav,calls}=setup();
 root.RBUCollegeGameDay={show:()=>calls.push('show')};
 root.RBUAbilityEditor={show:()=>calls.push('abilities')};
 nav.tools('college').find(t=>t.id==='gameday').open();
 nav.tools('nfl').find(t=>t.id==='xfactors').open();
 assert.equal(nav.tools('nfl').some(t=>t.id==='gameday'),false);
 assert.deepEqual(calls,['show','abilities']);
});

test('Studio and ticker read the recorded college and NFL weekly scores',()=>{
 const {nav,root,master}=setup();
 Object.assign(root,{ds_list_size:l=>l.length,ds_list_find_value:(l,i)=>l[i],ds_map_exists:(m,k)=>k in m,ds_map_find_value:(m,k)=>m[k]});
 master.gmlteamlist=[{uid:22,name:'East'},{uid:33,name:'West'}];
 master.gmlweek=4;
 master.gmlschedule=[{week:4,away_team:22,home_team:33,away_score:54,home_score:17},{week:5,away_team:22,home_team:33}];
 assert.equal(nav.weeklyGames('college').length,1);
 assert.equal(nav.result(nav.weeklyGames('college')[0]),'East 54  •  West 17   FINAL');
 const fixture={away:0,home:1,a:null,h:null};
 root.RBC27ProLeague={state:()=>({week:1,weeks:[[fixture]]}),team:id=>['East','West'][id]};
 assert.equal(nav.weeklyGames('nfl')[0].final,false);
 Object.assign(fixture,{a:54,h:17});
 assert.equal(nav.result(nav.weeklyGames('nfl')[0]),nav.result(nav.weeklyGames('college')[0]));
});

test('Coach shortcuts stay within the 22-unit gap above the native controls',()=>{
 const {root,nav,nodes,document}=setup();
 root.display_get_gui_height=()=>270;
 root.YYASSET_REF=i=>i;
 root.GetWithArray=id=>id===20?[{y:222},{y:222},{y:245},{y:80}]:[];
 for(const scale of [1.4,2,4]){
  document.querySelector('canvas').getBoundingClientRect=()=>({left:0,top:10,width:480*scale,height:270*scale});
  nav.update();
  const style=nodes.get('rbe-coach-dashboard').style;
  assert.ok(parseFloat(style.top)>=10+200*scale);
  assert.ok(parseFloat(style.top)+parseFloat(style.height)<10+222*scale);
 }
});
test('live CFL and UFL ticker select their own week over shared NFL controller and reset on exit',()=>{
 const x=setup(),{root,nav,nodes}=x;
 x.room('rm_game');
 root.RBC27.controller=()=>({gmlteam_score:[7,14],gmlquarter:2});
 root.RBC27FranchiseMatch={coachMode:()=>true};
 const state=()=>({week:1,user:0,weeks:[[{away:1,home:0}]]});
 root.RBC27ProLeague={state,team:i=>['Giants','Cowboys'][i]};
 let active=null;
 for(const [key,names] of [['CFL',['BC','Toronto']],['UFL',['Houston','Orlando']]]){
  root['RBC27'+key]={state,activeMatch:()=>active===key,club:i=>({uid:i,name:names[i]})};
 }
 const read=()=>{nav.update();return nodes.get('rbe-weekly-ticker').textContent;};
 assert.match(read(),/Cowboys.*Giants/);
 active='CFL';assert.match(read(),/CFL WEEK 1.*Toronto 7.*BC 14/);
 active='UFL';assert.match(read(),/UFL WEEK 1.*Orlando 7.*Houston 14/);
 active=null;assert.match(read(),/Cowboys.*Giants/);
});
