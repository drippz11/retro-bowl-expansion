/* Practice Mode. Uses the existing Retro Bowl exhibition engine, which does not
   affect franchise records, stats or schedules. Situation changes modify the
   live exhibition controller. */
(function(root){
 'use strict';
 if(root.RBEPracticeMode)return;
 const doc=root.document;
 const STORAGE_KEY='rbe_practice_sessions';
 const PRACTICE_FLAG='rbe_practice_mode';
 let panel=null,sessions=0,pauseButton=null,pauseDialog=null,repeatTimer=null,lastState=0,pendingRepeat=false,originalSituation=null,sandboxJob=null,practiceActive=false,practicePending=0,practiceFixture=null,indoorPending=false,practiceDifficulty=null;
 const DIFFICULTY_LEVELS=[[1,'FRESHMAN'],[2,'VARSITY'],[3,'ALL-AMERICAN'],[4,'HEISMAN'],[5,'PROFESSIONAL']];
 try{sessions=Number(root.localStorage?.getItem(STORAGE_KEY)||0)||0;}catch(_){sessions=0;}
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_practice_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function difficultySetting(){try{const n=Number(root.RBC27Difficulty?.setting?.());return n>=1&&n<=5?n:4;}catch(_){return 4;}}
 function difficultyLabel(n){const hit=DIFFICULTY_LEVELS.find(x=>x[0]===Number(n));return hit?hit[1]:'HEISMAN';}
 function difficultyOptions(selected){return DIFFICULTY_LEVELS.map(([n,label])=>`<option value="${n}" ${Number(selected)===n?'selected':''}>${label}</option>`).join('');}
 function setPracticeDifficulty(value){const d=root.RBC27Difficulty,n=Number(value);if(!d||typeof d.set!=='function'||!DIFFICULTY_LEVELS.some(x=>x[0]===n))return false;try{return d.set(n)!==false;}catch(_){return false;}}
 function css(){if(doc.getElementById('rbe-practice-css'))return;const st=doc.createElement('style');st.id='rbe-practice-css';st.textContent=`
dialog.rbe-practice{position:fixed;inset:0;margin:0;width:100%;height:100%;max-width:none;max-height:none;padding:0;background:repeating-linear-gradient(90deg,rgba(255,255,255,.035) 0 2px,transparent 2px 120px),linear-gradient(180deg,#16311f,#0b1f14);color:#f4f1e5;border:0;overflow:auto;font:15px system-ui,sans-serif;text-align:left}
.rbe-practice [hidden]{display:none!important}.rbe-practice *{box-sizing:border-box}.rbe-practice h1,.rbe-practice h2,.rbe-practice button{font-family:RBUBoot,monospace}
.rbe-practice .shell{max-width:760px;margin:auto;padding:clamp(15px,3vw,40px);min-height:100%;display:flex;flex-direction:column;gap:14px}
.rbe-practice header{border-bottom:2px solid #a9b6ca;padding-bottom:12px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
.rbe-practice h1{font-size:clamp(18px,3vw,28px);margin:6px 0 0;color:#fff}
.rbe-practice p{margin:6px 0;color:#cfd8e6;line-height:1.5}
.rbe-practice button{background:#253b5b;border:2px solid #c7d1e0;box-shadow:inset 2px 2px #5a708b,0 3px #0b1424;color:#fff;padding:10px 14px;min-height:40px;cursor:pointer;font-size:11px}
.rbe-practice button:hover,.rbe-practice button:focus-visible{outline:2px solid #f4d28d;outline-offset:2px}
.rbe-practice .primary{background:#f0cc82;border-color:#fff3cc;color:#142033}
.rbe-practice .note{border-left:4px solid #ffb45e;background:#3b2518;padding:8px 10px;color:#ffe2b7;font-size:12px}
.rbe-practice-menu{position:fixed;right:12px;bottom:12px;z-index:2147483000}
.rbe-practice-menu button{background:#f0cc82;border:2px solid #fff3cc;color:#142033;padding:10px 14px;font:11px RBUBoot,monospace;cursor:pointer}
.rbe-practice-dialog{position:fixed;inset:auto 12px 56px auto;width:min(360px,calc(100vw - 24px));max-height:70vh;overflow:auto;background:#101820;color:#f4f1e5;border:2px solid #a9b6ca;padding:12px;z-index:2147483001;font:13px system-ui,sans-serif}
.rbe-practice-dialog label{display:block;margin:8px 0 4px;font-size:12px}
.rbe-practice-dialog input,.rbe-practice-dialog select{width:100%;padding:6px;border:1px solid #64748b;background:#11182a;color:#fff}
`;doc.head.appendChild(st);}
 function close(){waiting=null;if(!panel)return;const old=panel;panel=null;try{if(old.open)old.close();}catch(_){}old.remove?.();}
 function native(row){
  if(root.RBC27?.online?.())return false;
  try{
   const menu=doc.getElementById('rbm');
   const tile=menu?.querySelector?.('[data-row="'+row+'"]');
   const direct=doc.getElementById('rbh-play-exhibition');
   const target=tile&&!tile.disabled?tile:direct;
   if(!target||target.disabled||typeof target.click!=='function')return false;
   target.click();close();return true;
  }catch(_){return false;}
 }
 let waiting=null;
 function startFromMenu(note,sc=null){
  if(waiting)return;
  if(practiceDifficulty!=null&&root.RBC27Difficulty&&typeof root.RBC27Difficulty.set==='function'&&!setPracticeDifficulty(practiceDifficulty)){note.textContent='Could not apply the selected practice difficulty.';return;}
  waiting={note,sc,deadline:Date.now()+30000,owner:panel};
  note.textContent='Waiting for Exhibition to finish loading…';
  tryStart();
 }
 function tryStart(){
  const job=waiting;if(!job)return;
  if(!panel||panel!==job.owner){waiting=null;return;}
  const {note,sc}=job;
  if(root.RBC27?.online?.()||Date.now()>job.deadline){
   waiting=null;note.textContent='Open Practice from the offline main menu. Tap again to retry.';return;
  }
  if(root.RBC27Home?.state?.ready===false)return;
  const hub=root.RBEFeatureHub;
  if(sc&&!hub?.prepareMoment?.(sc)){waiting=null;note.textContent='Historic setup is unavailable.';return;}
  if(!sc)root.RBUExhibitionYearUI?.cancelMoment?.();
  if(fixture()&&root.room_get_name?.(root.g_pBuiltIn?.get_current_room?.())==='rm_exhibition'){
   close();launchPractice();waiting=null;return;
  }
  if(native(3)){launchPractice();waiting=null;return;}
  if(sc)hub.cancelPreview?.();
  note.textContent='Exhibition is not available yet. Retrying for up to 30 seconds. Close to cancel.';
 }
 function fixture(){const g=root.global;return g?.gmlexhibition&&g.rbCollegeExhibition?(g.rbCollegeExhibitionSnapshot||g.gmlexh_fix):null;}
 function sandboxActive(){try{return !!fixture()&&!root.RBC27?.online?.()&&!!root.RBC27?.controller?.()?.rbExpansionSandbox;}catch(_){return false;}}
 function active(){return sandboxActive()||(practiceActive&&!!fixture()&&practiceFixture===fixture()&&!root.RBC27?.online?.());}
 function venueActive(){return !!fixture()&&(active()||!!(sandboxJob?.phase==='launching'&&sandboxJob.fixture===fixture()));}
 function launchSandbox(){
  if(fixture()||root.RBC27?.online?.())return false;
  root.RBUExhibitionYearUI?.cancelMoment?.();
  sandboxJob={phase:'setup',deadline:Date.now()+15000};
  if(!native(3)){sandboxJob=null;return false;}
  return true;
 }
 function tickSandbox(){
  const job=sandboxJob;if(!job)return;
  if(Date.now()>job.deadline){sandboxJob=null;return;}
  if(job.phase!=='setup'){if(job.fixture!==fixture())sandboxJob=null;return;}
  try{
   const R=root.RBC27,g=root.global,m=R?.master?.(),fix=fixture();
   if(!fix||!m||R.online()||root.room_get_name(root.g_pBuiltIn.get_current_room())!=='rm_exhibition')return;
   const ids=['away_team','home_team'].map(k=>Number(root.ds_map_find_value(g.gmlexh_fix,k)));
   if(ids.some(id=>!Number.isSafeInteger(id)||id<0)||ids[0]===ids[1])return;
   if(typeof root.gml_Script_btn_click_Exhibition_Play!=='function'||typeof root.gml_Script_s_set_up_uniforms_exhibition!=='function')throw Error('Native Play unavailable');
   root.gml_Script_s_set_up_uniforms_exhibition(m,m);
   if(!m.gmlteam||ids.some((id,i)=>Number(root.ds_map_find_value(m.gmlteam[i],'uid'))!==id))return;
   const roster=root.RBUExhibitionYearUI?.loadSelected?.();
   if(!roster?.ok)return;
   m.gmlplayerteamindex=0;
   job.fixture=fix;job.ids=ids;job.phase='launching';
   root.gml_Script_btn_click_Exhibition_Play(m,m);
  }catch(e){sandboxJob=null;}
 }
 function beginSandbox(c){
  const job=sandboxJob;
  if(job?.phase!=='launching'||job.fixture!==fixture()||root.RBC27?.online?.())return false;
  if(!c?.gmlteam||!job.ids.every((id,i)=>Number(root.ds_map_find_value(c.gmlteam[i],'uid'))===id)){sandboxJob=null;return false;}
  sandboxJob=null;
  if(practiceDifficulty!=null)setPracticeDifficulty(practiceDifficulty);
  c.rbExpansionSandbox=true;
  c.gmlpossession=0;c.gmldown=1;c.gmlyards=10;c.gmlscrimmage=-25;
  c.gmlbtn_kickoff=-1;c.gmlcomm_txt='';c.gmlstate=2;c.gmlcomm_stage=3;c.gmlphase=0;c.gmlcomm_proceed=false;c.gmlkicking=0;
  sessions++;try{storage()?.setItem(STORAGE_KEY,String(sessions));}catch(_){}
  return true;
 }
 function launchPractice(indoor=false){if(practiceDifficulty!=null)setPracticeDifficulty(practiceDifficulty);practicePending=Date.now()+15000;indoorPending=indoor;practiceFixture=fixture()||null;practiceActive=!!practiceFixture||indoor;sessions+=1;try{storage()?.setItem(STORAGE_KEY,String(sessions));}catch(_){}}
 function exitPractice(){
  if(!active()||!fixture()||root.RBC27?.online?.())return {ok:false,error:'practice-not-active'};
  const c=root.RBC27?.controller?.();
  if(!c||typeof root.gml_Script_btn_response_quit_exhibition_confirm!=='function')return {ok:false,error:'native-exit-unavailable'};
  try{
   root.gml_Script_btn_response_quit_exhibition_confirm(c,c);
   try{root.RBUPlayerAbilities?.endMatch?.();}catch(_){}
   c.rbExpansionSandbox=false;sandboxJob=null;endSession();return {ok:true};
  }catch(e){return {ok:false,error:String(e?.message||e)};}
 }
 function applySituation(input){
  if(!active()||root.RBC27?.online?.()||(!root.global?.gmlexhibition&&!root.global?.gmlgamepractice&&!sandboxActive()))return {ok:false,error:'practice-not-active'};
  const api=root.RBUPracticeSettings; if(!api)return {ok:false,error:'settings-unavailable'};
  const value=api.validateSettings(input||api.get()); if(!value)return {ok:false,error:'invalid-settings'};
  const controller=root.RBC27?.controller?.(); if(!controller)return {ok:false,error:'no-controller'};
  if(Number(controller.gmlstate)!==2||controller.gmlrunning_play||Number(controller.gmlkicking)!==0)return {ok:false,error:'wait-for-next-formation'};
  if(typeof root.gml_Script_s_set_up_play!=='function')return {ok:false,error:'formation-unavailable'};
  try{
   controller.gmldown=value.down;
   controller.gmlyards=value.distance;
   controller.gmlscrimmage=value.ballPosition-50;
   controller.gmlpossession=value.possession;
   controller.gmlquarter=value.quarter;
   controller.gmlminutes=value.minutes;
   controller.gmlseconds=value.seconds;
   if(Array.isArray(controller.gmlteam_score)){controller.gmlteam_score[0]=value.scoreAway;controller.gmlteam_score[1]=value.scoreHome;}
   controller.gmltimeouts=value.timeouts;controller.gmltimeouts_p2=value.timeouts;
   root.gml_Script_s_set_up_play(controller,controller,true);
   originalSituation=Object.assign({},value);
   api.set(value);
   return {ok:true};
  }catch(e){return {ok:false,error:String(e&&e.message?e.message:e)};}
 }
 function repeatPlay(){if(originalSituation)return applySituation(originalSituation);}
 function resetPractice(){originalSituation=null;return applySituation(root.RBUPracticeSettings.get());}
 function openPauseDialog(){
  if(pauseDialog)return;
  const d=pauseDialog=doc.createElement('div');d.className='rbe-practice-dialog';
  const settings=root.RBUPracticeSettings.get();
  const abilitySettings=root.RBUAbilitySettings?.get?.()||{};
  const diff=difficultySetting();
  d.innerHTML=`<strong>PRACTICE MENU</strong>
<label>Difficulty<select id="rbe-pm-difficulty">${difficultyOptions(diff)}</select></label>
<label>Down<select id="rbe-pm-down">${[1,2,3,4].map(n=>`<option value="${n}" ${settings.down===n?'selected':''}>${n}</option>`).join('')}</select></label>
<label>Distance<input id="rbe-pm-distance" type="number" min="1" max="99" value="${settings.distance}"></label>
<label>Ball position (0-100)<input id="rbe-pm-ball" type="number" min="0" max="100" value="${settings.ballPosition}"></label>
<label>Hash (saved preference; on-field placement not supported yet)<select id="rbe-pm-hash">${['left','middle','right'].map(v=>`<option value="${v}" ${settings.hash===v?'selected':''}>${v}</option>`).join('')}</select></label>
<label>Possession<select id="rbe-pm-possession"><option value="0" ${settings.possession===0?'selected':''}>Away</option><option value="1" ${settings.possession===1?'selected':''}>Home</option></select></label>
<label>Quarter<input id="rbe-pm-quarter" type="number" min="1" max="10" value="${settings.quarter}"></label>
<label>Minutes<input id="rbe-pm-minutes" type="number" min="0" max="59" value="${settings.minutes}"></label>
<label>Seconds<input id="rbe-pm-seconds" type="number" min="0" max="59" value="${settings.seconds}"></label>
<label>Score away<input id="rbe-pm-score-away" type="number" min="0" max="999" value="${settings.scoreAway}"></label>
<label>Score home<input id="rbe-pm-score-home" type="number" min="0" max="999" value="${settings.scoreHome}"></label>
<label>Timeouts<input id="rbe-pm-timeouts" type="number" min="0" max="3" value="${settings.timeouts}"></label>
<label>Defense (saved preference; no-defense and stationary not supported yet)<select id="rbe-pm-defense"><option value="active" ${settings.defense==='active'?'selected':''}>Active</option><option value="stationary" ${settings.defense==='stationary'?'selected':''}>Stationary</option><option value="none" ${settings.defense==='none'?'selected':''}>No defense</option></select></label>
<label><input id="rbe-pm-auto" type="checkbox" ${settings.autoReset?'checked':''}> Automatic reset</label>
<label><input id="rbe-pm-abilities" type="checkbox" ${abilitySettings.practiceAbilities?'checked':''}> Test abilities and Gamebreakers in practice (match-scoped; no franchise progress saved)</label>
<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
<button id="rbe-pm-apply">APPLY SITUATION</button>
<button id="rbe-pm-repeat">REPEAT LAST PLAY</button>
<button id="rbe-pm-reset">RESET PRACTICE</button>
<button id="rbe-pm-gb-reset">RESET GAMEBREAKER PROGRESS</button>
<button id="rbe-pm-close">CLOSE MENU</button>
<button id="rbe-pm-exit">EXIT PRACTICE</button>
</div><p id="rbe-pm-status" role="status"></p>`;
  const blockEvent=(e)=>{if(!d.contains(e.target)) {e.stopPropagation();e.stopImmediatePropagation();}};
  const blockKeys=(e)=>{if(!d.contains(e.target)) {e.stopPropagation();e.stopImmediatePropagation();}};
  // Stop game hotkeys on the bubble path without blocking browser editing.
  for(const ev of ['keydown','keyup','keypress','pointerdown','pointerup','mousedown','mouseup','click','touchstart','touchend'])d.addEventListener(ev,e=>e.stopPropagation());
  doc.addEventListener('keydown',blockKeys,true);
  doc.addEventListener('keyup',blockKeys,true);
  doc.addEventListener('keypress',blockKeys,true);
  doc.addEventListener('pointerdown',blockEvent,true);
  doc.addEventListener('pointerup',blockEvent,true);
  doc.addEventListener('mousedown',blockEvent,true);
  doc.addEventListener('mouseup',blockEvent,true);
  // store cleanup
  d._rbeCleanup=()=>{doc.removeEventListener('keydown',blockKeys,true);doc.removeEventListener('keyup',blockKeys,true);doc.removeEventListener('keypress',blockKeys,true);doc.removeEventListener('pointerdown',blockEvent,true);doc.removeEventListener('pointerup',blockEvent,true);doc.removeEventListener('mousedown',blockEvent,true);doc.removeEventListener('mouseup',blockEvent,true);};
  doc.body.appendChild(d);
  const read=()=>({
   down:Number(d.querySelector('#rbe-pm-down').value),
   distance:Number(d.querySelector('#rbe-pm-distance').value),
   ballPosition:Number(d.querySelector('#rbe-pm-ball').value),
   hash:d.querySelector('#rbe-pm-hash').value,
   possession:Number(d.querySelector('#rbe-pm-possession').value),
   quarter:Number(d.querySelector('#rbe-pm-quarter').value),
   minutes:Number(d.querySelector('#rbe-pm-minutes').value),
   seconds:Number(d.querySelector('#rbe-pm-seconds').value),
   scoreAway:Number(d.querySelector('#rbe-pm-score-away').value),
   scoreHome:Number(d.querySelector('#rbe-pm-score-home').value),
   timeouts:Number(d.querySelector('#rbe-pm-timeouts').value),
   defense:d.querySelector('#rbe-pm-defense').value,
   autoReset:d.querySelector('#rbe-pm-auto').checked
  });
  const report=r=>{d.querySelector('#rbe-pm-status').textContent=r?.ok?'Situation applied. Hash and defense choices are preferences only.':('Could not apply: '+(r?.error||'No previous practice play'));};
  d.querySelector('#rbe-pm-difficulty').onchange=(e)=>{
   const n=Number(e.target.value),ok=setPracticeDifficulty(n);
   if(ok)practiceDifficulty=n;
   d.querySelector('#rbe-pm-status').textContent=ok?('Difficulty set to '+difficultyLabel(n)+'. It applies from the next play.'):'Could not change difficulty.';
  };
  d.querySelector('#rbe-pm-apply').onclick=()=>report(applySituation(read()));
  d.querySelector('#rbe-pm-repeat').onclick=()=>report(repeatPlay());
  d.querySelector('#rbe-pm-reset').onclick=()=>report(resetPractice());
  d.querySelector('#rbe-pm-abilities').onchange=(e)=>{
   const r=root.RBUAbilitySettings?.set?.({practiceAbilities:!!e.target.checked});
   d.querySelector('#rbe-pm-status').textContent=r?.ok?('Practice ability testing '+(e.target.checked?'ON. Abilities are match-scoped only.':'OFF. Abilities stay off in practice.')):'Could not update practice ability testing.';
   if(!e.target.checked){try{root.RBUPlayerAbilities?.endMatch?.();}catch(_){}}
  };
  d.querySelector('#rbe-pm-gb-reset').onclick=()=>{
   try{root.RBUPlayerAbilities?.endMatch?.();}catch(_){}
   d.querySelector('#rbe-pm-status').textContent='Gamebreaker progress reset for this practice session.';
  };
  d.querySelector('#rbe-pm-close').onclick=closePauseDialog;
  d.querySelector('#rbe-pm-exit').onclick=()=>{const result=exitPractice();if(!result.ok)report(result);};
 }
 function closePauseDialog(){if(pauseDialog){try{pauseDialog._rbeCleanup?.();}catch(_){}pauseDialog.remove();pauseDialog=null;}}
 function ensurePauseButton(){
  if(!active())return;
  if(pauseButton)return;
  css();
  pauseButton=doc.createElement('div');pauseButton.className='rbe-practice-menu';
  const b=doc.createElement('button');b.textContent='PRACTICE MENU';b.onclick=openPauseDialog;pauseButton.appendChild(b);
  doc.body.appendChild(pauseButton);
 }
 function removePauseButton(){if(pauseButton){pauseButton.remove();pauseButton=null;}closePauseDialog();}
 function open(){
  if(panel||!doc?.body)return false;
  css();
  const d=panel=doc.createElement('dialog');d.className='rbe-practice';d.setAttribute('aria-label','Practice Mode');
  const shell=doc.createElement('div');shell.className='shell';d.appendChild(shell);
  const head=doc.createElement('header');shell.appendChild(head);
  const t=doc.createElement('div');head.appendChild(t);
  const k=doc.createElement('div');k.textContent='PRACTICE MODE';k.style.cssText='color:#f1cb78;font-size:11px;letter-spacing:1px;font-family:RBUBoot,monospace';t.appendChild(k);
  const h=doc.createElement('h1');h.textContent='PRACTICE';t.appendChild(h);
  const back=doc.createElement('button');back.textContent='BACK';back.onclick=close;head.appendChild(back);
  const p=doc.createElement('p');p.textContent='Choose both teams and any available Away/Home roster season in Exhibition, then start practice. Pick Freshman through Professional below. Practice uses a disposable match without changing franchise records, stats or schedules.';shell.appendChild(p);
  const note=doc.createElement('div');note.className='note';note.textContent='Practice sessions so far: '+sessions+'. Down, distance, field position, score and time can be changed from the practice menu during the game.';shell.appendChild(note);
  practiceDifficulty=difficultySetting();
  const diffRow=doc.createElement('label');diffRow.style.cssText='display:block;margin:4px 0;font-size:12px;color:#ffe2b7';diffRow.textContent='Difficulty ';
  const diffSelect=doc.createElement('select');diffSelect.id='rbe-practice-difficulty';diffSelect.setAttribute('aria-label','Practice game difficulty');diffSelect.innerHTML=difficultyOptions(practiceDifficulty);
  diffSelect.onchange=()=>{practiceDifficulty=Number(diffSelect.value);const ok=setPracticeDifficulty(practiceDifficulty);note.textContent=ok?('Practice difficulty set to '+difficultyLabel(practiceDifficulty)+'. Free Practice and historic moments use these rules.'):'Could not change practice difficulty.';};
  diffRow.appendChild(diffSelect);shell.appendChild(diffRow);
  const row=doc.createElement('div');row.style.cssText='display:flex;gap:10px;flex-wrap:wrap;margin-top:8px';shell.appendChild(row);
  const free=doc.createElement('button');free.className='primary';free.textContent='FREE PRACTICE (EXHIBITION)';free.onclick=()=>startFromMenu(note);
  row.appendChild(free);
  const sandbox=doc.createElement('button');sandbox.textContent='FREE PLAY SANDBOX (INDOOR)';
  sandbox.onclick=()=>startFromMenu(note);row.appendChild(sandbox);
  const dismiss=doc.createElement('button');dismiss.textContent='CLOSE';dismiss.onclick=close;row.appendChild(dismiss);
  const scenarios=[...(root.RBUHistoricalMoments?.listCatalog?.()||[]),...(root.RBUHistoricalMoments?.driveChallenges?.()||[])];
  if(scenarios.length){
    const h2=doc.createElement('h2');h2.textContent='PRACTICE A HISTORIC MOMENT';shell.appendChild(h2);
    const p2=doc.createElement('p');p2.textContent='Select a moment to load both season lineups and its starting situation automatically. You can adjust down, distance, score and field position during practice.';shell.appendChild(p2);
    const list=doc.createElement('div');list.style.cssText='display:grid;gap:8px';shell.appendChild(list);
    scenarios.forEach(sc=>{
      const b=doc.createElement('button');b.textContent=sc.title+' ('+sc.year+')';
      b.onclick=()=>startFromMenu(note,sc);
      list.appendChild(b);
    });
  }
  d.addEventListener('cancel',e=>{e.preventDefault();close();});
  d.addEventListener('close',()=>{if(panel===d)close();});
  for(const ev of ['keydown','keyup','keypress','pointerdown','pointerup','mousedown','mouseup'])d.addEventListener(ev,e=>e.stopPropagation());
  doc.body.appendChild(d);try{d.showModal();}catch(_){close();return false;}
  return true;
 }
 function endSession(){practiceActive=false;practicePending=0;practiceFixture=null;indoorPending=false;originalSituation=null;lastState=0;pendingRepeat=false;if(repeatTimer){root.clearTimeout?.(repeatTimer);repeatTimer=null;}try{root.sessionStorage?.removeItem?.(PRACTICE_FLAG);}catch(_){}removePauseButton();}
 function update(){
  try{
   tryStart();
   const fix=fixture(),indoors=indoorPending&&Number(root.global?.gmlgamepractice)===4;
   if(root.RBC27?.online?.()){endSession();return;}
   if(practicePending&&fix&&!indoorPending){practiceFixture=fix;practiceActive=true;practicePending=0;}
   if(indoorPending&&!indoors){endSession();return;}
   if(practicePending&&Date.now()>practicePending){practicePending=0;if(!practiceActive&&!indoors){endSession();return;}}
   if(practiceActive&&!indoors&&(!practiceFixture||fix!==practiceFixture)){endSession();return;}
   if(!practiceActive&&!sandboxActive()){removePauseButton();return;}
   if(root.RBC27?.controller?.()&&root.RBUPracticeSettings)ensurePauseButton();else removePauseButton();
  const c=root.RBC27?.controller?.();
  if(c&&active()){
   const state=Number(c.gmlstate);
   const settings=root.RBUPracticeSettings.get();
   if(settings.autoReset){
    if(state!==2||c.gmlrunning_play)pendingRepeat=true;
    else if(pendingRepeat&&!Number(c.gmlkicking)){
     pendingRepeat=false;applySituation(originalSituation||settings);
    }
   }else pendingRepeat=false;
   lastState=state;
  }
  }catch(_){removePauseButton();}
 }
 root.RBEPracticeMode={open,close,canOpen:()=>!!doc?.body,sessions:()=>sessions,active,venueActive,launchSandbox,beginSandbox,applySituation,repeatPlay,resetPractice,exitPractice,activeState:()=>practiceActive};
 try{root.sessionStorage?.removeItem?.(PRACTICE_FLAG);}catch(_){}
 if(typeof root.setInterval==='function'){root.setInterval(tickSandbox,200);if(doc?.body){update();root.setInterval(update,250);}}
})(window);
