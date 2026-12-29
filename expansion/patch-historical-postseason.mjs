import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export function patchHistoricalPostseason(pc29,pdc8d){
 const edits=[
  ['  function chosen(m) { return on() ? Core.size(m && m.rbPlayoffSize) : Core.DEFAULT; }',
   "  function chosen(m) { var forced = root.RBUHistoricalPostseason?.sizeFor?.(m); if (forced) return forced; return on() ? Core.size(m && m.rbPlayoffSize) : Core.DEFAULT; }"],
  ['  function cycle() {\n    var m = master();\n    if (!m || m.rbHS || !on()) return;',
   "  function cycle() {\n    var m = master();\n    if (!m || m.rbHS || !on() || root.RBUHistoricalPostseason?.sizeFor?.(m)) return;"],
  ['  // ---- Picking a size ------------------------------------------------------',
   "  // Apply the historical college season's playoff size to a live save. Native\n  // schedule generation already uses chosen(m); this repairs a season that was\n  // built before the adapter selected the historical format.\n  function sync() {\n    var m = master(), n = root.RBUHistoricalPostseason?.sizeFor?.(m);\n    if (!m || !n) return false;\n    m.rbPlayoffSize = n;\n    if (canRebuild(m) && built(m) !== n) {\n      try { rebuild(m, n); }\n      catch (e) { console.warn('[RBC27 playoffs] historical rebuild failed; starts next season', e); return false; }\n    }\n    return true;\n  }\n\n  // ---- Picking a size ------------------------------------------------------"],
  ['  root.RBC27Playoffs = {\n    owner: OWNER,',
   '  root.RBC27Playoffs = {\n    owner: OWNER,\n    sync: sync,']
 ];
 let s=pc29;
 for(const [from,to] of edits){
  if(s.split(from).length!==2)throw Error('Historical postseason anchor changed: '+from.slice(0,90));
  s=s.replace(from,()=>to);
 }
 const row='when: function () { return !franchiseOptions && !playerCareer() && !!(root.RBC27Playoffs && root.RBC27Playoffs.on()); }}';
 if(pdc8d.split(row).length!==2)throw Error('Playoff options row anchor changed');
 pdc8d=pdc8d.replace(row,()=>'when: function () { return !franchiseOptions && !playerCareer() && !!(root.RBC27Playoffs && root.RBC27Playoffs.on()) && !root.RBUHistoricalPostseason?.sizeFor?.(root.RBC27.master()); }}');
 return {pc29:s,pdc8d};
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 const base=process.argv[2];if(!base)throw Error('Game directory required');
 const pc=join(base,'js/pc29b5af3c46522429bb0aaab42edb406895c54961b76309f06328619ef74803c.js');
 const opt=join(base,'js/pdc8d152e984f876c2244089c26c62ee91ab90c091928a7b68ec3bf76bda0e9ae.js');
 const out=patchHistoricalPostseason(readFileSync(pc,'utf8'),readFileSync(opt,'utf8'));
 writeFileSync(pc,out.pc29);writeFileSync(opt,out.pdc8d);
}
