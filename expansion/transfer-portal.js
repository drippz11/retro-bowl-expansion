/* Transfer Portal: transfer windows, eligibility, roster updates, depth charts. */
(function(root){
 'use strict';
 if(root.RBUTransferPortal)return;
 const KEY='rbe-transfer-portal-v1';
 let state={portals:[],transfers:[],windowOpen:false,season:2026};
 try{const saved=JSON.parse(root.localStorage.getItem(KEY));if(saved&&typeof saved==='object')Object.assign(state,saved);}catch(_){}
 function save(){try{root.localStorage.setItem(KEY,JSON.stringify(state));}catch(_){}}
 const REASONS=['Lack of playing time','Coaching change','Scheme incompatibility','Team performance','Homesickness','Academic considerations','NIL opportunity','Desire to compete for championships'];
 function openWindow(season){state.windowOpen=true;state.season=season;save();}
 function closeWindow(){state.windowOpen=false;save();}
 function enterPortal(playerId,reason,fromTeam){
  const entry={id:'portal-'+Date.now()+'-'+Math.random().toString(36).slice(2,6),playerId,reason:reason||REASONS[Math.floor(Math.random()*REASONS.length)],fromTeam,season:state.season,status:'open',timestamp:Date.now()};
  state.portals.push(entry);save();return entry;
 }
 function commitTransfer(portalId,toTeam){
  const entry=state.portals.find(p=>p.id===portalId);if(!entry)return {ok:false,error:'Portal entry not found'};
  entry.status='committed';entry.toTeam=toTeam;entry.committedAt=Date.now();
  state.transfers.push({playerId:entry.playerId,from:entry.fromTeam,to:toTeam,reason:entry.reason,season:entry.season});
  save();return {ok:true,transfer:entry};
 }
 function withdrawFromPortal(portalId){
  const entry=state.portals.find(p=>p.id===portalId);if(!entry)return {ok:false,error:'Portal entry not found'};
  entry.status='withdrawn';save();return {ok:true};
 }
 function getOpenPortals(){return state.portals.filter(p=>p.status==='open');}
 function getTransfersBySeason(season){return state.transfers.filter(t=>t.season===season);}
 function injectCSS(doc){
  if(doc.getElementById('rbe-tp-css'))return;
  const st=doc.createElement('style');st.id='rbe-tp-css';
  st.textContent='.rbe-tp-panel{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9999;background:#0b1731f2;border:3px solid #edf1fa;box-shadow:8px 8px 0 #030611;padding:12px;font:11px RBUBoot,monospace;color:#f5f8ff;max-width:600px;width:90%;max-height:80vh;overflow:auto}.rbe-tp-panel h2{margin:0 0 8px;color:#ffdc8a;font-size:14px}.rbe-tp-list{display:grid;gap:6px;margin:8px 0}.rbe-tp-card{background:#1a2a48;border:2px solid #526a97;padding:8px;font-size:11px}.rbe-tp-card .name{font-weight:900;color:#ffdc8a}.rbe-tp-card .meta{color:#c6d3ea;font-size:10px;margin:2px 0}.rbe-tp-btns{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.rbe-tp-btns button{font:10px RBUBoot,monospace;border:2px solid #edf1fa;border-radius:0;background:linear-gradient(#31436e,#192442);color:#fff;padding:6px 10px;min-height:28px;cursor:pointer;text-transform:uppercase}.rbe-tp-btns button.primary{background:linear-gradient(#ffe9ad,#e8bd62);color:#151326;border-color:#fff6d8}';
  doc.head.appendChild(st);
 }
 let panel=null;
 function close(){if(panel){panel.remove();panel=null;}}
 function show(){
  if(!doc?.body)return false;
  if(panel){panel.remove();panel=null;}
  injectCSS(doc);
  const p=panel=doc.createElement('div');p.className='rbe-tp-panel';
  p.innerHTML='<h2>TRANSFER PORTAL '+(state.windowOpen?'— OPEN':'— CLOSED')+'</h2>';
  const status=doc.createElement('div');status.style.fontSize='10px';status.style.color='#c6d3ea';status.style.marginBottom='8px';status.textContent='Season '+state.season+' • '+getOpenPortals().length+' players in portal • '+state.transfers.length+' transfers completed';p.appendChild(status);
  const list=doc.createElement('div');list.className='rbe-tp-list';
  for(const entry of getOpenPortals().slice(0,25)){
   const card=doc.createElement('div');card.className='rbe-tp-card';
   card.innerHTML='<div class="name">Player '+entry.playerId+'</div><div class="meta">From: '+entry.fromTeam+' • Reason: '+entry.reason+'</div>';
   const btns=doc.createElement('div');btns.className='rbe-tp-btns';
   const commit=doc.createElement('button');commit.className='primary';commit.textContent='COMMIT TO MY TEAM';commit.onclick=()=>{commitTransfer(entry.id,'user-team');show();};btns.appendChild(commit);
   const withdraw=doc.createElement('button');withdraw.textContent='WITHDRAW';withdraw.onclick=()=>{withdrawFromPortal(entry.id);show();};btns.appendChild(withdraw);
   card.appendChild(btns);list.appendChild(card);
  }
  p.appendChild(list);
  const btns=doc.createElement('div');btns.className='rbe-tp-btns';btns.style.marginTop='8px';
  const openBtn=doc.createElement('button');openBtn.textContent=state.windowOpen?'CLOSE WINDOW':'OPEN WINDOW';openBtn.onclick=()=>{if(state.windowOpen)closeWindow();else openWindow(state.season);show();};btns.appendChild(openBtn);
  const addBtn=doc.createElement('button');addBtn.textContent='ADD PLAYER TO PORTAL';addBtn.onclick=()=>{enterPortal('demo-player-'+Math.floor(Math.random()*1000),'Lack of playing time','rival-team');show();};btns.appendChild(addBtn);
  const closeBtn=doc.createElement('button');closeBtn.textContent='CLOSE';closeBtn.onclick=close;btns.appendChild(closeBtn);
  p.appendChild(btns);
  doc.body.appendChild(p);
  return true;
 }
 function toggle(){if(panel)close();else show();}
 root.RBUTransferPortal={show,close,toggle,state,openWindow,closeWindow,enterPortal,commitTransfer,withdrawFromPortal,getOpenPortals,getTransfersBySeason,REASONS};
})(window);