/* Referee Presentation. Penalty announcements, hand signals, flags, referee sprites.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBURefereePresentation)return;
 const KEY='rb_expansion_referee_presentation_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_rp_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}

 const SIGNALS=['holding','false-start','offside','pass-interference','roughing-passer','face-mask','delay-of-game','unsportsmanlike','targeting','illegal-formation','illegal-motion','illegal-shift','too-many-players','defensive-holding','illegal-contact','horse-collar','unnecessary-roughness','intentional-grounding','illegal-block-in-back','illegal-hands-to-face','ineligible-receiver','illegal-forward-pass','illegal-use-of-hands','illegal-touching','kickoff-out-of-bounds','fair-catch-interference','illegal-block-st','holding-st','illegal-touching-st','kickoff-formation','roughing-kicker','running-into-kicker','sideline-interference','disqualification','tripping','chop-block','blindside-block','leaping'];
 const ANNOUNCEMENTS={
  'holding':'Holding, offense, number {player}. Ten-yard penalty. Replay {down} down.',
  'tripping':'Tripping, number {player}. Ten-yard penalty.',
  'chop-block':'Chop block, offense, number {player}. Fifteen-yard penalty.',
  'blindside-block':'Blindside block, offense, number {player}. Fifteen-yard penalty.',
  'leaping':'Leaping, defense, number {player}. Fifteen-yard penalty. Automatic first down.',
  'false-start':'False start, offense, number {player}. Five-yard penalty.',
  'offside':'Offside, defense, number {player}. Five-yard penalty.',
  'pass-interference':'Pass interference, defense, number {player}. Automatic first down.',
  'roughing-the-passer':'Roughing the passer, defense, number {player}. Fifteen-yard penalty. Automatic first down.',
  'face-mask':'Face mask, defense, number {player}. Fifteen-yard penalty. Automatic first down.',
  'delay-of-game':'Delay of game, offense. Five-yard penalty.',
  'unsportsmanlike-conduct':'Unsportsmanlike conduct, number {player}. Fifteen-yard penalty.',
  'targeting':'Targeting, defense, number {player}. Fifteen-yard penalty. Player ejected.',
  'defensive-holding':'Defensive holding, number {player}. Five-yard penalty. Automatic first down.',
  'illegal-contact':'Illegal contact, defense, number {player}. Five-yard penalty. Automatic first down.',
  'horse-collar':'Horse collar tackle, defense, number {player}. Fifteen-yard penalty. Automatic first down.',
  'unnecessary-roughness':'Unnecessary roughness, number {player}. Fifteen-yard penalty.',
  'intentional-grounding':'Intentional grounding, quarterback. Loss of down and ten yards.',
  'roughing-the-kicker':'Roughing the kicker, defense, number {player}. Fifteen-yard penalty. Automatic first down.',
  'running-into-kicker':'Running into the kicker, defense, number {player}. Five-yard penalty.'
 };

 function announce(penaltyType, playerNumber, down){
  const template=ANNOUNCEMENTS[penaltyType]||'Penalty, {penalty}. {yards} yards.';
  return template.replace('{player}',playerNumber||'').replace('{down}',down||'').replace('{penalty}',penaltyType).replace('{yards}','');
 }

 function validate(s){if(!s||typeof s!=='object'||Array.isArray(s))return null;const out={};if(s.enabled!=null)out.enabled=!!s.enabled;if(s.showFlags!=null)out.showFlags=!!s.showFlags;if(s.showAnnouncements!=null)out.showAnnouncements=!!s.showAnnouncements;if(s.showSignals!=null)out.showSignals=!!s.showSignals;return Object.keys(out).length?out:null;}
 function get(){return load()||{enabled:true,showFlags:true,showAnnouncements:true,showSignals:true};}
 function set(s){const v=validate(s);if(!v)return {ok:false,error:'invalid-settings'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}

 const CSS='rbrp-overlay{position:fixed;inset:0;z-index:99945;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbrp-overlay.rbrp-open{display:flex}rbrp-panel{background:#1a2e1a;border:3px solid #ffcc00;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbrp-title{color:#ffcc00;font-size:14px;margin-bottom:10px;text-align:center}rbrp-row{padding:6px 0;border-bottom:1px solid #333;font-size:9px}rbrp-btn{background:#ffcc00;color:#000;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbrp-css'))return;const st=root.document.createElement('style');st.id='rbrp-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbrp-overlay'))return root.document.getElementById('rbrp-overlay');const o=root.document.createElement('div');o.id='rbrp-overlay';o.innerHTML='<div class="rbrp-panel"><div class="rbrp-title">REFEREE PRESENTATION</div><div id="rbrp-body"></div><button class="rbrp-btn" id="rbrp-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbrp-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbrp-body');const s=get();body.innerHTML='<div class="rbrp-row">Enabled: '+(s.enabled?'YES':'NO')+'</div><div class="rbrp-row">Show Flags: '+(s.showFlags?'YES':'NO')+'</div><div class="rbrp-row">Show Announcements: '+(s.showAnnouncements?'YES':'NO')+'</div><div class="rbrp-row">Show Signals: '+(s.showSignals?'YES':'NO')+'</div><div class="rbrp-row">Signal Types: '+SIGNALS.length+'</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbrp-overlay').classList.add('rbrp-open');}
 function close(){const o=root.document.getElementById('rbrp-overlay');if(o)o.classList.remove('rbrp-open');}
 function toggle(){const o=root.document.getElementById('rbrp-overlay');if(o&&o.classList.contains('rbrp-open'))close();else show();}

 root.RBURefereePresentation={signals:()=>SIGNALS.slice(),announcements:()=>clone(ANNOUNCEMENTS),announce,validate,get,set,clear,show,close,toggle,refresh};
})(window);