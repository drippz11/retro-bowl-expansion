import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=name=>readFileSync(new URL('./'+name,import.meta.url),'utf8');
const PENALTY=source('expansion-penalty-system.js');
const REPLAY=source('expansion-replay-review.js');
const BOOTH=source('expansion-booth-review.js');
const FAIR=source('expansion-fair-catch.js');

function dom(){
 const ids=new Map();
 function element(tag){
  const e={tag,children:[],style:{},className:'',id:'',hidden:false,
   appendChild(child){this.children.push(child);if(child.id)ids.set(child.id,child);},
   setAttribute(){},remove(){if(this.id)ids.delete(this.id);},focus(){}};
  if(tag==='canvas')e.getContext=()=>({fillStyle:'',fillRect(){}});
  return e;
 }
 return {ids,document:{head:element('head'),body:element('body'),createElement:element,createTextNode:text=>({textContent:text}),getElementById:id=>ids.get(id)}};
}
function mem(){const m=new Map();return {map:m,storage:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};}

function boot(options={}){
 const {document,ids}=dom();const store=mem();const records=[];const hooks=new Map();const timers=[];
 store.storage.setItem('rb_expansion_penalty_system_v1',JSON.stringify({realisticRules:true,frequency:50,version:2}));
 const players=options.players||{offense:[],defense:[]};
 let reforms=0;
 const c={gmlstate:2,gmlpossession:0,gmlhuman_team:0,gmlscrimmage:-25,gmldown:2,gmlyards:10,
  gmlquarter:1,gmlminutes:4,gmlseconds:30,gmlteam_score:[7,3],gmlsnaps:1,gmlkicking:0,gmlrunning_play:false,
  gmldrivedir:1,gmltimeouts:3,gmltimeouts_p2:3,...options.controller};
 const ball={gmlstate:2,gmlholder:-4,...options.ball};
 const root={console,global:{},localStorage:store.storage,document,setTimeout:(fn,ms)=>{timers.push(ms);return timers.length;},clearTimeout:()=>{},
  performance:{now:()=>0},RBDefense:{ball:()=>ball},
  RBC27:{online:()=>!!options.online,controller:()=>c,modifiers:name=>({add:(id,fn)=>{hooks.set(name+':'+id,fn);return true;}})},
  RBUBroadcastEvents:{recordPresentation:e=>records.push(e)},RBUEngineHooks:{emit:()=>{}},
  YYASSET_REF:id=>id,GetWithArray:key=>key===0x6c?players.offense:key===0x6d?players.defense:[]};
 vm.runInNewContext(PENALTY,{window:root,console});
 vm.runInNewContext(REPLAY,{window:root,console});
 vm.runInNewContext(BOOTH,{window:root,console});
 if(options.fairCatch)vm.runInNewContext(FAIR,{window:root,console});
 root.gml_Script_s_set_up_play=()=>{reforms++;};
 return {root,c,ball,ids,document,records,store,timers,api:root.RBULivePenalties,settings:root.RBUPenaltySystem,
  replay:root.RBUReplayReview,booth:root.RBUBoothReview,fair:root.RBUFairCatch,
  reforms:()=>reforms,setPlayers:p=>{players.offense=p.offense;players.defense=p.defense;}};
}
function pocketPlayers(){
 return {
  offense:[
   {gmlposition:1,x:740,y:300,gmloffense:true}, // QB
   {gmlposition:5,x:784,y:270,gmloffense:true}, // OL
   {gmlposition:5,x:784,y:330,gmloffense:true}, // OL
   {gmlposition:2,x:670,y:430,gmloffense:true}, // RB
   {gmlposition:3,x:600,y:150,gmloffense:true}, // WR
   {gmlposition:4,x:610,y:460,gmloffense:true}  // TE/WR
  ],
  defense:[{gmlposition:9,x:780,y:300,gmloffense:false}]
 };
}
function throwPass(env,o={}){
 const rng=o.rng||(()=>0.99),x=o.x??740,y=o.y??300;
 env.c.gmlsnaps=(Number(env.c.gmlsnaps)||0)+1;
 Object.assign(env.ball,{gmlstate:3,gmlholder:-4,gmlxthrow:x,gmlythrow:y});
 env.api.liveTick(env.c,rng);
 const dx=o.deadX??730,dy=o.deadY??310;
 Object.assign(env.ball,{gmlstate:o.state??4,gmlholder:o.holder??-4,gmlxdead:dx,gmlydead:dy,x:dx,y:dy,gmlis_dead:true});
 return env.api.liveTick(env.c,rng);
}
function flagPlayers(){
 // Real formation/geometry: QB behind LOS (world x 800), target receiver
 // downfield, and a defender 20 yards away closing to 8 after the receiver
 // pushes off. Other eligibles are far from the legal pass trajectory.
 const mk=(id,pos,x,y,off)=>({id,gmlposition:pos,x,y,gmloffense:off});
 return {
  offense:[
   mk(1,1,740,300,true),mk(2,2,650,400,true),
   mk(3,4,1080,220,true),mk(4,4,900,500,true),mk(5,3,820,450,true),
   mk(6,5,784,260,true),mk(7,5,784,280,true),mk(8,5,784,300,true),mk(9,5,784,320,true),mk(10,5,784,340,true)
  ],
  defense:[mk(16,8,1100,220,false)]
 };
}
function flagPlay(env,draw=0.02){
 env.setPlayers(flagPlayers());
 env.c.gmlsnaps=(Number(env.c.gmlsnaps)||0)+1;
 Object.assign(env.ball,{gmlstate:3,gmlholder:-4,gmlxthrow:740,gmlythrow:300,gmlvelocity:25,gmldirec:-13,gmlheight:10,x:910,y:260});
 assert.equal(env.api.liveTick(env.c,()=>0.99),null); // flight tick records receiver position
 env.ball.gmlstate=3;env.ball.gmlholder=-4;
 env.root.GetWithArray(0x6c).find(p=>p.id===3).x=1092; // receiver pushes into defender
 env.root.GetWithArray(0x6d)[0].x=1106; // defender is displaced away by the push-off
 const event=env.api.liveTick(env.c,()=>draw);
 env.ball.gmlstate=4;env.ball.gmlholder=-4;
 return event;
}

test('review settings validate, persist and expose reviewable calls',()=>{
 const env=boot();
 assert.equal(env.replay.reviewable('roughing-the-passer'),true);
 assert.equal(env.replay.reviewable('offensive-holding'),false);
 assert.equal(env.replay.reviewable('intentional-grounding'),false);
 const r=env.replay.set({challengesPerGame:9,boothFinalMinutes:0,boothReviews:false,autoReviewTurnovers:false,reviewDelay:7});
 assert.equal(r.ok,true);assert.equal(r.settings.challengesPerGame,3);assert.equal(r.settings.boothFinalMinutes,1);assert.equal(r.settings.boothReviews,false);
 assert.equal(r.settings.autoReviewTurnovers,false);assert.equal(r.settings.reviewDelay,7);
 assert.equal(env.replay.get().challengesPerGame,3);assert.equal(env.replay.get().boothReviews,false);
 assert.equal(env.booth.get().autoReviewTurnovers,false);assert.equal(env.booth.get().reviewDelay,7);
 env.replay.set({autoReviewTurnovers:true,reviewDelay:3});
 assert.equal(env.replay.set(null).ok,false);
 assert.equal(env.replay.set({challengesPerGame:2,boothReviews:true}).ok,true);
});

test('challenge rules: penalized team only, timeouts required, failures cost a timeout and two wins add a third challenge',()=>{
 const env=boot();const {c,replay}=env;
 const dpi={id:'defensive-pass-interference',label:'Defensive pass interference',offensive:false,live:true};
 c.gmlhuman_team=0;c.gmlpossession=0; // human offense; a defensive foul is against the CPU
 assert.equal(replay.canChallenge(c,dpi),false);
 c.gmlpossession=1; // human defense; an offensive foul is against the CPU
 assert.equal(replay.canChallenge(c,{id:'offensive-pass-interference',offensive:true,live:true}),false);
 c.gmlpossession=0;
 assert.equal(replay.canChallenge(c,{id:'offensive-holding',offensive:true,live:true}),false);
 const off={id:'offensive-pass-interference',label:'Offensive pass interference',offensive:true,live:true};
 assert.equal(replay.canChallenge(c,off),true);
 c.gmltimeouts=0;assert.equal(replay.canChallenge(c,off),false);c.gmltimeouts=3;
 assert.equal(replay.remaining(c).challenges,2);
 let win=replay.review(c,off,{kind:'challenge',rng:()=>0});
 assert.equal(win.overturned,true);assert.equal(win.timeoutLost,false);assert.equal(win.challengesRemaining,1);assert.equal(replay.humanTimeouts(c),3);
 win=replay.review(c,off,{kind:'challenge',rng:()=>0});
 assert.equal(win.overturned,true);assert.equal(win.bonusChallenge,true);assert.equal(win.challengesRemaining,1); // spent 1, bonus 1
 assert.equal(replay.remaining(c).challenges,1);
 const lose=replay.review(c,off,{kind:'challenge',rng:()=>0.999});
 assert.equal(lose.ok,true);assert.equal(lose.overturned,false);assert.equal(lose.ruling,'CALL STANDS');
 assert.equal(lose.timeoutLost,true);assert.equal(replay.humanTimeouts(c),2);assert.equal(replay.remaining(c).challenges,0);
 assert.equal(replay.canChallenge(c,off),false);
 assert.equal(replay.review(c,off,{kind:'challenge',rng:()=>0}).error,'no-challenges');
 // A new half restores the configured challenges.
 c.gmlquarter=3;assert.equal(replay.remaining(c).challenges,2);
});

test('booth review triggers on final minutes, scoring plays and turnovers without costing challenges or timeouts',()=>{
 const env=boot();const {c,replay,booth}=env;const event={id:'roughing-the-passer',label:'Roughing the passer',offensive:false,live:true};
 const snap={quarter:2,seconds:90,score:[7,3],possession:0};
 assert.equal(booth.shouldReview(c,event,snap).reason,'final-minutes');
 assert.equal(booth.shouldReview(c,event,{quarter:1,seconds:20,score:[7,3],possession:0}),null);
 c.gmlteam_score=[10,3];
 assert.equal(booth.shouldReview(c,event,{quarter:1,seconds:90,score:[7,3],possession:0}).reason,'scoring-play');
 c.gmlteam_score=[7,3];c.gmlpossession=1;
 assert.equal(booth.shouldReview(c,event,{quarter:1,seconds:90,score:[7,3],possession:0}).reason,'turnover');
 assert.equal(booth.set({autoReviewTurnovers:false}).ok,true);
 assert.equal(booth.shouldReview(c,event,{quarter:1,seconds:90,score:[7,3],possession:0}),null);
 c.gmlpossession=0;c.gmlteam_score=[10,3];
 assert.equal(booth.set({autoReviewTurnovers:true,autoReviewScoring:false}).ok,true);
 assert.equal(booth.shouldReview(c,event,{quarter:1,seconds:90,score:[7,3],possession:0}),null);
 c.gmlteam_score=[7,3];assert.equal(booth.set({autoReviewScoring:true}).ok,true);
 c.gmlpossession=1;
 const before={c:replay.remaining(c).challenges,t:replay.humanTimeouts(c)};
 const result=booth.review(c,event,{rng:()=>0});
 assert.equal(result.kind,'booth');assert.equal(result.overturned,true);assert.equal(result.ruling,'CALL OVERTURNED');
 assert.equal(replay.remaining(c).challenges,before.c);assert.equal(replay.humanTimeouts(c),before.t);
 const cfg=booth.get();assert.equal(cfg.boothReviews,true);
 replay.set({boothReviews:false});assert.equal(booth.shouldReview(c,event,snap),null);
 booth.clear();assert.equal(env.replay.get().boothReviews,true);assert.equal(env.replay.get().autoReviewTurnovers,true);
});

test('intentional grounding is detected under pressure and enforced automatically with loss of down',()=>{
 const env=boot({players:pocketPlayers()});
 const event=throwPass(env);
 assert.ok(event);assert.equal(event.id,'intentional-grounding');assert.equal(event.lossOfDown,true);
 assert.equal(env.c.gmlscrimmage,-35);assert.equal(env.c.gmlyards,20);assert.equal(env.c.gmldown,3);
 assert.equal(env.c.gmlpossession,0);assert.equal(env.reforms(),1);
 assert.equal(env.records.at(-1).kind,'penalty');assert.equal(env.records.at(-1).data.accepted,true);
 assert.equal(env.records.at(-1).data.automatic,true);assert.equal(env.records.at(-1).data.lossOfDown,true);
 assert.ok(env.ids.get('rbe-live-flag'),'grounding must throw the live flag before the penalty card');
 const history=env.api.history(env.c);assert.equal(history.at(-1).id,'intentional-grounding');
 assert.match(env.api.announce(history.at(-1)),/Loss of down/);
});

test('fourth-down intentional grounding turns the ball over on downs at the enforcement spot',()=>{
 const env=boot({players:pocketPlayers(),controller:{gmldown:4,gmlscrimmage:-25,gmlyards:8}});
 const event=throwPass(env);
 assert.ok(event);assert.equal(event.turnoverOnDowns,true);
 assert.equal(env.c.gmlpossession,1);assert.equal(env.c.gmldown,1);assert.equal(env.c.gmlyards,10);assert.equal(env.c.gmlscrimmage,35);
 assert.equal(env.reforms(),1);assert.match(env.api.announce(env.api.history(env.c).at(-1)),/Turnover on downs/);
});

test('grounding is not called for a legal outside-pocket throw past the line, a covered receiver, or without pressure',()=>{
 // Outside the tackle box and past the line of scrimmage: legal throwaway.
 let env=boot({players:(()=>{const p=pocketPlayers();p.offense[0].y=470;p.defense[0].y=470;return p;})()});
 assert.equal(throwPass(env,{y:470,deadX:860,deadY:500}),null);assert.equal(env.reforms(),0);assert.equal(env.api.history(env.c).length,0);
 // A receiver is near the landing spot.
 env=boot({players:pocketPlayers()});
 assert.equal(throwPass(env,{deadX:600,deadY:150}),null);assert.equal(env.reforms(),0);
 // No defender within pressure range.
 env=boot({players:(()=>{const p=pocketPlayers();p.defense[0]={gmlposition:9,x:1150,y:300,gmloffense:false};return p;})()});
 assert.equal(throwPass(env),null);assert.equal(env.reforms(),0);
 // A lineman near the landing spot does not count as an eligible receiver.
 env=boot({players:pocketPlayers()});
 assert.equal(throwPass(env,{deadX:770,deadY:330}).id,'intentional-grounding');assert.equal(env.reforms(),1);
 // Caught pass (holder is a live player) is not grounding.
 env=boot({players:pocketPlayers()});
 assert.equal(throwPass(env,{holder:77,state:5}),null);assert.equal(env.reforms(),0);
 // Toggle off in the officiating rules.
 env=boot({players:pocketPlayers()});env.settings.set({grounding:false});
 assert.equal(throwPass(env),null);assert.equal(env.reforms(),0);
 assert.equal(env.settings.get().grounding,false);
});

test('CPU offense grounding draws a flag and lets the human defense accept or decline',()=>{
 const env=boot({players:pocketPlayers(),controller:{gmlpossession:1,gmlhuman_team:0}});
 const event=throwPass(env);
 assert.ok(event);assert.equal(event.id,'intentional-grounding');
 assert.equal(event.side,1);assert.equal(event.yards,10);assert.equal(event.lossOfDown,true);
 // The foul is pending: the human defense owns the decision.
 assert.equal(env.c.gmlscrimmage,-25);assert.equal(env.reforms(),0);
 const prompt=env.ids.get('rbe-penalty-decision');assert.ok(prompt);
 assert.equal(prompt.children[0].children[0].textContent,'FLAG ON THE PLAY');
 assert.match(prompt.children[0].children[1].textContent,/Against your opponent/);
 assert.match(prompt.children[0].children[1].textContent,/Intentional grounding/);
 const flag=env.ids.get('rbe-live-flag');assert.ok(flag,'CPU offense grounding must paint the on-field flag');
 assert.ok(flag.children.some(e=>e.className==='flag'));
 assert.match(flag.children.find(e=>e.className==='call').children[1].textContent,/Intentional grounding/);
 env.ids.get('rbe-penalty-accept').onclick();
 assert.equal(env.ids.get('rbe-live-flag'),undefined);
 assert.equal(env.c.gmlpossession,1);assert.equal(env.c.gmlscrimmage,-35);assert.equal(env.c.gmlyards,20);assert.equal(env.c.gmldown,3);
 assert.equal(env.reforms(),1);assert.equal(env.api.history(env.c).at(-1).id,'intentional-grounding');
 assert.equal(env.records.at(-1).data.automatic,false);assert.equal(env.records.at(-1).data.accepted,true);
 assert.equal(env.ids.get('rbe-penalty-decision'),undefined);
 // Declining keeps the native play result untouched.
 const decline=boot({players:pocketPlayers(),controller:{gmlpossession:1,gmlhuman_team:0}});
 assert.equal(throwPass(decline).id,'intentional-grounding');
 decline.ids.get('rbe-penalty-decline').onclick();
 assert.equal(decline.c.gmlpossession,1);assert.equal(decline.c.gmlscrimmage,-25);assert.equal(decline.c.gmlyards,10);assert.equal(decline.c.gmldown,2);
 assert.equal(decline.reforms(),0);assert.equal(decline.records.at(-1).data.declined,true);assert.equal(decline.api.livePending(decline.c),false);
});

test('CPU offense fourth-down grounding on the other team side turns the ball over on downs',()=>{
 const env=boot({players:pocketPlayers(),controller:{gmlpossession:0,gmlhuman_team:1,gmldown:4,gmlscrimmage:-25,gmlyards:8}});
 const event=throwPass(env);
 assert.ok(event);assert.equal(event.id,'intentional-grounding');assert.equal(event.side,0);assert.equal(event.turnoverOnDowns,true);
 assert.ok(env.ids.get('rbe-penalty-decision'));
 env.ids.get('rbe-penalty-accept').onclick();
 assert.equal(env.c.gmlpossession,1);assert.equal(env.c.gmlscrimmage,35);assert.equal(env.c.gmldown,1);assert.equal(env.c.gmlyards,10);
 assert.equal(env.reforms(),1);assert.match(env.api.announce(env.api.history(env.c).at(-1)),/Turnover on downs/);
});

test('penalty prompt offers a coach challenge and a successful challenge overturns the flag with real replay review state',()=>{
 const env=boot();env.replay.set({reviewDelay:5});const event=flagPlay(env);
 assert.equal(event.id,'offensive-pass-interference');
 const dead=env.api.liveTick(env.c,()=>0.99);assert.equal(dead.id,event.id);
 const challenge=env.ids.get('rbe-penalty-challenge');assert.ok(challenge);assert.equal(challenge.textContent,'CHALLENGE');assert.equal(typeof challenge.onclick,'function');
 const result=env.api.challengeLive(env.c,()=>0);
 assert.ok(env.timers.includes(5000));
 assert.equal(result.ok,true);assert.equal(result.overturned,true);assert.equal(result.accepted,false);
 assert.equal(env.c.gmlscrimmage,-25);assert.equal(env.reforms(),0);
 assert.equal(env.api.livePending(env.c),false);assert.equal(env.ids.get('rbe-penalty-decision'),undefined);
 const rec=env.records.at(-1);assert.equal(rec.data.overturned,true);assert.equal(rec.data.declined,false);assert.equal(rec.data.review,'challenge');assert.match(rec.detail,/overturned on review/);
 const notice=env.ids.get('rbe-review-notice');assert.ok(notice);assert.equal(notice.children[0].textContent,"COACH'S CHALLENGE");assert.equal(notice.children[2].textContent,'CALL OVERTURNED');
 assert.equal(env.ids.get('rbe-live-penalty'),undefined);
 assert.equal(env.replay.remaining(env.c).challenges,1);assert.equal(env.replay.humanTimeouts(env.c),3);
 const hist=env.api.history(env.c).at(-1);assert.equal(hist.overturned,true);assert.equal(hist.accepted,false);
});

test('a failed challenge confirms the call, enforces it automatically and charges a timeout',()=>{
 const env=boot();const event=flagPlay(env);
 assert.equal(event.id,'offensive-pass-interference');
 env.api.liveTick(env.c,()=>0.99);
 const result=env.api.challengeLive(env.c,()=>0.999);
 assert.equal(result.ok,true);assert.equal(result.overturned,false);assert.equal(result.accepted,true);
 assert.equal(env.c.gmlscrimmage,-35);assert.equal(env.c.gmlyards,20);assert.equal(env.c.gmldown,2);assert.equal(env.reforms(),1);
 assert.equal(env.replay.remaining(env.c).challenges,1);assert.equal(env.replay.humanTimeouts(env.c),2);
 const rec=env.records.at(-1);assert.equal(rec.data.accepted,true);assert.equal(rec.data.automatic,true);assert.equal(rec.data.review,'challenge');
 assert.equal(env.api.livePending(env.c),false);
 assert.equal(env.ids.get('rbe-live-penalty'),undefined); // review notice replaces the flag overlay
});

test('automatic booth review overturns or confirms flags in the final two minutes without touching challenges or timeouts',()=>{
 // Overturned booth review in the final two minutes of the second quarter.
 let env=boot({controller:{gmlquarter:2,gmlminutes:1,gmlseconds:30}});
 let event=flagPlay(env);assert.equal(event.id,'offensive-pass-interference');
 let result=env.api.liveTick(env.c,()=>0);
 assert.ok(result&&result.review&&result.review.kind==='booth');assert.equal(result.review.overturned,true);
 assert.equal(env.c.gmlscrimmage,-25);assert.equal(env.reforms(),0);
 let rec=env.records.at(-1);assert.equal(rec.data.overturned,true);assert.equal(rec.data.review,'booth');
 assert.equal(env.replay.remaining(env.c).challenges,2);assert.equal(env.replay.humanTimeouts(env.c),3);
 let notice=env.ids.get('rbe-review-notice');assert.ok(notice);assert.equal(notice.children[0].textContent,'BOOTH REVIEW');assert.equal(notice.children[2].textContent,'CALL OVERTURNED');
 // Confirmed booth review: enforced automatically.
 env=boot({controller:{gmlquarter:2,gmlminutes:1,gmlseconds:30}});
 flagPlay(env);result=env.api.liveTick(env.c,()=>0.999);
 assert.ok(result&&result.id==='offensive-pass-interference');assert.equal(env.c.gmlscrimmage,-35);assert.equal(env.reforms(),1);
 rec=env.records.at(-1);assert.equal(rec.data.accepted,true);assert.equal(rec.data.automatic,true);assert.equal(rec.data.review,'booth');
 assert.equal(env.replay.remaining(env.c).challenges,2);assert.equal(env.replay.humanTimeouts(env.c),3);
 assert.equal(env.api.livePending(env.c),false);
 // With booth reviews off, the same final-minute flag goes to the normal challenge prompt.
 env=boot({controller:{gmlquarter:2,gmlminutes:1,gmlseconds:30}});env.replay.set({boothReviews:false});
 flagPlay(env);result=env.api.liveTick(env.c,()=>0);
 assert.equal(result.id,'offensive-pass-interference');assert.equal(env.reforms(),0);assert.ok(env.ids.get('rbe-penalty-challenge'));
});

test('pending flags survive a turnover; confirmed booth and coach reviews restore possession and enforce the call',()=>{
 // Booth review on a turnover play outside the final-minutes window.
 let env=boot();
 let event=flagPlay(env);assert.equal(event.id,'offensive-pass-interference');
 env.c.gmlpossession=1;env.c.gmldown=1;env.c.gmlyards=10;env.ball.gmlstate=2; // defense returns an interception
 assert.equal(env.api.liveTick(env.c,()=>0.99),null); // must not discard the pending flag
 env.ball.gmlstate=4;
 let result=env.api.liveTick(env.c,()=>0.999);
 assert.ok(result&&result.id==='offensive-pass-interference');
 assert.equal(env.c.gmlpossession,0);assert.equal(env.c.gmlscrimmage,-35);
 assert.equal(env.c.gmldown,2);assert.equal(env.c.gmlyards,20);assert.equal(env.reforms(),1);
 assert.equal(env.records.at(-1).data.review,'booth');assert.equal(env.records.at(-1).data.accepted,true);
 // Coach challenge after a turnover when booth reviews are off.
 env=boot();env.replay.set({boothReviews:false});flagPlay(env);
 env.c.gmlpossession=1;env.c.gmldown=1;env.c.gmlyards=10;env.ball.gmlstate=4;
 env.api.liveTick(env.c,()=>0.99);
 assert.ok(env.ids.get('rbe-penalty-challenge')); // snap possession, not current possession, decides who may challenge
 result=env.api.challengeLive(env.c,()=>0.999);
 assert.equal(result.accepted,true);assert.equal(env.c.gmlpossession,0);assert.equal(env.c.gmlscrimmage,-35);assert.equal(env.c.gmlyards,20);
 assert.equal(env.records.at(-1).data.review,'challenge');
 // Overturned challenge leaves the turnover result in place.
 env=boot();env.replay.set({boothReviews:false});flagPlay(env);
 env.c.gmlpossession=1;env.c.gmldown=1;env.c.gmlyards=10;env.ball.gmlstate=4;
 env.api.liveTick(env.c,()=>0.99);
 result=env.api.challengeLive(env.c,()=>0);
 assert.equal(result.overturned,true);assert.equal(env.c.gmlpossession,1);assert.equal(env.c.gmlscrimmage,-25);assert.equal(env.reforms(),0);
});

test('fair catch button signals the live punt transaction and settings can disable it',()=>{
 const {document,ids}=dom();const store=mem();
 const tx={humanKick:false,phase:'flight',receivingTeam:0,ball:{gmlstate:3},returner:{gmlpos_name2:'Returner'}};
 const c={gmlstate:2,gmlhuman_team:0,gmlpossession:1,rbLivePunt:tx};
 const root={console,localStorage:store.storage,document,RBC27:{controller:()=>c,online:()=>false}};
 vm.runInNewContext(FAIR,{window:root,console});
 const api=root.RBUFairCatch;
 assert.equal(api.get().fairCatch,true);
 assert.equal(api.eligible(c),true);api.refresh(c);
 const button=ids.get('rbe-fair-catch-btn');assert.ok(button);assert.equal(button.hidden,false);
 assert.equal(api.refresh(c),true);button.onclick();
 assert.equal(tx.rbFairCatch,true);assert.equal(api.isSignaled(c),true);assert.equal(button.hidden,true);
 const call=ids.get('rbe-fair-catch-call');assert.ok(call);assert.equal(call.hidden,false);assert.equal(call.children[0].textContent,'FAIR CATCH');
 assert.equal(api.signal(c).already,true);
 // Once the return transaction ends the overlay is hidden.
 c.rbLivePunt=null;api.refresh(c);assert.equal(button.hidden,true);assert.equal(call.hidden,true);
 // Disabled or ineligible situations reject the signal.
 const tx2={humanKick:false,phase:'flight',receivingTeam:0,ball:{gmlstate:3}};const c2={gmlstate:2,gmlhuman_team:0,rbLivePunt:tx2};
 api.set({fairCatch:false});assert.equal(api.eligible(c2),false);assert.equal(api.signal(c2).error,'not-eligible');
 api.set({fairCatch:true});tx2.phase='return';assert.equal(api.eligible(c2),false);
 tx2.phase='flight';tx2.humanKick=true;assert.equal(api.eligible(c2),false);
 tx2.humanKick=false;tx2.receivingTeam=1;assert.equal(api.eligible(c2),false);
 tx2.receivingTeam=0;api.set({enabled:false});assert.equal(api.eligible(c2),false);
});

test('live punt patch is applied in the built game',{skip:!process.env.RBU_GAME_DIR},()=>{
 const file='p5db43cb599862baefc23c14f5ba7bc8545bb50c9791e17f59071330acc49a23e.js';
 const s=readFileSync(process.env.RBU_GAME_DIR+'/js/'+file,'utf8');
 assert.equal(s.split('tx.rbFairCatch && !tx.rbFairCatchDone').length,2);
 const at=s.indexOf('tx.rbFairCatch && !tx.rbFairCatchDone');
 const block=s.slice(at,at+650);
 assert.match(block,/b\.gmlxdead=rbFcReturner\.x/);assert.match(block,/spot\(cont,null,tx\)/);
});

test('a coach can challenge a flag against their own player but cannot accept or decline it',()=>{
 for(const timeout of [true,false]){
  const env=boot();let expire;
  env.root.setTimeout=(fn,ms)=>{if(ms===10000)expire=fn;return 1;};
  flagPlay(env);env.api.liveTick(env.c,()=>.99);
  assert.ok(env.ids.has('rbe-penalty-challenge'));
  assert.equal(env.ids.has('rbe-penalty-accept'),false);
  assert.equal(env.ids.has('rbe-penalty-decline'),false);
  assert.equal(env.api.resolveLive(env.c,false),null);
  assert.equal(env.api.resolveLive(env.c,true),null);
  assert.equal(env.api.livePending(env.c),true);
  if(timeout)expire();else env.ids.get('rbe-penalty-continue').onclick();
  expire();
  assert.equal(env.reforms(),1);assert.equal(env.c.gmlscrimmage,-35);
  assert.equal(env.records.at(-1).data.automatic,true);
  assert.equal(env.replay.remaining(env.c).challenges,2);
 }
});
