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
 const TIERS=Object.freeze({bronze:0.35,silver:0.55,gold:0.75,platinum:1,gamebreaker:1.15});
 const BASE_ABILITIES=['deep-accuracy','pocket-awareness','route-running','contested-catching','breakaway-speed','power-running','pass-protection','edge-rushing','run-stopping','coverage','ball-hawking','leadership','clutch'];
 const MENTAL_FALLBACK=['leadership','clutch','composure','football-iq','awareness','discipline','road-warrior','rivalry-performer','big-game-performer','team-player','resilience','film-room-expert','quick-learner'];
 const DEFAULT_SETTINGS=Object.freeze({enabled:true,gamebreakers:true,physical:true,mental:true,momentum:true,wearAndTear:true,confidence:true,indicators:true,practiceAbilities:false,activationDifficulty:'normal',effectStrength:1,cpuStrength:1});
 function reg(){return root.RBUAbilityRegistry||null;}
 function abilityIds(){try{const ids=reg()?.abilityIds?.();if(Array.isArray(ids)&&ids.length)return ids;}catch(_){}return BASE_ABILITIES;}
 function settings(){try{const s=root.RBUAbilitySettings?.get?.();if(s&&typeof s==='object')return Object.assign({},DEFAULT_SETTINGS,s);}catch(_){}return Object.assign({},DEFAULT_SETTINGS);}
 function isMental(ability){try{if(reg()?.isMental)return !!reg().isMental(ability);}catch(_){}return MENTAL_FALLBACK.includes(ability);}
 function abilityAllowed(ability){const s=settings();if(!s.enabled)return false;if(ability&&isMental(ability)&&!s.mental)return false;if(ability&&!isMental(ability)&&!s.physical)return false;return true;}
 function effectScale(){return clamp(Number(settings().effectStrength),0.25,2);}
 function cpuScale(){return clamp(Number(settings().cpuStrength),0.25,2);}
 function practiceAllowed(){const s=settings();return !!(s.enabled&&s.practiceAbilities);}
 function blocked(){return online()||(practice()&&!practiceAllowed());}
 function activationTarget(rule){let t=Math.max(1,Number(rule&&rule.target)||1);const d=settings().activationDifficulty;if(d==='easy')t=Math.max(1,t-1);else if(d==='hard')t+=1;return t;}
 function fnv(str){let h=2166136261;str=String(str);for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
 function clamp(n,lo,hi){return Math.max(lo,Math.min(hi,n));}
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
 function info(ability){
  if(ABILITY_INFO[ability])return ABILITY_INFO[ability];
  try{const d=reg()?.get?.(ability);if(d)return {name:d.name,description:d.description};}catch(_){}
  return {name:String(ability||'').replace(/-/g,' '),description:''};
 }
 function validate(a){
  if(!a||typeof a!=='object'||Array.isArray(a))return null;
  const id=String(a.id||'').trim();const name=String(a.name||'').trim();
  if(!id||!name||id.length>160||name.length>64)return null;
  const ability=String(a.ability||'').trim();if(!abilityIds().includes(ability))return null;
  const out={id,name,ability,createdAt:Number(a.createdAt)||Date.now()};
  if(a.playerId!=null)out.playerId=String(a.playerId);
  if(a.rating!=null){const n=Number(a.rating);if(!Number.isFinite(n)||n<1||n>99)return null;out.rating=n;}
  if(a.tier!=null){if(!Object.hasOwn(TIERS,a.tier))return null;out.tier=a.tier;}
  if(a.icon!=null)out.icon=String(a.icon).slice(0,8);
  return out;
 }
 function matches(a,playerId){return a.playerId!=null&&String(a.playerId)===String(playerId);}
 // Store explicit selections separately so the ratings scan cannot re-equip
 // a removed skill. Restoring defaults reveals the original assignments.
 const picksKey=KEY+'_selections';
 let picks;
 function selections(){
  if(!picks){
   picks=new Map();
   try{
    for(const [id,rows] of JSON.parse(root.localStorage.getItem(picksKey)||'[]')){
     if(Array.isArray(rows))picks.set(id,rows.map(validate).filter(x=>x&&matches(x,id)));
    }
   }catch(_){}
  }
  return picks;
 }
 function proId(id,name){return 'pro:'+id+':'+String(name).trim().toLowerCase();}
 function selected(id){return selections().get(String(id));}
 function effective(id){return selected(id)??all();}
 function saveSelection(id,rows){
  const next=new Map(selections());
  if(rows===null)next.delete(id);else next.set(id,rows);
  try{root.localStorage.setItem(picksKey,JSON.stringify([...next]));}
  catch(_){return {ok:false,error:'Device storage is full or unavailable.'};}
  picks=next;return {ok:true};
 }
 function choose(playerId,position,skill){
  const id=String(playerId||''),def=reg()?.get(skill);
  if(!id||online())return {ok:false,error:'Select an offline player.'};
  if(skill===null)return saveSelection(id,null);
  if(!def||(!def.positions.includes(position)&&!def.positions.includes('ALL')))return {ok:false,error:'Unavailable at this position.'};
  const rows=effective(id).filter(a=>matches(a,id));
  if(rows.some(a=>a.ability===skill))return saveSelection(id,rows.filter(a=>a.ability!==skill));
  const signature=a=>reg().get(a.ability)?.signature;
  if(!def.signature&&rows.filter(a=>!signature(a)).length>=5)return {ok:false,error:'Remove a skill to free one of the five slots.'};
  const next=def.signature?rows.filter(a=>!signature(a)):rows;
  next.push({id:'pick:'+skill,playerId:id,name:def.name,ability:skill,rating:99,tier:'platinum',createdAt:Date.now()});
  return saveSelection(id,next);
 }
 function list(ability){const out=all().map(clone);return ability?out.filter(x=>x.ability===ability):out;}
 function add(a){const v=validate(a);if(!v)return {ok:false,error:'invalid-ability'};const items=all();if(items.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};const next=items.concat([v]);if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true,ability:clone(v)};}
 function update(id,patch){
  const items=all(),i=items.findIndex(x=>x.id===String(id));
  if(i<0)return {ok:false,error:'not-found'};
  const merged=Object.assign({},items[i],patch||{},{id:items[i].id,ability:items[i].ability});
  const v=validate(merged);if(!v)return {ok:false,error:'invalid-ability'};
  const next=items.slice();next[i]=v;if(!save(next))return {ok:false,error:'storage-unavailable'};
  return {ok:true,ability:clone(v)};
 }
 function remove(id){const items=all();const next=items.filter(x=>x.id!==String(id));if(next.length===items.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){try{root.localStorage.removeItem(picksKey);picks=null;}catch(_){}invalidate();return {ok:true,cleared:save([])};}
 const CSS='#rbpa-overlay{position:fixed;inset:0;z-index:99967;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}#rbpa-overlay.rbpa-open{display:flex}.rbpa-panel{background:#151922;border:3px solid #e8edf5;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}.rbpa-title{color:#f3f5fa;font-size:14px;margin-bottom:10px;text-align:center}.rbpa-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}.rbpa-btn{background:#c82435;color:#fff;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 const PROFILE_CSS='#rbpa-profile-panel{position:fixed;z-index:2147482995;display:none;box-sizing:border-box;overflow:auto;pointer-events:none;background:linear-gradient(160deg,#192132,#0e1520);color:#f4f6fb;border:3px solid #e8edf5;border-radius:4px;padding:6px 8px;font:10px/1.25 system-ui,-apple-system,Segoe UI,sans-serif;box-shadow:0 4px 0 #070b12}#rbpa-profile-panel.rbpa-open{display:block}#rbpa-profile-panel .rbpa-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:3px;color:#f5c84c;font-weight:800;font-size:10px;letter-spacing:.08em}#rbpa-profile-panel .rbpa-badge{padding:1px 5px;border-radius:2px;background:#f5c84c;color:#111722;font-weight:900;font-size:9px}#rbpa-profile-panel .rbpa-badge.x{background:#fff}#rbpa-profile-panel .rbpa-badge.x.active{background:#ff343f;color:#fff}#rbpa-profile-panel .rbpa-ab{padding:3px 0;border-top:1px solid #344054}#rbpa-profile-panel .rbpa-ab-name{font-weight:800;color:#fff}#rbpa-profile-panel .rbpa-ab-tier{color:#f5c84c;font-weight:700;margin-left:6px;font-size:9px}#rbpa-profile-panel .rbpa-ab-desc{color:#d5deeb}#rbpa-profile-panel .rbpa-gb{margin-top:3px;padding:4px 6px;border:1px solid #f5c84c;background:#0b111b;border-radius:3px}#rbpa-profile-panel .rbpa-gb.active{border-color:#ff343f;background:#241016}#rbpa-profile-panel .rbpa-gb-title{font-weight:900;color:#fff;letter-spacing:.04em}#rbpa-profile-panel .rbpa-gb.active .rbpa-gb-title{color:#ff5a63}#rbpa-profile-panel .rbpa-gb-line{color:#d5deeb}#rbpa-profile-panel .rbpa-empty{color:#c5cfdd}';
 function injectCSS(){const d=root.document;if(!d?.head||d.getElementById('rbpa-css'))return;const st=d.createElement('style');st.id='rbpa-css';st.textContent=CSS+PROFILE_CSS;d.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbpa-overlay'))return root.document.getElementById('rbpa-overlay');const o=root.document.createElement('div');o.id='rbpa-overlay';o.innerHTML='<div class="rbpa-panel"><div class="rbpa-title">PLAYER ABILITIES</div><div id="rbpa-body"></div><button class="rbpa-btn" id="rbpa-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbpa-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI(),body=o.querySelector('#rbpa-body');body.replaceChildren();const items=list();for(const a of items){const row=root.document.createElement('div');row.className='rbpa-row';row.textContent=a.name+' — '+a.ability+(a.rating?' ('+a.rating+')':'');body.appendChild(row);}if(!items.length)body.textContent='No abilities yet.';}
 function show(){buildUI();refresh();root.document.getElementById('rbpa-overlay').classList.add('rbpa-open');}
 function close(){const o=root.document.getElementById('rbpa-overlay');if(o)o.classList.remove('rbpa-open');}
 function toggle(){const o=root.document.getElementById('rbpa-overlay');if(o&&o.classList.contains('rbpa-open'))close();else show();}
 // Explicit player assignments only. Never infer identity from a display name.
 const READ_ABILITIES=['route-running','contested-catching','deep-threat','route-technician','human-joystick','ankle-breaker','slot-specialist','release-artist','possession-receiver','sure-hands'];
 function receiverBonus(player,assignments){
  if(!player||player.id==null)return 0;
  const id=String(player.id),seen=new Map();let bonus=0;
  for(const a of assignments||[]){
   if(!a||a.playerId==null||String(a.playerId)!==id)continue;
   if(!READ_ABILITIES.includes(a.ability)||!abilityAllowed(a.ability))continue;
   const rating=Number(a.rating);if(!Number.isFinite(rating)||rating<=0)continue;
   const scale=a.tier==null?1:(Object.hasOwn(TIERS,a.tier)?TIERS[a.tier]:1);
   const value=Math.min(99,rating)/99*1.25*scale;
   seen.set(a.ability,Math.max(seen.get(a.ability)||0,value));
  }
  for(const value of seen.values())bonus+=value;
  bonus*=effectScale()*fatigueFactor(id)*confidenceFactor(id);
  return Math.min(2.5,bonus);
 }
 // Match-scoped Gamebreaker state. Native adapters must supply stable player
 // and play IDs; display names and broadcast guesses are not accepted.
 const GAMEBREAKERS=Object.freeze({
  unstoppable:{label:'Unstoppable',gain:['reception'],yards:15,target:3,loss:['failed-target'],lossLimit:2,requirement:'3 receptions of 15+ yards',lossText:'2 failed targets',effect:'Improved separation and contested catching.'},
  'freight-train':{label:'Freight Train',gain:['rush'],yards:10,target:3,loss:['tackle-for-loss'],lossLimit:1,requirement:'3 rushes of 10+ yards',lossText:'1 tackle for loss',effect:'Improved contact balance and broken tackles.'},
  shutdown:{label:'Shutdown',gain:['coverage-stop'],yards:null,target:2,loss:['coverage-big-play'],lossLimit:1,requirement:'2 pass breakups or coverage stops',lossText:'1 coverage big play',effect:'Improved coverage and catch reach.'},
  'field-general':{label:'Field General',gain:['completion'],yards:10,target:3,loss:['interception','sack'],lossLimit:1,requirement:'3 completions of 10+ yards',lossText:'1 interception or sack',effect:'Improved reads and passing accuracy.'},
  'ice-in-his-veins':{label:'Ice in His Veins',gain:['clutch-completion'],yards:10,target:3,loss:['interception','game-end'],lossLimit:1,requirement:'3 completions of 10+ yards in the fourth quarter or overtime of a one-score game',lossText:'1 interception or the end of the game',effect:'Reduced pressure penalties late in close games.'},
  'clutch-kicker':{label:'Clutch Kicker',gain:['clutch-field-goal'],yards:null,target:2,loss:['missed-field-goal','game-end'],lossLimit:1,requirement:'2 field goals in the fourth quarter or overtime of a one-score game',lossText:'1 missed field goal or the end of the game',effect:'Reduced late-game kicking pressure.'}
 });
 const GB_BY_ABILITY=Object.freeze({
  'route-running':'unstoppable','contested-catching':'unstoppable','deep-threat':'unstoppable','mossed':'unstoppable','route-technician':'unstoppable',
  'power-running':'freight-train','breakaway-speed':'freight-train','bulldozer':'freight-train','ball-security':'freight-train',
  'deep-accuracy':'field-general','pocket-awareness':'field-general','field-general':'field-general',
  'ice-in-his-veins':'ice-in-his-veins','clutch-kicker':'clutch-kicker',
  'coverage':'shutdown','ball-hawking':'shutdown','run-stopping':'shutdown','edge-rushing':'shutdown','shutdown':'shutdown','pick-artist':'shutdown','edge-threat':'shutdown'
 });
 const GB_ORDER=['unstoppable','freight-train','ice-in-his-veins','clutch-kicker','field-general','shutdown'];
 // X-Factor cards use existing Gamebreaker state and original registry names.
 // Every role also carries baseline and active gameplay modifiers below, so a
 // selected X-Factor always changes the game even when the player has no
 // matching ability entry from the automatic rating assignment.
 const XFACTOR_ROLES=Object.freeze({
  QB:{slot:'QB',title:'Field General',icon:'star',ability:'field-general',effect:'Reads the defense and throws with better accuracy.',activeEffect:'Active: sharper reads and stronger accuracy.'},
  WR:{slot:'WR',title:'Unstoppable',icon:'wings',ability:'unstoppable',effect:'Gets open and wins contested catches.',activeEffect:'Active: wider separation and stronger catch reach.'},
  RB:{slot:'RB',title:'Freight Train',icon:'truck',ability:'freight-train',effect:'Breaks tackles and shrugs off dives.',activeEffect:'Active: dominant contact balance and stiff-arms.'},
  EDGE:{slot:'EDGE',title:'Unstoppable Force',icon:'force',ability:'shutdown',requirement:'2 defensive stops (tackles, tips or breakups)',lossText:'Stays active for the match',effect:'Wins pass-rush and tackle reps. Tackles count as stops.',activeEffect:'Active: more tackle power, reach and pursuit.'},
  CB:{slot:'CB',title:'Shutdown',icon:'eye',ability:'shutdown',requirement:'2 pass breakups or coverage stops',lossText:'1 coverage big play',effect:'Sticks in coverage and contests throws.',activeEffect:'Active: stronger coverage reach and tackling.'}
 });
 const XFACTOR_SIDE_ORDER=Object.freeze({offense:['QB','WR','RB'],defense:['EDGE','CB']});
 let match=null,matchController=null,matchSeq=0,coverageWatch=new Map(),identityCache=new Map(),historicalSynced=new Set();
 function freshMatch(id){return {id,players:new Map(),seen:new Set(),workload:new Map(),confidence:new Map(),momentum:{0:0,1:0},chemistry:new Map(),xLineup:[],xLineupComplete:false};}
 function beginMatch(id){if(typeof id!=='string'||!id.trim())return false;if(match?.id===id)return true;match=freshMatch(id);coverageWatch.clear();return true;}
 function equipGamebreaker(playerId,ability){
  if(!match||playerId==null||!String(playerId).trim()||!Object.hasOwn(GAMEBREAKERS,ability)||!settings().gamebreakers)return false;
  if(match.players.has(String(playerId)))return match.players.get(String(playerId)).ability===ability;
  match.players.set(String(playerId),{ability,progress:0,failures:0,active:false});return true;
 }
 function equipXFactor(playerId,ability,role){
  if(!match||playerId==null||!String(playerId).trim()||!Object.hasOwn(GAMEBREAKERS,ability)||!settings().gamebreakers)return false;
  const id=String(playerId),existing=match.players.get(id);
  if(existing){
   if(existing.ability===ability){if(role)existing.xRole=role;return true;}
   return false;
  }
  match.players.set(id,{ability,progress:0,failures:0,active:false,xRole:role||null});return true;
 }
 function gamebreakerState(playerId){const s=match?.players.get(String(playerId));return s?Object.assign({},s,{target:activationTarget(GAMEBREAKERS[s.ability])}):null;}
 function emitGamebreaker(playerId,s,active){
  const rule=GAMEBREAKERS[s.ability];if(!rule)return;
  const event={playerId:String(playerId),ability:s.ability,label:rule.label,active:!!active,progress:s.progress,target:activationTarget(rule)};
  try{root.RBUGameplayEvents?.emit?.('gamebreaker',event);}catch(_){}
  try{root.RBUStatCommentary?.gamebreakerCall?.(rule.label,!!active,event);}catch(_){}
  try{root.document?.dispatchEvent?.(new root.CustomEvent('rbu-gamebreaker',{detail:event}));}catch(_){}
 }
 function recordGamebreakerEvent(e){
  if(!match||!e||e.matchId!==match.id||e.playerId==null||typeof e.playId!=='string'||!e.playId.trim())return null;
  if(!settings().gamebreakers)return null;
  const s=match.players.get(String(e.playerId));if(!s)return null;
  const rule=GAMEBREAKERS[s.ability],target=activationTarget(rule),gain=rule.gain.includes(e.kind)&&(rule.yards===null||(typeof e.yards==='number'&&Number.isFinite(e.yards)&&e.yards>=rule.yards)),loss=rule.loss.includes(e.kind);
  if(!gain&&!loss)return gamebreakerState(e.playerId);
  const key=JSON.stringify([e.playId,String(e.playerId),e.kind]);if(match.seen.has(key)||match.seen.size>=10000)return gamebreakerState(e.playerId);
  match.seen.add(key);
  const wasActive=s.active;
  if(gain){s.failures=0;if(!s.active){s.progress=Math.min(target,s.progress+1);s.active=s.progress===target;}}
  if(loss&&(s.active||e.kind==='game-end')&&++s.failures>=rule.lossLimit){s.active=false;s.progress=0;s.failures=0;}
  if(s.active!==wasActive)emitGamebreaker(e.playerId,s,s.active);
  return gamebreakerState(e.playerId);
 }
 function endMatch(){
  try{
   if(match){
    for(const [id,s] of match.players){
     const rule=GAMEBREAKERS[s.ability];
     if(s.active&&rule?.loss.includes('game-end')){s.active=false;s.progress=0;s.failures=0;emitGamebreaker(id,s,false);}
    }
   }
  }catch(_){}
  match=null;matchController=null;coverageWatch.clear();
 }
 function online(){try{return typeof root.RBC27?.online==='function'&&!!root.RBC27.online();}catch(_){return false;}}
 function practice(){try{return !!(root.RBEPracticeMode?.active?.()||root.RBC27CareerStart?.practice?.());}catch(_){return false;}}
 function fatigueFactor(playerId){
  try{
   if(!settings().wearAndTear||!match||playerId==null)return 1;
   const id=String(playerId),count=Number(match.workload.get(id)||0);
   if(count<=8)return 1;
   let reduction=Math.min(0.18,(count-8)*0.012);
   const rec=Math.max(rawAbilityWeight(id,['workhorse']),rawAbilityWeight(id,['resilience']));
   reduction*=1-Math.min(0.5,rec*0.5);
   return Math.max(0.82,1-reduction);
  }catch(_){return 1;}
 }
 function confidenceFactor(playerId){
  try{
   if(!settings().confidence||!match||playerId==null)return 1;
   const c=Number(match.confidence.get(String(playerId))??70);
   return Math.max(0.94,Math.min(1.05,1+(c-70)*0.0015));
  }catch(_){return 1;}
 }
 function noteWorkload(playerId,kind,amount){
  try{
   if(playerId==null||!settings().wearAndTear)return 0;
   const mid=match?.id||ensureEngineMatch();if(!mid)return 0;
   const id=String(playerId),inc=Number.isFinite(Number(amount))?Math.max(0,Math.min(10,Number(amount))):1;
   const next=Math.max(0,Math.min(80,Number(match.workload.get(id)||0)+inc));
   match.workload.set(id,next);return next;
  }catch(_){return 0;}
 }
 function recordConfidence(playerId,delta){
  try{
   if(playerId==null||!settings().confidence)return 70;
   const mid=match?.id||ensureEngineMatch();if(!mid)return 70;
   const id=String(playerId),cur=Number(match.confidence.get(id)??70);let d=Number(delta);
   if(!Number.isFinite(d))return cur;
   if(d<0){const steady=Math.max(abilityWeight(id,['discipline']),abilityWeight(id,['resilience'])*0.8,abilityWeight(id,['composure'])*0.6);d*=1-Math.min(0.55,steady*0.55);}
   if(d>0){const lift=Math.max(abilityWeight(id,['team-player']),abilityWeight(id,['leadership'])*0.7);d*=1+Math.min(0.35,lift*0.35);}
   const next=Math.max(20,Math.min(99,Math.round(cur+d)));match.confidence.set(id,next);return next;
  }catch(_){return 70;}
 }
 function recordMomentum(side,delta){
  try{
   if(!settings().momentum)return 0;
   const s=Number(side)===1?1:0,d=Number(delta);if(!Number.isFinite(d))return 0;
   const mid=match?.id||ensureEngineMatch();if(!mid)return 0;
   const next=Math.max(-8,Math.min(8,Number(match.momentum[s]||0)+d));match.momentum[s]=next;return next;
  }catch(_){return 0;}
 }
 function mood(playerId){
  if(playerId==null)return 1;
  return effectScale()*fatigueFactor(playerId)*confidenceFactor(playerId);
 }
 function momentumBonus(player){
  try{
   if(!settings().enabled||!settings().momentum||!match||!player)return 0;
   const cont=root.RBC27?.controller?.()||matchController;if(!cont)return 0;
   const pos=Number(cont.gmlpossession)===1?1:0;
   const side=player.gmloffense?pos:1-pos;
   let raw=Number(match.momentum[side]||0);if(!raw)return 0;
   const id=nativePlayerId(player);
   if(raw<0&&id){const mental=Math.max(abilityWeight(id,['composure']),abilityWeight(id,['leadership']),abilityWeight(id,['clutch']));raw*=1-Math.min(0.6,mental*0.6);}
   return raw*0.0025;
  }catch(_){return 0;}
 }
 function startMatchForController(c){
  try{
   if(!c||online()||(practice()&&!practiceAllowed())){if(match||matchController){endMatch();}return match?.id??null;}
   if(c===matchController&&match)return match.id;
   matchController=c;matchSeq++;
   beginMatch('engine:'+matchSeq+':'+String(c.id??'match'));
   return match?.id??null;
  }catch(_){return match?.id??null;}
 }
 function ensureEngineMatch(){const c=root.RBC27?.controller?.();return c&&!online()&&(!practice()||practiceAllowed())?startMatchForController(c):null;}
 function assignedGamebreaker(playerId){
  if(playerId==null)return null;
  const assigned=effective(playerId).filter(a=>matches(a,playerId)&&(a.tier==='platinum'||a.tier==='gamebreaker')&&Number(a.rating)>=90);
  for(const ability of GB_ORDER){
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
 function activeReceiverBonus(playerId,matchId){if(!match||match.id!==matchId||!settings().enabled||!settings().physical)return 0;const s=gamebreakerState(playerId);return s?.active&&s.ability==='unstoppable'?1.5*effectScale()*fatigueFactor(playerId)*confidenceFactor(playerId):0;}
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
   if(blocked()||!match||receiverId==null||!Number.isFinite(Number(yards))||Number(yards)<25)return null;
   const w=coverageWatch.get(String(receiverId));if(!w)return null;
   const playId=coveragePlayId();if(w.playId!==playId)return null;
   if(!match.players.has(w.playerId))equipAssignedGamebreaker(w.playerId);
   return recordGamebreakerEvent({matchId:match.id,playId:playId+':big',playerId:w.playerId,kind:'coverage-big-play'});
  }catch(_){return null;}
 }
 function recordPlayerEvent(player,kind,ctx={
  }){
  try{
   if(player==null||!kind||blocked())return null;
   const id=nativePlayerId(player);if(!id)return null;
   const mid=match?.id||ensureEngineMatch();if(!mid)return null;
   const workloadKinds={reception:1,rush:1,carry:1,target:1,tackle:1,sack:1,kick:1};
   if(workloadKinds[kind]||kind==='clutch-completion')noteWorkload(id,kind,1);
   if(kind==='reception'||kind==='clutch-completion')recordConfidence(id,2);
   if(kind==='failed-target'||kind==='interception')recordConfidence(id,-3);
   if(!match?.players.has(String(id))){if(!equipAssignedGamebreaker(id))return null;}
   return recordGamebreakerEvent({matchId:mid,playerId:id,playId:autoPlayId(kind,ctx),kind,yards:ctx.yards});
  }catch(_){return null;}
 }
 function rawAbilityWeight(playerId,names){
  if(playerId==null)return 0;let weight=0;
  for(const a of effective(playerId)){if(matches(a,playerId)&&names.includes(a.ability)&&abilityAllowed(a.ability))weight=Math.max(weight,TIERS[a.tier]??1);}
  return weight;
 }
 function abilityWeight(playerId,names){
  return rawAbilityWeight(playerId,names)*mood(playerId);
 }
 function abilityActive(playerId,name){const s=gamebreakerState(playerId);return !!(s?.active&&s.ability===name);}
 function xFactorState(playerId){
  try{
   if(playerId==null||!settings().enabled||!settings().gamebreakers||blocked())return null;
   if(match&&!match.xLineupComplete)ensureXFactorRoster();
   const s=match?.players.get(String(playerId));
   return s?.xRole?s:null;
  }catch(_){return null;}
 }
 function xFactorRole(playerId){const s=xFactorState(playerId);return s?.xRole||null;}
 function xFactorActive(playerId){try{return !!(settings().gamebreakers&&xFactorState(playerId)?.active);}catch(_){return false;}}
 function xFactorMood(playerId){return effectScale()*fatigueFactor(playerId)*confidenceFactor(playerId);}
 function tierOf(rating){return rating>=95?'platinum':rating>=90?'gold':rating>=85?'silver':'bronze';}
 function assignRosterAbilities(players){
  if(!Array.isArray(players))return {ok:false,error:'invalid-roster'};
  const items=all(),ids=new Set(items.map(a=>a.id));let added=0,updated=0,removed=0;
  const skills={QB:{accuracy:'deep-accuracy',awareness:'pocket-awareness'},WR:{routeRunning:'route-running',catching:'contested-catching'},TE:{routeRunning:'route-running',catching:'contested-catching'},RB:{speed:'breakaway-speed',strength:'power-running'},OL:{blocking:'pass-protection'},DL:{passRush:'edge-rushing',runDefense:'run-stopping'},LB:{runDefense:'run-stopping',coverage:'coverage'},DB:{coverage:'coverage',catching:'ball-hawking'},K:{kickPower:'leg-cannon',accuracy:'accurate-kicker'},P:{kickPower:'hang-time',accuracy:'coffin-corner'}};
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
   const pro=mapGet(m,'rb_franchise_id');
   if(pro!=null&&pro!==-4){
    const pid=proId(pro,first+' '+last);
    if(selected(pid))return pid;
   }
   const template='historic:'+(first+' '+last).toLowerCase();
   if(selected(template)&&reg()?.historicalFor(first+' '+last,POS[pos]))return template;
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
 const POS={1:'QB',2:'RB',3:'TE',4:'WR',5:'OL',6:'DL',7:'LB',8:'DB',9:'DB',10:'K',11:'P'};
 const PHYS_NAMES=[['speed','SPEED'],['acceleration','ACCELERATION'],['agility','AGILITY'],['strength','STRENGTH'],['throwing-power','THROWING POWER'],['catching','CATCHING'],['contact-balance','CONTACT BALANCE'],['jumping','JUMPING'],['stamina','STAMINA'],['recovery','RECOVERY']];
 function groupFor(pos){const p=String(pos||'').toUpperCase();if(p==='QB')return 'QB';if(p==='RB')return 'RB';if(p==='WR'||p==='TE')return 'WR';if(['DL','LB','DB'].includes(p))return 'DEF';return null;}
 function syncHistorical(playerId,name,pos){
  try{
   const slugFn=reg()?.slug;if(!slugFn)return 0;
   const h=reg()?.historicalFor?.(name,pos);if(!h)return 0;
   const items=all();let changed=0;
   for(const entry of h.abilities){
    const v=validate({id:'hist:'+slugFn(name)+':'+entry.ability,name,playerId,ability:entry.ability,tier:entry.tier,rating:entry.rating});
    if(!v)continue;
    const existing=items.find(a=>matches(a,playerId)&&a.ability===entry.ability);
    if(existing){
     if(existing.rating!==v.rating||existing.tier!==v.tier||existing.name!==v.name){existing.rating=v.rating;existing.tier=v.tier;existing.name=v.name;changed++;}
    }else{items.push(v);changed++;}
   }
   if(changed)save(items);return changed;
  }catch(_){return 0;}
 }
 function pickDev(seed){
  // Four active traits. Legacy 'impact' stays readable in old saves/history as Star.
  const r=seed%100;if(r<60)return 'normal';if(r<86)return 'star';if(r<98)return 'superstar';return 'generational';
 }
 function identityFor(playerId,opts={}){
  const id=String(playerId),prev=identityCache.get(id)||{};
  const position=String(opts.position||prev.position||'').toUpperCase();
  const name=String(opts.name||prev.name||'');
  const hist=reg()?.historicalFor?.(name,position)||null;
  const seed=fnv(id+':identity');
  const overall=Number.isFinite(Number(opts.overall))?Math.max(1,Math.min(99,Math.round(Number(opts.overall)))):(Number.isFinite(prev.overall)?prev.overall:70+seed%25);
  const providedDev=opts.devTrait||(root.RBUXPDevelopment&&typeof root.RBUXPDevelopment.devTraitForId==='function'?root.RBUXPDevelopment.devTraitForId(id):null);
  const devId=providedDev||hist?.devTrait||pickDev(seed);
  const devObj=reg()?.devTrait?.(devId)||{id:devId,name:String(devId).replace(/^./,c=>c.toUpperCase()),growth:1,cap:95,color:'#b8d8ff'};
  const group=groupFor(position);const list=reg()?.tendencies?.(group)||[];
  const tendencyId=hist?.tendency||opts.tendency||(list.length?list[seed%list.length].id:null);
  const tendencyObj=list.find(t=>t.id===tendencyId)||null;
  const personalityId=hist?.personality||opts.personality||(reg()?.personalities?.()?.[seed%9]?.id||'quiet-professional');
  const personalityObj=reg()?.personality?.(personalityId)||{id:personalityId,name:String(personalityId).replace(/-/g,' '),description:''};
  const attrs=PHYS_NAMES.map(([key,label],i)=>{
   const v=Math.max(25,Math.min(99,Math.round(overall-8+((fnv(id+':p:'+key)%31)-10))));
   const cap=Math.min(99,Math.max(v,Math.min(devObj.cap||99,v+4+((fnv(id+':pc:'+key)%18)))));
   return {id:key,name:label,value:v,cap};
  });
  const mentalNames=[['composure','COMPOSURE'],['leadership','LEADERSHIP'],['footballIq','FOOTBALL IQ'],['awareness','AWARENESS'],['discipline','DISCIPLINE'],['resilience','RESILIENCE']];
  const mental=mentalNames.map(([key,label])=>{
   const v=Math.max(25,Math.min(99,Math.round(overall-10+((fnv(id+':m:'+key)%35)-12))));
   return {id:key,name:label,value:v,cap:Math.min(99,Math.max(v,v+3+((fnv(id+':mc:'+key)%14))))};
  });
  const overallCap=Math.max(overall,Math.min(99,Number(devObj.cap)||99));
  const wl=match?Number(match.workload.get(id)||0):0;
  const conf=match?Number(match.confidence.get(id)??(62+seed%24)):(62+seed%24);
  const infoObj={playerId:id,name,position,overall,overallCap,archetype:tendencyObj?tendencyObj.name:(position||'Prospect'),tendency:tendencyId,tendencyName:tendencyObj?tendencyObj.name:'Balanced',tendencyDescription:tendencyObj?tendencyObj.description:'',devTrait:devObj.id,devTraitName:devObj.name,devTraitGrowth:devObj.growth,devTraitColor:devObj.color,devTraitRevealed:true,personality:personalityObj.id,personalityName:personalityObj.name,personalityDescription:personalityObj.description||'',physical:attrs,mental,skillCaps:{overall:overallCap,physical:attrs.map(a=>({name:a.name,cap:a.cap})),mental:mental.map(m=>({name:m.name,cap:m.cap}))},confidence:conf,fatigue:Math.min(100,Math.round(wl*5)),historical:!!hist,note:hist?.note||''};
  identityCache.set(id,infoObj);return infoObj;
 }
 function identityForPlayer(player,playerId){
  try{
   const id=playerId||nativePlayerId(player);if(!id)return null;
   const m=mapOf(player);const posNum=Number(mapGet(m,'position'));const pos=POS[posNum]||'';
   const first=String(mapGet(m,'fname')??'').trim(),last=String(mapGet(m,'lname')??'').trim();const name=(first+' '+last).trim();
   const skill=Math.max(0,Math.min(10,Number(mapGet(m,'skill'))||0)),speed=Math.max(0,Math.min(10,Number(mapGet(m,'speed'))||0)),strength=Math.max(0,Math.min(10,Number(mapGet(m,'strength'))||0)),stamina=Math.max(0,Math.min(10,Number(mapGet(m,'stamina'))||0));
   const overall=Math.max(1,Math.min(99,Math.round((skill+speed+strength+stamina)/4*10)||70));
   try{root.RBUXPDevelopment?.ensurePlayer?.(m);}catch(_){}
   const storedDev=mapGet(m,'rb_dev_trait');
   const devKey=v=>String(v||'').toLowerCase()==='xfactor'?'generational':String(v||'').toLowerCase();
   const cached=identityCache.get(String(id));
   if(cached&&cached.name===name&&cached.position===pos&&cached.overall===overall&&(!storedDev||devKey(cached.devTrait)===devKey(storedDev)))return cached;
   return identityFor(id,{name,position:pos,overall,devTrait:storedDev||undefined});
  }catch(_){return null;}
 }
 function tendencyValue(player,key){
  try{
   if(!settings().enabled||!settings().physical)return 0;
   const infoObj=identityForPlayer(player);if(!infoObj)return 0;
   const t=reg()?.tendency?.(groupFor(infoObj.position),infoObj.tendency);return t&&Number.isFinite(Number(t[key]))?Number(t[key]):0;
  }catch(_){return 0;}
 }
 function nativeProfile(p){
  try{
   const id=nativePlayerId(p);if(!id)return null;
   const m=mapOf(p);if(!mapIsValid(m))return null;
   const posNum=Number(mapGet(m,'position'));const pos=POS[posNum];
   if(!pos)return null;
   const num=k=>{const n=Number(mapGet(m,k));return Number.isFinite(n)?Math.max(0,Math.min(10,n)):0;};
   const skill=num('skill'),speed=num('speed'),strength=num('strength'),stamina=num('stamina');
   const rating=n=>Math.max(1,Math.min(99,Math.round(n*10)));
   const first=String(mapGet(m,'fname')??'').trim(),last=String(mapGet(m,'lname')??'').trim(),name=(first+' '+last).trim();
   let ratings=null;
   if(pos==='QB')ratings={accuracy:rating(skill),awareness:rating(skill)};
   else if(pos==='RB')ratings={speed:rating(speed),strength:rating(strength)};
   else if(pos==='WR'||pos==='TE')ratings={routeRunning:rating(speed),catching:rating(skill)};
   else if(pos==='OL')ratings={blocking:rating(Math.max(strength,skill))};
   else if(pos==='DL')ratings={passRush:rating(Math.max(skill,speed)),runDefense:rating(strength)};
   else if(pos==='LB')ratings={runDefense:rating(strength),coverage:rating(skill)};
   else if(pos==='DB')ratings={coverage:rating(Math.max(skill,speed)),catching:rating(skill)};
   else if(pos==='K'||pos==='P')ratings={kickPower:rating(Math.max(strength,skill)),accuracy:rating(skill)};
   const signature=[posNum,skill,speed,strength,stamina].join(':');
   if(nativeSeen.get(id)!==signature){
    const result=assignRosterAbilities([{id,name,position:pos,ratings}]);
    if(result.ok!==false)nativeSeen.set(id,signature);
   }
   syncHistorical(id,name,pos);
   identityFor(id,{name,position:pos,overall:rating(Math.max(skill,speed,strength))});
   return profileAbilities(id);
  }catch(_){return null;}
 }
 function profileAbilities(playerId){
  if(playerId==null)return {abilities:[],gamebreaker:null,designation:null,identity:null};
  const id=String(playerId);
  const abilities=effective(id).filter(a=>matches(a,id)).map(a=>Object.assign({},a,{description:info(a.ability).description,tierLabel:tierLabel(a.tier)}));
  const assigned=assignedGamebreaker(id);
  const state=gamebreakerState(id)||(assigned?{ability:assigned,progress:0,failures:0,active:false,target:activationTarget(GAMEBREAKERS[assigned])}:null);
  const gb=state?Object.assign({},state,{rule:clone(GAMEBREAKERS[state.ability]),label:GAMEBREAKERS[state.ability].label,requirement:GAMEBREAKERS[state.ability].requirement,lossText:GAMEBREAKERS[state.ability].lossText}):null;
  const designation=gb?'GAMEBREAKER':abilities.some(a=>['gold','platinum','gamebreaker'].includes(a.tier))?'SUPERSTAR':abilities.length?'ABILITIES':null;
  return {abilities,gamebreaker:gb,designation,identity:identityCache.get(id)||null};
 }
 function nativeSideList(asset){
  try{
   if(typeof root.GetWithArray==='function'&&typeof root.YYASSET_REF==='function'){
    const list=root.GetWithArray(root.YYASSET_REF(asset));
    if(Array.isArray(list))return list;
    if(list&&typeof list==='object')return Object.values(list);
   }
  }catch(_){}
  return [];
 }
 function mapNumber(map,key,fallback){const n=Number(mapGet(map,key));return Number.isFinite(n)?n:(Number.isFinite(Number(fallback))?Number(fallback):0);}
 function playerFieldPosition(p){try{const n=Number(p?.gmlposition);if(n>=1&&n<=11)return n;return mapNumber(mapOf(p),'position',0);}catch(_){return 0;}}
 function playerMap(p){try{const m=mapOf(p);return m&&mapIsValid(m)?m:null;}catch(_){return null;}}
 function playerNameFor(p,id){
  try{
   const m=playerMap(p);
   if(m){
    const first=String(mapGet(m,'fname')??'').trim(),last=String(mapGet(m,'lname')??'').trim();
    const full=(first+' '+last).trim();if(full)return {name:full,shortName:last||first};
   }
   const fallback=String(p?.gmlpos_name||'').trim()||String(id||'Player').replace(/^native:/,'').slice(0,18);
   return {name:fallback,shortName:fallback};
  }catch(_){return {name:'Player',shortName:'Player'};}
 }
 function xFactorScore(p,kind){
  const speed=mapNumber(playerMap(p),'speed',p?.gmlspeed);
  const strength=mapNumber(playerMap(p),'strength',p?.gmlstrength);
  const skill=mapNumber(playerMap(p),'skill',p?.gmlskill);
  const stamina=mapNumber(playerMap(p),'stamina',p?.gmlstamina);
  if(kind==='QB')return skill*2.0+speed*0.55+stamina*0.3+strength*0.15;
  if(kind==='WR')return speed*1.5+skill*1.2+stamina*0.2+strength*0.15;
  if(kind==='RB')return speed*1.15+strength*1.05+skill*0.6+stamina*0.3;
  if(kind==='EDGE')return speed*1.15+strength*1.2+skill*0.75+stamina*0.2;
  if(kind==='CB')return speed*1.35+skill*1.05+strength*0.3+stamina*0.15;
  return skill+speed+strength+stamina;
 }
 function xFactorMetaFor(role,state){
  const meta=XFACTOR_ROLES[role];if(!meta||!state)return null;
  const rule=GAMEBREAKERS[state.ability]||{};const same=state.ability===meta.ability;
  return {
   slot:meta.slot,role,icon:meta.icon,
   title:same?meta.title:(rule.label||String(state.ability).replace(/-/g,' ')),
   requirement:same?(meta.requirement||rule.requirement||''):(rule.requirement||''),
   lossText:same?(meta.lossText||rule.lossText||''):(rule.lossText||''),
   effect:same?meta.effect:(rule.effect||meta.effect),
   activeEffect:same?meta.activeEffect:('Active: '+(rule.effect||meta.effect))
  };
 }
 // The X-Factor roster belongs to the match, not to the overlay. Each role is
 // filled once from the best eligible on-field player and stays with that
 // player through dead balls, special teams and later plays. Missing roles
 // retry until the normal formation appears.
 function ensureXFactorRoster(){
  try{
   if(!match||blocked()||!settings().enabled||!settings().gamebreakers)return;
   if(!Array.isArray(match.xLineup))match.xLineup=[];
   if(match.xLineupComplete)return;
   const off=nativeSideList(0x6c),def=nativeSideList(0x6d);
   if(!off.length&&!def.length)return;
   const used=new Set(match.xLineup.map(x=>x.playerId));
   const configs=[['QB',off,[1],'offense'],['WR',off,[4,3],'offense'],['RB',off,[2],'offense'],['EDGE',def,[6,7],'defense'],['CB',def,[8,9],'defense']];
   for(const [role,pool,positions,side] of configs){
    if(match.xLineup.some(x=>x.role===role))continue;
    const meta=XFACTOR_ROLES[role];if(!meta)continue;
    let best=null,bestScore=-Infinity;
    for(const p of pool){
     if(!p||p.gmldead)continue;
     const pos=playerFieldPosition(p);if(!positions.includes(pos))continue;
     const id=nativePlayerId(p);if(!id||used.has(id))continue;
     // Never build a card for a player whose existing Gamebreaker cannot be
     // replaced; choose the next eligible player instead.
     const existing=match.players.get(id);if(existing&&existing.ability!==meta.ability)continue;
     const score=xFactorScore(p,role);
     if(score>bestScore){best=p;bestScore=score;}
    }
    if(!best)continue;
    const id=nativePlayerId(best);if(!id||!equipXFactor(id,meta.ability,role))continue;
    const state=gamebreakerState(id);if(!state||state.xRole!==role)continue;
    used.add(id);match.xLineup.push({side,role,slot:meta.slot,player:best,playerId:id,ability:state.ability});
   }
   const order=XFACTOR_SIDE_ORDER;
   match.xLineup.sort((a,b)=>((a.side==='offense'?0:1)-(b.side==='offense'?0:1))||((order[a.side]||[]).indexOf(a.role)-(order[b.side]||[]).indexOf(b.role)));
   match.xLineupComplete=['QB','WR','RB','EDGE','CB'].every(role=>match.xLineup.some(x=>x.role===role));
  }catch(_){}
 }
 function xFactorCards(){
  const cards=[];
  for(const entry of match?.xLineup||[]){
   try{
    const state=gamebreakerState(entry.playerId);if(!state)continue;
    const infoObj=xFactorMetaFor(entry.role,state);if(!infoObj)continue;
    const named=playerNameFor(entry.player,entry.playerId);
    const m=playerMap(entry.player);
    const number=entry.player?.gmlinum??mapGet(m,'number')??mapGet(m,'num')??'';
    cards.push(Object.assign({side:entry.side,playerId:entry.playerId,ability:state.ability,progress:Number(state.progress)||0,target:Number(state.target)||activationTarget(GAMEBREAKERS[state.ability]),active:!!state.active,name:named.name,shortName:named.shortName,number:String(number??''),player:entry.player},infoObj));
   }catch(_){}
  }
  return cards;
 }
 function xFactorLineup(controller){
  try{
   const c=controller||root.RBC27?.controller?.();
   if(!c||blocked()||!settings().enabled||!settings().gamebreakers)return [];
   if(!match?.id&&!ensureEngineMatch())return [];
   ensureXFactorRoster();
   return xFactorCards();
  }catch(_){return [];}
 }
 function tierLabel(tier){return ({bronze:'BRONZE',silver:'SILVER',gold:'GOLD',platinum:'PLATINUM',gamebreaker:'GAMEBREAKER'})[tier]||String(tier||'unranked').toUpperCase();}
 function drawPlayerMarker(ctx,playerId,x,y,scale=1){
  const profile=profileAbilities(playerId),state=profile.gamebreaker;
  const enabled=settings().enabled&&settings().indicators;
  const superstar=!state&&profile.abilities.some(a=>['gold','platinum','gamebreaker'].includes(a.tier));
  if(!enabled||(!state&&!superstar)||!ctx||![x,y,scale].every(Number.isFinite)||scale<=0)return false;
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
   const target=activationTarget(GAMEBREAKERS[state.ability]);
   for(let i=0;i<target;i++){ctx.fillStyle=i<state.progress?(state.active?'#ff343f':'#ffffff'):'#505660';ctx.fillRect(i*5-target*2.5,10,4,2.5);}
   return true;
  }finally{ctx.restore();}
 }
 function renderProfile(container,playerId){
  if(!container||!root.document)return false;
  const data=profileAbilities(playerId);container.replaceChildren();
  const add=(value,cls)=>{const row=root.document.createElement('div');row.className=cls||'rbpa-row';row.textContent=value;container.appendChild(row);return row;};
  const ident=data.identity;
  if(ident){
   add((ident.name||'PLAYER')+' | '+(ident.position||'')+' | OVR '+ident.overall+(ident.overallCap!=null?' / CAP '+ident.overallCap:''),'rbpa-row rbpa-ab');
   add('ARCHETYPE: '+ident.archetype+' | TENDENCY: '+ident.tendencyName,'rbpa-row rbpa-desc');
   add('DEVELOPMENT: '+ident.devTraitName+' | PERSONALITY: '+ident.personalityName,'rbpa-row rbpa-desc');
   const dev=root.RBUXPDevelopment?.summaryForId?.(ident.playerId);
   if(dev){
    add('XP MULTIPLIER: ×'+Number(dev.multiplier).toFixed(1)+' | AGE FACTOR: ×'+Number(dev.ageFactor).toFixed(2)+' | CAP '+dev.cap,'rbpa-row rbpa-desc');
    if(dev.lastXp)add('LAST XP: '+dev.lastXp.base+' BASE × '+Number(dev.lastXp.multiplier).toFixed(1)+' × '+Number(dev.lastXp.ageFactor).toFixed(2)+' = +'+dev.lastXp.final+' (BONUS +'+dev.lastXp.bonus+')','rbpa-row rbpa-desc');
    else add('SEASON: '+dev.games+' G | AVG '+Number(dev.seasonAvg).toFixed(1)+' | STRONG '+dev.strongGames+' | '+dev.status,'rbpa-row rbpa-desc');
   }
   add('CONFIDENCE: '+ident.confidence+' | FATIGUE: '+ident.fatigue+'% | PHYSICAL: '+ident.physical.length+' | MENTAL: '+ident.mental.length,'rbpa-row rbpa-desc');
  }
  add('PLAYER ABILITIES');
  for(const a of data.abilities){
   add(info(a.ability).name.toUpperCase()+' | '+tierLabel(a.tier)+(a.rating!=null?' | '+a.rating:''),'rbpa-row rbpa-ab');
   if(a.description)add(a.description+' ['+(isMental(a.ability)?'MENTAL':'PHYSICAL')+']','rbpa-row rbpa-desc');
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
  const devSummary=root.RBUXPDevelopment?.summaryForMap?.(m,id)||null;
  const key=JSON.stringify([id,prof.abilities.map(a=>[a.ability,a.tier,a.rating]),prof.gamebreaker&&{a:prof.gamebreaker.ability,p:prof.gamebreaker.progress,t:prof.gamebreaker.target,active:prof.gamebreaker.active},devSummary&&{t:devSummary.traitId,m:devSummary.multiplier,l:devSummary.lastXp,avg:devSummary.seasonAvg,g:devSummary.games,st:devSummary.status}]);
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
   if(devSummary){
    const box=d.createElement('div');box.className='rbpa-gb';
    const t=d.createElement('div');t.className='rbpa-gb-title';t.textContent='DEVELOPMENT · '+String(devSummary.label).toUpperCase()+' ×'+Number(devSummary.multiplier).toFixed(1);box.appendChild(t);
    const l1=d.createElement('div');l1.className='rbpa-gb-line';l1.textContent='AGE '+devSummary.age+' · AGE FACTOR ×'+Number(devSummary.ageFactor).toFixed(2)+' · CAP '+devSummary.cap+' · OVR '+devSummary.overall;box.appendChild(l1);
    const l2=d.createElement('div');l2.className='rbpa-gb-line';
    l2.textContent=devSummary.lastXp?('LAST XP: '+devSummary.lastXp.base+' BASE × '+Number(devSummary.lastXp.multiplier).toFixed(1)+' × '+Number(devSummary.lastXp.ageFactor).toFixed(2)+' = +'+devSummary.lastXp.final+' (BONUS +'+devSummary.lastXp.bonus+')'):('SEASON: '+devSummary.games+' G · AVG '+Number(devSummary.seasonAvg).toFixed(1)+' · STRONG '+devSummary.strongGames);
    box.appendChild(l2);
    const l3=d.createElement('div');l3.className='rbpa-gb-line';l3.textContent='TRAIT STATUS: '+devSummary.status;box.appendChild(l3);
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
   if(blocked()||!read||!Number.isFinite(Number(read.quality)))return read;
   const player=ctx?.player||read.player;const rid=nativePlayerId(player);
   if(match&&rid&&Array.isArray(ctx?.defenders)&&Number.isFinite(Number(player?.x))&&Number.isFinite(Number(player?.y))){
    let nearest=null,nd=Infinity;
    for(const d of ctx.defenders){if(!d||d.gmldead||!Number.isFinite(Number(d.x))||!Number.isFinite(Number(d.y)))continue;const dist=Math.hypot(Number(d.x)-Number(player.x),Number(d.y)-Number(player.y));if(dist<nd){const did=nativePlayerId(d);if(did){nd=dist;nearest=did;}}}
    if(nearest)coverageWatch.set(String(rid),{playerId:nearest,playId:coveragePlayId()});
   }
   let bonus=rid?receiverBonus({id:rid},effective(rid))+(match&&activeReceiverBonus(rid,match.id)):0;
   if(player)bonus+=tendencyValue(player,'read')+momentumBonus(player);
   const qb=ctx?.qb;const qid=qb?nativePlayerId(qb):null;
   if(qid)bonus+=abilityWeight(qid,['deep-accuracy'])*0.9+abilityWeight(qid,['pocket-awareness'])*0.6+abilityWeight(qid,['deep-ball-specialist'])*0.6+abilityWeight(qid,['pocket-presence'])*0.4+abilityWeight(qid,['play-action-master'])*0.4+abilityWeight(qid,['two-minute-general'])*0.4+abilityWeight(qid,['field-general'])*0.5+tendencyValue(qb,'pass')*0.5+(abilityActive(qid,'field-general')?0.6:0);
   if(rid){const xfWr=xFactorState(rid);if(xfWr&&xfWr.xRole==='WR'&&xfWr.ability==='unstoppable')bonus+=0.65*xFactorMood(rid);}
   if(qid){const xfQb=xFactorState(qid);if(xfQb&&xfQb.xRole==='QB'&&xfQb.ability==='field-general')bonus+=(xFactorActive(qid)?0.95:0.35)*xFactorMood(qid);}
   if(bonus<=0)return read;
   return Object.assign({},read,{quality:Number(read.quality)+Math.min(4.5,bonus)});
  }catch(_){return read;}
 }
 function catchReachModifier(value,ctx){
  try{
   if(blocked())return value;
   const player=ctx?.player,id=nativePlayerId(player);if(!id)return value;
   let bonus=0;
   if(player.gmloffense){
    const route=Math.max(abilityWeight(id,['route-running']),abilityWeight(id,['route-technician']),abilityWeight(id,['release-artist']),abilityWeight(id,['deep-threat']),abilityWeight(id,['slot-specialist']),abilityWeight(id,['possession-receiver']),abilityWeight(id,['yac-machine']));
    const hands=Math.max(abilityWeight(id,['contested-catching']),abilityWeight(id,['mossed']),abilityWeight(id,['security-blanket']),abilityWeight(id,['catch-in-traffic']),abilityWeight(id,['sure-hands']),abilityWeight(id,['jump-ball-specialist']),abilityWeight(id,['red-zone-threat']),abilityWeight(id,['receiving-back']));
    const xf=xFactorState(id);const xfW=xf&&xf.xRole==='WR'&&xf.ability==='unstoppable'?(xFactorActive(id)?1.9:1.1)*xFactorMood(id):0;
    bonus=(route*1.8+hands*1.4+tendencyValue(player,'catch')*2+tendencyValue(player,'receiving')*2+Math.max(0,momentumBonus(player))*4+xfW+(abilityActive(id,'unstoppable')?2.2:0))*actorScale(player);
    bonus=Math.min(6.5,bonus);
   }else{
    const cover=Math.max(abilityWeight(id,['coverage']),abilityWeight(id,['shutdown']),abilityWeight(id,['man-coverage-specialist']),abilityWeight(id,['press-specialist']),abilityWeight(id,['zone-specialist']),abilityWeight(id,['ball-hawking']),abilityWeight(id,['ball-hawk']),abilityWeight(id,['pick-artist']),abilityWeight(id,['sideline-defender']),abilityWeight(id,['lurker']));
    const xf=xFactorState(id);let xfD=0;if(xf){if(xf.xRole==='CB')xfD=xFactorActive(id)?1.25:0.85;else if(xf.xRole==='EDGE')xfD=xFactorActive(id)?0.55:0.3;xfD*=xFactorMood(id);}
    bonus=(cover*1.2+tendencyValue(player,'cover')*2+tendencyValue(player,'zone')*2+tendencyValue(player,'ball')*2+Math.max(0,momentumBonus(player))*4+xfD+(abilityActive(id,'shutdown')?1.6:0))*actorScale(player);
    bonus=Math.min(5.2,bonus);
   }
   const base=Number(value);return Number.isFinite(base)?base+bonus:value;
  }catch(_){return value;}
 }
 function catchSaveBobbleModifier(canSave,ctx){
  try{
   if(blocked())return canSave;
   const player=ctx?.player,id=nativePlayerId(player);if(!id)return canSave;
   const w=Math.max(abilityWeight(id,['contested-catching']),abilityWeight(id,['sure-hands']),abilityWeight(id,['mossed']),abilityWeight(id,['catch-in-traffic'])),active=abilityActive(id,'unstoppable');
   const xf=xFactorState(id);const xfW=xf&&xf.xRole==='WR'&&xf.ability==='unstoppable'?(xFactorActive(id)?0.16:0.08)*xFactorMood(id):0;
   const chance=Math.min(0.8,w*0.45+(active?0.25:0)+xfW+Math.max(0,momentumBonus(player))*2);
   return !!canSave||(chance>0&&Math.random()<chance);
  }catch(_){return canSave;}
 }
 function catchBreakupModifier(value,ctx){
  try{
   if(!blocked()&&ctx?.player){recordPlayerEvent(ctx.player,'coverage-stop',{playId:coveragePlayId(ctx)});recordConfidence(nativePlayerId(ctx.player),2);}
   return value;
  }catch(_){return value;}
 }
 function catchTippedModifier(tipped,ctx){
  try{
   if(!blocked()&&tipped&&ctx?.inst&&!ctx.inst.gmloffense){recordPlayerEvent(ctx.inst,'coverage-stop',{playId:coveragePlayId(ctx)});recordConfidence(nativePlayerId(ctx.inst),2);}
   return tipped;
  }catch(_){return tipped;}
 }
 function tackleStrengthModifier(value,ctx){
  try{
   if(blocked()||!Number.isFinite(Number(value)))return value;
   let v=Number(value);
   const target=ctx?.target,attacker=ctx?.attacker;
   if(attacker&&!attacker.gmloffense&&target&&target.gmloffense&&match&&settings().gamebreakers){
    const aid=nativePlayerId(attacker);
    if(aid){const xs=match.players.get(aid);if(xs&&xs.xRole==='EDGE'&&xs.ability==='shutdown'){
     const cont=root.RBC27?.controller?.()||matchController;
     recordGamebreakerEvent({matchId:match.id,playId:['edge-stop',String(cont?.id??''),String(cont?.gmlsnaps??'')].join(':'),playerId:aid,kind:'coverage-stop'});
    }}
   }
   if(target&&target.gmloffense){
    const id=nativePlayerId(target);
    if(id){
     const hard=Math.max(abilityWeight(id,['power-running']),abilityWeight(id,['bulldozer']),abilityWeight(id,['ball-security']),abilityWeight(id,['elusive-runner']),abilityWeight(id,['human-joystick']),abilityWeight(id,['ankle-breaker']),abilityWeight(id,['workhorse']),abilityWeight(id,['goal-line-specialist']),abilityWeight(id,['outside-zone-specialist']),abilityWeight(id,['inside-zone-specialist']));
     const xf=xFactorState(id);const xfRb=xf&&xf.xRole==='RB'&&xf.ability==='freight-train'?(xFactorActive(id)?0.26:0.09)*xFactorMood(id):0;
     const mod=-hard*0.16-abilityWeight(id,['breakaway-speed'])*0.10-tendencyValue(target,'contact')*0.45-tendencyValue(target,'elusive')*0.35-xfRb-(abilityActive(id,'freight-train')?0.18:0);
     v*=1+mod*actorScale(target);
    }
   }
   if(attacker&&!attacker.gmloffense){
    const id=nativePlayerId(attacker);
    if(id){
     const w=Math.max(abilityWeight(id,['run-stopping']),abilityWeight(id,['run-destroyer']),abilityWeight(id,['block-shedder']),abilityWeight(id,['tackle-machine']),abilityWeight(id,['hit-stick']),abilityWeight(id,['inside-disruptor']),abilityWeight(id,['pursuit-specialist']),abilityWeight(id,['strip-specialist']),abilityWeight(id,['edge-threat']),abilityWeight(id,['unstoppable-force']),abilityWeight(id,['power-rusher']),abilityWeight(id,['speed-rusher']),abilityWeight(id,['edge-rushing']),abilityWeight(id,['kick-block-specialist']),abilityWeight(id,['coverage'])*0.5);
     const xf=xFactorState(id);const xfD=xf?(xf.xRole==='EDGE'?(xFactorActive(id)?0.22:0.08):xf.xRole==='CB'?(xFactorActive(id)?0.09:0.04):0)*xFactorMood(id):0;
     v*=1+(w*0.12+tendencyValue(attacker,'contact')*0.35+tendencyValue(attacker,'cover')*0.15+tendencyValue(attacker,'rush')*0.35+tendencyValue(attacker,'run')*0.35+xfD+(abilityActive(id,'shutdown')?0.12:0))*actorScale(attacker);
    }
   }
   return Math.max(0.6,Math.min(1.5,v));
  }catch(_){return value;}
 }
 function tackleReachModifier(value,ctx){
  try{
   if(blocked())return value;
   const player=ctx?.player,id=nativePlayerId(player);if(!id)return value;
   const w=Math.max(abilityWeight(id,['coverage']),abilityWeight(id,['ball-hawking']),abilityWeight(id,['run-stopping']),abilityWeight(id,['edge-rushing']),abilityWeight(id,['run-destroyer']),abilityWeight(id,['tackle-machine']),abilityWeight(id,['hit-stick']),abilityWeight(id,['pursuit-specialist']),abilityWeight(id,['strip-specialist']),abilityWeight(id,['shutdown']),abilityWeight(id,['ball-hawk']),abilityWeight(id,['pick-artist']),abilityWeight(id,['awareness']),abilityWeight(id,['football-iq']));
   const xf=xFactorState(id);let xfD=0;if(xf){if(xf.xRole==='EDGE')xfD=xFactorActive(id)?1.8:0.8;else if(xf.xRole==='CB')xfD=xFactorActive(id)?1.1:0.6;xfD*=xFactorMood(id);}
   const bonus=(w*2.0+tendencyValue(player,'cover')*1.5+Math.max(0,momentumBonus(player))*4+xfD+(abilityActive(id,'shutdown')?2:0))*actorScale(player);
   const base=Number(value);return Number.isFinite(base)?base+Math.min(5.2,bonus):value;
  }catch(_){return value;}
 }
 function stiffArmDiveModifier(can,ctx){
  try{
   if(blocked())return can;
   const player=ctx?.player,id=nativePlayerId(player);if(!id)return can;
   const w=Math.max(abilityWeight(id,['power-running']),abilityWeight(id,['breakaway-speed']),abilityWeight(id,['bulldozer']),abilityWeight(id,['human-joystick']),abilityWeight(id,['ankle-breaker']),abilityWeight(id,['ball-security']),abilityWeight(id,['goal-line-specialist']),abilityWeight(id,['outside-zone-specialist']),abilityWeight(id,['inside-zone-specialist']));
   const xf=xFactorState(id);const xfRb=xf&&xf.xRole==='RB'&&xf.ability==='freight-train'?(xFactorActive(id)?0.14:0.07)*xFactorMood(id):0;
   const chance=Math.min(0.82,w*0.22+tendencyValue(player,'contact')*0.25+tendencyValue(player,'elusive')*0.25+Math.max(0,momentumBonus(player))*2+xfRb+(abilityActive(id,'freight-train')?0.25:0));
   return !!can||(chance>0&&Math.random()<chance);
  }catch(_){return can;}
 }
 function lateClose(c){const q=Number(c?.gmlquarter)||0;if(q<4)return false;const sc=Array.isArray(c?.gmlteam_score)?c.gmlteam_score:[];const diff=Math.abs(Number(sc[0]||0)-Number(sc[1]||0));return q>4||diff<=8;}
 function actorScale(player){
  try{
   const cont=root.RBC27?.controller?.()||matchController;   if(!cont||!player||typeof player.gmloffense!=='boolean')return 1;
   const pos=Number(cont.gmlpossession)===1?1:0,human=Number(cont.gmlhuman_team)===1?1:0;
   const isHuman=player.gmloffense?(pos===human):(pos!==human);
   return isHuman?1:cpuScale();
  }catch(_){return 1;}
 }
 function qbFromCtx(ctx){
  try{
   if(ctx?.qb)return ctx.qb;
   const b=ctx?.ball;
   if(b&&b.gmlholder!=null&&b.gmlholder!==-4&&typeof root.GetWithArray==='function'){const q=(root.GetWithArray(b.gmlholder)||[])[0];if(q)return q;}
   return offenseQuarterback();
  }catch(_){return null;}
 }
 function findCpuKicker(cont){
  try{
   const roster=cont?.gmlteam_roster?.[Number(cont?.gmlpossession)];if(roster==null||roster===-4||typeof root.ds_list_size!=='function'||typeof root.ds_list_find_value!=='function')return null;
   for(let i=0;i<root.ds_list_size(roster);i++){
    const map=root.ds_list_find_value(roster,i);if(!map||map===-4)continue;
    const condition=Number(root.ds_map_find_value?.(map,'condition'));if(Number.isFinite(condition)&&condition<0)continue;
    if(root.ds_map_find_value?.(map,'backup')||root.ds_map_find_value?.(map,'rb_reserve'))continue;
    const dep=root.ds_map_find_value?.(map,'rb_depth_pos');
    if(dep==='K'||dep==='P'||(Number(root.ds_map_find_value?.(map,'position'))===10&&!dep)||(Number(root.ds_map_find_value?.(map,'position'))===11&&!dep))return {gmlpmap:map};
   }
  }catch(_){}
  return null;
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
 const broken=new WeakMap(),aim=new WeakMap();
 function hasSkill(p,skill){
  if(!p||blocked()||!abilityAllowed(skill))return false;
  const id=nativePlayerId(p);
  return id!=null&&effective(id).some(a=>matches(a,id)&&a.ability===skill);
 }
 function onContact(def,runner,ball,c){
  if(!c||!ball||!runner||!def||runner.gmldead||ball.gmlis_dead||blocked())return '';
  const held=ball.gmlholder;
  if(held!==runner&&(runner.id==null||Number(held?.id??held?.value??held)!==Number(runner.id?.value??runner.id)))return '';
  if(![2,5,9,13,19].includes(Number(ball.gmlstate)))return '';
  const snap=String(c.gmlsnaps)+':'+c.gmlpossession;
  const last=broken.get(c);
  if(!(last?.snap===snap&&last.runner===runner)&&hasSkill(runner,'first-one-free')){
   broken.set(c,{snap,runner});return 'break';
  }
  // Downhill is relative to the current carrier, including a pick return.
  const dir=Number(c.gmldrivedir)*(runner.gmloffense?1:-1);
  const vx=Number(def.hspeed),vy=Number(def.vspeed)||0;
  if(-dir*vx>0.1&&Math.abs(vx)>=Math.abs(vy)&&hasSkill(def,'avalanche'))return 'fumble';
  return '';
 }
 function perfectThrow(qb,moving){
  return !!moving&&Number(qb?.gmlposition)===1&&hasSkill(qb,'run-and-gun');
 }
 function passPrepareModifier(value,ctx){
  try{
   if(blocked())return value;
   if(!ctx?.ball&&!ctx?.qb)return value;
   if(ctx.ball)aim.delete(ctx.ball);
   const qb=qbFromCtx(ctx);
   if(!qb||Number(qb.gmlposition)!==1)return value;
   const moving=Math.hypot(Number(qb.hspeed)||0,Number(qb.vspeed)||0)>.05||
    Math.hypot(qb.x-qb.xprevious,qb.y-qb.yprevious)>.05;
   if(ctx.ball&&Number.isFinite(ctx.ball.gmldirec)&&perfectThrow(qb,moving))aim.set(ctx.ball,ctx.ball.gmldirec);
   const id=nativePlayerId(qb);if(!id)return value;
   const ctrl=root.RBC27?.controller?.()||matchController;const iceW=(abilityActive(id,'ice-in-his-veins')||lateClose(ctrl))?abilityWeight(id,['ice-in-his-veins']):0;
   const bigW=lateClose(ctrl)?Math.max(abilityWeight(id,['big-game-performer']),abilityWeight(id,['rivalry-performer']),abilityWeight(id,['clutch'])):0;
   const xfQb=xFactorState(id);const xfBoost=xfQb&&xfQb.xRole==='QB'&&xfQb.ability==='field-general'?(xFactorActive(id)?0.045:0.018)*xFactorMood(id):0;
   const boost=abilityWeight(id,['deep-accuracy'])*0.035+abilityWeight(id,['pocket-awareness'])*0.02+abilityWeight(id,['gunslinger'])*0.02+abilityWeight(id,['quick-draw'])*0.015+abilityWeight(id,['pocket-presence'])*0.012+abilityWeight(id,['play-action-master'])*0.012+abilityWeight(id,['two-minute-general'])*0.012+iceW*0.015+bigW*0.015+abilityWeight(id,['leadership'])*0.012+abilityWeight(id,['road-warrior'])*0.012+abilityWeight(id,['field-general'])*0.01+tendencyValue(qb,'pass')*0.35+xfBoost+(abilityActive(id,'field-general')?0.04:0)+(abilityActive(id,'ice-in-his-veins')?0.03:0);
   const live=Number(qb.gmlskill);
   if(boost>0&&Number.isFinite(live)){
    const base=Number.isFinite(Number(qb.rbAbilityBaseSkill))?Number(qb.rbAbilityBaseSkill):live;
    qb.rbAbilityBaseSkill=base;
    qb.gmlskill=base*(1+Math.min(0.15,boost*actorScale(qb)));
   }
   return value;
  }catch(_){return value;}
 }
 function passCpuAccuracyModifier(value,ctx){
  try{
   if(blocked()||!Number.isFinite(Number(value)))return value;
   const qb=qbFromCtx(ctx);const id=qb?nativePlayerId(qb):null;if(!id)return value;
   const ctrl=root.RBC27?.controller?.()||matchController;const late=lateClose(ctrl);const iceW=(abilityActive(id,'ice-in-his-veins')||late)?abilityWeight(id,['ice-in-his-veins']):0;
   const bigW=late?Math.max(abilityWeight(id,['big-game-performer']),abilityWeight(id,['rivalry-performer']),abilityWeight(id,['clutch'])):0;
   const xfQb=xFactorState(id);const xfAcc=xfQb&&xfQb.xRole==='QB'&&xfQb.ability==='field-general'?(xFactorActive(id)?0.05:0.022)*xFactorMood(id):0;
   const bonus=abilityWeight(id,['deep-accuracy'])*0.03+abilityWeight(id,['pocket-awareness'])*0.02+abilityWeight(id,['pocket-presence'])*0.015+abilityWeight(id,['play-action-master'])*0.012+abilityWeight(id,['two-minute-general'])*0.012+abilityWeight(id,['dashing-deadeye'])*0.02+abilityWeight(id,['pressure-proof'])*0.02+abilityWeight(id,['sideline-specialist'])*0.015+abilityWeight(id,['off-platform-thrower'])*0.015+Math.max(0,abilityWeight(id,['composure']))*0.012+Math.max(0,abilityWeight(id,['clutch']))*0.012+iceW*0.02+bigW*0.015+abilityWeight(id,['leadership'])*0.012+abilityWeight(id,['road-warrior'])*0.012+abilityWeight(id,['field-general'])*0.015+tendencyValue(qb,'pass')*0.35+tendencyValue(qb,'deep')*0.15+tendencyValue(qb,'safe')*0.35+tendencyValue(qb,'checkdown')*0.35+xfAcc+(abilityActive(id,'field-general')?0.05:0)+(abilityActive(id,'ice-in-his-veins')?0.06:0);
   return Math.max(0.01,Math.min(0.99,Number(value)+Math.min(0.24,bonus)*actorScale(qb)));
  }catch(_){return value;}
 }
 function passFlightPaceModifier(pace,ctx){
  try{
   if(blocked()||!Number.isFinite(Number(pace)))return pace;
   // This runs after native release error and stadium noise, before flight.
   if(aim.has(ctx?.ball)){
    ctx.ball.gmldirec=aim.get(ctx.ball);aim.delete(ctx.ball);
   }
   const qb=qbFromCtx(ctx);if(!qb)return pace;const id=nativePlayerId(qb);if(!id)return pace;
   const xfQb=xFactorState(id);const xfPace=xfQb&&xfQb.xRole==='QB'&&xfQb.ability==='field-general'?(xFactorActive(id)?0.02:0.008)*xFactorMood(id):0;
   const bonus=abilityWeight(id,['gunslinger'])*0.03+abilityWeight(id,['quick-draw'])*0.02+tendencyValue(qb,'deep')*0.15+xfPace+(abilityActive(id,'field-general')?0.015:0);
   if(bonus<=0)return pace;
   return Number(pace)+Math.min(0.16,bonus)*actorScale(qb);
  }catch(_){return pace;}
 }
 function releaseBurstModifier(scale,ctx){
  try{
   if(blocked()||!Number.isFinite(Number(scale)))return scale;
   const player=ctx?.player;if(!player)return scale;const id=nativePlayerId(player);if(!id)return scale;
   const w=Math.max(abilityWeight(id,['human-joystick']),abilityWeight(id,['ankle-breaker']),abilityWeight(id,['release-artist']),abilityWeight(id,['return-specialist']),abilityWeight(id,['deep-threat']),abilityWeight(id,['escape-artist']));
   if(w<=0)return scale;
   return Number(scale)+Math.min(0.2,w*0.075+tendencyValue(player,'elusive')*0.2)*actorScale(player);
  }catch(_){return scale;}
 }
 function scrambleBurstModifier(prev,ctx){
  try{
   if(blocked())return prev;
   const player=ctx?.player;if(!player)return prev;const id=nativePlayerId(player);if(!id)return prev;
   const w=Math.max(abilityWeight(id,['escape-artist']),abilityWeight(id,['scramble-specialist']),abilityWeight(id,['dashing-deadeye']),abilityWeight(id,['human-joystick']),abilityWeight(id,['off-platform-thrower']));
   const t=tendencyValue(player,'scramble');if(w<=0&&t<=0)return prev;
   const scale=actorScale(player),factorAdd=Math.min(0.35,w*0.12+t*0.6)*scale,distanceAdd=Math.min(70,w*22+t*120)*scale,stepsAdd=Math.min(10,Math.round(w*3+t*8));
   if(prev&&typeof prev==='object')return Object.assign({},prev,{factor:Number(prev.factor||1)+factorAdd,distance:Number(prev.distance||0)+distanceAdd,maxSteps:Number(prev.maxSteps||0)+stepsAdd});
   if(factorAdd<=0&&distanceAdd<=0&&stepsAdd<=0)return prev;
   return {factor:1+factorAdd,distance:distanceAdd,maxSteps:stepsAdd};
  }catch(_){return prev;}
 }
 function blockingResistanceModifier(value,ctx){
  try{
   if(blocked()||!Number.isFinite(Number(value)))return value;
   const p=ctx?.player;if(!p||!p.gmloffense)return value;const id=nativePlayerId(p);if(!id)return value;
   const pos=Number(mapGet(mapOf(p),'position'));const run=!!ctx?.run;
   const passAbilities=['brick-wall','pocket-protector','edge-protector','interior-protector','pass-protection-anchor','pass-protection','screen-specialist'];const runAbilities=['run-mauler','pancake-artist','second-level-blocker','pulling-specialist','run-block-specialist'];
   let w=Math.max(abilityWeight(id,run?runAbilities:passAbilities),abilityWeight(id,['pancake-artist','pulling-specialist','second-level-blocker'])*(run?0.6:0.35));
   if(pos===5&&ctx?.run===undefined)w=Math.max(abilityWeight(id,passAbilities),abilityWeight(id,runAbilities)*0.5);
   if(pos===2&&!run)w=Math.max(w,abilityWeight(id,['pass-protector']));
   if(w<=0)return value;
   const mult=1+Math.min(0.4,w*0.2)*actorScale(p);
   return Number(value)*mult;
  }catch(_){return value;}
 }
 function matchAttributeModifier(skill,ctx){
  try{
   if(blocked()||!Number.isFinite(Number(skill)))return skill;
   const map=ctx?.map;if(!map||map===-4)return skill;
   const p=ctx?.inst&&typeof ctx.inst==='object'&&ctx.inst.gmlpmap?ctx.inst:{gmlpmap:map};if(!mapIsValid(map))return skill;
   const id=nativePlayerId(p);if(!id)return skill;
   const attr=String(ctx?.attribute||'').toLowerCase();if(!['skill','speed','strength','stamina'].includes(attr))return skill;
   const pos=POS[Number(mapGet(map,'position'))]||'';
   let w=0;
   if(attr==='skill'){
    if(pos==='K'||pos==='P')w=Math.max(abilityWeight(id,['leg-cannon']),abilityWeight(id,['accurate-kicker']),abilityWeight(id,['wind-specialist']),abilityWeight(id,['hang-time']),abilityWeight(id,['coffin-corner']));
    else if(pos==='QB')w=Math.max(abilityWeight(id,['deep-accuracy']),abilityWeight(id,['pocket-awareness']),abilityWeight(id,['field-general']),abilityWeight(id,['pocket-presence']),abilityWeight(id,['ice-in-his-veins']),abilityWeight(id,['two-minute-general']));
    else if(pos==='WR'||pos==='TE')w=Math.max(abilityWeight(id,['route-running']),abilityWeight(id,['contested-catching']),abilityWeight(id,['sure-hands']),abilityWeight(id,['security-blanket']),abilityWeight(id,['catch-in-traffic']),abilityWeight(id,['route-technician']));
    else if(pos==='RB')w=Math.max(abilityWeight(id,['receiving-back']),abilityWeight(id,['ball-security']),abilityWeight(id,['backfield-master']));
    else if(pos==='DB'||pos==='LB')w=Math.max(abilityWeight(id,['coverage']),abilityWeight(id,['ball-hawking']),abilityWeight(id,['shutdown']),abilityWeight(id,['lurker']),abilityWeight(id,['pick-artist']));
    else if(pos==='DL')w=Math.max(abilityWeight(id,['edge-rushing']),abilityWeight(id,['edge-threat']),abilityWeight(id,['run-stopping']));
   }else if(attr==='speed'){
    if(pos==='QB')w=Math.max(abilityWeight(id,['escape-artist']),abilityWeight(id,['scramble-specialist']));
    else if(pos==='RB'||pos==='WR'||pos==='TE')w=Math.max(abilityWeight(id,['human-joystick']),abilityWeight(id,['ankle-breaker']),abilityWeight(id,['breakaway-speed']),abilityWeight(id,['return-specialist']),abilityWeight(id,['deep-threat']));
    else w=Math.max(abilityWeight(id,['edge-threat']),abilityWeight(id,['speed-rusher']),abilityWeight(id,['pursuit-specialist']),abilityWeight(id,['sideline-defender']),abilityWeight(id,['return-specialist']),abilityWeight(id,['kick-block-specialist']));
   }else if(attr==='strength'){
    if(pos==='OL')w=Math.max(abilityWeight(id,['brick-wall']),abilityWeight(id,['run-mauler']),abilityWeight(id,['pass-protection-anchor']),abilityWeight(id,['pancake-artist']),abilityWeight(id,['pocket-protector']),abilityWeight(id,['interior-protector']),abilityWeight(id,['edge-protector']));
    else if(pos==='RB'||pos==='QB')w=Math.max(abilityWeight(id,['power-running']),abilityWeight(id,['bulldozer']),abilityWeight(id,['ball-security']));
    else if(pos==='DL'||pos==='LB'||pos==='DB')w=Math.max(abilityWeight(id,['power-rusher']),abilityWeight(id,['unstoppable-force']),abilityWeight(id,['run-destroyer']),abilityWeight(id,['block-shedder']),abilityWeight(id,['inside-disruptor']),abilityWeight(id,['hit-stick']),abilityWeight(id,['press-specialist']));
    else w=Math.max(abilityWeight(id,['run-block-specialist']),abilityWeight(id,['security-blanket']),abilityWeight(id,['possession-receiver']));
   }else if(attr==='stamina'){
    w=Math.max(abilityWeight(id,['workhorse']),abilityWeight(id,['resilience']));
   }
   if(w<=0)return skill;
   const bonus=Math.min(0.45,w*0.32)*actorScale(p);
   return Math.min(10,Number(skill)+bonus);
  }catch(_){return skill;}
 }
 function runInterceptShareModifier(share,ctx){
  try{
   if(blocked()||!Number.isFinite(Number(share)))return share;
   const p=ctx?.player;if(!p)return share;const id=nativePlayerId(p);if(!id)return share;
   const w=Math.max(abilityWeight(id,['pursuit-specialist']),abilityWeight(id,['tackle-machine']),abilityWeight(id,['awareness']),abilityWeight(id,['football-iq']),abilityWeight(id,['qb-spy']));
   const xf=xFactorState(id);const xfD=xf?(xf.xRole==='EDGE'?(xFactorActive(id)?0.14:0.05):xf.xRole==='CB'?(xFactorActive(id)?0.07:0.025):0)*xFactorMood(id):0;
   if(w<=0&&xfD<=0)return share;
   return Number(share)+Math.min(0.28,w*0.1+xfD)*actorScale(p);
  }catch(_){return share;}
 }
 function runPursuitTargetModifier(target,ctx){
  try{
   if(blocked()||!target||typeof target!=='object')return target;
   const p=ctx?.player,carrier=ctx?.carrier;if(!p||!carrier)return target;const id=nativePlayerId(p);if(!id)return target;
   const w=Math.max(abilityWeight(id,['pursuit-specialist']),abilityWeight(id,['tackle-machine']),abilityWeight(id,['awareness']),abilityWeight(id,['film-room-expert']),abilityWeight(id,['qb-spy']));
   const xf=xFactorState(id);const xfP=xf?(xf.xRole==='EDGE'?(xFactorActive(id)?1.7:0.7):xf.xRole==='CB'?(xFactorActive(id)?0.8:0.35):0)*xFactorMood(id):0;
   if(w<=0&&xfP<=0)return target;
   const dx=Number(carrier.x)-Number(target.x);if(!Number.isFinite(dx)||!Number.isFinite(Number(target.x)))return target;
   const shift=Math.sign(dx)*Math.min(4.2,Math.abs(dx),(w*1.8+xfP)*actorScale(p));
   return shift?Object.assign({},target,{x:Number(target.x)+shift}):target;
  }catch(_){return target;}
 }
 function runReadDelayModifier(delay,ctx){
  try{
   if(blocked()||!Number.isFinite(Number(delay)))return delay;
   const p=ctx?.player;if(!p||p.gmloffense)return delay;const id=nativePlayerId(p);if(!id)return delay;
   const w=Math.max(abilityWeight(id,['football-iq']),abilityWeight(id,['awareness']),abilityWeight(id,['lurker']),abilityWeight(id,['zone-specialist']),abilityWeight(id,['qb-spy']),abilityWeight(id,['film-room-expert']));
   const xf=xFactorState(id);const xfR=xf?(xf.xRole==='EDGE'?(xFactorActive(id)?4.5:1.8):xf.xRole==='CB'?(xFactorActive(id)?2.4:0.9):0)*xFactorMood(id):0;
   if(w<=0&&xfR<=0)return delay;
   return Math.max(0,Math.round(Number(delay)-Math.min(12,w*3*actorScale(p)+xfR*actorScale(p))));
  }catch(_){return delay;}
 }
 function kickSweepModifier(scale,ctx){
  try{
   if(blocked()||!Number.isFinite(Number(scale)))return scale;
   const k=ctx?.kicker;if(!k)return scale;const id=nativePlayerId(k);if(!id)return scale;
   const w=Math.max(abilityWeight(id,['accurate-kicker']),abilityWeight(id,['wind-specialist']));const close=lateClose(ctx?.cont);
   const clutch=close?Math.max(abilityWeight(id,['clutch-kicker']),abilityActive(id,'clutch-kicker')?0.9:0):0;
   if(w<=0&&clutch<=0)return scale;
   return Math.max(0.5,Number(scale)*(1-Math.min(0.3,w*0.18+clutch*0.12)*actorScale(k)));
  }catch(_){return scale;}
 }
 function kickCpuDistanceModifier(distance,ctx){
  try{
   if(blocked()||!Number.isFinite(Number(distance)))return distance;
   const k=ctx?.kicker||findCpuKicker(ctx?.cont);if(!k)return distance;const id=nativePlayerId(k);if(!id)return distance;
   const close=lateClose(ctx?.cont);
   const w=Math.max(abilityWeight(id,['leg-cannon']),abilityWeight(id,['accurate-kicker']),close?abilityWeight(id,['clutch-kicker']):0);
   const active=abilityActive(id,'clutch-kicker')?0.8:0;
   if(w<=0&&!active)return distance;
   return Math.max(10,Number(distance)-Math.min(9,w*3.2+active*3)*actorScale(k));
  }catch(_){return distance;}
 }
 function puntLandingModifier(value,ctx){
  try{
   if(blocked())return value;
   const punter=ctx?.punter;if(!punter)return value;const id=nativePlayerId(punter);if(!id)return value;
   const w=Math.max(abilityWeight(id,['coffin-corner']),abilityWeight(id,['hang-time']),abilityWeight(id,['leg-cannon']));if(w<=0)return value;
   const line=Number(ctx?.line),range=Number(ctx?.range);if(!Number.isFinite(line)||!Number.isFinite(range))return value;
   const base=Number.isFinite(Number(value))?Number(value):line+range;
   let out=base;
   if(abilityWeight(id,['coffin-corner'])>0&&line>=30){const depth=6+Math.min(14,w*8);out=Math.min(base,Math.max(line+1,50-depth));}
   else if(abilityWeight(id,['leg-cannon'])>0)out=base+Math.min(6,w*3);
   else if(abilityWeight(id,['hang-time'])>0)out=base+Math.min(4,w*2);
   return out;
  }catch(_){return value;}
 }
 function devMatchXpModifier(xp,ctx){
  try{
   if(blocked()||!Number.isFinite(Number(xp)))return xp;
   const map=ctx?.player;if(!map||!mapIsValid(map))return xp;
   const p={gmlpmap:map};const id=nativePlayerId(p);if(!id)return xp;
   const quick=Math.max(abilityWeight(id,['quick-learner']),abilityWeight(id,['film-room-expert'])*0.7,abilityWeight(id,['football-iq'])*0.5,abilityWeight(id,['team-player'])*0.3);
   const quickFactor=1+Math.min(0.22,quick*0.08);
   let factor=quickFactor;
   // Development trait factors are applied once by RBUXPDevelopment. This
   // modifier keeps ability, Lineup Lab chemistry and morale XP bonuses.
   try{
    const lx=root.RBC27LineupLab&&typeof root.RBC27LineupLab.xpContextForMap==='function'?root.RBC27LineupLab.xpContextForMap(map,id):null;
    if(lx){
     if(ctx?.played===false)factor=quickFactor*0.5;
     else factor=quickFactor*(1+Number(lx.xpPct||0)/100)*(1+Number(lx.moralePct||0)/100);
     return Math.max(0,Math.round(Number(xp)*clamp(factor,0.1,4.5)));
    }
   }catch(_){}
   if(ctx?.played===false)factor*=0.5;
   return Math.max(0,Math.round(Number(xp)*clamp(factor,0.1,4.5)));
  }catch(_){return xp;}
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
  add('pass.flightPace',passFlightPaceModifier);
  add('ratings.releaseBurst',releaseBurstModifier);
  add('ratings.scrambleBurst',scrambleBurstModifier);
  add('ratings.matchAttribute',matchAttributeModifier);
  add('blocking.resistance',blockingResistanceModifier);
  add('run.interceptShare',runInterceptShareModifier);
  add('run.pursuitTarget',runPursuitTargetModifier);
  add('run.readDelay',runReadDelayModifier);
  add('kick.sweep',kickSweepModifier);
  add('kick.cpuDifficultyDistance',kickCpuDistanceModifier);
  add('punt.landing',puntLandingModifier);
  add('development.matchXp',devMatchXpModifier);
  return true;
 }
 let installed=false,attributeHook=false;
 function recruitGemsActive(api){
  try{
   const master=api?.master?.();
   return !!(master&&master.gmlco_mode&&!master.gmlqb_mode&&!master.rbHS&&!(root.global&&root.global.gmlexhibition)&&(typeof api.on!=='function'||api.on('recruitGems')!==false));
  }catch(_){return false;}
 }
 function installAttributeHook(){
  if(attributeHook)return true;
  const api=root.RBC27;
  if(typeof api?.hook!=='function'||typeof root.gml_Script_s_get_attribute!=='function')return false;
  try{
   attributeHook=!!api.hook('s_get_attribute',OWNER+'/attributes',native=>function(){
    const base=native.apply(this,arguments);
    try{
     if(blocked())return base;
     const map=arguments[2];
     if(!map||map===-4||!Number.isFinite(Number(base)))return base;
     // The College Dynasty recruit-gem hook already applies ratings.matchAttribute in its mode.
     if(recruitGemsActive(api))return base;
     return matchAttributeModifier(Number(base),{inst:arguments[0],map,attribute:arguments[3]});
    }catch(_){return base;}
   });
  }catch(_){attributeHook=false;}
  return attributeHook;
 }
 function install(){
  if(installed)return true;
  const api=root.RBC27;
  if(typeof api?.modifiers==='function'){
   try{installed=registerModifiers();}catch(_){installed=false;}
   if(installed){installAttributeHook();startTimers();return true;}
  }
  if(typeof api?.hook!=='function'||typeof api.online!=='function'||typeof root.RBDefense?.receiverRead!=='function')return false;
  try{installed=!!api.hook('RBDefense.receiverRead',OWNER,native=>function(){
   const read=native.apply(this,arguments);
   try{if(!blocked()&&read&&Number.isFinite(read.quality)){
    const rid=nativePlayerId(read.player);const qid=nativePlayerId(arguments[2]);
    let bonus=rid?receiverBonus({id:rid},effective(rid))+(match&&activeReceiverBonus(rid,match.id)):0;
    if(qid)bonus+=abilityWeight(qid,['deep-accuracy'])*0.9+abilityWeight(qid,['pocket-awareness'])*0.6+(abilityActive(qid,'field-general')?0.6:0);
    if(bonus>0)return Object.assign({},read,{quality:read.quality+Math.min(4.5,bonus)});
   }}catch(_){}
   return read;
  });}catch(_){installed=false;}
  if(installed)startTimers();
  return installed;
 }
 function exportPack(){
  const items=all().map(a=>({id:String(a.id),name:String(a.name),ability:String(a.ability),tier:a.tier||'bronze',...(a.rating!=null?{rating:Number(a.rating)}:{}),...(a.playerId!=null?{playerId:String(a.playerId)}:{})}));
  try{if(reg()?.exportPack)return reg().exportPack(items);}catch(_){}
  return {v:1,abilities:items};
 }
 function importPack(input){
  let pack=null;
  try{
   if(reg()?.validatePack){
    const checked=reg().validatePack(input);if(!checked.ok)return {ok:false,error:checked.error};pack=checked.pack;
   }else{
    let raw=input;if(typeof raw==='string'){try{raw=JSON.parse(raw);}catch(_){return {ok:false,error:'invalid-json'};}}
    if(!raw||typeof raw!=='object'||Array.isArray(raw)||!Array.isArray(raw.abilities))return {ok:false,error:'invalid-pack'};
    pack={v:1,abilities:raw.abilities};
   }
  }catch(_){return {ok:false,error:'invalid-pack'};}
  const items=[];
  for(const raw of pack.abilities){
   const v=validate({id:raw.id,name:raw.name,ability:raw.ability,tier:raw.tier||'bronze',rating:raw.rating,playerId:raw.playerId,createdAt:Number(raw.createdAt)||Date.now()});
   if(!v)return {ok:false,error:'invalid-ability'};items.push(v);
  }
  if(items.length>600)return {ok:false,error:'too-many-abilities'};
  if(!save(items))return {ok:false,error:'storage-unavailable'};
  return {ok:true,imported:items.length};
 }
 function invalidateIdentity(playerId){
  if(playerId==null)return false;
  identityCache.delete(String(playerId));return true;
 }
 function resetPlayer(playerId){
  if(playerId==null)return {ok:false,error:'missing-player-id'};
  const id=String(playerId);
  if(selected(id)&&!saveSelection(id,null).ok)return {ok:false,error:'storage-unavailable'};
  const items=all(),next=items.filter(a=>!matches(a,id));
  if(next.length===items.length)return {ok:true,removed:0};
  if(!save(next))return {ok:false,error:'storage-unavailable'};
  nativeSeen.delete(id);identityCache.delete(id);
  return {ok:true,removed:items.length-next.length};
 }
 root.RBUPlayerAbilities={choose,proId,onContact,perfectThrow,customized:id=>!!selected(id),abilities:()=>abilityIds().slice(),info:ability=>clone(info(ability)),tiers:()=>Object.keys(TIERS),validate,add,update,remove,list,clear,show,close,toggle,refresh,receiverBonus,nativePlayerId,nativeProfile,tierLabel,assignRosterAbilities,profileAbilities,drawPlayerMarker,renderProfile,updateProfilePanel,beginMatch,startMatchForController,matchId:()=>match?.id||null,equipGamebreaker,equipXFactor,xFactorLineup,xFactorRole,xFactorState,xFactorActive,xFactorRoles:()=>clone(XFACTOR_ROLES),xFactorInfo:role=>XFACTOR_ROLES[role]?clone(XFACTOR_ROLES[role]):null,gamebreakerState,recordGamebreakerEvent,recordPlayerEvent,recordCoverageBigPlay,endMatch,equipAssignedGamebreaker,activeReceiverBonus,gamebreakerSnapshot,gamebreakers:()=>Object.keys(GAMEBREAKERS),gamebreakerInfo:ability=>GAMEBREAKERS[ability]?clone(GAMEBREAKERS[ability]):null,identityFor,identityForPlayer,settings:()=>Object.assign({},settings()),practiceAllowed,noteWorkload,recordConfidence,recordMomentum,fatigueFactor,momentumBonus,exportPack,importPack,resetPlayer,invalidateIdentity,install,status:()=>installed?'receiver-read-connected':'waiting-for-engine'};
 if(!install()&&typeof root.setInterval==='function'){let tries=0;const timer=root.setInterval(()=>{if(install()||++tries>=80)root.clearInterval(timer);},250);}
 if(typeof root.addEventListener==='function')root.addEventListener('pagehide',()=>{stopTimers();if(profilePanel)profilePanel.remove();profilePanel=null;});
})(window);
