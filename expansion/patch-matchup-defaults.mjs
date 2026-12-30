import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const base=process.argv[2];if(!base)throw Error('Game folder required');
function patch(file,edits){const p=join(base,'js',file+'.js');let s=readFileSync(p,'utf8');for(const [a,b] of edits){if(s.split(a).length!==2)throw Error('Default matchup anchor changed: '+a.slice(0,100));s=s.replace(a,b);}writeFileSync(p,s);}
patch('p28b146f828aff5bc7fb6fd9a49491f451bb77e839768452da7b57d550ba393c3',[
 ["  root.RBC27HighSchools.startOnlinePro=startOnlinePro;",`  root.RBC27HighSchools.startOnlinePro=startOnlinePro;
  root.RBC27HighSchools.startHistoricPro=async function(ids,valid){
    const fix=root.global.gmlexh_fix,previous=current();
    if(!proEnabled()||!inSetup())throw Error('Pro Exhibition unavailable');
    await root.RBC27FranchiseCore.ensureRosters();
    if(!valid()||!inSetup()||!proEnabled()||current()!==previous||fix!==root.global.gmlexh_fix)throw Error('Exhibition changed');
    const clubs=root.RBC27FranchiseMatch.exhibitionTeams();
    const pair=ids.map(id=>clubs.find(t=>t.uid===id));
    if(!pair[0]||!pair[1]||pair[0]===pair[1])throw Error('NFL clubs unavailable');
    start(pair,'pro');
    if(!proSelection())throw Error('Pro Exhibition failed to open');
  };`],
 ["    random=random || Math.random;\n    var available=states.filter(function(s){return s.available;});","    random=random || Math.random;\n    var ga=states.find(function(s){return s.available && s.code==='GA';});\n    if(ga){try{var db=await loadState(ga,signal,reader);var therrell=db.teams.find(t=>t.uid===2002276),mays=db.teams.find(t=>t.uid===2002156);if(therrell&&mays)return [therrell,mays];}catch(e){if(signal?.aborted)throw e;console.warn('Georgia exhibition defaults unavailable',e);}}\n    var available=states.filter(function(s){return s.available;});"],
 ["    var a=Math.floor(Math.random()*teams.length),h=Math.floor(Math.random()*(teams.length-1));","    var giants=teams.find(t=>Number(t.uid)===900017),cowboys=teams.find(t=>Number(t.uid)===900016);\n    if(giants&&cowboys){start([giants,cowboys],'pro');return;}\n    var a=Math.floor(Math.random()*teams.length),h=Math.floor(Math.random()*(teams.length-1));"]
]);
patch('p9f66610cae812eb58c6a2ffda78a0a3134ddf1d4b8b92fdb29a7f13b21829457',[
 ["      gml_Script_btn_click_exhibition_start(m, m);","      gml_Script_btn_click_exhibition_start(m, m);\n      try {\n        const g=window.global;\n        if(!window.RBC27.online()&&g?.gmlexhibition&&g.rbCollegeExhibition&&window.ds_exists(g.gmlexh_fix,1)){\n          const masterNow=window.RBC27.master();\n          const teams=masterNow?.gmlteamlist;\n          let georgia=false,tech=false;\n          if(window.ds_exists(teams,2))for(let i=0;i<window.ds_list_size(teams);i++){const t=window.ds_list_find_value(teams,i);const id=Number(window.ds_map_find_value(t,'uid'));if(id===142)georgia=true;if(id===36)tech=true;}\n          if(georgia&&tech){window.ds_map_set(g.gmlexh_fix,'away_team',142);window.ds_map_set(g.gmlexh_fix,'home_team',36);g.gmlexh_use_roster_p0=true;g.gmlexh_use_roster_p1=true;}\n        }\n      }catch(e){console.warn('College exhibition defaults unavailable',e);}"]
]);

// Enter the native action state before the opening kickoff button is created.
const kickoff='  gml_Script_s_set_up_button_kickoff(_inst, _other);\n  gml_Script_s_pause_btn_init(_inst, _other);';
patch('p797e7dd6b3258113143cb5c05b855c3a5586fbffad568d4c4b0789d99ab3fc98',[
 [kickoff,'  if (window.RBEPracticeMode?.beginSandbox?.(_inst)) gml_Script_s_set_up_play(_inst, _other, true);\n  else if (window.RBUExhibitionYearUI?.beginMoment?.(_inst)) gml_Script_s_set_up_play(_inst, _other, false);\n  else '+kickoff.trimStart()]
]);

// The upstream training hall already owns the practice venue artwork.
// Extend its predicate to the standalone sandbox without modifying native controls.
patch('p5b891c2292889605f15842ea5dd27ab2b5706330ca3bed87879a3582094b8ebe',[
 ["    return !!root.RBC27CareerStart?.practice?.() && !R.online();","    return (!!root.RBC27CareerStart?.practice?.() || !!root.RBEPracticeMode?.venueActive?.()) && !R.online();"]
]);

// The default stadium label is truncated before drawing. Let the new room
// scale the full name to fit while retaining the original text for other modes.
patch('pe1ce6fefa127e8e982e68f7348e2e79ca4f26fec669c05874a496ec6ce814e57',[
 ["    var v = load();\n    if (!v) return 'Stadium", "    var v = load();\n    if (liveButton) liveButton.rbeStadiumName = v ? teamName(v.uid) : '';\n    if (!v) return 'Stadium"]
]);

// Install the room renderer before the runner consumes JSON_game on window load.
// Reuse the existing stylesheet so both assets receive content hashes at release.
const htmlPath=join(base,'index.html');
const html=readFileSync(htmlPath,'utf8');
const tag='<script src="js/expansion-nfl-partial.js"></script><script src="js/expansion-exhibition-matchup.js"></script>';
if(html.split('</body>').length!==2 || html.includes(tag))throw Error('Matchup script anchor changed');
const source=name=>readFileSync(new URL('./'+name,import.meta.url),'utf8');
writeFileSync(join(base,'js','expansion-exhibition-matchup.js'),source('exhibition-matchup.js'));
const stylePath=join(base,'expansion-menu.css');
writeFileSync(stylePath,readFileSync(stylePath,'utf8')+'\n'+source('exhibition-matchup.css'));
writeFileSync(htmlPath,html.replace('</body>',tag+'\n</body>'));
