/* Coaching Carousel: coaching market, contracts, prestige, job security,
   firings, retirements, promotions, interviews and extensions. */
(function(root){
 'use strict';
 if(root.RBUCoachingCarousel)return;
 const doc=root.document;
 const KEY='rbe-coaching-carousel-v1';
 const LEVELS=['High School','JUCO','Division III','Division II','FCS','FBS','NFL','CFL','UFL'];
 const ROLES=['Head Coach','Offensive Coordinator','Defensive Coordinator','Position Coach'];
 const COACHING_TREES=['West Coast','Spread','Air Raid','Power Run','Zone Defense','Man Defense','Multiple'];
 let state={coaches:[],openJobs:[],careerLog:[],season:2026};
 try{const saved=JSON.parse(root.localStorage.getItem(KEY));if(saved&&typeof saved==='object')Object.assign(state,saved);}catch(_){}
 function save(){try{root.localStorage.setItem(KEY,JSON.stringify(state));}catch(_){}}
 function generateCoach(id){
  const firstNames=['Mike','Bill','Sean','Kyle','Andy','Nick','Urban','Jim','Pete','John','Dan','Matt','Brian','Ron','Tom','Steve','Joe','Greg','Tony','Kevin'];
  const lastNames=['Smith','Johnson','Williams','Brown','Jones','Davis','Wilson','Anderson','Taylor','Thomas','Moore','Jackson','Martin','Lee','Thompson','White','Harris','Clark','Lewis','Robinson'];
  const fn=firstNames[Math.floor(Math.random()*firstNames.length)];
  const ln=lastNames[Math.floor(Math.random()*lastNames.length)];
  const role=ROLES[Math.floor(Math.random()*ROLES.length)];
  const level=LEVELS[Math.floor(Math.random()*LEVELS.length)];
  const tree=COACHING_TREES[Math.floor(Math.random()*COACHING_TREES.length)];
  const age=30+Math.floor(Math.random()*30);
  const prestige=Math.floor(Math.random()*100);
  const contractYears=1+Math.floor(Math.random()*5);
  const salary=50000+Math.floor(Math.random()*4950000);
  return {id,firstName:fn,lastName:ln,name:fn+' '+ln,role,level,tree,age,prestige,contractYears,salary,jobSecurity:50+Math.floor(Math.random()*50),wins:0,losses:0,championships:0,yearsAtJob:0,teamId:null,available:true};
 }
 function initCoaches(count){
  if(state.coaches.length>=count)return;
  for(let i=state.coaches.length;i<count;i++)state.coaches.push(generateCoach('coach-'+i));
  save();
 }
 function openJobs(){
  return state.coaches.filter(c=>c.available).sort((a,b)=>b.prestige-a.prestige);
 }
 function hireCoach(coachId,teamId,level,salary,years){
  const coach=state.coaches.find(c=>c.id===coachId);if(!coach)return {ok:false,error:'Coach not found'};
  coach.available=false;coach.teamId=teamId;coach.level=level;coach.salary=salary;coach.contractYears=years;coach.yearsAtJob=0;
  state.careerLog.push({type:'hire',coach:coach.name,team:teamId,level,season:state.season,timestamp:Date.now()});
  save();return {ok:true,coach};
 }
 function fireCoach(coachId,reason){
  const coach=state.coaches.find(c=>c.id===coachId);if(!coach)return {ok:false,error:'Coach not found'};
  coach.available=true;coach.teamId=null;coach.jobSecurity=0;
  state.careerLog.push({type:'fire',coach:coach.name,reason,season:state.season,timestamp:Date.now()});
  save();return {ok:true,coach};
 }
 function retireCoach(coachId){
  const coach=state.coaches.find(c=>c.id===coachId);if(!coach)return {ok:false,error:'Coach not found'};
  coach.available=false;coach.retired=true;
  state.careerLog.push({type:'retire',coach:coach.name,season:state.season,timestamp:Date.now()});
  save();return {ok:true,coach};
 }
 function advanceSeason(){
  state.season++;
  for(const c of state.coaches){
   if(!c.available&&c.teamId){
    c.yearsAtJob++;
    c.contractYears--;
    if(c.contractYears<=0){c.available=true;c.teamId=null;state.careerLog.push({type:'contract-expired',coach:c.name,season:state.season,timestamp:Date.now()});}
    if(c.jobSecurity<30&&Math.random()<0.3){fireCoach(c.id,'Poor performance');}
    c.jobSecurity=Math.max(0,Math.min(100,c.jobSecurity+Math.floor(Math.random()*10-5)));
   }
   c.age++;
   if(c.age>65&&Math.random()<0.15){retireCoach(c.id);}
  }
  save();
 }
 function evaluateCandidates(teamLevel,teamScheme,teamPrestige){
  return state.coaches.filter(c=>c.available&&!c.retired).map(c=>{
   let score=c.prestige;
   if(c.level===teamLevel)score+=20;
   if(c.tree===teamScheme)score+=15;
   if(c.age<55)score+=10;
   if(c.championships>0)score+=c.championships*5;
   return {coach:c,score};
  }).sort((a,b)=>b.score-a.score).slice(0,10);
 }
 function injectCSS(doc){
  if(doc.getElementById('rbe-cc-css'))return;
  const st=doc.createElement('style');st.id='rbe-cc-css';
  st.textContent='.rbe-cc-panel{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9999;background:#0b1731f2;border:3px solid #edf1fa;box-shadow:8px 8px 0 #030611;padding:12px;font:11px RBUBoot,monospace;color:#f5f8ff;max-width:600px;width:90%;max-height:80vh;overflow:auto}.rbe-cc-panel h2{margin:0 0 8px;color:#ffdc8a;font-size:14px;letter-spacing:1px}.rbe-cc-list{display:grid;gap:6px;margin:8px 0}.rbe-cc-card{background:#1a2a48;border:2px solid #526a97;padding:8px;font-size:11px}.rbe-cc-card .name{font-weight:900;color:#ffdc8a}.rbe-cc-card .meta{color:#c6d3ea;font-size:10px;margin:2px 0}.rbe-cc-btns{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.rbe-cc-btns button{font:10px RBUBoot,monospace;border:2px solid #edf1fa;border-radius:0;background:linear-gradient(#31436e,#192442);color:#fff;padding:6px 10px;min-height:28px;cursor:pointer;text-transform:uppercase}.rbe-cc-btns button.primary{background:linear-gradient(#ffe9ad,#e8bd62);color:#151326;border-color:#fff6d8}.rbe-cc-btns button:hover{filter:brightness(1.18)}.rbe-cc-log{max-height:150px;overflow:auto;background:#0c1326;border:1px solid #526a97;padding:8px;font-size:10px;margin-top:8px}.rbe-cc-log div{padding:2px 0;border-bottom:1px solid #1a2a48}@media(max-width:600px){.rbe-cc-panel{width:95%}}';
  doc.head.appendChild(st);
 }
 let panel=null;
 function close(){if(panel){panel.remove();panel=null;}}
 function show(){
  if(!doc?.body)return false;
  if(panel){panel.remove();panel=null;}
  injectCSS(doc);
  initCoaches(50);
  const p=panel=doc.createElement('div');p.className='rbe-cc-panel';
  const h2=doc.createElement('h2');h2.textContent='COACHING CAROUSEL — SEASON '+state.season;p.appendChild(h2);
  const avail=openJobs();
  const list=doc.createElement('div');list.className='rbe-cc-list';
  p.appendChild(list);
  for(const c of avail.slice(0,20)){
   const card=doc.createElement('div');card.className='rbe-cc-card';
   card.innerHTML='<div class="name">'+c.name+'</div><div class="meta">'+c.role+' • '+c.level+' • '+c.tree+' • Age '+c.age+' • Prestige '+c.prestige+' • '+c.wins+'-'+c.losses+'</div>';
   const btns=doc.createElement('div');btns.className='rbe-cc-btns';
   const hire=doc.createElement('button');hire.className='primary';hire.textContent='HIRE';hire.onclick=()=>{hireCoach(c.id,'user-team','FBS',c.salary*1.2,4);show();};btns.appendChild(hire);
   const retire=doc.createElement('button');retire.textContent='RETIRE';retire.onclick=()=>{retireCoach(c.id);show();};btns.appendChild(retire);
   card.appendChild(btns);list.appendChild(card);
  }
  const logDiv=doc.createElement('div');logDiv.className='rbe-cc-log';
  for(const entry of state.careerLog.slice(-20).reverse()){
   const d=doc.createElement('div');d.textContent=entry.type.toUpperCase()+': '+entry.coach+' ('+entry.season+')';logDiv.appendChild(d);
  }
  p.appendChild(logDiv);
  const btns=doc.createElement('div');btns.className='rbe-cc-btns';btns.style.marginTop='8px';
  const adv=doc.createElement('button');adv.textContent='ADVANCE SEASON';adv.onclick=()=>{advanceSeason();show();};btns.appendChild(adv);
  const closeBtn=doc.createElement('button');closeBtn.textContent='CLOSE';closeBtn.onclick=close;btns.appendChild(closeBtn);
  p.appendChild(btns);
  doc.body.appendChild(p);
  return true;
 }
 function toggle(){if(panel)close();else show();}
 root.RBUCoachingCarousel={show,close,toggle,state,initCoaches,hireCoach,fireCoach,retireCoach,advanceSeason,evaluateCandidates,openJobs};
})(window);