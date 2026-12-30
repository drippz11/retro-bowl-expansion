/* Team Builder. Custom team creation for all football levels.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUTeamBuilder)return;
 const KEY='rb_expansion_team_builder_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_tb_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const LEVELS=['middle-school','high-school','juco','d3','d2','fcs','fbs','nfl','cfl','ufl'];
 function validate(team){if(!team||typeof team!=='object'||Array.isArray(team))return null;const id=String(team.id||'').trim();const name=String(team.name||'').trim();if(!id||!name)return null;const out={id,name,createdAt:Number(team.createdAt)||Date.now()};if(team.level!=null&&LEVELS.includes(team.level))out.level=team.level;if(team.city!=null)out.city=String(team.city);if(team.state!=null)out.state=String(team.state);if(team.mascot!=null)out.mascot=String(team.mascot);if(team.abbr!=null)out.abbr=String(team.abbr);if(team.prestige!=null)out.prestige=Number(team.prestige);if(team.colors&&Array.isArray(team.colors))out.colors=team.colors.map(String);return out;}
 function list(level){const all=load().map(clone);return level?all.filter(x=>x.level===level):all;}
 function add(team){const v=validate(team);if(!v)return {ok:false,error:'invalid-team'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,team:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rbtn-overlay{position:fixed;inset:0;z-index:99988;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbtn-overlay.rbtn-open{display:flex}rbtn-panel{background:#1a1a2e;border:3px solid #00aaff;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rbtn-title{color:#00aaff;font-size:14px;margin-bottom:10px;text-align:center}rbtn-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rbtn-btn{background:#00aaff;color:#fff;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbtn-css'))return;const st=root.document.createElement('style');st.id='rbtn-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbtn-overlay'))return root.document.getElementById('rbtn-overlay');const o=root.document.createElement('div');o.id='rbtn-overlay';o.innerHTML='<div class="rbtn-panel"><div class="rbtn-title">TEAM BUILDER</div><div id="rbtn-body"></div><button class="rbtn-btn" id="rbtn-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbtn-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbtn-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rbtn-row"><b>'+s.name+'</b> ('+(s.level||'')+') '+(s.city||'')+'</div>').join(''):'<div class="rbtn-row">No teams yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbtn-overlay').classList.add('rbtn-open');}
 function close(){const o=root.document.getElementById('rbtn-overlay');if(o)o.classList.remove('rbtn-open');}
 function toggle(){const o=root.document.getElementById('rbtn-overlay');if(o&&o.classList.contains('rbtn-open'))close();else show();}
 root.RBUTeamBuilder={levels:()=>LEVELS.slice(),validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);