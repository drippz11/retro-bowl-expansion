/* Coordinator traits: assistant coaches influence performance.
   Adapted from Vitrilx mod architecture (staff-traits). */
(function(root){
 'use strict';
 if(root.RBUCoordinatorTraits)return;
 const KEY='rb_expansion_coordinator_traits_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_ct_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return null;try{const v=JSON.parse(s.getItem(KEY)||'null');return v&&typeof v==='object'?v:null;}catch(_){return null;}}
 function save(v){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(v));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const TRAITS=['play-caller','recruiter','developer','motivator','strategist','disciplinarian','innovator','conservative'];
 const EFFECTS={
  'play-caller':{playCalling:+0.05,decision:+0.03},
  recruiter:{recruiting:+0.08,development:+0.02},
  developer:{development:+0.08,playerGrowth:+0.05},
  motivator:{morale:+0.06,performance:+0.03},
  strategist:{gamePlanning:+0.07,situational:+0.04},
  disciplinarian:{penalties:-0.03,discipline:+0.06},
  innovator:{creativity:+0.05,adaptability:+0.04},
  conservative:{riskAversion:+0.06,ballSecurity:+0.03}
 };
 function get(){return load()||{enabled:true,traits:TRAITS.slice()};}
 function set(v){if(!v||typeof v!=='object')return {ok:false,error:'invalid'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true,settings:clone(v)};}
 function clear(){const s=storage();if(s)s.removeItem(KEY);return {ok:true};}
 function effect(trait){return clone(EFFECTS[trait]||{});}
 function listTraits(){return TRAITS.slice();}
 root.RBUCoordinatorTraits={get,set,clear,effect,listTraits,traits:()=>TRAITS.slice()};
})(window);