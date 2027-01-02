/* Original procedural face scans for historical NFL throwback and CFB rosters.
 * Native face scans live in html5game/Facescans and only cover a few current
 * college players. Every historical player receives a stable id
 * ("teamUid:normalizedname"); this module renders a detailed 27x33 pixel-art
 * bust for any id without a supplied bitmap and hands the sprite to the
 * native RBC27FaceScans loader. Green/magenta/red pixels are the native
 * uniform-recolour masks, so team colours still apply.
 *
 * These are generated original pixel-art portraits for identity continuity,
 * not photographs and not verified likenesses. Player identity references
 * point to Pro Football Reference (NFL) and Sports Reference CFB (college). */
(function(root){
 'use strict';
 if(!root||root.RBUFaceScans)return;
 const WIDTH=27,HEIGHT=33,MAX_SPRITES=400;
 const VALID_ID=/^\d+:[a-z0-9]+$/;
 const PRIMARY=[0,255,0,255],SECONDARY=[255,0,255,255],ACCENT=[255,0,0,255];
 const BODY_LINE=[18,20,26,255],WHITE=[238,238,234,255];
 const registry=new Map(),sprites=new Map();
 function rgb(r,g,b){return [r,g,b,255];}
 function mix(a,b,t){return [Math.round(a[0]+(b[0]-a[0])*t),Math.round(a[1]+(b[1]-a[1])*t),Math.round(a[2]+(b[2]-a[2])*t),255];}
 // Three native skin groups, each with three authentic undertone palettes.
 const SKIN=[
  [
   {hi:rgb(252,221,192),base:rgb(234,184,144),mid:rgb(208,151,110),lo:rgb(166,111,76),line:rgb(97,57,36),lip:rgb(182,96,86)},
   {hi:rgb(247,212,181),base:rgb(226,173,132),mid:rgb(199,143,101),lo:rgb(157,103,68),line:rgb(90,52,32),lip:rgb(174,91,81)},
   {hi:rgb(254,228,202),base:rgb(240,193,155),mid:rgb(216,160,119),lo:rgb(175,120,83),line:rgb(105,63,40),lip:rgb(190,103,93)}
  ],
  [
   {hi:rgb(232,181,129),base:rgb(202,144,96),mid:rgb(171,112,69),lo:rgb(128,80,46),line:rgb(76,44,24),lip:rgb(152,78,66)},
   {hi:rgb(225,172,120),base:rgb(195,137,89),mid:rgb(164,107,65),lo:rgb(121,75,43),line:rgb(72,40,22),lip:rgb(146,74,62)},
   {hi:rgb(238,188,138),base:rgb(210,152,104),mid:rgb(180,122,78),lo:rgb(137,89,53),line:rgb(82,49,28),lip:rgb(158,84,72)}
  ],
  [
   {hi:rgb(166,114,80),base:rgb(130,84,54),mid:rgb(100,62,38),lo:rgb(69,41,24),line:rgb(35,21,12),lip:rgb(112,58,48)},
   {hi:rgb(156,106,74),base:rgb(122,78,50),mid:rgb(93,57,35),lo:rgb(64,38,22),line:rgb(31,19,11),lip:rgb(106,54,44)},
   {hi:rgb(176,122,88),base:rgb(139,92,61),mid:rgb(108,68,43),lo:rgb(75,46,28),line:rgb(39,24,14),lip:rgb(118,62,52)}
  ]
 ];
 const HAIR=[
  {base:rgb(26,22,20),hi:rgb(68,60,54),dark:rgb(10,9,9)},
  {base:rgb(48,32,22),hi:rgb(82,58,40),dark:rgb(24,15,10)},
  {base:rgb(80,51,32),hi:rgb(118,80,52),dark:rgb(42,26,16)},
  {base:rgb(112,75,46),hi:rgb(150,108,72),dark:rgb(62,40,23)},
  {base:rgb(164,126,76),hi:rgb(204,168,112),dark:rgb(94,68,36)},
  {base:rgb(94,43,28),hi:rgb(134,70,46),dark:rgb(48,21,13)},
  {base:rgb(116,112,108),hi:rgb(166,162,156),dark:rgb(62,59,56)},
  {base:rgb(58,54,50),hi:rgb(132,128,122),dark:rgb(28,26,24)}
 ];
 const IRIS=[rgb(74,48,28),rgb(48,76,52),rgb(46,74,102),rgb(74,74,78),rgb(106,72,38),rgb(58,42,30)];
 const FACE_SHAPES=[
  [4.6,5.8,6.6,7.0,7.2,7.3,7.3,7.2,7.2,7.1,6.9,6.7,6.4,6.0,5.4,4.6,3.4,1.8],
  [5.0,6.2,7.0,7.4,7.6,7.6,7.5,7.5,7.4,7.4,7.2,7.0,6.8,6.5,6.0,5.4,4.2,2.2],
  [4.4,5.4,6.2,6.7,6.9,7.0,7.0,6.9,6.9,6.8,6.6,6.4,6.1,5.7,5.2,4.6,3.6,2.0]
 ];
 const HAIR_STYLES=['short','buzz','sidepart','fade','curly','afro','long','mullet','dreads','bald','flat'];
 const BEARDS=['none','stubble','mustache','goatee','beard','full'];
 const BODY_HALF=[4,6,8,10,11,12,12,12,12,12,12,12,12,12];
 const BODY_ROWS=19;
 function hash(s){
  let h=2166136261>>>0;
  for(let i=0;i<String(s).length;i++){h^=String(s).charCodeAt(i);h=Math.imul(h,16777619)>>>0;}
  return h>>>0;
 }
 function prng(seed){
  let a=seed>>>0;
  return function(){
   a=(a+0x6D2B79F5)>>>0;
   let t=a;
   t=Math.imul(t^(t>>>15),t|1);
   t^=t+Math.imul(t^(t>>>7),t|61);
   return ((t^(t>>>14))>>>0)/4294967296;
  };
 }
 function validId(id){return typeof id==='string'&&VALID_ID.test(id);}
 function parseUid(id){const n=Number(String(id).split(':')[0]);return Number.isInteger(n)?n:0;}
 function sportFor(id,meta){
  if(meta&&meta.sport==='nfl')return 'nfl';
  if(meta&&(meta.sport==='cfb'||meta.sport==='college'))return 'cfb';
  const uid=parseUid(id);
  return uid>=900000&&uid<900032?'nfl':'cfb';
 }
 function clampSkin(v){const n=Number(v);return Number.isInteger(n)&&n>=0&&n<=2?n:null;}
 function register(id,meta){
  if(!validId(id))return null;
  const next={...(registry.get(id)||{})};
  if(meta&&typeof meta==='object'){
   for(const k of ['name','first','last','pos','sport','teamUid','source','year','age','position']){
    if(meta[k]!=null&&meta[k]!=='')next[k]=meta[k];
   }
   const skin=clampSkin(meta.skin);
   if(skin!=null)next.skin=skin;
  }
  registry.set(id,next);
  return Object.freeze({...next});
 }
 function numMap(map,key){
  try{return typeof root.ds_map_find_value==='function'&&map!=null&&map!==-4?root.ds_map_find_value(map,key):undefined;}catch(_){return undefined;}
 }
 function metaFor(id,map){
  const base={...(registry.get(id)||{})};
  if(map!=null){
   const skin=clampSkin(numMap(map,'skin'));
   if(skin!=null)base.skin=skin;
   const age=Number(numMap(map,'age'));
   if(Number.isFinite(age)&&age>=16&&age<=55)base.age=age;
   const first=String(numMap(map,'fname')||'').trim();
   const last=String(numMap(map,'lname')||'').trim();
   if(first||last)base.name=(first+' '+last).trim();
   const pos=numMap(map,'rb_depth_pos')||numMap(map,'position');
   if(pos!=null&&String(pos).trim())base.position=String(pos).trim();
  }
  if(base.skin==null)base.skin=hash('skin|'+id)%3;
  if(base.name==null){
   const raw=String(id).split(':').slice(1).join(':');
   base.name=raw.replace(/(^|[^a-z])([a-z])/g,function(m,a,b){return a+b.toUpperCase();});
  }
  return base;
 }
 function pixelsFor(id,meta){
  meta=meta||metaFor(id);
  const seed=hash('rbu-face|'+String(id));
  const rnd=prng(seed);
  const skinGroup=clampSkin(meta.skin);
  const pal=SKIN[skinGroup==null?seed%3:skinGroup][Math.floor(rnd()*3)];
  let hair=HAIR[Math.floor(rnd()*HAIR.length)];
  const age=Number(meta.age)||0;
  if(age>=36&&rnd()<.35)hair=HAIR[6];
  else if(age>=42&&rnd()<.55)hair=HAIR[7];
  const style=HAIR_STYLES[Math.floor(rnd()*HAIR_STYLES.length)];
  const beardRoll=rnd();
  const beard=beardRoll<.2?'none':beardRoll<.35?'stubble':beardRoll<.49?'mustache':beardRoll<.66?'goatee':beardRoll<.84?'beard':'full';
  const shape=FACE_SHAPES[Math.floor(rnd()*FACE_SHAPES.length)];
  const iris=IRIS[Math.floor(rnd()*IRIS.length)];
  const expression=rnd();
  const gaze=rnd()<.38?(rnd()<.5?-1:1):0;
  const partRight=rnd()<.5;
  const out=new Uint8ClampedArray(WIDTH*HEIGHT*4);
  function px(x,y,c){
   if(!c||x<0||y<0||x>=WIDTH||y>=HEIGHT)return;
   const i=(y*WIDTH+x)*4;
   out[i]=c[0];out[i+1]=c[1];out[i+2]=c[2];out[i+3]=c[3]==null?255:c[3];
  }
  function hline(y,x1,x2,c){for(let x=x1;x<=x2;x++)px(x,y,c);}
  // Torso: native uniform masks green (primary), magenta (secondary), red trim.
  for(let r=0;r<BODY_HALF.length;r++){
   const y=BODY_ROWS+r,half=BODY_HALF[r],L=13-half,R=13+half;
   for(let x=L;x<=R;x++){
    let c=PRIMARY;
    const edge=Math.min(x-L,R-x);
    if(edge===0)c=BODY_LINE;
    else if(y<=21)c=SECONDARY;
    else if(y<=27&&edge<=1)c=SECONDARY;
    else if(y>=30&&edge<=1)c=SECONDARY;
    else if(y===24&&Math.abs(x-13)>=7)c=SECONDARY;
    else if(y===23&&(x===10||x===16))c=ACCENT;
    px(x,y,c);
   }
  }
  // Collar line and jersey seam details.
  hline(20,9,17,SECONDARY);px(9,20,BODY_LINE);px(17,20,BODY_LINE);
  hline(23,8,18,WHITE);px(9,23,PRIMARY);px(17,23,PRIMARY);
  // Neck behind chin.
  for(let y=14;y<=18;y++){
   const h=y<=16?2:1;
   for(let x=13-h;x<=13+h;x++)px(x,y,y>=17?pal.mid:(x>13?pal.mid:pal.base));
  }
  // Ears.
  for(let y=8;y<=12;y++){
   px(5,y,y===8||y===12?pal.mid:pal.base);px(4,y,pal.lo);
   px(21,y,y===8||y===12?pal.mid:pal.base);px(22,y,pal.lo);
   px(5,y===9?9:y,pal.line);
   px(21,y===9?9:y,pal.line);
  }
  // Head base with directional shading and outline.
  for(let y=0;y<18;y++){
   const half=shape[y],L=Math.round(13-half),R=Math.round(13+half);
   for(let x=L;x<=R;x++){
    let c=pal.base;
    if(x===L||x===R)c=pal.line;
    else if(y===17)c=pal.mid;
    else if(x>=R-1)c=pal.mid;
    else if(x===R-2&&y>=5&&y<=13)c=pal.mid;
    else if(x===L+2&&y>=10&&y<=14)c=pal.mid;
    else if(x===L+1&&y>=4&&y<=9)c=pal.hi;
    else if(y===17)c=pal.mid;
    px(x,y,c);
   }
  }
  // Forehead, cheek and jaw shading.
  px(11,4,pal.hi);px(12,4,pal.hi);px(13,4,pal.hi);
  px(10,10,pal.mid);px(11,11,pal.mid);px(10,12,pal.mid);
  px(15,11,pal.mid);px(16,11,pal.mid);
  px(11,15,pal.mid);px(12,16,pal.mid);px(14,16,pal.mid);
  // Hair ranges per style (coverage mask, textured and outlined below).
  const hairMask=new Uint8Array(WIDTH*HEIGHT);
  function hairRange(y,l,r){for(let x=Math.max(0,l);x<=Math.min(WIDTH-1,r);x++){if(y>=0&&y<HEIGHT)hairMask[y*WIDTH+x]=1;}}
  if(style==='short'){
   hairRange(0,8,18);hairRange(1,6,20);hairRange(2,5,21);hairRange(3,6,20);
   hairRange(4,6,7);hairRange(4,19,20);hairRange(5,6,6);hairRange(5,20,20);
  }else if(style==='buzz'){
   hairRange(0,9,17);hairRange(1,7,19);hairRange(2,6,20);hairRange(3,6,7);hairRange(3,19,20);
  }else if(style==='sidepart'){
   hairRange(0,7,19);hairRange(1,5,21);hairRange(2,5,21);hairRange(3,5,21);
   hairRange(4,6,7);hairRange(4,19,20);
   if(partRight){hairRange(4,7,15);hairRange(5,8,12);hairRange(5,6,7);}
   else{hairRange(4,11,19);hairRange(5,14,18);hairRange(5,20,20);}
  }else if(style==='fade'){
   hairRange(0,7,19);hairRange(1,6,20);hairRange(2,6,20);hairRange(3,6,20);
   hairRange(4,6,6);hairRange(4,20,20);
   hairRange(5,6,6);hairRange(5,20,20);hairRange(6,6,6);hairRange(6,20,20);
  }else if(style==='curly'){
   hairRange(0,7,19);hairRange(1,5,21);hairRange(2,4,22);hairRange(3,4,22);
   hairRange(4,4,6);hairRange(4,20,22);hairRange(5,4,6);hairRange(5,20,22);hairRange(6,5,6);hairRange(6,20,21);
  }else if(style==='afro'){
   hairRange(0,6,20);hairRange(1,4,22);hairRange(2,3,23);hairRange(3,3,23);
   hairRange(4,2,24);hairRange(5,3,23);hairRange(6,4,6);hairRange(6,20,22);
   hairRange(7,5,6);hairRange(7,20,21);
  }else if(style==='long'){
   hairRange(0,7,19);hairRange(1,5,21);hairRange(2,5,21);hairRange(3,5,21);
   for(let y=4;y<=14;y++){hairRange(y,4,5);hairRange(y,21,22);}
   hairRange(4,5,7);hairRange(4,19,21);
  }else if(style==='mullet'){
   hairRange(0,8,18);hairRange(1,6,20);hairRange(2,5,21);hairRange(3,6,20);
   hairRange(4,6,7);hairRange(4,19,20);
   for(let y=4;y<=13;y++){hairRange(y,5,6);hairRange(y,20,21);}
  }else if(style==='dreads'){
   hairRange(0,7,19);hairRange(1,5,21);hairRange(2,5,21);hairRange(3,5,21);
   hairRange(4,5,7);hairRange(4,19,21);
   for(let y=4;y<=12;y++){if(y%3!==2){hairRange(y,4,5);hairRange(y,21,22);}}
  }else if(style==='bald'){
   hairRange(4,6,7);hairRange(4,19,20);hairRange(5,6,6);hairRange(5,20,20);
   hairRange(6,6,6);hairRange(6,20,20);
   px(10,1,pal.hi);px(11,1,pal.hi);px(12,1,pal.hi);
  }else{ // flat top / high fade
   hairRange(0,5,21);hairRange(1,4,22);hairRange(2,4,22);hairRange(3,5,21);
   hairRange(4,6,7);hairRange(4,19,20);hairRange(5,6,6);hairRange(5,20,20);
  }
  // Paint hair texture and contour.
  for(let y=0;y<HEIGHT;y++){
   for(let x=0;x<WIDTH;x++){
    if(!hairMask[y*WIDTH+x])continue;
    const up=y>0&&hairMask[(y-1)*WIDTH+x];
    const down=y<HEIGHT-1&&hairMask[(y+1)*WIDTH+x];
    const left=x>0&&hairMask[y*WIDTH+x-1];
    const right=x<WIDTH-1&&hairMask[y*WIDTH+x+1];
    let c=hair.base;
    if(!up||!left||!right)c=hair.dark;
    else if(!down)c=pal.line;
    else if((x*7+y*11+seed)%17===0)c=hair.hi;
    else if((x*5+y*13+seed)%29===0)c=hair.dark;
    else if(y<=1&&x>=9&&x<=15)c=hair.hi;
    px(x,y,c);
   }
  }
  // Eyebrows.
  const browColor=mix(hair.base,hair.dark,.35);
  px(8,6,browColor);px(9,6,browColor);px(10,5+(seed%2),browColor);
  px(16,5+((seed>>1)%2),browColor);px(17,6,browColor);px(18,6,browColor);
  // Eyes.
  function eye(cx,dir){
   hline(7,cx-1,cx+1,WHITE);
   hline(8,cx-1,cx+1,WHITE);
   const ix=cx+dir;
   px(ix,7,iris);px(ix,8,mix(iris,[12,10,8,255],.65));
  }
  eye(9,gaze);
  eye(17,gaze);
  // Nose bridge, wings and nostrils.
  px(12,8,pal.hi);px(12,9,pal.hi);px(12,10,pal.hi);
  px(14,8,pal.mid);px(14,9,pal.mid);px(14,10,pal.mid);px(14,11,pal.mid);
  px(13,11,pal.hi);
  px(11,12,pal.mid);px(12,12,pal.line);px(13,12,pal.mid);px(14,12,pal.line);px(15,12,pal.mid);
  // Mouth with shaded lips.
  const lipUpper=mix(pal.lip,pal.line,.32),lipLower=pal.lip,lipLine=mix(pal.lip,pal.line,.62);
  if(expression<.38){
   hline(13,10,16,lipUpper);px(9,13,mix(pal.lip,pal.mid,.5));px(17,13,mix(pal.lip,pal.mid,.5));
   hline(13,11,15,lipLine);
   hline(14,11,15,lipLower);
  }else if(expression<.74){
   hline(13,10,16,lipUpper);hline(13,11,15,lipLine);hline(14,11,15,lipLower);
  }else{
   hline(13,10,16,lipUpper);hline(13,11,15,lipLine);hline(14,11,15,lipLower);
   px(10,13,pal.mid);px(16,13,pal.mid);
  }
  px(11,15,pal.mid);px(12,15,pal.mid);px(13,15,pal.mid);px(14,15,pal.mid);px(15,15,pal.mid);
  // Facial hair.
  function beardPix(x,y){
   if(x<0||y<0||x>=WIDTH||y>=HEIGHT)return;
   const m=(x*7+y*11+seed)%23;
   px(x,y,m===0?hair.hi:m<6?hair.dark:hair.base);
  }
  if(beard==='stubble'){
   for(let y=11;y<=16;y++){
    const half=shape[y],L=Math.round(13-half)+1,R=Math.round(13+half)-1;
    for(let x=L;x<=R;x++)if(((x*5+y*7+seed)%9)===0)px(x,y,mix(pal.base,pal.lo,.45));
   }
   px(13,12,mix(pal.base,pal.lo,.45));
  }else if(beard==='mustache'||beard==='goatee'||beard==='beard'||beard==='full'){
   for(let x=10;x<=16;x++){if(x===13&&beard==='mustache'&&seed%3===0)continue;beardPix(x,12);}
   if(beard!=='mustache'){
    for(let y=14;y<=17;y++){
     const half=shape[y],L=Math.round(13-half)+2,R=Math.round(13+half)-2;
     const lo=y===17?Math.max(L,11):L,hi=y===17?Math.min(R,15):R;
     for(let x=lo;x<=hi;x++){
      if(y<=14&&x>=12&&x<=14&&beard==='goatee')continue;
      beardPix(x,y);
     }
    }
    px(11,14,pal.mid);px(15,14,pal.mid);
   }
   if(beard==='beard'||beard==='full'){
    for(let y=11;y<=16;y++){
     const half=shape[y],L=Math.round(13-half)+1,R=Math.round(13+half)-1;
     const width=y<=12?1:2;
     for(let x=L;x<=L+width;x++)if(x<10)beardPix(x,y);
     for(let x=R-width;x<=R;x++)if(x>16)beardPix(x,y);
    }
    if(beard==='full'){
     for(let x=11;x<=15;x++)beardPix(x,15);
     for(let x=12;x<=14;x++)beardPix(x,16);
    }
   }
   // Connect sideburns.
   if(beard==='beard'||beard==='full'){
    px(7,9,hair.base);px(7,10,hair.base);px(19,9,hair.base);px(19,10,hair.base);
   }
  }
  // Age lines and a stable small detail mark for extra character.
  if(age>=34){px(10,3,pal.mid);px(12,3,pal.mid);px(14,3,pal.mid);px(16,3,pal.mid);}
  if(age>=38){
   px(7,8,pal.mid);px(7,9,pal.mid);px(19,8,pal.mid);px(19,9,pal.mid);
   px(11,5,pal.mid);px(15,5,pal.mid);
  }
  if(seed%11===0){const mx=seed%2?10:16,my=11;px(mx,my,pal.lo);}
  // Clip the top edge to the head/hair silhouette: corners stay transparent.
  for(let y=0;y<HEIGHT;y++){
   for(let x=0;x<WIDTH;x++){
    if(y===0&&!hairMask[y*WIDTH+x]){const i=(y*WIDTH+x)*4;out[i]=out[i+1]=out[i+2]=out[i+3]=0;}
   }
  }
  return out;
 }
 function makeDataUrl(pixels){
  if(!root.document||typeof root.document.createElement!=='function')return null;
  try{
   const canvas=root.document.createElement('canvas');
   canvas.width=WIDTH;canvas.height=HEIGHT;
   const ctx=canvas.getContext&&canvas.getContext('2d');
   if(!ctx)return null;
   const image=typeof ctx.createImageData==='function'?ctx.createImageData(WIDTH,HEIGHT):ctx.getImageData(0,0,WIDTH,HEIGHT);
   image.data.set(pixels);
   ctx.putImageData(image,0,0);
   return canvas.toDataURL('image/png');
  }catch(_){return null;}
 }
 function release(key){
  const entry=sprites.get(key);if(!entry)return;
  sprites.delete(key);
  try{if(typeof root.sprite_delete==='function')root.sprite_delete(entry.sprite);}catch(_){}
 }
 function spriteFor(id,base,map){
  if(!validId(id)||base==null)return base;
  const meta=metaFor(id,map);
  const key=id+'|'+meta.skin+'|'+(Number(meta.age)||0)+'|'+String(meta.sport||sportFor(id,meta));
  let entry=sprites.get(key);
  if(entry){
   sprites.delete(key);sprites.set(key,entry);
  }else{
   const pixels=pixelsFor(id,meta);
   const url=makeDataUrl(pixels);
   if(!url||typeof root.sprite_add!=='function')return base;
   let sprite;
   try{sprite=root.sprite_add(url,1,false,false,root.sprite_get_xoffset(base),root.sprite_get_yoffset(base));}
   catch(_){return base;}
   entry={sprite:sprite,aligned:false};
   sprites.set(key,entry);
   while(sprites.size>MAX_SPRITES){const first=sprites.keys().next().value;release(first);}
  }
  try{
   if(entry.sprite<0||typeof root.sprite_exists!=='function'||!root.sprite_exists(entry.sprite))return base;
   if(root.sprite_get_width(entry.sprite)<=0||root.sprite_get_height(entry.sprite)<=0)return base;
   if(!entry.aligned){
    const dx=Math.round((root.sprite_get_width(base)-root.sprite_get_width(entry.sprite))/2);
    const dy=root.sprite_get_height(base)-root.sprite_get_height(entry.sprite);
    root.sprite_set_offset(entry.sprite,root.sprite_get_xoffset(base)-dx,root.sprite_get_yoffset(base)-dy);
    entry.aligned=true;
   }
   return entry.sprite;
  }catch(_){return base;}
 }
 function reference(id,meta){
  meta=meta||metaFor(id);
  const name=encodeURIComponent(String(meta.name||String(id).split(':').slice(1).join('')||id));
  return sportFor(id,meta)==='nfl'?
   'https://www.pro-football-reference.com/search/search.fcgi?search='+name:
   'https://www.sports-reference.com/cfb/search/search.fcgi?search='+name;
 }
 function coverage(){
  return {
   width:WIDTH,height:HEIGHT,
   nfl:{first:1967,last:2025},cfb:{first:1967,last:2026},
   mode:'generated-pixel-art',
   likeness:'stylized original portraits keyed by stable player id; not photographs or verified likenesses',
   references:{nfl:'Pro Football Reference',cfb:'Sports Reference CFB'}
  };
 }
 function stats(){return {registered:registry.size,cachedSprites:sprites.size,width:WIDTH,height:HEIGHT};}
 function clearCache(){for(const k of [...sprites.keys()])release(k);}
 // Card portraits share the player's face, with a wider shoulder silhouette
 // and exposed arms. Leave the native in-game sprite dimensions untouched.
 function rosterPixels(id,meta){
  const src=pixelsFor(id,meta),w=35,h=37,out=new Uint8ClampedArray(w*h*4);
  const skin=src.slice((17*27+13)*4,(17*27+13)*4+3);
  const shade=skin.map(v=>Math.round(v*.78));
  const put=(x,y,c)=>{const i=4*(y*w+x);out.set(c,i);out[i+3]=255;};
  for(let y=18;y<h;y++){
   const t=y-18,half=[9,12,14,15,15,15,14,14,13][t]??(t<13?9:8);
   for(const sign of [-1,1]){
    if(t>=6){
     const arm=12+Math.floor((t-6)/4);
     for(let x=arm-2;x<=arm+2;x++)put(17+sign*x,y,x===arm-2||t===6?shade:skin);
    }
    for(let x=0;x<=half;x++){
     let c=PRIMARY;
     if(t<3&&x<=4-t)c=skin;
     else if(t<4&&x===5-t||t===5&&x>=10)c=SECONDARY;
     else if(t===6&&x>=10)c=ACCENT;
     else if(t>8&&x===half)c=BODY_LINE;
     put(17+sign*x,y,c);
    }
   }
  }
  for(let y=0;y<19;y++)for(let x=0;x<27;x++){
   const i=(y*27+x)*4;if(src[i+3])put(x+4,y,src.subarray(i,i+3));
  }
  return out;
 }
 const api={rosterPixels,width:WIDTH,height:HEIGHT,validId,register,metaFor,pixelsFor,render:pixelsFor,spriteFor,reference,coverage,stats,clearCache,registry:()=>new Map(registry)};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root)root.RBUFaceScans=api;
})(typeof window!=='undefined'?window:null);
