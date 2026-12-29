import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const base=process.argv[2];if(!base)throw Error('Game directory required');
const path=join(base,'js/p9a0289798ef882515d346a1879af006db8bb28842b11994b0e8d2028eeef5aef.js');
let s=readFileSync(path,'utf8');
function replace(old,value){if(s.split(old).length!==2)throw Error('Coach year patch anchor changed: '+old.slice(0,100));s=s.replace(old,value);}
replace("role: '', club: Math.floor(Math.random() * 32), go: go","role: '', year: 2026, alignment:'season', fantasy:false, club: Math.floor(Math.random() * 32), go: go");
replace("    h += lines(pick.side === 'nfl' ? 'COLLEGE KEEPS PLAYING BEHIND YOU AND FEEDS YOUR DRAFT.|JOBS ON BOTH SIDES OPEN UP EVERY OFFSEASON.' :\n      'THE NFL KEEPS PLAYING BEHIND YOU AND DRAFTS YOUR PLAYERS.|JOBS ON BOTH SIDES OPEN UP EVERY OFFSEASON.', 28, 184, 424, true);",`    var nfl=pick.side==='nfl', selectStyle=';box-sizing:border-box;font-family:inherit;font-size:'+gp(8)+';padding:0 '+gp(4)+';color:#fff;background:#192643;border:1px solid #82a5cb;border-radius:'+gp(2);
    var years=nfl?(root.RBUNFLHistory?.years()||[]):(root.RBUCoachRosterPreview?.years()||[]);
    h+='<label style="'+at(18,184,30,14)+';font-size:'+gp(7)+'">YEAR</label>';
    h+='<select aria-label="Choose coaching start year" data-rbu-year style="'+at(47,178,153,23)+selectStyle+'">'+
      [2026,...years.slice().reverse()].map(function(y){return '<option value="'+y+'"'+(pick.year===y?' selected':'')+'>'+y+(y===2026?' CURRENT':' ROSTER PREVIEW')+'</option>';}).join('')+'</select>';
    var matched=pick.year>=2009&&pick.year<=2023;
    var options=nfl?[['standard','Team rosters'],['draft','Fantasy draft']]:[['season',matched?pick.year+' era':'Modern (default)'],['modern','Modern'],['2009','2009 era'],['2011','2011 era'],['2012','2012 era'],['2013','2013 era'],['2014','2014 era'],['2023','2023 era']];
    var mode=nfl?(pick.fantasy?'draft':'standard'):pick.alignment;
    h+='<label style="'+at(204,184,82,14)+';font-size:'+gp(7)+'">'+(nfl?'ROSTERS':'ALIGNMENT')+'</label>';
    h+='<select aria-label="'+(nfl?'NFL roster setup':'Conference alignment')+'" data-rbe-format style="'+at(284,178,170,23)+selectStyle+'">'+
      options.map(function(o){return '<option value="'+o[0]+'"'+(o[0]===mode?' selected':'')+'>'+o[1].toUpperCase()+'</option>';}).join('')+'</select>';
    var detail=nfl?(pick.fantasy?'32 CLUBS / 24 ROUNDS / SNAKE DRAFT':'32 CLUBS / ORIGINAL LINEUPS'):
      (mode==='modern'||mode==='season'&&!matched?'MODERN LEAGUES':'ERA SEC, BIG 12, BIG TEN, ACC + PAC');
    h+=lines(detail,24,205,432,true);
    var eraInfo=(!nfl&&pick.year!==2026)?root.RBUCoachEras?.profile?.(pick.year):null;
    var cover=pick.year===2026?'CURRENT ROSTERS':nfl?'ESTIMATED RATINGS / MODERN RULES':
      (root.RBUCoachRosterPreview?.count(pick.year)||0)+' IMPORTS / '+(eraInfo?eraInfo.postseasonFormat.label+' / '+(eraInfo.overtime.alternatingTwoPointFrom?'2-PT TRIES FROM '+eraInfo.overtime.alternatingTwoPointFrom+'OT':'2-PT FROM '+eraInfo.overtime.mandatoryTwoPointFrom+'OT'):'MODERN PLAYOFFS')+'|ROSTER PREVIEW / OTHER SCHOOLS USE DEFAULTS';
    h+=lines(cover,44,236,307,true);`);
replace("available(pick.side, pick.role) ? '' : 'rbc-ui-off');","available(pick.side, pick.role) && (pick.year===2026 || ((pick.side==='college'?root.RBUCoachRosterPreview?.years():root.RBUNFLHistory?.years())?.includes(pick.year))) ? '' : 'rbc-ui-off');");
replace("      page.addEventListener('click', function (e) {","      page.addEventListener('change', function(e){if(pick&&e.target.matches('[data-rbe-format]')){if(pick.side==='nfl')pick.fantasy=e.target.value==='draft';else pick.alignment=e.target.value;render();page.querySelector('[data-rbe-format]')?.focus();}else if(pick && e.target.matches('[data-rbu-year]')){pick.year=Number(e.target.value);render();page.querySelector('[data-rbu-year]')?.focus();}});\n      page.addEventListener('click', function (e) {");
replace("        if (act === 'go') {","        if (act === 'go') {\n          if(pick.year!==2026 && (!(pick.side==='college'?root.RBUCoachRosterPreview?.years():root.RBUNFLHistory?.years())?.includes(pick.year)))return;");
replace("if (act === 'side') { pick.side = v; if (!available(v, pick.role)) pick.role = ''; }","if (act === 'side') { pick.side = v; if(pick.year!==2026&&!(v==='college'?root.RBUCoachRosterPreview?.years():root.RBUNFLHistory?.years())?.includes(pick.year))pick.year=2026; if (!available(v, pick.role)) pick.role = ''; }");
replace("keep({slot: p.slot, side: p.side, role: p.role, club: p.club});","keep({slot: p.slot, side: p.side, role: p.role, club: p.club, year:p.year, alignment:p.alignment, fantasy:p.side==='nfl'&&p.fantasy});");
replace("saved = {side: p.side, role: p.role};","saved = {side: p.side, role: p.role, year:(p.side==='college'?root.RBUCoachRosterPreview?.years():root.RBUNFLHistory?.years())?.includes(p.year)?p.year:2026};");
replace("if (v && SIDES[v.side]) saved = {side: v.side, role: ROLES[v.role] ? v.role : ''};","if (v && SIDES[v.side]) saved = {side: v.side, role: ROLES[v.role] ? v.role : '', year:Number.isInteger(v.year)&&v.year>=1998&&v.year<=2026?v.year:2026};");
replace("saved: function () { return saved ? {side: saved.side, role: saved.role} : null; }","historicalYear: function () { var p=pending();return p?(p.year||2026):saved?(saved.year||2026):2026; },\n    saved: function () { return saved ? {side: saved.side, role: saved.role,year:saved.year||2026} : null; }");
replace("if (p.side === 'nfl') return {id: 'NFL', club: p.club, role: p.role};", "if (p.side === 'nfl') return {id: 'NFL', club: p.club, role: p.role, fantasy:p.fantasy===true};");
replace('    keep(null);','    root.RBEAlign?.apply(ctx.master,p);\n    keep(null);');
replace('    if (!pending()) return;', '    if (!pending()) return;\n    root.RBEAlign?.apply(R.master(),pending());');
replace('    enabled: enabled,','    applyOpening: function(m,building){root.RBEAlign?.apply(m,pending(),building);},\n    enabled: enabled,');
writeFileSync(path,s);
await import('./patch-coach-tools.mjs');

