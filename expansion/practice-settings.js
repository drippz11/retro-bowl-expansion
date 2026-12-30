/* Practice settings foundation. Stores practice preferences. */
(function(root){
 'use strict';
 if(root.RBUPracticeSettings)return;
 const KEY='rb_expansion_practice_settings_v1';
 const DEFAULTS={down:1,distance:10,ballPosition:50,hash:'middle',quarter:1,minutes:0,seconds:0,scoreAway:0,scoreHome:0,timeouts:3,possession:0,defense:'active',autoReset:true,unlimitedStamina:true,injuriesEnabled:false,penaltiesEnabled:false};
 const VALID_HASHES=['left','middle','right'];
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_practice_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return {};try{const v=JSON.parse(s.getItem(KEY)||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}catch(_){return {};}}
 function save(data){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(data));return true;}catch(_){return false;}}
 function integer(value,min,max,missing){
  if(value===undefined||value===null||value==='')return missing;
  const number=Number(value);
  if(!Number.isFinite(number)||!Number.isInteger(number))return null;
  if(number<min||number>max)return null;
  return number;
 }
 function validateSettings(s){
  if(s===undefined||s===null)s={};
  if(typeof s!=='object'||Array.isArray(s))return null;
  const down=integer(s.down,1,4,DEFAULTS.down);
  if(down===null)return null;
  const distance=integer(s.distance,1,99,DEFAULTS.distance);
  if(distance===null)return null;
  const ballPosition=integer(s.ballPosition,0,100,DEFAULTS.ballPosition);
  if(ballPosition===null)return null;
  const quarter=integer(s.quarter,1,10,DEFAULTS.quarter);
  if(quarter===null)return null;
  const minutes=integer(s.minutes,0,59,DEFAULTS.minutes);
  if(minutes===null)return null;
  const seconds=integer(s.seconds,0,59,DEFAULTS.seconds);
  if(seconds===null)return null;
  const scoreAway=integer(s.scoreAway,0,999,DEFAULTS.scoreAway);
  if(scoreAway===null)return null;
  const scoreHome=integer(s.scoreHome,0,999,DEFAULTS.scoreHome);
  if(scoreHome===null)return null;
  const timeouts=integer(s.timeouts,0,3,DEFAULTS.timeouts);
  if(timeouts===null)return null;
  const possession=integer(s.possession,0,1,DEFAULTS.possession);
  if(possession===null)return null;
  const hash=s.hash===undefined||s.hash===null||s.hash===''?DEFAULTS.hash:String(s.hash);
  if(!VALID_HASHES.includes(hash))return null;
  const defense=s.defense===undefined||s.defense===null||s.defense===''?DEFAULTS.defense:String(s.defense);
  if(!['none','active','stationary'].includes(defense))return null;
  return {down,distance,ballPosition,hash,quarter,minutes,seconds,scoreAway,scoreHome,timeouts,possession,defense,autoReset:s.autoReset===undefined?DEFAULTS.autoReset:!!s.autoReset,unlimitedStamina:s.unlimitedStamina===undefined?DEFAULTS.unlimitedStamina:!!s.unlimitedStamina,injuriesEnabled:s.injuriesEnabled===undefined?DEFAULTS.injuriesEnabled:!!s.injuriesEnabled,penaltiesEnabled:s.penaltiesEnabled===undefined?DEFAULTS.penaltiesEnabled:!!s.penaltiesEnabled};
 }
 function get(){return validateSettings(load())||Object.assign({},DEFAULTS);}
 function set(settings){const v=validateSettings(settings);if(!v)return {ok:false,error:'invalid-settings'};if(!save(v))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){return save({})?{ok:true}:{ok:false,error:'storage-unavailable'};}
 root.RBUPracticeSettings={get,set,clear,validateSettings,DEFAULTS};
})(window);