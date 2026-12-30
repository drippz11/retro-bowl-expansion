/* Player Creation Center: appearance customization with live pixel preview.
   Builds on RBUAppearance; stores overrides per player ID. */
(function(root){
 'use strict';
 if(root.RBUPlayerCreation)return;
 const doc=root.document;
 const KEY='rbe-player-creation-v1';
 const SKIN_TONES=['Light','Medium','Dark'];
 const HAIR_STYLES=['Short','Medium','Long','Bald','Mohawk'];
 const FACIAL_HAIR=['None','Stubble','Beard','Mustache','Goatee'];
 const BODY_TYPES=['Lean','Average','Stocky','Athletic'];
 const HELMET_STYLES=['Standard','Modern','Retro','Facemask','Visor'];
 const GLOVE_COLORS=['White','Black','Team','None'];
 const SLEEVE_TYPES=['None','Short','Long','Taped'];
 const CLEAT_COLORS=['White','Black','Team','Neon'];
 const TOWEL_OPTIONS=['None','Hip','Waist','Shoulder'];
 let state={skinTone:0,hairStyle:0,facialHair:0,bodyType:1,helmet:0,gloves:0,sleeves:0,cleats:0,towel:0,jerseyNumber:12};
 try{const saved=JSON.parse(root.localStorage.getItem(KEY));if(saved&&typeof saved==='object')Object.assign(state,saved);}catch(_){}
 function save(){try{root.localStorage.setItem(KEY,JSON.stringify(state));}catch(_){}}
 function change(patch){Object.assign(state,patch);save();renderPreview();}
 function api(){return root.RBUAppearance||null;}
 function injectCSS(doc){
  if(doc.getElementById('rbe-pc-css'))return;
  const st=doc.createElement('style');st.id='rbe-pc-css';
  st.textContent='.rbe-pc-panel{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9999;background:#0b1731f2;border:3px solid #edf1fa;box-shadow:8px 8px 0 #030611;padding:12px;font:11px RBUBoot,monospace;color:#f5f8ff;max-width:480px;width:90%;max-height:80vh;overflow:auto}.rbe-pc-panel h2{margin:0 0 8px;color:#ffdc8a;font-size:14px;letter-spacing:1px}.rbe-pc-preview{width:120px;height:120px;margin:0 auto 12px;background:#1a2a48;border:3px solid #edf1fa;display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden}.rbe-pc-preview .face{width:64px;height:64px;background:#d4a574;border:2px solid #000;position:relative}.rbe-pc-preview .helmet{position:absolute;top:0;left:0;right:0;height:20px;background:#2a4a7f;border-bottom:2px solid #000}.rbe-pc-preview .visor{position:absolute;top:8px;left:8px;right:8px;height:8px;background:rgba(100,200,255,.4)}.rbe-pc-row{display:flex;gap:4px;flex-wrap:wrap;margin:6px 0;align-items:center}.rbe-pc-row label{font-size:10px;color:#ffdc8a;min-width:80px;letter-spacing:.5px}.rbe-pc-row select{font:10px RBUBoot,monospace;border:2px solid #edf1fa;background:#192442;color:#fff;padding:4px;flex:1;min-height:28px}.rbe-pc-row input{font:10px RBUBoot,monospace;border:2px solid #edf1fa;background:#192442;color:#fff;padding:4px;width:60px;min-height:28px}.rbe-pc-btns{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}.rbe-pc-btns button{font:10px RBUBoot,monospace;border:2px solid #edf1fa;border-radius:0;background:linear-gradient(#31436e,#192442);color:#fff;padding:8px 12px;min-height:32px;cursor:pointer;text-transform:uppercase}.rbe-pc-btns button.primary{background:linear-gradient(#ffe9ad,#e8bd62);color:#151326;border-color:#fff6d8}.rbe-pc-btns button:hover{filter:brightness(1.18)}@media(max-width:600px){.rbe-pc-panel{width:95%;max-height:90vh}}';
  doc.head.appendChild(st);
 }
 let panel=null;
 function close(){if(panel){panel.remove();panel=null;}}
 function renderPreview(){
  if(!panel)return;
  const preview=panel.querySelector('.rbe-pc-preview');if(!preview)return;
  preview.innerHTML='';
  const face=doc.createElement('div');face.className='face';
  face.style.background=['#f5d0a9','#d4a574','#8b6f47'][state.skinTone]||'#d4a574';
  const helmet=doc.createElement('div');helmet.className='helmet';
  if(state.helmet>0)preview.appendChild(helmet);
  if(state.helmet===4){const visor=doc.createElement('div');visor.className='visor';preview.appendChild(visor);}
  preview.appendChild(face);
  const num=doc.createElement('div');num.style.cssText='position:absolute;bottom:4px;right:4px;font:900 14px RBUBoot,monospace;color:#fff;text-shadow:0 0 4px #000';num.textContent=state.jerseyNumber;preview.appendChild(num);
 }
 function show(){
  if(!doc?.body)return false;
  if(panel){panel.remove();panel=null;}
  injectCSS(doc);
  const p=panel=doc.createElement('div');p.className='rbe-pc-panel';
  const h2=doc.createElement('h2');h2.textContent='PLAYER CREATION CENTER';p.appendChild(h2);
  const preview=doc.createElement('div');preview.className='rbe-pc-preview';p.appendChild(preview);
  const options=[
   {key:'skinTone',label:'SKIN TONE',values:SKIN_TONES},
   {key:'hairStyle',label:'HAIRSTYLE',values:HAIR_STYLES},
   {key:'facialHair',label:'FACIAL HAIR',values:FACIAL_HAIR},
   {key:'bodyType',label:'BODY TYPE',values:BODY_TYPES},
   {key:'helmet',label:'HELMET',values:HELMET_STYLES},
   {key:'gloves',label:'GLOVES',values:GLOVE_COLORS},
   {key:'sleeves',label:'SLEEVES',values:SLEEVE_TYPES},
   {key:'cleats',label:'CLEATS',values:CLEAT_COLORS},
   {key:'towel',label:'TOWEL',values:TOWEL_OPTIONS}
  ];
  for(const opt of options){
   const row=doc.createElement('div');row.className='rbe-pc-row';
   const lbl=doc.createElement('label');lbl.textContent=opt.label;row.appendChild(lbl);
   const sel=doc.createElement('select');
   opt.values.forEach((v,i)=>{const o=doc.createElement('option');o.value=i;o.textContent=v;if(state[opt.key]===i)o.selected=true;sel.appendChild(o);});
   sel.onchange=()=>{state[opt.key]=Number(sel.value);save();renderPreview();};
   row.appendChild(sel);p.appendChild(row);
  }
  const numRow=doc.createElement('div');numRow.className='rbe-pc-row';
  const numLbl=doc.createElement('label');numLbl.textContent='JERSEY #';numRow.appendChild(numLbl);
  const numInput=doc.createElement('input');numInput.type='number';numInput.min=0;numInput.max=99;numInput.value=state.jerseyNumber;
  numInput.onchange=()=>{state.jerseyNumber=Math.max(0,Math.min(99,Number(numInput.value)||0));save();renderPreview();};
  numRow.appendChild(numInput);p.appendChild(numRow);
  const btns=doc.createElement('div');btns.className='rbe-pc-btns';
  const applyBtn=doc.createElement('button');applyBtn.className='primary';applyBtn.textContent='APPLY TO PLAYER';applyBtn.onclick=()=>{
   const a=api();if(a&&state.playerId){a.setOverride(state.playerId,{skin:state.skinTone,face_x:state.hairStyle,face_y:state.facialHair,quality:'approximate'});close();}
  };btns.appendChild(applyBtn);
  const resetBtn=doc.createElement('button');resetBtn.textContent='RESET';resetBtn.onclick=()=>{state={skinTone:0,hairStyle:0,facialHair:0,bodyType:1,helmet:0,gloves:0,sleeves:0,cleats:0,towel:0,jerseyNumber:12};save();show();};btns.appendChild(resetBtn);
  const closeBtn=doc.createElement('button');closeBtn.textContent='CLOSE';closeBtn.onclick=close;btns.appendChild(closeBtn);
  p.appendChild(btns);
  doc.body.appendChild(p);
  renderPreview();
  return true;
 }
 function toggle(){if(panel)close();else show();}
 function setPlayer(id){state.playerId=id;save();}
 root.RBUPlayerCreation={show,close,toggle,state,change,setPlayer,renderPreview};
})(window);