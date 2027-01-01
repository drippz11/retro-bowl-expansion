import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const base=process.argv[2];if(!base)throw Error('Game directory required');
const p=join(base,'js/p797e7dd6b3258113143cb5c05b855c3a5586fbffad568d4c4b0789d99ab3fc98.js');
let s=readFileSync(p,'utf8');
const a="  var stats=RBDefense.formatHudStats(player.gmlpmap);";
if(s.split(a).length!==2)throw Error('Native stat HUD anchor changed');
s=s.replace(a,a+"\n  if(typeof window!=='undefined' && window.RBUPlayerStats?.capture(controller,player,name,stats,!!cpuSide))return;\n  try { var rbuAs=window.RBUAbilitySettings?.get?.(); if (rbuAs?.indicators!==false && rbuAs?.enabled!==false && !window.RBC27?.online?.() && (!(window.RBEPracticeMode?.active?.() || window.RBC27CareerStart?.practice?.()) || rbuAs?.practiceAbilities===true)) { var ability=window.RBUPlayerAbilities?.nativeProfile?.(player); if(ability?.gamebreaker) name += ' [X-FACTOR '+(ability.gamebreaker.active?'ACTIVE':ability.gamebreaker.progress+'/'+ability.gamebreaker.target)+']'; else if(ability?.abilities?.some(a=>a.tier==='gold'||a.tier==='platinum')) name += ' [STAR]'; } } catch (_) {}");
// Preserve the native message instance, alarm, logging and match progression.
// Only suppress drawing once our synchronous replacement actually renders.
const marker='function gml_Script_s_create_match_message(';
const start=s.indexOf(marker);
if(start<0||s.indexOf(marker,start+marker.length)!==-1)throw Error('Native message constructor anchor changed');
const anchor='yyInst(_inst, _other, gmlmsg).gmlcol = gmlcol;';
const pos=s.indexOf(anchor,start);
if(pos<0||s.indexOf(anchor,pos+anchor.length)!==-1)throw Error('Native message drawing anchor changed');
const hook=`
    try {
      if (typeof window !== "undefined" && window.RBUBroadcastPresentation?.nativeAnnouncement?.(Number(argument0), gmltxt, gmlsub_txt, yyInst(_inst, _other, YYASSET_REF(0x00000069)))) {
        yyInst(_inst, _other, gmlmsg).visible = false;
      }
    } catch (rbuPresentationError) {}
`;
s=s.slice(0,pos+anchor.length)+hook+s.slice(pos+anchor.length);

// Field markers: one X under X-Factors (red while active) or one star under
// Superstars, drawn in world space at the player's feet with a dark outline
// so the symbol stays legible on every field surface. The injected code runs
// before the native sprite, so the body stays on top of the symbol. While
// indicators are enabled the ability foot markers own every player marker, so
// native roster stars (overhead or feet) are suppressed: no duplicate stars
// above players and no extra star under a player who is not a Superstar.
const playerDraw='function gml_Object_obj_player_Draw_0(_inst, _other) {';
if(s.split(playerDraw).length!==2)throw Error('Native player draw anchor changed');
s=s.replace(playerDraw,playerDraw+`
  var rbFootDrawn=false,rbFieldIndicators=false;
  try {
    var rbAs=window.RBUAbilitySettings?.get?.();
    // Foot markers belong to a live snap only. Hide them at the whistle, on
    // dead/turnover states and for dead or removed players so no stale symbol
    // is left behind after a tackle, substitution or possession change.
    var rbMarkerLive=false,rbMarkerOnField=false,rbMarkerState=0;
    try {
      if(_inst.gmldead!==true && Number(_inst.gmldead)!==1 && _inst.gmlpmap!=null && _inst.gmlpmap!==-4 && _inst.visible!==false){
        rbMarkerOnField=true;
        var rbMarkerCont=yyInst(_inst,(typeof _other!=='undefined'?_other:undefined),YYASSET_REF(0x00000069));
        rbMarkerState=rbMarkerCont?Number(rbMarkerCont.gmlstate):0;
        var rbMarkerBalls=GetWithArray(global.gmlmaster_ball),rbMarkerBall=null;
        for(var rbMbi in rbMarkerBalls){var rbMbb=rbMarkerBalls[rbMbi];if(rbMbb){rbMarkerBall=rbMbb;break;}}
        if(rbMarkerBall){
          var rbMbs=Number(rbMarkerBall.gmlstate);
          rbMarkerLive=[0,1,2,3,5,9,13,19].indexOf(rbMbs)>=0;
        }
      }
    } catch (_) {}
    if (rbMarkerOnField && rbMarkerLive && rbMarkerState===2 && rbAs?.indicators!==false && rbAs?.enabled!==false && window.RBC27 && !window.RBC27.online?.() && (!(window.RBEPracticeMode?.active?.() || window.RBC27CareerStart?.practice?.()) || rbAs?.practiceAbilities===true)) {
      rbFieldIndicators=true;
      var rbAbility=window.RBUPlayerAbilities?.nativeProfile?.(_inst);
      var rbX=rbAbility?.gamebreaker;
      var rbStar=!rbX&&rbAbility?.abilities?.some(function(a){return a.tier==='gold'||a.tier==='platinum';});
      var rbXfHidden=!!window.RBUXFactorOverlay?.represents?.(_inst);
      if((rbX||rbStar)&&!rbXfHidden){
        var ax=_inst.x, ay=_inst.y-(Number(_inst.gmlz)||0)+9;
        var ac=rbX?(rbX.active?255:16777215):0x4cc8f5;
        var ao=0x120c0a;
        draw_set_alpha(1);
        var rbMarkerLine=typeof draw_line_width_color==='function'?draw_line_width_color:function(x1,y1,x2,y2,w,col){
          var last=typeof draw_get_color==='function'?draw_get_color():16777215;
          draw_set_color(col);
          try{draw_line_width(x1,y1,x2,y2,w);}finally{draw_set_color(last);}
        };
        if(rbX){
          rbMarkerLine(ax-9,ay-9,ax+9,ay+9,7,ao,ao);
          rbMarkerLine(ax+9,ay-9,ax-9,ay+9,7,ao,ao);
          rbMarkerLine(ax-9,ay-9,ax+9,ay+9,3.5,ac,ac);
          rbMarkerLine(ax+9,ay-9,ax-9,ay+9,3.5,ac,ac);
        }else{
          var pts=[];
          for(var j=0;j<10;j++){var ang=-Math.PI/2+j*Math.PI/5;var rad=j%2?4.2:10;pts.push([ax+Math.cos(ang)*rad,ay+Math.sin(ang)*rad]);}
          for(var k=0;k<10;k++){var p1=pts[k],p2=pts[(k+1)%10];rbMarkerLine(p1[0],p1[1],p2[0],p2[1],5,ao,ao);}
          for(var m=0;m<10;m++){var q1=pts[m],q2=pts[(m+1)%10];rbMarkerLine(q1[0],q1[1],q2[0],q2[1],2.5,ac,ac);}
          for(var n=0;n<5;n++){var ray=-Math.PI/2+n*2*Math.PI/5;rbMarkerLine(ax,ay,ax+Math.cos(ray)*7,ay+Math.sin(ray)*7,2,ac,ac);}
        }
        rbFootDrawn=true;
      }
    }
  } catch (_) {}
`);

// Compact native profile header line. The full card with ability names,
// descriptions, activation requirements and live progress is rendered by the
// ability module below the native canvas when the profile room is open.
const profileAnchor='  rb_dynasty_profile_draw(_inst,_other);';
if(s.split(profileAnchor).length!==2)throw Error('Native full profile anchor changed');
s=s.replace(profileAnchor,profileAnchor+`
  try {
    var rbApi=window.RBUPlayerAbilities;
    var rbAs=window.RBUAbilitySettings?.get?.();
    var rbProfile=rbAs?.indicators!==false&&rbAs?.enabled!==false?rbApi?.nativeProfile?.(_inst):null;
    if(rbProfile&&(rbProfile.abilities?.length||rbProfile.gamebreaker)){
      var rbText='';
      if(rbProfile.gamebreaker){
        var rbG=rbProfile.gamebreaker;
        rbText='X-FACTOR: '+rbG.label.toUpperCase()+(rbG.active?' ACTIVE':'  '+rbG.progress+'/'+rbG.target);
      }else{
        var rbNames=[];
        for(var rbI=0;rbI<rbProfile.abilities.length;rbI++){
          var rbA=rbProfile.abilities[rbI];
          if(rbA.tier==='gold'||rbA.tier==='platinum'){
            var rbInfo=rbApi.info?.(rbA.ability);
            rbNames.push((rbInfo?.name||rbA.ability).toUpperCase());
          }
        }
        rbText=rbNames.length?'SUPERSTAR: '+rbNames.join(', '):'ABILITIES: '+rbProfile.abilities[0].ability.toUpperCase();
      }
      draw_set_font(global.gmlfnt_small_flex);
      draw_set_halign(0);draw_set_valign(0);draw_set_alpha(1);
      draw_set_color(make_color_rgb(8,10,16));
      draw_text(41,217,rbText);
      draw_set_color(rbProfile.gamebreaker?(rbProfile.gamebreaker.active?255:16777215):make_color_rgb(245,200,76));
      draw_text(40,216,rbText);
      draw_set_color(16777215);
    }
  } catch (_) {}
`);

// Keep a single marker per player. With indicators enabled, ability markers
// already cover every X-Factor/Superstar, so skip the native roster star
// completely (no star above a player and no duplicate star at the feet). When
// indicators are off, keep the original native overhead star unchanged.
const starCall='draw_sprite_ext(_inst, YYASSET_REF(0x01000055), 0, _inst.x,';
if(s.split(starCall).length!==3)throw Error('Native roster star anchor changed');
s=s.split(starCall).join('if (!(typeof rbFootDrawn!=="undefined" && rbFootDrawn) && !window.RBUXFactorOverlay?.represents?.(_inst)) rbDrawRosterStar(_inst, YYASSET_REF(0x01000055), 0, _inst.x, typeof rbFieldIndicators!=="undefined" && rbFieldIndicators,');
s+=`
function rbDrawRosterStar(player,sprite,frame,x,enabled,y,...style){
  if(enabled)return;
  draw_sprite_ext(player,sprite,frame,x,y,...style);
}\n`;

// Extend the native uniform cycle without editing a team's defaults.
function insertKitHook(anchor,extra){
 if(s.split(anchor).length!==2)throw Error('Uniform integration anchor changed: '+anchor);
 s=s.replace(anchor,()=>anchor+'\n'+extra);
}
insertKitHook('global.rb_uni_choices_home = rb_uni_choices(_inst, _other, ds_map_find_value(team1, "uid"), source1);',`
  for (const [side,team] of [['away',team0],['home',team1]]) {
    const custom = window.RBUUniformDesigner?.kits?.(ds_map_find_value(team,"name")) || [];
    global['rbe_kits_'+side] = custom;
    custom.forEach((_,i)=>global['rb_uni_choices_'+side].push(1000+i));
  }`);
insertKitHook('yyInst(_inst, _other, labelObj).gmltext = rb_uni_label(_inst, _other, selected, awaySide);',`
  if(selected>=1000){
    const kit=global[awaySide?'rbe_kits_away':'rbe_kits_home']?.[selected-1000];
    if(kit){
      window.RBUUniformDesigner.applyKit(yyInst(_inst,_other,uniformObj),kit);
      gml_Script_s_convert_uniform_colours_all(_inst,_other,uniformObj);
      yyInst(_inst,_other,labelObj).gmltext=kit.name.toUpperCase().slice(0,5);
    }
  }`);
// Archive confirmed player honors before the engine clears the season flags.
const awardHook='gml_Script_s_add_cv_entry_from_key(__yy__v1767, _inst, gmlpmap, ds_map_find_value(gmlpmap, "award_recieved"));';
if(s.split(awardHook).length!==2)throw Error('Season award hook changed');
s=s.replace(awardHook,awardHook+`
  try { window.RBUTrophyRoom?.honor(__yy__v1767,gmlpmap,ds_map_find_value(gmlpmap,"award_recieved")); } catch(e){console.warn('[Awards]',e);}`);
// Keep the native Change Play / Coverage button off eligible receivers and
// inside the safe area on every frame (draw, hit testing and formation setup).
for(const [fn,stop] of [['gml_Script_s_btn_audible_reposition',true],['gml_Object_obj_btn_audible_Step_0',false],['gml_Object_obj_btn_audible_Draw_64',false]]){
 const start='function '+fn+'(_inst, _other) {';
 if(s.split(start).length!==2)throw Error('Change Play anchor changed: '+fn);
 s=s.replace(start,start+`
  try { if(window.RBUPlayerStats?.placeAudible?.(_inst)){${stop?' return;':''}} } catch (_) {}`);
}
writeFileSync(p,s);


// The native SWITCH control uses switchRect for both drawing and hit testing.
// Keep its safe-area corner when the expansion stick isn't on screen.
const switchPath=join(base,'js/p1c35e76e75e1a6501f53bb1cdbedd288270bf24065bf42d2a0fd00f274053cd8.js');
const controls=readFileSync(switchPath,'utf8');
const corner='var x = cornerX(), y = cornerY(SWITCH_H);';
if(controls.split(corner).length!==2)throw Error('Defense SWITCH layout anchor changed');
writeFileSync(switchPath,controls.replace(corner,corner+`
    var pos = root.RBUJoystick?.switchPosition?.(SWITCH_W, SWITCH_H, x);
    if (pos) { x = pos.x; y = Math.min(y, pos.y); }`));

import {patchLeagueArt} from './patch-league-art.mjs';
patchLeagueArt(base);
