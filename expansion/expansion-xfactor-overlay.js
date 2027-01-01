/* X-Factor broadcast overlay. Renders the on-field X-Factor cards, glowing
   player markers, connector lines and hold-to-view X-Factor Vision. All
   numbers and progress come from RBUPlayerAbilities; this module only draws
   and never pauses or blocks native gameplay input. */
(function(root){
 'use strict';
 if(root.RBUXFactorOverlay)return;
 const SVGNS='http://www.w3.org/2000/svg';
 const CSS=`
#rbuxf-root{position:fixed;left:0;top:0;width:100%;height:100%;display:none;overflow:hidden;pointer-events:none;z-index:9990;font-family:"Bahnschrift","Arial Narrow","Roboto Condensed",Arial,sans-serif;color:#f7faff;letter-spacing:.02em;--rbuxf-gold:#ffcf5a;--rbuxf-gold-soft:#ffe6a3;--rbuxf-red:#ff4655;--rbuxf-red-soft:#ff969c;--rbuxf-ink:#07101e;--rbuxf-panel:#0a1628;--rbuxf-line:rgba(147,184,231,.42)}
#rbuxf-root.rbuxf-on{display:block}
#rbuxf-root *{box-sizing:border-box}
#rbuxf-lines{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.rbuxf-line{fill:none;stroke-width:2;stroke-linecap:round;opacity:.62;filter:drop-shadow(0 0 5px currentColor);vector-effect:non-scaling-stroke}
.rbuxf-line.offense{stroke:var(--rbuxf-gold);color:var(--rbuxf-gold)}
.rbuxf-line.defense{stroke:var(--rbuxf-red);color:var(--rbuxf-red)}
.rbuxf-line.active{stroke-width:3.2;opacity:.95}
#rbuxf-markers{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.rbuxf-marker{position:absolute;left:0;top:0;width:var(--rbuxf-marker,34px);height:var(--rbuxf-marker,34px);display:grid;place-items:center;--rbuxf-m:var(--rbuxf-gold);will-change:transform;color:var(--rbuxf-m)}
.rbuxf-marker.defense{--rbuxf-m:var(--rbuxf-red)}
.rbuxf-marker .rbuxf-ring{position:absolute;inset:-22%;border-radius:50%;border:2px solid var(--rbuxf-m);box-shadow:0 0 12px 2px var(--rbuxf-m),inset 0 0 10px rgba(0,0,0,.55);background:radial-gradient(circle,rgba(0,0,0,0) 44%,rgba(0,0,0,.34) 66%,rgba(0,0,0,0) 71%);opacity:.95}
.rbuxf-marker .rbuxf-x{position:relative;width:78%;height:78%;filter:drop-shadow(0 0 4px var(--rbuxf-m));display:block}
.rbuxf-marker.active .rbuxf-ring{border-width:3px;box-shadow:0 0 18px 5px var(--rbuxf-m),0 0 34px 9px rgba(255,255,255,.22),inset 0 0 12px rgba(0,0,0,.6)}
.rbuxf-marker.active .rbuxf-x{filter:drop-shadow(0 0 8px #fff) drop-shadow(0 0 9px var(--rbuxf-m))}
.rbuxf-marker.active{animation:rbuxfPulse 1.35s ease-in-out infinite}
@keyframes rbuxfPulse{0%,100%{filter:brightness(1)}50%{filter:brightness(1.28)}}
#rbuxf-hint{position:absolute;left:50%;top:9.5%;transform:translateX(-50%);display:flex;align-items:center;gap:5px;border:1px solid rgba(172,199,236,.55);background:linear-gradient(180deg,rgba(9,19,36,.94),rgba(4,10,20,.94));color:#eef5ff;padding:4px 10px 4px 12px;border-radius:2px;font-size:clamp(9.5px,calc(var(--rbuxf-vw,1vw)*1.1),12.5px);font-weight:800;line-height:1.1;letter-spacing:.1em;text-transform:uppercase;white-space:nowrap;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.08);font-family:inherit}
#rbuxf-hint .rbuxf-hint-hold{color:#b8cce6;font-weight:700}
#rbuxf-hint b{color:var(--rbuxf-gold)}
#rbuxf-hint kbd{font:inherit;font-size:.86em;border:1px solid rgba(255,255,255,.5);background:rgba(255,255,255,.12);padding:0 4px;border-radius:2px;color:#fff;margin-left:2px}
#rbuxf-root.rbuxf-vision-on #rbuxf-hint{border-color:var(--rbuxf-gold);box-shadow:0 0 14px rgba(255,207,90,.5),0 2px 10px rgba(0,0,0,.55)}
.rbuxf-panel{position:absolute;bottom:1.4%;display:none;flex-direction:column;pointer-events:none;filter:drop-shadow(0 7px 14px rgba(0,0,0,.62))}
.rbuxf-panel.offense{left:1.6%;width:min(36%,560px)}
.rbuxf-panel.defense{right:1.6%;width:min(23.5%,380px)}
.rbuxf-panel-head{display:flex;align-items:center;gap:8px;min-height:22px;padding:4px 12px 4px 10px;background:linear-gradient(90deg,rgba(14,31,56,.97),rgba(8,20,38,.94));border:1px solid rgba(150,184,230,.52);border-bottom:2px solid var(--rbuxf-gold);color:#f2f7ff;font-size:clamp(8px,calc(var(--rbuxf-vw,1vw)*1.1),13px);font-weight:900;letter-spacing:.12em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rbuxf-panel.defense .rbuxf-panel-head{justify-content:flex-end;background:linear-gradient(270deg,rgba(14,31,56,.97),rgba(8,20,38,.94));border-bottom-color:var(--rbuxf-red);padding:4px 10px 4px 12px}
.rbuxf-panel-head .rbuxf-head-bar{flex:1;height:1px;background:linear-gradient(90deg,currentColor,transparent);opacity:.35}
.rbuxf-panel.offense .rbuxf-panel-head{color:var(--rbuxf-gold-soft)}
.rbuxf-panel.defense .rbuxf-panel-head{color:var(--rbuxf-red-soft)}
.rbuxf-panel-head .rbuxf-head-title{color:#f2f7ff;text-shadow:0 1px 2px #000}
.rbuxf-cards{display:flex;gap:4px;padding:5px;background:linear-gradient(180deg,rgba(10,22,40,.97),rgba(5,12,24,.98));border:1px solid rgba(150,184,230,.55);border-top:0;border-radius:0 0 3px 3px}
.rbuxf-card{position:relative;flex:1 1 0;min-width:0;height:clamp(78px,calc(var(--rbuxf-vh,1vh)*12),122px);display:flex;flex-direction:column;overflow:hidden;background:linear-gradient(180deg,#1a2d49 0%,#0e1c32 52%,#07101e 100%);border:1px solid rgba(150,180,220,.36);border-top-color:rgba(255,255,255,.18);border-radius:1px}
.rbuxf-card::before{content:"";position:absolute;left:0;right:0;top:0;height:42%;background:radial-gradient(ellipse at 50% 0,rgba(255,255,255,.16),transparent 70%);pointer-events:none}
.rbuxf-card.active{border-color:var(--rbuxf-gold);box-shadow:0 0 0 1px var(--rbuxf-gold),0 0 16px rgba(255,207,90,.46),inset 0 0 22px rgba(255,207,90,.10)}
.rbuxf-panel.defense .rbuxf-card.active{border-color:var(--rbuxf-red);box-shadow:0 0 0 1px var(--rbuxf-red),0 0 16px rgba(255,70,85,.5),inset 0 0 22px rgba(255,70,85,.11)}
.rbuxf-card-top{position:relative;z-index:2;display:flex;align-items:flex-start;justify-content:space-between;gap:2px;padding:2px 3px 0 4px;min-height:16px}
.rbuxf-slot{display:inline-block;font-size:clamp(7px,calc(var(--rbuxf-vw,1vw)*1),11px);font-weight:900;letter-spacing:.09em;text-transform:uppercase;color:#d5e4f8;background:rgba(3,8,16,.64);border-left:2px solid var(--rbuxf-gold);padding:1px 4px;line-height:1.25;text-shadow:0 1px 1px #000}
.rbuxf-panel.defense .rbuxf-slot{border-left-color:var(--rbuxf-red)}
.rbuxf-emblem{display:block;width:clamp(20px,calc(var(--rbuxf-vw,1vw)*2.9),34px);height:clamp(20px,calc(var(--rbuxf-vw,1vw)*2.9),34px);flex:0 0 auto;margin-top:1px;margin-right:1px;filter:drop-shadow(0 0 5px rgba(255,207,90,.3))}
.rbuxf-panel.defense .rbuxf-emblem{filter:drop-shadow(0 0 5px rgba(255,70,85,.38))}
.rbuxf-emblem-svg{display:block;width:100%;height:100%;overflow:visible}
.rbuxf-emblem-bg{fill:#0b1526;stroke:rgba(213,228,248,.55);stroke-width:1.6}
.rbuxf-panel.offense .rbuxf-emblem-bg{stroke:rgba(255,207,90,.72)}
.rbuxf-panel.defense .rbuxf-emblem-bg{stroke:rgba(255,70,85,.78)}
.rbuxf-f-gold{fill:#ffd15c}.rbuxf-f-red{fill:#ff4b55}.rbuxf-f-white{fill:#f7faff}.rbuxf-f-dark{fill:#0a1424}
.rbuxf-card.active .rbuxf-emblem{filter:drop-shadow(0 0 7px #fff) drop-shadow(0 0 10px var(--rbuxf-gold))}
.rbuxf-panel.defense .rbuxf-card.active .rbuxf-emblem{filter:drop-shadow(0 0 7px #fff) drop-shadow(0 0 10px var(--rbuxf-red))}
.rbuxf-portrait{position:relative;z-index:1;flex:1 1 auto;min-height:0;display:flex;align-items:flex-end;justify-content:center;margin:-2px 0 -1px;overflow:hidden}
.rbuxf-portrait-svg{height:100%;width:auto;max-width:100%;display:block;filter:drop-shadow(0 2px 2px rgba(0,0,0,.5))}
.rbuxf-pips{position:relative;z-index:3;display:flex;justify-content:center;gap:3px;height:4px;margin:0 0 1px;flex:0 0 auto}
.rbuxf-pip{display:block;width:4px;height:4px;transform:rotate(45deg);background:#2a3547;border:1px solid rgba(255,255,255,.2)}
.rbuxf-pip.on{background:var(--rbuxf-gold);border-color:#fff4cf;box-shadow:0 0 4px var(--rbuxf-gold)}
.rbuxf-panel.defense .rbuxf-pip.on{background:var(--rbuxf-red);border-color:#ffd8db;box-shadow:0 0 4px var(--rbuxf-red)}
.rbuxf-nameplate{position:relative;z-index:2;flex:0 0 auto;margin:0 -1px;padding:2px 4px 3px;background:linear-gradient(180deg,rgba(9,19,35,.94),rgba(3,8,16,.98));border-top:1px solid rgba(150,180,220,.32);text-align:center;min-height:0}
.rbuxf-title{display:block;font-weight:900;font-size:clamp(8px,calc(var(--rbuxf-vw,1vw)*1),13px);line-height:1.03;letter-spacing:.02em;color:#fff;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 2px #000}
.rbuxf-card.active .rbuxf-title{color:var(--rbuxf-gold-soft);text-shadow:0 0 8px rgba(255,207,90,.55),0 1px 2px #000}
.rbuxf-panel.defense .rbuxf-card.active .rbuxf-title{color:#ffd0d4;text-shadow:0 0 8px rgba(255,70,85,.6),0 1px 2px #000}
.rbuxf-player{display:block;margin-top:1px;font-weight:600;font-size:clamp(7px,calc(var(--rbuxf-vw,1vw)*.84),9px);line-height:1.12;letter-spacing:.04em;color:#b6c8e1;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rbuxf-active-badge{position:relative;align-self:center;flex:none;z-index:4;line-height:1;margin:1px 0 2px;display:none;background:linear-gradient(180deg,#ff5b65,#c91827);border:1px solid #ffe0e3;color:#fff;font-size:clamp(7px,calc(var(--rbuxf-vw,1vw)*.9),10px);font-weight:900;letter-spacing:.08em;padding:1px 4px;border-radius:1px;box-shadow:0 0 12px rgba(255,60,75,.7),0 2px 4px rgba(0,0,0,.5);text-shadow:0 1px 1px #000}
.rbuxf-panel.offense .rbuxf-active-badge{background:linear-gradient(180deg,#ffe08a,#c88a18);border-color:#fff5d5;color:#1b1304;box-shadow:0 0 12px rgba(255,207,90,.7),0 2px 4px rgba(0,0,0,.5);text-shadow:none}
.rbuxf-card.active .rbuxf-active-badge{display:block}
.rbuxf-card.active .rbuxf-pips{display:none}
.rbuxf-card-top{flex-shrink:0}
.rbuxf-panel.defense .rbuxf-title{font-size:clamp(8px,calc(var(--rbuxf-vw,1vw)*.86),12px);letter-spacing:0}
#rbuxf-root.rbuxf-short .rbuxf-emblem{width:19px;height:19px}
#rbuxf-root.rbuxf-short .rbuxf-nameplate{min-height:0;padding:2px}
#rbuxf-root.rbuxf-short .rbuxf-active-badge{font-size:7px;padding:0 3px}
.rbuxf-vision{display:none;margin-bottom:4px;padding:5px 8px 6px;background:linear-gradient(180deg,rgba(13,28,51,.97),rgba(5,12,24,.98));border:1px solid var(--rbuxf-gold);border-bottom:0;border-radius:2px 2px 0 0;box-shadow:0 -2px 12px rgba(0,0,0,.45)}
.rbuxf-panel.defense .rbuxf-vision{border-color:var(--rbuxf-red)}
#rbuxf-root.rbuxf-vision-on .rbuxf-vision{display:block}
.rbuxf-vision-head{font-size:clamp(7px,calc(var(--rbuxf-vw,1vw)*.9),10px);font-weight:900;letter-spacing:.13em;text-transform:uppercase;color:var(--rbuxf-gold);margin-bottom:3px}
.rbuxf-panel.defense .rbuxf-vision-head{color:var(--rbuxf-red-soft)}
.rbuxf-vision-row{display:flex;flex-wrap:wrap;column-gap:6px;row-gap:1px;padding:3px 0;border-top:1px solid rgba(130,162,204,.18);font-size:clamp(7px,calc(var(--rbuxf-vw,1vw)*.82),10px);line-height:1.28;color:#d8e5f5}
.rbuxf-vision-row:first-of-type{border-top:0}
.rbuxf-vision-key{font-weight:900;color:var(--rbuxf-gold-soft);text-transform:uppercase;letter-spacing:.05em;flex:0 0 auto}
.rbuxf-panel.defense .rbuxf-vision-key{color:#ffc2c7}
.rbuxf-vision-state{font-weight:800;color:#fff;flex:0 0 auto}
.rbuxf-vision-more{color:#b8cae1}
#rbuxf-root.rbuxf-narrow .rbuxf-panel.offense{left:1.2%;width:57%}
#rbuxf-root.rbuxf-narrow .rbuxf-panel.defense{right:1.2%;width:40%}
#rbuxf-root.rbuxf-narrow .rbuxf-cards{gap:3px;padding:4px}
#rbuxf-root.rbuxf-narrow .rbuxf-card{height:clamp(70px,calc(var(--rbuxf-vh,1vh)*12),104px)}
#rbuxf-root.rbuxf-narrow .rbuxf-player{display:none}
#rbuxf-root.rbuxf-narrow .rbuxf-nameplate{padding:3px 2px 4px;min-height:23px}
#rbuxf-root.rbuxf-narrow .rbuxf-panel-head{padding:3px 6px;min-height:19px;letter-spacing:.06em}
#rbuxf-root.rbuxf-narrow .rbuxf-vision{padding:4px 6px}
#rbuxf-root.rbuxf-short .rbuxf-card{height:clamp(64px,calc(var(--rbuxf-vh,1vh)*16),92px)}
@media(prefers-reduced-motion:reduce){
 .rbuxf-marker.active{animation:none}
}
`;
 const ICON_ART={
  star:[['polygon',{points:'32,8 38,23 54,23 41,33 46,49 32,40 18,49 23,33 10,23 26,23',class:'rbuxf-f-gold'}],['polygon',{points:'32,17 35,27 45,27 37,32 40,42 32,36 24,42 27,32 19,27 29,27',class:'rbuxf-f-dark',opacity:'.28'}]],
  wings:[['path',{d:'M5 38 L22 19 L29 25 L15 36 L29 36 L48 25 L59 38 L42 44 L25 42 L11 46 Z',class:'rbuxf-f-red'}],['path',{d:'M13 37 L25 28 L24 35 L35 34',fill:'none',stroke:'#ffe0e3','stroke-width':2,'stroke-linecap':'round'}],['path',{d:'M44 34 L53 34 L49 41',fill:'none',stroke:'#ffe0e3','stroke-width':2,'stroke-linecap':'round'}]],
  truck:[['rect',{x:'9',y:'27',width:'29',height:'16',rx:'2',class:'rbuxf-f-white'}],['path',{d:'M38 29 H48 L56 37 V43 H38 Z',class:'rbuxf-f-red'}],['rect',{x:'41',y:'32',width:'8',height:'5',class:'rbuxf-f-dark'}],['circle',{cx:'19',cy:'46',r:'6',class:'rbuxf-f-dark'}],['circle',{cx:'19',cy:'46',r:'2.6',class:'rbuxf-f-white'}],['circle',{cx:'47',cy:'46',r:'6',class:'rbuxf-f-dark'}],['circle',{cx:'47',cy:'46',r:'2.6',class:'rbuxf-f-white'}],['rect',{x:'3',y:'29',width:'6',height:'2',class:'rbuxf-f-white',opacity:'.72'}],['rect',{x:'1',y:'35',width:'7',height:'2',class:'rbuxf-f-white',opacity:'.5'}]],
  force:[['polygon',{points:'32,5 39,22 58,15 47,32 59,46 41,43 34,59 27,43 7,50 17,33 5,20 23,22',class:'rbuxf-f-red'}],['polygon',{points:'35,15 22,35 31,35 27,50 44,28 33,28',class:'rbuxf-f-white'}]],
  eye:[['path',{d:'M32 7 L54 16 V34 Q54 50 32 58 Q10 50 10 34 V16 Z',class:'rbuxf-f-red'}],['ellipse',{cx:'32',cy:'32',rx:'15',ry:'8.5',class:'rbuxf-f-white'}],['circle',{cx:'32',cy:'32',r:'5.2',class:'rbuxf-f-dark'}],['circle',{cx:'34',cy:'30',r:'1.6',class:'rbuxf-f-white'}]]
 };
 // Native s_get_skin_colour_by_index order: 0 dark, 1 medium, 2 light.
 const SKINS=['#5d3324','#ba8857','#eec39a'],HAIR=['#120d0a','#211712','#3a2a1e'],LIPS=['#8a4a3e','#834236','#a5554a'];
 function settings(){try{return root.RBUAbilitySettings?.get?.()||{enabled:true,indicators:true,gamebreakers:true};}catch(_){return {enabled:true,indicators:true,gamebreakers:true};}}
 function abilities(){return root.RBUPlayerAbilities||null;}
 function online(){try{return typeof root.RBC27?.online==='function'&&!!root.RBC27.online();}catch(_){return false;}}
 function practiceBlocked(){try{const s=settings();return !!(root.RBEPracticeMode?.active?.()||root.RBC27CareerStart?.practice?.())&&!s.practiceAbilities;}catch(_){return false;}}
 function modalsOpen(){try{const d=root.document;if(!d?.querySelector)return false;if(d.querySelector('dialog[open]'))return true;const o=d.getElementById?.('rbpa-overlay');if(o&&String(o.className||'').split(/\s+/).includes('rbpa-open'))return true;const hub=d.getElementById?.('rbe-feature-hub');if(hub&&hub.open)return true;const pen=d.getElementById?.('rbe-live-penalty');if(pen){const r=pen.getBoundingClientRect?.();if(!r||(r.width>0&&r.height>0))return true;}return false;}catch(_){return false;}}
 function assetRef(asset){try{return typeof root.YYASSET_REF==='function'?root.YYASSET_REF(asset):asset;}catch(_){return asset;}}
 // GameMaker arrays can arrive as real arrays or numeric-keyed objects. Ignore
 // destroyed handles (-4) so a dead list slot can never become a marker anchor.
 function nativeList(asset){
  try{
   const raw=typeof root.GetWithArray==='function'?root.GetWithArray(assetRef(asset)):null;
   if(!raw)return [];
   if(Array.isArray(raw))return raw.filter(function(p){return p!=null&&p!==-4&&typeof p==='object';});
   const out=[];
   for(const id in raw){
    if(Object.prototype.hasOwnProperty.call(raw,id)){const p=raw[id];if(p!=null&&p!==-4&&typeof p==='object')out.push(p);}
   }
   return out;
  }catch(_){return [];}
 }
 // Match the playbook's pre-snap check on both sides of the ball.
 function preSnap(){
  try{
   const c=root.RBC27?.controller?.();
   if(c?.gmlstate!==2||Number(c.gmlkicking)!==0)return false;
   const balls=nativeList(0x6f);
   // Kickoff/return transitions can briefly leave a second, stale ball handle in
   // the pool. The first entry is the active ball; only its state decides.
   for(const ball of balls){
    if(!ball||ball.gmlstate==null)continue;
    return Number(ball.gmlstate)===0;
   }
  }catch(_){}
  return false;
 }
 function gameActive(){
  try{
   if(!preSnap())return false;
   const c=root.RBC27?.controller?.();
   // Touchdown/two-point choice prompts and other paused menus reuse the
   // action state with a loose ball; they are not a normal formation.
   // Offense pre-snap keeps gmlcomm_proceed=false while the formation is live,
   // so only real pause/prompt states suppress the overlay.
   if(c&&(Number(c.gmldown)===6||c.gmlis_paused===true||String(c.gmltap_msg||'')!==''))return false;
   const s=settings();
   if(s.enabled===false||s.indicators===false||s.gamebreakers===false)return false;
   if(online()||practiceBlocked()||modalsOpen())return false;
   if(root.RBUPregame?.active?.())return false;
   const room=Number(root.g_pBuiltIn?.room);
   if(root.g_pBuiltIn&&Number.isFinite(room)&&room!==17)return false;
   return !!root.document?.getElementById?.('canvas');
  }catch(_){return false;}
 }
 function canvasRect(){try{const cv=root.document?.getElementById?.('canvas');const r=cv?.getBoundingClientRect?.();if(!r||!Number.isFinite(r.width)||!Number.isFinite(r.height)||r.width<40||r.height<40)return null;return {left:r.left,top:r.top,width:r.width,height:r.height};}catch(_){return null;}}
 function now(){try{return root.performance?.now?.()??Date.now();}catch(_){return Date.now();}}
 function injectCSS(){try{const d=root.document;if(!d?.head||d.getElementById?.('rbuxf-css'))return;const st=d.createElement('style');st.id='rbuxf-css';st.textContent=CSS;d.head.appendChild(st);}catch(_){}}
 function el(doc,tag,cls,text){const e=doc.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=String(text);return e;}
 function svg(doc,tag,attrs,text){const e=typeof doc.createElementNS==='function'?doc.createElementNS(SVGNS,tag):doc.createElement(tag);if(attrs)for(const k of Object.keys(attrs)){try{e.setAttribute(k,String(attrs[k]));}catch(_){}}if(text!=null)e.textContent=String(text);return e;}
 function iconSvg(doc,kind){
  const s=svg(doc,'svg',{viewBox:'0 0 64 64','aria-hidden':'true',class:'rbuxf-emblem-svg'});
  s.appendChild(svg(doc,'polygon',{points:'32,3 61,32 32,61 3,32',class:'rbuxf-emblem-bg'}));
  const list=ICON_ART[kind]||ICON_ART.star;
  for(const item of list)s.appendChild(svg(doc,item[0],item[1]));
  return s;
 }
 function playerSkin(p){
  try{
   const m=p?.gmlpmap;
   if(m!=null&&m!==-4&&typeof root.ds_map_find_value==='function'){
    const value=root.ds_map_find_value(m,'skin');
    if(value!==undefined&&value!==null&&value!==''){
     const raw=Number(value);
     if(Number.isInteger(raw)&&raw>=0&&raw<=2)return raw;
    }
   }
  }catch(_){}
  // Match the native colour lookup for players with no stored tone (-1).
  return 2;
 }
 function portraitSvg(doc,card){
  const si=playerSkin(card.player),skin=SKINS[si],hair=HAIR[si],lips=LIPS[si];
  const defense=card.side==='defense',jersey=defense?'#f2f4f8':'#f4f0e6',trim=defense?'#cc2430':'#d9a32c';
  const s=svg(doc,'svg',{viewBox:'0 0 80 100',preserveAspectRatio:'xMidYMax meet',class:'rbuxf-portrait-svg','aria-hidden':'true'});
  const add=(tag,attrs,text)=>{s.appendChild(svg(doc,tag,attrs,text));};
  add('path',{d:'M4 100 Q8 75 27 68 L53 68 Q72 75 76 100 Z',fill:'#eef3fb',opacity:'.10'});
  add('path',{d:'M9 100 Q11 79 28 72 L40 84 L52 72 Q69 79 71 100 Z',fill:jersey,stroke:trim,'stroke-width':'3'});
  add('rect',{x:'33',y:'58',width:'14',height:'15',rx:'4',fill:skin});
  add('path',{d:'M29 73 L40 84 L51 73',fill:'none',stroke:trim,'stroke-width':'3','stroke-linecap':'round'});
  add('ellipse',{cx:'22',cy:'44',rx:'3.5',ry:'5',fill:skin});
  add('ellipse',{cx:'58',cy:'44',rx:'3.5',ry:'5',fill:skin});
  add('ellipse',{cx:'40',cy:'42',rx:'18',ry:'21',fill:skin});
  add('path',{d:'M22 38 Q22 17 40 16 Q58 17 58 38 Q52 27 40 27 Q28 27 22 38 Z',fill:hair});
  add('path',{d:'M29 37 Q34 34 38 37',fill:'none',stroke:hair,'stroke-width':'2','stroke-linecap':'round'});
  add('path',{d:'M42 37 Q46 34 51 37',fill:'none',stroke:hair,'stroke-width':'2','stroke-linecap':'round'});
  add('circle',{cx:'34',cy:'42',r:'1.8',fill:'#17110d'});
  add('circle',{cx:'46',cy:'42',r:'1.8',fill:'#17110d'});
  add('path',{d:'M40 43 L38 50 L42 50',fill:'none',stroke:'rgba(0,0,0,.28)','stroke-width':'1.5','stroke-linecap':'round'});
  add('path',{d:'M34 55 Q40 58 46 55',fill:'none',stroke:lips,'stroke-width':'2','stroke-linecap':'round'});
  if(card.number)add('text',{x:'40',y:'97','text-anchor':'middle','font-size':'12','font-weight':'900',fill:trim,class:'rbuxf-jersey-num'},card.number);
  return s;
 }
 function xMarkerSvg(doc){
  const s=svg(doc,'svg',{viewBox:'0 0 40 40',class:'rbuxf-x','aria-hidden':'true'});
  const add=(pts,stroke,width)=>{s.appendChild(svg(doc,'path',{d:pts,fill:'none',stroke, 'stroke-width':width,'stroke-linecap':'square'}));};
  add('M8 8 L32 32 M32 8 L8 32','rgba(3,7,14,.92)',8);
  add('M8 8 L32 32 M32 8 L8 32','currentColor',4.4);
  return s;
 }
 let installed=false,destroyed=false,rootEl=null,linesEl=null,markersEl=null,hintEl=null;
 let boundEvents=[];
 const panels={},cardNodes={},markerNodes={},lineNodes={},anchors={};
 let cards=[],cardKey='',lastLineupAt=0,lastActive=false,vision=false,raf=null,loopTimer=null,lastBottomInset=-1,resolvedPlayers={};
 const FEET_OFFSET=9;
 const liveObjectIds=new WeakMap();let nextLiveObjectId=1;
 const identityCache={offense:{sig:'',map:new Map()},defense:{sig:'',map:new Map()}};
 function finite(v){const n=Number(v);return Number.isFinite(n)?n:NaN;}
 function isDeadPlayer(p){return !!p&&(p.gmldead===true||Number(p.gmldead)===1);}
 function samePlayerRef(p,card){
  if(!p||!card)return false;
  if(p===card.player)return true;
  const a=p.gmlpmap,b=card.player?.gmlpmap;
  return a!=null&&a!==-4&&b!=null&&b!==-4&&a===b;
 }
 // Card rows keep the roster snapshot taken when the match started. Resolve the
 // current on-field player instance from the live side lists on every frame so
 // rings follow the players after formation shifts, motion and camera pans.
 // Search both units (a card may outlive a side switch) and use an identity
 // index rebuilt only when the live player instances change, never per frame.
 function liveObjectKey(p){if(!liveObjectIds.has(p))liveObjectIds.set(p,nextLiveObjectId++);return liveObjectIds.get(p)+':'+String(p.gmlpmap);}
 function identityFallbacks(lists){
  const api=abilities(),out={offense:null,defense:null};
  for(const side of ['offense','defense']){
   const list=lists?.[side]||[],entry=identityCache[side];
   let sig='';try{sig=list.map(liveObjectKey).join('|');}catch(_){sig='';}
   if(sig!==entry.sig){
    const map=new Map();entry.sig=sig;entry.map=map;
    if(typeof api?.nativePlayerId==='function'){
     for(const p of list){
      if(!p||typeof p!=='object'||isDeadPlayer(p))continue;
      try{const id=api.nativePlayerId(p);if(id&&!map.has(id))map.set(id,p);}catch(_){}
     }
    }
   }
   out[side]=entry.map;
  }
  return out;
 }
 function resolveLivePlayer(card,lists,fallbacks){
  if(!card||!lists)return null;
  const primary=card.side==='defense'?'defense':'offense',other=primary==='offense'?'defense':'offense';
  for(const side of [primary,other]){
   for(const p of lists[side]||[]){
    if(!p||typeof p!=='object'||isDeadPlayer(p))continue;
    if(samePlayerRef(p,card))return p;
   }
  }
  const id=card.playerId;
  if(id&&fallbacks){
   for(const side of [primary,other]){
    const p=fallbacks[side]?.get(id);
    if(p&&!isDeadPlayer(p))return p;
   }
  }
  return null;
 }
 function liveLists(){return {offense:nativeList(0x6c),defense:nativeList(0x6d)};}
 function makePanel(side,doc){
  const panel=el(doc,'section','rbuxf-panel '+side);
  panel.setAttribute('data-side',side);
  const visionBox=el(doc,'div','rbuxf-vision');
  visionBox.appendChild(el(doc,'div','rbuxf-vision-head','X-FACTOR VISION'));
  panel.appendChild(visionBox);
  const head=el(doc,'div','rbuxf-panel-head');
  const bar=el(doc,'span','rbuxf-head-bar');head.appendChild(bar);
  head.appendChild(el(doc,'span','rbuxf-head-title',side==='offense'?'OFFENSE X-FACTORS':'DEFENSE X-FACTORS'));
  head.appendChild(el(doc,'span','rbuxf-head-bar'));panel.appendChild(head);
  const cardsEl=el(doc,'div','rbuxf-cards');panel.appendChild(cardsEl);
  rootEl.appendChild(panel);panels[side]={el:panel,visionEl:visionBox,cardsEl};
 }
 function buildDOM(){
  const doc=root.document;if(!doc?.body)return false;
  injectCSS();
  rootEl=el(doc,'div',null);rootEl.id='rbuxf-root';rootEl.style.display='none';
  linesEl=typeof doc.createElementNS==='function'?doc.createElementNS(SVGNS,'svg'):doc.createElement('svg');
  linesEl.id='rbuxf-lines';linesEl.setAttribute('aria-hidden','true');rootEl.appendChild(linesEl);
  markersEl=el(doc,'div',null);markersEl.id='rbuxf-markers';rootEl.appendChild(markersEl);
  makePanel('offense',doc);makePanel('defense',doc);
  hintEl=el(doc,'button',null);hintEl.id='rbuxf-hint';hintEl.setAttribute('type','button');hintEl.setAttribute('aria-label','Hold for X-Factor Vision');
  hintEl.appendChild(el(doc,'span','rbuxf-hint-hold','HOLD FOR '));
  hintEl.appendChild(el(doc,'b',null,'X-FACTOR VISION'));
  hintEl.appendChild(el(doc,'kbd',null,'V'));
  rootEl.appendChild(hintEl);
  doc.body.appendChild(rootEl);
  return true;
 }
 function bind(){
  try{
   const on=(target,type,fn)=>{try{target.addEventListener(type,fn);boundEvents.push([target,type,fn]);}catch(_){}};
   if(root.addEventListener){
    on(root,'keydown',e=>{try{const k=String(e.key||'').toLowerCase();if(k!=='v'||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;const t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||t.isContentEditable))return;setVision(true);}catch(_){}});
    on(root,'keyup',e=>{try{if(String(e.key||'').toLowerCase()==='v')setVision(false);}catch(_){}});
    on(root,'blur',()=>setVision(false));
    on(root,'pagehide',()=>setVision(false));
   }
   if(hintEl){
    const down=e=>{try{if(e&&e.cancelable)e.preventDefault();setVision(true);if(hintEl.setPointerCapture&&e&&e.pointerId!=null){try{hintEl.setPointerCapture(e.pointerId);}catch(_){}}}catch(_){}};
    const up=()=>setVision(false);
    on(hintEl,'pointerdown',down);
    on(hintEl,'pointerup',up);
    on(hintEl,'pointercancel',up);
    on(hintEl,'pointerleave',up);
    on(hintEl,'lostpointercapture',up);
    on(hintEl,'contextmenu',e=>{try{e.preventDefault();}catch(_){}});
   }
  }catch(_){}
 }
 function setVision(v){
  vision=!!v&&lastActive&&preSnap();
  try{if(rootEl){if(vision)rootEl.classList.add('rbuxf-vision-on');else rootEl.classList.remove('rbuxf-vision-on');}}catch(_){}
  if(lastActive)try{updateMarkers();}catch(_){}
 }
 function rebuildCards(doc){
  const bySide={offense:[],defense:[]};
  for(const c of cards){if(c&&bySide[c.side])bySide[c.side].push(c);}
  for(const side of ['offense','defense']){
   const panel=panels[side];if(!panel)continue;
   const list=bySide[side];
   panel.el.style.display=list.length?'flex':'none';
   panel.cardsEl.replaceChildren?panel.cardsEl.replaceChildren():null;
   if(!panel.cardsEl.replaceChildren){while(panel.cardsEl.children&&panel.cardsEl.children.length)panel.cardsEl.children.pop();}
   for(const key of Object.keys(cardNodes)){if(key.startsWith(side+':'))delete cardNodes[key];}
   panel.visionEl.replaceChildren?panel.visionEl.replaceChildren():null;
   if(!panel.visionEl.replaceChildren){while(panel.visionEl.children&&panel.visionEl.children.length)panel.visionEl.children.pop();}
   panel.visionEl.appendChild(el(doc,'div','rbuxf-vision-head','X-FACTOR VISION'));
   if(!list.length)continue;
   for(const card of list){
    const node=el(doc,'article','rbuxf-card'+(card.active?' active':''));
    node.setAttribute('data-slot',card.slot);node.setAttribute('data-player',card.playerId);
    const top=el(doc,'div','rbuxf-card-top');top.appendChild(el(doc,'span','rbuxf-slot',card.slot));
    const emblem=el(doc,'span','rbuxf-emblem');emblem.appendChild(iconSvg(doc,card.icon));top.appendChild(emblem);node.appendChild(top);
    const portraitEl=el(doc,'div','rbuxf-portrait');portraitEl.appendChild(portraitSvg(doc,card));node.appendChild(portraitEl);
    node.appendChild(el(doc,'span','rbuxf-active-badge','ACTIVE'));
    const target=Math.max(1,Math.min(6,Number(card.target)||1)),pips=el(doc,'div','rbuxf-pips');
    for(let i=0;i<target;i++)pips.appendChild(el(doc,'span','rbuxf-pip'+(i<Number(card.progress||0)&&!card.active?' on':card.active?' on':'')));
    node.appendChild(pips);
    const plate=el(doc,'div','rbuxf-nameplate');plate.appendChild(el(doc,'span','rbuxf-title',card.title));
    plate.appendChild(el(doc,'span','rbuxf-player',(card.number?'#'+card.number+' ':'')+(card.shortName||card.name||'')));node.appendChild(plate);
    try{node.title=card.name+' - '+(card.active?'ACTIVE':card.progress+'/'+card.target)+' - '+card.requirement+' - '+card.effect+' '+card.activeEffect;}catch(_){}
    panel.cardsEl.appendChild(node);
    cardNodes[side+':'+card.slot]=node;
    const row=el(doc,'div','rbuxf-vision-row');
    row.appendChild(el(doc,'span','rbuxf-vision-key',card.title));
    row.appendChild(el(doc,'span','rbuxf-vision-state',card.active?'ACTIVE':card.progress+'/'+card.target));
    row.appendChild(el(doc,'span','rbuxf-vision-more',card.active?(card.activeEffect||'Active.'):('NEXT: '+(card.requirement||'')+'. '+(card.effect||'')+' LOSS: '+(card.lossText||'')+'.')));
    panel.visionEl.appendChild(row);
   }
  }
  // Refresh marker and line nodes for the current slots.
  const present=new Set(cards.map(c=>c.side+':'+c.slot));
  for(const key of Object.keys(markerNodes)){if(!present.has(key)){try{markerNodes[key].remove?.();}catch(_){}delete markerNodes[key];}}
  for(const key of Object.keys(lineNodes)){if(!present.has(key)){try{lineNodes[key].remove?.();}catch(_){}delete lineNodes[key];}}
  for(const card of cards){
   const key=card.side+':'+card.slot;
   if(!markerNodes[key]){
    const marker=el(doc,'div','rbuxf-marker '+card.side);
    marker.setAttribute('data-slot',card.slot);
    marker.appendChild(el(doc,'span','rbuxf-ring'));
    marker.appendChild(xMarkerSvg(doc));
    marker.style.display='none';
    markersEl.appendChild(marker);markerNodes[key]=marker;
   }
   if(!lineNodes[key]){
    const line=typeof doc.createElementNS==='function'?doc.createElementNS(SVGNS,'path'):doc.createElement('path');
    line.setAttribute('class','rbuxf-line '+card.side);line.setAttribute('fill','none');line.style.display='none';
    linesEl.appendChild(line);lineNodes[key]=line;
   }
   try{markerNodes[key].classList.toggle('active',!!card.active);lineNodes[key].classList?.toggle('active',!!card.active);}catch(_){}
  }
 }
 function updateAnchors(rect){
  anchors.offense=[];anchors.defense=[];
  const rootRect=rootEl?.getBoundingClientRect?.();
  for(const card of cards){
   const key=card.side+':'+card.slot,node=cardNodes[key];let a=null;
   try{
    const pr=panels[card.side]?.el?.getBoundingClientRect?.(),cr=node?.getBoundingClientRect?.();
    if(rootRect&&cr&&cr.width>0&&pr&&pr.width>0){a={x:(cr.left+cr.width/2)-rootRect.left,y:pr.top-rootRect.top-1};}
   }catch(_){}
   if(!a){
    const list=cards.filter(c=>c.side===card.side),i=list.indexOf(card);
    if(card.side==='offense'){const panelW=Math.min(rect.width*.36,560),left=rect.width*.016;a={x:left+panelW*((i+0.5)/Math.max(1,list.length)),y:rect.height*.82};}
    else{const panelW=Math.min(rect.width*.235,380),left=rect.width-rect.width*.016-panelW;a={x:left+panelW*((i+0.5)/Math.max(1,list.length)),y:rect.height*.82};}
   }
   anchors[card.side].push(Object.assign({key},a));
  }
 }
 function cameraMap(rect){
  try{
   const bu=root.g_pBuiltIn;if(!bu||typeof root.camera_get_view_x!=='function')return null;
   const arr=bu.view_camera,ids=[];
   if(Array.isArray(arr)||(arr&&typeof arr==='object')){
    // Gameplay is rendered by view 0 (p797 uses view_camera[0] for its
    // camera-independent math). Prefer it, then fall back to view_current and
    // any populated slot. Using a stale view_current during transitions is
    // what pulled markers away from the native field.
    if(arr[0]!=null)ids.push(arr[0]);
    let cur=bu.view_current;if(Array.isArray(cur))cur=cur[0];
    const idx=Number(cur);if(Number.isFinite(idx)&&arr[idx]!=null)ids.push(arr[idx]);
    for(const k of Object.keys(arr)){if(arr[k]!=null)ids.push(arr[k]);}
   }else{
    ids.push(arr??bu.view_current);
   }
   const seen=new Set();
   for(const vc of ids){
    if(vc==null||seen.has(vc))continue;seen.add(vc);
    const cx=Number(root.camera_get_view_x(vc)),cy=Number(root.camera_get_view_y(vc)),cw=Number(root.camera_get_view_width(vc)),ch=Number(root.camera_get_view_height(vc));
    if(![cx,cy,cw,ch].every(Number.isFinite)||cw<=0||ch<=0)continue;
    return {cx,cy,cw,ch,rect,view:vc};
   }
   return null;
  }catch(_){return null;}
 }
 function hudTopForRects(rect,rects){
  let top=rect.top+rect.height;
  for(const r of rects||[]){
   if(!r||!(r.width>1)||!(r.height>1))continue;
   if(r.top>rect.top+rect.height*.45&&r.top<top)top=r.top;
  }
  return top;
 }
 function bottomHudInset(rect,rects){return Math.max(8,Math.round(rect.top+rect.height-hudTopForRects(rect,rects)+8));}
 function markerFitMargin(){
  let size=NaN;
  try{
   const raw=rootEl?.style?.getPropertyValue?.('--rbuxf-marker')||rootEl?.style?.['--rbuxf-marker']||'';
   size=parseFloat(raw);
  }catch(_){}
  if(!Number.isFinite(size)||size<=0)size=34;
  // Ring outer diameter is 1.44x the marker box; include glow/rounding slack so
  // a ring that would be clipped by the canvas edge is hidden, never clamped.
  return size*0.72+10;
 }
 function updateMarkers(){
  if(!rootEl)return;
  const rect=canvasRect();if(!rect)return;
  const cam=cameraMap(rect),lists=liveLists(),fit=markerFitMargin(),fallbacks=identityFallbacks(lists);
  resolvedPlayers={};
  for(const card of cards){
   const key=card.side+':'+card.slot,marker=markerNodes[key],line=lineNodes[key];if(!marker)continue;
   const p=resolveLivePlayer(card,lists,fallbacks);
   if(p)resolvedPlayers[key]=p;
   let sx=NaN,sy=NaN,show=false;
   if(cam&&p){
    const px=finite(p.x),py=finite(p.y),pz=finite(p.gmlz);
    if(Number.isFinite(px)&&Number.isFinite(py)){
     const feetY=py-(Number.isFinite(pz)?pz:0)+FEET_OFFSET;
     sx=(px-cam.cx)*rect.width/cam.cw;sy=(feetY-cam.cy)*rect.height/cam.ch;
     show=Number.isFinite(sx)&&Number.isFinite(sy)&&sx>=fit&&sx<=rect.width-fit&&sy>=fit&&sy<=rect.height-fit;
    }
   }
   if(!show){marker.style.display='none';if(line)line.style.display='none';try{marker.classList.remove('active');}catch(_){}continue;}
   marker.style.display='grid';marker.style.transform='translate('+sx.toFixed(1)+'px,'+sy.toFixed(1)+'px) translate(-50%,-50%)';
   try{marker.classList.toggle('active',!!card.active);}catch(_){}
   const anchor=(anchors[card.side]||[]).find(a=>a.key===key);
   if(line){
    if(!anchor||!vision){line.style.display='none';}
    else{
     const ax=anchor.x,ay=anchor.y,dir=card.side==='offense'?1:-1;
     const c1x=ax+dir*10,c1y=ay-Math.max(24,rect.height*.055);
     const c2x=sx-dir*18,c2y=sy+Math.max(22,rect.height*.05);
     line.setAttribute('d','M '+ax.toFixed(1)+' '+ay.toFixed(1)+' C '+c1x.toFixed(1)+' '+c1y.toFixed(1)+', '+c2x.toFixed(1)+' '+c2y.toFixed(1)+', '+sx.toFixed(1)+' '+sy.toFixed(1));
     line.style.display='block';
    }
   }
  }
 }
 function hideAllMarkers(){resolvedPlayers={};for(const k of Object.keys(markerNodes)){try{markerNodes[k].style.display='none';}catch(_){}}for(const k of Object.keys(lineNodes)){try{lineNodes[k].style.display='none';}catch(_){}}}
 function hideOverlay(){
  lastActive=false;vision=false;
  try{if(rootEl){rootEl.style.display='none';rootEl.classList.remove('rbuxf-on');rootEl.classList.remove('rbuxf-vision-on');}}catch(_){}
  if(hintEl)hintEl.style.display='none';
  hideAllMarkers();
  return {visible:false,cards:[],vision:false};
 }
 function summary(c){
  return c?{side:c.side,slot:c.slot,role:c.role,playerId:c.playerId,ability:c.ability,title:c.title,icon:c.icon,name:c.name,shortName:c.shortName,number:c.number,progress:c.progress,target:c.target,active:!!c.active,requirement:c.requirement,lossText:c.lossText,effect:c.effect,activeEffect:c.activeEffect}:null;
 }
 function refreshNow(force){
  try{
   if(destroyed||!installed)return {visible:false,cards:[],vision};
   const wasActive=lastActive;
   const active=gameActive();
   if(!active&&!wasActive&&!force)return {visible:false,cards:[],vision};
   if(!active)return hideOverlay();
   const rect=canvasRect();if(!rect)return hideOverlay();
   lastActive=true;
   const api=abilities(),doc=root.document;
   try{
    rootEl.style.display='block';rootEl.classList.add('rbuxf-on');if(hintEl)hintEl.style.display='';
    rootEl.style.left=rect.left+'px';rootEl.style.top=rect.top+'px';rootEl.style.width=rect.width+'px';rootEl.style.height=rect.height+'px';
    rootEl.style.setProperty('--rbuxf-vw',(rect.width/100).toFixed(3)+'px');rootEl.style.setProperty('--rbuxf-vh',(rect.height/100).toFixed(3)+'px');
    try{rootEl.classList.toggle('rbuxf-narrow',rect.width<=640);rootEl.classList.toggle('rbuxf-short',rect.height<=480);}catch(_){}
    const markerSize=Math.max(26,Math.min(46,rect.width*.041));rootEl.style.setProperty('--rbuxf-marker',markerSize.toFixed(1)+'px');
    if(hintEl)hintEl.style.top=Math.max(102,Math.min(160,rect.height*.197))+'px';
    // Keep the panels above the native broadcast scorebug when it sits at the bottom.
    let bottomInset=8;
    try{
     const rects=[];
     for(const id of ['rbc-scorebug','rbe-weekly-ticker','rbu-classic-scorebug']){
      const node=doc.getElementById?.(id);if(!node||node.hidden)continue;
      const cs=root.getComputedStyle?root.getComputedStyle(node):null;
      if(cs&&(cs.display==='none'||cs.visibility==='hidden'||Number(cs.opacity)===0))continue;
      const rr=node.getBoundingClientRect?.();if(rr&&rr.width>1&&rr.height>1)rects.push(rr);
     }
     bottomInset=bottomHudInset(rect,rects);
    }catch(_){}
    for(const side of ['offense','defense']){if(panels[side])panels[side].el.style.bottom=bottomInset+'px';}
    if(bottomInset!==lastBottomInset){lastBottomInset=bottomInset;if(cards.length){rebuildCards(doc);updateAnchors(rect);}}
   }catch(_){}
   const nowMs=now();
   if(typeof api?.xFactorLineup==='function'&&(force||!wasActive||!cards.length||nowMs-lastLineupAt>=280)){
    lastLineupAt=nowMs;
    let next=[];try{next=api.xFactorLineup(root.RBC27.controller())||[];}catch(_){next=[];}
    cards=Array.isArray(next)?next:[];
    const key=JSON.stringify(cards.map(c=>[c.side,c.slot,c.playerId,c.ability,c.title,c.name,c.shortName,c.number,c.progress,c.target,!!c.active,c.requirement,c.lossText,c.effect,c.activeEffect,playerSkin(c.player)]))+'|'+rect.width+'x'+rect.height;
    if(key!==cardKey){cardKey=key;rebuildCards(doc);updateAnchors(rect);}
   }
   if(!cards.length)return hideOverlay();
   // Refresh card state classes directly in case only progress/active changed without a lineup refresh.
   for(const card of cards){
    const key=card.side+':'+card.slot,node=cardNodes[key];if(node){
     try{node.classList.toggle('active',!!card.active);}catch(_){}
     const pipsEl=node.querySelector?.('.rbuxf-pips');
     if(pipsEl&&pipsEl.children)for(let i=0;i<pipsEl.children.length;i++){try{pipsEl.children[i].classList?.toggle('on',!!card.active||i<Number(card.progress||0));}catch(_){}}
    }
   }
   // Re-read card DOM rectangles every frame so Vision connectors follow any
   // responsive panel resize or ticker/scorebug lift immediately.
   updateAnchors(rect);
   updateMarkers();
   return {visible:true,vision,cards:cards.map(summary)};
  }catch(err){return {visible:false,cards:[],vision,error:String(err)};}
 }
 function loop(){
  try{refreshNow(false);}catch(_){}
  if(destroyed)return;
  if(typeof root.requestAnimationFrame==='function')raf=root.requestAnimationFrame(loop);
  else if(typeof root.setTimeout==='function')loopTimer=root.setTimeout(loop,100);
 }
 function install(){
  if(installed)return true;
  try{
   if(!root.document?.body) return false;
   if(!buildDOM())return false;
   bind();installed=true;destroyed=false;
   refreshNow(true);
   if(typeof root.requestAnimationFrame==='function')raf=root.requestAnimationFrame(loop);
   else if(typeof root.setTimeout==='function')loopTimer=root.setTimeout(loop,100);
   return true;
  }catch(_){installed=false;return false;}
 }
 function destroy(){
  destroyed=true;installed=false;
  try{if(raf!=null&&typeof root.cancelAnimationFrame==='function')root.cancelAnimationFrame(raf);}catch(_){}
  try{if(loopTimer!=null&&typeof root.clearTimeout==='function')root.clearTimeout(loopTimer);}catch(_){}
  raf=null;loopTimer=null;
  for(const [target,type,fn] of boundEvents)try{target.removeEventListener?.(type,fn);}catch(_){}
  boundEvents=[];
  vision=false;lastActive=false;lastBottomInset=-1;lastLineupAt=0;cards=[];cardKey='';anchors.offense=[];anchors.defense=[];resolvedPlayers={};for(const side of ['offense','defense']){identityCache[side].sig='';identityCache[side].map=new Map();}
  try{if(rootEl)rootEl.remove?.();}catch(_){}
  rootEl=null;linesEl=null;markersEl=null;hintEl=null;for(const k of Object.keys(panels))delete panels[k];for(const k of Object.keys(cardNodes))delete cardNodes[k];for(const k of Object.keys(markerNodes))delete markerNodes[k];for(const k of Object.keys(lineNodes))delete lineNodes[k];
 }
 function represents(player){
  try{
   if(!installed||!lastActive||!player)return false;
   // Only suppress a native marker for a live player that the overlay has
   // actually resolved and drawn this frame. An unresolved card never hides
   // the native marker of a real on-field player.
   for(const k of Object.keys(resolvedPlayers)){
    const p=resolvedPlayers[k];
    if(p&&(p===player||(p.gmlpmap!=null&&p.gmlpmap!==-4&&p.gmlpmap===player.gmlpmap)))return preSnap();
   }
   return false;
  }catch(_){return false;}
 }
 root.RBUXFactorOverlay={
  install,refresh:()=>refreshNow(true),setVision,openVision:()=>setVision(true),closeVision:()=>setVision(false),isVision:()=>vision,
  snapshot:()=>({installed,visible:lastActive,vision,cards:cards.map(summary)}),
  isLive:()=>!!(installed&&lastActive),
  bottomInset:bottomHudInset,
  represents,
  destroy,status:()=>installed?'installed':'waiting-for-dom'
 };
 if(!install()&&typeof root.setInterval==='function'){
  let tries=0;const timer=root.setInterval(()=>{if(install()||++tries>=80){root.clearInterval?.(timer);}},250);
 }
})(window);
