import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

test('college package docks score events above the persistent live scorebug at desktop and narrow widths',()=>{
 for(const width of [1280,480]){
  const el=()=>({style:{},hidden:false,children:[],textContent:'',setAttribute(k,v){this[k]=v},appendChild(n){this.children.push(n)},replaceChildren(...v){this.children=v},remove(){},animate(){this.animated=true}});
  const body=el(),native=el();native.getBoundingClientRect=()=>({left:width*.1,width:width*.8,height:60,bottom:width===1280?680:300});
  const g={away:{code:'UGA',name:'Georgia',color:'#ba0c2f'},home:{code:'GT',name:'Georgia Tech',color:'#9c844a'},awayScore:14,homeScore:10,quarterText:'3rd',clock:'4:18',down:'1st & 10',downPossession:0,scorebug:'espn'};
  const c={gmldown:1,gmlpossession:0,gmlstate:2};const ticks=[];
  const root={innerWidth:width,innerHeight:width===1280?720:320,RBC27:{online:()=>false,controller:()=>c},RBCScorebug:{inspect:()=>({visible:true,game:g})},RBUStatCommentary:{scoringPlay:()=>({side:0,kind:'run',name:'Nate Frazier',yards:42})},document:{body,querySelector:()=>native,createElement:el},setInterval:f=>{ticks.push(f);return ticks.length},clearInterval(){},addEventListener(){},matchMedia:()=>({matches:false})};
  for(const file of ['broadcast-presentation.js','classic-broadcast.js'])runInNewContext(readFileSync(new URL('./'+file,import.meta.url),'utf8'),{window:root});
  ticks.forEach(f=>f());
  const bug=body.children.find(n=>n.id==='rbu-classic-scorebug');
  assert.equal(native.style.opacity,'0');assert.equal(bug.children[1].textContent,'14');assert.equal(bug.children[3].textContent,'10');
  assert.equal(root.RBUBroadcastPresentation.nativeAnnouncement(6,'Touchdown','',c),true);
  const rail=body.children.find(n=>n.id==='rbu-broadcast-presentation');
  const text=n=>[n.textContent,...n.children.flatMap(text)].filter(Boolean).join(' ');
  assert.match(text(rail),/TOUCHDOWN/);assert.match(text(rail),/NATE FRAZIER/);assert.match(text(rail),/42-YARD RUN/);assert.match(text(rail),/\+6/);
  assert.ok(parseFloat(rail.style.top)+parseFloat(rail.style.height)<=parseFloat(bug.style.top));
  assert.ok(parseFloat(rail.style.left)+parseFloat(rail.style.width)<=width);assert.ok(rail.animated);
  assert.equal(root.RBUBroadcastPresentation.current().kind,'td');
  g.awayScore=20;ticks.forEach(f=>f());assert.equal(bug.children[1].textContent,'20');assert.equal(bug.children[3].textContent,'10');
  assert.equal(root.RBUBroadcastPresentation.nativeAnnouncement(8,'Out of bounds','',c),true);assert.match(text(rail),/OUT OF BOUNDS/);assert.ok(parseFloat(rail.style.height)<40);
  root.RBUBroadcastPresentation.setEnabled(false);assert.equal(rail.hidden,true);
  root.RBUClassicBroadcast.setStyle('classic-1990s');ticks.forEach(f=>f());assert.equal(bug.children[1].textContent,'20');
 }
});
test('college pregame selects actual roster players without fabricated historical statistics',()=>{
 const root={RBC27:{},ds_map_exists:(m,k)=>!!m&&Object.hasOwn(m,k),ds_map_find_value:(m,k)=>m[k],setInterval:()=>1,clearInterval(){},addEventListener(){}};
 runInNewContext(readFileSync(new URL('./pregame.js',import.meta.url),'utf8'),{window:root});
 const qb={fname:'Actual',lname:'Quarterback',position:1,face_x:4},rb={fname:'Actual',lname:'Runner',position:2},db={fname:'Actual',lname:'Defender',position:8};
 const api=root.RBUPregame;
 assert.equal(api.featured([rb,qb,db]).n,'Actual Quarterback');
 assert.equal(api.featured([rb,qb,db]).fields[0][0],'POSITION');
 assert.equal(api.featured([]),null);
 assert.deepEqual(Array.from(api.personnel([db,qb,rb],false),p=>p.name),['Actual Quarterback','Actual Runner']);
 assert.deepEqual(Array.from(api.personnel([db,qb,rb],true),p=>p.name),['Actual Defender']);
});


test('modern network variants have distinct score geometry, live scores and native restoration',()=>{
 const el=()=>({style:{},hidden:false,children:[],textContent:'',setAttribute(k,v){this[k]=v},appendChild(n){this.children.push(n)},replaceChildren(...v){this.children=v},remove(){},animate(){}});
 const body=el(),native=el();native.getBoundingClientRect=()=>({left:100,width:700,height:50,bottom:640});
 const g={away:{code:'UGA',name:'Georgia',color:'#ba0c2f'},home:{code:'GT',name:'Georgia Tech',color:'#9c844a'},awayScore:14,homeScore:10,quarterText:'3rd',clock:'4:18',down:'1st & 10',downPossession:0,scorebug:'espn'};
 const ticks=[],root={innerWidth:1000,innerHeight:700,RBC27:{online:()=>false},RBCScorebug:{inspect:()=>({visible:true,game:g})},document:{body,querySelector:()=>native,createElement:el},setInterval:f=>{ticks.push(f);return ticks.length},clearInterval(){},addEventListener(){},matchMedia:()=>({matches:true})};
 for(const file of ['broadcast-presentation.js','classic-broadcast.js'])runInNewContext(readFileSync(new URL('./'+file,import.meta.url),'utf8'),{window:root});
 const paint=()=>ticks.forEach(f=>f());paint();
 const bug=body.children.find(n=>n.id==='rbu-classic-scorebug');
 assert.equal(bug.style.gridTemplateRows,'36% 64%');const old=bug.style.background;g.downPossession=1;paint();assert.notEqual(bug.style.background,old);
 for(const style of ['fox','cbs','nbc','nfltnf','tnt','cw','abc','cfp','sec-style','big-ten-style','acc-style','nflespn','nflfox','nflnbc','nflnetflix','usa','flosports','swactv','classic-1990s','classic-2000s','classic-2010s']){
  root.RBUClassicBroadcast.setStyle(style);paint();assert.equal(bug.children[1].textContent,'14');assert.equal(bug.children[3].textContent,'10');assert.equal(native.style.opacity,'0');
  if(style==='fox')assert.equal(bug.style.gridTemplateRows,'68% 32%');
  if(style==='nfltnf')assert.match(bug.style.clipPath,/polygon/);
  if(style==='cw'){assert.equal(bug['data-layout'],'cw-condensed');assert.equal(bug.children[6].textContent,'CW');assert.equal(bug.children[6].style.color,'#ff5a12');}
  if(style==='tnt')assert.equal(bug.style.borderRadius,'30px');
 }
});
