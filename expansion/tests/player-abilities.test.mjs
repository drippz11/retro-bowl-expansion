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
