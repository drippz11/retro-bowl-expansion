/* Additional analyst: observed live plays only, native audio has priority.
 * Browser speech synthesis is optional; the original recorded announcer remains.
 */
(function(root){
 'use strict';
 const crewProfiles={"cw":[1.14,1.00],"abc":[1.20,1.10],"espn":[1.22,1.12],"fox":[1.18,1.05],"cbs":[1.08,.92],"nbc":[1.01,.83],"tnt":[1.15,.96],"usa":[1.11,1.06],"flosports":[1.16,1.15],"swactv":[1.12,1.19],"cfp":[1.14,.99],"nflespn":[1.19,.91],"nflfox":[1.17,1.02],"nflnbc":[1.04,.87],"nfltnf":[1.10,.97],"nflnetflix":[1.13,1.14],"classic-1990s":[.98,.89],"classic-2000s":[1.03,.84],"classic-2010s":[1.07,.96],"sec-style":[1.21,1.13],"big-ten-style":[1.09,1.04],"acc-style":[1.11,.93]};
 const boothPreference={cbs:['david','daniel','mark','alex','guy'],espn:['ryan','christopher','andrew','brian','jason'],abc:['eric','roger','brian','steffan'],fox:['guy','davis','tony','mark'],cw:['brian','james','jacob'],cfp:['daniel','alex','andrew'],nbc:['george','fred','oliver'],nflnbc:['fred','george','tom'],nflespn:['aaron','ryan','david'],nflfox:['tony','guy','eric'],nfltnf:['jason','lee','christopher'],'sec-style':['steffan','roger','ryan'],'big-ten-style':['tom','mark','lee'],'acc-style':['andrew','brian','daniel'],tnt:['davis','james','eddy']};
 function activeNetwork(){
  const explicit=root.RBUClassicBroadcast?.getStyle?.();
  if(explicit&&explicit!=='native'&&crewProfiles[explicit])return explicit;
  const game=root.RBCScorebug?.inspect?.()?.game,detected=root.RBUBroadcastPresentation?.profileFor(game)||String(game?.scorebug||'').toLowerCase();
  return crewProfiles[detected]?detected:'espn';
 }
 // Optional studio narration should not fall back to the low-quality
 // operating-system speech voice. Named play-by-play retains that fallback.
 const naturalVoice=v=>/natural|neural|online|premium|enhanced|google|microsoft.*(?:aria|guy|jenny|davis)/i.test(v?.name||'')||v?.localService===false;
 function selectVoice(profile,available,live=true,studio=false){
  const english=available.filter(v=>/^en(?:-|$)/i.test(v.lang||'')&&!/\bfemale\b/i.test(v.name||''));
  const male=english.filter(v=>/\b(male|alex|fred|daniel|aaron|gordon|lee|oliver|tom|ralph|reed|rocko|eddy|albert|bruce|david|mark|guy|ryan|christopher|eric|roger|brian|andrew|steffan|davis|jason|tony|jacob|george|james)\b/i.test(v.name||''));
  const natural=v=>/natural|neural|online|premium|enhanced|google|microsoft.*(?:aria|guy|jenny|davis)/i.test(v.name||'')?3:(!v.localService?2:0);
  const suitable=studio?english.filter(naturalVoice):english;
  const suitableMale=male.filter(v=>suitable.includes(v));
  const pool=(suitableMale.length?suitableMale:suitable).slice().sort((a,b)=>natural(b)-natural(a)||String(a.name).localeCompare(String(b.name)));
  if(!pool.length)return null;
  // Assign a distinct booth to each network until the installed inventory is
  // exhausted. Shared voices still receive unique rate/pitch and phrasing.
  const assigned=new Map(),used=new Set();
  for(const id of Object.keys(crewProfiles)){
   const pref=boothPreference[id]||[];
   const preferred=pool.filter(v=>pref.some(n=>new RegExp('\\b'+n+'\\b','i').test(v.name)));
   const choices=[...preferred.filter(v=>natural(v)>0),...pool.filter(v=>natural(v)>0),...preferred,...pool];
   const voice=choices.find(v=>!used.has(v))||choices[Object.keys(crewProfiles).indexOf(id)%choices.length];
   assigned.set(id,voice);used.add(voice);
  }
  const lead=assigned.get(profile)||pool[0];
  if(live||pool.length<2)return lead;
  return pool[(pool.indexOf(lead)+1)%pool.length];
 }
 let speakingMode='',speakingProfile='';
 const nameUses=new Map(),surnames=new Map();
 function surname(full){const parts=String(full).trim().split(/\s+/);if(parts.length>1&&/^(jr\.?|sr\.?|ii|iii|iv|v)$/i.test(parts.at(-1)))parts.pop();return parts.length>1?parts.at(-1):String(full);}
 function mixNames(line,candidates,commit=true){
  let out=line;
  for(const full of new Set(candidates.filter(n=>typeof n==='string'&&n.trim()&&n.includes(' ')).sort((a,b)=>b.length-a.length))){
   if(!out.includes(full))continue;
   const n=nameUses.get(full)||0;if(commit)nameUses.set(full,n+1);
   if(n%3===1||n%3===2)out=out.split(full).join(surnames.get(full)||surname(full));
  }
  return out;
 }
 let namedPlayer=null, pendingCatch=null, nativeDriven=false, passer='', lastCarrier='', eventController=null, eventState=-1, speechPriority=0, scoringSnapshot=null, carrierSnapshot=null, passInFlight=false, kickSnapshot=null;
 let current=null, totals=null, play=null, lastAt=0,lastText='',speaking=null,enabled=true,lastDown='',quarter=0;
 const catchRotation={deep:0,short:0};
 const callRotation={};
 function rotateCall(key,lines){const i=callRotation[key]||0;callRotation[key]=i+1;return lines[i%lines.length];}
 const fresh=()=>({snaps:0,passAttempts:0,completions:0,interceptions:0,explosives:0,thirdAttempts:0,thirdMade:0});
 function reset(c){nameUses.clear();surnames.clear();nativeDriven=false;pendingCatch=null;namedPlayer=null;current=c;totals=[fresh(),fresh()];play=null;lastAt=0;lastText='';lastDown='';quarter=0;}
 function interrupt(force=false){if(!force&&speakingMode==='pregame'&&root.RBUPregame?.active?.())return;if(speaking){try{if(speaking.audio){speaking.audio.pause();}else root.speechSynthesis.cancel();}catch(_){}speaking=null;}speechPriority=0;speakingMode='';speakingProfile='';}
 function team(c,side){
  try{const n=root.ds_map_find_value(c.gmlteam[side],'name');if(typeof n==='string'&&n.trim())return n.trim().slice(0,70);}catch(_){}
  return side===0?'The visiting team':'The home team';
 }
 function intensity(c){const score=c?.gmlteam_score||[0,0],margin=Math.abs(Number(score[0])-Number(score[1])),q=Number(c?.gmlquarter),down=Number(c?.gmldown);return margin>=28?.2:q>=4&&margin<=8?1:down===4&&margin<=14?.85:.5;}
 const recordings=new Map();
 // Original, generated sports narration. The key is the verified season line;
 // do not play it for other players or seasons. Dynamic calls use natural
 // browser voices where installed, then native commentary when unavailable.
 const studioScripts={
  'stockton-2025':"Keep an eye on Gunner Stockton. Last year, nearly twenty-nine hundred passing yards, twenty-four touchdowns, just five picks. And he can hurt you with his legs, too: four hundred sixty-two yards and ten rushing scores.",
  'hosley-2025':"On the other side, Malachi Hosley. Ninety-eight carries for six hundred ninety-seven yards and seven touchdowns last season. That's over seven yards a pop. That's a guy you have to account for."
 };
 for(const [key,line] of Object.entries(studioScripts))recordings.set('espn\n'+line,'assets/broadcast/'+key+'.mp3');

 function registerRecording(profile,line,path){
  if(!Object.hasOwn(crewProfiles,profile)||typeof line!=='string'||!line.trim()||typeof path!=='string'||!/^assets\/broadcast\/[a-z0-9_/-]+\.(wav|ogg|mp3)$/i.test(path))return false;
  recordings.set(profile+'\n'+line,path);return true;
 }
 function recordingFor(profile,line){return recordings.get(profile+'\n'+line)||null;}
 function speak(line,S,now,overrideProfile=null,pregame=false,live=false,priority=false,callPriority=0){
  if(!line||(!priority&&(line===lastText||S.cur||speaking||(!pregame&&now-lastAt<(live?900:7500))||now-(S.spokeAt||0)<350)))return false;
  const recordingProfile=overrideProfile||activeNetwork();
  const clip=recordingFor(recordingProfile,line);
  if(clip&&typeof root.Audio==='function'){
   try{
    const audio=new root.Audio(clip);audio.volume=.85;
    const token={audio};speaking=token;speakingMode=pregame?'pregame':'live';speakingProfile=recordingProfile;speechPriority=callPriority;lastText=line;lastAt=now;
    const fallback=()=>{if(speaking!==token)return;speaking=null;speechPriority=0;recordings.delete(recordingProfile+'\n'+line);speak(line,S,root.performance.now(),overrideProfile,pregame,live,true,callPriority);};
    audio.onended=()=>{if(speaking===token){speaking=null;speechPriority=0;}};
    audio.onerror=fallback;Promise.resolve(audio.play()).catch(fallback);return true;
   }catch(_){speaking=null;speechPriority=0;}
  }
  if(!root.speechSynthesis||typeof root.SpeechSynthesisUtterance!=='function')return false;
  try{
   const u=new root.SpeechSynthesisUtterance(line);u.lang='en-US';u.volume=.85;
   const profile=recordingProfile;
   const style=crewProfiles[profile]||crewProfiles.espn;u.rate=style[0];u.pitch=style[1];
   if(live){const energy=intensity(current);u.rate*=.92+energy*.23;u.pitch*=.85+energy*.35;u.volume=.65+energy*.35;}
   const v=selectVoice(profile,root.speechSynthesis.getVoices(),live||pregame,!live);
   if(!v)return false;
   if(!live){u.rate=.94+(style[0]-1)*.52;u.pitch=1+(style[1]-1)*.35;
    if(/natural|neural|online|premium|enhanced/i.test(v.name||''))u.pitch=1;
   }
   if(live&&/uprights|kick is on its way|field goal attempt|ball is in the air|kick away|kick is away/i.test(line)){u.rate=Math.max(1.02,u.rate);u.pitch=Math.max(1.04,u.pitch);u.volume=.9;}
   if(v)u.voice=v;
   u.onend=u.onerror=()=>{if(speaking===u){speaking=null;speechPriority=0;}};speaking=u;speakingMode=pregame?'pregame':'live';speakingProfile=profile;speechPriority=callPriority;lastText=line;lastAt=now;root.speechSynthesis.speak(u);return true;
  }catch(_){speaking=null;speechPriority=0;return false;}
 }
 function playerName(p){
  try{if(!p)return '';const map=p.gmlpmap; if(map==null||map===-4)return '';const first=root.ds_map_find_value(map,'fname'),last=root.ds_map_find_value(map,'lname');const full=[first,last].filter(x=>typeof x==='string'&&x.trim()).join(' ').trim();if(full&&typeof last==='string'&&last.trim())surnames.set(full,last.trim());return full;}catch(_){return '';}
 }
 // Snapshot the names, not mutable engine objects; the engine may recycle a
 // player instance or clear the ball holder at the whistle.
 function nativeEvent(c,b,st,prev,holder,S){
  if(eventController!==c){eventController=c;eventState=-1;passer='';lastCarrier='';nativeDriven=false;scoringSnapshot=null;carrierSnapshot=null;passInFlight=false;kickSnapshot=null;}
  if(st===0&&eventState!==0){passer='';lastCarrier='';nativeDriven=false;pendingCatch=null;carrierSnapshot=null;passInFlight=false;kickSnapshot=null;}
  if(st===3&&[1,2,5].includes(eventState)&&!Number(c?.gmlkicking)){passInFlight=true;lastCarrier='';carrierSnapshot=null;}
  const n=playerName(holder),side=Number(c?.gmlpossession);
  if(st===5&&holder?.gmloffense&&n&&[0,1].includes(side)){
   if(Number(holder.gmlposition)===1&&!passInFlight)passer=n;
   lastCarrier=n;
   carrierSnapshot={name:n,side,kind:passInFlight?'catch':'run',los:Number(c.gmlx_scrim),direction:Number(c.gmldrivedir)||1,down:Number(c.gmldown)};
  }
  // The native roster lookup uses position 10 for the active team's kicker.
  // The engine's field-goal calculation starts four yards behind scrimmage;
  // add the ten-yard end zone to describe the distance to the uprights.
  const down=Number(c?.gmldown),kicking=!!Number(c?.gmlkicking);
  if(kicking&&[0,1,2,5].includes(st)&&down>=1&&down<=4&&[0,1].includes(side)){
   const scrim=Number(c.gmlscrimmage);
   let kicker='';
   try{
    const roster=c.gmlteam_roster?.[side];
    if(roster!=null&&roster!==-4){
     const p=root.gml_Script_s_get_player_by_position_from_roster?.(c,c,10,1,roster);
     kicker=playerName({gmlpmap:p});
    }
    if(holder?.gmlpmap!=null&&Number(root.ds_map_find_value(holder.gmlpmap,'position'))===10&&n)kicker=n;
   }catch(_){}
   const yards=Number.isFinite(scrim)&&scrim>=-50&&scrim<=50?Math.round(64-scrim):null;
   kickSnapshot={side,name:kicker||kickSnapshot?.name||'',yards};
  }
  if(st===14&&eventState!==14&&down>=1&&down<=4&&kickSnapshot?.side===side){
   scoringSnapshot={...kickSnapshot,kind:'field-goal',at:root.performance.now()};
  }
  if(st===9||st===13){carrierSnapshot=null;if(st===9)lastCarrier='';}
  if(st===6&&eventState!==6&&carrierSnapshot&&((carrierSnapshot.down>=1&&carrierSnapshot.down<=4)||carrierSnapshot.down===6)){
   const yards=Math.round((Number(b.gmlxdead??b.x)-carrierSnapshot.los)*carrierSnapshot.direction/20);
   scoringSnapshot={...carrierSnapshot,kind:carrierSnapshot.down===6?'conversion':carrierSnapshot.kind,yards:Number.isFinite(yards)&&yards>0&&yards<=100?yards:null,at:root.performance.now()};
  }
  if(st===6&&eventState!==6&&down===6&&!kicking&&[0,1].includes(side)&&(!carrierSnapshot||carrierSnapshot.down!==6)){
   scoringSnapshot={side,name:'',kind:'conversion',yards:null,at:root.performance.now()};
  }
  eventState=st;

 }
 function nativeCall(keys,c,b,holder,S,stopAudio,pri=2){
  if(root.RBUPregame?.active?.()&&speakingMode==='pregame')return true;
  if(!c||!b||root.document?.hidden||root.RBC27?.online?.()||root.RBC27CareerStart?.practice?.()||!root.speechSynthesis||typeof root.SpeechSynthesisUtterance!=='function')return false;
  const selectedProfile=activeNetwork();if(speaking&&speakingProfile&&speakingProfile!==selectedProfile)interrupt(true);
  // Do not let incidental chatter interrupt a scoring or turnover call.
  if(speaking&&speechPriority>pri)return true;
  // Named live action may supersede queued prerecorded chatter.
  if(S.cur&&Number(S.cur.pri)>pri&&pri<2)return false;
  if(current!==c||!totals)reset(c);
  if(eventController!==c)nativeEvent(c,b,Number(b.gmlstate),-1,holder,S);
  const k=keys.join(' '), side=Number(c.gmlpossession), down=Number(c.gmldown), state=Number(b.gmlstate);
  if(![0,1].includes(side))return false;
  const name=playerName(holder), offense=team(c,side);
  const offensiveName=(holder?.gmloffense&&name?name:'')||(state===5&&carrierSnapshot?.side===side?carrierSnapshot.name:'')||(state===5&&namedPlayer?.controller===c&&root.performance.now()-namedPlayer.at<350?namedPlayer.name:'');
  const defensiveName=holder&&(holder.gmloffense===false||holder.gmloffense===0)?name:'';
  const qb=passer||(holder?.gmloffense&&Number(holder.gmlposition)===1?name:'');
  const runner=offensiveName||lastCarrier;
  const profile=selectedProfile;
  const style=crewProfiles[profile]||crewProfiles.espn, fast=style[0]>=1.16, energy=intensity(c);
  const gain=Math.round((Number(b.gmlxdead??b.x)-Number(c.gmlx_scrim))*(Number(c.gmldrivedir)||1)/20);
  let line='';
  const ordinary=down>=1&&down<=4&&!Number(c.gmlkicking);
  const snapshot=scoringSnapshot?.side===side&&root.performance.now()-scoringSnapshot.at<6000?scoringSnapshot:null;
  if(state===14&&snapshot?.kind==='field-goal'&&/\b(good|downmid)\b/.test(k)){
   line=(snapshot.name||'The kicker')+' makes '+(snapshot.yards?'a '+snapshot.yards+'-yard field goal':'the field goal')+'!';
  }else if(state===15&&kickSnapshot?.side===side&&down>=1&&down<=4&&/\b(nogood|missed|justwide)\b/.test(k)){
   line=(kickSnapshot.name||'The kicker')+' misses '+(kickSnapshot.yards?'the '+kickSnapshot.yards+'-yard attempt':'the field goal')+'. No good.';
  }else if(state===6&&snapshot?.kind==='conversion'&&/\bgood\b/.test(k)){
   line=(snapshot.name?snapshot.name+' gets in! ':'')+'The two-point conversion is good!';
  }else if(/\blead\b/.test(k)&&!S.cur&&Array.isArray(c.gmlteam_score)&&Number(c.gmlteam_score[side])>Number(c.gmlteam_score[1-side])){
   const close=Number(c.gmlquarter)>=4&&Math.abs(c.gmlteam_score[0]-c.gmlteam_score[1])<=8;
   line=rotateCall(close?'lead-late':'lead',close?[offense+' takes the lead late!', 'A huge moment! '+offense+' moves in front!', 'We have a new leader in the fourth quarter!']:[offense+' moves ahead!', 'And '+offense+' is out in front!', 'The lead now belongs to '+offense+'!', offense+' goes on top!']);
  }
  else if(Number(c.gmlkicking)&&down>=1&&down<=4&&/\b(herekick)\b/.test(k)){
   const kicker=kickSnapshot?.name;
   line=rotateCall('kick-flight',[kicker?kicker+' sends it toward the uprights!':'The kick is on its way!', 'Here comes the field goal attempt!', 'The ball is in the air!', kicker?kicker+' gets the kick away!':'The kick is away!']);
  }
  else if(!ordinary)return false;
  else if(/\b(intercepted|pickedoff|pickeddef)\b/.test(k))line=rotateCall('interception',['Intercepted'+(defensiveName?' by '+defensiveName:'')+'! '+(energy>.8?'What a huge turnover!':'The defense takes it away.'),defensiveName?defensiveName+' picks it off!':'Picked off! The defense has it!',defensiveName?'A turnover! '+defensiveName+' comes away with the ball!':'A turnover! The pass is picked off!']);
  else if(/\b(td[123]|t_a|t_in|t_six|t_house|t_end|t_scores|t_what)\b/.test(k)){
   const scorer=defensiveName||(['catch','run'].includes(snapshot?.kind)?snapshot.name:'')||runner;
   line=defensiveName?rotateCall('defensive-td',[defensiveName+' takes it in for a defensive touchdown!',defensiveName+' scores for the defense!','Touchdown! '+defensiveName+' takes it all the way!']):rotateCall('offensive-td',[(scorer?scorer+', ':'')+'touchdown, '+offense+'!'+(gain>0&&gain<=100?' From '+gain+' yards out.':''),scorer?scorer+' finds the end zone!':'Touchdown for '+offense+'!',scorer?'Six points! '+scorer+' scores!':offense+' puts six on the board!']);
  }
  else if(/\b(heresthrow|letsfly|fires|quick)\b/.test(k))line=(qb||'The quarterback')+(fast?' fires downfield!':' releases the pass.');
  else if(/\b(backtothrow|deep|qbtrouble)\b/.test(k))line=(qb||'The quarterback')+(/qbtrouble/.test(k)?' is under pressure.':fast?' looking downfield.':' drops back to throw.');
  else if(/\b(caught|gotit|whatagrab|hauls|makes|whatathrow|money|omg)\b/.test(k)&&S.passed&&state===5){
   const receiver=offensiveName||'The receiver';
   const deep=Number.isFinite(gain)&&gain>=20&&gain<=100;
   const lines=deep?[receiver+' hauls it in downfield!', 'Big completion to '+receiver+'!', receiver+' comes down with the deep ball!', 'They connect downfield with '+receiver+'!', receiver+' secures a big gain!', 'The long pass finds '+receiver+'!']:[receiver+' makes the catch.', 'Complete to '+receiver+'.', receiver+' secures the pass.', 'They connect with '+receiver+'.', 'Caught by '+receiver+'!', receiver+' brings it in.'];
   const category=deep?'deep':'short';
   const i=catchRotation[category]++%lines.length;
   line=lines[i];
  }
  else if(/\b(incomplete|couldnthang|falls|nobodythere|overthrown)\b/.test(k))line=rotateCall('incomplete',['That one falls incomplete.','The pass is incomplete.','They cannot connect on that throw.','No completion on the play.','That pass goes unfinished.']);
  else if(/\b(sacked|gotto)\b/.test(k))line=rotateCall('sack',[(qb||'The quarterback')+' is sacked!', 'The defense brings down '+(qb||'the quarterback')+'!',(qb||'The quarterback')+' goes down behind the line!']);
  else if(/\b(fumble|loose)\b/.test(k))line=rotateCall('fumble',[(runner?runner+' loses the ball!':'The ball is loose!')+' Fumble!', 'Fumble! '+(runner?runner+' cannot hold on!':'The ball is on the ground!'), (runner?runner+' has lost possession!':'Loose football!')]);
  else if(/\b(handsoff|upmiddle|givesback|keeping)\b/.test(k))line=rotateCall('rush',offensiveName?[offensiveName+' takes it.', 'The handoff goes to '+offensiveName+'.', offensiveName+' carries the ball.']:['They keep it on the ground.', 'A running play.', 'They go with the ground game.']);
  else if(state===4&&/\b(brought|biggain|dragged|wrapped|stopped|stuffed|nowhere|hit|down)\b/.test(k)&&runner)line=runner+(gain<0?' is stopped behind the line.':gain===0?' is stopped for no gain.':' is brought down'+(gain>0&&gain<=100?' after '+gain+' yards':'')+'.');
  else if(state===5&&/\b(gotroom|lane|breaking|lookgo|stillfeet|nobody|alltheway|at20|at10|cutout)\b/.test(k)&&offensiveName)line=offensiveName+(/at20/.test(k)?' reaches the twenty!':/at10/.test(k)?' inside the ten!':' finds room!');
  if(!line)return !!(speaking&&speechPriority>=2&&speechPriority>=pri);
  if(/\bsacked\b/.test(k)||/\b(gotto)\b/.test(k))root.RBUStadiumAtmosphere?.reaction?.('sack',root.RBUStadiumAtmosphere.atmosphere?.(c));
  if(/\b(intercepted|pickedoff|pickeddef)\b/.test(k))root.RBUStadiumAtmosphere?.reaction?.('interception',root.RBUStadiumAtmosphere.atmosphere?.(c));
  // A second action call can arrive in the same frame as a catch. Don't cut
  // the player's name off for incidental running commentary.
  if(speaking&&speechPriority===pri&&pri<3&&root.performance.now()-lastAt<350&&!(offensiveName&&line.includes(offensiveName)&&!lastText.includes(offensiveName)))return true;
  const named=[name,offensiveName,defensiveName,qb,runner,snapshot?.name,kickSnapshot?.name];
  const spokenLine=mixNames(line,named,false);
  stopAudio();interrupt();const handled=speak(spokenLine,S,root.performance.now(),profile,false,true,true,pri);
  if(handled)mixNames(line,named,true);
  if(handled)nativeDriven=true;
  return handled;
 }
 function observe(c,b,S,audioOn){
  if(root.RBUPregame?.active?.())return;
  if(!enabled)return;
  if(!audioOn||!c||!b||root.document?.hidden||root.RBC27?.online?.()||root.RBC27CareerStart?.practice?.()){
   interrupt();if(!c||c!==current){reset(null);}return;
  }
  if(c!==current||!totals)reset(c);
  const now=root.performance.now(),state=Number(b.gmlstate),down=Number(c.gmldown),q=Number(c.gmlquarter),side=Number(c.gmlpossession),yards=Number(c.gmlyards);
  if(![0,1].includes(side))return;
  const live=Number(c.gmlstate)===2,ordinary=down>=1&&down<=4&&!Number(c.gmlkicking);
  if(play&&!play.finished&&state===9){if(!nativeDriven){interrupt();speak(intensity(c)>=.85?'INTERCEPTED! A huge turnover!':'That pass is intercepted.',S,now,null,false,true,true);}finish(play,state,b,c);pendingCatch=null;return;}
  if(!live||!ordinary){
   if(play&&state===6&&play.side===side&&!play.finished){if(S.passed)play.passed=true;if(S.caught)play.caught=true;finish(play,state,b,c);}
   return;
  }
  if(state===0){
   if(play){play=null;pendingCatch=null;}
   const score=c.gmlteam_score||[0,0],t=totals[side],opp=totals[1-side],name=team(c,side);
   const key=[q,side,down,c.gmlx_scrim,yards].join(':');
   if(key===lastDown)return;
   const candidates=[];
   if(down===3&&t.thirdAttempts>=2)candidates.push('Here’s the challenge for '+name+'. They’re '+t.thirdMade+' for '+t.thirdAttempts+' on third down so far.');
   if(t.passAttempts>=3)candidates.push(name+' has been '+t.completions+' of '+t.passAttempts+' through the air. Let’s see what they dial up here.');
   if(t.interceptions>0)candidates.push('Ball security is something to watch here. '+name+' has thrown '+t.interceptions+' interception'+(t.interceptions===1?'':'s')+' so far.');
   if(t.explosives>=2)candidates.push('One thing to watch is the big play. '+name+' already has '+t.explosives+' gains of twenty yards or more.');
   if(q>=4&&Math.abs(score[0]-score[1])<=8)candidates.push('Just '+Math.abs(score[0]-score[1])+' points separate these teams in the fourth.');
   if(q!==quarter&&q>=2)candidates.push('The two offenses have combined for '+(t.snaps+opp.snaps)+' snaps so far.');
   if(down===3&&Number.isFinite(yards))candidates.push('Third down. They need '+Math.max(1,Math.round(yards))+' yards to move the chains.');
   const line=candidates.find(v=>v!==lastText);
   if(speak(line,S,now)){lastDown=key;quarter=q;}
   return;
  }
  if([1,2,3,5].includes(state)&&!play){
   play={side,down,need:yards,los:Number(c.gmlx_scrim),direction:Number(c.gmldrivedir)||1,passed:false,caught:false,finished:false,start:now};
  }
  if(!play||play.finished)return;
  if(pendingCatch&&now-pendingCatch.at<850&&!S.cur&&!speaking){if(speak(pendingCatch.line,S,now,null,false,true))pendingCatch=null;}
  if(pendingCatch&&now-pendingCatch.at>=850)pendingCatch=null;
  if(S.passed&&!play.passed){play.passed=true;if(!nativeDriven)speak(passer?passer+' releases the pass.':intensity(c)>=.85?'Looking downfield! The pass is away!':'The pass is away.',S,now,null,false,true);}
  if(S.caught&&!play.caught){play.caught=true;if(!nativeDriven){interrupt();const receiver=carrierSnapshot?.side===side&&carrierSnapshot.kind==='catch'?carrierSnapshot.name:(namedPlayer?.controller===c&&now-namedPlayer.at<350&&namedPlayer.player?.gmloffense?namedPlayer.name:null); const line=receiver?(intensity(c)>=.85?'Caught by '+receiver+'!':'Completion to '+receiver+'.'):(intensity(c)>=.85?'Caught! Here we go!':'Makes the catch.');if(!speak(line,S,now,null,false,true))pendingCatch={line,at:now};}}
  if([4,6,7,8,9,11,13].includes(state)){pendingCatch=null;if(state===9&&!nativeDriven){interrupt();speak(intensity(c)>=.85?'INTERCEPTED! A huge turnover!':'That pass is intercepted.',S,now,null,false,true);}finish(play,state,b,c);return;}
  if(!nativeDriven&&state===5&&play.caught&&now-play.start>1200){
   const gain=Math.floor((Number(b.x)-play.los)*play.direction/20);
   if(gain>=20&&gain<=100)speak('A big completion, already '+gain+' yards beyond the line of scrimmage!',S,now);
  }
 }
 function finish(p,state,b,c){
  p.finished=true;
  const t=totals[p.side];t.snaps++;
  if(p.passed){t.passAttempts++;if(state===9)t.interceptions++;else if(p.caught)t.completions++;}
  const gain=(Number(b.gmlxdead??b.x)-p.los)*p.direction/20;
  const valid=Number.isFinite(gain)&&Math.abs(gain)<=100;
  const success=![7,9,11,13].includes(state);
  if(success&&valid&&gain>=20)t.explosives++;
  if(p.down===3){t.thirdAttempts++;if(success&&(state===6||(valid&&gain>=p.need-.1)))t.thirdMade++;}
 }
 root.RBUStatCommentary={registerRecording,recordingFor,observe,interrupt,nativeEvent,nativeCall,playerName,scoringPlay(c,side){return c===eventController&&scoringSnapshot?.side===side&&root.performance.now()-scoringSnapshot.at<6000?{...scoringSnapshot}:null;},capturePlayer(controller,player,name){if(typeof name==='string'&&name.trim()&&player?.gmloffense)namedPlayer={controller,player,name:name.trim().slice(0,80),at:root.performance.now()};},pregame(line,profile,studioKey){interrupt(true);return speak(profile==='espn'&&studioScripts[studioKey]?studioScripts[studioKey]:line,root.rbuCommentary||{},root.performance.now(),profile,true,false,true,2);},setEnabled(v){enabled=!!v;},crewProfiles,activeNetwork,selectVoice,naturalVoice,mixNames,intensity,snapshot(){return totals?totals.map(x=>({...x})):null;}};
 // Warm up the browser voice inventory and unlock speech on user interaction.
 root.speechSynthesis?.getVoices();
 function unlockSpeech(){try{const synth=root.speechSynthesis;if(!synth)return;synth.getVoices();if(synth.paused)synth.resume();}catch(_){}}
 root.document?.addEventListener('pointerup',unlockSpeech,{passive:true});
 root.document?.addEventListener('touchend',unlockSpeech,{passive:true});
 root.document?.addEventListener('click',unlockSpeech,{passive:true});
 root.document?.addEventListener('visibilitychange',()=>{if(!root.document.hidden)unlockSpeech();});
 root.addEventListener?.('pagehide',interrupt);
})(window);


