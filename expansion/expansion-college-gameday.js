/* College GameDay. Weekly college football pregame experience inspired by
   NCAA Football and real College GameDay broadcasts. Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUCollegeGameDay)return;
 const KEY='rb_expansion_college_gameday_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_cg_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const SEGMENTS=['host-campus','game-of-week','crowd-signs','featured-player','predictions','rivalry','upset-alert','playoff-implications'];
 function validate(seg){if(!seg||typeof seg!=='object'||Array.isArray(seg))return null;const id=String(seg.id||'').trim();const type=String(seg.type||'').trim();const title=String(seg.title||'').trim();const body=String(seg.body||'').trim();if(!id||!title||!body)return null;if(!SEGMENTS.includes(type))return null;const out={id,type,title,body,createdAt:Number(seg.createdAt)||Date.now()};if(seg.saveId!=null)out.saveId=String(seg.saveId);return out;}
 function list(type){const all=load().map(clone);return type?all.filter(x=>x.type===type):all;}
 function add(seg){const v=validate(seg);if(!v)return {ok:false,error:'invalid-segment'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,segment:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='#rbgcd-overlay{position:fixed;inset:0;z-index:99997;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}#rbgcd-overlay.rbgcd-open{display:flex}.rbgcd-panel{background:#1a2e1a;border:3px solid #ffcc00;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}.rbgcd-title{color:#ffcc00;font-size:14px;margin-bottom:10px;text-align:center}.rbgcd-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}.rbgcd-btn{background:#ffcc00;color:#000;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbgcd-css'))return;const st=root.document.createElement('style');st.id='rbgcd-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbgcd-overlay'))return root.document.getElementById('rbgcd-overlay');const o=root.document.createElement('div');o.id='rbgcd-overlay';o.innerHTML='<div class="rbgcd-panel"><div class="rbgcd-title">COLLEGE GAMEDAY</div><div id="rbgcd-body"></div><button class="rbgcd-btn" id="rbgcd-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbgcd-close').addEventListener('click',close);return o;}
 let matchup=null;
 function setMatchup(data){
  if(!data||typeof data.home!=='string'||typeof data.away!=='string'||!data.home.trim()||!data.away.trim())return false;
  matchup={home:data.home,away:data.away,stadium:data.stadium||null,weather:data.weather||null,homeRank:data.homeRank||null,awayRank:data.awayRank||null,stakes:data.stakes||null};return true;
 }
 function refresh(){
  const o=buildUI(),body=o.querySelector('#rbgcd-body'),d=root.document;body.replaceChildren();
  const row=(title,value)=>{const e=d.createElement('div');e.className='rbgcd-row';const b=d.createElement('b');b.textContent=title;e.append(b,d.createElement('br'),d.createTextNode(String(value)));body.appendChild(e);return e;};
  const current=root.RBEStadiumPreview?.readState?.();
  const m=current?.home&&current?.away?current:matchup;
  if(m){
   row('FEATURED MATCHUP',(m.awayRank?'#'+m.awayRank+' ':'')+m.away+' @ '+(m.homeRank?'#'+m.homeRank+' ':'')+m.home);
   row('HOST STADIUM',m.stadium||'Not available');
   if(m.weather)row('WEATHER',m.weather);
   if(m.stakes)row('GAME STAKES',m.stakes);
   const pick=row('HEADGEAR PREDICTION','Choose a team for your prediction');
   for(const team of [m.away,m.home]){const b=d.createElement('button');b.className='rbgcd-btn';b.textContent=team;b.onclick=()=>{result.textContent='Your pick: '+team;};pick.appendChild(b);}
   const result=d.createElement('div');pick.appendChild(result);
  }else row('FEATURED MATCHUP','No matchup available');
  for(const seg of list())row(seg.title,seg.body);
 }
 function show(){buildUI();refresh();root.document.getElementById('rbgcd-overlay').classList.add('rbgcd-open');}
 function close(){const o=root.document.getElementById('rbgcd-overlay');if(o)o.classList.remove('rbgcd-open');}
 function toggle(){const o=root.document.getElementById('rbgcd-overlay');if(o&&o.classList.contains('rbgcd-open'))close();else show();}
 root.RBUCollegeGameDay={segments:()=>SEGMENTS.slice(),setMatchup,validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);