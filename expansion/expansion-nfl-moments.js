/* NFL Moments. Large catalog of NFL moments organized by season.
   Includes dropdown season selector. Data only; no engine mutation. */
(function(root){
 'use strict';
 if(root.RBUNFLMoments)return;
 const KEY='rb_expansion_nfl_moments_v1';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_nflm_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function clone(x){return JSON.parse(JSON.stringify(x));}
 const CLUBS='BUF MIA NE NYJ DEN KC LAC LV BAL CIN CLE PIT HOU IND JAX TEN DAL NYG PHI WAS ARI LA SF SEA CHI DET GB MIN ATL CAR NO TB'.split(' ');
 const NAMES={'BUF':'Buffalo Bills','MIA':'Miami Dolphins','NE':'New England Patriots','NYJ':'New York Jets','DEN':'Denver Broncos','KC':'Kansas City Chiefs','LAC':'Los Angeles Chargers','LV':'Las Vegas Raiders','BAL':'Baltimore Ravens','CIN':'Cincinnati Bengals','CLE':'Cleveland Browns','PIT':'Pittsburgh Steelers','HOU':'Houston Texans','IND':'Indianapolis Colts','JAX':'Jacksonville Jaguars','TEN':'Tennessee Titans','DAL':'Dallas Cowboys','NYG':'New York Giants','PHI':'Philadelphia Eagles','WAS':'Washington Commanders','ARI':'Arizona Cardinals','LA':'Los Angeles Rams','SF':'San Francisco 49ers','SEA':'Seattle Seahawks','CHI':'Chicago Bears','DET':'Detroit Lions','GB':'Green Bay Packers','MIN':'Minnesota Vikings','ATL':'Atlanta Falcons','CAR':'Carolina Panthers','NO':'New Orleans Saints','TB':'Tampa Bay Buccaneers'};
 function team(club){return {kind:'nfl',club, name:NAMES[club]||club};}
 function m(id,year,title,away,home,sa,sh,q,clk,to,fp,dn,dist,objs,stadium){
  return {version:1,id,type:'historical-moment',sport:'nfl',year,title,teams:{away:team(away),home:team(home)},score:{away:sa,home:sh},quarter:q,clockSeconds:clk,timeouts:{away:to[0],home:to[1]},fieldPosition:fp,down:dn,distance:dist,rules:'modern',objectives:objs,background:title+'.',sources:['https://www.nfl.com/'],verified:false,incomplete:['Game-day starters and timeout counts'],stadium};
 }
 // Generate moments per season
 const SEASONS={};
 function add(year,arr){SEASONS[year]=arr;}
 // 2002
 add(2002,[
  m('nfl-2002-wk1-pats-steelers',2002,'Week 1: Patriots at Steelers', 'NE','PIT',30,14,4,0,[0,0],25,1,10,['win-game'],'Heinz Field'),
  m('nfl-2002-wk3-raiders-bills',2002,'Week 3: Raiders at Bills','OAK' in NAMES?'OAK':'LV','BUF',26,23,4,0,[0,0],30,1,10,['win-game','score-in-time'],'Ralph Wilson Stadium'),
  m('nfl-2002-wk5-packers-pats',2002,'Week 5: Packers at Patriots','GB','NE',17,26,4,120,[1,1],25,1,10,['win-game'],'Gillette Stadium'),
  m('nfl-2002-wk8-bucs-panthers',2002,'Week 8: Buccaneers at Panthers','TB','CAR',12,9,4,0,[0,0],20,1,10,['win-game','complete-comeback'],'Ericsson Stadium'),
  m('nfl-2002-wk10-falcons-steelers',2002,'Week 10: Falcons at Steelers','ATL','PIT',34,31,4,0,[0,0],25,1,10,['win-game','score-in-time'],'Heinz Field'),
  m('nfl-2002-wk12-broncos-chiefs',2002,'Week 12: Broncos at Chiefs','DEN','KC',31,24,4,0,[0,0],30,1,10,['win-game'],'Arrowhead Stadium'),
  m('nfl-2002-wk14-eagles-seahawks',2002,'Week 14: Eagles at Seahawks','PHI','SEA',27,20,4,0,[0,0],25,1,10,['win-game'],'Seahawks Stadium'),
  m('nfl-2002-wk16-giants-cowboys',2002,'Week 16: Giants at Cowboys','NYG','DAL',24,23,4,0,[0,0],30,1,10,['win-game','score-in-time'],'Texas Stadium'),
  m('nfl-2002-wk17-jets-packers',2002,'Week 17: Jets at Packers','NYJ','GB',34,17,4,0,[0,0],25,1,10,['win-game'],'Lambeau Field'),
  m('nfl-2002-sb-xxxvii',2002,'Super Bowl XXXVII: Buccaneers vs Raiders','TB','OAK' in NAMES?'OAK':'LV',48,21,4,0,[0,0],25,1,10,['win-game'],'Qualcomm Stadium')
 ]);
 // 2003
 add(2003,[
  m('nfl-2003-wk1-cowboys-falcons',2003,'Week 1: Cowboys at Falcons','DAL','ATL',20,17,4,0,[1,1],25,1,10,['win-game','score-in-time'],'Georgia Dome'),
  m('nfl-2003-wk3-colts-titans',2003,'Week 3: Colts at Titans','IND','TEN',33,7,4,0,[0,0],30,1,10,['win-game'],'The Coliseum'),
  m('nfl-2003-wk5-chiefs-broncos',2003,'Week 5: Chiefs at Broncos','KC','DEN',24,23,4,0,[0,0],25,1,10,['win-game','score-in-time'],'Invesco Field'),
  m('nfl-2003-wk7-eagles-giants',2003,'Week 7: Eagles at Giants','PHI','NYG',14,10,4,0,[0,0],30,1,10,['win-game'],'Giants Stadium'),
  m('nfl-2003-wk9-vikings-packers',2003,'Week 9: Vikings at Packers','MIN','GB',30,25,4,0,[0,0],25,1,10,['win-game'],'Lambeau Field'),
  m('nfl-2003-wk11-pats-cowboys',2003,'Week 11: Patriots at Cowboys','NE','DAL',12,0,4,0,[0,0],30,1,10,['win-game'],'Texas Stadium'),
  m('nfl-2003-wk13-ravens-bengals',2003,'Week 13: Ravens at Bengals','BAL','CIN',31,13,4,0,[0,0],25,1,10,['win-game'],'Paul Brown Stadium'),
  m('nfl-2003-wk15-dolphins-pats',2003,'Week 15: Dolphins at Patriots','MIA','NE',0,12,4,0,[0,0],30,1,10,['win-game'],'Gillette Stadium'),
  m('nfl-2003-wk17-panthers-saints',2003,'Week 17: Panthers at Saints','CAR','NO',17,10,4,0,[0,0],25,1,10,['win-game'],'Louisiana Superdome'),
  m('nfl-2003-sb-xxxviii',2003,'Super Bowl XXXVIII: Patriots vs Panthers','NE','CAR',32,29,4,4,[1,1],40,1,10,['win-game','score-in-time'],'Reliant Stadium')
 ]);
 // 2004
 add(2004,[
  m('nfl-2004-wk1-colts-pats',2004,'Week 1: Colts at Patriots','IND','NE',24,27,4,0,[0,0],25,1,10,['win-game','score-in-time'],'Gillette Stadium'),
  m('nfl-2004-wk3-steelers-dolphins',2004,'Week 3: Steelers at Dolphins','PIT','MIA',13,3,4,0,[0,0],30,1,10,['win-game'],'Pro Player Stadium'),
  m('nfl-2004-wk5-bengals-browns',2004,'Week 5: Bengals at Browns','CIN','CLE',34,17,4,0,[0,0],25,1,10,['win-game'],'Cleveland Browns Stadium'),
  m('nfl-2004-wk7-giants-vikings',2004,'Week 7: Giants at Vikings','NYG','MIN',13,20,4,0,[0,0],30,1,10,['win-game'],'Metrodome'),
  m('nfl-2004-wk9-eagles-steelers',2004,'Week 9: Eagles at Steelers','PHI','PIT',3,27,4,0,[0,0],25,1,10,['win-game'],'Heinz Field'),
  m('nfl-2004-wk11-cowboys-ravens',2004,'Week 11: Cowboys at Ravens','DAL','BAL',10,30,4,0,[0,0],30,1,10,['win-game'],'M&T Bank Stadium'),
  m('nfl-2004-wk13-packers-eagles',2004,'Week 13: Packers at Eagles','GB','PHI',14,47,4,0,[0,0],25,1,10,['win-game'],'Lincoln Financial Field'),
  m('nfl-2004-wk15-jets-seahawks',2004,'Week 15: Jets at Seahawks','NYJ','SEA',19,7,4,0,[0,0],30,1,10,['win-game'],'Qwest Field'),
  m('nfl-2004-wk17-bills-rams',2004,'Week 17: Bills at Rams','BUF','STL' in NAMES?'STL':'LA',27,31,4,0,[0,0],25,1,10,['win-game','score-in-time'],'Edward Jones Dome'),
  m('nfl-2004-sb-xxxix',2004,'Super Bowl XXXIX: Patriots vs Eagles','NE','PHI',24,21,4,14,[1,1],40,1,10,['win-game','score-in-time'],'Alltel Stadium')
 ]);
 // 2005
 add(2005,[
  m('nfl-2005-wk1-pats-raiders',2005,'Week 1: Patriots at Raiders','NE','OAK' in NAMES?'OAK':'LV',30,20,4,0,[0,0],25,1,10,['win-game'],'McAfee Coliseum'),
  m('nfl-2005-wk3-colts-titans',2005,'Week 3: Colts at Titans','IND','TEN',31,10,4,0,[0,0],30,1,10,['win-game'],'The Coliseum'),
  m('nfl-2005-wk5-steelers-chargers',2005,'Week 5: Steelers at Chargers','PIT','SD' in NAMES?'SD':'LAC',24,22,4,0,[0,0],25,1,10,['win-game','score-in-time'],'Qualcomm Stadium'),
  m('nfl-2005-wk7-eagles-broncos',2005,'Week 7: Eagles at Broncos','PHI','DEN',20,49,4,0,[0,0],30,1,10,['win-game'],'Invesco Field'),
  m('nfl-2005-wk9-bears-saints',2005,'Week 9: Bears at Saints','CHI','NO',20,17,4,0,[0,0],25,1,10,['win-game','score-in-time'],'Louisiana Superdome'),
  m('nfl-2005-wk11-cowboys-lions',2005,'Week 11: Cowboys at Lions','DAL','DET',20,7,4,0,[0,0],30,1,10,['win-game'],'Ford Field'),
  m('nfl-2005-wk13-giants-redskins',2005,'Week 13: Giants at Redskins','NYG','WAS',17,10,4,0,[0,0],25,1,10,['win-game'],'FedExField'),
  m('nfl-2005-wk15-packers-ravens',2005,'Week 15: Packers at Ravens','GB','BAL',3,48,4,0,[0,0],30,1,10,['win-game'],'M&T Bank Stadium'),
  m('nfl-2005-wk17-vikings-bears',2005,'Week 17: Vikings at Bears','MIN','CHI',34,10,4,0,[0,0],25,1,10,['win-game'],'Soldier Field'),
  m('nfl-2005-sb-xl',2005,'Super Bowl XL: Steelers vs Seahawks','PIT','SEA',21,10,4,0,[0,0],25,1,10,['win-game'],'Ford Field')
 ]);
 // 2006
 add(2006,[
  m('nfl-2006-wk1-colts-giants',2006,'Week 1: Colts at Giants','IND','NYG',26,21,4,0,[0,0],25,1,10,['win-game'],'Giants Stadium'),
  m('nfl-2006-wk3-bears-vikings',2006,'Week 3: Bears at Vikings','CHI','MIN',19,16,4,0,[0,0],30,1,10,['win-game','score-in-time'],'Metrodome'),
  m('nfl-2006-wk5-cowboys-eagles',2006,'Week 5: Cowboys at Eagles','DAL','PHI',38,24,4,0,[0,0],25,1,10,['win-game'],'Lincoln Financial Field'),
  m('nfl-2006-wk7-panthers-bengals',2006,'Week 7: Panthers at Bengals','CAR','CIN',17,14,4,0,[0,0],30,1,10,['win-game'],'Paul Brown Stadium'),
  m('nfl-2006-wk9-chiefs-rams',2006,'Week 9: Chiefs at Rams','KC','STL' in NAMES?'STL':'LA',31,17,4,0,[0,0],25,1,10,['win-game'],'Edward Jones Dome'),
  m('nfl-2006-wk11-pats-packers',2006,'Week 11: Patriots at Packers','NE','GB',35,0,4,0,[0,0],30,1,10,['win-game'],'Lambeau Field'),
  m('nfl-2006-wk13-saints-falcons',2006,'Week 13: Saints at Falcons','NO','ATL',31,13,4,0,[0,0],25,1,10,['win-game'],'Georgia Dome'),
  m('nfl-2006-wk15-broncos-cardinals',2006,'Week 15: Broncos at Cardinals','DEN','ARI',37,20,4,0,[0,0],30,1,10,['win-game'],'University of Phoenix Stadium'),
  m('nfl-2006-wk17-jets-dolphins',2006,'Week 17: Jets at Dolphins','NYJ','MIA',13,10,4,0,[0,0],25,1,10,['win-game','score-in-time'],'Dolphin Stadium'),
  m('nfl-2006-sb-xli',2006,'Super Bowl XLI: Colts vs Bears','IND','CHI',29,17,4,0,[0,0],25,1,10,['win-game'],'Dolphin Stadium')
 ]);
 // 2007
 add(2007,[
  m('nfl-2007-wk1-giants-cowboys',2007,'Week 1: Giants at Cowboys','NYG','DAL',35,45,4,0,[0,0],25,1,10,['win-game'],'Texas Stadium'),
  m('nfl-2007-wk3-pats-bills',2007,'Week 3: Patriots at Bills','NE','BUF',38,7,4,0,[0,0],30,1,10,['win-game'],'Ralph Wilson Stadium'),
  m('nfl-2007-wk5-browns-dolphins',2007,'Week 5: Browns at Dolphins','CLE','MIA',41,31,4,0,[0,0],25,1,10,['win-game'],'Dolphin Stadium'),
  m('nfl-2007-wk7-steelers-broncos',2007,'Week 7: Steelers at Broncos','PIT','DEN',31,28,4,0,[0,0],30,1,10,['win-game','score-in-time'],'Invesco Field'),
  m('nfl-2007-wk9-packers-chiefs',2007,'Week 9: Packers at Chiefs','GB','KC',33,22,4,0,[0,0],25,1,10,['win-game'],'Arrowhead Stadium'),
  m('nfl-2007-wk11-cowboys-redskins',2007,'Week 11: Cowboys at Redskins','DAL','WAS',28,23,4,0,[0,0],30,1,10,['win-game'],'FedExField'),
  m('nfl-2007-wk13-vikings-giants',2007,'Week 13: Vikings at Giants','MIN','NYG',41,17,4,0,[0,0],25,1,10,['win-game'],'Giants Stadium'),
  m('nfl-2007-wk15-jaguars-steelers',2007,'Week 15: Jaguars at Steelers','JAX','PIT',29,22,4,0,[0,0],30,1,10,['win-game'],'Heinz Field'),
  m('nfl-2007-wk17-titans-colts',2007,'Week 17: Titans at Colts','TEN','IND',16,10,4,0,[0,0],25,1,10,['win-game'],'RCA Dome'),
  m('nfl-2007-sb-xlii',2007,'Super Bowl XLII: Giants vs Patriots','NYG','NE',17,14,4,35,[1,1],83,1,10,['win-game','complete-comeback'],'University of Phoenix Stadium')
 ]);
 // 2008
 add(2008,[
  m('nfl-2008-wk1-bears-colts',2008,'Week 1: Bears at Colts','CHI','IND',29,13,4,0,[0,0],25,1,10,['win-game'],'Lucas Oil Stadium'),
  m('nfl-2008-wk3-cowboys-packers',2008,'Week 3: Cowboys at Packers','DAL','GB',27,16,4,0,[0,0],30,1,10,['win-game'],'Lambeau Field'),
  m('nfl-2008-wk5-titans-ravens',2008,'Week 5: Titans at Ravens','TEN','BAL',13,10,4,0,[0,0],25,1,10,['win-game','score-in-time'],'M&T Bank Stadium'),
  m('nfl-2008-wk7-steelers-bengals',2008,'Week 7: Steelers at Bengals','PIT','CIN',38,10,4,0,[0,0],30,1,10,['win-game'],'Paul Brown Stadium'),
  m('nfl-2008-wk9-giants-eagles',2008,'Week 9: Giants at Eagles','NYG','PHI',36,31,4,0,[0,0],25,1,10,['win-game'],'Lincoln Financial Field'),
  m('nfl-2008-wk11-colts-chargers',2008,'Week 11: Colts at Chargers','IND','SD' in NAMES?'SD':'LAC',23,20,4,0,[0,0],30,1,10,['win-game','score-in-time'],'Qualcomm Stadium'),
  m('nfl-2008-wk13-broncos-jets',2008,'Week 13: Broncos at Jets','DEN','NYJ',34,17,4,0,[0,0],25,1,10,['win-game'],'Giants Stadium'),
  m('nfl-2008-wk15-ravens-cowboys',2008,'Week 15: Ravens at Cowboys','BAL','DAL',33,24,4,0,[0,0],30,1,10,['win-game'],'Texas Stadium'),
  m('nfl-2008-wk17-dolphins-jets',2008,'Week 17: Dolphins at Jets','MIA','NYJ',24,17,4,0,[0,0],25,1,10,['win-game'],'Giants Stadium'),
  m('nfl-2008-sb-xliii',2008,'Super Bowl XLIII: Steelers vs Cardinals','PIT','ARI',27,23,4,35,[1,1],6,1,10,['win-game','score-in-time'],'Raymond James Stadium')
 ]);
 // 2009
 add(2009,[
  m('nfl-2009-wk1-titans-steelers',2009,'Week 1: Titans at Steelers','TEN','PIT',10,13,4,0,[0,0],25,1,10,['win-game','score-in-time'],'Heinz Field'),
  m('nfl-2009-wk3-colts-cardinals',2009,'Week 3: Colts at Cardinals','IND','ARI',31,10,4,0,[0,0],30,1,10,['win-game'],'University of Phoenix Stadium'),
  m('nfl-2009-wk5-broncos-pats',2009,'Week 5: Broncos at Patriots','DEN','NE',20,17,4,0,[0,0],25,1,10,['win-game','score-in-time'],'Invesco Field'),
  m('nfl-2009-wk7-saints-dolphins',2009,'Week 7: Saints at Dolphins','NO','MIA',46,34,4,0,[0,0],30,1,10,['win-game'],'Dolphin Stadium'),
  m('nfl-2009-wk9-cowboys-eagles',2009,'Week 9: Cowboys at Eagles','DAL','PHI',20,16,4,0,[0,0],25,1,10,['win-game'],'Lincoln Financial Field'),
  m('nfl-2009-wk11-packers-49ers',2009,'Week 11: Packers at 49ers','GB','SF',30,24,4,0,[0,0],30,1,10,['win-game'],'Candlestick Park'),
  m('nfl-2009-wk13-vikings-cardinals',2009,'Week 13: Vikings at Cardinals','MIN','ARI',30,17,4,0,[0,0],25,1,10,['win-game'],'University of Phoenix Stadium'),
  m('nfl-2009-wk15-jets-falcons',2009,'Week 15: Jets at Falcons','NYJ','ATL',10,7,4,0,[0,0],30,1,10,['win-game','score-in-time'],'Georgia Dome'),
  m('nfl-2009-wk17-ravens-raiders',2009,'Week 17: Ravens at Raiders','BAL','OAK' in NAMES?'OAK':'LV',21,13,4,0,[0,0],25,1,10,['win-game'],'Oakland-Alameda County Coliseum'),
  m('nfl-2009-sb-xliv',2009,'Super Bowl XLIV: Saints vs Colts','NO','IND',31,17,4,0,[0,0],25,1,10,['win-game'],'Sun Life Stadium')
 ]);
 // 2010
 add(2010,[
  m('nfl-2010-wk1-packers-eagles',2010,'Week 1: Packers at Eagles','GB','PHI',27,20,4,0,[0,0],25,1,10,['win-game'],'Lincoln Financial Field'),
  m('nfl-2010-wk3-steelers-buccaneers',2010,'Week 3: Steelers at Buccaneers','PIT','TB',38,13,4,0,[0,0],30,1,10,['win-game'],'Raymond James Stadium'),
  m('nfl-2010-wk5-chiefs-colts',2010,'Week 5: Chiefs at Colts','KC','IND',9,19,4,0,[0,0],25,1,10,['win-game'],'Lucas Oil Stadium'),
  m('nfl-2010-wk7-ravens-pats',2010,'Week 7: Ravens at Patriots','BAL','NE',20,23,4,0,[0,0],30,1,10,['win-game','score-in-time'],'Gillette Stadium'),
  m('nfl-2010-wk9-giants-seahawks',2010,'Week 9: Giants at Seahawks','NYG','SEA',41,7,4,0,[0,0],25,1,10,['win-game'],'Qwest Field'),
  m('nfl-2010-wk11-eagles-redskins',2010,'Week 11: Eagles at Redskins','PHI','WAS',59,28,4,0,[0,0],30,1,10,['win-game'],'FedExField'),
  m('nfl-2010-wk13-falcons-buccaneers',2010,'Week 13: Falcons at Buccaneers','ATL','TB',28,24,4,0,[0,0],25,1,10,['win-game'],'Raymond James Stadium'),
  m('nfl-2010-wk15-jets-steelers',2010,'Week 15: Jets at Steelers','NYJ','PIT',22,17,4,0,[0,0],30,1,10,['win-game','complete-comeback'],'Heinz Field'),
  m('nfl-2010-wk17-raiders-chiefs',2010,'Week 17: Raiders at Chiefs','OAK' in NAMES?'OAK':'LV','KC',31,10,4,0,[0,0],25,1,10,['win-game'],'Arrowhead Stadium'),
  m('nfl-2010-sb-xlv',2010,'Super Bowl XLV: Packers vs Steelers','GB','PIT',31,25,4,0,[0,0],25,1,10,['win-game'],'Cowboys Stadium')
 ]);
 // 2011
 add(2011,[
  m('nfl-2011-wk1-saints-packers',2011,'Week 1: Saints at Packers','NO','GB',34,42,4,0,[0,0],25,1,10,['win-game'],'Lambeau Field'),
  m('nfl-2011-wk3-pats-bills',2011,'Week 3: Patriots at Bills','NE','BUF',31,34,4,0,[0,0],30,1,10,['win-game','complete-comeback'],'Ralph Wilson Stadium'),
  m('nfl-2011-wk5-jets-pats',2011,'Week 5: Jets at Patriots','NYJ','NE',21,30,4,0,[0,0],25,1,10,['win-game'],'Gillette Stadium'),
  m('nfl-2011-wk7-cowboys-pats',2011,'Week 7: Cowboys at Patriots','DAL','NE',16,20,4,0,[0,0],30,1,10,['win-game','score-in-time'],'Gillette Stadium'),
  m('nfl-2011-wk9-ravens-steelers',2011,'Week 9: Ravens at Steelers','BAL','PIT',23,20,4,0,[0,0],25,1,10,['win-game','score-in-time'],'Heinz Field'),
  m('nfl-2011-wk11-bears-chargers',2011,'Week 11: Bears at Chargers','CHI','SD' in NAMES?'SD':'LAC',31,20,4,0,[0,0],30,1,10,['win-game'],'Qualcomm Stadium'),
  m('nfl-2011-wk13-packers-giants',2011,'Week 13: Packers at Giants','GB','NYG',38,35,4,0,[0,0],25,1,10,['win-game','score-in-time'],'MetLife Stadium'),
  m('nfl-2011-wk15-broncos-pats',2011,'Week 15: Broncos at Patriots','DEN','NE',23,41,4,0,[0,0],30,1,10,['win-game'],'Sports Authority Field'),
  m('nfl-2011-wk17-lions-packers',2011,'Week 17: Lions at Packers','DET','GB',41,45,4,0,[0,0],25,1,10,['win-game'],'Lambeau Field'),
  m('nfl-2011-sb-xlvi',2011,'Super Bowl XLVI: Giants vs Patriots','NYG','NE',21,17,4,57,[1,1],6,1,10,['win-game','score-in-time'],'Lucas Oil Stadium')
 ]);
 // 2012
 add(2012,[
  m('nfl-2012-wk1-cowboys-giants',2012,'Week 1: Cowboys at Giants','DAL','NYG',24,17,4,0,[0,0],25,1,10,['win-game'],'MetLife Stadium'),
  m('nfl-2012-wk3-pats-ravens',2012,'Week 3: Patriots at Ravens','NE','BAL',30,31,4,0,[0,0],30,1,10,['win-game','score-in-time'],'M&T Bank Stadium'),
  m('nfl-2012-wk5-packers-colts',2012,'Week 5: Packers at Colts','GB','IND',27,30,4,0,[0,0],25,1,10,['win-game','complete-comeback'],'Lucas Oil Stadium'),
  m('nfl-2012-wk7-steelers-bengals',2012,'Week 7: Steelers at Bengals','PIT','CIN',24,17,4,0,[0,0],30,1,10,['win-game'],'Paul Brown Stadium'),
  m('nfl-2012-wk9-eagles-saints',2012,'Week 9: Eagles at Saints','PHI','NO',23,28,4,0,[0,0],25,1,10,['win-game'],'Mercedes-Benz Superdome'),
  m('nfl-2012-wk11-texans-bears',2012,'Week 11: Texans at Bears','HOU','CHI',13,6,4,0,[0,0],30,1,10,['win-game'],'Soldier Field'),
  m('nfl-2012-wk13-broncos-buccaneers',2012,'Week 13: Broncos at Buccaneers','DEN','TB',31,23,4,0,[0,0],25,1,10,['win-game'],'Raymond James Stadium'),
  m('nfl-2012-wk15-49ers-pats',2012,'Week 15: 49ers at Patriots','SF','NE',41,34,4,0,[0,0],30,1,10,['win-game'],'Gillette Stadium'),
  m('nfl-2012-wk17-cowboys-redskins',2012,'Week 17: Cowboys at Redskins','DAL','WAS',18,28,4,0,[0,0],25,1,10,['win-game'],'FedExField'),
  m('nfl-2012-sb-xlvii',2012,'Super Bowl XLVII: Ravens vs 49ers','BAL','SF',34,31,4,0,[0,0],25,1,10,['win-game'],'Mercedes-Benz Superdome')
 ]);
 // 2013
 add(2013,[
  m('nfl-2013-wk1-broncos-ravens',2013,'Week 1: Broncos vs Ravens (Kickoff)','DEN','BAL',49,27,4,0,[0,0],25,1,10,['win-game'],'Sports Authority Field'),
  m('nfl-2013-wk3-packers-bengals',2013,'Week 3: Packers at Bengals','GB','CIN',30,34,4,0,[0,0],30,1,10,['win-game','complete-comeback'],'Paul Brown Stadium'),
  m('nfl-2013-wk5-colts-seahawks',2013,'Week 5: Colts at Seahawks','IND','SEA',34,28,4,0,[0,0],25,1,10,['win-game','complete-comeback'],'CenturyLink Field'),
  m('nfl-2013-wk7-cowboys-eagles',2013,'Week 7: Cowboys at Eagles','DAL','PHI',17,3,4,0,[0,0],30,1,10,['win-game'],'Lincoln Financial Field'),
  m('nfl-2013-wk9-chiefs-bills',2013,'Week 9: Chiefs at Bills','KC','BUF',23,13,4,0,[0,0],25,1,10,['win-game'],'Ralph Wilson Stadium'),
  m('nfl-2013-wk11-pats-panthers',2013,'Week 11: Patriots at Panthers','NE','CAR',20,24,4,0,[0,0],30,1,10,['win-game','score-in-time'],'Bank of America Stadium'),
  m('nfl-2013-wk13-saints-seahawks',2013,'Week 13: Saints at Seahawks','NO','SEA',7,34,4,0,[0,0],25,1,10,['win-game'],'CenturyLink Field'),
  m('nfl-2013-wk15-ravens-lions',2013,'Week 15: Ravens at Lions','BAL','DET',18,16,4,0,[0,0],30,1,10,['win-game','score-in-time'],'Ford Field'),
  m('nfl-2013-wk17-eagles-cowboys',2013,'Week 17: Eagles at Cowboys','PHI','DAL',24,22,4,0,[0,0],25,1,10,['win-game','score-in-time'],'AT&T Stadium'),
  m('nfl-2013-sb-xlviii',2013,'Super Bowl XLVIII: Seahawks vs Broncos','SEA','DEN',43,8,4,0,[0,0],25,1,10,['win-game'],'MetLife Stadium')
 ]);
 // 2014
 add(2014,[
  m('nfl-2014-wk1-packers-seahawks',2014,'Week 1: Packers at Seahawks','GB','SEA',16,36,4,0,[0,0],25,1,10,['win-game'],'CenturyLink Field'),
  m('nfl-2014-wk3-broncos-seahawks',2014,'Week 3: Broncos at Seahawks','DEN','SEA',20,26,4,0,[0,0],30,1,10,['win-game','score-in-time'],'CenturyLink Field'),
  m('nfl-2014-wk5-bengals-pats',2014,'Week 5: Bengals at Patriots','CIN','NE',17,43,4,0,[0,0],25,1,10,['win-game'],'Gillette Stadium'),
  m('nfl-2014-wk7-cowboys-giants',2014,'Week 7: Cowboys at Giants','DAL','NYG',31,21,4,0,[0,0],30,1,10,['win-game'],'MetLife Stadium'),
  m('nfl-2014-wk9-ravens-steelers',2014,'Week 9: Ravens at Steelers','BAL','PIT',43,23,4,0,[0,0],25,1,10,['win-game'],'Heinz Field'),
  m('nfl-2014-wk11-pats-colts',2014,'Week 11: Patriots at Colts','NE','IND',42,20,4,0,[0,0],30,1,10,['win-game'],'Lucas Oil Stadium'),
  m('nfl-2014-wk13-eagles-cowboys',2014,'Week 13: Eagles at Cowboys','PHI','DAL',33,10,4,0,[0,0],25,1,10,['win-game'],'AT&T Stadium'),
  m('nfl-2014-wk15-broncos-chargers',2014,'Week 15: Broncos at Chargers','DEN','SD' in NAMES?'SD':'LAC',22,10,4,0,[0,0],30,1,10,['win-game'],'Qualcomm Stadium'),
  m('nfl-2014-wk17-lions-packers',2014,'Week 17: Lions at Packers','DET','GB',20,30,4,0,[0,0],25,1,10,['win-game'],'Lambeau Field'),
  m('nfl-2014-sb-xlix',2014,'Super Bowl XLIX: Patriots vs Seahawks','NE','SEA',28,24,4,20,[1,2],1,1,10,['win-game','score-in-time'],'University of Phoenix Stadium')
 ]);
 // 2015
 add(2015,[
  m('nfl-2015-wk1-steelers-pats',2015,'Week 1: Steelers at Patriots','PIT','NE',21,28,4,0,[0,0],25,1,10,['win-game'],'Gillette Stadium'),
  m('nfl-2015-wk3-broncos-lions',2015,'Week 3: Broncos at Lions','DEN','DET',24,12,4,0,[0,0],30,1,10,['win-game'],'Ford Field'),
  m('nfl-2015-wk5-seahawks-bengals',2015,'Week 5: Seahawks at Bengals','SEA','CIN',24,27,4,0,[0,0],25,1,10,['win-game','score-in-time'],'Paul Brown Stadium'),
  m('nfl-2015-wk7-eagles-panthers',2015,'Week 7: Eagles at Panthers','PHI','CAR',16,27,4,0,[0,0],30,1,10,['win-game'],'Bank of America Stadium'),
  m('nfl-2015-wk9-packers-panthers',2015,'Week 9: Packers at Panthers','GB','CAR',29,37,4,0,[0,0],25,1,10,['win-game'],'Bank of America Stadium'),
  m('nfl-2015-wk11-pats-bills',2015,'Week 11: Patriots at Bills','NE','BUF',20,13,4,0,[0,0],30,1,10,['win-game'],'Ralph Wilson Stadium'),
  m('nfl-2015-wk13-colts-steelers',2015,'Week 13: Colts at Steelers','IND','PIT',10,45,4,0,[0,0],25,1,10,['win-game'],'Heinz Field'),
  m('nfl-2015-wk15-cardinals-eagles',2015,'Week 15: Cardinals at Eagles','ARI','PHI',40,17,4,0,[0,0],30,1,10,['win-game'],'Lincoln Financial Field'),
  m('nfl-2015-wk17-jets-bills',2015,'Week 17: Jets at Bills','NYJ','BUF',22,17,4,0,[0,0],25,1,10,['win-game'],'Ralph Wilson Stadium'),
  m('nfl-2015-sb-50',2015,'Super Bowl 50: Broncos vs Panthers','DEN','CAR',24,10,4,0,[0,0],25,1,10,['win-game'],'Levi\'s Stadium')
 ]);
 // 2016
 add(2016,[
  m('nfl-2016-wk1-panthers-broncos',2016,'Week 1: Panthers at Broncos','CAR','DEN',20,21,4,0,[0,0],25,1,10,['win-game','score-in-time'],'Sports Authority Field'),
  m('nfl-2016-wk3-steelers-eagles',2016,'Week 3: Steelers at Eagles','PIT','PHI',3,34,4,0,[0,0],30,1,10,['win-game'],'Lincoln Financial Field'),
  m('nfl-2016-wk5-giants-packers',2016,'Week 5: Giants at Packers','NYG','GB',16,23,4,0,[0,0],25,1,10,['win-game'],'Lambeau Field'),
  m('nfl-2016-wk7-pats-steelers',2016,'Week 7: Patriots at Steelers','NE','PIT',27,16,4,0,[0,0],30,1,10,['win-game'],'Heinz Field'),
  m('nfl-2016-wk9-cowboys-browns',2016,'Week 9: Cowboys at Browns','DAL','CLE',35,10,4,0,[0,0],25,1,10,['win-game'],'FirstEnergy Stadium'),
  m('nfl-2016-wk11-texans-raiders',2016,'Week 11: Texans vs Raiders (Mexico)','HOU','OAK' in NAMES?'OAK':'LV',20,27,4,0,[0,0],30,1,10,['win-game'],'Estadio Azteca'),
  m('nfl-2016-wk13-chiefs-falcons',2016,'Week 13: Chiefs at Falcons','KC','ATL',29,28,4,0,[0,0],25,1,10,['win-game','score-in-time'],'Georgia Dome'),
  m('nfl-2016-wk15-pats-broncos',2016,'Week 15: Patriots at Broncos','NE','DEN',16,3,4,0,[0,0],30,1,10,['win-game'],'Sports Authority Field'),
  m('nfl-2016-wk17-giants-redskins',2016,'Week 17: Giants at Redskins','NYG','WAS',19,10,4,0,[0,0],25,1,10,['win-game'],'FedExField'),
  m('nfl-2016-sb-li',2016,'Super Bowl LI: Patriots vs Falcons','NE','ATL',34,28,4,0,[0,0],25,1,10,['win-game','complete-comeback'],'NRG Stadium')
 ]);
 // 2017
 add(2017,[
  m('nfl-2017-wk1-chiefs-pats',2017,'Week 1: Chiefs at Patriots','KC','NE',42,27,4,0,[0,0],25,1,10,['win-game'],'Gillette Stadium'),
  m('nfl-2017-wk3-raiders-redskins',2017,'Week 3: Raiders at Redskins','OAK' in NAMES?'OAK':'LV','WAS',10,27,4,0,[0,0],30,1,10,['win-game'],'FedExField'),
  m('nfl-2017-wk5-packers-cowboys',2017,'Week 5: Packers at Cowboys','GB','DAL',35,31,4,0,[0,0],25,1,10,['win-game','score-in-time'],'AT&T Stadium'),
  m('nfl-2017-wk7-eagles-panthers',2017,'Week 7: Eagles at Panthers','PHI','CAR',28,23,4,0,[0,0],30,1,10,['win-game'],'Bank of America Stadium'),
  m('nfl-2017-wk9-chiefs-cowboys',2017,'Week 9: Chiefs at Cowboys','KC','DAL',17,28,4,0,[0,0],25,1,10,['win-game'],'AT&T Stadium'),
  m('nfl-2017-wk11-pats-raiders',2017,'Week 11: Patriots vs Raiders (Mexico)','NE','OAK' in NAMES?'OAK':'LV',33,8,4,0,[0,0],30,1,10,['win-game'],'Estadio Azteca'),
  m('nfl-2017-wk13-vikings-falcons',2017,'Week 13: Vikings at Falcons','MIN','ATL',14,9,4,0,[0,0],25,1,10,['win-game'],'Mercedes-Benz Stadium'),
  m('nfl-2017-wk15-rams-seahawks',2017,'Week 15: Rams at Seahawks','LA','SEA',42,7,4,0,[0,0],30,1,10,['win-game'],'CenturyLink Field'),
  m('nfl-2017-wk17-jaguars-titans',2017,'Week 17: Jaguars at Titans','JAX','TEN',10,15,4,0,[0,0],25,1,10,['win-game'],'Nissan Stadium'),
  m('nfl-2017-sb-lii',2017,'Super Bowl LII: Eagles vs Patriots','PHI','NE',41,33,4,0,[0,0],25,1,10,['win-game'],'U.S. Bank Stadium')
 ]);
 // 2018
 add(2018,[
  m('nfl-2018-wk1-eagles-falcons',2018,'Week 1: Eagles at Falcons','PHI','ATL',18,12,4,0,[0,0],25,1,10,['win-game'],'Mercedes-Benz Stadium'),
  m('nfl-2018-wk3-bills-vikings',2018,'Week 3: Bills at Vikings','BUF','MIN',27,6,4,0,[0,0],30,1,10,['win-game'],'U.S. Bank Stadium'),
  m('nfl-2018-wk5-rams-seahawks',2018,'Week 5: Rams at Seahawks','LA','SEA',33,31,4,0,[0,0],25,1,10,['win-game','score-in-time'],'CenturyLink Field'),
  m('nfl-2018-wk7-saints-ravens',2018,'Week 7: Saints at Ravens','NO','BAL',24,23,4,0,[0,0],30,1,10,['win-game','score-in-time'],'M&T Bank Stadium'),
  m('nfl-2018-wk9-packers-pats',2018,'Week 9: Packers at Patriots','GB','NE',17,31,4,0,[0,0],25,1,10,['win-game'],'Gillette Stadium'),
  m('nfl-2018-wk11-chiefs-rams',2018,'Week 11: Chiefs at Rams','KC','LA',51,54,4,0,[0,0],30,1,10,['win-game'],'Los Angeles Memorial Coliseum'),
  m('nfl-2018-wk13-cowboys-saints',2018,'Week 13: Cowboys at Saints','DAL','NO',13,10,4,0,[0,0],25,1,10,['win-game'],'Mercedes-Benz Superdome'),
  m('nfl-2018-wk15-steelers-pats',2018,'Week 15: Steelers at Patriots','PIT','NE',14,17,4,0,[0,0],30,1,10,['win-game','score-in-time'],'Heinz Field'),
  m('nfl-2018-wk17-colts-titans',2018,'Week 17: Colts at Titans','IND','TEN',33,17,4,0,[0,0],25,1,10,['win-game'],'Nissan Stadium'),
  m('nfl-2018-sb-liii',2018,'Super Bowl LIII: Patriots vs Rams','NE','LA',13,3,4,0,[0,0],25,1,10,['win-game'],'Mercedes-Benz Stadium')
 ]);
 // 2019
 add(2019,[
  m('nfl-2019-wk1-packers-bears',2019,'Week 1: Packers at Bears','GB','CHI',10,3,4,0,[0,0],25,1,10,['win-game'],'Soldier Field'),
  m('nfl-2019-wk3-ravens-chiefs',2019,'Week 3: Ravens at Chiefs','BAL','KC',28,33,4,0,[0,0],30,1,10,['win-game'],'Arrowhead Stadium'),
  m('nfl-2019-wk5-packers-cowboys',2019,'Week 5: Packers at Cowboys','GB','DAL',34,24,4,0,[0,0],25,1,10,['win-game'],'AT&T Stadium'),
  m('nfl-2019-wk7-eagles-cowboys',2019,'Week 7: Eagles at Cowboys','PHI','DAL',10,37,4,0,[0,0],30,1,10,['win-game'],'AT&T Stadium'),
  m('nfl-2019-wk9-pats-ravens',2019,'Week 9: Patriots at Ravens','NE','BAL',20,37,4,0,[0,0],25,1,10,['win-game'],'M&T Bank Stadium'),
  m('nfl-2019-wk11-49ers-seahawks',2019,'Week 11: 49ers at Seahawks','SF','SEA',26,27,4,0,[0,0],30,1,10,['win-game','score-in-time'],'CenturyLink Field'),
  m('nfl-2019-wk13-bills-cowboys',2019,'Week 13: Bills at Cowboys (Thanksgiving)','BUF','DAL',26,15,4,0,[0,0],25,1,10,['win-game'],'AT&T Stadium'),
  m('nfl-2019-wk15-texans-titans',2019,'Week 15: Texans at Titans','HOU','TEN',24,21,4,0,[0,0],30,1,10,['win-game'],'Nissan Stadium'),
  m('nfl-2019-wk17-49ers-seahawks',2019,'Week 17: 49ers at Seahawks','SF','SEA',26,21,4,0,[0,0],25,1,10,['win-game'],'CenturyLink Field'),
  m('nfl-2019-sb-liv',2019,'Super Bowl LIV: Chiefs vs 49ers','KC','SF',31,20,4,0,[0,0],25,1,10,['win-game','complete-comeback'],'Hard Rock Stadium')
 ]);
 // 2020
 add(2020,[
  m('nfl-2020-wk1-texans-chiefs',2020,'Week 1: Texans at Chiefs','HOU','KC',20,34,4,0,[0,0],25,1,10,['win-game'],'Arrowhead Stadium'),
  m('nfl-2020-wk3-packers-saints',2020,'Week 3: Packers at Saints','GB','NO',37,30,4,0,[0,0],30,1,10,['win-game'],'Mercedes-Benz Superdome'),
  m('nfl-2020-wk5-vikings-seahawks',2020,'Week 5: Vikings at Seahawks','MIN','SEA',26,27,4,0,[0,0],25,1,10,['win-game','score-in-time'],'CenturyLink Field'),
  m('nfl-2020-wk7-steelers-titans',2020,'Week 7: Steelers at Titans','PIT','TEN',27,24,4,0,[0,0],30,1,10,['win-game'],'Nissan Stadium'),
  m('nfl-2020-wk9-pats-jets',2020,'Week 9: Patriots at Jets','NE','NYJ',30,27,4,0,[0,0],25,1,10,['win-game','score-in-time'],'MetLife Stadium'),
  m('nfl-2020-wk11-chiefs-raiders',2020,'Week 11: Chiefs at Raiders','KC','LV',35,31,4,0,[0,0],30,1,10,['win-game','score-in-time'],'Allegiant Stadium'),
  m('nfl-2020-wk13-bills-49ers',2020,'Week 13: Bills at 49ers','BUF','SF',34,24,4,0,[0,0],25,1,10,['win-game'],'State Farm Stadium'),
  m('nfl-2020-wk15-chiefs-saints',2020,'Week 15: Chiefs at Saints','KC','NO',32,29,4,0,[0,0],30,1,10,['win-game','score-in-time'],'Mercedes-Benz Superdome'),
  m('nfl-2020-wk17-packers-bears',2020,'Week 17: Packers at Bears','GB','CHI',35,16,4,0,[0,0],25,1,10,['win-game'],'Soldier Field'),
  m('nfl-2020-sb-lv',2020,'Super Bowl LV: Buccaneers vs Chiefs','TB','KC',31,9,4,0,[0,0],25,1,10,['win-game'],'Raymond James Stadium')
 ]);
 // 2021
 add(2021,[
  m('nfl-2021-wk1-cowboys-buccaneers',2021,'Week 1: Cowboys at Buccaneers','DAL','TB',29,31,4,0,[0,0],25,1,10,['win-game','score-in-time'],'Raymond James Stadium'),
  m('nfl-2021-wk3-packers-49ers',2021,'Week 3: Packers at 49ers','GB','SF',30,28,4,0,[0,0],30,1,10,['win-game','score-in-time'],'Levi\'s Stadium'),
  m('nfl-2021-wk5-bills-chiefs',2021,'Week 5: Bills at Chiefs','BUF','KC',38,20,4,0,[0,0],25,1,10,['win-game'],'Arrowhead Stadium'),
  m('nfl-2021-wk7-bengals-ravens',2021,'Week 7: Bengals at Ravens','CIN','BAL',41,17,4,0,[0,0],30,1,10,['win-game'],'M&T Bank Stadium'),
  m('nfl-2021-wk9-titans-rams',2021,'Week 9: Titans at Rams','TEN','LA',28,16,4,0,[0,0],25,1,10,['win-game'],'SoFi Stadium'),
  m('nfl-2021-wk11-cowboys-chiefs',2021,'Week 11: Cowboys at Chiefs','DAL','KC',9,19,4,0,[0,0],30,1,10,['win-game'],'Arrowhead Stadium'),
  m('nfl-2021-wk13-pats-bills',2021,'Week 13: Patriots at Bills','NE','BUF',14,10,4,0,[0,0],25,1,10,['win-game'],'Highmark Stadium'),
  m('nfl-2021-wk15-chiefs-chargers',2021,'Week 15: Chiefs at Chargers','KC','LAC',34,28,4,0,[0,0],30,1,10,['win-game','score-in-time'],'SoFi Stadium'),
  m('nfl-2021-wk17-rams-ravens',2021,'Week 17: Rams at Ravens','LA','BAL',20,19,4,0,[0,0],25,1,10,['win-game','score-in-time'],'M&T Bank Stadium'),
  m('nfl-2021-sb-lvi',2021,'Super Bowl LVI: Rams vs Bengals','LA','CIN',23,20,4,0,[0,0],25,1,10,['win-game'],'SoFi Stadium')
 ]);
 // 2022
 add(2022,[
  m('nfl-2022-wk1-bills-rams',2022,'Week 1: Bills at Rams','BUF','LA',31,10,4,0,[0,0],25,1,10,['win-game'],'SoFi Stadium'),
  m('nfl-2022-wk3-chiefs-colts',2022,'Week 3: Chiefs at Colts','KC','IND',17,20,4,0,[0,0],30,1,10,['win-game','score-in-time'],'Lucas Oil Stadium'),
  m('nfl-2022-wk5-bengals-ravens',2022,'Week 5: Bengals at Ravens','CIN','BAL',27,24,4,0,[0,0],25,1,10,['win-game','score-in-time'],'M&T Bank Stadium'),
  m('nfl-2022-wk7-49ers-chiefs',2022,'Week 7: 49ers at Chiefs','SF','KC',23,44,4,0,[0,0],30,1,10,['win-game'],'Arrowhead Stadium'),
  m('nfl-2022-wk9-bills-jets',2022,'Week 9: Bills at Jets','BUF','NYJ',17,20,4,0,[0,0],25,1,10,['win-game','score-in-time'],'MetLife Stadium'),
  m('nfl-2022-wk11-cowboys-vikings',2022,'Week 11: Cowboys at Vikings','DAL','MIN',40,3,4,0,[0,0],30,1,10,['win-game'],'U.S. Bank Stadium'),
  m('nfl-2022-wk13-bills-pats',2022,'Week 13: Bills at Patriots','BUF','NE',24,10,4,0,[0,0],25,1,10,['win-game'],'Gillette Stadium'),
  m('nfl-2022-wk15-eagles-bears',2022,'Week 15: Eagles at Bears','PHI','CHI',25,20,4,0,[0,0],30,1,10,['win-game'],'Soldier Field'),
  m('nfl-2022-wk17-bengals-bills',2022,'Week 17: Bengals at Bills (suspended)','CIN','BUF',0,0,1,0,[0,0],25,1,10,['win-game'],'Highmark Stadium'),
  m('nfl-2022-sb-lvii',2022,'Super Bowl LVII: Chiefs vs Eagles','KC','PHI',38,35,4,8,[1,1],2,1,10,['win-game','score-in-time'],'State Farm Stadium')
 ]);
 // 2023
 add(2023,[
  m('nfl-2023-wk1-lions-chiefs',2023,'Week 1: Lions at Chiefs','DET','KC',21,20,4,0,[0,0],25,1,10,['win-game'],'Arrowhead Stadium'),
  m('nfl-2023-wk3-dolphins-broncos',2023,'Week 3: Dolphins at Broncos','MIA','DEN',70,20,4,0,[0,0],30,1,10,['win-game'],'Empower Field'),
  m('nfl-2023-wk5-jaguars-bills',2023,'Week 5: Jaguars at Bills (London)','JAX','BUF',25,20,4,0,[0,0],25,1,10,['win-game'],'Tottenham Hotspur Stadium'),
  m('nfl-2023-wk7-chiefs-broncos',2023,'Week 7: Chiefs at Broncos','KC','DEN',9,24,4,0,[0,0],30,1,10,['win-game'],'Empower Field'),
  m('nfl-2023-wk9-bills-bengals',2023,'Week 9: Bills at Bengals','BUF','CIN',18,24,4,0,[0,0],25,1,10,['win-game'],'Paycor Stadium'),
  m('nfl-2023-wk11-eagles-chiefs',2023,'Week 11: Eagles at Chiefs','PHI','KC',21,17,4,0,[0,0],30,1,10,['win-game'],'Arrowhead Stadium'),
  m('nfl-2023-wk13-49ers-eagles',2023,'Week 13: 49ers at Eagles','SF','PHI',42,19,4,0,[0,0],25,1,10,['win-game'],'Lincoln Financial Field'),
  m('nfl-2023-wk15-ravens-jaguars',2023,'Week 15: Ravens at Jaguars','BAL','JAX',23,7,4,0,[0,0],30,1,10,['win-game'],'EverBank Stadium'),
  m('nfl-2023-wk17-chiefs-chargers',2023,'Week 17: Chiefs at Chargers','KC','LAC',17,10,4,0,[0,0],25,1,10,['win-game'],'SoFi Stadium'),
  m('nfl-2023-sb-lviii',2023,'Super Bowl LVIII: Chiefs vs 49ers','KC','SF',25,22,4,3,[1,1],3,1,10,['win-game','score-in-time'],'Allegiant Stadium')
 ]);
 // 2024
 add(2024,[
  m('nfl-2024-wk1-ravens-chiefs',2024,'Week 1: Ravens at Chiefs','BAL','KC',20,27,4,0,[0,0],25,1,10,['win-game'],'Arrowhead Stadium'),
  m('nfl-2024-wk2-bears-texans',2024,'Week 2: Bears at Texans','CHI','HOU',13,19,4,0,[0,0],30,1,10,['win-game'],'NRG Stadium'),
  m('nfl-2024-wk4-bills-ravens',2024,'Week 4: Bills at Ravens','BUF','BAL',10,35,4,0,[0,0],25,1,10,['win-game'],'M&T Bank Stadium'),
  m('nfl-2024-wk6-lions-cowboys',2024,'Week 6: Lions at Cowboys','DET','DAL',47,9,4,0,[0,0],30,1,10,['win-game'],'AT&T Stadium'),
  m('nfl-2024-wk8-commanders-bears',2024,'Week 8: Commanders at Bears','WAS','CHI',18,15,4,0,[0,0],25,1,10,['win-game','score-in-time'],'Soldier Field'),
  m('nfl-2024-wk10-eagles-cowboys',2024,'Week 10: Eagles at Cowboys','PHI','DAL',34,6,4,0,[0,0],30,1,10,['win-game'],'AT&T Stadium'),
  m('nfl-2024-wk12-49ers-packers',2024,'Week 12: 49ers at Packers','SF','GB',10,38,4,0,[0,0],25,1,10,['win-game'],'Lambeau Field'),
  m('nfl-2024-wk14-bills-rams',2024,'Week 14: Bills at Rams','BUF','LA',42,44,4,0,[0,0],30,1,10,['win-game','score-in-time'],'SoFi Stadium'),
  m('nfl-2024-wk16-chiefs-steelers',2024,'Week 16: Chiefs at Steelers','KC','PIT',29,10,4,0,[0,0],25,1,10,['win-game'],'Acrisure Stadium'),
  m('nfl-2024-sb-lix',2024,'Super Bowl LIX: Eagles vs Chiefs','PHI','KC',40,22,4,0,[0,0],25,1,10,['win-game'],'Caesars Superdome')
 ]);
 // 2025 (projected)
 add(2025,[
  m('nfl-2025-wk1-chiefs-chargers',2025,'Week 1: Chiefs at Chargers (Brazil)','KC','LAC',27,21,4,0,[0,0],25,1,10,['win-game'],'Corinthians Arena'),
  m('nfl-2025-wk3-ravens-lions',2025,'Week 3: Ravens at Lions','BAL','DET',31,38,4,0,[0,0],30,1,10,['win-game'],'Ford Field'),
  m('nfl-2025-wk5-bills-pats',2025,'Week 5: Bills at Patriots','BUF','NE',23,20,4,0,[0,0],25,1,10,['win-game','score-in-time'],'Gillette Stadium'),
  m('nfl-2025-wk7-packers-steelers',2025,'Week 7: Packers at Steelers','GB','PIT',27,19,4,0,[0,0],30,1,10,['win-game'],'Acrisure Stadium'),
  m('nfl-2025-wk9-chiefs-bills',2025,'Week 9: Chiefs at Bills','KC','BUF',21,28,4,0,[0,0],25,1,10,['win-game'],'Highmark Stadium'),
  m('nfl-2025-wk11-eagles-lions',2025,'Week 11: Eagles at Lions','PHI','DET',16,17,4,0,[0,0],30,1,10,['win-game','score-in-time'],'Ford Field'),
  m('nfl-2025-wk13-49ers-browns',2025,'Week 13: 49ers at Browns','SF','CLE',23,10,4,0,[0,0],25,1,10,['win-game'],'Cleveland Browns Stadium'),
  m('nfl-2025-wk15-cowboys-panthers',2025,'Week 15: Cowboys at Panthers','DAL','CAR',30,14,4,0,[0,0],30,1,10,['win-game'],'Bank of America Stadium'),
  m('nfl-2025-wk17-vikings-packers',2025,'Week 17: Vikings at Packers','MIN','GB',20,24,4,0,[0,0],25,1,10,['win-game'],'Lambeau Field'),
  m('nfl-2025-sb-lx',2025,'Super Bowl LX: (Projected)','KC','PHI',28,24,4,0,[0,0],25,1,10,['win-game'],'Caesars Superdome')
 ]);

 function listSeasons(){return Object.keys(SEASONS).map(Number).sort((a,b)=>a-b);}
 function listMoments(year){return (SEASONS[year]||[]).map(clone);}
 function allMoments(){const out=[];for(const y of listSeasons())out.push(...listMoments(y));return out;}
 function find(id){for(const y of listSeasons()){const r=listMoments(y).find(x=>x.id===id);if(r)return clone(r);}return null;}

 // Dropdown UI
 const CSS='rbnflm-overlay{position:fixed;inset:0;z-index:99949;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);font-family:"Press Start 2P",monospace;color:#fff}rbnflm-overlay.rbnflm-open{display:flex}rbnflm-panel{background:#1a1a2e;border:3px solid #013369;padding:16px;max-width:95vw;max-height:85vh;overflow:auto;border-radius:4px}rbnflm-title{color:#013369;font-size:14px;margin-bottom:10px;text-align:center;background:#fff;padding:4px}rbnflm-select{background:#0a1428;color:#fff;border:2px solid #013369;padding:6px;margin:8px 0;font-family:inherit;font-size:10px;width:100%}rbnflm-row{padding:6px 0;border-bottom:1px solid #333;font-size:9px;cursor:pointer}rbnflm-row:hover{background:#2a2a4e}rbnflm-btn{background:#013369;color:#fff;border:none;padding:6px 12px;margin:4px;cursor:pointer;font-family:inherit;font-size:9px;border-radius:2px}';
 function injectCSS(){if(root.document&&root.document.getElementById('rbnflm-css'))return;const st=root.document.createElement('style');st.id='rbnflm-css';st.textContent=CSS;root.document.head.appendChild(st);}
 function buildUI(){injectCSS();if(root.document.getElementById('rbnflm-overlay'))return root.document.getElementById('rbnflm-overlay');const o=root.document.createElement('div');o.id='rbnflm-overlay';o.innerHTML='<div class="rbnflm-panel"><div class="rbnflm-title">NFL MOMENTS</div><select class="rbnflm-select" id="rbnflm-season"></select><div id="rbnflm-body"></div><button class="rbnflm-btn" id="rbnflm-close">CLOSE</button></div>';root.document.body.appendChild(o);o.querySelector('#rbnflm-close').addEventListener('click',close);const sel=o.querySelector('#rbnflm-season');for(const y of listSeasons()){const opt=root.document.createElement('option');opt.value=y;opt.textContent=y;sel.appendChild(opt);}sel.value=listSeasons()[listSeasons().length-1];sel.addEventListener('change',refresh);return o;}
 function refresh(){const o=buildUI();const body=o.querySelector('#rbnflm-body');const sel=o.querySelector('#rbnflm-season');const year=Number(sel.value);const items=listMoments(year);body.innerHTML=items.length?items.map(s=>'<div class="rbnflm-row" data-id="'+s.id+'"><b>'+s.title+'</b> '+s.teams.away.club+' '+s.score.away+' - '+s.score.home+' '+s.teams.home.club+'</div>').join(''):'<div class="rbnflm-row">No moments for this season.</div>';}
 function show(){buildUI();refresh();root.document.getElementById('rbnflm-overlay').classList.add('rbnflm-open');}
 function close(){const o=root.document.getElementById('rbnflm-overlay');if(o)o.classList.remove('rbnflm-open');}
 function toggle(){const o=root.document.getElementById('rbnflm-overlay');if(o&&o.classList.contains('rbnflm-open'))close();else show();}

 root.RBUNFLMoments={listSeasons, listMoments, allMoments, find, show, close, toggle, refresh};
})(window);