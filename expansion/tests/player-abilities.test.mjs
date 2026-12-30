import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../expansion-player-abilities.js',import.meta.url),'utf8');
function setup(){
 const data=new Map();let wrapped;let online=false;
 const window={localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},RBDefense:{receiverRead(){}},RBC27:{online:()=>online,hook:(name,id,wrap)=>{wrapped=wrap(()=>({player:{id:42},quality:5}));return true;}}};
 vm.runInNewContext(source,{window});
 return {api:window.RBUPlayerAbilities,read:()=>wrapped(),online:()=>{online=true;}};
}
test('assigned receiver ability changes offline read only',()=>{
 const s=setup();assert.equal(s.read().quality,5);
 assert.equal(s.api.add({id:'a',name:'Test',playerId:42,ability:'route-running',rating:99}).ok,true);
 assert.equal(s.read().quality,6.25);s.online();assert.equal(s.read().quality,5);
});
test('identity, invalid rating and stacking guards',()=>{
 const {api}=setup();const a={playerId:'42',ability:'route-running',rating:99};
 assert.equal(api.receiverBonus({id:43},[a]),0);
 assert.equal(api.receiverBonus({id:42},[a,a,{...a,ability:'contested-catching',rating:999}]),2.5);
 assert.equal(api.receiverBonus({id:42},[{...a,rating:NaN}]),0);
 assert.equal(api.receiverBonus({name:'Test'},[a]),0);
});

test('tier scaling and validation',()=>{
 const {api}=setup();
 const a={id:'tier',name:'Test',playerId:42,ability:'route-running',rating:99,tier:'bronze'};
 assert.equal(api.receiverBonus({id:42},[a]),1.25*0.35);
 assert.equal(api.receiverBonus({id:42},[a,{...a,tier:'platinum'}]),1.25);
 assert.equal(api.receiverBonus({id:42},[{...a,tier:'platinum'},a]),1.25);
 assert.equal(api.add({...a,rating:100}).ok,false);
 assert.equal(api.add({...a,tier:'unknown'}).ok,false);
 assert.equal(api.add(a).ok,true);
});

test('Gamebreaker activation and match isolation',()=>{
 const {api}=setup();assert.equal(api.beginMatch('game1'),true);
 assert.equal(api.equipGamebreaker(42,'unstoppable'),true);
 const e={matchId:'game1',playerId:42,playId:'1',kind:'reception',yards:15};
 assert.equal(api.recordGamebreakerEvent(e).progress,1);
 assert.equal(api.recordGamebreakerEvent(e).progress,1);
 assert.equal(api.recordGamebreakerEvent({...e,playId:'2',yards:14}).progress,1);
 assert.equal(api.recordGamebreakerEvent({...e,playId:'2'}).progress,2);
 assert.equal(api.recordGamebreakerEvent({...e,playId:'3'}).active,true);
 assert.equal(api.recordGamebreakerEvent({...e,playId:'4',kind:'failed-target'}).active,true);
 assert.equal(api.recordGamebreakerEvent({...e,playId:'5',kind:'failed-target'}).active,false);
 api.endMatch();assert.equal(api.gamebreakerState(42),null);
 api.beginMatch('game2');api.equipGamebreaker(42,'unstoppable');
 assert.equal(api.recordGamebreakerEvent(e),null);
 assert.equal(api.gamebreakerState(42).progress,0);
});

test('active bonus and repeated match initialization',()=>{
 const {api}=setup();api.beginMatch('g');api.equipGamebreaker(42,'unstoppable');
 for(let i=0;i<3;i++)api.recordGamebreakerEvent({matchId:'g',playerId:42,playId:String(i),kind:'reception',yards:20});
 assert.equal(api.activeReceiverBonus(42,'g'),1.5);
 assert.equal(api.activeReceiverBonus(42,'other'),0);
 assert.equal(api.activeReceiverBonus(43,'g'),0);
 api.beginMatch('g');api.equipGamebreaker(42,'unstoppable');
 assert.equal(api.gamebreakerSnapshot().players[0].active,true);
 assert.equal(api.equipGamebreaker(42,'shutdown'),false);
 api.endMatch();assert.equal(api.activeReceiverBonus(42,'g'),0);
});

test('activated receiver modifier reaches native read and excludes online',()=>{
 const s=setup();s.api.beginMatch('active');s.api.equipGamebreaker(42,'unstoppable');
 for(let i=0;i<3;i++)s.api.recordGamebreakerEvent({matchId:'active',playerId:42,playId:String(i),kind:'reception',yards:20});
 assert.equal(s.read().quality,6.5);s.online();assert.equal(s.read().quality,5);
});
