/* NFL Draft War Room: prospect scouting, draft boards, mock drafts, combine,
   pro days, interviews, team needs, trades, pick announcements, rookie contracts, grades. */
(function(root){
 'use strict';
 if(root.RBUNFLDraftWarRoom)return;
 const KEY='rbe-draft-war-room-v1';
 const POSITIONS=['QB','RB','WR','TE','OL','DL','LB','CB','S','K','P'];
 let state={prospects:[],draftBoard:[],mockDraft:[],draftHistory:[],year:2026,currentPick:1,userTeam:'user-team'};
 try{const saved=JSON.parse(root.localStorage.getItem(KEY));if(saved&&typeof saved==='object')Object.assign(state,saved);}catch(_){}
 function save(){try{root.localStorage.setItem(KEY,JSON.stringify(state));}catch(_){}}
 function generateProspect(id){
  const firstNames=['Caleb','Drake','Marvin','Malik','Rome','Brian','Jayden','J.J.','Michael','Bo'];
  const lastNames=['Williams','Maye','Harrison','Nabers','Odunze','Thomas','Daniels','McCarthy','Penix','Nix'];
  const fn=firstNames[Math.floor(Math.random()*firstNames.length)];
  const ln=lastNames[Math.floor(Math.random()*lastNames.length)];
  const pos=POSITIONS[Math.floor(Math.random()*POSITIONS.length)];
  const school=['Alabama','Georgia','Ohio State','Michigan','Texas','USC','Oregon','Notre Dame','Penn State','LSU'][Math.floor(Math.random()*10)];
  const grade=50+Math.floor(Math.random()*50);
  const combine={forty:4.3+Math.random()*0.7,bench:Math.floor(Math.random()*30)+5,vertical:Math.floor(Math.random()*15)+25,broad:Math.floor(Math.random()*20)+110};
  return {id,name:fn+' '+ln,position:pos,school,schoolName:school,grade,combine,scoutingReport:'',interviewed:false,proDay:false,mockPosition:0,teamNeed:0};
 }
 function initProspects(count){
  if(state.prospects.length>=count)return;
  for(let i=state.prospects.length;i<count;i++)state.prospects.push(generateProspect('prospect-'+i));
  save();
 }
 function scoutProspect(id,depth){
  const p=state.prospects.find(x=>x.id===id);if(!p)return {ok:false,error:'Prospect not found'};
  const reveal=Math.min(100,p.grade+Math.floor(Math.random()*10-5));
  p.scoutingReport='Grade: '+reveal+' • '+p.position+' • '+p.school+' • 40: '+p.combine.forty.toFixed(2);
  save();return {ok:true,prospect:p,grade:reveal};
 }
 function addToBoard(id,rank){
  const p=state.prospects.find(x=>x.id===id);if(!p)return {ok:false,error:'Prospect not found'};
  const existing=state.draftBoard.find(b=>b.id===id);if(existing){existing.rank=rank;save();return {ok:true};}
  state.draftBoard.push({id,rank});state.draftBoard.sort((a,b)=>a.rank-b.rank);save();return {ok:true};
 }
 function removeFromBoard(id){state.draftBoard=state.draftBoard.filter(b=>b.id!==id);save();return {ok:true};}
 function generateMockDraft(){
  state.mockDraft=[];
  const available=[...state.prospects].sort((a,b)=>b.grade-a.grade);
  for(let i=0;i<Math.min(32,available.length);i++){
   state.mockDraft.push({pick:i+1,prospect:available[i],team:'Team '+(i+1)});
  }
  save();return state.mockDraft;
 }
 function makePick(pickNumber,prospectId,team){
  const p=state.prospects.find(x=>x.id===prospectId);if(!p)return {ok:false,error:'Prospect not found'};
  const entry={pick:pickNumber,prospect:p,team,year:state.year,timestamp:Date.now()};
  state.draftHistory.push(entry);
  state.currentPick=pickNumber+1;
  save();return {ok:true,pick:entry};
 }
 function tradePick(pickNumber,fromTeam,toTeam,compensation){
  state.draftHistory.push({type:'trade',pick:pickNumber,from:fromTeam,to:toTeam,compensation,year:state.year,timestamp:Date.now()});
  save();return {ok:true};
 }
 function gradeDraft(team){
  const picks=state.draftHistory.filter(d=>d.team===team&&d.year===state.year);
  if(!picks.length)return {grade:'N/A',score:0};
  const avgGrade=picks.reduce((s,d)=>s+d.prospect.grade,0)/picks.length;
  const letter=avgGrade>=85?'A':avgGrade>=75?'B':avgGrade>=65?'C':avgGrade>=55?'D':'F';
  return {grade:letter,score:Math.round(avgGrade),picks:picks.length};
 }
 function injectCSS(doc){
  if(doc.getElementById('rbe-dwr-css'))return;
  const st=doc.createElement('style');st.id='rbe-dwr-css';
  st.textContent='.rbe-dwr-panel{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9999;background:#0b1731f2;border:3px solid #edf1fa;box-shadow:8px 8px 0 #030611;padding:12px;font:11px RBUBoot,monospace;color:#f5f8ff;max-width:700px;width:90%;max-height:80vh;overflow:auto}.rbe-dwr-panel h2{margin:0 0 8px;color:#ffdc8a;font-size:14px}.rbe-dwr-tabs{display:flex;gap:4px;margin-bottom:8px;flex-wrap:wrap}.rbe-dwr-tabs button{font:9px RBUBoot,monospace;border:2px solid #edf1fa;border-radius:0;background:linear-gradient(#31436e,#192442);color:#fff;padding:4px 8px;min-height:24px;cursor:pointer;text-transform:uppercase}.rbe-dwr-tabs button.active{background:linear-gradient(#ffe9ad,#e8bd62);color:#151326;border-color:#fff6d8}.rbe-dwr-list{display:grid;gap:4px;margin:8px 0;max-height:300px;overflow:auto}.rbe-dwr-card{background:#1a2a48;border:2px solid #526a97;padding:6px;font-size:10px}.rbe-dwr-card .name{font-weight:900;color:#ffdc8a}.rbe-dwr-card .meta{color:#c6d3ea;font-size:9px;margin:1px 0}.rbe-dwr-btns{display:flex;gap:4px;flex-wrap:wrap;margin-top:4px}.rbe-dwr-btns button{font:9px RBUBoot,monospace;border:1px solid #edf1fa;border-radius:0;background:linear-gradient(#31436e,#192442);color:#fff;padding:3px 6px;min-height:20px;cursor:pointer;text-transform:uppercase}.rbe-dwr-btns button.primary{background:linear-gradient(#ffe9ad,#e8bd62);color:#151326;border-color:#fff6d8}';
  doc.head.appendChild(st);
 }
 let panel=null,currentTab='board';
 function close(){if(panel){panel.remove();panel=null;}}
 function show(tab){
  if(tab)currentTab=tab;
  if(!doc?.body)return false;
  if(panel){panel.remove();panel=null;}
  injectCSS(doc);
  initProspects(50);
  const p=panel=doc.createElement('div');p.className='rbe-dwr-panel';
  p.innerHTML='<h2>NFL DRAFT WAR ROOM — '+state.year+'</h2>';
  const tabs=doc.createElement('div');tabs.className='rbe-dwr-tabs';
  for(const t of ['board','prospects','mock','history','grade']){
   const b=doc.createElement('button');b.textContent=t.toUpperCase();b.className=currentTab===t?'active':'';b.onclick=()=>show(t);tabs.appendChild(b);
  }
  p.appendChild(tabs);
  const content=doc.createElement('div');
  if(currentTab==='board'){
   const board=state.draftBoard.length?state.draftBoard:state.prospects.slice(0,10).map((pr,i)=>({id:pr.id,rank:i+1}));
   for(const b of board){
    const pr=state.prospects.find(x=>x.id===b.id);if(!pr)continue;
    const card=doc.createElement('div');card.className='rbe-dwr-card';
    card.innerHTML='<div class="name">#'+b.rank+' '+pr.name+' — '+pr.position+'</div><div class="meta">'+pr.school+' • Grade: '+pr.grade+' • 40: '+pr.combine.forty.toFixed(2)+'</div>';
    const btns=doc.createElement('div');btns.className='rbe-dwr-btns';
    const scout=doc.createElement('button');scout.textContent='SCOUT';scout.onclick=()=>{scoutProspect(pr.id);show('board');};btns.appendChild(scout);
    const remove=doc.createElement('button');remove.textContent='REMOVE';remove.onclick=()=>{removeFromBoard(pr.id);show('board');};btns.appendChild(remove);
    card.appendChild(btns);content.appendChild(card);
   }
  }else if(currentTab==='prospects'){
   for(const pr of state.prospects.slice(0,30)){
    const card=doc.createElement('div');card.className='rbe-dwr-card';
    card.innerHTML='<div class="name">'+pr.name+' — '+pr.position+'</div><div class="meta">'+pr.school+' • Grade: '+pr.grade+' • 40: '+pr.combine.forty.toFixed(2)+' • Bench: '+pr.combine.bench+'</div>';
    const btns=doc.createElement('div');btns.className='rbe-dwr-btns';
    const scout=doc.createElement('button');scout.textContent='SCOUT';scout.onclick=()=>{scoutProspect(pr.id);show('prospects');};btns.appendChild(scout);
    const add=doc.createElement('button');add.className='primary';add.textContent='ADD TO BOARD';add.onclick=()=>{addToBoard(pr.id,state.draftBoard.length+1);show('prospects');};btns.appendChild(add);
    card.appendChild(btns);content.appendChild(card);
   }
  }else if(currentTab==='mock'){
   if(!state.mockDraft.length)generateMockDraft();
   for(const m of state.mockDraft){
    const card=doc.createElement('div');card.className='rbe-dwr-card';
    card.innerHTML='<div class="name">Pick '+m.pick+': '+m.prospect.name+' ('+m.prospect.position+')</div><div class="meta">'+m.prospect.school+' • Grade: '+m.prospect.grade+' • Team: '+m.team+'</div>';
    content.appendChild(card);
   }
   const regen=doc.createElement('button');regen.className='primary';regen.textContent='REGENERATE MOCK';regen.style.marginTop='8px';regen.onclick=()=>{generateMockDraft();show('mock');};content.appendChild(regen);
  }else if(currentTab==='history'){
   for(const h of state.draftHistory.slice(-30).reverse()){
    const card=doc.createElement('div');card.className='rbe-dwr-card';
    if(h.type==='trade'){card.innerHTML='<div class="name">TRADE: Pick '+h.pick+'</div><div class="meta">'+h.from+' → '+h.to+' • '+h.compensation+'</div>';}else{card.innerHTML='<div class="name">Pick '+h.pick+': '+h.prospect.name+' ('+h.prospect.position+')</div><div class="meta">'+h.team+' • Grade: '+h.prospect.grade+'</div>';}content.appendChild(card);
   }
  }else if(currentTab==='grade'){
   const g=gradeDraft(state.userTeam);
   const card=doc.createElement('div');card.className='rbe-dwr-card';
   card.innerHTML='<div class="name">DRAFT GRADE: '+g.grade+'</div><div class="meta">Score: '+g.score+' • Picks: '+g.picks+'</div>';
   content.appendChild(card);
  }
  p.appendChild(content);
  const btns=doc.createElement('div');btns.className='rbe-dwr-btns';btns.style.marginTop='8px';
  const mockBtn=doc.createElement('button');mockBtn.textContent='GENERATE MOCK';mockBtn.onclick=()=>{generateMockDraft();show('mock');};btns.appendChild(mockBtn);
  const closeBtn=doc.createElement('button');closeBtn.textContent='CLOSE';closeBtn.onclick=close;btns.appendChild(closeBtn);
  p.appendChild(btns);
  doc.body.appendChild(p);
  return true;
 }
 function toggle(){if(panel)close();else show();}
 root.RBUNFLDraftWarRoom={show,close,toggle,state,initProspects,scoutProspect,addToBoard,removeFromBoard,generateMockDraft,makePick,tradePick,gradeDraft};
})(window);