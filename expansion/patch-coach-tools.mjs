import {readFileSync,writeFileSync,copyFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {Script} from 'node:vm';
const base=process.argv[2];
const dir=join(base,'js');
function patch(prefix,edits) {
  const files=readdirSync(dir).filter(f=>f.startsWith(prefix)&&f.endsWith('.js'));
  if(files.length!==1)throw Error('Coach module missing or ambiguous '+prefix);
  const path=join(dir,files[0]);
  let source=readFileSync(path,'utf8');
  for (const [from,to] of edits) {
    if(source.split(from).length!==2)throw Error('Coach module anchor changed '+prefix+' '+from.slice(0,90));
    source=source.replace(from,()=>to);
  }
  new Script(source,{filename:path});
  writeFileSync(path,source);
}

// Only the one-shot new Coach start may request a redraft, never load,
// the annual rookie draft, a visiting club or a change of job.
patch('p057d3f7d',[
  ['club: preset && preset.club, role: preset && preset.role,',
   'club: preset && preset.club, role: preset && preset.role, fantasy: !!(preset && preset.fantasy),']
]);
patch('p832948bb',[
  ['      if (Number.isInteger(preset) && preset >= 0 && preset < 32) return go(preset);',
   `      if (Number.isInteger(preset) && preset >= 0 && preset < 32) {
        if (ctx.fantasy && root.RBEFantasy && !RBC27.online()) {
          return root.RBEFantasy.start(league,preset,function(){ go(preset); });
        }
        return go(preset);
      }`],
  ["    try { root.gml_Script_s_add_news(m, m, 'NFL: The ' + TEAM[state.user] + ' hire '",
   `    if (state.rbFantasy && state.year===1 && state.rbFantasy.picks) {
      var index=state.rbFantasy.order.indexOf(state.user);
      var firstPick=state.teams[state.user].find(function(p){return p.id===state.rbFantasy.picks[index];});
      if(firstPick)tip='Your first fantasy pick was '+firstPick.pos+' '+firstPick.name+' at #'+(index+1)+'. '+tip;
    }
    try { root.gml_Script_s_add_news(m, m, 'NFL: The ' + TEAM[state.user] + ' hire '`]
]);

// Some slots start in an existing setup room, others reload the page.
// Both team pickers must see the same actual maps as the scheduler.
patch('p07af9e074',[
  ['      var source = master.gmlteamlist;',`      root.RBC27CoachMode?.applyOpening?.(master);
      var source = master.gmlteamlist;`],
  ['      var rows = [], target = Number(inst.gmlconference);',`      root.RBC27CoachMode?.applyOpening?.(master);
      var rows = [], target = Number(inst.gmlconference);`]
]);
patch('p9732f2b6',[
  ['window.RBC27ScheduleInput={teams:scheduleTeams,seed:scheduleSeed};',
   'window.RBC27ScheduleInput={teams:scheduleTeams,seed:scheduleSeed,rebuildOpening:generatedCollegeSchedule};'],
  ['    var season=Number(manager.gmlyear)||1;\n    // Conference moves',
   '    var season=Number(manager.gmlyear)||1;\n    if(season===1)window.RBC27CoachMode?.applyOpening?.(manager,true);\n    // Conference moves'],
  ['      var withExtra=function(o){return Object.assign({},extra,o);};',
   `      if(extra.realigned && window.RBC27CoachMode) {
        var era=window.RBC27CoachMode.historicalYear();
        if(era>=2009&&era<2026)extra.startYear=era;
      }
      var withExtra=function(o){return Object.assign({},extra,o);};`],
  ['      console.error("[RBC27 schedule] Falling back to legacy static schedule",e);',
   '      if(Number(manager?.gmlyear||1)===1)window.RBEAlign?.restore(manager);\n      console.error("[RBC27 schedule] Falling back to legacy static schedule",e);']
]);

const modules=['league-desk','fantasy-draft','draft-room','coach-alignment'];
let tags='<link rel="stylesheet" href="js/expansion-league-desk.css">';
copyFileSync(new URL('./league-desk.css',import.meta.url),join(dir,'expansion-league-desk.css'));
for(const name of modules) {
  const file=new URL('./'+name+'.js',import.meta.url);
  new Script(readFileSync(file,'utf8'),{filename:name+'.js'});
  copyFileSync(file,join(dir,'expansion-'+name+'.js'));
  tags+='<script src="js/expansion-'+name+'.js"></script>';
}
const index=join(base,'index.html'),html=readFileSync(index,'utf8');
if(html.split('</body>').length!==2)throw Error('Unexpected game HTML');
writeFileSync(index,html.replace('</body>',tags+'\n</body>'));
