/* Finances & Facilities: budgets, coaching salaries, recruiting budgets,
   facility upgrades, stadium upgrades, attendance, ticket revenue, donors,
   NIL budgets, salary caps, player contracts, free agency. */
(function(root){
 'use strict';
 if(root.RBUFinancesFacilities)return;
 const KEY='rbe-finances-v1';
 let state={team:{budget:10000000,coachingBudget:2000000,recruitingBudget:500000,facilityLevel:1,stadiumLevel:1,attendance:50000,ticketPrice:50,donorSupport:50,nilBudget:0,salaryCap:0},contracts:[],upgrades:[],season:2026};
 try{const saved=JSON.parse(root.localStorage.getItem(KEY));if(saved&&typeof saved==='object')Object.assign(state,saved);}catch(_){}
 function save(){try{root.localStorage.setItem(KEY,JSON.stringify(state));}catch(_){}}
 const FACILITIES=['Weight Room','Practice Facility','Medical Center','Academic Center','Recruiting Center','Stadium'];
 const UPGRADE_COSTS=[100000,250000,500000,1000000,2000000];
 function upgradeFacility(name){
  const idx=FACILITIES.indexOf(name);if(idx<0)return {ok:false,error:'Unknown facility'};
  const cost=UPGRADE_COSTS[Math.min(state.team.facilityLevel-1,UPGRADE_COSTS.length-1)];
  if(state.team.budget<cost)return {ok:false,error:'Insufficient budget'};
  state.team.budget-=cost;state.team.facilityLevel++;state.upgrades.push({facility:name,level:state.team.facilityLevel,cost,season:state.season});save();return {ok:true,cost,newLevel:state.team.facilityLevel};
 }
 function upgradeStadium(){
  const cost=UPGRADE_COSTS[Math.min(state.team.stadiumLevel-1,UPGRADE_COSTS.length-1)]*2;
  if(state.team.budget<cost)return {ok:false,error:'Insufficient budget'};
  state.team.budget-=cost;state.team.stadiumLevel++;state.upgrades.push({facility:'Stadium',level:state.team.stadiumLevel,cost,season:state.season});save();return {ok:true,cost,newLevel:state.team.stadiumLevel};
 }
 function setTicketPrice(price){state.team.ticketPrice=Math.max(10,Math.min(200,price));save();return {ok:true,price:state.team.ticketPrice};}
 function calculateRevenue(){
  const baseAttendance=state.team.attendance;
  const price=state.team.ticketPrice;
  const ticketRevenue=baseAttendance*price*8;
  const donorRevenue=state.team.donorSupport*10000;
  const total=ticketRevenue+donorRevenue;
  state.team.budget+=total;
  save();return {ticketRevenue,donorRevenue,total,newBudget:state.team.budget};
 }
 function addContract(playerId,salary,years){
  state.contracts.push({playerId,salary,years,season:state.season});save();return {ok:true};
 }
 function removeContract(playerId){state.contracts=state.contracts.filter(c=>c.playerId!==playerId);save();return {ok:true};}
 function totalSalaryCap(){return state.contracts.reduce((s,c)=>s+c.salary,0);}
 function injectCSS(doc){
  if(doc.getElementById('rbe-fin-css'))return;
  const st=doc.createElement('style');st.id='rbe-fin-css';
  st.textContent='.rbe-fin-panel{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9999;background:#0b1731f2;border:3px solid #edf1fa;box-shadow:8px 8px 0 #030611;padding:12px;font:11px RBUBoot,monospace;color:#f5f8ff;max-width:600px;width:90%;max-height:80vh;overflow:auto}.rbe-fin-panel h2{margin:0 0 8px;color:#ffdc8a;font-size:14px}.rbe-fin-row{display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid #1a2a48;font-size:10px}.rbe-fin-row .label{color:#c6d3ea}.rbe-fin-row .val{color:#ffdc8a;font-weight:900}.rbe-fin-btns{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.rbe-fin-btns button{font:10px RBUBoot,monospace;border:2px solid #edf1fa;border-radius:0;background:linear-gradient(#31436e,#192442);color:#fff;padding:6px 10px;min-height:28px;cursor:pointer;text-transform:uppercase}.rbe-fin-btns button.primary{background:linear-gradient(#ffe9ad,#e8bd62);color:#151326;border-color:#fff6d8}';
  doc.head.appendChild(st);
 }
 let panel=null;
 function close(){if(panel){panel.remove();panel=null;}}
 function show(){
  if(!doc?.body)return false;
  if(panel){panel.remove();panel=null;}
  injectCSS(doc);
  const p=panel=doc.createElement('div');p.className='rbe-fin-panel';
  p.innerHTML='<h2>FINANCES & FACILITIES</h2>';
  const t=state.team;
  const rows=[['Budget','$'+t.budget.toLocaleString()],['Coaching Budget','$'+t.coachingBudget.toLocaleString()],['Recruiting Budget','$'+t.recruitingBudget.toLocaleString()],['Facility Level',t.facilityLevel],['Stadium Level',t.stadiumLevel],['Attendance',t.attendance.toLocaleString()],['Ticket Price','$'+t.ticketPrice],['Donor Support',t.donorSupport],['NIL Budget','$'+t.nilBudget.toLocaleString()],['Salary Cap Used','$'+totalSalaryCap().toLocaleString()],['Contracts',state.contracts.length]];
  const container=doc.createElement('div');
  for(const [label,val] of rows){const row=doc.createElement('div');row.className='rbe-fin-row';row.innerHTML='<span class="label">'+label+'</span><span class="val">'+val+'</span>';container.appendChild(row);}
  p.appendChild(container);
  const btns=doc.createElement('div');btns.className='rbe-fin-btns';btns.style.marginTop='8px';
  const upg=doc.createElement('button');upg.className='primary';upg.textContent='UPGRADE FACILITY';upg.onclick=()=>{const r=upgradeFacility(FACILITIES[Math.floor(Math.random()*FACILITIES.length)]);if(r.ok)show();else alert(r.error);};btns.appendChild(upg);
  const stad=doc.createElement('button');stad.textContent='UPGRADE STADIUM';stad.onclick=()=>{const r=upgradeStadium();if(r.ok)show();else alert(r.error);};btns.appendChild(stad);
  const rev=doc.createElement('button');rev.textContent='CALCULATE REVENUE';rev.onclick=()=>{const r=calculateRevenue();alert('Revenue: $'+r.total.toLocaleString());show();};btns.appendChild(rev);
  const closeBtn=doc.createElement('button');closeBtn.textContent='CLOSE';closeBtn.onclick=close;btns.appendChild(closeBtn);
  p.appendChild(btns);
  doc.body.appendChild(p);
  return true;
 }
 function toggle(){if(panel)close();else show();}
 root.RBUFinancesFacilities={show,close,toggle,state,upgradeFacility,upgradeStadium,setTicketPrice,calculateRevenue,addContract,removeContract,totalSalaryCap,FACILITIES};
})(window);