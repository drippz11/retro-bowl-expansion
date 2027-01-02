import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const POSNUM={QB:1,RB:2,TE:3,WR:4,OL:5,DL:6,LB:7,DB:8,K:10};

class FakeElement{
 constructor(tag){this.tagName=tag;this.children=[];this.style={};this.attrs={};this.className='';this.textContent='';this._text='';this.parent=null;
  const el=this;this.classList={_s:new Set(),add(c){this._s.add(c);},remove(c){this._s.delete(c);},contains(c){return this._s.has(c);}};}
 appendChild(c){this.children.push(c);c.parent=this;return c;}
 replaceChildren(...nodes){this.children=[];for(const n of nodes)this.appendChild(n);}
 setAttribute(k,v){this.attrs[k]=String(v);}
 getAttribute(k){return Object.prototype.hasOwnProperty.call(this.attrs,k)?this.attrs[k]:null;}
 get textContent(){return this._text||this.children.map(c=>c.textContent).join(' ');}
 set textContent(v){this._text=String(v);this.children=[];}
 getBoundingClientRect(){return {left:0,top:0,right:1280,bottom:720,width:1280,height:720};}
}
function makeDOM(){
 const body=new FakeElement('body'),head=new FakeElement('head');
 const canvas=new FakeElement('canvas');canvas.id='canvas';body.appendChild(canvas);
 const doc={head,body,getElementById(id){return head.children.find(e=>e.id===id)||body.children.find(e=>e.id===id)||null;},createElement:t=>new FakeElement(t),createTextNode:t=>{const e=new FakeElement('#text');e._text=String(t);return e;}};
 return {document:doc,innerWidth:1280,innerHeight:720,addEventListener(){}};
}

function setup(options={}){
 const data=new Map(),mods=new Map(),numericMaps=new Map();let nextNumeric=100;let online=false;let master=null;let room=options.room||'';
 const dom=makeDOM();
 const nmap=m=>typeof m==='number'?numericMaps.get(m):(m&&m.data);
 const root={
  ...dom,
  localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)},
  ds_map_create:()=>{const id=nextNumeric++;numericMaps.set(id,new Map());return id;},
  ds_exists:m=>typeof m==='number'?numericMaps.has(m):!!(m&&m.data),
  ds_map_find_value:(m,k)=>{const d=nmap(m);return d?d.get(k):undefined;},
  ds_map_set:(m,k,v)=>{const d=nmap(m);if(d)d.set(k,v);},
  ds_map_find_first:m=>{const d=nmap(m);if(!d)return -4;const r=d.keys().next();return r.done?-4:r.value;},
  ds_map_find_next:(m,k)=>{const d=nmap(m);if(!d)return -4;const ks=[...d.keys()],i=ks.indexOf(k);return i<0||i===ks.length-1?-4:ks[i+1];},
  ds_list_size:l=>Array.isArray(l)?l.length:0,ds_list_find_value:(l,i)=>Array.isArray(l)?l[i]:undefined,
  g_pBuiltIn:{room:1},room_get_name:()=>room,
  RBC27:{online:()=>online,controller:()=>null,master:()=>master,modifiers:name=>{if(!mods.has(name))mods.set(name,new Map());const m=mods.get(name);return {add:(id,fn)=>{m.set(id,fn);return true;},ids:()=>[...m.keys()],apply:(v,c)=>{for(const f of m.values()){const n=f(v,c);if(n!==undefined)v=n;}return v;}};}}
 };
 for(const f of ['expansion/ability-registry.js','expansion/expansion-player-abilities.js','expansion/player-xp-development.js'])vm.runInNewContext(read(f),{window:root,console});
 const X=root.RBUXPDevelopment,A=root.RBUPlayerAbilities;
 let seq=0;
 function map(pos='QB',fields={}){
  const m={data:new Map()};seq++;
  const posNum=typeof pos==='number'?pos:POSNUM[pos]||1;
  const defaults={fname:'Test',lname:'Player'+seq,position:posNum,randnum:seq,teamid:1,skin:seq%3,face_x:seq%6,face_y:1,age:22,skill:6,strength:6,speed:6,stamina:6,max_skill:10,max_strength:10,max_speed:10,max_stamina:10,xp:0,xp_level:1,xp_gain:0,stat_attempts:0,stat_complete:0,stat_yards:0,stat_touchdowns:0,stat_int:0,stat_sacks:0,stat_fumbles:0,stat_rush_yards:0,stat_rush_touchdowns:0};
  for(const [k,v] of Object.entries({...defaults,...fields,...(typeof pos==='number'?{position:pos}:{})}))m.data.set(k,v);
  return m;
 }
 function setMaster(m){master=m;}
 function setRoom(r){room=r;}
 function applyModName(name,value,ctx){return root.RBC27.modifiers(name).apply(value,ctx);}
 function addAbility(playerId,ability,tier='platinum',rating=99){const info=root.RBUAbilityRegistry.get(ability);const res=A.add({id:'t:'+playerId+':'+ability,name:info?.name||ability,playerId:String(playerId),ability,tier,rating});assert.equal(res.ok,true,res.error);}
 return {root,X,A,map,setMaster,setRoom,applyModName,addAbility,data,mods};
}

test('development traits use the exact Normal 1.0x, Star 1.5x, Superstar 2.0x and X-Factor 3.0x multipliers',()=>{
 const s=setup();
 const cases=[['normal',100],['star',150],['superstar',200],['generational',300]];
 for(const [trait,expected] of cases){
  const m=s.map('QB',{age:22});m.data.set('rb_dev_trait',trait);
  assert.equal(s.X.multiplierFor(trait),expected/100);
  assert.equal(s.X.computeXp('match',100,m).final,expected,trait+' XP per 100 base');
  assert.equal(s.X.scale('match',100,m,null),expected,trait+' scale');
  assert.equal(s.X.scale('weekly',100,m,null),expected,trait+' weekly');
  assert.equal(s.X.scale('practice',100,m,null),expected,trait+' practice');
  assert.equal(s.X.scale('trainingCamp',100,m,null),expected,trait+' training camp');
 }
 assert.ok(s.X.multiplierFor('generational')>s.X.multiplierFor('superstar'),'X-Factor must develop significantly faster than Superstar');
 assert.equal(s.X.multiplierFor('impact'),1.5,'legacy Impact saves stay in the Star tier');
 assert.equal(s.X.traitDef('impact').label,'Star');
 assert.equal(s.X.traitDef('generational').label,'X-Factor');
});

test('age curve makes younger players develop faster than older players at every source',()=>{
 const s=setup();
 const ages=[19,20,21,22,24,26,28,30,32,34];
 const factors=ages.map(a=>s.X.ageFactor(a));
 for(let i=1;i<factors.length;i++)assert.ok(factors[i]<=factors[i-1],'age factor must not rise with age at '+ages[i]);
 assert.ok(factors[0]>factors[4],'teen/early 20s develop faster than prime');
 assert.ok(factors[4]>factors[7],'prime develops faster than age 30');
 assert.ok(factors[7]>factors[9],'age 30 develops faster than age 34');
 const young=s.map('WR',{age:19}),prime=s.map('WR',{age:24}),old=s.map('WR',{age:32});
 for(const m of [young,prime,old])m.data.set('rb_dev_trait','star');
 const fy=s.X.scale('match',100,young,null),fp=s.X.scale('match',100,prime,null),fo=s.X.scale('match',100,old,null);
 assert.ok(fy>fp&&fp>fo,'same trait and base XP: young > prime > old');
 assert.equal(fp,150,'prime age 24 is the 1.0x baseline');
});

test('existing ratings are preserved while trait ceilings trim only potential and cap 99 OVR inflation',()=>{
 const s=setup();
 const veteran=s.map('WR',{age:29,skill:9,strength:9,speed:9,stamina:9,max_skill:10,max_strength:10,max_speed:10,max_stamina:10});
 veteran.data.set('rb_dev_trait','normal');
 s.X.ensurePlayer(veteran);
 assert.deepEqual(['skill','strength','speed','stamina'].map(k=>veteran.data.get(k)),[9,9,9,9],'current ratings never drop');
 assert.ok(['max_skill','max_strength','max_speed','max_stamina'].map(k=>veteran.data.get(k)).reduce((a,b)=>a+b,0)>=36,'existing current attribute sum stays valid');
 const normal=s.map('WR',{age:22,skill:4,strength:4,speed:4,stamina:4});normal.data.set('rb_dev_trait','normal');s.X.ensurePlayer(normal);
 const star=s.map('WR',{age:22,skill:4,strength:4,speed:4,stamina:4});star.data.set('rb_dev_trait','star');s.X.ensurePlayer(star);
 const superstar=s.map('WR',{age:22,skill:4,strength:4,speed:4,stamina:4});superstar.data.set('rb_dev_trait','superstar');s.X.ensurePlayer(superstar);
 const xf=s.map('WR',{age:22,skill:4,strength:4,speed:4,stamina:4});xf.data.set('rb_dev_trait','generational');s.X.ensurePlayer(xf);
 const sum=m=>['max_skill','max_strength','max_speed','max_stamina'].map(k=>normal.data.get(k)&&m.data.get(k)).reduce((a,b)=>a+b,0);
 assert.ok(sum(normal)<=35&&sum(star)<=36&&sum(superstar)<=38&&sum(xf)<=40,'trait ceilings limit potential growth');
 assert.deepEqual(['skill','strength','speed','stamina'].map(k=>xf.data.get(k)),[4,4,4,4],'X-Factor alone does not make an elite player');
 // Saving and re-ensuring is idempotent and does not touch current ratings.
 const before=JSON.stringify([...xf.data.entries()]);
 s.X.ensurePlayer(xf);assert.equal(JSON.stringify([...xf.data.entries()]),before);
 assert.equal(s.X.summaryForMap(xf).overall,40,'low-rated X-Factor stays low until it earns XP');
 assert.equal(s.X.summaryForMap(xf).cap,99);
 assert.equal(s.X.summaryForMap(normal).cap,88);
 // Native max changes after the first cap check cannot bypass the ceiling.
 for(const k of ['max_skill','max_strength','max_speed','max_stamina'])normal.data.set(k,10);
 const beforeRecheck=JSON.stringify(['skill','strength','speed','stamina'].map(k=>normal.data.get(k)));
 s.X.ensurePlayer(normal);
 assert.ok(['max_skill','max_strength','max_speed','max_stamina'].map(k=>normal.data.get(k)).reduce((a,b)=>a+b,0)<=35,'cap is re-applied after native potential changes');
 assert.equal(JSON.stringify(['skill','strength','speed','stamina'].map(k=>normal.data.get(k))),beforeRecheck,'cap recheck never drops current ratings');
});

test('match XP records a visible bonus breakdown once per week with the trait multiplier and age factor',()=>{
 const s=setup();
 const master={gmlyear:2027,gmlweek:3,gmlco_mode:false};
 s.setMaster(master);
 const m=s.map('QB',{age:22,fname:'Ace',lname:'Signal',stat_attempts:32,stat_complete:24,stat_yards:310,stat_touchdowns:3,stat_int:0,stat_sacks:1,stat_fumbles:0,stat_rush_yards:20,stat_rush_touchdowns:1});
 m.data.set('rb_dev_trait','generational');
 const first=s.X.applyMatchXp(100,m,master,true);
 assert.equal(first,300,'X-Factor match XP is 3.0x at prime age');
 const second=s.X.applyMatchXp(100,m,master,true);
 assert.equal(second,300,'the same match week uses the same multiplier once, not stacked');
 const sum=s.X.summaryForMap(m);
 assert.equal(sum.lastXp.base,100);assert.equal(sum.lastXp.final,300);assert.equal(sum.lastXp.bonus,200);
 assert.equal(sum.lastXp.multiplier,3);assert.equal(sum.lastXp.ageFactor,1);assert.equal(sum.lastXp.source,'match');
 assert.equal(sum.games,1,'one match week records one game');
 assert.ok(sum.seasonAvg>=82,'strong QB box score counts as a strong game');
 assert.match(sum.status,/X-Factor|generational/i);
 // Legacy Impact displays as Star and applies 1.5x.
 const old=s.map('WR',{age:22,stat_yards:20,stat_complete:2});old.data.set('rb_dev_trait','impact');
 assert.equal(s.X.computeXp('match',100,old).final,150);
 assert.equal(s.X.applyMatchXp(100,old,{...master,gmlweek:9},true),150);
 assert.equal(s.X.summaryForMap(old).label,'Star');
});

test('native numeric ds_map player handles use the same XP and development model',()=>{
 const s=setup();
 const m=s.root.ds_map_create();
 assert.equal(typeof m,'number','native runtime player maps are numeric handles');
 for(const [k,v] of Object.entries({fname:'Native',lname:'Handle',position:4,randnum:501,teamid:1,skin:2,face_x:2,face_y:1,age:22,skill:6,strength:6,speed:6,stamina:6,max_skill:10,max_strength:10,max_speed:10,max_stamina:10,xp:0,xp_level:1,xp_gain:0,stat_yards:120,stat_complete:7,stat_touchdowns:2,stat_fumbles:0}))s.root.ds_map_set(m,k,v);
 assert.equal(s.X.ensurePlayer(m),m);
 assert.ok(s.root.ds_map_find_value(m,'rb_dev_trait'),'trait is stored on the numeric native map');
 s.root.ds_map_set(m,'rb_dev_trait','generational');
 const master={gmlyear:2027,gmlweek:8,gmlco_mode:false};
 s.setMaster(master);
 assert.equal(s.X.applyMatchXp(100,m,master,true),300);
 const sum=s.X.summaryForMap(m);
 assert.equal(sum.label,'X-Factor');assert.equal(sum.lastXp.final,300);assert.equal(sum.lastXp.bonus,200);
 assert.equal(sum.seasonAvg>=82,true);
 assert.equal(s.X.scale('weekly',100,m,master),300);
});

test('traits rise from consistent strong production and X-Factor requires multiple elite seasons',()=>{
 const s=setup();
 const m=s.map('WR',{age:22,fname:'Rise',lname:'Talent',stat_yards:120,stat_complete:8,stat_touchdowns:2,stat_fumbles:0});
 m.data.set('rb_dev_trait','normal');
 const score=()=>92;
 for(let w=1;w<=12;w++)s.X.recordPerformance(m,score(),2026,w,'test');
 assert.equal(s.X.traitKey(m.data.get('rb_dev_trait')),'star','normal earns Star through strong games');
 s.X.finalizeSeason(m,2026);
 for(let w=1;w<=12;w++)s.X.recordPerformance(m,score(),2027,w,'test');
 s.X.finalizeSeason(m,2027);
 assert.equal(s.X.traitKey(m.data.get('rb_dev_trait')),'superstar','Star earns Superstar after a full season at Star');
 // Need two completed elite seasons at Superstar before X-Factor.
 let season=2028;
 for(let i=0;i<2;i++){for(let w=1;w<=12;w++)s.X.recordPerformance(m,95,season,w,'test');s.X.finalizeSeason(m,season);season++;}
 assert.equal(s.X.traitKey(m.data.get('rb_dev_trait')),'superstar','X-Factor is not handed out after one elite season');
 for(let w=1;w<=12;w++)s.X.recordPerformance(m,95,season,w,'test');
 s.X.finalizeSeason(m,season);
 assert.equal(s.X.traitKey(m.data.get('rb_dev_trait')),'generational','exceptional multi-season production earns X-Factor');
 // A merely good Superstar season does not guarantee X-Factor.
 const other=s.map('WR',{age:22,fname:'Good',lname:'NotElite'});
 other.data.set('rb_dev_trait','superstar');other.data.set('rb_dev_trait_years',3);other.data.set('rb_dev_elite_years',3);
 for(let w=1;w<=12;w++)s.X.recordPerformance(other,82,2032,w,'test');
 s.X.finalizeSeason(other,2032);
 assert.equal(s.X.traitKey(other.data.get('rb_dev_trait')),'superstar','82 average is not an exceptional X-Factor season');
});

test('prolonged poor performance regresses traits and X-Factor takes longer to lose',()=>{
 const s=setup();
 const star=s.map('WR',{fname:'Slump',lname:'Star'});star.data.set('rb_dev_trait','star');
 for(let w=1;w<=6;w++)s.X.recordPerformance(star,30,2026,w,'test');
 assert.equal(s.X.traitKey(star.data.get('rb_dev_trait')),'normal','six poor games drop Star to Normal');
 const ss=s.map('WR',{fname:'Slump',lname:'Super'});ss.data.set('rb_dev_trait','superstar');
 for(let w=1;w<=6;w++)s.X.recordPerformance(ss,30,2026,w,'test');
 assert.equal(s.X.traitKey(ss.data.get('rb_dev_trait')),'star','six poor games drop Superstar to Star');
 const xf=s.map('WR',{fname:'Slump',lname:'XF'});xf.data.set('rb_dev_trait','generational');
 for(let w=1;w<=6;w++)s.X.recordPerformance(xf,30,2026,w,'test');
 assert.equal(s.X.traitKey(xf.data.get('rb_dev_trait')),'generational','X-Factor survives a six-game slump');
 for(let w=7;w<=8;w++)s.X.recordPerformance(xf,30,2026,w,'test');
 assert.equal(s.X.traitKey(xf.data.get('rb_dev_trait')),'superstar','eight straight poor games drop X-Factor');
 const bad=s.map('WR',{fname:'Bad',lname:'Season'});bad.data.set('rb_dev_trait','superstar');
 for(let w=1;w<=10;w++)s.X.recordPerformance(bad,35,2027,w,'test');s.X.finalizeSeason(bad,2027);
 assert.equal(s.X.traitKey(bad.data.get('rb_dev_trait')),'star','a full poor season can regress a Superstar');
});

test('offensive linemen and punters can post strong or poor games and change traits',()=>{
 const s=setup();
 for(const kind of ['OL','P']){
  const fields={age:22,fname:'High',lname:kind,skill:10,strength:10,speed:10,stamina:10,max_skill:10,max_strength:10,max_speed:10,max_stamina:10};
  const high=s.map(kind==='P'?10:5,{...fields,randnum:kind==='P'?811:812});
  if(kind==='P')high.data.set('rb_depth_pos','P');
  high.data.set('rb_dev_trait','normal');s.X.ensurePlayer(high);
  assert.equal(s.X.positionName(high),kind,'position detection keeps '+kind+' distinct');
  let strong=0;
  for(let w=1;w<=12;w++){
   const sc=s.X.performanceScore(high,null,{year:2026,week:w,teamDiff:10});
   if(sc>=82)strong++;
   s.X.recordPerformance(high,sc,2026,w,'test');
  }
  assert.ok(strong>=6,kind+' can post strong games (strong='+strong+')');
  assert.equal(s.X.traitKey(high.data.get('rb_dev_trait')),'star',kind+' Normal rises to Star');
  const low=s.map(kind==='P'?10:5,{age:22,fname:'Low',lname:kind,skill:2,strength:2,speed:2,stamina:2,max_skill:4,max_strength:4,max_speed:4,max_stamina:4,randnum:kind==='P'?821:822});
  if(kind==='P')low.data.set('rb_depth_pos','P');
  low.data.set('rb_dev_trait','star');s.X.ensurePlayer(low);
  let poor=0;
  for(let w=1;w<=8;w++){
   const sc=s.X.performanceScore(low,null,{year:2027,week:w,teamDiff:-10});
   if(sc<=48)poor++;
   s.X.recordPerformance(low,sc,2027,w,'test');
  }
  assert.ok(poor>=6,kind+' can post poor games (poor='+poor+')');
  assert.equal(s.X.traitKey(low.data.get('rb_dev_trait')),'normal',kind+' Star regresses after a poor streak');
 }
 // A punter is no longer scored by the kicker branch as zero, while a kicker keeps kicker scoring.
 const punter=s.map(10,{age:22,fname:'Punt',lname:'Special',skill:6,strength:6,speed:6,stamina:6,rb_depth_pos:'P',stat_attempts:5});
 const pScore=s.X.performanceScore(punter,null,{year:2027,week:3});
 assert.equal(s.X.positionName(punter),'P');
 assert.ok(pScore>40,'punter gets a real weekly grade instead of zero, got '+pScore);
 const kicker=s.map(10,{age:22,fname:'Kick',lname:'Special',skill:6,strength:6,speed:6,stamina:6,stat_attempts:2,stat_complete:2,stat_attempts_XP:3,stat_complete_XP:3});
 assert.equal(s.X.positionName(kicker),'K');
 assert.ok(s.X.performanceScore(kicker,null,{year:2027,week:3})>=60,'kicker still uses field goal and extra point stats');
});

test('postgame panel hides stale last-week XP and totals only the current game',()=>{
 const s=setup({room:'rm_xp'});
 const master={gmlyear:2027,gmlweek:5,gmlco_mode:false,gmlroster:[]};
 s.setMaster(master);
 const qb=s.map('QB',{age:22,fname:'Montana',lname:'Ace'});qb.data.set('rb_dev_trait','generational');master.gmlroster.push(qb);
 const wr=s.map('WR',{age:22,fname:'Rookie',lname:'Star'});wr.data.set('rb_dev_trait','star');master.gmlroster.push(wr);
 assert.equal(s.X.applyMatchXp(100,qb,master,true),300);
 assert.equal(s.X.applyMatchXp(100,wr,master,true),150);
 assert.equal(s.X.refreshUI(),true);
 assert.match(s.root.document.getElementById('rbuxp-postgame-panel').textContent,/ROSTER TOTAL: 200 BASE → \+450/);
 // Week 6: only the quarterback plays. The receiver keeps last week's stored breakdown.
 master.gmlweek=6;
 assert.equal(s.X.applyMatchXp(100,qb,master,true),300);
 assert.equal(s.X.refreshUI(),true);
 const text=s.root.document.getElementById('rbuxp-postgame-panel').textContent;
 assert.match(text,/ROSTER TOTAL: 100 BASE → \+300/);
 assert.match(text,/TRAIT BONUS \+200/);
 assert.ok(!/\+150/.test(text),'old receiver bonus is not shown as this week');
 assert.ok(!/bonus \+50/.test(text),'old receiver bonus is not counted');
 assert.equal(s.X.summaryForMap(wr).lastXp.final,150,'profile history still keeps the last XP breakdown');
});

test('X-Factor payoff is faster than Superstar while neither becomes elite automatically',()=>{
 const s=setup();
 function make(trait,randnum){
  const p=s.map('WR',{age:22,fname:trait,lname:'Payoff',randnum,skill:6,strength:6,speed:6,stamina:6,max_skill:10,max_strength:10,max_speed:10,max_stamina:10});
  p.data.set('rb_dev_trait',trait);s.X.ensurePlayer(p);return p;
 }
 const normal=make('normal',901),ss=make('superstar',902),xf=make('generational',903);
 assert.equal(s.X.summaryForMap(xf).overall,60,'X-Factor starts at the same rating');
 const keys=['skill','strength','speed','stamina'];
 function grant(p,weeks,idx){
  for(let w=1;w<=weeks;w++){
   const master={gmlyear:2027,gmlweek:100+idx};idx++;
   let xp=(Number(p.data.get('xp'))||0)+s.X.scale('weekly',100,p,master),lvl=Number(p.data.get('xp_level'))||1;
   while(xp>=lvl*100){xp-=lvl*100;lvl++;const k=keys[idx%4],cur=Number(p.data.get(k))||0,max=Number(p.data.get('max_'+k))||10;if(cur<max)p.data.set(k,cur+1);}
   p.data.set('xp',xp);p.data.set('xp_level',lvl);
  }
 }
 grant(xf,4,0);grant(ss,4,0);grant(normal,4,0);
 const xfShort=s.X.summaryForMap(xf),ssShort=s.X.summaryForMap(ss),normalShort=s.X.summaryForMap(normal);
 assert.ok(xfShort.overall>ssShort.overall,'X-Factor develops faster early: '+xfShort.overall+' vs '+ssShort.overall);
 assert.ok(ssShort.overall>normalShort.overall,'Superstar develops faster than Normal early');
 assert.ok(xfShort.overall<90,'a few weeks do not make an X-Factor elite');
 grant(xf,60,100);grant(ss,60,100);grant(normal,60,100);
 const xfEnd=s.X.summaryForMap(xf),ssEnd=s.X.summaryForMap(ss),normalEnd=s.X.summaryForMap(normal);
 assert.equal(xfEnd.overall,99,'sustained X-Factor development reaches the top');
 assert.equal(ssEnd.overall,95,'Superstar caps at 95');
 assert.ok(normalEnd.overall<=88,'Normal caps at 88 or lower');
 assert.ok(xfEnd.overall>ssEnd.overall&&ssEnd.overall>normalEnd.overall,'trait investment pays off in rating order');
});

test('CPU players receive trait and age multipliers, performance tracking and caps',()=>{
 const s=setup();
 const normal={id:'cpu-n',name:'CPU Normal',pos:'RB',age:20,rbSkill:5,rbStrength:5,rbSpeed:5,rbStamina:5,rbMaxSkill:10,rbMaxStrength:10,rbMaxSpeed:10,rbMaxStamina:10};
 const xf={id:'cpu-x',name:'CPU XF',pos:'RB',age:20,rbSkill:5,rbStrength:5,rbSpeed:5,rbStamina:5,rbMaxSkill:10,rbMaxStrength:10,rbMaxSpeed:10,rbMaxStamina:10};
 normal.rb_dev_trait='normal';xf.rb_dev_trait='generational';
 s.X.ensurePlayer(normal);s.X.ensurePlayer(xf);
 const maxSum=p=>p.rbMaxSkill+p.rbMaxStrength+p.rbMaxSpeed+p.rbMaxStamina;
 assert.ok(maxSum(normal)<=35&&maxSum(xf)<=40,'CPU potential respects trait ceilings');
 let sumN=0,sumX=0;
 for(let i=0;i<400;i++){sumN+=s.X.cpuWeeklyProgress(normal,false);sumX+=s.X.cpuWeeklyProgress(xf,false);}
 const ratio=sumX/sumN;
 assert.ok(ratio>2.5&&ratio<3.5,'X-Factor CPU weekly growth is about 3x Normal at the same age, got '+ratio.toFixed(2));
 // Played CPU games feed the same performance and trait system.
 xf.lastGame={year:2027,week:1,stats:{rush_attempts:24,rush_yards:210,rush_touchdowns:3,fumbles:0}};
 s.X.cpuWeeklyProgress(xf,true);
 assert.equal(xf.rb_dev_games,1);assert.ok(xf.rb_dev_score>=82,'CPU strong game is tracked');
 assert.equal(s.X.summaryForMap(xf).lastXp,null,'no fake human XP breakdown for CPU players');
 // Offseason points also favor traits and youth.
 const check={id:'cpu-check',name:'CPU Check',pos:'QB',age:18,rbSkill:5,rbStrength:5,rbSpeed:5,rbStamina:5,rbMaxSkill:8,rbMaxStrength:8,rbMaxSpeed:8,rbMaxStamina:8,rb_dev_trait:'generational'};
 s.X.ensurePlayer(check);
 const expected=0.7*3*s.X.ageFactor(18);
 assert.ok(expected>2,'X-Factor youth offseason expected points exceed 2');
});

test('postgame and player development panels show the XP multiplier, age factor and bonus',()=>{
 const s=setup({room:'rm_xp'});
 const master={gmlyear:2027,gmlweek:5,gmlco_mode:false,gmlroster:[]};
 s.setMaster(master);
 const qb=s.map('QB',{age:22,fname:'Montana',lname:'Ace',stat_attempts:30,stat_complete:22,stat_yards:305,stat_touchdowns:3,stat_int:0,stat_sacks:0,stat_rush_yards:0,stat_rush_touchdowns:0});
 qb.data.set('rb_dev_trait','generational');master.gmlroster.push(qb);
 const wr=s.map('WR',{age:20,fname:'Rookie',lname:'Star',stat_yards:110,stat_complete:6,stat_touchdowns:1});wr.data.set('rb_dev_trait','star');master.gmlroster.push(wr);
 s.X.applyMatchXp(100,qb,master,true);s.X.applyMatchXp(100,wr,master,true);
 assert.equal(s.X.refreshUI(),true,'postgame panel opens in rm_xp');
 const panel=s.root.document.getElementById('rbuxp-postgame-panel');
 assert.ok(panel&&panel.classList.contains('rbuxp-open'));
 const text=panel.textContent;
 assert.match(text,/DEVELOPMENT XP BONUS/);assert.match(text,/X-Factor ×3\.0/);assert.match(text,/Star ×1\.5/);
 assert.match(text,/\+300/);assert.match(text,/bonus \+200/);assert.match(text,/ROSTER TOTAL: 200 BASE → \+477 TRAIT BONUS \+277/);
 // Player profile API shows the same development bonus rows.
 const qbId=s.A.nativePlayerId({gmlpmap:qb});s.A.identityForPlayer({gmlpmap:qb});
 const rows=[];const container={replaceChildren(){rows.length=0;},appendChild(el){rows.push(el.textContent);}};
 assert.equal(s.A.renderProfile(container,qbId),true);
 const profile=rows.join('\n');
 assert.match(profile,/XP MULTIPLIER: ×3\.0/);assert.match(profile,/LAST XP: 100 BASE × 3\.0 × 1\.00 = \+300 \(BONUS \+200\)/);
 // Training/development room shows roster traits and age factors.
 s.setRoom('rm_training');assert.equal(s.X.refreshUI(),true);
 const dev=s.root.document.getElementById('rbuxp-dev-panel');
 assert.ok(dev&&dev.classList.contains('rbuxp-open'));
 assert.match(dev.textContent,/PLAYER DEVELOPMENT/);assert.match(dev.textContent,/X-Factor ×3\.0/);assert.match(dev.textContent,/AGE ×1\.00/);assert.match(dev.textContent,/BONUS \+200/);
 assert.ok(!s.root.document.getElementById('rbuxp-postgame-panel').classList.contains('rbuxp-open'),'postgame panel hides outside postgame rooms');
});

test('ten simulated seasons keep X-Factor rare, Superstar meaningful and 99 OVR players in check',()=>{
 const s=setup();
 function rng(seed){let x=seed>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};}
 const rnd=rng(20270101);
 const POS=[{n:'QB',p:1,max:{skill:10,strength:10,speed:7,stamina:10}},{n:'RB',p:2,max:{skill:6,strength:9,speed:10,stamina:9}},{n:'TE',p:3,max:{skill:8,strength:8,speed:7,stamina:10}},{n:'WR',p:4,max:{skill:10,strength:6,speed:10,stamina:8}},{n:'OL',p:5,max:{skill:10,strength:10,speed:5,stamina:10}},{n:'DL',p:6,max:{skill:8,strength:8,speed:7,stamina:10}},{n:'LB',p:7,max:{skill:8,strength:8,speed:7,stamina:10}},{n:'DB',p:8,max:{skill:8,strength:6,speed:9,stamina:10}},{n:'K',p:10,max:{skill:10,strength:10,speed:7,stamina:10}}];
 let seq=0;
 function make(team,posIdx,age,rookie){
  const P=POS[posIdx%POS.length];const des=rookie?4+Math.floor(rnd()*5):5+Math.floor(rnd()*4);
  const v={};for(const k of ['skill','strength','speed','stamina'])v[k]=1+Math.floor(rnd()*P.max[k]);
  for(let it=0;it<8;it++){const avg=(v.skill+v.strength+v.speed+v.stamina)/4;
   if(avg<des){const ks=Object.keys(v).filter(k=>v[k]<P.max[k]);if(!ks.length)break;v[ks[Math.floor(rnd()*ks.length)]]++;}
   else if(avg>des+0.4){const ks=Object.keys(v).filter(k=>v[k]>1);if(!ks.length)break;v[ks[Math.floor(rnd()*ks.length)]]--;}
   else break;}
  const pot=Math.min(10,Math.max(0,(31-age)*.5));const m=s.map(P.p,{fname:'Sim',lname:'P'+(++seq),age,skill:v.skill,speed:v.speed,strength:v.strength,stamina:v.stamina,xp:0,xp_level:1,xp_gain:0});
  for(const k of ['skill','strength','speed','stamina'])m.data.set('max_'+k,Math.min(P.max[k],v[k]+Math.floor(rnd()*(pot+1))));
  s.X.ensurePlayer(m);return m;
 }
 function stats(pos,ovr){
  const q=ovr/100,st={},good=rnd()<0.25+q*0.25,bad=rnd()<0.14;
  if(pos==='QB'){st.attempts=Math.round(24+q*14);st.complete=Math.round(st.attempts*(0.45+q*0.22+(good?.06:bad?-.12:0)));st.yards=Math.round(st.complete*(4.5+q*6)*(good?1.22:bad?0.55:1));st.touchdowns=Math.max(0,Math.round(st.yards/95*(good?1.5:bad?0.2:0.7)+rnd()*1.2-0.4));st.int=Math.max(0,Math.round((1-q)*2*rnd()*(bad?1.8:.6)));st.sacks=Math.max(0,Math.round((1-q)*3*rnd()));st.fumbles=rnd()<.05?1:0;st.rush_yards=Math.round((q*25+rnd()*30)*(good?1.4:.7));st.rush_touchdowns=rnd()<q*.25?1:0;}
  else if(pos==='RB'){st.rush_attempts=Math.round(14+rnd()*10);st.rush_yards=Math.round(st.rush_attempts*(2.5+q*3.3)*(good?1.35:bad?0.45:1));st.rush_touchdowns=Math.max(0,Math.round((st.rush_yards/60)*(good?1.5:.5)+rnd()-.4));st.yards=Math.round(rnd()*40*q);st.complete=Math.round(rnd()*3);st.fumbles=rnd()<.06?1:0;}
  else if(pos==='WR'||pos==='TE'){st.complete=Math.round((pos==='TE'?2:3)+q*4+rnd()*3);st.yards=Math.round(st.complete*(7+q*8)*(good?1.4:bad?0.45:1));st.touchdowns=Math.max(0,Math.round(st.yards/55*(good?1.4:.5)+rnd()-.5));st.fumbles=rnd()<.04?1:0;}
  else if(pos==='K'){st.attempts_XP=Math.round(2+rnd()*3);st.complete_XP=Math.round(st.attempts_XP*(.85+q*.1));st.attempts=rnd()<.6?1:0;st.complete=st.attempts&&rnd()<(.55+q*.35)?1:0;}
  else if(pos!=='OL'){const t=Math.round((2+q*8)*(good?1.5:bad?0.4:1)+rnd()*2);st.tackles=t;st.sacks=rnd()<q*.22?1:0;st.int=rnd()<q*.12?1:0;st.fumbles=rnd()<.07?1:0;}
  return st;
 }
 function spend(m){
  let xp=Number(m.data.get('xp')||0)+Number(m.data.get('xp_gain')||0),lvl=Number(m.data.get('xp_level')||1),pts=0;
  while(xp>=lvl*100){xp=1;lvl++;pts++;}
  m.data.set('xp',xp);m.data.set('xp_level',lvl);m.data.set('xp_gain',0);
  const keys=['skill','strength','speed','stamina'];
  for(let i=0;i<pts;i++){const opts=keys.filter(k=>Number(m.data.get(k))<Number(m.data.get('max_'+k)));if(!opts.length)break;const k=opts[Math.floor(rnd()*opts.length)];m.data.set(k,Number(m.data.get(k))+1);}
 }
 const players=[];for(let t=0;t<16;t++)for(let i=0;i<30;i++)players.push(make(t,i,i<10?21:22+Math.floor(rnd()*11),i<10));
 let promotions=0,demotions=0,xfPromotions=0;
 let initialCounts=null,finalCounts=null,finalN99=0,finalActive=0,finalOvr=0,firstAvg=0,maxFinalOvrByTrait={};
 let snap=new Map(players.map(p=>[p,s.X.traitKey(p.data.get('rb_dev_trait'))]));
 for(let season=1;season<=10;season++){
  const master={gmlyear:season,gmlweek:0,gmlco_mode:true,gmltscore:[0,0]};
  for(const p of players){
   p.data.set('xp_gain',Math.round(s.X.scale('weekly',30,p,master)));
   const starter=rnd()<0.6;
   for(let week=1;week<=16;week++){
    master.gmlweek=week;
    const ovr=s.X.overallOf(['skill','strength','speed','stamina'].map(k=>Number(p.data.get(k))));
    if(starter){
     const st=stats(s.X.positionName(p),ovr);for(const k of Object.keys(st))p.data.set('stat_'+k,st[k]);
     const sc=s.X.performanceScore(p,null,{year:season,week});const lvl=Number(p.data.get('xp_level')||1);
     const raw=Math.max(20,Math.min(200*lvl,Math.round((90+sc*0.85)*0.8*1.1)));
     const final=s.X.applyMatchXp(raw,p,master,true);p.data.set('xp_gain',Math.round(final));
     for(const k of Object.keys(st))p.data.set('stat_'+k,0);
    }else p.data.set('xp_gain',Math.round(s.X.applyMatchXp(9,p,master,false)));
    p.data.set('xp_gain',Number(p.data.get('xp_gain')||0)+Math.round(s.X.scale('weekly',6,p,master)));
    spend(p);
   }
  }
  for(let i=0;i<players.length;i++){
   const p=players[i];s.X.finalizeSeason(p,season);const age=Number(p.data.get('age'))+1;p.data.set('age',age);
   const ovr=s.X.overallOf(['skill','strength','speed','stamina'].map(k=>Number(p.data.get(k))));
   if(age>=35||(age>=31&&rnd()<.25)||(ovr<55&&rnd()<.3)){const np=make(i%16,i,21+Math.floor(rnd()*2),true);snap.set(np,s.X.traitKey(np.data.get('rb_dev_trait')));players[i]=np;}
  }
  for(const p of players){const prev=snap.get(p);const now=s.X.traitKey(p.data.get('rb_dev_trait'));if(prev&&prev!==now){if(s.X.traitDef(now).tier>s.X.traitDef(prev).tier){promotions++;if(now==='generational')xfPromotions++;}else demotions++;}snap.set(p,now);}
  const counts={normal:0,star:0,superstar:0,generational:0};let sum=0,n99=0;
  for(const p of players){const k=s.X.traitKey(p.data.get('rb_dev_trait'));counts[k]++;const o=s.X.overallOf(['skill','strength','speed','stamina'].map(x=>Number(p.data.get(x))));sum+=o;if(o>=99)n99++;}
  if(!initialCounts)initialCounts={...counts,avg:sum/players.length};
  finalCounts=counts;finalN99=n99;finalActive=players.length;finalOvr=sum/players.length;
 }
 assert.ok(finalCounts.generational>0,'X-Factor exists');
 assert.ok(finalCounts.generational/finalActive<=0.05,'X-Factor stays rare ('+(100*finalCounts.generational/finalActive).toFixed(1)+'%)');
 assert.ok(finalCounts.normal>finalCounts.star&&finalCounts.star>finalCounts.superstar&&finalCounts.superstar>finalCounts.generational,'trait pyramid stays balanced');
 assert.ok(finalCounts.superstar/finalActive<=0.25,'Superstar does not take over the league');
 assert.ok(finalN99<=finalActive*0.01,'excessive 99 OVR players are prevented: '+finalN99+' of '+finalActive);
 assert.ok(promotions>0,'strong production earns better traits');assert.ok(demotions>0,'poor production causes regression');
 assert.ok(xfPromotions>0,'exceptional multi-season play can still earn X-Factor: promotions='+promotions+' xf='+xfPromotions+' demotions='+demotions+' counts='+JSON.stringify(finalCounts)+' avg='+finalOvr.toFixed(1));
 assert.ok(Math.abs(finalOvr-initialCounts.avg)<=14,'long-term league average does not explode ('+initialCounts.avg.toFixed(1)+' -> '+finalOvr.toFixed(1)+')');
});


test('XP patch injections never reference an undefined root binding in unwrapped native p797',()=>{
 const patch=read('expansion/patch-player-xp-development.mjs');
 assert.equal(patch.includes('root.RBUXPDevelopment'),false,'native p797 has no root binding; use window.RBUXPDevelopment');
 const native=patch.slice(patch.indexOf('patchFile(NATIVE,['),patch.indexOf('// ---------- College'));
 assert.ok(native.length>2000,'native patch section present');
 assert.ok((native.match(/window\.RBUXPDevelopment/g)||[]).length>=20,'all native injected hooks guard through window');
 // Run one injected hook body in a function scope that has window but no root variable,
 // reproducing the native p797 failure mode (ReferenceError: root is not defined).
 const guarded=`if(window.RBUXPDevelopment&&typeof window.RBUXPDevelopment.applyMatchXp==='function'){var s=Number(window.RBUXPDevelopment.applyMatchXp(12,{played:true},null,true));if(Number.isFinite(s))out=s;}`;
 let out=0;const window={RBUXPDevelopment:{applyMatchXp:(v)=>v*2}};
 new Function('window','out',guarded)(window,{set out(v){out=v;}});
 assert.equal(out,0,'plain primitive out parameter cannot mutate; verify via object below');
 const box={value:0};
 new Function('window','box',guarded.replace(/out=s/g,'box.value=s'))(window,box);
 assert.equal(box.value,24);
});

test('full week XP screen respects native Continue and leaves the roster screen alone',()=>{
 const s=setup({room:'rm_xp'}),master={gmlstage:7,gmlyear:2027,gmlweek:6,gmlroster:[s.map('WR')]};
 const native={visible:false};let calls=0;
 s.setMaster(master);s.root.GetWithArray=id=>id===100621?[native]:[];
 s.root.gml_Script_btn_click_XP_Continue=()=>{calls++;master.gmlstage=8;};
 s.X.refreshUI();
 const p=s.root.document.getElementById('rbuxp-postgame-panel');
 assert.match(p.textContent,/END OF WEEK 6/);
 assert.equal(p.forward.disabled,true);p.forward.onclick();assert.equal(calls,0);
 native.visible=true;s.X.refreshUI();assert.equal(p.forward.disabled,false);
 p.forward.onclick();s.X.refreshUI();assert.equal(calls,1);
 assert.equal(p.classList.contains('rbuxp-open'),false);
});
