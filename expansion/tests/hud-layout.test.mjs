import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');

test('ticker bottom offset keeps a gap above the broadcast scorebug and a separate strip',()=>{
 const root={document:undefined,setInterval:()=>1,clearInterval(){},addEventListener(){}};
 vm.runInNewContext(read('coach-dashboard.js'),{window:root,console});
 const f=root.RBECoachDashboard.tickerBottomOffset;
 const bug={top:636,height:84,bottom:720};
 const bottom=f(720,bug,4);
 assert.equal(bottom,88); // 84px scorebug height + 4px gap
 const tickerHeight=26; // rendered strip with borders and line-height
 const tickerTop=720-bottom-tickerHeight,tickerBottom=720-bottom;
 assert.ok(tickerBottom<=bug.top-4,'ticker bottom edge must stay above the scorebug with a gap');
 assert.ok(tickerTop<bug.top,'ticker must occupy its own band, not the scorebug band');
 assert.equal(f(720,null,4),0);
 // The ticker CSS is a separate fixed element with lower z-order and bottom driven by the helper.
 const source=read('coach-dashboard.js');
 assert.match(source,/ticker\.style\.bottom=tickerBottomOffset\(root\.innerHeight,bug,4\)/);
 assert.match(source,/z-index:28/);
 assert.doesNotMatch(source,/ticker\.style\.bottom=0/);
});

test('playbook banner sits in the top-left safe area and never over the centered pause control',()=>{
 const source=read('ryan-playbook.js');
 const css=source.match(/'#rbc-play-btn\{[^']+\}/)?.[0]||'';
 assert.match(css,/left:calc\(env\(safe-area-inset-left,0px\) \+ 10px\)/);
 assert.match(css,/top:calc\(env\(safe-area-inset-top,0px\) \+ 8px\)/);
 assert.match(css,/transform:none/);
 assert.doesNotMatch(css,/left:50%/);
 assert.match(css,/height:32px/);
});

test('quarterback stat strip renders a readable dark plate for ESPN and other broadcast styles',()=>{
 const map=new Map();
 function El(id){
  const e={id:id||'',children:[],style:{},attrs:{},hidden:false,textContent:'',title:'',
   setAttribute(k,v){this.attrs[k]=v;},getAttribute(k){return this.attrs[k];},
   appendChild(c){this.children.push(c);if(c.id)map.set(c.id,c);return c;},
   remove(){if(this.id)map.delete(this.id);},
   getBoundingClientRect(){return this._rect||{left:0,top:0,width:0,height:0,right:0,bottom:0};}};
  return e;
 }
 const body=El('body'),canvas=El('canvas'),scorebug=El('rbc-scorebug'),banner=El('rbc-play-btn');
 canvas._rect={left:0,top:0,width:1280,height:720,right:1280,bottom:720};
 scorebug._rect={left:268,top:636,width:744,height:84,right:1012,bottom:720};
 banner._rect={left:10,top:8,width:160,height:32,right:170,bottom:40};
 map.set('canvas',canvas);map.set('rbc-scorebug',scorebug);map.set('rbc-play-btn',banner);
 body.appendChild(canvas);body.appendChild(scorebug);body.appendChild(banner);
 const doc={body,hidden:false,createElement:()=>El(''),getElementById:id=>map.get(id)||null};
 const root={
  document:doc,innerWidth:1280,innerHeight:720,setInterval:()=>1,clearInterval(){},addEventListener(){},
  performance:{now:()=>1},
  getComputedStyle:el=>({display:el.hidden?'none':'block',visibility:'visible',opacity:'1',paddingTop:'0px',paddingRight:'0px',paddingBottom:'0px',paddingLeft:'0px'}),
  RBCScorebug:{inspect:()=>({visible:true,game:{scorebug:'espn'}})},
  RBC27:{online:()=>false,controller:()=>({gmlscorebug:'espn'})},
  RBUPregame:{active:()=>false},RBUAbilitySettings:{get:()=>({enabled:false})}
 };
 vm.runInNewContext(read('player-stat-strip.js'),{window:root,console});
 const ok=root.RBUPlayerStats.capture({gmlscorebug:'espn'},{gmloffense:true},'QB','12/18 180 YDS',false);
 assert.equal(ok,true);
 const label=body.children.at(-1);
 assert.equal(label.style.display,'flex');
 assert.equal(label.style.visibility,'visible');
 assert.match(label.style.background,/rgba\(11,19,31/);
 assert.match(label.textContent,/QB\s+12\/18 180 YDS/);
 assert.equal(Number.parseFloat(label.style.fontSize)>=9,true);
 assert.equal(Number.parseFloat(label.style.top)>=48,true,'strip must sit below the playbook banner/pause band');
 assert.match(label.style.left,/^6px$/);
 assert.ok(Number.parseFloat(label.style.width)<=Math.min(1280*.54,560));
 assert.ok(Number.parseFloat(label.style.width)>=140);
 // The same readable plate also covers classic/native broadcast styles.
 const ok2=root.RBUPlayerStats.capture({gmlscorebug:'nflfox'}, {gmloffense:false},'LB','5 TKL',false);
 assert.equal(ok2,true);
 const defLabel=body.children.at(-1);
 assert.equal(defLabel.style.display,'flex');
 assert.match(defLabel.style.borderRight,/ff4655/);
 // Mobile landscape with a wide scorebug: the strip stays in the top band
 // instead of hiding, and fits the available width.
 root.innerWidth=844;root.innerHeight=390;
 scorebug._rect={left:50,top:306,width:744,height:84,right:794,bottom:390};
 banner._rect={left:10,top:8,width:173,height:32,right:183,bottom:40};
 assert.equal(root.RBUPlayerStats.capture({gmlscorebug:'espn'},{gmloffense:true},'QB','12/18 180 YDS',false),true);
 assert.equal(label.style.display,'flex');assert.equal(label.style.visibility,'visible');
 assert.ok(Number.parseFloat(label.style.top)>=48);
 assert.ok(Number.parseFloat(label.style.width)<=Math.ceil(844*.54));
 // A very narrow field can clip the strip, but never hides it behind native text.
 root.innerWidth=600;root.innerHeight=720;
 scorebug._rect={left:200,top:636,width:300,height:50,right:500,bottom:686};
 assert.equal(root.RBUPlayerStats.capture({gmlscorebug:'espn'},{gmloffense:true},'QB','12/18 180 YDS',false),true);
 assert.equal(label.style.display,'flex');
});

test('Change Play position avoids eligible receivers and stays in the mobile safe area',()=>{
 const map=new Map();
 function El(id){return {id:id||'',style:{},hidden:false,children:[],appendChild(c){this.children.push(c);if(c.id)map.set(c.id,c);return c;},remove(){if(this.id)map.delete(this.id);},getBoundingClientRect(){return this._rect||{left:0,top:0,width:0,height:0,right:0,bottom:0};}};}
 const body=El('body'),canvas=El('canvas'),scorebug=El('rbc-scorebug'),probe=El('probe');
 canvas._rect={left:0,top:0,width:1280,height:720,right:1280,bottom:720};
 scorebug._rect={left:268,top:636,width:744,height:84,right:1012,bottom:720};
 map.set('canvas',canvas);map.set('rbc-scorebug',scorebug);body.appendChild(canvas);body.appendChild(scorebug);
 const doc={body,hidden:false,createElement:()=>El(''),getElementById:id=>map.get(id)||null};
 const receivers=[];
 const root={
  document:doc,innerWidth:1280,innerHeight:720,setInterval:()=>1,clearInterval(){},addEventListener(){},
  getComputedStyle:()=>({display:'block',visibility:'visible',opacity:'1',paddingTop:'0px',paddingRight:'0px',paddingBottom:'0px',paddingLeft:'0px'}),
  display_get_gui_width:()=>480,display_get_gui_height:()=>270,
  g_pBuiltIn:{view_camera:[{x:0,y:0,w:1280,h:720}],view_current:0},
  camera_get_view_x:vc=>vc.x,camera_get_view_y:vc=>vc.y,camera_get_view_width:vc=>vc.w,camera_get_view_height:vc=>vc.h,
  YYASSET_REF:id=>id,GetWithArray:key=>key===0x6c?receivers:[]
 };
 vm.runInNewContext(read('player-stat-strip.js'),{window:root,console});
 const api=root.RBUPlayerStats,inst={sprite_width:97,sprite_height:34};
 const overlap=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
 // No receivers: top-right corner (inside GUI, below safe top).
 let pos=api.audiblePosition(inst);
 assert.equal(pos.zone,'top-right');assert.equal(pos.x,480-97-6);assert.equal(pos.y,4);
 // Receiver at the top-right: the button moves to the next clear corner.
 receivers.push({gmlposition:4,gmloffense:true,gmldead:false,x:1067,y:80});
 pos=api.audiblePosition(inst);
 assert.equal(pos.zone,'top-left-lower');
 assert.equal(overlap({x:pos.x,y:pos.y,w:pos.w,h:pos.h},{x:388,y:-4,w:24,h:42}),0);
 // Both top corners covered: use the bottom-right corner above the scorebug.
 receivers.push({gmlposition:4,gmloffense:true,gmldead:false,x:133,y:160});
 pos=api.audiblePosition(inst);
 assert.equal(pos.zone,'bottom-right');
 assert.equal(overlap({x:pos.x,y:pos.y,w:pos.w,h:pos.h},{x:388,y:-4,w:24,h:42}),0);
 assert.equal(overlap({x:pos.x,y:pos.y,w:pos.w,h:pos.h},{x:38,y:26,w:24,h:42}),0);
 // Stays inside the GUI safe box and above the scorebug band.
 assert.ok(pos.x>=0&&pos.y>=0&&pos.x+pos.w<=480&&pos.y+pos.h<=270);
 const scorebugTopGui=(636-0)/720*270;
 assert.ok(pos.y+pos.h<=scorebugTopGui-2,'button must stay above the scorebug');
 // Live X-Factor panels occupy the band above the scorebug on both sides;
 // bottom-right must move above their top edge even when both top corners are covered.
 const panel={getBoundingClientRect:()=>({left:92,top:504,width:458,height:124,right:550,bottom:628})};
 doc.querySelectorAll=sel=>/rbuxf-panel/.test(sel)?[panel]:[];
 pos=api.audiblePosition(inst);
 assert.equal(pos.zone,'bottom-right');
 assert.ok(pos.y+pos.h<=(504-0)/720*270-2,'button must stay above the X-Factor panels');
 // apply helper writes native instance x/y for draw and hit testing.
 assert.equal(api.placeAudible(inst),true);assert.equal(inst.x,pos.x);assert.equal(inst.y,pos.y);assert.equal(inst.rbuxAudibleZone,pos.zone);
});
