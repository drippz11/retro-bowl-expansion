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

 function validate(p){if(!p||typeof p!=='object'||Array.isArray(p))return null;const out={};if(p.enabled!=null)out.enabled=!!p.enabled;if(p.playClock!=null)out.playClock=!!p.playClock;if(p.refereeCloseup!=null)out.refereeCloseup=!!p.refereeCloseup;if([25,40].includes(p.clockSeconds))out.clockSeconds=p.clockSeconds;if(p.frequency!=null&&Number.isFinite(Number(p.frequency)))out.frequency=Math.max(0,Math.min(100,Number(p.frequency)));if(p.league!=null&&LEAGUES.includes(p.league))out.league=p.league;if(p.preset!=null)out.preset=String(p.preset);if(p.sliders!=null&&typeof p.sliders==='object'&&!Array.isArray(p.sliders)){const sl={};for(const k of ALL_PENALTIES){if(p.sliders[k]!=null&&Number.isFinite(Number(p.sliders[k])))sl[k]=Math.max(0,Math.min(100,Number(p.sliders[k])));}out.sliders=sl;}return Object.keys(out).length?out:null;}

 function get(){return Object.assign({enabled:true,frequency:50,league:'nfl',preset:'balanced',sliders:{},playClock:true,clockSeconds:40,refereeCloseup:true},validate(load())||{});}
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
  const frequencyRow=add(panel,'label','Random flag frequency','rbps-row'),frequency=add(frequencyRow,'input');frequency.type='range';frequency.min=0;frequency.max=100;frequency.step=5;
  const value=add(frequencyRow,'span','');frequency.oninput=()=>value.textContent=frequency.value;frequency.onchange=()=>change('frequency',Number(frequency.value));
  const playClock=check('Play clock enabled','playClock');
  const clockRow=add(panel,'label','Play clock length','rbps-row'),clock=add(clockRow,'select');for(const n of [40,25]){const opt=add(clock,'option',n+' seconds');opt.value=String(n);}clock.onchange=()=>change('clockSeconds',Number(clock.value));
  const refereeCloseup=check('Referee close-up','refereeCloseup');
  add(panel,'p','Live offline offense: false starts, encroachment and delay of game. Delay of game is deterministic, not affected by random frequency. Clock resets to 25 seconds after a delay penalty.','rbps-note');
  const msg=add(panel,'p','','rbps-note');msg.setAttribute('role','status');controls={enabled,frequency,value,playClock,clock,refereeCloseup,msg};
  function change(k,v){const result=set({[k]:v});msg.textContent=result.ok?'Saved':'Could not save settings.';refresh();}
  const back=add(panel,'button','CLOSE','rbps-btn');back.type='button';back.onclick=close;
  o.addEventListener('cancel',e=>{e.preventDefault();close();});
  o.addEventListener('close',()=>{if(dialog===o)close();});
  for(const event of ['keydown','keyup','keypress','pointerdown','pointerup','mousedown','mouseup'])o.addEventListener(event,e=>e.stopPropagation());
  d.body.appendChild(o);return o;
 }
 function refresh(){if(!controls)return false;const s=get();controls.enabled.checked=s.enabled;controls.frequency.value=s.frequency;controls.value.textContent=s.frequency;controls.playClock.checked=s.playClock;controls.clock.value=String(s.clockSeconds);controls.refereeCloseup.checked=s.refereeCloseup;return true;}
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
  const rule=RULES[id];if(!rule||rule.manual||!config?.enabled)return 0;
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
 function contexts(){
  const intelligence=root.RBUIntelligentPenalties?.get?.()||{};
  const globalFrequency=root.RBUGameplaySliders?.get?.()?.penalties;
  const crews=root.RBURefereeCrews,crewSettings=crews?.get?.();
  const crew=crewSettings?.enabled===false?1:(crews?.tendency?.(crewSettings?.current,'penaltyRate')??1);
  const out={};for(const [id,rule] of Object.entries(RULES)){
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
  return event.label+', '+(event.offensive?'offense':'defense')+'. '+yardText(event.yards)+'-yard penalty'+
    (event.halfDistance?', half the distance to the goal':'')+'. '+(event.firstDown?'First down.':'Same down.');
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
 function recorded(c,event){
  const item={...event,quarter:Number(c.gmlquarter),minutes:Number(c.gmlminutes),seconds:Number(c.gmlseconds)};
  const list=history.get(c)||[];list.push(item);if(list.length>200)list.shift();history.set(c,list);
  // Presentation failures must not prevent native formation setup.
  try{display(item);}catch(_){}
  try{root.RBUBroadcastEvents?.recordPresentation?.({kind:'penalty',side:item.side,quarter:item.quarter,score:c.gmlteam_score,detail:announce(item),data:{yards:item.yards}});}catch(_){}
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
 root.RBULivePenalties={enforce,chance,select,beforeSnap,install,announce,
   tick,clockStatus:c=>{let s=c&&clockState.get(c);return s?Math.ceil(s.remaining/1000):null;},
   history:c=>c&&(typeof c==='object'||typeof c==='function')?(history.get(c)||[]).map(e=>({...e})):[],status:()=>installed?'pre-snap-connected':'waiting-for-engine'};
 if(typeof root.setInterval==='function')clockTimer=root.setInterval(()=>tick(),100);
 root.addEventListener?.('pagehide',()=>{if(clockTimer!==null)root.clearInterval?.(clockTimer);clockDisplay(null);});
 if(!install()&&typeof root.setInterval==='function'){
  let attempts=0;const loop=root.setInterval(()=>{if(install()||++attempts>=80)root.clearInterval(loop);},250);
 }
})(window);

