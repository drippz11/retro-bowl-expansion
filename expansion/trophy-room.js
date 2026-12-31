/* Living Trophy Room. Reads real scenario completion records from
   RBUHistoricalMoments and a local championship log. No engine state required. */
(function(root){
 'use strict';
 if(root.RBUTrophyRoom)return;
 const doc=root.document;
 let panel=null;
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_trophy_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 const KEY='rb_expansion_trophy_room_v1';
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function css(){if(doc.getElementById('rbe-trophy-css'))return;const st=doc.createElement('style');st.id='rbe-trophy-css';st.textContent=`
dialog.rbe-trophy{position:fixed;inset:0;margin:0;width:100%;height:100%;max-width:none;max-height:none;padding:0;background:radial-gradient(ellipse at 12% 5%,#3a2a1a,transparent 50%),linear-gradient(140deg,#1a1408,#0f0a04);color:#f4f1e5;border:0;overflow:auto;font:15px system-ui,sans-serif;text-align:left}
.rbe-trophy [hidden]{display:none!important}.rbe-trophy *{box-sizing:border-box}.rbe-trophy h1,.rbe-trophy h2,.rbe-trophy button{font-family:RBUBoot,monospace}
.rbe-trophy .shell{max-width:860px;margin:auto;padding:clamp(15px,3vw,40px);min-height:100%;display:flex;flex-direction:column;gap:14px}
.rbe-trophy header{border-bottom:2px solid #a9b6ca;padding-bottom:12px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
.rbe-trophy h1{font-size:clamp(18px,3vw,28px);margin:6px 0 0;color:#fff}
.rbe-trophy p{margin:6px 0;color:#cfd8e6;line-height:1.5}
.rbe-trophy button{background:#253b5b;border:2px solid #c7d1e0;box-shadow:inset 2px 2px #5a708b,0 3px #0b1424;color:#fff;padding:10px 14px;min-height:40px;cursor:pointer;font-size:11px}
.rbe-trophy button:hover,.rbe-trophy button:focus-visible{outline:2px solid #f4d28d;outline-offset:2px}
.rbe-trophy .primary{background:#f0cc82;border-color:#fff3cc;color:#142033}
.rbe-trophy .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:12px}
.rbe-trophy .card{padding:14px;background:#1a2033;border:1px solid #8393ac;box-shadow:3px 3px 0 #0c1426}
.rbe-trophy .grid .card{text-align:center;background:linear-gradient(145deg,#29223e,#13172e);border-bottom:6px solid #a6783f}
.rbe-trophy .grid .card:before{content:'';display:block;margin:6px auto 16px;width:64px;height:64px;background:linear-gradient(90deg,#c68a20,#fff199 40%,#e9a424 75%);clip-path:polygon(18% 0,82% 0,82% 8%,100% 8%,100% 35%,74% 51%,58% 65%,58% 80%,79% 80%,79% 90%,88% 90%,88% 100%,12% 100%,12% 90%,21% 90%,21% 80%,42% 80%,42% 65%,26% 51%,0 35%,0 8%,18% 8%)}
.rbe-trophy summary{font:12px RBUBoot,monospace;cursor:pointer;color:#ffdc83;padding:12px}
.rbe-trophy .card h2{font-size:13px;margin:0 0 6px;color:#f4d28d}
.rbe-trophy .card p{font-size:12px;margin:4px 0;color:#cfd8e6}
.rbe-trophy input,.rbe-trophy select,.rbe-trophy textarea{width:100%;padding:8px;background:#0d1b2d;color:#fff;border:1px solid #a9b6ca;font:inherit;min-height:36px}
.rbe-trophy textarea{font:12px monospace;min-height:76px;resize:vertical}
.rbe-trophy .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
.rbe-trophy .note{border-left:4px solid #ffb45e;background:#3b2518;padding:8px 10px;color:#ffe2b7;font-size:12px}
`;doc.head.appendChild(st);}
 function close(){if(!panel)return;const old=panel;panel=null;try{if(old.open)old.close();}catch(_){}old.remove?.();}
 function scenarioTrophies(){
  const api=root.RBUHistoricalMoments;if(!api)return [];
  const list=api.listCatalog?api.listCatalog():[];
  const out=[];
  for(const sc of list){
   const progress=api.progressFor?api.progressFor(sc.id):{};
   const best=api.bestMedal?api.bestMedal(sc.id):null;
   if(best)out.push({name:sc.title+' ('+best+')',detail:sc.teams?.away?.name+' vs '+sc.teams?.home?.name+' • '+sc.year,type:'Scenario'});
  }
  return out;
 }
 function backup(shell){
  const card=doc.createElement('div');card.className='card';card.style.marginTop='12px';
  const h=doc.createElement('h2');h.textContent='SAVE BACKUP & TRANSFER';card.appendChild(h);
  const p=doc.createElement('p');p.textContent='Export compatible game and Expansion save data into one code. Restore writes matching game keys and reloads the page. Other data on this browser origin is not included or changed.';card.appendChild(p);
  const area=doc.createElement('textarea');area.rows=3;area.placeholder='Generate a backup code, or paste a saved backup code here.';area.setAttribute('aria-label','Save backup code');card.appendChild(area);
  const row=doc.createElement('div');row.className='row';
  const exp=doc.createElement('button');exp.type='button';exp.className='primary';exp.textContent='GENERATE EXPORT CODE';
  const imp=doc.createElement('button');imp.type='button';imp.textContent='RESTORE SAVE FROM CODE';
  const msg=doc.createElement('p');msg.setAttribute('role','status');msg.style.color='#ffe2b7';
  exp.onclick=()=>{const api=root.RBUSaveManagement;if(!api?.exportAll){msg.textContent='Save backup is unavailable.';return;}const r=api.exportAll();if(!r.ok){msg.textContent=r.error==='empty-backup'?'No compatible game or Expansion save data was found.':'Could not create a backup code on this device.';return;}area.value=r.text;if(area.select)area.select();msg.textContent='Backup code ready with '+r.count+' saved items.';};
  imp.onclick=()=>{const api=root.RBUSaveManagement;if(!api?.importAll){msg.textContent='Save restore is unavailable.';return;}const text=area.value.trim();if(!text){msg.textContent='Paste a backup code first.';return;}if(typeof root.confirm==='function'&&!root.confirm('Restore save data from this code and reload the game?'))return;const r=api.importAll(text);if(!r.ok){msg.textContent='That backup code is not valid.';return;}msg.textContent='Save data restored ('+r.count+' items). Reloading...';try{root.location?.reload?.();}catch(_){}};
  row.append(exp,imp);card.append(row,msg);shell.appendChild(card);
 }
 function value(map,key){
  try{if(map!=null&&map!==-4&&root.ds_map_exists(map,key))return root.ds_map_find_value(map,key);}catch{}
 }
 function rows(list){
  const items=[];
  try{if(list!=null&&list!==-4)for(let i=0,n=root.ds_list_size(list);i<n;i++)items.push(root.ds_list_find_value(list,i));}catch{}
  return items;
 }
 function remember(entries){
  const old=load(),ids=new Set(old.map(t=>t.key));
  const initial=old.length;
  for(const t of entries)if(!ids.has(t.key)){ids.add(t.key);old.push(t);}
  if(old.length!==initial)save(old);
 }
 function capture(m=root.RBC27?.master?.()){
  if(!m?.gmlco_mode||root.global?.gmlexhibition||root.RBC27?.online?.())return;
  const slot=root.RBC27Saves?.active?.()??'local',entries=[];
  for(const h of rows(m.gmlhistory)){
   const year=value(h,'year'),team=value(h,'name');
   if(!team||!year)continue;
   const won=(name,id)=>entries.push({key:[slot,year,team,name,id].join('|'),name,type:'TEAM HONORS',detail:team+' • YEAR '+year+' • '+(value(h,'wins')||0)+'–'+(value(h,'losses')||0)});
   if(value(h,'subdivision_champ')==='win')won((value(h,'subdivision')||'')+' NATIONAL CHAMPIONS','title');
   for(const [k,label] of [['conf_champ_win','CONFERENCE CHAMPIONS'],['won_bowl','BOWL CHAMPIONS']]){
    const id=value(h,k);
    if(id==null||id===''||Number(id)<0||!Number.isInteger(Number(id)))continue;
    let competition='';
    try{const comp=root.gml_Script_s_get_competition(m,m,id);if(comp!=null&&comp!==-4)competition=root.yyInst(m,m,comp)?.gmlname||'';}catch{}
    won(competition?competition.toUpperCase()+' • CHAMPIONS':label,id);
   }
  }
  if(entries.length)remember(entries);
 }
 function honor(m,p,key){
  if(!m?.gmlco_mode||!key||root.global?.gmlexhibition||root.RBC27?.online?.())return;
  const team=value(m.gmlmyteam,'name'),name=[value(p,'fname'),value(p,'lname')].filter(Boolean).join(' ');
  if(!team||!name)return;
  const award=String(key).replace(/^cv_/,'').replace(/POTY$/,' Player of the Year').replace(/([a-z])([A-Z])/g,'$1 $2').toUpperCase();
  remember([{key:[root.RBC27Saves?.active?.(),m.gmlyear,team,name,key].join('|'),name:award,type:'PLAYER HONORS',detail:name+' • '+team+' • YEAR '+m.gmlyear}]);
 }
 function ballot(m,side){
  let age;
  try{age=root.gml_Script_s_rookie_age_internal(m,m);}catch{}
  const positions=['','QB','RB','TE','WR','OL','DL','LB','DB','DB','K'];
  const players=rows(m.gmlroster).map(p=>{
   const s=k=>Number(value(p,'season_'+k))||0;
   const pos=positions[Number(value(p,'position'))]||String(value(p,'position')||'').toUpperCase();
   const name=[value(p,'fname'),value(p,'lname')].filter(Boolean).join(' ');
   const def=['DB','DL','LB'].includes(pos),qb=pos==='QB',kick=pos==='K';
   const yards=s('yards'),rush=s('rush_yards'),td=s('touchdowns'),picks=s('int'),sacks=s('sacks'),tackles=s('tackles'),made=s('complete'),tries=s('attempts');
   const pts=def?tackles+sacks*5+picks*8:kick?made*4+s('complete_XP'):yards/(qb?25:10)+rush/10+td*(qb?4:6)-(qb?picks*2:0)-s('fumbles')*2;
   const stats=def?[tackles+' TKL',sacks+' SACK • '+picks+' INT']:kick?[made+'/'+tries+' FG',s('complete_XP')+' XP']:[Math.round(yards)+(qb?' PASS YD':pos==='RB'?' RUSH YD':' REC YD'),td+' TD'+(qb?' • '+picks+' INT':'')];
   return {pos,name,def,qb,kick,pts,stats,yards,td,picks,sacks,tackles,made,rookie:age!=null&&Number(value(p,'age'))===Number(age),games:s('games'),num:value(p,'number')??value(p,'jersey_number')};
  }).filter(p=>p.name&&p.games>0);
  const races=[];
  function race(title,test,score=p=>p.pts){
   const ranked=players.filter(p=>test(p)&&score(p)>0).sort((a,b)=>score(b)-score(a)||b.pts-a.pts||a.name.localeCompare(b.name)).slice(0,4);
   races.push({title,ranked,tied:ranked.length>1&&score(ranked[0])===score(ranked[1])});
  }
  race('MOST VALUABLE PLAYER',()=>true);
  race(side==='nfl'?'ROOKIE OF THE YEAR':'FRESHMAN OF THE YEAR',p=>p.rookie);
  race('OFFENSIVE PLAYER',p=>!p.def&&!p.kick);
  race('DEFENSIVE PLAYER',p=>p.def);
  race('PASSING LEADER',p=>p.qb,p=>p.yards);
  race('GROUND GAME',p=>p.pos==='RB',p=>p.yards);
  race('RECEIVING LEADER',p=>['WR','TE'].includes(p.pos),p=>p.yards);
  race('TOUCHDOWN LEADER',p=>!p.def&&!p.kick&&!p.qb,p=>p.td);
  race('TACKLE LEADER',p=>p.def,p=>p.tackles);
  race('PASS RUSHER',p=>p.def,p=>p.sacks);
  race('BALL HAWK',p=>p.def,p=>p.picks);
  race('GOLDEN BOOT',p=>p.kick,p=>p.made);
  return races;
 }
 function awards(side){
  const m=root.RBC27.master();capture(m);
  const races=ballot(m,side),d=doc.createElement('dialog');
  d.id='rbe-awards';d.setAttribute('aria-label','Season awards');
  function put(parent,tag,text,cls){const e=doc.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;parent.appendChild(e);return e;}
  function button(parent,label,fn){const b=put(parent,'button',label);b.onclick=fn;return b;}
  put(d,'style',`
  #rbe-awards{width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;color:white;text-align:center;text-transform:uppercase;font:clamp(9px,min(1.4vw,2.45vh),25px)/1.38 RBUBoot,monospace;background:#090e21}
  #rbe-awards[open]{display:grid;grid-template-rows:1fr auto}
  #rbe-awards .stage{position:relative;isolation:isolate;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:4vh 6vw 2vh;background:radial-gradient(#f7de9980 1px,transparent 2px) 0 0/7vw 9vh,linear-gradient(#080e24,#242658 78%,#c9964b 78%,#70422c 79%,#35201e)}
  #rbe-awards .stage:before{content:"";position:absolute;inset:0;z-index:-1;background:repeating-linear-gradient(90deg,#650d29,#b51e3c 1.7vw,#5c0d22 3vw);clip-path:polygon(0 0,100% 0,100% 87%,95% 78%,97% 8%,85% 4%,68% 9%,50% 4%,32% 9%,15% 4%,3% 8%,5% 78%,0 87%)}
  #rbe-awards header{background:#090e21;box-shadow:0 0 2em #ffa72852;border:.18em solid #ffc85a;padding:.55em 2em;z-index:1}
  #rbe-awards strong{display:block;color:#ffd470;font-size:1.65em}
  #rbe-awards small{display:block;font-size:.72em;color:#c4cfe7}
  #rbe-awards .cast{width:100%;display:flex;align-items:end;justify-content:space-evenly;gap:1vw}
  #rbe-awards article{width:22%;position:relative;animation:walk .45s steps(6) backwards}
  #rbe-awards article:first-child:before{content:"";position:absolute;inset:-36vh 0 14%;z-index:-1;background:linear-gradient(#ffefb217,#ffe99960);clip-path:polygon(42% 0,58% 0,100% 100%,0 100%);animation:beam 4s ease-in-out infinite alternate}
  #rbe-awards canvas{height:min(41vh,23vw);image-rendering:pixelated;vertical-align:bottom}
  #rbe-awards .plate{background:#090e21;border:.16em solid #6a6e91;padding:.55em .12em;min-height:6.3em;line-height:1.25;overflow-wrap:anywhere}
  #rbe-awards article:first-child .plate{border-color:#ffcd65;box-shadow:0 0 1em #ffb82766}
  #rbe-awards b{min-height:2.5em;color:#ffda85;display:block;overflow-wrap:anywhere}
  #rbe-awards footer{display:flex;justify-content:space-evenly;align-items:center;padding:1.6vh 0;border-top:.18em solid #ffcd65}
  #rbe-awards button{font:inherit;color:white;background:#382859;border:.18em solid white;padding:.55em;cursor:pointer;box-shadow:-.14em .14em #5c6176}
  #rbe-awards button:hover,#rbe-awards button:focus-visible{background:#654698}
  #rbe-awards .index{position:absolute;inset:0;overflow:auto;padding:4%;background:#0f1732;z-index:2}
  #rbe-awards .index button{margin:.5%;width:47%;min-height:5em}
  @keyframes walk{from{opacity:0;transform:translateY(2em)}}@keyframes beam{to{transform:skewX(5deg)}}
  @media(prefers-reduced-motion:reduce){#rbe-awards * ,#rbe-awards article:first-child:before{animation:none}}
  `);
  const stage=put(d,'div','','stage'),foot=put(d,'footer'),index=put(d,'div','','index');
  const team=root.RBUUniformDesigner?.coachTeam?.()||value(m.gmlmyteam,'name')||'TEAM';
  function figure(parent,p,i){
   const canvas=put(parent,'canvas');canvas.width=48;canvas.height=72;
   const c=canvas.getContext('2d'),ink='#080b19',trim='#ffce61',shirt=['#5233a1','#165589','#7e243e','#16726c'][i];
   function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
   box(4,69,40,3,i?'#33201d':trim);
   for(const x of [13,25]){box(x,46,10,24,ink);box(x+1,46,8,13,'#dde0ee');box(x+1,59,8,7,shirt);box(x+1,67,8,1,'white');}
   box(6,27,36,22,ink);box(9,24,30,27,ink);box(8,29,32,9,shirt);box(11,26,26,23,shirt);
   for(const x of [8,36]){box(x,38,4,8,'#e3e4fa');box(x,46,4,3,trim);}
   box(13,6,22,17,ink);box(16,3,16,22,ink);box(15,7,18,14,shirt);box(18,5,12,7,shirt);box(23,5,2,9,trim);box(16,13,16,6,ink);box(17,14,13,1,'#aecaff');box(17,19,14,1,'#eee');box(17,21,14,1,'#eee');
   c.textAlign='center';c.fillStyle='white';c.font='7px RBUBoot,monospace';c.fillText(String(p.num||p.pos),24,41,23);
   if(i===0){box(1,38,11,6,trim);box(3,44,7,3,trim);box(5,47,3,5,trim);box(2,52,9,2,trim);box(1,54,11,3,ink);box(3,39,2,5,'white');}
  }
  let current=0;
  function show(n){
   index.hidden=true;stage.replaceChildren();foot.replaceChildren();current=(n+races.length)%races.length;
   const {title,ranked,tied}=races[current],head=put(stage,'header');
   put(head,'small',team+' • WEEK '+(m.gmlweek||1)+' • TEAM PROJECTIONS');
   put(head,'strong',title);
   put(head,'div',!ranked.length?'RACE OPEN':tied?'TIED FOR FIRST':ranked[0].name+' LEADS THE RACE');
   const cast=put(stage,'div','','cast');
   if(!ranked.length)put(cast,'div','No qualifying stats yet. Check back after the next game.','plate');
   ranked.forEach((p,i)=>{
    const a=put(cast,'article');a.style.animationDelay=i*.08+'s';figure(a,p,i);
    const plate=put(a,'div','','plate');
    put(plate,'b',(i+1)+'. '+p.name);put(plate,'small',p.pos+' • '+p.games+' GP');
    for(const line of p.stats)put(plate,'div',line);
   });
   button(foot,'BACK',()=>d.close());button(foot,'ALL RACES',()=>index.hidden=false);
   put(foot,'span',(current+1)+' / '+races.length);button(foot,'PREV',()=>show(current-1));button(foot,'NEXT RACE',()=>show(current+1));
  }
  button(index,'BACK TO STAGE',()=>index.hidden=true);
  races.forEach((r,i)=>{const b=button(index,r.title,()=>show(i));put(b,'small',r.ranked[0]?.name||'OPEN');});
  d.addEventListener('close',()=>d.remove());doc.body.appendChild(d);show(0);d.showModal();return true;
 }
 function render(){
  if(!panel)return;const shell=panel.querySelector('.shell');if(!shell)return;
  // rebuild body after header
  const keep=shell.querySelector('header');shell.replaceChildren(keep);
  capture();
  const trophies=[...scenarioTrophies(),...load().reverse().map(t=>({name:t.name,detail:t.detail,type:t.type||'Championship'}))];
  if(!trophies.length){const n=doc.createElement('p');n.textContent='Your collection starts with a title, a player honor or a Historic Moment medal. Open older Coach saves to collect their recorded titles.';shell.appendChild(n);}
  else{const g=doc.createElement('div');g.className='grid';shell.appendChild(g);for(const t of trophies){const c=doc.createElement('div');c.className='card';const h=doc.createElement('h2');h.textContent=t.name;c.appendChild(h);const p=doc.createElement('p');p.textContent=t.detail;c.appendChild(p);const tag=doc.createElement('p');tag.textContent=t.type;tag.style.color='#a9b6ca';c.appendChild(tag);g.appendChild(c);}}
  const form=doc.createElement('details');form.className='card';form.style.marginTop='12px';
  const fh=doc.createElement('summary');fh.textContent='ADD A PAST CHAMPIONSHIP';form.appendChild(fh);
  const name=doc.createElement('input');name.placeholder='Championship name';form.appendChild(name);
  const detail=doc.createElement('input');detail.placeholder='Season / opponent / score';form.appendChild(detail);
  const btn=doc.createElement('button');btn.className='primary';btn.textContent='RECORD';btn.onclick=()=>{const n=name.value.trim();if(!n)return;const list=load();list.push({name:n,detail:detail.value.trim(),type:'Manual entry',recordedAt:Date.now()});save(list);name.value='';detail.value='';render();};form.appendChild(btn);
  shell.appendChild(form);
  const transfer=doc.createElement('details'),label=doc.createElement('summary');label.textContent='SAVE BACKUP & TRANSFER';transfer.appendChild(label);shell.appendChild(transfer);backup(transfer);
  const back=doc.createElement('button');back.textContent='BACK';back.onclick=close;shell.appendChild(back);
 }
 function open(){
  if(panel||!doc?.body)return false;css();
  const d=panel=doc.createElement('dialog');d.className='rbe-trophy';d.setAttribute('aria-label','Trophy Room');
  const shell=doc.createElement('div');shell.className='shell';d.appendChild(shell);
  const head=doc.createElement('header');shell.appendChild(head);
  const t=doc.createElement('div');head.appendChild(t);
  const k=doc.createElement('div');k.textContent='TROPHY ROOM';k.style.cssText='color:#f1cb78;font-size:11px;letter-spacing:1px;font-family:RBUBoot,monospace';t.appendChild(k);
  const h=doc.createElement('h1');h.textContent='TROPHIES';t.appendChild(h);
  const closeBtn=doc.createElement('button');closeBtn.textContent='BACK';closeBtn.onclick=close;head.appendChild(closeBtn);
  d.addEventListener('cancel',e=>{e.preventDefault();close();});
  d.addEventListener('close',()=>{if(panel===d)close();});
  for(const ev of ['keydown','keyup','keypress','pointerdown','pointerup','mousedown','mouseup'])d.addEventListener(ev,e=>e.stopPropagation());
  doc.body.appendChild(d);try{d.showModal();}catch(_){close();return false;}
  render();
  return true;
 }
 root.RBUTrophyRoom={awards,capture,honor,ballot,open,close,canOpen:()=>!!doc?.body,list:load};
})(window);

