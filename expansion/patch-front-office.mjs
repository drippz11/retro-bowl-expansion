import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const base=process.argv[2];if(!base)throw Error('Game directory required');
const FILE='pb7bd4e3a3472db13b75d214aa17f53f420e711eb70e6bb3d8d9df99cff424289.js';
const path=join(base,'js',FILE);
let s=readFileSync(path,'utf8');
if(s.includes('RBC27DynastyIntel.draftClock'))throw Error('Front office draft patch already applied');
function replaceOnce(anchor,replacement,label){
 const count=s.split(anchor).length-1;
 if(count!==1)throw Error('Front office patch anchor changed ('+label+'): '+count);
 s=s.replace(anchor,()=>replacement);
}
// 1) Draft pick clock asks Dynasty Intelligence first. This lets compensatory
//    picks sit at the end of their round and traded picks resolve the same way.
replaceOnce(
`  function onClock(s,i=s.pick){
    const club=s.order[i%32],round=1+Math.floor(i/32);
    const t=Array.isArray(s.rbPickTrades)&&s.rbPickTrades.find(t=>t&&t.year===s.year&&t.round===round&&t.club===club);
    return t&&ids.includes(t.owner)?t.owner:club;
  }`,
`  function onClock(s,i=s.pick){
    if(root&&root.RBC27DynastyIntel&&typeof root.RBC27DynastyIntel.draftClock==='function'){
      var rbuClock=null;try{rbuClock=root.RBC27DynastyIntel.draftClock(s,i);}catch(_){}
      if(Number.isInteger(rbuClock)&&rbuClock>=0&&rbuClock<ids.length)return rbuClock;
    }
    if(i>=rounds*ids.length)return undefined;
    const club=s.order[i%32],round=1+Math.floor(i/32);
    const t=Array.isArray(s.rbPickTrades)&&s.rbPickTrades.find(t=>t&&t.year===s.year&&t.round===round&&t.club===club);
    return t&&ids.includes(t.owner)?t.owner:club;
  }`,'onClock');
// 2) The draft-round check understands extra compensatory picks and reports
//    the true round for a pick on the clock.
replaceOnce(
`  function draftRound(s){
    if(s.phase!=='draft'||!Number.isInteger(s.pick)||s.pick<0||s.pick>=rounds*ids.length||
       onClock(s)!==s.user)return 0;
    return 1+Math.floor(s.pick/ids.length);
  }`,
`  function draftRound(s){
    if(s.phase!=='draft'||!Number.isInteger(s.pick)||s.pick<0)return 0;
    var rbuTotal=rounds*ids.length;
    try{var rbuCount=root&&root.RBC27DynastyIntel&&root.RBC27DynastyIntel.draftPickCount;if(typeof rbuCount==='function'){var n=Number(rbuCount(s));if(Number.isInteger(n)&&n>=rbuTotal)rbuTotal=n;}}catch(_){}
    if(s.pick>=rbuTotal||onClock(s)!==s.user)return 0;
    try{var rbuRound=root&&root.RBC27DynastyIntel&&root.RBC27DynastyIntel.draftRoundFor;if(typeof rbuRound==='function'){var r=Number(rbuRound(s,s.pick));if(Number.isInteger(r)&&r>=1&&r<=rounds)return r;}}catch(_){}
    return 1+Math.floor(s.pick/ids.length);
  }`,'draftRound');
// 3) Total draft slots include compensatory picks.
replaceOnce(
`  function auto(s){
    while(s.pick<rounds*ids.length){`,
`  function rbuDraftTotal(s){
    var total=rounds*ids.length;
    try{var fn=root&&root.RBC27DynastyIntel&&root.RBC27DynastyIntel.draftPickCount;if(typeof fn==='function'){var n=Number(fn(s));if(Number.isInteger(n)&&n>=total)total=n;}}catch(_){}
    return total;
  }
  function auto(s){
    while(s.pick<rbuDraftTotal(s)){`,'auto-total');
// 4) Give Dynasty Intelligence a live draft-day hook before each CPU pick.
//    It can trade the on-clock pick with multi-year future picks; onClock is
//    read again after the hook so the new owner makes the selection.
replaceOnce(
`    while(s.pick<rbuDraftTotal(s)){
      const id=onClock(s),roster=s.teams[id];
      if(id===s.user)return;`,
`    while(s.pick<rbuDraftTotal(s)){
      if(root&&root.RBC27DynastyIntel&&typeof root.RBC27DynastyIntel.beforeDraftPick==='function'){
        try{root.RBC27DynastyIntel.beforeDraftPick(s,s.pick);}catch(_){}
      }
      const id=onClock(s),roster=s.teams[id];
      if(!roster)return;
      if(id===s.user)return;`,'auto-hook');
// 5) Scaled shared-cap draft reserve also covers compensatory picks owned by
//    the club, so extra rookie salaries are never left unreserved.
replaceOnce(
`      if(t.owner===id)due+=remaining(t.club,t.round);
      if(t.club===id)due-=remaining(t.club,t.round);
    }
    return due;
  }`,
`      if(t.owner===id)due+=remaining(t.club,t.round);
      if(t.club===id)due-=remaining(t.club,t.round);
    }
    try{var rbuExtra=root&&root.RBC27DynastyIntel&&root.RBC27DynastyIntel.draftReserveExtra;if(typeof rbuExtra==='function')due+=Number(rbuExtra(s,id))||0;}catch(_){}
    return due;
  }`,'draftReserve');
writeFileSync(path,s);
console.log('Patched franchise core for front-office draft clock and live draft-day trades.');
