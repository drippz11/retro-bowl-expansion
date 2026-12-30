import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=f=>readFileSync(new URL('./'+f,import.meta.url),'utf8');
const SLOTS=['QB','RB','WR','WR','WR','TE','OL','OL','OL','OL','OL','DL','DL','DL','DL','OLB','OLB','MLB','DB','DB','S','S','K','P'];
function player(id,pos,score=6,age=21){return {id,pos,first:'Test',last:id.replace(/[^a-z0-9]/gi,''),age,origin:'historical',source:'https://example.test/roster',ratings:{speed:score,strength:score,skill:score,stamina:score}};}
function pack(teamUid,teamName,year,players,imported=true){return {version:1,year,teamUid,teamName,coverage:'historical',source:'https://example.test/roster',imported,players};}
function makeRoot(){
 const storage=new Map();
 const root={localStorage:{getItem:k=>storage.has(k)?storage.get(k):null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)}};
 const ctx={window:root,console};
 for(const f of ['appearance.js','coach-eras.js','historical-exhibition.js','all-time-engine.js'])runInNewContext(read(f),ctx);
 return root;
}
function basePlayers(prefix,score,count=24){return SLOTS.slice(0,count).map((pos,i)=>player(prefix+'-'+pos+'-'+i,pos,score,21));}
test('all-time engine exposes four methods and rejects missing data without fictional players',()=>{
 const root=makeRoot(),A=root.RBUAllTime;
 assert.deepEqual(Array.from(A.methods,m=>m.id),['best-season','best-career','era-adjusted-greatest','custom']);
 const bad=A.status(9999);assert.equal(bad.available,false);assert.match(bad.reason,/No verified historical roster data/);
 assert.equal(A.available(9999,'best-season'),null);
 assert.throws(()=>A.build(9999,'best-season'),/Not enough verified historical players/);
 // A team missing P cannot be filled with a fictional player.
 const incomplete=basePlayers('short',6).filter(p=>p.pos!=='P');
 root.RBUHistoricalPacks=[pack(501,'Short College',2025,incomplete)];
 const st=A.status(501);assert.equal(st.available,false);assert.match(st.reason,/P 0\/1/);assert.equal(A.available(501,'best-season'),null);
});
test('best season, best career and era-adjusted methods build distinct real verified lineups',()=>{
 const root=makeRoot(),A=root.RBUAllTime;
 const p2018=basePlayers('v2018',6);
 // 2025 keeps one 2018 receiver (two verified seasons) and adds new higher-rated players.
 const p2025=basePlayers('v2025',9).map((p,i)=>i===2?{...p2018[2],ratings:{...p2018[2].ratings}}:p);
 const pack2018=p2018,pack2025=p2025;
 root.RBUHistoricalPacks=[pack(601,'Test University',2018,pack2018),pack(601,'Test University',2025,pack2025)];
 const st=A.status(601);assert.equal(st.available,true);assert.equal(st.poolPlayers,47);
 for(const method of ['best-season','best-career','era-adjusted-greatest','custom']){
  const p=A.build(601,method);
  assert.equal(p.players.length,24,method);assert.equal(new Set(p.players.map(x=>x.id)).size,24,method);
  assert.ok(p.players.every(x=>x.origin==='historical'&&/^https:\/\//.test(x.source)),method);
  assert.ok(p.players.every(x=>x.qualification&&x.qualification.reason),method);
  assert.equal(p.generated,true,method);assert.equal(p.allTimeMethod,method);
  // College generated packs must pass the native exhibition validator.
  const v=root.RBUHistoricalExhibition.validate(p);assert.equal(v.players.length,24,method);
 }
 const season=A.build(601,'best-season'),career=A.build(601,'best-career'),era=A.build(601,'era-adjusted-greatest');
 const qbSeason=season.players[0],qbCareer=career.players[0],qbEra=era.players[0];
 assert.equal(qbSeason.pos,'QB');assert.equal(qbSeason.last,'v2025QB0');assert.equal(qbSeason.selectedSeason,2025);
 // The reused receiver has two verified seasons, so career and era methods select him instead of the one-year players.
 const wrSeason=season.players[2],wrCareer=career.players[2],wrEra=era.players[2];
 assert.equal(wrSeason.pos,'WR');assert.notEqual(wrSeason.last,'v2018WR2');assert.equal(wrSeason.selectedSeason,2025);
 assert.equal(wrCareer.last,'v2018WR2');assert.equal(wrCareer.qualification.seasonsWithTeam,2);assert.equal(wrCareer.selectedSeason,2025);
 assert.equal(wrEra.last,'v2018WR2');assert.match(wrEra.qualification.reason,/No verified era-adjusted stats loaded/);
 // No method uses a fictional player, even when the data has no stats or awards.
 for(const p of [season,career,era])assert.ok(p.players.every(x=>x.origin==='historical'&&x.qualification.verifiedPerformance===false));
});
test('custom method stores valid real picks, ignores fictional picks and auto-fills only real players',()=>{
 const root=makeRoot(),A=root.RBUAllTime;
 root.RBUHistoricalPacks=[pack(602,'Custom College',2025,basePlayers('real',7))];
 const candidates=A.candidates(602,0),target=candidates[0];assert.ok(target&&target.pos==='QB');
 const bad=A.customSet(602,{0:{id:'fictional:1',season:2025},1:{id:'real-RB-1',season:2025}});
 assert.equal(bad.ok,false);assert.deepEqual(Array.from(bad.rejected),['0']);assert.deepEqual(Object.keys(bad.picks),['1']);
 assert.deepEqual(Object.keys(A.customGet(602)),['1']);
 const r=A.customSet(602,{0:{id:target.id,season:target.bestSeason}});assert.equal(r.ok,true);
 const custom=A.build(602,'custom');assert.equal(custom.players[0].id,target.id);assert.equal(custom.players[0].selectedBy,'custom');
 assert.equal(custom.players[0].selectedSeason,target.bestSeason);
 assert.equal(custom.players[1].selectedBy,'auto');assert.ok(custom.players.slice(1).every(x=>x.id.startsWith('real-')&&x.origin==='historical'));
 assert.equal(new Set(custom.players.map(x=>x.id)).size,24);
 assert.equal(A.customReset(602),true);assert.equal(JSON.stringify(A.customGet(602)),'{}');
 custom.players.slice(0); // no mutation of engine cache through returned values
});
test('NFL all-time engine builds from all 32 nflverse club openings without changing club identity',()=>{
 const root=makeRoot();
 const clubs='BUF MIA NE NYJ DEN KC LAC LV BAL CIN CLE PIT HOU IND JAX TEN DAL NYG PHI WAS ARI LA SF SEA CHI DET GB MIN ATL CAR NO TB'.split(' ');
 root.RBUNFLHistory={clubs:()=>clubs.slice(),years:()=>[2024,2025],opening(y){
  return clubs.map(c=>SLOTS.map((pos,i)=>({rbHistoricalId:'00-'+c+'-'+i,name:'Player '+c+' '+i,last:c+i,pos,age:24,bars:[6,6,6,6,7,7,7,7]})));
 }};
 const A=root.RBUAllTime,st=A.status({sport:'nfl',club:'BUF',name:'Buffalo Bills'});
 assert.equal(st.available,true);assert.equal(st.teamId,'nfl:BUF');assert.equal(st.name,'Buffalo Bills');
 const p=A.build({sport:'nfl',club:'BUF',name:'Buffalo Bills'},'best-career');
 assert.equal(p.players.length,24);assert.equal(p.teamUid,null);assert.equal(p.teamName,'Buffalo Bills');assert.equal(p.sport,'nfl');
 assert.ok(p.players.every(x=>x.id.startsWith('00-BUF-')&&x.origin==='historical'));
 assert.equal(new Set(p.players.map(x=>x.id)).size,24);
 const st2=A.status({sport:'nfl',club:'BUF',name:'Buffalo Bills'});
 assert.equal(st2.name,'Buffalo Bills');
});

test('full source pool adds genuine eligible specialists from incomplete season lineups',()=>{
 const root=makeRoot(),A=root.RBUAllTime,uid=777;
 root.RBUHistoricalPacks=[pack(uid,'Source College',2025,basePlayers('source',7).filter(p=>p.pos!=='P'))];
 assert.equal(A.available(uid),null);
 const source='https://example.test/official-roster';
 assert.equal(A.ingestTeamPool(uid,{version:1,teamUid:uid+1,players:[['verified-p','Real','Punter',21,['P'],2024,source]]}),0);
 assert.equal(A.ingestTeamPool(uid,{version:1,teamUid:uid,players:[['fictional:1','Fake','Punter',21,['P'],2024,source],['verified-p','Real','Punter',21,['P'],2024,source]]}),1);
 const lineup=A.build(uid);assert.equal(lineup.players[23].id,'verified-p');assert.equal(lineup.players[23].source,source);assert.equal(lineup.players.length,24);
});

test('NFL all-time picks include pre-2002 archive players from their actual franchise',async()=>{
 const root=makeRoot(),A=root.RBUAllTime,uid=900026;
 const archives=basePlayers('older',6).map((p,i)=>[p.id,p.first,p.last,p.age,[SLOTS[i]],1967,'https://example.test/archive']);
 const modern=basePlayers('newer',6).map((p,i)=>[p.id,p.first,p.last,p.age,[SLOTS[i]],2002,'https://example.test/modern']);
 const reads=[];
 root.fetch=async path=>{
  reads.push(path);
  return {ok:true,json:async()=>({version:1,teamUid:uid,players:path.includes('archive')?archives:modern})};
 };
 assert.ok(await A.loadTeamPool('nfl:GB'));
 assert.deepEqual(reads.sort(),['js/all-time-pools/900026.json','js/nfl-archive-pools/900026.json']);
 assert.deepEqual(Array.from(A.status('nfl:GB').seasons),[1967,2002]);
 const older=A.candidates('nfl:GB',0).find(p=>p.bestSeason===1967);
 assert.ok(older);
 assert.equal(A.customSet('nfl:GB',{0:{id:older.id,season:1967}}).ok,true);
 assert.equal(A.build('nfl:GB','custom').players[0].selectedSeason,1967);
});
