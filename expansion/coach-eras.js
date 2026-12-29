/* Year-by-year college era metadata and rules. A supported rule profile does
   not certify a historical save: readiness() still lists the missing native
   adapters, so Coach Mode keeps the ROSTER PREVIEW label.
   NCAA sources:
   https://www.ncaa.com/news/football/2025-01-01/how-college-football-overtime-works
   https://www.ncaa.com/news/football/article/2021-04-22/panel-approves-changes-overtime-rules-football
   https://ncaaorg.s3.amazonaws.com/championships/sports/football/rules/2019-20PRMFB_2019FootballRulesChanges.pdf
   https://www.ncaa.com/news/football/article/2018-09-21/longest-overtime-games-fbs-college-football-history
   https://www.ncaa.com/news/football/article/2023-08-25/fewer-clock-stoppages-first-downs-and-more-2023-college-football-rule-changes
   https://www.ncaa.org/news/media-center-technology-rules-approved-in-football/
   https://www.ncaa.com/news/football/article/2025-08-22/how-college-football-national-championship-has-changed-through-decades-polls-and-bowls
   http://fs.ncaa.org/Docs/PressArchive/2007/Championships/Postseason%2BFootball%2BQ_A.html
   https://collegefootballplayoff.com/news/2024/2/20/5-7-format-confirmed
   https://www.ncaa.com/news/football/article/2025-05-22/how-12-team-college-football-playoff-will-work-teams-schedule-bids
   https://www.ncaa.com/news/football/article/2020-01-11/fcs-championship-everything-you-need-know
   https://www.ncaa.com/news/football/article/2020-11-12/how-2020-21-fcs-football-season-will-work
   https://www.ncaa.com/news/football/article/2025-08-23/how-dii-football-championship-works-history-and-faqs
   http://fs.ncaa.org.s3.amazonaws.com/Docs/stats/football_records/D2.pdf
*/
(function(root){
 const valid=y=>Number.isInteger(y)&&y>=1998&&y<=2026;

 function overtime(y){
  const patChoiceThroughRound=y>=2021?1:2;
  const mandatoryTwoPointFrom=patChoiceThroughRound+1;
  const alternatingTwoPointFrom=y>=2021?3:y>=2019?5:null;
  const summary=alternatingTwoPointFrom
   ? '25-yard possessions; PAT kick allowed through OT '+patChoiceThroughRound+'; 2-point try required from OT '+mandatoryTwoPointFrom+'; alternating 2-point tries from OT '+alternatingTwoPointFrom
   : '25-yard possessions; PAT kick allowed through OT '+patChoiceThroughRound+'; 2-point try required from OT '+mandatoryTwoPointFrom;
  return Object.freeze({
   startYardLine:25,
   patChoiceThroughRound,
   mandatoryTwoPointFrom,
   alternatingTwoPointFrom,
   twoPointShootoutFrom:alternatingTwoPointFrom,
   twoPointTryYardLine:alternatingTwoPointFrom?3:null,
   regularSeasonOvertime:true,
   bowlOvertime:true,
   summary
  });
 }

 function postseason(y){
  if(y<2014){
   const standalone=y>=2006;
   return Object.freeze({
    id:'bcs',label:'BCS',teams:standalone?10:8,games:standalone?5:4,automaticQualifiers:6,
    championshipGame:standalone?'Standalone BCS National Championship Game':'No. 1 and No. 2 meet in one of the four BCS bowls',
    bowls:Object.freeze(standalone?['Rose Bowl','Sugar Bowl','Orange Bowl','Fiesta Bowl','BCS National Championship Game']:['Rose Bowl','Sugar Bowl','Orange Bowl','Fiesta Bowl']),
    summary:standalone
     ? 'BCS: four BCS bowls plus a standalone BCS National Championship Game; 10 teams; six conference champions get automatic bids'
     : 'BCS: four BCS bowls; No. 1 and No. 2 meet in one of the four bowls; 8 teams; six conference champions get automatic bids'
   });
  }
  if(y<2024){
   return Object.freeze({
    id:'cfp4',label:'4-team CFP',teams:4,games:3,automaticQualifiers:0,byes:0,
    championshipGame:'Standalone CFP National Championship Game',
    bowls:Object.freeze(['Rose Bowl','Sugar Bowl','Orange Bowl','Fiesta Bowl','Cotton Bowl','Peach Bowl']),
    summary:'4-team College Football Playoff: two semifinal bowl games plus the CFP National Championship Game; selection committee chooses the four teams'
   });
  }
  const rankedByes=y>=2025;
  return Object.freeze({
   id:'cfp12',label:'12-team CFP',teams:12,games:11,automaticQualifiers:5,byes:4,
   firstRoundGames:4,quarterfinalGames:4,semifinalGames:2,
   championshipGame:'Standalone CFP National Championship Game',
   byeRule:rankedByes?'Top four ranked teams seeded 1-4 receive first-round byes':'Four highest-ranked conference champions seeded 1-4 receive first-round byes',
   summary:'12-team College Football Playoff: five highest-ranked conference champions qualify plus seven at-large teams; four first-round games at the higher seed; quarterfinals and semifinals in bowls; '
    +(rankedByes?'top four ranked teams seeded 1-4 get byes':'four highest-ranked conference champions seeded 1-4 get byes')
  });
 }

 function fcsPlayoff(y){
  const teams=y===2020?16:y<2010?16:y<2013?20:24;
  const byes=y===2020?0:teams===24?8:teams===20?12:0;
  const summary=y===2020
   ? '16-team FCS playoff (spring 2021, reduced for COVID-19); 10 automatic bids and 6 at-large teams'
   : teams===16?'16-team FCS playoff; no first-round byes'
   : teams===20?'20-team FCS playoff; 12 first-round byes'
   : '24-team FCS playoff; 8 first-round byes';
  return Object.freeze({teams,byes,summary});
 }

 function d2Playoff(y){
  const teams=y<2004?16:y<2015?24:y<2025?28:32;
  const byes=teams===24?8:teams===28?4:0;
  const summary=teams===16?'16-team Division II playoff; four super regions of four; no byes'
   : teams===24?'24-team Division II playoff; four super regions of six; top two seeds in each region get first-round byes'
   : teams===28?'28-team Division II playoff; four super regions of seven; top seed in each region gets a first-round bye'
   : '32-team Division II playoff; four super regions of eight; 16 conference champions get automatic bids';
  return Object.freeze({teams,byes,superRegions:4,automaticQualifiers:teams===32?16:0,summary});
 }

 function profile(y){
  if(!valid(y))throw RangeError('Unsupported start season');
  const ot=overtime(y),post=postseason(y),fcs=fcsPlayoff(y),d2=d2Playoff(y);
  return Object.freeze({
   year:y,
   postseason:post.label,
   postseasonFormat:post,
   fcsPlayoff:fcs.teams,
   fcsPlayoffFormat:fcs,
   d2Playoff:d2.teams,
   d2PlayoffFormat:d2,
   overtime:ot,
   patChoiceThroughRound:ot.patChoiceThroughRound,
   mandatoryTwoPointFrom:ot.mandatoryTwoPointFrom,
   alternatingTwoPointFrom:ot.alternatingTwoPointFrom,
   firstDownStopsClock:y<2023?'all':'last-two-minutes',
   twoMinuteTimeout:y>=2024,
   nilEra:y>=2021,
   nextRecruitingClass:y+1,
   nextDraftClass:y+1
  });
 }
 const requirements=['openingRosters','conferenceAlignment','schedule','postseason','clockRules','overtimeRules','recruitingClass','draftClass','eligibilityAndNIL','saveIntegration'];
 function readiness(y,manifest={}){
  if(!valid(y))throw RangeError('Unsupported start season');
  if(y===2026)return {ready:true,missing:[],native:true};
  const missing=requirements.filter(k=>manifest[k]!==true);
  return {ready:!missing.length,missing,native:false};
 }
 root.RBUCoachEras={profile,readiness,requirements,overtime,postseason,fcsPlayoff,d2Playoff};
})(typeof window!=='undefined'?window:globalThis);
