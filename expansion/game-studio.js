/* Football Game Studio. Draws original pixel-style share graphics on canvas:
   matchup posters, final score cards, player cards, championship graphics and
   commitment graphics. It reads native match data when available and never
   changes saves or engine state. */
(function(root){
 'use strict';
 if(root.RBUGameStudio)return;
 const TAG='rbe-game-studio';
 const TEMPLATES=Object.freeze({
  matchup:{label:'MATCHUP POSTER',title:'MATCHUP OF THE WEEK',fields:[['title','Poster title'],['away','Away team','Away'],['home','Home team','Home'],['awayRecord','Away record',''],['homeRecord','Home record',''],['venue','Stadium or city',''],['note','Bottom note','']]},
  score:{label:'FINAL SCORE',title:'FINAL SCORE',fields:[['title','Header','FINAL'],['away','Away team','Away'],['home','Home team','Home'],['awayScore','Away score','0'],['homeScore','Home score','0'],['overtime','Overtime or label',''],['note','Bottom note','']]},
  player:{label:'PLAYER CARD',title:'PLAYER CARD',fields:[['title','Header','PLAYER CARD'],['name','Player name'],['position','Position','QB'],['team','Team',''],['jersey','Jersey number',''],['overall','Overall rating','90'],['archetype','Archetype','Playmaker'],['abilities','Abilities line',''],['note','Bottom note','']]},
  championship:{label:'CHAMPIONSHIP',title:'CHAMPIONS',fields:[['title','Header','CHAMPIONS'],['champion','Champion',''],['runnerUp','Runner-up',''],['score','Score',''],['event','Event or league',''],['note','Bottom note','']]},
  commitment:{label:'COMMITMENT',title:'COLLEGE COMMITMENT',fields:[['title','Header','COLLEGE COMMITMENT'],['player','Player name',''],['position','Position',''],['highSchool','High school or hometown',''],['college','College or team',''],['stars','Star rating (1-5)','4'],['note','Bottom note','']]}
 });
 const COLORS={bg0:'#0d1b34',bg1:'#251745',panel:'#122746',panel2:'#1b3157',edge:'#f1cb78',edge2:'#a9b6ca',white:'#f8fbff',muted:'#b8d8ff',away:'#7dd3fc',home:'#f0cc82',win:'#f4d28d',ink:'#0b1222'};
 function safe(v,max){if(v==null)return '';return String(v).replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,max);}
 function int(v,lo,hi,fallback){const n=Number(v);return Number.isFinite(n)?Math.max(lo,Math.min(hi,Math.round(n))):fallback;}
 function hex(v,fallback){return /^#[0-9a-f]{6}$/i.test(String(v||''))?String(v).toLowerCase():fallback;}
 function model(type,data){
  const key=TEMPLATES[type]?type:'matchup';const d=data&&typeof data==='object'?data:{};
  if(key==='matchup')return {type:key,title:safe(d.title,40)||TEMPLATES[key].title,away:safe(d.away,32)||'Away',home:safe(d.home,32)||'Home',awayRecord:safe(d.awayRecord,18),homeRecord:safe(d.homeRecord,18),venue:safe(d.venue,44),note:safe(d.note,90),accent:hex(d.accent,COLORS.edge)};
  if(key==='score'){const a=int(d.awayScore,0,999,0),h=int(d.homeScore,0,999,0);return {type:key,title:safe(d.title,30)||'FINAL',away:safe(d.away,32)||'Away',home:safe(d.home,32)||'Home',awayScore:a,homeScore:h,overtime:safe(d.overtime,18),note:safe(d.note,90),winner:a>h?'away':h>a?'home':'tie',accent:hex(d.accent,COLORS.edge)};}
  if(key==='player')return {type:key,title:safe(d.title,30)||'PLAYER CARD',name:safe(d.name,36)||'Player Name',position:safe(d.position,8).toUpperCase()||'QB',team:safe(d.team,34),jersey:safe(d.jersey,4),overall:int(d.overall,0,99,90),archetype:safe(d.archetype,30),abilities:safe(d.abilities,120),note:safe(d.note,90),accent:hex(d.accent,COLORS.edge)};
  if(key==='championship')return {type:key,title:safe(d.title,30)||'CHAMPIONS',champion:safe(d.champion,36)||'Champion',runnerUp:safe(d.runnerUp,36),score:safe(d.score,24),event:safe(d.event,44),note:safe(d.note,90),accent:hex(d.accent,COLORS.edge)};
  return {type:key,title:safe(d.title,30)||'COLLEGE COMMITMENT',player:safe(d.player,36)||'Player Name',position:safe(d.position,8).toUpperCase(),highSchool:safe(d.highSchool,40),college:safe(d.college,36)||'College',stars:int(d.stars,1,5,4),note:safe(d.note,90),accent:hex(d.accent,COLORS.edge)};
 }
 function summary(type,data){
  const m=model(type,data);
  if(m.type==='matchup')return m.away+' vs '+m.home+(m.venue?' · '+m.venue:'');
  if(m.type==='score')return m.away+' '+m.awayScore+' - '+m.home+' '+m.homeScore+' '+m.title.toUpperCase()+(m.overtime?' ('+m.overtime+')':'');
  if(m.type==='player')return m.name+' · '+m.position+' · OVR '+m.overall+(m.team?' · '+m.team:'');
  if(m.type==='championship')return m.champion+' · '+m.title+(m.score?' · '+m.score:'');
  return m.player+(m.position?' · '+m.position:'')+' → '+m.college;
 }
 function filename(type,data){const m=model(type,data);const base=(m.type==='score'?m.away+'-'+m.home:m.type==='player'?m.name:m.type==='matchup'?m.away+'-'+m.home:m.type==='championship'?m.champion:m.player).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40)||'graphic';return 'rbe-'+m.type+'-'+base+'.png';}
 function fit(ctx,text,maxWidth,size,min){let s=size;if(typeof ctx.measureText!=='function')return s;while(s>min){ctx.font='bold '+s+'px monospace';try{if(ctx.measureText(text).width<=maxWidth)break;}catch(_){break;}s-=4;}return s;}
 function clipText(ctx,text,maxWidth){let out=String(text);if(typeof ctx.measureText!=='function')return out;try{while(out.length>1&&ctx.measureText(out).width>maxWidth)out=out.slice(0,-1);if(out.length<String(text).length)out=out.slice(0,-1)+'…';}catch(_){}return out;}
 function drawStars(ctx,cx,cy,count,size){for(let i=0;i<count;i++){const x=cx+(i-(count-1)/2)*size*1.25;ctx.fillStyle=COLORS.win;ctx.fillRect(x-size*.35,cy-size*.35,size*.7,size*.7);ctx.fillStyle=COLORS.ink;ctx.fillRect(x-size*.14,cy-size*.14,size*.28,size*.28);}}
 function drawBall(ctx,x,y,s){ctx.fillStyle='#b45309';ctx.fillRect(x,y,s*1.55,s);ctx.fillStyle='#fff7ed';ctx.fillRect(x+s*.18,y+s*.42,s*.24,s*.16);ctx.fillRect(x+s*.62,y+s*.42,s*.24,s*.16);ctx.fillStyle='#fff7ed';ctx.fillRect(x+s*.38,y+s*.2,s*.12,s*.12);ctx.fillRect(x+s*.66,y+s*.2,s*.12,s*.12);ctx.fillRect(x+s*.62,y+s*.7,s*.12,s*.12);}
 function drawTrophy(ctx,cx,cy,s){ctx.fillStyle=COLORS.win;ctx.fillRect(cx-s*.45,cy-s*.8,s*.9,s*.75);ctx.fillStyle=COLORS.ink;ctx.fillRect(cx-s*.28,cy-s*.62,s*.56,s*.38);ctx.fillStyle=COLORS.win;ctx.fillRect(cx-s*.1,cy-s*.08,s*.2,s*.4);ctx.fillRect(cx-s*.42,cy+s*.3,s*.84,s*.16);}
 function background(ctx,w,h,m){
  if(typeof ctx.createLinearGradient==='function'){try{const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,COLORS.bg0);g.addColorStop(.55,'#171c3d');g.addColorStop(1,COLORS.bg1);ctx.fillStyle=g;ctx.fillRect(0,0,w,h);}catch(_){ctx.fillStyle=COLORS.bg0;ctx.fillRect(0,0,w,h);}}
  else{ctx.fillStyle=COLORS.bg0;ctx.fillRect(0,0,w,h);}
  // Deterministic star field, no random state so posters export the same each time.
  for(let i=0;i<46;i++){const x=(i*197+41)%w,y=(i*113+29)%Math.floor(h*.62);ctx.fillStyle=i%5===0?m.accent:i%3===0?'#ffffff':'#8ea4d8';const s=i%7===0?4:i%3===0?3:2;ctx.fillRect(Math.round(x/4)*4,Math.round(y/4)*4,s,s);}
  ctx.fillStyle='rgba(6,11,22,.35)';ctx.fillRect(0,h*.62,w,h*.38);
 }
 function box(ctx,x,y,w,h,fill,edge){ctx.fillStyle='#060b16';ctx.fillRect(x+7,y+7,w,h);ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);ctx.strokeStyle=edge;ctx.lineWidth=4;ctx.strokeRect(x+2,y+2,w-4,h-4);}
 function drawPoster(ctx,type,data,width,height){
  const w=Math.max(320,Number(width)||1200),h=Math.max(180,Number(height)||675),sx=w/1200,sy=h/675,m=model(type,data);
  if(!ctx||typeof ctx.fillRect!=='function'||typeof ctx.fillText!=='function')throw Error('2D canvas context unavailable');
  ctx.save?.();ctx.textBaseline='middle';background(ctx,w,h,m);
  const px=v=>Math.round(v*sx),py=v=>Math.round(v*sy);
  // Top league strip.
  ctx.fillStyle=COLORS.edge;ctx.fillRect(0,0,w,py(34));ctx.fillStyle=COLORS.ink;ctx.font='bold '+py(15)+'px monospace';ctx.textAlign='left';ctx.fillText('RETRO BOWL EXPANSION  /  GAME STUDIO',px(42),py(18));
  ctx.textAlign='right';ctx.fillText(String(m.type).toUpperCase(),w-px(42),py(18));
  if(m.type==='matchup'){
   ctx.textAlign='center';ctx.fillStyle=m.accent;ctx.font='bold '+py(24)+'px monospace';ctx.fillText(m.title,px(600),py(86));
   ctx.fillStyle=COLORS.white;ctx.font='bold '+py(22)+'px monospace';ctx.fillText('VS',px(600),py(255));
   const aSize=fit(ctx,m.away,px(500),py(68),py(26));ctx.font='bold '+aSize+'px monospace';ctx.fillStyle=COLORS.away;ctx.textAlign='left';ctx.fillText(m.away,px(56),py(228));
   const hSize=fit(ctx,m.home,px(500),py(68),py(26));ctx.font='bold '+hSize+'px monospace';ctx.fillStyle=COLORS.home;ctx.textAlign='right';ctx.fillText(m.home,px(1144),py(228));
   if(m.awayRecord)  {ctx.font='bold '+py(22)+'px monospace';ctx.fillStyle=COLORS.muted;ctx.textAlign='left';ctx.fillText(m.awayRecord,px(60),py(300));}
   if(m.homeRecord){ctx.font='bold '+py(22)+'px monospace';ctx.fillStyle=COLORS.muted;ctx.textAlign='right';ctx.fillText(m.homeRecord,px(1140),py(300));}
   box(ctx,px(60),py(372),px(1080),py(180),COLORS.panel,COLORS.edge2);drawBall(ctx,px(96),py(430),py(56));
   ctx.textAlign='center';ctx.fillStyle=COLORS.white;ctx.font='bold '+fit(ctx,m.venue||'GAME DAY',px(820),py(38),py(20))+'px monospace';ctx.fillText(m.venue||'GAME DAY',px(600),py(448));
   ctx.fillStyle=m.accent;ctx.font='bold '+py(20)+'px monospace';ctx.fillText('KICKOFF IS COMING',px(600),py(503));
  }else if(m.type==='score'){
   ctx.textAlign='center';ctx.fillStyle=m.accent;ctx.font='bold '+py(30)+'px monospace';ctx.fillText(m.title+(m.overtime?' · '+m.overtime:''),px(600),py(92));
   box(ctx,px(40),py(142),px(1120),py(370),COLORS.panel,COLORS.edge2);
   ctx.fillStyle=COLORS.away;ctx.font='bold '+fit(ctx,m.away,px(330),py(38),py(20))+'px monospace';ctx.textAlign='left';ctx.fillText(m.away,px(76),py(188));
   ctx.fillStyle=COLORS.home;ctx.font='bold '+fit(ctx,m.home,px(330),py(38),py(20))+'px monospace';ctx.textAlign='right';ctx.fillText(m.home,px(1124),py(188));
   ctx.fillStyle=m.winner==='away'?COLORS.win:m.winner==='home'?COLORS.muted:COLORS.white;ctx.font='bold '+py(190)+'px monospace';ctx.textAlign='left';ctx.fillText(String(m.awayScore),px(76),py(348));
   ctx.fillStyle=m.winner==='home'?COLORS.win:m.winner==='away'?COLORS.muted:COLORS.white;ctx.font='bold '+py(190)+'px monospace';ctx.textAlign='right';ctx.fillText(String(m.homeScore),px(1124),py(348));
   ctx.fillStyle=m.accent;ctx.font='bold '+py(34)+'px monospace';ctx.textAlign='center';ctx.fillText(m.winner==='tie'?'TIE GAME':'WINNER: '+(m.winner==='away'?m.away:m.home),px(600),py(460));
  }else if(m.type==='player'){
   ctx.fillStyle=m.accent;ctx.font='bold '+py(24)+'px monospace';ctx.textAlign='left';ctx.fillText(m.title,px(56),py(88));
   box(ctx,px(48),py(116),px(360),py(422),COLORS.panel,COLORS.edge);
   drawBall(ctx,px(168),py(160),py(56));ctx.textAlign='center';ctx.fillStyle=COLORS.white;ctx.font='bold '+py(34)+'px monospace';ctx.fillText(m.position,px(228),py(334));ctx.fillStyle=COLORS.muted;ctx.font='bold '+py(24)+'px monospace';ctx.fillText(m.jersey?'#'+m.jersey:'',px(228),py(384));ctx.fillStyle=m.accent;ctx.font='bold '+py(100)+'px monospace';ctx.fillText(String(m.overall),px(228),py(474));
   ctx.textAlign='left';ctx.fillStyle=COLORS.win;ctx.font='bold '+fit(ctx,m.name,px(660),py(54),py(24))+'px monospace';ctx.fillText(m.name,px(454),py(178));
   ctx.fillStyle=COLORS.white;const meta=[m.team,m.position,m.archetype].filter(Boolean).join('  ·  '),metaSize=fit(ctx,meta,px(670),py(24),py(14));ctx.font='bold '+metaSize+'px monospace';ctx.fillText(clipText(ctx,meta,px(670)),px(456),py(238));
   box(ctx,px(448),py(278),px(700),py(174),COLORS.panel2,COLORS.edge2);ctx.fillStyle=m.accent;ctx.font='bold '+py(20)+'px monospace';ctx.fillText('ABILITIES',px(474),py(310));const abilityLine=m.abilities||'No abilities listed',abilitySize=fit(ctx,abilityLine,px(648),py(24),py(14));ctx.fillStyle=COLORS.white;ctx.font='bold '+abilitySize+'px monospace';ctx.fillText(clipText(ctx,abilityLine,px(648)),px(474),py(366));
  }else if(m.type==='championship'){
   drawTrophy(ctx,px(128),py(250),py(92));ctx.textAlign='left';ctx.fillStyle=m.accent;ctx.font='bold '+py(30)+'px monospace';ctx.fillText(m.title,px(250),py(106));
   ctx.fillStyle=COLORS.win;ctx.font='bold '+fit(ctx,m.champion,px(860),py(86),py(30))+'px monospace';ctx.fillText(m.champion,px(248),py(220));
   if(m.runnerUp){const runner='defeats '+m.runnerUp,runnerSize=fit(ctx,runner,px(850),py(28),py(16));ctx.fillStyle=COLORS.muted;ctx.font='bold '+runnerSize+'px monospace';ctx.fillText(clipText(ctx,runner,px(850)),px(252),py(298));}
   box(ctx,px(64),py(388),px(1072),py(150),COLORS.panel,COLORS.edge2);ctx.textAlign='center';ctx.fillStyle=COLORS.white;ctx.font='bold '+py(40)+'px monospace';ctx.fillText(m.score||'CHAMPIONS',px(600),py(442));ctx.fillStyle=m.accent;ctx.font='bold '+py(22)+'px monospace';ctx.fillText(m.event||'FOOTBALL CHAMPIONSHIP',px(600),py(494));
  }else{
   drawStars(ctx,px(228),py(150),m.stars,py(36));ctx.textAlign='center';ctx.fillStyle=m.accent;ctx.font='bold '+fit(ctx,m.title,px(1000),py(32),py(18))+'px monospace';ctx.fillText(m.title,px(600),py(94));
   box(ctx,px(70),py(208),px(1060),py(270),COLORS.panel,COLORS.edge);
   ctx.fillStyle=COLORS.win;ctx.font='bold '+fit(ctx,m.player,px(900),py(60),py(28))+'px monospace';ctx.fillText(m.player,px(600),py(284));
   const sub=[m.position,m.highSchool].filter(Boolean).join('  ·  '),subSize=fit(ctx,sub,px(900),py(26),py(14));ctx.fillStyle=COLORS.white;ctx.font='bold '+subSize+'px monospace';ctx.fillText(clipText(ctx,sub,px(900)),px(600),py(348));
   ctx.fillStyle=m.accent;ctx.font='bold '+fit(ctx,m.college,px(900),py(42),py(22))+'px monospace';ctx.fillText('COMMITTED TO '+m.college.toUpperCase(),px(600),py(420));
  }
  if(m.note){ctx.textAlign='center';ctx.fillStyle=COLORS.muted;ctx.font='bold '+py(20)+'px monospace';ctx.fillText(m.note,px(600),py(600));}
  ctx.fillStyle=COLORS.edge;ctx.fillRect(px(40),py(632),px(1120),py(3));ctx.fillStyle=COLORS.muted;ctx.font='bold '+py(15)+'px monospace';ctx.textAlign='left';ctx.fillText('RETRO BOWL EXPANSION · PLAYER IDENTITY · FOOTBALL INTELLIGENCE',px(42),py(654));ctx.textAlign='right';ctx.fillText('GAME STUDIO',px(1158),py(654));
  ctx.restore?.();
  return m;
 }
 function render(canvas,type,data){
  if(!canvas||typeof canvas.getContext!=='function')return null;
  const ctx=canvas.getContext('2d');if(!ctx)return null;
  canvas.width=1200;canvas.height=675;
  return drawPoster(ctx,type,data,1200,675);
 }
 function dataUrl(type,data){
  try{const doc=root.document;if(!doc?.createElement)return {ok:false,error:'canvas-unavailable'};const canvas=doc.createElement('canvas');const m=render(canvas,type,data);if(!m||typeof canvas.toDataURL!=='function')return {ok:false,error:'canvas-unavailable'};const url=canvas.toDataURL('image/png');return url&&url!=='data:,'?{ok:true,url,filename:filename(type,data),model:m}:{ok:false,error:'export-unavailable'};}catch(_){return {ok:false,error:'canvas-unavailable'};}
 }
 function download(type,data){
  try{
   const doc=root.document;if(!doc?.createElement)return {ok:false,error:'canvas-unavailable'};
   const canvas=doc.createElement('canvas'),m=render(canvas,type,data);if(!m)return {ok:false,error:'canvas-unavailable'};
   const name=filename(type,data),finish=blob=>{
    try{if(!blob)return {ok:false,error:'export-unavailable'};const a=doc.createElement('a'),url=(root.URL||root.webkitURL)?.createObjectURL?.(blob);if(!a||!url)return {ok:false,error:'download-unavailable'};a.href=url;a.download=name;doc.body.appendChild(a);a.click?.();a.remove?.();root.setTimeout?.(()=>{try{(root.URL||root.webkitURL)?.revokeObjectURL?.(url);}catch(_){}} ,1000);return {ok:true,filename:name};}catch(_){return {ok:false,error:'download-unavailable'};}
   };
   if(typeof canvas.toBlob==='function')return new Promise(resolve=>{try{canvas.toBlob(blob=>resolve(finish(blob)),'image/png');}catch(_){resolve({ok:false,error:'export-unavailable'});}});
   if(typeof canvas.toDataURL==='function'){const url=canvas.toDataURL('image/png');if(!url||url==='data:,')return {ok:false,error:'export-unavailable'};const a=doc.createElement('a');a.href=url;a.download=name;doc.body.appendChild(a);a.click?.();a.remove?.();return {ok:true,filename:name};}
   return {ok:false,error:'export-unavailable'};
  }catch(_){return {ok:false,error:'canvas-unavailable'};}
 }
 function teamName(c,side){
  try{
   const map=c?.gmlteam?.[side];if(map!=null&&map!==-4&&typeof root.ds_map_find_value==='function'){const city=String(root.ds_map_find_value(map,'city')||'').trim(),name=String(root.ds_map_find_value(map,'name')||'').trim();const full=[city,name].filter(Boolean).join(' ');if(full)return full;}
  }catch(_){}
  return side===0?'Away':'Home';
 }
 function nativeMatch(){
  try{
   const c=root.RBC27?.controller?.();if(!c)return {ok:false,error:'no-active-match'};
   const scores=Array.isArray(c.gmlteam_score)?c.gmlteam_score:[0,0];const awayScore=int(scores[0],0,999,0),homeScore=int(scores[1],0,999,0),q=int(c.gmlquarter,1,9,1);
   const data={title:'FINAL',away:teamName(c,0),home:teamName(c,1),awayScore,homeScore,overtime:q>=5?'OVERTIME':'',note:q>=5?'Overtime thriller':'Championship drive'};
   return {ok:true,type:'score',data};
  }catch(_){return {ok:false,error:'no-active-match'};}
 }
 let panel=null;

 function close(){if(panel){const old=panel;panel=null;try{if(old.open)old.close();}catch(_){}try{old.remove();}catch(_){}return true;}return false;}
 function copyText(text,done){try{const clip=root.navigator?.clipboard;if(clip?.writeText){const p=clip.writeText(text);if(p&&typeof p.then==='function'){p.then(()=>done?.(true),()=>done?.(false));return true;}done?.(true);return true;}}catch(_){}done?.(false);return false;}
 function show(){
  const doc=root.document;if(!doc?.body||typeof doc.createElement!=='function')return false;
  close();
  if(!doc.getElementById(TAG+'-css')){
   const st=doc.createElement('style');st.id=TAG+'-css';
   st.textContent='#'+TAG+'{position:fixed;inset:0;margin:auto;width:min(1060px,97vw);max-height:95vh;padding:0;border:3px solid #f1cb78;background:linear-gradient(145deg,#111c32,#0b1222);color:#f4f8ff;font:12px monospace;z-index:86;overflow:hidden;box-shadow:0 0 0 2px #060b16,7px 7px 0 rgba(0,0,0,.45)}#'+TAG+' *{box-sizing:border-box}#'+TAG+' .gs-shell{display:flex;flex-direction:column;max-height:95vh}#'+TAG+' .gs-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:11px 13px;background:#0d1a30;border-bottom:2px solid #687c9b}#'+TAG+' .gs-kicker{font-size:9px;color:#b8d8ff;letter-spacing:1px}#'+TAG+' h1{margin:2px 0 0;font-size:16px;color:#f1cb78;letter-spacing:1px}#'+TAG+' .gs-body{padding:11px 13px 16px;overflow:auto;flex:1 1 auto;min-height:0;display:grid;grid-template-columns:minmax(230px,320px) minmax(0,1fr);gap:12px;align-items:start}#'+TAG+' .gs-card{border:2px solid #8aa0c2;background:#12213a;padding:11px}#'+TAG+' h2{margin:0 0 6px;font-size:11px;color:#ffdc8a}#'+TAG+' label{display:grid;gap:4px;font-size:10px;color:#dce5f3;margin:5px 0}#'+TAG+' input,#'+TAG+' select{background:#0f1a2e;color:#fff;border:1px solid #8aa0c2;font:11px monospace;padding:6px;min-height:34px;width:100%}#'+TAG+' .gs-btn{border:2px solid #fff;border-radius:0;background:#1f2a44;color:#fff;padding:7px 10px;font:10px monospace;cursor:pointer;min-height:34px;margin:6px 5px 0 0}#'+TAG+' .gs-btn.primary{background:#f0cc82;color:#142033}#'+TAG+' .gs-status{border:2px solid #687c9b;background:#102842;padding:7px 9px;margin:8px 0;font-size:10px;color:#d1fae5;min-height:32px;grid-column:1/-1}#'+TAG+' canvas{display:block;width:100%;height:auto;background:#0b1226;border:2px solid #8aa0c2;image-rendering:pixelated}#'+TAG+' .gs-preview-note{font-size:9px;color:#b8d8ff;margin:6px 0}@media(max-width:720px){#'+TAG+' .gs-body{grid-template-columns:1fr}}';
   doc.head.appendChild(st);
  }
  const el=(tag,cls,text,parent,attrs)=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=String(text);if(attrs)for(const k of Object.keys(attrs)){if(k==='onClick')e.addEventListener('click',attrs[k]);else if(k==='value')e.value=attrs[k];else e.setAttribute(k,attrs[k]);}if(parent)parent.appendChild(e);return e;};
  const dlg=panel=el('dialog',null,null,doc.body);dlg.id=TAG;dlg.setAttribute('aria-label','Football Game Studio');dlg.addEventListener('cancel',e=>{e.preventDefault();close();});try{dlg.showModal?.();}catch(_){}
  const shell=el('div','gs-shell',null,dlg),head=el('div','gs-head',null,shell),title=el('div',null,null,head);
  el('div','gs-kicker','PROMO CONTENT / PIXEL GRAPHICS',title);el('h1',null,'FOOTBALL GAME STUDIO',title);el('button','gs-btn','CLOSE',head,{onClick:close});
  const body=el('div','gs-body',null,shell);
  const left=el('div','gs-card',null,body);el('h2',null,'GRAPHIC SETUP',left);
  const typeLabel=el('label',null,'Graphic type ',left),typeSel=el('select',null,null,typeLabel,{'aria-label':'Graphic type'});for(const k of Object.keys(TEMPLATES))el('option',null,TEMPLATES[k].label,typeSel,{value:k});
  const form=el('div',null,null,left);
  const right=el('div','gs-card',null,body);el('h2',null,'LIVE PREVIEW',right);
  const preview=el('canvas',null,null,right,{width:'1200',height:'675','aria-label':'Poster preview'});const note=el('p','gs-preview-note','Preview uses original pixel shapes and the galaxy palette. Nothing is uploaded.',right);
  const status=el('div','gs-status','Pick a graphic, edit the fields, then download a PNG.',body);status.setAttribute('role','status');
  const actions=el('div',null,null,left);
  const fields=()=>TEMPLATES[typeSel.value]?.fields||TEMPLATES.matchup.fields;
  const inputs={};
  function values(){const data={};for(const f of Object.keys(inputs))data[f]=inputs[f].value;return data;}
  function draw(){try{const m=render(preview,typeSel.value,values());status.textContent='Preview: '+summary(typeSel.value,values());return m;}catch(_){status.textContent='Preview is unavailable in this environment. Download may still work in a full browser.';return null;}}
  function build(defaults){
   inputs&&Object.keys(inputs).forEach(k=>delete inputs[k]);form.replaceChildren?.();
   for(const [key,label,def] of fields()){
    const l=el('label',null,label+' ',form),input=el('input',null,null,l,{type:'text','aria-label':label});input.value=safe(defaults?.[key]??def,160);inputs[key]=input;input.addEventListener('input',draw);
   }
   draw();
  }
  typeSel.addEventListener('change',()=>{const t=typeSel.value;build({...(t==='score'?{away:'Away',home:'Home',awayScore:'0',homeScore:'0'}:{})});});
  build({});
  el('button','gs-btn primary','DOWNLOAD PNG',actions,{onClick:()=>{let r;try{r=download(typeSel.value,values());}catch(_){status.textContent='Download is not available in this browser.';return;}if(r&&typeof r.then==='function'){status.textContent='Preparing PNG…';r.then(v=>{status.textContent=v.ok?'PNG ready: '+v.filename:'Could not create PNG ('+(v.error||'export error')+').';}).catch(()=>{status.textContent='Could not create PNG.';});}else{status.textContent=r.ok?'PNG ready: '+r.filename:'Could not create PNG ('+(r.error||'export error')+').';}}});
  el('button','gs-btn','COPY CAPTION',actions,{onClick:()=>{const text=summary(typeSel.value,values());copyText(text,ok=>{status.textContent=ok?'Caption copied: '+text:'Copy was blocked. Caption: '+text;});}});
  el('button','gs-btn','LOAD CURRENT MATCH',actions,{onClick:()=>{const r=nativeMatch();if(!r.ok){status.textContent='Start or play a match first. You can still fill the fields by hand.';return;}typeSel.value=r.type;build(r.data);status.textContent='Loaded the current match score from the game. Edit any field before download.';}});
  return true;
 }
 function toggle(){if(panel)close();else show();}
 root.RBUGameStudio={templates:()=>Object.keys(TEMPLATES),fields:type=>cloneTemplate(TEMPLATES[type]?.['fields']||[]),model,summary,filename,drawPoster,render,dataUrl,download,nativeMatch,show,close,toggle};
 function cloneTemplate(v){return JSON.parse(JSON.stringify(v));}
})(window);
