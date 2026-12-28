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


test('studio audio is selected only for authorized ESPN season story and other networks use speech',()=>{
 const calls=[],clips=[];
 const root={RBUClassicBroadcast:{getStyle:()=> 'espn'},performance:{now:()=>10000},speechSynthesis:{getVoices:()=>[{name:'Natural voice',lang:'en-US'}],speak:u=>calls.push(u),cancel(){}},SpeechSynthesisUtterance:class{constructor(text){this.text=text}},Audio:class{constructor(path){clips.push(path)}play(){return Promise.resolve()}pause(){}},addEventListener(){}};
 runInNewContext(readFileSync(new URL('./stat-commentary.js',import.meta.url),'utf8'),{window:root});
 const a=root.RBUStatCommentary;
 assert.equal(a.pregame('verified story','espn','stockton-2025'),true);
 assert.equal(clips[0],'assets/broadcast/stockton-2025.mp3');
 assert.equal(a.pregame('new dynamic story','cbs','stockton-2025'),true);
 assert.equal(calls[0].text,'new dynamic story');
 assert.equal(clips.length,1);
});

test('studio chooses a natural voice and does not pick basic robotic system voices',()=>{
 const root={setInterval:()=>1,addEventListener(){},speechSynthesis:{getVoices:()=>[]}};
 runInNewContext(readFileSync(new URL('./stat-commentary.js',import.meta.url),'utf8'),{window:root});
 const a=root.RBUStatCommentary;
 const basic={name:'English David',lang:'en-US',localService:true},natural={name:'Natural English Maya',lang:'en-US',localService:false};
 assert.equal(a.selectVoice('espn',[basic],true,true),null);
 assert.equal(a.selectVoice('espn',[basic,natural],false,true),natural);
 assert.equal(a.selectVoice('espn',[basic],true,false),basic);
});
