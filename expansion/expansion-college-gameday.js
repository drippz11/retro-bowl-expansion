/* College GameDay — animated weekly pregame broadcast.
   Data-driven studio show built from the active Coach Mode schedule, native
   rosters and team maps. Presentation only: no engine, save or score changes.
   The older segment API and storage key stay compatible. */
(function(root){
 'use strict';
 if(root.RBUCollegeGameDay)return;
 const KEY='rb_expansion_college_gameday_v1';
 const MEM_KEY='rb_expansion_college_gameday_memory_v2';
 const PREF_KEY='rb_expansion_college_gameday_prefs_v1';
 const ESPN_LOGO_BASE='https://a.espncdn.com/i/teamlogos/ncaa/500/';
 function storage(){try{const s=root.localStorage;if(s){const k='__rbe_cg_probe';s.setItem(k,'1');s.removeItem(k);return s;}}catch(_){}return null;}
 function load(){const s=storage();if(!s)return [];try{const v=JSON.parse(s.getItem(KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
 function save(list){const s=storage();if(!s)return false;try{s.setItem(KEY,JSON.stringify(list));return true;}catch(_){return false;}}
 function clone(x){return x==null?x:JSON.parse(JSON.stringify(x));}
 let idCounter=0;
 function newId(prefix){return (prefix||'gameday')+'-'+Date.now().toString(36)+'-'+(++idCounter).toString(36);}
 const SEGMENTS=['host-campus','game-of-week','crowd-signs','featured-player','predictions','rivalry','upset-alert','playoff-implications'];
 function validate(seg){
  if(!seg||typeof seg!=='object'||Array.isArray(seg))return null;
  const id=String(seg.id||'').trim(),type=String(seg.type||'').trim(),title=String(seg.title||'').trim().slice(0,120),body=String(seg.body||'').trim().slice(0,600);
  if(!id||!title||!body)return null;
  if(!SEGMENTS.includes(type))return null;
  const out={id,type,title,body,createdAt:Number(seg.createdAt)||Date.now()};
  if(seg.saveId!=null)out.saveId=String(seg.saveId);
  return out;
 }
 function list(type){const all=load().map(clone);if(type&&type!=='all')return all.filter(x=>x.type===type);return all;}
 function add(seg){const v=validate(seg);if(!v)return {ok:false,error:'invalid-segment'};const all=load();if(all.some(x=>x.id===v.id))return {ok:false,error:'duplicate-id'};all.push(v);if(!save(all))return {ok:false,error:'storage-unavailable'};return {ok:true,segment:clone(v)};}
 function remove(id){const all=load();const next=all.filter(x=>x.id!==String(id));if(next.length===all.length)return {ok:false,error:'not-found'};if(!save(next))return {ok:false,error:'storage-unavailable'};return {ok:true};}
 function clear(){save([]);return {ok:true};}

 /* Show metadata, analysts, venue / colour / mascot reference data. */
 const SHOW_SEGMENTS=[
  {id:'opening',title:'OPENING SEQUENCE',short:'OPEN'},
  {id:'welcome',title:'WELCOME TO GAMEDAY',short:'WELCOME'},
  {id:'last-week',title:'LAST WEEK’S HIGHLIGHTS',short:'LAST WEEK'},
  {id:'top25',title:'TOP 25 DISCUSSION',short:'TOP 25'},
  {id:'feature-player',title:'FEATURED PLAYER',short:'PLAYER'},
  {id:'heisman',title:'HEISMAN TROPHY RACE',short:'HEISMAN'},
  {id:'playoffs',title:'PLAYOFF PICTURE',short:'PLAYOFFS'},
  {id:'upset-alerts',title:'UPSET ALERTS',short:'UPSETS'},
  {id:'rivalries',title:'RIVALRY PREVIEWS',short:'RIVALRIES'},
  {id:'game-of-week',title:'GAME OF THE WEEK',short:'GOTW'},
  {id:'guest-picker',title:'CELEBRITY GUEST PICKER',short:'GUEST'},
  {id:'predictions',title:'FINAL PREDICTIONS',short:'PREDICTIONS'},
  {id:'headgear',title:'MASCOT HEADGEAR PICK',short:'HEADGEAR'},
  {id:'closing',title:'CLOSING TRANSITION',short:'SIGN-OFF'}
 ];
 const ANALYSTS=[
  {id:'cole',name:'COLE',full:'COLE BRIGHTON',role:'THE PROFESSOR',tag:'FILM & NUMBERS',style:'film',suit:'#243b63',suit2:'#182845',shirt:'#e8edf6',tie:'#e0ad43',skin:'#e6b38e',hair:'#3b2a21',hairStyle:'part',glasses:true,beard:false,accent:'#79b7ff',voice:{pitch:0.93,rate:0.95,hint:['daniel','alex','david','male'],idx:0},bio:'Calm film analyst. Trusts the data, the trenches and the tape.'},
  {id:'maya',name:'MAYA',full:'MAYA REYES',role:'THE FIRE',tag:'BOLD PICKS',style:'fire',suit:'#d69a24',suit2:'#9a6812',shirt:'#ffffff',tie:null,skin:'#8a5a3b',hair:'#1c1412',hairStyle:'long',glasses:false,beard:false,accent:'#ffd35c',voice:{pitch:1.18,rate:1.04,hint:['samantha','victoria','karen','zira','female'],idx:1},bio:'Bold, loud and never afraid to call the upset. Feeds off the crowd.'},
  {id:'nico',name:'NICO',full:'NICO SANTOS',role:'THE SCOUT',tag:'MATCHUPS & TRENCHES',style:'scout',suit:'#2c5c4a',suit2:'#1b3c30',shirt:'#eef4ef',tie:'#e7c06a',skin:'#c58d63',hair:'#161616',hairStyle:'short',glasses:true,beard:true,accent:'#7de0b4',voice:{pitch:1.02,rate:0.99,hint:['fred','tom','aaron','male'],idx:2},bio:'Skeptical scout. Talks protection, leverage and home-field details.'},
  {id:'dee',name:'DEE',full:'DEE WASHINGTON',role:'THE VETERAN',tag:'OLD-SCHOOL FOOTBALL',style:'veteran',suit:'#4b4f58',suit2:'#2d3037',shirt:'#f3f0e8',tie:null,skin:'#6f452c',hair:'#252525',hairStyle:'bald',glasses:false,beard:true,accent:'#ffb37a',voice:{pitch:0.82,rate:0.9,hint:['fred','alex','daniel','male'],idx:3},bio:'Dry-humoured ex-lineman. Loves a physical game and a good joke.'},
  {id:'rex',name:'REX',full:'REX CALLAHAN',role:'THE WILDCARD',tag:'MASCOT HEADGEAR',style:'wild',suit:'#6e3d9b',suit2:'#472466',shirt:'#ffe36d',tie:'#2a9d8f',skin:'#f0c3a0',hair:'#b84a1c',hairStyle:'messy',glasses:false,beard:false,accent:'#ff8a4c',voice:{pitch:1.1,rate:1.09,hint:['ralph','alex','male'],idx:4},bio:'Chaotic wildcard. Makes the final mascot headgear pick with full theatre.'}
 ];
 const ANALYST_MAP={};for(const a of ANALYSTS)ANALYST_MAP[a.id]=a;
 const VENUE_LIST=[
  ['Alabama','Tuscaloosa','Bryant-Denny Stadium'],['Arkansas','Fayetteville','Donald W. Reynolds Razorback Stadium'],['Auburn','Auburn','Jordan-Hare Stadium'],['Florida','Gainesville','Ben Hill Griffin Stadium'],['Georgia','Athens','Sanford Stadium'],['Kentucky','Lexington','Kroger Field'],['LSU','Baton Rouge','Tiger Stadium'],['Mississippi State','Starkville','Davis Wade Stadium'],['Missouri','Columbia','Faurot Field'],['Ole Miss','Oxford','Vaught-Hemingway Stadium'],['South Carolina','Columbia','Williams-Brice Stadium'],['Tennessee','Knoxville','Neyland Stadium'],['Texas','Austin','Darrell K Royal-Texas Memorial Stadium'],['Texas A&M','College Station','Kyle Field'],['Vanderbilt','Nashville','FirstBank Stadium'],['Oklahoma','Norman','Gaylord Family Oklahoma Memorial Stadium'],['Ohio State','Columbus','Ohio Stadium'],['Michigan','Ann Arbor','Michigan Stadium'],['Michigan St','East Lansing','Spartan Stadium'],['Penn State','University Park','Beaver Stadium'],['Wisconsin','Madison','Camp Randall Stadium'],['Iowa','Iowa City','Kinnick Stadium'],['Nebraska','Lincoln','Memorial Stadium'],['Minnesota','Minneapolis','Huntington Bank Stadium'],['Illinois','Champaign','Memorial Stadium'],['Indiana','Bloomington','Memorial Stadium'],['Purdue','West Lafayette','Ross-Ade Stadium'],['Northwestern','Evanston','Ryan Field'],['Rutgers','Piscataway','SHI Stadium'],['Maryland','College Park','SECU Stadium'],['Oregon','Eugene','Autzen Stadium'],['Washington','Seattle','Husky Stadium'],['USC','Los Angeles','Los Angeles Memorial Coliseum'],['UCLA','Pasadena','Rose Bowl'],['Notre Dame','Notre Dame','Notre Dame Stadium'],['Clemson','Clemson','Memorial Stadium'],['Florida State','Tallahassee','Doak Campbell Stadium'],['Miami','Miami Gardens','Hard Rock Stadium'],['North Carolina','Chapel Hill','Kenan Memorial Stadium'],['NC State','Raleigh','Carter-Finley Stadium'],['Duke','Durham','Wallace Wade Stadium'],['Wake Forest','Winston-Salem','Allegacy Federal Credit Union Stadium'],['Virginia Tech','Blacksburg','Lane Stadium'],['Virginia','Charlottesville','Scott Stadium'],['Boston College','Chestnut Hill','Alumni Stadium'],['Georgia Tech','Atlanta','Bobby Dodd Stadium'],['Pitt','Pittsburgh','Acrisure Stadium'],['Syracuse','Syracuse','JMA Wireless Dome'],['Louisville','Louisville','L&N Federal Credit Union Stadium'],['TCU','Fort Worth','Amon G. Carter Stadium'],['Baylor','Waco','McLane Stadium'],['Oklahoma State','Stillwater','Boone Pickens Stadium'],['Kansas State','Manhattan','Bill Snyder Family Stadium'],['Kansas','Lawrence','David Booth Kansas Memorial Stadium'],['Iowa State','Ames','Jack Trice Stadium'],['Texas Tech','Lubbock','Jones AT&T Stadium'],['West Virginia','Morgantown','Milan Puskar Stadium'],['Houston','Houston','TDECU Stadium'],['BYU','Provo','LaVell Edwards Stadium'],['Utah','Salt Lake City','Rice-Eccles Stadium'],['Colorado','Boulder','Folsom Field'],['Arizona','Tucson','Arizona Stadium'],['Arizona State','Tempe','Mountain America Stadium'],['California','Berkeley','California Memorial Stadium'],['Stanford','Stanford','Stanford Stadium'],['Washington State','Pullman','Gesa Field'],['Oregon State','Corvallis','Reser Stadium'],['Cincinnati','Cincinnati','Nippert Stadium'],['UCF','Orlando','FBC Mortgage Stadium'],['SMU','Dallas','Gerald J. Ford Stadium'],['Memphis','Memphis','Simmons Bank Liberty Stadium'],['Tulane','New Orleans','Yulman Stadium'],['Navy','Annapolis','Navy-Marine Corps Memorial Stadium'],['Army','West Point','Michie Stadium'],['Boise State','Boise','Albertsons Stadium'],['Fresno State','Fresno','Valley Children’s Stadium'],['San Diego State','San Diego','Snapdragon Stadium'],['UNLV','Las Vegas','Allegiant Stadium'],['Air Force','USAF Academy','Falcon Stadium'],['App State','Boone','Kidd Brewer Stadium'],['Coastal Carolina','Conway','Brooks Stadium'],['Liberty','Lynchburg','Williams Stadium'],['James Madison','Harrisonburg','Bridgeforth Stadium'],['Marshall','Huntington','Joan C. Edwards Stadium'],['Toledo','Toledo','Glass Bowl'],['Miami (OH)','Oxford','Yager Stadium'],['Ohio','Athens','Peden Stadium'],['Buffalo','Buffalo','UB Stadium'],['UConn','East Hartford','Rentschler Field'],['UMass','Amherst','McGuirk Alumni Stadium'],['East Carolina','Greenville','Dowdy-Ficklen Stadium'],['South Florida','Tampa','Raymond James Stadium'],['Temple','Philadelphia','Lincoln Financial Field'],['Tulsa','Tulsa','H.A. Chapman Stadium'],['Rice','Houston','Rice Stadium'],['UTSA','San Antonio','Alamodome'],['UTEP','El Paso','Sun Bowl'],['UAB','Birmingham','Protective Stadium'],['Southern Miss','Hattiesburg','M.M. Roberts Stadium'],['Louisiana Tech','Ruston','Joe Aillet Stadium'],['Western Kentucky','Bowling Green','Houchens-Smith Stadium'],['Middle Tennessee','Murfreesboro','Johnny “Red” Floyd Stadium'],['North Texas','Denton','DATCU Stadium'],['Old Dominion','Norfolk','S.B. Ballard Stadium'],['Charlotte','Charlotte','Jerry Richardson Stadium'],['FIU','Miami','FIU Stadium'],['Florida Atlantic','Boca Raton','FAU Stadium'],['Jacksonville State','Jacksonville','Burgess-Snow Field'],['Kennesaw State','Kennesaw','Fifth Third Stadium'],['Sam Houston','Huntsville','Bowers Stadium'],['Delaware','Newark','Delaware Stadium'],['Missouri State','Springfield','Plaster Stadium'],['North Dakota State','Fargo','Fargodome'],['Sacramento State','Sacramento','Hornet Stadium'],['Akron','Akron','InfoCision Stadium'],['Ball State','Muncie','Scheumann Stadium'],['Bowling Green','Bowling Green','Doyt Perry Stadium'],['Central Michigan','Mount Pleasant','Kelly/Shorts Stadium'],['Eastern Michigan','Ypsilanti','Rynearson Stadium'],['Kent State','Kent','Dix Stadium'],['Northern Illinois','DeKalb','Huskie Stadium'],['Western Michigan','Kalamazoo','Waldo Stadium'],['New Mexico State','Las Cruces','Aggie Memorial Stadium'],['Colorado State','Fort Collins','Canvas Stadium'],['Hawaii','Honolulu','Clarence T.C. Ching Athletics Complex'],['Nevada','Reno','Mackay Stadium'],['New Mexico','Albuquerque','University Stadium'],['San Jose State','San Jose','CEFCU Stadium'],['Utah State','Logan','Maverik Stadium'],['Wyoming','Laramie','War Memorial Stadium'],['Arkansas State','Jonesboro','Centennial Bank Stadium'],['Georgia Southern','Statesboro','Paulson Stadium'],['Georgia State','Atlanta','Center Parc Stadium'],['Louisiana','Lafayette','Cajun Field'],['UL Monroe','Monroe','JPS Field at Malone Stadium'],['South Alabama','Mobile','Hancock Whitney Stadium'],['Texas State','San Marcos','UFCU Stadium'],['Troy','Troy','Veterans Memorial Stadium'],['South Dakota State','Brookings','Dana J. Dykhouse Stadium'],['Montana','Missoula','Washington-Grizzly Stadium'],['Montana State','Bozeman','Bobcat Stadium'],['Villanova','Villanova','Villanova Stadium'],['North Carolina A&T','Greensboro','Truist Stadium'],['Jackson State','Jackson','Mississippi Veterans Memorial Stadium'],['South Carolina State','Orangeburg','Oliver C. Dawson Stadium'],['Harvard','Cambridge','Harvard Stadium'],['Yale','New Haven','Yale Bowl'],['Penn','Philadelphia','Franklin Field'],['Princeton','Princeton','Princeton Stadium'],['North Dakota','Grand Forks','Alerus Center'],['South Dakota','Vermilion','DakotaDome'],['Illinois State','Normal','Hancock Stadium'],['Youngstown State','Youngstown','Stambaugh Stadium'],['UC Davis','Davis','UC Davis Health Stadium'],['Weber State','Ogden','Stewart Stadium'],['Idaho','Moscow','Kibbie Dome'],['Eastern Washington','Cheney','Roos Field'],['Grand Valley State','Allendale','Lubbers Stadium'],['Ferris State','Big Rapids','Top Taggart Field'],['Northwest Missouri State','Maryville','Bearcat Stadium'],['Valdosta State','Valdosta','Bazemore-Hyder Stadium'],['Pittsburg State','Pittsburg','Carnie Smith Stadium'],['Shepherd','Shepherdstown','Ram Stadium'],['West Florida','Pensacola','Pen Air Field'],['Colorado School of Mines','Golden','Marv Kay Stadium'],['Holy Cross','Worcester','Fitton Field']
 ];
 function normKey(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');}
 const VENUES=new Map();for(const [name,city,stadium] of VENUE_LIST)VENUES.set(normKey(name),{city,stadium});
 const STATE_NAMES={AL:'Alabama',AK:'Alaska',AZ:'Arizona',AR:'Arkansas',CA:'California',CO:'Colorado',CT:'Connecticut',DE:'Delaware',DC:'District of Columbia',FL:'Florida',GA:'Georgia',HI:'Hawaii',ID:'Idaho',IL:'Illinois',IN:'Indiana',IA:'Iowa',KS:'Kansas',KY:'Kentucky',LA:'Louisiana',ME:'Maine',MD:'Maryland',MA:'Massachusetts',MI:'Michigan',MN:'Minnesota',MS:'Mississippi',MO:'Missouri',MT:'Montana',NE:'Nebraska',NV:'Nevada',NH:'New Hampshire',NJ:'New Jersey',NM:'New Mexico',NY:'New York',NC:'North Carolina',ND:'North Dakota',OH:'Ohio',OK:'Oklahoma',OR:'Oregon',PA:'Pennsylvania',RI:'Rhode Island',SC:'South Carolina',SD:'South Dakota',TN:'Tennessee',TX:'Texas',UT:'Utah',VT:'Vermont',VA:'Virginia',WA:'Washington',WV:'West Virginia',WI:'Wisconsin',WY:'Wyoming'};
 const CONF_SHORT={'Southeastern Conference':'SEC','Big Ten Conference':'B1G','Atlantic Coast Conference':'ACC','Big 12 Conference':'BIG 12','American Athletic Conference':'AAC','Mountain West Conference':'MWC','Mid-American Conference':'MAC','Conference USA':'C-USA','Sun Belt Conference':'SUN BELT','Pac-12 Conference':'PAC-12','Pac-12':'PAC-12','Big East Conference':'BIG EAST','FBS Independents':'IND','Independent':'IND','Ivy League':'IVY','Southwestern Athletic Conference':'SWAC','Mid-Eastern Athletic Conference':'MEAC','Missouri Valley Football Conference':'MVFC','Big Sky Conference':'BIG SKY','Colonial Athletic Association':'CAA','Coastal Athletic Association':'CAA','Southern Conference':'SOCON','Southland Conference':'SOUTHLAND','Patriot League':'PATRIOT','Pioneer Football League':'PIONEER','Great Lakes Intercollegiate Athletic Conference':'GLIAC','Northern Sun Intercollegiate Conference':'NSIC','Mid-America Intercollegiate Athletics Association':'MIAA','Gulf South Conference':'GULF SOUTH','Lone Star Conference':'LONE STAR','Great American Conference':'GAC','Pennsylvania State Athletic Conference':'PSAC','South Atlantic Conference':'SAC','Rocky Mountain Athletic Conference':'RMAC','Central Intercollegiate Athletic Association':'CIAA','Southern Intercollegiate Athletic Conference':'SIAC'};
 const MASCOT_RULES=[['wolverine','wolverine','WOLVERINE'],['buckeye','buckeye','BUCKEYE'],['crimson tide','elephant','ELEPHANT'],['notre dame','irish','LEPRECHAUN'],['fighting irish','irish','LEPRECHAUN'],['tiger','tiger','TIGER'],['bulldog','bulldog','BULLDOG'],['gator','gator','GATOR'],['longhorn','longhorn','LONGHORN'],['trojan','trojan','TROJAN'],['wildcat','wildcat','WILDCAT'],['bearcat','bear','BEARCAT'],['bear','bear','BEAR'],['eagle','eagle','EAGLE'],['duck','duck','DUCK'],['husky','husky','HUSKY'],['badger','badger','BADGER'],['spartan','spartan','SPARTAN'],['hawkeye','eagle','HAWKEYE'],['cornhusker','generic','CORN HUSKER'],['seminole','irish','SEMINOLE'],['hurricane','generic','HURRICANE'],['wolfpack','wolf','WOLF PACK'],['wolf','wolf','WOLF'],['lion','tiger','LION'],['cougar','wildcat','COUGAR'],['panther','wildcat','PANTHER'],['ram','ram','RAM'],['bull','bull','BULL'],['mustang','bull','MUSTANG'],['knight','spartan','KNIGHT'],['volunteer','generic','VOLUNTEER'],['commodore','generic','COMMODORE'],['rebel','generic','REBEL'],['razorback','bull','RAZORBACK'],['cardinal','eagle','CARDINAL'],['horned frog','gator','HORNED FROG'],['cyclone','generic','CYCLONE'],['jayhawk','eagle','JAYHAWK'],['cowboy','generic','COWBOY'],['red raider','generic','RAIDER'],['mountaineer','generic','MOUNTAINEER'],['demon deacon','generic','DEACON'],['blue devil','generic','BLUE DEVIL'],['hokie','generic','HOKIE'],['cavalier','generic','CAVALIER'],['yellow jacket','generic','YELLOW JACKET'],['orange','generic','ORANGE'],['aggie','generic','AGGIE'],['gopher','badger','GOLDEN GOPHER'],['terrapin','gator','TERRAPIN'],['bison','bull','BISON'],['jackrabbit','wildcat','JACKRABBIT'],['grizzly','bear','GRIZZLY'],['bobcat','wildcat','BOBCAT'],['spider','generic','SPIDER'],['tribe','generic','TRIBE'],['flame','generic','FLAME']];
 const TEAM_MASCOTS={ohiostate:['buckeye','BUCKEYE'],pennstate:['lion','NITTANY LION'],notredame:['irish','FIGHTING IRISH'],michiganstate:['spartan','SPARTAN'],floridastate:['irish','SEMINOLE'],oklahomastate:['generic','COWBOY'],iowastate:['generic','CYCLONE'],kansasstate:['wildcat','WILDCAT'],ncstate:['wolf','WOLF PACK'],arizonastate:['generic','SUN DEVIL'],utahstate:['bull','AGGIE'],washingtonstate:['wildcat','COUGAR'],oregonstate:['badger','BEAVER'],texasam:['generic','AGGIE'],texastech:['generic','RED RAIDER'],olemiss:['generic','REBEL'],lsu:['tiger','TIGER'],usc:['trojan','TROJAN'],ucla:['badger','BRUIN'],tcu:['generic','HORNED FROG'],smu:['bull','MUSTANG'],byu:['wildcat','COUGAR'],ucf:['spartan','KNIGHT'],miami:['generic','HURRICANE'],miamioh:['generic','REDHAWK'],pittsburgh:['wildcat','PANTHER'],syracuse:['generic','ORANGE'],louisville:['eagle','CARDINAL'],clemson:['tiger','TIGER'],auburn:['tiger','TIGER'],alabama:['elephant','CRIMSON TIDE'],georgia:['bulldog','BULLDOG'],florida:['gator','GATOR'],tennessee:['generic','VOLUNTEER'],kentucky:['wildcat','WILDCAT'],southcarolina:['generic','GAMECOCK'],arkansas:['bull','RAZORBACK'],missouri:['tiger','TIGER'],vanderbilt:['generic','COMMODORE'],texas:['longhorn','LONGHORN'],oklahoma:['generic','SOONER'],nebraska:['generic','CORN HUSKER'],wisconsin:['badger','BADGER'],minnesota:['badger','GOLDEN GOPHER'],iowa:['eagle','HAWKEYE'],illinois:['generic','FIGHTING ILLINI'],indiana:['generic','HOOSIER'],purdue:['generic','BOILERMAKER'],northwestern:['wildcat','WILDCAT'],maryland:['gator','TERRAPIN'],rutgers:['spartan','SCARLET KNIGHT'],michigan:['wolverine','WOLVERINE'],oregon:['duck','DUCK'],washington:['husky','HUSKY'],stanford:['eagle','CARDINAL'],california:['bear','GOLDEN BEAR'],bostoncollege:['eagle','EAGLE'],duke:['generic','BLUE DEVIL'],northcarolina:['ram','TAR HEEL'],virginia:['generic','CAVALIER'],virginiatech:['generic','HOKIE'],westvirginia:['generic','MOUNTAINEER'],baylor:['bear','BEAR'],houston:['wildcat','COUGAR'],cincinnati:['bear','BEARCAT'],memphis:['tiger','TIGER'],tulane:['eagle','GREEN WAVE'],navy:['generic','MIDSHIPMAN'],army:['generic','BLACK KNIGHT'],airforce:['eagle','FALCON'],boisestate:['generic','BRONCO'],fresnostate:['bulldog','BULLDOG'],sandiegostate:['generic','AZTEC'],colorado:['bull','BUFFALO'],coloradostate:['ram','RAM'],arizona:['wildcat','WILDCAT'],utah:['eagle','UTE'],northtexas:['eagle','MEAN GREEN'],utsa:['wildcat','ROADRUNNER'],rice:['eagle','OWL'],tulsa:['generic','GOLDEN HURRICANE'],eastcarolina:['generic','PIRATE'],charlotte:['generic','49ER'],temple:['eagle','OWL'],toledo:['generic','ROCKET'],buffalo:['bull','BULL'],ohio:['wildcat','BOBCAT'],akron:['generic','ZIP'],kentstate:['eagle','GOLDEN FLASH'],bowlinggreen:['eagle','FALCON'],westernmichigan:['bull','BRONCO'],centralmichigan:['generic','CHIPPEWA'],easternmichigan:['eagle','EAGLE'],ballstate:['generic','CARDINAL'],northernillinois:['husky','HUSKY'],westernkentucky:['generic','HILLTOPPER'],middletennessee:['generic','BLUE RAIDER'],louisianatech:['bulldog','BULLDOG'],southernmiss:['eagle','GOLDEN EAGLE'],olddominion:['generic','MONARCH'],marshall:['generic','THUNDERING HERD'],appalachianstate:['generic','MOUNTAINEER'],georgiasouthern:['eagle','EAGLE'],southalabama:['bull','JAGUAR'],texasstate:['wildcat','BOBCAT'],southflorida:['bull','BULL'],troy:['generic','TROJAN'],jamesmadison:['bulldog','DUKE'],liberty:['eagle','FLAME'],jacksonvillestate:['generic','GAMECOCK'],samhouston:['bear','BEARKAT'],kennesawstate:['eagle','OWL'],delaware:['generic','BLUE HEN'],villanova:['wildcat','WILDCAT'],northdakotastate:['bull','BISON'],southdakotastate:['wildcat','JACKRABBIT'],montana:['bear','GRIZZLY'],montanastate:['wildcat','BOBCAT'],yale:['bulldog','BULLDOG'],harvard:['generic','CRIMSON'],grandvalleystate:['generic','LAKER'],ferrisstate:['bulldog','BULLDOG'],valdostastate:['generic','BLAZER'],minnesotastate:['wildcat','MAVERICK'],pittsburgstate:['generic','GORILLA'],westflorida:['eagle','ARGONAUT'],northwestmissouristate:['bear','BEARCAT'],fiu:['wildcat','PANTHER'],kentstate:['eagle','GOLDEN FLASH'],massachusetts:['generic','MINUTEMAN'],notredame:['irish','FIGHTING IRISH']};
 function normWords(s){return String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();}
 function mascotFor(team){
  const name=String(team?.name||'Team').replace(/\([^)]*\)/g,' ').trim();
  const mapped=TEAM_MASCOTS[normKey(name)];if(mapped)return {type:mapped[0],label:mapped[1]};
  const key=' '+normWords(name)+' ';
  for(const [word,type,label] of MASCOT_RULES)if(key.includes(' '+word+' '))return {type,label};
  const words=name.split(/\s+/);let last=(words[words.length-1]||'TEAM').toUpperCase();
  if(/^(STATE|TECH|UNIVERSITY|COLLEGE|SCHOOL|A&M|DAME|INSTITUTE|INTERNATIONAL)$/.test(last))last=(team?.abbr||words[0]||'TEAM').toUpperCase();
  return {type:'generic',label:last};
 }

 /* Small utilities. */
 function clean(value,max){return value==null?'':String(value).trim().slice(0,max||160);}
 function toNumber(value){if(value==null||value==='')return null;const n=Number(value);return Number.isFinite(n)?n:null;}
 function clamp(n,lo,hi){return Math.max(lo,Math.min(hi,n));}
 function round(n,d=0){const p=Math.pow(10,d);return Math.round(n*p)/p;}
 function hash(str){let h=2166136261>>>0;const s=String(str||'');for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
 function prand(seed){const h=hash(seed);return (h%10000)/10000;}
 function normName(v){return String(v==null?'':v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');}
 function readField(map,key){try{if(map==null)return null;if(typeof root.ds_map_exists==='function'&&typeof root.ds_map_find_value==='function')return root.ds_map_exists(map,key)?root.ds_map_find_value(map,key):null;return typeof map==='object'?map[key]:null;}catch(_){return null;}}
 function listSize(list){try{if(list==null)return 0;if(typeof root.ds_list_size==='function'){const n=Number(root.ds_list_size(list));if(Number.isFinite(n))return n;}if(Array.isArray(list))return list.length;if(typeof list.length==='number')return list.length;}catch(_){}return 0;}
 function listAt(list,i){try{if(typeof root.ds_list_find_value==='function'&&!Array.isArray(list))return root.ds_list_find_value(list,i);return list?.[i];}catch(_){return null;}}
 function listValues(list){const out=[];const n=listSize(list);for(let i=0;i<n;i++){const v=listAt(list,i);if(v!=null)out.push(v);}return out;}
 function readListField(list,key){return listValues(list).map(x=>readField(x,key));}
 function numField(map,key,fallback){const n=toNumber(readField(map,key));return n==null?(fallback==null?null:fallback):n;}
 function hasMap(map){return map!=null&&(typeof map==='object'||typeof map==='function');}

 let matchup=null,headgearPick=null,pickKey='';
 function teamByField(master,id){
  const teams=master&&master.gmlteamlist;if(teams==null)return null;
  let indexed=null;
  try{const n=listSize(teams);for(let i=0;i<n;i++){const t=listAt(teams,i);if(t==null)continue;if(toNumber(readField(t,'uid'))===id)return t;if(i===id&&!indexed)indexed=t;}}catch(_){}
  return indexed;
 }
 function teamLabel(team,fallback){const value=readField(team,'name');const name=clean(typeof value==='string'||typeof value==='number'?value:'',120);return name||fallback;}
 function nativeMatchup(){
  try{
   const master=root.RBC27?.master?.();
   if(!master||root.global?.gmlexhibition||root.global?.rbCollegeExhibition)return null;
   const schedule=master.gmlschedule,teams=master.gmlteamlist;
   if(schedule==null||teams==null||!root.ds_exists?.(schedule,2))return null;
   const myId=toNumber(master.gmlmyteam_id);
   if(myId===null||myId<0)return null;
   const currentWeek=toNumber(master.gmlweek)||1;
   const myTeam=teamByField(master,myId),myLabel=teamLabel(myTeam,'Your Team');
   let best=null;
   for(let i=0;i<listSize(schedule);i++){
    const fixture=listAt(schedule,i);if(fixture==null)continue;
    const rawAway=toNumber(readField(fixture,'away_team')),rawHome=toNumber(readField(fixture,'home_team'));
    if(rawAway===null||rawHome===null||rawAway===rawHome)continue;
    const awayTeam=teamByField(master,rawAway),homeTeam=teamByField(master,rawHome);
    const awayId=toNumber(readField(awayTeam,'uid'))??rawAway,homeId=toNumber(readField(homeTeam,'uid'))??rawHome;
    if(awayId!==myId&&homeId!==myId)continue;
    const awayScore=toNumber(readField(fixture,'away_score')),homeScore=toNumber(readField(fixture,'home_score'));
    const played=awayScore!==null&&homeScore!==null&&awayScore>=0&&homeScore>=0;
    if(played)continue;
    const week=toNumber(readField(fixture,'week'))||0;if(week<currentWeek)continue;
    if(!best||week<best.week){best={week,away:teamLabel(awayTeam,awayId===myId?myLabel:'Away'),home:teamLabel(homeTeam,homeId===myId?myLabel:'Home'),stadium:clean(readField(homeTeam,'stadium')||readField(homeTeam,'stadium_name')||'',160)||null};}
   }
   if(!best)return null;
   let broadcast=null;try{const b=root.RBUBroadcastSettings?.get?.();broadcast=clean(b?.network||b?.package||'',120)||null;}catch(_){}
   return {home:best.home,away:best.away,stadium:best.stadium,weather:null,broadcast,homeRank:null,awayRank:null,stakes:best.week>0?'Week '+best.week+' regular season':null,source:'schedule'};
  }catch(_){return null;}
 }
 function setMatchup(data){
  if(!data||typeof data!=='object')return false;
  const home=clean(data.home,120),away=clean(data.away,120);if(!home||!away)return false;
  matchup={home,away,stadium:clean(data.stadium,160)||null,weather:clean(data.weather,120)||null,broadcast:clean(data.broadcast,120)||null,homeRank:data.homeRank!=null?clean(data.homeRank,8)||null:null,awayRank:data.awayRank!=null?clean(data.awayRank,8)||null:null,stakes:clean(data.stakes,200)||null};
  headgearPick=null;if(root.document?.getElementById('rbgcd-overlay'))refresh();return true;
 }
 function currentMatchup(){
  const coach=root.RBECoachDashboard?.coachSide?.()==='college';
  // A live exhibition wins when its mode flag is active, or for non-Coach views.
  // Stale preview data never overrides an active College Coach Mode save.
  const live=root.RBEStadiumPreview?.readState?.();
  const exhibitionLive=!!(root.global?.gmlexhibition||root.global?.rbCollegeExhibition);
  if(live&&live.home&&live.away&&(!coach||exhibitionLive))return {home:clean(live.home,120),away:clean(live.away,120),stadium:clean(live.stadium,160)||null,weather:clean(live.weather,120)||null,broadcast:clean(live.broadcast,120)||null,homeRank:null,awayRank:null,stakes:null,source:'exhibition'};
  if(coach)return nativeMatchup();
  if(matchup)return {...matchup,source:'manual'};
  return nativeMatchup();
 }

 /* Device-local preferences. */
 function prefersReducedMotion(){try{return !!root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;}catch(_){return false;}}
 function lowEffectsOn(){try{return !!root.RBEFeatureHub?.lowEffects;}catch(_){return false;}}
 function lowPowerDevice(){try{const dm=Number(root.navigator?.deviceMemory);if(Number.isFinite(dm)&&dm>0&&dm<=2)return true;const hc=Number(root.navigator?.hardwareConcurrency);if(Number.isFinite(hc)&&hc>0&&hc<=2)return true;}catch(_){}return false;}
 function normalizeSettings(value){const v=value&&typeof value==='object'?value:{};return {animations:['full','lite','off'].includes(v.animations)?v.animations:'full',auto:v.auto!==false,voice:v.voice!==false,audio:v.audio!==false,volume:Number.isFinite(Number(v.volume))?clamp(Math.round(Number(v.volume)),0,100):65};}
 function defaultSettings(){const reduce=prefersReducedMotion();return normalizeSettings({animations:reduce?'off':(lowEffectsOn()||lowPowerDevice())?'lite':'full',auto:!reduce,voice:true,audio:true,volume:65});}
 function loadSettings(){try{const raw=storage()?.getItem(PREF_KEY);if(raw){const parsed=JSON.parse(raw);return normalizeSettings({...defaultSettings(),...parsed});}}catch(_){}return defaultSettings();}
 function putSettings(value){const norm=normalizeSettings(value);try{storage()?.setItem(PREF_KEY,JSON.stringify(norm));}catch(_){}return norm;}
 let settings=loadSettings();
 function getSettings(){return {...settings};}
 function setSettings(patch){settings=putSettings({...settings,...(patch&&typeof patch==='object'?patch:{})});if(ui)applyPresentationSettings();return getSettings();}

 /* Memory: predictions, polls, hosts and recent lines per save. */
 function emptyMemory(){return {version:2,seasons:{}};}
 function loadMemory(){try{const raw=storage()?.getItem(MEM_KEY);if(raw){const parsed=JSON.parse(raw);if(parsed&&parsed.version===2&&parsed.seasons&&typeof parsed.seasons==='object')return parsed;}}catch(_){}return emptyMemory();}
 function saveMemory(mem){try{storage()?.setItem(MEM_KEY,JSON.stringify(mem));return true;}catch(_){return false;}}
 function saveSlot(){try{return String(root.RBC27Saves?.active?.()??'local');}catch(_){return 'local';}}
 function seasonMemory(mem,year,userTeam){
  const key=saveSlot()+'|'+year+'|'+(userTeam?.uid??userTeam?.name??'open');
  if(!mem.seasons[key])mem.seasons[key]={year,userTeam:userTeam?.name||'',predictions:{},polls:{},hosts:{},userPicks:{},headgear:{},watched:{},recentLines:[],leaders:[]};
  const s=mem.seasons[key];for(const k of ['predictions','polls','hosts','userPicks','headgear','watched'])if(!s[k]||typeof s[k]!=='object')s[k]={};
  if(!Array.isArray(s.recentLines))s.recentLines=[];if(!Array.isArray(s.leaders))s.leaders=[];return s;
 }
 function memoryFor(year,userTeam){const mem=loadMemory();return {mem,season:seasonMemory(mem,year,userTeam)};}
 function rememberLine(analystId,text){
  if(!text)return;const mem=loadMemory();const key=playback?.memKey;if(!key||!mem.seasons[key])return;
  const s=mem.seasons[key];if(!s.recentLines.includes(text)){s.recentLines.push(text);while(s.recentLines.length>50)s.recentLines.shift();saveMemory(mem);}
 }

 /* ------------------------------------------------------------------ *
  *  Team identity, colours and logos                                   *
  * ------------------------------------------------------------------ */
 const FALLBACK_PALETTES=[['#ba0c2f','#f4e7c3'],['#1e4d8c','#f0b429'],['#0b5d3b','#f2f2f2'],['#5b2d8e','#f1cb78'],['#c2410c','#10233f'],['#0f766e','#fde68a'],['#7f1d1d','#e5e7eb'],['#1e3a8a','#f97316'],['#3f6212','#fef3c7'],['#312e81','#fbbf24']];
 function parseColor(value){
  if(value==null)return null;
  if(typeof value==='number'&&Number.isFinite(value)){const n=value>>>0;return '#'+[n&255,(n>>8)&255,(n>>16)&255].map(x=>x.toString(16).padStart(2,'0')).join('');}
  let s=String(value).trim();
  if(/^\$[0-9a-f]{6}$/i.test(s))s='#'+s.slice(1);
  if(/^[0-9a-f]{6}$/i.test(s))s='#'+s;
  if(/^#[0-9a-f]{3}$/i.test(s))s='#'+s[1]+s[1]+s[2]+s[2]+s[3]+s[3];
  if(/^#[0-9a-f]{6}$/i.test(s))return s.toLowerCase();
  return null;
 }
 function rgb(hex){const h=parseColor(hex)||'#1b2a4a';return [parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];}
 function hsl(hex){const [r,g,b]=rgb(hex).map(v=>v/255);const max=Math.max(r,g,b),min=Math.min(r,g,b);let h=0,s=0,l=(max+min)/2;if(max!==min){const d=max-min;s=l>0.5?d/(2-max-min):d/(max+min);if(max===r)h=((g-b)/d+(g<b?6:0));else if(max===g)h=((b-r)/d+2);else h=((r-g)/d+4);h/=6;}return [h,s,l];}
 function chromaScore(hex){const [h,s,l]=hsl(hex);const boost=Math.min(s,(Math.min(l,1-l)*3)+0.15);return boost*(0.65+(1-Math.abs(l-0.46))*0.75);}
 function hueDistance(a,b){const d=Math.abs(hsl(a)[0]-hsl(b)[0]);return Math.min(d,1-d);}
 function textColorFor(hex){const [,s,l]=hsl(hex);return (l>0.62&&s<0.55)||l>0.78?'#0c1524':'#ffffff';}
 function lighten(hex,amt){const [r,g,b]=rgb(hex).map(v=>clamp(Math.round(v+255*amt),0,255));return '#'+[r,g,b].map(v=>v.toString(16).padStart(2,'0')).join('');}
 function darken(hex,amt){const [r,g,b]=rgb(hex).map(v=>clamp(Math.round(v*(1-amt)),0,255));return '#'+[r,g,b].map(v=>v.toString(16).padStart(2,'0')).join('');}
 function fallbackColors(name){const p=FALLBACK_PALETTES[hash(normName(name||'team'))%FALLBACK_PALETTES.length];return {primary:p[0],secondary:p[1],helmet:p[0],pants:p[0],accent:p[1]};}
 function teamColors(meta,native,name){
  const src=meta?.colors||{};
  const candidates=[
   parseColor(src.shirt),parseColor(src.helmet),parseColor(src.tertiary),parseColor(src.pants),
   parseColor(readField(native,'colshirt')),parseColor(readField(native,'colhelmet')),parseColor(readField(native,'coltertiary')),parseColor(readField(native,'colpants'))
  ].filter(Boolean);
  const unique=[...new Set(candidates)];
  const chroma=unique.filter(c=>chromaScore(c)>0.2).sort((a,b)=>chromaScore(b)-chromaScore(a));
  let primary=chroma[0]||unique.slice().sort((a,b)=>hsl(a)[2]-hsl(b)[2])[0]||fallbackColors(name).primary;
  let secondary=chroma.find(c=>c!==primary&&hueDistance(c,primary)>0.09);
  if(!secondary){
   const uniq2=unique.filter(c=>c!==primary).sort((a,b)=>{const da=Math.abs(chromaScore(a)-0.36),db=Math.abs(chromaScore(b)-0.36);return da-db;});
   secondary=uniq2[0]||(hsl(primary)[2]>0.55?'#101827':'#f5f1de');
  }
  if(chromaScore(secondary)<0.12&&hueDistance(secondary,primary)<0.06)secondary=hsl(primary)[2]>0.5?'#101827':'#f5f1de';
  const helmet=parseColor(src.helmet)||parseColor(readField(native,'colhelmet'))||primary;
  const pants=parseColor(src.pants)||parseColor(readField(native,'colpants'))||'#f3f4f6';
  const accent=parseColor(src.tertiary)||secondary;
  const fb=fallbackColors(name);
  if(!unique.length){primary=fb.primary;secondary=fb.secondary;}
  return {primary,secondary,helmet,pants,accent,onPrimary:textColorFor(primary),onSecondary:textColorFor(secondary)};
 }
 const CONF_ABBR=new Set(['SEC','B1G','ACC','BIG12','BIG 12','PAC12','PAC-12','AAC','MWC','MAC','CUSA','C-USA','SUN','SBC','BIGEAST','BIG EAST','IND','FBS','FCS','D2','D3','IVY','SWAC','MEAC','MVFC','CAA','SOCON','PAT','PFL','GLIAC','NSIC','MIAA','GSC','LSC','GAC','PSAC','SAC','RMAC','CIAA','SIAC']);
 function abbrFor(name,meta,conference){
  const list=Array.isArray(meta?.abbreviations)?meta.abbreviations:[];
  const confKeys=new Set([String(conference||'').toUpperCase(),String(meta?.nativeConference||'').toUpperCase(),...[...CONF_ABBR].map(x=>x.toUpperCase())]);
  const good=list.map(x=>String(x||'').trim()).filter(x=>x&&!confKeys.has(x.toUpperCase())&&!/^(SEC|ACC|B1G|BIG|PAC|AAC|MWC|MAC|CUSA|SUN|FBS|FCS|D2|D3)/i.test(x));
  if(good.length){const short=good.filter(x=>x.length<=4).sort((a,b)=>(/[A-Z]/.test(b)?1:0)-(/[A-Z]/.test(a)?1:0)||a.length-b.length)[0];if(short)return short.toUpperCase().slice(0,4);}
  const words=String(name||'Team').replace(/[()]/g,' ').split(/\s+/).filter(Boolean);
  if(words.length===1)return words[0].slice(0,3).toUpperCase();
  return words.slice(0,3).map(w=>w[0]).join('').toUpperCase();
 }
 function makeRegistry(list){
  const byUid=new Map(),byName=new Map();
  for(const raw of list||[]){
   if(!raw||typeof raw!=='object')continue;
   if(raw.sport&&raw.sport!=='college')continue;
   const uid=toNumber(raw.nativeUid);
   if(uid!=null)byUid.set(uid,raw);
   const names=[raw.name,...(Array.isArray(raw.names)?raw.names:[])].filter(Boolean);
   for(const n of names){const k=normName(n);if(k&&!byName.has(k))byName.set(k,raw);}
  }
  return {byUid,byName,source:'native'};
 }
 const metaCache={loaded:false,loading:null,list:[],registry:makeRegistry([])};
 function ingestMeta(payload){
  let list=[];try{if(Array.isArray(payload))list=payload;else if(Array.isArray(payload?.teams))list=payload.teams;}catch(_){}
  metaCache.list=list.filter(t=>t&&t.sport==='college'&&(t.league==='FBS'||t.league==='FCS'||t.league==='D2'||t.league==='D3'));
  metaCache.registry=makeRegistry(metaCache.list);
  metaCache.loaded=true;
  return metaCache.registry;
 }
 function loadTeamRegistry(done){
  if(metaCache.loaded){done?.();return;}
  if(metaCache.loading){metaCache.loading.then(()=>done?.());return;}
  if(typeof root.fetch!=='function'){metaCache.loaded=true;done?.();return;}
  metaCache.loading=(async function(){
   try{
    const res=await root.fetch('js/master-teams.json',{cache:'force-cache'});
    if(res&&res.ok)ingestMeta(await res.json());
   }catch(_){}
   metaCache.loaded=true;metaCache.loading=null;done?.();
  })();
 }
 loadTeamRegistry();
 function lookupMeta(registry,uid,name){
  if(!registry)return null;
  if(uid!=null&&registry.byUid?.has(uid))return registry.byUid.get(uid);
  const k=normName(name);return k&&registry.byName?.has(k)?registry.byName.get(k):null;
 }
 function yearOfRecord(meta,map,eraYear){try{return map?.[eraYear]??map?.[String(eraYear)]??null;}catch(_){return null;}}
 function normalizeDivision(value){
  const s=String(value||'').toUpperCase();
  if(/FBS|DIVISION I\b|D1/.test(s)&&!/FCS/.test(s))return 'FBS';
  if(/FCS|I-AA|1-AA/.test(s))return 'FCS';
  if(/D2|DIVISION II|DIV II/.test(s))return 'D2';
  if(/D3|DIVISION III|DIV III/.test(s))return 'D3';
  return s||'FBS';
 }
 function seasonYearFor(master){
  const raw=toNumber(master?.gmlyear??master?.gmlseason);
  let base=null;try{const h=Number(root.RBC27CoachMode?.historicalYear?.());if(Number.isFinite(h)&&h>=1998)base=Math.floor(h);}catch(_){}
  if(raw!=null&&raw>=1998)return Math.min(2100,Math.floor(raw));
  if(base!=null)return Math.floor(base+Math.max(0,(raw??1)-1));
  return Math.floor(2026+Math.max(0,(raw??1)-1));
 }
 function logoUrlFor(meta){
  const id=meta?.espnTeamId;
  if(id==null||id==='')return null;
  return ESPN_LOGO_BASE+encodeURIComponent(String(id))+'.png';
 }
 function crestData(team,size){
  try{
   const d=root.document;if(!d?.createElement)return null;
   const c=d.createElement('canvas');c.width=size||48;c.height=size||48;const ctx=c.getContext?.('2d');if(!ctx)return null;
   drawCrest(ctx,team,0,0,size||48);return c.toDataURL?.('image/png')||null;
  }catch(_){return null;}
 }
 const POSITION_LABELS={1:'QB',2:'RB',3:'WR',4:'TE',5:'OL',6:'DL',7:'LB',8:'DB',9:'DEF',10:'K',11:'P'};
 const STAT_LABELS={passYds:'PASS YDS',passTd:'PASS TD',ints:'INT',compPct:'COMP %',rushYds:'RUSH YDS',rushTd:'RUSH TD',rushAtt:'CARRIES',recYds:'REC YDS',recTd:'REC TD',catches:'CATCHES',tackles:'TACKLES',sacks:'SACKS',defInts:'INT',fgMade:'FG MADE',fgAtt:'FG ATT'};
 const STAT_WORDS={passYds:'passing yards',passTd:'passing touchdowns',ints:'interceptions',compPct:'completion percentage',rushYds:'rushing yards',rushTd:'rushing touchdowns',rushAtt:'carries',recYds:'receiving yards',recTd:'receiving touchdowns',catches:'catches',tackles:'tackles',sacks:'sacks',defInts:'interceptions',fgMade:'field goals',fgAtt:'field goal attempts'};
 function playerName(p){
  const first=clean(readField(p,'fname')||readField(p,'first')||readField(p,'first_name'),40);
  const last=clean(readField(p,'lname')||readField(p,'last')||readField(p,'last_name'),40);
  const full=clean(readField(p,'name'),80);
  return full||[first,last].filter(Boolean).join(' ')||'';
 }
 function playerStat(p,key){
  const n=toNumber(readField(p,'season_'+key));
  return n==null?null:n;
 }
 function buildPlayer(p,team){
  const name=playerName(p);if(!name)return null;
  const posNum=toNumber(readField(p,'position'));
  const pos=POSITION_LABELS[posNum]||'ATH';
  const condition=toNumber(readField(p,'condition'));
  const skill=toNumber(readField(p,'skill'));
  const stars=toNumber(readField(p,'stars'));
  const number=toNumber(readField(p,'number')??readField(p,'jersey_number'));
  const rawYear=readField(p,'year')??readField(p,'class')??readField(p,'school_year');
  const fields=[];let weight=0,group='other';
  const push=(key,label,unit)=>{const v=playerStat(p,key);if(v!=null&&Number.isFinite(v)){fields.push([label,v]);return v;}return null;};
  if(posNum===1){
   group='pass';const y=push('yards','PASS_YDS','yds'),td=push('touchdowns','PASS_TD','td'),it=push('int','INT',''),comp=playerStat(p,'complete'),att=playerStat(p,'attempts');
   if(comp!=null&&att&&att>0)fields.push(['COMP_PCT',Math.round(comp/att*100)+'%']);
   const ry=playerStat(p,'rush_yards'),rtd=playerStat(p,'rush_touchdowns');
   weight=(y||0)*0.45+(td||0)*24+(ry||0)*0.35+(rtd||0)*8-(it||0)*3;
  }else if(posNum===2){
   group='rush';const y=push('rush_yards','RUSH_YDS','yds'),a=push('rush_attempts','CARRIES',''),td=push('rush_touchdowns','RUSH_TD','td');
   if(y!=null&&a&&a>0)fields.push(['YDS/CARRY',round(y/a,1)]);
   weight=(y||0)+(td||0)*28+(a||0)*0.1;
  }else if(posNum===3||posNum===4){
   group='rec';const y=push('yards','REC_YDS','yds'),c=push('complete','CATCHES',''),td=push('touchdowns','REC_TD','td');
   weight=(y||0)+(td||0)*28+(c||0)*0.6;
  }else if(posNum>=6&&posNum<=9){
   group='def';const tk=push('tackles','TACKLES',''),sk=push('sacks','SACKS',''),it=push('int','INT','');
   weight=(tk||0)+(sk||0)*9+(it||0)*12;
  }else if(posNum===10){
   group='kick';const made=push('complete','FG_MADE',''),att=push('attempts','FG_ATT','');
   weight=(made||0)*4;
  }
  const rating=(skill!=null?skill:0)+(stars!=null?stars*1.5:0);
  const statLine=fields.map(([k,v])=>v+' '+k.replace(/_/g,' ')).join(' • ');
  return {n:name,pos,posNum:posNum||0,posLabel:POSITION_LABELS[posNum]||pos,group,number,skill,stars,rating,condition,injured:condition!=null&&condition<0,lowCondition:condition!=null&&condition>=0&&condition<=30,yearLabel:rawYear!=null?clean(rawYear,20):null,fields,weight,statLine,team,teamName:team?.name||'',statSummary:fields.length?fields.map(([k,v])=>v+' '+({PASS_YDS:'passing yards',PASS_TD:'passing touchdowns',INT:'interceptions',COMP_PCT:'completion percentage',RUSH_YDS:'rushing yards',RUSH_TD:'rushing touchdowns',CARRIES:'carries',REC_YDS:'receiving yards',REC_TD:'receiving touchdowns',CATCHES:'catches',TACKLES:'tackles',SACKS:'sacks',FG_MADE:'field goals',FG_ATT:'field goal attempts'}[k]||k.replace(/_/g,' ').toLowerCase())).join(', '):''};
 }
 function speechForPlayer(p){
  if(!p)return '';
  if(p.fields.length&&p.statSummary)return p.n+' has '+p.statSummary+' this season for '+(p.teamName||'this team')+'.';
  if(p.posLabel)return p.n+' is a '+p.posLabel+' to watch for '+(p.teamName||'this team')+'.';
  return '';
 }

 /* ------------------------------------------------------------------ *
  *  Data model: schedule, records, poll, host, era, players, picks     *
  * ------------------------------------------------------------------ */
 function buildTeam(native,meta,uid,index,eraYear,modelMeta){
  const name=clean(meta?.name||teamLabel(native,'Team '+uid),80)||('Team '+uid);
  const eraConf=yearOfRecord(meta,meta?.conferenceByYear,eraYear)||clean(readField(native,'conference'),100)||'';
  const conference=typeof eraConf==='string'?eraConf:'';
  const eraDiv=yearOfRecord(meta,meta?.divisionByYear,eraYear)||meta?.league||'FBS';
  const division=normalizeDivision(eraDiv);
  const stateCode=clean(meta?.nativeState||meta?.location||'','4').toUpperCase();
  const stateName=STATE_NAMES[stateCode]||stateCode||'';
  const venue=VENUES.get(normKey(name));
  const nativeStadium=clean(readField(native,'stadium')||readField(native,'stadium_name')||'',140)||null;
  const nativeCity=clean(readField(native,'city')||readField(native,'location')||'',80)||null;
  const colors=teamColors(meta,native,name);
  const recordFallback=(()=>{const w=toNumber(readField(native,'wins')),l=toNumber(readField(native,'losses'));if(w==null||l==null)return null;const ties=toNumber(readField(native,'ties'))||0;return {wins:w,losses:l,ties,played:w+l+ties,pf:null,pa:null,text:w+'-'+l+(ties?'-'+ties:''),fromMap:true};})();
  const mascot=mascotFor({name});
  return {uid,index,native,meta:meta||null,name,abbr:abbrFor(name,meta,conference),conference,conferenceShort:CONF_SHORT[conference]||conference||'IND',division,stateCode,stateName,city:nativeCity||venue?.city||clean(meta?.city||'',80)||null,stadium:nativeStadium||venue?.stadium||clean(meta?.stadium||'',140)||null,venueKnown:!!venue||!!nativeStadium,colors,logoUrl:logoUrlFor(meta),espnTeamId:meta?.espnTeamId||null,crest:abbrFor(name,meta,conference),rivalUid:toNumber(meta?.rivalNativeUid),offenseRating:clamp(toNumber(readField(native,'offense'))??5,1,10),defenseRating:clamp(toNumber(readField(native,'defense'))??5,1,10),nativeRecord:recordFallback,record:recordFallback?{...recordFallback}:null,pollScore:0,pollOrder:null,rank:null,prevRank:null,movement:0,conferenceRank:null,conferenceRecord:null,lastResult:null,streak:0,mascot};
 }
 function computeRecords(teams,fixtures){
  const map=new Map();for(const t of teams)map.set(t.uid,{wins:0,losses:0,ties:0,played:0,pf:0,pa:0,confWins:0,confLosses:0,results:[]});
  const sorted=fixtures.slice().sort((a,b)=>a.week-b.week);
  for(const f of sorted){
   if(!f.played)continue;
   const a=map.get(f.away.uid),h=map.get(f.home.uid);if(!a||!h)continue;
   a.played++;h.played++;a.pf+=f.a;a.pa+=f.h;h.pf+=f.h;h.pa+=f.a;
   let resA='T',resH='T';
   if(f.a>f.h){a.wins++;h.losses++;resA='W';resH='L';if(f.conferenceGame){a.confWins++;h.confLosses++;}}
   else if(f.h>f.a){h.wins++;a.losses++;resA='L';resH='W';if(f.conferenceGame){h.confWins++;a.confLosses++;}}
   else{a.ties++;h.ties++;}
   f.result={away:resA,home:resH};
   a.results.push({week:f.week,win:resA==='W',tie:resA==='T',opponent:f.home,score:f.a+'-'+f.h,home:false,fixture:f});
   h.results.push({week:f.week,win:resH==='W',tie:resH==='T',opponent:f.away,score:f.h+'-'+f.a,home:true,fixture:f});
  }
  for(const t of teams){
   const s=map.get(t.uid);
   if(!s)continue;
   if(s.played>0){
    const pct=(s.wins+s.ties*0.5)/s.played;
    t.record={wins:s.wins,losses:s.losses,ties:s.ties,played:s.played,pf:s.pf,pa:s.pa,pct,margin:round((s.pf-s.pa)/s.played,1),ppg:round(s.pf/s.played,1),papg:round(s.pa/s.played,1),text:s.wins+'-'+s.losses+(s.ties?'-'+s.ties:''),fromMap:false};
    t.conferenceRecord={wins:s.confWins,losses:s.confLosses,text:s.confWins+'-'+s.confLosses};
   }else if(t.nativeRecord){
    const r=t.nativeRecord;const pct=r.played>0?(r.wins+r.ties*0.5)/r.played:null;
    t.record={...r,pct,margin:null,ppg:null,papg:null};t.conferenceRecord=null;
   }else t.record=null;
   const res=s.results.slice().sort((x,y)=>x.week-y.week);
   if(res.length){
    let last=res[res.length-1];t.lastResult={week:last.week,win:last.win,tie:last.tie,opponent:last.opponent,opponentName:last.opponent.name,score:last.score,home:last.home};
    let streak=0,want=last.win?'W':last.tie?'T':'L';
    for(let i=res.length-1;i>=0;i--){const r=res[i];const k=r.win?'W':r.tie?'T':'L';if(k!==want)break;streak++;}
    t.streak=want==='L'?-streak:streak;
   }
  }
 }
 function pollPower(t){const off=t.offenseRating??5,def=t.defenseRating??5;const r=t.record;const pct=r&&r.played>0?r.pct:0.5;const margin=r&&r.margin!=null?r.margin:0;const wins=r?.wins??0;return (off+def-10)*4.1+pct*44+Math.min(wins,12)*1.35+clamp(margin,-24,24)*0.5+(t.streak||0)*0.35;}
 function computePoll(teams,activeDivision,eraYear,week,prevPoll){
  let pool=teams.filter(t=>t.division===activeDivision);
  if(pool.length<8)pool=teams.slice();
  for(const t of pool){t.pollScore=round(pollPower(t),3);}
  pool.sort((a,b)=>(b.pollScore-a.pollScore)||((b.record?.pct??0)-(a.record?.pct??0))||((b.record?.margin??0)-(a.record?.margin??0))||((hash(a.name+eraYear)-hash(b.name+eraYear))));
  for(let i=0;i<pool.length;i++){
   const t=pool[i];t.pollOrder=i+1;t.rank=i<25?i+1:null;
   t.prevRank=null;t.movement=0;
   if(prevPoll&&Array.isArray(prevPoll)){const idx=prevPoll.findIndex(x=>Number(x.uid)===t.uid||normName(x.name)===normName(t.name));if(idx>=0){t.prevRank=idx+1;t.movement=t.prevRank-(i+1);}else if(week>1){t.movement='NEW';}}
  }
  const rankings=pool.slice(0,25).map((t,i)=>({rank:i+1,team:t,movement:t.movement,prevRank:t.prevRank,record:t.record?t.record.text:null,conference:t.conference,conferenceShort:t.conferenceShort,pollScore:t.pollScore}));
  // Conference standings for championship implications and auto bids.
  const confs=new Map();
  for(const t of teams){if(!t.conference)continue;if(!confs.has(t.conference))confs.set(t.conference,[]);confs.get(t.conference).push(t);}
  for(const [conf,list] of confs){
   list.sort((a,b)=>{const ac=a.conferenceRecord, bc=b.conferenceRecord;const ap=ac&&ac.wins+ac.losses>0?ac.wins/(ac.wins+ac.losses):null,bp=bc&&bc.wins+bc.losses>0?bc.wins/(bc.wins+bc.losses):null;return (bp??-1)-(ap??-1)||(b.record?.pct??0)-(a.record?.pct??0)||b.pollScore-a.pollScore;});
   list.forEach((t,i)=>{t.conferenceRank=i+1;});
  }
  return rankings;
 }
 function eraInfo(year){
  const eraYear=clamp(year,1998,2026);
  let profile=null;try{profile=root.RBUCoachEras?.profile?.(eraYear);}catch(_){}
  let format=profile?.postseasonFormat;
  if(!format){
   if(eraYear<2014)format={id:'bcs',label:'BCS',teams:10,games:5,automaticQualifiers:6,summary:eraYear>=2006?'BCS: four BCS bowls plus a standalone BCS National Championship Game; 10 teams; six conference champions get automatic bids':'BCS: four BCS bowls; No. 1 and No. 2 meet in one of the four bowls; 8 teams',bowls:eraYear>=2006?['Rose Bowl','Sugar Bowl','Orange Bowl','Fiesta Bowl','BCS National Championship Game']:['Rose Bowl','Sugar Bowl','Orange Bowl','Fiesta Bowl']};
   else if(eraYear<2024)format={id:'cfp4',label:'4-team CFP',teams:4,games:3,automaticQualifiers:0,byes:0,summary:'4-team College Football Playoff: two semifinal bowl games plus the CFP National Championship Game; selection committee chooses the four teams',bowls:['Rose Bowl','Sugar Bowl','Orange Bowl','Fiesta Bowl','Cotton Bowl','Peach Bowl']};
   else format={id:'cfp12',label:'12-team CFP',teams:12,games:11,automaticQualifiers:5,byes:4,summary:'12-team College Football Playoff: five highest-ranked conference champions qualify plus seven at-large teams',bowls:['Rose Bowl','Sugar Bowl','Orange Bowl','Fiesta Bowl','Cotton Bowl','Peach Bowl','Fiesta Bowl']};
  }
  let fcs=profile?.fcsPlayoffFormat;if(!fcs){const n=eraYear===2020?16:eraYear<2010?16:eraYear<2013?20:24;fcs={teams:n,byes:n===24?8:n===20?12:0,summary:n+'‑team FCS playoff'};}
  let d2=profile?.d2PlayoffFormat;if(!d2){const n=eraYear<2004?16:eraYear<2015?24:eraYear<2025?28:32;d2={teams:n,byes:n===24?8:n===28?4:0,summary:n+'‑team Division II playoff'};}
  const label=eraYear<2014?'BCS ERA':eraYear<2024?'4-TEAM CFP ERA':'12-TEAM CFP ERA';
  const style=eraYear<2000?'1990s':eraYear<2010?'2000s':eraYear<2020?'2010s':'modern';
  return {year,eraYear,label,style,postseasonLabel:format.label||profile?.postseason||'CFP',format,fcsFormat:fcs,d2Format:d2};
 }
 function readFixtures(master,teamIndex){
  const rawSchedule=listValues(master?.gmlschedule);
  const fixtures=[];
  for(let i=0;i<rawSchedule.length;i++){
   const f=rawSchedule[i];if(f==null)continue;
   const rawAway=toNumber(readField(f,'away_team')),rawHome=toNumber(readField(f,'home_team'));
   if(rawAway==null||rawHome==null||rawAway===rawHome)continue;
   const awayEntry=teamIndex.byUid.get(rawAway)||teamIndex.byIndex.get(rawAway),homeEntry=teamIndex.byUid.get(rawHome)||teamIndex.byIndex.get(rawHome);
   if(!awayEntry||!homeEntry||awayEntry===homeEntry)continue;
   const week=toNumber(readField(f,'week'))||1;
   const a=toNumber(readField(f,'away_score')),h=toNumber(readField(f,'home_score'));
   const played=a!=null&&h!=null&&a>=0&&h>=0;
   fixtures.push({index:i,week,away:awayEntry,home:homeEntry,awayUid:awayEntry.uid,homeUid:homeEntry.uid,rawAway,rawHome,a:played?a:null,h:played?h:null,played,conferenceGame:!!(awayEntry.conference&&homeEntry.conference&&awayEntry.conference===homeEntry.conference),rivalry:!!(awayEntry.rivalUid===homeEntry.uid||homeEntry.rivalUid===awayEntry.uid)});
  }
  fixtures.sort((x,y)=>x.week-y.week||x.index-y.index);
  return fixtures;
 }
 function gameIdFor(f){return 'w'+f.week+'-'+f.awayUid+'-'+f.homeUid;}
 function makeGame(f,userUid){
  return {id:gameIdFor(f),week:f.week,index:f.index,away:f.away,home:f.home,awayUid:f.awayUid,homeUid:f.homeUid,a:f.a,h:f.h,played:f.played,final:f.played,conferenceGame:f.conferenceGame,rivalry:f.rivalry,user:userUid!=null&&(f.awayUid===userUid||f.homeUid===userUid),significance:0,categories:[]};
 }
 function computeSignificance(g){
  const rA=g.away.rank,rH=g.home.rank;const ra=rA||null,rh=rH||null;
  let s=0;
  if(ra)s+=6;if(rh)s+=6;
  if(ra&&rh)s+=Math.max(0,30-(ra+rh)*0.55);
  else if(ra)s+=Math.max(0,12-ra*0.3);
  else if(rh)s+=Math.max(0,12-rh*0.3);
  const a=g.away.record,h=g.home.record;
  const aUnd=a&&a.played>0&&a.losses===0,hUnd=h&&h.played>0&&h.losses===0;
  if(aUnd&&hUnd)s+=14;else if(aUnd||hUnd)s+=6;
  if(g.rivalry)s+=24;
  if(g.conferenceGame)s+=5;
  if(g.conferenceGame&&(g.away.conferenceRank===1||g.home.conferenceRank===1)&&(aUnd||hUnd))s+=7;
  if(g.user)s+=18;
  if(a&&h&&a.played>0&&h.played>0){const gap=Math.abs((a.pct??0)-(h.pct??0));if(gap<0.22)s+=4;if(gap>0.35)s+=2;}
  if(g.week>=10&&a&&h&&a.wins>a.losses&&h.wins>h.losses)s+=4;
  if((ra&&!rh)||(rh&&!ra))s+=3;
  g.significance=round(s,2);
  return g.significance;
 }
 function hostRepeatPenalty(team,uid,prevHosts){
  if(!prevHosts)return 0;
  const entries=Object.entries(prevHosts).map(([w,v])=>({week:Number(w),uid:Number(v?.uid),name:v?.name})).filter(x=>Number.isFinite(x.week)).sort((a,b)=>b.week-a.week);
  let penalty=0;
  if(entries[0]&&(entries[0].uid===uid||normName(entries[0].name)===normName(team.name)))penalty-=30;
  if(entries[1]&&(entries[1].uid===uid||normName(entries[1].name)===normName(team.name)))penalty-=9;
  return penalty;
 }
 function hostScoreFor(candidate,prevHosts,year,week){
  const g=candidate.game,team=candidate.team;
  let score=g.significance-(g.user?6:0);
  const rec=team.record;
  if(rec&&rec.played>0&&rec.losses===0)score+=8;
  if(team.rank)score+=(26-team.rank)*0.35;
  if(team.conferenceRank===1)score+=4;
  if(team.venueKnown)score+=2.5;
  score+=hostRepeatPenalty(team,team.uid,prevHosts);
  score+=prand(team.name+'|'+year+'|'+week)*2.2;
  return score;
 }
 function chooseHostCandidate(games,prevHosts,year,week){
  const seen=new Set(),candidates=[];
  for(const g of games){if(!g.home||seen.has(g.home.uid))continue;seen.add(g.home.uid);candidates.push({game:g,team:g.home});}
  if(!candidates.length)return null;
  candidates.sort((a,b)=>hostScoreFor(b,prevHosts,year,week)-hostScoreFor(a,prevHosts,year,week)||hash(a.team.name+week)-hash(b.team.name+week));
  return candidates[0];
 }
 function hostReason(game,team,userUid){
  if(!game)return 'Host campus for this week’s show';
  const r=[];const a=game.away,h=game.home;
  if(game.rivalry)r.push('Rivalry game: '+a.name+' at '+h.name);
  if(a.rank&&h.rank)r.push('Top-25 showdown: No. '+a.rank+' '+a.name+' at No. '+h.rank+' '+h.name);
  else if(h.rank)r.push('No. '+h.rank+' '+h.name+' is at home');
  else if(a.rank)r.push('No. '+a.rank+' '+a.name+' comes to town');
  const ru=team.record;if(ru&&ru.played>0&&ru.losses===0)r.push(team.name+' is undefeated at '+ru.text);
  if(game.conferenceGame&&r.length<3)r.push(team.conferenceShort+' conference game');
  if(game.user&&r.length<3)r.push('Your program is in the national spotlight');
  if(!r.length)r.push('Week '+game.week+' campus showcase');
  return r.slice(0,3).join(' • ');
 }
 function buildWeather(hostTeam,week,year,manual){
  const seed=hash('weather|'+(hostTeam?.name||'')+'|'+year+'|'+week);
  if(manual){
   const s=String(manual);
   const id=/snow/i.test(s)?'snow':/heavy rain|pouring/i.test(s)?'heavy-rain':/rain|shower|storm/i.test(s)?'rain':/indoor|dome/i.test(s)?'indoor':/cold|freez/i.test(s)?'cold':/wind/i.test(s)?'wind':/heat|hot/i.test(s)?'heat':'clear';
   return {id,label:s.toUpperCase(),tempF:null,windMph:null,night:false,indoor:id==='indoor',manual:true};
  }
  let climate='mild';try{const prof=root.RBUFootballIQ?.teamProfile?.(hostTeam?.name||'');if(prof?.climate)climate=prof.climate;}catch(_){}
  if(climate==='mild'){
   const coldStates=['MN','WI','MI','ND','SD','NE','IA','IL','IN','OH','PA','NY','MA','CT','RI','VT','NH','ME','WY','MT','ID','AK'];
   const warmStates=['FL','TX','AZ','CA','LA','MS','AL','GA','SC','NC','TN','HI','NV','NM','OK','AR'];
   if(coldStates.includes(hostTeam?.stateCode))climate='cold';else if(warmStates.includes(hostTeam?.stateCode))climate='warm';
  }
  const stadium=String(hostTeam?.stadium||'');
  const indoor=/dome|fargodome|alamodome|dakotadome|kibbie dome|dome/i.test(stadium);
  const night=!indoor&&prand('night|'+hostTeam?.name+'|'+week+'|'+year)<0.24;
  try{
   if(typeof root.RBUFootballIQ?.weatherModel==='function'){
    const m=root.RBUFootballIQ.weatherModel({seed,climate,indoor,night});
    if(m)return {...m,manual:false};
   }
  }catch(_){}
  const label=indoor?'INDOORS':night?'CLEAR NIGHT':climate==='cold'?'COLD & CLEAR':'CLEAR';
  return {id:indoor?'indoor':'clear',label,tempF:indoor?70:climate==='cold'?38:climate==='warm'?82:64,windMph:6,night,indoor,climate,manual:false};
 }
 function weatherSentence(w){if(!w)return 'The weather report is not available.';let s=w.label;if(w.tempF!=null)s+=' at '+Math.round(w.tempF)+' degrees';if(w.windMph!=null&&w.windMph>=10)s+=' with wind at '+Math.round(w.windMph)+' miles per hour';if(w.night)s+=' under the lights';return s+'.';}
 function projectPlayoffs(model){
  const div=model.division,era=model.era;let ranked=model.rankings.slice();
  if(div==='FCS'||div==='D2'){
   // Extend past the top 25 so the full FCS/D2 bracket can be projected.
   const fieldSize=Math.max(2,Number((div==='FCS'?era.fcsFormat:era.d2Format)?.teams)||24);
   const pool=(model.teams||[]).filter(t=>t.division===div);const universe=pool.length>=fieldSize?pool:(model.teams||[]);
   const have=new Set(ranked.map(r=>r.team.uid));
   const extra=universe.filter(t=>!have.has(t.uid)).sort((a,b)=>((a.pollOrder||999)-(b.pollOrder||999))||(pollPower(b)-pollPower(a))).map((t,i)=>({rank:ranked.length+i+1,team:t,movement:null,prevRank:null,record:t.record?.text||null,conference:t.conference,conferenceShort:t.conferenceShort||t.conference,pollScore:t.pollScore}));
   ranked=ranked.concat(extra);
  }
  const seedTeam=(t,seed,autoBid,bye)=>({seed,team:t.team,rank:t.rank,autoBid:!!autoBid,bye:!!bye,record:t.team.record?.text||null,conference:t.team.conferenceShort});
  if(div==='FCS'||div==='D2'){
   const fmt=div==='FCS'?era.fcsFormat:era.d2Format;const fieldSize=Math.max(2,Number(fmt?.teams)||24);const byeCount=Math.max(0,Number(fmt?.byes)||0);
   const taken=ranked.slice(0,Math.min(fieldSize,ranked.length));
   // Every conference's highest-ranked team in the field is projected as an automatic qualifier.
   const autoList=[],seenConf=new Set();
   for(const t of taken){const c=t.team.conference||t.team.conferenceShort;if(c&&!seenConf.has(c)){seenConf.add(c);autoList.push(t.team);}}
   const autoIds=new Set(autoList.map(t=>t.uid));
   const slots=taken.length;const actualByes=Math.min(byeCount,Math.max(0,slots-2));
   const seeds=taken.map((t,i)=>seedTeam(t,i+1,autoIds.has(t.team.uid),i<actualByes));
   // Full first round: byes sit out, then the highest remaining seeds host the lowest remaining seeds.
   const firstRound=[];const games=Math.floor((slots-actualByes)/2);
   for(let i=0;i<games;i++){const high=seeds[actualByes+i],low=seeds[slots-1-i];firstRound.push({label:'FIRST ROUND',away:low.team,home:high.team,awaySeed:low.seed,homeSeed:high.seed});}
   return {division:div,eraLabel:era.label,title:div+' PLAYOFF PROJECTION',formatLabel:fieldSize+'-team '+div+' playoff',summary:fmt?.summary||('Projected '+fieldSize+'-team '+div+' playoff field.'),fieldSize,byes:actualByes,seeds,matchups:firstRound,autoBids:autoList,championship:null,bowls:[],note:'Projection only. Conference races and on-field results decide the field.'};
  }
  const format=era.format||{id:'cfp12'};const id=format.id||'cfp12';
  if(id==='bcs'){
   const seeds=ranked.slice(0,Math.min(8,ranked.length)).map((t,i)=>seedTeam(t,i+1,i<2,false));
   return {division:div,eraLabel:era.label,title:'BCS PROJECTION',formatLabel:format.label||'BCS',summary:format.summary||'BCS bowl projection.',fieldSize:format.teams||10,byes:0,seeds,matchups:seeds.length>=2?[{label:'BCS NATIONAL CHAMPIONSHIP',away:seeds[1].team,home:seeds[0].team,awaySeed:2,homeSeed:1}]:[],autoBids:seeds.slice(0,6).map(s=>s.team),championship:seeds.length>=2?{away:seeds[1].team,home:seeds[0].team}:null,bowls:format.bowls||['Rose Bowl','Sugar Bowl','Orange Bowl','Fiesta Bowl'],note:'Projection only. The final standings decide the BCS bowls.'};
  }
  if(id==='cfp4'){
   const seeds=ranked.slice(0,Math.min(4,ranked.length)).map((t,i)=>seedTeam(t,i+1,false,false));
   const matchups=[];if(seeds.length>=4){matchups.push({label:'CFP SEMIFINAL',away:seeds[3].team,home:seeds[0].team,awaySeed:4,homeSeed:1});matchups.push({label:'CFP SEMIFINAL',away:seeds[2].team,home:seeds[1].team,awaySeed:3,homeSeed:2});}
   return {division:div,eraLabel:era.label,title:'COLLEGE FOOTBALL PLAYOFF PROJECTION',formatLabel:format.label||'4-team CFP',summary:format.summary||'Top four teams reach the CFP.',fieldSize:4,byes:0,seeds,matchups,autoBids:[],championship:seeds.length>=2?{away:seeds[1].team,home:seeds[0].team}:null,bowls:format.bowls||[],note:'Projection only. The selection committee decides the field.'};
  }
  // 12-team CFP: the five highest-ranked conference champions qualify, and the four
  // highest-ranked champions receive byes. At-large teams are seeded by rank after them.
  const confBest=new Map();
  for(const r of ranked){const c=r.team.conference;if(c&&!confBest.has(c))confBest.set(c,r);}
  const totalTeams=Math.max(2,Number(format.teams)||12);
  const aq=Math.max(1,Math.min(Number(format.automaticQualifiers)||5,confBest.size||1,totalTeams));
  const champs=[...confBest.values()].sort((a,b)=>a.rank-b.rank).slice(0,aq);
  const autoIds=new Set(champs.map(r=>r.team.uid));
  const byeLimit=Math.max(0,Number(format.byes??4));
  const byeChamps=champs.slice(0,Math.min(byeLimit,champs.length,Math.max(0,totalTeams-2)));
  const byeIds=new Set(byeChamps.map(r=>r.team.uid));
  const atLarge=ranked.filter(r=>!autoIds.has(r.team.uid)).slice(0,Math.max(0,totalTeams-champs.length));
  const rest=[...champs.filter(r=>!byeIds.has(r.team.uid)),...atLarge].sort((a,b)=>a.rank-b.rank).slice(0,Math.max(0,totalTeams-byeChamps.length));
  const field=[...byeChamps,...rest];
  const byes=byeChamps.length;
  const seeds=field.map((t,i)=>seedTeam(t,i+1,autoIds.has(t.team.uid),i<byes));
  const matchups=[];
  // First round: every non-bye team plays (5v12, 6v11, 7v10, 8v9 when four teams have byes).
  const firstRoundGames=Math.floor((seeds.length-byes)/2);
  for(let i=0;i<firstRoundGames;i++){const high=seeds[byes+i],low=seeds[seeds.length-1-i];if(high&&low)matchups.push({label:'FIRST ROUND • HIGHER SEED HOSTS',away:low.team,home:high.team,awaySeed:low.seed,homeSeed:high.seed});}
  return {division:div,eraLabel:era.label,title:'COLLEGE FOOTBALL PLAYOFF PROJECTION',formatLabel:format.label||'12-team CFP',summary:format.summary||'12-team CFP projection.',fieldSize:totalTeams,byes,seeds,matchups,autoBids:seeds.filter(s=>s.autoBid).map(s=>s.team),championship:seeds.length>=2?{away:seeds[1].team,home:seeds[0].team}:null,bowls:format.bowls||[],note:'Projection only. Five conference champions qualify; the four highest-ranked champions receive byes, then the highest-ranked at-large teams fill the field.'};
 }
 function extractRoster(master){
  let list=[];try{list=listValues(master?.gmlroster);}catch(_){}
  if(!list.length){for(const key of ['gmlteam_roster','gmlrosterlist','gmlplayers']){try{const alt=listValues(master?.[key]);if(alt.length){list=alt;break;}}catch(_){}}}
  return list;
 }
 function coachOf(model){
  let name=null;
  try{
   const saved=root.RBC27CoachMode?.saved?.();
   const candidates=[saved?.name,saved?.coachName,saved?.coach_name,[saved?.coach?.first,saved?.coach?.last].filter(Boolean).join(' '),saved?.first+' '+saved?.last,root.RBC27CoachMode?.coachName?.(),readField(model.master,'gmlcoach_name')];
   for(const c of candidates){const s=clean(c,60);if(s&&s!=='undefined undefined'&&s.toLowerCase()!=='null'){name=s;break;}}
  }catch(_){}
  return {name:name||null,team:model.userTeam||null};
 }
 function buildPlayers(model,master,userTeam){
  const raw=extractRoster(master);
  const rosterTeam=userTeam||model.teams[0]||null;
  const roster=raw.map(p=>buildPlayer(p,rosterTeam)).filter(Boolean);
  const healthy=roster.filter(p=>!p.injured);
  const injured=roster.filter(p=>p.injured);
  const withStats=healthy.filter(p=>p.fields.length&&p.weight>0).sort((a,b)=>b.weight-a.weight);
  const watch=healthy.slice().sort((a,b)=>b.rating-a.rating||b.weight-a.weight);
  let featured=null;
  if(withStats.length)featured={...withStats[0],statsAvailable:true};
  else if(watch.length)featured={...watch[0],statsAvailable:false};
  const heismanPool=withStats.length?withStats:watch;
  const heisman=heismanPool.slice(0,5).map((p,i)=>({...p,heismanRank:i+1,watchlist:!withStats.length}));
  return {roster,rosterTeam,featured,injured,heisman,heismanWatchlist:!withStats.length,hasRoster:roster.length>0,statsAvailable:withStats.length>0};
 }
 function buildPredictionFor(game,model){
  const picks=ANALYSTS.map(a=>makeAnalystPick(a,game,model));
  const tally=new Map();for(const p of picks)tally.set(p.pickUid,(tally.get(p.pickUid)||0)+1);
  const pickTeamId=[...tally.entries()].sort((a,b)=>b[1]-a[1])[0]?.[0]??picks[0].pickUid;
  const consensusTeam=pickTeamId===game.home.uid?game.home:game.away;
  const avgAway=round(picks.reduce((s,p)=>s+p.projAway,0)/picks.length),avgHome=round(picks.reduce((s,p)=>s+p.projHome,0)/picks.length);
  return {game,gameId:game.id,picks,tally:Object.fromEntries(tally),consensusTeam,consensusCount:tally.get(pickTeamId)||0,split:tally.size>1,avgAway,avgHome};
 }
 function makeAnalystPick(analyst,game,model){
  const h=game.home,a=game.away;
  const bias=(prand(analyst.id+'|'+game.id+'|'+model.year+'|'+model.week)*2-1)*(analyst.id==='cole'?0.8:3.2);
  const pHome=(h.pollScore||0)+2.6+bias,pAway=(a.pollScore||0);
  const favMargin=pHome-pAway;
  const favorite=favMargin>=0?h:a,underdog=favMargin>=0?a:h;
  const roll=prand(analyst.id+'|pick|'+game.id+'|'+model.year+'|'+model.week);
  let pick=favorite;
  if(analyst.id==='cole')pick=favorite;
  else if(analyst.id==='maya')pick=(Math.abs(favMargin)<8.5&&roll<0.78)?underdog:favorite;
  else if(analyst.id==='nico')pick=Math.abs(favMargin)<4.5?h:favorite;
  else if(analyst.id==='dee')pick=Math.abs(favMargin)<2.2?(roll<0.5?h:a):favorite;
  else if(analyst.id==='rex')pick=(roll<0.46&&(underdog===h||Math.abs(favMargin)<12))?underdog:favorite;
  const pickedHome=pick.uid===h.uid;
  const favIsPick=pick.uid===favorite.uid;
  const upsetRoll=prand(analyst.id+'|margin|'+game.id+'|'+model.year+'|'+model.week);
  const margin=favIsPick?clamp(Math.round(Math.abs(favMargin)*0.8),1,24):clamp(1+Math.floor(upsetRoll*4),1,4);
  const base=21+Math.round(prand(game.id+'|base|'+analyst.id+'|'+model.year+'|'+model.week)*7);
  let winnerScore=clamp(base+Math.round(margin/2),14,45);
  let loserScore=clamp(winnerScore-margin,0,44);
  if(loserScore===winnerScore)winnerScore++;
  const projAway=pickedHome?loserScore:winnerScore,projHome=pickedHome?winnerScore:loserScore;
  return {analystId:analyst.id,analyst:analyst.name,pickUid:pick.uid,pickName:pick.name,pickTeam:pick,opponent:pick.uid===h.uid?a:h,projAway,projHome,margin,favorite:favIsPick};
 }
 function gameSides(game){return {away:game.away,home:game.home};}
 function teamLabelFor(team){return team?team.name:'Team';}
 function recordTextOf(team){return team?.record?.text||null;}
 function teamWithRank(team){return team?(team.rank?'#'+team.rank+' ':'')+team.name:teamLabelFor(team);}

function seasonKeyFor(year,userTeam){return saveSlot()+'|'+year+'|'+(userTeam?.uid??userTeam?.name??'open');}
 function newTeamsStore(){
  const list=[];const byUid=new Map();return {list,byUid,add(t){list.push(t);byUid.set(t.uid,t);return t;}};
 }
 function baseModelFields(year,era){
  return {year,era,eraYear:era.eraYear,mode:'coach',division:'FBS',teams:[],teamByUid:new Map(),rankings:[],top25:[],seasonGames:[],focusGames:[],slate:[],featuredGames:[],gameOfWeek:null,featuredGame:null,userTeam:null,userUid:null,players:{roster:[],injured:[],heisman:[],featured:null,hasRoster:false},coach:{name:null,team:null},lastWeek:{hasResults:false,games:[],played:[],highlights:[]},upsets:[],rivalries:[],rivalryPreview:[],nextRivalry:null,playoff:null,guest:null,headgear:null,predictionsAll:[],predictions:[],predictionGames:[],nextHost:null,ticker:[],storylines:[],recentLines:[],analysts:ANALYSTS};
 }
 function comparePreviousWeek(memSeason,allGames,week,userUid){
  const prevWeek=week-1;const saved=memSeason?.predictions?.[prevWeek]||memSeason?.predictions?.[String(prevWeek)]||null;
  const stats={};for(const a of ANALYSTS)stats[a.id]={correct:0,total:0,label:a.name};
  const userPicks=memSeason?.userPicks?.[prevWeek]||memSeason?.userPicks?.[String(prevWeek)]||{};
  const user={correct:0,total:0,picks:[]};const calls=[];const wrong=[];
  const byId=new Map((allGames||[]).map(g=>[g.id,g]));
  if(saved&&typeof saved==='object'){
   for(const [gid,entry] of Object.entries(saved)){
    if(!entry||typeof entry!=='object')continue;
    let g=byId.get(gid)||byId.get(entry.gameId)||null;
    if(!g)g=(allGames||[]).find(x=>x.week===prevWeek&&Number(x.awayUid)===Number(entry.awayUid)&&Number(x.homeUid)===Number(entry.homeUid))||null;
    if(!g||!g.played)continue;
    const winnerUid=g.a>g.h?g.awayUid:g.h>g.a?g.homeUid:null;if(winnerUid==null)continue;
    const winner=winnerUid===g.homeUid?g.home:g.away,loser=winnerUid===g.homeUid?g.away:g.home;
    for(const a of ANALYSTS){
     const p=entry.picks?.[a.id];if(!p)continue;
     const pickUid=Number(p.pickUid??p.pickTeamUid??p.teamUid??p);
     const correct=pickUid===winnerUid;const s=stats[a.id];s.total++;if(correct)s.correct++;
     const rec={game:g,gameId:g.id,pickUid,pickName:p.pickName||(pickUid===g.awayUid?g.away.name:g.home.name),correct,winner,loser,week:prevWeek};
     if(correct)calls.push({analystId:a.id,analyst:a.name,...rec});else wrong.push({analystId:a.id,analyst:a.name,...rec});
    }
    const up=userPicks[gid]??userPicks[g.id]??entry.userPickUid;
    if(userUid!=null&&up!=null){const pickUid=Number(up);const correct=pickUid===winnerUid;user.total++;if(correct)user.correct++;user.picks.push({game:g,pickUid,pickName:pickUid===g.awayUid?g.away.name:g.home.name,correct,winner,loser,week:prevWeek});}
   }
  }
  const available=Object.values(stats).some(s=>s.total>0)||user.total>0;
  const leaders=Object.entries(stats).filter(([,s])=>s.total>0).sort((a,b)=>b[1].correct-a[1].correct||b[1].total-a[1].total);
  return {week:prevWeek,available,analystStats:stats,user,calls,wrong,leaders};
 }
 function buildLastWeek(model){
  const prevWeek=model.week-1;const games=model.seasonGames.filter(g=>g.week===prevWeek);const played=games.filter(g=>g.played);
  const highlights=[];
  const desc=(g)=>{const winner=g.a>g.h?g.away:g.h>g.a?g.home:null,loser=winner?(winner===g.home?g.away:g.home):null;return {game:g,winner,loser,margin:Math.abs(g.a-g.h),score:g.away.name+' '+g.a+', '+g.home.name+' '+g.h};};
  if(played.length){
   const rows=played.map(desc).sort((a,b)=>a.margin-b.margin||b.game.significance-a.game.significance);
   if(rows[0])highlights.push({kind:'closest',title:'CLOSEST FINISH',...rows[0]});
   const blow=rows.slice().sort((a,b)=>b.margin-a.margin)[0];if(blow)highlights.push({kind:'blowout',title:'BIGGEST BLOWOUT',...blow});
   const prevPoll=model.memPolls?.[prevWeek]||model.memPolls?.[String(prevWeek)]||null;
   let upset=null;
   if(Array.isArray(prevPoll)){
    const prevRank=new Map(prevPoll.map((x,i)=>[Number(x.uid)??normName(x.name),i+1]));
    for(const row of rows.slice().sort((a,b)=>b.game.significance-a.game.significance)){
     if(!row.winner||!row.loser)continue;const wr=prevRank.get(row.winner.uid)||99,lr=prevRank.get(row.loser.uid)||99;if(wr>lr&&lr<=25){upset={kind:'upset',title:'UPSET OF THE WEEK',...row,winnerRank:wr,loserRank:lr};break;}
    }
   }
   if(upset)highlights.push(upset);
   const top=rows.slice().sort((a,b)=>b.game.significance-a.game.significance)[0];if(top&&!highlights.some(h=>h.game.id===top.game.id))highlights.push({kind:'top',title:'TOP RESULT',...top});
  }
  const records=comparePreviousWeek(model.memSeason,model.seasonGames,model.week,model.userUid);
  return {week:prevWeek,games,played,highlights,records,analystRecords:records,hasResults:played.length>0,missing:model.week>1&&played.length===0};
 }
 function findUpsets(model,slate){
  const out=[];
  for(const g of slate){
   if(g.played)continue;
   const h=g.home,a=g.away;
   const ph=(h.pollScore||0)+2.6,pa=(a.pollScore||0);
   const favMargin=ph-pa,favorite=favMargin>=0?h:a,underdog=favMargin>=0?a:h;
   const spread=Math.abs(favMargin);
   const ur=underdog.record,fr=favorite.record;
   let danger=1;
   danger+=spread<3?6:spread<7?5:spread<12?3:spread<18?1.5:0;
   danger+=(ur?.pct??0.5)*2.2-(fr?.pct??0.5)*0.8;
   if(g.rivalry)danger+=1.4;if(g.conferenceGame)danger+=0.5;if(underdog.streak>0)danger+=0.8;if(favorite.streak<0)danger+=0.8;
   danger=clamp(Math.round(danger),1,10);
   out.push({game:g,favorite,underdog,spread:round(spread,1),danger,percent:clamp(Math.round(14+danger*4-spread*0.3),8,48)});
  }
  return out.sort((a,b)=>(b.danger-b.spread*0.25)-(a.danger-a.spread*0.25)||b.game.significance-a.game.significance).slice(0,3);
 }
 function buildNextHost(model,focusWeek,prevHosts,currentHostTeam){
  if(!model.seasonGames.length)return null;
  const later=model.seasonGames.filter(g=>g.week>focusWeek);if(!later.length)return null;
  const nextWeek=Math.min(...later.map(g=>g.week));const nextGames=later.filter(g=>g.week===nextWeek);
  const hosts={...(prevHosts||{})};if(currentHostTeam)hosts[focusWeek]={uid:currentHostTeam.uid,name:currentHostTeam.name};
  const cand=chooseHostCandidate(nextGames,hosts,model.year,nextWeek);if(!cand)return null;
  return {week:nextWeek,team:cand.team,university:cand.team.name,city:cand.team.city||cand.team.stateName||'Campus',stadium:cand.team.stadium||'On-campus stadium',venueKnown:cand.team.venueKnown,game:cand.game};
 }
 function syntheticTeam(name,rank,registry,uid,eraYear,stateCode){
  const meta=lookupMeta(registry,null,name);
  const adjusted=meta?{...meta,name}:{name,abbreviations:[name.split(/\s+/).map(w=>w[0]||'').join('').toUpperCase().slice(0,4)]};
  const t=buildTeam(null,adjusted,uid,uid,eraYear,{});
  t.name=name;t.city=VENUES.get(normKey(name))?.city||t.city;t.stadium=VENUES.get(normKey(name))?.stadium||t.stadium;t.venueKnown=!!VENUES.get(normKey(name));
  t.stateCode=stateCode||t.stateCode||'';t.division='FBS';t.conference=t.conference||'';
  if(rank!=null){const n=Number(rank);if(Number.isFinite(n)&&n>0){t.rank=n;t.pollOrder=n;t.pollScore=100-n;}}
  return t;
 }
 function buildShowBase(options){
  options=options||{};
  const master=options.master??(root.RBC27?.master?.()||null);
  const registry=options.metaTeams?makeRegistry(options.metaTeams):metaCache.registry;
  const year=options.year!=null&&Number.isFinite(Number(options.year))?Math.floor(Number(options.year)):seasonYearFor(master);
  const era=eraInfo(year);
  const nativeTeams=listValues(master?.gmlteamlist);
  const manual=options.matchup||null;
  if(options.forceManual)return manual?buildManualModel(options,manual,master,registry,year,era):null;
  if(!nativeTeams.length){return manual?buildManualModel(options,manual,master,registry,year,era):null;}
  const store=newTeamsStore();const byIndex=new Map();
  nativeTeams.forEach((native,i)=>{if(native==null)return;const rawUid=toNumber(readField(native,'uid'));const uid=rawUid??i;const name=clean(readField(native,'name'),80)||('Team '+uid);const meta=lookupMeta(registry,rawUid,name);const t=store.add(buildTeam(native,meta,uid,i,era.eraYear,{}));byIndex.set(i,t);});
  const teamIndex={byUid:store.byUid,byIndex};
  const userUid=options.userUid!=null?Number(options.userUid):toNumber(master?.gmlmyteam_id);
  const userUidSafe=userUid!=null&&userUid>=0&&store.byUid.has(userUid)?userUid:null;
  const fixtures=readFixtures(master,teamIndex);
  computeRecords(store.list,fixtures);
  let activeDivision=normalizeDivision(options.division||'FBS');
  const userTeam=userUidSafe!=null?store.byUid.get(userUidSafe):null;
  if(userTeam)activeDivision=userTeam.division;
  else if(!options.division){const fbs=store.list.filter(t=>t.division==='FBS');activeDivision=fbs.length?'FBS':(store.list[0]?.division||'FBS');}
  const currentWeek=clamp(Math.floor(options.week!=null?Number(options.week):(toNumber(master?.gmlweek)||1)),1,60);
  let displayWeek=currentWeek;
  const hasWeek=w=>fixtures.some(f=>f.week===w);
  if(!hasWeek(displayWeek)){const next=fixtures.map(f=>f.week).filter(w=>w>=currentWeek).sort((a,b)=>a-b)[0];if(next)displayWeek=next;else{const prev=fixtures.map(f=>f.week).filter(w=>w<=currentWeek).sort((a,b)=>b-a)[0];if(prev)displayWeek=prev;}}
  const memInfo=memoryFor(year,userTeam||{uid:userUidSafe});const memSeason=memInfo.season;const mem=memInfo.mem;
  const memKey=seasonKeyFor(year,userTeam||{uid:userUidSafe});
  const prevPoll=memSeason.polls?.[displayWeek-1]??memSeason.polls?.[String(displayWeek-1)]??null;
  const rankings=computePoll(store.list,activeDivision,era.eraYear,displayWeek,prevPoll);
  const seasonGames=fixtures.map(f=>makeGame(f,userUidSafe));
  for(const g of seasonGames)computeSignificance(g);
  let focusGames=seasonGames.filter(g=>g.week===displayWeek);
  if(!focusGames.length){focusGames=seasonGames.slice().sort((a,b)=>b.significance-a.significance).slice(0,1);}
  const focusUnplayed=focusGames.filter(g=>!g.played);
  const slate=(focusUnplayed.length?focusUnplayed:focusGames).slice().sort((a,b)=>b.significance-a.significance);
  const focusSorted=focusGames.slice().sort((a,b)=>Number(a.played)-Number(b.played)||b.significance-a.significance||a.id.localeCompare(b.id));
  const featuredList=focusSorted.slice(0,8);
  for(const g of seasonGames)g.tags={featured:false,top25:!!(g.away.rank||g.home.rank),rivalry:g.rivalry,conference:g.conferenceGame,myTeam:g.user};
  for(const g of featuredList)g.tags.featured=true;
  const top25Games=focusGames.filter(g=>g.away.rank||g.home.rank).sort((a,b)=>b.significance-a.significance);
  const rivalryGames=focusGames.filter(g=>g.rivalry).sort((a,b)=>b.significance-a.significance);
  const confGames=focusGames.filter(g=>g.conferenceGame).sort((a,b)=>b.significance-a.significance);
  const myGames=seasonGames.filter(g=>g.user).sort((a,b)=>Number(a.played)-Number(b.played)||a.week-b.week||b.significance-a.significance);
  const allSorted=seasonGames.slice().sort((a,b)=>a.week-b.week||Number(a.played)-Number(b.played)||b.significance-a.significance||a.id.localeCompare(b.id));
  const categories={featured:featuredList,top25:top25Games,rivalries:rivalryGames,conference:confGames,myTeam:myGames,all:allSorted};
  const override=options.featureGameId?seasonGames.find(g=>g.id===String(options.featureGameId)):null;
  const gameOfWeek=slate[0]||focusGames[0]||null;
  const featuredGame=override||gameOfWeek;
  const prevHosts={};for(const [w,v] of Object.entries(memSeason.hosts||{})){if(Number(w)<displayWeek)prevHosts[w]=v;}
  const hostCand=chooseHostCandidate(slate.length?slate:focusGames,prevHosts,year,displayWeek)||(userTeam?{team:userTeam,game:featuredGame}:null)||{team:store.list[0],game:featuredGame};
  const hostTeam=hostCand.team,hostGame=hostCand.game;
  const hostWeather=options.weather?buildWeather(hostTeam,displayWeek,year,options.weather):buildWeather(hostTeam,displayWeek,year,null);
  const host={team:hostTeam,university:hostTeam.name,city:hostTeam.city||hostTeam.stateName||'Campus',stadium:hostTeam.stadium||'On-campus stadium',venueKnown:hostTeam.venueKnown,state:hostTeam.stateName||'',stateCode:hostTeam.stateCode||'',conference:hostTeam.conference,conferenceShort:hostTeam.conferenceShort,division:hostTeam.division,colors:hostTeam.colors,logoUrl:hostTeam.logoUrl,mascot:hostTeam.mascot,weather:hostWeather,climate:hostWeather.climate||'mild',reason:hostReason(hostGame,hostTeam,userUidSafe)};
  const model=baseModelFields(year,era);
  model.mode='coach';model.master=master;model.week=displayWeek;model.calendarWeek=currentWeek;model.division=activeDivision;model.divisionLabel=divisionName(activeDivision);model.userUid=userUidSafe;model.userTeam=userTeam;model.teams=store.list;model.teamByUid=store.byUid;model.rankings=rankings;model.top25=rankings;model.seasonGames=seasonGames;model.focusGames=focusGames;model.slate=slate;model.featuredGames=featuredList;model.gameOfWeek=gameOfWeek;model.featuredGame=featuredGame;model.featuredOverride=!!override;model.categories=categories;model.host=host;model.hostGame=hostGame;model.focusWeek=displayWeek;model.totalWeeks=Math.max(...seasonGames.map(g=>g.week),displayWeek);model.memKey=memKey;model.memSeason=memSeason;model.memPolls=memSeason.polls||{};model.recentLines=Array.isArray(memSeason.recentLines)?memSeason.recentLines.slice(-50):[];model.previousPoll=prevPoll;
  // Players, coach and last week.
  model.players=buildPlayers(model,master,userTeam);model.coach=coachOf(model);model.players.coach=model.coach;
  model.lastWeek=buildLastWeek(model);
  model.upsets=findUpsets(model,slate);
  const nextRivals=seasonGames.filter(g=>g.rivalry&&!g.played&&g.week>displayWeek).sort((a,b)=>a.week-b.week||b.significance-a.significance);
  model.rivalryPreview=[...rivalryGames,...nextRivals.filter(g=>!rivalryGames.some(x=>x.id===g.id))].slice(0,2);
  model.nextRivalry=model.rivalryPreview[0]||null;
  model.playoff=projectPlayoffs(model);
  model.predictionsAll=slate.map(g=>buildPredictionFor(g,model));
  const predictionById=new Map(model.predictionsAll.map(p=>[p.gameId,p]));
  model.predictionById=predictionById;
  const fullPrediction=(featuredGame&&!featuredGame.played&&predictionById.get(featuredGame.id))||model.predictionsAll[0]||null;
  const planGames=[];const addPlanGame=p=>{if(p&&p.game&&!p.game.played&&!planGames.some(x=>x.gameId===p.gameId))planGames.push(p);};
  addPlanGame(fullPrediction);
  const userPred=slate.map(g=>predictionById.get(g.id)).find(p=>p&&p.game.user);addPlanGame(userPred);
  for(const p of model.predictionsAll.slice(0,4))if(planGames.length<4)addPlanGame(p);
  model.predictions=planGames;model.predictionGames=planGames.map(p=>p.game);model.fullPrediction=fullPrediction;
  // User picks already stored for this week.
  const weekUser=memSeason.userPicks?.[displayWeek]||memSeason.userPicks?.[String(displayWeek)]||{};
  for(const pred of model.predictionsAll){const up=weekUser[pred.gameId]??weekUser[pred.game.id];if(up!=null){pred.userPickUid=Number(up);pred.userPickTeam=pred.game.awayUid===Number(up)?pred.game.away:pred.game.home;}}
  // Guest picker and final headgear event.
  model.guest=buildGuest(model,fullPrediction||model.predictionsAll[0]||null);
  if(fullPrediction){const rexPick=fullPrediction.picks.find(p=>p.analystId==='rex')||fullPrediction.picks[0];const hg=(memSeason.headgear?.[displayWeek]||memSeason.headgear?.[String(displayWeek)])||null;model.headgear={analyst:'rex',game:fullPrediction.game,team:rexPick.pickTeam,pick:rexPick,line:null,userPickUid:hg&&(hg.gameId===fullPrediction.gameId||!hg.gameId)?hg.pickUid:null,userPickName:hg&&(hg.gameId===fullPrediction.gameId||!hg.gameId)?hg.pickName:null};}
  model.nextHost=buildNextHost(model,displayWeek,prevHosts,hostTeam);
  return model;
 }
 function buildManualModel(options,manual,master,registry,year,era){
  const source=clean(manual.source||'manual',20);
  const week=clamp(Math.floor(toNumber(options.week)??toNumber(master?.gmlweek)??1),1,60);
  const away=syntheticTeam(clean(manual.away,80)||'Away',manual.awayRank,registry,1,era.eraYear);
  const home=syntheticTeam(clean(manual.home,80)||'Home',manual.homeRank,registry,2,era.eraYear);
  if(manual.stadium)home.stadium=clean(manual.stadium,140);
  if(manual.stadium)home.venueKnown=true;
  away.division='FBS';home.division='FBS';
  const rival=!!((away.meta?.rivalNativeUid!=null&&Number(away.meta.rivalNativeUid)===Number(home.meta?.nativeUid))||(home.meta?.rivalNativeUid!=null&&Number(home.meta.rivalNativeUid)===Number(away.meta?.nativeUid)));
  if(rival){away.rivalUid=home.uid;home.rivalUid=away.uid;}
  const game={id:'showcase-'+away.uid+'-'+home.uid,week,index:0,away,home,awayUid:away.uid,homeUid:home.uid,a:null,h:null,played:false,final:false,conferenceGame:!!(away.conference&&home.conference&&away.conference===home.conference),rivalry:!!(away.rivalUid===home.uid||home.rivalUid===away.uid),user:false,significance:40,categories:[],tags:{featured:true,top25:!!(away.rank||home.rank),rivalry:false,conference:false,myTeam:false}};
  game.tags.rivalry=game.rivalry;game.tags.conference=game.conferenceGame;
  const weather=manual.weather?buildWeather(home,week,year,manual.weather):buildWeather(home,week,year,null);
  const model=baseModelFields(year,era);
  model.mode=source==='exhibition'?'exhibition':'manual';model.master=master;model.week=week;model.calendarWeek=week;model.division='FBS';model.divisionLabel='FBS';model.userUid=null;model.userTeam=null;model.teams=[away,home];model.teamByUid=new Map([[away.uid,away],[home.uid,home]]);model.rankings=[];model.top25=[];model.seasonGames=[game];model.focusGames=[game];model.slate=[game];model.featuredGames=[game];model.gameOfWeek=game;model.featuredGame=game;model.featuredOverride=false;model.categories={featured:[game],top25:game.tags.top25?[game]:[],rivalries:game.rivalry?[game]:[],conference:game.conferenceGame?[game]:[],myTeam:[],all:[game]};
  model.host={team:home,university:home.name,city:home.city||home.stateName||'Campus',stadium:home.stadium||'On-campus stadium',venueKnown:!!home.venueKnown,state:home.stateName||'',stateCode:home.stateCode||'',conference:home.conference,conferenceShort:home.conferenceShort,division:home.division,colors:home.colors,logoUrl:home.logoUrl,mascot:home.mascot,weather,climate:weather.climate||'mild',reason:manual.broadcast?'Featured broadcast matchup':'Featured matchup on the GameDay desk'};
  model.hostGame=game;model.focusWeek=week;model.totalWeeks=week;model.memKey=seasonKeyFor(year,{uid:null});model.memSeason=null;model.memPolls={};model.previousPoll=null;model.recentLines=[];
  try{const memInfo=memoryFor(year,{uid:null});model.memKey=seasonKeyFor(year,{uid:null});model.memSeason=memInfo.season;model.recentLines=Array.isArray(memInfo.season.recentLines)?memInfo.season.recentLines.slice(-50):[];model.memPolls=memInfo.season.polls||{};}catch(_){}
  model.players=buildPlayers(model,master,null);model.coach=coachOf(model);model.players.coach=model.coach;
  model.lastWeek={week:week-1,games:[],played:[],highlights:[],records:{week:week-1,available:false,analystStats:{},user:{correct:0,total:0,picks:[]},calls:[],wrong:[],leaders:[]},analystRecords:null,hasResults:false,missing:false};
  model.lastWeek.analystRecords=model.lastWeek.records;
  model.upsets=findUpsets(model,model.slate);model.rivalryPreview=game.rivalry?[game]:[];model.nextRivalry=model.rivalryPreview[0]||null;model.playoff=projectPlayoffs(model);
  model.predictionsAll=[buildPredictionFor(game,model)];model.predictionById=new Map([[model.predictionsAll[0].gameId,model.predictionsAll[0]]]);model.fullPrediction=model.predictionsAll[0];model.predictions=model.predictionsAll;model.predictionGames=[game];
  model.guest=buildGuest(model,model.fullPrediction);const rexPick=model.fullPrediction.picks.find(p=>p.analystId==='rex')||model.fullPrediction.picks[0];model.headgear={analyst:'rex',game,team:rexPick.pickTeam,pick:rexPick,line:null,userPickUid:null,userPickName:null};model.nextHost=null;
  return model;
 }
 const GUEST_PICKERS=[
  {name:'THE COMMISH',title:'LOCAL RADIO LEGEND',bio:'Hosts the morning call-in show and claims he has never missed a pick, which is not true.'},
  {name:'MAMA MAE',title:'TAILGATE HALL OF FAME',bio:'Runs the loudest pregame kitchen on campus and judges games by toughness.'},
  {name:'CAPTAIN SATURDAY',title:'STADIUM SUPERFAN',bio:'Has attended more home openers than anyone in the parking lot.'},
  {name:'DINER DAN',title:'LATE-NIGHT BROADCAST ICON',bio:'Talks college football between pancake orders and gives bold takes with extra syrup.'},
  {name:'PROFESSOR PICK',title:'CAMPUS HISTORIAN',bio:'Knows every conference race and every fight song, and picks with a pointer in hand.'},
  {name:'DJ END ZONE',title:'MARCHING BAND DJ',bio:'Keeps the student section loud and thinks every game needs a fourth-quarter remix.'},
  {name:'COACH’S MOM',title:'TEAM MOM EMERITUS',bio:'Has watched more film than some coordinators and always picks with her heart.'},
  {name:'THE MAYOR',title:'SATURDAY NIGHT VIP',bio:'A campus fixture who never misses a kickoff and never stops talking about it.'}
 ];
 function buildGuest(model,prediction){
  const persona=GUEST_PICKERS[hash('guest|'+model.year+'|'+model.week+'|'+(model.host?.university||'open'))%GUEST_PICKERS.length];
  if(!prediction||!prediction.game)return {...persona,pickTeam:null,opponent:null,game:null,line:null};
  const g=prediction.game;const fav=(g.home.pollScore||0)+2.6>=(g.away.pollScore||0)?g.home:g.away;const dog=fav===g.home?g.away:g.home;
  const r=prand('guestpick|'+persona.name+'|'+g.id+'|'+model.year+'|'+model.week);
  const pickTeam=r<0.38?dog:fav;const opponent=pickTeam===g.home?g.away:g.home;
  const re=prand('guestmargin|'+persona.name+'|'+g.id+'|'+model.year);
  const pickIsFavorite=pickTeam.uid===fav.uid;const margin=pickIsFavorite?clamp(Math.round((Math.abs((g.home.pollScore||0)+2.6-(g.away.pollScore||0)))*0.75),1,21):clamp(1+Math.floor(re*4),1,4);
  const winner=clamp(20+Math.round(re*8)+Math.round(margin/2),14,42),loser=clamp(winner-margin,0,44);const selectedHome=pickTeam===g.home;
  const score={away:selectedHome?loser:winner,home:selectedHome?winner:loser};
  const base=pickTeam===fav?`I am picking ${pickTeam.name}. ${sentenceRec(pickTeam)}.${opponent.record?' '+opponent.name+' is '+opponent.record.text+'.':''} The favorite is the safe call.`:`Give me the upset! ${pickTeam.name} over ${opponent.name}. ${sentenceRec(pickTeam)}${pickTeam.record?'.':''}${formLine(pickTeam)?' '+formLine(pickTeam)+'.':''} Nobody expects it, and I love that.`;
  return {...persona,pickTeam,opponent,game:g,score,baseLine:base,line:voiceLine('guest',base,'guest|'+(g.id||'')+'|'+persona.name,model,new Set(model.recentLines||[])),winnerScore:winner,loserScore:loser};
 }
 function divisionName(div){return div==='D2'?'Division II':div==='FCS'?'FCS':div==='D3'?'Division III':'FBS';}
 function sentenceRec(t){if(!t)return '';if(t.record&&t.record.played>0)return `${teamWithRank(t)} is ${t.record.text}`;if(t.record)return `${teamWithRank(t)} is ${t.record.text}`;return `${teamWithRank(t)} does not have a recorded result yet`;}
 function formLine(t){if(!t||!t.lastResult)return null;const l=t.lastResult;if(l.tie)return `${t.name} tied ${l.opponentName}, ${l.score}, in Week ${l.week}`;return `${t.name} ${l.win?'beat':'lost to'} ${l.opponentName}, ${l.score}, in Week ${l.week}`;}
 function resultSentence(g){if(!g)return '';return g.away.name+' '+g.a+', '+g.home.name+' '+g.h;}
 function scoringText(t){return t?.record?.ppg!=null?`${t.name} averages ${t.record.ppg} points and allows ${t.record.papg} per game`:null;}
 function userRecLine(t){if(!t)return '';const r=t.record?.text||null;return r?`${t.name} is ${r}`:`${t.name} has no recorded result yet`;}
 function injuryNamesFor(model,uid){if(!model.players||!model.players.injured.length)return null;const rt=model.players.rosterTeam;if(!rt||(uid!=null&&rt.uid!==uid))return null;return model.players.injured.map(p=>p.n).slice(0,2);}
 function guestLineFor(model,guest){if(!guest||!guest.pickTeam)return '';return guest.baseLine||`I am picking ${guest.pickTeam.name}.`;}

const VOICE_PACK={
  narrator:{pre:[''],suf:['']},
  cole:{pre:['','Looking at the film: ','The data says this: '],suf:['',' The numbers back it up.',' That is what I see on tape.']},
  maya:{pre:['','Listen to me: ','I am calling it now: '],suf:[' Book it!',' Do not be shocked!',' I love it!']},
  nico:{pre:['','From a scout’s view: ','Watch the trenches: '],suf:['',' That is the matchup.',' Keep your eyes on the line.']},
  dee:{pre:['','Back in my day: ','I have seen this movie before: '],suf:['',' Simple as that.',' Pass the coffee.']},
  rex:{pre:['','The headgear says this: ','Chaos time: '],suf:['!','! Trust the headgear!','! Do not question it!']},
  guest:{pre:['','As your guest picker: ','Here is my pick: '],suf:['',' Put it on the board.',' You heard it here.']}
 };
 function voiceLine(analystId,body,key,model,used){
  const cleanBody=String(body||'').replace(/\s+/g,' ').trim();if(!cleanBody)return '';
  const pack=VOICE_PACK[analystId]||VOICE_PACK.narrator;
  const usedSet=used||new Set(model?.recentLines||[]);
  const total=pack.pre.length*pack.suf.length;const offset=hash((analystId||'n')+'|'+key+'|'+(model?.year||'')+'|'+(model?.week||''));
  for(let i=0;i<total;i++){
   const idx=(offset+i)%total;const pre=pack.pre[Math.floor(idx/pack.suf.length)],suf=pack.suf[idx%pack.suf.length];
   let out=pre+cleanBody;
   if(suf){if(/^[.!?]/.test(suf))out=out.replace(/[.!?]+$/,'');out+=suf;}
   if(!usedSet.has(out)){usedSet.add(out);return out;}
  }
  let out=pack.pre[offset%pack.pre.length]+cleanBody+pack.suf[offset%pack.suf.length];usedSet.add(out);return out;
 }
 function speechMs(text){return clamp(Math.round(1100+String(text||'').length*48),2200,10000);}
 function speakerInfo(id,model){
  if(id==='narrator')return {id:'narrator',name:'COLLEGE GAMEDAY',full:'LIVE BROADCAST',role:'WEEKLY PREGAME SHOW',tag:'LIVE',suit:'#c8962e',accent:'#ffd35c',voice:{pitch:1,rate:0.98,hint:['male'],idx:0}};
  if(id==='guest'){const g=model?.guest||{};return {id:'guest',name:g.name||'GUEST PICKER',full:g.name||'CELEBRITY GUEST PICKER',role:g.title||'CELEBRITY GUEST PICKER',tag:'GUEST PICKER',suit:'#b23a48',accent:'#ffd35c',voice:{pitch:1.04,rate:1.02,hint:['male'],idx:2}};}
  return ANALYST_MAP[id]||ANALYST_MAP.cole;
 }
 function buildShowLines(model){
  const used=new Set(model.recentLines||[]);
  const lines={opening:[],welcome:[],'last-week':[],top25:[],'feature-player':[],heisman:[],playoffs:[],'upset-alerts':[],rivalries:[],'game-of-week':[],'guest-picker':[],closing:[]};
  const add=(seg,id,body,key,raw)=>{if(!body)return;const text=raw?String(body).trim():(id==='narrator'?String(body).trim():voiceLine(id,body,seg+'|'+key,model,used));if(text)lines[seg].push({speaker:id,text});};
  const host=model.host||{},hostTeam=host.team;const div=model.divisionLabel||divisionName(model.division);const era=model.era;const week=model.week;
  const g=model.featuredGame||model.gameOfWeek;const players=model.players||{};const user=model.userTeam;
  const hostPlace=host.city&&host.city!==host.university?host.university+' in '+host.city:host.university;
  const venueKnown=!!host.venueKnown&&host.stadium&&host.stadium!=='On-campus stadium';
  add('opening','narrator','Live from '+hostPlace+' — this is College GameDay!','open1');
  add('opening','narrator','The '+era.year+' '+div+' season, Week '+week+'. '+(venueKnown?'We are outside '+host.stadium+'.':'The campus is ready for kickoff.'),'open2');
  add('opening','narrator',(model.division==='FBS'?era.postseasonLabel+' race':div+' playoff race')+', Top 25 showdowns, and the games that decide the season. Our show starts now.','open3');
  // Welcome.
  add('welcome','cole','We are at '+host.university+' for Week '+week+'. '+String(host.reason||'The campus is ready for a big Saturday').replace(/ • /g,'. ')+'.','wel1');
  if(g){
   const a=g.away,h=g.home;let body=a.name+' at '+h.name+' is our headline game. ';const recs=[];if(a.record)recs.push(a.name+' is '+a.record.text);if(h.record)recs.push(h.name+' is '+h.record.text);
   body+=recs.length?recs.join(', ')+'.':'Neither team has a recorded result yet.';
   add('welcome','maya',body,'wel2');
  }else add('welcome','maya','The Week '+week+' slate is still loading from the schedule. We will bring you every matchup we have.','wel2');
  add('welcome','nico',(venueKnown?'The setting is '+host.stadium+(host.city&&host.city!==host.state?' in '+host.city+(normName(host.city)===normName(host.university)&&host.state?', '+host.state:''):''):'We are live from '+host.university)+'. '+(host.weather?weatherSentence(host.weather):'The weather report is not available.'),'wel3');
  add('welcome','dee',user?(userRecLine(user)+'. '+(model.coach?.name?'Coach '+model.coach.name+' has the program right in the middle of the '+div+' race.':'The program is right in the middle of the '+div+' race.')):'The '+div+' race is wide open, and the '+era.label.toLowerCase()+' is in full swing.','wel4');
  add('welcome','rex','And I have the mascot headgear ready. We will find out who wears it at the end of the show.','wel5');
  // Last week highlights and prediction memory.
  const lw=model.lastWeek||{};
  if(lw.hasResults){
   const close=lw.highlights.find(h=>h.kind==='closest'),blow=lw.highlights.find(h=>h.kind==='blowout'),upset=lw.highlights.find(h=>h.kind==='upset');
   if(close)add('last-week','cole','Last week’s closest game was '+close.score+'. '+(close.winner?close.winner.name+' found a way to win.':'It ended in a tie.'),'lw1');
   if(upset)add('last-week','maya','Upset of the week: '+upset.winner.name+' took down '+upset.loser.name+'. Final: '+upset.score+'. That result will shake up the poll.','lw2');
   else if(blow)add('last-week','maya','The biggest blowout was '+blow.score+'. '+blow.winner.name+' never let up.','lw2');
   else add('last-week','maya','That finish had the whole stadium on its feet. This sport always finds a way to surprise us.','lw2');
   if(upset&&blow)add('last-week','nico','Biggest blowout: '+blow.score+'. '+blow.winner.name+' controlled the line of scrimmage from the start.','lw3');
   else if(close)add('last-week','nico','A close game comes down to protection and tackles in space. That finish was no accident.','lw3');
   else if(blow)add('last-week','nico','In a game like that, the line of scrimmage tells the story. The winner owned the trenches.','lw3');
   const rec=lw.records;
   if(rec&&rec.available){
    const analysts=Object.entries(rec.analystStats||{}).filter(([,s])=>s&&s.total>0);const wins=analysts.reduce((n,[,s])=>n+s.correct,0),total=analysts.reduce((n,[,s])=>n+s.total,0);
    const leader=analysts.slice().sort((a,b)=>(b[1].correct/(b[1].total||1))-(a[1].correct/(a[1].total||1))||b[1].correct-a[1].correct)[0];
    if(total>0&&leader)add('last-week','dee','Our desk went '+wins+'-'+(total-wins)+' last week. '+(ANALYST_MAP[leader[0]]?.name||leader[1].label||'Our leader')+' led the way at '+leader[1].correct+' of '+leader[1].total+'.','lw4');
    if(rec.wrong&&rec.wrong.length){const w=rec.wrong.find(x=>x.analystId==='maya')||rec.wrong[0];const ws=w.analystId&&ANALYST_MAP[w.analystId]?w.analystId:'dee';add('last-week',ws,'I picked '+w.pickName+', and '+w.winner.name+' proved me wrong. I own that one.','lw5',true);}
    if(rec.user&&rec.user.total>0)add('last-week','cole','Your picks went '+rec.user.correct+'-'+(rec.user.total-rec.user.correct)+' last week.','lw6');
   }else add('last-week','dee','We do not have saved picks from Week '+lw.week+', so the prediction scoreboard starts fresh this week.','lw4');
  }else if(lw.missing){
   add('last-week','cole','This save has no final scores from Week '+lw.week+', so we will look ahead to Week '+week+'.','lw1');
   add('last-week','maya','No scoreboard, no problem. The games on this slate still matter.','lw2');
  }else{
   add('last-week','cole','No games are in the books yet. Week '+week+' is the opening slate of the '+era.year+' season.','lw1');
   add('last-week','maya','Everyone is undefeated, and every fan base has a championship plan.','lw2');
   add('last-week','dee','I have seen that before. By October, half the parking lot is blaming the kicker.','lw3');
  }
  // Top 25.
  const rank=model.rankings||[];
  if(rank.length){
   const top=rank[0];let body=top.team.name+' sits at No. 1 in our poll'+(top.team.record?' at '+top.team.record.text:'')+'.';
   if(top.team.streak>=3)body+=' They have won '+top.team.streak+' straight.';else if(top.team.streak<=-2)body+=' They have lost '+(-top.team.streak)+' straight.';
   const sc=scoringText(top.team);if(sc)body+=' '+sc+'.';
   add('top25','cole',body,'t25-1');
   const unbeaten=rank.filter(r=>r.team.record&&r.team.record.played>0&&r.team.record.losses===0);
   if(!unbeaten.length&&model.week<=1)add('top25','maya','The poll is all projection right now. Nobody has a loss yet, so every team in the country still has a clean sheet.','t25-2');
   else{
    let b2=unbeaten.length?unbeaten.length+' team'+(unbeaten.length===1?' is':'s are')+' still unbeaten in this Top 25.':'Nobody in this Top 25 is unbeaten.';
    if(unbeaten[0])b2+=' '+unbeaten[0].team.name+(unbeaten[0].team.record?' ('+unbeaten[0].team.record.text+')':'')+' is the standard right now.';
    if(user&&user.rank)b2+=' Your program, '+user.name+', is No. '+user.rank+' in this poll.';
    add('top25','maya',b2,'t25-2');
   }
   const movers=rank.filter(r=>typeof r.movement==='number'&&r.movement>0).sort((a,b)=>b.movement-a.movement);
   const droppers=rank.filter(r=>typeof r.movement==='number'&&r.movement<0).sort((a,b)=>a.movement-b.movement);
   let b3;
   if(movers.length||droppers.length){const bits=[];if(movers[0])bits.push(movers[0].team.name+' climbed '+movers[0].movement+' spot'+(movers[0].movement===1?'':'s')+' to No. '+movers[0].rank);if(droppers[0])bits.push(droppers[0].team.name+' fell '+Math.abs(droppers[0].movement)+' spot'+(droppers[0].movement===-1?'':'s')+' to No. '+droppers[0].rank);b3='Movement in the poll: '+bits.join(', ')+'.';}
   else if(model.week<=1)b3='This is the first poll of the season, so there is no movement to track yet.';
   else if(!model.previousPoll)b3='We do not have last week’s poll stored for this save, so we start fresh with this order.';
   else b3='The order is unchanged at the top from our last poll.';
   add('top25','nico',b3,'t25-3');
   if(user){
    if(user.rank)add('top25','dee','Your program, '+user.name+', is No. '+user.rank+' in the poll'+(user.record?' at '+user.record.text:'')+'. '+(model.featuredGame&&model.featuredGame.user?'That puts your team on the big stage this week.':'Keep an eye on your team as the race goes on.'),'t25-4');
    else add('top25','dee','Your program, '+user.name+', is outside this Top 25'+(user.record?' at '+user.record.text:'')+'. A statement win this week would wake up the poll.','t25-4');
   }else if(rank[1])add('top25','dee','No. '+rank[1].rank+' '+rank[1].team.name+(rank[1].team.record?' ('+rank[1].team.record.text+')':'')+' are right behind them. The pressure is on.','t25-4');
  }else add('top25','cole','Our Top 25 poll is not available for this matchup yet. We will stick to the game on the board.','t25-0');
  // Featured player.
  const fp=players.featured;
  if(fp){
   const teamName=fp.teamName||players.rosterTeam?.name||'this team';
   let body;
   if(fp.fields.length&&fp.statSummary)body='Player to watch: '+speechForPlayer(fp);
   else body='Player to watch: '+fp.n+', '+fp.posLabel+' for '+teamName+'. '+(fp.rating?'The native roster lists a rating of '+Math.round(fp.rating)+'.':'No season statistics are recorded for him yet.');
   add('feature-player','cole',body,'fp1');
   if(players.rosterTeam){
    if(players.injured.length){const names=players.injured.slice(0,3).map(p=>p.n+' ('+p.posLabel+')');add('feature-player','nico','Injury report for '+players.rosterTeam.name+': '+names.join(', ')+' '+(players.injured.length===1?'is':'are')+' listed out. Next player up has to step in.','fp2');}
    else add('feature-player','maya','No injuries are listed for '+players.rosterTeam.name+'. The training room is quiet.','fp2');
   }
   const second=players.heisman[1];
   if(second)add('feature-player','dee','Do not sleep on '+second.n+'. '+(speechForPlayer(second)||('He is a '+second.posLabel+' to know.')),'fp3');
   else if(fp.statLine)add('feature-player','dee','The stat line says '+fp.statLine+'. That is the kind of production that changes a game.','fp3');
  }else add('feature-player','cole','Roster data is not available for this matchup, so there is no featured player to show yet.','fp0');
  // Heisman race.
  const heis=players.heisman||[];
  if(heis.length){
   const top=heis[0];const watch=players.heismanWatchlist;
   let body=watch?'Heisman watch list starts with '+top.n+', '+top.posLabel+' for '+top.teamName+'. No player has recorded season statistics yet, so this race is wide open.':'Heisman watch starts with '+top.n+' of '+top.teamName+'. '+speechForPlayer(top);
   add('heisman','cole',body,'h1');
   if(heis[1])add('heisman','maya',heis[1].n+' is the challenger. '+speechForPlayer(heis[1]),'h2');
   else add('heisman','maya','He is the early leader, and nobody at this desk should be surprised.','h2');
   if(heis[2]&&heis[2].fields.length)add('heisman','nico','Keep an eye on '+heis[2].n+'. '+speechForPlayer(heis[2]),'h3');
   else if(watch)add('heisman','dee','Back in my day we waited for the games to be played before handing out trophies. For now, this is a watch list.','h3');
   else add('heisman','dee','A Heisman race is a marathon. One big Saturday can change the whole conversation.','h3');
  }else add('heisman','cole','No roster statistics are available for the Heisman race in this save yet.','h0');
  // Playoff picture.
  const pl=model.playoff;
  if(pl){
   const plIntro=(pl.division==='FCS'||pl.division==='D2')?'In '+era.year+', the '+div+' postseason is a '+pl.fieldSize+'-team bracket'+(pl.byes?' with '+pl.byes+' first-round byes':'')+'. ':'In '+era.year+', the '+div+' postseason format is the '+pl.formatLabel+'. ';
   const plBody=(pl.division==='FCS'||pl.division==='D2')?(pl.note||'Projection only.'):String(pl.summary||'').replace(/\.?$/,'.');
   add('playoffs','cole',plIntro+plBody,'p1');
   if(pl.seeds&&pl.seeds.length)add('playoffs','maya','Our projected top seeds are '+pl.seeds.slice(0,4).map(s=>'No. '+s.seed+' '+s.team.name+(s.autoBid?' (auto bid)':'')).join(', ')+'.','p2');
   else add('playoffs','maya','We do not have enough ranked teams to project the seeds yet.','p2');
   if(pl.matchups&&pl.matchups.length){const m=pl.matchups[0];add('playoffs','nico',m.label+': '+m.away.name+' at '+m.home.name+'. That is the matchup to circle in this projection.','p3');}
   else if(pl.championship)add('playoffs','nico','Our projection puts '+pl.championship.home.name+' against '+pl.championship.away.name+' for the title.','p3');
   else add('playoffs','nico','The bracket will take shape as the conference races finish.','p3');
   let b4=pl.note||'Projection only.';
   if(user&&user.rank&&pl.seeds&&pl.seeds.some(s=>s.team.uid===user.uid)){const s=pl.seeds.find(s=>s.team.uid===user.uid);b4='Your program, '+user.name+', is projected as seed No. '+s.seed+(s.bye?' with a first-round bye':'')+'. '+b4;}
   add('playoffs','dee',b4,'p4');
  }else add('playoffs','cole','The playoff projection is not available for this matchup.','p0');
  // Upset alerts.
  const alerts=model.upsets||[];
  if(alerts.length){
   const speakers=['maya','nico','dee'];
   alerts.slice(0,3).forEach((al,i)=>{
    const fav=al.favorite,dog=al.underdog;const recBits=[];if(dog.record)recBits.push(dog.name+' is '+dog.record.text);if(fav.record)recBits.push(fav.name+' is '+fav.record.text);
    const form=formLine(dog);
    let body=(al.danger>=7?'Upset alert':'Upset watch')+': '+dog.name+' against '+fav.name+'. '+(recBits.length?recBits.join(', ')+'. ':'')+(form?form+'. ':'')+'Our upset meter is '+al.danger+' out of 10. '+(i===0&&al.danger>=6?'Do not count out '+dog.name+'.':'');
    add('upset-alerts',speakers[i],body,'ua'+i);
   });
  }else add('upset-alerts','maya','No unplayed games are available on this slate for upset alerts.','ua0');
  // Rivalries.
  const rivals=model.rivalryPreview||[];
  if(rivals.length){
   const speakers=['cole','maya','dee'];
   rivals.slice(0,2).forEach((rg,i)=>{
    let body=(i===0?'Rivalry preview':'Rivalry watch')+': '+rg.away.name+' at '+rg.home.name+' in Week '+rg.week+'. ';
    const bits=[];if(rg.away.record)bits.push(rg.away.name+' is '+rg.away.record.text);if(rg.home.record)bits.push(rg.home.name+' is '+rg.home.record.text);
    body+=bits.length?bits.join(', ')+'. ':'Neither team has a recorded result yet. ';
    if(rg.away.rank||rg.home.rank)body+='It matches '+teamWithRank(rg.away)+' against '+teamWithRank(rg.home)+'. ';
    body+=rg.rivalry?'Bragging rights are on the line.':'Mark the calendar.';
    add('rivalries',speakers[i],body,'rv'+i);
   });
  }else add('rivalries','dee','No rivalry games appear in this save’s schedule data. We will keep watching the schedule.','rv0');
  // Game of the Week.
  if(g){
   const a=g.away,h=g.home;const bits=[];if(a.record)bits.push(a.name+' is '+a.record.text);if(h.record)bits.push(h.name+' is '+h.record.text);
   let b=(g.played?'Final: '+resultSentence(g):'Game of the Week: '+a.name+' at '+h.name)+'. '+(bits.length?bits.join(', ')+'.':'Neither team has a recorded result yet.')+(g.rivalry?' It is a rivalry game.':'')+(g.tags?.conference?' A conference game with real stakes.':'');
   add('game-of-week','cole',b,'gw1');
   let b2;
   if(g.home.uid===model.host?.team?.uid||g.home.uid===model.hostGame?.home?.uid)b2='The scene is '+model.host.stadium+(model.host.venueKnown?'':' on campus')+', and the forecast is '+weatherSentence(model.host.weather);
   else b2='The matchup is '+g.away.name+' at '+g.home.name+', with kickoff on the way.';
   add('game-of-week','nico',b2,'gw2');
   const rt=players.rosterTeam,fp2=players.featured;
   if(fp2&&rt&&(rt.uid===g.home.uid||rt.uid===g.away.uid))add('game-of-week','maya','Keep an eye on '+fp2.n+'. '+speechForPlayer(fp2),'gw3');
   else add('game-of-week','maya',g.played?'That result is already in the books. The poll will show what it meant.':'This is the kind of game that reshuffles the poll. I cannot wait for kickoff.','gw3');
   if(g.played)add('game-of-week','dee',resultSentence(g)+'. The scoreboard settled that one.','gw4');
   else if(g.user)add('game-of-week','dee','Your program, '+user.name+', is in the national spotlight. This is the week to make a statement.','gw4');
   else if(g.rivalry)add('game-of-week','dee','Rivalry games throw out the records. I have seen it a hundred times.','gw4');
   else add('game-of-week','dee','Both teams know what this game means for the '+div+' race. Now they have to prove it on the field.','gw4');
  }else add('game-of-week','cole','No games are scheduled for this week in this save.','gw0');
  // Guest picker.
  const guest=model.guest;
  if(guest&&guest.pickTeam){
   add('guest-picker','dee','Our celebrity guest picker this week is '+guest.name+', '+guest.title+'. '+guest.bio,'g1');
   add('guest-picker','guest',guest.baseLine,'g2');
  }else add('guest-picker','dee','We do not have a guest picker matchup this week.','g0');
  // Closing.
  const nh=model.nextHost;
  const nhPlace=nh?(nh.city&&normName(nh.city)!==normName(nh.team.name)?nh.team.name+' in '+nh.city:nh.team.name):null;
  const seedBase=host.university+'|'+model.year+'|'+model.week;
  const pickClose=arr=>arr[Math.floor(prand('close|'+seedBase+'|'+arr[0])*arr.length)%arr.length];
  const openers=['That is our show from ','That wraps our show from ','That is all from ','We are done from '];
  const signoffs=['For the whole desk, enjoy the games and good night!','From the whole desk, enjoy the games and good night!','For everyone at the desk, enjoy the games and good night!','That is all from the desk. Enjoy the games and good night!','From all of us at the desk, enjoy the games. Good night!'];
  const nextOpeners=['Next week we are live from ','Next week, the show hits the road to ','Our next stop is ','Next Saturday we are live from '];
  const nextFallback=['We will see you next week.','Same time next week.','We will be back next week.','The show rolls on next week.'];
  const nextLine=nh?(nhPlace?pickClose(nextOpeners)+nhPlace+'.':pickClose(nextFallback)):pickClose(nextFallback);
  add('closing','cole',pickClose(openers)+host.university+'. '+nextLine,'c1');
  add('closing','maya',pickClose(signoffs),'c2');
  if(nh&&nh.game){const deeNext=['Next week’s stop is '+nh.university+' for Week '+nh.week+'. '+nh.team.name+' will host the show.','We are live from '+nh.university+' in Week '+nh.week+', with '+nh.team.name+' as the host campus.','Week '+nh.week+' takes the show to '+nh.university+'. '+nh.team.name+' is your host.'];add('closing','dee',pickClose(deeNext),'c3');}
  else add('closing','rex',pickClose(['And remember: trust the headgear!','The headgear has spoken. Good night!','Keep the faith and trust the headgear!','When in doubt, trust the headgear!']),'c3');
  return {lines,used};
 }
 function winnerScoreText(pred,pick){const home=pick.pickTeam.uid===pred.game.home.uid;const w=home?pick.projHome:pick.projAway,l=home?pick.projAway:pick.projHome;return w+'-'+l;}
 function predictionBody(analystId,pred,pick,model){
  const a=ANALYST_MAP[analystId]||ANALYST_MAP.cole;const game=pred.game,p=pick.pickTeam,o=pick.opponent;const isDog=!pick.favorite;const score=winnerScoreText(pred,pick);
  const recs=[];if(p.record)recs.push(p.name+' is '+p.record.text);if(o.record)recs.push(o.name+' is '+o.record.text);const recText=recs.length?recs.join(', ')+'.':'';
  const form=formLine(p);const inj=injuryNamesFor(model,p.uid)||injuryNamesFor(model,o.uid);const injText=inj?' '+inj.join(' and ')+(inj.length===1?' is':' are')+' out on the injury report for '+model.players.rosterTeam.name+'.':'';
  let body='';
  if(a.id==='cole'){
   if(isDog)body=o.name+' is the favorite on the board, but I like '+p.name+' in this spot. '+recText+(form?' '+form+'.':'')+injText+' I have '+p.name+' winning '+score+'.';
   else body=p.name+' is the stronger team on the tape. '+recText+(form?' '+form+'.':'')+injText+' I have '+p.name+' winning '+score+'.';
  }else if(a.id==='maya'){
   if(isDog)body='Upset alert! Everyone is ready to hand this game to '+o.name+', and I am not buying it. '+recText+(form?' '+form+'.':'')+injText+' '+p.name+' wins '+score+'. Book it!';
   else body='I am not overthinking this one. '+p.name+' is the better team. '+recText+(form?' '+form+'.':'')+injText+' Give me '+p.name+', '+score+'.';
  }else if(a.id==='nico'){
   body=(isDog?'This is a dangerous game for '+o.name+'. ':'This matchup favors '+p.name+'. ')+recText+(form?' '+form+'.':'')+injText+(game.rivalry?' Rivalry games get physical.':'')+' I take '+p.name+', '+score+'.';
  }else if(a.id==='dee'){
   if(isDog)body='I have seen this movie before: everybody counts out '+p.name+', and then the underdog punches back. '+recText+(form?' '+form+'.':'')+injText+' '+p.name+' wins '+score+'. Pass the coffee.';
   else body='This one is simple for me. '+p.name+' is the better team. '+recText+(form?' '+form+'.':'')+injText+' I take '+p.name+', '+score+'.';
  }else if(a.id==='rex'){
   if(isDog)body='Chaos pick! The mascot headgear loves an underdog, and '+p.name+' is the pick. '+recText+(form?' '+form+'.':'')+injText+' '+p.name+' wins '+score+'! Do not question the headgear!';
   else body='The mascot headgear points to '+p.name+'. '+recText+(form?' '+form+'.':'')+injText+' Give me '+p.name+', '+score+'!';
  }else body='I am taking '+p.name+' over '+o.name+', '+score+'. '+recText;
  return body.replace(/\s+/g,' ').trim();
 }
 function rapidBody(pred,model,speaker){
  const g=pred.game;const consensus=pred.consensusTeam;
  const me=pred.picks.find(p=>p.analystId===speaker)||pred.picks[0];
  let body='Rapid fire: '+g.away.name+' at '+g.home.name+'. ';
  if(pred.split){
   const others=pred.picks.filter(p=>p.pickUid!==me.pickUid);
   const groups=new Map();for(const p of others){if(!groups.has(p.pickName))groups.set(p.pickName,[]);groups.get(p.pickName).push(p.analyst);}
   const otherText=[...groups.entries()].map(([name,who])=>(who.length===1?who[0]:who.slice(0,-1).join(', ')+' and '+who[who.length-1])+(who.length===1?' is':' are')+' on '+name).join(', and ');
   body+='I am on '+me.pickName+', while '+otherText+'. ';
  }else body+='The whole desk is on '+consensus.name+', including me. ';
  if(me.pickTeam?.record)body+=me.pickTeam.name+' is '+me.pickTeam.record.text+'. ';
  body+='Our average score is '+g.away.name+' '+pred.avgAway+', '+g.home.name+' '+pred.avgHome+'.';
  return body;
 }
 function buildShowPlan(model,lines,used){
  const plans={};
  const talk=list=>{let t=0;return (list||[]).map((s,i)=>{const dur=Math.max(2200,speechMs(s.text)+650);const step={...s,at:t,dur,kind:'talk'};t+=dur;return step;});};
  const predSteps=[];
  if(model.predictions&&model.predictions.length){
   const intro=voiceLine('cole','Final predictions are on the board. Here is how this desk sees the biggest games of the week.','pred-intro',model,used);
   let t=0;const idur=speechMs(intro)+650;predSteps.push({kind:'prediction-intro',speaker:'cole',text:intro,at:t,dur:idur});t+=idur;
   const full=model.predictions[0];
   for(const pick of full.picks){
    const body=predictionBody(pick.analystId,full,pick,model);const text=voiceLine(pick.analystId,body,'pred|'+full.gameId+'|'+pick.analystId,model,used);
    const dur=Math.max(3000,speechMs(text)+650);predSteps.push({kind:'prediction-pick',speaker:pick.analystId,text,at:t,dur,gameId:full.gameId,analystId:pick.analystId,pickUid:pick.pickUid});t+=dur;
   }
   const rapidPool=['maya','nico','dee','cole','rex'];const usedRapid=new Set([full.picks[full.picks.length-1]?.analystId]);let rapidOffset=hash('rapid|'+model.year+'|'+model.week)%rapidPool.length;
   for(const pred of model.predictions.slice(1)){
    let speaker=null;
    for(let k=0;k<rapidPool.length;k++){const cand=rapidPool[(rapidOffset+k)%rapidPool.length];if(!usedRapid.has(cand)){speaker=cand;rapidOffset=(rapidOffset+k+1)%rapidPool.length;break;}}
    if(!speaker)speaker=rapidPool[rapidOffset++%rapidPool.length];usedRapid.add(speaker);
    const body=rapidBody(pred,model,speaker);const text=voiceLine(speaker,body,'rapid|'+pred.gameId,model,used);const dur=Math.max(3200,speechMs(text)+650);
    predSteps.push({kind:'prediction-rapid',speaker,text,at:t,dur,gameId:pred.gameId});t+=dur;
   }
  }else{
   const text=voiceLine('cole','No unplayed games are available for predictions this week.','pred-empty',model,used);
   predSteps.push({kind:'prediction-empty',speaker:'cole',text,at:0,dur:4500});
  }
  plans.predictions=predSteps;
  const hgSteps=[];
  if(model.headgear){
   const hg=model.headgear;const team=hg.team;const rexPick=hg.pick;const score=winnerScoreText(model.fullPrediction||model.predictions[0],rexPick);
   let t=0;
   const intro=voiceLine('maya','Time for the mascot headgear pick! Rex, the desk is watching.','hg-intro',model,used);
   const idur=Math.max(2600,speechMs(intro)+500);hgSteps.push({kind:'headgear-intro',speaker:'maya',text:intro,at:t,dur:idur});t+=idur;
   let body=team.name+' is my headgear pick! '+sentenceRec(team)+'.'+(formLine(team)?' '+formLine(team)+'.':'')+' I have '+team.name+' winning '+score+'. Put the '+team.name+' mascot headgear on! ';
   const reveal=voiceLine('rex',body,'hg-reveal',model,used);hg.line=reveal;
   const rdur=Math.max(3800,speechMs(reveal)+600);hgSteps.push({kind:'headgear-reveal',speaker:'rex',text:reveal,at:t,dur:rdur,gameId:hg.game.id,pickUid:team.uid});t+=rdur;
   const cheer=voiceLine('rex','Wear it proud, '+team.name+' fans! The headgear has spoken!','hg-cheer',model,used);
   const cdur=Math.max(2800,speechMs(cheer)+400);hgSteps.push({kind:'headgear-celebrate',speaker:'rex',text:cheer,at:t,dur:cdur,gameId:hg.game.id,pickUid:team.uid});
  }else{
   const text=voiceLine('rex','No unplayed game is available for a headgear pick this week.','hg-none',model,used);
   hgSteps.push({kind:'headgear-none',speaker:'rex',text,at:0,dur:4500});
  }
  plans.headgear=hgSteps;
  const out={};let total=0;
  for(const seg of SHOW_SEGMENTS){
   let steps;
   if(seg.id==='predictions')steps=plans.predictions;
   else if(seg.id==='headgear')steps=plans.headgear;
   else steps=talk(lines[seg.id]||[]);
   if(!steps.length)steps=[{kind:'empty',speaker:'cole',text:'This segment has no data for the current save.',at:0,dur:3500}];
   const duration=steps[steps.length-1].at+steps[steps.length-1].dur+550;
   out[seg.id]={id:seg.id,title:seg.title,short:seg.short,steps,duration};total+=duration;
  }
  return {segments:out,totalDuration:total};
 }
 function buildStorylines(model){
  const out=[];const host=model.host||{};const rank=model.rankings||[];const div=model.divisionLabel||divisionName(model.division);
  if(host.reason)out.push('HOST CAMPUS: '+host.reason);
  if(rank[0])out.push('#1 '+rank[0].team.name+(rank[0].team.record?' ('+rank[0].team.record.text+')':'')+' leads the '+div+' poll');
  const unbeat=rank.filter(r=>r.team.record&&r.team.record.played>0&&r.team.record.losses===0).length;if(unbeat)out.push(unbeat+' unbeaten team'+(unbeat===1?'':'s')+' in the Top 25');
  if(model.userTeam){const u=model.userTeam;out.push(u.rank?u.name+' is No. '+u.rank+(u.record?' at '+u.record.text:''):u.name+(u.record?' ('+u.record.text+')':'')+' is outside the Top 25');}
  const g=model.featuredGame||model.gameOfWeek;if(g&&!g.played)out.push('GAME OF THE WEEK: '+g.away.name+' at '+g.home.name+' — Week '+model.week);
  if(model.players?.injured?.length&&model.players.rosterTeam)out.push('INJURY REPORT: '+model.players.injured[0].n+' ('+model.players.rosterTeam.name+') listed out');
  if(model.guest&&model.guest.pickTeam)out.push('GUEST PICKER: '+model.guest.name+' takes '+model.guest.pickTeam.name);
  if(model.era)out.push(model.year+' • '+model.era.label+' • '+model.era.postseasonLabel);
  if(model.nextHost)out.push('NEXT WEEK: live from '+model.nextHost.team.name);
  return out;
 }
 function buildTicker(model){
  const items=[];const host=model.host||{};const rank=model.rankings||[];
  items.push('WEEK '+model.week+' • '+host.university+(host.city&&normName(host.city)!==normName(host.university)?' • '+host.city:'')+(host.venueKnown?' • '+host.stadium:''));
  items.push(model.year+' '+ (model.divisionLabel||divisionName(model.division)) +' • '+(model.era?.label||''));
  const lw=model.lastWeek;
  if(lw&&lw.played&&lw.played.length){lw.played.slice().sort((a,b)=>b.significance-a.significance).slice(0,4).forEach(g=>items.push(g.away.name+' '+g.a+' • '+g.home.name+' '+g.h+' FINAL'));}
  rank.slice(0,5).forEach(r=>items.push('#'+r.rank+' '+r.team.name+(r.team.record?' ('+r.team.record.text+')':'')));
  (model.slate||[]).slice(0,4).forEach(g=>{if(!g.played)items.push(g.away.name+' at '+g.home.name+' • WEEK '+g.week);});
  (model.storylines||[]).slice(0,4).forEach(x=>items.push(x));
  if(model.guest&&model.guest.pickTeam)items.push('GUEST PICKER '+model.guest.name+': '+model.guest.pickTeam.name);
  if(model.nextHost)items.push('NEXT WEEK: '+model.nextHost.team.name);
  return items.filter(Boolean);
 }
 function finalizeModel(model){
  if(!model)return null;
  const built=buildShowLines(model);
  model.lines=built.lines;
  model.plan=buildShowPlan(model,built.lines,built.used);
  model.storylines=buildStorylines(model);
  model.ticker=buildTicker(model);
  return model;
 }
 function buildShowData(options){
  let model=null;try{model=buildShowBase(options||{});}catch(err){try{console.warn('[College GameDay] show data failed',err);}catch(_){}model=null;}
  return finalizeModel(model);
 }
 function rememberWeek(model){
  if(!model||!model.memKey)return false;
  const mem=loadMemory();const s=mem.seasons[model.memKey]||seasonMemory(mem,model.year,model.userTeam||{uid:null});
  const wk=String(model.week);
  if(model.predictionsAll&&model.predictionsAll.length){s.predictions[wk]={};for(const pred of model.predictionsAll){if(pred.game.played)continue;s.predictions[wk][pred.gameId]={gameId:pred.game.id,week:model.week,awayUid:pred.game.awayUid,homeUid:pred.game.homeUid,awayName:pred.game.away.name,homeName:pred.game.home.name,picks:{}};for(const p of pred.picks)s.predictions[wk][pred.gameId].picks[p.analystId]={pickUid:p.pickUid,pickName:p.pickName,projAway:p.projAway,projHome:p.projHome,favorite:p.favorite};}}
  if(model.rankings)s.polls[wk]=model.rankings.map(r=>({uid:r.team.uid,name:r.team.name}));
  if(model.host&&model.host.team)s.hosts[wk]={uid:model.host.team.uid,name:model.host.team.name,city:model.host.city,stadium:model.host.stadium};
  if(!s.watched[wk])s.watched[wk]=[];
  const leader=model.players?.featured;
  if(leader){s.leaders=s.leaders||[];const entry={week:model.week,name:leader.n,team:leader.teamName||'',statLine:leader.statLine||''};s.leaders=s.leaders.filter(x=>x.week!==model.week);s.leaders.push(entry);s.leaders.sort((a,b)=>a.week-b.week);while(s.leaders.length>24)s.leaders.shift();}
  // Keep storage bounded.
  for(const k of ['predictions','polls','hosts','userPicks','headgear','watched']){const keys=Object.keys(s[k]||{}).map(Number).filter(Number.isFinite).sort((a,b)=>a-b);while(keys.length>50){const old=String(keys.shift());delete s[k][old];}}
  return saveMemory(mem);
 }
 function rememberUserPick(model,gameId,teamUid){
  if(!model||!model.memKey||!gameId||teamUid==null)return false;
  const mem=loadMemory();const s=mem.seasons[model.memKey];if(!s)return false;const wk=String(model.week);
  if(!s.userPicks[wk]||typeof s.userPicks[wk]!=='object')s.userPicks[wk]={};
  s.userPicks[wk][gameId]=Number(teamUid);return saveMemory(mem);
 }
 function rememberHeadgearPick(model,gameId,teamUid,teamName){
  if(!model||!model.memKey||!gameId||teamUid==null)return false;
  const mem=loadMemory();const s=mem.seasons[model.memKey];if(!s)return false;const wk=String(model.week);
  s.headgear[wk]={gameId,pickUid:Number(teamUid),pickName:teamName||''};headgearPick=teamName||null;
  return saveMemory(mem);
 }
 function rememberWatched(model,segmentId){
  if(!model||!model.memKey||!segmentId)return;
  const mem=loadMemory();const s=mem.seasons[model.memKey];if(!s)return;const wk=String(model.week);if(!Array.isArray(s.watched[wk]))s.watched[wk]=[];if(!s.watched[wk].includes(segmentId)){s.watched[wk].push(segmentId);saveMemory(mem);}
 }

const CSS=`
dialog#rbgcd-overlay.rbgd-root{position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#050912;color:#f6f8ff;font-family:RBUBoot,monospace;overflow:hidden;--host:#ba0c2f;--host2:#f5f1de;--host-ink:#fff;--away:#1e4d8c;--away2:#ffd35c;--accent:#ffd35c;--panel:#0b1629;--panel2:#13233d;--line:#2d4265;--muted:#a9bddb}
dialog#rbgcd-overlay.rbgd-root[open]{display:block}
dialog#rbgcd-overlay.rbgd-root::backdrop{background:#02050b}
#rbgcd-overlay *{box-sizing:border-box;min-width:0}
#rbgcd-overlay button{font-family:RBUBoot,monospace;cursor:pointer;touch-action:manipulation}
#rbgcd-overlay button:focus-visible{outline:2px solid #ffe08a;outline-offset:2px}
#rbgcd-overlay [hidden]{display:none!important}
.rbgd-shell{height:100%;display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;background:radial-gradient(ellipse at 50% 0,#172b4d 0,#070d18 64%)}
.rbgd-top{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;background:linear-gradient(90deg,#07101e,#132a4b 48%,#07101e);border-bottom:2px solid var(--line);min-height:52px}
.rbgd-brand{display:flex;align-items:center;gap:9px;min-width:0;flex:0 1 auto}
.rbgd-mark{width:34px;height:34px;flex:none;display:grid;place-items:center;background:var(--host);color:var(--host-ink);border:3px solid #fff;box-shadow:2px 2px 0 #000;font-size:10px;letter-spacing:0;transform:rotate(-2deg)}
.rbgd-kicker{font-size:8px;color:#f1cb78;letter-spacing:1px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rbgd-wordmark{font-size:clamp(14px,2vw,23px);line-height:1.05;color:#fff;text-shadow:2px 2px 0 #000;letter-spacing:.5px;white-space:nowrap}
.rbgd-loc{flex:1 1 200px;text-align:center;font-size:10px;line-height:1.5;color:#e7f0ff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rbgd-loc b{color:#ffd35c}
.rbgd-top-actions{display:flex;align-items:center;gap:6px;flex:none}
.rbgd-network{font-size:9px;padding:4px 6px;border:1px solid var(--line);background:#081120;color:#dfeaff;letter-spacing:.5px;white-space:nowrap}
.rbgd-live{display:inline-flex;align-items:center;gap:4px;font-size:11px;color:#fff;background:#b4121b;padding:4px 7px;border:2px solid #ffb3b3;box-shadow:2px 2px 0 #000;letter-spacing:1px;animation:rbgdLive 1.8s steps(2) infinite}
.rbgd-live i{display:block;width:7px;height:7px;background:#fff;border-radius:50%;animation:rbgdDot 1s steps(2) infinite}
.rbgd-x{background:#1c2d49;color:#fff;border:2px solid #c7d1e0;padding:6px 9px;min-height:34px;font-size:10px;box-shadow:2px 2px 0 #03060d}
.rbgd-x:hover{background:#2c466e}
.rbgd-main{display:grid;grid-template-columns:minmax(0,1fr) minmax(280px,350px);gap:8px;padding:8px 10px 0;min-height:0;overflow:hidden}
.rbgd-stagecol{display:flex;align-items:center;justify-content:center;min-height:0;min-width:0;position:relative}
.rbgd-stage{position:relative;width:min(100%,calc((100dvh - 186px) * 16 / 9));aspect-ratio:16/9;background:#000;border:2px solid #2f4668;box-shadow:0 0 0 2px #03060c,4px 4px 0 #02040a;overflow:hidden;flex:none}
.rbgd-stage canvas{display:block;width:100%;height:100%;image-rendering:pixelated;image-rendering:crisp-edges}
.rbgd-vignette{position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(4,8,16,.28) 0,transparent 22%,transparent 72%,rgba(4,8,16,.45) 100%),repeating-linear-gradient(0deg,rgba(0,0,0,.09) 0 1px,transparent 1px 3px);box-shadow:inset 0 0 42px rgba(0,0,0,.45)}
.rbgd-stage-top{position:absolute;left:8px;right:8px;top:7px;display:flex;align-items:flex-start;justify-content:space-between;gap:8px;pointer-events:none}
.rbgd-hostbadge{display:flex;align-items:center;gap:6px;padding:4px 7px 4px 4px;background:rgba(6,12,24,.84);border:2px solid rgba(255,255,255,.2);border-left:4px solid var(--host);box-shadow:2px 2px 0 rgba(0,0,0,.55);max-width:66%}
.rbgd-hostbadge .rbgd-host-text{display:flex;flex-direction:column;line-height:1.25;overflow:hidden}
.rbgd-hostbadge b{font-size:11px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:normal;letter-spacing:.4px}
.rbgd-hostbadge small{font-size:7px;color:#ffd98b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:.3px}
.rbgd-segchip{padding:4px 7px;background:rgba(6,12,24,.86);border:2px solid rgba(255,255,255,.18);font-size:8px;color:#ffe29a;text-align:right;line-height:1.45;box-shadow:2px 2px 0 rgba(0,0,0,.55);max-width:44%}
.rbgd-segchip b{display:block;color:#fff;font-weight:normal;font-size:10px;letter-spacing:.4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rbgd-lower{position:absolute;left:8px;bottom:8px;max-width:min(76%,520px);pointer-events:none;transform:translateY(8px);opacity:0;transition:transform .18s steps(3),opacity .18s steps(3)}
.rbgd-lower.show{transform:none;opacity:1}
.rbgd-lower-bar{height:4px;background:var(--accent);width:38%;min-width:70px;box-shadow:2px 0 0 #000}
.rbgd-lower-tags{display:flex;align-items:flex-end;flex-wrap:wrap;gap:0}.rbgd-lower-name{display:block;flex:0 0 auto;white-space:nowrap;background:var(--host);color:var(--host-ink);border:2px solid #fff;border-bottom:0;font-size:clamp(9px,1.15vw,13px);line-height:1.3;padding:3px 7px;letter-spacing:.5px;box-shadow:2px 2px 0 rgba(0,0,0,.6);margin-top:2px}
.rbgd-lower-role{display:block;flex:0 0 auto;background:#081120;color:#ffd98b;font-size:clamp(7px,.85vw,9px);padding:3px 6px;border:2px solid #fff;border-left:0;border-bottom:0;vertical-align:top;margin-top:2px;margin-left:2px;line-height:1.3;white-space:nowrap}
.rbgd-lower-line{background:rgba(5,10,20,.93);border:2px solid #fff;border-top:0;color:#f4f8ff;font-size:clamp(8px,1.05vw,12px);line-height:1.5;padding:5px 8px;max-width:100%;box-shadow:3px 3px 0 rgba(0,0,0,.55);min-height:28px}
.rbgd-pickcard{position:absolute;right:8px;top:42px;width:min(52%,245px);background:linear-gradient(150deg,#0d1b31,#07101d);border:2px solid var(--accent);box-shadow:3px 3px 0 rgba(0,0,0,.65);padding:6px;pointer-events:none;animation:rbgdPickIn .22s steps(4) both}
.rbgd-pickcard .pc-top{display:flex;justify-content:space-between;gap:5px;font-size:7px;color:#ffd98b;letter-spacing:.4px;line-height:1.35;margin-bottom:4px;text-transform:uppercase}
.rbgd-pickcard .pc-main{display:flex;align-items:center;gap:6px}
.rbgd-pickcard .pc-team{flex:1;min-width:0}
.rbgd-pickcard .pc-name{font-size:12px;color:#fff;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rbgd-pickcard .pc-meta{font-size:7px;color:#bcd0ee;line-height:1.45;margin-top:2px}
.rbgd-pickcard .pc-score{font-size:13px;color:#ffe29a;line-height:1.3;margin-top:4px;border-top:1px solid #314665;padding-top:4px;display:flex;justify-content:space-between;gap:5px;flex-wrap:wrap}
.rbgd-pickcard .pc-score small{font-size:7px;color:#a9bddb}
.rbgd-pickcard .pc-picks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:3px;margin-top:4px}
.rbgd-pickcard .pc-pickbtn{display:flex;align-items:center;gap:4px;background:#12223a;border:1px solid #3b5378;padding:3px 4px;font-size:7px;line-height:1.35;color:#fff}
.rbgd-pickcard .pc-pickbtn b{color:#ffd98b;font-weight:normal}
.rbgd-pickcard .pc-headgear{display:flex;align-items:center;gap:8px}
.rbgd-wipe{position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:linear-gradient(105deg,var(--host) 0 33%,#091321 33% 66%,var(--accent) 66% 100%);z-index:5;pointer-events:none}
.rbgd-wipe span{background:#07101d;color:#fff;border:3px solid #fff;padding:8px 14px;font-size:clamp(10px,1.8vw,20px);letter-spacing:1px;box-shadow:4px 4px 0 #000;text-align:center;max-width:88%}
.rbgd-wipe.go{display:flex;animation:rbgdWipe .42s steps(5) both}
.rbgd-side{background:linear-gradient(160deg,var(--panel2),var(--panel));border:2px solid var(--line);box-shadow:3px 3px 0 #03060d;overflow:auto;padding:9px 10px 12px;display:flex;flex-direction:column;gap:8px;scrollbar-color:#405b84 #0b1629;scrollbar-width:thin;min-height:0}
.rbgd-side-kicker{font-size:8px;color:#ffd98b;letter-spacing:.7px;line-height:1.4}
.rbgd-side h2{font-size:clamp(12px,1.45vw,17px);font-weight:normal;line-height:1.35;margin:2px 0 0;color:#fff;text-shadow:1px 1px 0 #000}
.rbgd-side h3{font-size:10px;font-weight:normal;line-height:1.45;color:#ffd98b;margin:8px 0 4px;letter-spacing:.5px;border-bottom:1px dashed #334b6f;padding-bottom:3px}
.rbgd-side p{font-size:9px;line-height:1.55;color:#d6e2f5;margin:3px 0}
.rbgd-side small{font-size:8px;line-height:1.5;color:#a9bddb}
.rbgd-side-head{display:flex;flex-direction:column;gap:5px;padding-bottom:6px;border-bottom:2px solid var(--line)}
.rbgd-hostline{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:8px;line-height:1.45;color:#dbe7fa;background:#0a1424;border:1px solid #2e4568;padding:4px 5px}
.rbgd-hostline b{color:#fff;font-weight:normal}
.rbgd-hostline .dot{color:#ffd35c}
.rbgd-cards{display:grid;gap:5px}
.rbgd-card{background:#0b1629;border:1px solid #30496d;padding:6px;display:flex;gap:6px;align-items:center;min-width:0}
.rbgd-card.hot{border-color:var(--accent);box-shadow:inset 3px 0 0 var(--host)}
.rbgd-card .grow{flex:1;min-width:0}
.rbgd-card b{display:block;font-weight:normal;color:#fff;font-size:10px;line-height:1.4;overflow-wrap:anywhere}
.rbgd-card small{display:block;color:#b9cdea;font-size:8px;line-height:1.45;overflow-wrap:anywhere}
.rbgd-card .stat{color:#ffe29a;font-size:11px;text-align:right;white-space:nowrap}
.rbgd-logo{position:relative;display:inline-flex;align-items:center;justify-content:center;flex:none;vertical-align:middle;width:32px;height:32px;line-height:1}
.rbgd-logo img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;image-rendering:pixelated;opacity:0;transition:opacity .15s steps(2)}
.rbgd-logo img.ok{opacity:1}
.rbgd-logo .rbgd-crest{width:100%;height:100%;display:grid;place-items:center;background:linear-gradient(135deg,var(--c1,#1e4d8c) 0 56%,var(--c2,#ffd35c) 56% 100%);color:#fff;border:2px solid #fff;font-size:var(--fs,10px);letter-spacing:0;text-shadow:1px 1px 0 #000;box-shadow:1px 1px 0 #000;overflow:hidden;text-align:center;padding:1px}
.rbgd-row{display:flex;align-items:center;gap:6px;padding:5px 6px;background:#0b1629;border:1px solid #2b4264;min-width:0}
.rbgd-row .mid{flex:1;min-width:0}
.rbgd-row .mline{display:flex;align-items:center;gap:5px;flex-wrap:wrap;font-size:9px;line-height:1.45;color:#fff}
.rbgd-row .mline small{font-size:8px;color:#b8cce9}
.rbgd-row .mline .at{color:#ffd98b;font-size:8px}
.rbgd-row .sub{font-size:8px;color:#a9bddb;line-height:1.45;margin-top:1px;overflow-wrap:anywhere}
.rbgd-row.selectable{cursor:pointer;text-align:left;width:100%;color:inherit;font:inherit;display:flex}
.rbgd-row.selectable:hover,.rbgd-row.selectable:focus-visible{background:#173052;border-color:#ffd35c;outline:none}
.rbgd-row.selected{border-color:var(--accent);box-shadow:inset 3px 0 0 var(--accent)}
.rbgd-rank{font-size:9px;color:#ffd98b;min-width:24px;text-align:right;white-space:nowrap}
.rbgd-tags{display:flex;gap:3px;flex-wrap:wrap;margin-top:2px}
.rbgd-tag{font-size:7px;line-height:1.3;padding:1px 4px;background:#1b3354;border:1px solid #476894;color:#dbe9ff;letter-spacing:.2px;text-transform:uppercase}
.rbgd-tag.gold{background:#3b2c0d;border-color:#a7822e;color:#ffe29a}
.rbgd-tag.red{background:#42121a;border-color:#a63a47;color:#ffd1d6}
.rbgd-tag.green{background:#103529;border-color:#327b63;color:#b8f3dd}
.rbgd-btnrow{display:flex;gap:5px;flex-wrap:wrap;align-items:center}
.rbgd-btn{background:#21395d;border:2px solid #c7d1e0;box-shadow:inset 1px 1px #58749a,0 2px 0 #040912;color:#fff;padding:6px 8px;min-height:32px;font-size:9px;line-height:1.35;border-radius:0}
.rbgd-btn:hover{background:#2e4f7c}
.rbgd-btn.primary{background:#f0cc82;border-color:#fff3cc;color:#13213a}
.rbgd-btn.primary:hover{background:#ffe0a0}
.rbgd-btn.ghost{background:#0c172a;border-color:#3b5377;color:#dbe7fa}
.rbgd-btn[aria-pressed=true]{background:#f0cc82;color:#13213a;border-color:#fff3cc}
.rbgd-btn:disabled{opacity:.45;cursor:not-allowed}
.rbgd-btn.sm{min-height:26px;padding:4px 6px;font-size:8px}
.rbgd-transcript{display:grid;gap:4px}
.rbgd-said{display:flex;gap:5px;align-items:flex-start;background:#0a1424;border:1px solid #263d5d;padding:4px 5px;font-size:8px;line-height:1.5;color:#dbe7fa}
.rbgd-said.now{border-color:var(--accent);background:#11223a;color:#fff}
.rbgd-said b{color:#ffd98b;font-weight:normal;white-space:nowrap}
.rbgd-pill{display:inline-flex;align-items:center;gap:4px;background:#0a1424;border:1px solid #31496d;padding:2px 5px;font-size:8px;line-height:1.45;color:#e6efff}
.rbgd-meters{display:flex;flex-direction:column;gap:3px}
.rbgd-meter{display:flex;align-items:center;gap:5px;font-size:8px;line-height:1.45;color:#dfeafb}
.rbgd-meter .bar{flex:1;height:8px;background:#101f35;border:1px solid #334e75;position:relative}
.rbgd-meter .bar i{display:block;height:100%;background:linear-gradient(90deg,var(--host),var(--accent))}
.rbgd-picks-table{display:grid;gap:4px}
.rbgd-pred{background:#0a1424;border:1px solid #2a4164;padding:5px;display:grid;gap:4px}
.rbgd-pred.now{border-color:var(--accent)}
.rbgd-pred .ptop{display:flex;align-items:center;gap:5px;flex-wrap:wrap;font-size:9px;color:#fff;line-height:1.45}
.rbgd-pred .ptop small{color:#9fb8db;font-size:8px}
.rbgd-picks-mini{display:flex;gap:3px;flex-wrap:wrap}
.rbgd-pick-chip{display:inline-flex;align-items:center;gap:3px;border:1px solid #3d567d;background:#12233c;padding:2px 4px;font-size:7px;line-height:1.4;color:#fff}
.rbgd-pick-chip b{color:#ffd98b;font-weight:normal}
.rbgd-pick-chip.hidden{opacity:.35}
.rbgd-facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}
.rbgd-fact{background:#0a1424;border:1px solid #2b4264;padding:4px 5px;min-width:0}
.rbgd-fact small{display:block;font-size:7px;color:#9fb8db;line-height:1.4;letter-spacing:.3px}
.rbgd-fact b{display:block;font-size:9px;color:#fff;font-weight:normal;line-height:1.45;overflow-wrap:anywhere}
.rbgd-pickerdog{display:flex;align-items:center;gap:6px;background:linear-gradient(140deg,#2a1a36,#101a2c);border:1px solid #6d4c8e;padding:6px;margin-top:2px}
.rbgd-picker-dog .grow{flex:1;min-width:0}
.rbgd-pickerdog b{display:block;color:#ffe29a;font-weight:normal;font-size:10px;line-height:1.4}
.rbgd-pickerdog small{display:block;font-size:8px;line-height:1.5;color:#d5c4ea}
.rbgd-headgear{position:relative;display:inline-flex;align-items:center;justify-content:center;flex:none}
.rbgd-helmet{position:absolute;inset:0;background:var(--hg1,#ba0c2f);clip-path:polygon(0 100%,0 36%,10% 36%,10% 18%,26% 18%,26% 6%,50% 6%,50% 0,76% 0,76% 8%,88% 8%,88% 22%,100% 22%,100% 56%,66% 56%,66% 72%,100% 72%,100% 86%,62% 86%,62% 100%);box-shadow:inset 0 -6px 0 rgba(0,0,0,.25)}
.rbgd-helmet-stripe{position:absolute;left:42%;top:0;width:16%;height:56%;background:var(--hg2,#fff);opacity:.9}
.rbgd-helmet-mask{position:absolute;left:58%;top:48%;width:40%;height:44%;border:3px solid #e9eef6;border-left:0;clip-path:polygon(0 0,100% 0,100% 100%,20% 100%,20% 68%,74% 68%,74% 30%,20% 30%,20% 0);background:transparent}
.rbgd-hg-logo{position:relative;z-index:1;filter:drop-shadow(0 1px 0 #000)}
.rbgd-tickerwrap{display:flex;align-items:center;height:26px;background:#060c17;border-top:2px solid #263e60;border-bottom:2px solid #263e60;overflow:hidden;position:relative}
.rbgd-tickerwrap:before{content:'LATEST';flex:none;background:var(--host);color:var(--host-ink);font-size:8px;line-height:26px;padding:0 8px;height:100%;letter-spacing:.6px;border-right:2px solid #fff;z-index:2}
.rbgd-ticker{white-space:nowrap;display:flex;gap:0;animation:rbgdTicker 42s linear infinite;will-change:transform;font-size:9px;line-height:24px;color:#e8f0ff}
.rbgd-ticker span{padding-right:16px;flex:none}
.rbgd-ticker b{color:#ffd98b;font-weight:normal}
.rbgd-controls{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 10px 7px;background:#070f1c;border-top:1px solid #1d3050;flex-wrap:wrap}
.rbgd-transport{display:flex;align-items:center;gap:5px;flex:1 1 260px;min-width:0}
.rbgd-transport .rbgd-btn{min-height:32px;padding:5px 8px;font-size:9px}
.rbgd-progress{flex:1;height:10px;background:#0e1d33;border:1px solid #31496c;min-width:50px;position:relative}
.rbgd-progress i{display:block;height:100%;background:linear-gradient(90deg,var(--host),var(--accent));width:0}
.rbgd-segcount{font-size:8px;color:#a9bddb;white-space:nowrap;line-height:1.4}
.rbgd-launch{display:flex;align-items:center;gap:4px;flex-wrap:wrap;justify-content:flex-end}
.rbgd-launch .rbgd-btn{min-height:32px;padding:5px 7px;font-size:8px}
.rbgd-drawer{position:absolute;inset:0;z-index:30;background:rgba(3,7,14,.86);display:flex;align-items:center;justify-content:center;padding:12px}
.rbgd-panel{width:min(1020px,100%);max-height:88dvh;background:linear-gradient(160deg,#12243e,#091321);border:3px solid #f1cb78;box-shadow:6px 6px 0 #02040a;display:flex;flex-direction:column;gap:7px;padding:10px;overflow:hidden}
.rbgd-panel-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;border-bottom:2px solid #2d4569;padding-bottom:6px}
.rbgd-panel-head h2{font-size:14px;font-weight:normal;color:#fff;margin:0;line-height:1.4;text-shadow:1px 1px 0 #000}
.rbgd-panel-head small{font-size:8px;color:#ffd98b;line-height:1.45}
.rbgd-panel-body{overflow:auto;padding-right:3px;display:flex;flex-direction:column;gap:6px;min-height:0;flex:1;scrollbar-color:#405b84 #0b1629;scrollbar-width:thin}
.rbgd-tabs{display:flex;gap:4px;flex-wrap:wrap}
.rbgd-tab{background:#0b1629;border:2px solid #3a5378;color:#dbe7fa;padding:5px 7px;min-height:30px;font-size:8px;line-height:1.35}
.rbgd-tab[aria-pressed=true]{background:#f0cc82;border-color:#fff3cc;color:#10203a}
.rbgd-searchrow{display:flex;gap:5px;flex-wrap:wrap;align-items:center}
.rbgd-searchrow input,.rbgd-searchrow select,.rbgd-field input,.rbgd-field select,.rbgd-field textarea{background:#081120;color:#fff;border:2px solid #48648e;padding:6px 7px;font:9px RBUBoot,monospace;border-radius:0;min-height:32px;max-width:100%}
.rbgd-searchrow input{flex:1 1 150px}
.rbgd-field{display:grid;gap:3px;font-size:8px;line-height:1.45;color:#dbe7fa}
.rbgd-field textarea{min-height:48px;resize:vertical}
.rbgd-note{font-size:8px;line-height:1.5;color:#ffdca0;background:#1a160d;border:1px solid #5d4a25;padding:5px 6px}
.rbgd-err{font-size:8px;color:#ffd1d6;min-height:14px;line-height:1.45}
.rbgd-seglist{display:grid;gap:4px}
.rbgd-segitem{display:flex;align-items:center;gap:6px;background:#0b1629;border:1px solid #2c4366;padding:5px 6px;width:100%;color:#fff;text-align:left;font:9px RBUBoot,monospace;line-height:1.45}
.rbgd-segitem:hover{border-color:#ffd35c;background:#142b4a}
.rbgd-segitem.now{border-color:var(--accent);box-shadow:inset 3px 0 0 var(--host)}
.rbgd-segitem .num{color:#ffd98b;min-width:20px}
.rbgd-segitem .grow{flex:1;min-width:0}
.rbgd-segitem small{display:block;font-size:7px;color:#9fb8db;line-height:1.45}
.rbgd-segitem .watched{color:#8be0bb;font-size:7px;white-space:nowrap}
.rbgd-list{display:grid;gap:4px}
.rbgd-empty{padding:10px;border:1px dashed #3b557b;background:#0a1424;color:#d2e0f4;font-size:9px;line-height:1.6;text-align:center}
.rbgd-toast{position:absolute;left:50%;bottom:78px;transform:translateX(-50%);z-index:40;background:#f0cc82;color:#12213a;border:2px solid #fff3cc;box-shadow:3px 3px 0 #02040a;padding:6px 10px;font-size:9px;line-height:1.45;max-width:88%;text-align:center;display:none}
.rbgd-toast.show{display:block;animation:rbgdPop .2s steps(3)}
.rbgd-settings-grid{display:grid;gap:6px;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr))}
.rbgd-setting{background:#0a1424;border:1px solid #2b4264;padding:6px;display:grid;gap:4px}
.rbgd-setting b{font-weight:normal;font-size:9px;color:#fff;line-height:1.45}
.rbgd-setting small{font-size:8px;color:#a9bddb;line-height:1.5}
.rbgd-setting input[type=range]{width:100%;accent-color:#f0cc82}
.rbgd-check{display:flex;align-items:center;gap:5px;font-size:9px;color:#e7f0ff;line-height:1.45}
.rbgd-check input{accent-color:#f0cc82;width:16px;height:16px}
.rbgd-notes-form{display:grid;gap:5px;background:#0a1424;border:1px solid #2b4264;padding:6px}
.rbgd-noteitem{display:flex;align-items:flex-start;justify-content:space-between;gap:6px;background:#0b1629;border:1px solid #2d4569;padding:5px 6px;font-size:8px;line-height:1.5;color:#dbe7fa}
.rbgd-noteitem b{display:block;color:#ffd98b;font-weight:normal;letter-spacing:.3px}
.rbgd-ranklist{display:grid;gap:3px;max-height:310px;overflow:auto;padding-right:2px}
.rbgd-ranklist .rbgd-row{padding:3px 5px}
.rbgd-helmet-big{width:64px;height:64px;position:relative;flex:none}
.rbgd-credit{font-size:7px;color:#8fa9cb;line-height:1.5;margin-top:4px}
.rbgd-root.rbgd-lite .rbgd-live,.rbgd-root.rbgd-lite .rbgd-live i{animation:none}
.rbgd-root.rbgd-lite .rbgd-ticker{animation-duration:60s}
.rbgd-root.rbgd-lite .rbgd-vignette{box-shadow:inset 0 0 22px rgba(0,0,0,.35)}
.rbgd-root.rbgd-noanim *{animation:none!important;transition:none!important}
.rbgd-root.rbgd-noanim .rbgd-ticker{flex-wrap:wrap;white-space:normal;line-height:1.4;padding:2px 6px;height:auto}
.rbgd-root.rbgd-noanim .rbgd-tickerwrap{height:auto;min-height:26px;align-items:stretch}
.rbgd-root.rbgd-noanim .rbgd-tickerwrap:before{height:auto;line-height:1.4;display:flex;align-items:center}
.rbgd-root.era-1990s .rbgd-vignette{background:linear-gradient(180deg,rgba(20,12,4,.25),transparent 30%,transparent 70%,rgba(20,12,4,.4)),repeating-linear-gradient(0deg,rgba(0,0,0,.13) 0 1px,transparent 1px 3px)}
.rbgd-root.era-2000s .rbgd-vignette{background:linear-gradient(180deg,rgba(4,18,38,.24),transparent 30%,transparent 70%,rgba(4,18,38,.4)),repeating-linear-gradient(0deg,rgba(0,0,0,.11) 0 1px,transparent 1px 3px)}
@keyframes rbgdLive{0%,100%{filter:brightness(1)}50%{filter:brightness(1.35)}}
@keyframes rbgdDot{0%,100%{opacity:1}50%{opacity:.25}}
@keyframes rbgdTicker{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@keyframes rbgdPickIn{from{transform:translateY(-8px) scale(.96);opacity:0}to{transform:none;opacity:1}}
@keyframes rbgdWipe{0%{opacity:0;clip-path:inset(0 100% 0 0)}18%{opacity:1;clip-path:inset(0 0 0 0)}82%{opacity:1;clip-path:inset(0 0 0 0)}100%{opacity:0;clip-path:inset(0 0 0 100%)}}
@keyframes rbgdPop{from{transform:translate(-50%,6px);opacity:0}to{transform:translate(-50%,0);opacity:1}}
@media(max-width:900px){
 .rbgd-shell{grid-template-rows:auto minmax(0,1fr) auto auto}
 .rbgd-top{min-height:46px;padding:5px 8px}
 .rbgd-loc{display:none}
 .rbgd-network{display:none}
 .rbgd-main{grid-template-columns:1fr;overflow-y:auto;padding:6px 6px 0;align-content:start;gap:6px}
 .rbgd-stagecol{display:block}
 .rbgd-stage{width:100%;max-height:none}
 .rbgd-side{overflow:visible;max-height:none;min-height:200px}
 .rbgd-lower{max-width:88%;bottom:6px;left:6px}
 .rbgd-pickcard{top:38px;right:6px;width:min(62%,240px)}
 .rbgd-controls{padding:4px 6px 6px;gap:5px}
 .rbgd-transport{flex:1 1 100%;gap:4px}
 .rbgd-launch{flex:1 1 100%;justify-content:flex-start;flex-wrap:nowrap;overflow-x:auto;padding-bottom:1px}
 .rbgd-launch .rbgd-btn{flex:1 0 auto}
 .rbgd-panel{max-height:92dvh;padding:8px}
 .rbgd-drawer{padding:6px;align-items:flex-end}
}
@media(max-width:520px){
 .rbgd-top{gap:4px}
 .rbgd-wordmark{font-size:12px}
 .rbgd-mark{display:none}
 .rbgd-kicker{font-size:7px}
 .rbgd-live{font-size:8px;padding:3px 5px}
 .rbgd-x{padding:4px 6px;font-size:9px}
 .rbgd-lower-line{font-size:7px;line-height:1.35;padding:3px 4px}
 .rbgd-lower{max-width:95%;bottom:4px;left:4px}
 .rbgd-lower-name{font-size:9px;padding:2px 4px}
 .rbgd-lower-role{display:none}
 .rbgd-hostbadge{max-width:56%;padding:3px 4px}
 .rbgd-hostbadge b{font-size:8px}
 .rbgd-hostbadge small{display:none}
 .rbgd-segchip{max-width:42%;font-size:6px}
 .rbgd-pickcard{width:66%;top:36px;padding:5px}
 .rbgd-pickcard .pc-name{font-size:10px}
 .rbgd-hostbadge .rbgd-logo{width:24px!important;height:24px!important}
 .rbgd-facts{grid-template-columns:1fr}
 .rbgd-controls .rbgd-btn{font-size:8px;padding:5px 6px}
}
@media(prefers-reduced-motion:reduce){
 .rbgd-live,.rbgd-live i,.rbgd-ticker{animation:none!important}
 .rbgd-lower{transition:none}
}
`;
 function injectCSS(){if(root.document?.getElementById('rbgcd-css'))return;const st=root.document.createElement('style');st.id='rbgcd-css';st.textContent=CSS;root.document.head.appendChild(st);}

 /* UI state and DOM helpers. */
 let ui=null,playback=null,audio=null,audioCtx=null;
 let drawerTimer=null,toastTimer=null,wipeTimer=null,pageHideHandler=null;
 function el(tag,cls,text){const d=root.document;const e=d.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
 function imgLogo(team,size,cls,opts){
  const wrap=el('span','rbgd-logo '+(cls||''));wrap.style.width=size+'px';wrap.style.height=size+'px';
  if(!team)return wrap;
  const c=team.colors||fallbackColors(team.name);
  const crest=el('span','rbgd-crest',(team.crest||team.abbr||(team.name||'?').slice(0,3)).toUpperCase());
  crest.style.setProperty('--c1',c.primary);crest.style.setProperty('--c2',c.secondary);crest.style.setProperty('--fs',Math.max(6,Math.round(size*0.3))+'px');
  wrap.appendChild(crest);
  if(team.logoUrl){
   const img=el('img');img.alt=(team.name||'Team')+' logo';img.loading=opts&&opts.eager?'eager':'lazy';img.decoding='async';img.src=team.logoUrl;img.draggable=false;
   img.addEventListener('load',()=>img.classList.add('ok'));img.addEventListener('error',()=>{img.classList.remove('ok');});
   wrap.appendChild(img);
  }
  return wrap;
 }
 function headgearEl(team,size,cls){
  const wrap=el('div','rbgd-headgear '+(cls||''));wrap.style.width=(size||52)+'px';wrap.style.height=(size||52)+'px';
  if(!team)return wrap;
  const c=team.colors||fallbackColors(team.name);wrap.style.setProperty('--hg1',c.primary);wrap.style.setProperty('--hg2',c.secondary);
  const helmet=el('span','rbgd-helmet');helmet.appendChild(el('span','rbgd-helmet-stripe'));helmet.appendChild(el('span','rbgd-helmet-mask'));
  wrap.appendChild(helmet);wrap.appendChild(imgLogo(team,Math.round((size||52)*0.46),'rbgd-hg-logo'));
  return wrap;
 }
 function confBadge(team){const short=team?.conferenceShort||team?.conference||'';return short?el('span','rbgd-tag',short):null;}
 function tagEl(text,cls){return el('span','rbgd-tag '+(cls||''),text);}
 function safeCall(fn,fallback){try{return fn();}catch(_){return fallback;}}
 function networkLabel(){const b=safeCall(()=>root.RBUBroadcastSettings?.get?.(),null);const style=b?.style||'native';const map={native:'COLLEGE GAMEDAY TV',espn:'ESPN COLLEGE',abc:'ABC COLLEGE',nbc:'NBC COLLEGE',fox:'FOX COLLEGE',cbs:'CBS COLLEGE',cw:'CW SPORTS',tnt:'TNT',usa:'USA NETWORK',flosports:'FLOSPORTS',swactv:'SWAC TV',cfp:'COLLEGE PLAYOFF','sec-style':'SEC NETWORK STYLE','big-ten-style':'BIG TEN STYLE','acc-style':'ACC STYLE','classic-1990s':'CLASSIC 1990s','classic-2000s':'CLASSIC 2000s','classic-2010s':'CLASSIC 2010s'};return map[style]||String(style).toUpperCase();}
 function broadcastLabel(){const net=networkLabel();return net==='COLLEGE GAMEDAY TV'?'COLLEGE GAMEDAY':net;}
 function staticSkeleton(){
  return '<div class="rbgd-shell" id="rbgd-shell">'+
   '<header class="rbgd-top"><div class="rbgd-brand"><div class="rbgd-mark" id="rbgd-mark">CG</div><div><div class="rbgd-kicker">LIVE WEEKLY PREGAME SHOW</div><div class="rbgd-wordmark" id="rbgd-wordmark">COLLEGE GAMEDAY</div></div></div>'+
   '<div class="rbgd-loc" id="rbgd-loc"></div>'+
   '<div class="rbgd-top-actions"><span class="rbgd-network" id="rbgd-network"></span><span class="rbgd-live" id="rbgd-live"><i></i>LIVE</span><button type="button" class="rbgd-x" id="rbgd-close">EXIT</button></div></header>'+
   '<div class="rbgd-main"><div class="rbgd-stagecol"><section class="rbgd-stage" id="rbgd-stage" aria-label="Live College GameDay studio">'+
   '<canvas id="rbgd-canvas" width="480" height="270" role="img" aria-label="Animated College GameDay studio set on the host campus"></canvas><div class="rbgd-vignette" aria-hidden="true"></div>'+
   '<div class="rbgd-stage-top"><div class="rbgd-hostbadge" id="rbgd-hostbadge"></div><div class="rbgd-segchip" id="rbgd-segchip"></div></div>'+
   '<div class="rbgd-pickcard" id="rbgd-pickcard" hidden></div>'+
   '<div class="rbgd-lower" id="rbgd-lower"><div class="rbgd-lower-bar"></div><div class="rbgd-lower-tags"><span class="rbgd-lower-name" id="rbgd-lower-name"></span><span class="rbgd-lower-role" id="rbgd-lower-role"></span></div><div class="rbgd-lower-line" id="rbgd-lower-line"></div></div>'+
   '<div class="rbgd-wipe" id="rbgd-wipe" aria-hidden="true"><span id="rbgd-wipe-text"></span></div>'+
   '</section></div><aside class="rbgd-side" id="rbgd-side" aria-label="Show rundown and analysis"></aside></div>'+
   '<div class="rbgd-tickerwrap"><div class="rbgd-ticker" id="rbgd-ticker"></div></div>'+
   '<footer class="rbgd-controls"><div class="rbgd-transport"><button type="button" class="rbgd-btn" id="rbgd-prev" aria-label="Previous segment">PREV</button><button type="button" class="rbgd-btn primary" id="rbgd-pause" aria-label="Pause show">PAUSE</button><button type="button" class="rbgd-btn" id="rbgd-next" aria-label="Skip to next segment">SKIP</button><div class="rbgd-progress" aria-hidden="true"><i id="rbgd-progress-fill"></i></div><span class="rbgd-segcount" id="rbgd-segcount"></span></div>'+
   '<div class="rbgd-launch"><button type="button" class="rbgd-btn ghost" id="rbgd-segments-btn">SEGMENTS</button><button type="button" class="rbgd-btn ghost" id="rbgd-games-btn">GAMES</button><button type="button" class="rbgd-btn ghost" id="rbgd-notes-btn">NOTES</button><button type="button" class="rbgd-btn ghost" id="rbgd-settings-btn">SETTINGS</button></div></footer></div>'+
   '<div class="rbgd-drawer" id="rbgd-drawer" hidden></div><div class="rbgd-toast" id="rbgd-toast" role="status"></div>';
 }
 function buildUI(){
  injectCSS();
  const p=root.document?.getElementById('rbgcd-overlay');if(p)return p;
  const d=root.document,o=d.createElement('dialog');o.id='rbgcd-overlay';o.className='rbgd-root';o.setAttribute('aria-label','College GameDay');o.innerHTML=staticSkeleton();
  d.body.appendChild(o);
  o.addEventListener('cancel',e=>{e.preventDefault();if(playback?.drawer)closeDrawer();else close();});
  o.addEventListener('close',()=>{if(d.getElementById('rbgcd-overlay')===o)close();});
  o.addEventListener('pointerdown',e=>{if(e.target===o)close();});
  for(const ev of ['keyup','keypress','pointerup','mousedown','mouseup','click'])o.addEventListener(ev,e=>e.stopPropagation());
  o.addEventListener('keydown',e=>{
   const t=e.target;if(t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName||''))return;
   if(e.key==='Escape'){e.preventDefault();if(playback?.drawer)closeDrawer();else close();return;}
   if(e.key===' '||e.code==='Space'){if(t&&/^BUTTON$/.test(t.tagName||''))return;e.preventDefault();togglePause();return;}
   if(e.key==='ArrowRight'){e.preventDefault();skipSegment(1);return;}
   if(e.key==='ArrowLeft'){e.preventDefault();skipSegment(-1);return;}
  });
  const byId=id=>o.querySelector('#'+id);
  ui={dialog:o,canvas:byId('rbgd-canvas'),ctx:null,side:byId('rbgd-side'),lower:byId('rbgd-lower'),lowerName:byId('rbgd-lower-name'),lowerRole:byId('rbgd-lower-role'),lowerLine:byId('rbgd-lower-line'),pickcard:byId('rbgd-pickcard'),hostbadge:byId('rbgd-hostbadge'),segchip:byId('rbgd-segchip'),loc:byId('rbgd-loc'),network:byId('rbgd-network'),wordmark:byId('rbgd-wordmark'),mark:byId('rbgd-mark'),ticker:byId('rbgd-ticker'),progress:byId('rbgd-progress-fill'),segcount:byId('rbgd-segcount'),pause:byId('rbgd-pause'),drawer:byId('rbgd-drawer'),toast:byId('rbgd-toast'),wipe:byId('rbgd-wipe'),wipeText:byId('rbgd-wipe-text')};
  try{ui.ctx=ui.canvas.getContext('2d');}catch(_){ui.ctx=null;}
  byId('rbgd-close').addEventListener('click',close);
  byId('rbgd-prev').addEventListener('click',()=>skipSegment(-1));
  byId('rbgd-next').addEventListener('click',()=>skipSegment(1));
  byId('rbgd-pause').addEventListener('click',togglePause);
  byId('rbgd-segments-btn').addEventListener('click',()=>toggleDrawer('segments'));
  byId('rbgd-games-btn').addEventListener('click',()=>toggleDrawer('games'));
  byId('rbgd-notes-btn').addEventListener('click',()=>toggleDrawer('notes'));
  byId('rbgd-settings-btn').addEventListener('click',()=>toggleDrawer('settings'));
  ui.drawer.addEventListener('click',e=>{if(e.target===ui.drawer)closeDrawer();});
  return o;
 }

function currentSeg(){return SHOW_SEGMENTS[playback?.segmentIndex||0]||SHOW_SEGMENTS[0];}
 function currentPlanSeg(){const m=playback?.model;const seg=currentSeg();return m?.plan?.segments?.[seg.id]||{id:seg.id,title:seg.title,steps:[],duration:4000};}
 function segIndexById(id){return SHOW_SEGMENTS.findIndex(s=>s.id===id);}
 function predictionFor(step){if(!step||!playback?.model)return null;const m=playback.model;return m.predictionById?.get(step.gameId)||(m.predictionsAll||[]).find(p=>p.gameId===step.gameId)||null;}
 function analystName(id){return ANALYST_MAP[id]?.name||(id==='guest'?'GUEST':id==='narrator'?'SHOW':'ANALYST');}
 function shortRec(team){return team?.record?.text||'—';}
 function rankName(team){return team?(team.rank?'#'+team.rank+' ':'')+team.name:'';}
 function appendNodes(parent,arr){for(const n of arr){if(n==null||n===false)continue;parent.append(typeof n==='string'?root.document.createTextNode(n):n);}return parent;}
 function textNode(t){return root.document.createTextNode(String(t==null?'':t));}
 function setVars(node,obj){for(const [k,v] of Object.entries(obj||{}))if(v!=null)node.style.setProperty(k,String(v));}
 function hostCityLine(host){if(!host)return 'Campus';const city=host.city||'';if(!city)return 'Campus';if(host.university&&normName(city)===normName(host.university))return host.state?city+', '+host.state:city;return city;}
 function renderTopbar(){
  if(!ui||!playback?.model)return;const m=playback.model,host=m.host;
  if(ui.network)ui.network.textContent=networkLabel();
  if(ui.wordmark)ui.wordmark.textContent='COLLEGE GAMEDAY';
  if(ui.mark){ui.mark.textContent=(host.team?.abbr||'CG').slice(0,3);ui.mark.style.background=host.colors?.primary||'#ba0c2f';ui.mark.style.color=host.colors?.onPrimary||'#fff';}
  if(ui.loc){
   const d=root.document;ui.loc.replaceChildren();
   appendNodes(ui.loc,['LIVE FROM ',el('b',null,host.university),' • '+hostCityLine(host),(host.venueKnown&&host.stadium?' • '+host.stadium:''),' • WEEK '+m.week+' • '+m.year+' • '+(m.era?.label||'')]);
  }
  renderTicker();
 }
 function applyTheme(){
  if(!ui||!playback?.model)return;const m=playback.model,d=ui.dialog,host=m.host,g=m.featuredGame||m.gameOfWeek;
  const hc=host.colors||fallbackColors(host.university);const ac=(g?.away?.colors)||fallbackColors(g?.away?.name||'away');
  setVars(d,{'--host':hc.primary,'--host2':hc.secondary,'--host-ink':hc.onPrimary||textColorFor(hc.primary),'--away':ac.primary,'--away2':ac.secondary,'--accent':'#ffd35c'});
  d.classList.remove('era-1990s','era-2000s','era-2010s','era-modern');d.classList.add('era-'+(m.era?.style||'modern'));
  d.classList.toggle('rbgd-lite',settings.animations==='lite');d.classList.toggle('rbgd-noanim',settings.animations==='off');
  d.setAttribute('aria-label','College GameDay live from '+host.university);
  if(ui.canvas)ui.canvas.setAttribute('aria-label','Animated College GameDay studio live from '+host.university+', '+host.city);
  renderTopbar();
 }
 function renderStageChrome(){
  if(!ui||!playback?.model)return;const m=playback.model,host=m.host,seg=currentSeg(),plan=currentPlanSeg();
  if(ui.hostbadge){
   ui.hostbadge.replaceChildren(imgLogo(host.team,26));
   const box=el('div','rbgd-host-text');box.append(el('b',null,host.university),el('small',null,hostCityLine(host)+(host.venueKnown&&host.stadium?' • '+host.stadium:'')+' • WEEK '+m.week+' • '+m.year));
   ui.hostbadge.append(box);
  }
  if(ui.segchip){
   const idx=playback.segmentIndex+1;ui.segchip.replaceChildren();
   ui.segchip.append(el('span',null,'SEGMENT '+idx+' / '+SHOW_SEGMENTS.length+' • '+(m.era?.label||'')),el('b',null,plan.title||seg.title));
  }
  renderTicker();
 }
 function renderLower(step){
  if(!ui)return;const info=speakerInfo(step?.speaker||'cole',playback.model);
  ui.lowerName.textContent=info.full||info.name||'COLLEGE GAMEDAY';
  ui.lowerRole.textContent=[info.role,info.tag].filter(Boolean).join(' • ');
  ui.lowerLine.textContent=step?.text||'';
  ui.lowerName.style.background=info.suit||'var(--host)';ui.lowerName.style.color='#fff';
  ui.lower.classList.add('show');
 }
 function pcTop(title,right){const top=el('div','pc-top');appendNodes(top,[el('span',null,title),right?el('span',null,right):null]);return top;}
 function clearPickCard(){if(!ui)return;ui.pickcard.hidden=true;ui.pickcard.replaceChildren();}
 function showPickCard(nodes){if(!ui)return;ui.pickcard.replaceChildren();for(const n of nodes)if(n)ui.pickcard.append(n);ui.pickcard.hidden=false;}
 function renderPickCard(){
  if(!ui||!playback)return;
  const step=playback.currentStep,segId=playback.currentSegId;
  if(!step||(segId!=='predictions'&&segId!=='headgear')){clearPickCard();return;}
  if(step.kind==='prediction-pick'){
   const pred=predictionFor(step);const pick=pred&&pred.picks.find(p=>p.analystId===step.analystId);if(!pred||!pick){clearPickCard();return;}
   const g=pred.game,team=pick.pickTeam,opp=pick.opponent;const home=pick.pickTeam.uid===g.home.uid;
   const winnerScore=home?pick.projHome:pick.projAway,loserScore=home?pick.projAway:pick.projHome;
   const nodes=[pcTop((ANALYST_MAP[step.analystId]?.name||'DESK')+' • ANALYST PICK','PROJECTED SCORE')];
   nodes.push(el('div','pc-meta',rankName(g.away)+' ('+shortRec(g.away)+') at '+rankName(g.home)+' ('+shortRec(g.home)+')'));
   const main=el('div','pc-main');main.append(imgLogo(team,40,'',{eager:true}));
   const box=el('div','pc-team');box.append(el('div','pc-name',rankName(team)),el('div','pc-meta',shortRec(team)+(team.conferenceShort?' • '+team.conferenceShort:'')+(pick.favorite?'':' • UPSET PICK')));
   main.append(box,imgLogo(opp,26));nodes.push(main);
   const score=el('div','pc-score');appendNodes(score,[el('span',null,g.away.abbr+' '+pick.projAway+' — '+pick.projHome+' '+g.home.abbr),el('small',null,(ANALYST_MAP[step.analystId]?.name||'Pick')+': '+team.name+' '+winnerScore+'-'+loserScore)]);nodes.push(score);
   showPickCard(nodes);return;
  }
  if(step.kind==='prediction-rapid'){
   const pred=predictionFor(step);if(!pred){clearPickCard();return;}
   const g=pred.game;
   const nodes=[pcTop('RAPID FIRE • DESK PICKS','AVERAGE SCORE')];
   const main=el('div','pc-main');
   const awayBox=el('div','pc-team');awayBox.append(el('div','pc-name',rankName(g.away)),el('div','pc-meta',shortRec(g.away)));
   const homeBox=el('div','pc-team');homeBox.style.textAlign='right';homeBox.append(el('div','pc-name',rankName(g.home)),el('div','pc-meta',shortRec(g.home)));
   main.append(imgLogo(g.away,28),awayBox,el('span','at','AT'),homeBox,imgLogo(g.home,28));nodes.push(main);
   const score=el('div','pc-score');appendNodes(score,[el('span',null,g.away.abbr+' '+pred.avgAway+' — '+pred.avgHome+' '+g.home.abbr),el('small',null,pred.split?'DESK SPLIT':'UNANIMOUS '+pred.consensusTeam.name)]);nodes.push(score);
   const picks=el('div','pc-picks');for(const p of pred.picks){const chip=el('div','pc-pickbtn');appendNodes(chip,[el('b',null,ANALYST_MAP[p.analystId]?.name||p.analyst),' '+p.pickTeam.name]);picks.append(chip);}nodes.push(picks);
   showPickCard(nodes);return;
  }
  if(step.kind==='headgear-reveal'||step.kind==='headgear-celebrate'){
   const hg=playback.model.headgear;if(!hg){clearPickCard();return;}const team=hg.team;const rexPick=hg.pick;
   const nodes=[pcTop('MASCOT HEADGEAR PICK','REX’S FINAL CALL')];
   const main=el('div','pc-main pc-headgear');main.append(headgearEl(team,58));
   const box=el('div','pc-team');box.append(el('div','pc-name',rankName(team)),el('div','pc-meta','REX WEARS THE '+team.mascot.label+' HEADGEAR • '+shortRec(team)+(team.conferenceShort?' • '+team.conferenceShort:'')));
   main.append(box);nodes.push(main);
   const score=el('div','pc-score');appendNodes(score,[el('span',null,hg.game.away.abbr+' '+rexPick.projAway+' — '+rexPick.projHome+' '+hg.game.home.abbr),el('small',null,'PROJECTED: '+team.name+' BY '+rexPick.margin)]);nodes.push(score);
   showPickCard(nodes);return;
  }
  clearPickCard();
 }
 function sideHeader(){
  const m=playback.model,seg=currentSeg(),plan=currentPlanSeg(),host=m.host;
  const head=el('div','rbgd-side-head');
  head.append(el('div','rbgd-side-kicker','SEGMENT '+(playback.segmentIndex+1)+' OF '+SHOW_SEGMENTS.length+' • '+m.year+' • '+(m.era?.label||'')+' • '+networkLabel()),el('h2',null,plan.title||seg.title));
  const line=el('div','rbgd-hostline');appendNodes(line,[imgLogo(host.team,20),el('b',null,host.university),el('span','dot',null,'•'),'WEEK '+m.week,el('span','dot',null,'•'),hostCityLine(host),host.venueKnown&&host.stadium?el('span','dot',null,'•'):null,host.venueKnown&&host.stadium?host.stadium:null]);
  if(m.weather||host.weather){const w=m.host.weather;line.append(el('span','dot',null,'•'),w?w.label+(w.tempF!=null?' '+Math.round(w.tempF)+'°':''):'');}
  head.append(line);return head;
 }
 function factsGrid(rows){const wrap=el('div','rbgd-facts');for(const [label,value] of rows){if(value==null||value==='')continue;const f=el('div','rbgd-fact');f.append(el('small',null,label),el('b',null,String(value)));wrap.append(f);}return wrap;}
 function saidList(steps,opts){
  const wrap=el('div','rbgd-transcript');if(!steps||!steps.length)return wrap;
  const lim=opts&&opts.limit?opts.limit:4;const shown=steps.slice(Math.max(0,steps.length-lim));
  for(const step of shown){const info=speakerInfo(step.speaker,playback.model);const row=el('div','rbgd-said'+(step===steps[steps.length-1]&&playback.currentStep===step?' now':''));row.append(el('b',null,info.name.split(' ')[0]+':'));row.append(el('span',null,step.text));wrap.append(row);}
  return wrap;
 }
 function stepHistory(upToIndex){
  const seg=currentPlanSeg();const end=upToIndex==null?playback.stepIndex:upToIndex;const out=[];for(let i=0;i<seg.steps.length&&i<=end;i++){const s=seg.steps[i];if(s&&s.kind==='talk')out.push(s);}
  return out;
 }
 function sideTalkBlock(){const wrap=el('div');wrap.append(el('h3',null,'AT THE DESK'),saidList(stepHistory(),{limit:5}));return wrap;}
 function gameRow(g,opts){
  opts=opts||{};const tag=opts.selectable?'button':'div';const row=el(tag,'rbgd-row'+(opts.selectable?' selectable':'')+(opts.selected?' selected':''));if(opts.selectable){row.type='button';if(opts.onClick)row.addEventListener('click',opts.onClick);row.setAttribute('aria-label',(g.away.name+' at '+g.home.name)+', week '+g.week+(opts.selected?', selected':''));}
  const awayMid=el('div','mid');
  const line1=el('div','mline');appendNodes(line1,[el('span','rbgd-rank',null,g.away.rank?'#'+g.away.rank:''),imgLogo(g.away,24),el('b',null,g.away.name),el('small',null,shortRec(g.away)),el('span','at',null,'AT'),el('span','rbgd-rank',null,g.home.rank?'#'+g.home.rank:''),imgLogo(g.home,24),el('b',null,g.home.name),el('small',null,shortRec(g.home))]);
  awayMid.append(line1);
  const subBits=['WEEK '+g.week];if(g.conferenceShort)subBits.push(g.conferenceShort);if(g.played)subBits.push('FINAL '+g.away.abbr+' '+g.a+' — '+g.h+' '+g.home.abbr);else if(g.rivalry)subBits.push('RIVALRY');if(opts.extra)subBits.push(opts.extra);
  awayMid.append(el('div','sub',subBits.join(' • ')));
  const tags=el('div','rbgd-tags');
  if(g.tags?.featured)tags.append(tagEl('FEATURED','gold'));if(g.away.rank||g.home.rank)tags.append(tagEl('TOP 25','gold'));if(g.rivalry)tags.append(tagEl('RIVALRY','red'));if(g.conferenceGame)tags.append(tagEl('CONFERENCE',''));if(g.user)tags.append(tagEl('YOUR TEAM','green'));if(g.played)tags.append(tagEl('FINAL',''));
  if(tags.children.length)awayMid.append(tags);
  if(opts.right)row.append(el('div','stat',opts.right));
  row.append(awayMid);
  if(!opts.selectable&&g.played){const stat=el('div','stat',g.away.abbr+' '+g.a+' — '+g.h+' '+g.home.abbr);row.appendChild(stat);}
  return row;
 }
 function renderSide(){
  if(!ui||!playback?.model)return;const side=ui.side;if(!side)return;const scroll=side.scrollTop||0;
  const m=playback.model,seg=currentSeg(),plan=currentPlanSeg(),step=playback.currentStep,host=m.host;
  side.replaceChildren();side.append(sideHeader());
  const add=(tag,cls,text)=>{const e=el(tag,cls,text);side.appendChild(e);return e;};
  const addTalk=()=>{if(seg.id!=='predictions'&&seg.id!=='headgear')side.append(sideTalkBlock());};
  if(seg.id==='opening'){
   const card=el('div','rbgd-card hot');card.append(imgLogo(host.team,52));const box=el('div','grow');box.append(el('b',null,host.university),el('small',null,hostCityLine(host)),el('small',null,host.venueKnown&&host.stadium?host.stadium:'On-campus stadium'));card.append(box);side.append(card);
   side.append(factsGrid([['HOST CAMPUS',host.university],['CITY',hostCityLine(host)],['STADIUM',host.stadium||'On-campus stadium'],['WEEK',m.week+' of '+m.totalWeeks],['SEASON',m.year+' • '+(m.era?.label||'')],['DIVISION',m.divisionLabel||divisionName(m.division)],['CONFERENCE',host.conferenceShort||host.conference||'Independent'],['WEATHER',host.weather?(host.weather.label+(host.weather.tempF!=null?' • '+Math.round(host.weather.tempF)+'°F':'')+(host.weather.windMph>=10?' • WIND '+Math.round(host.weather.windMph):'')):'Not available'],['BROADCAST',networkLabel()],['HOST REASON',host.reason]]));
   const why=el('p',null,'WHY THIS CAMPUS: '+(host.reason||'Host campus for this week.'));side.append(why);
   if(host.weather&&host.weather.tempF!=null)side.append(el('p',null,'Forecast: '+weatherSentence(host.weather)+' Animated weather and lighting follow this campus.'));
   addTalk();
  }else if(seg.id==='welcome'){
   const list=el('div','rbgd-cards');
   for(const a of ANALYSTS){const c=el('div','rbgd-card'+(playback.activeAnalyst===a.id?' hot':''));const crest=el('div','rbgd_avatar');crest.style.width='26px';crest.style.height='26px';crest.style.flex='none';crest.style.background='linear-gradient(135deg,'+a.suit+' 0 55%,'+a.accent+' 55%)';crest.style.border='2px solid #fff';crest.style.boxShadow='1px 1px 0 #000';const box=el('div','grow');box.append(el('b',null,a.full+' • '+a.role),el('small',null,a.tag+' — '+a.bio));c.append(crest,box);list.append(c);}
   side.append(el('h3',null,'THE DESK'),list);
   side.append(el('h3',null,'HOST CAMPUS'),factsGrid([['WHERE',host.university],['CITY',hostCityLine(host)],['STADIUM',host.stadium||'On-campus stadium'],['WEEK',m.week+' • '+m.year],['WEATHER',host.weather?host.weather.label:'Not available']]));
   addTalk();
  }else if(seg.id==='last-week'){
   const lw=m.lastWeek||{};
   if(lw.hasResults){
    const cards=el('div','rbgd-cards');
    for(const h of (lw.highlights||[])){const c=el('div','rbgd-card'+(h.kind==='upset'?' hot':''));c.append(imgLogo(h.winner,36));const box=el('div','grow');box.append(el('b',null,h.title+' • '+h.score),el('small',null,h.kind==='upset'?'Upset result':h.kind==='closest'?'Decided by '+h.margin+' point'+(h.margin===1?'':'s'):h.kind==='blowout'?'Won by '+h.margin:'Significant result'));c.append(box);cards.append(c);}
    side.append(el('h3',null,'WEEK '+(lw.week||'')+' RESULTS'),cards);
    const rec=lw.records;
    if(rec&&rec.available){
     side.append(el('h3',null,'PREDICTION MEMORY'));
     const meters=el('div','rbgd-meters');
     for(const a of ANALYSTS){const s=rec.analystStats?.[a.id];if(!s||!s.total)continue;const row=el('div','rbgd-meter');const bar=el('span','bar');const fill=el('i');fill.style.width=Math.round(s.correct/s.total*100)+'%';bar.append(fill);row.append(el('b',null,a.name),bar,el('span',null,s.correct+'-'+(s.total-s.correct)));meters.append(row);}
     side.append(meters);
     if(rec.user&&rec.user.total)side.append(el('p',null,'Your pick record last week: '+rec.user.correct+'-'+(rec.user.total-rec.user.correct)+'.'));
     if(rec.wrong&&rec.wrong.length){const w=rec.wrong[0];side.append(el('p',null,'Wrong call remembered: '+w.analyst+' took '+w.pickName+'; '+w.winner.name+' beat '+w.loser.name+'.'));}
    }else side.append(el('p',null,'No saved picks exist for Week '+(lw.week||'')+'. The desk starts fresh this week.'));
   }else if(lw.missing)side.append(el('div','rbgd-empty','This save has no final scores from Week '+(lw.week||'')+'. The show moves ahead to the Week '+m.week+' slate.'));
   else side.append(el('div','rbgd-empty','No games are in the books yet. Week '+m.week+' is the opening slate.'));
   addTalk();
  }else if(seg.id==='top25'){
   const rank=m.rankings||[];
   if(rank.length){
    const list=el('div','rbgd-ranklist');
    for(const r of rank){const row=el('div','rbgd-row'+(m.userTeam&&r.team.uid===m.userTeam.uid?' selected':''));row.append(el('span','rbgd-rank',null,'#'+r.rank),imgLogo(r.team,24));const mid=el('div','mid');const ml=el('div','mline');appendNodes(ml,[el('b',null,r.team.name),el('small',null,r.record||'—'),el('small',null,r.conferenceShort||'')]);mid.append(ml);const move=typeof r.movement==='number'&&r.movement!==0?(r.movement>0?'▲'+r.movement:'▼'+Math.abs(r.movement)):(r.movement==='NEW'?'NEW':'');mid.append(el('div','sub',move));row.append(mid);list.append(row);}
    side.append(el('h3',null,'OUR TOP 25 • '+(m.divisionLabel||divisionName(m.division))),list);
   }else side.append(el('div','rbgd-empty','No Top 25 poll is available for this view.'));
   addTalk();
  }else if(seg.id==='feature-player'){
   const fp=m.players?.featured;
   if(fp){
    const c=el('div','rbgd-card hot');c.append(imgLogo(fp.team||m.players.rosterTeam,44));const box=el('div','grow');box.append(el('b',null,fp.n+(fp.number!=null?' • #'+fp.number:'')),el('small',null,fp.posLabel+(fp.teamName?' • '+fp.teamName:'')+(fp.yearLabel?' • '+fp.yearLabel:'')));c.append(box);side.append(c);
    if(fp.fields&&fp.fields.length){const f=el('div','rbgd-facts');for(const [k,v] of fp.fields.slice(0,6)){const x=el('div','rbgd-fact');x.append(el('small',null,k.replace(/_/g,' ')),el('b',null,String(v)));f.append(x);}side.append(f);}
    else side.append(el('p',null,'No season statistics are recorded for this player yet.'+(fp.rating?' Roster rating: '+Math.round(fp.rating)+'.':'')));
    if(fp.fields.length)side.append(el('p',null,speechForPlayer(fp)));
    const inj=m.players.injured||[];
    if(m.players.rosterTeam&&inj.length)side.append(el('div','rbgd-note','INJURY REPORT • '+m.players.rosterTeam.name+': '+inj.slice(0,4).map(p=>p.n+' ('+p.posLabel+')').join(', ')));
    else if(m.players.hasRoster)side.append(el('p',null,'No injuries are listed on the native roster.'));
   }else side.append(el('div','rbgd-empty','Roster data is not available for this matchup.'));
   addTalk();
  }else if(seg.id==='heisman'){
   const list=m.players?.heisman||[];
   if(list.length){
    if(m.players.heismanWatchlist)side.append(el('div','rbgd-note','No season statistics are recorded yet. This is a watch list based on the native roster.'));
    const wrap=el('div','rbgd-cards');
    for(const p of list){const c=el('div','rbgd-card'+(p.heismanRank===1?' hot':''));c.append(imgLogo(p.team||m.players.rosterTeam,34));const box=el('div','grow');box.append(el('b',null,'#'+p.heismanRank+' '+p.n+' • '+p.posLabel),el('small',null,(p.teamName||'')+(p.statLine?' • '+p.statLine:'')+(p.fields.length?'':' • roster rating '+Math.round(p.rating||0))));c.append(box);wrap.append(c);}
    side.append(el('h3',null,'HEISMAN WATCH'),wrap);
   }else side.append(el('div','rbgd-empty','No roster statistics are available for the Heisman race yet.'));
   addTalk();
  }else if(seg.id==='playoffs'){
   const pl=m.playoff;
   if(pl){
    side.append(el('div','rbgd-note',pl.title+' • '+pl.formatLabel));side.append(el('p',null,pl.summary));
    if(pl.seeds&&pl.seeds.length){const list=el('div','rbgd-ranklist');for(const s of pl.seeds){const row=el('div','rbgd-row'+(m.userTeam&&s.team.uid===m.userTeam.uid?' selected':''));row.append(el('span','rbgd-rank',null,'#'+s.seed),imgLogo(s.team,24));const mid=el('div','mid');const ml=el('div','mline');appendNodes(ml,[el('b',null,s.team.name),el('small',null,s.record||'—'),s.autoBid?tagEl('AUTO BID','gold'):null,s.bye?tagEl('BYE','green'):null]);mid.append(ml);mid.append(el('div','sub',(s.conference||'')+(s.rank?' • Poll No. '+s.rank:'')));row.append(mid);list.append(row);}side.append(el('h3',null,'PROJECTED SEEDS'),list);}
    if(pl.matchups&&pl.matchups.length){side.append(el('h3',null,'PROJECTED MATCHUPS'));const cards=el('div','rbgd-cards');for(const mu of pl.matchups.slice(0,4)){const c=el('div','rbgd-card');const box=el('div','grow');box.append(el('b',null,mu.away.name+' at '+mu.home.name),el('small',null,mu.label+(mu.awaySeed?' • No. '+mu.awaySeed+' at No. '+mu.homeSeed:'')));c.append(imgLogo(mu.away,26),box,imgLogo(mu.home,26));cards.append(c);}side.append(cards);}
    if(pl.bowls&&pl.bowls.length)side.append(el('p',null,'Bowls in play: '+pl.bowls.slice(0,6).join(', ')+'.'));
    side.append(el('p',null,pl.note||'Projection only.'));
   }else side.append(el('div','rbgd-empty','The playoff projection is not available.'));
   addTalk();
  }else if(seg.id==='upset-alerts'){
   const alerts=m.upsets||[];
   if(alerts.length){const cards=el('div','rbgd-cards');for(const al of alerts){const c=el('div','rbgd-card hot');c.append(imgLogo(al.underdog,36));const box=el('div','grow');box.append(el('b',null,rankName(al.underdog)+' over '+rankName(al.favorite)),el('small',null,shortRec(al.underdog)+' vs '+shortRec(al.favorite)+' • '+al.game.away.name+' at '+al.game.home.name+' • Week '+al.game.week));const meter=el('div','rbgd-meter');const bar=el('span','bar');const fill=el('i');fill.style.width=Math.round(al.danger*10)+'%';bar.append(fill);meter.append(el('span',null,'UPSET METER'),bar,el('b',null,al.danger+'/10'));box.append(meter);c.append(box);cards.append(c);}side.append(el('h3',null,'UPSET WATCH'),cards);}
   else side.append(el('div','rbgd-empty','No unplayed games are available for upset alerts.'));
   addTalk();
  }else if(seg.id==='rivalries'){
   const rivals=m.rivalryPreview||[];
   if(rivals.length){const cards=el('div','rbgd-cards');for(const g of rivals){const c=el('div','rbgd-card hot');const box=el('div','grow');box.append(el('b',null,g.away.name+' at '+g.home.name),el('small',null,'WEEK '+g.week+' • '+shortRec(g.away)+' vs '+shortRec(g.home)+(g.away.rank||g.home.rank?' • '+rankName(g.away)+' vs '+rankName(g.home):'')));c.append(imgLogo(g.away,30),box,imgLogo(g.home,30));cards.append(c);}side.append(el('h3',null,'RIVALRY PREVIEWS'),cards);side.append(el('p',null,'Rivalry games count for bragging rights and conference standings.'));}
   else side.append(el('div','rbgd-empty','No rivalry games appear in this save’s schedule data.'));
   addTalk();
  }else if(seg.id==='game-of-week'){
   const g=m.featuredGame||m.gameOfWeek;
   if(g){
    const match=el('div','rbgd-card hot');match.style.flexDirection='column';match.style.alignItems='stretch';
    const top=el('div');top.style.display='flex';top.style.alignItems='center';top.style.gap='6px';top.append(imgLogo(g.away,40));const ta=el('div','grow');ta.append(el('b',null,rankName(g.away)),el('small',null,shortRec(g.away)+(g.away.conferenceShort?' • '+g.away.conferenceShort:'')));top.append(ta,el('span','at',null,'AT'));const th=el('div','grow');th.style.textAlign='right';th.append(el('b',null,rankName(g.home)),el('small',null,shortRec(g.home)+(g.home.conferenceShort?' • '+g.home.conferenceShort:'')));top.append(th,imgLogo(g.home,40));match.append(top);
    if(g.played)match.append(el('div','pc-score','FINAL: '+g.away.name+' '+g.a+' — '+g.h+' '+g.home.name));
    else if(m.fullPrediction&&m.fullPrediction.gameId===g.id){const pred=m.fullPrediction;match.append(el('div','pc-score','PROJECTION: '+g.away.abbr+' '+pred.avgAway+' — '+pred.avgHome+' '+g.home.abbr+' • '+(pred.split?'DESK SPLIT':pred.consensusTeam.name+' UNANIMOUS')));}
    side.append(g.played?'':(m.featuredOverride?el('div','rbgd-note','YOU FEATURED THIS GAME ON THE SHOW'):''),match);
    side.append(factsGrid([['HOST CAMPUS',host.university],['STADIUM',host.stadium||'On-campus stadium'],['CITY',hostCityLine(host)],['WEATHER',host.weather?host.weather.label+(host.weather.tempF!=null?' • '+Math.round(host.weather.tempF)+'°F':''):'Not available'],['WEEK',m.week+' • '+m.year],['SEASON',(m.era?.postseasonLabel||'')+' era'],['STAKES',g.rivalry?'RIVALRY GAME':g.conferenceGame?'CONFERENCE GAME':'NON-CONFERENCE']]));
    if(m.players?.featured&&m.players.rosterTeam&&(m.players.rosterTeam.uid===g.home.uid||m.players.rosterTeam.uid===g.away.uid)){const fp=m.players.featured;side.append(el('h3',null,'KEY PLAYER'));side.append(el('p',null,fp.n+' ('+fp.posLabel+'): '+(speechForPlayer(fp)||'a player to watch.')));}
    const btns=el('div','rbgd-btnrow');const b1=el('button','rbgd-btn primary','CHANGE GAME');b1.type='button';b1.addEventListener('click',()=>openDrawer('games'));const b2=el('button','rbgd-btn','WATCH PREDICTIONS');b2.type='button';b2.addEventListener('click',()=>jumpToSegment(segIndexById('predictions'),true));btns.append(b1,b2);side.append(btns);
   }else side.append(el('div','rbgd-empty','No games are scheduled for this week in this save.'));
   addTalk();
  }else if(seg.id==='guest-picker'){
   const gu=m.guest;
   if(gu&&gu.name){
    const dog=el('div','rbgd-pickerdog');const box=el('div','grow');box.append(el('b',null,gu.name+' • '+gu.title),el('small',null,gu.bio));dog.append(box);side.append(dog);
    if(gu.pickTeam){const c=el('div','rbgd-card hot');c.append(imgLogo(gu.pickTeam,42));const tb=el('div','grow');tb.append(el('b',null,'GUEST PICK: '+gu.pickTeam.name),el('small',null,shortRec(gu.pickTeam)+(gu.opponent?' over '+gu.opponent.name+' ('+shortRec(gu.opponent)+')':'')+(gu.score?' • '+gu.score.away+'—'+gu.score.home:'')));c.append(tb);side.append(c);side.append(el('p',null,gu.baseLine||''));}
   }else side.append(el('div','rbgd-empty','No guest picker matchup is available this week.'));
   addTalk();
  }else if(seg.id==='predictions'){
   renderPredictionSide(side);
  }else if(seg.id==='headgear'){
   renderHeadgearSide(side);
  }else if(seg.id==='closing'){
   const nh=m.nextHost;
   side.append(factsGrid([['THIS WEEK',host.university+' • '+host.city],['HOST REASON',host.reason],['FINAL HEADGEAR PICK',m.headgear?m.headgear.team.name:'Not available'],['GUEST PICKER',m.guest&&m.guest.pickTeam?m.guest.name+' → '+m.guest.pickTeam.name:'Not available']]));
   if(nh){const c=el('div','rbgd-card hot');c.append(imgLogo(nh.team,42));const box=el('div','grow');box.append(el('b',null,'NEXT WEEK: LIVE FROM '+nh.university),el('small',null,'Week '+nh.week+' • '+(nh.city||'Campus')+' • '+(nh.stadium||'On-campus stadium')+(nh.game?' • '+nh.game.away.name+' at '+nh.game.home.name:'')));c.append(box);side.append(el('h3',null,'NEXT STOP'),c);}
   else side.append(el('p',null,'No later scheduled week is available for a next-campus preview.'));
   side.append(el('p',null,'College GameDay is a presentation layer. Predictions, polls and headgear picks are stored on this device and never change game results.'));
   side.append(el('div','rbgd-credit','Original pixel broadcast graphics and synthesized audio. School marks load from the ESPN CDN when available; original pixel crests are used as a fallback. No licensed ESPN or College GameDay artwork is bundled.'));
   const btns=el('div','rbgd-btnrow');const rp=el('button','rbgd-btn primary','REPLAY SHOW');rp.type='button';rp.addEventListener('click',()=>startShow(0,true));const sg=el('button','rbgd-btn','SEGMENTS');sg.type='button';sg.addEventListener('click',()=>openDrawer('segments'));const gm=el('button','rbgd-btn','ALL GAMES');gm.type='button';gm.addEventListener('click',()=>openDrawer('games'));btns.append(rp,sg,gm);side.append(btns);
   addTalk();
  }
  side.scrollTop=scroll;
 }
 function predRevealed(pred,analystId){
  const seg=currentPlanSeg();const steps=seg.steps||[];const end=playback.stepIndex;
  for(let i=0;i<=end&&i<steps.length;i++){const s=steps[i];if(!s||s.gameId!==pred.gameId)continue;if((s.kind==='prediction-pick'&&s.analystId===analystId)||s.kind==='prediction-rapid')return true;}
  return false;
 }
 function renderPredictionSide(side){
  const m=playback.model;const preds=m.predictions||[];
  if(!preds.length){side.append(el('div','rbgd-empty','No unplayed games are available for predictions.'));return;}
  const step=playback.currentStep;
  side.append(el('p',null,'Revealed picks appear as each analyst speaks. Select a game below to set your own pick and see every analyst.'));
  for(const pred of preds){
   const g=pred.game;const active=step&&step.gameId===pred.gameId;
   const card=el('div','rbgd-pred'+(active?' now':''));
   const top=el('div','ptop');appendNodes(top,[imgLogo(g.away,22),el('b',null,rankName(g.away)),el('span','at',null,'AT'),imgLogo(g.home,22),el('b',null,rankName(g.home)),el('small',null,'WEEK '+g.week+' • '+shortRec(g.away)+' / '+shortRec(g.home))]);card.append(top);
   const picks=el('div','rbgd-picks-mini');
   for(const p of pred.picks){
    const shown=predRevealed(pred,p.analystId)||playback.predictionComplete;
    const chip=el('span','rbgd-pick-chip'+(shown?'':' hidden'));appendNodes(chip,[el('b',null,ANALYST_MAP[p.analystId]?.name||p.analyst),' '+(shown?(p.analystId===step?.analystId&&active?'✓ '+p.pickName:p.pickName):'—')]);picks.append(chip);
   }
   card.append(picks);
   const allShown=pred.picks.every(p=>predRevealed(pred,p.analystId)||playback.predictionComplete);
   const meta=el('div','ptop');appendNodes(meta,[el('small',null,(allShown?'AVERAGE SCORE ':'PROJECTED SCORE ')+g.away.abbr+' '+pred.avgAway+' — '+pred.avgHome+' '+g.home.abbr+' • '+(pred.split?'DESK SPLIT':'UNANIMOUS'))]);card.append(meta);
   // User pick buttons on all predicted games. The full GOTW also has a quick reveal control below.
   const urow=el('div','rbgd-btnrow');
   for(const team of [g.away,g.home]){const b=el('button','rbgd-btn sm'+(pred.userPickUid===team.uid?' primary':''),'YOUR PICK: '+team.abbr);b.type='button';b.setAttribute('aria-pressed',String(pred.userPickUid===team.uid));b.addEventListener('click',()=>{pred.userPickUid=team.uid;pred.userPickTeam=team;rememberUserPick(m,g.id,team.uid);toast('Your pick: '+team.name);renderSide();renderPickCard();});urow.append(b);}
   card.append(urow);
   if(pred.userPickTeam)card.append(el('small',null,'Your pick: '+pred.userPickTeam.name));
   side.append(card);
  }
  const nav=el('div','rbgd-btnrow');const next=el('button','rbgd-btn primary','REVEAL NEXT');next.type='button';next.disabled=playback.stepIndex>=currentPlanSeg().steps.length-1;next.addEventListener('click',revealNextStep);const rep=el('button','rbgd-btn','REPLAY SEGMENT');rep.type='button';rep.addEventListener('click',()=>jumpToSegment(segIndexById('predictions'),true));nav.append(next,rep);side.append(nav);
  const hist=stepHistory().slice(-4);if(hist.length)side.append(saidList(hist,{limit:4}));
 }
 function renderHeadgearSide(side){
  const m=playback.model,hg=m.headgear;
  if(!hg){side.append(el('div','rbgd-empty','No unplayed game is available for a headgear pick this week.'));return;}
  const seg=currentPlanSeg();const revealStep=seg.steps.findIndex(s=>s.kind==='headgear-reveal'||s.kind==='headgear-celebrate');const revealed=revealStep>=0&&playback.stepIndex>=revealStep;
  const card=el('div','rbgd-card hot');card.style.flexDirection='column';card.style.alignItems='stretch';
  const top=el('div');top.style.display='flex';top.style.alignItems='center';top.style.gap='8px';
  if(revealed){top.append(headgearEl(hg.team,64));const box=el('div','grow');box.append(el('b',null,'REX’S HEADGEAR PICK: '+rankName(hg.team)),el('small',null,'The '+hg.team.mascot.label+' headgear • '+shortRec(hg.team)+(hg.pick?' • '+hg.game.away.abbr+' '+hg.pick.projAway+' — '+hg.pick.projHome+' '+hg.game.home.abbr:'')));top.append(box);}
  else{const mystery=el('div','rbgd-headgear');mystery.style.width='64px';mystery.style.height='64px';mystery.append(el('span','rbgd-helmet'));const box=el('div','grow');box.append(el('b',null,'MASCOT HEADGEAR PICK: LOCKED'),el('small',null,'Rex reveals the final headgear pick live. The desk is still debating.'));top.append(mystery,box);}
  card.append(top);side.append(card);
  side.append(el('p',null,'REX’S REASONING: '+(revealed&&hg.pick?'“'+hg.line+'"':'Rex has not put the headgear on yet. Watch the studio event or press REVEAL NEXT.')));
  const g=hg.game;side.append(factsGrid([['HEADGEAR GAME',g.away.name+' at '+g.home.name],['WEEK',g.week+' • '+m.year],['REX’S PICK',revealed?hg.team.name:'Locked'],['PROJECTED SCORE',hg.pick?(hg.pick.projAway+' — '+hg.pick.projHome):'Not available']]));
  // The user's own headgear prediction is saved and shown here.
  side.append(el('h3',null,'YOUR HEADGEAR PREDICTION'));
  const urow=el('div','rbgd-btnrow');
  for(const team of [g.away,g.home]){const b=el('button','rbgd-btn'+(playback.headgearUserPick===team.uid?' primary':''),'PICK '+team.name.toUpperCase());b.type='button';b.addEventListener('click',()=>{playback.headgearUserPick=team.uid;rememberHeadgearPick(m,g.id,team.uid,team.name);toast('Your headgear pick: '+team.name);renderSide();renderPickCard();});urow.append(b);}
  side.append(urow);
  const pickName=playback.headgearUserPick!=null?(g.away.uid===playback.headgearUserPick?g.away.name:g.home.uid===playback.headgearUserPick?g.home.name:null):null;
  side.append(el('div','rbgd-pick',pickName?'Your headgear pick: '+pickName:'Choose a team for your headgear prediction.'));
  const nav=el('div','rbgd-btnrow');const next=el('button','rbgd-btn primary','REVEAL NEXT');next.type='button';next.disabled=playback.stepIndex>=seg.steps.length-1;next.addEventListener('click',revealNextStep);const rep=el('button','rbgd-btn','REPLAY EVENT');rep.type='button';rep.addEventListener('click',()=>jumpToSegment(segIndexById('headgear'),true));nav.append(next,rep);side.append(nav);
  const hist=stepHistory().slice(-3);if(hist.length)side.append(saidList(hist,{limit:3}));
 }

const GAME_TABS=[['featured','FEATURED MATCHUPS'],['top25','TOP 25 GAMES'],['rivalries','RIVALRIES'],['conference','CONFERENCE GAMES'],['myTeam','MY TEAM'],['all','ALL GAMES']];
 const GAMES_PAGE=10;
 function watchedFor(model){try{const mem=loadMemory();const s=mem.seasons[model.memKey];const arr=s?.watched?.[model.week]||s?.watched?.[String(model.week)];return Array.isArray(arr)?arr:[];}catch(_){return [];}}
 function closeDrawer(){
  if(!playback)return;playback.drawer=null;if(ui&&ui.drawer){ui.drawer.hidden=true;ui.drawer.replaceChildren();}
  if(playback.frameTime!=null)playback.frameTime=null;
  if(!playback.paused&&!playback.stopped&&playback.currentStep?.text){playback.spokenKey=(playback.currentSegId||'')+'|'+playback.stepIndex;speak(playback.currentStep.speaker,playback.currentStep.text);}
  updateTransport();requestDraw();
 }
 function openDrawer(name){
  if(!playback)return;playback.drawer=name;if(playback.frameTime!=null)playback.frameTime=null;cancelSpeech();
  if(name==='games'){playback.drawerQuery='';playback.drawerPage=0;playback.drawerWeek='';playback.drawerSelectedId=playback.model.featuredGame?.id||null;}
  renderDrawer();updateTransport();
 }
 function toggleDrawer(name){if(!playback)return;if(playback.drawer===name)closeDrawer();else openDrawer(name);}
 function drawerPanel(title,subtitle){
  const panel=el('div','rbgd-panel');const head=el('div','rbgd-panel-head');const left=el('div');left.append(el('h2',null,title));if(subtitle)left.append(el('small',null,subtitle));
  const close=el('button','rbgd-btn','CLOSE');close.type='button';close.addEventListener('click',closeDrawer);head.append(left,close);
  const body=el('div','rbgd-panel-body');panel.append(head,body);ui.drawer.replaceChildren(panel);ui.drawer.hidden=false;return {panel,body};
 }
 function drawerTab(active,label,onClick){const b=el('button','rbgd-tab',label);b.type='button';b.setAttribute('aria-pressed',String(!!active));b.addEventListener('click',onClick);return b;}
 function renderDrawer(){
  if(!ui||!playback?.drawer)return;const kind=playback.drawer;const m=playback.model;
  if(kind==='segments')renderSegmentsDrawer();else if(kind==='games')renderGamesDrawer();else if(kind==='notes')renderNotesDrawer();else if(kind==='settings')renderSettingsDrawer();
 }
 function renderSegmentsDrawer(){
  const m=playback.model;const watched=watchedFor(m);const uiRef=drawerPanel('SEGMENTS','WATCH ANY SEGMENT OR RESTART THE SHOW');
  const note=el('div','rbgd-note','Every segment is optional. Select one to watch it now, or use PREV, PAUSE and SKIP during the show.');uiRef.body.append(note);
  const list=el('div','rbgd-seglist');
  SHOW_SEGMENTS.forEach((seg,i)=>{const p=m.plan?.segments?.[seg.id]||{steps:[],duration:4000};const b=el('button','rbgd-segitem'+(i===playback.segmentIndex?' now':''));b.type='button';b.append(el('span','num',String(i+1).padStart(2,'0')));const grow=el('span','grow');grow.append(el('b',null,seg.title),el('small',null,seg.short+' • '+p.steps.length+' beats • ~'+Math.max(1,Math.round(p.duration/1000))+'s'));b.append(grow);if(watched.includes(seg.id))b.append(el('span','watched',null,'✓ WATCHED'));b.addEventListener('click',()=>{closeDrawer();jumpToSegment(i,true);});list.append(b);});
  uiRef.body.append(list);
  const row=el('div','rbgd-btnrow');const restart=el('button','rbgd-btn primary','RESTART SHOW');restart.type='button';restart.addEventListener('click',()=>{closeDrawer();startShow(0,true);});const rp=el('button','rbgd-btn','REPLAY CURRENT');rp.type='button';rp.addEventListener('click',()=>{closeDrawer();jumpToSegment(playback.segmentIndex,true);});row.append(restart,rp);uiRef.body.append(row);
 }
 function gamesForTab(){
  const m=playback.model,tab=playback.drawerTab;
  let arr=tab==='all'?(m.categories?.all||[]).slice():(m.categories?.[tab]||[]).slice();
  if(tab==='rivalries'){
   const extra=(m.seasonGames||[]).filter(g=>g.rivalry&&!arr.some(x=>x.id===g.id)&&g.week>m.week).sort((a,b)=>a.week-b.week).slice(0,6);arr=arr.concat(extra);
  }
  if(tab==='myTeam'&&!arr.length&&m.userTeam)arr=(m.seasonGames||[]).filter(g=>g.user);
  const q=normKey(playback.drawerQuery||'');
  if(q)arr=arr.filter(g=>normKey([g.away.name,g.home.name,g.away.abbr,g.home.abbr,'week '+g.week,g.conferenceShort||'',g.played?'final':'upcoming'].join(' ')).includes(q));
  if(tab==='all'&&playback.drawerWeek!=='')arr=arr.filter(g=>String(g.week)===String(playback.drawerWeek));
  return arr;
 }
 function renderGameList(){
  if(!ui||!playback||playback.drawer!=='games')return;const host=ui.drawer.querySelector('#rbgd-game-list'),summary=ui.drawer.querySelector('#rbgd-game-summary'),pageEl=ui.drawer.querySelector('#rbgd-game-page'),featureBtn=ui.drawer.querySelector('#rbgd-feature-btn'),selInfo=ui.drawer.querySelector('#rbgd-selected-info');
  if(!host)return;const m=playback.model,tab=playback.drawerTab,arr=gamesForTab();
  const pageCount=Math.max(1,Math.ceil(arr.length/GAMES_PAGE));playback.drawerPage=clamp(playback.drawerPage||0,0,pageCount-1);const start=playback.drawerPage*GAMES_PAGE;const slice=arr.slice(start,start+GAMES_PAGE);
  if(summary)summary.textContent=arr.length?(tab==='all'?'ALL SCHEDULED GAMES':tab==='featured'?'FEATURED MATCHUPS':tab==='top25'?'TOP 25 GAMES':tab==='rivalries'?'RIVALRIES':tab==='conference'?'CONFERENCE GAMES':'MY TEAM')+' • SHOWING '+(start+1)+'–'+Math.min(arr.length,start+GAMES_PAGE)+' OF '+arr.length:'NO MATCHUPS IN THIS FILTER';
  host.replaceChildren();
  if(!slice.length){host.append(el('div','rbgd-empty',tab==='top25'?'No Top 25 games are scheduled for this week.':tab==='myTeam'?'No games are scheduled for your team in this view.':tab==='rivalries'?'No rivalry games match this filter.':'No scheduled games match this filter. Try another category, week or search.'));}
  for(const g of slice){const selected=playback.drawerSelectedId===g.id;host.append(gameRow(g,{selectable:true,selected,onClick:()=>{playback.drawerSelectedId=g.id;renderGameList();}}));}
  if(pageEl){pageEl.replaceChildren();const prev=el('button','rbgd-btn sm','PREV PAGE');prev.type='button';prev.disabled=playback.drawerPage<=0;prev.addEventListener('click',()=>{playback.drawerPage--;renderGameList();});const next=el('button','rbgd-btn sm','NEXT PAGE');next.type='button';next.disabled=playback.drawerPage>=pageCount-1;next.addEventListener('click',()=>{playback.drawerPage++;renderGameList();});pageEl.append(prev,el('span',null,'PAGE '+(playback.drawerPage+1)+' OF '+pageCount),next);}
  const selected=(m.seasonGames||[]).find(g=>g.id===playback.drawerSelectedId)||m.featuredGame;
  if(selInfo)selInfo.textContent=selected?'SELECTED: '+selected.away.name+' at '+selected.home.name+' • WEEK '+selected.week+(selected.played?' • FINAL':'') : 'SELECT A GAME TO FEATURE IT ON THE SHOW';
  if(featureBtn)featureBtn.disabled=!selected||m.mode!=='coach';
 }
 function renderGamesDrawer(){
  const m=playback.model;const uiRef=drawerPanel('GAME SELECTOR','BROWSE BY CATEGORY, WEEK OR SEARCH — EVERY MATCHUP IS AVAILABLE');
  const tabs=el('div','rbgd-tabs');
  for(const [id,label] of GAME_TABS){const count=id==='all'?(m.categories?.all?.length||0):(m.categories?.[id]?.length||0);tabs.append(drawerTab(playback.drawerTab===id,label,()=>{playback.drawerTab=id;playback.drawerPage=0;renderDrawer();}));}
  uiRef.body.append(tabs);
  const search=el('div','rbgd-searchrow');
  const inp=el('input');inp.type='search';inp.placeholder='Search team, abbreviation or week';inp.setAttribute('aria-label','Search scheduled games');inp.value=playback.drawerQuery||'';inp.addEventListener('input',()=>{playback.drawerQuery=inp.value;playback.drawerPage=0;renderGameList();});search.append(inp);
  if(playback.drawerTab==='all'){
   const sel=el('select');sel.setAttribute('aria-label','Filter all games by week');const o0=el('option','ALL WEEKS');o0.value='';sel.append(o0);const weeks=[...new Set((m.categories?.all||[]).map(g=>g.week))].sort((a,b)=>a-b);for(const w of weeks){const o=el('option','WEEK '+w);o.value=String(w);sel.append(o);}sel.value=playback.drawerWeek||'';sel.addEventListener('change',()=>{playback.drawerWeek=sel.value;playback.drawerPage=0;renderGameList();});search.append(sel);
  }
  search.append(el('small','rbgd-segcount',''));uiRef.body.append(search);
  const summary=el('small','rbgd-segcount','');summary.id='rbgd-game-summary';summary.setAttribute('role','status');uiRef.body.append(summary);
  const list=el('div','rbgd-list');list.id='rbgd-game-list';uiRef.body.append(list);
  const pageRow=el('div','rbgd-btnrow');pageRow.id='rbgd-game-page';pageRow.style.justifyContent='space-between';uiRef.body.append(pageRow);
  const action=el('div','rbgd-card hot');const selInfo=el('div','grow');selInfo.id='rbgd-selected-info';const fb=el('button','rbgd-btn primary','FEATURE ON SHOW');fb.type='button';fb.id='rbgd-feature-btn';fb.addEventListener('click',featureSelectedGame);action.append(selInfo,fb);uiRef.body.append(action);
  uiRef.body.append(el('div','rbgd-note','Featured, Top 25, Rivalries, Conference and My Team show this week’s matchups. All Games keeps every scheduled matchup available with search, week filter and pages. Played games can be featured for a replay breakdown. Your own pick is saved per game.'));
  renderGameList();
 }
 function featureSelectedGame(){
  if(!playback)return;const id=playback.drawerSelectedId;if(!id)return;const m=playback.model;
  const game=(m.seasonGames||[]).find(g=>g.id===id);
  if(!game){toast('Only scheduled Coach Mode games can be featured.');return;}
  if(m.mode!=='coach'){toast('Start a College Coach Mode save to feature a scheduled game.');return;}
  try{
   const next=finalizeModel(buildShowBase({featureGameId:id}));if(!next)throw Error('no-model');
   playback.model=next;playback.featureOverrideId=id;playback.headgearUserPick=next.headgear?.userPickUid||null;playback.drawerSelectedId=id;rememberWeek(next);applyTheme();renderStageChrome();renderTicker();
   closeDrawer();jumpToSegment(segIndexById('game-of-week'),true);toast('Now featuring: '+game.away.name+' at '+game.home.name);
  }catch(_){toast('Could not feature that game.');}
 }
 function notesListEl(){
  const box=el('div','rbgd-list');const segs=list();if(!segs.length){box.append(el('div','rbgd-empty','Saved GameDay segments appear here.'));return box;}
  for(const seg of segs){const item=el('div','rbgd-noteitem');const txt=el('div');txt.append(el('b',null,seg.title.toUpperCase()+' • '+seg.type.replace(/-/g,' ').toUpperCase()),el('span',null,seg.body));const del=el('button','rbgd-btn sm','DELETE');del.type='button';del.setAttribute('aria-label','Delete segment '+seg.title);del.addEventListener('click',()=>{const r=remove(seg.id);renderDrawer();const st=ui.drawer.querySelector('#rbgd-notes-status');if(st)st.textContent=r.ok?'Segment deleted.':'Could not delete segment.';});item.append(txt,del);box.append(item);}
  return box;
 }
 function renderNotesDrawer(){
  const uiRef=drawerPanel('SHOW NOTES','CUSTOM SEGMENTS AND PRODUCTION NOTES');
  uiRef.body.append(el('div','rbgd-note','Add your own optional segment notes for the broadcast. They stay on this device and never change scores, schedules or saves.'));
  const form=el('div','rbgd-notes-form');
  const l1=el('label','rbgd-field','SEGMENT TYPE');const sel=el('select');sel.id='rbgd-type';sel.setAttribute('aria-label','Segment type');for(const x of SEGMENTS){const o=el('option',x.replace(/-/g,' ').toUpperCase());o.value=x;sel.append(o);}l1.append(sel);
  const l2=el('label','rbgd-field','TITLE');const title=el('input');title.id='rbgd-title';title.maxLength=120;title.placeholder='Show segment title';title.setAttribute('aria-label','Segment title');l2.append(title);
  const l3=el('label','rbgd-field','SCRIPT');const script=el('textarea');script.id='rbgcd-seg-body';script.maxLength=600;script.rows=2;script.placeholder='Short script or note';script.setAttribute('aria-label','Segment script');l3.append(script);
  const addBtn=el('button','rbgd-btn primary','ADD SEGMENT');addBtn.type='button';addBtn.id='rbgd-add';
  const status=el('div','rbgd-err');status.id='rbgd-notes-status';status.setAttribute('role','status');
  addBtn.addEventListener('click',()=>{
   const result=add({id:newId('gameday'),type:sel.value,title:title.value,body:script.value});
   if(!result.ok){status.textContent=result.error==='storage-unavailable'?'Local storage is unavailable.':'Add a segment type, title and short script.';return;}
   renderDrawer();const st=ui.drawer.querySelector('#rbgd-notes-status');if(st)st.textContent='Segment added: '+result.segment.title+'.';
  });
  form.append(l1,l2,l3,addBtn,status);uiRef.body.append(form);
  uiRef.body.append(el('h3',null,'SAVED SHOW SEGMENTS'));uiRef.body.append(notesListEl());
  uiRef.body.append(el('p',null,'Matchup details come from the active stadium preview, your next scheduled game, or a manual matchup. Predictions are yours and do not change game results.'));
 }
 function updateSetting(patch){
  settings=putSettings({...settings,...patch});applyPresentationSettings();
  if(playback&&playback.drawer==='settings')renderDrawer();
 }
 function renderSettingsDrawer(){
  const uiRef=drawerPanel('SHOW SETTINGS','ANIMATIONS, VOICE AND AUDIO FOR THIS DEVICE');
  const grid=el('div','rbgd-settings-grid');
  // Animation quality.
  const aBox=el('div','rbgd-setting');aBox.append(el('b',null,'ANIMATION QUALITY'));
  const sel=el('select');sel.setAttribute('aria-label','Animation quality');for(const [v,t] of [['full','FULL — 30 FPS, full crowd, weather & confetti'],['lite','LITE — low power, fewer fans, 15 FPS'],['off','OFF — still frames, no motion']]){const o=el('option',t);o.value=v;sel.append(o);}sel.value=settings.animations;sel.addEventListener('change',()=>{updateSetting({animations:sel.value});toast('Animations: '+sel.value.toUpperCase());});aBox.append(sel,el('small',null,'LITE lowers frame rate, crowd size, particles and screen effects for Chromebooks, phones and older laptops. OFF draws still frames only.'));grid.append(aBox);
  // Auto advance.
  const autoBox=el('div','rbgd-setting');autoBox.append(el('b',null,'AUTO-ADVANCE'));
  const autoLab=el('label','rbgd-check');const autoIn=el('input');autoIn.type='checkbox';autoIn.checked=settings.auto;autoIn.addEventListener('change',()=>updateSetting({auto:autoIn.checked}));autoLab.append(autoIn,el('span',null,'Advance to the next segment automatically'));autoBox.append(autoLab,el('small',null,'When off, each segment plays its own beats and stops at the end. Use SKIP to move on.'));grid.append(autoBox);
  // Voice.
  const vBox=el('div','rbgd-setting');vBox.append(el('b',null,'ANALYST VOICES'));
  const vLab=el('label','rbgd-check');const vIn=el('input');vIn.type='checkbox';vIn.checked=settings.voice;vIn.addEventListener('change',()=>updateSetting({voice:vIn.checked}));vLab.append(vIn,el('span',null,'Speak analyst lines with device voices'));const hasSynth=!!(root.speechSynthesis&&root.SpeechSynthesisUtterance);vBox.append(vLab,el('small',null,hasSynth?'Each analyst has a different pitch, rate and voice hint. Lines never overlap.':'This browser does not expose speech synthesis. Captions and visual talk animation still run.'));grid.append(vBox);
  // Audio.
  const sBox=el('div','rbgd-setting');sBox.append(el('b',null,'CROWD, THEME & SFX'));
  const sLab=el('label','rbgd-check');const sIn=el('input');sIn.type='checkbox';sIn.checked=settings.audio;sIn.addEventListener('change',()=>{updateSetting({audio:sIn.checked});if(sIn.checked)audioStart();else audioStop();});sLab.append(sIn,el('span',null,'Synthesized crowd ambience, original theme and broadcast SFX'));sBox.append(sLab,el('small',null,'The show uses an original chiptune theme and synthesized crowd chants. No licensed theme music is bundled.'));grid.append(sBox);
  // Volume.
  const volBox=el('div','rbgd-setting');const volLabel=el('b',null,'MASTER VOLUME • '+settings.volume+'%');volBox.append(volLabel);
  const vol=el('input');vol.type='range';vol.min='0';vol.max='100';vol.step='1';vol.value=String(settings.volume);vol.setAttribute('aria-label','Master volume');vol.addEventListener('input',()=>{settings=putSettings({...settings,volume:Number(vol.value)});volLabel.textContent='MASTER VOLUME • '+settings.volume+'%';applyPresentationSettings();});volBox.append(vol,el('small',null,'Controls synthesized audio and spoken voice volume. Device media buttons may override it.'));grid.append(volBox);
  // Low power preset.
  const pBox=el('div','rbgd-setting');pBox.append(el('b',null,'LOW POWER PRESET'));const preset=el('button','rbgd-btn','USE LITE MODE');preset.type='button';preset.addEventListener('click',()=>{updateSetting({animations:'lite',audio:false});toast('Lite animations and audio off.');});pBox.append(preset,el('small',null,'Sets LITE animation and turns off crowd, music and SFX. Analyst voices and captions stay available.'));grid.append(pBox);
  // Test.
  const tBox=el('div','rbgd-setting');tBox.append(el('b',null,'SOUND CHECK'));const test=el('button','rbgd-btn','PLAY SHOW STING');test.type='button';test.addEventListener('click',()=>{if(!settings.audio){toast('Crowd and SFX are off in settings.');return;}audioStart();sfx('sting');sfx('cheer');});tBox.append(test,el('small',null,'Plays a short original theme sting and crowd cheer.'));grid.append(tBox);
  uiRef.body.append(grid);
  uiRef.body.append(el('div','rbgd-note','Device notes: '+(lowEffectsOn()?'Low Effects is ON in Explore Features. ':'Low Effects is off. ')+(prefersReducedMotion()?'Reduced Motion is requested by this device. ':'No reduced-motion request. ')+'Preferences stay on this device and do not touch game saves.'));
  const row=el('div','rbgd-btnrow');const done=el('button','rbgd-btn primary','DONE');done.type='button';done.addEventListener('click',closeDrawer);row.append(done);uiRef.body.append(row);
 }

/* ------------------------------------------------------------------ *
  *  Audio, speech and canvas broadcasting                            *
  * ------------------------------------------------------------------ */
 const QUALITY={full:{fps:30,fans:132,particles:88},lite:{fps:15,fans:72,particles:28},off:{fps:0,fans:64,particles:0}};
 const AUDIO={ctx:null,master:null,crowdGain:null,crowdFilter:null,crowdSource:null,noise:null,ready:false};
 function audioEnsure(){
  if(AUDIO.ctx)return true;
  const Ctx=root.AudioContext||root.webkitAudioContext;if(!Ctx)return false;
  try{
   const ctx=AUDIO.ctx=new Ctx();
   const master=AUDIO.master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
   const len=Math.max(1,Math.floor(ctx.sampleRate*1.7));const buf=ctx.createBuffer(1,len,ctx.sampleRate);const data=buf.getChannelData(0);let last=0;for(let i=0;i<len;i++){const white=Math.random()*2-1;last=(last+0.035*white)/1.035;data[i]=white*0.55+last*2.4;}
   const src=AUDIO.crowdSource=ctx.createBufferSource();src.buffer=buf;src.loop=true;
   const filter=AUDIO.crowdFilter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=430;filter.Q.value=0.55;
   const gain=AUDIO.crowdGain=ctx.createGain();gain.gain.value=0;src.connect(filter);filter.connect(gain);gain.connect(master);src.start();
   AUDIO.ready=true;return true;
  }catch(_){AUDIO.ctx=null;AUDIO.ready=false;return false;}
 }
 function audioStart(){
  if(!settings.audio)return;
  if(!audioEnsure())return;
  try{const ctx=AUDIO.ctx;if(ctx.state==='suspended')ctx.resume?.();
   AUDIO.master.gain.setTargetAtTime(clamp(settings.volume/100,0,1)*0.62,ctx.currentTime,0.03);
   AUDIO.crowdGain.gain.setTargetAtTime(0.13,ctx.currentTime,0.5);
  }catch(_){}
 }
 function audioStop(){
  if(!AUDIO.ctx)return;try{AUDIO.master.gain.setTargetAtTime(0,AUDIO.ctx.currentTime,0.03);if(AUDIO.ctx.state==='running')AUDIO.ctx.suspend?.();}catch(_){}
 }
 function audioVolume(){if(!AUDIO.ctx||!AUDIO.master)return;try{AUDIO.master.gain.setTargetAtTime(settings.audio?clamp(settings.volume/100,0,1)*0.62:0,AUDIO.ctx.currentTime,0.03);}catch(_){}}
 function audioTone(freq,dur,type,vol,slideTo,when){
  if(!settings.audio||!AUDIO.ctx)return;const ctx=AUDIO.ctx;const now=when==null?ctx.currentTime:when;
  try{const osc=ctx.createOscillator(),g=ctx.createGain();osc.type=type||'square';osc.frequency.setValueAtTime(Math.max(20,freq),now);if(slideTo)osc.frequency.exponentialRampToValueAtTime(Math.max(20,slideTo),now+dur);g.gain.setValueAtTime(0.0001,now);g.gain.linearRampToValueAtTime(vol==null?0.06:vol,now+0.015);g.gain.exponentialRampToValueAtTime(0.0001,now+dur);osc.connect(g);g.connect(AUDIO.master||ctx.destination);osc.start(now);osc.stop(now+dur+0.04);}catch(_){}
 }
 function crowdPulse(when){
  if(!settings.audio||!AUDIO.ctx||!AUDIO.crowdGain)return;const ctx=AUDIO.ctx;
  try{const now=when==null?ctx.currentTime:when;const g=ctx.createGain();g.gain.setValueAtTime(0.0001,now);g.gain.linearRampToValueAtTime(0.15,now+0.03);g.gain.exponentialRampToValueAtTime(0.0001,now+0.2);g.connect(AUDIO.master||ctx.destination);const osc=ctx.createOscillator();osc.type='triangle';osc.frequency.setValueAtTime(150,now);osc.frequency.exponentialRampToValueAtTime(95,now+0.16);osc.connect(g);osc.start(now);osc.stop(now+0.23);}catch(_){}
 }
 function crowdChant(now){
  if(!settings.audio||!AUDIO.ctx)return;
  // Original three-beat synthesized crowd chant (no licensed audio).
  for(let i=0;i<3;i++){const t=now+0.56+i*0.42;audioTone(147,0.14,'triangle',0.036,165,t);audioTone(196,0.09,'triangle',0.03,220,t+0.14);audioTone(247,0.12,'square',0.018,262,t+0.23);}
 }
 function crowdReact(positive){
  if(!settings.audio)return;if(!audioEnsure())return;try{const ctx=AUDIO.ctx,now=ctx.currentTime;if(ctx.state==='suspended')ctx.resume?.();
   const gain=AUDIO.crowdGain,filter=AUDIO.crowdFilter;
   if(positive){
    filter.frequency.cancelScheduledValues(now);filter.frequency.setValueAtTime(520,now);filter.frequency.linearRampToValueAtTime(1280,now+0.25);filter.frequency.linearRampToValueAtTime(560,now+1.7);
    gain.gain.cancelScheduledValues(now);gain.gain.setValueAtTime(0.13,now);gain.gain.linearRampToValueAtTime(0.42,now+0.22);gain.gain.linearRampToValueAtTime(0.13,now+1.9);
    for(let i=0;i<3;i++)crowdPulse(now+0.58+i*0.42);crowdChant(now);
   }else{
    filter.frequency.cancelScheduledValues(now);filter.frequency.setValueAtTime(540,now);filter.frequency.linearRampToValueAtTime(230,now+0.35);filter.frequency.linearRampToValueAtTime(430,now+1.7);
    gain.gain.cancelScheduledValues(now);gain.gain.setValueAtTime(0.12,now);gain.gain.linearRampToValueAtTime(0.28,now+0.25);gain.gain.linearRampToValueAtTime(0.1,now+1.8);
    audioTone(120,0.55,'sawtooth',0.035,70);
   }
  }catch(_){}
 }
 function sfx(kind){
  if(!settings.audio)return;if(!audioEnsure())return;try{const ctx=AUDIO.ctx;if(ctx.state==='suspended')ctx.resume?.();const now=ctx.currentTime;
   if(kind==='sting'){[392,523,659,784,659,1047].forEach((f,i)=>audioTone(f,0.22,'square',0.045,null,now+i*0.13));}
   else if(kind==='theme'){audioTone(196,1.25,'triangle',0.026,null,now);[392,523,659,523,440,587,698,784].forEach((f,i)=>audioTone(f,0.18,i%2?'triangle':'square',0.035,null,now+i*0.15));}
   else if(kind==='reveal'){[523,659,784,1047].forEach((f,i)=>audioTone(f,0.18,'square',0.055,null,now+i*0.09));crowdReact(true);}
   else if(kind==='pick'){audioTone(440,0.08,'square',0.05);audioTone(660,0.12,'square',0.05,null,now+0.07);}
   else if(kind==='cheer'){crowdReact(true);}
   else if(kind==='boo'){crowdReact(false);}
   else if(kind==='whoosh'){audioTone(260,0.16,'triangle',0.03,520);}
   else if(kind==='tick'){audioTone(880,0.04,'square',0.022);}
  }catch(_){}
 }
 let voicesCache=[];
 function speechVoiceFor(info){
  const synth=root.speechSynthesis;if(!synth)return null;
  try{if(!voicesCache.length)voicesCache=synth.getVoices?.()||[];}catch(_){}
  if(!voicesCache.length){try{voicesCache=synth.getVoices?.()||[];}catch(_){}}
  const pool=voicesCache.filter(v=>/^en/i.test(String(v.lang||'en')));const list=pool.length?pool:voicesCache;
  if(!list.length)return null;
  const hints=(info?.voice?.hint)||[];
  for(const h of hints){const idx=list.findIndex(v=>String(v.name||'').toLowerCase().includes(h));if(idx>=0)return list[idx];}
  return list[(info?.voice?.idx||0)%list.length]||null;
 }
 function speak(analystId,text){
  const p=playback;if(!p||!text)return;
  const info=speakerInfo(analystId,p.model);const estimate=speechMs(text);
  p.speaking={analystId,until:Date.now()+estimate};
  if(!settings.voice)return;
  const synth=root.speechSynthesis,Utter=root.SpeechSynthesisUtterance;
  if(!synth||!Utter||typeof synth.speak!=='function')return;
  try{
   synth.cancel();
   const u=new Utter(text);const v=speechVoiceFor(info);if(v)u.voice=v;
   u.lang=(v&&v.lang)||'en-US';u.pitch=clamp(Number(info?.voice?.pitch)||1,0.5,1.8);u.rate=clamp(Number(info?.voice?.rate)||1,0.6,1.4);u.volume=clamp(settings.volume/100,0,1);
   p.speechUtter=u;
   u.onend=()=>{if(playback&&playback.speechUtter===u){playback.speaking=null;requestDraw();}};
   u.onerror=()=>{if(playback&&playback.speechUtter===u){playback.speaking=null;requestDraw();}};
   synth.speak(u);
   if(root.setTimeout)root.setTimeout(()=>{if(playback&&playback.speechUtter===u){playback.speaking=null;}},estimate+2600);
  }catch(_){}
 }
 function cancelSpeech(){try{root.speechSynthesis?.cancel?.();}catch(_){}if(playback){playback.speaking=null;playback.speechUtter=null;}}

 /* Canvas artwork. All shapes are drawn at 480x270 in pixel steps. */
 const ANALYST_X=[80,160,240,320,400];
 const LOGO_IMAGES=new Map();
 function logoImageFor(team){
  if(!team||!team.logoUrl)return null;
  let entry=LOGO_IMAGES.get(team.logoUrl);
  if(!entry){
   entry={state:'loading',img:null};
   try{if(typeof root.Image==='function'){const img=new root.Image();img.onload=()=>{entry.img=img;entry.state='ready';};img.onerror=()=>{entry.state='failed';};img.src=team.logoUrl;entry.img=img;}else entry.state='failed';}catch(_){entry.state='failed';}
   LOGO_IMAGES.set(team.logoUrl,entry);
  }
  return entry.state==='ready'?entry.img:null;
 }
 function drawCrest(ctx,team,x,y,size){
  if(!team)return;const c=team.colors||fallbackColors(team.name);const s=size;
  ctx.save();ctx.fillStyle=c.primary;ctx.fillRect(x,y,s,s);ctx.fillStyle=c.secondary;ctx.beginPath();ctx.moveTo(x+s,y+s);ctx.lineTo(x+s,y+Math.round(s*0.42));ctx.lineTo(x+Math.round(s*0.42),y+s);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#ffffff';ctx.lineWidth=Math.max(1,Math.round(s*0.06));ctx.strokeRect(x+0.5,y+0.5,s-1,s-1);
  ctx.fillStyle='#ffffff';ctx.font='bold '+Math.max(6,Math.round(s*0.34))+'px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(team.crest||team.abbr||'?').slice(0,4),x+s/2,y+s/2+1);
  ctx.restore();
 }
 function drawLogo(ctx,team,x,y,size){const img=logoImageFor(team);if(img){try{ctx.drawImage(img,x,y,size,size);return;}catch(_){}}drawCrest(ctx,team,x,y,size);}
 function drawHelmet(ctx,team,x,y,s,outline){
  const c=(team&&team.colors)||fallbackColors(team?.name||'team');
  ctx.save();
  if(outline){ctx.fillStyle='#ffffff';const o=2;ctx.fillRect(x+s*0.14-o,y+s*0.05-o,s*0.72+o*2,s*0.56+o*2);ctx.fillRect(x+s*0.05-o,y+s*0.22-o,s*0.9+o*2,s*0.32+o*2);ctx.fillRect(x+s*0.28-o,y-o,s*0.44+o*2,s*0.08+o*2);ctx.fillRect(x+s*0.62-o,y+s*0.5-o,s*0.25+o*2,s*0.14+o*2);ctx.fillRect(x+s*0.2-o,y+s*0.68-o,s*0.3+o*2,s*0.08+o*2);}
  ctx.fillStyle=c.primary;
  ctx.fillRect(x+s*0.14,y+s*0.05,s*0.72,s*0.56);ctx.fillRect(x+s*0.05,y+s*0.22,s*0.9,s*0.32);ctx.fillRect(x+s*0.28,y,s*0.44,s*0.08);ctx.fillRect(x+s*0.62,y+s*0.5,s*0.25,s*0.14);
  ctx.fillRect(x+s*0.2,y+s*0.68,s*0.3,s*0.08);
  ctx.fillStyle=c.secondary;ctx.fillRect(x+s*0.46,y+s*0.05,s*0.1,s*0.55);
  ctx.fillStyle='#e8eef7';for(let i=0;i<3;i++)ctx.fillRect(x+s*0.6+i*s*0.12,y+s*0.44,s*0.05,s*0.32);ctx.fillRect(x+s*0.6,y+s*0.44,s*0.48,s*0.06);ctx.fillRect(x+s*0.6,y+s*0.64,s*0.44,s*0.06);
  ctx.restore();
 }
 function drawLimb(ctx,x1,y1,x2,y2,w,color){
  ctx.fillStyle=color;const steps=Math.max(2,Math.ceil(Math.max(Math.abs(x2-x1),Math.abs(y2-y1))/2));
  for(let i=0;i<=steps;i++){const k=i/steps;const px=Math.round(x1+(x2-x1)*k-w/2),py=Math.round(y1+(y2-y1)*k-w/2);ctx.fillRect(px,py,w,w);}
 }
 function drawHead(ctx,a,x,y,state){ // x,y = top-left of 14x16 head
  const c=a.skin||'#d9a37a',hair=a.hair||'#2a211c';const t=state.t,anim=state.anim;
  ctx.save();
  if(a.hairStyle==='long'){ctx.fillStyle=hair;ctx.fillRect(x-2,y-1,18,22);ctx.fillRect(x-1,y+12,16,10);}
  // ears and face
  ctx.fillStyle=c;ctx.fillRect(x,y+2,14,13);ctx.fillRect(x-1,y+6,2,5);ctx.fillRect(x+13,y+6,2,5);
  // neck and collar
  ctx.fillStyle=shadeSkin(c);ctx.fillRect(x+4,y+14,6,4);
  // hair styles
  ctx.fillStyle=hair;
  if(a.hairStyle==='bald'){ctx.fillRect(x-1,y+5,2,5);ctx.fillRect(x+13,y+5,2,5);}
  else if(a.hairStyle==='part'){ctx.fillRect(x-1,y,16,5);ctx.fillRect(x-1,y+3,4,4);ctx.fillRect(x+10,y+4,5,4);}
  else if(a.hairStyle==='long'){ctx.fillRect(x-2,y-1,18,5);ctx.fillRect(x-3,y+2,4,17);ctx.fillRect(x+13,y+2,4,17);}
  else if(a.hairStyle==='messy'){ctx.fillRect(x-1,y,16,4);for(let i=0;i<5;i++)ctx.fillRect(x-2+i*4,y-2-(i%2),3,4);}
  else{ctx.fillRect(x,y-1,14,5);ctx.fillRect(x-1,y+2,2,4);}
  // beard
  if(a.beard){ctx.fillStyle=shadeColor(hair,0.12);ctx.fillRect(x+1,y+11,12,4);ctx.fillRect(x+3,y+9,2,2);ctx.fillRect(x+9,y+9,2,2);ctx.fillStyle=c;ctx.fillRect(x+5,y+12,4,2);}
  // eyes and blink
  const eyeColor='#1a1d26';
  if(state.blink){ctx.fillStyle=eyeColor;ctx.fillRect(x+3,y+8,3,1);ctx.fillRect(x+9,y+8,3,1);}
  else{
   ctx.fillStyle='#ffffff';ctx.fillRect(x+3,y+7,4,3);ctx.fillRect(x+8,y+7,4,3);ctx.fillStyle=eyeColor;ctx.fillRect(x+4+state.look,y+7,2,3);ctx.fillRect(x+9+state.look,y+7,2,3);
  }
  // brows
  ctx.fillStyle=shadeColor(hair,0.08);ctx.fillRect(x+3,y+5+(state.expr==='frown'?1:0),4,1);ctx.fillRect(x+8,y+5+(state.expr==='frown'?1:0),4,1);
  // glasses
  if(a.glasses){ctx.strokeStyle='#222a38';ctx.lineWidth=1;ctx.strokeRect(x+2.5,y+6.5,5,4);ctx.strokeRect(x+8.5,y+6.5,5,4);ctx.fillRect(x+7,y+8,2,1);}
  // mouth
  const mouthColor=a.id==='maya'?'#a42a2a':'#5d2b25';
  if(state.talking){ctx.fillStyle='#2a0c0c';ctx.fillRect(x+5,y+12,5,state.mouthOpen?3:1);if(state.mouthOpen){ctx.fillStyle='#f4e6da';ctx.fillRect(x+6,y+12,3,1);}}
  else if(state.expr==='smile'||a.style==='fire'||a.style==='wild'){ctx.fillStyle=mouthColor;ctx.fillRect(x+5,y+12,5,1);ctx.fillRect(x+4,y+11,1,1);ctx.fillRect(x+10,y+11,1,1);}
  else if(state.expr==='shock'){ctx.fillStyle='#2a0c0c';ctx.fillRect(x+6,y+11,3,3);}
  else{ctx.fillStyle=mouthColor;ctx.fillRect(x+5,y+12,4,1);}
  ctx.restore();
 }
 function shadeColor(hex,amt){return amt>=0?lighten(hex,amt):darken(hex,-amt);}
 function shadeSkin(hex){return darken(hex,0.12);}
 function drawAnalyst(ctx,m,a,idx,x,yBase,t,anim,state){
  const host=m.host;const crowdMood=state.mood||0;
  const activeId=state.activeAnalyst;const isActive=activeId===a.id;
  const activeX=ANALYST_X[Math.max(0,ANALYSTS.findIndex(z=>z.id===activeId))];
  const hasActive=!!activeId&&ANALYST_MAP[activeId];
  const look=isActive||!hasActive?0:(activeX>x+2?1:activeX<x-2?-1:0);
  const bob=anim?Math.round(Math.sin(t*1.9+idx*1.3)*0.7):0;
  const talking=state.talkingId===a.id;
  const blink=anim?(((t*0.29+idx*0.71)%3.6)<0.11):false;
  const mouthOpen=talking&&anim&&(Math.floor(t*9+idx)%2===0);
  const expr=(state.stepKind==='prediction-pick'||state.stepKind==='headgear-reveal')&&crowdMood<-0.35&&!isActive?'frown':(state.stepKind==='headgear-reveal'||state.stepKind==='prediction-pick')?'smile':'neutral';
  const headX=x-7+look;
  const shouldTurn=!isActive&&hasActive&&look!==0;const headY=132+bob+(shouldTurn?1:0);
  // chair
  ctx.fillStyle='#131c2c';ctx.fillRect(x-18,146+bob,36,56);ctx.fillStyle=host.colors.primary;ctx.fillRect(x-18,146+bob,36,2);ctx.fillStyle='#23324b';ctx.fillRect(x-15,150+bob,30,2);
  // torso
  const suit=a.suit||'#2b3b55';
  ctx.fillStyle=suit;ctx.fillRect(x-16,156+bob,32,44);ctx.fillRect(x-13,152+bob,26,6);
  ctx.fillStyle=a.suit2||darken(suit,0.25);ctx.fillRect(x-16,156+bob,3,42);ctx.fillRect(x+13,156+bob,3,42);
  // shirt and lapels
  ctx.fillStyle=a.shirt||'#eef2f8';ctx.beginPath();ctx.moveTo(x-6,154+bob);ctx.lineTo(x+6,154+bob);ctx.lineTo(x+2,176+bob);ctx.lineTo(x-2,176+bob);ctx.closePath();ctx.fill();
  ctx.fillStyle=suit;ctx.beginPath();ctx.moveTo(x-8,154+bob);ctx.lineTo(x-2,154+bob);ctx.lineTo(x-1,174+bob);ctx.lineTo(x-7,168+bob);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.moveTo(x+8,154+bob);ctx.lineTo(x+2,154+bob);ctx.lineTo(x+1,174+bob);ctx.lineTo(x+7,168+bob);ctx.closePath();ctx.fill();
  if(a.tie){ctx.fillStyle=a.tie;ctx.fillRect(x-1,158+bob,2,15);ctx.fillRect(x-2,163+bob,4,3);}
  else{ctx.fillStyle=darken(suit,0.3);ctx.fillRect(x-1,160+bob,2,10);}
  // pocket square or lanyard
  ctx.fillStyle=a.accent||'#ffd35c';ctx.fillRect(x+9,169+bob,4,1);if(a.id==='cole')ctx.fillRect(x+8,156+bob,3,5);
  // gestures
  let gesture='rest';
  if(isActive)gesture=talking?['point','open','lean','open','point'][Math.floor(t*1.5+idx)%5]:'lean';
  else if(crowdMood>0.38&&(state.stepKind==='prediction-pick'||state.stepKind==='headgear-reveal'||state.stepKind==='headgear-celebrate'))gesture='cheer';
  else if(crowdMood<-0.38&&state.stepKind==='prediction-pick')gesture='shrug';
  else if(state.stepKind==='headgear-reveal'&&a.id==='rex')gesture='cheer';
  const shY=160+bob;
  const armRest=(side)=>{const sx=x+side*13;const hx=x+side*12;drawLimb(ctx,sx,shY,sx+side*2,shY+21,4,suit);ctx.fillStyle=a.skin||'#d9a37a';ctx.fillRect(Math.round(hx)-2,shY+21,5,4);};
  const armPoint=(side)=>{const sx=x+side*13;const ex=x+side*22,ey=shY-3;drawLimb(ctx,sx,shY,ex,ey,4,suit);ctx.fillStyle=a.skin||'#d9a37a';ctx.fillRect(Math.round(ex)-2,Math.round(ey)-4,5,5);ctx.fillRect(Math.round(ex)+(side>0?2:-5),Math.round(ey)-4,3,2);};
  const armOpen=(side)=>{const sx=x+side*13;const ex=x+side*21,ey=shY+8;drawLimb(ctx,sx,shY,ex,ey,4,suit);ctx.fillStyle=a.skin||'#d9a37a';ctx.fillRect(Math.round(ex)-2,Math.round(ey)-2,5,5);};
  const armUp=(side)=>{const sx=x+side*13;const ex=x+side*15+side*4,ey=shY-23;drawLimb(ctx,sx,shY,ex,ey,4,suit);ctx.fillStyle=a.skin||'#d9a37a';ctx.fillRect(Math.round(ex)-2,Math.round(ey)-4,5,5);};
  if(gesture==='point'){armPoint(1);armRest(-1);}else if(gesture==='open'){armOpen(1);armOpen(-1);}
  else if(gesture==='lean'){const sx=x-13;drawLimb(ctx,sx,shY,x-7,shY+8,4,suit);drawLimb(ctx,x-7,shY+8,x-4,shY-3,4,suit);ctx.fillStyle=a.skin||'#d9a37a';ctx.fillRect(x-7,shY-7,5,5);armRest(1);}
  else if(gesture==='cheer'){armUp(1);armUp(-1);}
  else if(gesture==='shrug'){const sx1=x-13,sx2=x+13;drawLimb(ctx,sx1,shY,x-23,shY+4,4,suit);drawLimb(ctx,sx2,shY,x+23,shY+4,4,suit);ctx.fillStyle=a.skin||'#d9a37a';ctx.fillRect(x-27,shY,6,5);ctx.fillRect(x+21,shY,6,5);}
  else{armRest(1);armRest(-1);}
  // head
  const rexHeadgear=(a.id==='rex'&&state.rexHeadgear&&(state.stepKind==='headgear-reveal'||state.stepKind==='headgear-celebrate'));
  drawHead(ctx,a,headX,headY,{t,anim,talking,blink,look,mouthOpen,expr:rexHeadgear?'smile':expr});
  if(rexHeadgear){
   ctx.save();
   const hg=state.rexHeadgear;const mt=hg.mascot?.type||'generic';const pc=hg.colors.primary,sc=hg.colors.secondary;
   // gold spotlight halo so the headgear reads clearly at any zoom
   ctx.fillStyle='rgba(255,214,90,0.20)';ctx.beginPath();ctx.arc(x,headY+2,35,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle='rgba(255,214,90,0.75)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,headY+2,35,0,Math.PI*2);ctx.stroke();
   // ears / horns / mane behind the helmet
   if(mt==='tiger'||mt==='wildcat'||mt==='bear'||mt==='wolf'||mt==='lion'){
    ctx.fillStyle='#ffffff';ctx.fillRect(x-21,headY-20,10,11);ctx.fillRect(x+11,headY-20,10,11);
    ctx.fillStyle=pc;ctx.fillRect(x-19,headY-18,7,8);ctx.fillRect(x+12,headY-18,7,8);ctx.fillStyle=sc;ctx.fillRect(x-17,headY-16,2,2);ctx.fillRect(x+14,headY-16,2,2);
    if(mt==='lion'){ctx.fillStyle=sc;ctx.globalAlpha=.65;for(let i=0;i<8;i++){const ang=Math.PI*(0.15+i*0.1);ctx.fillRect(Math.round(x+Math.cos(ang)*27-3),Math.round(headY-2+Math.sin(ang)*27-3),6,6);}ctx.globalAlpha=1;}
   }else if(mt==='longhorn'||mt==='bull'){
    ctx.fillStyle='#ffffff';ctx.fillRect(x-29,headY-10,15,7);ctx.fillRect(x-29,headY-15,4,9);ctx.fillRect(x+14,headY-10,15,7);ctx.fillRect(x+25,headY-15,4,9);
    ctx.fillStyle=pc;ctx.fillRect(x-27,headY-8,12,4);ctx.fillRect(x-27,headY-12,2,6);ctx.fillRect(x+15,headY-8,12,4);ctx.fillRect(x+25,headY-12,2,6);
   }else if(mt==='elephant'){
    ctx.fillStyle='#ffffff';ctx.fillRect(x-27,headY-9,12,19);ctx.fillRect(x+15,headY-9,12,19);
    ctx.fillStyle=pc;ctx.fillRect(x-25,headY-7,8,15);ctx.fillRect(x+17,headY-7,8,15);
   }else if(mt==='duck'){ctx.fillStyle='#ffd35c';ctx.fillRect(x-7,headY-9,5,6);ctx.fillRect(x+2,headY-9,5,6);}
   drawHelmet(ctx,hg,x-17,headY-14,36,true);
   // mascot features in front of the helmet
   if(mt==='eagle'||mt==='duck'){ctx.fillStyle='#ffffff';ctx.fillRect(x-5,headY+8,10,6);ctx.fillStyle='#ffd35c';ctx.fillRect(x-4,headY+9,8,4);}
   else if(mt==='elephant'){ctx.fillStyle='#ffffff';ctx.fillRect(x-3,headY+2,8,17);ctx.fillStyle=pc;ctx.fillRect(x-2,headY+3,6,14);}
   else if(mt==='buckeye'){ctx.fillStyle='#ffffff';ctx.fillRect(x-4,headY-19,8,9);ctx.fillStyle=pc;ctx.fillRect(x-3,headY-18,6,7);}
   ctx.restore();
  }
  if(isActive&&anim){ctx.fillStyle='rgba(255,220,130,0.10)';ctx.fillRect(x-20,126+bob,40,72);}
 }
 function crowdSigns(m){
  const host=m.host,team=host.team;const ab=(team.abbr||'ND').slice(0,3),masc=(host.mascot?.label||'TEAM').split(/\s+/)[0].slice(0,4).toUpperCase();const list=[`GO ${ab}`,'OUR HOUSE',`${ab} WIN`,'FEAR '+masc,`WEEK ${m.week}`,'GAMEDAY'];if(m.userTeam&&m.userTeam.uid!==team.uid)list.unshift('GO '+(m.userTeam.abbr||'YOU').slice(0,3));if(m.players?.featured)list.push('HEISMAN');if(team.record)list.push(team.record.text+'!');return [...new Set(list)];
 }
 function ensureCrowd(m){
  const host=m.host,away=m.featuredGame?.away||m.featuredGame?.home||host.team;const q=QUALITY[settings.animations]||QUALITY.full;
  const key=[host.team.uid,host.team.name,away.uid,away.name,settings.animations,m.week,m.year].join('|');
  if(playback.crowdCache&&playback.crowdCacheKey===key)return playback.crowdCache;
  const count=q.fans;const rows=4,cols=Math.ceil(count/rows);const signs=crowdSigns(m);const fans=[];
  for(let i=0;i<count;i++){
   const row=i%rows,col=Math.floor(i/rows);const seed=hash(host.team.name+'|'+i+'|'+m.week);const r=prand(seed+'color'),r2=prand(seed+'type');
   let color=host.colors.primary;if(r<0.16)color=host.colors.secondary;else if(r<0.23)color='#f1f4f8';else if(r>0.92&&!m.featuredOverride)color=away.colors.primary;
   const type=r2<0.13?'flag':r2<0.24?'sign':'normal';
   fans.push({x:8+col*(464/cols)+(seed%3)-1,row,y:111+row*11+(seed%2),color,skin:['#f0c3a0','#d9a37a','#b07a52','#8a5a3b','#6f452c','#e6b38e'][seed%6],phase:prand(seed+'p')*Math.PI*2,amp:0.7+prand(seed+'a')*0.9,type,sign:signs[Math.floor(prand(seed+'s')*signs.length)],flag:r<0.09?host.colors.secondary:away.colors.primary});
  }
  playback.crowdCache=fans;playback.crowdCacheKey=key;return fans;
 }
 function drawFan(ctx,fan,t,anim,mood){
  const h=mood>0.25?3.2:mood<-0.25?1.1:1.9;const wave=anim?Math.sin(t*3.1+fan.phase):0;const jump=anim?Math.abs(Math.sin(t*(mood>0.2?6.5:2.8)+fan.phase))*h*(mood>0.2?1.8:1):0;
  const x=Math.round(fan.x),y=Math.round(fan.y-jump);
  if(fan.type==='flag'||fan.type==='sign'){ctx.fillStyle='#c8d2df';ctx.fillRect(x+4,y-10,1,13);if(fan.type==='flag'){const w=anim?Math.sin(t*5+fan.phase)*1.5:0;ctx.fillStyle=fan.flag;ctx.fillRect(x+5,y-10,9+Math.round(w),6);ctx.fillStyle='#ffffff';ctx.fillRect(x+7,y-8,2,2);}else{ctx.save();const sway=anim?Math.round(Math.sin(t*2.4+fan.phase)*0.6):0;ctx.fillStyle='#f6f2e4';ctx.fillRect(x-5+sway,y-14,21,10);ctx.fillStyle=fan.color;ctx.fillRect(x-5+sway,y-14,21,2);ctx.fillStyle='#172033';ctx.font='bold 5px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(fan.sign||'GO').toUpperCase().slice(0,8),x+5.5+sway,y-7);ctx.restore();}}
  ctx.fillStyle=fan.color;ctx.fillRect(x-2,y,5,6);ctx.fillStyle=fan.skin;ctx.fillRect(x-1,y-3,4,4);ctx.fillStyle='#2a201c';ctx.fillRect(x-1,y-4,4,1);
  if(anim&&mood>0.2){ctx.fillStyle=fan.skin;ctx.fillRect(x-4,y-4+Math.round(wave),2,3);ctx.fillRect(x+3,y-4-Math.round(wave),2,3);}
 }
 function drawMascot(ctx,team,x,y,t,mood,anim,reaction){
  if(!team)return;const c=team.colors||fallbackColors(team.name);const type=team.mascot?.type||'generic';const bob=anim?Math.round(Math.sin(t*3.2+hash(team.name)%5)*1.3):0;const jump=mood>0.3&&anim?Math.abs(Math.sin(t*7))*4:0;const yy=y-jump+bob;
  ctx.save();
  // platform
  ctx.fillStyle='#1a2840';ctx.fillRect(x-14,y+34,28,5);ctx.fillStyle=c.primary;ctx.fillRect(x-14,y+34,28,1);
  // legs and body
  ctx.fillStyle=darken(c.primary,0.25);ctx.fillRect(x-7,yy+22,5,11);ctx.fillRect(x+2,yy+22,5,11);
  ctx.fillStyle=c.primary;ctx.fillRect(x-8,yy+8,16,16);ctx.fillRect(x-11,yy+10,3,10);ctx.fillRect(x+8,yy+10,3,10);
  ctx.fillStyle=c.secondary;ctx.fillRect(x-8,yy+17,16,3);ctx.fillStyle='#fff';ctx.fillRect(x-2,yy+11,(team.abbr||'M').length>2?3:2,4);
  // arms
  ctx.fillStyle=c.primary;const arm=anim&&mood>0.25?Math.round(Math.sin(t*7)*3):0;ctx.fillRect(x-14,yy+9+arm,3,8);ctx.fillRect(x+11,yy+9-arm,3,8);ctx.fillStyle=c.secondary;ctx.fillRect(x-14,yy+12+arm,3,3);ctx.fillRect(x+11,yy+12-arm,3,3);
  // head
  const hx=x-8,hy=yy-8;ctx.fillStyle=c.primary;ctx.fillRect(hx,hy,16,13);ctx.fillRect(hx-1,hy+3,18,7);
  // ears / horns / hat by mascot family
  if(type==='tiger'||type==='wildcat'||type==='bear'||type==='wolf'||type==='bulldog'){ctx.fillRect(hx-2,hy-3,5,5);ctx.fillRect(hx+13,hy-3,5,5);ctx.fillStyle=c.secondary;ctx.fillRect(hx,hy-1,2,2);ctx.fillRect(hx+14,hy-1,2,2);}
  else if(type==='longhorn'||type==='bull'){ctx.fillRect(hx-5,hy+1,5,2);ctx.fillRect(hx-5,hy-2,2,4);ctx.fillRect(hx+16,hy+1,5,2);ctx.fillRect(hx+19,hy-2,2,4);}
  else if(type==='eagle'||type==='duck'||type==='cardinal'){ctx.fillStyle='#ffd35c';ctx.fillRect(hx+6,hy+7,6,3);}
  else if(type==='elephant'){ctx.fillStyle=c.primary;ctx.fillRect(hx+5,hy+9,4,9);ctx.fillRect(hx-3,hy+4,5,8);ctx.fillRect(hx+14,hy+4,5,8);}
  else if(type==='spartan'||type==='trojan'||type==='irish'){ctx.fillStyle=c.secondary;ctx.fillRect(hx-2,hy-3,20,3);ctx.fillRect(hx+2,hy-6,12,3);ctx.fillStyle=c.primary;ctx.fillRect(hx+5,hy-9,6,4);}
  else if(type==='badger'||type==='husky'||type==='gator'||type==='ram'){ctx.fillRect(hx-2,hy+1,4,4);ctx.fillRect(hx+14,hy+1,4,4);}
  else if(type==='buckeye'){ctx.fillStyle='#5b3412';ctx.fillRect(hx+1,hy-3,14,3);ctx.fillStyle=c.secondary;ctx.fillRect(hx+6,hy-4,4,2);}
  // face
  ctx.fillStyle='#fff';ctx.fillRect(hx+3,hy+4,4,4);ctx.fillRect(hx+10,hy+4,4,4);ctx.fillStyle='#10131a';ctx.fillRect(hx+4,hy+5,2,2);ctx.fillRect(hx+11,hy+5,2,2);
  ctx.fillStyle=c.secondary;ctx.fillRect(hx+5,hy+9,7,3);ctx.fillStyle='#1a1111';ctx.fillRect(hx+7,hy+9,3,2);
  if(reaction){ctx.fillStyle='#ffe29a';ctx.fillRect(x-12,yy-14,2,2);ctx.fillRect(x+10,yy-16,2,2);}
  ctx.restore();
 }
 function drawCamera(ctx,x,y,pan,t){
  ctx.save();ctx.fillStyle='#0d1524';ctx.fillRect(x-8,y+10,2,20);ctx.fillRect(x+6,y+10,2,20);ctx.fillRect(x-5,y+10,10,3);ctx.fillStyle='#27364f';ctx.fillRect(x-10,y-2,20,12);ctx.fillStyle='#0a111d';ctx.fillRect(x-14,y+1,5,8);ctx.fillStyle='#3a4f73';ctx.fillRect(x-7,y,6,4);ctx.fillStyle='#b4121b';ctx.fillRect(x+5,y,3,3);ctx.fillStyle='#e7eefb';ctx.globalAlpha=0.15;ctx.beginPath();ctx.moveTo(x-14,y+5);ctx.lineTo(x-40+pan,y-6);ctx.lineTo(x-40+pan,y+16);ctx.closePath();ctx.fill();ctx.restore();
 }
 function skyPalette(w,night){
  if(w?.indoor)return ['#0b1423','#213351'];
  if(w?.id==='snow')return night?['#0b1326','#26375a']:['#9fb4cb','#dbe6f0'];
  if(w?.id==='rain'||w?.id==='heavy-rain')return night?['#08101d','#1c2a3d']:['#4f6278','#8b9aab'];
  if(night)return ['#061126','#173764'];
  if(w?.id==='heat')return ['#2b74ad','#f1b767'];
  if(w?.id==='cold')return ['#6a92c1','#d8e8f6'];
  return ['#1d5f9f','#7dbae6'];
 }
 function drawCampus(ctx,m,t,anim,sky){
  const host=m.host,team=host.team,c=host.colors;const style=hash(host.university+host.state)%4;const night=!!host.weather?.night||host.weather?.id==='indoor';
  // brick / stone campus blocks.
  const base=c.primary,trim=c.secondary;
  for(const side of [0,1]){
   const bx=side?330:0,s=side?-1:1;
   ctx.fillStyle=darken(base, night?0.45:0.12);ctx.fillRect(side?330:0,34,150,76);
   ctx.fillStyle=darken(base, night?0.58:0.25);ctx.fillRect(side?330:0,34,150,5);
   // roof styles
   if((style+side)%4===0){ctx.fillStyle=trim;ctx.fillRect(bx+(side?95:25),16,30,18);ctx.fillRect(bx+(side?103:33),8,14,8);}
   else if((style+side)%4===1){ctx.fillStyle=darken(base,0.35);ctx.fillRect(bx+(side?20:20),24,110,10);for(let i=0;i<4;i++)ctx.fillRect(bx+22+i*30,12,8,12);}
   else if((style+side)%4===2){ctx.fillStyle=trim;ctx.fillRect(bx+(side?110:10),22,30,12);ctx.fillStyle=darken(base,0.28);ctx.fillRect(bx+(side?122:22),6,6,16);}
   else{ctx.fillStyle=darken(base,0.35);ctx.fillRect(bx+(side?30:70),20,50,14);}
   // windows
   for(let row=0;row<4;row++)for(let col=0;col<10;col++){const wx=(side?336:6)+col*14,wy=42+row*10;const lit=prand(host.university+row+'-'+col+'-'+side)>0.46;ctx.fillStyle=lit?(night?'#ffd77a':'#b9d9ee'):darken(base,night?0.58:0.32);ctx.fillRect(wx,wy,5,6);ctx.fillStyle='rgba(0,0,0,0.25)';ctx.fillRect(wx+2,wy,1,6);}
   // campus banner
   ctx.fillStyle=trim;ctx.fillRect(side?352:40,79,58,9);ctx.fillStyle=textColorFor(trim);ctx.font='bold 6px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText((host.university||'CAMPUS').toUpperCase().slice(0,14),side?381:69,84);
   // trees
   ctx.fillStyle='#173826';ctx.fillRect(side?326:146,72,4,20);ctx.fillStyle=night?'#1c4630':'#2a6c43';ctx.fillRect(side?318:138,56,20,18);ctx.fillRect(side?322:142,50,12,8);
  }
  // sun or moon
  ctx.save();if(night){ctx.fillStyle='#e9edf7';ctx.fillRect(64,22,12,12);ctx.fillStyle=sky[1];ctx.fillRect(68,20,10,10);ctx.fillStyle='#dbe6ff';for(let i=0;i<12;i++){const sx=(i*97+23)%460+8,sy=(i*31+11)%50+8;if(anim&&Math.sin(t*1.5+i)>0.7)continue;ctx.fillRect(sx,sy,1,1);}}else{ctx.fillStyle=host.weather?.id==='heat'?'#ffe08a':'#fff2b0';ctx.fillRect(60,22,14,14);ctx.fillStyle=sky[0];ctx.globalAlpha=0.25;ctx.fillRect(52,29,30,2);ctx.fillRect(60,14,14,30);ctx.globalAlpha=1;}ctx.restore();
  // drifting pixel clouds
  const cloudCol=night?'#25344f':(host.weather?.id==='rain'||host.weather?.id==='snow'?'#cdd8e4':'#eaf3fb');
  for(let i=0;i<5;i++){const sp=2.2+i*0.7;const cx=((i*131+17+(anim?t*sp:0))%540)-30,cy=18+((i*19)%30);ctx.fillStyle=cloudCol;ctx.globalAlpha=host.weather?.id==='rain'?0.7:0.82;ctx.fillRect(Math.round(cx),cy,34,7);ctx.fillRect(Math.round(cx)+6,cy-5,20,6);ctx.fillRect(Math.round(cx)+14,cy-8,10,4);ctx.globalAlpha=1;}
 }
 function drawStadium(ctx,m,t,anim,sky){
  const host=m.host,team=host.team,g=m.featuredGame||m.gameOfWeek;
  // upper deck structure
  ctx.fillStyle='#0b1424';ctx.fillRect(0,90,480,76);ctx.fillStyle='#15243b';ctx.fillRect(0,90,480,4);
  for(let x=0;x<480;x+=24){ctx.fillStyle='#101d31';ctx.fillRect(x,92,2,72);ctx.fillStyle=host.colors.primary;if((x/24)%4===0)ctx.fillRect(x+5,92,14,3);}
  // seating rows
  for(let i=0;i<7;i++){ctx.fillStyle=i%2?'#172941':'#132238';ctx.fillRect(0,100+i*9,480,8);}
  // LED ribbon
  ctx.save();ctx.beginPath();ctx.rect(0,96,480,12);ctx.clip();ctx.fillStyle='#050d19';ctx.fillRect(0,96,480,12);ctx.fillStyle=host.colors.primary;ctx.fillRect(0,96,480,1);ctx.fillStyle='#ffd65a';ctx.font='bold 7px monospace';ctx.textAlign='left';ctx.textBaseline='middle';
  const led='WEEK '+m.week+'  •  '+host.university.toUpperCase()+'  •  '+(g?g.away.name.toUpperCase()+' AT '+g.home.name.toUpperCase():'COLLEGE GAMEDAY')+'  •  LIVE  •  ';
  let tw=320;try{tw=Math.max(180,ctx.measureText(led).width);}catch(_){}
  const off=anim?((t*25)%tw):0;for(let x=-off;x<480+tw;x+=tw)ctx.fillText(led,x,103);
  ctx.restore();
  // stadium light banks
  for(const side of [0,1]){
   const lx=side?426:28;ctx.fillStyle='#0b1322';ctx.fillRect(lx+10,44,4,58);ctx.fillRect(lx+2,44,20,3);
   for(let i=0;i<4;i++){for(let j=0;j<2;j++){ctx.fillStyle=(anim&&Math.sin(t*2.2+i+j)>-0.8)?'#fff4b8':'#c7b77c';ctx.fillRect(lx+2+i*5,39+j*4,4,3);}}
   if(anim){ctx.save();ctx.globalAlpha=0.09+Math.sin(t*1.4+side)*0.02;ctx.fillStyle='#fff7c8';ctx.beginPath();ctx.moveTo(lx+12,44);ctx.lineTo(side?360:120,158);ctx.lineTo(side?480:0,170);ctx.closePath();ctx.fill();ctx.restore();}
  }
  // big video board
  ctx.fillStyle='#050a13';ctx.fillRect(168,42,144,52);ctx.fillStyle='#263b5d';ctx.fillRect(168,42,144,3);ctx.fillStyle=host.colors.primary;ctx.fillRect(168,45,144,4);ctx.fillStyle=host.colors.secondary;ctx.fillRect(170,91,140,2);
  ctx.save();ctx.beginPath();ctx.rect(170,49,140,42);ctx.clip();ctx.fillStyle='#081426';ctx.fillRect(170,49,140,42);
  const segId=playback.currentSegId,step=playback.currentStep;
  if(segId==='opening'){
   ctx.fillStyle='rgba(255,211,92,0.12)';ctx.fillRect(170,49,140,42);ctx.fillStyle=host.colors.primary;ctx.fillRect(170,49,140,4);
   ctx.fillStyle='#ffffff';ctx.font='bold 12px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('COLLEGE GAMEDAY',240,65);ctx.fillStyle='#ffd65a';ctx.font='bold 7px monospace';ctx.fillText('LIVE FROM',240,76);ctx.fillStyle='#ffffff';ctx.font='bold 8px monospace';ctx.fillText(host.university.toUpperCase().slice(0,22),240,85);
  }else if(segId==='headgear'&&playback.headgearRevealed&&m.headgear){
   const team=m.headgear.team;drawHelmet(ctx,team,196,54,32);drawLogo(ctx,team,236,53,26);ctx.fillStyle='#ffd65a';ctx.font='bold 7px monospace';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText('HEADGEAR PICK',236,84);ctx.fillStyle='#ffffff';ctx.font='bold 9px monospace';ctx.fillText(team.abbr,270,72);
  }else if(segId==='predictions'&&step&&(step.kind==='prediction-pick'||step.kind==='prediction-rapid')){
   const pred=predictionFor(step);if(pred){const pick=step.kind==='prediction-pick'?pred.picks.find(p=>p.analystId===step.analystId):null;const team=pick?pick.pickTeam:pred.consensusTeam;drawLogo(ctx,team,178,53,28);ctx.fillStyle='#ffd65a';ctx.font='bold 7px monospace';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(step.kind==='prediction-pick'?'ANALYST PICK':'RAPID FIRE',211,57);ctx.fillStyle='#ffffff';ctx.font='bold 10px monospace';ctx.fillText(team.abbr+' '+team.name.toUpperCase().slice(0,10),211,69);ctx.fillStyle='#dbe8fb';ctx.font='bold 7px monospace';ctx.fillText(pred.game.away.abbr+' '+pred.avgAway+' - '+pred.avgHome+' '+pred.game.home.abbr,211,82);}
  }else{
   ctx.fillStyle=host.colors.primary;ctx.fillRect(170,49,140,3);ctx.fillStyle='#ffd65a';ctx.font='bold 8px monospace';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText('GAMEDAY LIVE',178,61);ctx.fillStyle='#ffffff';ctx.font='bold 10px monospace';ctx.fillText((currentSeg()?.short||'SHOW')+' • WEEK '+m.week,178,74);ctx.fillStyle='#bcd2f2';ctx.font='bold 7px monospace';ctx.fillText((m.era?.label||'')+' • '+networkLabel(),178,85);
  }
  // board scan lines
  ctx.fillStyle='rgba(4,9,18,0.28)';for(let y=50;y<92;y+=3)ctx.fillRect(170,y,140,1);
  ctx.restore();
  // crowd
  const fans=ensureCrowd(m);const mood=playback.crowdMood||0;for(const fan of fans)drawFan(ctx,fan,t,anim,mood);
  // school flags waved above the crowd by a few students
  for(const fx of [62,152,336,420]){const team=hash(host.university+fx)%5===0&&g?g.away:host.team;const c=team.colors||host.colors;const sway=anim?Math.sin(t*3.6+fx)*3:0;ctx.fillStyle='#cbd5e4';ctx.fillRect(fx,96,1,22);ctx.fillStyle=c.primary;ctx.fillRect(fx+1,97+Math.round(sway),15,8);ctx.fillStyle=c.secondary;ctx.fillRect(fx+4,99+Math.round(sway),7,4);ctx.fillStyle='#fff';ctx.fillRect(fx+7,101+Math.round(sway),2,2);}
 }
 function drawDesk(ctx,m,t,anim){
  const host=m.host,c=host.colors;const ink=c.onPrimary||'#fff';
  // desk surface and lip
  ctx.fillStyle='#111a2a';ctx.fillRect(38,193,404,6);ctx.fillStyle='#33445f';ctx.fillRect(38,193,404,1);ctx.fillStyle='#1c2a40';ctx.fillRect(44,199,392,7);
  // desk front panels
  ctx.fillStyle='#081120';ctx.fillRect(28,206,424,48);
  ctx.fillStyle=c.primary;ctx.fillRect(46,214,388,32);ctx.fillStyle=darken(c.primary,0.22);ctx.fillRect(46,238,388,8);
  // side panels
  ctx.fillStyle='#10203a';ctx.fillRect(24,212,24,36);ctx.fillRect(432,212,24,36);ctx.fillStyle='#f0cc82';ctx.fillRect(34,218,4,24);ctx.fillRect(442,218,4,24);
  // center wordmark plate
  ctx.fillStyle=darken(c.primary,0.35);ctx.fillRect(72,210,336,4);ctx.fillStyle=c.secondary;ctx.fillRect(72,240,336,2);
  ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 14px monospace';ctx.fillText('COLLEGE GAMEDAY',240,225);
  ctx.fillStyle=ink;ctx.globalAlpha=0.88;ctx.font='bold 7px monospace';ctx.fillText('LIVE  •  WEEK '+m.week+'  •  '+host.university.toUpperCase().slice(0,24)+'  •  '+m.year,240,236);ctx.globalAlpha=1;
  // original CG shield
  drawCrest(ctx,{colors:{primary:c.secondary,secondary:c.primary},crest:'CG'},52,212,24);
  // animated LED strip under lip
  const LED=12;const colors=['#f0cc82',c.primary,'#1b3152',c.secondary];const offset=anim?Math.floor(t*9):0;
  for(let i=0;i<34;i++){const col=colors[(i+offset)%colors.length];ctx.fillStyle=col;ctx.fillRect(48+i*11,202,8,3);}
  // host and away helmet icons on desk front corners
  const g=m.featuredGame||m.gameOfWeek;if(g){drawHelmet(ctx,g.away,86,241,18);drawHelmet(ctx,g.home,378,241,18);}
  // floor
  ctx.fillStyle='#050912';ctx.fillRect(0,254,480,16);ctx.fillStyle=c.primary;ctx.globalAlpha=0.45;ctx.fillRect(0,255,480,2);ctx.globalAlpha=1;for(let x=0;x<480;x+=22){ctx.fillStyle=(x/22)%2?'#0d1a2e':'#091120';ctx.fillRect(x,258,18,10);}
 }
 function drawSet(ctx,m,t,now,anim){
  const host=m.host;const night=!!host.weather?.night||host.weather?.id==='indoor';const sky=skyPalette(host.weather,night);
  // sky bands
  const bands=12;for(let i=0;i<bands;i++){ctx.fillStyle=i<bands/2?sky[0]:sky[1];ctx.globalAlpha=0.55+0.45*(i/bands);ctx.fillRect(0,i*10,480,11);}ctx.globalAlpha=1;
  if(host.weather?.indoor){ctx.fillStyle='#121f35';ctx.fillRect(0,0,480,270);ctx.fillStyle='#1a2c49';for(let x=0;x<480;x+=40)ctx.fillRect(x,0,2,180);}
  drawCampus(ctx,m,t,anim,sky);
  drawStadium(ctx,m,t,anim,sky);
  // mascots in the background
  const g=m.featuredGame||m.gameOfWeek;const hostMascot=host.team;const awayMascot=g&&g.away&&g.away.uid!==host.team.uid?g.away:null;const mood=playback.crowdMood||0;
  drawMascot(ctx,hostMascot,22,102,t,mood,anim,true);
  if(awayMascot)drawMascot(ctx,awayMascot,458,104,t,mood<0?-0.4:-0.1,anim,false);
  drawCamera(ctx,48,150,anim?Math.sin(t*1.3)*8:0,t);drawCamera(ctx,432,150,anim?Math.sin(t*1.1+1)*8:0,t);
  // desk chairs and analysts
  const step=playback.currentStep;const talkingId=playback.speaking&&Date.now()<playback.speaking.until?playback.speaking.analystId:null;
  const hgTeam=m.headgear&&(playback.segmentIndex===segIndexById('headgear'))?m.headgear.team:null;
  const state={t,anim,mood,activeAnalyst:playback.activeAnalyst,talkingId,stepKind:step?.kind||'talk',rexHeadgear:hgTeam};
  for(let i=0;i<ANALYSTS.length;i++)drawAnalyst(ctx,m,ANALYSTS[i],i,ANALYST_X[i],132,t,anim,state);
  drawDesk(ctx,m,t,anim);
 }
 function drawScreenFx(ctx,m,t,now,anim){
  const host=m.host,w=host.weather||{};
  // weather particles over the whole frame
  if(!w.indoor){
   const count=(QUALITY[settings.animations]||QUALITY.full).particles;
   if(w.id==='rain'||w.id==='heavy-rain'){
    const n=w.id==='heavy-rain'?count*1.4:count;ctx.strokeStyle='rgba(185,215,255,0.48)';ctx.lineWidth=1;
    for(let i=0;i<n;i++){const speed=anim?190+((i*17)%90):0;const y=((i*47+(anim?now*0.001*speed:0))%290)-10;const x=((i*83+13-(anim?now*0.001*speed*0.25:0))%500+500)%500;ctx.beginPath();ctx.moveTo(Math.round(x),Math.round(y));ctx.lineTo(Math.round(x-3),Math.round(y+8));ctx.stroke();}
   }else if(w.id==='snow'){
    ctx.fillStyle='rgba(245,250,255,0.85)';for(let i=0;i<count;i++){const sx=((i*71+Math.sin((anim?t:0)+i)*14)%480+480)%480;const sy=((i*43+(anim?t*(24+(i%4)*7):0))%270);ctx.fillRect(Math.round(sx),Math.round(sy),i%3===0?2:1,i%3===0?2:1);}
   }else if(w.id==='wind'){
    ctx.fillStyle='rgba(210,230,250,0.2)';for(let i=0;i<count/3;i++){const sx=((i*97+(anim?t*70:0))%520)-20;const sy=((i*53)%220)+20;ctx.fillRect(Math.round(sx),Math.round(sy),18,1);ctx.fillRect(Math.round(sx)+8,Math.round(sy)+3,10,1);}
   }
  }
  // confetti and flash on headgear reveal / big picks
  const remaining=(playback.confettiUntil||0)-now;
  if(remaining>0&&settings.animations!=='off'){
   const elapsed=4500-remaining;const colors=['#ffd35c',host.colors.primary,host.colors.secondary,'#ffffff','#7dd3fc','#ff8a4c'];
   for(let i=0;i<72;i++){const seed=hash('confetti'+i+'|'+(playback.confettiSeed||0));const vx=(prand(seed+'x')-0.5)*190;const x=240+vx*(elapsed/1000)+Math.sin(elapsed/260+i)*11;const y=-8+((prand(seed+'y')*160+elapsed*(0.11+prand(seed+'s')*0.12))%(300));ctx.fillStyle=colors[i%colors.length];ctx.fillRect(Math.round(x),Math.round(y),i%4===0?4:3,i%2===0?2:3);}
  }
  const flash=(playback.flashUntil||0)-now;
  if(flash>0&&settings.animations!=='off'){ctx.fillStyle='rgba(255,247,214,'+(Math.min(1,flash/380)*0.32)+')';ctx.fillRect(0,0,480,270);}
 }
 function drawFrame(){
  if(!ui||!ui.ctx||!playback?.model)return;
  const ctx=ui.ctx;const anim=settings.animations!=='off';const now=Date.now();const t=anim?(now-playback.animStart)/1000:0;
  try{
   ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.clearRect(0,0,480,270);
   const cam=playback.camera;ctx.save();ctx.scale(cam.zoom,cam.zoom);ctx.translate(-cam.x,-cam.y);drawSet(ctx,playback.model,t,now,anim);ctx.restore();
   ctx.save();drawScreenFx(ctx,playback.model,t,now,anim);ctx.restore();
  }catch(_){}
 }

function syncHeadgearLine(){const m=playback?.model;if(!m?.headgear)return;const seg=m.plan?.segments?.headgear?.steps||[];const st=seg.find(x=>x.kind==='headgear-reveal')||seg[0];if(st&&st.text)m.headgear.line=st.text;}
 function renderTicker(){
  if(!ui?.ticker||!playback?.model)return;const m=playback.model;const items=(m.ticker&&m.ticker.length)?m.ticker:['WEEK '+m.week+' • '+m.host.university];
  const text=items.join('   •   ');ui.ticker.replaceChildren();const a=el('span');a.textContent=text;const b=el('span');b.textContent=text;if(settings.animations==='off')b.style.display='none';ui.ticker.append(a,b);
 }
 function requestDraw(){if(playback)playback.forceDraw=true;}
 function toast(message){
  if(!ui?.toast)return;ui.toast.textContent=message;ui.toast.classList.add('show');if(toastTimer){try{root.clearTimeout?.(toastTimer);}catch(_){}}if(typeof root.setTimeout==='function')toastTimer=root.setTimeout(()=>{if(ui?.toast)ui.toast.classList.remove('show');toastTimer=null;},2600);
 }
 function updateTransport(){
  if(!ui||!playback)return;const p=playback,m=p.model;if(ui.pause){ui.pause.textContent=p.paused?'PLAY':'PAUSE';ui.pause.setAttribute('aria-label',p.paused?'Play show':'Pause show');ui.pause.classList.toggle('primary',!p.paused);ui.pause.setAttribute('aria-pressed',String(p.paused));}
  if(ui.segcount)ui.segcount.textContent='WEEK '+m.week+' • SEG '+(p.segmentIndex+1)+'/'+SHOW_SEGMENTS.length+' • '+(p.paused?'PAUSED':(p.drawer?'MENU':(settings.auto?'AUTO':'MANUAL')));
  if(ui.progress){const seg=currentPlanSeg();ui.progress.style.width=(clamp(p.segElapsed/Math.max(1,p.segmentDuration||seg.duration||1),0,1)*100).toFixed(1)+'%';}
 }
 function triggerWipe(title){
  if(!ui?.wipe)return;
  if(settings.animations==='off'){ui.wipe.classList.remove('go');return;}
  if(ui.wipeText)ui.wipeText.textContent=title||'';ui.wipe.classList.remove('go');
  try{void ui.wipe.offsetWidth;}catch(_){}
  ui.wipe.classList.add('go');
  if(wipeTimer){try{root.clearTimeout?.(wipeTimer);}catch(_){}}
  if(typeof root.setTimeout==='function')wipeTimer=root.setTimeout(()=>{if(ui?.wipe)ui.wipe.classList.remove('go');wipeTimer=null;},460);
 }
 function focusCamera(analystId,zoom,y){
  const idx=ANALYSTS.findIndex(a=>a.id===analystId);const ax=ANALYST_X[idx>=0?idx:2];const vw=480/zoom,vh=270/zoom;
  return {zoom:clamp(zoom,1,3),x:clamp(ax-vw/2,0,480-vw),y:clamp(y==null?80:y,0,270-vh)};
 }
 function cameraTargetFor(p){
  const segId=p.currentSegId||'opening',step=p.currentStep;
  if(segId==='opening'){const prog=clamp(p.segElapsed/Math.max(1,p.segmentDuration||9000),0,1);return {zoom:1.28-0.16*prog,x:Math.max(0,70*(1-prog)),y:0};}
  if(segId==='welcome')return {zoom:1.07,x:0,y:6};
  if(segId==='headgear'){
   if(step?.kind==='headgear-reveal')return focusCamera('rex',2.2,84);
   if(step?.kind==='headgear-celebrate')return {zoom:1.25,x:42,y:26};
   return {zoom:1.08,x:0,y:8};
  }
  if(segId==='predictions'){
   if(step?.kind==='prediction-pick')return focusCamera(step.analystId,2.05,92);
   if(step?.kind==='prediction-rapid')return focusCamera(step.speaker,1.5,66);
   return {zoom:1.08,x:0,y:8};
  }
  if(step?.speaker&&ANALYST_MAP[step.speaker])return focusCamera(step.speaker,1.32,22);
  return {zoom:1.04,x:0,y:8};
 }
 function updateCamera(dt){
  const p=playback;if(!p)return;const target=cameraTargetFor(p);const c=p.camera||(p.camera={x:0,y:0,zoom:1});
  if(settings.animations==='off'){c.x=target.x;c.y=target.y;c.zoom=target.zoom;return;}
  const k=clamp(1-Math.exp(-dt/160),0,1);c.x+=(target.x-c.x)*k;c.y+=(target.y-c.y)*k;c.zoom+=(target.zoom-c.zoom)*k;
 }
 function applyStep(index,opts){
  const p=playback;if(!p)return;const steps=p.steps||[];const step=steps[index];if(!step)return;
  opts=opts||{};p.stepIndex=index;p.currentStep=step;p.activeAnalyst=step.speaker&&ANALYST_MAP[step.speaker]?step.speaker:null;p.line=step.text||'';
  const now=Date.now();
  if(!opts.silent){
   const key=(p.currentSegId||'')+'|'+index;
   p.spokenKey=key;speak(step.speaker,step.text);if(step.text)rememberLine(step.speaker,step.text);
  }
  if(step.kind==='prediction-pick'){
   const pred=predictionFor(step);const pick=pred?.picks.find(x=>x.analystId===step.analystId);const homeUid=pred?.game?.homeUid;
   const positive=pick&&homeUid!=null?pick.pickUid===homeUid:true;
   p.playedPickKeys=p.playedPickKeys||{};p.playedPickKeys[step.gameId+'|'+step.analystId]=true;
   p.crowdMood=positive?0.95:-0.82;p.flashUntil=now+260;sfx(positive?'cheer':'boo');
  }else if(step.kind==='prediction-rapid'){p.crowdMood=0.32;sfx('pick');}
  else if(step.kind==='headgear-intro'){p.headgearRevealed=false;p.crowdMood=0.12;sfx('whoosh');}
  else if(step.kind==='headgear-reveal'){p.headgearRevealed=true;p.crowdMood=1;p.confettiUntil=now+4800;p.confettiSeed=(p.confettiSeed||0)+1;p.flashUntil=now+430;sfx('reveal');}
  else if(step.kind==='headgear-celebrate'){p.headgearRevealed=true;p.crowdMood=0.78;sfx('cheer');}
  else if(step.kind==='headgear-none'||step.kind==='prediction-empty'||step.kind==='prediction-intro'||step.kind==='empty'){p.headgearRevealed=false;}
  if(p.currentSegId==='predictions')p.predictionComplete=index>=(steps.length-1);else p.predictionComplete=false;
  renderLower(step);renderPickCard();renderSide();updateTransport();requestDraw();
 }
 function onSegmentEnd(){
  const p=playback;if(!p)return;
  if(p.segmentIndex>=SHOW_SEGMENTS.length-1){p.paused=true;p.segElapsed=p.segmentDuration;cancelSpeech();updateTransport();requestDraw();return;}
  if(settings.auto){enterSegment(p.segmentIndex+1,{play:true});}
  else{p.paused=true;p.segElapsed=p.segmentDuration;cancelSpeech();updateTransport();toast('Segment complete. Press SKIP to continue.');requestDraw();}
 }
 function enterSegment(index,opts){
  if(!playback)return;const p=playback;opts=opts||{};
  const idx=clamp(index,0,SHOW_SEGMENTS.length-1);
  cancelSpeech();
  p.segmentIndex=idx;p.currentSegId=SHOW_SEGMENTS[idx].id;const plan=p.model.plan.segments[p.currentSegId]||{steps:[],duration:4000};
  p.steps=plan.steps||[];p.segmentDuration=plan.duration||4000;p.segElapsed=0;p.stepIndex=-1;p.currentStep=null;p.activeAnalyst=null;p.spokenKey='';p.headgearRevealed=false;p.predictionComplete=false;p.confettiUntil=0;p.flashUntil=0;p.drawer=null;
  if(ui){if(ui.drawer){ui.drawer.hidden=true;ui.drawer.replaceChildren();}}
  if(opts.play!=null)p.paused=!opts.play;
  p.camera=cameraTargetFor(p);
  if(p.steps.length)applyStep(0,{silent:p.paused});else{renderSide();clearPickCard();}
  renderStageChrome();triggerWipe(plan.title||SHOW_SEGMENTS[idx].title);rememberWatched(p.model,p.currentSegId);updateTransport();p.frameTime=null;requestDraw();if(settings.audio&&SHOW_SEGMENTS[idx].id==='closing'&&opts.play!==false)sfx('theme');
 }
 function startShow(index){
  if(!playback||playback.stopped)return;
  cancelSpeech();if(ui?.drawer){ui.drawer.hidden=true;ui.drawer.replaceChildren();}playback.drawer=null;playback.animStart=Date.now();playback.stopped=false;syncHeadgearLine();
  enterSegment(clamp(index||0,0,SHOW_SEGMENTS.length-1),{play:true});startLoop();if(settings.audio){audioStart();sfx('theme');}
 }
 function jumpToSegment(index,play){
  if(!playback)return;enterSegment(index,{play:play!==false});
 }
 function skipSegment(dir){
  if(!playback)return;const next=clamp(playback.segmentIndex+Number(dir||0),0,SHOW_SEGMENTS.length-1);if(next===playback.segmentIndex)return;enterSegment(next,{play:true});
 }
 function togglePause(){
  if(!playback)return;const p=playback;
  if(p.paused){
   if(p.segElapsed>=p.segmentDuration-1&&p.segmentIndex<SHOW_SEGMENTS.length-1){enterSegment(p.segmentIndex+1,{play:true});return;}
   if(p.segElapsed>=p.segmentDuration-1&&p.segmentIndex===SHOW_SEGMENTS.length-1){enterSegment(p.segmentIndex,{play:true});return;}
   p.paused=false;p.frameTime=null;
   if(p.currentStep&&p.currentStep.text){const key=(p.currentSegId||'')+'|'+p.stepIndex;p.spokenKey=key;speak(p.currentStep.speaker,p.currentStep.text);}
   updateTransport();requestDraw();
  }else{p.paused=true;cancelSpeech();updateTransport();requestDraw();}
 }
 function revealNextStep(){
  if(!playback)return;const p=playback,steps=p.steps||[],next=p.stepIndex+1;if(next<0||next>=steps.length)return;
  p.paused=false;p.frameTime=null;p.segElapsed=steps[next].at;applyStep(next,{});updateTransport();requestDraw();
 }
 function scheduleLoopFrame(fn){
  if(!playback)return;if(typeof root.requestAnimationFrame==='function'){playback.raf=root.requestAnimationFrame(fn);}
  else if(typeof root.setTimeout==='function'){playback.timer=root.setTimeout(fn,33);}
 }
 function stopLoop(){
  if(!playback)return;
  if(playback.raf!=null&&typeof root.cancelAnimationFrame==='function'){try{root.cancelAnimationFrame(playback.raf);}catch(_){}}
  if(playback.timer!=null&&typeof root.clearTimeout==='function'){try{root.clearTimeout(playback.timer);}catch(_){}}
  playback.raf=null;playback.timer=null;
 }
 function startLoop(){
  if(!playback)return;stopLoop();
  const frame=()=>{if(!playback||playback.stopped)return;playback.raf=null;playback.timer=null;updatePlayback();if(playback&&!playback.stopped)scheduleLoopFrame(frame);};
  playback.lastDraw=0;scheduleLoopFrame(frame);
 }
 function updatePlayback(){
  if(!playback||playback.stopped)return;const p=playback,now=Date.now();
  if(p.frameTime==null)p.frameTime=now;const dt=Math.min(750,Math.max(0,now-p.frameTime));p.frameTime=now;
  updateCamera(dt);
  if(!p.paused&&!p.drawer){
   p.segElapsed+=dt;
   const steps=p.steps||[];let idx=0;for(let i=0;i<steps.length;i++){if(steps[i].at<=p.segElapsed)idx=i;else break;}
   if(idx!==p.stepIndex)applyStep(idx,{});
   if(p.segElapsed>=p.segmentDuration)onSegmentEnd();
  }
  if(p.crowdMood){const decay=dt/1700;if(p.crowdMood>0)p.crowdMood=Math.max(0,p.crowdMood-decay);else p.crowdMood=Math.min(0,p.crowdMood+decay);}
  if(p.speaking&&now>p.speaking.until)p.speaking=null;
  if(ui?.progress){const seg=currentPlanSeg();ui.progress.style.width=(clamp(p.segElapsed/Math.max(1,p.segmentDuration||seg.duration||1),0,1)*100).toFixed(1)+'%';}
  const q=QUALITY[settings.animations]||QUALITY.full;
  if(q.fps===0){if(p.forceDraw){p.forceDraw=false;drawFrame();}}
  else if(p.forceDraw||now-(p.lastDraw||0)>=1000/q.fps){p.lastDraw=now;p.forceDraw=false;drawFrame();}
 }
 function applyPresentationSettings(){
  if(!ui)return;const d=ui.dialog;d.classList.toggle('rbgd-lite',settings.animations==='lite');d.classList.toggle('rbgd-noanim',settings.animations==='off');
  if(playback)playback.animStart=Date.now();
  audioVolume();
  if(settings.audio){if(playback)audioStart();}else audioStop();
  if(!settings.voice)cancelSpeech();
  if(ui.pause)ui.pause.disabled=!playback;
  if(playback){renderTicker();updateTransport();requestDraw();}
 }
 function newPlayback(model){
  const plan=model.plan.segments.opening||{steps:[],duration:4000};
  return {model,segmentIndex:0,currentSegId:'opening',segElapsed:0,segmentDuration:plan.duration||4000,steps:plan.steps||[],stepIndex:-1,currentStep:null,activeAnalyst:null,speaking:null,speechUtter:null,spokenKey:'',line:'',paused:false,camera:{x:0,y:0,zoom:1},frameTime:null,lastDraw:0,raf:null,timer:null,animStart:Date.now(),stopped:false,drawer:null,drawerTab:'featured',drawerQuery:'',drawerWeek:'',drawerPage:0,drawerSelectedId:null,featureOverrideId:model.featuredOverride?model.featuredGame?.id:null,headgearUserPick:model.headgear?.userPickUid??null,headgearRevealed:false,crowdMood:0,confettiUntil:0,confettiSeed:0,flashUntil:0,forceDraw:true,crowdCache:null,crowdCacheKey:'',memKey:model.memKey,predictionComplete:false,playedPickKeys:{},metaUpgrade:false};
 }
 function drawEmptyCanvas(){
  if(!ui?.ctx)return;const ctx=ui.ctx;
  try{
   ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;
   ctx.fillStyle='#071120';ctx.fillRect(0,0,480,270);
   for(let i=0;i<9;i++){ctx.fillStyle=i%2?'#0a182c':'#0c1c33';ctx.fillRect(0,86+i*20,480,20);}
   ctx.fillStyle='rgba(8,20,38,0.72)';ctx.fillRect(0,0,480,86);ctx.fillStyle='#0b1830';ctx.fillRect(0,246,480,24);
   ctx.fillStyle='#ffd65a';ctx.fillRect(0,0,480,3);ctx.fillRect(0,267,480,3);ctx.fillStyle='#1b3a63';ctx.fillRect(0,78,480,2);ctx.fillRect(0,244,480,2);
   // original pixel set: desk silhouette and spotlight
   ctx.fillStyle='rgba(255,214,90,0.08)';ctx.beginPath();ctx.moveTo(240,82);ctx.lineTo(360,206);ctx.lineTo(120,206);ctx.closePath();ctx.fill();
   drawCrest(ctx,{colors:{primary:'#ffd65a',secondary:'#0b1424'},crest:'CG'},214,76,52);
   ctx.fillStyle='#ffd65a';ctx.font='bold 15px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('COLLEGE GAMEDAY',240,150);
   ctx.fillStyle='#ffffff';ctx.font='bold 11px monospace';ctx.fillText('NO ACTIVE MATCHUP',240,170);
   ctx.fillStyle='#bcd2f2';ctx.font='bold 7px monospace';ctx.fillText('LOAD A COLLEGE COACH MODE SAVE OR OPEN AN EXHIBITION PREVIEW',240,190);ctx.fillText('THEN LAUNCH GAMEDAY TO AIR THIS WEEK’S SHOW',240,201);
   ctx.fillStyle='#ffd65a';ctx.font='bold 7px monospace';ctx.fillText('COACH MODE  •  EXHIBITION PREVIEWS  •  14 SEGMENTS  •  WEEKLY HOST CAMPUS',240,258);
  }catch(_){}
 }
 function renderEmptyShow(){
  if(!ui)return;ui.side.replaceChildren();
  drawEmptyCanvas();
  for(const id of ['rbgd-prev','rbgd-next','rbgd-games-btn','rbgd-notes-btn','rbgd-segments-btn']){const b=byId(id);if(b)b.disabled=true;}const head=el('div','rbgd-side-head');head.append(el('div','rbgd-side-kicker','COLLEGE GAMEDAY • WEEKLY PREGAME SHOW'),el('h2',null,'NO ACTIVE MATCHUP'));
  const note=el('div','rbgd-empty','Start or load a College Coach Mode save, or open a stadium preview exhibition matchup, to air this week’s show. The broadcast reads your schedule, records, rosters, rankings and previous picks without changing them.');
  const facts=factsGrid([['TO AIR A SHOW','Load a College Coach Mode save'],['EXHIBITION','Open a stadium preview matchup'],['SEGMENTS','14 animated segments'],['GAME SELECTOR','Featured, Top 25, Rivalries, Conference, My Team, All Games']]);
  ui.side.append(head,note,facts);
  if(ui.loc)ui.loc.textContent='COLLEGE GAMEDAY • COLLEGE FOOTBALL PREGAME SHOW';if(ui.network)ui.network.textContent=networkLabel();if(ui.hostbadge)ui.hostbadge.replaceChildren();if(ui.segchip)ui.segchip.replaceChildren();if(ui.pickcard)ui.pickcard.hidden=true;if(ui.lower)ui.lower.classList.remove('show');if(ui.ticker){ui.ticker.replaceChildren();const sp=el('span');sp.textContent='LOAD A COLLEGE COACH MODE SAVE OR OPEN AN EXHIBITION PREVIEW TO AIR THIS WEEK’S SHOW   •   COLLEGE GAMEDAY   •   ORIGINAL PIXEL PREGAME SHOW';ui.ticker.append(sp);}if(ui.pause)ui.pause.disabled=true;if(ui.progress)ui.progress.style.width='0%';
 }
 let closing=false;
 function refresh(){
  if(!root.document)return null;const o=root.document.getElementById('rbgcd-overlay');if(!o)return null;
  if(ui&&playback){renderStageChrome();renderSide();if(playback.drawer)renderDrawer();requestDraw();}
  return o;
 }
 function show(options){
  if(playback&&ui&&ui.dialog?.open)return true;
  injectCSS();if(!root.document?.body)return false;
  const opts=options&&typeof options==='object'?options:{};
  const master=safeCall(()=>root.RBC27?.master?.(),null);
  const side=safeCall(()=>root.RBECoachDashboard?.coachSide?.(),null);
  const coach=!!master&&!!master.gmlco_mode&&!master.rbHS&&!Number(master.gmlqb_mode)&&!safeCall(()=>root.global?.gmlexhibition,false)&&!safeCall(()=>root.global?.rbCollegeExhibition,false)&&!safeCall(()=>root.RBC27?.online?.(),false)&&(side==='college'||(!root.RBECoachDashboard&&Number(master.gmlweek)>0&&Number(master.gmlmyteam_id)>=0));
  const manualMatch=safeCall(()=>currentMatchup(),null);
  let model=null;
  if(coach){try{model=buildShowData({featureGameId:opts.featureGameId||undefined,week:opts.week});}catch(_){model=null;}}
  if(!model&&manualMatch){try{model=buildShowData({matchup:manualMatch,master:coach?master:null,forceManual:true,week:opts.week});}catch(_){model=null;}}
  const o=buildUI();
  if(!model){
   renderEmptyShow();
   if(!o.open){try{o.showModal();}catch(_){close();return false;}}
   try{o.querySelector('#rbgd-close')?.focus?.();}catch(_){}
   return true;
  }
  playback=newPlayback(model);
  rememberWeek(model);
  applyTheme();renderStageChrome();updateTransport();
  if(!o.open){try{o.showModal();}catch(_){close();return false;}}
  if(ui&&ui.pause)ui.pause.disabled=false;
  startShow(0);
  if(ui&&ui.drawer){ui.drawer.addEventListener('pointerdown',e=>e.stopPropagation());}
  if(pageHideHandler)root.removeEventListener?.('pagehide',pageHideHandler);
  pageHideHandler=()=>close();
  if(typeof root.addEventListener==='function')root.addEventListener('pagehide',pageHideHandler);
  try{ui?.pause?.focus?.();}catch(_){}
  if(!metaCache.loaded){loadTeamRegistry(()=>{if(!playback||!ui||playback.metaUpgrade)return;try{const next=finalizeModel(buildShowBase({featureGameId:playback.featureOverrideId||undefined}));if(!next)return;const segIdx=playback.segmentIndex;playback.metaUpgrade=true;playback.model=next;playback.memKey=next.memKey;playback.headgearUserPick=next.headgear?.userPickUid||null;applyTheme();renderStageChrome();enterSegment(segIdx,{play:!playback.paused});}catch(_){}});}
  else playback.metaUpgrade=true;
  return true;
 }
 function close(){
  if(closing)return;closing=true;
  cancelSpeech();stopLoop();audioStop();
  if(wipeTimer){try{root.clearTimeout?.(wipeTimer);}catch(_){}wipeTimer=null;}if(toastTimer){try{root.clearTimeout?.(toastTimer);}catch(_){}toastTimer=null;}
  if(playback)playback.stopped=true;
  const dialog=(ui&&ui.dialog)||root.document?.getElementById('rbgcd-overlay');
  ui=null;playback=null;
  if(dialog){try{if(dialog.open)dialog.close();}catch(_){}try{dialog.remove?.();}catch(_){}}
  if(pageHideHandler){try{root.removeEventListener?.('pagehide',pageHideHandler);}catch(_){}pageHideHandler=null;}
  closing=false;
 }
 function toggle(){
  const o=root.document?.getElementById('rbgcd-overlay');if(o&&o.open)close();else return show();
 }
 function showData(options){
  const opts=options&&typeof options==='object'?options:{};
  if(opts.forceManual||opts.matchup){return finalizeModel(buildShowBase({...opts,forceManual:!!opts.matchup||!!opts.forceManual}));}
  return buildShowData(opts);
 }
 root.RBUCollegeGameDay={segments:()=>SEGMENTS.slice(),showSegments:()=>SHOW_SEGMENTS.map(x=>({...x})),setMatchup,currentMatchup,validate,add,remove,list,clear,show,close,toggle,refresh,showData,settings:getSettings,setSettings,rememberWeek,analysts:()=>ANALYSTS.map(a=>({id:a.id,name:a.name,full:a.full,role:a.role,tag:a.tag}))};
})(window);
