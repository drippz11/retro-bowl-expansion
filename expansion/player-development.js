/* Player Development & Personalities: leadership, loyalty, competitiveness,
   work ethic, confidence, ambition, morale, team chemistry, development potential. */
(function(root){
 'use strict';
 if(root.RBUPlayerDevelopment)return;
 const KEY='rbe-player-dev-v1';
 let state={players:{},teamChemistry:50,season:2026};
 try{const saved=JSON.parse(root.localStorage.getItem(KEY));if(saved&&typeof saved==='object')Object.assign(state,saved);}catch(_){}
 function save(){try{root.localStorage.setItem(KEY,JSON.stringify(state));}catch(_){}}
 const TRAITS=['leadership','loyalty','competitiveness','workEthic','confidence','ambition','morale'];
 const DEV_PATHS=['breakout','bust','lateBloomer','steady','star','rolePlayer'];
 function generateTraits(pid){
  if(state.players[pid])return state.players[pid];
  const p={};
  for(const t of TRAITS)p[t]=Math.floor(Math.random()*100);
  p.developmentPotential=Math.floor(Math.random()*100);
  p.devPath=DEV_PATHS[Math.floor(Math.random()*DEV_PATHS.length)];
  p.age=20+Math.floor(Math.random()*15);
  p.injuries=0;
  p.playingTime=50;
  p.coachRating=50;
  state.players[pid]=p;
  save();return p;
 }
 function updateDevelopment(pid,context){
  const p=generateTraits(pid);
  const {playingTime=50,coaching=50,performance=50,injury=false}=context||{};
  p.playingTime=playingTime;p.coachRating=coaching;
  if(injury)p.injuries++;
  let growth=p.developmentPotential*0.01;
  if(p.workEthic>70)growth*=1.5;
  if(p.coachRating>70)growth*=1.2;
  if(playingTime>70)growth*=1.3;
  if(p.injuries>2)growth*=0.7;
  if(p.devPath==='breakout'&&Math.random()<0.1)growth*=2;
  if(p.devPath==='bust'&&Math.random()<0.15)growth*=0.3;
  p.developmentPotential=Math.min(100,Math.max(0,p.developmentPotential+Math.round(growth)));
  p.morale=Math.max(0,Math.min(100,p.morale+Math.round((performance-50)/5)));
  p.confidence=Math.max(0,Math.min(100,p.confidence+Math.round((performance-50)/3)));
  save();return p;
 }
 function teamChemistry(players){
  const avg=players.reduce((s,p)=>s+generateTraits(p.id).morale,0)/Math.max(1,players.length);
  state.teamChemistry=Math.round(avg);
  save();return state.teamChemistry;
 }
 function getTransferRisk(pid){
  const p=generateTraits(pid);
  let risk=0;
  if(p.playingTime<30)risk+=30;
  if(p.morale<40)risk+=20;
  if(p.ambition>70)risk+=15;
  if(p.loyalty<30)risk+=20;
  return Math.min(100,risk);
 }
 function injectCSS(doc){
  if(doc.getElementById('rbe-pd-css'))return;
  const st=doc.createElement('style');st.id='rbe-pd-css';
  st.textContent='.rbe-pd-panel{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9999;background:#0b1731f2;border:3px solid #edf1fa;box-shadow:8px 8px 0 #030611;padding:12px;font:11px RBUBoot,monospace;color:#f5f8ff;max-width:500px;width:90%;max-height:80vh;overflow:auto}.rbe-pd-panel h2{margin:0 0 8px;color:#ffdc8a;font-size:14px}.rbe-pd-row{display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid #1a2a48;font-size:10px}.rbe-pd-row .label{color:#c6d3ea}.rbe-pd-row .val{color:#ffdc8a;font-weight:900}.rbe-pd-btns{display:flex;gap:6px;margin-top:8px}.rbe-pd-btns button{font:10px RBUBoot,monospace;border:2px solid #edf1fa;border-radius:0;background:linear-gradient(#31436e,#192442);color:#fff;padding:6px 10px;min-height:28px;cursor:pointer;text-transform:uppercase}.rbe-pd-btns button.primary{background:linear-gradient(#ffe9ad,#e8bd62);color:#151326;border-color:#fff6d8}';
  doc.head.appendChild(st);
 }
 let panel=null;
 function close(){if(panel){panel.remove();panel=null;}}
 function show(pid){
  if(!doc?.body)return false;
  if(panel){panel.remove();panel=null;}
  injectCSS(doc);
  const p=generateTraits(pid||'demo-player');
  const panelEl=panel=doc.createElement('div');panelEl.className='rbe-pd-panel';
  panelEl.innerHTML='<h2>PLAYER DEVELOPMENT</h2>';
  const rows=[['Development Potential',p.developmentPotential],['Leadership',p.leadership],['Loyalty',p.loyalty],['Competitiveness',p.competitiveness],['Work Ethic',p.workEthic],['Confidence',p.confidence],['Ambition',p.ambition],['Morale',p.morale],['Team Chemistry',state.teamChemistry],['Dev Path',p.devPath],['Transfer Risk',getTransferRisk(pid||'demo-player')+'%']];
  const container=doc.createElement('div');
  for(const [label,val] of rows){const row=doc.createElement('div');row.className='rbe-pd-row';row.innerHTML='<span class="label">'+label+'</span><span class="val">'+val+'</span>';container.appendChild(row);}
  panelEl.appendChild(container);
  const btns=doc.createElement('div');btns.className='rbe-pd-btns';
  const upd=doc.createElement('button');upd.className='primary';upd.textContent='SIMULATE DEV';upd.onclick=()=>{updateDevelopment(pid||'demo-player',{playingTime:60+Math.floor(Math.random()*40),coaching:50+Math.floor(Math.random()*50),performance:50+Math.floor(Math.random()*50)});show(pid);};btns.appendChild(upd);
  const closeBtn=doc.createElement('button');closeBtn.textContent='CLOSE';closeBtn.onclick=close;btns.appendChild(closeBtn);
  panelEl.appendChild(btns);
  doc.body.appendChild(panelEl);
  return true;
 }
 function toggle(pid){if(panel)close();else show(pid);}
 root.RBUPlayerDevelopment={show,close,toggle,state,generateTraits,updateDevelopment,teamChemistry,getTransferRisk};
})(window);