import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

export function patchLeagueArt(base) {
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
        const turf = await loadBowlImage(PRO_ROOT+'Fields/_Field.png',FIELD_TILE_WIDTH,FIELD_TILE_HEIGHT);
        return window.RBC27Logos.field(home,away,venue.neutral,turf);
      }`]
  ]);
}
