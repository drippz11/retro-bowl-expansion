/* Penalty System. Centralized penalty and officiating engine.
   Data only; no engine mutation. */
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

 function validate(p){if(!p||typeof p!=='object'||Array.isArray(p))return null;const out={};if(p.enabled!=null)out.enabled=!!p.enabled;if(p.frequency!=null)out.frequency=Math.max(0,Math.min(100,Number(p.frequency)));if(p.league!=null&&LEAGUES.includes(p.league))out.league=p.league;if(p.preset!=null)out.preset=String(p.preset);if(p.sliders!=null&&typeof p.sliders==='object'&&!Array.isArray(p.sliders)){const sl={};for(const k of ALL_PENALTIES){if(p.sliders[k]!=null)sl[k]=Math.max(0,Math.min(100,Number(p.sliders[k])));}out.sliders=sl;}return Object.keys(out).length?out:null;}

 function get(){return Object.assign({enabled:true,frequency:50,league:'nfl',preset:'balanced',sliders:{}},validate(load())||{});}
 function set(p){const v=validate(p);if(!v)return {ok:false,error:'invalid-penalties'};const merged={...get(),...v};if(v.sliders)merged.sliders={...get().sliders,...v.sliders};if(!save(merged))return {ok:false,error:'storage-unavailable'};return {ok:true,penalties:clone(merged)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}

 function penaltyInfo(id){const info={id,category:ALL_PENALTIES.includes(id)?(PRE_SNAP.includes(id)?'pre-snap':OFFENSIVE.includes(id)?'offensive':DEFENSIVE.includes(id)?'defensive':SPECIAL_TEAMS.includes(id)?'special-teams':'other'):null};return info;}
 function listByCategory(cat){if(cat==='pre-snap')return PRE_SNAP.slice();if(cat==='offensive')return OFFENSIVE.slice();if(cat==='defensive')return DEFENSIVE.slice();if(cat==='special-teams')return SPECIAL_TEAMS.slice();if(cat==='other')return OTHER.slice();return ALL_PENALTIES.slice();}

 const CSS='.rbps-overlay{position:fixed;inset:0;z-index:99947;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}.rbps-overlay.rbps-open{display:flex}.rbps-panel{background:#1a1a2e;border:3px solid #ffcc00;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}.rbps-title{color:#ffcc00;font-size:14px;margin-bottom:10px;text-align:center}.rbps-row{padding:6px 0;border-bottom:1px solid #333;font-size:9px}.rbps-btn{background:#ffcc00;color:#000;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbps-css'))return;const st=root.document.createElement('style');st.id='rbps-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbps-overlay'))return root.document.getElementById('rbps-overlay');const o=root.document.createElement('div');o.id='rbps-overlay';o.innerHTML='<div class="rbps-panel"><div class="rbps-title">PENALTY SYSTEM</div><div id="rbps-body"></div><button class="rbps-btn" id="rbps-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbps-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbps-body');const s=get();body.innerHTML='<div class="rbps-row">Enabled: '+(s.enabled?'YES':'NO')+'</div><div class="rbps-row">Frequency: '+(s.frequency??50)+'</div><div class="rbps-row">League: '+(s.league||'nfl')+'</div><div class="rbps-row">Preset: '+(s.preset||'balanced')+'</div><div class="rbps-row">Penalties: '+ALL_PENALTIES.length+'</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbps-overlay').classList.add('rbps-open');}
 function close(){const o=root.document.getElementById('rbps-overlay');if(o)o.classList.remove('rbps-open');}
 function toggle(){const o=root.document.getElementById('rbps-overlay');if(o&&o.classList.contains('rbps-open'))close();else show();}

 root.RBUPenaltySystem={penalties:()=>ALL_PENALTIES.slice(),preSnap:()=>PRE_SNAP.slice(),offensive:()=>OFFENSIVE.slice(),defensive:()=>DEFENSIVE.slice(),specialTeams:()=>SPECIAL_TEAMS.slice(),other:()=>OTHER.slice(),leagues:()=>LEAGUES.slice(),enforcement:()=>ENFORCEMENT.slice(),penaltyInfo,listByCategory,validate,get,set,clear,show,close,toggle,refresh};
})(window);