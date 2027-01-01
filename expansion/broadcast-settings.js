/* Device-local broadcast settings. Opened from native Settings > Game Day. */
(function(root){
 'use strict';
 if(root.RBUBroadcastSettings)return;
 const KEY='rbu-broadcast-settings-v1';
 const choices=[['native','Automatic / season-appropriate network'],['abc','ABC College'],['nbc','NBC College'],['espn','ESPN College'],['fox','FOX College'],['cbs','CBS College'],['cw','CW'],['tnt','TNT'],['usa','USA'],['flosports','FloSports'],['swactv','SWAC TV'],['cfp','College Playoff'],['nflespn','NFL Monday Night'],['nflfox','NFL FOX'],['nflnbc','NFL Sunday Night'],['nfltnf','NFL Thursday Night'],['nflnetflix','NFL Holiday Football'],['classic-1990s','1990s-inspired'],['classic-2000s','2000s-inspired'],['classic-2010s','2010s-inspired'],['sec-style','SEC-inspired'],['big-ten-style','Big Ten-inspired'],['acc-style','ACC-inspired']];
 const defaults={style:'native',presentation:true,analyst:true,crowd:true,crowdVolume:65,lowLag:false};
 function validate(v){return {lowLag:v?.lowLag===true,style:choices.some(c=>c[0]===v?.style)?v.style:defaults.style,presentation:typeof v?.presentation==='boolean'?v.presentation:true,analyst:typeof v?.analyst==='boolean'?v.analyst:true,crowd:typeof v?.crowd==='boolean'?v.crowd:true,crowdVolume:Number.isFinite(v?.crowdVolume)?Math.max(0,Math.min(100,Math.round(v.crowdVolume))):defaults.crowdVolume};}
 let state=defaults,dialog=null;
 try{state=validate(JSON.parse(root.localStorage.getItem(KEY)));}catch(_){}
 function apply(){root.RBUClassicBroadcast?.setStyle(state.style);root.RBUBroadcastPresentation?.setEnabled(state.presentation);root.RBUBroadcastPresentation?.setLowLag(state.lowLag);root.RBUPregame?.setEnabled(state.presentation&&!state.lowLag);root.RBUStatCommentary?.setEnabled(state.analyst&&!state.lowLag);root.RBUStadiumAtmosphere?.setEnabled(state.crowd&&!state.lowLag);root.RBUStadiumAtmosphere?.setVolume(state.crowdVolume);}
 function change(patch){state=validate({...state,...patch});try{root.localStorage.setItem(KEY,JSON.stringify(state));root.localStorage.setItem('rbu-stadium-atmosphere-v1',JSON.stringify({enabled:state.crowd,volume:state.crowdVolume}));}catch(_){}apply();}
 function node(tag,text,style){const e=root.document.createElement(tag);if(text!==null)e.textContent=text;if(style)Object.assign(e.style,style);return e;}
 function close(){if(dialog){dialog.close();dialog.remove();dialog=null;}}
 function notify(message){
  if(!dialog)return;
  let status=dialog.querySelector('[data-rbu-notice]');
  if(!status){status=node('p',null,{fontSize:'11px',color:'#ffe4a3',margin:'10px 0'});status.setAttribute('data-rbu-notice','true');dialog.appendChild(status);}
  status.textContent=message;
 }
 function open(){
  if(dialog)return;
  const d=dialog=node('dialog',null,{width:'min(440px,86vw)',maxHeight:'90vh',overflow:'auto',boxSizing:'border-box',padding:'20px',background:'#24183f',color:'white',border:'3px solid #eee',fontFamily:'RBUBoot,monospace',boxShadow:'0 8px 30px #000a'});
  d.setAttribute('aria-label','Broadcast settings');
  const title=node('h2','BROADCAST SETTINGS',{fontSize:'18px',margin:'0 0 20px'});d.appendChild(title);
  const label=node('label','BROADCAST PACKAGE',{display:'block',fontSize:'12px',marginBottom:'14px'});
  const picker=node('select',null,{display:'block',width:'100%',marginTop:'8px',padding:'8px',background:'#141e38',color:'white',border:'1px solid #ddd',font:'inherit'});
  picker.setAttribute('aria-label','Broadcast package');
  choices.forEach(([value,text])=>{const option=node('option',text);option.value=value;picker.appendChild(option);});picker.value=state.style;
  picker.addEventListener('change',()=>change({style:picker.value}));label.appendChild(picker);d.appendChild(label);
  const perf=node('label',null,{display:'flex',gap:'10px',alignItems:'center',padding:'12px 0',fontSize:'12px'});
  const fast=node('input',null,{width:'18px',height:'18px'});fast.type='checkbox';fast.checked=state.lowLag;fast.addEventListener('change',()=>change({lowLag:fast.checked}));perf.append(fast,node('span','LOW LAG MODE'));d.appendChild(perf);
  d.appendChild(node('p','Reduces extra scoring graphics, pregame intros, statistical analysis and dynamic crowd effects. Your normal settings return when switched off.',{fontSize:'11px',lineHeight:'1.5',color:'#ddd'}));
  for(const [key,text] of [['presentation','Pregame intros & scoring graphics'],['analyst','Extra statistical analysis']]){
   const row=node('label',null,{display:'flex',gap:'10px',alignItems:'center',padding:'10px 0',fontSize:'12px'});
   const input=node('input',null,{width:'18px',height:'18px',accentColor:'#a8d5ae'});input.type='checkbox';input.checked=state[key];input.addEventListener('change',()=>change({[key]:input.checked}));row.append(input,node('span',text));d.appendChild(row);
  }
  const crowdRow=node('label',null,{display:'flex',gap:'10px',alignItems:'center',padding:'10px 0',fontSize:'12px'});
  const crowdInput=node('input',null,{width:'18px',height:'18px',accentColor:'#a8d5ae'});crowdInput.type='checkbox';crowdInput.checked=state.crowd;crowdInput.addEventListener('change',()=>change({crowd:crowdInput.checked}));crowdRow.append(crowdInput,node('span','Dynamic stadium crowd'));d.appendChild(crowdRow);
  const volumeRow=node('label','Crowd volume',{display:'block',fontSize:'12px',margin:'4px 0 12px'});
  const volume=node('input',null,{width:'100%',accentColor:'#a8d5ae'});volume.type='range';volume.min='0';volume.max='100';volume.step='1';volume.value=state.crowdVolume;volume.setAttribute('aria-label','Crowd volume');volume.addEventListener('input',()=>change({crowdVolume:Number(volume.value)}));volumeRow.appendChild(volume);d.appendChild(volumeRow);
  const packRow=node('label',null,{display:'flex',gap:'10px',alignItems:'center',padding:'10px 0',fontSize:'12px'});
  const packButton=node('button','IMPORT AUTHORIZED PACK',{background:'#42305c',border:'2px solid #eee',color:'white',padding:'8px 10px',font:'inherit'});packButton.type='button';packButton.addEventListener('click',()=>root.RBUAssetPacks?.openPicker());packRow.appendChild(packButton);
  if(root.RBUAssetPacks){const active=root.RBUAssetPacks.list().filter(p=>root.RBUAssetPacks.active(p.category)?.id===p.id).length;packRow.appendChild(node('span',active+' active pack'+(active===1?'':'s'),{color:'#ddd'}));}
  d.appendChild(packRow);
  if(root.RBUPlaybooks){
   const schemeLabel=node('label','CPU OFFENSIVE PHILOSOPHY',{display:'block',fontSize:'12px',margin:'8px 0'});
   const scheme=node('select',null,{display:'block',width:'100%',marginTop:'8px',padding:'8px',background:'#141e38',color:'white',border:'1px solid #ddd',font:'inherit'});
   root.RBUPlaybooks.offensive.forEach(item=>{const option=node('option',item.name);option.value=item.id;scheme.appendChild(option);});scheme.value=root.RBUPlaybooks.get().offense;scheme.addEventListener('change',()=>root.RBUPlaybooks.setOffense(scheme.value));schemeLabel.appendChild(scheme);d.appendChild(schemeLabel);
   const defenseLabel=node('label','CPU DEFENSIVE PHILOSOPHY',{display:'block',fontSize:'12px',margin:'8px 0'});
   const defense=node('select',null,{display:'block',width:'100%',marginTop:'8px',padding:'8px',background:'#141e38',color:'white',border:'1px solid #ddd',font:'inherit'});
   root.RBUPlaybooks.defensive.forEach(item=>{const option=node('option',item.name);option.value=item.id;defense.appendChild(option);});defense.value=root.RBUPlaybooks.get().defense;defense.addEventListener('change',()=>root.RBUPlaybooks.setDefense(defense.value));defenseLabel.appendChild(defense);d.appendChild(defenseLabel);
  }
  d.appendChild(node('p','Automatic follows the active Coach Mode season for supported historical network packages. Select a network or classic style to override it. Historical packages are original approximations. CPU styles change real CPU play-call tendencies.',{fontSize:'11px',lineHeight:'1.6',color:'#ddd'}));
  const actions=node('div',null,{display:'flex',justifyContent:'space-between',alignItems:'center',gap:'8px',marginTop:'14px'});
  const credit=node('a','Upstream credits',{color:'#ddd',fontSize:'11px'});credit.href='upstream-credits.html';credit.target='_blank';credit.rel='noopener noreferrer';
  const source=node('a','Original source',{color:'#ddd',fontSize:'11px'});source.href='https://github.com/jaxsonbunch/retro-bowl-modded';source.target='_blank';source.rel='noopener noreferrer';
  const back=node('button','BACK',{background:'#42305c',border:'2px solid #eee',color:'white',padding:'8px 14px',font:'inherit'});back.type='button';back.addEventListener('click',close);
  actions.append(credit,source,back);d.appendChild(actions);
  d.addEventListener('cancel',e=>{e.preventDefault();close();});
  for(const type of ['keydown','keyup','keypress'])d.addEventListener(type,e=>e.stopPropagation());
  root.document.body.appendChild(d);d.showModal();
 }
 root.RBUBroadcastSettings={open,close,notify,get:()=>({...state}),apply,setLowLag:v=>change({lowLag:!!v})};
 apply();
})(window);

