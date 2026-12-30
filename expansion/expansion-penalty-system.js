/* Penalty System. Centralized penalty and officiating engine.
   Settings and catalog; live dead-ball enforcement below. */
(function(root){
 'use strict';
 if(root.RBUPenaltySystem)return;
 const KEY='rb_expansion_penalty_system_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_ps_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}

 const PRE_SNAP=['false-start','offside','neutral-zone-infractions','encroachment','delay-of-game','illegal-formation','illegal-motion','illegal-shift','too-many-players'];
 const OFFENSIVE=['offensive-holding','offensive-pass-interference','illegal-block-in-back','illegal-hands-to-face','intentional-grounding','ineligible-receiver-downfield','illegal-forward-pass','illegal-use-of-hands','illegal-touching'];
 const DEFENSIVE=['defensive-holding','defensive-pass-interference','illegal-contact','roughing-the-passer','roughing-the-kicker','running-into-kicker','face-mask','horse-collar','unnecessary-roughness','targeting'];
 const SPECIAL_TEAMS=['kickoff-out-of-bounds','fair-catch-interference','illegal-block','holding-st','illegal-touching-st','kickoff-formation'];
 const OTHER=['unsportsmanlike-conduct','delay-of-game-other','sideline-interference','disqualification'];
 const ALL_PENALTIES=[].concat(PRE_SNAP,OFFENSIVE,DEFENSIVE,SPECIAL_TEAMS,OTHER);

 const LEAGUES=['nfl','ncaa','highschool','cfl','ufl'];
 const ENFORCEMENT=['previous-spot','end-of-run','spot-foul','half-distance','automatic-first-down','loss-of-down','replay-down'];

 function validate(p){if(!p||typeof p!=='object'||Array.isArray(p))return null;const out={};if(p.enabled!=null)out.enabled=!!p.enabled;if(p.playClock!=null)out.playClock=!!p.playClock;if(p.grounding!=null)out.grounding=!!p.grounding;if(p.refereeCloseup!=null)out.refereeCloseup=!!p.refereeCloseup;if([25,40].includes(p.clockSeconds))out.clockSeconds=p.clockSeconds;if(p.frequency!=null&&Number.isFinite(Number(p.frequency)))out.frequency=Math.max(0,Math.min(100,Number(p.frequency)));if(p.league!=null&&LEAGUES.includes(p.league))out.league=p.league;if(p.preset!=null)out.preset=String(p.preset);if(p.sliders!=null&&typeof p.sliders==='object'&&!Array.isArray(p.sliders)){const sl={};for(const k of ALL_PENALTIES){if(p.sliders[k]!=null&&Number.isFinite(Number(p.sliders[k])))sl[k]=Math.max(0,Math.min(100,Number(p.sliders[k])));}out.sliders=sl;}return Object.keys(out).length?out:null;}

 function get(){return Object.assign({enabled:true,frequency:50,league:'nfl',preset:'balanced',sliders:{},playClock:true,clockSeconds:40,grounding:true,refereeCloseup:true},validate(load())||{});}
 function set(p){const v=validate(p);if(!v)return {ok:false,error:'invalid-penalties'};const merged={...get(),...v};if(v.sliders)merged.sliders={...get().sliders,...v.sliders};if(!save(merged))return {ok:false,error:'storage-unavailable'};return {ok:true,penalties:clone(merged)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}

 function penaltyInfo(id){const info={id,category:ALL_PENALTIES.includes(id)?(PRE_SNAP.includes(id)?'pre-snap':OFFENSIVE.includes(id)?'offensive':DEFENSIVE.includes(id)?'defensive':SPECIAL_TEAMS.includes(id)?'special-teams':'other'):null};return info;}
 function listByCategory(cat){if(cat==='pre-snap')return PRE_SNAP.slice();if(cat==='offensive')return OFFENSIVE.slice();if(cat==='defensive')return DEFENSIVE.slice();if(cat==='special-teams')return SPECIAL_TEAMS.slice();if(cat==='other')return OTHER.slice();return ALL_PENALTIES.slice();}

 const CSS='dialog.rbps-overlay{position:fixed;inset:0;width:min(92vw,480px);height:auto;max-height:88vh;margin:auto;border:3px solid #f5d078;padding:0;overflow:auto;background:linear-gradient(150deg,#26334c,#132033);font:14px system-ui,sans-serif;color:#fff;box-shadow:6px 6px #090f1d}dialog.rbps-overlay::backdrop{background:rgba(0,0,0,.78)}.rbps-panel{padding:22px}.rbps-title{color:#f5d078;font:20px RBUBoot,monospace;margin:0 0 18px}.rbps-row{padding:12px 0;border-bottom:1px solid #53657a;font-size:14px;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}.rbps-row input{accent-color:#f5d078}.rbps-row select{background:#14263d;color:white;padding:8px;border:1px solid #b4c4d7}.rbps-btn{background:#f5d078;color:#102033;border:2px solid #fff0c5;padding:12px 16px;margin-top:14px;cursor:pointer;font:12px RBUBoot,monospace;min-height:42px}.rbps-note{color:#c6d2e4;font-size:13px;line-height:1.5}';
 let dialog=null, controls=null;
 function injectCSS(){const d=root.document;if(!d?.head||d.getElementById('rbps-css'))return;const st=d.createElement('style');st.id='rbps-css';st.textContent=CSS;d.head.appendChild(st);}
 function buildUI(){
  if(dialog)return dialog;
  const d=root.document;if(!d?.body)return null;injectCSS();
  const add=(parent,tag,t,cls)=>{const e=d.createElement(tag);if(t!=null)e.textContent=t;if(cls)e.className=cls;parent.appendChild(e);return e;};
  const o=dialog=d.createElement('dialog');o.id='rbps-overlay';o.className='rbps-overlay';o.setAttribute('aria-label','Penalty and play clock settings');
  const panel=add(o,'div',null,'rbps-panel');add(panel,'h1','OFFICIATING','rbps-title');
  const check=(label,key)=>{const row=add(panel,'label',label,'rbps-row'),input=add(row,'input');input.type='checkbox';input.onchange=()=>change(key,input.checked);return input;};
  const enabled=check('Penalties enabled','enabled');
  const frequencyRow=add(panel,'label','Penalty frequency (dead and live ball)','rbps-row'),frequency=add(frequencyRow,'input');frequency.type='range';frequency.min=0;frequency.max=100;frequency.step=5;
  const value=add(frequencyRow,'span','');frequency.oninput=()=>value.textContent=frequency.value;frequency.onchange=()=>change('frequency',Number(frequency.value));
  const playClock=check('Play clock enabled','playClock');
  const clockRow=add(panel,'label','Play clock length','rbps-row'),clock=add(clockRow,'select');for(const n of [40,25]){const opt=add(clock,'option',n+' seconds');opt.value=String(n);}clock.onchange=()=>change('clockSeconds',Number(clock.value));
  const refereeCloseup=check('Referee close-up','refereeCloseup');
  const grounding=check('Intentional grounding (loss of down)','grounding');
  const reviewsRow=add(panel,'label','Automatic booth reviews','rbps-row'),reviews=add(reviewsRow,'input');reviews.type='checkbox';reviews.onchange=()=>{const r=root.RBUReplayReview?.set?.({boothReviews:reviews.checked});msg.textContent=r?.ok?'Saved':'Review settings unavailable.';};
  const boothRow=add(panel,'label','Booth review window','rbps-row'),boothMinutes=add(boothRow,'select');for(const n of [1,2,3,4]){const opt=add(boothMinutes,'option',n+(n===1?' minute':' minutes'));opt.value=String(n);}boothMinutes.onchange=()=>{const r=root.RBUReplayReview?.set?.({boothFinalMinutes:Number(boothMinutes.value)});msg.textContent=r?.ok?'Saved':'Review settings unavailable.';};
  const challengeRow=add(panel,'label','Coach challenges per game','rbps-row'),challenges=add(challengeRow,'select');for(const n of [0,1,2,3]){const opt=add(challenges,'option',n===0?'Off':String(n));opt.value=String(n);}challenges.onchange=()=>{const r=root.RBUReplayReview?.set?.({challengesPerGame:Number(challenges.value)});msg.textContent=r?.ok?'Saved':'Review settings unavailable.';};
  const fairRow=add(panel,'label','Fair catch on punt returns','rbps-row'),fairCatch=add(fairRow,'input');fairCatch.type='checkbox';fairCatch.onchange=()=>{const r=root.RBUFairCatch?.set?.({fairCatch:fairCatch.checked});msg.textContent=r?.ok?'Saved':'Fair catch settings unavailable.';};
  add(panel,'p','Live offline offense: false starts and encroachment before the snap; offensive holding, pass interference, illegal formation, illegal block in the back, defensive holding, defensive pass interference and roughing the passer during the play. A yellow flag is thrown during live plays, then you accept or decline the penalty at the whistle. Intentional grounding is enforced automatically with loss of down. Reviewable flags can be challenged, and booth reviews run automatically in the final minutes of a half and on scoring plays or turnovers. Delay of game is deterministic and ignores random frequency.','rbps-note');
  const msg=add(panel,'p','','rbps-note');msg.setAttribute('role','status');controls={enabled,frequency,value,playClock,clock,refereeCloseup,grounding,reviews,boothMinutes,challenges,fairCatch,msg};
  function change(k,v){const result=set({[k]:v});msg.textContent=result.ok?'Saved':'Could not save settings.';refresh();}
  const back=add(panel,'button','CLOSE','rbps-btn');back.type='button';back.onclick=close;
  o.addEventListener('cancel',e=>{e.preventDefault();close();});
  o.addEventListener('close',()=>{if(dialog===o)close();});
  for(const event of ['keydown','keyup','keypress','pointerdown','pointerup','mousedown','mouseup'])o.addEventListener(event,e=>e.stopPropagation());
  d.body.appendChild(o);return o;
 }
 function refresh(){if(!controls)return false;const s=get();controls.enabled.checked=s.enabled;controls.frequency.value=s.frequency;controls.value.textContent=s.frequency;controls.playClock.checked=s.playClock;controls.clock.value=String(s.clockSeconds);controls.refereeCloseup.checked=s.refereeCloseup;if(controls.grounding)controls.grounding.checked=s.grounding!==false;const rr=root.RBUReplayReview?.get?.();if(rr&&controls.reviews){controls.reviews.checked=rr.boothReviews!==false;if(controls.boothMinutes)controls.boothMinutes.value=String(rr.boothFinalMinutes??2);controls.challenges.value=String(rr.challengesPerGame??2);}const fc=root.RBUFairCatch?.get?.();if(fc&&controls.fairCatch)controls.fairCatch.checked=fc.fairCatch!==false;return true;}
 function show(){const o=buildUI();if(!o)return false;refresh();if(o.open)return true;try{o.showModal();return true;}catch(_){close();return false;}}
 function close(){const o=dialog;dialog=controls=null;if(!o)return;try{if(o.open)o.close();}catch(_){}o.remove();}
 function toggle(){if(dialog?.open)close();else return show();}

 root.RBUPenaltySystem={penalties:()=>ALL_PENALTIES.slice(),preSnap:()=>PRE_SNAP.slice(),offensive:()=>OFFENSIVE.slice(),defensive:()=>DEFENSIVE.slice(),specialTeams:()=>SPECIAL_TEAMS.slice(),other:()=>OTHER.slice(),leagues:()=>LEAGUES.slice(),enforcement:()=>ENFORCEMENT.slice(),penaltyInfo,listByCategory,validate,get,set,clear,show,close,toggle,refresh};
})(window);
/* Expansion live officiating phase 1: simulated dead-ball fouls only.
   The native beforeSnap modifier owns formation setup. Change its inputs,
   never undo a completed play or award/remove points after the fact. */
(function(root){
 'use strict';
 if(root.RBULivePenalties)return;
 const OWNER='expansion/dead-ball-penalties';
 const RULES={
  'false-start':{label:'False start',side:'offense',yards:5,risk:'false-start'},
  'encroachment':{label:'Encroachment',side:'defense',yards:5,risk:'offside'},
  'delay-of-game':{label:'Delay of game',side:'offense',yards:5,manual:true}
 };
 // Live-ball fouls. These are detected after the snap, shown with a yellow
 // flag while the play continues, then accepted or declined at the whistle.
 const LIVE_RULES={
  'offensive-holding':{label:'Offensive holding',side:'offense',yards:10,risk:'offensive-holding'},
  'offensive-pass-interference':{label:'Offensive pass interference',side:'offense',yards:10,risk:'offensive-pass-interference'},
  'illegal-block-in-back':{label:'Illegal block in the back',side:'offense',yards:10,risk:'illegal-block-in-back'},
  'illegal-formation':{label:'Illegal formation',side:'offense',yards:5,risk:'false-start'},
  'defensive-holding':{label:'Defensive holding',side:'defense',yards:5,risk:'defensive-holding',autoFirst:true},
  'defensive-pass-interference':{label:'Defensive pass interference',side:'defense',yards:15,risk:'defensive-pass-interference',autoFirst:true,spotFoul:true},
  'roughing-the-passer':{label:'Roughing the passer',side:'defense',yards:15,risk:'roughing-the-passer',autoFirst:true}
 };
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const rating=(v,fallback=50)=>v!=null&&Number.isFinite(Number(v))?clamp(Number(v),0,100):fallback;
 function enforce(id,situation){
  const rule=RULES[id];
  if(!rule||!situation)return null;
  const {spot,down,distance,possession}=situation;
  if(![spot,down,distance,possession].every(Number.isFinite)||spot<=-50||spot>=50||
    ![1,2,3,4].includes(down)||![0,1].includes(possession)||distance<=0||distance>50-spot+0.01)return null;
  const offensive=rule.side==='offense';
  const room=offensive?spot+50:50-spot;
  // Half the distance when the assessed yardage exceeds half the distance to
  // the penalized team's goal. Preserve fractional yard lines near the goal.
  const yards=Math.min(rule.yards,room/2);
  const nextSpot=spot+(offensive?-yards:yards);
  const firstDown=!offensive&&yards>=distance;
  return {id,label:rule.label,side:offensive?possession:1-possession,offensive,
   yards,halfDistance:yards<rule.yards,firstDown,spot:nextSpot,
   down:firstDown?1:down,distance:firstDown?Math.min(10,50-nextSpot):
    distance+(offensive?yards:-yards),possession};
 }
 function chance(id,config,context={}){
  const rule=RULES[id]||LIVE_RULES[id];if(!rule||rule.manual||!config?.enabled)return 0;
  const intelligence=context.intelligence||{};
  if(intelligence.enabled===false)return 0;
  let risk=Number(context.risk);
  if(!Number.isFinite(risk))risk=id==='false-start'?1.5:1.8;
  return clamp(Math.max(0,risk)/100*(rating(config.frequency)/50)*
    (rating(config.sliders?.[id])/50)*(rating(context.globalFrequency)/50)*
    (rating(intelligence.baseFrequency)/50)*(Number.isFinite(context.crew)?context.crew:1),0,0.20);
 }
 function select(situation,config,context,random=Math.random){
  if(!config?.enabled)return null;
  // One draw per formation, and at most one dead-ball flag.
  const draw=random();if(!Number.isFinite(draw)||draw<0||draw>=1)return null;
  let cursor=0;
  for(const id of Object.keys(RULES)){
   if(RULES[id].manual)continue;
   const event=enforce(id,situation);if(!event)continue;
   cursor+=chance(id,config,context?.[id]||{});
   if(draw<cursor)return event;
  }
  return null;
 }
 // Apply a live-ball foul to the pre-snap situation. Offensive fouls repeat
 // the down from the previous spot. Defensive fouls with automatic first
 // down advance the ball and reset the chains; pass interference can use the
 // spot of the foul supplied by the play result.
 function enforceLive(id,previous,opts={}){
  const rule=LIVE_RULES[id];
  if(!rule||!previous)return null;
  const {spot,down,distance,possession}=previous;
  if(![spot,down,distance,possession].every(Number.isFinite)||spot<=-50||spot>=50||
    ![1,2,3,4].includes(down)||![0,1].includes(possession)||distance<=0||distance>50-spot+0.01)return null;
  const offensive=rule.side==='offense';
  let yards,nextSpot,firstDown=false;
  if(offensive){
   // Half-distance when backing up would cross the offense's own goal line.
   yards=Math.min(rule.yards,Math.max(0,(spot+50)/2));
   nextSpot=clamp(spot-yards,-49,49);
   const newDistance=Math.min(99,distance+yards);
   return {id,label:rule.label,side:possession,offensive:true,yards,halfDistance:yards<rule.yards,
    firstDown:false,spot:nextSpot,down,distance:newDistance,possession,live:true,replayDown:true,
    automaticFirstDown:false,accept:{spot:nextSpot,down,distance:newDistance,possession}};
  }
  // Defensive foul: spot of the foul for pass interference, otherwise the
  // previous spot. Never advance beyond the 1-yard line.
  const room=Math.max(0,50-spot);
  const requested=rule.spotFoul&&Number.isFinite(Number(opts.foulSpot))?
   clamp(Number(opts.foulSpot),spot,49):Math.min(49,spot+rule.yards);
  nextSpot=clamp(requested,spot,49);
  yards=Math.abs(nextSpot-spot);
  firstDown=!!rule.autoFirst||yards>=distance;
  const newDistance=firstDown?Math.min(10,Math.max(1,50-nextSpot)):Math.max(1,distance-yards);
  return {id,label:rule.label,side:1-possession,offensive:false,yards,halfDistance:rule.spotFoul?false:yards<rule.yards,
   firstDown,spot:nextSpot,down:firstDown?1:down,distance:newDistance,possession,live:true,replayDown:false,
   automaticFirstDown:!!rule.autoFirst,accept:{spot:nextSpot,down:firstDown?1:down,distance:newDistance,possession}};
 }
 function selectLive(previous,config,context,random=Math.random){
  if(!config?.enabled)return null;
  const draw=random();if(!Number.isFinite(draw)||draw<0||draw>=1)return null;
  let cursor=0;
  for(const id of Object.keys(LIVE_RULES)){
   const event=enforceLive(id,previous);if(!event)continue;
   cursor+=chance(id,config,context?.[id]||{});
   if(draw<cursor)return event;
  }
  return null;
 }
 const lastFormation=new WeakMap();
 const history=new WeakMap();
 let installed=false;
 function supported(ctx){
  const c=ctx?.cont,R=root.RBC27,g=root.global;
  if(!c||ctx.force||typeof R?.online!=='function'||R.online()||
    typeof R.controller!=='function'||R.controller()!==c)return false;
  if(g?.gmlgamepractice||c.rbExpansionSandbox||c.rbExpansionHistoricMomentId||
    root.RBEPracticeMode?.active?.()||root.RBC27CareerStart?.practice?.()||
    root.RBUExhibitionYearUI?.momentStatus?.())return false;
  // Until a separate CFL field/rules adapter is verified, do not apply
  // 100-yard/4-down assumptions to a Canadian match.
  if(c.rbCFL||c.rbCfl||c.gmlcfl||g?.rbCFL||g?.rbCfl||g?.gmlcfl)return false;
  if(typeof root.ds_map_find_value==='function'&&c.gmlteam){
   for(const team of c.gmlteam){const uid=Number(root.ds_map_find_value(team,'uid'));if(uid>=930000&&uid<940000)return false;}
  }
  return [1,2].includes(Number(c.gmlstate))&&!c.rbLivePunt&&!c.rbCpuTwoPointLive&&[1,2,3,4].includes(Number(c.gmldown))&&
    [0,1].includes(Number(c.gmlpossession))&&[0,1].includes(Number(c.gmlhuman_team))&&
    // In phase 1, only ordinary live human-offense formations. CPU simulated
    // possession needs its own atomic enforcement point.
    Number(c.gmlpossession)===Number(c.gmlhuman_team);
 }
 function situation(c){return {spot:Number(c.gmlscrimmage),down:Number(c.gmldown),
  distance:Number(c.gmlyards),possession:Number(c.gmlpossession)};}
 function key(c){
  return [c.gmlquarter,c.gmlminutes,c.gmlseconds,c.gmlpossession,c.gmldown,
    c.gmlscrimmage,c.gmlyards,c.gmlteam_score?.[0],c.gmlteam_score?.[1]].join('|');
 }
 function contexts(table=RULES){
  const intelligence=root.RBUIntelligentPenalties?.get?.()||{};
  const globalFrequency=root.RBUGameplaySliders?.get?.()?.penalties;
  const crews=root.RBURefereeCrews,crewSettings=crews?.get?.();
  const crew=crewSettings?.enabled===false?1:(crews?.tendency?.(crewSettings?.current,'penaltyRate')??1);
  const out={};for(const [id,rule] of Object.entries(table)){
   if(rule.manual)continue;
   out[id]={intelligence,globalFrequency,crew,risk:root.RBUIntelligentPenalties?.calculateRisk?.(rule.risk,{})};
  }
  return out;
 }
 function yardText(n){return Number.isInteger(n)?String(n):String(Math.round(n*10)/10);}
 // Only arm the clock after an actual native formation; changing the
 // play call or forcing a relineup must not replenish the available time.
 const clockState=new WeakMap();
 let currentClock=null,clockNode=null,clockTimer=null;
 function now(){return root.performance?.now?.()??Date.now();}
 function noteFormation(ctx){
  const c=ctx?.cont;if(!c||!supported({...ctx,force:false}))return;
  const prev=clockState.get(c);
  if(prev?.reforming)return;
  const signature=key(c);
  const config=root.RBUPenaltySystem?.get?.();
  const regular=config?.clockSeconds===25?25:40;
  const changed=prev&&(prev.possession!==c.gmlpossession||prev.quarter!==c.gmlquarter||prev.timeouts!==c.gmltimeouts||prev.timeouts2!==c.gmltimeouts_p2);
  if(prev&&!changed&&(ctx.force||prev.signature===signature&&prev.ball&&Number(prev.ball.gmlstate)===0)){prev.other=ctx.other??prev.other;return;}
  clockState.set(c,{signature,other:ctx.other,remaining:(changed?25:regular)*1000,last:null,ball:null,reforming:false,possession:c.gmlpossession,quarter:c.gmlquarter,timeouts:c.gmltimeouts,timeouts2:c.gmltimeouts_p2});
 }
 function getBall(){try{return root.RBDefense?.ball?.()??root.RBC27?.ball?.()??null;}catch(_){return null;}}
 function paused(c,b){
  if(root.document?.hidden||root.document?.querySelector?.('dialog[open]')||root.global?.gmlreplay_do)return true;
  try{return !!root.gml_Script_s_is_paused_or_just_unpaused?.(b,c);}catch(_){return true;}
 }
 function clockDisplay(seconds){
  const d=root.document;if(!d?.body)return;
  if(seconds===null){if(clockNode)clockNode.hidden=true;return;}
  if(!clockNode){
   clockNode=d.createElement('div');clockNode.id='rbe-play-clock';clockNode.setAttribute('aria-label','Play clock');
   clockNode.style.cssText='position:fixed;top:clamp(52px,13vh,96px);right:max(12px,env(safe-area-inset-right));z-index:2147482800;background:#121c2b;border:2px solid #d0dce9;padding:6px 10px;color:white;text-align:center;font:12px RBUBoot,monospace;pointer-events:none;box-shadow:3px 3px #080c14;line-height:1.4;font-variant-numeric:tabular-nums';
   d.body.appendChild(clockNode);
  }
  clockNode.hidden=false;clockNode.textContent='PLAY CLOCK  '+String(seconds).padStart(2,'0');clockNode.style.color=seconds<=5?'#ff6258':seconds<=10?'#ffcf65':'#fff';
 }
 function delay(c,state){
  const cfg=root.RBUPenaltySystem?.get?.();
  // Do not mutate field state without a working native reformation function.
  if(!cfg?.enabled||!cfg.playClock||!supported({cont:c})||typeof root.gml_Script_s_set_up_play!=='function'||!getBall()||Number(getBall().gmlstate)!==0)return false;
  const old=situation(c),event=enforce('delay-of-game',old);if(!event)return false;
  state.reforming=true;
  try{
   c.gmlscrimmage=event.spot;c.gmldown=event.down;c.gmlyards=event.distance;
   // Force a fresh native formation at the adjusted spot; no action result,
   // no consumed down, no added score, no replay of completed plays.
   root.gml_Script_s_set_up_play(c,state.other??c,true);
  }catch(e){
   c.gmlscrimmage=old.spot;c.gmldown=old.down;c.gmlyards=old.distance;
   root.console?.warn?.('[Expansion play clock] Unable to reform',e);
   state.remaining=25000;state.last=null;return false;
  }finally{state.reforming=false;}
  lastFormation.set(c,key(c));state.signature=key(c);state.remaining=25000;state.last=null;state.ball=null;
  state.resumeAfter=now()+2400;recorded(c,event);return true;
 }
 function tick(at=now()){
  try{
   const c=root.RBC27?.controller?.(),cfg=root.RBUPenaltySystem?.get?.(),b=getBall();
   try{liveTick(c,Math.random,at);}catch(_){}
   if(currentClock&&currentClock!==c){let old=clockState.get(currentClock);if(old)old.last=null;}
   currentClock=c||null;
   const state=c&&clockState.get(c);
   if(!state||!cfg?.playClock||!cfg.enabled||cfg.league==='cfl'||!supported({cont:c})||Number(c.gmlstate)!==2||Number(c.gmlkicking)!==0||!b||Number(b.gmlstate)!==0){
    if(state){state.last=null;if(b&&Number(b.gmlstate)!==0)state.ball=null;}
    clockDisplay(null);return null;
   }
   if(state.reforming||paused(c,b)||at<(state.resumeAfter||0)){state.last=null;clockDisplay(Math.ceil(state.remaining/1000));return Math.ceil(state.remaining/1000);}
   if(!state.ball)state.ball=b;
   if(state.last!==null)state.remaining=Math.max(0,state.remaining-Math.max(0,Math.min(1000,at-state.last)));
   state.last=at;
   if(state.remaining===0){clockDisplay(0);if(!delay(c,state)){state.remaining=25000;state.last=null;}return 0;}
   const seconds=Math.ceil(state.remaining/1000);clockDisplay(seconds);return seconds;
  }catch(e){clockDisplay(null);return null;}
 }
 function announce(event){
  if(event.overturned)return event.label+' overturned on review. No penalty.';
  if(event.declined)return event.label+' declined. The play stands.';
  if(event.lossOfDown)return event.label+', offense. '+yardText(event.yards)+'-yard penalty'+
    (event.halfDistance?', half the distance to the goal':'')+'. Loss of down.'+(event.turnoverOnDowns?' Turnover on downs.':'');
  const outcome=event.offensive?'Replay '+(Number.isFinite(Number(event.down))?({1:'first',2:'second',3:'third',4:'fourth'}[event.down]||event.down):'')+' down.':(event.firstDown?'First down.':'Same down.');
  return event.label+', '+(event.offensive?'offense':'defense')+'. '+yardText(event.yards)+'-yard penalty'+
    (event.halfDistance?', half the distance to the goal':'')+'. '+(event.firstDown?'First down.':outcome);
 }
 let notice=null,timer=null;
 function display(event){
  const d=root.document,p=root.RBURefereePresentation?.get?.()||{};
  if(!d?.body||p.enabled===false||p.showFlags===false&&p.showAnnouncements===false&&p.showSignals===false)return;
  if(!d.getElementById('rbe-live-penalty-css')){
   const style=d.createElement('style');style.id='rbe-live-penalty-css';
   style.textContent='#rbe-live-penalty{position:fixed;inset:0;z-index:2147482900;pointer-events:none;font-family:RBUBoot,monospace}'+
    '#rbe-live-penalty .flag{position:absolute;left:48%;top:42%;width:18px;height:12px;background:#ffdc30;box-shadow:3px 3px #976717,-2px -2px #fff29b;transform:rotate(-18deg);animation:rbeFlagToss .48s steps(9,end) both}'+
    '#rbe-live-penalty .call{position:absolute;left:50%;top:19%;transform:translateX(-50%);max-width:90vw;background:#141923;border:2px solid #ffda34;color:#fff;padding:8px 12px;text-align:center;font-size:clamp(10px,1.9vw,15px);box-shadow:3px 3px #000}'+
    '#rbe-live-penalty strong{display:block;color:#ffda34;margin-bottom:4px}'+
    '#rbe-live-penalty .ref-shot{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);width:min(72vw,420px);height:auto;aspect-ratio:16/10;overflow:hidden;background:#244d36;border:4px solid #eee;box-shadow:0 0 0 100vmax #07111baa,4px 4px #000;z-index:-1}'+
    '#rbe-live-penalty canvas{width:100%;height:100%;image-rendering:pixelated;animation:rbeRefZoom .75s steps(12,end) both;transform-origin:50% 48%}'+
    '@keyframes rbeRefZoom{from{transform:scale(.72)}to{transform:scale(1.18)}}'+
    '@keyframes rbeFlagToss{0%{transform:translate(90px,-60px) rotate(80deg)}55%{transform:translate(45px,-95px) rotate(180deg)}100%{transform:translate(0,0) rotate(345deg)}}'+
    '@media(prefers-reduced-motion:reduce){#rbe-live-penalty .flag{animation:none}}';
   d.head.appendChild(style);
  }
  notice?.remove();root.clearTimeout?.(timer);
  notice=d.createElement('div');notice.id='rbe-live-penalty';notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');
  if(p.showFlags!==false){const f=d.createElement('span');f.className='flag';f.setAttribute('aria-hidden','true');notice.appendChild(f);}
  if(p.showAnnouncements!==false){const call=d.createElement('div'),label=d.createElement('strong');call.className='call';label.textContent='FLAG ON THE PLAY';call.appendChild(label);call.appendChild(d.createTextNode(announce(event)));notice.appendChild(call);}
  if(p.showSignals!==false&&root.RBUPenaltySystem?.get?.()?.refereeCloseup!==false){
   const frame=d.createElement('div');frame.className='ref-shot';frame.setAttribute('aria-hidden','true');
   const canvas=d.createElement('canvas');canvas.width=128;canvas.height=80;
   const ctx=canvas.getContext?.('2d');
   if(ctx&&typeof ctx.fillRect==='function'){
    const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
    rect(0,0,128,80,'#326344');for(let x=0;x<128;x+=24)rect(x,0,12,80,'#39704b');
    rect(0,9,128,2,'#c5d5b5');rect(0,62,128,2,'#c5d5b5');
    for(let x=1;x<128;x+=5)rect(x,43,2,1,'#d2dbc1');
    rect(35,75,58,3,'#203928');rect(53,52,11,23,'#1b2532');rect(65,52,11,23,'#1b2532');rect(50,72,14,4,'#e6e8e4');rect(65,72,14,4,'#e6e8e4');
    rect(47,33,34,25,'#18212a');for(let x=49;x<80;x+=7)rect(x,34,3,22,'#f3f4ed');
    rect(57,17,15,17,'#b97d53');rect(56,20,3,11,'#995c3e');rect(61,22,2,2,'#22242a');rect(68,22,2,2,'#22242a');rect(62,29,8,2,'#8f5037');
    rect(54,14,21,5,'#e9ede7');rect(52,19,25,3,'#26313a');rect(57,13,16,2,'#fff');
    rect(43,35,8,15,'#e8ebe4');rect(39,45,8,4,'#222b32');rect(41,48,9,5,'#b97d53');
    rect(78,35,8,15,'#e8ebe4');rect(81,44,8,4,'#222b32');rect(78,48,9,5,'#b97d53');
    if(event.id==='delay-of-game'){rect(47,43,17,5,'#e8ebe4');rect(64,47,17,5,'#e8ebe4');rect(61,43,7,5,'#b97d53');rect(59,47,7,5,'#b97d53');}
    rect(61,33,6,3,'#e2c266');frame.appendChild(canvas);notice.appendChild(frame);
   }
  }
  d.body.appendChild(notice);timer=root.setTimeout?.(()=>{notice?.remove();notice=null;},2400);
 }
 // ---- Live-ball flags, accept/decline and enforcement -------------------
 const liveState=new WeakMap();
 let liveFlag=null,liveFlagTimer=null,promptEl=null,promptTimer=null;
 function refPresentation(){try{return root.RBURefereePresentation?.get?.()||{};}catch(_){return {};}}
 function liveFlagCSS(d){
  if(!d?.head||d.getElementById('rbe-live-flag-css'))return;
  const st=d.createElement('style');st.id='rbe-live-flag-css';
  st.textContent='#rbe-live-flag{position:fixed;inset:0;z-index:2147482850;pointer-events:none;font-family:RBUBoot,monospace}'+
   '#rbe-live-flag .flag{position:absolute;left:47%;top:42%;width:20px;height:14px;background:#ffdc30;box-shadow:3px 3px #976717,-2px -2px #fff29b;transform:rotate(-18deg);animation:rbeLiveFlagToss .62s steps(10,end) both}'+
   '#rbe-live-flag .call{position:absolute;left:50%;top:16%;transform:translateX(-50%);max-width:90vw;background:#141923;border:2px solid #ffda34;color:#fff;padding:8px 12px;text-align:center;font-size:clamp(10px,1.9vw,15px);box-shadow:3px 3px #000}'+
   '#rbe-live-flag strong{display:block;color:#ffda34;margin-bottom:4px}'+
   '@keyframes rbeLiveFlagToss{0%{left:12%;top:-8%;transform:rotate(120deg) scale(1.2);opacity:.4}55%{left:40%;top:34%;transform:rotate(210deg) scale(1.1);opacity:1}100%{left:47%;top:42%;transform:rotate(342deg) scale(1);opacity:1}}'+
   '@media(prefers-reduced-motion:reduce){#rbe-live-flag .flag{animation:none}}';
  d.head.appendChild(st);
 }
 function throwFlag(event){
  const d=root.document,p=refPresentation();
  if(!d?.body||p.enabled===false||p.showFlags===false)return false;
  liveFlagCSS(d);
  liveFlag?.remove();root.clearTimeout?.(liveFlagTimer);
  const el=d.createElement('div');el.id='rbe-live-flag';el.className='rbe-live-flag';el.setAttribute('role','status');el.setAttribute('aria-live','assertive');
  const flag=d.createElement('span');flag.className='flag';flag.setAttribute('aria-hidden','true');el.appendChild(flag);
  if(p.showAnnouncements!==false){
   const call=d.createElement('div');call.className='call';
   const label=d.createElement('strong');label.textContent='FLAG ON THE PLAY';call.appendChild(label);
   call.appendChild(d.createTextNode(event.label+' · '+(event.offensive?'Offense':'Defense')+' · '+yardText(event.yards)+' yards'));
   el.appendChild(call);
  }
  d.body.appendChild(el);liveFlag=el;
  liveFlagTimer=root.setTimeout?.(()=>{liveFlag?.remove();liveFlag=null;},7000);
  return true;
 }
 function removeLiveFlag(){liveFlag?.remove();liveFlag=null;root.clearTimeout?.(liveFlagTimer);}
 function removePrompt(){promptEl?.remove();promptEl=null;root.clearTimeout?.(promptTimer);}
 function promptCSS(d){
  if(!d?.head||d.getElementById('rbe-penalty-decision-css'))return;
  const st=d.createElement('style');st.id='rbe-penalty-decision-css';
  st.textContent='#rbe-penalty-decision{position:fixed;inset:0;z-index:2147482950;display:flex;align-items:center;justify-content:center;background:rgba(4,8,16,.72);font-family:RBUBoot,monospace;padding:16px}'+
   '#rbe-penalty-decision .card{width:min(92vw,460px);background:linear-gradient(150deg,#26334c,#132033);border:3px solid #ffda34;box-shadow:6px 6px #050912;padding:20px;color:#fff;text-align:center}'+
   '#rbe-penalty-decision h2{color:#ffda34;font-size:15px;margin:0 0 10px;letter-spacing:.08em}'+
   '#rbe-penalty-decision p{font-size:12px;line-height:1.6;margin:0 0 16px;color:#dbe6f5}'+
   '#rbe-penalty-decision .row{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}'+
   '#rbe-penalty-decision button{font:11px RBUBoot,monospace;padding:12px 16px;min-height:44px;border:2px solid #fff0c5;cursor:pointer}'+
   '#rbe-penalty-accept{background:#ffda34;color:#102033}#rbe-penalty-decline{background:#24344d;color:#fff;border-color:#9db2ca}#rbe-penalty-challenge{background:#24344d;color:#ffda34;border-color:#ffda34}';
  d.head.appendChild(st);
 }
 function promptDecision(c,st,review){
  const d=root.document;if(!d?.body||!st?.event)return false;
  promptCSS(d);removePrompt();
  const e=st.event,el=d.createElement('div');el.id='rbe-penalty-decision';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Penalty decision and review');
  const card=d.createElement('div');card.className='card';el.appendChild(card);
  const title=d.createElement('h2');title.textContent=review?'CALL CONFIRMED':'FLAG ON THE PLAY';card.appendChild(title);
  const detail=d.createElement('p');detail.textContent=(review?'Review ruling: '+review.ruling+'. ':'')+announce({...e,accepted:true})+' Accept the penalty or decline it and keep the play result.';card.appendChild(detail);
  const row=d.createElement('div');row.className='row';card.appendChild(row);
  const canChallenge=!!(root.RBUReplayReview?.canChallenge?.(c,e));
  if(canChallenge){
   const challenge=d.createElement('button');challenge.id='rbe-penalty-challenge';challenge.textContent='CHALLENGE';challenge.onclick=()=>challengeLive(c);row.appendChild(challenge);
  }
  const accept=d.createElement('button');accept.id='rbe-penalty-accept';accept.textContent='ACCEPT PENALTY';accept.onclick=()=>resolveLive(c,true);row.appendChild(accept);
  const decline=d.createElement('button');decline.id='rbe-penalty-decline';decline.textContent='DECLINE';decline.onclick=()=>resolveLive(c,false);row.appendChild(decline);
  d.body.appendChild(el);promptEl=el;st.promptEl=el;
  try{accept.focus?.();}catch(_){}
  promptTimer=root.setTimeout?.(()=>{if(!st.resolved&&st.awaiting)resolveLive(c,false);},10000);
  return true;
 }
 let reviewNotice=null,reviewTimer=null;
 function reviewCSS(d){
  if(!d?.head||d.getElementById('rbe-review-css'))return;
  const st=d.createElement('style');st.id='rbe-review-css';
  st.textContent='#rbe-review-notice{position:fixed;left:50%;top:17%;transform:translateX(-50%);z-index:2147482960;width:min(92vw,440px);background:linear-gradient(150deg,#1b2a3f,#0e1726);border:3px solid #d7e1fb;box-shadow:5px 5px #050912;color:#fff;text-align:center;padding:16px;font-family:RBUBoot,monospace;pointer-events:none}'+
   '#rbe-review-notice .title{color:#ffda34;font-size:14px;letter-spacing:.08em;margin-bottom:8px}'+
   '#rbe-review-notice .call{font-size:11px;color:#dbe6f5;line-height:1.55}'+
   '#rbe-review-notice .ruling{font-size:15px;margin-top:10px;color:#fff}'+
   '#rbe-review-notice .ruling.overturned{color:#8dffb0}'+
   '#rbe-review-notice .reason{font-size:10px;color:#a9b9d1;margin-top:8px;letter-spacing:.05em}';
  d.head.appendChild(st);
 }
 function showReviewNotice(review,event,info){
  const d=root.document;if(!d?.body||!review)return false;
  reviewCSS(d);reviewNotice?.remove();root.clearTimeout?.(reviewTimer);
  const el=d.createElement('div');el.id='rbe-review-notice';el.setAttribute('role','status');el.setAttribute('aria-live','polite');
  const title=d.createElement('div');title.className='title';title.textContent=review.kind==='booth'?'BOOTH REVIEW':"COACH'S CHALLENGE";el.appendChild(title);
  const call=d.createElement('div');call.className='call';call.textContent=(event.label||'Live play')+' · '+(info?.label||(review.kind==='booth'?'OFFICIAL REVIEW':'REPLAY REVIEW'));el.appendChild(call);
  const ruling=d.createElement('div');ruling.className='ruling'+(review.overturned?' overturned':'');ruling.textContent=review.ruling||(review.overturned?'CALL OVERTURNED':'CALL STANDS');el.appendChild(ruling);
  if(review.kind==='challenge'){
   const note=d.createElement('div');note.className='reason';
   note.textContent=review.overturned?'Challenge won. No timeout lost.':'Challenge lost. One timeout used.';
   el.appendChild(note);
  }
  d.body.appendChild(el);reviewNotice=el;
  const delay=Number(root.RBUReplayReview?.get?.()?.reviewDelay);reviewTimer=root.setTimeout?.(()=>{reviewNotice?.remove();reviewNotice=null;},Math.max(1000,Math.min(8000,(Number.isFinite(delay)?delay:3)*1000)));
  return true;
 }
 function startReview(c,st,kind,opts={}){
  const event=st?.event,RR=root.RBUReplayReview;if(!event)return {ok:false,error:'no-flag'};
  let result=null;
  try{
   if(kind==='booth'&&root.RBUBoothReview?.review)result=root.RBUBoothReview.review(c,event,{rng:opts.rng});
   if(!result||result.ok===false)result=RR?.review?.(c,event,{kind:kind,rng:opts.rng});
  }catch(e){root.console?.warn?.('[Expansion replay review]',e);}
  if(!result||!result.ok)return result||{ok:false,error:'review-unavailable'};
  st.reviewed=true;st.reviewKind=kind;st.lastReview=result;
  try{showReviewNotice(result,event,opts);}catch(_){}
  try{root.RBUEngineHooks?.emit?.('review.completed',{...result,eventId:event.id,quarter:Number(c.gmlquarter),score:c.gmlteam_score});}catch(_){}
  return result;
 }
 function challengeLive(c,rng){
  c=c||root.RBC27?.controller?.();const st=c&&liveState.get(c);
  if(!st?.event||st.resolved||!st.awaiting)return {ok:false,error:'no-pending-flag'};
  const review=startReview(c,st,'challenge',{rng:rng});
  if(!review?.ok)return review||{ok:false,error:'review-unavailable'};
  removePrompt();
  if(review.overturned){
   st.awaiting=true;
   const result=resolveLive(c,false,{overturned:true,review:'challenge'});
   return {ok:true,accepted:false,overturned:true,event:st.event,review,result};
  }
  st.awaiting=true;
  const applied=resolveLive(c,true,{automatic:true,review:'challenge'});
  if(applied&&applied.accepted)return {ok:true,accepted:true,overturned:false,event:st.event,review};
  st.resolved=false;st.awaiting=true;
  try{promptDecision(c,st,review);}catch(_){}
  return {ok:true,accepted:false,overturned:false,error:applied?.error||'reform-unavailable',event:st.event,review};
 }
 function snap(c){return {quarter:Number(c.gmlquarter)||1,seconds:(Number(c.gmlminutes)||0)*60+(Number(c.gmlseconds)||0),
  score:Array.isArray(c.gmlteam_score)?[Number(c.gmlteam_score[0])||0,Number(c.gmlteam_score[1])||0]:null,
  possession:Number(c.gmlpossession),spot:Number(c.gmlscrimmage),down:Number(c.gmldown)};}
 function assetRef(id){try{return typeof root.YYASSET_REF==='function'?root.YYASSET_REF(id):id;}catch(_){return id;}}
 function instances(handle){
  try{if(handle==null||handle===-4||typeof root.GetWithArray!=='function')return [];const a=root.GetWithArray(handle);
   return Array.isArray(a)?a:(a&&typeof a==='object'?Object.keys(a).map(k=>a[k]):[]);}catch(_){return [];}
 }
 function firstHolder(b){const list=instances(b?.gmlholder);return list[0]||null;}
 function trackThrow(c,b,st,at){
  if(st.throw||!b)return;
  if(Number(b.gmlstate)!==3||Number(b.gmlholder)!==-4||Number(c.gmlkicking||0)!==0)return;
  const rawX=Number(b.gmlxthrow),rawY=Number(b.gmlythrow);
  const x=Number.isFinite(rawX)?rawX:Number(b.x),y=Number.isFinite(rawY)?rawY:Number(b.y);
  if(!Number.isFinite(x)||!Number.isFinite(y))return;
  const dir=Number(c.gmldrivedir)===-1?-1:1;
  const lineX=1300+Number(st.previous.spot)*20*dir;
  const offense=instances(assetRef(0x6c)),defense=instances(assetRef(0x6d));
  let qb=offense.find(p=>p&&!p.gmldead&&Number(p.gmlposition)===1)||null;
  if(!qb)qb=offense.find(p=>p&&!p.gmldead&&p.gmloffense)||null;
  const linemen=offense.filter(p=>p&&!p.gmldead&&Number(p.gmlposition)===5);
  const qy=qb&&Number.isFinite(Number(qb.y))?Number(qb.y):y;
  let minY=qy-60,maxY=qy+60;
  const ys=linemen.map(p=>Number(p.y)).filter(Number.isFinite);
  if(ys.length){minY=Math.min(...ys)-22;maxY=Math.max(...ys)+22;}
  let nearest=Infinity;
  for(const d of defense){if(!d||d.gmldead||d.gmloffense)continue;const dx=Number(d.x)-x,dy=Number(d.y)-y;if(Number.isFinite(dx)&&Number.isFinite(dy))nearest=Math.min(nearest,Math.hypot(dx,dy));}
  st.throw={x,y,inside:qy>=minY&&qy<=maxY,pressure:nearest<=52,lineX,dir,nearestDefender:Number.isFinite(nearest)?nearest:null,at};
 }
 function groundingEvent(previous,opts={}){
  const s=previous;if(!s)return null;
  const {spot,down,distance,possession}=s;
  if(![spot,down,distance,possession].every(Number.isFinite)||spot<=-50||spot>=50||![1,2,3,4].includes(down)||
    ![0,1].includes(possession)||distance<=0||distance>50-spot+0.01)return null;
  const requested=10,room=Math.max(0,(spot+50)/2),yards=Math.min(requested,room);
  const nextSpot=clamp(spot-yards,-49,49),halfDistance=yards<requested;
  if(down===4){
   const newSpot=-nextSpot,goal=Math.max(1,50-newSpot),newDistance=Math.min(10,goal);
   return {id:'intentional-grounding',label:'Intentional grounding',side:possession,offensive:true,yards,halfDistance,
    firstDown:false,spot:newSpot,down:1,distance:newDistance,possession:1-possession,live:true,replayDown:false,
    lossOfDown:true,turnoverOnDowns:true,automaticFirstDown:false,
    accept:{spot:newSpot,down:1,distance:newDistance,possession:1-possession}};
  }
  const newDistance=Math.min(99,distance+yards);
  return {id:'intentional-grounding',label:'Intentional grounding',side:possession,offensive:true,yards,halfDistance,
   firstDown:false,spot:nextSpot,down:down+1,distance:newDistance,possession,live:true,replayDown:false,
   lossOfDown:true,turnoverOnDowns:false,automaticFirstDown:false,
   accept:{spot:nextSpot,down:down+1,distance:newDistance,possession}};
 }
 function detectGrounding(c,st,b){
  const t=st&&st.throw,s=st&&st.previous;if(!t||!s||!t.pressure||t.caught)return null;
  if(Number(c.gmlpossession)!==Number(s.possession))return null;
  if(firstHolder(b)||Number(b?.gmlholder)>0)return null;
  const state=Number(b?.gmlstate);if(state===6||state===9||state===20)return null;
  const dx=Number(b?.gmlxdead),dy=Number(b?.gmlydead);
  const x=Number.isFinite(dx)&&dx>1?dx:Number(b?.x),y=Number.isFinite(dy)&&dy>1?dy:Number(b?.y);
  if(!Number.isFinite(x)||!Number.isFinite(y))return null;
  const eligible=instances(assetRef(0x6c)).filter(p=>p&&!p.gmldead&&p.gmloffense!==false&&[2,3,4].includes(Number(p.gmlposition)));
  if(!eligible.length)return null;
  let nearest=Infinity;
  for(const p of eligible){const px=Number(p.x),py=Number(p.y);if(Number.isFinite(px)&&Number.isFinite(py))nearest=Math.min(nearest,Math.hypot(px-x,py-y));}
  if(Number.isFinite(nearest)&&nearest<=88)return null;
  const crossed=(x-t.lineX)*t.dir>=0;
  if(!t.inside&&crossed)return null;
  if((t.x-t.lineX)*t.dir>8)return null;
  return groundingEvent(s,t);
 }
 function liveResolvable(c){
  const R=root.RBC27,g=root.global;
  if(!c||typeof R?.online!=='function'||R.online()||typeof R.controller!=='function'||R.controller()!==c)return false;
  if(g?.gmlgamepractice||c.rbExpansionSandbox||c.rbExpansionHistoricMomentId||root.RBEPracticeMode?.active?.()||root.RBURefereePresentation?.get?.()?.enabled===false)return false;
  return [1,2,3].includes(Number(c.gmlstate))&&!c.rbLivePunt&&!c.rbCpuTwoPointLive&&
   [0,1].includes(Number(c.gmlpossession))&&[0,1].includes(Number(c.gmlhuman_team))&&
   Number(c.gmlkicking||0)===0&&!c.rbCFL&&!c.rbCfl&&!g?.gmlcfl;
 }
 function liveAllowed(c){
  return liveResolvable(c)&&Number(c.gmlpossession)===Number(c.gmlhuman_team)&&
   Number(c.gmldown)>=1&&Number(c.gmldown)<=4;
 }
 function liveTick(c,random=Math.random,at=now()){
  try{
   c=c||root.RBC27?.controller?.();const cfg=root.RBUPenaltySystem?.get?.(),b=getBall();
   if(!c||!b||!cfg?.enabled||cfg.league==='cfl'){return null;}
   const state=Number(c.gmlstate),bs=Number(b.gmlstate);
   const liveStates=[1,2,3,5,9,13,19],deadNow=state!==2||!liveStates.includes(bs);
   let st=liveState.get(c);
   if(state===2&&liveStates.includes(bs)){
    if(st&&st.event&&!st.resolved)return null;
    if(!liveAllowed(c)||Number(c.gmldown)<1||Number(c.gmldown)>4){liveState.delete(c);return null;}
    const snapId=Number(c.gmlsnaps);
    const snapKey=Number.isFinite(snapId)?snapId:null;
    if(!st||(snapKey===null?st.dead:st.snapId!==snapKey)){
     st={snapId:snapKey,phase:'live',dead:false,previous:situation(c),rolled:false,event:null,resolved:false,awaiting:false,
      grounding:false,throw:null,reviewed:false,snapshot:snap(c)};
     liveState.set(c,st);
    }
    trackThrow(c,b,st,at);
    if(st.throw&&Number(b.gmlstate)===5&&Number(b.gmlholder)>0)st.throw.caught=true;
    if(!st.rolled){
     st.rolled=true;
     const event=selectLive(st.previous,cfg,contexts(LIVE_RULES),random);
     if(event){
      st.event=event;throwFlag(event);
      try{root.RBURefereePresentation?.announce?.(event.id,'',c.gmldown);}catch(_){}
      return event;
     }
    }
    return null;
   }
   if(!st)return null;
   if(state===2&&bs===0&&!st.event&&!st.throw){liveState.delete(c);return null;}
   if(deadNow&&!st.event&&!st.grounding&&st.throw&&cfg.grounding!==false&&Number(c.gmlkicking||0)===0){
    const event=detectGrounding(c,st,b);
    if(event){
     st.event=event;st.grounding=true;st.phase='dead';st.awaiting=true;
     const clock=clockState.get(c);if(clock)clock.last=null;
     try{root.RBURefereePresentation?.announce?.(event.id,'',c.gmldown);}catch(_){}
     const applied=resolveLive(c,true,{automatic:true});
     if(applied&&applied.accepted)return applied.event;
     try{promptDecision(c,st);}catch(e){root.console?.warn?.('[Expansion grounding decision]',e);}
     return event;
    }
   }
   if(st.event&&!st.resolved&&!st.awaiting&&deadNow){
    st.phase='dead';st.awaiting=true;
    const clock=clockState.get(c);if(clock)clock.last=null;
    try{
     const boothInfo=st.reviewed?null:root.RBUBoothReview?.shouldReview?.(c,st.event,st.snapshot);
     if(boothInfo&&root.RBUReplayReview?.review){
      const rev=startReview(c,st,'booth',{...boothInfo,rng:random});
      if(rev?.ok){
       if(rev.overturned){
        const result=resolveLive(c,false,{overturned:true,review:'booth'});
        return {...st.event,review:rev,result};
       }
       const applied=resolveLive(c,true,{automatic:true,review:'booth'});
       if(applied&&applied.accepted)return applied.event;
       st.resolved=false;st.awaiting=true;
      }
     }
    }catch(e){root.console?.warn?.('[Expansion booth review]',e);}
    try{promptDecision(c,st);}catch(e){root.console?.warn?.('[Expansion live penalty prompt]',e);}
    return st.event;
   }
   if(deadNow)st.dead=true;
   return null;
  }catch(_){return null;}
 }
 function resolveLive(c,accept=true,opts={}){
  const st=c&&liveState.get(c);if(!st?.event)return null;
  if(st.resolved)return {accepted:st.lastAccepted===true,event:st.event,alreadyResolved:true,overturned:st.lastAccepted===false&&!!st.lastOverturned};
  if(!st.awaiting)return null;
  st.resolved=true;st.awaiting=false;
  removePrompt();removeLiveFlag();
  const e=st.event;
  if(accept){
   const automatic=!!opts.automatic;
   if(!liveResolvable(c)||typeof root.gml_Script_s_set_up_play!=='function'){
    st.resolved=false;st.awaiting=true;
    if(!automatic){try{promptDecision(c,st);}catch(_){}}
    return {accepted:false,error:'reform-unavailable',event:e,review:opts.review||null};
   }
   const before={spot:Number(c.gmlscrimmage),down:Number(c.gmldown),distance:Number(c.gmlyards),possession:Number(c.gmlpossession)};
   const next=e.accept;
   if(Number.isFinite(Number(next.possession)))c.gmlpossession=Number(next.possession);
   c.gmlscrimmage=next.spot;c.gmldown=next.down;c.gmlyards=next.distance;
   const dir=Number(c.gmldrivedir)===-1?-1:1;
   c.gmlx_scrim=1300+next.spot*20*dir;c.gmlx_yards=c.gmlx_scrim+next.distance*20*dir;
   try{root.gml_Script_s_set_up_play(c,c,true);}catch(err){
    c.gmlscrimmage=before.spot;c.gmldown=before.down;c.gmlyards=before.distance;c.gmlpossession=before.possession;
    st.resolved=false;st.awaiting=true;
    root.console?.warn?.('[Expansion live penalty] Unable to reform',err);
    if(!automatic){try{promptDecision(c,st);}catch(_){}}
    return {accepted:false,error:'reform-failed',event:e,review:opts.review||null};
   }
   lastFormation.set(c,key(c));
   const clock=clockState.get(c);if(clock){clock.signature=key(c);clock.remaining=25000;clock.last=null;clock.ball=null;clock.resumeAfter=now()+2400;}
   st.lastAccepted=true;st.lastOverturned=false;
   const acceptedPossession=Number.isFinite(Number(next.possession))?Number(next.possession):e.possession;
   recorded(c,{...e,accepted:true,declined:false,automatic:!!opts.automatic,review:opts.review||null,spot:next.spot,down:next.down,distance:next.distance,possession:acceptedPossession});
   liveState.delete(c);
   return {accepted:true,event:e,review:opts.review||null};
  }
  const overturned=!!opts.overturned;
  st.lastAccepted=false;st.lastOverturned=overturned;
  recorded(c,{...e,accepted:false,declined:!overturned,overturned,review:opts.review||null,spot:e.spot,down:e.down,distance:e.distance});
  liveState.delete(c);
  return {accepted:false,overturned,event:e,review:opts.review||null};
 }
 function recorded(c,event){
  const item={...event,quarter:Number(c.gmlquarter),minutes:Number(c.gmlminutes),seconds:Number(c.gmlseconds)};
  const list=history.get(c)||[];list.push(item);if(list.length>200)list.shift();history.set(c,list);
  // Presentation failures must not prevent native formation setup.
  if(!item.review){try{display(item);}catch(_){}}
  try{root.RBUBroadcastEvents?.recordPresentation?.({kind:'penalty',side:item.side,quarter:item.quarter,score:c.gmlteam_score,detail:announce(item),data:{yards:item.yards,accepted:item.accepted,declined:item.declined,overturned:!!item.overturned,automatic:!!item.automatic,review:item.review||null,lossOfDown:!!item.lossOfDown,turnoverOnDowns:!!item.turnoverOnDowns,autoFirst:!!item.firstDown,spot:item.spot,down:item.down}});}catch(_){}
  try{root.RBUEngineHooks?.emit?.('penalty.enforced',item);}catch(_){}
 }
 function beforeSnap(handled,ctx,random=Math.random){
  if(handled)return handled;
  try{
   noteFormation(ctx);
   if(!supported(ctx))return handled;
   const c=ctx.cont,config=root.RBUPenaltySystem?.get?.();
   if(!config?.enabled||config.league==='cfl')return handled;
   const before=key(c);if(lastFormation.get(c)===before)return handled;
   const s=situation(c),event=select(s,config,contexts(),random);
   lastFormation.set(c,before);if(!event)return handled;
   c.gmlscrimmage=event.spot;c.gmldown=event.down;c.gmlyards=event.distance;
   lastFormation.set(c,key(c));const clock=clockState.get(c);if(clock){clock.signature=key(c);clock.remaining=25000;clock.last=null;clock.resumeAfter=now()+2400;}recorded(c,event);
  }catch(e){root.console?.warn?.('[Expansion penalties]',e);}
  // Do not consume beforeSnap: the existing engine builds the new formation.
  return handled;
 }
 function install(){
  if(installed)return true;
  try{
   const mod=root.RBC27?.modifiers?.('gameplay.beforeSnap');
   if(!mod||typeof mod.add!=='function')return false;
   const ok=mod.add(OWNER,(handled,ctx)=>beforeSnap(handled,ctx));
   if(ok===false)return false;
   installed=true;return true;
  }catch(_){return false;}
 }
 root.RBULivePenalties={enforce,enforceLive,chance,select,selectLive,beforeSnap,install,announce,
   liveTick,resolveLive,challengeLive,startReview,groundingEvent,detectGrounding,reviewStatus:c=>{const s=c&&liveState.get(c);return s?.lastReview||null;},
   liveRules:()=>Object.keys(LIVE_RULES).map(id=>({id,...LIVE_RULES[id]})),
   livePending:c=>{const s=c&&liveState.get(c);return !!(s&&s.event&&!s.resolved);},
   tick,clockStatus:c=>{let s=c&&clockState.get(c);return s?Math.ceil(s.remaining/1000):null;},
   history:c=>c&&(typeof c==='object'||typeof c==='function')?(history.get(c)||[]).map(e=>({...e})):[],status:()=>installed?'pre-snap-connected':'waiting-for-engine'};
 if(typeof root.setInterval==='function')clockTimer=root.setInterval(()=>tick(),100);
 root.addEventListener?.('pagehide',()=>{if(clockTimer!==null)root.clearInterval?.(clockTimer);clockDisplay(null);});
 if(!install()&&typeof root.setInterval==='function'){
  let attempts=0;const loop=root.setInterval(()=>{if(install()||++attempts>=80)root.clearInterval(loop);},250);
 }
})(window);

