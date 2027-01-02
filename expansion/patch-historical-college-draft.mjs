import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const base=process.argv[2];if(!base)throw Error('Game directory required');
const file=join(base,'js','p832948bb49b860bad2df2547dda42c88f6702c0d5739977782b68e41fda5b86c.js');
let s=readFileSync(file,'utf8');
if(s.includes('/* RBUHistoricalCollegeDraft */')){console.log('Historical college draft already patched');process.exit(0);}
const edits=[
 ['      state.rbCollegeYear = num(cur.gmlyear, 1) - 1; // no draft yet for this college year',
  `      state.rbCollegeYear = num(cur.gmlyear, 1) - 1; // no draft yet for this college year
      /* RBUHistoricalCollegeDraft */
      try { root.RBUHistoricalCollegeDraft?.ensureFor?.(cur, state); } catch (_) {}`],
 ['  function ready(m) {\n    if (state.phase === \'season\') return syncPaused() ||',
  `  function ready(m) {
    try { if (state && world(m)) root.RBUHistoricalCollegeDraft?.ensureFor?.(m, state); } catch (_) {}
    if (state.phase === 'season') return syncPaused() ||`],
 ['  function step() { C.advance(state); advanced(); }',
  `  function step() {
    try { var rbuDraftMaster = RBC27.master(); if (state && world(rbuDraftMaster)) root.RBUHistoricalCollegeDraft?.ensureFor?.(rbuDraftMaster, state); } catch (_) {}
    C.advance(state); advanced();
  }`],
 ["    try { cpuDraftees(m, list); } catch (e) { console.warn('[NFL league] CPU draftees skipped', e); }\n    list = P.eligibleClass(list, state);\n    return all ? list : P.classOf(list);",
  `    try { cpuDraftees(m, list); } catch (e) { console.warn('[NFL league] CPU draftees skipped', e); }
    try {
      var rbuHistoricalDraft = root.RBUHistoricalCollegeDraft;
      if (rbuHistoricalDraft && state && world(m)) list = rbuHistoricalDraft.apply(list, m, state) || list;
    } catch (e) { console.warn('[NFL league] Historical college class skipped', e); }
    list = P.eligibleClass(list, state);
    return all ? list : P.classOf(list);`],
 ["  var boardCache = null, boardSelected = null, boardFilter = 'all', boardPosition = 'all', positionPicker = null, boardNotice = '';",
  `  var boardCache = null, boardSelected = null, boardFilter = 'all', boardPosition = 'all', positionPicker = null, boardNotice = '';
  if (typeof root.addEventListener === 'function') root.addEventListener('rbu-historical-college-class', function () {
    boardCache = null;
    try { if (view === 'board' && screen) draw(); } catch (_) {}
  });`],
 ["    var key = num(m.gmlyear, 1) + ':' + num(m.gmlweek, 0);\n    if (!boardCache || boardCache.key !== key) boardCache = {key: key, year: num(m.gmlyear, 1), list: collegeClass(m)};",
  `    try { if (state && world(m)) root.RBUHistoricalCollegeDraft?.ensureFor?.(m, state); } catch (_) {}
    var rbuClassLoaded = false;
    try {
      var rbuYear = root.RBUHistoricalCollegeDraft?.classYear?.(m, state);
      rbuClassLoaded = !!(rbuYear && root.RBUHistoricalCollegeDraft.loaded?.(rbuYear));
    } catch (_) {}
    var key = num(m.gmlyear, 1) + ':' + num(m.gmlweek, 0) + ':' + (rbuClassLoaded ? 'h' : 'n');
    if (!boardCache || boardCache.key !== key) boardCache = {key: key, year: num(m.gmlyear, 1), list: collegeClass(m)};`],
 ["    return frame(14, 44, 452, 178, 'COLLEGE YEAR ' + b.year + ' CLASS &middot; ' + r.length + ' PROSPECTS') + rows(22, 52, 436, 166, r);",
  `    var rbuBoardYear = null;
    try {
      var rbuCollegeSeason = state.phase === 'season' ? num(m.gmlyear, 1) : (state.rbClass?.year ?? b.year);
      rbuBoardYear = root.RBUHistoricalCollegeDraft?.calendarYear?.(m, state, rbuCollegeSeason);
    } catch (_) {}
    var rbuBoardOut = frame(14, 44, 452, 178, 'COLLEGE YEAR ' + (rbuBoardYear || b.year) + ' CLASS &middot; ' + r.length + ' PROSPECTS') + rows(22, 52, 436, 166, r);
    if (!canScout() && rbuBoardYear) {
      try { rbuBoardOut += '<div class="rbc-ui-dim pl-board-line" style="' + UI.at(48, 238, 398, 18) + '">SOURCED ROSTERS &middot; ESTIMATED RATINGS &middot; PARTIAL COVERAGE</div>'; } catch (_) {}
    }
    return rbuBoardOut;`],
 ["    var chip = state.phase === 'season' ? (state.week > 18 ? 'PLAYOFFS' : 'WK ' + state.week) : 'OFFSEASON';",
  `    var chip = state.phase === 'season' ? (state.week > 18 ? 'PLAYOFFS' : 'WK ' + state.week) : 'OFFSEASON';
    if (view === 'board') {
      try {
        var rbuCollegeSeason = state.phase === 'season' ? num(m.gmlyear, 1) : (state.rbClass?.year ?? num(m.gmlyear, 1));
        var rbuChipYear = root.RBUHistoricalCollegeDraft?.calendarYear?.(m, state, rbuCollegeSeason);
        if (rbuChipYear) chip = rbuChipYear + ' CLASS';
      } catch (_) {}
    }`]
];
for(const [a,b] of edits){
 if(s.split(a).length!==2)throw Error('Historical college draft anchor changed: '+a.slice(0,100));
 s=s.replace(a,()=>b);
}
writeFileSync(file,s);
console.log('Patched historical college draft overlays');
