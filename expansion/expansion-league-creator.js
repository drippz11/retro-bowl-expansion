/* Custom League Creator. Build football leagues from scratch.
   Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBULeagueCreator)return;
 const KEY='rb_expansion_league_creator_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_lc_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 function validate(l){if(!l||typeof l!=='object'||Array.isArray(l))return null;const id=String(l.id||'').trim();const name=String(l.name||'').trim();if(!id||!name)return null;const out={id,name,createdAt:Number(l.createdAt)||Date.now()};if(Array.isArray(l.clubs)){
   if(l.clubs.length<2||l.clubs.length>16||!l.clubs.every(t=>typeof t?.name==='string'&&t.logos))return null;
   out.level=String(l.level);out.clubs=clone(l.clubs);out.games=clone(l.games||[]);
  }
  if(l.teams!=null)out.teams=Number(l.teams);if(l.conferences!=null)out.conferences=Number(l.conferences);if(l.salaryCap!=null)out.salaryCap=Number(l.salaryCap);return out;}
 function list(){return load().map(clone);}
 function add(l){const v=validate(l);if(!v)return {ok:false,error:'invalid-league'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,league:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}
 const CSS='rblc-overlay{position:fixed;inset:0;z-index:99982;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rblc-overlay.rblc-open{display:flex}rblc-panel{background:#1a1a2e;border:3px solid #ff00ff;padding:16px;max-width:90vw;max-height:80vh;overflow:auto;border-radius:4px}rblc-title{color:#ff00ff;font-size:14px;margin-bottom:10px;text-align:center}rblc-row{padding:6px 0;border-bottom:1px solid #333;font-size:10px}rblc-btn{background:#ff00ff;color:#fff;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rblc-css'))return;const st=root.document.createElement('style');st.id='rblc-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rblc-overlay'))return root.document.getElementById('rblc-overlay');const o=root.document.createElement('div');o.id='rblc-overlay';o.innerHTML='<div class="rblc-panel"><div class="rblc-title">LEAGUE CREATOR</div><div id="rblc-body"></div><button class="rblc-btn" id="rblc-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rblc-close').addEventListener('click',close);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rblc-body');const items=list();body.innerHTML=items.length?items.map(s=>'<div class="rblc-row"><b>'+s.name+'</b> teams:'+(s.teams||'')+' conf:'+(s.conferences||'')+'</div>').join(''):'<div class="rblc-row">No leagues yet.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rblc-overlay').classList.add('rblc-open');}
 function close(){const o=root.document.getElementById('rblc-overlay');if(o)o.classList.remove('rblc-open');}
 function toggle(){const o=root.document.getElementById('rblc-overlay');if(o&&o.classList.contains('rblc-open'))close();else show();}
 function updateLeague(input){
  const l=validate(input),all=load(),i=all.findIndex(x=>x.id===l?.id);
  if(i<0||!l?.clubs)return false;
  all[i]=l;return save(all);
 }
 function logoFor(name,year,level,leagues=load()){
  const key=String(name||'').trim().toLowerCase();
  if(!key||!Number.isInteger(year))return null;
  let start=0,src=null;
  for(const league of leagues){
   if(level&&league.level!==level)continue;
   if(!Array.isArray(league.clubs))continue;
   for(const t of league.clubs){
    if(t?.name?.trim?.().toLowerCase()!==key)continue;
    for(const [y,url] of Object.entries(t.logos||{})){
     if(+y>start&&+y<=year&&typeof url==='string'&&url.startsWith('data:image/png;base64,')){
      start=+y;src=url;
     }
    }
   }
  }
  return src;
 }
 root.RBULeagueCreator={logoFor,updateLeague,validate,add,remove,list,clear,show,close,toggle,refresh};
})(window);
