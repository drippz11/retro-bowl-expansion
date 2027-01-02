import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
const src=f=>readFileSync(new URL('./'+f,import.meta.url),'utf8');
function load(extra={}){
 const root={...extra};
 runInNewContext(src('face-scans.js'),{window:root});
 return root;
}
function paletteOf(root,pixels){
 const colors=new Set();
 for(let i=0;i<pixels.length;i+=4){if(pixels[i+3])colors.add(pixels[i]+','+pixels[i+1]+','+pixels[i+2]);}
 return colors;
}
test('generated face scans cover NFL throwbacks and CFB across 1967-2026 with stable ids',()=>{
 const root=load(),api=root.RBUFaceScans;
 assert.equal(api.width,27);assert.equal(api.height,33);
 const cov=api.coverage();
 assert.deepEqual({...cov.nfl},{first:1967,last:2025});
 assert.deepEqual({...cov.cfb},{first:1967,last:2026});
 const ids=['900000:tomlandry','900031:jerryrice','142:gunnerstockton','64:archmanning','149:teemartin','38:playerx'];
 for(const id of ids){
  assert.equal(api.validId(id),true,id);
  const a=api.pixelsFor(id,{skin:0,year:1967}),b=api.pixelsFor(id,{skin:0,year:2026});
  assert.equal(a.length,27*33*4);
  assert.deepEqual(Array.from(a),Array.from(b),'same player id must keep the same face in every season');
  assert.equal(a[0*4+3],0,'top corner must stay transparent');
  const colors=paletteOf(root,a);
  assert.ok(colors.has('0,255,0'),'green uniform mask missing');
  assert.ok(colors.has('255,0,255'),'magenta uniform mask missing');
  assert.ok(colors.size>=10,'portrait should use detailed shading');
  assert.ok(api.reference(id).includes('reference.com'),'identity reference missing');
 }
 const uids=new Set();
 const renders=new Set();
 for(let i=0;i<40;i++){
  const id='9000'+(10+i%20)+':player'+i;
  const px=api.pixelsFor(id,{skin:i%3});
  renders.add(Array.from(px).join(','));
  uids.add(id);
 }
 assert.equal(renders.size,40,'every player id must generate a distinct face scan');
 assert.equal(uids.size,40);
});
test('skin tones follow the roster skin group and never derive from a name',()=>{
 const root=load(),api=root.RBUFaceScans;
 const id='142:histplayer';
 const samples=[0,1,2].map(skin=>Array.from(api.pixelsFor(id,{skin})).join(','));
 assert.equal(new Set(samples).size,3);
 for(const skin of [0,1,2]){
  const a=api.pixelsFor(id,{skin});
  let sum=0,n=0;
  for(let y=2;y<15;y++)for(let x=9;x<18;x++){
   const i=(y*27+x)*4;if(a[i+3]&&a[i]!==0||a[i+3]&&a[i+1]!==255){sum+=a[i]+a[i+1]+a[i+2];n++;}
  }
  assert.ok(n>20);
 }
 // Skin group 0 is lighter on average than skin group 2.
 function brightness(px){let s=0,n=0;for(let i=0;i<px.length;i+=4)if(px[i+3]&&px[i+1]>60){s+=px[i]+px[i+1]+px[i+2];n++;}return s/n;}
 assert.ok(brightness(api.pixelsFor(id,{skin:0}))>brightness(api.pixelsFor(id,{skin:2})));
 assert.notDeepEqual(Array.from(api.pixelsFor(id,{skin:0})),Array.from(api.pixelsFor(id,{skin:1})));
});
test('historical validation registers every player and opening NFL rosters get face scan ids',()=>{
 const scanId=(uid,name)=>String(uid)+':'+String(name).toLowerCase().replace(/[^a-z0-9]/g,'');
 const root={RBC27FaceScans:{rosterId:scanId}};
 for(const f of ['appearance.js','face-scans.js','historical-rosters.js','historical-exhibition.js'])runInNewContext(src(f),{window:root});
 const pack=root.RBUHistoricalPacks[0];
 const lineup=root.RBUHistoricalExhibition.validate(pack);
 assert.equal(lineup.players.length,24);
 for(const p of lineup.players){
  assert.ok(p.rb_facescan_id&&root.RBUFaceScans.registry().has(p.rb_facescan_id));
  const meta=root.RBUFaceScans.metaFor(p.rb_facescan_id);
  assert.equal(meta.sport,'cfb');
  assert.equal(meta.name,p.name);
  assert.ok(Number.isInteger(meta.skin));
  assert.equal(meta.year,pack.year);
 }
 const slots='QB RB WR WR WR TE OL OL OL OL OL DL DL DL DL OLB OLB MLB DB DB S S K P'.split(' ');
 const teams=Array.from({length:32},(_,t)=>slots.map((pos,i)=>['nfl-id-'+t+'-'+i,'Player'+i,'Name'+i,22]));
 const third={RBC27:{},RBC27FaceScans:{rosterId:scanId},RBUNFLRosterIndex:{1967:teams,2025:teams}};
 for(const f of ['appearance.js','face-scans.js','nfl-history.js'])runInNewContext(src(f),{window:third});
 const opening=third.RBUNFLHistory.opening(1967);
 assert.equal(opening.length,32);
 for(let t=0;t<32;t++){
  for(const p of opening[t])assert.equal(p.rb_facescan_id,scanId(900000+t,p.name));
 }
 const qb=opening[0][0];
 assert.ok(third.RBUFaceScans.registry().has(qb.rb_facescan_id));
 const meta=third.RBUFaceScans.metaFor(qb.rb_facescan_id);
 assert.equal(meta.sport,'nfl');assert.equal(meta.year,1967);assert.equal(meta.skin,qb.skin);
 assert.ok(third.RBUFaceScans.reference(qb.rb_facescan_id).startsWith('https://www.pro-football-reference.com/'));
 assert.ok(third.RBUFaceScans.reference('142:gunnerstockton').includes('sports-reference.com/cfb'));
});
test('native fallback creates, aligns and caches one sprite per generated id',()=>{
 const added=[],offsets=[];
 const ctx={
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}
 };
 const root=load({
  document:{createElement:()=>({width:0,height:0,getContext:()=>ctx,toDataURL:()=>'data:image/png;base64,RBU'})},
  sprite_add:url=>{added.push(url);return 700+added.length;},
  sprite_exists:()=>true,
  sprite_get_width:id=>id===5?27:27,
  sprite_get_height:id=>id===5?33:33,
  sprite_get_xoffset:()=>4,
  sprite_get_yoffset:()=>28,
  sprite_set_offset:(id,x,y)=>offsets.push([id,x,y])
 });
 const api=root.RBUFaceScans;
 assert.equal(api.spriteFor('900000:player0',5,{skin:1}),701);
 assert.equal(added.length,1);
 assert.equal(api.spriteFor('900000:player0',5,{skin:1}),701,'second draw reuses the cached sprite');
 assert.equal(added.length,1);
 assert.equal(offsets.length,1);
 assert.equal(offsets[0][1],4);assert.equal(offsets[0][2],28);
 // No DOM -> graceful fallback to the native generic face.
 const plain=load();
 assert.equal(plain.RBUFaceScans.spriteFor('142:abc',5),5);
});
test('patch script rewires the upstream face-scan hook and stays idempotent in shape',()=>{
 const patch=src('patch-face-scans.mjs');
 assert.ok(patch.includes('root.RBUFaceScans&&root.RBUFaceScans.spriteFor'));
 assert.ok(patch.includes('spriteFor(nativeId(map),generic,map)'));
 assert.ok(!src('face-scans.js').includes('RBC27FaceScans={'));
});

test('roster portraits preserve the same head with visible arms and team color masks',()=>{
 const fs=load().RBUFaceScans;
 for(const skin of [0,1,2]){
  const id='test:starter'+skin,face=fs.pixelsFor(id,{skin}),card=fs.rosterPixels(id,{skin});
  assert.equal(card.length,35*37*4);
  for(let y=0;y<17;y++)assert.deepEqual(card.slice(4*(y*35+4),4*(y*35+31)),face.slice(y*108,y*108+108));
  assert.equal(card[(31*35+4)*4+3],255);
  assert.ok(paletteOf(fs,card).has('0,255,0'));
 }
});
