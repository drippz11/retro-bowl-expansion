/* Player Abilities. Original abilities based on All-Pro Football 2K8, Madden, College Football.
   Explicit offline receiver-read modifiers; other abilities remain data only. */
(function(root){
 'use strict';
 if(root.RBUPlayerAbilities)return;
 const KEY='rb_expansion_player_abilities_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_pa_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const TIERS=Object.freeze({bronze:0.35,silver:0.55,gold:0.75,platinum:1});
 const ABILITIES=['deep-accuracy','pocket-awareness','route-running','contested-catching','breakaway-speed','power-running','pass-protection','edge-rushing','run-stopping','coverage','ball-hawking','leadership','clutch'];
 function validate(a){if(!a||typeof a!=='object'||Array.isArray(a))return null;const id=String(a.id||'').trim();const name=String(a.name||'').trim();if(!id||!name)return null;const ability=String(a.ability||'').trim();if(!ABILITIES.includes(ability))return null;const out={id,name,ability,createdAt:Number(a.createdAt)||Date.now()};if(a.playerId!=null)out.playerId=String(a.playerId);if(a.rating!=null){const n=Number(a.rating);if(!Number.isFinite(n)||n<1||n>99)return null;out.rating=n;}if(a.tier!=null){if(!Object.hasOwn(TIERS,a.tier))return null;out.tier=a.tier;}return out;}
 function list(ability){const all=load().map(clone);return ability?all.filter(x=>x.ability===ability):all;}
 function add(a){const v=validate(a);if(!v)return {ok:false,error:'invalid-ability'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,ability:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='#rbpa-overlay{position:fixed;inset:0;z-index:99967;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}#rbpa-overlay.rbpa-open{display:flex}.rbpa-panel{background:#151922;border:3px solid #e8edf5;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}.rbpa-title{color:#f3f5fa;font-size:14px;margin-bottom:10px;text-align:center}.rbpa-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}.rbpa-btn{background:#c82435;color:#fff;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbpa-css'))return;const st=root.document.createElement('style');st.id='rbpa-css';st.textContent=CSS;root.document.head.appendChild(st);}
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
  unstoppable:{gain:['reception'],yards:15,target:3,loss:['failed-target'],lossLimit:2},
  'freight-train':{gain:['rush'],yards:10,target:3,loss:['tackle-for-loss'],lossLimit:1},
  shutdown:{gain:['coverage-stop'],yards:null,target:2,loss:['coverage-big-play'],lossLimit:1}
 });
 let match=null;
 function beginMatch(id){if(typeof id!=='string'||!id.trim())return false;if(match?.id===id)return true;match={id,players:new Map(),seen:new Set()};return true;}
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
 function endMatch(){match=null;}
 function assignedGamebreaker(playerId){
  if(playerId==null)return null;
  const assigned=list().filter(a=>a.playerId!=null&&String(a.playerId)===String(playerId)&&a.tier==='platinum'&&Number(a.rating)>=90);
  const ability=assigned.some(a=>a.ability==='route-running'||a.ability==='contested-catching')?'unstoppable':assigned.some(a=>a.ability==='power-running'||a.ability==='breakaway-speed')?'freight-train':null;
  return ability;
 }
 function equipAssignedGamebreaker(playerId){
  const ability=assignedGamebreaker(playerId);
  return ability?equipGamebreaker(playerId,ability):false;
 }
 function activeReceiverBonus(playerId,matchId){if(!match||match.id!==matchId)return 0;const s=gamebreakerState(playerId);return s?.active&&s.ability==='unstoppable'?1.5:0;}
 function gamebreakerSnapshot(){return match?{matchId:match.id,players:[...match.players.keys()].map(playerId=>({playerId,...gamebreakerState(playerId)}))}:null;}
 function assignRosterAbilities(players){
  if(!Array.isArray(players))return {ok:false,error:'invalid-roster'};
  const all=load(),ids=new Set(all.map(a=>a.id));let added=0;
  const skills={QB:{accuracy:'deep-accuracy',awareness:'pocket-awareness'},WR:{routeRunning:'route-running',catching:'contested-catching'},TE:{routeRunning:'route-running',catching:'contested-catching'},RB:{speed:'breakaway-speed',strength:'power-running'},OL:{blocking:'pass-protection'},DL:{passRush:'edge-rushing',runDefense:'run-stopping'},LB:{runDefense:'run-stopping',coverage:'coverage'},DB:{coverage:'coverage',catching:'ball-hawking'}};
  for(const p of players){
   if(!p||p.id==null||!String(p.id).trim()||!p.name||!p.ratings)continue;
   for(const [skill,ability] of Object.entries(skills[String(p.position).toUpperCase()]||{})){
    const rating=p.ratings[skill];if(typeof rating!=='number'||!Number.isFinite(rating)||rating<80||rating>99)continue;
    if(all.some(a=>String(a.playerId)===String(p.id)&&a.ability===ability))continue;
    const id='auto:'+JSON.stringify([String(p.id),ability]);if(ids.has(id))continue;
    const tier=rating>=95?'platinum':rating>=90?'gold':rating>=85?'silver':'bronze';
    const a=validate({id,name:p.name,playerId:p.id,ability,rating,tier});if(a){all.push(a);ids.add(id);added++;}
   }
  }
  return !added||save(all)?{ok:true,added}:{ok:false,error:'storage-unavailable'};
 }
 function nativePlayerId(p){
  try{
   const m=p?.gmlpmap;if(m==null||typeof root.ds_map_find_value!=='function'||!root.ds_exists?.(m,1))return null;
   const get=k=>root.ds_map_find_value(m,k);
   const first=String(get('fname')||''),last=String(get('lname')||'');
   if(!first||!last)return null;
   return 'native:'+JSON.stringify([first,last,get('position'),get('randnum'),get('teamid')]);
  }catch(_){return null;}
 }
 const nativeSeen=new Map();
 function nativeProfile(p){
  const id=nativePlayerId(p);if(!id)return null;
  const get=k=>root.ds_map_find_value(p.gmlpmap,k);
  const pos=({1:'QB',2:'RB',3:'TE',4:'WR',5:'OL',6:'DL',7:'LB',8:'DB',9:'DB'})[Number(get('position'))];
  const skill=Number(get('skill')),speed=Number(get('speed')),strength=Number(get('strength'));
  const rating=n=>Number.isFinite(n)&&n>=0&&n<=10?Math.min(99,Math.round(n*10)):0;
  const signature=[skill,speed,strength,pos].join(':');
  if(nativeSeen.get(id)!==signature){
   const result=assignRosterAbilities([{id,name:String(get('fname'))+' '+String(get('lname')),position:pos,ratings:{accuracy:rating(skill),awareness:rating(skill),routeRunning:rating(speed),catching:rating(skill),speed:rating(speed),strength:rating(strength),blocking:rating(strength),passRush:rating(skill),runDefense:rating(strength),coverage:rating(skill)}}]);
   if(result.ok)nativeSeen.set(id,signature);
  }
  return profileAbilities(id);
 }
 function profileAbilities(playerId){
  if(playerId==null)return {abilities:[],gamebreaker:null};
  const abilities=list().filter(a=>a.playerId!=null&&String(a.playerId)===String(playerId));
  const assigned=assignedGamebreaker(playerId);
  const state=gamebreakerState(playerId)||(assigned?{ability:assigned,progress:0,failures:0,active:false,target:GAMEBREAKERS[assigned].target}:null);
  return {abilities,gamebreaker:state?{...state,rule:clone(GAMEBREAKERS[state.ability])}:null};
 }
 function tierLabel(tier){return tier==='platinum'?'X-FACTOR':tier==='gold'?'SUPERSTAR':String(tier||'unranked').toUpperCase();}
 function drawPlayerMarker(ctx,playerId,x,y,scale=1){
  const profile=profileAbilities(playerId),state=profile.gamebreaker;
  const superstar=!state&&profile.abilities.some(a=>a.tier==='gold');
  if((!state&&!superstar)||!ctx||![x,y,scale].every(Number.isFinite)||scale<=0)return false;
  ctx.save();
  try{
   ctx.translate(Math.round(x),Math.round(y));ctx.scale(scale,scale);
   if(superstar){ctx.fillStyle='#efc34c';ctx.strokeStyle='#171923';ctx.lineWidth=1;ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?3:7;const x=Math.cos(a)*r,y=Math.sin(a)*r;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.closePath();ctx.stroke();ctx.fill();return true;}
   // Original pixel interpretation of an X-Factor field indicator.
   ctx.strokeStyle='#171923';ctx.lineWidth=3;
   ctx.beginPath();ctx.ellipse(0,0,9,4,0,0,Math.PI*2);ctx.stroke();
   ctx.strokeStyle=state.active?'#ff343f':'#e5e9f0';ctx.lineWidth=1.5;ctx.stroke();
   ctx.fillStyle=state.active?'#ff343f':'#e5e9f0';
   for(let i=-2;i<=2;i++){ctx.fillRect(i-1,i-1,2,2);ctx.fillRect(i-1,-i-1,2,2);}
   const target=GAMEBREAKERS[state.ability].target;
   for(let i=0;i<target;i++){ctx.fillStyle=i<state.progress?'#ff343f':'#505660';ctx.fillRect(i*4-target*2,6,3,2);}
   return true;
  }finally{ctx.restore();}
 }
 function renderProfile(container,playerId){
  if(!container||!root.document)return false;
  const data=profileAbilities(playerId);container.replaceChildren();
  const add=(value)=>{const row=root.document.createElement('div');row.className='rbpa-row';row.textContent=value;container.appendChild(row);};
  add('PLAYER ABILITIES');
  for(const a of data.abilities)add(a.ability.replaceAll('-',' ').toUpperCase()+' | '+tierLabel(a.tier)+' | '+(a.rating??'—'));
  if(!data.abilities.length)add('No assigned abilities');
  if(data.gamebreaker){const g=data.gamebreaker;add(g.ability.toUpperCase()+' | '+(g.active?'ACTIVE':g.progress+'/'+g.target));add('Activate: '+g.target+' '+g.rule.gain.join('/')+(g.rule.yards==null?'':' of '+g.rule.yards+'+ yards'));add('Deactivate: '+g.rule.lossLimit+' '+g.rule.loss.join('/'));}
  return true;
 }
 let installed=false;
 function install(){
  if(installed)return true;
  const api=root.RBC27;
  if(typeof api?.hook!=='function'||typeof api.online!=='function'||typeof root.RBDefense?.receiverRead!=='function')return false;
  try{installed=!!api.hook('RBDefense.receiverRead','expansion/player-abilities',native=>function(){
   const read=native.apply(this,arguments);
   try{if(!api.online()&&read&&Number.isFinite(read.quality)){
    const bonus=receiverBonus({id:nativePlayerId(read.player)??read.player?.id},list())+(!root.RBEPracticeMode?.active?.()&&!root.RBC27CareerStart?.practice?.()&&match?activeReceiverBonus(nativePlayerId(read.player)??read.player?.id,match.id):0);
    if(bonus>0)return Object.assign({},read,{quality:read.quality+bonus});
   }}catch(_){}
   return read;
  });}catch(_){installed=false;}
  return installed;
 }
 root.RBUPlayerAbilities={abilities:()=>ABILITIES.slice(),tiers:()=>Object.keys(TIERS),validate,add,remove,list,clear,show,close,toggle,refresh,receiverBonus,nativePlayerId,nativeProfile,tierLabel,assignRosterAbilities,profileAbilities,drawPlayerMarker,renderProfile,beginMatch,equipGamebreaker,gamebreakerState,recordGamebreakerEvent,endMatch,equipAssignedGamebreaker,activeReceiverBonus,gamebreakerSnapshot,gamebreakers:()=>Object.keys(GAMEBREAKERS),install,status:()=>installed?'receiver-read-connected':'waiting-for-engine'};
 if(!install()&&typeof root.setInterval==='function'){let tries=0;const timer=root.setInterval(()=>{if(install()||++tries>=80)root.clearInterval(timer);},250);}
})(window);