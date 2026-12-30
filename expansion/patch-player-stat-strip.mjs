import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const base=process.argv[2];if(!base)throw Error('Game directory required');
const p=join(base,'js/p797e7dd6b3258113143cb5c05b855c3a5586fbffad568d4c4b0789d99ab3fc98.js');
let s=readFileSync(p,'utf8');
const a="  var stats=RBDefense.formatHudStats(player.gmlpmap);";
if(s.split(a).length!==2)throw Error('Native stat HUD anchor changed');
s=s.replace(a,a+"\n  if(typeof window!=='undefined' && window.RBUPlayerStats?.capture(controller,player,name,stats,!!cpuSide))return;\n  try { var ability=window.RBUPlayerAbilities?.profileAbilities?.(player.id); if(ability?.gamebreaker) name += ' [X '+(ability.gamebreaker.active?'ACTIVE':ability.gamebreaker.progress+'/'+ability.gamebreaker.target)+']'; else if(ability?.abilities?.some(a=>a.tier==='gold')) name += ' [SUPERSTAR]'; } catch (_) {}");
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

const playerDraw='function gml_Object_obj_player_Draw_0(_inst, _other) {';
if(s.split(playerDraw).length!==2)throw Error('Native player draw anchor changed');
s=s.replace(playerDraw,playerDraw+`
  try {
    if (_inst.gmlpmap && window.RBC27 && !window.RBC27.online()) {
      var rbAbility=window.RBUPlayerAbilities?.profileAbilities?.(_inst.id);
      var rbX=rbAbility?.gamebreaker, rbStar=rbAbility?.abilities?.some(a=>a.tier==='gold');
      if(rbX||rbStar){
        var ax=_inst.x, ay=_inst.y+4, ac=rbX?(rbX.active?255:16777215):make_color_rgb(239,195,76);
        draw_set_alpha(1);
        if(rbX){
          draw_line_width_color(ax-4,ay-4,ax+4,ay+4,2,ac,ac);
          draw_line_width_color(ax+4,ay-4,ax-4,ay+4,2,ac,ac);
        }else{
          for(var j=0;j<5;j++){
            var a=-Math.PI/2+j*2*Math.PI/5,b=a+Math.PI/5,c=a+2*Math.PI/5;
            draw_line_width_color(ax+5*Math.cos(a),ay+5*Math.sin(a),ax+2*Math.cos(b),ay+2*Math.sin(b),2,ac,ac);
            draw_line_width_color(ax+2*Math.cos(b),ay+2*Math.sin(b),ax+5*Math.cos(c),ay+5*Math.sin(c),2,ac,ac);
          }
        }
      }
    }
  } catch (_) {}
`);


const profileAnchor='  rb_dynasty_profile_draw(_inst,_other);';
if(s.split(profileAnchor).length!==2)throw Error('Native full profile anchor changed');
s=s.replace(profileAnchor,profileAnchor+`
  try {
    var rbApi=window.RBUPlayerAbilities;
    var rbId=ds_map_exists(_inst.gmlpmap,'rb_ability_id')?ds_map_find_value(_inst.gmlpmap,'rb_ability_id'):null;
    var rbProfile=rbId!=null?rbApi?.profileAbilities?.(rbId):null;
    if(rbProfile?.abilities?.length){
      var rbLabel=rbProfile.gamebreaker?'X-FACTOR: '+rbProfile.gamebreaker.ability.toUpperCase():rbProfile.abilities.some(a=>a.tier==='gold')?'SUPERSTAR':'ABILITIES';
      draw_set_font(global.gmlfnt_small_flex);
      draw_set_halign(1);draw_set_valign(1);
      draw_set_color(rbProfile.gamebreaker?16777215:make_color_rgb(239,195,76));
      draw_text((Number(display_get_gui_width())||480)/2,12,rbLabel);
      draw_set_color(16777215);draw_set_halign(0);draw_set_valign(0);
    }
  } catch (_) {}
`);

writeFileSync(p,s);
