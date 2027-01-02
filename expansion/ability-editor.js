/* Abilities & Gamebreakers editor and player card. Uses only validated data
   APIs. Imported packs are parsed as JSON; no code is executed. */
(function(root){
 'use strict';
 if(root.RBUAbilityEditor)return;
 const TAG='rbe-ability-editor';
 let source=null,finish=null,teamIndex=-1,nfl=null,focusSkill='';
 let panel=null,statusText='',selectedId='',tab='overview',seq=0;
 const skillTitle=id=>api()?.info?.(id)?.name||reg()?.get?.(id)?.name||String(id||'').replace(/-/g,' ').toUpperCase();
 const api=()=>root.RBUPlayerAbilities||null;
 const reg=()=>root.RBUAbilityRegistry||null;
 function close(){if(!panel)return false;const old=panel;panel=null;source=null;const done=finish;finish=null;try{old.remove();done?.();}catch(_){}return true;}
 function css(){
  const d=root.document;if(!d?.head||d.getElementById(TAG+'-css'))return;
  const st=d.createElement('style');st.id=TAG+'-css';
  st.textContent=`
#${TAG}{position:fixed;inset:0;margin:auto;width:min(820px,97vw);max-height:94vh;padding:0;border:3px solid #f1cb78;background:linear-gradient(145deg,#111c32,#0b1222);color:#f4f8ff;font:12px RBUBoot,monospace;line-height:1.45;z-index:86;overflow:hidden;box-shadow:0 0 0 2px #060b16,7px 7px 0 rgba(0,0,0,.45)}
#${TAG} .ae-shell{display:flex;flex-direction:column;max-height:94vh;height:100%}
#${TAG} .ae-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:11px 13px;background:#0d1a30;border-bottom:2px solid #687c9b}
#${TAG} .ae-head h1{margin:0;font-size:16px;color:#f1cb78;letter-spacing:1px}
#${TAG} .ae-kicker{font-size:9px;color:#b8d8ff;letter-spacing:1px}
#${TAG} .ae-body{padding:11px 13px 16px;overflow:auto;flex:1 1 auto;min-height:0}
#${TAG} .ae-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0}
#${TAG} .ae-tabs{display:flex;flex-wrap:wrap;gap:5px;margin:8px 0;border-bottom:1px solid #334a70;padding-bottom:7px}
#${TAG} .ae-btn{border:2px solid #fff;border-radius:0;background:#1f2a44;color:#fff;padding:6px 9px;font:10px RBUBoot,monospace;box-shadow:inset 2px 2px #7f8ea8,inset -2px -2px #0a0f1c;cursor:pointer;min-height:33px}
#${TAG} .ae-btn:hover,#${TAG} .ae-btn:focus-visible{background:#31426b;color:#ffdc8a;outline:2px solid #fff;outline-offset:1px}
#${TAG} .ae-btn[aria-pressed=true]{background:#f0cc82;color:#142033}
#${TAG} input,#${TAG} select,#${TAG} textarea{background:#0f1a2e;color:#fff;border:1px solid #8aa0c2;font:11px RBUBoot,monospace;padding:5px;min-height:32px;box-sizing:border-box}
#${TAG} textarea{width:100%;min-height:150px;resize:vertical}
#${TAG} input[type=number]{width:72px}
#${TAG} .ae-status{border:2px solid #687c9b;background:#102842;padding:6px 8px;margin:8px 0;font-size:10px;color:#d1fae5}
#${TAG} .ae-card{border:2px solid #8aa0c2;background:#12213a;padding:11px;margin:8px 0}
#${TAG} .ae-name{font-size:16px;color:#f1cb78;letter-spacing:1px}
#${TAG} .ae-sub{color:#b8d8ff;font-size:10px}
#${TAG} .ae-stat{display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid #24385a;padding:4px 0;font-size:11px}
#${TAG} .ae-ability{border:1px solid #4f6c96;background:#0f1c33;padding:7px;margin:5px 0}
#${TAG} .ae-tier{color:#ffdc8a;font-size:9px;letter-spacing:.5px}
#${TAG} .ae-desc{color:#c7d8ee;font-size:10px}
#${TAG} .ae-gb{border:2px solid #fff;background:#10243c;padding:8px;margin:8px 0}
#${TAG} .ae-gb.active{border-color:#ff5a64;background:#2a1420}
#${TAG} .ae-foot{padding:7px 13px;border-top:2px solid #687c9b;background:#0d1a30;color:#b8d8ff;font-size:9px}
@media(max-width:480px){#${TAG} .ae-head h1{font-size:13px}#${TAG} .ae-body{padding:9px}}
#rbe-ability-editor{width:min(1200px,97vw);border:1px solid #5494c7;background:#061a30}
#rbe-ability-editor .ae-head{background:linear-gradient(100deg,#041326,#0b4771)}
#rbe-ability-editor .ae-head h1{font:italic 900 clamp(18px,3vw,32px)/1.1 Arial;color:#fff}
#rbe-ability-editor .ae-body{overscroll-behavior:contain;touch-action:pan-y}
#rbe-ability-editor .ae-body>.ae-ability{border:0;background:none;padding:0}
#rbe-ability-editor .ae-body>.ae-ability>.ae-name{display:none}
.xf-layout{display:grid;grid-template-columns:minmax(180px,24%) minmax(0,1fr);background:#09213a;font:15px/1.35 Arial,sans-serif;margin:10px 0}
.xf-rail{padding:10px;background:#08203a}
#rbe-ability-editor .xf-rail select,#rbe-ability-editor .xf-rail input{width:100%;font:16px Arial;padding:9px}
.xf-list{max-height:clamp(240px,50vh,540px);overflow-y:auto;scrollbar-width:thin}
.xf-list h3{font:900 12px Arial;color:#072038;background:#e2ecf9;padding:6px 10px;margin:8px 0 3px}
.xf-player{display:flex;width:100%;align-items:center;gap:10px;text-align:left;min-height:46px;padding:6px 10px;background:linear-gradient(110deg,#183c60,#12273e);color:white;font:700 14px Arial;cursor:pointer;border:0;border-bottom:2px solid #06192c;overflow-wrap:anywhere}
.xf-player b{font:italic 900 22px Arial;color:#ffc841}
.xf-player small{margin-left:auto}
.xf-player[aria-pressed=true],.xf-player:hover{background:#ffda39;color:#06182e}
.xf-player[aria-pressed=true] b,.xf-player:hover b{color:#a43322}
.xf-stage{display:grid;grid-template-columns:55% 45%;background:repeating-linear-gradient(131deg,transparent 0 24px,#b5eeff09 25px 29px),radial-gradient(ellipse at 83% 35%,#1db7ec,#075888 42%,#07274c 75%);isolation:isolate;position:relative;align-items:center;min-width:0}
.xf-stage:before{content:'';position:absolute;inset:0;clip-path:polygon(40% 100%,100% 78%,100% 81%);background:#ffcf47;z-index:-1}
.xf-info{padding:clamp(13px,2.6vw,36px);min-width:0;overflow-wrap:anywhere}
.xf-type,.xf-meta{color:#ffdb55;font:800 12px Arial;letter-spacing:1px}
.xf-info h2{font:italic 900 clamp(26px,4vw,59px)/.97 Arial;letter-spacing:-1px;margin:9px 0 15px;text-shadow:0 4px 0 #051f42}
.xf-info h4{font:bold italic 18px Arial;background:#f5fcff;color:#092447;text-transform:uppercase;padding:7px 14px;clip-path:polygon(0 0,100% 0,95% 100%,0 100%);margin:20px 0 9px}
.xf-info p{margin:4px 0 8px;color:#e2f4ff;font:14px/1.35 Arial}
.xf-info strong{color:#ffde6b}
.xf-skill{padding-left:10px;border-left:3px solid #6ee4ff;margin:13px 0}
.xf-art{display:grid;align-content:center;justify-items:center;min-width:0;position:relative}
.xf-art canvas{width:100%;max-width:330px;image-rendering:pixelated;filter:drop-shadow(5px 7px 0 #04264966)}
.xf-art b{background:#031936;border-left:7px solid #fd3935;transform:skew(-10deg);font:italic 1000 clamp(12px,2vw,28px) Arial;padding:8px 10px}
#rbe-ability-editor summary{cursor:pointer;padding:10px;color:#a7c8eb}
#rbe-ability-editor input,#rbe-ability-editor select{max-width:100%}
#rbe-ability-editor .xf-stage{background:linear-gradient(116deg,#150f2e 24%,transparent 69%),linear-gradient(25deg,#391154 34%,#ffc533 34% 43%,#562687 43% 68%,#fcc236 68% 84%,#2f155a 84%)}
#rbe-ability-editor .xf-rail{background:#110e22}
.xf-art canvas{position:relative;z-index:1}
.xf-number{font:italic 1000 clamp(40px,7vw,94px)/1 Arial;color:white;text-shadow:3px 4px 0 #18083f}
.xf-picker{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(165px,1fr);gap:14px;background:#100e24;padding:12px;margin:5px 0 15px;font:15px/1.4 Arial}
.xf-picker>.ae-row,.xf-options>strong{grid-column:1/-1;color:#ffd04c}
.xf-options{display:grid;grid-template-columns:repeat(auto-fit,minmax(102px,1fr));gap:6px;align-content:start}
.xf-opt{background:#262147;color:#fff;border:1px solid #595084;min-height:64px;font:bold 13px Arial;padding:5px;cursor:pointer}
.xf-opt b{display:block;color:#ffe172;font-size:21px}
.xf-opt[aria-pressed=true],.xf-opt:hover{border-color:#ffe172;background:#51348b}
.xf-detail{position:sticky;top:0;background:#251b46;padding:14px;align-self:start;border-top:4px solid #ffcb40}
#rbe-ability-editor .xf-detail button{background:#ffcd40;color:#211229;min-height:42px;width:100%}
@media(max-width:680px){
 .xf-picker{grid-template-columns:1fr}
 .xf-detail{grid-row:2;z-index:2;padding:8px}
 .xf-detail p,.xf-detail h3{margin:4px 0}
 .xf-detail p:last-child{display:none}
 .xf-options{grid-template-columns:repeat(3,minmax(0,1fr))}

 .xf-layout{display:flex;flex-direction:column}
 .xf-list{max-height:146px}
 .xf-info{padding:12px}
 .xf-stage{grid-template-columns:60% 40%;align-items:start}
 .xf-art{margin-top:22px}
 #rbe-ability-editor .ae-head h1{font-size:16px}
 #rbe-ability-editor .ae-btn{font-size:9px}
}
`;
  d.head.appendChild(st);
 }
 function el(tag,cls,text,parent,attrs){
  const d=root.document,e=d.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=String(text);
  if(attrs)for(const k of Object.keys(attrs)){if(k==='onClick')e.addEventListener('click',attrs[k]);else e.setAttribute(k,attrs[k]);}
  if(parent)parent.appendChild(e);return e;
 }
 function options(select,list,value){
  for(const [v,label] of list){const o=el('option',null,label,select);o.value=String(v);}
  select.value=String(value);
 }
 function normalized(pos){
  return ({OLB:'LB',MLB:'LB',CB:'DB',S:'DB',FS:'DB',SS:'DB',DE:'DL',DT:'DL',HB:'RB',FB:'RB',OT:'OL',OG:'OL',C:'OL'})[pos]||pos;
 }
 function picker(content,id,ident,prof){
  const a=api(),pos=normalized(ident?.position);
  if(!pos||!reg()?.all)return;
  const choices=reg().all().filter(d=>d.positions.includes(pos)||d.positions.includes('ALL'));
  const owned=new Set(prof.abilities.map(x=>x.ability));
  const box=el('section','xf-picker',null,content);
  const header=el('div','ae-row',null,box);
  el('strong',null,'EQUIP  /  '+ident.name+'  •  '+pos,header);
  const grid=el('div','xf-options',null,box),aside=el('div','xf-detail',null,box);
  function change(skill){
   const r=a.choose(id,pos,skill);
   if(!r.ok){el('p','ae-status',r.error,aside,{role:'alert'});return;}
   statusText=skill===null?'Automatic assignments restored.':'Saved on this device.';
   const scroll=panel.querySelector('.ae-body')?.scrollTop;
   render();
   const body=panel.querySelector('.ae-body');if(body)body.scrollTop=scroll;
  }
  if(a.customized(id))el('button','ae-btn','RESTORE AUTO',header,{type:'button',onClick:()=>change(null)});
  function preview(d){
   focusSkill=d.id;aside.replaceChildren();
   for(const b of grid.children)if(b.skill)b.setAttribute('aria-pressed',String(b.skill===d.id));
   el('small',null,d.signature?'SIGNATURE  /  ALWAYS ON':d.category.toUpperCase(),aside);
   el('h3',null,d.name,aside);el('p',null,d.description,aside);
   el('button','ae-btn',owned.has(d.id)?'UNEQUIP':'EQUIP',aside,{type:'button',onClick:()=>change(d.id)});
   el('p',null,'One signature and five skills. Tap a skill to preview it.',aside);
  }
  for(const signature of [true,false]){
   const rows=choices.filter(d=>!!d.signature===signature);
   if(!rows.length)continue;
   el('strong',null,signature?'SIGNATURE':'SUPERSTAR SKILLS',grid);
   for(const d of rows){
    const b=el('button','xf-opt',null,grid,{type:'button',onClick:()=>preview(d)});
    b.skill=d.id;el('b',null,owned.has(d.id)?'✓':d.signature?'◆':d.category==='mental'?'✦':'＋',b);
    el('span',null,d.name,b);
   }
  }
  preview(choices.find(d=>d.id===focusSkill)||choices[0]);
 }
 async function loadTeams(){
  const core=root.RBC27FranchiseCore,dialog=panel;
  try{
   const loaded=root.RBC27ProLeague?.state?.();
   if(loaded?.teams?.length)nfl=loaded.teams;
   else{
    await core.ensureRosters();
    if(panel!==dialog)return;
    nfl=core.abilityTeams();
   }
   teamIndex=0;selectedId='';statusText='';tab='overview';
  }catch(_){statusText='Could not load the NFL roster. Try again when connected.';}
  if(dialog===panel)render();
 }
 function rosterPanel(body,a){
  const s=root.RBUAbilitySettings?.get?.()||{};
  const off=['enabled','indicators','gamebreakers'].filter(k=>s[k]===false);
  const practice=root.RBEPracticeMode?.active?.()||root.RBC27CareerStart?.practice?.();
  const online=root.RBC27?.online?.();
  const box=el('div','ae-ability',null,body);
  el('div','ae-name','X-FACTORS & SUPERSTARS',box);

  if(online)el('p',null,'Online play disables ability effects and markers.',box);
  else if(off.length||(practice&&!s.practiceAbilities)){
   el('p',null,'Disabled: '+off.concat(practice&&!s.practiceAbilities?['practice abilities']:[]).join(', '),box);
   el('button','ae-btn','ENABLE X-FACTORS & MARKERS',box,{type:'button',onClick:()=>{
    const result=root.RBUAbilitySettings?.set?.({enabled:true,gamebreakers:true,indicators:true,...(practice?{practiceAbilities:true}:{})});
    statusText=result?.persisted?'Settings saved.':'Settings could not be saved on this device.';render();
   }});
  }
  const players=[];
  const switcher=el('div','ae-row',null,box);
  if(!source&&root.RBC27FranchiseCore){
   if(teamIndex<0)el('button','ae-btn','NFL ROSTERS',switcher,{type:'button',onClick:loadTeams});
   else{
    const teams=el('select',null,null,switcher,{'aria-label':'NFL team'});
    options(teams,nfl.map((_,i)=>{const t=root.RBC27Franchise?.club?.(i);return [i,[t?.city,t?.mascot||t?.name||t?.code].filter(Boolean).join(' ')||'Team '+(i+1)];}),teamIndex);
    teams.onchange=()=>{teamIndex=Number(teams.value);selectedId='';tab='overview';render();};
    el('button','ae-btn','BACK TO ROSTER',switcher,{type:'button',onClick:()=>{teamIndex=-1;selectedId='';render();}});
   }
  }
  function addPlayer(row,side=0){
   const map=row.map,p={gmlpmap:map};
   const id=row.id||a.nativePlayerId(p);
   if(!id||players.some(x=>x.id===String(id)))return;
   let profile,name=row.name;
   if(map!=null){
    profile=a.nativeProfile(p);
    name=['fname','lname'].map(k=>root.ds_map_find_value(map,k)).join(' ');
   }else{
    a.identityFor(id,{name,position:normalized(row.pos),overall:row.ovr});
    profile=a.profileAbilities(id);
   }
   if(!profile)return;
   const rank=profile.gamebreaker?2:profile.designation==='SUPERSTAR'?1:0;
   players.push({id:String(id),rank,name,profile,map,side,row});
  }
  try{
   const c=root.RBC27?.controller?.(),m=root.RBC27?.master?.();
   const lineup=source||(!c?.gmlteam_roster&&root.RBC27LineupLab?.abilityRoster?.());
   if(teamIndex>=0)for(const p of nfl[teamIndex])addPlayer({...p,id:a.proId(p.id,p.name)});
   else if(lineup?.length)for(const row of lineup)addPlayer(row);
   else for(const [side,list] of Array.from(c?.gmlteam_roster||[m?.gmlroster]).entries()){
    if(list==null||list===-4)continue;
    const size=root.ds_list_size?.(list)||0;
    for(let i=0;i<size;i++)addPlayer({map:root.ds_list_find_value(list,i)},side);
   }
  }catch(_){el('p',null,'Roster unavailable this week.',box);}
  if(!players.length&&reg()?.historicalNames&&a.identityFor){
   el('p','ae-sub','Featured historical players • Picks apply when the matching player and position load.',box);
   for(const key of reg().historicalNames()){
    const h=reg().historicalFor(key),name=key.replace(/\b\w/g,x=>x.toUpperCase());
    addPlayer({id:'historic:'+key,name,pos:h.position,ovr:Math.max(...h.abilities.map(x=>x.rating))});
   }
  }
  if(!players.length){el('p','ae-sub','Open X-FACTORS from your Coach Mode dashboard to see your roster.',box);return;}
  players.sort((x,y)=>y.rank-x.rank);
  const count=rank=>players.filter(p=>p.rank===rank).length;
  el('div','ae-sub',count(2)+' X-Factors • '+count(1)+' Superstars • '+players.length+' players',box);
  if(!count(2))el('p','ae-sub','No X-Factors assigned. Automatic X-Factors need an eligible Platinum ability rated 95 or higher.',box);
  const current=players.find(p=>p.id===selectedId)||players[0];
  if(!selectedId)selectedId=current.id;
  const layout=el('div','xf-layout',null,box);
  const rail=el('div','xf-rail',null,layout,{'aria-label':'Team roster'});
  const sides=[...new Set(players.map(p=>p.side))];
  let sidePicker;
  if(sides.length>1){
   sidePicker=el('select',null,null,rail,{'aria-label':'Filter team'});
   options(sidePicker,[['all','Both teams'],...sides.map(n=>[n,(n===0?'Away':'Home')+' roster'])],'all');
   sidePicker.onchange=drawList;
  }
  const filter=el('input',null,null,rail,{type:'search',placeholder:'Find player','aria-label':'Find player'});
  const list=el('div','xf-list',null,rail);
  const stage=el('div','xf-stage',null,layout);
  function drawList(){
   list.replaceChildren();
   const query=String(filter.value||'').trim().toLowerCase();
   for(const rank of [2,1,0]){
    const group=players.filter(p=>(!sidePicker||sidePicker.value==='all'||Number(sidePicker.value)===p.side)&&p.rank===rank&&p.name.toLowerCase().includes(query));
    if(!group.length)continue;
    el('h3',null,['ROSTER','SUPERSTARS','X-FACTORS'][rank]+'  ·  '+group.length,list);
    for(const p of group){
     const button=el('button','xf-player',null,list,{type:'button','aria-label':['Roster','Superstar','X-Factor'][rank]+' • '+p.name,'aria-pressed':String(p.id===selectedId),onClick:()=>{
      const top=list.scrollTop;
      selectedId=p.id;tab='overview';statusText='';render();
      const next=panel?.querySelector?.('.xf-rail');
      if(next?.querySelector?.('input')){const input=next.querySelector('input');input.value=filter.value;if(sidePicker)next.querySelector('select').value=sidePicker.value;input.oninput();next.querySelector('.xf-list').scrollTop=top;}
     }});
     const icon=el('b',null,['•','★','X'][rank],button);if(p.profile.gamebreaker?.active)icon.style.color='#ff453c';
     el('span',null,p.name,button);
     el('small',null,p.profile.identity?.position||'',button);
    }
   }
   if(!list.children.length)el('p',null,'No matches',list);
  }
  filter.oninput=drawList;drawList();
  if(current.id!==selectedId){el('p','xf-info','Viewing a custom player below. Select a roster player to return.',stage);return;}
  const {profile,name,map,id,rank}=current,ident=profile.identity||{},gb=profile.gamebreaker;
  const info=el('div','xf-info',null,stage);
  el('div','xf-type',['ROSTER','SUPERSTAR','SUPERSTAR X-FACTOR'][rank],info);
  el('h2',null,name,info);
  const read=k=>{try{return map==null?current.row[k]:root.ds_map_find_value(map,k);}catch(_){return null;}};
  const num=read('number')??read('jersey');
  el('div','xf-meta',[num!=null&&num>=0?'#'+num:'',ident.position,ident.overall!=null?ident.overall+' OVR':''].filter(Boolean).join('   •   '),info);
  if(gb){
   el('h4',null,gb.label,info);
   el('strong',null,gb.active?'IN THE ZONE':'CHARGE  '+gb.progress+' / '+gb.target,info);
   el('p',null,gb.rule?.effect,info);
   el('p',null,gb.active?gb.lossText:gb.requirement,info);
  }
  el('button','ae-btn','CHOOSE ABILITIES',info,{type:'button',onClick:()=>{selectedId=id;tab='abilities';statusText='';render();panel?.querySelector?.('.ae-tabs')?.scrollIntoView?.({block:'start'});}});
  for(const skill of (profile.abilities||[]).filter(x=>x.ability!==gb?.ability).sort((a,b)=>Number(!!reg()?.get(b.ability)?.signature)-Number(!!reg()?.get(a.ability)?.signature))){
   const row=el('div','xf-skill',null,info);
   el('strong',null,skillTitle(skill.ability),row);
   el('p',null,skill.description,row);
  }
  if(!gb&&!profile.abilities?.length)el('p',null,'No abilities assigned yet.',info);
  const club=teamIndex>=0?root.RBC27Franchise?.club?.(teamIndex):current.row.colors;
  const color=value=>/^#?[a-f0-9]{6}$/i.test(value)?value.replace(/^#/,''):null;
  const primary=color(club?.primary),accent=color(club?.secondary);
  if(primary&&accent)stage.style.background='linear-gradient(116deg,#100e21 24%,transparent 75%),linear-gradient(25deg,#'+primary+' 34%,#'+accent+' 34% 43%,#'+primary+' 43% 68%,#'+accent+' 68% 84%,#'+primary+' 84%)';
  const art=el('div','xf-art',null,stage,{'aria-hidden':'true'});
  try{
   const fs=root.RBUFaceScans,px=(fs?.rosterPixels||fs?.pixelsFor)?.(id,{name,position:ident.position,age:read('age'),skin:read('skin')});
   if(px){
    const canvas=el('canvas',null,null,art);canvas.width=fs.rosterPixels?35:27;canvas.height=fs.rosterPixels?37:33;
    const ctx=canvas.getContext('2d'),img=ctx.createImageData(canvas.width,canvas.height);img.data.set(px);
    const colors={65280:[14,76,161],16711935:[255,213,66],16711680:[232,245,255]};
    const rgb=hex=>hex.match(/../g).map(v=>parseInt(v,16));
    if(primary&&accent){colors[65280]=rgb(primary);colors[16711935]=rgb(accent);colors[16711680]=rgb(color(club.accent)||accent);}
    for(let i=0;i<img.data.length;i+=4){
     const d=img.data,color=colors[(d[i]<<16)|(d[i+1]<<8)|d[i+2]];
     if(color)d.set(color,i);
    }
    ctx.putImageData(img,0,0);
   }
  }catch(_){}
  if(num!=null&&num>=0)el('span','xf-number',String(num),art);
  el('b',null,rank===2?'X-FACTOR':rank?'SUPERSTAR':ident.position||'PLAYER',art);
 }
 function currentCard(){
  const a=api();if(!a||!selectedId)return null;
  let ident=null;try{ident=a.identityFor(selectedId,{});}catch(_){}
  let prof=null;try{prof=a.profileAbilities(selectedId);}catch(_){}
  return {ident:ident||prof?.identity||null,prof:prof||{abilities:[],gamebreaker:null,designation:null}};
 }
 function render(){
  const d=root.document;if(!panel||!d)return false;
  const a=api();
  panel.replaceChildren();
  const shell=el('div','ae-shell',null,panel);
  const head=el('div','ae-head',null,shell);
  const title=el('div',null,null,head);el('div','ae-kicker','PLAYER IDENTITY / FOOTBALL INTELLIGENCE',title);el('h1',null,'SUPERSTAR X-FACTORS',title);
  el('button','ae-btn','CLOSE',head,{type:'button','aria-label':'Close abilities editor',onClick:close});
  const body=el('div','ae-body',null,shell);
  if(a)rosterPanel(body,a);
  const advanced=el('details',null,null,body);
  el('summary',null,'PLAYER ID & SETTINGS',advanced);
  if(!selectedId)advanced.open=true;
  const row=el('div','ae-row',null,advanced);
  const pid=el('input',null,null,row,{type:'text','aria-label':'Player ID','placeholder':'Player ID (native or custom)'});pid.value=selectedId;
  el('button','ae-btn','LOAD PLAYER',row,{type:'button',onClick:()=>{selectedId=String(pid.value||'').trim();if(!selectedId){statusText='Enter a player ID first.';render();return;}statusText='Loaded '+selectedId+'.';render();}});
  el('button','ae-btn','SETTINGS',row,{type:'button',onClick:()=>{try{root.RBUAbilitySettings?.toggle?.();}catch(_){}}});
  el('button','ae-btn','RESET PLAYER',row,{type:'button',onClick:()=>{if(!selectedId){statusText='Load a player first.';render();return;}const r=a?.resetPlayer?.(selectedId)||{ok:false,error:'unavailable'};statusText=r.ok?('Removed '+r.removed+' assigned abilities for '+selectedId+'.'):('Reset failed: '+(r.error||'unknown'));render();}});
  if(statusText)el('div','ae-status',statusText,body,{role:'status'});
  const tabs=el('div','ae-tabs',null,body,{role:'tablist','aria-label':'Player card and editor tabs'});
  const names=[['overview','OVERVIEW'],['attributes','ATTRIBUTES'],['abilities','ABILITIES'],['development','DEVELOPMENT'],['health','HEALTH'],['editor','EDITOR'],['pack','PACK']];
  for(const [id,label] of names){const b=el('button','ae-btn',label,tabs,{type:'button',role:'tab','aria-pressed':String(tab===id),onClick:()=>{tab=id;render();panel?.querySelector?.('.ae-tabs')?.scrollIntoView?.({block:'start'});}});}
  const content=el('div','ae-content',null,body);
  const card=currentCard(),ident=card?.ident,prof=card?.prof;
  if(!a){
   el('p',null,'Abilities module is still loading. Try again shortly.',content);return true;
  }
  if(tab==='overview'){
   if(!selectedId){el('p',null,'Load a player ID to view the player card. Native player IDs, auto-assigned IDs and custom player IDs are supported.',content);return true;}
   if(!ident){el('p',null,'No player identity is available for this ID yet. Load the player from a roster or profile first.',content);return true;}
   const c=el('div','ae-card',null,content);
   el('div','ae-name',(ident.name||'PLAYER')+' · #'+(ident.position||'--'),c);
   el('div','ae-sub','OVERALL '+ident.overall+' / CAP '+(ident.overallCap??'--')+' · '+(prof.designation||'ROLE PLAYER'),c);
   for(const [k,v] of [['ARCHETYPE',ident.archetype],['TENDENCY',ident.tendencyName],['DEVELOPMENT',ident.devTraitName],['PERSONALITY',ident.personalityName],['CONFIDENCE',ident.confidence],['FATIGUE',ident.fatigue+'%'],['ACTIVE ABILITIES',prof.abilities.length],['GAMEBREAKER',prof.gamebreaker?prof.gamebreaker.label+(prof.gamebreaker.active?' (ACTIVE)':' ('+prof.gamebreaker.progress+'/'+prof.gamebreaker.target+')'):'None']])el('div','ae-stat',null,c).append(el('span',null,k),el('span',null,String(v)));
   if(ident.tendencyDescription)el('p','ae-desc',ident.tendencyDescription,c);
  }else if(tab==='attributes'){
   if(!ident){el('p',null,'Load a player to view attributes and skill caps.',content);return true;}
   el('h2',null,'PHYSICAL ATTRIBUTES',content);
   for(const x of ident.physical)el('div','ae-stat',null,content).append(el('span',null,x.name+' '+x.value),el('span',null,'CAP '+x.cap));
   el('h2',null,'MENTAL ATTRIBUTES',content);
   for(const x of ident.mental)el('div','ae-stat',null,content).append(el('span',null,x.name+' '+x.value),el('span',null,'CAP '+x.cap));
   el('p','ae-sub','Overall skill cap: '+(ident.skillCaps?.overall??ident.overallCap)+'. Caps are player-specific; full cap enforcement in native progression is still pending.',content);
  }else if(tab==='abilities'){
   if(selectedId&&ident)picker(content,selectedId,ident,prof);
   if(!selectedId){el('p',null,'Load a player to view assigned abilities and Gamebreaker progress.',content);return true;}
   if(prof.gamebreaker){
    const g=prof.gamebreaker;const box=el('div','ae-gb'+(g.active?' active':''),null,content);
    el('div','ae-name','X-FACTOR · '+g.label.toUpperCase(),box);
    el('div','ae-sub',(g.active?'ACTIVE':'ACTIVATION '+g.progress+'/'+g.target)+' · '+g.rule.effect,box);
    el('div','ae-desc','Activation: '+g.requirement,box);el('div','ae-desc','Deactivation: '+g.lossText,box);
   }
   for(const x of prof.abilities){
    const rowBox=el('div','ae-ability',null,content);
    el('div',null,skillTitle(x.ability),rowBox);el('div','ae-tier',(x.tierLabel||String(x.tier||'').toUpperCase())+(x.rating!=null?' · '+x.rating:''),rowBox);
    el('div','ae-desc',x.description||'',rowBox);
   }
   if(!prof.abilities.length)el('p',null,'No assigned abilities yet. Use the Editor tab to assign one, or load a native roster player.',content);
  }else if(tab==='development'){
   if(!ident){el('p',null,'Load a player to view development information.',content);return true;}
   const c=el('div','ae-card',null,content);el('div','ae-name','DEVELOPMENT · '+ident.devTraitName.toUpperCase(),c);
   el('div','ae-stat',null,c).append(el('span',null,'GROWTH MULTIPLIER'),el('span',null,Number(ident.devTraitGrowth||1).toFixed(2)+'x'));
   el('div','ae-stat',null,c).append(el('span',null,'OVERALL CAP'),el('span',null,String(ident.overallCap)));
   el('div','ae-stat',null,c).append(el('span',null,'CURRENT OVERALL'),el('span',null,String(ident.overall)));
   el('div','ae-stat',null,c).append(el('span',null,'PERSONALITY'),el('span',null,ident.personalityName));
   el('p','ae-desc','Development traits scale the match XP modifier; full progression trees are still pending. They do not raise current performance directly. Quick Learner and Film Room Expert add development XP.',c);
  }else if(tab==='health'){
   if(!ident){el('p',null,'Load a player to view health and confidence.',content);return true;}
   const c=el('div','ae-card',null,content);el('div','ae-name','HEALTH & CONFIDENCE',c);
   el('div','ae-stat',null,c).append(el('span',null,'CONFIDENCE'),el('span',null,String(ident.confidence)+' / 99'));
   el('div','ae-stat',null,c).append(el('span',null,'FATIGUE FROM WORKLOAD'),el('span',null,ident.fatigue+'%'));
   el('div','ae-stat',null,c).append(el('span',null,'RESILIENCE'),el('span',null,String(ident.mental.find(m=>m.id==='resilience')?.value??'--')));
   el('div','ae-stat',null,c).append(el('span',null,'RECOVERY'),el('span',null,String(ident.physical.find(p=>p.id==='recovery')?.value??'--')));
   el('p','ae-desc','Confidence, momentum and workload update from match events; match fatigue resets between matches. Wear and Tear and Player Confidence can be disabled in Settings.',c);
  }else if(tab==='editor'){
   if(!selectedId){el('p',null,'Enter and load a player ID before assigning abilities.',content);return true;}
   el('h2',null,'ASSIGN ABILITY TO '+selectedId,content);
   const addRow=el('div','ae-row',null,content);
   const list=a.abilities().map(id=>{const d=reg()?.get?.(id);return [id,(d?.name||id).toUpperCase()+' ['+(d?.category||'physical').toUpperCase()+']'];});list.sort((x,y)=>x[1].localeCompare(y[1]));
   const ab=el('select',null,null,addRow,{type:'button','aria-label':'Ability'});options(ab,list,list[0]?.[0]||'');
   const tierSel=el('select',null,null,addRow,{'aria-label':'Tier'});options(tierSel,[['bronze','BRONZE'],['silver','SILVER'],['gold','GOLD'],['platinum','PLATINUM'],['gamebreaker','GAMEBREAKER']],'bronze');
   const rating=el('input',null,null,addRow,{type:'number','aria-label':'Rating','min':'1','max':'99'});rating.value='85';
   const nameInput=el('input',null,null,addRow,{type:'text','aria-label':'Custom display name','placeholder':'Optional display name'});nameInput.value='';
   el('button','ae-btn','ASSIGN ABILITY',addRow,{type:'button',onClick:()=>{
    const ability=String(ab.value||'');const rv=Number(rating.value);if(!ability){statusText='Choose an ability.';render();return;}
    const info=reg()?.get?.(ability)||a.info(ability);const nm=String(nameInput.value||'').trim()||info.name||ability;
    const r=a.add({id:'editor:'+Date.now()+':'+(++seq),name:nm,playerId:selectedId,ability,tier:String(tierSel.value||'bronze'),rating:rv});
    statusText=r.ok?('Assigned '+nm+' ('+String(tierSel.value).toUpperCase()+') to '+selectedId+'.'):('Could not assign: '+(r.error||'invalid'));render();
   }});
   el('h2',null,'CURRENT ASSIGNMENTS',content);
   const mine=a.list().filter(x=>String(x.playerId)===selectedId);
   for(const item of mine){
    const rr=el('div','ae-ability',null,content);
    el('div',null,item.name+' · '+item.ability,rr);
    const er=el('div','ae-row',null,rr);
    const ts=el('select',null,null,er,{'aria-label':'Tier for '+item.ability});options(ts,[['bronze','BRONZE'],['silver','SILVER'],['gold','GOLD'],['platinum','PLATINUM'],['gamebreaker','GAMEBREAKER']],item.tier||'bronze');
    ts.addEventListener('change',()=>{const u=a.update(item.id,{tier:ts.value});statusText=u.ok?('Tier updated to '+String(ts.value).toUpperCase()+'.'):('Update failed: '+(u.error||'invalid'));render();});
    el('button','ae-btn','REMOVE',er,{type:'button',onClick:()=>{const r=a.remove(item.id);statusText=r.ok?'Ability removed.':('Remove failed: '+(r.error||'invalid'));render();}});
   }
   if(!mine.length)el('p',null,'This player has no saved assignments.',content);
  }else if(tab==='pack'){
   el('p','ae-desc','Packs are JSON only. Import replaces saved assignments after strict validation. Unknown abilities, invalid tiers, oversized entries, duplicate IDs and unsafe keys are rejected.',content);
   const ta=el('textarea',null,null,content,{'aria-label':'Ability pack JSON'});ta.value=JSON.stringify(a.exportPack(),null,2);
   const pr=el('div','ae-row',null,content);
   el('button','ae-btn','REFRESH EXPORT',pr,{type:'button',onClick:()=>{statusText='Export refreshed ('+a.exportPack().abilities.length+' entries).';render();}});
   el('button','ae-btn','IMPORT PACK',pr,{type:'button',onClick:()=>{const r=a.importPack(String(ta.value||''));statusText=r.ok?('Imported '+r.imported+' abilities.'):('Import rejected: '+(r.error||'invalid'));render();}});
   el('button','ae-btn','EXPORT ALL TO JSON',pr,{type:'button',onClick:()=>{const out=JSON.stringify(a.exportPack());statusText='Exported '+a.list().length+' saved abilities. Copy the JSON above.';render();}});
  }
  const foot=el('div','ae-foot','PIXEL UI · LOCAL SAVE ONLY · ONLINE EXCLUDES ABILITY MODIFIERS',shell);
  return true;
 }
 function show(opts={}){const d=root.document;if(!d?.body)return false;close();teamIndex=-1;nfl=null;source=opts?.roster||null;finish=opts?.onClose;selectedId=opts?.id||'';tab=selectedId?'abilities':'overview';statusText='';css();const p=panel=d.createElement('dialog');p.id=TAG;p.addEventListener('cancel',()=>close());p.setAttribute('aria-label','Abilities editor and player card');for(const key of ['keydown','keyup','pointerdown','pointerup','touchstart','touchend'])p.addEventListener(key,e=>e.stopPropagation());d.body.appendChild(p);try{if(p.showModal)p.showModal();}catch(_){}const result=render();if(opts.id)p.querySelector?.('.ae-tabs')?.scrollIntoView?.({block:'start'});return result;}
 function toggle(){return panel?close():show();}
 function loadPlayer(id){selectedId=String(id??'').trim();tab='overview';return render();}
 root.RBUAbilityEditor={show,close,toggle,render,loadPlayer,status:()=>statusText,tab:()=>tab,playerId:()=>selectedId};
})(typeof window!=='undefined'?window:globalThis);

