/* Touchdown presentation: celebrations, stat overlays and animations
   triggered on scoring plays. Observes RBDefense and RBC27 state. */
(function(root){
 'use strict';
 if(root.RBUTouchdownPresentation)return;
 const doc=root.document;
 const KEY='rbe-touchdown-presentation-v1';
 const defaults={enabled:true,celebrationDuration:3000,showStats:true,showConfetti:true};
 let state=defaults;
 try{const saved=JSON.parse(root.localStorage.getItem(KEY));if(saved&&typeof saved==='object')Object.assign(state,saved);}catch(_){}
 function save(){try{root.localStorage.setItem(KEY,JSON.stringify(state));}catch(_){}}
 function change(patch){Object.assign(state,patch);save();}
 function api(){return root.RBC27||null;}
 function controller(){const a=api();return a?.controller?.()||null;}
 function isActive(){const c=controller();if(!c)return false;try{return Number(c.gmlstate)===2;}catch(_){return false;}}
 function number(v,fallback){const n=Number(v);return Number.isFinite(n)?n:fallback;}
 function injectCSS(doc){
  if(doc.getElementById('rbe-td-css'))return;
  const st=doc.createElement('style');st.id='rbe-td-css';
  st.textContent='.rbe-td-overlay{position:fixed;inset:0;z-index:9999;pointer-events:none;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(circle at center,rgba(255,220,100,.35),transparent 60%);animation:rbe-td-fade 3s ease-out forwards}@keyframes rbe-td-fade{0%{opacity:0;transform:scale(.8)}15%{opacity:1;transform:scale(1)}70%{opacity:1}100%{opacity:0}}.rbe-td-title{font:900 48px RBUBoot,monospace;color:#fff;text-shadow:0 0 20px #ffdc8a,0 0 40px #ff8c00;letter-spacing:4px;text-transform:uppercase;animation:rbe-td-bounce .6s ease-out}@keyframes rbe-td-bounce{0%{transform:translateY(-40px) scale(.5);opacity:0}60%{transform:translateY(8px) scale(1.1)}100%{transform:translateY(0) scale(1);opacity:1}}.rbe-td-sub{font:700 18px RBUBoot,monospace;color:#ffdc8a;margin-top:8px;text-shadow:0 2px 8px #000}.rbe-td-stats{display:flex;gap:16px;margin-top:16px;font:12px RBUBoot,monospace;color:#fff}.rbe-td-stat{background:#0b1731cc;border:2px solid #ffdc8a;padding:8px 12px;text-align:center}.rbe-td-stat .val{font-size:20px;color:#ffdc8a;font-weight:900}.rbe-td-confetti{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:9998}.rbe-td-confetti span{position:absolute;width:8px;height:8px;animation:rbe-td-fall 3s linear forwards}@keyframes rbe-td-fall{0%{transform:translateY(-20px) rotate(0);opacity:1}100%{transform:translateY(100vh) rotate(720deg);opacity:0}}@media(max-width:600px){.rbe-td-title{font-size:32px}.rbe-td-stats{flex-direction:column;gap:8px}}';
  doc.head.appendChild(st);
 }
 let lastScore=[0,0],celebrating=false;
 function homeTeam(c){const human=number(c?.gmlhuman_team,-1);if(human===0||human===1)return human;return number(c?.gmlexhibition?c.gmlpossession:c.gmlhuman_team,1);}
 function showCelebration(c,side){
  if(!doc?.body||celebrating)return;
  celebrating=true;
  injectCSS(doc);
  const home=homeTeam(c);
  const isHome=side===home;
  const overlay=doc.createElement('div');overlay.className='rbe-td-overlay';
  const title=doc.createElement('div');title.className='rbe-td-title';title.textContent=isHome?'TOUCHDOWN!':'OPPONENT TOUCHDOWN';overlay.appendChild(title);
  const sub=doc.createElement('div');sub.className='rbe-td-sub';sub.textContent=isHome?'History in the making':'Defense must respond';overlay.appendChild(sub);
  if(state.showStats){
   const stats=doc.createElement('div');stats.className='rbe-td-stats';
   const score=Array.isArray(c.gmlteam_score)?c.gmlteam_score:[0,0];
   const s1=doc.createElement('div');s1.className='rbe-td-stat';s1.innerHTML='<div class="val">'+score[0]+'</div><div>HOME</div>';stats.appendChild(s1);
   const s2=doc.createElement('div');s2.className='rbe-td-stat';s2.innerHTML='<div class="val">'+score[1]+'</div><div>AWAY</div>';stats.appendChild(s2);
   const down=number(c.gmldown,0),dist=number(c.gmldistance,0);
   const s3=doc.createElement('div');s3.className='rbe-td-stat';s3.innerHTML='<div class="val">'+down+'&'+dist+'</div><div>SITUATION</div>';stats.appendChild(s3);
   overlay.appendChild(stats);
  }
  doc.body.appendChild(overlay);
  if(state.showConfetti){
   const conf=doc.createElement('div');conf.className='rbe-td-confetti';
   const colors=['#ffdc8a','#ff8c00','#fff','#4a90d9','#50c878'];
   for(let i=0;i<40;i++){
    const span=doc.createElement('span');
    span.style.left=Math.random()*100+'%';
    span.style.background=colors[Math.floor(Math.random()*colors.length)];
    span.style.animationDelay=Math.random()*0.5+'s';
    span.style.animationDuration=(2+Math.random())+'s';
    conf.appendChild(span);
   }
   doc.body.appendChild(conf);
   setTimeout(()=>conf.remove(),3500);
  }
  setTimeout(()=>{overlay.remove();celebrating=false;},state.celebrationDuration);
 }
 function tick(){
  const c=controller();if(!c||!isActive())return;
  const score=Array.isArray(c.gmlteam_score)?c.gmlteam_score:[0,0];
  if(score[0]>lastScore[0]&&score[0]-lastScore[0]>=6){showCelebration(c,0);}
  if(score[1]>lastScore[1]&&score[1]-lastScore[1]>=6){showCelebration(c,1);}
  lastScore=[score[0],score[1]];
 }
 if(root.setInterval){tick();root.setInterval(tick,500);}
 root.RBUTouchdownPresentation={showCelebration,state,change,isActive};
})(window);