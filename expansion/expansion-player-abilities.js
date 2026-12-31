/* Player Abilities. Original abilities based on All-Pro Football 2K8, Madden, College Football.
   Native-map identity, automatic assignments, match-scoped X-Factor progress and
   offline gameplay modifiers for human and CPU players. Online matches exclude all modifiers. */
(function(root){
 'use strict';
 if(root.RBUPlayerAbilities)return;
 const KEY='rb_expansion_player_abilities_v1';
 const OWNER='expansion/player-abilities';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_pa_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function readRaw(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));cache=list.map(clone);return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 let cache=null;
 function all(){if(!cache)cache=readRaw().map(clone);return cache;}
 function invalidate(){cache=null;}
 const TIERS=Object.freeze({bronze:0.35,silver:0.55,gold:0.75,platinum:1});
 const ABILITIES=['deep-accuracy','pocket-awareness','route-running','contested-catching','breakaway-speed','power-running','pass-protection','edge-rushing','run-stopping','coverage','ball-hawking','leadership','clutch'];
 const ABILITY_INFO=Object.freeze({
  'deep-accuracy':{name:'Deep Accuracy',description:'Fits tight windows on deep throws.'},
  'pocket-awareness':{name:'Pocket Awareness',description:'Stays calm and accurate under pressure.'},
  'route-running':{name:'Route Running',description:'Gets separation and reaches off-target passes.'},
  'contested-catching':{name:'Contested Catching',description:'Wins the ball in traffic.'},
  'breakaway-speed':{name:'Breakaway Speed',description:'Pulls away from defenders in the open field.'},
  'power-running':{name:'Power Running',description:'Breaks tackles and shrugs off dives.'},
  'pass-protection':{name:'Pass Protection',description:'Anchors the pocket and slows the rush.'},
  'edge-rushing':{name:'Edge Rushing',description:'Wins the edge and closes on the quarterback.'},
  'run-stopping':{name:'Run Stopping',description:'Fills gaps and finishes tackles.'},
  'coverage':{name:'Coverage',description:'Sticks with receivers and contests throws.'},
  'ball-hawking':{name:'Ball Hawking',description:'Plays the ball in the air and creates takeaways.'},
  'leadership':{name:'Leadership',description:'Steadies the huddle and lifts the team.'},
  'clutch':{name:'Clutch',description:'Raises his game in decisive moments.'}
 });
 function info(ability){return ABILITY_INFO[ability]||{name:String(ability||'').replace(/-/g,' '),description:''};}
 function validate(a){
  if(!a||typeof a!=='object'||Array.isArray(a))return null;
  const id=String(a.id||'').trim();const name=String(a.name||'').trim();
  if(!id||!name)return null;
  const ability=String(a.ability||'').trim();if(!ABILITIES.includes(ability))return null;
  const out={id,name,ability,createdAt:Number(a.createdAt)||Date.now()};
  if(a.playerId!=null)out.playerId=String(a.playerId);
  if(a.rating!=null){const n=Number(a.rating);if(!Number.isFinite(n)||n<1||n>99)return null;out.rating=n;}
  if(a.tier!=null){if(!Object.hasOwn(TIERS,a.tier))return null;out.tier=a.tier;}
  return out;
 }
 function matches(a,playerId){return a.playerId!=null&&String(a.playerId)===String(playerId);}
 function list(ability){const out=all().map(clone);return ability?out.filter(x=>x.ability===ability):out;}
 function add(a){const v=validate(a);if(!v)return {ok:false,error:'invalid-ability'};const items=all();if(items.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};const next=items.concat([v]);if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true,ability:clone(v)};}
 function remove(id){const items=all();const next=items.filter(x=>x.id!==String(id));if(next.length===items.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){invalidate();return {ok:true,cleared:save([])};}
 const CSS='#rbpa-overlay{position:fixed;inset:0;z-index:99967;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}#rbpa-overlay.rbpa-open{display:flex}.rbpa-panel{background:#151922;border:3px solid #e8edf5;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}.rbpa-title{color:#f3f5fa;font-size:14px;margin-bottom:10px;text-align:center}.rbpa-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}.rbpa-btn{background:#c82435;color:#fff;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 const PROFILE_CSS='#rbpa-profile-panel{position:fixed;z-index:2147482995;display:none;box-sizing:border-box;overflow:auto;pointer-events:none;background:linear-gradient(160deg,#192132,#0e1520);color:#f4f6fb;border:3px solid #e8edf5;border-radius:4px;padding:6px 8px;font:10px/1.25 system-ui,-apple-system,Segoe UI,sans-serif;box-shadow:0 4px 0 #070b12}#rbpa-profile-panel.rbpa-open{display:block}#rbpa-profile-panel .rbpa-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:3px;color:#f5c84c;font-weight:800;font-size:10px;letter-spacing:.08em}#rbpa-profile-panel .rbpa-badge{padding:1px 5px;border-radius:2px;background:#f5c84c;color:#111722;font-weight:900;font-size:9px}#rbpa-profile-panel .rbpa-badge.x{background:#fff}#rbpa-profile-panel .rbpa-badge.x.active{background:#ff343f;color:#fff}#rbpa-profile-panel .rbpa-ab{padding:3px 0;border-top:1px solid #344054}#rbpa-profile-panel .rbpa-ab-name{font-weight:800;color:#fff}#rbpa-profile-panel .rbpa-ab-tier{color:#f5c84c;font-weight:700;margin-left:6px;font-size:9px}#rbpa-profile-panel .rbpa-ab-desc{color:#d5deeb}#rbpa-profile-panel .rbpa-gb{margin-top:3px;padding:4px 6px;border:1px solid #f5c84c;background:#0b111b;border-radius:3px}#rbpa-profile-panel .rbpa-gb.active{border-color:#ff343f;background:#241016}#rbpa-profile-panel .rbpa-gb-title{font-weight:900;color:#fff;letter-spacing:.04em}#rbpa-profile-panel .rbpa-gb.active .rbpa-gb-title{color:#ff5a63}#rbpa-profile-panel .rbpa-gb-line{color:#d5deeb}#rbpa-profile-panel .rbpa-empty{color:#c5cfdd}';
 function injectCSS(){const d=root.document;if(!d?.head||d.getElementById('rbpa-css'))return;const st=d.createElement('style');st.id='rbpa-css';st.textContent=CSS+PROFILE_CSS;d.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbpa-overlay'))return root.document.getElementById('rbpa-overlay');const o=root.document.createElement('div');o.id='rbpa-overlay';o.innerHTML='<div class="rbpa-panel"><div class="rbpa-title">PLAYER ABILITIES</div><div id="rbpa-body"></div><button class="rbpa-btn" id="rbpa-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbpa-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI(),body=o.querySelector('#rbpa-body');body.replaceChildren();const items=list();for(const a of items){const row=root.document.createElement('div');row.className='rbpa-row';row.textContent=a.name+' — '+a.ability+(a.rating?' ('+a.rating+')':'');body.appendChild(row);}if(!items.length)body.textContent='No abilities yet.';}
 function show(){buildUI();refresh();root.document.getElementById('rbpa-overlay').classList.add('rbpa-open');}
 function close(){const o=root.document.getElementById('rbpa-overlay');if(o)o.classList.remove('rbpa-open');}
 function toggle(){const o=root.document.getElementById('rbpa-overlay');if(o&&o.classList.contains('rbpa-open'))close();else show();}
 // Explicit player assignments only. Never infer identity from a display name.
 function receiverBonus(player,assignments){
  if(!player||player.id==null)return 0;
  const id=String(player.id),seen=new Map();let bonus=0;
  for(const a of assignments||[]){
   if(!a||a.playerId==null||String(a.playerId)!==id)continue;
   if(a.ability!=='route-running'&&a.ability!=='contested-catching')continue;
   const rating=Number(a.rating);if(!Number.isFinite(rating)||rating<=0)continue;
   const scale=a.tier==null?1:(Object.hasOwn(TIERS,a.tier)?TIERS[a.tier]:0);
   const value=Math.min(99,rating)/99*1.25*scale;
   seen.set(a.ability,Math.max(seen.get(a.ability)||0,value));
  }
  for(const value of seen.values())bonus+=value;
  return Math.min(2.5,bonus);
 }
 // Match-scoped Gamebreaker state. Native adapters must supply stable player
 // and play IDs; display names and broadcast guesses are not accepted.
 const GAMEBREAKERS=Object.freeze({
  unstoppable:{label:'Unstoppable',gain:['reception'],yards:15,target:3,loss:['failed-target'],lossLimit:2,requirement:'3 receptions of 15+ yards',lossText:'2 failed targets'},
  'freight-train':{label:'Freight Train',gain:['rush'],yards:10,target:3,loss:['tackle-for-loss'],lossLimit:1,requirement:'3 rushes of 10+ yards',lossText:'1 tackle for loss'},
  shutdown:{label:'Shutdown',gain:['coverage-stop'],yards:null,target:2,loss:['coverage-big-play'],lossLimit:1,requirement:'2 pass breakups or coverage stops',lossText:'1 coverage big play'},
  'field-general':{label:'Field General',gain:['completion'],yards:10,target:3,loss:['interception','sack'],lossLimit:1,requirement:'3 completions of 10+ yards',lossText:'1 interception or sack'}
 });
 const GB_BY_ABILITY=Object.freeze({
  'route-running':'unstoppable','contested-catching':'unstoppable',
  'power-running':'freight-train','breakaway-speed':'freight-train',
  'deep-accuracy':'field-general','pocket-awareness':'field-general',
  'coverage':'shutdown','ball-hawking':'shutdown','run-stopping':'shutdown','edge-rushing':'shutdown'
 });
 let match=null,matchController=null,matchSeq=0,coverageWatch=new Map();
 function beginMatch(id){if(typeof id!=='string'||!id.trim())return false;if(match?.id===id)return true;match={id,players:new Map(),seen:new Set()};coverageWatch.clear();return true;}
 function equipGamebreaker(playerId,ability){
  if(!match||playerId==null||!String(playerId).trim()||!Object.hasOwn(GAMEBREAKERS,ability))return false;
  if(match.players.has(String(playerId)))return match.players.get(String(playerId)).ability===ability;
  match.players.set(String(playerId),{ability,progress:0,failures:0,active:false});return true;
 }
 function gamebreakerState(playerId){const s=match?.players.get(String(playerId));return s?{...s,target:GAMEBREAKERS[s.ability].target}:null;}
 function recordGamebreakerEvent(e){
  if(!match||!e||e.matchId!==match.id||e.playerId==null||typeof e.playId!=='string'||!e.playId.trim())return null;
  const s=match.players.get(String(e.playerId));if(!s)return null;
  const rule=GAMEBREAKERS[s.ability],gain=rule.gain.includes(e.kind)&&(rule.yards===null||(typeof e.yards==='number'&&Number.isFinite(e.yards)&&e.yards>=rule.yards)),loss=rule.loss.includes(e.kind);
  if(!gain&&!loss)return gamebreakerState(e.playerId);
  const key=JSON.stringify([e.playId,String(e.playerId),e.kind]);if(match.seen.has(key)||match.seen.size>=10000)return gamebreakerState(e.playerId);
  match.seen.add(key);
  if(gain){s.failures=0;if(!s.active){s.progress=Math.min(rule.target,s.progress+1);s.active=s.progress===rule.target;}}
  if(loss&&s.active&&++s.failures>=rule.lossLimit){s.active=false;s.progress=0;s.failures=0;}
  return gamebreakerState(e.playerId);
 }
 function endMatch(){match=null;matchController=null;coverageWatch.clear();}
 function online(){try{return typeof root.RBC27?.online==='function'&&!!root.RBC27.online();}catch(_){return false;}}
 function practice(){try{return !!(root.RBEPracticeMode?.active?.()||root.RBC27CareerStart?.practice?.());}catch(_){return false;}}
 function startMatchForController(c){
  try{
   if(!c||online()||practice()){if(match||matchController){endMatch();}return match?.id??null;}
   if(c===matchController&&match)return match.id;
   matchController=c;matchSeq++;
   beginMatch('engine:'+matchSeq+':'+String(c.id??'match'));
   return match?.id??null;
  }catch(_){return match?.id??null;}
 }
 function ensureEngineMatch(){const c=root.RBC27?.controller?.();return c&&!online()&&!practice()?startMatchForController(c):null;}
 function assignedGamebreaker(playerId){
  if(playerId==null)return null;
  const assigned=all().filter(a=>matches(a,playerId)&&a.tier==='platinum'&&Number(a.rating)>=90);
  for(const ability of ['unstoppable','freight-train','field-general','shutdown']){
   if(assigned.some(a=>GB_BY_ABILITY[a.ability]===ability))return ability;
  }
  return null;
 }
 function equipAssignedGamebreaker(playerId){
  const ability=assignedGamebreaker(playerId);
  if(!ability)return false;
  if(match?.players.has(String(playerId)))return match.players.get(String(playerId)).ability===ability;
  return equipGamebreaker(playerId,ability);
 }
 function activeReceiverBonus(playerId,matchId){if(!match||match.id!==matchId)return 0;const s=gamebreakerState(playerId);return s?.active&&s.ability==='unstoppable'?1.5:0;}
 function gamebreakerSnapshot(){return match?{matchId:match.id,players:[...match.players.keys()].map(playerId=>({playerId,...gamebreakerState(playerId)}))}:null;}
 function pruneAuto(playerId){
  try{
   const items=all();let removed=0;
   for(let i=items.length-1;i>=0;i--){const a=items[i];if(a&&a.id.startsWith('auto:')&&a.playerId!=null&&String(a.playerId)===String(playerId)){items.splice(i,1);removed++;}}
   if(removed)save(items);
  }catch(_){}
 }
 function autoPlayId(kind,ctx){
  if(ctx&&ctx.playId!=null)return String(ctx.playId);
  const c=root.RBC27?.controller?.()||{},b=ctx?.ball||null;
  return [kind,c.gmlsnaps??'',c.gmldown??'',c.gmlminutes??'',c.gmlseconds??'',b?.id??''].join(':');
 }
 function coveragePlayId(ctx){
  if(ctx&&ctx.playId!=null)return String(ctx.playId);
  const c=root.RBC27?.controller?.()||{};
  return ['coverage',c.id??'',c.gmlsnaps??''].join(':');
 }
 function recordCoverageBigPlay(receiverId,yards){
  try{
   if(online()||practice()||!match||receiverId==null||!Number.isFinite(Number(yards))||Number(yards)<25)return null;
   const w=coverageWatch.get(String(receiverId));if(!w)return null;
   const playId=coveragePlayId();if(w.playId!==playId)return null;
   if(!match.players.has(w.playerId))equipAssignedGamebreaker(w.playerId);
   return recordGamebreakerEvent({matchId:match.id,playId:playId+':big',playerId:w.playerId,kind:'coverage-big-play'});
  }catch(_){return null;}
 }
 function recordPlayerEvent(player,kind,ctx={}){
  try{
   if(player==null||!kind||online()||practice())return null;
   const id=nativePlayerId(player);if(!id)return null;
   const mid=match?.id||ensureEngineMatch();if(!mid)return null;
   if(!match?.players.has(String(id))){if(!equipAssignedGamebreaker(id))return null;}
   return recordGamebreakerEvent({matchId:mid,playerId:id,playId:autoPlayId(kind,ctx),kind,yards:ctx.yards});
  }catch(_){return null;}
 }
 function abilityWeight(playerId,names){
  if(playerId==null)return 0;let weight=0;
  for(const a of all()){if(matches(a,playerId)&&names.includes(a.ability))weight=Math.max(weight,TIERS[a.tier]??1);}
  return weight;
 }
 function abilityActive(playerId,name){const s=gamebreakerState(playerId);return !!(s?.active&&s.ability===name);}
 function tierOf(rating){return rating>=95?'platinum':rating>=90?'gold':rating>=85?'silver':'bronze';}
 function assignRosterAbilities(players){
  if(!Array.isArray(players))return {ok:false,error:'invalid-roster'};
  const items=all(),ids=new Set(items.map(a=>a.id));let added=0,updated=0,removed=0;
  const skills={QB:{accuracy:'deep-accuracy',awareness:'pocket-awareness'},WR:{routeRunning:'route-running',catching:'contested-catching'},TE:{routeRunning:'route-running',catching:'contested-catching'},RB:{speed:'breakaway-speed',strength:'power-running'},OL:{blocking:'pass-protection'},DL:{passRush:'edge-rushing',runDefense:'run-stopping'},LB:{runDefense:'run-stopping',coverage:'coverage'},DB:{coverage:'coverage',catching:'ball-hawking'}};
  for(const p of players){
   if(!p||p.id==null||!String(p.id).trim()||!p.name||!p.ratings)continue;
   const pid=String(p.id);
   for(const [skill,ability] of Object.entries(skills[String(p.position).toUpperCase()]||{})){
    const raw=p.ratings[skill];if(typeof raw!=='number'||!Number.isFinite(raw))continue;
    const rating=Math.min(99,Math.round(raw));
    const existing=items.find(a=>matches(a,pid)&&a.ability===ability);
    if(rating<80){
     if(existing&&existing.id.startsWith('auto:')){items.splice(items.indexOf(existing),1);ids.delete(existing.id);removed++;}
     continue;
    }
    const tier=tierOf(rating);
    if(existing){
     if(existing.id.startsWith('auto:')&&(existing.rating!==rating||existing.tier!==tier||existing.name!==p.name)){existing.rating=rating;existing.tier=tier;existing.name=p.name;updated++;}
     continue;
    }
    const id='auto:'+JSON.stringify([pid,ability]);if(ids.has(id))continue;
    const a=validate({id,name:p.name,playerId:pid,ability,rating,tier});
    if(a){items.push(a);ids.add(id);added++;}
   }
  }
  if(added||updated||removed){if(!save(items))return {ok:false,error:'storage-unavailable'};}
  return {ok:true,added,updated,removed};
 }
 function mapIsValid(m){
  if(m==null||m===-4)return false;
  if(typeof root.ds_exists==='function'){try{return !!root.ds_exists(m,1);}catch(_){return false;}}
  return typeof m==='object'&&!Array.isArray(m);
 }
 function mapGet(m,k){
  try{if(typeof root.ds_map_find_value==='function')return root.ds_map_find_value(m,k);}catch(_){}
  try{return m?.[k];}catch(_){return undefined;}
 }
 function mapOf(p){
  if(p==null)return null;
  if(typeof p==='number')return p;
  if(typeof p!=='object'||Array.isArray(p))return null;
  if('gmlpmap' in p)return p.gmlpmap;
  return p;
 }
 function nativePlayerId(p){
  try{
   if(p==null)return null;
   const hasNativeRuntime=typeof root.ds_map_find_value==='function'||typeof root.ds_exists==='function';
   if(typeof p==='object'&&!Array.isArray(p)&&!('gmlpmap' in p)&&!hasNativeRuntime&&p.id!=null)return String(p.id);
   const m=mapOf(p);
   if(m==null||m===-4)return p&&typeof p==='object'&&!('gmlpmap' in p)&&p.id!=null&&!hasNativeRuntime?String(p.id):null;
   if(!mapIsValid(m))return null;
   const first=String(mapGet(m,'fname')??'').trim(),last=String(mapGet(m,'lname')??'').trim();
   if(!first||!last){
    if(p&&typeof p==='object'&&!('gmlpmap' in p)&&p.id!=null&&!hasNativeRuntime)return String(p.id);
    return null;
   }
   const pos=Number(mapGet(m,'position')),rand=mapGet(m,'randnum'),skin=mapGet(m,'skin'),fx=mapGet(m,'face_x'),fy=mapGet(m,'face_y');
   const fingerprint=JSON.stringify([first,last,Number.isFinite(pos)?pos:'',rand??'',skin??'',fx??'',fy??'']);
   const id='native:'+fingerprint;
   const previous=mapGet(m,'rb_ability_id');
   // Native roster loaders recycle map handles and overwrite the occupant's
   // fields. Only reuse the cached id when it still names the current
   // occupant; otherwise the old id is stale and must not leak abilities.
   if(previous!==id){
    if(typeof previous==='string'&&previous.trim())pruneAuto(previous);
    if(typeof root.ds_map_set==='function'){try{root.ds_map_set(m,'rb_ability_id',id);}catch(_){}}
   }
   return id;
  }catch(_){return null;}
 }
 const nativeSeen=new Map();
 function nativeProfile(p){
  try{
   const id=nativePlayerId(p);if(!id)return null;
   const m=mapOf(p);if(!mapIsValid(m))return null;
   const posNum=Number(mapGet(m,'position'));const pos=({1:'QB',2:'RB',3:'TE',4:'WR',5:'OL',6:'DL',7:'LB',8:'DB',9:'DB'})[posNum];
   if(!pos)return null;
   const num=k=>{const n=Number(mapGet(m,k));return Number.isFinite(n)?Math.max(0,Math.min(10,n)):0;};
   const skill=num('skill'),speed=num('speed'),strength=num('strength'),stamina=num('stamina');
   const rating=n=>Math.max(1,Math.min(99,Math.round(n*10)));
   let ratings=null;
   if(pos==='QB')ratings={accuracy:rating(skill),awareness:rating(skill)};
   else if(pos==='RB')ratings={speed:rating(speed),strength:rating(strength)};
   else if(pos==='WR'||pos==='TE')ratings={routeRunning:rating(speed),catching:rating(skill)};
   else if(pos==='OL')ratings={blocking:rating(Math.max(strength,skill))};
   else if(pos==='DL')ratings={passRush:rating(Math.max(skill,speed)),runDefense:rating(strength)};
   else if(pos==='LB')ratings={runDefense:rating(strength),coverage:rating(skill)};
   else if(pos==='DB')ratings={coverage:rating(Math.max(skill,speed)),catching:rating(skill)};
   const signature=[posNum,skill,speed,strength,stamina].join(':');
   if(nativeSeen.get(id)!==signature){
    const first=String(mapGet(m,'fname')??'').trim(),last=String(mapGet(m,'lname')??'').trim();
    const result=assignRosterAbilities([{id,name:(first+' '+last).trim(),position:pos,ratings}]);
    if(result.ok!==false)nativeSeen.set(id,signature);
   }
   return profileAbilities(id);
  }catch(_){return null;}
 }
 function profileAbilities(playerId){
  if(playerId==null)return {abilities:[],gamebreaker:null,designation:null};
  const id=String(playerId);
  const abilities=all().filter(a=>matches(a,id)).map(a=>Object.assign({},a,{description:info(a.ability).description,tierLabel:tierLabel(a.tier)}));
  const assigned=assignedGamebreaker(id);
  const state=gamebreakerState(id)||(assigned?{ability:assigned,progress:0,failures:0,active:false,target:GAMEBREAKERS[assigned].target}:null);
  const gb=state?Object.assign({},state,{rule:clone(GAMEBREAKERS[state.ability]),label:GAMEBREAKERS[state.ability].label,requirement:GAMEBREAKERS[state.ability].requirement,lossText:GAMEBREAKERS[state.ability].lossText}):null;
  const designation=gb?'X-FACTOR':abilities.some(a=>a.tier==='gold'||a.tier==='platinum')?'SUPERSTAR':abilities.length?'ABILITIES':null;
  return {abilities,gamebreaker:gb,designation};
 }
 function tierLabel(tier){return tier==='platinum'?'X-FACTOR':tier==='gold'?'SUPERSTAR':String(tier||'unranked').toUpperCase();}
 function drawPlayerMarker(ctx,playerId,x,y,scale=1){
  const profile=profileAbilities(playerId),state=profile.gamebreaker;
  const superstar=!state&&profile.abilities.some(a=>a.tier==='gold'||a.tier==='platinum');
  if((!state&&!superstar)||!ctx||![x,y,scale].every(Number.isFinite)||scale<=0)return false;
  ctx.save();
  try{
   ctx.translate(Math.round(x),Math.round(y));ctx.scale(scale,scale);
   if(superstar){
    ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?4.2:10;const px=Math.cos(a)*r,py=Math.sin(a)*r;if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);}ctx.closePath();
    ctx.lineWidth=3;ctx.strokeStyle='#171923';ctx.stroke();ctx.fillStyle='#f5c84c';ctx.fill();return true;
   }
   // Large white X with dark outline; turns red while the Gamebreaker is active.
   ctx.lineCap='square';ctx.lineWidth=6;ctx.strokeStyle='#171923';
   ctx.beginPath();ctx.moveTo(-8,-8);ctx.lineTo(8,8);ctx.moveTo(8,-8);ctx.lineTo(-8,8);ctx.stroke();
   ctx.lineWidth=3.2;ctx.strokeStyle=state.active?'#ff343f':'#ffffff';
   ctx.beginPath();ctx.moveTo(-8,-8);ctx.lineTo(8,8);ctx.moveTo(8,-8);ctx.lineTo(-8,8);ctx.stroke();
   const target=GAMEBREAKERS[state.ability].target;
   for(let i=0;i<target;i++){ctx.fillStyle=i<state.progress?(state.active?'#ff343f':'#ffffff'):'#505660';ctx.fillRect(i*5-target*2.5,10,4,2.5);}
   return true;
  }finally{ctx.restore();}
 }
 function renderProfile(container,playerId){
  if(!container||!root.document)return false;
  const data=profileAbilities(playerId);container.replaceChildren();
  const add=(value,cls)=>{const row=root.document.createElement('div');row.className=cls||'rbpa-row';row.textContent=value;container.appendChild(row);return row;};
  add('PLAYER ABILITIES');
  for(const a of data.abilities){
   add(info(a.ability).name.toUpperCase()+' | '+tierLabel(a.tier)+(a.rating!=null?' | '+a.rating:''),'rbpa-row rbpa-ab');
   if(a.description)add(a.description,'rbpa-row rbpa-desc');
  }
  if(!data.abilities.length)add('No assigned abilities','rbpa-row rbpa-empty');
  if(data.gamebreaker){
   const g=data.gamebreaker;
   add(g.label.toUpperCase()+' | '+(g.active?'ACTIVE':g.progress+'/'+g.target),'rbpa-row rbpa-gb');
   add('Activate: '+g.requirement,'rbpa-row');
   add('Deactivate: '+g.lossText,'rbpa-row');
  }
  return true;
 }
 let profilePanel=null,profileTimer=null,lastPanelKey='';
 function hideProfilePanel(){if(profilePanel)profilePanel.classList.remove('rbpa-open');lastPanelKey='';}
 function updateProfilePanel(){
  const d=root.document;if(!d?.body)return false;
  const roomName=typeof root.room_get_name==='function'&&root.g_pBuiltIn?(()=>{try{return root.room_get_name(root.g_pBuiltIn.room);}catch(_){return '';}})():'';
  const isProfile=roomName==='rm_profile_player'||(!roomName&&root.g_pBuiltIn?.room===22);
  if(!isProfile){hideProfilePanel();return false;}
  const master=root.RBC27?.master?.();const m=master?.gmlplayer_profile;
  if(m==null||m===-4||!mapIsValid(m)){hideProfilePanel();return false;}
  const pos=Number(mapGet(m,'position'));if(!(pos>=1&&pos<=9)){hideProfilePanel();return false;}
  const p={gmlpmap:m};const prof=nativeProfile(p);if(!prof){hideProfilePanel();return false;}
  const id=nativePlayerId(p)||'';
  if(!profilePanel){
   injectCSS();
   profilePanel=d.createElement('div');profilePanel.id='rbpa-profile-panel';d.body.appendChild(profilePanel);
  }
  const key=JSON.stringify([id,prof.abilities.map(a=>[a.ability,a.tier,a.rating]),prof.gamebreaker&&{a:prof.gamebreaker.ability,p:prof.gamebreaker.progress,t:prof.gamebreaker.target,active:prof.gamebreaker.active}]);
  const canvas=d.getElementById('canvas');const rect=canvas?.getBoundingClientRect?.();
  if(rect&&root.innerWidth&&root.innerHeight){
   const below=Math.max(0,root.innerHeight-rect.bottom-8);
   if(below>=120){profilePanel.style.left=Math.max(0,rect.left)+'px';profilePanel.style.width=Math.max(240,rect.width)+'px';profilePanel.style.top=(rect.bottom+4)+'px';profilePanel.style.bottom='auto';profilePanel.style.maxHeight=Math.max(100,below-4)+'px';}
   else{const w=Math.min(460,Math.max(260,rect.width-16));profilePanel.style.left=Math.max(8,rect.left+8)+'px';profilePanel.style.width=w+'px';profilePanel.style.top='auto';profilePanel.style.bottom=Math.max(8,root.innerHeight-rect.bottom+8)+'px';profilePanel.style.maxHeight=Math.min(190,Math.max(90,rect.height*0.48))+'px';}
  }
  if(key!==lastPanelKey){
   profilePanel.replaceChildren();
   const head=d.createElement('div');head.className='rbpa-head';
   const title=d.createElement('span');title.textContent='PLAYER ABILITIES';head.appendChild(title);
   if(prof.designation){const badge=d.createElement('span');badge.className='rbpa-badge'+(prof.gamebreaker?' x':'')+(prof.gamebreaker&&prof.gamebreaker.active?' active':'');badge.textContent=prof.designation;head.appendChild(badge);}
   profilePanel.appendChild(head);
   for(const a of prof.abilities){
    const wrap=d.createElement('div');wrap.className='rbpa-ab';
    const name=d.createElement('div');name.className='rbpa-ab-name';name.textContent=info(a.ability).name;
    const tier=d.createElement('span');tier.className='rbpa-ab-tier';tier.textContent=tierLabel(a.tier)+(a.rating!=null?' '+a.rating:'');name.appendChild(tier);wrap.appendChild(name);
    const desc=d.createElement('div');desc.className='rbpa-ab-desc';desc.textContent=info(a.ability).description;wrap.appendChild(desc);
    profilePanel.appendChild(wrap);
   }
   if(!prof.abilities.length){const empty=d.createElement('div');empty.className='rbpa-empty';empty.textContent='No abilities assigned for this player yet.';profilePanel.appendChild(empty);}
   if(prof.gamebreaker){
    const g=prof.gamebreaker,box=d.createElement('div');box.className='rbpa-gb'+(g.active?' active':'');
    const t=d.createElement('div');t.className='rbpa-gb-title';t.textContent=g.label.toUpperCase()+' — '+(g.active?'ACTIVE':g.progress+'/'+g.target);box.appendChild(t);
    const r=d.createElement('div');r.className='rbpa-gb-line';r.textContent='Activate: '+g.requirement;box.appendChild(r);
    const l=d.createElement('div');l.className='rbpa-gb-line';l.textContent=(g.active?'Deactivate: ':'Ends on: ')+g.lossText;box.appendChild(l);
    profilePanel.appendChild(box);
   }
   lastPanelKey=key;
  }
  profilePanel.classList.add('rbpa-open');return true;
 }
 function startTimers(){
  if(profileTimer||typeof root.setInterval!=='function')return;
  syncEngine();
  profileTimer=root.setInterval(()=>{try{syncEngine();updateProfilePanel();}catch(_){}},250);
 }
 function stopTimers(){if(profileTimer&&typeof root.clearInterval==='function'){root.clearInterval(profileTimer);profileTimer=null;}}
 function syncEngine(){try{if(root.RBC27&&typeof root.RBC27.controller==='function')startMatchForController(root.RBC27.controller());}catch(_){}}
 // Native gameplay modifiers. Owners apply these at the real decision point;
 // this module never takes a second hook owner.
 function receiverReadModifier(read,ctx){
  try{
   if(online()||practice()||!read||!Number.isFinite(Number(read.quality)))return read;
   const player=ctx?.player||read.player;const rid=nativePlayerId(player);
   if(match&&rid&&Array.isArray(ctx?.defenders)&&Number.isFinite(Number(player?.x))&&Number.isFinite(Number(player?.y))){
    let nearest=null,nd=Infinity;
    for(const d of ctx.defenders){if(!d||d.gmldead||!Number.isFinite(Number(d.x))||!Number.isFinite(Number(d.y)))continue;const dist=Math.hypot(Number(d.x)-Number(player.x),Number(d.y)-Number(player.y));if(dist<nd){const did=nativePlayerId(d);if(did){nd=dist;nearest=did;}}}
    if(nearest)coverageWatch.set(String(rid),{playerId:nearest,playId:coveragePlayId()});
   }
   let bonus=rid?receiverBonus({id:rid},all())+(match&&activeReceiverBonus(rid,match.id)):0;
   const qid=nativePlayerId(ctx?.qb);
   if(qid)bonus+=abilityWeight(qid,['deep-accuracy'])*0.9+abilityWeight(qid,['pocket-awareness'])*0.6+(abilityActive(qid,'field-general')?0.6:0);
   if(bonus<=0)return read;
   return Object.assign({},read,{quality:Number(read.quality)+Math.min(4.5,bonus)});
  }catch(_){return read;}
 }
 function catchReachModifier(value,ctx){
  try{
   if(online()||practice())return value;
   const player=ctx?.player,id=nativePlayerId(player);if(!id)return value;
   let bonus=0;
   if(player.gmloffense){
    bonus=abilityWeight(id,['route-running'])*1.8+abilityWeight(id,['contested-catching'])*1.4+(abilityActive(id,'unstoppable')?2.2:0);
   }else{
    bonus=Math.max(abilityWeight(id,['coverage']),abilityWeight(id,['ball-hawking']))*1.2+(abilityActive(id,'shutdown')?1.6:0);
   }
   const base=Number(value);return Number.isFinite(base)?base+bonus:value;
  }catch(_){return value;}
 }
 function catchSaveBobbleModifier(canSave,ctx){
  try{
   if(online()||practice())return canSave;
   const player=ctx?.player,id=nativePlayerId(player);if(!id)return canSave;
   const w=abilityWeight(id,['contested-catching']),active=abilityActive(id,'unstoppable');
   const chance=Math.min(0.65,w*0.45+(active?0.25:0));
   return !!canSave||(chance>0&&Math.random()<chance);
  }catch(_){return canSave;}
 }
 function catchBreakupModifier(value,ctx){
  try{
   if(!online()&&!practice()&&ctx?.player)recordPlayerEvent(ctx.player,'coverage-stop',{playId:coveragePlayId(ctx)});
   return value;
  }catch(_){return value;}
 }
 function catchTippedModifier(tipped,ctx){
  try{
   if(!online()&&!practice()&&tipped&&ctx?.inst&&!ctx.inst.gmloffense)recordPlayerEvent(ctx.inst,'coverage-stop',{playId:coveragePlayId(ctx)});
   return tipped;
  }catch(_){return tipped;}
 }
 function tackleStrengthModifier(value,ctx){
  try{
   if(online()||practice()||!Number.isFinite(Number(value)))return value;
   let v=Number(value);
   const target=ctx?.target,attacker=ctx?.attacker;
   if(target&&target.gmloffense){
    const id=nativePlayerId(target);
    if(id){
     const mod=-abilityWeight(id,['power-running'])*0.16-abilityWeight(id,['breakaway-speed'])*0.10-(abilityActive(id,'freight-train')?0.18:0);
     v*=1+mod;
    }
   }
   if(attacker&&!attacker.gmloffense){
    const id=nativePlayerId(attacker);
    if(id){
     const w=Math.max(abilityWeight(id,['run-stopping']),abilityWeight(id,['edge-rushing']),abilityWeight(id,['coverage'])*0.5);
     v*=1+w*0.12+(abilityActive(id,'shutdown')?0.12:0);
    }
   }
   return Math.max(0.6,Math.min(1.5,v));
  }catch(_){return value;}
 }
 function tackleReachModifier(value,ctx){
  try{
   if(online()||practice())return value;
   const player=ctx?.player,id=nativePlayerId(player);if(!id)return value;
   const w=Math.max(abilityWeight(id,['coverage']),abilityWeight(id,['ball-hawking']),abilityWeight(id,['run-stopping']),abilityWeight(id,['edge-rushing']));
   const bonus=w*2.2+(abilityActive(id,'shutdown')?2:0);
   const base=Number(value);return Number.isFinite(base)?base+bonus:value;
  }catch(_){return value;}
 }
 function stiffArmDiveModifier(can,ctx){
  try{
   if(online()||practice())return can;
   const player=ctx?.player,id=nativePlayerId(player);if(!id)return can;
   const w=Math.max(abilityWeight(id,['power-running']),abilityWeight(id,['breakaway-speed']));
   const chance=Math.min(0.65,w*0.22+(abilityActive(id,'freight-train')?0.25:0));
   return !!can||(chance>0&&Math.random()<chance);
  }catch(_){return can;}
 }
 function offenseQuarterback(){
  try{
   if(typeof root.GetWithArray==='function'&&typeof root.YYASSET_REF==='function'){
    const list=root.GetWithArray(root.YYASSET_REF(0x6c))||[];
    return list.find(p=>p&&!p.gmldead&&Number(p.gmlposition)===1)||null;
   }
  }catch(_){}
  return null;
 }
 function passPrepareModifier(value,ctx){
  try{
   if(online()||practice())return value;
   const b=ctx?.ball;if(!b)return value;
   let qb=null;
   try{if(b.gmlholder!=null&&b.gmlholder!==-4&&typeof root.GetWithArray==='function')qb=(root.GetWithArray(b.gmlholder)||[])[0]||null;}catch(_){}
   if(!qb)qb=offenseQuarterback();
   if(!qb||Number(qb.gmlposition)!==1)return value;
   const id=nativePlayerId(qb);if(!id)return value;
   const boost=abilityWeight(id,['deep-accuracy'])*0.035+abilityWeight(id,['pocket-awareness'])*0.02+(abilityActive(id,'field-general')?0.04:0);
   const skill=Number(qb.gmlskill);
   if(boost>0&&Number.isFinite(skill))qb.gmlskill=skill*(1+Math.min(0.12,boost));
   return value;
  }catch(_){return value;}
 }
 function passCpuAccuracyModifier(value,ctx){
  try{
   if(online()||practice()||!Number.isFinite(Number(value)))return value;
   const qb=offenseQuarterback(),id=nativePlayerId(qb);if(!id)return value;
   const bonus=abilityWeight(id,['deep-accuracy'])*0.03+abilityWeight(id,['pocket-awareness'])*0.02+(abilityActive(id,'field-general')?0.05:0);
   return Math.max(0.01,Math.min(0.99,Number(value)+bonus));
  }catch(_){return value;}
 }
 function registerModifiers(){
  const api=root.RBC27;
  if(typeof api?.modifiers!=='function')return false;
  const add=(name,fn)=>api.modifiers(name).add(OWNER,fn);
  add('receiverRead',receiverReadModifier);
  add('catch.reach',catchReachModifier);
  add('catch.canSaveBobble',catchSaveBobbleModifier);
  add('catch.breakup',catchBreakupModifier);
  add('catch.tipped',catchTippedModifier);
  add('tackle.strength',tackleStrengthModifier);
  add('tackle.reach',tackleReachModifier);
  add('tackle.canStiffArmDive',stiffArmDiveModifier);
  add('pass.prepare',passPrepareModifier);
  add('pass.cpuAccuracy',passCpuAccuracyModifier);
  return true;
 }
 let installed=false;
 function install(){
  if(installed)return true;
  const api=root.RBC27;
  if(typeof api?.modifiers==='function'){
   try{installed=registerModifiers();}catch(_){installed=false;}
   if(installed){startTimers();return true;}
  }
  if(typeof api?.hook!=='function'||typeof api.online!=='function'||typeof root.RBDefense?.receiverRead!=='function')return false;
  try{installed=!!api.hook('RBDefense.receiverRead',OWNER,native=>function(){
   const read=native.apply(this,arguments);
   try{if(!api.online()&&read&&Number.isFinite(read.quality)){
    const rid=nativePlayerId(read.player);const qid=nativePlayerId(arguments[2]);
    let bonus=rid?receiverBonus({id:rid},all())+(match&&activeReceiverBonus(rid,match.id)):0;
    if(qid)bonus+=abilityWeight(qid,['deep-accuracy'])*0.9+abilityWeight(qid,['pocket-awareness'])*0.6+(abilityActive(qid,'field-general')?0.6:0);
    if(bonus>0)return Object.assign({},read,{quality:read.quality+Math.min(4.5,bonus)});
   }}catch(_){}
   return read;
  });}catch(_){installed=false;}
  if(installed)startTimers();
  return installed;
 }
 root.RBUPlayerAbilities={abilities:()=>ABILITIES.slice(),info:ability=>clone(info(ability)),tiers:()=>Object.keys(TIERS),validate,add,remove,list,clear,show,close,toggle,refresh,receiverBonus,nativePlayerId,nativeProfile,tierLabel,assignRosterAbilities,profileAbilities,drawPlayerMarker,renderProfile,updateProfilePanel,beginMatch,startMatchForController,matchId:()=>match?.id||null,equipGamebreaker,gamebreakerState,recordGamebreakerEvent,recordPlayerEvent,recordCoverageBigPlay,endMatch,equipAssignedGamebreaker,activeReceiverBonus,gamebreakerSnapshot,gamebreakers:()=>Object.keys(GAMEBREAKERS),gamebreakerInfo:ability=>GAMEBREAKERS[ability]?clone(GAMEBREAKERS[ability]):null,install,status:()=>installed?'receiver-read-connected':'waiting-for-engine'};
 if(!install()&&typeof root.setInterval==='function'){let tries=0;const timer=root.setInterval(()=>{if(install()||++tries>=80)root.clearInterval(timer);},250);}
 if(typeof root.addEventListener==='function')root.addEventListener('pagehide',()=>{stopTimers();if(profilePanel)profilePanel.remove();profilePanel=null;});
})(window);
