import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('./broadcast-presentation.js',import.meta.url),'utf8');

function setup(options={}){
 const body={children:[],appendChild(n){this.children.push(n);return n;}};
 const element=()=>({
  children:[],style:{},hidden:true,textContent:'',animated:false,
  setAttribute(k,v){this[k]=v;},
  appendChild(n){this.children.push(n);return n;},
  replaceChildren(...nodes){this.children=nodes;this.textContent='';},
  remove(){},
  animate(){this.animated=true;return {cancel(){},finished:Promise.resolve()};}
 });
 let tick=null;
 const c={
  gmlteam:[{name:'Georgia',tla:'UGA',color:'#ba0c2f'},{name:'Georgia Tech',tla:'GT',color:'#9c844a'}],
  gmlteam_score:[options.awayScore??7,options.homeScore??3],
  gmldown:1,gmlpossession:0,gmlstate:2,gmlquarter:1,gmlscorebug:'espn'
 };
 const info=options.simpleScorebug?{visible:false,game:null}:{visible:true,game:null};
 const root={
  innerWidth:options.width||844,innerHeight:options.height||390,
  document:{body,createElement:element,getElementById:()=>null,querySelector:()=>null},
  RBC27:{online:()=>false,controller:()=>c,career:false},
  RBCScorebug:{build:'native',inspect:()=>({...info})},
  matchMedia:()=>({matches:true}),
  setInterval(fn){tick=fn;return 1;},clearInterval(){},addEventListener(){}
 };
 runInNewContext(source,{window:root});
 return {root,c,body,api:root.RBUBroadcastPresentation,tick:()=>tick(),layer:()=>body.children.find(n=>n.id==='rbu-broadcast-presentation')};
}
const text=n=>[n.textContent,...(n.children||[]).flatMap(text)].filter(Boolean).join(' ');

test('Simple scorebug mode still renders the replacement result from the native controller',()=>{
 const s=setup({simpleScorebug:true});
 assert.equal(s.api.nativeAnnouncement(6,'Touchdown!!!','',s.c),true,'native banner must be replaced');
 const layer=s.layer();
 assert.ok(layer&&!layer.hidden,'replacement must be visible in Simple mode');
 assert.match(text(layer),/TOUCHDOWN/);
 assert.match(text(layer),/GEORGIA/);
 s.tick();
 assert.equal(layer.hidden,false,'the polling tick must not hide the replacement when Simple mode clears inspect().game');
});

test('turning scoring graphics off hides the old native result without adding a replacement',()=>{
 const s=setup({simpleScorebug:true});
 s.api.setEnabled(false);
 assert.equal(s.api.nativeAnnouncement(6,'Touchdown!!!','',s.c),true,'the native result message must stay hidden');
 assert.equal(s.layer()?.hidden??true,true,'no scoring layer is shown when the user turned graphics off');
});

test('Low Lag keeps the compact result strap and never falls back to the oversized native banner',()=>{
 const s=setup({simpleScorebug:true});
 s.api.setEnabled(true);
 s.api.setLowLag(true);
 assert.equal(s.api.nativeAnnouncement(6,'Touchdown!!!','',s.c),true);
 const layer=s.layer();
 assert.ok(layer&&!layer.hidden);
 assert.match(layer.textContent||text(layer),/TOUCHDOWN/);
 assert.equal(layer.style.width,'min(80vw,420px)');
 assert.equal(layer.animated,false,'Low Lag must not run scoring animations');
});
