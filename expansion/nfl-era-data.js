/* Original adapter for attributed factual NFL data; no imported game code.
   2002-2020 remains archive-only because native saves require 18 regular weeks. */
(function(root){
 'use strict';
 const clubs='BUF MIA NE NYJ DEN KC LAC LV BAL CIN CLE PIT HOU IND JAX TEN DAL NYG PHI WAS ARI LA SF SEA CHI DET GB MIN ATL CAR NO TB'.split(' ');
 const aliases={OAK:'LV',SD:'LAC',STL:'LA'};
 const canonical=code=>aliases[code]||code;
 const labels={REG:'Regular season',WC:'Wild Card',DIV:'Divisional',CON:'Conference championship',SB:'Super Bowl'};
 const schedules=()=>root.RBUNFLEraSchedulePack?.seasons||{};
 const drafts=()=>root.RBUNFLEraDraftPack?.seasons||{};
 const yearOf=s=>Number.isInteger(s?.rbHistoricalStartYear)&&Number.isInteger(s?.year)?s.rbHistoricalStartYear+s.year-1:null;
 function getSchedule(year,team){
  const rows=schedules()[year]||[];
  return rows.filter(g=>!team||canonical(g[3])===canonical(team)||canonical(g[4])===canonical(team)).map(g=>({
   week:g[0],type:g[1],date:g[2],away:g[3],home:g[4],awayScore:g[5],homeScore:g[6],neutral:!!g[7],stadium:g[8]
  }));
 }
 function getDraft(year,team){
  return (drafts()[year]||[]).filter(p=>!team||canonical(p[2])===canonical(team)).map(p=>({
   round:p[0],pick:p[1],team:p[2],name:p[3],position:p[4],college:p[5],age:p[6],sourceId:p[7]
  }));
 }
 function calendar(s){
  const year=yearOf(s);
  if(year==null||year<2021||year>2026)return null;
  const games=getSchedule(year).filter(g=>g.type==='REG');
  const expected=year===2022?271:272;
  if(games.length!==expected)return null;
  const weeks=Array.from({length:18},()=>[]),seen=weeks.map(()=>new Set()),counts=Array(32).fill(0);
  for(const g of games){
   const away=clubs.indexOf(canonical(g.away)),home=clubs.indexOf(canonical(g.home)),w=g.week-1;
   if(!Number.isInteger(w)||w<0||w>=18||away<0||home<0||away===home||seen[w].has(away)||seen[w].has(home))return null;
   seen[w].add(away);seen[w].add(home);counts[away]++;counts[home]++;
   // Native simulation owns the results. Historical scores are never injected.
   const fixture={away,home,a:null,h:null};
   if(g.neutral)fixture.neutral=true;
   weeks[w].push(fixture);
  }
  const allowedShort=year===2022?[clubs.indexOf('BUF'),clubs.indexOf('CIN')]:[];
  if(weeks.some(w=>!w.length)||counts.some((n,i)=>n!==(allowedShort.includes(i)?16:17)))return null;
  return weeks;
 }
 function coverage(year){
  const s=getSchedule(year),d=getDraft(year);
  return {year,regular:s.filter(g=>g.type==='REG').length,postseason:s.filter(g=>g.type!=='REG').length,draft:d.length,
   nativeSchedule:!!calendar({rbHistoricalStartYear:Number(year),year:1})};
 }
 function css(doc){
  if(doc.getElementById('rbe-era-css'))return;
  const style=doc.createElement('style');style.id='rbe-era-css';
  style.textContent='.rbe-era{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;border:0;color:#ebf1ff;background:radial-gradient(ellipse at 12% 8%,#372e68,transparent 52%),linear-gradient(145deg,#0b1328,#12162d 55%,#0a1728);font:14px system-ui,sans-serif;overflow:auto;padding:0}.rbe-era *{box-sizing:border-box}.rbe-era .shell{max-width:1100px;margin:auto;padding:clamp(12px,3vw,32px)}.rbe-era header,.rbe-era .filters{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-bottom:16px}.rbe-era h1{font:clamp(19px,3vw,30px) RBUBoot,monospace;color:#fff;margin:0}.rbe-era button,.rbe-era select{border:2px solid #b9c7de;background:#1a3153;color:white;padding:9px 12px;font:12px RBUBoot,monospace;min-height:40px}.rbe-era button[aria-pressed=true]{background:#f5d589;color:#111b30;border-color:#fff0cf}.rbe-era .filters{justify-content:flex-start}.rbe-era .scroll{overflow:auto;border:2px solid #536784}.rbe-era table{width:100%;border-collapse:collapse;text-align:left;min-width:620px}.rbe-era th,.rbe-era td{padding:9px 12px;border-bottom:1px solid #36415e;white-space:nowrap}.rbe-era th{background:#233851;color:#ffdc90;font-size:12px;position:sticky;top:0}.rbe-era tr:nth-child(even){background:#15213d}.rbe-era .note{color:#c2d2eb;font-size:13px;line-height:1.55}.rbe-era a{color:#ffdf8d}.rbe-era button:focus-visible,.rbe-era select:focus-visible{outline:3px solid #ffdf8d}';
  doc.head.appendChild(style);
 }
 let panel=null;
 function close(){if(!panel)return;const old=panel;panel=null;try{if(old.open)old.close();}catch(_){}old.remove();}
 function open(options={}){
  const doc=root.document;if(!doc?.body||panel)return false;css(doc);
  const h=(tag,t,cls)=>{const e=doc.createElement(tag);if(t!=null)e.textContent=t;if(cls)e.className=cls;return e;};
  const dlg=panel=h('dialog',null,'rbe-era');dlg.setAttribute('aria-label','NFL historical schedules and drafts');
  const shell=h('div',null,'shell');dlg.appendChild(shell);
  const header=h('header');header.appendChild(h('h1','NFL HISTORY ARCHIVE'));const back=h('button','BACK');back.type='button';back.onclick=close;header.appendChild(back);shell.appendChild(header);
  const filters=h('div',null,'filters');shell.appendChild(filters);
  const select=(label,values,value)=>{const l=h('label',label+' '),s=h('select');s.setAttribute('aria-label',label);for(const [id,name] of values){const o=h('option',name);o.value=id;s.appendChild(o);}s.value=String(value);l.appendChild(s);filters.appendChild(l);return s;};
  let view=options.view==='draft'?'draft':'schedule';
  const y=select('Season',Object.keys(schedules()).sort((a,b)=>b-a).map(v=>[v,v]),schedules()[options.year]?options.year:2026);
  const team=select('Team',[['','All teams'],...clubs.map(code=>[code,code])],clubs.includes(canonical(options.team))?canonical(options.team):'');
  const sched=h('button','SCHEDULE');const draft=h('button','DRAFT CLASS');sched.type=draft.type='button';filters.appendChild(sched);filters.appendChild(draft);
  const note=h('p','','note'),wrap=h('div',null,'scroll');shell.appendChild(note);shell.appendChild(wrap);
  const credit=h('p','','note');credit.appendChild(doc.createTextNode('Data: nflverse. Schedule data by Lee Sharpe; draft facts via Pro Football Reference. '));
  const link=h('a','Source and CC BY 4.0 attribution');link.href='https://github.com/nflverse/nflverse-data';link.target='_blank';link.rel='noopener noreferrer';credit.appendChild(link);shell.appendChild(credit);
  function render(){
   const year=Number(y.value),coverageInfo=coverage(year);sched.setAttribute('aria-pressed',String(view==='schedule'));draft.setAttribute('aria-pressed',String(view==='draft'));
   const rows=view==='schedule'?getSchedule(year,team.value):getDraft(year,team.value);
   note.textContent=view==='schedule'?coverageInfo.regular+' regular-season and '+coverageInfo.postseason+' postseason fixtures in source. '+(coverageInfo.nativeSchedule?'Compatible with native 18-week historical franchise calendar.':'Archive only: native season-length differences or incomplete source.')+' Actual past scores shown here never alter your save.':coverageInfo.draft+' historical selections in source. These are reference records, not an injected draft board.';
   wrap.replaceChildren();if(!rows.length){wrap.appendChild(h('p','No matching records in the snapshot.','note'));return;}
   const table=h('table'),head=h('thead'),tr=h('tr');const columns=view==='schedule'?['WEEK','ROUND','DATE','AWAY','HOME','SCORE (A–H)','STADIUM']:['ROUND','PICK','TEAM','PLAYER','POS','COLLEGE','AGE'];
   for(const title of columns){const cell=h('th',title);cell.scope='col';tr.appendChild(cell);}head.appendChild(tr);table.appendChild(head);const body=h('tbody');table.appendChild(body);
   for(const row of rows){
    const t=h('tr'),cells=view==='schedule'?[row.week,labels[row.type],row.date,row.away,row.home,row.awayScore==null||row.homeScore==null?'—':row.awayScore+'–'+row.homeScore,(row.stadium||'—')+(row.neutral?' (neutral)':'')]:[row.round,row.pick,row.team,row.name,row.position,row.college||'—',row.age??'—'];
    for(const value of cells)t.appendChild(h('td',String(value)));body.appendChild(t);
   }
   wrap.appendChild(table);
  }
  y.onchange=team.onchange=render;sched.onclick=()=>{view='schedule';render();};draft.onclick=()=>{view='draft';render();};dlg.addEventListener('cancel',e=>{e.preventDefault();close();});dlg.addEventListener('close',()=>{if(panel===dlg)close();});
  doc.body.appendChild(dlg);try{dlg.showModal();}catch(_){close();return false;}render();return true;
 }
 root.RBUNFLEraData={getSchedule,getDraft,calendar,coverage,yearOf,open,close,clubs:()=>clubs.slice()};
})(window);
