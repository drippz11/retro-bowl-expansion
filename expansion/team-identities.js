/* Dynamic Team Identities: offensive/defensive schemes, recruiting philosophy,
   team strengths, coaching tendencies, rivalries, prestige, championship history. */
(function(root){
 'use strict';
 if(root.RBUTeamIdentities)return;
 const KEY='rbe-team-identities-v1';
 const OFF_SCHEMES=['West Coast','Spread','Air Raid','Power Run','Option','Multiple'];
 const DEF_SCHEMES=['4-3','3-4','Cover 3','Man','Zone','Multiple'];
 const RECRUIT_PHIL=['National','Regional','Local','Position-specific','Developmental'];
 let state={teams:{},season:2026};
 try{const saved=JSON.parse(root.localStorage.getItem(KEY));if(saved&&typeof saved==='object')Object.assign(state,saved);}catch(_){}
 function save(){try{root.localStorage.setItem(KEY,JSON.stringify(state));}catch(_){}}
 function generateIdentity(teamId){
  if(state.teams[teamId])return state.teams[teamId];
  const t={
   teamId,offScheme:OFF_SCHEMES[Math.floor(Math.random()*OFF_SCHEMES.length)],
   defScheme:DEF_SCHEMES[Math.floor(Math.random()*DEF_SCHEMES.length)],
   recruitPhil:RECRUIT_PHIL[Math.floor(Math.random()*RECRUIT_PHIL.length)],
   strengths:{offense:50+Math.floor(Math.random()*50),defense:50+Math.floor(Math.random()*50),specialTeams:50+Math.floor(Math.random()*50)},
   tendencies:{aggression:Math.floor(Math.random()*100),pace:Math.floor(Math.random()*100),risk:Math.floor(Math.random()*100)},
   rivalries:[],prestige:50+Math.floor(Math.random()*50),championships:0,recentPerformance:[],coachId:null
  };
  state.teams[teamId]=t;save();return t;
 }
 function updateIdentity(teamId,patch){
  const t=generateIdentity(teamId);Object.assign(t,patch);save();return t;
 }
 function addRivalry(teamId,rivalId,intensity){
  const t=generateIdentity(teamId);
  const existing=t.rivalries.find(r=>r.rivalId===rivalId);
  if(existing){existing.intensity=Math.min(100,existing.intensity+intensity);save();return existing;}
  t.rivalries.push({rivalId,intensity:intensity||50});save();return t.rivalries[t.rivalries.length-1];
 }
 function recordResult(teamId,result){
  const t=generateIdentity(teamId);
  t.recentPerformance.push(result);if(t.recentPerformance.length>10)t.recentPerformance.shift();
  if(result==='W')t.prestige=Math.min(100,t.prestige+1);else t.prestige=Math.max(0,t.prestige-1);
  save();
 }
 function addChampionship(teamId){const t=generateIdentity(teamId);t.championships++;t.prestige=Math.min(100,t.prestige+5);save();}
 function injectCSS(doc){
  if(doc.getElementById('rbe-ti-css'))return;
  const st=doc.createElement('style');st.id='rbe-ti-css';
  st.textContent='.rbe-ti-panel{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9999;background:#0b1731f2;border:3px solid #edf1fa;box-shadow:8px 8px 0 #030611;padding:12px;font:11px RBUBoot,monospace;color:#f5f8ff;max-width:500px;width:90%;max-height:80vh;overflow:auto}.rbe-ti-panel h2{margin:0 0 8px;color:#ffdc8a;font-size:14px}.rbe-ti-row{display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid #1a2a48;font-size:10px}.rbe-ti-row .label{color:#c6d3ea}.rbe-ti-row .val{color:#ffdc8a;font-weight:900}.rbe-ti-btns{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.rbe-ti-btns button{font:10px RBUBoot,monospace;border:2px solid #edf1fa;border-radius:0;background:linear-gradient(#31436e,#192442);color:#fff;padding:6px 10px;min-height:28px;cursor:pointer;text-transform:uppercase}.rbe-ti-btns button.primary{background:linear-gradient(#ffe9ad,#e8bd62);color:#151326;border-color:#fff6d8}';
  doc.head.appendChild(st);
 }
 let panel=null;
 function close(){if(panel){panel.remove();panel=null;}}
 function show(teamId){
  teamId=teamId||'user-team';
  if(!doc?.body)return false;
  if(panel){panel.remove();panel=null;}
  injectCSS(doc);
  const t=generateIdentity(teamId);
  const p=panel=doc.createElement('div');p.className='rbe-ti-panel';
  p.innerHTML='<h2>TEAM IDENTITY — '+teamId.toUpperCase()+'</h2>';
  const rows=[['Offensive Scheme',t.offScheme],['Defensive Scheme',t.defScheme],['Recruiting Philosophy',t.recruitPhil],['Offense Rating',t.strengths.offense],['Defense Rating',t.strengths.defense],['Special Teams',t.strengths.specialTeams],['Aggression',t.tendencies.aggression],['Pace',t.tendencies.pace],['Risk Tolerance',t.tendencies.risk],['Prestige',t.prestige],['Championships',t.championships],['Rivalries',t.rivalries.length]];
  const container=doc.createElement('div');
  for(const [label,val] of rows){const row=doc.createElement('div');row.className='rbe-ti-row';row.innerHTML='<span class="label">'+label+'</span><span class="val">'+val+'</span>';container.appendChild(row);}
  p.appendChild(container);
  const btns=doc.createElement('div');btns.className='rbe-ti-btns';btns.style.marginTop='8px';
  const win=doc.createElement('button');win.className='primary';win.textContent='RECORD WIN';win.onclick=()=>{recordResult(teamId,'W');show(teamId);};btns.appendChild(win);
  const loss=doc.createElement('button');loss.textContent='RECORD LOSS';loss.onclick=()=>{recordResult(teamId,'L');show(teamId);};btns.appendChild(loss);
  const champ=doc.createElement('button');champ.textContent='ADD CHAMPIONSHIP';champ.onclick=()=>{addChampionship(teamId);show(teamId);};btns.appendChild(champ);
  const closeBtn=doc.createElement('button');closeBtn.textContent='CLOSE';closeBtn.onclick=close;btns.appendChild(closeBtn);
  p.appendChild(btns);
  doc.body.appendChild(p);
  return true;
 }
 function toggle(teamId){if(panel)close();else show(teamId);}
 root.RBUTeamIdentities={show,close,toggle,state,generateIdentity,updateIdentity,addRivalry,recordResult,addChampionship};
})(window);