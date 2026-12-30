/* Long-Term Simulation: multi-season simulation tests for progression verification. */
(function(root){
 'use strict';
 if(root.RBULongTermSimulation)return;
 const KEY='rbe-lts-v1';
 let state={seasons:[],currentSeason:2026,players:[],teams:[],issues:[],running:false};
 try{const saved=JSON.parse(root.localStorage.getItem(KEY));if(saved&&typeof saved==='object')Object.assign(state,saved);}catch(_){}
 function save(){try{root.localStorage.setItem(KEY,JSON.stringify(state));}catch(_){}}
 function initTeams(count){
  if(state.teams.length>=count)return;
  for(let i=state.teams.length;i<count;i++)state.teams.push({id:'team-'+i,name:'Team '+i,prestige:50+Math.floor(Math.random()*50),rosterSize:53,wins:0,losses:0,championships:0});
  save();
 }
 function initPlayers(count){
  if(state.players.length>=count)return;
  for(let i=state.players.length;i<count;i++){
   state.players.push({id:'player-'+i,name:'Player '+i,age:18+Math.floor(Math.random()*15),position:['QB','RB','WR','TE','OL','DL','LB','CB','S'][Math.floor(Math.random()*9)],teamId:'team-'+Math.floor(Math.random()*state.teams.length),rating:50+Math.floor(Math.random()*50),potential:Math.floor(Math.random()*100),retired:false,graduated:false});
  }
  save();
 }
 function simulateSeason(){
  state.running=true;
  const seasonResult={season:state.currentSeason,teamResults:[],playerResults:[],issues:[]};
  for(const p of state.players){
   if(p.retired||p.graduated)continue;
   p.age++;
   if(p.age>35&&Math.random()<0.1){p.retired=true;seasonResult.playerResults.push({player:p.id,event:'retired',age:p.age});}
   if(p.age>=22&&p.age<=24&&Math.random()<0.3){p.graduated=true;seasonResult.playerResults.push({player:p.id,event:'graduated',age:p.age});}
   p.rating=Math.min(99,Math.max(40,p.rating+Math.floor(Math.random()*6-2)));
  }
  for(const t of state.teams){
   t.wins=Math.floor(Math.random()*17);t.losses=16-t.wins;
   if(t.wins>=12)t.prestige=Math.min(100,t.prestige+3);
   else if(t.wins<=4)t.prestige=Math.max(0,t.prestige-3);
   seasonResult.teamResults.push({team:t.id,wins:t.wins,losses:t.losses,prestige:t.prestige});
  }
  const activePlayers=state.players.filter(p=>!p.retired&&!p.graduated);
  if(activePlayers.length<state.teams.length*40){seasonResult.issues.push('Low player count: '+activePlayers.length);state.issues.push({season:state.currentSeason,type:'low_players',detail:activePlayers.length});}
  const emptyTeams=state.teams.filter(t=>state.players.filter(p=>p.teamId===t.id&&!p.retired&&!p.graduated).length<30);
  if(emptyTeams.length){seasonResult.issues.push('Teams with low rosters: '+emptyTeams.map(t=>t.id).join(','));state.issues.push({season:state.currentSeason,type:'low_roster',detail:emptyTeams.map(t=>t.id)});}
  const needed=state.teams.length*5-state.players.filter(p=>!p.retired&&!p.graduated&&p.age<=20).length;
  for(let i=0;i<Math.max(0,needed);i++){
   state.players.push({id:'player-'+(state.players.length),name:'Player '+(state.players.length),age:18,position:['QB','RB','WR','TE','OL','DL','LB','CB','S'][Math.floor(Math.random()*9)],teamId:'team-'+Math.floor(Math.random()*state.teams.length),rating:40+Math.floor(Math.random()*30),potential:Math.floor(Math.random()*100),retired:false,graduated:false});
  }
  state.seasons.push(seasonResult);
  state.currentSeason++;
  state.running=false;
  save();
  return seasonResult;
 }
 function runMultiSeason(count){
  const results=[];
  for(let i=0;i<count;i++)results.push(simulateSeason());
  return results;
 }
 function getReport(){
  return {seasons:state.seasons.length,currentSeason:state.currentSeason,totalPlayers:state.players.length,activePlayers:state.players.filter(p=>!p.retired&&!p.graduated).length,retiredPlayers:state.players.filter(p=>p.retired).length,graduatedPlayers:state.players.filter(p=>p.graduated).length,issues:state.issues.length,issueList:state.issues.slice(-20)};
 }
 function injectCSS(doc){
  if(doc.getElementById('rbe-lts-css'))return;
  const st=doc.createElement('style');st.id='rbe-lts-css';
  st.textContent='.rbe-lts-panel{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9999;background:#0b1731f2;border:3px solid #edf1fa;box-shadow:8px 8px 0 #030611;padding:12px;font:11px RBUBoot,monospace;color:#f5f8ff;max-width:600px;width:90%;max-height:80vh;overflow:auto}.rbe-lts-panel h2{margin:0 0 8px;color:#ffdc8a;font-size:14px}.rbe-lts-row{display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid #1a2a48;font-size:10px}.rbe-lts-row .label{color:#c6d3ea}.rbe-lts-row .val{color:#ffdc8a;font-weight:900}.rbe-lts-btns{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.rbe-lts-btns button{font:10px RBUBoot,monospace;border:2px solid #edf1fa;border-radius:0;background:linear-gradient(#31436e,#192442);color:#fff;padding:6px 10px;min-height:28px;cursor:pointer;text-transform:uppercase}.rbe-lts-btns button.primary{background:linear-gradient(#ffe9ad,#e8bd62);color:#151326;border-color:#fff6d8}';
  doc.head.appendChild(st);
 }
 let panel=null;
 function close(){if(panel){panel.remove();panel=null;}}
 function show(){
  if(!doc?.body)return false;
  if(panel){panel.remove();panel=null;}
  injectCSS(doc);
  if(!state.teams.length){initTeams(8);initPlayers(400);}
  const r=getReport();
  const p=panel=doc.createElement('div');p.className='rbe-lts-panel';
  p.innerHTML='<h2>LONG-TERM SIMULATION</h2>';
  const rows=[['Seasons Simulated',r.seasons],['Current Season',r.currentSeason],['Total Players',r.totalPlayers],['Active Players',r.activePlayers],['Retired',r.retiredPlayers],['Graduated',r.graduatedPlayers],['Issues Found',r.issues]];
  const container=doc.createElement('div');
  for(const [label,val] of rows){const row=doc.createElement('div');row.className='rbe-lts-row';row.innerHTML='<span class="label">'+label+'</span><span class="val">'+val+'</span>';container.appendChild(row);}
  p.appendChild(container);
  if(r.issueList.length){const issues=doc.createElement('div');issues.style.fontSize='9px';issues.style.color='#ffb45e';issues.style.marginTop='8px';issues.innerHTML='<strong>Recent Issues:</strong><br>'+r.issueList.map(i=>i.season+': '+i.type+' - '+JSON.stringify(i.detail)).join('<br>');p.appendChild(issues);}
  const btns=doc.createElement('div');btns.className='rbe-lts-btns';btns.style.marginTop='8px';
  const sim1=doc.createElement('button');sim1.className='primary';sim1.textContent='SIM 1 SEASON';sim1.onclick=()=>{simulateSeason();show();};btns.appendChild(sim1);
  const sim5=doc.createElement('button');sim5.textContent='SIM 5 SEASONS';sim5.onclick=()=>{runMultiSeason(5);show();};btns.appendChild(sim5);
  const sim10=doc.createElement('button');sim10.textContent='SIM 10 SEASONS';sim10.onclick=()=>{runMultiSeason(10);show();};btns.appendChild(sim10);
  const reset=doc.createElement('button');reset.textContent='RESET';reset.onclick=()=>{state={seasons:[],currentSeason:2026,players:[],teams:[],issues:[],running:false};save();show();};btns.appendChild(reset);
  const closeBtn=doc.createElement('button');closeBtn.textContent='CLOSE';closeBtn.onclick=close;btns.appendChild(closeBtn);
  p.appendChild(btns);
  doc.body.appendChild(p);
  return true;
 }
 function toggle(){if(panel)close();else show();}
 root.RBULongTermSimulation={show,close,toggle,state,simulateSeason,runMultiSeason,getReport,initTeams,initPlayers};
})(window);