/* Player XP and Development Traits.
   One shared progression model for Coach Mode, Career Mode and every league:
   Normal 1.0x, Star 1.5x, Superstar 2.0x and X-Factor 3.0x XP.
   Multipliers apply to game performance, practice, training camp, weekly
   development, CPU weekly growth and event XP. A player's age scales every
   gain, traits rise from strong production and regress after poor play, and
   each trait enforces a real attribute ceiling so X-Factor is rare, valuable
   and never an automatic 99 OVR. Existing ratings and saves are preserved:
   only potential ceilings are trimmed, never current attributes. */
(function(root){
 'use strict';
 if(root.RBUXPDevelopment)return;
 const OWNER='expansion/xp-development';
 const VERSION=1;
 const TRAITS=Object.freeze({
  normal:{key:'normal',id:'normal',label:'Normal',tier:0,multiplier:1,cap:88,maxSum:35,color:'#c0c7d1'},
  star:{key:'star',id:'star',label:'Star',tier:1,multiplier:1.5,cap:90,maxSum:36,color:'#ffcf4d'},
  superstar:{key:'superstar',id:'superstar',label:'Superstar',tier:2,multiplier:2,cap:95,maxSum:38,color:'#b07cff'},
  generational:{key:'generational',id:'generational',label:'X-Factor',tier:3,multiplier:3,cap:99,maxSum:40,color:'#ff6a4d'}
 });
 const ALIASES=Object.freeze({normal:'normal',star:'star',superstar:'superstar',generational:'generational',xfactor:'generational','x-factor':'generational',impact:'star'});
 const ORDER=['normal','star','superstar','generational'];
 const POS_NAMES={1:'QB',2:'RB',3:'TE',4:'WR',5:'OL',6:'DL',7:'LB',8:'DB',9:'DB',10:'K',11:'P'};
 const ATTR_NAMES=['skill','strength','speed','stamina'];
 const tracked=new Map();
 let installed=false, retryTimer=null;

 function clamp(n,lo,hi){n=Number(n);if(!Number.isFinite(n))n=lo;return Math.max(lo,Math.min(hi,n));}
 function num(v,fallback){const n=Number(v);return Number.isFinite(n)?n:(fallback==null?0:fallback);}
 function fnv(str){let h=2166136261;str=String(str);for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
 function traitKey(id){const s=String(id==null?'normal':id).toLowerCase().replace(/[^a-z-]/g,'');return ALIASES[s]||'normal';}
 function traitDef(id){return TRAITS[traitKey(id)]||TRAITS.normal;}
 function displayTraitId(id){
  const raw=String(id==null?'normal':id).toLowerCase();
  if(raw==='impact')return 'impact';
  return traitDef(raw).id;
 }
 function multiplierFor(id){return traitDef(id).multiplier;}
 function capFor(id){return traitDef(id).cap;}

 function validPlayer(p){
  if(typeof p==='number'){
   if(!Number.isFinite(p)||p<0)return false;
   if(typeof root.ds_exists==='function'){try{return !!root.ds_exists(p,1);}catch(_){return false;}}
   return true;
  }
  return !!p&&typeof p==='object'&&!Array.isArray(p);
 }
 function isNativeMap(p){
  if(!validPlayer(p))return false;
  if(typeof p==='number')return true;
  try{if(typeof root.ds_exists==='function'&&root.ds_exists(p,1))return true;}catch(_){}
  try{if(p.data instanceof Map)return true;}catch(_){}
  return ('fname' in p)||('max_skill' in p)||('xp_level' in p);
 }
 function getVal(p,k){
  if(!validPlayer(p))return undefined;
  if(isNativeMap(p)&&typeof root.ds_map_find_value==='function'){
   try{const v=root.ds_map_find_value(p,k);if(v!==undefined&&v!==null)return v;}catch(_){}
  }
  try{return p[k];}catch(_){return undefined;}
 }
 function setVal(p,k,v){
  if(!validPlayer(p))return;
  if(isNativeMap(p)&&typeof root.ds_map_set==='function'){
   try{root.ds_map_set(p,k,v);return;}catch(_){}
  }
  try{p[k]=v;}catch(_){}
 }
 function specFor(p){
  const raw=!isNativeMap(p)&&(('rbSkill' in p)||('rbSpeed' in p)||('rbStrength' in p)||('rbStamina' in p)||('rbMaxSkill' in p));
  if(raw)return {native:false,attrs:['rbSkill','rbStrength','rbSpeed','rbStamina'],max:['rbMaxSkill','rbMaxStrength','rbMaxSpeed','rbMaxStamina']};
  return {native:true,attrs:['skill','strength','speed','stamina'],max:['max_skill','max_strength','max_speed','max_stamina']};
 }
 function readAttrs(p){const sp=specFor(p);return sp.attrs.map(k=>clamp(num(getVal(p,k),5),1,10));}
 function readMaxAttrs(p){const sp=specFor(p);return sp.max.map(k=>clamp(num(getVal(p,k),0),0,10));}
 function writeMaxAttrs(p,vals){const sp=specFor(p);for(let i=0;i<4;i++)setVal(p,sp.max[i],Math.round(clamp(vals[i],1,10)));}
 function overallOf(attrs){
  const a=attrs&&attrs.length?attrs:null;if(!a)return 1;
  const avg=(num(a[0])+num(a[1])+num(a[2])+num(a[3]))/4;
  return Math.max(1,Math.min(99,Math.round(avg*10)));
 }
 function isPunter(p){
  const role=String(getVal(p,'rb_depth_pos')||'').trim().toUpperCase();
  if(role==='P')return true;
  const raw=String(getVal(p,'pos')||'').trim().toUpperCase();
  if(raw==='P')return true;
  return num(getVal(p,'position'),0)===11;
 }
 function posName(p){
  const raw=getVal(p,'pos');
  if(typeof raw==='string'&&raw.trim()){
   const s=raw.trim().toUpperCase();
   if(['QB','RB','TE','WR','OL','DL','LB','DB','K','P'].includes(s))return s;
   if(s==='OLB'||s==='MLB'||s==='DE'||s==='DT')return s==='DE'||s==='DT'?'DL':'LB';
   if(s==='CB'||s==='S'||s==='FS'||s==='SS')return 'DB';
   return s;
  }
  if(isPunter(p))return 'P';
  const n=num(getVal(p,'position'),0);return POS_NAMES[n]||'';
 }
 function playerName(p){
  const f=String(getVal(p,'fname')??'').trim(),l=String(getVal(p,'lname')??'').trim();
  if(f||l)return (f+' '+l).trim();
  return String(getVal(p,'name')||'Player');
 }
 function playerId(p){
  try{
   if(isNativeMap(p)&&root.RBUPlayerAbilities&&typeof root.RBUPlayerAbilities.nativePlayerId==='function'){
    const id=root.RBUPlayerAbilities.nativePlayerId({gmlpmap:p});if(id)return String(id);
   }
  }catch(_){}
  return String(getVal(p,'id')||getVal(p,'rb_ability_id')||getVal(p,'rb_dynasty_id')||getVal(p,'name')||'');
 }
 function initialTraitFor(id,opts){
  opts=opts||{};
  try{
   const reg=root.RBUAbilityRegistry;
   const hist=reg&&typeof reg.historicalFor==='function'?reg.historicalFor(opts.name||'',opts.position||''):null;
   if(hist&&hist.devTrait)return hist.devTrait;
  }catch(_){}
  const r=fnv(String(id||'')+':identity')%100;
  if(r<60)return 'normal';if(r<86)return 'star';if(r<98)return 'superstar';return 'generational';
 }
 function devTraitForId(id){const m=tracked.get(String(id));if(!m)return null;const t=getVal(m,'rb_dev_trait');return t?String(t):null;}
 function ensureRawMax(p){
  const cur=readAttrs(p),max=readMaxAttrs(p);
  for(let i=0;i<4;i++){
   const key='rb_dev_raw_max_'+ATTR_NAMES[i];
   let raw=Number(getVal(p,key));
   if(!Number.isFinite(raw)||raw<=0){
    raw=Math.max(cur[i],max[i]||cur[i]);setVal(p,key,raw);
   }
  }
  return cur.map((c,i)=>{
   const raw=Number(getVal(p,'rb_dev_raw_max_'+ATTR_NAMES[i]));
   return clamp(Math.max(c,Number.isFinite(raw)?raw:c),1,10);
  });
 }
 function trimMaxAttrs(cur,rawMax,maxSum){
  const max=rawMax.map((v,i)=>Math.max(cur[i],Math.min(10,num(v,cur[i]))));
  const currentSum=cur.reduce((a,b)=>a+b,0);
  const target=Math.max(currentSum,maxSum);
  let total=max.reduce((a,b)=>a+b,0);
  while(total>target){
   let best=-1,headroom=0;
   for(let i=0;i<4;i++){const h=max[i]-cur[i];if(h>headroom){headroom=h;best=i;}}
   if(best<0)break;
   max[best]--;total--;
  }
  return max;
 }
 function applyTraitCap(p,trait){
  if(!validPlayer(p))return false;
  const def=traitDef(trait),key=def.key,tag=key+':v1';
  const sigOf=arr=>arr.map(v=>Math.round(v)).join(',');
  const curMax=readMaxAttrs(p),beforeSig=sigOf(curMax);
  if(getVal(p,'rb_dev_cap_tag')===tag&&String(getVal(p,'rb_dev_cap_sig')||'')===beforeSig)return false;
  const cur=readAttrs(p),raw=ensureRawMax(p),max=trimMaxAttrs(cur,raw,def.maxSum);
  let changed=false;
  for(let i=0;i<4;i++){if(Math.round(max[i])!==Math.round(curMax[i])){changed=true;break;}}
  if(changed)writeMaxAttrs(p,max);
  const afterSig=sigOf(readMaxAttrs(p));
  if(getVal(p,'rb_dev_cap_tag')!==tag||String(getVal(p,'rb_dev_cap_sig')||'')!==afterSig){setVal(p,'rb_dev_cap_tag',tag);setVal(p,'rb_dev_cap_sig',afterSig);changed=true;}
  return changed;
 }
 function ensurePlayer(p){
  if(!validPlayer(p))return null;
  let trait=getVal(p,'rb_dev_trait');
  if(!trait||typeof trait!=='string'){
   trait=initialTraitFor(playerId(p),{name:playerName(p),position:posName(p)});
   setVal(p,'rb_dev_trait',trait);
  }else{
   const low=String(trait).toLowerCase();
   if(low==='xfactor'||low==='x-factor'){trait='generational';setVal(p,'rb_dev_trait',trait);}
   else if(low==='generational'||low==='superstar'||low==='star'||low==='normal'||low==='impact'){if(low!==trait){trait=low;setVal(p,'rb_dev_trait',trait);}}
   else{trait='normal';setVal(p,'rb_dev_trait',trait);}
  }
  if(!specFor(p).native)setVal(p,'rbDevTrait',displayTraitId(trait));
  applyTraitCap(p,trait);
  const id=playerId(p);if(id)tracked.set(id,p);
  return p;
 }
 function prepareNewPlayer(p){
  if(!validPlayer(p))return p;
  ensurePlayer(p);
  return p;
 }

 // Age curve: young players gain more from the same base XP. College ages
 // 18-21 sit on the top steps; prime pro years 22-24 are the 1.0x baseline.
 function ageFactor(age){
  const a=Number(age);if(!Number.isFinite(a))return 1;
  if(a<=19)return 1.25;
  if(a===20)return 1.18;
  if(a===21)return 1.10;
  if(a<=24)return 1.0;
  if(a<=27)return 0.88;
  if(a<=30)return 0.72;
  if(a<=33)return 0.52;
  return 0.32;
 }
 function weekMeta(master){
  if(!master||typeof master!=='object')return null;
  const year=num(master.gmlyear,0),week=num(master.gmlweek,0);
  return year>0?{year,week}:null;
 }
 function computeXp(source,base,p,meta){
  const def=traitDef(getVal(p,'rb_dev_trait'));
  const raw=Math.max(0,num(base,0));
  const age=num(getVal(p,'age'),24)||24;
  const af=ageFactor(age);
  const final=Math.max(0,Math.round(raw*def.multiplier*af));
  const roundedBase=Math.round(raw);
  const year=meta&&Number.isFinite(Number(meta.year))&&Number(meta.year)>0?Number(meta.year):null;
  const week=meta&&Number.isFinite(Number(meta.week))?Number(meta.week):null;
  return {base:roundedBase,final,bonus:final-roundedBase,multiplier:def.multiplier,traitKey:def.key,traitId:displayTraitId(getVal(p,'rb_dev_trait')),label:def.label,age,ageFactor:Math.round(af*1000)/1000,source:String(source||'match'),cap:def.cap,year,week,stamp:year!=null&&week!=null?year+':'+week:''};
 }

 function recordBreakdown(p,b,played){
  if(!validPlayer(p)||!b)return;
  const set=(prefix)=>{
   setVal(p,prefix+'_base',b.base);setVal(p,prefix+'_final',b.final);setVal(p,prefix+'_bonus',b.bonus);
   setVal(p,prefix+'_mult',b.multiplier);setVal(p,prefix+'_age_factor',b.ageFactor);
   setVal(p,prefix+'_trait',b.traitId);setVal(p,prefix+'_label',b.label);setVal(p,prefix+'_source',b.source);
   setVal(p,prefix+'_year',b.year!=null?b.year:0);setVal(p,prefix+'_week',b.week!=null?b.week:0);
   if(played!=null)setVal(p,prefix+'_played',played?1:0);
  };
  set('rb_dev_last');
  if(b.source==='match')set('rb_dev_last_match');
 }
 function readLastXp(p,prefix){
  const base=num(getVal(p,prefix+'_base'),NaN);
  if(!Number.isFinite(base))return null;
  const year=num(getVal(p,prefix+'_year'),0),week=num(getVal(p,prefix+'_week'),0);
  return {base,final:num(getVal(p,prefix+'_final'),0),bonus:num(getVal(p,prefix+'_bonus'),0),
   multiplier:num(getVal(p,prefix+'_mult'),1),ageFactor:num(getVal(p,prefix+'_age_factor'),1),
   traitId:String(getVal(p,prefix+'_trait')||'normal'),label:String(getVal(p,prefix+'_label')||'Normal'),
   source:String(getVal(p,prefix+'_source')||'match'),played:getVal(p,prefix+'_played')!==0,
   year:year>0?year:null,week:year>0?week:null,stamp:year>0?year+':'+week:''};
 }

 // Performance model: box-score production relative to position norms.
 function statOf(p,stats,key){
  if(stats){
   if(stats[key]!=null)return num(stats[key],0);
   if(stats['stat_'+key]!=null)return num(stats['stat_'+key],0);
  }
  return num(getVal(p,'stat_'+key),0);
 }
 function performanceScore(p,stats,opts){
  opts=opts||{};
  const pos=posName(p);
  const S=k=>statOf(p,stats,k);
  const diff=clamp(num(opts.teamDiff,0),-30,30);
  let score=52;
  if(pos==='QB'){
   const att=S('attempts'),comp=S('complete'),yds=S('yards'),td=S('touchdowns'),ints=S('int'),sacks=S('sacks'),fum=S('fumbles'),ry=S('rush_yards'),rtd=S('rush_touchdowns');
   const ypa=att>0?yds/att:0,pct=att>0?comp/att:0;
   score=48+clamp((ypa-6.4)*6,-18,24)+clamp((pct-0.6)*50,-10,12)+Math.min(22,(td+rtd)*4.5)+Math.min(8,ry/12)-Math.min(25,ints*7)-Math.min(14,sacks*2.5)-fum*6;
   if(att===0&&S('rush_attempts')===0)score=Math.min(score,44);
  }else if(pos==='RB'){
   const ra=S('rush_attempts'),ry=S('rush_yards'),td=S('rush_touchdowns')+S('touchdowns'),fum=S('fumbles'),rec=S('complete'),recy=S('yards');
   score=46+clamp((ry-55)*0.32,-18,30)+Math.min(22,td*7)+Math.min(8,recy/15)-fum*8;
   if(ra===0&&recy===0&&rec===0)score=Math.min(score,44);
  }else if(pos==='WR'||pos==='TE'){
   const rec=S('complete'),yds=S('yards'),td=S('touchdowns'),fum=S('fumbles');
   score=43+clamp((yds-40)*0.34,-16,34)+Math.min(26,td*7)+Math.min(6,rec*1.5)-fum*8;
   if(rec===0&&yds===0)score=Math.min(score,40);
  }else if(pos==='OL'||pos==='P'){
   // Linemen and punters have no useful box-score fields in the native game.
   // Their weekly grade uses current overall and a deterministic weekly swing,
   // so they can earn strong games and can also slump like every other group.
   const overall=overallOf(readAttrs(p));
   const seed=fnv(String(playerId(p))+'|'+(opts.year||0)+'|'+(opts.week||0))%31;
   score=52+(overall-50)*0.9+(seed-15);
   if(pos==='P')score+=Math.min(4,Math.max(0,S('attempts'))*0.35);
   score+=clamp(diff*1.2,-10,10);
  }else if(pos==='K'){
   const xpm=S('complete_XP'),xpa=S('attempts_XP'),fgm=S('complete'),fga=S('attempts');
   const kicks=xpm+xpa+fgm+fga;
   score=kicks>0?50+xpm*2-(xpa-xpm)*8+fgm*6-(fga-fgm)*10+clamp(diff*0.5,-5,5):55;
  }else{
   const tck=S('tackles'),sacks=S('sacks'),ints=S('int'),fum=S('fumbles'),td=S('touchdowns'),ry=S('return_yards');
   score=45+Math.min(32,tck*3.2)+sacks*9+ints*11+fum*5+td*8+Math.min(6,ry/25)+clamp(diff*0.4,-5,5);
  }
  return clamp(Math.round(score),0,100);
 }

 function seasonOf(p){return {
  year:num(getVal(p,'rb_dev_year'),0),games:num(getVal(p,'rb_dev_games'),0),score:num(getVal(p,'rb_dev_score'),0),
  strong:num(getVal(p,'rb_dev_strong'),0),poor:num(getVal(p,'rb_dev_poor'),0),elite:num(getVal(p,'rb_dev_elite'),0),
  goodStreak:num(getVal(p,'rb_dev_good_streak'),0),poorStreak:num(getVal(p,'rb_dev_poor_streak'),0),
  traitYears:num(getVal(p,'rb_dev_trait_years'),0),eliteYears:num(getVal(p,'rb_dev_elite_years'),0),
  badYears:num(getVal(p,'rb_dev_bad_years'),0),traitChangeYear:num(getVal(p,'rb_dev_trait_change_year'),0)
 };}
 function writeSeason(p,s){
  setVal(p,'rb_dev_year',s.year);setVal(p,'rb_dev_games',s.games);setVal(p,'rb_dev_score',s.score);
  setVal(p,'rb_dev_strong',s.strong);setVal(p,'rb_dev_poor',s.poor);setVal(p,'rb_dev_elite',s.elite);
  setVal(p,'rb_dev_good_streak',s.goodStreak);setVal(p,'rb_dev_poor_streak',s.poorStreak);
  setVal(p,'rb_dev_trait_years',s.traitYears);setVal(p,'rb_dev_elite_years',s.eliteYears);
  setVal(p,'rb_dev_bad_years',s.badYears);setVal(p,'rb_dev_trait_change_year',s.traitChangeYear);
 }
 function changeTrait(p,newKey,reason,year,week){
  const old=displayTraitId(getVal(p,'rb_dev_trait')),oldKey=traitKey(old);
  if(oldKey===newKey)return false;
  const def=TRAITS[newKey];if(!def)return false;
  setVal(p,'rb_dev_trait',def.id);
  if(!specFor(p).native)setVal(p,'rbDevTrait',def.id);
  applyTraitCap(p,def.id);
  const s=seasonOf(p);s.traitYears=0;s.goodStreak=0;s.poorStreak=0;s.traitChangeYear=Number(year)||s.year||1;writeSeason(p,s);
  setVal(p,'rb_dev_last_change',def.label+': '+reason);
  setVal(p,'rb_dev_last_change_year',Number(year)||s.year||1);
  setVal(p,'rb_dev_last_change_week',Number(week)||0);
  try{root.RBUPlayerAbilities?.invalidateIdentity?.(playerId(p));}catch(_){}
  return true;
 }
 function evaluateTrait(p,endSeason,year,week){
  const s=seasonOf(p),key=traitKey(getVal(p,'rb_dev_trait'));
  if(s.traitChangeYear===year)return false;
  const avg=s.games>0?s.score/s.games:0;
  const age=num(getVal(p,'age'),24)||24;
  // Regression after prolonged poor performance.
  if(key!=='normal'){
   let regress=false,reason='';
   if(key==='generational'){
    if(s.poorStreak>=8){regress=true;reason='8 straight poor games';}
    else if(endSeason&&s.games>=8&&avg<60&&s.badYears>=1){regress=true;reason='two poor seasons';}
    else if(endSeason&&s.games>=8&&avg<=52&&s.poor>=5&&s.badYears>=1){regress=true;reason='severe poor season';}
   }else{
    if(s.poorStreak>=6){regress=true;reason='6 straight poor games';}
    else if(endSeason&&s.games>=8&&avg<=58&&s.poor>=4){regress=true;reason='poor season production';}
    else if(endSeason&&s.games>=6&&avg<60&&s.badYears>=1){regress=true;reason='second poor season';}
   }
   if(regress){
    const next=TRAITS[ORDER[Math.max(0,ORDER.indexOf(key)-1)]].id;
    return changeTrait(p,next,reason,year,week);
   }
  }
  // Promotion from exceptional play and consistent production. Star and
  // Superstar promotions need a full season; X-Factor needs multiple elite
  // seasons plus a rare gate so the trait stays special.
  if(key==='normal'){
   if((endSeason&&s.games>=8&&avg>=78&&s.strong>=6&&s.poor<=2)||(!endSeason&&s.games>=6&&avg>=80&&s.goodStreak>=6))
    return changeTrait(p,'star','strong production',year,week);
  }else if(key==='star'){
   if(endSeason&&age<=29&&s.games>=10&&avg>=82&&s.strong>=8&&s.elite>=2&&s.poor<=1&&s.traitYears>=1){
    const roll=fnv(String(playerId(p))+':ss:'+s.traitYears+':'+year)%100;
    if(roll<30||avg>=90)return changeTrait(p,'superstar','consistent high production',year,week);
   }
  }else if(key==='superstar'){
   if(endSeason&&age<=27&&s.games>=10&&avg>=86&&s.strong>=9&&s.elite>=5&&s.poor===0&&s.traitYears>=2&&s.eliteYears>=2){
    const roll=fnv(String(playerId(p))+':xf:'+s.traitYears+':'+year)%100;
    if(roll<25||avg>=95)return changeTrait(p,'generational','generational season',year,week);
   }
  }
  return false;
 }
 function finalizeSeason(p,year){
  const s=seasonOf(p);if(!s.year)return;
  year=Number(year)||s.year;
  if(num(getVal(p,'rb_dev_finalized_year'),0)===year)return;
  setVal(p,'rb_dev_finalized_year',year);
  const avg=s.games>0?s.score/s.games:0;
  const traitBefore=traitKey(getVal(p,'rb_dev_trait'));
  if(s.games>=6){s.badYears=avg<60?s.badYears+1:0;}
  writeSeason(p,s);
  const changed=evaluateTrait(p,true,year,0);
  if(!changed){
   const s2=seasonOf(p);
   if(avg>=80&&s2.games>=6&&(traitBefore==='superstar'||traitBefore==='generational'))s2.eliteYears++;
   s2.traitYears++;
   writeSeason(p,s2);
  }
 }
 const STRONG_GAME=82, ELITE_GAME=92, POOR_GAME=48;
 function recordPerformance(p,score,year,week,source){
  if(!validPlayer(p))return false;
  ensurePlayer(p);
  year=Number(year)||1;week=Number(week)||0;
  let s=seasonOf(p);
  if(s.year&&s.year!==year){finalizeSeason(p,s.year);s=seasonOf(p);}
  if(s.year!==year){s.year=year;s.games=0;s.score=0;s.strong=0;s.poor=0;s.elite=0;s.goodStreak=0;s.poorStreak=0;writeSeason(p,s);setVal(p,'rb_dev_finalized_year',0);}
  const sc=clamp(Math.round(score),0,100);
  s.games++;s.score+=sc;
  if(sc>=STRONG_GAME)s.strong++;
  if(sc>=ELITE_GAME)s.elite++;
  if(sc<=POOR_GAME)s.poor++;
  if(sc>=STRONG_GAME){s.goodStreak++;s.poorStreak=0;}
  else if(sc<=POOR_GAME){s.poorStreak++;s.goodStreak=0;}
  else{s.goodStreak=0;s.poorStreak=0;}
  writeSeason(p,s);
  evaluateTrait(p,false,year,week);
  return sc;
 }

 function scale(source,base,p,master){
  const raw=Number(base);if(!Number.isFinite(raw))return base;
  if(!validPlayer(p))return raw;
  ensurePlayer(p);
  const b=computeXp(source||'weekly',raw,p,weekMeta(master));
  recordBreakdown(p,b,true);
  return b.final;
 }
 function xpModifier(xp,ctx){
  try{
   const raw=Number(xp);if(!Number.isFinite(raw)||raw<=0)return xp;
   const p=ctx&&ctx.player;if(!validPlayer(p))return xp;
   ensurePlayer(p);
   const master=ctx.master||null;
   const source=String(ctx.source||'match');
   const played=ctx.played!==false;
   let stamp='';let year=0,week=0;
   if(master){
    year=num(master.gmlyear,1)||1;week=num(master.gmlweek,0);
    stamp=year+':'+week;
   }
   // The multiplier belongs to the trait the player had before this game's
   // production review. Evaluate production after recording the award.
   const b=computeXp(source,raw,p,{year,week});
   if(played&&source==='match'&&stamp&&String(getVal(p,'rb_dev_perf_stamp'))!==stamp){
    setVal(p,'rb_dev_perf_stamp',stamp);
    const score=performanceScore(p,null,{year,week});
    recordPerformance(p,score,year,week,'match');
   }
   recordBreakdown(p,b,played);
   if(master&&stamp)setVal(p,'rb_xp_mod_stamp',stamp);
   return b.final;
  }catch(_){return xp;}
 }
 function applyMatchXp(raw,p,master,played){
  const n=Number(raw);if(!Number.isFinite(n)||n<=0)return raw;
  if(!validPlayer(p))return raw;
  ensurePlayer(p);
  try{
   if(root.RBC27&&typeof root.RBC27.modifiers==='function')
    return root.RBC27.modifiers('development.matchXp').apply(n,{master:master||null,player:p,played:played!==false,source:'match'});
  }catch(_){}
  const b=computeXp('match',n,p,weekMeta(master));recordBreakdown(p,b,played!==false);return b.final;
 }

 // Annual CPU/offseason attribute point chance, scaled by trait and age.
 function offseasonPoints(p){
  if(!validPlayer(p))return 0;
  ensurePlayer(p);
  const def=traitDef(getVal(p,'rb_dev_trait'));
  const af=ageFactor(num(getVal(p,'age'),24)||24);
  const expected=0.7*def.multiplier*af;const base=Math.floor(expected);
  return Math.max(0,Math.min(3,base+(Math.random()<expected-base?1:0)));
 }

 // CPU weekly growth (Coach Mode simulated teams and any CPU-owned roster).
 function cpuWeeklyProgress(p,played){
  if(!validPlayer(p)||isNativeMap(p))return 0.008+(played?0.011:0.005)*(0.7+Math.random()*0.6);
  ensurePlayer(p);
  const lg=p.lastGame&&typeof p.lastGame==='object'?p.lastGame:null;
  const year=num(lg&&lg.year,num(getVal(p,'rb_dev_year'),1))||1,week=num(lg&&lg.week,0);
  if(played&&lg&&lg.stats&&typeof lg.stats==='object'){
   const stamp=year+':'+week;
   if(String(getVal(p,'rb_dev_perf_stamp'))!==stamp){
    setVal(p,'rb_dev_perf_stamp',stamp);
    const score=performanceScore(p,lg.stats,{year,week});
    recordPerformance(p,score,year,week,'cpu');
   }
  }
  const def=traitDef(getVal(p,'rb_dev_trait'));
  const af=ageFactor(num(getVal(p,'age'),20)||20);
  const base=0.008+(played?0.011:0.005)*(0.7+Math.random()*0.6);
  return base*def.multiplier*af;
 }

 function statusText(p){
  const s=seasonOf(p),key=traitKey(getVal(p,'rb_dev_trait')),avg=s.games?s.score/s.games:0;
  const age=num(getVal(p,'age'),24)||24;
  const last=String(getVal(p,'rb_dev_last_change')||'');
  if(key==='normal')return 'Star next: 6 strong games in a month or a 78+ season average';
  if(key==='star')return s.traitYears>=1?'Superstar next: 10+ games, 82+ average, 8 strong games':'Superstar next: finish this season at Star first';
  if(key==='superstar'){
   if(s.eliteYears<2)return 'X-Factor next: build two elite (80+) seasons first';
   return 'X-Factor next: 10+ games, 86+ average, 9 strong games, 5 elite games'+(age>27?' (age limit passed)':'');
  }
  if(s.badYears>0)return 'X-Factor regression warning: another poor season can drop a tier';
  return last||'Generational ceiling. Keep producing to hold X-Factor';
 }
 function summaryForMap(map,id){
  if(!validPlayer(map))return null;
  ensurePlayer(map);
  const stored=getVal(map,'rb_dev_trait'),def=traitDef(stored);
  const attrs=readAttrs(map),overall=overallOf(attrs);
  const s=seasonOf(map),avg=s.games>0?s.score/s.games:0;
  const age=num(getVal(map,'age'),24)||24;
  const pid=id||playerId(map);
  const last=readLastXp(map,'rb_dev_last_match')||readLastXp(map,'rb_dev_last');
  const out={playerId:pid,name:playerName(map),position:posName(map),traitId:displayTraitId(stored),traitKey:def.key,label:def.label,
   multiplier:def.multiplier,age,ageFactor:Math.round(ageFactor(age)*1000)/1000,cap:def.cap,overall,attrs,
   games:s.games,seasonAvg:Math.round(avg*10)/10,strongGames:s.strong,poorGames:s.poor,goodStreak:s.goodStreak,poorStreak:s.poorStreak,
   traitYears:s.traitYears,eliteYears:s.eliteYears,badYears:s.badYears,lastXp:last,status:statusText(map),
   lastChange:String(getVal(map,'rb_dev_last_change')||'')};
  Object.defineProperty(out,'map',{value:map,enumerable:false,writable:false});
  return out;
 }
 function summaryForId(id){
  if(id==null)return null;
  let m=tracked.get(String(id));
  if(!m){try{const master=root.RBC27?.master?.();const list=master?.gmlroster;if(list!=null&&typeof root.ds_list_size==='function'){
   for(let i=0;i<root.ds_list_size(list);i++){const p=root.ds_list_find_value(list,i);if(validPlayer(p)&&String(playerId(p))===String(id)){m=p;ensurePlayer(p);break;}}
  }}catch(_){}}
  return m?summaryForMap(m,String(id)):null;
 }

 // ---------- UI ----------
 const CSS=`
#rbuxp-postgame-panel,#rbuxp-dev-panel{position:fixed;z-index:2147482985;display:none;flex-direction:column;box-sizing:border-box;background:linear-gradient(160deg,#192132f5 0%,#0b111cf7 100%);border:2px solid #ffcf4d;box-shadow:0 5px 0 #050911,0 0 0 2px #050911,0 0 18px rgba(0,0,0,.55);color:#f5f8ff;font-family:"Press Start 2P","RBUBoot",monospace;padding:7px 8px;overflow:hidden;pointer-events:none;text-align:left;line-height:1.35}
#rbuxp-postgame-panel.rbuxp-open,#rbuxp-dev-panel.rbuxp-open{display:flex}
.rbuxp-head{display:flex;justify-content:space-between;align-items:center;gap:8px;border-bottom:1px solid #3a4d6b;padding-bottom:5px;margin-bottom:5px;flex:0 0 auto}
.rbuxp-title{color:#ffcf4d;font-size:9px;letter-spacing:.5px;text-shadow:1px 1px 0 #050911;white-space:nowrap}
.rbuxp-sub{color:#9fb4d6;font-size:7px;text-align:right}
.rbuxp-body{overflow-y:auto;overflow-x:hidden;flex:1 1 auto;min-height:0;padding-right:2px}
.rbuxp-row{display:flex;align-items:center;gap:6px;padding:4px 3px;border-bottom:1px solid rgba(90,112,145,.35);font-size:7px}
.rbuxp-row:last-child{border-bottom:0}
.rbuxp-name{flex:1 1 72px;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#f5f8ff}
.rbuxp-pos{color:#9fb4d6;font-size:6px;margin-left:3px}
.rbuxp-badge{flex:0 0 auto;font-size:6px;font-weight:700;padding:2px 4px;border-radius:2px;border:1px solid #52627e;background:#263249;color:#dbe6ff}
.rbuxp-row[data-trait="star"] .rbuxp-badge{background:#4b3a12;border-color:#ffcf4d;color:#ffe08a}
.rbuxp-row[data-trait="superstar"] .rbuxp-badge{background:#3a2160;border-color:#b07cff;color:#e2ceff}
.rbuxp-row[data-trait="generational"] .rbuxp-badge{background:linear-gradient(110deg,#ff3b2f,#ffd166,#ff3b2f);border-color:#fff0b3;color:#2a0700;text-shadow:none}
.rbuxp-xp{flex:0 0 auto;color:#cfe2ff;font-size:6px;white-space:nowrap}
.rbuxp-xp b{color:#7dffb2;font-weight:700}
.rbuxp-bonus{color:#ffcf4d}
.rbuxp-foot{flex:0 0 auto;border-top:1px solid #3a4d6b;margin-top:5px;padding-top:5px;color:#ffcf4d;font-size:7px;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}
.rbuxp-empty{color:#9fb4d6;font-size:7px;padding:8px 3px}
#rbuxp-dev-panel .rbuxp-row{flex-wrap:wrap}
#rbuxp-dev-panel .rbuxp-xp{flex:1 1 100%;white-space:normal;line-height:1.5;color:#cfe2ff}
#rbuxp-postgame-panel[data-week="yes"]{
 inset:0;width:100%;height:100%;border:0;box-shadow:none;pointer-events:auto;
 padding:clamp(10px,2.5vh,34px) 4vw max(12px,env(safe-area-inset-bottom));
 background:linear-gradient(125deg,#382465,#161734 52%,#091929);font:clamp(12px,1.35vw,24px)/1.35 RBUBoot,monospace}
[data-week=yes] .rbuxp-head{border-bottom:3px solid #ffda6a;padding:0 0 .6em;margin:0;flex:none}
[data-week=yes] .rbuxp-title{font-size:1.64em;color:white;white-space:normal}
[data-week=yes] .rbuxp-sub{font-size:.78em;color:#ffdb70;margin-right:105px}
[data-week=yes] .rbuxp-body{overscroll-behavior:contain;touch-action:pan-y;scrollbar-color:#ffda6a #0c1430}
[data-week=yes] .rbuxp-row{display:grid;grid-template-columns:30% 21% 1fr;font-size:1em;min-height:5.4vh;padding:.38em .6em;gap:1%;background:#0c142ae6}
[data-week=yes] .rbuxp-row:nth-child(even){background:#213156ce}
[data-week=yes] .rbuxp-name{white-space:normal;overflow-wrap:anywhere}
[data-week=yes] .rbuxp-pos{font-size:.8em;color:#7cdcfe;margin-left:.7em}
[data-week=yes] .rbuxp-badge{font-size:.83em;justify-self:start;padding:.25em .55em}
[data-week=yes] .rbuxp-xp{font-size:.74em;white-space:normal;text-align:right}
[data-week=yes] .rbuxp-xp b{font-size:1.34em}
[data-week=yes] .rbuxp-foot{font-size:.91em;flex-wrap:wrap;border-top:2px solid #92b5df;margin:0;padding:.65em 0}
.rbuxp-actions{display:flex;justify-content:space-between;gap:8px;padding-top:6px;flex:none}
.rbuxp-actions button,#rbuxp-return{font:inherit;color:white;background:#302956;border:2px solid white;box-shadow:-3px 3px #13112d;padding:.5em 1em;cursor:pointer;min-height:36px}
.rbuxp-actions button:last-child{background:#ffda6a;color:#111a32}
.rbuxp-actions button:disabled{opacity:.65}
#rbuxp-return{position:fixed;top:5px;left:20%;z-index:2147482985;font:13px RBUBoot,monospace}
@media(max-width:680px){
 [data-week=yes] .rbuxp-row{grid-template-columns:1fr auto;gap:4px}
 [data-week=yes] .rbuxp-xp{grid-column:1/-1;text-align:left;font-size:1em}
 [data-week=yes] .rbuxp-title{font-size:1.3em}
 [data-week=yes] .rbuxp-sub{display:none}
 [data-week=yes] .rbuxp-head{padding-right:110px}
}
@media (max-width:700px){.rbuxp-title{font-size:8px}.rbuxp-row{font-size:6px}.rbuxp-xp{font-size:6px}}
`;
 function doc(){return root.document||null;}
 function injectCSS(){const d=doc();if(!d||!d.head||d.getElementById('rbuxp-css'))return;const st=d.createElement('style');st.id='rbuxp-css';st.textContent=CSS;d.head.appendChild(st);}
 function roomName(){
  try{if(typeof root.room_get_name==='function'&&root.g_pBuiltIn)return String(root.room_get_name(root.g_pBuiltIn.room)||'');}catch(_){}
  return '';
 }
 function masterOf(){try{return root.RBC27&&typeof root.RBC27.master==='function'?root.RBC27.master():null;}catch(_){return null;}}
 function rosterMaps(master){
  const out=[];
  try{
   if(master){
    if(master.gmlroster!=null&&typeof root.ds_list_size==='function'){
     for(let i=0;i<root.ds_list_size(master.gmlroster);i++){const p=root.ds_list_find_value(master.gmlroster,i);if(validPlayer(p))out.push(p);}
    }
    if(!out.length){for(const k of ['gmlplayer_profile','gmlqb_pmap','gmlpmap']){const p=master[k];if(validPlayer(p)&&!out.includes(p))out.push(p);}}
   }
   if(!out.length){try{const qb=root.gml_Script_s_get_qb_pmap?.(master||{},master||{});if(validPlayer(qb))out.push(qb);}catch(_){}}
  }catch(_){}
  return out;
 }
 function postgameRows(master){
  return rosterMaps(master).map(m=>summaryForMap(m)).filter(Boolean);
 }
 function placePanel(panel,opts){
  opts=opts||{};
  const d=doc();if(!d)return;
  const canvas=d.getElementById('canvas')||d.querySelector?.('canvas');const rect=canvas&&canvas.getBoundingClientRect?canvas.getBoundingClientRect():null;
  if(rect&&root.innerWidth&&root.innerHeight&&rect.width>0){
   const below=Math.max(0,root.innerHeight-rect.bottom-8);
   if(opts.preferBelow&&below>=110){
    panel.style.left=Math.max(0,rect.left)+'px';panel.style.width=Math.max(260,rect.width)+'px';panel.style.top=(rect.bottom+4)+'px';panel.style.bottom='auto';panel.style.maxHeight=Math.max(96,below-4)+'px';
   }else{
    const w=Math.min(360,Math.max(270,rect.width*0.34));const h=Math.min(opts.maxHeight||310,Math.max(150,rect.height*(opts.heightRatio||0.42)));
    panel.style.width=w+'px';panel.style.left=Math.max(6,rect.right-w-6)+'px';panel.style.top='auto';panel.style.bottom=Math.max(6,root.innerHeight-rect.bottom+6)+'px';panel.style.maxHeight=h+'px';
   }
  }else{panel.style.right='8px';panel.style.bottom='8px';panel.style.width='340px';panel.style.maxHeight=(opts.maxHeight||310)+'px';}
 }
 function ensurePanel(id){
  const d=doc();if(!d||!d.body)return null;
  injectCSS();let p=d.getElementById(id);if(p)return p;
  p=d.createElement('div');p.id=id;p.setAttribute('aria-live','polite');d.body.appendChild(p);return p;
 }
 function buildPostgamePanel(){
  const master=masterOf();const current=weekMeta(master);
  let rows=postgameRows(master);
  if(current)rows=rows.map(r=>{
   if(r.lastXp&&r.lastXp.year&&(r.lastXp.year!==current.year||r.lastXp.week!==current.week))return Object.assign({},r,{lastXp:null});
   return r;
  });
  if(!rows.length)return null;
  const sorted=rows.slice().sort((a,b)=>(b.lastXp?1:0)-(a.lastXp?1:0)||(b.lastXp?.final||0)-(a.lastXp?.final||0)||b.overall-a.overall);
  const key=JSON.stringify(sorted.map(r=>[r.playerId,r.traitId,r.multiplier,r.ageFactor,r.lastXp?.base,r.lastXp?.final,r.lastXp?.bonus,r.games,r.overall]));
  return {key,rows:sorted,summary:(()=>{let base=0,final=0,bonus=0,n=0;for(const r of sorted){if(r.lastXp&&r.lastXp.source==='match'){base+=r.lastXp.base;final+=r.lastXp.final;bonus+=r.lastXp.bonus;n++;}}return {base,final,bonus,count:n};})()};
 }
 // Native XP room enables its Continue instance only after condition and GPA settle.
 function weekButton(){try{return root.GetWithArray?.(100621)?.[0];}catch(_){return null;}}
 let viewingStats=false;
 function weekActions(panel,d){
  const bar=d.createElement('div');bar.className='rbuxp-actions';
  function action(label,handler){
   const button=d.createElement('button');button.type='button';button.textContent=label;
   button.onclick=handler;bar.appendChild(button);return button;
  }
  function stats(){
   viewingStats=true;panel.classList.remove('rbuxp-open');
   const back=d.createElement('button');back.id='rbuxp-return';back.textContent='SHOW XP';
   back.onclick=()=>{viewingStats=false;back.remove();refreshUI();};d.body.appendChild(back);
  }
  action('WEEK STATS',stats);
  panel.forward=action('CONTINUE',()=>{
   const button=weekButton();
   if(!button||typeof root.gml_Script_btn_click_XP_Continue!=='function')return stats();
   if(!button.visible||roomName()!=='rm_xp'||masterOf()?.gmlstage!==7)return;
   panel.forward.disabled=true;
   root.gml_Script_btn_click_XP_Continue(button,button);
  });
  panel.appendChild(bar);
 }
 function renderPostgamePanel(){
  const d=doc();if(!d||!d.body)return false;
  const room=roomName();const active=['rm_xp','rm_post_match','rm_qb_post_match'].includes(room);
  let panel=d.getElementById('rbuxp-postgame-panel');
  const master=masterOf(),week=room==='rm_xp'&&(master?.gmlstage==null||master.gmlstage===7);
  if(!week){viewingStats=false;d.getElementById('rbuxp-return')?.remove();}
  if(viewingStats)return false;
  if(!active||room==='rm_xp'&&!week){if(panel)panel.classList.remove('rbuxp-open');return false;}
  const data=buildPostgamePanel();if(!data){if(panel)panel.classList.remove('rbuxp-open');return false;}
  panel=ensurePanel('rbuxp-postgame-panel');
  data.key=room+'-'+master?.gmlweek+'-'+data.key;
  panel.setAttribute('data-week',week?'yes':'no');
  if(panel.getAttribute('data-key')!==data.key){
   panel.setAttribute('data-key',data.key);
   panel.replaceChildren();
   panel.style.cssText='';
   const head=d.createElement('div');head.className='rbuxp-head';
   const title=d.createElement('span');title.className='rbuxp-title';title.textContent=week?'END OF WEEK '+(master?.gmlweek??''):'DEVELOPMENT XP BONUS';head.appendChild(title);
   const sub=d.createElement('span');sub.className='rbuxp-sub';sub.textContent=week?'DEVELOPMENT XP BONUS':'TRAIT × AGE CURVE';head.appendChild(sub);
   panel.appendChild(head);
   const body=d.createElement('div');body.className='rbuxp-body';
   for(const r of data.rows){
    const row=d.createElement('div');row.className='rbuxp-row';row.setAttribute('data-trait',r.traitKey);row.setAttribute('data-player',r.playerId);
    const name=d.createElement('span');name.className='rbuxp-name';name.textContent=r.name;
    const pos=d.createElement('span');pos.className='rbuxp-pos';pos.textContent=r.position;name.appendChild(pos);row.appendChild(name);
    const badgeEl=d.createElement('span');badgeEl.className='rbuxp-badge';badgeEl.textContent=r.label+' ×'+Number(r.multiplier).toFixed(1);row.appendChild(badgeEl);
    const xp=d.createElement('span');xp.className='rbuxp-xp';
    if(r.lastXp){
     const b=d.createElement('b');b.textContent='+'+r.lastXp.final;xp.appendChild(b);
     const t=d.createTextNode?d.createTextNode(' from '+r.lastXp.base+' base · age ×'+Number(r.ageFactor).toFixed(2)):null;
     if(t)xp.appendChild(t);else xp.appendChild(b);
     const bonus=d.createElement('span');bonus.className='rbuxp-bonus';bonus.textContent=r.lastXp.bonus!=null?' (bonus +'+r.lastXp.bonus+')':'';xp.appendChild(bonus);
    }else{
     xp.textContent='age ×'+Number(r.ageFactor).toFixed(2)+' · OVR '+r.overall+'/'+r.cap;
    }
    row.appendChild(xp);body.appendChild(row);
   }
   panel.appendChild(body);
   const s=data.summary;
   if(s.count){
    const foot=d.createElement('div');foot.className='rbuxp-foot';
    const left=d.createElement('span');left.textContent='ROSTER TOTAL: '+s.base+' BASE → +'+s.final;foot.appendChild(left);
    const right=d.createElement('span');right.textContent='TRAIT BONUS +'+s.bonus;foot.appendChild(right);panel.appendChild(foot);
   }
   if(week)weekActions(panel,d);
  }
  if(week){
   const button=weekButton();
   panel.forward.disabled=!!button&&!button.visible;
   panel.forward.textContent=panel.forward.disabled?'UPDATING…':'CONTINUE';
  }else placePanel(panel,{preferBelow:true,maxHeight:300,heightRatio:0.4});
  panel.classList.add('rbuxp-open');return true;
 }
 function buildDevPanel(){
  const master=masterOf();const room=roomName();if(!['rm_training','rm_profile_player'].includes(room))return null;
  // Player profile already carries the full development block. The training
  // screen gets a roster development overview (or the selected player).
  if(room==='rm_profile_player')return null;
  let map=null;
  for(const k of ['gmlplayer_profile','gmlpmap']){try{if(validPlayer(master&&master[k])){map=master[k];break;}}catch(_){}}
  const rows=map?[summaryForMap(map)].filter(Boolean):postgameRows(master);
  if(!rows.length)return null;
  const key=JSON.stringify([room,rows.map(r=>[r.playerId,r.traitId,r.multiplier,r.ageFactor,r.overall,r.games,r.seasonAvg,r.status,r.lastXp?.final,r.lastXp?.bonus])]);
  return {key,rows};
 }
 function renderDevPanel(){
  const d=doc();if(!d||!d.body)return false;
  const data=buildDevPanel();let panel=d.getElementById('rbuxp-dev-panel');
  if(!data){if(panel)panel.classList.remove('rbuxp-open');return false;}
  panel=ensurePanel('rbuxp-dev-panel');
  if(panel.getAttribute('data-key')!==data.key){
   panel.setAttribute('data-key',data.key);panel.replaceChildren();
   const head=d.createElement('div');head.className='rbuxp-head';
   const title=d.createElement('span');title.className='rbuxp-title';title.textContent='PLAYER DEVELOPMENT';head.appendChild(title);
   const sub=d.createElement('span');sub.className='rbuxp-sub';sub.textContent='TRAIT · AGE';head.appendChild(sub);
   panel.appendChild(head);
   const body=d.createElement('div');body.className='rbuxp-body';
   for(const r of data.rows){
    const row=d.createElement('div');row.className='rbuxp-row';row.setAttribute('data-trait',r.traitKey);
    const name=d.createElement('span');name.className='rbuxp-name';name.textContent=r.name;
    const pos=d.createElement('span');pos.className='rbuxp-pos';pos.textContent=r.position;name.appendChild(pos);row.appendChild(name);
    const badgeEl=d.createElement('span');badgeEl.className='rbuxp-badge';badgeEl.textContent=r.label+' ×'+Number(r.multiplier).toFixed(1);row.appendChild(badgeEl);
    const xp=d.createElement('span');xp.className='rbuxp-xp';xp.textContent='AGE ×'+Number(r.ageFactor).toFixed(2)+' · OVR '+r.overall+'/'+r.cap+' · '+r.games+'G '+(r.games?Number(r.seasonAvg).toFixed(1):'—')+(r.lastXp&&r.lastXp.bonus!=null?' · BONUS +'+r.lastXp.bonus:'');row.appendChild(xp);
    body.appendChild(row);
   }
   panel.appendChild(body);
  }
  placePanel(panel,{preferBelow:false,maxHeight:280,heightRatio:0.38});
  panel.classList.add('rbuxp-open');return true;
 }
 function refreshUI(){try{const a=renderPostgamePanel();const b=renderDevPanel();return a||b;}catch(_){return false;}}
 function stopUI(){const d=doc();if(!d)return;for(const id of ['rbuxp-postgame-panel','rbuxp-dev-panel']){const p=d.getElementById(id);if(p)p.remove();}}

 function registerModifier(){
  const api=root.RBC27;
  if(!api||typeof api.modifiers!=='function')return false;
  try{
   const mod=api.modifiers('development.matchXp');
   const has=mod&&(typeof mod.has==='function'?mod.has(OWNER):false);
   if(!has)mod.add(OWNER,xpModifier);
  }catch(_){}
  return true;
 }
 function wrapMaker(){
  try{
   const orig=root.rb_dynasty_make_player;
   if(typeof orig==='function'&&!orig.__rbuxpWrapped){
    const wrapped=function(){const p=orig.apply(this,arguments);try{ensurePlayer(p);}catch(_){}return p;};
    wrapped.__rbuxpWrapped=true;root.rb_dynasty_make_player=wrapped;
   }
  }catch(_){}
 }
 function install(){
  registerModifier();wrapMaker();
  installed=true;
  return true;
 }
 function startTimer(){
  if(retryTimer||typeof root.setInterval!=='function')return;
  try{refreshUI();}catch(_){}
  retryTimer=root.setInterval(()=>{try{registerModifier();wrapMaker();refreshUI();}catch(_){}},250);
 }
 root.RBUXPDevelopment={version:VERSION,owner:OWNER,TRAITS,ORDER,ALIASES,
  traitKey,traitDef,displayTraitId,multiplierFor,capFor,ageFactor,overallOf,computeXp,
  ensurePlayer,prepareNewPlayer,devTraitForId,playerId,positionName:posName,
  scale,applyMatchXp,xpModifier,cpuWeeklyProgress,offseasonPoints,performanceScore,thresholds:Object.freeze({strong:82,elite:92,poor:48}),maxSumFor:id=>traitDef(id).maxSum,
  recordPerformance,finalizeSeason,summaryForMap,summaryForId,postgameRows,refreshUI,stopUI,
  install,status:()=>installed?'connected':'waiting-for-engine'};
 try{install();}catch(_){}
 startTimer();
 if(typeof root.addEventListener==='function')root.addEventListener('pagehide',()=>{if(retryTimer&&typeof root.clearInterval==='function')root.clearInterval(retryTimer);stopUI();});
})(window);
