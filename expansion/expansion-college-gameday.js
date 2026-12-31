/* College GameDay. Weekly college football pregame experience using the active
   stadium preview matchup or the next scheduled native game. Data only; no
   engine mutation. */
(function(root){
 'use strict';
 if(root.RBUCollegeGameDay)return;
 const KEY='rb_expansion_college_gameday_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_cg_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 let idCounter=0;
 function newId(prefix){return (prefix||'gameday')+'-'+Date.now().toString(36)+'-'+(++idCounter).toString(36);}
 const SEGMENTS=['host-campus','game-of-week','crowd-signs','featured-player','predictions','rivalry','upset-alert','playoff-implications'];
 function validate(seg){
  if(!seg||typeof seg!=='object'||Array.isArray(seg))return null;
  const id=String(seg.id||'').trim(),type=String(seg.type||'').trim(),title=String(seg.title||'').trim().slice(0,120),body=String(seg.body||'').trim().slice(0,600);
  if(!id||!title||!body)return null;
  if(!SEGMENTS.includes(type))return null;
  const out={id,type,title,body,createdAt:Number(seg.createdAt)||Date.now()};
  if(seg.saveId!=null)out.saveId=String(seg.saveId);
  return out;
 }
 function list(type){const all=load().map(clone);if(type&&type!=='all')return all.filter(x=>x.type===type);return all;}
 function add(seg){const v=validate(seg);if(!v)return {ok:false,error:'invalid-segment'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,segment:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS=`
dialog#rbgcd-overlay{position:fixed;inset:0;width:min(820px,96vw);max-width:96vw;height:auto;max-height:92vh;margin:auto;padding:0;border:3px solid #ffcc00;background:linear-gradient(145deg,#1b2a1b,#0e181f);box-shadow:6px 6px 0 #050911;color:#f5f8ff;font-family:RBUBoot,monospace;overflow:auto}
dialog#rbgcd-overlay::backdrop{background:rgba(8,12,24,.9)}
dialog#rbgcd-overlay[open]{display:block}
#rbgcd-overlay *{box-sizing:border-box}
.rbgcd-panel{width:100%;padding:18px}
.rbgcd-head{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;border-bottom:2px solid #a9b6ca;padding-bottom:12px;margin-bottom:14px}
.rbgcd-kicker{color:#f1cb78;font-size:10px;letter-spacing:1px}
.rbgcd-title{color:#fff;font-size:clamp(16px,2.4vw,22px);margin-top:5px}
.rbgcd-row{padding:9px 0;border-bottom:1px solid #33445a;font-size:10px;line-height:1.6}
.rbgcd-row b{color:#ffcc00;font-size:10px;letter-spacing:1px}
.rbgcd-row .rbgcd-value{color:#f5f8ff;font-size:11px;margin-top:3px;word-break:break-word}
.rbgcd-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
.rbgcd-btn{background:#253b5b;border:2px solid #c7d1e0;box-shadow:inset 2px 2px #5a708b,0 3px #0b1424;color:#fff;padding:8px 11px;min-height:36px;cursor:pointer;font:10px RBUBoot,monospace;border-radius:0;line-height:1.4}
.rbgcd-btn.primary{background:#f0cc82;border-color:#fff3cc;color:#142033}
.rbgcd-btn:hover,.rbgcd-btn:focus-visible{outline:2px solid #f4d28d;outline-offset:2px}
.rbgcd-pick{color:#f4d28d;font-size:11px;margin-top:6px;min-height:16px}
.rbgcd-section{font-size:10px;color:#f1cb78;letter-spacing:1px;margin:14px 0 6px}
.rbgcd-form{display:grid;gap:8px;padding:10px;background:#162846;border:1px solid #8393ac}
.rbgcd-field{display:grid;gap:5px;font-size:10px;color:#dce5f3}
.rbgcd-field input,.rbgcd-field select,.rbgcd-field textarea{width:100%;padding:7px 8px;background:#0d1b2d;color:#fff;border:2px solid #93a6cf;font:11px RBUBoot,monospace;border-radius:0}
.rbgcd-field textarea{min-height:54px;resize:vertical}
.rbgcd-form-status{min-height:16px;margin-top:6px;font-size:10px;line-height:1.5;color:#ffe2b7}
.rbgcd-list{display:grid;gap:6px;margin-top:8px}
.rbgcd-seg{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;padding:8px 10px;background:#162846;border:1px solid #8393ac}
.rbgcd-seg-text{flex:1 1 220px;font-size:10px;line-height:1.55}
.rbgcd-seg-text b{display:block;color:#ffcc00;font-size:10px;letter-spacing:1px;margin-bottom:3px}
.rbgcd-seg-text span{color:#f5f8ff;word-break:break-word}
.rbgcd-empty{font-size:10px;color:#a9b6ca;padding:6px 0}
.rbgcd-note{color:#ffe2b7;font-size:10px;line-height:1.5;margin-top:10px}
`;
 function injectCSS(){if(root.document&&root.document.getElementById('rbgcd-css'))return;const st=root.document.createElement('style');st.id='rbgcd-css';st.textContent=CSS;root.document.head.appendChild(st);}
 let matchup=null,headgearPick=null,pickKey='';
 function clean(value,max){return value==null?'':String(value).trim().slice(0,max||160);}
 function readField(map,key){try{return map!=null&&root.ds_map_exists&&root.ds_map_exists(map,key)?root.ds_map_find_value(map,key):null;}catch(_){return null;}}
 function toNumber(value){if(value==null||value==='')return null;const n=Number(value);return Number.isFinite(n)?n:null;}
 function listSize(list){try{const n=Number(root.ds_list_size?.(list));return Number.isFinite(n)?n:0;}catch(_){return 0;}}
 function teamByField(master,id){
  const teams=master&&master.gmlteamlist;if(teams==null)return null;
  let indexed=null;
  try{
   const n=listSize(teams);
   for(let i=0;i<n;i++){
    const t=root.ds_list_find_value(teams,i);
    if(t==null)continue;
    if(toNumber(readField(t,'uid'))===id)return t;
    if(i===id&&!indexed)indexed=t;
   }
  }catch(_){}
  return indexed;
 }
 function teamLabel(team,fallback){const value=readField(team,'name');const name=clean(typeof value==='string'||typeof value==='number'?value:'',120);return name||fallback;}
 function nativeMatchup(){
  try{
   const master=root.RBC27?.master?.();
   if(!master||root.global?.gmlexhibition||root.global?.rbCollegeExhibition)return null;
   const schedule=master.gmlschedule,teams=master.gmlteamlist;
   if(schedule==null||teams==null||!root.ds_exists?.(schedule,2))return null;
   const myId=toNumber(master.gmlmyteam_id);
   if(myId===null||myId<0)return null;
   const currentWeek=toNumber(master.gmlweek)||1;
   const myTeam=teamByField(master,myId),myLabel=teamLabel(myTeam,'Your Team');
   let best=null;
   for(let i=0;i<listSize(schedule);i++){
    const fixture=root.ds_list_find_value(schedule,i);
    if(fixture==null)continue;
    const rawAway=toNumber(readField(fixture,'away_team')),rawHome=toNumber(readField(fixture,'home_team'));
    if(rawAway===null||rawHome===null||rawAway===rawHome)continue;
    const awayTeam=teamByField(master,rawAway),homeTeam=teamByField(master,rawHome);
    const awayId=toNumber(readField(awayTeam,'uid'))??rawAway,homeId=toNumber(readField(homeTeam,'uid'))??rawHome;
    if(awayId!==myId&&homeId!==myId)continue;
    const awayScore=toNumber(readField(fixture,'away_score')),homeScore=toNumber(readField(fixture,'home_score'));
    const played=awayScore!==null&&homeScore!==null&&awayScore>=0&&homeScore>=0;
    if(played)continue;
    const week=toNumber(readField(fixture,'week'))||0;
    if(week<currentWeek)continue;
    if(!best||week<best.week){
     best={week,away:teamLabel(awayTeam,awayId===myId?myLabel:'Away'),home:teamLabel(homeTeam,homeId===myId?myLabel:'Home'),
      stadium:clean(readField(homeTeam,'stadium')||readField(homeTeam,'stadium_name')||'',160)||null};
    }
   }
   if(!best)return null;
   let broadcast=null;
   try{const b=root.RBUBroadcastSettings?.get?.();broadcast=clean(b?.network||b?.package||'',120)||null;}catch(_){}
   return {home:best.home,away:best.away,stadium:best.stadium,weather:null,broadcast,homeRank:null,awayRank:null,stakes:best.week>0?'Week '+best.week+' regular season':null,source:'schedule'};
  }catch(_){return null;}
 }
 function setMatchup(data){
  if(!data||typeof data!=='object')return false;
  const home=clean(data.home,120),away=clean(data.away,120);
  if(!home||!away)return false;
  matchup={home,away,stadium:clean(data.stadium,160)||null,weather:clean(data.weather,120)||null,broadcast:clean(data.broadcast,120)||null,homeRank:data.homeRank!=null?clean(data.homeRank,8)||null:null,awayRank:data.awayRank!=null?clean(data.awayRank,8)||null:null,stakes:clean(data.stakes,200)||null};
  headgearPick=null;
  if(root.document?.getElementById('rbgcd-overlay'))refresh();
  return true;
 }
 function currentMatchup(){
  if(root.RBECoachDashboard?.coachSide?.()==='college')return nativeMatchup();
  const live=root.RBEStadiumPreview?.readState?.();
  if(live&&live.home&&live.away){
   return {home:clean(live.home,120),away:clean(live.away,120),stadium:clean(live.stadium,160)||null,weather:clean(live.weather,120)||null,broadcast:clean(live.broadcast,120)||null,homeRank:null,awayRank:null,stakes:null,source:'exhibition'};
  }
  if(matchup)return {...matchup,source:'manual'};
  return nativeMatchup();
 }
 function buildUI(){
  injectCSS();
  const p=root.document?.getElementById('rbgcd-overlay');if(p)return p;
  const d=root.document,o=d.createElement('dialog');o.id='rbgcd-overlay';o.setAttribute('aria-label','College GameDay');
  const options=SEGMENTS.map(x=>'<option value="'+x+'">'+x.replace(/-/g,' ').toUpperCase()+'</option>').join('');
  o.innerHTML='<div class="rbgcd-panel"><div class="rbgcd-head"><div><div class="rbgcd-kicker">PREGAME SHOW</div><div class="rbgcd-title">COLLEGE GAMEDAY</div></div><button type="button" class="rbgcd-btn" id="rbgcd-close">BACK</button></div><div id="rbgcd-body"></div><div class="rbgcd-section">ADD SHOW SEGMENT</div><div class="rbgcd-form"><label class="rbgcd-field">SEGMENT TYPE<select id="rbgcd-type" aria-label="Segment type">'+options+'</select></label><label class="rbgcd-field">TITLE<input id="rbgcd-title" maxlength="120" placeholder="Show segment title" aria-label="Segment title"></label><label class="rbgcd-field">SCRIPT<textarea id="rbgcd-seg-body" maxlength="600" rows="2" placeholder="Short script or note" aria-label="Segment script"></textarea></label><button type="button" class="rbgcd-btn primary" id="rbgcd-add">ADD SEGMENT</button><div class="rbgcd-form-status" id="rbgcd-form-status" role="status"></div></div><div class="rbgcd-section">SAVED SHOW SEGMENTS</div><div class="rbgcd-list" id="rbgcd-list"></div><div class="rbgcd-note">Matchup details come from the active stadium preview, your next scheduled game, or a manual matchup. Predictions are yours and do not change game results.</div></div>';
  d.body.appendChild(o);
  o.querySelector('#rbgcd-close').addEventListener('click',close);
  o.querySelector('#rbgcd-add').addEventListener('click',()=>{
   const type=o.querySelector('#rbgcd-type').value,title=o.querySelector('#rbgcd-title'),script=o.querySelector('#rbgcd-seg-body'),status=o.querySelector('#rbgcd-form-status');
   const result=add({id:newId('gameday'),type,title:title.value,body:script.value});
   if(!result.ok){status.textContent=result.error==='storage-unavailable'?'Local storage is unavailable.':'Add a segment type, title and short script.';return;}
   title.value='';script.value='';refresh();status.textContent='Segment added: '+result.segment.title+'.';
  });
  o.addEventListener('cancel',e=>{e.preventDefault();close();});
  o.addEventListener('close',()=>{if(root.document?.getElementById('rbgcd-overlay')===o)close();});
  o.addEventListener('pointerdown',e=>{e.stopPropagation();if(e.target===o)close();});
  for(const ev of ['keydown','keyup','keypress','pointerup','mousedown','mouseup','click'])o.addEventListener(ev,e=>e.stopPropagation());
  return o;
 }
 function renderSegments(o){
  const box=o.querySelector('#rbgcd-list'),d=root.document;if(!box)return;
  box.replaceChildren();
  const segs=list();
  if(!segs.length){const empty=d.createElement('div');empty.className='rbgcd-empty';empty.textContent='Saved GameDay segments appear here.';box.appendChild(empty);return;}
  for(const seg of segs){
   const item=d.createElement('div');item.className='rbgcd-seg';
   const text=d.createElement('div');text.className='rbgcd-seg-text';
   const title=d.createElement('b');title.textContent=seg.title.toUpperCase()+' • '+seg.type.replace(/-/g,' ').toUpperCase();
   const body=d.createElement('span');body.textContent=seg.body;text.append(title,body);
   const del=d.createElement('button');del.type='button';del.className='rbgcd-btn';del.textContent='DELETE';del.setAttribute('aria-label','Delete segment '+seg.title);
   del.addEventListener('click',()=>{const r=remove(seg.id);refresh();const status=o.querySelector('#rbgcd-form-status');if(status)status.textContent=r.ok?'Segment deleted.':'Could not delete segment.';});
   item.append(text,del);box.appendChild(item);
  }
 }
 function refresh(){
  if(!root.document)return null;
  const o=buildUI(),body=o.querySelector('#rbgcd-body'),d=root.document;if(!body)return o;body.replaceChildren();
  const row=(title,value)=>{const e=d.createElement('div');e.className='rbgcd-row';const b=d.createElement('b');b.textContent=title;const v=d.createElement('div');v.className='rbgcd-value';v.textContent=value==null||value===''?'Not available':String(value);e.append(b,v);body.appendChild(e);return e;};
  const m=currentMatchup();
  const nextKey=JSON.stringify([m?.source,m?.away,m?.home,m?.stakes,root.RBC27?.master?.()?.gmlyear]);
  if(nextKey!==pickKey){headgearPick=null;pickKey=nextKey;}
  if(m){
   const away=(m.awayRank?'#'+m.awayRank+' ':'')+m.away;
   const home=(m.homeRank?'#'+m.homeRank+' ':'')+m.home;
   const main=row('FEATURED MATCHUP',away+' @ '+home);
   const pickRow=d.createElement('div');pickRow.className='rbgcd-pick';pickRow.setAttribute('role','status');
   const actions=d.createElement('div');actions.className='rbgcd-actions';
   for(const team of [m.away,m.home]){
    const b=d.createElement('button');b.type='button';b.className='rbgcd-btn';b.textContent='PICK '+team.toUpperCase();
    b.addEventListener('click',()=>{headgearPick=team;pickRow.textContent='Your headgear pick: '+team;});
    actions.appendChild(b);
   }
   pickRow.textContent=headgearPick?'Your headgear pick: '+headgearPick:'Choose a team for your headgear prediction.';
   main.appendChild(actions);main.appendChild(pickRow);
   row('HOST STADIUM',m.stadium||'Not available');
   if(m.weather)row('WEATHER',m.weather);
   if(m.broadcast)row('BROADCAST',m.broadcast);
   if(m.stakes)row('GAME STAKES',m.stakes);
  }else{
   row('FEATURED MATCHUP','No matchup available');
   const hint=d.createElement('div');hint.className='rbgcd-empty';hint.textContent='Open a scheduled Coach Mode game or an exhibition stadium preview to load a matchup.';body.appendChild(hint);
  }
  renderSegments(o);
  return o;
 }
 function show(){
  const o=buildUI();
  refresh();
  if(!o.open){try{o.showModal();}catch(_){close();return false;}}
  const first=o.querySelector('.rbgcd-actions button')||o.querySelector('#rbgcd-close');
  try{first?.focus?.();}catch(_){}
  return true;
 }
 function close(){
  const o=root.document?.getElementById('rbgcd-overlay');if(!o)return;
  try{if(o.open)o.close();}catch(_){}
  o.remove();
 }
 function toggle(){const o=buildUI();if(o.open)close();else return show();}
 root.RBUCollegeGameDay={segments:()=>SEGMENTS.slice(),setMatchup,currentMatchup,validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);

