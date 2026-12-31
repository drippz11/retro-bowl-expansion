import {readdirSync,readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

// Embed the art in the deployed loader. No remote assets or cache-busted requests.
export function packClubs(base, folder=new URL('../logos/',import.meta.url)){
  const path=join(base,'js','expansion-logos.js');
  const source=readFileSync(path,'utf8');
  const pack={};
  for(const file of readdirSync(folder).sort()){
    if(!/^[a-z0-9-]+\.(svg|png)$/.test(file))continue;
    const [key,ext]=file.split('.');
    const data=readFileSync(new URL(file,folder));
    if(ext==='png' && data.toString('hex',0,8)!=='89504e470d0a1a0a')continue;
    (pack[key]??={})[ext]='data:image/'+(ext==='png'?'png':'svg+xml')+';base64,'+data.toString('base64');
  }
  for(const [,city,mascot] of readFileSync(new URL('./cfl-mode.js',import.meta.url),'utf8').matchAll(/club\('([^']+)',\s*'([^']+)'/g)){
    const key=(city+' '+mascot).toLowerCase().replace(/\./g,'').replace(/[^a-z0-9]+/g,'-');
    if(!pack[key]?.svg)throw Error('Missing league badge '+key);
  }
  const marker='const clubPack = {};';
  if(!source.includes(marker))throw Error('Missing club pack marker');
  writeFileSync(path,source.replace(marker,()=> 'const clubPack = '+JSON.stringify(pack)+';'));
}

export function patchLeagueArt(base) {
  packClubs(base);
  function patch(file, edits) {
    const path = join(base, 'js', file);
    let source = readFileSync(path,'utf8');
    for (const [anchor,replacement] of edits) {
      if (source.split(anchor).length !== 2) throw Error('League art anchor changed in '+file+': '+anchor);
      source = source.replace(anchor,replacement);
    }
    writeFileSync(path, source);
  }

  // Attach artwork to the match venue so it expires with the session.
  patch('p2155fe67800f4efef76dfe8cffc3e0fef8fa26653034171126ad3221e03e9eff.js', [
    ['venue:venue(s),primetime:window', 'venue:{...venue(s),leagueArt:options.leagueArt},primetime:window'],
    ['function logoUrl(uid){', `function logoUrl(uid){
      const stadium = session?.venue;
      if (stadium?.leagueArt) {
        for (const side of ['home','away']) {
          if (stadium[side].uid === Number(uid)) return root.RBC27Logos.url(stadium.leagueArt[side]);
        }
      }`]
  ]);
  patch('pa2d6b0df1d17e728942616b09ca168eda9c90770c9ad0380af3a611786163e27.js', [
    ["const proFieldKey=v=>'pro|'", "const proFieldKey=v=>(v.leagueArt ? v.leagueArt.home.code+'|'+v.leagueArt.away.code+'|' : 'pro|')"],
    ['async function franchiseTile(venue) {', `async function franchiseTile(venue) {
      if (venue.leagueArt) {
        const {home,away} = venue.leagueArt;
        await window.RBC27Logos.loaded;
        const turf = await loadBowlImage(PRO_ROOT+'Fields/_Field.png',FIELD_TILE_WIDTH,FIELD_TILE_HEIGHT);
        return window.RBC27Logos.field(home,away,venue.neutral,turf);
      }`]
  ]);
}

