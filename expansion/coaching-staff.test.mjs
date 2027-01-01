import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {runInNewContext,createContext,runInContext} from 'node:vm';
import {fileURLToPath} from 'node:url';

const SOURCE=readFileSync(new URL('./coaching-staff.js',import.meta.url),'utf8');
const KEY='rb_coaching_staff_v1';
const ROOT=resolve(fileURLToPath(new URL('../',import.meta.url)));
const gameDir=process.env.RBU_GAME_DIR?resolve(ROOT,process.env.RBU_GAME_DIR):'';

function fakeDOM(){
 class E{
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.parent=null;this.style={};this.attrs={};this.events={};this.className='';this.textContent='';this.hidden=false;this.open=false;this.disabled=false;this.value='';}
  appendChild(e){this.children.push(e);e.parent=this;return e;}
  append(...nodes){for(const e of nodes)this.appendChild(e);}
  replaceChildren(...nodes){for(const e of this.children)e.parent=null;this.children=[];this.append(...nodes);}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(e=>e!==this);this.parent=null;}
  setAttribute(k,v){this.attrs[k]=String(v);}
  addEventListener(k,f){(this.events[k]??=[]).push(f);}
  focus(){}
  click(){if(this.disabled)return;for(const f of this.events.click??[])f({});}
  showModal(){this.open=true;}
  close(){this.open=false;for(const f of this.events.close??[])f({});}
  find(pred){for(const e of this.children){if(pred(e))return e;const s=e.find?.(pred);if(s)return s;}return null;}
  findAll(pred,out=[]){for(const e of this.children){if(pred(e))out.push(e);e.findAll?.(pred,out);}return out;}
  querySelector(sel){return this.find(e=>matchesChain(e,sel.trim().split(/\s+/),this));}
 }
 function matchPart(e,part){
  if(part[0]==='#')return e.id===part.slice(1);
  if(part[0]==='.')return String(e.className||'').split(/\s+/).includes(part.slice(1));
  return e.tagName===part.toUpperCase();
 }
 function matchesChain(e,parts,root){
  if(!matchPart(e,parts[parts.length-1]))return false;
  let p=e.parent,i=parts.length-2;
  while(i>=0){while(p&&p!==root&&!matchPart(p,parts[i]))p=p.parent;if(!p||p===root)return false;p=p.parent;i--;}
  return true;
 }
 const body=new E('body'),head=new E('head');
 const document={body,head,createElement:t=>new E(t),getElementById:id=>body.find(e=>e.id===id)||head.find(e=>e.id===id),
  querySelector:sel=>body.querySelector(sel)||head.querySelector(sel)};
 return {document,body,head,Element:E};
}

function boot(opts={}){
 const master={
  gmlco_mode:true,gmlqb_mode:0,gmlyear:1,gmlweek:2,gmlmyteam_id:10,gmlfname:'Alex',gmllname:'Reed',gmlcoach_rating:opts.coachRating??10,
  gmlcoach_credit:opts.credits??3,gmlschedule_seed:7,
  gmlteamlist:[{uid:10,name:'Test State',tla:'TST',state:'OH',rb_nil_prestige:65}],
  gmlstafflist:[
   {fname:'Nate',lname:'Old',position:102,age:44,rating:6,contract:2,trait:3,teamid:10},
   {fname:'Drew',lname:'Stone',position:101,age:48,rating:7,contract:3,trait:5,teamid:10}
  ],
  gmlroster:[
   {fname:'QB1',position:1,age:20,xp:0,xp_level:1,xp_gain:0},
   {fname:'RB1',position:2,age:20,xp:0,xp_level:1,xp_gain:0},
   {fname:'DL1',position:6,age:20,xp:0,xp_level:1,xp_gain:0},
   {fname:'DB1',position:9,age:20,xp:0,xp_level:1,xp_gain:0}
  ]
 };
 const pool={prospects:[
  {id:1,name:'Five Star QB',pos:'QB',st:'OH',stars:5,status:0,scout:0},
  {id:2,name:'Four Star WR',pos:'WR',st:'TX',stars:4,status:0,scout:0},
  {id:3,name:'Three Star LB',pos:'LB',st:'PA',stars:3,status:0,scout:1},
  {id:4,name:'Committed Back',pos:'RB',st:'OH',stars:4,status:2,scout:0},
  {id:5,name:'West Tackle',pos:'OL',st:'CA',stars:4,status:0,scout:0}
 ]};
 const fields={},mods={},listeners={};let wrote='';
 const w={console};w.window=w;
 w.RBC27={
  master:()=>master,online:()=>false,
  saveFields:{add(id,def){fields[id]=def;return true;},writeNow(fn){fn({string(k,v){if(k===KEY)wrote=String(v);}});return true;}},
  modifiers(name){return {add(owner,fn){(mods[name]??=[]).push({owner,fn});}};},
  week:{listen(id,h){listeners[id]=h;}}
 };
 w.RBC27Recruiting=opts.noPool?null:{pool:()=>pool};
 if(opts.dom)Object.assign(w,opts.dom);
 runInNewContext(SOURCE,{window:w,console});
 const A=w.RBUCoachingStaff;
 function capture(){
  let out='';const field=fields.coachingStaff;
  field.save({string(k,v){if(k===KEY)out=String(v);}});return out;
 }
 function load(text){
  const field=fields.coachingStaff;
  field.load({string(k,d){return k===KEY?text:(d??'');}});
 }
 function mutate(fn){
  const raw=JSON.parse(capture());fn(raw);A._resetForTests();load(JSON.stringify(raw));
 }
 function eff(name,value,ctx){
  let v=value;for(const entry of mods[name]||[]){const r=entry.fn(v,ctx);if(r!==undefined)v=r;}return v;
 }
 return {w,A,master,pool,fields,mods,listeners,capture,load,mutate,eff,getWrote:()=>wrote};
}

test('coaching staff adopts native coordinators, creates real supplemental staff and persists through RBC27.saveFields',()=>{
 const e=boot();const {A,master,fields}=e;
 assert.equal(A.status(),'coaching-staff-native');
 const d=A.diagnostics();
 assert.equal(d.installed,true);assert.equal(d.key,KEY);assert.equal(d.version,1);assert.equal(d.hasSaveField,true);assert.equal(d.hasModifiers,true);assert.equal(d.hasWeek,true);
 assert.ok(fields.coachingStaff&&typeof fields.coachingStaff.save==='function'&&typeof fields.coachingStaff.load==='function');
 const v=A.view();
 assert.equal(v.connected,true);assert.equal(v.team.name,'Test State');assert.equal(v.year,1);assert.equal(v.headCoach.name,'Alex Reed');
 assert.equal(v.groups.map(g=>g.id).join(','),'coordinators,recruiting,position,scouts');
 assert.equal(v.groups.find(g=>g.id==='coordinators').members.length,2);
 assert.equal(v.roles.oc.name,'Nate Old');assert.equal(v.roles.dc.name,'Drew Stone');
 assert.equal(v.roles.oc.contractYears,2);assert.equal(v.roles.dc.contractYears,3);
 assert.ok(v.roles.rc&&v.roles.pc_qb&&v.roles.pc_rb&&v.roles.pc_wr_te&&v.roles.pc_ol&&v.roles.pc_dl&&v.roles.pc_lb&&v.roles.pc_db&&v.roles.pc_st);
 assert.ok(v.roles.scout_1&&v.roles.scout_2&&v.roles.scout_3);
 assert.equal(v.payroll,Object.values(v.roles).filter(Boolean).reduce((n,m)=>n+m.salary,0));
 assert.ok(v.budget>v.payroll);assert.equal(v.credits,3);
 // Native coordinator maps carry our extra fields and still have native identity.
 const ocMap=master.gmlstafflist.find(m=>m.position===102);
 const dcMap=master.gmlstafflist.find(m=>m.position===101);
 assert.equal(ocMap.fname,'Nate');assert.equal(ocMap.rbRole,'oc');assert.equal(ocMap.rbStaffId,v.roles.oc.id);
 assert.ok(ocMap.salary>=50000&&typeof ocMap.specialty==='string'&&typeof ocMap.tree==='string');
 assert.equal(dcMap.rbRole,'dc');assert.equal(dcMap.rbStaffId,v.roles.dc.id);
 assert.equal(master.gmlstafflist.length,2);
 // Save field text is real JSON under the native save key.
 const text=e.capture();assert.ok(text.length>500);const raw=JSON.parse(text);assert.equal(raw.v,1);assert.equal(raw.roles.oc.fname,'Nate');
 assert.equal(typeof e.listeners['coaching-staff']?.after,'function');
 assert.ok(e.getWrote().length>500||text.length>500);
 // Inactive mode cannot open or mutate.
 master.gmlco_mode=false;assert.equal(A.canOpen(),false);assert.equal(A.open(),false);assert.equal(A.hire('oc').reason,'NO ACTIVE DYNASTY');assert.equal(A.status(),'coaching-staff-ready');
});

test('staff modifiers change real native recruiting budget, interest, visit limit and match XP math',()=>{
 const e=boot();const {A,master,mods,eff}=e;
 const v=A.view();
 assert.deepEqual(Object.keys(mods).sort(),['development.matchXp','recruiting.seasonBudget','recruiting.userInterestGain','recruiting.visitLimit']);
 const base=1000,budget=eff('recruiting.seasonBudget',base,{master,seasonWeeks:12});
 const rawBudget=A.rcBudgetBonus(A.state(),A.state().roles.rc);
 assert.ok(budget>base);assert.equal(budget,Math.round(base*(1+rawBudget)));
 assert.equal(v.effects.recruitingBudgetPct,Math.round(rawBudget*100));
 const gain=eff('recruiting.userInterestGain',1,{master});
 const rawInterest=A.rcInterestBonus(A.state(),A.state().roles.rc);
 assert.ok(gain>1);assert.equal(gain,1+rawInterest);
 assert.equal(v.effects.interestGainPct,Math.round(rawInterest*100));
 const qb=master.gmlroster[0];
 const boosted=eff('development.matchXp',10,{master,player:qb,played:true});
 assert.ok(boosted>10);assert.ok(boosted<=12);
 // Non-active masters are untouched by every modifier.
 master.gmlco_mode=false;
 assert.equal(eff('recruiting.seasonBudget',base,{master}),base);
 assert.equal(eff('recruiting.userInterestGain',1,{master}),1);
 assert.equal(eff('development.matchXp',10,{master,player:qb,played:true}),10);
 master.gmlco_mode=true;
 const limit=eff('recruiting.visitLimit',5,{master});
 assert.equal(limit,5+v.effects.visitBonus);
});

test('weekly processing writes real native roster XP, develops coaches and scouts the native pool',()=>{
 const e=boot();const {A,master,pool,listeners}=e;
 A.view();
 // Put the OC one XP short of a level-up to verify native staffmap rating follows.
 e.mutate(raw=>{raw.roles.oc.xp=18+raw.roles.oc.rating*6-1;});
 const oc=A.state().roles.oc;
 const beforeRatings={qb:master.gmlroster[0].xp_gain,rb:master.gmlroster[1].xp_gain,dl:master.gmlroster[2].xp_gain,db:master.gmlroster[3].xp_gain};
 const beforeScouts=pool.prospects.map(p=>p.scout);
 const res=A.runWeek(master,{force:true});
 assert.equal(res.ok,true);assert.equal(res.year,1);assert.equal(res.week,2);
 assert.ok(res.devXp>0);assert.equal(res.playerWeeks,4);assert.ok(res.scouted>0);
 assert.ok(master.gmlroster[0].xp_gain>beforeRatings.qb);
 assert.ok(master.gmlroster[1].xp_gain>beforeRatings.rb);
 assert.ok(master.gmlroster[2].xp_gain>beforeRatings.dl);
 assert.ok(master.gmlroster[3].xp_gain>beforeRatings.db);
 assert.equal(master.gmlroster[0].xp_level,1);
 // Only uncommitted prospects in the scout regions move; committed prospects stay untouched.
 for(let i=0;i<pool.prospects.length;i++){
  const p=pool.prospects[i];
  if(p.status!==0)assert.equal(p.scout,beforeScouts[i]);
  else assert.ok(p.scout>=beforeScouts[i]);
 }
 assert.ok(pool.prospects.some((p,i)=>p.status===0&&p.scout>beforeScouts[i]));
 // Staff XP level-up updates the real native coordinator map.
 const ocAfter=A.state().roles.oc;
 assert.equal(ocAfter.xpLevel,2);assert.equal(ocAfter.rating,oc.rating+1);
 const ocMap=master.gmlstafflist.find(m=>m.position===102);
 assert.equal(ocMap.rating,ocAfter.rating);assert.equal(ocMap.xp_level,ocAfter.xpLevel);
 assert.ok(A.view().totals.coachLevels>=1);
 assert.ok(A.view().log.some(x=>x.type==='coach-levelup'));
 // Same week is idempotent; the native week listener does the same call after rollover.
 const xpAfter=master.gmlroster[0].xp_gain;
 const again=A.runWeek(master);
 assert.equal(again.skipped,true);assert.equal(master.gmlroster[0].xp_gain,xpAfter);
 listeners['coaching-staff'].after({master,week:2});
 assert.equal(master.gmlroster[0].xp_gain,xpAfter);
 // Next week processes again.
 master.gmlweek=3;const next=A.runWeek(master);
 assert.equal(next.ok,true);assert.equal(next.week,3);assert.ok(master.gmlroster[0].xp_gain>xpAfter);
});

test('extensions, firings, credits, salaries and hiring update real coordinator maps and the budget',()=>{
 const e=boot();const {A,master}=e;
 let v=A.view();
 const ocId=v.roles.oc.id,oldPayroll=v.payroll,oldSalary=v.roles.oc.salary,oldYears=v.roles.oc.contractYears;
 const ext=A.extend(ocId,2);
 assert.equal(ext.ok,true);assert.equal(A.state().roles.oc.contractYears,oldYears+2);
 assert.ok(A.state().roles.oc.salary>oldSalary);
 const ocMap=master.gmlstafflist.find(m=>m.position===102);
 assert.equal(ocMap.contract,oldYears+2);assert.equal(ocMap.salary,A.state().roles.oc.salary);
 assert.ok(A.view().payroll>oldPayroll);assert.equal(A.state().totals.extensions,1);
 assert.ok(A.view().log.some(x=>x.type==='extension'));
 // Hire an open role only through the real credit wallet.
 const pcId=v.roles.pc_rb.id;
 const fired=A.fire(pcId);
 assert.equal(fired.ok,true);assert.equal(A.state().roles.pc_rb,null);
 assert.ok(A.state().deadMoney>0);assert.equal(A.state().totals.firings,1);
 const vac=A.view().vacancies.find(x=>x.roleId==='pc_rb');assert.ok(vac&&vac.candidates.length===3);
 const candidate=vac.candidates[0];
 master.gmlcoach_credit=0;
 const poor=A.hire('pc_rb',candidate.id,3);
 assert.equal(poor.ok,false);assert.equal(poor.reason,'NOT ENOUGH COACHING CREDITS');assert.equal(A.state().roles.pc_rb,null);
 assert.equal(master.gmlcoach_credit,0);
 master.gmlcoach_credit=20;
 const creditsBefore=master.gmlcoach_credit;
 const hired=A.hire('pc_rb',candidate.id,3);
 assert.equal(hired.ok,true);assert.equal(master.gmlcoach_credit,creditsBefore-candidate.creditCost);
 assert.equal(A.state().roles.pc_rb.name,candidate.name);assert.equal(A.state().roles.pc_rb.contractYears,3);
 assert.equal(A.state().totals.hires,1);
 assert.equal(A.hire('pc_rb',candidate.id).reason,'ROLE ALREADY FILLED');
 // Firing a coordinator removes the actual native staff map and refreshes the market.
 const dcId=A.state().roles.dc.id;
 const afterFire=A.fire(dcId);
 assert.equal(afterFire.ok,true);
 assert.equal(master.gmlstafflist.some(m=>m.position===101),false);
 assert.equal(master.gmlstafflist.some(m=>m.position===102),true);
 assert.equal(A.state().roles.dc,null);
 const dcVac=A.view().vacancies.find(x=>x.roleId==='dc');assert.ok(dcVac&&dcVac.candidates.length===3);
 const dcCand=dcVac.candidates[0];master.gmlcoach_credit=50;
 const dcHire=A.hire('dc',dcCand.id,3);
 assert.equal(dcHire.ok,true);
 const newDcMap=master.gmlstafflist.find(m=>m.position===101);
 assert.ok(newDcMap);assert.equal(newDcMap.fname,dcCand.fname);assert.equal(newDcMap.rbRole,'dc');
 assert.equal(newDcMap.rbStaffId,A.state().roles.dc.id);assert.equal(newDcMap.contract,3);
 assert.ok(A.view().payroll<=A.view().budget+A.view().deadMoney+1);
});

test('promotions move a coach up the tree, update salary, native maps and market',()=>{
 const e=boot();const {A,master}=e;
 let v=A.view();
 const oc=v.roles.oc;
 assert.equal(A.fire(oc.id).ok,true);
 v=A.view();
 const pool=v.groups.filter(g=>g.id==='position'||g.id==='recruiting').flatMap(g=>g.members)
  .filter(m=>m&&!m.vacant&&m.canPromote&&['pc_qb','pc_rb','pc_wr_te','pc_ol','rc'].includes(m.roleId));
 assert.ok(pool.length,'fixture has a promotable offensive assistant or RC');
 const pick=pool[0];
 const oldSalary=pick.salary,oldRole=pick.roleId,oldYears=pick.contractYears;
 const res=A.promote(pick.id,'oc');
 assert.equal(res.ok,true,res.reason||'');
 const raw=A.state().roles.oc;
 assert.equal(raw.id,pick.id);assert.equal(raw.roleId,'oc');assert.equal(raw.promotedFrom,oldRole);
 assert.ok(raw.salary>oldSalary);assert.equal(raw.contractYears,Math.max(3,oldYears+2));
 assert.equal(A.state().roles[oldRole],null);
 const map=master.gmlstafflist.find(m=>m.position===102);
 assert.ok(map);assert.equal(map.rbStaffId,raw.id);assert.equal(map.rbRole,'oc');assert.equal(map.fname,raw.fname);
 const after=A.view();
 assert.equal(after.totals.promotions,1);
 assert.ok(after.treeLog.some(x=>x.type==='promotion'&&x.memberId===raw.id&&x.toRole==='oc'));
 const oldVac=after.vacancies.find(x=>x.roleId===oldRole);
 assert.ok(oldVac&&oldVac.candidates.length===3);
 // Coordinators cannot be promoted further, and a filled target rejects another move.
 assert.equal(A.promote(raw.id,'dc').ok,false);
 const another=after.groups.filter(g=>g.id==='position'||g.id==='recruiting').flatMap(g=>g.members)
  .find(m=>m&&!m.vacant&&m.id!==raw.id&&m.canPromote);
 if(another)assert.equal(A.promote(another.id,'oc').reason,'ROLE ALREADY FILLED');
});

test('retirements, contract expiry and native rollover reconcile every staff role',()=>{
 const e=boot();const {A,master}=e;
 let v=A.view();
 const old=JSON.parse(e.capture());
 old.roles.pc_st.age=65;old.roles.pc_st.contractYears=1;
 old.roles.pc_ol.age=40;old.roles.pc_ol.contractYears=1;
 old.roles.oc.age=65;old.roles.oc.contractYears=1;
 old.deadMoney=250000;
 const ocId=old.roles.oc.id;
 e.A._resetForTests();e.load(JSON.stringify(old));
 const ocMap=master.gmlstafflist.find(m=>m.position===102);
 ocMap.age=65;ocMap.contract=1;
 // Native season update: age every staff map, decrement contracts and remove expired maps.
 master.gmlstafflist.forEach(m=>{m.age+=1;m.contract-=1;});
 master.gmlstafflist=master.gmlstafflist.filter(m=>m.contract>=1);
 // Native s_check_staff_exist fills the empty coordinator seat with a real
 // generated map (no rbStaffId yet). Our old coach must retire, not overwrite it.
 master.gmlstafflist.push({fname:'Auto',lname:'Replacement',position:102,age:38,rating:1,contract:2,trait:0,teamid:10});
 master.gmlyear=2;master.gmlweek=0;
 v=A.view();
 assert.equal(v.year,2);assert.equal(v.week,0);assert.equal(v.deadMoney,0);
 assert.equal(v.roles.dc.name,'Drew Stone');
 assert.equal(v.roles.oc.name,'Auto Replacement');assert.notEqual(v.roles.oc.id,ocId);
 assert.equal(v.roles.oc.rating,1);assert.equal(v.roles.oc.contractYears,2);
 const replaced=master.gmlstafflist.find(m=>m.position===102);
 assert.equal(replaced.rbStaffId,v.roles.oc.id);assert.equal(replaced.rbRole,'oc');assert.equal(replaced.fname,'Auto');
 assert.equal(master.gmlstafflist.some(m=>m.rbStaffId===ocId),false);
 assert.equal(v.roles.pc_st,null);assert.equal(v.roles.pc_ol,null);
 assert.ok(v.log.some(x=>x.type==='retired'&&x.memberId===ocId));
 assert.ok(v.log.some(x=>x.type==='contract-expired'));
 const state=A.state();
 const oldDc=JSON.parse(JSON.stringify(old.roles.dc));
 assert.equal(state.roles.dc.age,oldDc.age+1);
 assert.ok(state.roles.dc.contractYears===Math.max(1,oldDc.contractYears-1)); // native map still present (3 -> 2)
 assert.equal(state.roles.pc_qb.age,old.roles.pc_qb.age+1);
 assert.equal(state.roles.pc_qb.contractYears,Math.max(0,old.roles.pc_qb.contractYears-1));
 assert.ok(v.vacancies.find(x=>x.roleId==='pc_st')?.candidates.length===3);
 assert.ok(v.vacancies.find(x=>x.roleId==='pc_ol')?.candidates.length===3);
 assert.equal(v.vacancies.some(x=>x.roleId==='oc'),false);
 // Voluntary retirement requires age 60 unless forced; forced retirement frees a real role.
 const young=A.state().roles.pc_dl;
 if(young.age<60)assert.equal(A.retire(young.id).reason,'COACH IS UNDER 60 — FIRE TO OPEN THE ROLE');
 const forced=A.retire(young.id,{force:true});assert.equal(forced.ok,true);assert.equal(A.state().roles.pc_dl,null);
 assert.ok(A.view().totals.retirements>=1);
});

test('scouts change the native recruiting pool p.scout and can be reassigned or promoted',()=>{
 const e=boot();const {A,master,pool}=e;
 let v=A.view();
 const s1=v.roles.scout_1;
 const missing=A.scoutNow({memberId:'missing'});assert.equal(missing.ok,false);assert.equal(missing.reason,'NO ACTIVE SCOUTS');
 const first=A.scoutNow();
 assert.equal(first.ok,true);assert.ok(first.scouted>0);
 const committed=pool.prospects.find(p=>p.status!==0);assert.equal(committed.scout,0);
 assert.equal(A.setScoutRegion(s1.id,'INVALID').reason,'INVALID SCOUT REGION');
 assert.equal(A.setScoutRegion(s1.id,'NATIONAL').ok,true);assert.equal(A.state().roles.scout_1.region,'NATIONAL');
 assert.equal(A.setScoutRegion(v.roles.pc_qb.id,'WEST').reason,'ONLY SCOUTS HAVE REGIONS');
 // A high-rated combine scout produces exact (level 2) native reports.
 e.mutate(raw=>{
  raw.roles.scout_1.rating=8;raw.roles.scout_1.specialty='combine-guru';raw.roles.scout_1.region='MIDWEST';
  raw.roles.scout_2=null;raw.roles.scout_3=null;raw.roles.rc.rating=5;
 });
 let prospect=pool.prospects.find(p=>p.status===0&&p.st==='OH');
 prospect.scout=0;
 const exact=A.scoutNow({memberId:A.state().roles.scout_1.id});
 assert.equal(exact.ok,true);assert.equal(prospect.scout,2);
 assert.ok(exact.prospects.some(x=>x.id===prospect.id&&x.to===2));
 // No pool: clear failure, no state corruption, and the UI marks scouting not ready.
 const savedPool=e.w.RBC27Recruiting;e.w.RBC27Recruiting=null;
 const noPool=A.scoutNow();assert.equal(noPool.ok,false);assert.equal(noPool.reason,'NO RECRUITING POOL');
 assert.equal(A.view().scoutingReady,false);
 e.w.RBC27Recruiting=savedPool;
 assert.equal(A.view().scoutingReady,true);
 // Promote a scout when the RC chair is open.
 e.mutate(raw=>{raw.roles.scout_1.rating=9;raw.roles.scout_1.experience=5;});
 A.fire(A.state().roles.rc.id);
 const scout=A.state().roles.scout_1;
 const promoted=A.promote(scout.id,'rc');
 assert.equal(promoted.ok,true,promoted.reason||'');
 assert.equal(A.state().roles.rc.id,scout.id);assert.equal(A.state().roles.rc.promotedFrom,'scout_1');
 assert.equal(A.state().roles.scout_1,null);
});

test('staff save field round trips and rejects corrupt data safely',()=>{
 const e=boot();const {A,master}=e;
 let v=A.view();
 const oc=v.roles.oc;
 assert.equal(A.extend(oc.id,2).ok,true);
 assert.equal(A.fire(v.roles.pc_lb.id).ok,true);
 const text=e.capture();const raw=JSON.parse(text);
 assert.equal(raw.roles.pc_lb,null);assert.ok(raw.market.some(c=>c.roleId==='pc_lb'));
 const nameBefore=A.state().roles.oc.name,contractBefore=A.state().roles.oc.contractYears,logBefore=A.state().log.length;
 A._resetForTests();
 e.load(JSON.stringify(raw));
 v=A.view();
 assert.equal(v.connected,true);assert.equal(v.roles.oc.name,nameBefore);assert.equal(v.roles.oc.contractYears,contractBefore);
 assert.equal(v.roles.pc_lb,null);assert.ok(v.log.length>=1);assert.equal(A.state().log.length,logBefore);
 // Corrupt JSON and invalid schema both fall back to a safe fresh native-backed state.
 A._resetForTests();e.load('{not json');v=A.view();assert.equal(v.connected,true);assert.ok(v.roles.oc);
 A._resetForTests();e.load(JSON.stringify({v:99,roles:{oc:{id:'bad'}}}));v=A.view();assert.equal(v.connected,true);assert.ok(v.roles.oc);
 // fresh() clears the field for a new save.
 e.fields.coachingStaff.fresh();assert.equal(A.state(),null);
});

test('coaching staff dialog renders native state and actions with accessible pixel UI',()=>{
 const dom=fakeDOM();const e=boot({dom});const {A,master}=e;const document=e.w.document;
 assert.equal(A.canOpen(),true);
 assert.equal(A.open(),true);
 const dialog=document.getElementById('rbe-coaching-staff');
 assert.ok(dialog);assert.equal(dialog.open,true);assert.equal(dialog.attrs['aria-label'],'Coaching staff');
 const text=dialog.findAll(()=>true).map(x=>x.textContent).join(' ');
 assert.match(text,/COACHING STAFF — Test State/);
 assert.match(text,/HEAD COACH & COACHING TREE/);
 assert.match(text,/COORDINATORS/);assert.match(text,/RECRUITING COORDINATOR/);assert.match(text,/POSITION COACHES/);assert.match(text,/REGIONAL SCOUTS/);
 assert.match(text,/VACANCIES & HIRING MARKET/);
 assert.match(text,/STAFF PAYROLL/);assert.match(text,/NATIVE STATE/);
 const buttons=dialog.findAll(el=>el.tagName==='BUTTON');
 assert.ok(buttons.some(b=>b.textContent==='EXTEND +2 YRS'));
 assert.ok(buttons.some(b=>b.textContent==='SCOUT NOW'));
 assert.ok(buttons.some(b=>b.textContent==='FIRE'));
 assert.ok(buttons.some(b=>b.textContent==='CLOSE'));
 // Clicking a real action mutates state and shows a status message.
 const ocId=A.state().roles.oc.id;const years=A.state().roles.oc.contractYears;
 const extendBtn=buttons.find(b=>b.textContent==='EXTEND +2 YRS');
 // Find the extend button inside the OC card using the card name order.
 const ocCard=dialog.findAll(el=>String(el.className).includes('cs-card')).find(c=>c.find(e=>e.textContent==='Nate Old'));
 assert.ok(ocCard);
 const ocExtend=ocCard.findAll(el=>el.tagName==='BUTTON').find(b=>b.textContent==='EXTEND +2 YRS');
 assert.ok(ocExtend);
 ocExtend.click();
 assert.equal(A.state().roles.oc.id,ocId);assert.equal(A.state().roles.oc.contractYears,years+2);
 const status=dialog.find(el=>String(el.className).includes('cs-status')&&el.attrs.role==='status');
 assert.ok(status);assert.match(status.textContent,/EXTENDED Nate Old/);
 // Scout region select updates the scout and supports an explicit scout action.
 const scoutCard=dialog.findAll(el=>String(el.className).includes('cs-card')).find(c=>c.find(e=>e.tagName==='SELECT'));
 assert.ok(scoutCard);
 const select=scoutCard.find(e=>e.tagName==='SELECT');
 select.value='WEST';for(const f of select.events.change||[])f({});
 assert.equal(A.state().roles.scout_1.region,'WEST');
 const scoutBtn=dialog.findAll(el=>el.tagName==='BUTTON').find(b=>b.textContent==='SCOUT NOW');
 scoutBtn.click();
 const status2=dialog.find(el=>String(el.className).includes('cs-status')&&el.attrs.role==='status');
 assert.ok(/SCOUTING|NO NEW|NO PROSPECTS|STILL|UPDATED/.test(status2.textContent));
 // Fire an OC through the UI, then hire from the live market.
 const ocCard2=dialog.findAll(el=>String(el.className).includes('cs-card')).find(c=>c.find(e=>e.textContent==='Nate Old'));
 ocCard2.findAll(el=>el.tagName==='BUTTON').find(b=>b.textContent==='FIRE').click();
 assert.ok(A.state().roles.oc,'first FIRE click only asks for confirmation');
 const confirmFire=dialog.findAll(el=>el.tagName==='BUTTON').find(b=>b.textContent==='CONFIRM FIRE');
 assert.ok(confirmFire);
 const confirmStatus=dialog.find(el=>String(el.className).includes('cs-status')&&el.attrs.role==='status');
 assert.match(confirmStatus.textContent,/CLICK FIRE AGAIN TO CONFIRM/);
 confirmFire.click();
 assert.equal(A.state().roles.oc,null);
 const hireBtn=dialog.findAll(el=>el.tagName==='BUTTON').find(b=>/^HIRE — /.test(b.textContent));
 assert.ok(hireBtn);
 const oldCredits=master.gmlcoach_credit;
 hireBtn.click();
 assert.ok(A.state().roles.oc);assert.ok(master.gmlcoach_credit<oldCredits);
 const hireStatus=dialog.find(el=>String(el.className).includes('cs-status')&&el.attrs.role==='status');
 assert.match(hireStatus.textContent,/HIRED/);
 // Escape/cancel closes cleanly and removes the dialog.
 const cancel=dialog.events.cancel?.[0];assert.ok(cancel);let prevented=false;cancel({preventDefault(){prevented=true;}});
 assert.equal(prevented,true);assert.equal(document.getElementById('rbe-coaching-staff'),null);
});

test('head coach rating uses the native 1-20 coach rating scale',()=>{
 for(const [native,rating] of [[1,1],[10,5],[20,10]]){
  const e=boot({coachRating:native});const v=e.A.view();
  assert.equal(v.headCoach.rating,rating);assert.equal(e.A.state().hc.rating,rating);
 }
 const e=boot({coachRating:10});
 assert.equal(e.A.view().headCoach.rating,5);
 e.master.gmlcoach_rating=20;
 assert.equal(e.A.view().headCoach.rating,10);
});

test('fresh native 3-credit wallet can refill fired coordinator and recruiting coordinator roles',()=>{
 const e=boot();const {A,master}=e;
 let v=A.view();assert.equal(master.gmlcoach_credit,3);
 const ocId=v.roles.oc.id;assert.equal(A.fire(ocId).ok,true);
 let vac=A.view().vacancies.find(x=>x.roleId==='oc');assert.ok(vac&&vac.candidates.length===3);
 for(const c of vac.candidates)assert.ok(c.creditCost<=3,'coordinator hire cost fits starting wallet');
 const pick=vac.candidates[0];
 const hired=A.hire('oc',pick.id,3);assert.equal(hired.ok,true,hired.reason||'');
 assert.equal(master.gmlcoach_credit,3-pick.creditCost);assert.ok(A.state().roles.oc);
 master.gmlcoach_credit=3;
 const rc=A.state().roles.rc;assert.equal(A.fire(rc.id).ok,true);
 vac=A.view().vacancies.find(x=>x.roleId==='rc');assert.ok(vac&&vac.candidates.length===3);
 for(const c of vac.candidates)assert.ok(c.creditCost<=2,'recruiting coordinator hire cost fits starting wallet');
 const rcPick=vac.candidates[0];
 const rcHired=A.hire('rc',rcPick.id,3);assert.equal(rcHired.ok,true,rcHired.reason||'');
 assert.equal(A.state().roles.rc.name,rcPick.name);assert.equal(master.gmlcoach_credit,3-rcPick.creditCost);
});

test('budget rules reject over-budget actions and coordinator firing uses the native fire hook',()=>{
 const e=boot();const {A,master}=e;
 A.view();
 let nativeFireCalls=0;
 e.w.gml_Script_s_fire_coach=(inst,other,map)=>{nativeFireCalls++;const i=master.gmlstafflist.indexOf(map);if(i>=0)master.gmlstafflist.splice(i,1);};
 const ocId=A.state().roles.oc.id;
 assert.equal(A.fire(ocId).ok,true);
 assert.equal(nativeFireCalls,1);
 assert.equal(master.gmlstafflist.some(m=>m.position===102),false);
 e.mutate(raw=>{raw.roles.pc_qb.salary=8000000;raw.roles.rc.salary=4000000;raw.roles.pc_qb.rating=8;});
 const pc=A.state().roles.pc_qb;
 assert.equal(A.extend(pc.id,1).reason,'OVER STAFF BUDGET');
 assert.equal(A.promote(pc.id,'oc').reason,'OVER STAFF BUDGET');
 const rbId=A.state().roles.pc_rb.id;
 assert.equal(A.fire(rbId).ok,true);
 assert.equal(nativeFireCalls,1,'supplemental staff must not call the native coordinator fire hook');
 const cand=A.view().vacancies.find(v=>v.roleId==='pc_rb').candidates[0];
 assert.ok(cand);
 assert.equal(A.hire('pc_rb',cand.id,3).reason,'OVER STAFF BUDGET');
});

test('scouting action is guarded in the dialog until the native recruiting pool exists',()=>{
 const dom=fakeDOM();const e=boot({dom,noPool:true});const {A}=e;
 assert.equal(A.view().scoutingReady,false);
 assert.equal(A.open(),true);
 const dialog=e.w.document.getElementById('rbe-coaching-staff');
 const text=dialog.findAll(()=>true).map(x=>x.textContent).join(' ');
 assert.match(text,/RECRUITING POOL NOT OPEN YET/);
 const btn=dialog.findAll(el=>el.tagName==='BUTTON').find(b=>b.textContent==='SCOUT NOW');
 assert.ok(btn&&btn.disabled===true);
});

test('Pages and regression workflows ship and verify the coaching staff release',()=>{
 const pages=readFileSync(new URL('../.github/workflows/pages.yml',import.meta.url),'utf8');
 const regression=readFileSync(new URL('../.github/workflows/expansion-tests.yml',import.meta.url),'utf8');
 const host=readFileSync(new URL('./host.html',import.meta.url),'utf8');
 assert.ok(pages.includes("EXPANSION_RELEASE: '0.18.1'"));
 assert.ok(pages.includes('node --check expansion/coaching-staff.js'));
 assert.ok(pages.includes('cp expansion/coaching-staff.js site/retro-bowl-ultimate/game/js/expansion-coaching-staff.js'));
 assert.ok(pages.includes('<script src="js/expansion-coaching-carousel.js"></script><script src="js/expansion-coaching-staff.js"></script>'));
 assert.ok(pages.includes('RBU_GAME_DIR=site/retro-bowl-ultimate/game node --test expansion/coaching-staff.test.mjs'));
 assert.ok(regression.includes('node --test expansion/coaching-staff.test.mjs'));
 assert.ok(host.includes('V0.12.0 — Coaching staff'));
});

if(!gameDir||!existsSync(join(gameDir,'js'))){
 test('coaching staff native recruit core integration',{skip:'RBU_GAME_DIR is not set or native game files are missing'},()=>{});
}else{
 function findCoreSource(){
  const jsDir=join(gameDir,'js');
  for(const f of readdirSync(jsDir)){if(!f.endsWith('.js'))continue;const s=readFileSync(join(jsDir,f),'utf8');if(s.includes('RBC27RecruitCore = api'))return s;}
  return null;
 }
 const CORE_SRC=findCoreSource();
 test('coaching staff scouts and modifiers operate on the real native RecruitCore pool',{skip:!CORE_SRC},()=>{
  const states=['OH','TX','FL','CA','PA','GA','MI','IL','NY','AZ','WA','TN'];
  const schools=states.map((st,i)=>({uid:i===0?10:i+11,name:'School '+(i+1),tla:'S'+(i+1),state:st,open:8,prestige:45+i*4,success:0.5,conference:1,needs:{QB:1,RB:1,WR:2,TE:1,OL:3,DL:3,LB:2,CB:2,S:2,K:1,P:1}}));
  const master={gmlco_mode:true,gmlqb_mode:0,gmlyear:2026,gmlweek:4,gmlschedule_seed:9,gmlmyteam_id:10,
   gmlfname:'Alex',gmllname:'Reed',gmlcoach_rating:10,gmlcoach_credit:3,
   gmlteamlist:[{uid:10,name:'School 1',tla:'S1',state:'OH',rb_nil_prestige:60}],
   gmlstafflist:[{fname:'Nate',lname:'Old',position:102,age:44,rating:6,contract:2,trait:3,teamid:10},{fname:'Drew',lname:'Stone',position:101,age:48,rating:7,contract:3,trait:5,teamid:10}],
   gmlroster:[{position:1,fname:'QB1',xp:0,xp_level:1,xp_gain:0}]};
  const fields={},mods={};const sandbox={console};sandbox.window=sandbox;
  sandbox.RBC27={master:()=>master,online:()=>false,
   saveFields:{add(id,def){fields[id]=def;return true;},writeNow(fn){fn({string(){}});return true;}},
   modifiers(name){return {add(owner,fn){(mods[name]??=[]).push({owner,fn});}};},
   week:{listen(){}}};
  runInContext(CORE_SRC,createContext(sandbox),{filename:'native-recruit-core.js'});
  const Core=sandbox.RBC27RecruitCore;
  const pool=Core.generate({seed:9,year:1,schools,userUid:10,options:Core.options({})});
  pool.prospects=pool.prospects.slice(0,30);
  sandbox.RBC27Recruiting={pool:()=>pool};
  runInNewContext(SOURCE,{window:sandbox,console});
  const A=sandbox.RBUCoachingStaff;
  const v=A.view();
  assert.equal(v.connected,true);assert.equal(v.year,2026);
  const before=pool.prospects.map(p=>p.scout||0);
  const scouted=A.scoutNow();
  assert.equal(scouted.ok,true);assert.ok(scouted.scouted>0);
  assert.ok(pool.prospects.some((p,i)=>p.status===0&&(p.scout||0)>before[i]));
  // The native recruting budget modifier is live while the RC is employed.
  let budget=1000;for(const entry of mods['recruiting.seasonBudget']||[]){const r=entry.fn(budget,{master,seasonWeeks:12});if(r!==undefined)budget=r;}
  assert.ok(budget>1000);
  // Native player map receives weekly development XP and the next week is idempotent.
  const week=A.runWeek(master,{force:true});assert.equal(week.ok,true);assert.ok(master.gmlroster[0].xp_gain>0);
  const xp=master.gmlroster[0].xp_gain;assert.equal(A.runWeek(master).skipped,true);assert.equal(master.gmlroster[0].xp_gain,xp);
 });
}
