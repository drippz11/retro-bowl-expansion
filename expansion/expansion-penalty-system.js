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

 function validate(p){if(!p||typeof p!=='object'||Array.isArray(p))return null;const out={};if(p.enabled!=null)out.enabled=!!p.enabled;if(p.frequency!=null&&Number.isFinite(Number(p.frequency)))out.frequency=Math.max(0,Math.min(100,Number(p.frequency)));if(p.league!=null&&LEAGUES.includes(p.league))out.league=p.league;if(p.preset!=null)out.preset=String(p.preset);if(p.sliders!=null&&typeof p.sliders==='object'&&!Array.isArray(p.sliders)){const sl={};for(const k of ALL_PENALTIES){if(p.sliders[k]!=null&&Number.isFinite(Number(p.sliders[k])))sl[k]=Math.max(0,Math.min(100,Number(p.sliders[k])));}out.sliders=sl;}return Object.keys(out).length?out:null;}

 function get(){return Object.assign({enabled:true,frequency:50,league:'nfl',preset:'balanced',sliders:{}},validate(load())||{});}
 function set(p){const v=validate(p);if(!v)return {ok:false,error:'invalid-penalties'};const merged={...get(),...v};if(v.sliders)merged.sliders={...get().sliders,...v.sliders};if(!save(merged))return {ok:false,error:'storage-unavailable'};return {ok:true,penalties:clone(merged)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}

 function penaltyInfo(id){const info={id,category:ALL_PENALTIES.includes(id)?(PRE_SNAP.includes(id)?'pre-snap':OFFENSIVE.includes(id)?'offensive':DEFENSIVE.includes(id)?'defensive':SPECIAL_TEAMS.includes(id)?'special-teams':'other'):null};return info;}
 function listByCategory(cat){if(cat==='pre-snap')return PRE_SNAP.slice();if(cat==='offensive')return OFFENSIVE.slice();if(cat==='defensive')return DEFENSIVE.slice();if(cat==='special-teams')return SPECIAL_TEAMS.slice();if(cat==='other')return OTHER.slice();return ALL_PENALTIES.slice();}

 const CSS='.rbps-overlay{position:fixed;inset:0;z-index:99947;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}.rbps-overlay.rbps-open{display:flex}.rbps-panel{background:#1a1a2e;border:3px solid #ffcc00;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}.rbps-title{color:#ffcc00;font-size:14px;margin-bottom:10px;text-align:center}.rbps-row{padding:6px 0;border-bottom:1px solid #333;font-size:9px}.rbps-btn{background:#ffcc00;color:#000;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbps-css'))return;const st=root.document.createElement('style');st.id='rbps-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbps-overlay'))return root.document.getElementById('rbps-overlay');const o=root.document.createElement('div');o.id='rbps-overlay';o.className='rbps-overlay';o.innerHTML='<div class="rbps-panel"><div class="rbps-title">PENALTY SYSTEM</div><div id="rbps-body"></div><button class="rbps-btn" id="rbps-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbps-close').addEventListener('click',close);return o;}
 function refresh(){
 const o=buildUI(),body=o.querySelector('#rbps-body'),s=get();
 body.innerHTML='<div class="rbps-row"><label><input id="rbps-enabled" type="checkbox"> Penalties enabled</label></div><div class="rbps-row"><label>Frequency <input id="rbps-frequency" type="range" min="0" max="100" step="5"> <span id="rbps-value"></span></label></div><p class="rbps-row">Live phase 1: false starts and encroachment. Other fouls remain in development.</p><p id="rbps-message" role="status"></p>';
 const enabled=body.querySelector('#rbps-enabled'),frequency=body.querySelector('#rbps-frequency'),value=body.querySelector('#rbps-value'),message=body.querySelector('#rbps-message');
 enabled.checked=s.enabled;frequency.value=s.frequency;value.textContent=s.frequency;
 enabled.onchange=()=>{const result=set({enabled:enabled.checked});message.textContent=result.ok?'Saved':'Could not save';if(!result.ok)enabled.checked=get().enabled;};
 frequency.oninput=()=>value.textContent=frequency.value;
 frequency.onchange=()=>{const result=set({frequency:Number(frequency.value)});message.textContent=result.ok?'Saved':'Could not save';if(!result.ok){frequency.value=get().frequency;value.textContent=frequency.value;}};
 }
 function show(){buildUI();refresh();root.document.getElementById('rbps-overlay').classList.add('rbps-open');}
 function close(){const o=root.document.getElementById('rbps-overlay');if(o)o.classList.remove('rbps-open');}
 function toggle(){const o=root.document.getElementById('rbps-overlay');if(o&&o.classList.contains('rbps-open'))close();else show();}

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
  'encroachment':{label:'Encroachment',side:'defense',yards:5,risk:'offside'}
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
  const rule=RULES[id];if(!rule||!config?.enabled)return 0;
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
   out[id]={intelligence,globalFrequency,crew,risk:root.RBUIntelligentPenalties?.calculateRisk?.(rule.risk,{})};
  }
  return out;
 }
 function yardText(n){return Number.isInteger(n)?String(n):String(Math.round(n*10)/10);}
 function announce(event){
  return event.label+', '+(event.offensive?'offense':'defense')+'. '+yardText(event.yards)+'-yard penalty'+
    (event.halfDistance?', half the distance to the goal':'')+'. '+(event.firstDown?'First down.':'Same down.');
 }
 let notice=null,timer=null;
 function display(event){
  const d=root.document,p=root.RBURefereePresentation?.get?.()||{};
  if(!d?.body||p.enabled===false||p.showFlags===false&&p.showAnnouncements===false)return;
  if(!d.getElementById('rbe-live-penalty-css')){
   const style=d.createElement('style');style.id='rbe-live-penalty-css';
   style.textContent='#rbe-live-penalty{position:fixed;inset:0;z-index:2147482900;pointer-events:none;font-family:RBUBoot,monospace}'+
    '#rbe-live-penalty .flag{position:absolute;left:48%;top:42%;width:18px;height:12px;background:#ffdc30;box-shadow:3px 3px #976717,-2px -2px #fff29b;transform:rotate(-18deg);animation:rbeFlagToss .48s steps(9,end) both}'+
    '#rbe-live-penalty .call{position:absolute;left:50%;top:19%;transform:translateX(-50%);max-width:90vw;background:#141923;border:2px solid #ffda34;color:#fff;padding:8px 12px;text-align:center;font-size:clamp(10px,1.9vw,15px);box-shadow:3px 3px #000}'+
    '#rbe-live-penalty strong{display:block;color:#ffda34;margin-bottom:4px}'+
    '@keyframes rbeFlagToss{0%{transform:translate(90px,-60px) rotate(80deg)}55%{transform:translate(45px,-95px) rotate(180deg)}100%{transform:translate(0,0) rotate(345deg)}}'+
    '@media(prefers-reduced-motion:reduce){#rbe-live-penalty .flag{animation:none}}';
   d.head.appendChild(style);
  }
  notice?.remove();root.clearTimeout?.(timer);
  notice=d.createElement('div');notice.id='rbe-live-penalty';notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');
  if(p.showFlags!==false){const f=d.createElement('span');f.className='flag';f.setAttribute('aria-hidden','true');notice.appendChild(f);}
  if(p.showAnnouncements!==false){const call=d.createElement('div'),label=d.createElement('strong');call.className='call';label.textContent='FLAG ON THE PLAY';call.appendChild(label);call.appendChild(d.createTextNode(announce(event)));notice.appendChild(call);}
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
   if(!supported(ctx))return handled;
   const c=ctx.cont,config=root.RBUPenaltySystem?.get?.();
   if(!config?.enabled||config.league==='cfl')return handled;
   const before=key(c);if(lastFormation.get(c)===before)return handled;
   const s=situation(c),event=select(s,config,contexts(),random);
   lastFormation.set(c,before);if(!event)return handled;
   c.gmlscrimmage=event.spot;c.gmldown=event.down;c.gmlyards=event.distance;
   lastFormation.set(c,key(c));recorded(c,event);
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
   history:c=>c&&(typeof c==='object'||typeof c==='function')?(history.get(c)||[]).map(e=>({...e})):[],status:()=>installed?'pre-snap-connected':'waiting-for-engine'};
 if(!install()&&typeof root.setInterval==='function'){
  let attempts=0;const loop=root.setInterval(()=>{if(install()||++attempts>=80)root.clearInterval(loop);},250);
 }
})(window);
