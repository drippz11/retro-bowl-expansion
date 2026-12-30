/* Historic Moments success and failure overlay.
   Shows CHALLENGE FAILED or HISTORY MADE screens with stats,
   retry and navigation options. Uses native pixel-art styling. */
(function(root){
 'use strict';
 if(!root||root.RBUHistoricMomentUI)return;
 const doc=root.document;
 let overlay=null;
 function api(){return root.RBUHistoricalMoments||null;}
 function esc(s){return String(s==null?'':s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));}
 function css(){if(doc.getElementById('rbe-hm-ui-css'))return;const st=doc.createElement('style');st.id='rbe-hm-ui-css';st.textContent=`
.rbe-hm-overlay{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:system-ui,sans-serif}
.rbe-hm-card{background:linear-gradient(145deg,#0a1428,#1a2a48);border:3px solid #a9bfe7;border-radius:12px;padding:clamp(16px,3vw,32px);max-width:520px;width:90%;color:#fff;box-shadow:0 8px 32px rgba(0,0,0,.6);text-align:center}
.rbe-hm-title{font-size:clamp(24px,4vw,40px);font-weight:900;margin:0 0 8px;letter-spacing:2px}
.rbe-hm-title.fail{color:#ff6b6b;text-shadow:0 0 12px #ff6b6b88}
.rbe-hm-title.success{color:#51cf66;text-shadow:0 0 12px #51cf6688}
.rbe-hm-subtitle{font-size:14px;color:#c6d3ea;margin:0 0 16px}
.rbe-hm-section{background:#0c1326;border:1px solid #526a97;border-radius:8px;padding:12px;margin:8px 0;text-align:left}
.rbe-hm-section h3{font-size:13px;color:#f1d38d;margin:0 0 6px;letter-spacing:1px}
.rbe-hm-row{display:flex;justify-content:space-between;font-size:12px;padding:3px 0;border-bottom:1px solid #1a2a48}
.rbe-hm-row:last-child{border-bottom:0}
.rbe-hm-label{color:#c6d3ea}
.rbe-hm-value{color:#fff;font-weight:700}
.rbe-hm-btns{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:16px}
.rbe-hm-btn{background:linear-gradient(135deg,#23375b,#221a39);color:#f7f9ff;border:2px solid #a9bfe7;border-radius:5px;padding:10px 16px;font-size:13px;cursor:pointer;min-height:44px}
.rbe-hm-btn.primary{background:#f1d38d;color:#17203a;border-color:#ffefbd}
.rbe-hm-btn:hover,.rbe-hm-btn:focus-visible{outline:2px solid #f4d28d;outline-offset:2px}
.rbe-hm-badge{display:inline-block;padding:2px 8px;border-radius:4px;font-size:11px;font-weight:700;margin-left:6px}
.rbe-hm-badge.bronze{background:#cd7f32;color:#fff}
.rbe-hm-badge.silver{background:#c0c0c0;color:#000}
.rbe-hm-badge.gold{background:#ffd700;color:#000}
.rbe-hm-badge.platinum{background:#e5e4e2;color:#000}
.rbe-hm-attempts{font-size:11px;color:#a9bfe7;margin-top:4px}
`;doc.head.appendChild(st);}
 function close(){if(overlay){overlay.remove();overlay=null;}}
 function showResult(result){
  css();close();
  const a=api();if(!a)return;
  const success=!!result?.success;
  const scenario=result?.scenario||null;
  const title=success?'HISTORY MADE!':'CHALLENGE FAILED.';
  const subtitle=success?'You recreated history.':'The moment got away from you.';
  const overlayEl=doc.createElement('div');overlayEl.className='rbe-hm-overlay';overlayEl.setAttribute('role','dialog');overlayEl.setAttribute('aria-modal','true');
  const card=doc.createElement('div');card.className='rbe-hm-card';
  const h=doc.createElement('h1');h.className='rbe-hm-title '+(success?'success':'fail');h.textContent=title;card.appendChild(h);
  const sub=doc.createElement('p');sub.className='rbe-hm-subtitle';sub.textContent=subtitle;card.appendChild(sub);
  if(scenario){const info=doc.createElement('p');info.style.cssText='font-size:13px;color:#f1d38d;margin:0 0 12px';info.textContent=scenario.title+' ('+scenario.year+')';card.appendChild(info);}
  if(result?.score){const sec=doc.createElement('div');sec.className='rbe-hm-section';const h3=doc.createElement('h3');h3.textContent='FINAL SCORE';sec.appendChild(h3);
   const away=result.score.away??0,home=result.score.home??0;
   const row=doc.createElement('div');row.className='rbe-hm-row';row.innerHTML='<span class="rbe-hm-label">Away</span><span class="rbe-hm-value">'+away+'</span>';sec.appendChild(row);
   const row2=doc.createElement('div');row2.className='rbe-hm-row';row2.innerHTML='<span class="rbe-hm-label">Home</span><span class="rbe-hm-value">'+home+'</span>';sec.appendChild(row2);
   if(result?.targetScore){const t=row=doc.createElement('div');t.className='rbe-hm-row';t.innerHTML='<span class="rbe-hm-label">Target</span><span class="rbe-hm-value">'+result.targetScore.away+' - '+result.targetScore.home+'</span>';sec.appendChild(t);}
   card.appendChild(sec);}
  const objSec=doc.createElement('div');objSec.className='rbe-hm-section';
  const objH=doc.createElement('h3');objH.textContent=success?'COMPLETED OBJECTIVES':'FAILED OBJECTIVES';objSec.appendChild(objH);
  const objList=success?(result?.objectivesCompleted||[]):(result?.objectivesFailed||[]);
  if(objList.length){for(const o of objList){const r=doc.createElement('div');r.className='rbe-hm-row';r.innerHTML='<span class="rbe-hm-label">'+esc(o)+'</span><span class="rbe-hm-value">'+(success?'✓':'✗')+'</span>';objSec.appendChild(r);}}
  else{const r=doc.createElement('div');r.className='rbe-hm-row';r.innerHTML='<span class="rbe-hm-label">No objectives recorded</span>';objSec.appendChild(r);}
  card.appendChild(objSec);
  if(result?.bonusCompleted?.length){const bSec=doc.createElement('div');bSec.className='rbe-hm-section';const bH=doc.createElement('h3');bH.textContent='BONUS OBJECTIVES';bSec.appendChild(bH);
   for(const b of result.bonusCompleted){const r=doc.createElement('div');r.className='rbe-hm-row';r.innerHTML='<span class="rbe-hm-label">'+esc(b)+'</span><span class="rbe-hm-value">★</span>';bSec.appendChild(r);}
   card.appendChild(bSec);}
  if(result?.stats&&Object.keys(result.stats).length){const sSec=doc.createElement('div');sSec.className='rbe-hm-section';const sH=doc.createElement('h3');sH.textContent='PLAYER STATISTICS';sSec.appendChild(sH);
   for(const [k,v] of Object.entries(result.stats)){const r=doc.createElement('div');r.className='rbe-hm-row';r.innerHTML='<span class="rbe-hm-label">'+esc(k)+'</span><span class="rbe-hm-value">'+esc(v)+'</span>';sSec.appendChild(r);}
   card.appendChild(sSec);}
  if(success&&result?.medal){const badge=doc.createElement('span');badge.className='rbe-hm-badge '+result.medal;badge.textContent=result.medal.toUpperCase();card.appendChild(badge);}
  if(result?.attemptCount){const att=doc.createElement('div');att.className='rbe-hm-attempts';att.textContent='Attempt #'+result.attemptCount;if(result?.bestTime)att.textContent+=' • Best time: '+result.bestTime+'s';card.appendChild(att);}
  const btns=doc.createElement('div');btns.className='rbe-hm-btns';
  if(!success){const retry=doc.createElement('button');retry.className='rbe-hm-btn primary';retry.textContent='TRY AGAIN';retry.onclick=()=>{close();if(typeof result?.onRetry==='function')result.onRetry();};btns.appendChild(retry);}
  const choose=doc.createElement('button');choose.className='rbe-hm-btn';choose.textContent='CHOOSE ANOTHER MOMENT';choose.onclick=()=>{close();if(typeof result?.onChooseAnother==='function')result.onChooseAnother();};btns.appendChild(choose);
  const menu=doc.createElement('button');menu.className='rbe-hm-btn';menu.textContent='RETURN TO MAIN MENU';menu.onclick=()=>{close();if(typeof result?.onMainMenu==='function')result.onMainMenu();};btns.appendChild(menu);
  if(success){const replay=doc.createElement('button');replay.className='rbe-hm-btn';replay.textContent='REPLAY';replay.onclick=()=>{close();if(typeof result?.onRetry==='function')result.onRetry();};btns.appendChild(replay);}
  card.appendChild(btns);
  overlayEl.appendChild(card);doc.body.appendChild(overlayEl);overlay=overlayEl;
  if(success&&scenario&&a){try{a.recordResult(scenario.id,result?.difficulty||'CLASSIC',true,{objectivesCompleted:result?.objectivesCompleted,bonusCompleted:result?.bonusCompleted,stats:result?.stats,score:result?.score,timeSeconds:result?.timeSeconds,medal:result?.medal});}catch(_){}}
  else if(!success&&scenario&&a){try{a.recordResult(scenario.id,result?.difficulty||'CLASSIC',false,{objectivesFailed:result?.objectivesFailed,stats:result?.stats,score:result?.score,timeSeconds:result?.timeSeconds});}catch(_){}}
 }
 root.RBUHistoricMomentUI={showResult,close};
})(window);