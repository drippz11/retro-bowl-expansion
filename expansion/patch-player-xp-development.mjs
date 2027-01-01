import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

const base=process.argv[2];
if(!base)throw Error('Game directory required');
const NATIVE='p797e7dd6b3258113143cb5c05b855c3a5586fbffad568d4c4b0789d99ab3fc98.js';
const COLLEGE='pe0e54eff250a5d42da8022798f1ddd9adffde582fcc2f844d3fb23cce2d2032d.js';
const CAREER='p2ffe936935ad30e2d6b8adb2ed2bd9eb095e5707ec512ec9bcd3de6d98aa203c.js';
const DECISIONS='p5f917d3aa54311667299a01b068be203361981fa29d7def5c2b12cfb93cb6f86.js';

function patchFile(name,edits){
 const file=join(base,'js',name);
 let s=readFileSync(file,'utf8');
 for(const edit of edits){
  const count=s.split(edit.find).length-1;
  if(count!==1)throw Error('XP patch anchor count '+count+' in '+name+': '+edit.label);
  s=s.replace(edit.find,edit.replace);
 }
 writeFileSync(file,s);
}

// ---------- Native Retro Bowl (Career Mode and every league) ----------
patchFile(NATIVE,[
 {label:'backup match XP',
  find:'                  ds_map_set(gmlpmap, "xp_gain", yyfplus(__yy_gml_errCheck(ds_map_find_value(gmlpmap, "xp_gain")), __yy_gml_errCheck(round(yyftime(10, __yy_gml_errCheck(real(yyftime(__yy_gml_errCheck(ds_map_find_value(gmlpmap, "xp_dev")), 0.8))))))));',
  replace:`                  var rbuxpBackupXp = round(yyftime(10, __yy_gml_errCheck(real(yyftime(__yy_gml_errCheck(ds_map_find_value(gmlpmap, "xp_dev")), 0.8)))));
                  if(window.RBUXPDevelopment&&typeof window.RBUXPDevelopment.applyMatchXp==='function'){var rbuxpScaled=Number(window.RBUXPDevelopment.applyMatchXp(rbuxpBackupXp,gmlpmap,__yy__v1314,false));if(Number.isFinite(rbuxpScaled))rbuxpBackupXp=rbuxpScaled;}
                  ds_map_set(gmlpmap, "xp_gain", yyfplus(__yy_gml_errCheck(ds_map_find_value(gmlpmap, "xp_gain")), __yy_gml_errCheck(rbuxpBackupXp)));`},
 {label:'active match XP',
  find:'              ds_map_set(gmlpmap, "xp_gain", yyfplus(__yy_gml_errCheck(ds_map_find_value(gmlpmap, "xp_gain")), __yy_gml_errCheck(round(gmlxp_g))));',
  replace:`              var rbuxpMatchXp = round(gmlxp_g);
              if(window.RBUXPDevelopment&&typeof window.RBUXPDevelopment.applyMatchXp==='function'){var rbuxpScaled=Number(window.RBUXPDevelopment.applyMatchXp(rbuxpMatchXp,gmlpmap,__yy__v1314,true));if(Number.isFinite(rbuxpScaled))rbuxpMatchXp=rbuxpScaled;}
              ds_map_set(gmlpmap, "xp_gain", yyfplus(__yy_gml_errCheck(ds_map_find_value(gmlpmap, "xp_gain")), __yy_gml_errCheck(rbuxpMatchXp)));`},
 {label:'team weekly/training camp XP',
  find:'                ds_map_set(gmlpmap, "xp_gain", round(yyfplus(__yy_gml_errCheck(ds_map_find_value(gmlpmap, "xp_gain")), __yy_gml_errCheck(argument0))));',
  replace:`                var rbuxpWeekly=window.RBUXPDevelopment&&typeof window.RBUXPDevelopment.scale==='function'?Number(window.RBUXPDevelopment.scale('weekly',argument0,gmlpmap,__yy__v1704)):argument0;
                if(!Number.isFinite(rbuxpWeekly))rbuxpWeekly=argument0;
                ds_map_set(gmlpmap, "xp_gain", round(yyfplus(__yy_gml_errCheck(ds_map_find_value(gmlpmap, "xp_gain")), __yy_gml_errCheck(rbuxpWeekly))));`},
 {label:'dilemma roster XP',
  find:`                      var gmlpmap = ds_list_find_value(__yy__v709.gmlroster, gmli);
                      ds_map_set(gmlpmap, "xp_gain", round(yyfplus(__yy_gml_errCheck(ds_map_find_value(gmlpmap, "xp_gain")), __yy_gml_errCheck(gmlamt))));`,
  replace:`                      var gmlpmap = ds_list_find_value(__yy__v709.gmlroster, gmli);
                      var rbuxpDil=window.RBUXPDevelopment&&typeof window.RBUXPDevelopment.scale==='function'?Number(window.RBUXPDevelopment.scale('weekly',gmlamt,gmlpmap,__yy__v709)):gmlamt;
                      if(!Number.isFinite(rbuxpDil))rbuxpDil=gmlamt;
                      ds_map_set(gmlpmap, "xp_gain", round(yyfplus(__yy_gml_errCheck(ds_map_find_value(gmlpmap, "xp_gain")), __yy_gml_errCheck(rbuxpDil))));`},
 {label:'QB dilemma XP',
  find:`                  var gmlpmap = gml_Script_s_get_qb_pmap(__yy__v709, _inst);
                  ds_map_set(gmlpmap, "xp_gain", round(yyfplus(__yy_gml_errCheck(ds_map_find_value(gmlpmap, "xp_gain")), __yy_gml_errCheck(yyftime(__yy_gml_errCheck(ds_map_find_value(gmlpmap, "xp_level")), 50)))));`,
  replace:`                  var gmlpmap = gml_Script_s_get_qb_pmap(__yy__v709, _inst);
                  var rbuxpQbDil=yyftime(__yy_gml_errCheck(ds_map_find_value(gmlpmap, "xp_level")), 50);
                  if(window.RBUXPDevelopment&&typeof window.RBUXPDevelopment.scale==='function'){var rbuxpQb=Number(window.RBUXPDevelopment.scale('weekly',rbuxpQbDil,gmlpmap,__yy__v709));if(Number.isFinite(rbuxpQb))rbuxpQbDil=rbuxpQb;}
                  ds_map_set(gmlpmap, "xp_gain", round(yyfplus(__yy_gml_errCheck(ds_map_find_value(gmlpmap, "xp_gain")), __yy_gml_errCheck(rbuxpQbDil))));`},
 {label:'redshirt weekly XP',
  find:`    if(String(ds_map_find_value(p,'rb_redshirt_xp_stamp'))===year+':'+week)continue;
    ds_map_set(p,'xp_gain',(Number(ds_map_find_value(p,'xp_gain'))||0)+3);
    ds_map_set(p,'rb_redshirt_xp_stamp',year+':'+week);`,
  replace:`    if(String(ds_map_find_value(p,'rb_redshirt_xp_stamp'))===year+':'+week)continue;
    var rbuxpRed=window.RBUXPDevelopment&&typeof window.RBUXPDevelopment.scale==='function'?Number(window.RBUXPDevelopment.scale('weekly',3,p,master)):3;
    if(!Number.isFinite(rbuxpRed))rbuxpRed=3;
    ds_map_set(p,'xp_gain',(Number(ds_map_find_value(p,'xp_gain'))||0)+rbuxpRed);
    ds_map_set(p,'rb_redshirt_xp_stamp',year+':'+week);`},
 {label:'coach trait experience XP',
  find:'                  ds_map_set(gmlpmap, "xp_gain", round(yyfplus(__yy_gml_errCheck(real(ds_map_find_value(gmlpmap, "xp_gain"))), 10)));',
  replace:`                  var rbuxpCoachXp=10;
                  if(window.RBUXPDevelopment&&typeof window.RBUXPDevelopment.scale==='function'){var rbuxpCoachScaled=Number(window.RBUXPDevelopment.scale('weekly',10,gmlpmap,__yy__v1818));if(Number.isFinite(rbuxpCoachScaled))rbuxpCoachXp=rbuxpCoachScaled;}
                  ds_map_set(gmlpmap, "xp_gain", round(yyfplus(__yy_gml_errCheck(real(ds_map_find_value(gmlpmap, "xp_gain"))), rbuxpCoachXp)));`},
 {label:'meeting level-up XP',
  find:'          ds_map_set(__yy__v641.gmlplayer_profile, "xp_gain", round(yyfplus(yyfplus(__yy_gml_errCheck(real(ds_map_find_value(__yy__v641.gmlplayer_profile, "xp_gain"))), 10), __yy_gml_errCheck(gmlxp))));',
  replace:`          var rbuxpMeet=10+gmlxp;
          if(window.RBUXPDevelopment&&typeof window.RBUXPDevelopment.scale==='function'){var rbuxpMeetScaled=Number(window.RBUXPDevelopment.scale('weekly',rbuxpMeet,__yy__v641.gmlplayer_profile,__yy__v641));if(Number.isFinite(rbuxpMeetScaled))rbuxpMeet=rbuxpMeetScaled;}
          ds_map_set(__yy__v641.gmlplayer_profile, "xp_gain", round(yyfplus(__yy_gml_errCheck(real(ds_map_find_value(__yy__v641.gmlplayer_profile, "xp_gain"))), __yy_gml_errCheck(rbuxpMeet))));`},
 {label:'QB practice reward XP',
  find:'          ds_map_set(gmlqb, "xp_gain", yyfplus(__yy_gml_errCheck(ds_map_find_value(gmlqb, "xp_gain")), __yy_gml_errCheck(gmlxp)));',
  replace:`          var rbuxpPractice=gmlxp;
          if(window.RBUXPDevelopment&&typeof window.RBUXPDevelopment.scale==='function'){var rbuxpPracticeScaled=Number(window.RBUXPDevelopment.scale('practice',rbuxpPractice,gmlqb,null));if(Number.isFinite(rbuxpPracticeScaled))rbuxpPractice=rbuxpPracticeScaled;}
          ds_map_set(gmlqb, "xp_gain", yyfplus(__yy_gml_errCheck(ds_map_find_value(gmlqb, "xp_gain")), __yy_gml_errCheck(rbuxpPractice)));`},
 {label:'QB practice touch XP',
  find:'                ds_map_set(gmlqb, "xp_gain", yyfplus(__yy_gml_errCheck(ds_map_find_value(gmlqb, "xp_gain")), 2));',
  replace:`                var rbuxpTouch=2;
                if(window.RBUXPDevelopment&&typeof window.RBUXPDevelopment.scale==='function'){var rbuxpTouchScaled=Number(window.RBUXPDevelopment.scale('practice',2,gmlqb,null));if(Number.isFinite(rbuxpTouchScaled))rbuxpTouch=rbuxpTouchScaled;}
                ds_map_set(gmlqb, "xp_gain", yyfplus(__yy_gml_errCheck(ds_map_find_value(gmlqb, "xp_gain")), __yy_gml_errCheck(rbuxpTouch)));`},
 {label:'Career CPU weekly development trait and age scaling',
  find:'      p.progress+=0.008+(play?0.011:0.005)*(.7+Math.random()*.6);',
  replace:`      p.progress+=((window.RBUXPDevelopment&&typeof window.RBUXPDevelopment.cpuWeeklyProgress==='function')?Number(window.RBUXPDevelopment.cpuWeeklyProgress(p,!!play))||0:0.008+(play?0.011:0.005)*(.7+Math.random()*.6));`},
 {label:'new player trait and cap preparation',
  find:`    return gmlpmap;
  }
}
function gml_GlobalScript_s_sort_players`,
  replace:`    if(window.RBUXPDevelopment&&typeof window.RBUXPDevelopment.prepareNewPlayer==='function'){try{window.RBUXPDevelopment.prepareNewPlayer(gmlpmap);}catch(_){}}
    return gmlpmap;
  }
}
function gml_GlobalScript_s_sort_players`}
]);

// ---------- College Coach Mode roster overhaul ----------
patchFile(COLLEGE,[
 {label:'offseason XP event',
  find:`      ds_map_set(ctx.player,'xp_gain',Number(ds_map_find_value(ctx.player,'xp_gain'))+ctx.xp);`,
  replace:`      var rbuxpOff=window.RBUXPDevelopment&&typeof window.RBUXPDevelopment.scale==='function'?Number(window.RBUXPDevelopment.scale('weekly',ctx.xp,ctx.player,ctx.master)):ctx.xp;
      if(!Number.isFinite(rbuxpOff))rbuxpOff=ctx.xp;
      ds_map_set(ctx.player,'xp_gain',Number(ds_map_find_value(ctx.player,'xp_gain'))+rbuxpOff);`},
 {label:'quick-sim match XP already applied flag',
  find:`  function rb27XpAward(master,p,target,nativeGain,played){
    if(played&&root.RBC27&&root.RBC27.modifiers)
      target=root.RBC27.modifiers('development.matchXp').apply(target,{master:master,player:p,played:played});`,
  replace:`  function rb27XpAward(master,p,target,nativeGain,played,nativeApplied){
    if(!nativeApplied&&root.RBC27&&root.RBC27.modifiers)
      target=root.RBC27.modifiers('development.matchXp').apply(target,{master:master,player:p,played:!!played});`},
 {label:'live match XP call marks native applied',
  find:`        rb27XpAward(m,p,target,gain,!s.backup);`,
  replace:`        rb27XpAward(m,p,target,gain,!s.backup,true);`},
 {label:'OL match XP bonus uses trait and age',
  find:`        var target=gain+(!s.backup&&Number(ds_map_find_value(p,'position'))===5?
          Math.round(6*rb27XpMultiplier(m,p)):0);`,
  replace:`        var rbuxpOl=!s.backup&&Number(ds_map_find_value(p,'position'))===5?
          Math.round(6*rb27XpMultiplier(m,p)):0;
        if(rbuxpOl&&window.RBUXPDevelopment&&typeof window.RBUXPDevelopment.scale==='function'){var rbuxpOlScaled=Number(window.RBUXPDevelopment.scale('match',rbuxpOl,p,m));if(Number.isFinite(rbuxpOlScaled))rbuxpOl=rbuxpOlScaled;}
        var target=gain+rbuxpOl;`},
 {label:'CPU weekly development trait and age scaling',
  find:`        p.progress=(Number(p.progress)||0)+0.008+(game?0.011:0.005)*(.7+Math.random()*.6);`,
  replace:`        p.progress=(Number(p.progress)||0)+((window.RBUXPDevelopment&&typeof window.RBUXPDevelopment.cpuWeeklyProgress==='function')?Number(window.RBUXPDevelopment.cpuWeeklyProgress(p,!!game))||0:0.008+(game?0.011:0.005)*(.7+Math.random()*.6));`},
 {label:'CPU offseason growth trait and age scaling',
  find:`        var points=Math.random()<0.7?1:0;`,
  replace:`        var points=(window.RBUXPDevelopment&&typeof window.RBUXPDevelopment.offseasonPoints==='function')?Number(window.RBUXPDevelopment.offseasonPoints(p))||0:(Math.random()<0.7?1:0);`}
]);

// ---------- Player Career week events ----------
patchFile(CAREER,[
 {label:'career event XP',
  find:`    if (p && n.xp) C.set(p, 'xp_gain', Math.max(0, Math.round((Number(C.get(p, 'xp_gain')) || 0) + n.xp)));`,
  replace:`    if (p && n.xp) { var rbuxpCareerXp = n.xp; try { if (window.RBUXPDevelopment && typeof window.RBUXPDevelopment.scale === 'function') { var rbuxpScaled = Number(window.RBUXPDevelopment.scale('weekly', n.xp, p, null)); if (Number.isFinite(rbuxpScaled)) rbuxpCareerXp = rbuxpScaled; } } catch (_) {} C.set(p, 'xp_gain', Math.max(0, Math.round((Number(C.get(p, 'xp_gain')) || 0) + rbuxpCareerXp))); }`}
]);

// ---------- College coach decisions / cards ----------
patchFile(DECISIONS,[
 {label:'coach decision XP helper',
  find:`  function xp(p, value) { set(p, 'xp_gain', num(p, 'xp_gain') + value); }`,
  replace:`  function xp(p, value) { try { if (window.RBUXPDevelopment && typeof window.RBUXPDevelopment.scale === 'function') { var rbuxpScaled = Number(window.RBUXPDevelopment.scale('weekly', value, p, null)); if (Number.isFinite(rbuxpScaled)) value = rbuxpScaled; } } catch (_) {} set(p, 'xp_gain', num(p, 'xp_gain') + value); }`}
]);
console.log('Player XP and development patch applied');
