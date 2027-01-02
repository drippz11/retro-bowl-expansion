/* Additional analyst: observed live plays only, native audio has priority.
 * Browser speech synthesis is optional; the original recorded announcer remains.
 */
(function(root){
 'use strict';
 const crewProfiles={"cw":[1.14,1.00],"abc":[1.20,1.10],"espn":[1.22,1.12],"fox":[1.18,1.05],"cbs":[1.08,.92],"nbc":[1.01,.83],"tnt":[1.15,.96],"usa":[1.11,1.06],"flosports":[1.16,1.15],"swactv":[1.12,1.19],"cfp":[1.14,.99],"nflespn":[1.19,.91],"nflfox":[1.17,1.02],"nflnbc":[1.04,.87],"nfltnf":[1.10,.97],"nflnetflix":[1.13,1.14],"classic-1990s":[.98,.89],"classic-2000s":[1.03,.84],"classic-2010s":[1.07,.96],"sec-style":[1.21,1.13],"big-ten-style":[1.09,1.04],"acc-style":[1.11,.93]};
 // One distinct booth identity for every selectable network. Preferred names
 // steer assignment; rate and pitch in crewProfiles keep each network's tone
 // even when a device has only a few installed male voices.
 const boothPreference={cbs:['david','daniel','mark','alex','guy'],espn:['ryan','christopher','andrew','brian','jason'],abc:['eric','roger','brian','steffan'],fox:['guy','davis','tony','mark'],cw:['brian','james','jacob','tom'],cfp:['daniel','alex','andrew','noah'],nbc:['george','oliver','tom','kenneth'],nflnbc:['george','tom','kenneth','oliver'],nflespn:['aaron','ryan','david','kevin'],nflfox:['tony','guy','eric','mark'],nfltnf:['jason','lee','christopher','davis'],nflnetflix:['aaron','george','oliver','tom'],tnt:['davis','james','eddy','kevin'],usa:['davis','michael','james','lee'],flosports:['eric','brian','ryan','jesse'],swactv:['roger','steffan','guy','daniel'],'sec-style':['steffan','roger','ryan','eli'],'big-ten-style':['tom','mark','lee','keith'],'acc-style':['andrew','brian','daniel','wes'],'classic-1990s':['gordon','reed','mark','daniel'],'classic-2000s':['brian','daniel','mark','tom'],'classic-2010s':['james','tony','davis','david']};
 // Female voice names used by common operating systems and browsers. The
 // commentator is always male; a female or unknown voice is never selected.
 const femaleVoice=/\b(female|woman|girl|samantha|zira|aria|jenny|jessa|michelle|monica|paulina|karen|moira|tessa|victoria|susan|allison|ava|nicky|joanna|salli|kimberly|ivy|kendra|zosia|libby|sonia|natasha|clara|linda|heather|catherine|mia|luciana|kanya|tina|emma|amy|rachel|emily|sara|sarah|anna|kate|kathy|princess|agnes|alice|amelie|daniela|flo|grandma|martha|sandy|shelley|nora|zoe|milena|katya|yelda|seda|fiona|tara|serena|veena|aditi|kalpana|mette|marie|lotte|idun|kari|liv|malin|annemarie|stine|hanna|satu|kyoko|o-ren|nanami|ting-ting|mei-jia|shu|mila|katja|yuna|siobhan|galina|lana|melina|elsa|hildegard|ingrid|helena|maya|carmit|dalia|danit|ramona|zuzana|iveta|laura|alva|ellen|angelique|audrey|aurelie)\b/i;
 const maleVoice=/\b(male|man|alex|fred|daniel|aaron|gordon|lee|oliver|tom|ralph|reed|rocko|eddy|albert|bruce|david|mark|guy|ryan|christopher|eric|roger|brian|andrew|steffan|davis|jason|tony|jacob|george|james|thomas|michael|john|paul|peter|richard|robert|william|charlie|chris|matt|mike|joe|bob|bill|steve|kevin|josh|nathan|adam|ben|sam|arthur|alan|archie|enzo|finn|liam|noah|ethan|lucas|mason|logan|owen|caleb|luke|henry|jack|leo|max|oscar|kenneth|keith|wes|jesse|noam|rishi|diego|jorge|juan|carlos|mateo|andres|santiago|felipe|alexander|maxim|yuri|dmitri|pavel)(?:\b|\d)|\b(microsoft|google|apple).*(\bmale\b|\bdaniel\b|\balex\b|\bguy\b|\bdavis\b|\bandrew\b|\bbrian\b|\beric\b|\bryan\b|\bchristopher\b|\bmark\b|\bgeorge\b|\bfred\b|\btom\b|\bjames\b|\bjason\b|\btom\b|\bgordon\b|\blee\b)/i;
 // Known synthetic, novelty and legacy desktop voices sound like robots. They are
 // rejected the same way female voices are, so the native announcer stays in charge.
 const roboticVoice=/\b(espeak|festival|pico|flite|sam|albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|junior|organ|superstar|trinoids|whisper|wobble|zarvox|compact|desktop|speech synthesis|fred|ralph)\b/i;
 const legacyMicrosoft=/microsoft\s+(david|mark|zira|george|hazel|susan|ravi|heera)(?!.*(online|natural|neural))/i;
 function isRoboticVoice(v){const n=String(v?.name||'');return roboticVoice.test(n)||legacyMicrosoft.test(n);}
 function isMaleVoice(v){const n=String(v?.name||'');return !!n&&!femaleVoice.test(n)&&maleVoice.test(n)&&!isRoboticVoice(v);}
 function naturalScore(v){return /natural|neural|speechify|online|premium|enhanced|wavenet|google/i.test(v?.name||'')?3:(!v?.localService?2:0);}
 function activeNetwork(){
  const explicit=root.RBUClassicBroadcast?.getStyle?.();
  if(explicit&&explicit!=='native'&&crewProfiles[explicit])return explicit;
  const game=root.RBCScorebug?.inspect?.()?.game,detected=root.RBUBroadcastPresentation?.profileFor(game)||String(game?.scorebug||'').toLowerCase();
  return crewProfiles[detected]?detected:'espn';
 }
 // Optional studio narration should not fall back to the low-quality
 // operating-system speech voice. Named play-by-play retains that fallback.
 const naturalVoice=v=>/natural|neural|speechify|online|premium|enhanced|wavenet|google|microsoft.*(?:aria|guy|jenny|davis)/i.test(v?.name||'')||v?.localService===false;
 function voicePool(available,studio){
  const english=available.filter(v=>/^en(?:-|$)/i.test(v.lang||''));
  const male=english.filter(isMaleVoice);
  // Only male non-robotic voices are acceptable. Studio narration also needs a
  // natural voice; robots and women are skipped instead of used as a fallback.
  const suitable=male.filter(naturalVoice);
  return suitable.slice().sort((a,b)=>naturalScore(b)-naturalScore(a)||String(a.name).localeCompare(String(b.name)));
 }
 // Assign a distinct lead commentator and a distinct color analyst to every
 // network until the installed male voice inventory runs out. Shared voices
 // still get unique rate/pitch and phrasing.
 function assignBooth(pool){
  const leads=new Map(),analysts=new Map(),used=new Set(),usedA=new Set(),ids=Object.keys(crewProfiles);
  for(const id of ids){
   const pref=boothPreference[id]||[];
   const preferred=pool.filter(v=>pref.some(n=>new RegExp('\\b'+n+'\\b','i').test(v.name)));
   const choices=[...preferred.filter(v=>naturalScore(v)>0),...pool.filter(v=>naturalScore(v)>0),...preferred,...pool];
   const voice=choices.find(v=>!used.has(v))||choices[ids.indexOf(id)%choices.length];
   leads.set(id,voice);used.add(voice);
   const otherPref=preferred.filter(v=>v!==voice&&!usedA.has(v));
   const analyst=otherPref[0]||pool.find(v=>v!==voice&&!usedA.has(v))||pool.find(v=>v!==voice)||voice;
   analysts.set(id,analyst);usedA.add(analyst);
  }
  return {leads,analysts};
 }
 function selectVoice(profile,available,live=true,studio=false){
  const pool=voicePool(available,studio);
  if(!pool.length)return null;
  const lead=assignBooth(pool).leads.get(profile)||pool[0];
  if(live||pool.length<2)return lead;
  return pool[(pool.indexOf(lead)+1)%pool.length];
 }
 // The color analyst is a second distinct male voice for the same network. When
 // only one voice is installed the analyst shares it with a lower, slower delivery.
 function selectAnalyst(profile,available,live=true,studio=false){
  const pool=voicePool(available,studio);
  if(!pool.length)return null;
  const booth=assignBooth(pool);
  return booth.analysts.get(profile)||booth.leads.get(profile)||pool[0];
 }
 let speakingMode='',speakingProfile='',speakingRole='',pendingFollowUp=null;
 const nameUses=new Map(),surnames=new Map();
 function surname(full){const parts=String(full).trim().split(/\s+/);if(parts.length>1&&/^(jr\.?|sr\.?|ii|iii|iv|v)$/i.test(parts.at(-1)))parts.pop();return parts.length>1?parts.at(-1):String(full);}
 // Speak names naturally without changing the on-screen or event-feed text:
 // "Jr." becomes "Junior", "A.J." becomes "A J", "St. Brown" becomes
 // "Saint Brown" and football abbreviations are spelled out for the voice.
 const spokenAbbr={LSU:'L S U',USC:'U S C',UCLA:'U C L A',UCF:'U C F',BYU:'B Y U',TCU:'T C U',SMU:'S M U',UTEP:'U T E P',UTSA:'U T S A',UNLV:'U N L V',NCAA:'N C A A',FCS:'F C S',FBS:'F B S',CFP:'C F P',NFL:'N F L',HBCU:'H B C U',MVP:'M V P',UFL:'U F L',CFL:'C F L'};
 const stateSt=/\b(Ohio|Penn|Utah|Boise|Fresno|San Diego|Oklahoma|Kansas|Michigan|Iowa|Arizona|Washington|Oregon|Colorado|Ball|Jacksonville|Appalachian|Texas|Florida|Georgia|Mississippi|Tennessee|Troy|Middle Tennessee|New Mexico|North Carolina|South Carolina|South Dakota|North Dakota|Montana|Portland|Sacramento|Kennesaw|Weber|Idaho|Illinois|Indiana|Murray|Austin Peay|Sam Houston|McNeese|Northwestern|Youngstown|Delaware|Norfolk|Morgan) St\./g;
 function speechText(line){
  let out=String(line||'');
  for(const [name,letters] of Object.entries(spokenAbbr))out=out.replace(new RegExp('\\b'+name+'\\b','g'),letters);
  return out
   .replace(stateSt,(_,name)=>name+' State')
   .replace(/\bSt\.\s+(?=[A-Z])/g,'Saint ')
   .replace(/\bMt\.\s+(?=[A-Z])/g,'Mount ')
   .replace(/\bFt\.\s+(?=[A-Z])/g,'Fort ')
   .replace(/\bvs\.(?=\s|$)/gi,'versus')
   .replace(/\bJr\.?(?=\s|$|[,;:!?])/g,'Junior')
   .replace(/\bSr\.?(?=\s|$|[,;:!?])/g,'Senior')
   .replace(/\bIII\b/g,'Three')
   .replace(/\bII\b/g,'Two')
   .replace(/\bIV\b/g,'Four')
   .replace(/\b([A-Z])\.(?=[A-Z]\.)/g,'$1 ')
   .replace(/\b([A-Z])\.(?=\s|$|[,;:!?])/g,'$1');
 }
 function mixNames(line,candidates,commit=true){
  let out=line;
  for(const full of new Set(candidates.filter(n=>typeof n==='string'&&n.trim()&&n.includes(' ')).sort((a,b)=>b.length-a.length))){
   if(!out.includes(full))continue;
   const n=nameUses.get(full)||0;if(commit)nameUses.set(full,n+1);
   if(n%3===1||n%3===2)out=out.split(full).join(surnames.get(full)||surname(full));
  }
  return out;
 }
 let namedPlayer=null, pendingCatch=null, nativeDriven=false, passer='', lastCarrier='', eventController=null, eventState=-1, speechPriority=0, scoringSnapshot=null, carrierSnapshot=null, passInFlight=false, passIntercepted=false, kickSnapshot=null;
 let current=null, totals=null, play=null, lastAt=0,lastText='',speaking=null,enabled=true,lastDown='',quarter=0;
 const catchRotation={deep:0,short:0};
 const callRotation={};
 function rotateCall(key,lines){const i=callRotation[key]||0;callRotation[key]=i+1;return lines[i%lines.length];}
 const fresh=()=>({snaps:0,passAttempts:0,completions:0,interceptions:0,explosives:0,thirdAttempts:0,thirdMade:0});
 function reset(c){nameUses.clear();surnames.clear();nativeDriven=false;pendingCatch=null;namedPlayer=null;current=c;totals=[fresh(),fresh()];play=null;lastAt=0;lastText='';lastDown='';quarter=0;}
 let replyEpoch=0;
 function interrupt(force=false){replyEpoch++;if(!force&&speakingMode==='pregame'&&root.RBUPregame?.active?.())return;if(speaking){try{if(speaking.audio){speaking.audio.pause();}else root.speechSynthesis.cancel();}catch(_){}speaking=null;}speechPriority=0;speakingMode='';speakingProfile='';speakingRole='';pendingFollowUp=null;}
 function team(c,side){
  try{const n=root.ds_map_find_value(c.gmlteam[side],'name');if(typeof n==='string'&&n.trim())return n.trim().slice(0,70);}catch(_){}
  return side===0?'The visiting team':'The home team';
 }
 function intensity(c){const score=c?.gmlteam_score||[0,0],margin=Math.abs(Number(score[0])-Number(score[1])),q=Number(c?.gmlquarter),down=Number(c?.gmldown);return margin>=28?.2:q>=4&&margin<=8?1:down===4&&margin<=14?.85:.5;}
 const recordings=new Map();
 // No bundled synthesized analyst clips are registered: the previous female
 // AI studio recordings are retired. A network's booth is a natural male
 // browser voice with that network's pitch and rate, or the native recorded
 // announcer when no suitable male voice is installed.

 function registerRecording(profile,line,path){
  if(!Object.hasOwn(crewProfiles,profile)||typeof line!=='string'||!line.trim()||typeof path!=='string'||!/^assets\/broadcast\/[a-z0-9_/-]+\.(wav|ogg|mp3)$/i.test(path))return false;
  recordings.set(profile+'\n'+line,path);return true;
 }
 function recordingFor(profile,line){return recordings.get(profile+'\n'+line)||null;}
 // Each network has its own color analyst. Short, conversational reactions follow
 // the play-by-play call in a second male voice; no scripted essay is read out.
 const analystBank={
  espn:{score:["That is a statement drive.","{p} makes it look easy."],big:["What a grab by {p}.","That flips the field for {t}."],turnover:["That changes the whole game.","The defense bailed them out."],sack:["The rush got home fast.","He had no time at all."],kick:["{p} puts it right through.","Good strike by {p}."]},
  abc:{score:["Six points, and {t} needed that.","That was championship football."],big:["{p} comes down with a huge one.","That is a big-time throw and catch."],turnover:["What a takeaway for this defense.","That swings the momentum in a hurry."],sack:["The pocket just collapsed.","The rush wins that down."],kick:["{p} drills it.","Right down the middle for {p}."]},
  'sec-style':{score:["That is SEC football right there.","{t} answers with a statement."],big:["{p} just took the top off the defense.","What a play in space by {p}."],turnover:["That is a huge turnover in this conference.","The defense sets the tone right there."],sack:["The pass rush is winning up front.","They got home in a hurry."],kick:["{p} is true on the kick.","Three points for {t}."]},
  'big-ten-style':{score:["That is Big Ten football. Power and execution.","{t} finishes the drive."],big:["{p} breaks free for a big one.","That is a physical catch by {p}."],turnover:["The defense comes up with a crucial takeaway.","That turnover changes the field."],sack:["The front four got pressure there.","He had nowhere to go."],kick:["{p} is good from there.","That kick has the leg."]},
  'acc-style':{score:["That is a clean drive by {t}.","{p} finds the end zone."],big:["{p} makes a play downfield.","That is speed you cannot teach."],turnover:["The defense flies to the football.","A big turnover for the ACC defense."],sack:["The rush wins quickly off the edge.","The pocket is gone."],kick:["{p} connects.","Three points on the board."]},
  cbs:{score:["That was well executed by {t}.","Textbook football right there."],big:["{p} does a great job tracking that ball.","That is a veteran play by {p}."],turnover:["That is a turnover the defense earned.","A pivotal takeaway right there."],sack:["The defense wins on first contact.","The rush was textbook."],kick:["{p} is automatic from that range.","Clean strike by {p}."]},
  fox:{score:["Boom! That is explosive offense!","{t} strikes fast!"],big:["What a play by {p}!","He is gone! Big gain for {t}!"],turnover:["Turnover! The defense comes up big!","That is a game-changing takeaway!"],sack:["Sacked! The rush gets home!","The pocket collapses!"],kick:["{p} nails it!","Right through the uprights!"]},
  nflfox:{score:["That is how you draw it up!","{t} punches it in!"],big:["What a throw and catch!","{p} explodes for a big play!"],turnover:["Huge takeaway for the defense!","That flips the game!"],sack:["The pass rush gets home!","He is brought down!"],kick:["{p} is good!","That one is right down the middle!"]},
  nbc:{score:["And {t} takes advantage of the field position.","A well-crafted drive by {t}."],big:["{p} finds a window downfield.","That is a poised throw and a strong catch."],turnover:["The defense reads it perfectly.","A timely turnover by this defense."],sack:["The rush gets there on third down.","The pocket gives way."],kick:["{p} knocks it through.","Three points for {t}."]},
  nflnbc:{score:["Sunday night football, and {t} delivers.","{p} finds the end zone under the lights."],big:["{p} comes up with a prime-time play.","That is a big throw under pressure."],turnover:["The defense takes it away.","A massive turnover on Sunday night."],sack:["The rush gets home in prime time.","He goes down."],kick:["{p} is good under the lights.","Right through for {t}."]},
  tnt:{score:["{t} brings the boom!","That is a highlight-reel drive!"],big:["{p} with the highlight!","What an electric play!"],turnover:["Turnover! The defense takes over!","That is a momentum swing!"],sack:["Sack! The defense brings the pressure!","He had no chance!"],kick:["{p} with the boot!","Three points!"]},
  cw:{score:["Nice drive by {t}.","{p} gets in for six."],big:["{p} makes the biggest play of the night.","That is a great catch in traffic."],turnover:["The defense comes away with it.","A turnover at the right time."],sack:["The pass rush gets a stop.","He is taken down behind the line."],kick:["{p} is good.","That kick is true."]},
  nfltnf:{score:["Thursday night, and {t} answers.","{p} finds paydirt."],big:["{p} turns a short throw into a big play.","That is a prime-time explosive gain."],turnover:["The defense takes it away on Thursday night.","A huge turnover late."],sack:["The rush gets home on third down.","The quarterback has nowhere to go."],kick:["{p} splits the uprights.","Three points on Thursday night."]},
  nflnetflix:{score:["A holiday gift for {t}.","{p} delivers six points."],big:["{p} unwraps a big play.","That is a festive finish for {t}."],turnover:["The defense leaves a present under the tree.","A big holiday takeaway."],sack:["The rush gets home.","He goes down in the backfield."],kick:["{p} is good.","Three points for {t}."]},
  nflespn:{score:["Monday night football and {t} lights it up.","{p} scores under the lights."],big:["{p} makes a Monday night play.","That is a big throw under the lights."],turnover:["The defense takes over on Monday night.","That is a huge takeaway."],sack:["The rush gets home on Monday night.","He is brought down."],kick:["{p} is true under the lights.","Three points for {t}."]},
  nflnfl:{score:["That is a clean finish by {t}.","{p} punches it in."],big:["{p} comes up big.","That is a key completion."],turnover:["The defense comes up with the ball.","A huge turnover."],sack:["The rush gets home.","He goes down."],kick:["{p} is good.","Three points."]},
  usa:{score:["{t} finishes the drive.","{p} finds the end zone."],big:["{p} breaks free for a big gain.","That is a nice connection."],turnover:["The defense comes up with a takeaway.","That changes the game."],sack:["The rush gets home.","The pocket collapses."],kick:["{p} is good.","Three points."]},
  flosports:{score:["{t} takes the lead with that drive.","{p} gets six points."],big:["{p} makes a big play downfield.","That is a strong catch by {p}."],turnover:["The defense takes it away.","A crucial turnover."],sack:["The rush gets there.","He is sacked."],kick:["{p} connects.","Three points."]},
  swactv:{score:["That is a strong drive by {t}.","{p} scores for {t}."],big:["{p} comes up with a big play.","That is a great catch by {p}."],turnover:["The defense comes up with a huge takeaway.","That swings the game."],sack:["The rush gets home.","He is brought down."],kick:["{p} is good.","Three points for {t}."]},
  cfp:{score:["That is a playoff-caliber drive.","{t} answers on the big stage."],big:["{p} makes a play on the biggest stage.","That is a playoff moment."],turnover:["The defense comes up with a playoff takeaway.","That changes the game."],sack:["The rush gets home in a big spot.","He goes down."],kick:["{p} is good in the postseason.","Three points on the big stage."]},
  cbsx:{score:["That is a clean drive.","Six points for {t}."],big:["{p} makes a nice play.","That is a big gain."],turnover:["The defense takes it away.","A key turnover."],sack:["The rush gets home.","He goes down."],kick:["{p} is good.","Three points."]},
  'classic-1990s':{score:["Now that is old-school football.","{t} punches it in."],big:["{p} with a big play.","That is a nice connection."],turnover:["The defense comes away with it.","A turnover."],sack:["The rush gets there.","He is sacked."],kick:["{p} is good.","Three points."]},
  'classic-2000s':{score:["That is a solid drive by {t}.","{p} scores."],big:["{p} makes a nice grab.","That is a big gain."],turnover:["The defense takes it away.","A huge turnover."],sack:["The rush gets home.","He is sacked."],kick:["{p} is good.","Three points."]},
  'classic-2010s':{score:["That is a well-run drive.","{p} finds the end zone."],big:["{p} makes a big play.","That is a strong catch."],turnover:["The defense comes up with it.","A big takeaway."],sack:["The rush gets home.","He goes down."],kick:["{p} is good.","Three points."]}
 };
 const fallbackAnalyst={score:["Big six points for {t}.","That drive was sharp."],big:["{p} comes up huge.","That is a difference-maker."],turnover:["Huge takeaway by the defense.","That swings the momentum."],sack:["The pass rush wins that down.","The pocket collapsed quickly."],kick:["{p} splits the uprights.","That kick was true."]};
 function analystLine(profile,category,ctx){
  const bank=analystBank[profile]||fallbackAnalyst,list=(bank&&bank[category])||fallbackAnalyst[category]||[];
  if(!list.length)return '';
  const key='analyst-'+profile+'-'+category,i=callRotation[key]||0;callRotation[key]=i+1;
  return list[i%list.length].replace(/\{t\}/g,ctx?.team||'They').replace(/\{p\}/g,ctx?.player||'He').replace(/\{n\}/g,String(ctx?.yards||''));
 }
 function flushFollow(S){
  const f=pendingFollowUp;pendingFollowUp=null;
  if(!f?.line)return;
  const previous=lastAt,match=current;
  const reply=()=>{
   if(!speaking&&!S.cur&&lastAt===previous&&current===match&&replyEpoch===epoch)
    speak(f.line,S,root.performance.now(),f.profile,false,true,true,1,'analyst');
  };
  const epoch=replyEpoch;
  if(root.setTimeout)root.setTimeout(reply,320);else reply();
 }
 function speak(line,S,now,overrideProfile=null,pregame=false,live=false,priority=false,callPriority=0,role='pbp'){
  if(!line||(!priority&&(line===lastText||S.cur||speaking||(!pregame&&now-lastAt<(live?900:7500))||now-(S.spokeAt||0)<350)))return false;
  const recordingProfile=overrideProfile||activeNetwork();
  const clip=live?recordingFor(recordingProfile,line):null;
  if(clip&&typeof root.Audio==='function'){
   try{
    const audio=new root.Audio(clip);audio.volume=.85;
    const token={audio};speaking=token;speakingMode=pregame?'pregame':'live';speakingProfile=recordingProfile;speakingRole=role;speechPriority=callPriority;lastText=line;lastAt=now;
    const fallback=()=>{if(speaking!==token)return;speaking=null;speechPriority=0;recordings.delete(recordingProfile+'\n'+line);speak(line,S,root.performance.now(),overrideProfile,pregame,live,true,callPriority,role);};
    audio.onended=()=>{if(speaking===token){speaking=null;speechPriority=0;speakingMode=speakingProfile=speakingRole='';if(role!=='analyst')flushFollow(S);}};
    audio.onerror=fallback;Promise.resolve(audio.play()).catch(fallback);return true;
   }catch(_){speaking=null;speechPriority=0;}
  }
  if(!root.speechSynthesis||typeof root.SpeechSynthesisUtterance!=='function')return false;
  try{
   const u=new root.SpeechSynthesisUtterance(speechText(line));u.lang='en-US';u.volume=.85;
   const profile=recordingProfile;
   const style=crewProfiles[profile]||crewProfiles.espn;// Keep the voice near its recorded register. Energy changes pace and level.
   const energy=live?Math.max(0,Math.min(1,intensity(current))):0;
   u.rate=Math.min(1.105, .99+(style[0]-1)*.21+energy*.075-(role==='analyst' ? .045 : 0));
   u.pitch=1+(style[1]-1)*.12;
   u.volume=live ? .78+energy*.17 : .85;
   const voices=root.speechSynthesis.getVoices();
   const v=role==='analyst'?selectAnalyst(profile,voices,live||pregame,!live):selectVoice(profile,voices,live||pregame,!live);
   if(!v)return false;
   if(role==='analyst')u.volume*=.94;
   u.lang=v.lang||'en-US';
   u.voice=v;
   const done=()=>{if(speaking===u){speaking=null;speechPriority=0;speakingMode='';speakingProfile='';speakingRole='';if(role!=='analyst')flushFollow(S);}};
   u.onend=done;u.onerror=()=>{if(speaking===u){speaking=null;speechPriority=0;speakingMode='';speakingProfile='';speakingRole='';}};
   speaking=u;speakingMode=pregame?'pregame':'live';speakingProfile=profile;speakingRole=role;speechPriority=callPriority;lastText=line;lastAt=now;root.speechSynthesis.speak(u);return true;
  }catch(_){speaking=null;speechPriority=0;return false;}
 }
 function playerName(p){
  try{if(!p)return '';const map=p.gmlpmap; if(map==null||map===-4)return '';const first=root.ds_map_find_value(map,'fname'),last=root.ds_map_find_value(map,'lname');const full=[first,last].filter(x=>typeof x==='string'&&x.trim()).join(' ').trim();if(full&&typeof last==='string'&&last.trim())surnames.set(full,last.trim());return full;}catch(_){return '';}
 }
 // Snapshot the names, not mutable engine objects; the engine may recycle a
 // player instance or clear the ball holder at the whistle.
 // Gamebreaker events are independent of speech. Use only explicit native
 // player IDs; never substitute a name or a recycled roster map handle.
 let abilityController=null,abilityMatchId='',abilityMatchSeq=0,abilityPlaySeq=0,abilityEndedSeq=0,abilityKickKey='',passerSnapshot=null,targetSnapshot=null;
 let gamebreakerCalls=[];
 function abilityPlayerId(p){
  const id=root.RBUPlayerAbilities?.nativePlayerId?.(p)??p?.id;
  return (typeof id==='string'&&id.trim())||(typeof id==='number'&&Number.isFinite(id))?String(id):null;
 }
 function observeAbilityPlay(c,b,st){
  const api=root.RBUPlayerAbilities;
  if(!api)return;
  const online=typeof root.RBC27?.online==='function'&&root.RBC27.online();
  const practice=!!(root.RBC27CareerStart?.practice?.()||root.RBEPracticeMode?.active?.());
  const practiceBlocked=practice&&!(api.practiceAllowed?.());
  const late=Number(c?.gmlquarter)>=4&&(Number(c?.gmlquarter)>4||Math.abs(Number(c?.gmlteam_score?.[0]||0)-Number(c?.gmlteam_score?.[1]||0))<=8);
  if(online||practiceBlocked){try{api.endMatch?.();}catch(_){}abilityController=null;abilityMatchId='';abilityPlaySeq=0;abilityEndedSeq=0;abilityKickKey='';return;}
  if(typeof api.startMatchForController==='function'){
   const mid=api.startMatchForController(c);
   if(!mid){return;}
   if(abilityController!==c){abilityController=c;abilityPlaySeq=0;abilityEndedSeq=0;abilityKickKey='';}
   abilityMatchId=mid;
  }else{
   if(abilityController!==c){abilityController=c;abilityMatchId='native-'+(++abilityMatchSeq);abilityPlaySeq=0;abilityEndedSeq=0;api.beginMatch(abilityMatchId);}
  }
  if(kickSnapshot&&kickSnapshot.playerId&&(st===14||st===15)){
   const kk=abilityMatchId+':'+abilityPlaySeq+':kick';
   if(kk!==abilityKickKey){
    abilityKickKey=kk;const made=st===14;
    api.equipAssignedGamebreaker?.(kickSnapshot.playerId);
    api.recordGamebreakerEvent({matchId:abilityMatchId,playId:String(abilityPlaySeq)+':kick',playerId:kickSnapshot.playerId,kind:made?(late?'clutch-field-goal':'field-goal'):'missed-field-goal',yards:kickSnapshot.yards});
    api.recordConfidence?.(kickSnapshot.playerId,made?2:-4);
    api.noteWorkload?.(kickSnapshot.playerId,'kick',1);
    if(made)api.recordMomentum?.(Number(kickSnapshot.side)===1?1:0,1);
   }
  }
  const terminal=st===4||st===6||st===7||st===8||st===9||st===10||st===11||st===12||st===21;
  const prevWasTerminal=eventState===4||eventState===6||eventState===7||eventState===8||eventState===9||eventState===10||eventState===11||eventState===12||eventState===21;
  if((st===0&&eventState!==0)||(prevWasTerminal&&!terminal&&st!==0&&st!==eventState)){abilityPlaySeq++;abilityEndedSeq=0;}
  if(!abilityPlaySeq)return;
  // Normal plays end in BALL_DOWN (4), BALL_INCOMPLETE (7), BALL_OUTOFBOUNDS
  // (8), BALL_INTERCEPTED (9/21), BALL_TURNOVER (10), BALL_SACKED (11),
  // BALL_SAFETY (12) or BALL_TOUCHDOWN (6); every one closes the live events.
  if(!terminal||abilityEndedSeq===abilityPlaySeq)return;
  const snapPlay=String(abilityPlaySeq);
  const intercept=st===9||st===21||passIntercepted;
  if(intercept&&passerSnapshot&&passerSnapshot.playerId){
   api.equipAssignedGamebreaker?.(passerSnapshot.playerId);
   api.recordGamebreakerEvent({matchId:abilityMatchId,playId:snapPlay+':int',playerId:passerSnapshot.playerId,kind:'interception'});
   api.recordConfidence?.(passerSnapshot.playerId,-5);
   if(passerSnapshot.side!=null)api.recordMomentum?.(Number(passerSnapshot.side)===1?0:1,4);
  }
  const carrier=carrierSnapshot;
  const hasCarrier=!!carrier&&carrier.playerId!=null&&carrier.down>=1&&carrier.down<=4;
  const isCatch=hasCarrier&&carrier.kind==='catch'&&!intercept;
  let yards=null;
  if(hasCarrier){
   const raw=Math.round((Number(b?.gmlxdead??b?.x)-carrier.los)*carrier.direction/20);
   if(Number.isFinite(raw)&&raw>=-100&&raw<=100)yards=raw;
  }
  if(isCatch&&yards!=null){
   api.equipAssignedGamebreaker?.(carrier.playerId);
   api.recordGamebreakerEvent({matchId:abilityMatchId,playId:snapPlay,playerId:carrier.playerId,kind:'reception',yards});
   api.noteWorkload?.(carrier.playerId,'reception',1);
   api.recordConfidence?.(carrier.playerId,2);
   if(yards>=10)api.recordMomentum?.(Number(carrier.side)===1?1:0,1);
   if(yards>=20)api.recordConfidence?.(carrier.playerId,2);
   if(st===6)api.recordMomentum?.(Number(carrier.side)===1?1:0,3);
   if(passerSnapshot&&passerSnapshot.playerId&&passerSnapshot.side===carrier.side&&passerSnapshot.playerId!==carrier.playerId){
    api.equipAssignedGamebreaker?.(passerSnapshot.playerId);
    api.recordGamebreakerEvent({matchId:abilityMatchId,playId:snapPlay+':qb',playerId:passerSnapshot.playerId,kind:'completion',yards});
    api.recordConfidence?.(passerSnapshot.playerId,2);
    if(late)api.recordGamebreakerEvent({matchId:abilityMatchId,playId:snapPlay+':clutch',playerId:passerSnapshot.playerId,kind:'clutch-completion',yards});
   }
   if(yards>=25)api.recordCoverageBigPlay?.(carrier.playerId,yards);
  }else if(hasCarrier&&yards!=null&&!intercept){
   api.equipAssignedGamebreaker?.(carrier.playerId);
   api.recordGamebreakerEvent({matchId:abilityMatchId,playId:snapPlay,playerId:carrier.playerId,kind:yards<0?'tackle-for-loss':'rush',yards});
   api.noteWorkload?.(carrier.playerId,'rush',1);
   api.recordConfidence?.(carrier.playerId,yards<0?-3:1);
   if(yards>=10)api.recordMomentum?.(Number(carrier.side)===1?1:0,1);
   if(yards>=30)api.recordMomentum?.(Number(carrier.side)===1?1:0,2);
   if(st===6)api.recordMomentum?.(Number(carrier.side)===1?1:0,3);
   if(st===11&&(carrier.playerId||passerSnapshot?.playerId)){
    const qid=passerSnapshot?.playerId||carrier.playerId;
    api.equipAssignedGamebreaker?.(qid);
    api.recordGamebreakerEvent({matchId:abilityMatchId,playId:snapPlay+':sack',playerId:qid,kind:'sack'});
    api.noteWorkload?.(qid,'sack',1);
    api.recordConfidence?.(qid,-3);
    if(carrier.side!=null)api.recordMomentum?.(Number(carrier.side)===1?0:1,2);
   }
  }else if(st===11){
   let qid=passerSnapshot?.playerId||null;
   if(!qid&&b?.gmlholder&&b.gmlholder!==-4){try{const hs=root.GetWithArray?.(b.gmlholder)||[];qid=abilityPlayerId(hs[0]);}catch(_){}}
   if(qid){api.equipAssignedGamebreaker?.(qid);api.recordGamebreakerEvent({matchId:abilityMatchId,playId:snapPlay+':sack',playerId:qid,kind:'sack'});api.noteWorkload?.(qid,'sack',1);api.recordConfidence?.(qid,-3);}
   if(passerSnapshot?.side!=null)api.recordMomentum?.(Number(passerSnapshot.side)===1?0:1,2);
  }
  if(!isCatch&&targetSnapshot&&targetSnapshot.playerId&&(st===7||st===8||st===9||st===10||st===21||intercept)){
   api.equipAssignedGamebreaker?.(targetSnapshot.playerId);
   api.recordGamebreakerEvent({matchId:abilityMatchId,playId:snapPlay+':target',playerId:targetSnapshot.playerId,kind:'failed-target'});
   api.recordConfidence?.(targetSnapshot.playerId,-3);
  }
  abilityEndedSeq=abilityPlaySeq;
 }
 function nativeEvent(c,b,st,prev,holder,S){
  const terminalNow=st===4||st===6||st===7||st===8||st===9||st===10||st===11||st===12||st===21;
  const prevTerminal=eventState===4||eventState===6||eventState===7||eventState===8||eventState===9||eventState===10||eventState===11||eventState===12||eventState===21;
  if(eventController!==c){eventController=c;eventState=-1;passer='';lastCarrier='';nativeDriven=false;scoringSnapshot=null;carrierSnapshot=null;passInFlight=false;passIntercepted=false;kickSnapshot=null;passerSnapshot=null;targetSnapshot=null;}
  if((st===0&&eventState!==0)||(prevTerminal&&!terminalNow&&st!==0&&st!==eventState)){passer='';lastCarrier='';nativeDriven=false;pendingCatch=null;carrierSnapshot=null;passInFlight=false;passIntercepted=false;kickSnapshot=null;passerSnapshot=null;targetSnapshot=null;}
  if(st===3&&[1,2,5,18,19].includes(eventState)&&!Number(c?.gmlkicking)){
   passInFlight=true;passIntercepted=false;lastCarrier='';carrierSnapshot=null;
   const tgt=root.RBDefense?.passTarget;
   targetSnapshot=tgt?{playerId:abilityPlayerId(tgt),side:Number(c?.gmlpossession),name:playerName(tgt)}:null;
  }
  const n=playerName(holder),side=Number(c?.gmlpossession);
  if(st===5&&passInFlight&&holder&&!holder.gmloffense&&holder.gmlpmap){passIntercepted=true;carrierSnapshot=null;}
  if((st===5||st===18||st===19)&&holder?.gmloffense&&n&&[0,1].includes(side)){
   if(Number(holder.gmlposition)===1&&!passInFlight){passer=n;passerSnapshot={playerId:abilityPlayerId(holder),side};}
   if(passInFlight&&!targetSnapshot&&Number(holder.gmlposition)!==1)targetSnapshot={playerId:abilityPlayerId(holder),side,name:n};
   lastCarrier=n;
   carrierSnapshot={name:n,playerId:abilityPlayerId(holder),side,kind:passInFlight?'catch':'run',los:Number(c.gmlx_scrim),direction:Number(c.gmldrivedir)||1,down:Number(c.gmldown)};
  }
  // The native roster lookup uses position 10 for the active team's kicker.
  // The engine's field-goal calculation starts four yards behind scrimmage;
  // add the ten-yard end zone to describe the distance to the uprights.
  const down=Number(c?.gmldown),kicking=!!Number(c?.gmlkicking);
  if(kicking&&[0,1,2,5].includes(st)&&((down>=1&&down<=4)||down===6)&&[0,1].includes(side)){
   const scrim=Number(c.gmlscrimmage);
   let kicker='',kickerId=null;
   try{
    const roster=c.gmlteam_roster?.[side];
    if(roster!=null&&roster!==-4){
     const p=root.gml_Script_s_get_player_by_position_from_roster?.(c,c,10,1,roster);
     kicker=playerName({gmlpmap:p});
     if(p!=null&&p!==-4)kickerId=abilityPlayerId({gmlpmap:p});
    }
    if(holder?.gmlpmap!=null&&Number(root.ds_map_find_value(holder.gmlpmap,'position'))===10&&n){kicker=n;kickerId=abilityPlayerId(holder);}
   }catch(_){}
   const yards=Number.isFinite(scrim)&&scrim>=-50&&scrim<=50?Math.round(64-scrim):null;
   kickSnapshot={side,name:kicker||kickSnapshot?.name||'',yards,kickerId,playerId:kickerId};
  }
  if(st===14&&eventState!==14&&down>=1&&down<=4&&kickSnapshot?.side===side){
   scoringSnapshot={...kickSnapshot,kind:'field-goal',at:root.performance.now()};
  }
  if(st===9||st===13){carrierSnapshot=null;if(st===9)lastCarrier='';}
  if(st===6&&eventState!==6&&carrierSnapshot&&((carrierSnapshot.down>=1&&carrierSnapshot.down<=4)||carrierSnapshot.down===6)){
   const yards=Math.round((Number(b.gmlxdead??b.x)-carrierSnapshot.los)*carrierSnapshot.direction/20);
   scoringSnapshot={...carrierSnapshot,kind:carrierSnapshot.down===6?'conversion':carrierSnapshot.kind,passer:carrierSnapshot.kind==='catch'?(passer||''):'',yards:Number.isFinite(yards)&&yards>0&&yards<=100?yards:null,at:root.performance.now()};
  }
  if(st===6&&eventState!==6&&down===6&&!kicking&&[0,1].includes(side)&&(!carrierSnapshot||carrierSnapshot.down!==6)){
   scoringSnapshot={side,name:'',kind:'conversion',yards:null,at:root.performance.now()};
  }
  try{observeAbilityPlay(c,b,st);}catch(_){}
  eventState=st;

 }
 function nativeCall(keys,c,b,holder,S,stopAudio,pri=2,audioOn=true){
  if(root.RBUPregame?.active?.()&&speakingMode==='pregame')return true;
  if(!c||!b||root.document?.hidden||root.RBC27?.online?.()||root.RBC27CareerStart?.practice?.() || root.RBEPracticeMode?.active?.() || root.sessionStorage?.getItem?.('rbe_practice_mode') === '1')return false;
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
  let line='',category='',follow=null,eventKind='',eventPlayer='',eventYards=null,eventPasser='',eventReceiver='';
  const ordinary=down>=1&&down<=4&&!Number(c.gmlkicking);
  const snapshot=scoringSnapshot?.side===side&&root.performance.now()-scoringSnapshot.at<6000?scoringSnapshot:null;
  if(state===14&&snapshot?.kind==='field-goal'&&/\b(good|downmid)\b/.test(k)){
   line=(snapshot.name||'The kicker')+' makes '+(snapshot.yards?'a '+snapshot.yards+'-yard field goal':'the field goal')+'!';
   category='kick';follow={player:snapshot.name||'The kicker'};eventKind='field-goal';eventPlayer=snapshot.name||'';eventYards=snapshot.yards;
  }else if(state===15&&kickSnapshot?.side===side&&down>=1&&down<=4&&/\b(nogood|missed|justwide)\b/.test(k)){
   line=(kickSnapshot.name||'The kicker')+' misses '+(kickSnapshot.yards?'the '+kickSnapshot.yards+'-yard attempt':'the field goal')+'. No good.';
   eventKind='field-goal-missed';eventPlayer=kickSnapshot.name||'';eventYards=kickSnapshot.yards;
  }else if(kickSnapshot?.side===side&&down===6&&state===14&&/\b(good|downmid)\b/.test(k)){
   line=(kickSnapshot.name||'The kicker')+' makes the extra point.';category='kick';follow={player:kickSnapshot.name||'The kicker'};eventKind='extra-point';eventPlayer=kickSnapshot.name||'';
  }else if(kickSnapshot?.side===side&&down===6&&state===15&&/\b(nogood|missed|justwide)\b/.test(k)){
   line=(kickSnapshot.name||'The kicker')+' misses the extra point. No good.';eventKind='extra-point-missed';eventPlayer=kickSnapshot.name||'';
  }else if(state===6&&snapshot?.kind==='conversion'&&/\bgood\b/.test(k)){
   line=(snapshot.name?snapshot.name+' gets in! ':'')+'The two-point conversion is good!';eventKind='conversion';eventPlayer=snapshot.name||'';
  }else if(/\blead\b/.test(k)&&!S.cur&&Array.isArray(c.gmlteam_score)&&Number(c.gmlteam_score[side])>Number(c.gmlteam_score[1-side])){
   const close=Number(c.gmlquarter)>=4&&Math.abs(c.gmlteam_score[0]-c.gmlteam_score[1])<=8;
   line=rotateCall(close?'lead-late':'lead',close?[offense+' takes the lead late!', 'A huge moment! '+offense+' moves in front!', 'We have a new leader in the fourth quarter!']:[offense+' moves ahead!', 'And '+offense+' is out in front!', 'The lead now belongs to '+offense+'!', offense+' goes on top!']);
  }
  else if(Number(c.gmlkicking)&&down>=1&&down<=4&&/\b(herekick)\b/.test(k)){
   const kicker=kickSnapshot?.name;
   line=rotateCall('kick-flight',[kicker?kicker+' sends it toward the uprights!':'The kick is on its way!', 'Here comes the field goal attempt!', 'The ball is in the air!', kicker?kicker+' gets the kick away!':'The kick is away!']);
  }
  else if(Number(c.gmlkicking)&&/\b(blocked|block)\b/.test(k)){
   line=rotateCall('blocked-kick',[(kickSnapshot?.name?kickSnapshot.name+' has the kick blocked!':'The kick is blocked!'),'It is blocked! Special teams makes the play!','The kick is blocked at the line!']);category='turnover';eventKind='blocked-kick';eventPlayer=kickSnapshot?.name||'';
  }else if(/\b(penalt|flag|holding|passinterference|offside|falsestart|encroach)\b/.test(k)){
   line=rotateCall('penalty',['A flag is down on the play.','There is a penalty on the play.','The officials throw a flag.']);eventKind='penalty';
  }else if(!ordinary)return false;
  else if(/\b(intercepted|pickedoff|pickeddef)\b/.test(k)){line=rotateCall('interception',['Intercepted'+(defensiveName?' by '+defensiveName:'')+'! '+(energy>.8?'What a huge turnover!':'The defense takes it away.'),defensiveName?defensiveName+' picks it off!':'Picked off! The defense has it!',defensiveName?'A turnover! '+defensiveName+' comes away with the ball!':'A turnover! The pass is picked off!']);category='turnover';follow={player:defensiveName||''};eventKind='interception';eventPlayer=defensiveName||'';eventPasser=qb||'';}
  else if(/\b(td[123]|t_a|t_in|t_six|t_house|t_end|t_scores|t_what)\b/.test(k)){
   const scorer=defensiveName||(['catch','run'].includes(snapshot?.kind)?snapshot.name:'')||runner;
   line=defensiveName?rotateCall('defensive-td',[defensiveName+' takes it in for a defensive touchdown!',defensiveName+' scores for the defense!','Touchdown! '+defensiveName+' takes it all the way!']):rotateCall('offensive-td',[(scorer?scorer+', ':'')+'touchdown, '+offense+'!'+(gain>0&&gain<=100?' From '+gain+' yards out.':''),scorer?scorer+' finds the end zone!':'Touchdown for '+offense+'!',scorer?'Six points! '+scorer+' scores!':offense+' puts six on the board!']);
   category='score';follow={player:scorer||''};eventKind=defensiveName?'pick-six':(['catch','run'].includes(snapshot?.kind)?(snapshot.kind==='catch'?'pass-td':'rush-td'):'td');eventPlayer=scorer||'';eventYards=snapshot?.yards;eventPasser=snapshot?.passer||qb||'';eventReceiver=snapshot?.kind==='catch'?(snapshot.name||''):'';
  }
  else if(/\b(heresthrow|letsfly|fires|quick)\b/.test(k))line=(qb||'The quarterback')+(fast?' fires downfield!':' releases the pass.');
  else if(/\b(backtothrow|deep|qbtrouble)\b/.test(k))line=(qb||'The quarterback')+(/qbtrouble/.test(k)?' is under pressure.':fast?' looking downfield.':' drops back to throw.');
  else if(/\b(caught|gotit|whatagrab|hauls|makes|whatathrow|money|omg)\b/.test(k)&&S.passed&&state===5){
   const receiver=offensiveName||'The receiver';
   const deep=Number.isFinite(gain)&&gain>=20&&gain<=100;
   const lines=deep?[receiver+' hauls it in downfield!', 'Big completion to '+receiver+'!', receiver+' comes down with the deep ball!', 'They connect downfield with '+receiver+'!', receiver+' secures a big gain!', 'The long pass finds '+receiver+'!']:[receiver+' makes the catch.', 'Complete to '+receiver+'.', receiver+' secures the pass.', 'They connect with '+receiver+'.', 'Caught by '+receiver+'!', receiver+' brings it in.'];
   const bucket=deep?'deep':'short';
   const i=catchRotation[bucket]++%lines.length;
   line=lines[i];
   if(deep){category='big';follow={player:receiver,yards:gain};}
   eventKind='pass-complete';eventPlayer=receiver||'';eventPasser=qb||passer||'';eventReceiver=receiver||'';eventYards=Number.isFinite(gain)?gain:null;
  }
  else if(/\b(incomplete|couldnthang|falls|nobodythere|overthrown)\b/.test(k)){line=rotateCall('incomplete',['That one falls incomplete.','The pass is incomplete.','They cannot connect on that throw.','No completion on the play.','That pass goes unfinished.']);eventKind='pass-incomplete';eventPasser=qb||passer||'';}
  else if(/\b(sacked|gotto)\b/.test(k)){line=rotateCall('sack',[(qb||'The quarterback')+' is sacked!', 'The defense brings down '+(qb||'the quarterback')+'!',(qb||'The quarterback')+' goes down behind the line!']);category='sack';follow={player:qb||''};eventKind='sack';eventPlayer=qb||'';eventPasser=qb||passer||'';}
  else if(/\b(fumble|loose)\b/.test(k)){line=rotateCall('fumble',[(runner?runner+' loses the ball!':'The ball is loose!')+' Fumble!', 'Fumble! '+(runner?runner+' cannot hold on!':'The ball is on the ground!'), (runner?runner+' has lost possession!':'Loose football!')]);category='turnover';follow={player:runner||''};eventKind='fumble';eventPlayer=runner||'';}
  else if(/\b(handsoff|upmiddle|givesback|keeping)\b/.test(k))line=rotateCall('rush',offensiveName?[offensiveName+' takes it.', 'The handoff goes to '+offensiveName+'.', offensiveName+' carries the ball.']:['They keep it on the ground.', 'A running play.', 'They go with the ground game.']);
  else if(state===4&&/\b(brought|biggain|dragged|wrapped|stopped|stuffed|nowhere|hit|down)\b/.test(k)&&runner){line=runner+(gain<0?' is stopped behind the line.':gain===0?' is stopped for no gain.':' is brought down'+(gain>0&&gain<=100?' after '+gain+' yards':'')+'.');eventKind='rush';eventPlayer=runner;eventYards=Number.isFinite(gain)?gain:null;}
  else if(state===5&&/\b(gotroom|lane|breaking|lookgo|stillfeet|nobody|alltheway|at20|at10|cutout)\b/.test(k)&&offensiveName)line=offensiveName+(/at20/.test(k)?' reaches the twenty!':/at10/.test(k)?' inside the ten!':' finds room!');
  if(!line)return !!(speaking&&speechPriority>=2&&speechPriority>=pri);
  if(/\bsacked\b/.test(k)||/\b(gotto)\b/.test(k))root.RBUStadiumAtmosphere?.reaction?.('sack',root.RBUStadiumAtmosphere.atmosphere?.(c));
  if(/\b(intercepted|pickedoff|pickeddef)\b/.test(k))root.RBUStadiumAtmosphere?.reaction?.('interception',root.RBUStadiumAtmosphere.atmosphere?.(c));
  // A second action call can arrive in the same frame as a catch. Don't cut
  // the player's name off for incidental running commentary.
  if(speaking&&speechPriority===pri&&pri<3&&root.performance.now()-lastAt<350&&!(offensiveName&&line.includes(offensiveName)&&!lastText.includes(offensiveName)))return true;
  const named=[name,offensiveName,defensiveName,qb,runner,snapshot?.name,kickSnapshot?.name];
  const spokenLine=mixNames(line,named,false);
  if(eventKind){try{root.RBUBroadcastEvents?.recordCall?.({state,side,kind:eventKind,player:eventPlayer,passer:eventPasser||qb||'',receiver:eventReceiver,rusher:(eventKind==='rush'||eventKind==='rush-td')?eventPlayer:'',defender:(eventKind==='interception'||eventKind==='pick-six')?defensiveName:'',kicker:eventPlayer,yards:eventYards,line:spokenLine,keys:k,quarter:Number(c.gmlquarter)||null,score:Array.isArray(c.gmlteam_score)?c.gmlteam_score.slice(0,2):null,profile,snapshot,kickSnapshot,playKind:eventKind==='pass-td'?'catch':eventKind==='rush-td'?'run':''});}catch(_){}}
  if(!audioOn)return false;
  stopAudio();interrupt();const handled=speak(spokenLine,S,root.performance.now(),profile,false,true,true,pri,'pbp');
  if(handled)mixNames(line,named,true);
  if(handled)nativeDriven=true;
  if(handled&&category){
   const reply=analystLine(profile,category,{team:offense,player:follow?.player||'',yards:follow?.yards||''});
   if(reply)pendingFollowUp={line:reply,profile};
  }
  return handled;
 }
 function observe(c,b,S,audioOn){
  if(root.RBUPregame?.active?.())return;
  if(!enabled)return;
  if(!audioOn||!c||!b||root.document?.hidden||root.RBC27?.online?.()||root.RBC27CareerStart?.practice?.() || root.RBEPracticeMode?.active?.() || root.sessionStorage?.getItem?.('rbe_practice_mode') === '1'){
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
 function gamebreakerCall(label,active,event){
  const rule=String(label||'GAMEBREAKER').toUpperCase();
  const line=rule+(active?' ACTIVATES!':' IS SHUT DOWN.');
  const rec={kind:'gamebreaker',label:rule,active:!!active,line,playerId:event?.playerId!=null?String(event.playerId):'',ability:event?.ability||''};
  gamebreakerCalls.push(rec);if(gamebreakerCalls.length>30)gamebreakerCalls.shift();
  try{root.RBUBroadcastEvents?.recordCall?.(rec);}catch(_){}
  try{root.RBUGameplayEvents?.emit?.('commentary',rec);}catch(_){}
  try{if(root.speechSynthesis&&typeof root.SynthesisUtterance==='function'&&typeof root.speechSynthesis.speak==='function'){const u=new root.SynthesisUtterance(line);u.lang='en-US';u.volume=.85;root.speechSynthesis.speak(u);}}catch(_){}
  return rec;
 }
 root.RBUStatCommentary={registerRecording,recordingFor,observe,interrupt,nativeEvent,nativeCall,playerName,speechText,gamebreakerCall,gamebreakerCalls:()=>gamebreakerCalls.slice(),scoringPlay(c,side){return c===eventController&&scoringSnapshot?.side===side&&root.performance.now()-scoringSnapshot.at<6000?{...scoringSnapshot}:null;},capturePlayer(controller,player,name){if(typeof name==='string'&&name.trim()&&player?.gmloffense)namedPlayer={controller,player,name:name.trim().slice(0,80),at:root.performance.now()};},pregame(line,profile,studioKey){const S=root.rbuCommentary||{};if(S.cur)return false;interrupt(true);return speak(line,S,root.performance.now(),profile,true,false,true,2,'studio');},setEnabled(v){enabled=!!v;},crewProfiles,boothPreference,analystBank,activeNetwork,selectVoice,selectAnalyst,isMaleVoice,isRoboticVoice,naturalVoice,analystLine,mixNames,intensity,snapshot(){return totals?totals.map(x=>({...x})):null;}};
 // Warm up the browser voice inventory and unlock speech on user interaction.
 root.speechSynthesis?.getVoices();
 function unlockSpeech(){try{const synth=root.speechSynthesis;if(!synth)return;synth.getVoices();if(synth.paused)synth.resume();}catch(_){}}
 root.document?.addEventListener('pointerup',unlockSpeech,{passive:true});
 root.document?.addEventListener('touchend',unlockSpeech,{passive:true});
 root.document?.addEventListener('click',unlockSpeech,{passive:true});
 root.document?.addEventListener('visibilitychange',()=>{if(!root.document.hidden)unlockSpeech();});
 root.addEventListener?.('pagehide',interrupt);
})(window);


