import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const base=process.argv[2];if(!base)throw Error('Game directory required');
function patch(name,edits){const f=join(base,'js',name+'.js');let s=readFileSync(f,'utf8');for(const [a,b] of edits){if(s.split(a).length!==2)throw Error('Historical NFL/rules anchor changed: '+a.slice(0,100));s=s.replace(a,b);}writeFileSync(f,s);}
patch('pb7bd4e3a3472db13b75d214aa17f53f420e711eb70e6bb3d8d9df99cff424289',[
 ["  function calendar(s,places) {",`  function calendar(s,places) {
    const historicalFixtures=root.RBUNFLEraData?.calendar(s);
    if(historicalFixtures)return historicalFixtures;`],
 ["    opening=teams;",`    for(const roster of teams){
      const next=[0,0,0],starts=[0,64,72],sizes=[64,8,24];
      for(const p of roster){const tone=p.skin;p.portrait=starts[tone]+next[tone]++%sizes[tone];}
    }
    opening=teams;`],
 ['function create(user,coach,seed,difficulty=2,face=0){','function create(user,coach,seed,difficulty=2,face=0,historicalYear=2026){'],
 ["    check(opening,'Load NFL rosters first');\n    for(const team of opening){","    const historical=historicalYear!==2026?root.RBUNFLHistory?.opening(historicalYear):null;\n    if(historicalYear!==2026)check(historical,'Historical NFL roster unavailable');\n    check(historical||opening,'Load NFL rosters first');\n    if(historical)s.rbHistoricalStartYear=historicalYear;\n    for(const team of historical||opening){"]
]);
patch('p832948bb49b860bad2df2547dda42c88f6702c0d5739977782b68e41fda5b86c',[
 ["state = pendingStart ? pendingStart.state : C.create(C.SPECTATOR, 'NFL', Math.floor(Math.random() * 4294967296));","state = pendingStart ? pendingStart.state : C.create(C.SPECTATOR, 'NFL', Math.floor(Math.random() * 4294967296),2,0,root.RBUNFLHistory?.years().includes(root.RBC27CoachMode?.historicalYear?.())?root.RBC27CoachMode.historicalYear():2026);"],
 ["var league = C.create(C.SPECTATOR, 'NFL', Math.floor(Math.random() * 4294967296));","var league = C.create(C.SPECTATOR, 'NFL', Math.floor(Math.random() * 4294967296),2,0,root.RBC27CoachMode?.historicalYear?.()||2026);"],
 ["showClubs(C.create(C.SPECTATOR, 'NFL', Math.floor(Math.random() * 4294967296)), onPick);","showClubs(C.create(C.SPECTATOR, 'NFL', Math.floor(Math.random() * 4294967296),2,0,root.RBC27CoachMode?.historicalYear?.()||2026), onPick);"]
]);
patch('pf83b70775fee40bd85b537af607c16b9ea764f64f63a446486e445b4fb3180c6',[
 ["    var kicking = Math.random() < 0.5 ? 0 : 1;\n    c.rbNflOvertime = {playoff: playoff, minutes: minutes, period: 1,","    var rules = root.RBUDynastyRules?.nflOT(playoff);\n    if(rules)minutes=rules.minutes;\n    var kicking = Math.random() < 0.5 ? 0 : 1;\n    c.rbNflOvertime = {playoff: playoff, minutes: minutes, possessionRule:rules?.possession||'both', period: 1,"],
 ["    return scorer !== offense || o.ended[1 - scorer];","    return o.possessionRule==='sudden'||o.possessionRule==='modified'||scorer !== offense || o.ended[1 - scorer];"],
 ["        if (defensiveScore || (bothEnded(o) && leader(c) !== -1)) {","        if ((o.possessionRule==='sudden'&&leader(c)!==-1)||defensiveScore || (bothEnded(o) && leader(c) !== -1)) {"],
 ["    return (o.ended[0] || o.drive === 0) && (o.ended[1] || o.drive === 1);","    return o.possessionRule==='sudden'||((o.ended[0] || o.drive === 0) && (o.ended[1] || o.drive === 1));"]
]);

patch('pf83a67895775e2969c9311538092c57525524df66c362871c87194b98a74e7b1',[
 ["  root.RBC27Realignment = {core: Core, invite: invite, moves: function (m) { return allMoves(m); },",`  function manualChoices(){
    var m=R.master();
    if(!dynasty(m)||!root.RBUDynastyRules?.active())return null;
    return {teams:teamMaps(m).filter(function(t){return num(t,'active',1)!==0;}).map(function(t){var p=pending(t);return {id:num(t,'uid'),name:String(get(t,'name')),conference:num(t,'conference'),pending:p?{to:p.to,season:p.season,manual:!!p.manual}:null};}),conferences:conferences(m).filter(function(c){return c.active&&c.tier>=1&&c.tier<=3;}).map(function(c){return {id:c.id,name:confName(m,c.id,true),tier:c.tier};})};
  }
  function manualMove(uid,to){
    var m=R.master(),choices=manualChoices();
    if(!choices||root.RBUDynastyRules.state().mode!=='custom')return {ok:false,reason:'Select Custom Rules first'};
    var t=teamMap(m,uid),team=choices.teams.find(function(x){return x.id===uid;}),destination=choices.conferences.find(function(x){return x.id===to;});
    if(!t||!team||!destination||team.conference===to)return {ok:false,reason:'Select a different active conference'};
    var old=pending(t);
    if(old&&!old.manual)return {ok:false,reason:'This school already has an accepted conference invitation'};
    var list=moves(t).filter(function(x){return x.applied||!x.manual;});
    var season=Number(m.gmlyear)||1;
    var rival=Number(get(t,'rival'));
    var rivals=teamMaps(m).filter(function(x){return num(x,'uid')!==uid&&(num(x,'uid')===rival||num(x,'rival')===uid);}).map(function(x){return [uid,num(x,'uid')];});
    list.push({season:season+1,from:team.conference,to:to,rivals:rivals,accepted:season,manual:true});
    store(t,list);return {ok:true,season:season+1};
  }
  function manualCancel(uid){
    var m=R.master(),choices=manualChoices(),t=choices&&teamMap(m,uid);
    if(!t||root.RBUDynastyRules.state().mode!=='custom')return false;
    var p=pending(t);if(!p||!p.manual)return false;
    store(t,moves(t).filter(function(x){return x!==p&&!(x.manual&&!x.applied);}));return true;
  }
  root.RBC27Realignment = {core: Core, invite: invite, manualChoices:manualChoices,manualMove:manualMove,manualCancel:manualCancel,moves: function (m) { return allMoves(m); },`]
]);
