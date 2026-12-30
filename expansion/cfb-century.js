/* Century of College Football reference data. The user-uploaded source contains
 * documented home/away matchups and observed conferences, not scores/rosters.
 * Native save changes go exclusively through the existing realignment API. */
(function(root){
 'use strict';
 const index=()=>root.RBUCFBCenturyIndex?.seasons||{};
 const years=()=>Object.keys(index()).map(Number).sort((a,b)=>b-a);
 const clean=v=>String(v??'').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'');
 const aliases={appalachianstate:'appstate',southerncalifornia:'usc',pittsburgh:'pitt',mississippi:'olemiss',miamifl:'miami',miamiflorida:'miami',hawaii:'hawaii',brighamyoung:'byu',connecticut:'uconn',massachusetts:'umass',louisianalafayette:'louisiana',louisianamonroe:'ulmonroe',floridainternational:'fiu',centralflorida:'ucf',southernmethodist:'smu',texaschristian:'tcu'};
 const teamKey=v=>aliases[clean(v)]||clean(v);
 const conferenceAliases={
  sec:'southeastern',southeastern:'southeastern',acc:'atlanticcoast',atlanticcoast:'atlanticcoast',
  bigten:'bigten',big12:'big12',pac12:'pac12',pac10:'pac12',pac8:'pac12',
  americanathletic:'americanathletic',aac:'americanathletic',mountainwest:'mountainwest',
  midamerican:'midamerican',mac:'midamerican',conferenceusa:'usa',usa:'usa',sunbelt:'sunbelt',
  westernathletic:'westernathletic',wac:'westernathletic',bigeast:'bigeast',fbsindependents:'independents',independent:'independents',independents:'independents'
 };
 const confKey=n=>{const v=clean(n);return conferenceAliases[v]||conferenceAliases[v.replace(/conference$/,'')]||v.replace(/conference$/,'');};
 const conferences=y=>Object.keys(index()[y]?.conferences||{}).sort();
 const members=(y,c)=>(index()[y]?.conferences?.[c]||[]).slice();
 const teamConference=(y,name)=>{
  const key=teamKey(name),found=conferences(y).filter(c=>members(y,c).some(t=>teamKey(t)===key));
  return found.length===1?found[0]:null;
 };
 function historicalPlan(year,conference,choices){
  const fail=reason=>({ok:false,reason,moves:[]}),wanted=members(year,conference);
  if(!wanted.length||!Array.isArray(choices?.teams)||!Array.isArray(choices?.conferences))return fail('No historical membership or native league available.');
  const confs=choices.conferences.filter(c=>c.tier===1);
  const matchConf=n=>{const matches=confs.filter(c=>confKey(c.name)===confKey(n));return matches.length===1?matches[0]:null;};
  const target=matchConf(conference);if(!target)return fail('This historical conference has no unambiguous current FBS counterpart.');
  const byName=new Map();
  for(const t of choices.teams){const key=teamKey(t.name);if(!byName.has(key))byName.set(key,[]);byName.get(key).push(t);}
  const desired=new Map();
  for(const name of wanted){const matches=byName.get(teamKey(name))||[];if(matches.length!==1)return fail('Missing or ambiguous historical school: '+name);const t=matches[0];if(desired.has(t.id))return fail('Historical names map to duplicate native school');desired.set(t.id,{t,to:target.id});}
  // Every existing member not in this year's membership needs a known, active
  // historical destination. Never arbitrarily relocate or silently omit a club.
  for(const t of choices.teams){
   if(desired.has(t.id)||!(t.conference===target.id||t.pending?.to===target.id))continue;
   const historical=teamConference(year,t.name),dest=historical&&matchConf(historical);
   if(!dest||dest.id===target.id)return fail('No safe historical destination for '+t.name+'.');
   desired.set(t.id,{t,to:dest.id});
  }
  const moves=[];
  for(const {t,to} of desired.values()){
   if(t.pending)return fail('Resolve queued move for '+t.name+' first.');
   if(!confs.some(c=>c.id===t.conference))return fail('School is outside the native FBS alignment: '+t.name);
   if(t.conference!==to)moves.push({id:t.id,name:t.name,from:t.conference,to});
  }
  return {ok:true,year,conference,target:target.id,memberCount:wanted.length,moves};
 }
 const cache=new Map();
 async function schedule(year){
  if(!index()[year])return [];
  if(cache.has(year))return cache.get(year);
  const r=await root.fetch('js/cfb-century/'+year+'.json');if(!r.ok)throw Error('Schedule unavailable');
  const data=await r.json();if(data.year!==year||!Array.isArray(data.games)||data.games.length!==index()[year].games)throw Error('Schedule validation failed');
  const rows=data.games.map(g=>({date:g[0],away:g[1],home:g[2],awayConference:g[3]||'Unknown',homeConference:g[4]||'Unknown'}));
  cache.set(year,rows);return rows;
 }
 let panel=null;
 function close(){const p=panel;panel=null;if(p){try{if(p.open)p.close();}catch(_){}p.remove();}}
 function open(options={}){
  const d=root.document;if(!d?.body||panel||!years().length)return false;
  if(!d.getElementById('rbe-cfb-century-css')){
   const st=d.createElement('style');st.id='rbe-cfb-century-css';st.textContent='.rbe-cfb-century{position:fixed;inset:0;margin:0;width:100%;height:100%;max-width:none;max-height:none;padding:clamp(12px,3vw,30px);border:0;background:radial-gradient(ellipse at 12% 6%,#3d326a,transparent 55%),linear-gradient(130deg,#111d33,#091626);color:#fff;font:14px system-ui,sans-serif;overflow:auto}.rbe-cfb-century *{box-sizing:border-box}.rbe-cfb-century main{max-width:1050px;margin:auto}.rbe-cfb-century header,.rbe-cfb-century .controls{display:flex;flex-wrap:wrap;align-items:center;gap:10px;justify-content:space-between;margin-bottom:18px}.rbe-cfb-century h1{font:clamp(18px,3vw,28px) RBUBoot,monospace}.rbe-cfb-century button,.rbe-cfb-century select,.rbe-cfb-century input{background:#172d47;color:white;border:2px solid #9caeca;padding:10px;min-height:42px;max-width:100%;font:inherit}.rbe-cfb-century button[aria-pressed=true]{background:#efd08a;color:#141e2a}.rbe-cfb-century .cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));gap:10px}.rbe-cfb-century article{background:#162943;border:1px solid #768aa7;padding:16px}.rbe-cfb-century h2{font:14px RBUBoot,monospace;color:#f4d18b;margin-top:0}.rbe-cfb-century .note{color:#c6d5e6;line-height:1.5}.rbe-cfb-century .table{overflow:auto}.rbe-cfb-century table{border-collapse:collapse;min-width:600px;width:100%;text-align:left}.rbe-cfb-century th,.rbe-cfb-century td{padding:9px;border-bottom:1px solid #4c607b}.rbe-cfb-century th{color:#f4d18b;background:#1e3653}';
   d.head.appendChild(st);
  }
  const add=(parent,tag,text,cls)=>{const e=d.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;parent.appendChild(e);return e;};
  panel=d.createElement('dialog');panel.className='rbe-cfb-century';panel.setAttribute('aria-label','College football history archive');
  const shell=add(panel,'main'),head=add(shell,'header');add(head,'h1','COLLEGE FOOTBALL HISTORY');const back=add(head,'button','BACK');back.onclick=close;
  const filters=add(shell,'div',null,'controls');
  const y=add(filters,'select');y.setAttribute('aria-label','Season');
  for(const season of years()){const o=add(y,'option',String(season));o.value=String(season);}
  y.value=String(index()[options.year]?options.year:years()[0]);
  const search=add(filters,'input');search.type='search';search.placeholder='Search school';search.setAttribute('aria-label','Search school');
  const showConfs=add(filters,'button','CONFERENCES'),showGames=add(filters,'button','MATCHUPS');
  const info=add(shell,'p','','note'),body=add(shell,'div');
  add(shell,'p','Source: Century of College Football Dataset (Jacob Hume / JacobH140, MIT; CollegeFootballData). Dates and conference memberships are observations, not full roster or postseason records.','note');
  let view=options.view==='schedule'?'schedule':'conferences',generation=0;
  async function render(){
   const token=++generation,year=Number(y.value),q=clean(search.value);
   showConfs.setAttribute('aria-pressed',String(view==='conferences'));showGames.setAttribute('aria-pressed',String(view==='schedule'));body.replaceChildren();
   info.textContent=index()[year].games+' observed games • '+conferences(year).length+' observed conferences';
   if(view==='conferences'){
    body.className='cards';
    for(const c of conferences(year)){
     const all=members(year,c),matching=all.filter(name=>!q||clean(name).includes(q));
     if(!matching.length)continue;
     const a=add(body,'article');add(a,'h2',c+' · '+all.length);add(a,'p',matching.join(' • '));
    }
    return;
   }
   body.className='table';add(body,'p','Loading matchups…','note');
   try{
    const rows=await schedule(year);if(token!==generation||!panel)return;body.replaceChildren();
    const table=add(body,'table'),thead=add(table,'thead'),header=add(thead,'tr');
    for(const c of ['DATE','AWAY','HOME','AWAY CONF.','HOME CONF.'])add(header,'th',c);
    const tbody=add(table,'tbody');
    for(const g of rows.filter(g=>!q||clean(g.away).includes(q)||clean(g.home).includes(q))){const tr=add(tbody,'tr');for(const v of [g.date,g.away,g.home,g.awayConference,g.homeConference])add(tr,'td',v);}
   }catch(_){if(token===generation&&panel){body.replaceChildren();add(body,'p','Schedule unavailable. Retry this season.','note');}}
  }
  y.onchange=search.oninput=render;showConfs.onclick=()=>{view='conferences';render();};showGames.onclick=()=>{view='schedule';render();};
  panel.addEventListener('cancel',e=>{e.preventDefault();close();});panel.addEventListener('close',close);d.body.appendChild(panel);
  try{panel.showModal();}catch(_){close();return false;}render();return true;
 }
 root.RBUCFBCentury={years,conferences,members,teamConference,historicalPlan,schedule,open,close};
})(window);
