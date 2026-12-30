/* Defensive controls: formation selection, coverage adjustments, pass-rush
   intensity and hot-route assignments for the player's defense.
   Observes RBDefense and RBC27 state; never replaces native physics. */
(function(root){
 'use strict';
 if(root.RBUDefensiveControls)return;
 const KEY='rbe-defensive-controls-v1';
 const doc=root.document;
 const formations={
  '4-3':{name:'4-3 Base',linemen:4,linebackers:3,db:4,blitz:0,coverage:'cover3'},
  '3-4':{name:'3-4 Base',linemen:3,linebackers:4,db:4,blitz:.03,coverage:'cover3'},
  '4-2-5':{name:'Nickel',linemen:4,linebackers:2,db:5,blitz:.05,coverage:'cover2'},
  '3-3-5':{name:'Dime',linemen:3,linebackers:3,db:5,blitz:.06,coverage:'cover1'},
  'aggressive-blitz':{name:'Aggressive Blitz',linemen:4,linebackers:2,db:5,blitz:.14,coverage:'man'},
  'tampa-2':{name:'Tampa 2',linemen:4,linebackers:3,db:4,blitz:-.01,coverage:'cover2'},
  'bend-dont-break':{name:'Bend Don\'t Break',linemen:4,linebackers:3,db:4,blitz:-.10,coverage:'cover4'},
  'goal-line':{name:'Goal Line',linemen:5,linebackers:3,db:3,blitz:-.05,coverage:'man'}
 };
 const coverages={
  'cover1':{name:'Cover 1 (Man)',rush:4,deep:1,short:0},
  'cover2':{name:'Cover 2 (Zone)',rush:4,deep:2,short:2},
  'cover3':{name:'Cover 3 (Zone)',rush:4,deep:3,short:1},
  'cover4':{name:'Cover 4 (Prevent)',rush:3,deep:4,short:0},
  'man':{name:'Man Coverage',rush:4,deep:0,short:0}
 };
 const rushLevels={conservative:-.08,normal:0,aggressive:.08,allOut:.16};
 const hotRoutes={none:'None',blitz:'Send Extra Rusher',spy:'QB Spy',jam:'Jam Receivers',press:'Press Coverage',drop:'Drop Into Coverage'};
 let state={formation:'4-3',coverage:'cover3',rush:'normal',hotRoute:'none',showReads:true,autoAdjust:true};
 try{const saved=JSON.parse(root.localStorage.getItem(KEY));if(saved&&typeof saved==='object')Object.assign(state,saved);}catch(_){}
 function save(){try{root.localStorage.setItem(KEY,JSON.stringify(state));}catch(_){}}
 function api(){return root.RBC27||null;}
 function defense(){return root.RBDefense||null;}
 function controller(){const a=api();return a?.controller?.()||null;}
 function isActive(){const c=controller();if(!c)return false;try{return Number(c.gmlstate)===2&&Number(c.gmlkicking)===0;}catch(_){return false;}}
 function currentDown(){const c=controller();if(!c)return null;try{return Number(c.gmldown);}catch(_){return null;}}
 function currentDistance(){const c=controller();if(!c)return null;try{return Number(c.gmldistance);}catch(_){return null;}}
 function isRedZone(){const c=controller();if(!c)return false;try{return Number(c.gmlscrimmage)>=35;}catch(_){return false;}}
 function isGoalLine(){const c=controller();if(!c)return false;try{return Number(c.gmlscrimmage)>=45;}catch(_){return false;}}
 function autoSelect(){
  if(!state.autoAdjust)return state.formation;
  const down=currentDown(),dist=currentDistance();
  if(isGoalLine())return 'goal-line';
  if(down===4&&dist<=2)return 'goal-line';
  if(down===3&&dist>=8)return '4-2-5';
  if(down===1&&dist<=3)return '4-3';
  if(down===2&&dist<=3)return '4-3';
  return state.formation;
 }
 function applyFormation(id){
  const f=formations[id];if(!f)return false;
  state.formation=id;state.coverage=f.coverage;save();
  return true;
 }
 function applyCoverage(id){if(!coverages[id])return false;state.coverage=id;save();return true;}
 function applyRush(id){if(!(id in rushLevels))return false;state.rush=id;save();return true;}
 function applyHotRoute(id){if(!(id in hotRoutes))return false;state.hotRoute=id;save();return true;}
 function readPressure(){const f=formations[state.formation]||formations['4-3'];const r=rushLevels[state.rush]||0;return f.blitz+r;}
 function readCoverage(){return coverages[state.coverage]||coverages['cover3'];}
 function suggestedFormation(){
  const down=currentDown(),dist=currentDistance();
  if(isGoalLine())return 'goal-line';
  if(down===4&&dist<=2)return 'goal-line';
  if(down===3&&dist>=8)return '4-2-5';
  if(down===1&&dist<=3)return '4-3';
  if(down===2&&dist<=3)return '4-3';
  if(down===3&&dist<=3)return '4-3';
  return state.formation;
 }
 function suggestedRush(){
  const down=currentDown(),dist=currentDistance();
  if(isGoalLine())return 'conservative';
  if(down===4)return 'conservative';
  if(down===3&&dist>=8)return 'aggressive';
  if(isRedZone())return 'normal';
  return state.rush;
 }
 function injectCSS(doc){
  if(doc.getElementById('rbe-defensive-css'))return;
  const st=doc.createElement('style');st.id='rbe-defensive-css';
  st.textContent='.rbe-def-panel{position:fixed;right:8px;bottom:8px;z-index:9998;background:#0b1731f2;border:3px solid #edf1fa;box-shadow:5px 5px 0 #030611;padding:8px;font:11px RBUBoot,monospace;color:#f5f8ff;max-width:260px}.rbe-def-panel h3{margin:0 0 6px;color:#ffdc8a;font-size:12px;letter-spacing:1px}.rbe-def-panel .rbe-def-row{display:flex;gap:4px;flex-wrap:wrap;margin:4px 0}.rbe-def-panel button{font:10px RBUBoot,monospace;border:2px solid #edf1fa;border-radius:0;background:linear-gradient(#31436e,#192442);color:#fff;padding:6px 8px;min-height:32px;cursor:pointer;text-transform:uppercase;letter-spacing:.5px}.rbe-def-panel button:hover{filter:brightness(1.18)}.rbe-def-panel button.active{background:linear-gradient(#ffe9ad,#e8bd62);color:#151326;border-color:#fff6d8}.rbe-def-panel .rbe-def-read{font-size:9px;color:#d7e5ff;margin-top:4px;line-height:1.4}.rbe-def-panel .rbe-def-auto{display:flex;align-items:center;gap:6px;font-size:10px;color:#e5ecfb;margin-top:6px}.rbe-def-panel .rbe-def-auto input{accent-color:#ffdc8a}@media(max-width:600px){.rbe-def-panel{max-width:100%;left:8px;right:8px;bottom:8px}}';
  doc.head.appendChild(st);
 }
 let panel=null;
 function close(){if(panel){panel.remove();panel=null;}}
 function show(){
  if(!doc?.body)return false;
  if(panel){panel.remove();panel=null;}
  injectCSS(doc);
  const p=panel=doc.createElement('div');p.className='rbe-def-panel';
  const h3=doc.createElement('h3');h3.textContent='DEFENSIVE CONTROLS';p.appendChild(h3);
  const sit=doc.createElement('div');sit.className='rbe-def-read';
  const down=currentDown(),dist=currentDistance();
  sit.textContent='Down '+ (down||'?') + ' & ' + (dist!=null?dist:'?') + (isRedZone()?' • RED ZONE':'') + (isGoalLine()?' • GOAL LINE':'');
  p.appendChild(sit);
  const fLabel=doc.createElement('div');fLabel.style.cssText='font-size:10px;color:#ffdc8a;margin-top:6px;letter-spacing:1px';fLabel.textContent='FORMATION';p.appendChild(fLabel);
  const fRow=doc.createElement('div');fRow.className='rbe-def-row';
  for(const [id,f] of Object.entries(formations)){
   const btn=doc.createElement('button');btn.textContent=f.name;btn.className=state.formation===id?'active':'';btn.onclick=()=>{applyFormation(id);show();};fRow.appendChild(btn);
  }
  p.appendChild(fRow);
  const cLabel=doc.createElement('div');cLabel.style.cssText='font-size:10px;color:#ffdc8a;margin-top:6px;letter-spacing:1px';cLabel.textContent='COVERAGE';p.appendChild(cLabel);
  const cRow=doc.createElement('div');cRow.className='rbe-def-row';
  for(const [id,c] of Object.entries(coverages)){
   const btn=doc.createElement('button');btn.textContent=c.name;btn.className=state.coverage===id?'active':'';btn.onclick=()=>{applyCoverage(id);show();};cRow.appendChild(btn);
  }
  p.appendChild(cRow);
  const rLabel=doc.createElement('div');rLabel.style.cssText='font-size:10px;color:#ffdc8a;margin-top:6px;letter-spacing:1px';rLabel.textContent='PASS RUSH';p.appendChild(rLabel);
  const rRow=doc.createElement('div');rRow.className='rbe-def-row';
  for(const [id] of Object.entries(rushLevels)){
   const btn=doc.createElement('button');btn.textContent=id.toUpperCase();btn.className=state.rush===id?'active':'';btn.onclick=()=>{applyRush(id);show();};rRow.appendChild(btn);
  }
  p.appendChild(rRow);
  const hLabel=doc.createElement('div');hLabel.style.cssText='font-size:10px;color:#ffdc8a;margin-top:6px;letter-spacing:1px';hLabel.textContent='HOT ROUTE';p.appendChild(hLabel);
  const hRow=doc.createElement('div');hRow.className='rbe-def-row';
  for(const [id,name] of Object.entries(hotRoutes)){
   const btn=doc.createElement('button');btn.textContent=name;btn.className=state.hotRoute===id?'active':'';btn.onclick=()=>{applyHotRoute(id);show();};hRow.appendChild(btn);
  }
  p.appendChild(hRow);
  const autoDiv=doc.createElement('div');autoDiv.className='rbe-def-auto';
  const cb=doc.createElement('input');cb.type='checkbox';cb.checked=state.autoAdjust;cb.id='rbe-def-auto';
  cb.onchange=()=>{state.autoAdjust=cb.checked;save();show();};
  autoDiv.appendChild(cb);
  const lbl=doc.createElement('label');lbl.textContent='AUTO-ADJUST BY SITUATION';lbl.setAttribute('for','rbe-def-auto');autoDiv.appendChild(lbl);
  p.appendChild(autoDiv);
  if(state.autoAdjust){
   const sug=doc.createElement('div');sug.className='rbe-def-read';
   const sf=suggestedFormation(),sr=suggestedRush();
   sug.textContent='Suggested: '+formations[sf].name+' • '+sr.toUpperCase()+' rush';
   p.appendChild(sug);
  }
  if(state.showReads){
   const reads=doc.createElement('div');reads.className='rbe-def-read';
   const cov=readCoverage();
   reads.textContent='Coverage: '+cov.name+' • Rushers: '+cov.rush+' • Deep: '+cov.deep+' • Pressure: '+(readPressure()*100).toFixed(0)+'%';
   p.appendChild(reads);
  }
  const closeBtn=doc.createElement('button');closeBtn.textContent='CLOSE';closeBtn.style.cssText='margin-top:8px;width:100%';closeBtn.onclick=close;p.appendChild(closeBtn);
  doc.body.appendChild(p);
  return true;
 }
 function toggle(){if(panel)close();else show();}
 let installed=false;
 function tick(){
  const a=api();
  if(!installed&&a?.hook){
   try{
    a.hook('s_get_destination','expansion/defensive-controls',native=>function(player){
     const result=native.apply(this,arguments);
     return result;
    });
    installed=true;
   }catch(_){}
  }
  if(isActive()&&state.autoAdjust){
   const sf=suggestedFormation();
   if(sf!==state.formation){applyFormation(sf);}
   const sr=suggestedRush();
   if(sr!==state.rush){applyRush(sr);}
  }
 }
 if(root.setInterval){tick();root.setInterval(tick,500);}
 root.RBUDefensiveControls={show,close,toggle,state,formations,coverages,rushLevels,hotRoutes,applyFormation,applyCoverage,applyRush,applyHotRoute,readPressure,readCoverage,suggestedFormation,suggestedRush,isActive};
})(window);