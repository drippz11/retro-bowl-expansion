/* Offseason Calendar: college and professional offseason events. */
(function(root){
 'use strict';
 if(root.RBUOffseasonCalendar)return;
 const KEY='rbe-offseason-v1';
 const COLLEGE_EVENTS=['Coaching Carousel','Transfer Portal','Recruiting','National Signing Day','Spring Practice','Spring Game','Summer Training','Fall Camp','Position Battles','Depth Chart Decisions'];
 const PRO_EVENTS=['Coaching Changes','Contract Decisions','Free Agency','Draft Combine','NFL Draft','Rookie Minicamp','Training Camp','Preseason','Roster Cuts'];
 let state={season:2026,phase:'season',events:[],currentEvent:0,isCollege:true};
 try{const saved=JSON.parse(root.localStorage.getItem(KEY));if(saved&&typeof saved==='object')Object.assign(state,saved);}catch(_){}
 function save(){try{root.localStorage.setItem(KEY,JSON.stringify(state));}catch(_){}}
 function startOffseason(isCollege){
  state.phase='offseason';state.isCollege=isCollege;state.events=isCollege?COLLEGE_EVENTS:PRO_EVENTS;state.currentEvent=0;state.events=state.events.map(e=>({name:e,status:'pending',completed:false}));save();
 }
 function completeEvent(index){
  if(index<0||index>=state.events.length)return {ok:false,error:'Invalid event'};
  state.events[index].status='completed';state.events[index].completed=true;state.currentEvent=Math.min(state.currentEvent+1,state.events.length-1);save();return {ok:true};
 }
 function advanceToNext(){
  if(state.currentEvent<state.events.length-1){state.currentEvent++;save();return {ok:true,next:state.events[state.currentEvent].name};}
  state.phase='season';save();return {ok:true,next:'Season Start'};
 }
 function getProgress(){return {completed:state.events.filter(e=>e.completed).length,total:state.events.length,percent:Math.round(state.events.filter(e=>e.completed).length/state.events.length*100)};}
 function injectCSS(doc){
  if(doc.getElementById('rbe-os-css'))return;
  const st=doc.createElement('style');st.id='rbe-os-css';
  st.textContent='.rbe-os-panel{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9999;background:#0b1731f2;border:3px solid #edf1fa;box-shadow:8px 8px 0 #030611;padding:12px;font:11px RBUBoot,monospace;color:#f5f8ff;max-width:600px;width:90%;max-height:80vh;overflow:auto}.rbe-os-panel h2{margin:0 0 8px;color:#ffdc8a;font-size:14px}.rbe-os-list{display:grid;gap:4px;margin:8px 0}.rbe-os-item{display:flex;justify-content:space-between;padding:6px 8px;background:#1a2a48;border:2px solid #526a97;font-size:10px}.rbe-os-item.done{opacity:.5;text-decoration:line-through}.rbe-os-item.current{border-color:#ffdc8a;background:#2a3a58}.rbe-os-btns{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.rbe-os-btns button{font:10px RBUBoot,monospace;border:2px solid #edf1fa;border-radius:0;background:linear-gradient(#31436e,#192442);color:#fff;padding:6px 10px;min-height:28px;cursor:pointer;text-transform:uppercase}.rbe-os-btns button.primary{background:linear-gradient(#ffe9ad,#e8bd62);color:#151326;border-color:#fff6d8}';
  doc.head.appendChild(st);
 }
 let panel=null;
 function close(){if(panel){panel.remove();panel=null;}}
 function show(){
  if(!doc?.body)return false;
  if(panel){panel.remove();panel=null;}
  injectCSS(doc);
  if(!state.events.length)startOffseason(true);
  const p=panel=doc.createElement('div');p.className='rbe-os-panel';
  const prog=getProgress();
  p.innerHTML='<h2>OFFSEASON CALENDAR — SEASON '+state.season+'</h2><div style="font-size:10px;color:#c6d3ea;margin-bottom:8px">'+(state.isCollege?'COLLEGE':'PROFESSIONAL')+' • '+prog.completed+'/'+prog.total+' events • '+prog.percent+'% complete</div>';
  const list=doc.createElement('div');list.className='rbe-os-list';
  state.events.forEach((e,i)=>{
   const item=doc.createElement('div');item.className='rbe-os-item'+(e.completed?' done':'')+(i===state.currentEvent?' current':'');
   item.innerHTML='<span>'+e.name+'</span><span>'+(e.completed?'✓ DONE':i===state.currentEvent?'CURRENT':'PENDING')+'</span>';
   list.appendChild(item);
  });
  p.appendChild(list);
  const btns=doc.createElement('div');btns.className='rbe-os-btns';
  const comp=doc.createElement('button');comp.className='primary';comp.textContent='COMPLETE EVENT';comp.onclick=()=>{completeEvent(state.currentEvent);show();};btns.appendChild(comp);
  const adv=doc.createElement('button');adv.textContent='NEXT EVENT';adv.onclick=()=>{advanceToNext();show();};btns.appendChild(adv);
  const toggle=doc.createElement('button');toggle.textContent=state.isCollege?'SWITCH TO PRO':'SWITCH TO COLLEGE';toggle.onclick=()=>{startOffseason(!state.isCollege);show();};btns.appendChild(toggle);
  const closeBtn=doc.createElement('button');closeBtn.textContent='CLOSE';closeBtn.onclick=close;btns.appendChild(closeBtn);
  p.appendChild(btns);
  doc.body.appendChild(p);
  return true;
 }
 function toggle(){if(panel)close();else show();}
 root.RBUOffseasonCalendar={show,close,toggle,state,startOffseason,completeEvent,advanceToNext,getProgress,COLLEGE_EVENTS,PRO_EVENTS};
})(window);