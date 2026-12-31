import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

test('verified pregame records select returning players and preserve mode and season boundaries',()=>{
 const root={RBC27:{},ds_map_exists:(m,k)=>!!m&&Object.hasOwn(m,k),ds_map_find_value:(m,k)=>m[k],setInterval:()=>1,clearInterval(){},addEventListener(){}};
 runInNewContext(readFileSync(new URL('./pregame.js',import.meta.url),'utf8'),{window:root});
 const a=root.RBUPregame;
 const player=(fname,lname,position,extra={})=>({fname,lname,position,...extra});
 const gunner=player('Gunner','Stockton',1),mendoza=player('Alberto','Mendoza',1),hosley=player('Malachi','Hosley',2),tebow=player('Tim','Tebow',1),walker=player('Herschel','Walker',2);
 const ga=a.selectFeature([gunner],{exhibit:true,school:'Georgia',year:2026});
 assert.equal(ga.season,2025);assert.equal(ga.fields[0][1],2894);assert.match(ga.speech,/24 passing touchdowns/);
 const gt=a.selectFeature([mendoza,hosley],{exhibit:true,school:'Georgia Tech',year:2026});
 assert.equal(gt.n,'Malachi Hosley');assert.equal(gt.fields[1][1],697);assert.match(gt.speech,/7 rushing touchdowns/);
 assert.equal(a.historicFeature([mendoza],'Georgia Tech',2026),null);
 assert.equal(a.historicFeature([gunner],'Florida',2026),null);
 assert.equal(a.historicFeature([gunner],'Georgia',2027),null);
 assert.equal(a.historicFeature([tebow],'Florida',2009).fields[0][1],2746);
 assert.equal(a.historicFeature([tebow],'Florida','all-time').season,2007);
 assert.equal(a.historicFeature([walker,gunner],'Georgia','all-time').n,'Herschel Walker');
 const simulated=player('Generated','Runner',2,{season_rush_yards:301,season_rush_attempts:40,season_rush_touchdowns:4});
 assert.equal(a.selectFeature([gunner,simulated],{school:'Georgia',year:2026,played:true}).n,'Generated Runner');
 assert.equal(a.selectFeature([gunner],{school:'Georgia',year:2026,played:false}).season,2025);
 assert.equal(a.palette('Georgia','#ffffff'),'#ba0c2f');assert.equal(a.palette('Georgia Tech','#eeeeee'),'#a88b49');
});
test('live network switch changes booth selection and full-name calls alternate without guessing names',()=>{
 let profile='cbs',now=10000;const calls=[];
 const voices=['David','Ryan','Eric','Guy','Brian','Daniel','George','Aaron','Tony','Jason','James','Lee','Mark','Andre'].map(name=>({name:'Natural English '+name,lang:'en-US',localService:true}));
 const root={RBUClassicBroadcast:{getStyle:()=>profile},performance:{now:()=>now},ds_map_find_value:(m,k)=>m?.[k],speechSynthesis:{getVoices:()=>voices,speak:u=>calls.push(u),cancel(){}},SpeechSynthesisUtterance:class{constructor(text){this.text=text}},addEventListener(){}};
 runInNewContext(readFileSync(new URL('./stat-commentary.js',import.meta.url),'utf8'),{window:root});
 const a=root.RBUStatCommentary,c={gmlpossession:0,gmldown:1,gmlkicking:0,gmlteam:[{name:'Georgia'},{name:'GT'}],gmlteam_score:[0,0],gmlquarter:1,gmlx_scrim:100,gmldrivedir:1},b={gmlstate:5,x:120},holder={gmlpmap:{fname:'Gunner',lname:'Stockton'},gmloffense:1,gmlposition:1};
 const fire=()=>a.nativeCall(['backtothrow'],c,b,holder,{},()=>a.interrupt(),2);
 a.setEnabled(false);assert.equal(fire(),true);assert.match(calls[0].text,/Gunner Stockton/);
 now+=1000;profile='espn';assert.equal(fire(),true);assert.match(calls[1].text,/^Stockton/);assert.notEqual(calls[0].voice.name,calls[1].voice.name);assert.notEqual(calls[0].rate,calls[1].rate);assert.notEqual(calls[0].pitch,calls[1].pitch);
 now+=1000;profile='fox';assert.equal(fire(),true);assert.notEqual(calls[1].voice.name,calls[2].voice.name);
 assert.equal(a.activeNetwork(),'fox');
 root.RBUPregame={active:()=>true};assert.ok(a.pregame('Gunner Stockton recorded 2894 passing yards in 2025.','fox'));
 const intro=calls.at(-1);a.interrupt();a.observe(c,null,{},false);
 assert.equal(calls.at(-1),intro);assert.match(intro.text,/2894 passing yards/);
});


test('pregame uses recognized male speech instead of unaudited studio recordings',()=>{
 const calls=[],clips=[];
 const root={RBUClassicBroadcast:{getStyle:()=> 'espn'},performance:{now:()=>10000},speechSynthesis:{getVoices:()=>[{name:'Natural English David',lang:'en-US'},{name:'Natural English Ryan',lang:'en-US'}],speak:u=>calls.push(u),cancel(){}},SpeechSynthesisUtterance:class{constructor(text){this.text=text}},Audio:class{constructor(path){clips.push(path)}play(){return Promise.resolve()}pause(){}},addEventListener(){}};
 runInNewContext(readFileSync(new URL('./stat-commentary.js',import.meta.url),'utf8'),{window:root});
 const a=root.RBUStatCommentary;
 assert.equal(a.pregame('verified story','espn','stockton-2025'),true);
 assert.equal(clips.length,0);assert.equal(calls[0].text,'verified story');
 assert.equal(a.pregame('new dynamic story','cbs','stockton-2025'),true);
 assert.equal(calls.at(-1).text,'new dynamic story');
 assert.equal(clips.length,0);
 assert.match(calls[0].voice.name,/David|Ryan/);
 assert.equal(a.pregame('different verified story','espn','stockton-2025'),true);
 assert.equal(calls.at(-1).text,'different verified story');assert.equal(clips.length,0);
 root.rbuCommentary={cur:{pri:2}};assert.equal(a.pregame('must not overlap','espn'),false);
});

test('studio chooses a natural voice and does not pick basic robotic system voices',()=>{
 const root={setInterval:()=>1,addEventListener(){},speechSynthesis:{getVoices:()=>[]}};
 runInNewContext(readFileSync(new URL('./stat-commentary.js',import.meta.url),'utf8'),{window:root});
 const a=root.RBUStatCommentary;
 const basic={name:'English David',lang:'en-US',localService:true},natural={name:'Natural English David',lang:'en-US',localService:false},female={name:'Natural English Maya',lang:'en-US',localService:false},unknown={name:'Google US English',lang:'en-US',localService:false};
 assert.equal(a.selectVoice('espn',[basic],true,true),null);
 assert.equal(a.selectVoice('espn',[basic,natural],false,true),natural);
 assert.equal(a.selectVoice('espn',[basic],true,false),null);
 assert.equal(a.selectVoice('espn',[female,unknown,basic],true,false),null);
 assert.equal(a.selectVoice('espn',[female,unknown],false,true),null);
 assert.equal(a.selectVoice('espn',[female,unknown,natural],true,false),natural);
});

test('every network has its own booth preferences and female or robotic voices are never chosen',()=>{
 const root={setInterval:()=>1,addEventListener(){},speechSynthesis:{getVoices:()=>[]}};
 runInNewContext(readFileSync(new URL('./stat-commentary.js',import.meta.url),'utf8'),{window:root});
 const a=root.RBUStatCommentary;
 const settings=readFileSync(new URL('./broadcast-settings.js',import.meta.url),'utf8');
 const choices=[...settings.matchAll(/\['([a-z0-9-]+)','/g)].map(m=>m[1]).filter(v=>v!=='native');
 for(const id of ['cw','abc','espn','fox','cbs','nbc','tnt','usa','flosports','swactv','cfp','nflespn','nflfox','nflnbc','nfltnf','nflnetflix','classic-1990s','classic-2000s','classic-2010s','sec-style','big-ten-style','acc-style']){
  assert.ok(a.crewProfiles[id],'Missing voice profile for '+id);
  assert.ok(choices.includes(id),'Selectable network has no booth: '+id);
 }
 const female=['Samantha','Microsoft Zira - English (United States)','Google US English','Karen','Moira','Tessa','Microsoft Aria Online (Natural) - English (United States)','Natural English Jenny'].map(name=>({name,lang:'en-US',localService:false}));
   const male={name:'Natural English Guy',lang:'en-US',localService:false};
  for(const profile of Object.keys(a.crewProfiles)){
   assert.equal(a.selectVoice(profile,female,true,false),null,'Female voice used for '+profile);
   assert.equal(a.selectVoice(profile,female,false,false),null,'Female studio voice used for '+profile);
   assert.equal(a.selectVoice(profile,[...female,male],true,false),male);
  }
});

test('robotic and legacy novelty voices are rejected, and every network has a second analyst',()=>{
 const root={setInterval:()=>1,addEventListener(){},speechSynthesis:{getVoices:()=>[]}};
 runInNewContext(readFileSync(new URL('./stat-commentary.js',import.meta.url),'utf8'),{window:root});
 const a=root.RBUStatCommentary;
 const robots=['eSpeak English','Microsoft David - English (United States)','Microsoft Mark Desktop','Albert','Zarvox','Ralph','Fred','Compact English'].map(name=>({name,lang:'en-US',localService:true}));
 for(const v of robots)assert.equal(a.isMaleVoice(v),false,'Robotic voice accepted: '+v.name);
 assert.equal(a.isMaleVoice({name:'Natural English Guy',lang:'en-US',localService:false}),true);
 const voices=['Daniel','Alex','Guy','Ryan','David','Mark','Eric','Tom','Aaron','Tony','Jason','James','Lee','Andrew'].map(name=>({name:'Natural English '+name,lang:'en-US',localService:false}));
 const leads=new Set(),analysts=new Set();
 for(const profile of Object.keys(a.crewProfiles)){
  const lead=a.selectVoice(profile,voices,true,false),analyst=a.selectAnalyst(profile,voices,true,false);
  assert.ok(lead,'No lead voice for '+profile);assert.ok(analyst,'No analyst voice for '+profile);
  assert.equal(a.isMaleVoice(lead),true);assert.equal(a.isMaleVoice(analyst),true);
  assert.notEqual(lead.name,analyst.name,'Analyst must be a second voice for '+profile);
  leads.add(lead.name);analysts.add(analyst.name);
 }
 assert.ok(leads.size>=6,'Networks should use different lead commentators');
 assert.ok(analysts.size>=6,'Networks should use different analysts');
 assert.equal(a.selectVoice('espn',[...robots,{name:'Natural English Guy',lang:'en-US',localService:false}],true,false).name,'Natural English Guy');
 // Every network has its own analyst lines; unknown networks use the safe fallback.
 assert.notEqual(a.analystLine('espn','score',{team:'Georgia'}),a.analystLine('cbs','score',{team:'Georgia'}));
 assert.ok(a.analystLine('fox','score',{team:'Georgia',player:'Gunner Stockton'}).length>0);
});

test('spoken calls normalize names and football abbreviations while event text stays unchanged',()=>{
 let now=10000;const calls=[],events=[];
 const voices=['Natural English Ryan','Natural English Andrew'].map(name=>({name,lang:'en-US',localService:true}));
 const root={RBUClassicBroadcast:{getStyle:()=> 'espn'},performance:{now:()=>now},ds_map_find_value:(m,k)=>m?.[k],speechSynthesis:{getVoices:()=>voices,speak:u=>calls.push(u),cancel(){}},SpeechSynthesisUtterance:class{constructor(text){this.text=text}},RBUBroadcastEvents:{recordCall:e=>events.push(e)},addEventListener(){}};
 runInNewContext(readFileSync(new URL('./stat-commentary.js',import.meta.url),'utf8'),{window:root});
 const a=root.RBUStatCommentary;
 assert.equal(a.speechText('St. Brown and A.J. Green Jr. vs. LSU'),'Saint Brown and A J Green Junior versus L S U');
 assert.equal(a.speechText('Robert Griffin III threw for 300 yards.'),'Robert Griffin Three threw for 300 yards.');
 assert.equal(a.speechText('Ohio State at Penn State'),'Ohio State at Penn State');
 assert.equal(a.speechText('Penn St. hosts Ohio St. today'),'Penn State hosts Ohio State today');
 assert.equal(a.speechText('John Smith Sr. at Mt. Union and Ft. Worth'),'John Smith Senior at Mount Union and Fort Worth');
 assert.equal(a.speechText('Robert Griffin II and Eli Manning IV'),'Robert Griffin Two and Eli Manning Four');
 const c={gmlpossession:0,gmldown:1,gmlkicking:0,gmlteam:[{name:'Georgia'},{name:'GT'}],gmlteam_score:[14,10],gmlquarter:4,gmlminutes:1,gmlseconds:30,gmlx_scrim:80,gmldrivedir:1},b={gmlstate:6,x:100,gmlxdead:100},holder={gmlpmap:{fname:'A.J.',lname:'Green Jr.'},gmloffense:1,gmlposition:2};
 assert.equal(a.nativeCall(['td1'],c,b,holder,{},()=>a.interrupt(),2),true);
 assert.match(calls.at(-1).text,/A J Green Junior/);assert.doesNotMatch(calls.at(-1).text,/A\.J\.|Jr\./);
 assert.match(events.at(-1).line,/A\.J\. Green Jr\./);
 assert.equal(a.pregame('Ohio St. vs. Penn St. with A.J. Green Jr.','espn'),true);
 assert.equal(calls.at(-1).text,'Ohio State versus Penn State with A J Green Junior');
});
