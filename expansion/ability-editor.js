/* Abilities & Gamebreakers editor and player card. Uses only validated data
   APIs. Imported packs are parsed as JSON; no code is executed. */
(function(root){
 'use strict';
 if(root.RBUAbilityEditor)return;
 const TAG='rbe-ability-editor';
 let panel=null,statusText='',selectedId='',tab='overview',seq=0;
 const api=()=>root.RBUPlayerAbilities||null;
 const reg=()=>root.RBUAbilityRegistry||null;
 function close(){if(!panel)return false;const old=panel;panel=null;try{old.remove();}catch(_){}return true;}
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
 function rosterPanel(body,a){
  const s=root.RBUAbilitySettings?.get?.()||{};
  const off=['enabled','indicators','gamebreakers'].filter(k=>s[k]===false);
  const practice=root.RBEPracticeMode?.active?.()||root.RBC27CareerStart?.practice?.();
  const online=root.RBC27?.online?.();
  const box=el('div','ae-ability',null,body);
  el('div','ae-name','X-FACTORS & SUPERSTARS',box);
  el('div','ae-sub','White X • ready to charge   /   Red X • active   /   Gold star • Superstar',box);
  if(online)el('p',null,'Online play disables ability effects and markers.',box);
  else if(off.length||(practice&&!s.practiceAbilities)){
   el('p',null,'Disabled: '+off.concat(practice&&!s.practiceAbilities?['practice abilities']:[]).join(', '),box);
   el('button','ae-btn','ENABLE X-FACTORS & MARKERS',box,{type:'button',onClick:()=>{
    const result=root.RBUAbilitySettings?.set?.({enabled:true,gamebreakers:true,indicators:true,...(practice?{practiceAbilities:true}:{})});
    statusText=result?.persisted?'Settings saved.':'Settings could not be saved on this device.';render();
   }});
  }
  const players=[];
  try{
   const c=root.RBC27?.controller?.(),m=root.RBC27?.master?.();
   const lists=c?.gmlteam_roster||[m?.gmlroster];
   for(const list of lists){
    if(list==null||list===-4)continue;
    const size=Math.min(100,root.ds_list_size?.(list)||0);
    for(let i=0;i<size;i++){
     const map=root.ds_list_find_value(list,i);
     const p={gmlpmap:map},id=a.nativePlayerId(p);
     if(!id)continue;
     const profile=a.nativeProfile(p);
     if(!profile)continue;
     const name=['fname','lname'].map(k=>root.ds_map_find_value(map,k)).join(' ');
     const rank=profile.gamebreaker?2:profile.designation==='SUPERSTAR'?1:0;
     players.push({id,rank,label:(rank===2?'X-FACTOR • ':rank?'SUPERSTAR • ':'')+name});
    }
   }
  }catch(_){el('p',null,'Roster unavailable this week.',box);}
  if(!players.length){el('p','ae-sub','Open X-FACTORS from your Coach Mode dashboard to see your roster.',box);return;}
  players.sort((x,y)=>y.rank-x.rank);
  const count=rank=>players.filter(p=>p.rank===rank).length;
  el('div','ae-sub',count(2)+' X-Factors • '+count(1)+' Superstars • '+players.length+' players',box);
  if(!count(2))el('p','ae-sub','No X-Factors assigned. Automatic X-Factors need an eligible Platinum ability rated 95 or higher.',box);
  const pick=el('select',null,null,box,{'aria-label':'Team roster'});
  pick.style.maxWidth='100%';
  options(pick,players.map(p=>[p.id,p.label]),players.some(p=>p.id===selectedId)?selectedId:players[0].id);
  el('button','ae-btn','VIEW ABILITIES',box,{type:'button',onClick:()=>{selectedId=pick.value;tab='abilities';statusText='';render();}});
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
  const title=el('div',null,null,head);el('div','ae-kicker','PLAYER IDENTITY / FOOTBALL INTELLIGENCE',title);el('h1',null,'ABILITIES & GAMEBREAKERS',title);
  el('button','ae-btn','CLOSE',head,{type:'button','aria-label':'Close abilities editor',onClick:close});
  const body=el('div','ae-body',null,shell);
  if(a)rosterPanel(body,a);
  const row=el('div','ae-row',null,body);
  const pid=el('input',null,null,row,{type:'text','aria-label':'Player ID','placeholder':'Player ID (native or custom)'});pid.value=selectedId;
  el('button','ae-btn','LOAD PLAYER',row,{type:'button',onClick:()=>{selectedId=String(pid.value||'').trim();if(!selectedId){statusText='Enter a player ID first.';render();return;}statusText='Loaded '+selectedId+'.';render();}});
  el('button','ae-btn','SETTINGS',row,{type:'button',onClick:()=>{try{root.RBUAbilitySettings?.toggle?.();}catch(_){}}});
  el('button','ae-btn','RESET PLAYER',row,{type:'button',onClick:()=>{if(!selectedId){statusText='Load a player first.';render();return;}const r=a?.resetPlayer?.(selectedId)||{ok:false,error:'unavailable'};statusText=r.ok?('Removed '+r.removed+' assigned abilities for '+selectedId+'.'):('Reset failed: '+(r.error||'unknown'));render();}});
  if(statusText)el('div','ae-status',statusText,body,{role:'status'});
  const tabs=el('div','ae-tabs',null,body,{role:'tablist','aria-label':'Player card and editor tabs'});
  const names=[['overview','OVERVIEW'],['attributes','ATTRIBUTES'],['abilities','ABILITIES'],['development','DEVELOPMENT'],['health','HEALTH'],['editor','EDITOR'],['pack','PACK']];
  for(const [id,label] of names){const b=el('button','ae-btn',label,tabs,{type:'button',role:'tab','aria-pressed':String(tab===id),onClick:()=>{tab=id;render();}});}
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
   if(!selectedId){el('p',null,'Load a player to view assigned abilities and Gamebreaker progress.',content);return true;}
   if(prof.gamebreaker){
    const g=prof.gamebreaker;const box=el('div','ae-gb'+(g.active?' active':''),null,content);
    el('div','ae-name','X-FACTOR · '+g.label.toUpperCase(),box);
    el('div','ae-sub',(g.active?'ACTIVE':'ACTIVATION '+g.progress+'/'+g.target)+' · '+g.rule.effect,box);
    el('div','ae-desc','Activation: '+g.requirement,box);el('div','ae-desc','Deactivation: '+g.lossText,box);
   }
   for(const x of prof.abilities){
    const rowBox=el('div','ae-ability',null,content);
    el('div',null,x.name+' · '+x.ability,rowBox);el('div','ae-tier',(x.tierLabel||String(x.tier||'').toUpperCase())+(x.rating!=null?' · '+x.rating:''),rowBox);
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
 function show(){const d=root.document;if(!d?.body)return false;close();css();const p=panel=d.createElement('dialog');p.id=TAG;p.setAttribute('aria-label','Abilities editor and player card');d.body.appendChild(p);try{if(p.showModal)p.showModal();}catch(_){}return render();}
 function toggle(){return panel?close():show();}
 function loadPlayer(id){selectedId=String(id??'').trim();tab='overview';return render();}
 root.RBUAbilityEditor={show,close,toggle,render,loadPlayer,status:()=>statusText,tab:()=>tab,playerId:()=>selectedId};
})(typeof window!=='undefined'?window:globalThis);

