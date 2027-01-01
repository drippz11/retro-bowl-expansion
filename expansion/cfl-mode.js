/* CFL MODE: the nine Canadian clubs in West and East divisions, an 18 week
 * season, division playoffs and the Grey Cup. Matches use Canadian rules on the
 * field: 110 yards, three downs, 12 a side and single points.
 * Saved in this browser under 'rbc27-cfl'. CFL identities use 2026 season snapshots. */
(function () {
 // Player names and numbers from the roster sections of
 // https://en.wikipedia.org/wiki/2026_<club>_season (BC_Lions, Calgary_Stampeders,
 // Edmonton_Elks, Saskatchewan_Roughriders, Winnipeg_Blue_Bombers,
 // Hamilton_Tiger-Cats, Toronto_Argonauts, Ottawa_Redblacks, Montreal_Alouettes).
 // Depth order and ratings are game estimates. Club codes are stable across saves.
 const canadianPlayers = {
  CBCL: {
    QB: [[12, "Nathan Rourke"], [14, "Chris Oladokun"], [19, "Kaidon Salter"]],
    WR: [[83, "Stanley Berryhill III"], [86, "Jevon Cottoy"], [4, "Keon Hatcher Sr."], [84, "Jermaine Jackson"], [88, "Hergy Mayala"], [18, "Justin McInnis"], [82, "Kieran Poissant"]],
    RB: [[20, "James Butler"], [34, "Zander Horvath"], [36, "Jacob Bond"], [45, "Riley Pickett"]],
    OL: [[51, "Michael Couture"], [54, "Andrew Peirson"], [61, "George Una"], [67, "Tyran Walker-Hunt"], [64, "Kory Woodruff"], [59, "Brandon Yates"]],
    DL: [[90, "Mathieu Betts"], [40, "Tibo Debaillie"], [48, "Hayden Harris"], [95, "Tomasi Laulile"], [93, "Lorenzo Mauldin IV"], [49, "Shaun Peterson Jr."], [2, "Casey Sayles"], [94, "Matt Spatny"], [99, "Jonah Tavai"]],
    LB: [[35, "Woodly Appolon"], [46, "Ben Hladik"], [31, "Adam Konar"], [32, "Maxime Rouyer"], [53, "Darnell Sankey"], [50, "Wesley Steiner"]],
    DB: [[29, "Cristophe Beaulieu"], [0, "Robert Carter Jr."], [33, "Jackson Findlay"], [13, "Pierre Kemeni"], [21, "Ronald Kent Jr."], [6, "T. J. Lee III"], [23, "Stantley Thomas-Oliver III"], [9, "Deontai Williams Sr."]],
    LS: [[41, "Cam Foran"]],
    P: [[17, "Carl Meyer"]],
    K: [[10, "Sean Whyte"]]
  },
  CCGY: {
    QB: [[3, "Vernon Adams"], [12, "Josh Love"], [19, "Quincy Vaughn"]],
    WR: [[89, "Ajou Ajou"], [14, "Clark Barnes"], [87, "Erik Brooks"], [4, "Tevin Jones"], [82, "Jesulayomi Ojutalayo"], [85, "Jalen Philpot"]],
    RB: [[34, "Tyreik McAllister"], [28, "Ludovick Choquette"], [20, "Deonta McMahon"]],
    OL: [[61, "William Barnes"], [66, "Bryce Bell"], [60, "D'Antne Demery"], [57, "Chris Fortin"], [52, "Preston Nichols"], [65, "Christy Nkanu"], [59, "Matthew Stokman"]],
    DL: [[90, "Miles Brown"], [1, "Clarence Hicks"], [96, "Jaylon Hutchings"], [47, "George Idoko"], [91, "Collin Kornelson"], [7, "Folarin Orimolade"], [77, "Kelon Thomas"], [93, "Charles Wiley"]],
    LB: [[51, "Kelechi Anyalebechi"], [36, "Terrence Ganyi"], [8, "Marquel Lee"], [42, "Micah Teitz"]],
    DB: [[33, "Zy Alexander"], [45, "Lance Boykin"], [21, "Bailey Devine-Scott"], [25, "Jaydon Grant"], [31, "Anton Haie"], [44, "Anthony Johnson"], [24, "Ashton Miller-Melancon"], [6, "Derrick Moncrief"], [27, "Godfrey Onyeka"], [23, "Jacob Taylor"], [9, "Damon Webb"]],
    LS: [[43, "Jason MacGougan"]],
    K: [[30, "René Paredes"]],
    P: [[15, "Mark Vassett"]]
  },
  CEDM: {
    QB: [[7, "Cody Fajardo"], [19, "Eloa Latendresse-Regimbald"], [8, "Taylor Powell"]],
    RB: [[5, "Justin Rankin"], [34, "Isaiah Knight"], [24, "ShunDerrick Powell"], [44, "Skyler Griffith"]],
    WR: [[18, "Joshua Cephus"], [80, "Carter Kettyle"], [3, "Austin Mack"], [17, "Joe Robustelli"], [82, "Montrell Washington"]],
    OL: [[53, "Brendan Bordner"], [66, "Joe Cooper"], [61, "Arvin Hosseini"], [59, "Nash Jones"], [65, "Mark Korte"], [68, "Jordan Murray"], [64, "Carter O'Donnell"], [63, "Chris Pashula"], [60, "Spencer Walsh"], [67, "Coulter Woodmansey"]],
    DL: [[79, "Carmine Bastone"], [91, "Jared Brinkman"], [2, "Malik Carney"], [99, "Silas Hubert"], [96, "Richard Jibunor"], [97, "Gavin Meyer"], [40, "Robbie Smith"], [42, "Noah Taylor"]],
    LB: [[48, "Nick Anderson"], [45, "Dariel Djabome"], [50, "Joel Dublanko"], [37, "Isiah King"], [38, "Eteva Mauga-Clements"], [43, "Brock Mogensen"], [49, "Justin Pace"]],
    DB: [[23, "Tyshon Blackburn"], [30, "Tyrell Ford"], [25, "Chelen Garnes"], [13, "Kordell Jackson"], [32, "Leonard Johnson"], [33, "Jaaron Joseph"], [20, "Kenny Logan Jr."], [9, "Royce Metchie"], [41, "Terez Reid"], [29, "J. J. Ross"], [16, "Benjamin Sangmuah"]],
    K: [[26, "Vincent Blanchard"]],
    LS: [[52, "Luke Burton-Krahn"], [35, "Bradley Hladik"]],
    P: [[10, "Jake Julien"]]
  },
  CSSK: {
    QB: [[7, "Trevor Harris"], [14, "Jack Coan"], [17, "Tommy Stevens"]],
    WR: [[18, "Dhel Duncan-Busby"], [19, "Samuel Emilus"], [88, "Johnny Johnson III"], [3, "KeeSean Johnson"], [89, "Kian Schaffer-Baker"], [86, "Mathew Sexton"], [87, "Daniel Wiebe"]],
    RB: [[45, "A. J. Ouellette"], [30, "Thomas Bertrand-Hudon"]],
    OL: [[66, "Jacob Brammer"], [62, "Payton Collins"], [63, "Logan Ferland"], [67, "Zack Fry"], [52, "Jermarcus Hardrick"], [65, "Daniel Johnson"]],
    DL: [[95, "Devin Adams"], [58, "Habakkuk Baldonado"], [98, "Desmond Evans"], [93, "Benoit Marion"], [42, "Mike Rose"], [96, "Ali Saad"], [99, "Caleb Sanders"], [9, "James Vaughters"]],
    LB: [[48, "David Gbenda"], [46, "Justin Herdman-Reed"], [47, "Aubrey Miller Jr."], [35, "Seyi Oladipo"], [28, "Melique Straker"], [6, "Jameer Thurman"], [33, "Ryder Varga"], [2, "Josh Woods"]],
    DB: [[4, "Malcolm Bell"], [27, "James Burgess Jr."], [26, "Tevaughn Campbell"], [31, "Jonathan Edouard"], [20, "Kerfalla Exumé"], [22, "DaMarcus Fields"], [21, "Jaxon Ford"], [8, "Marcus Sayles"]],
    P: [[91, "Oscar Chapman"]],
    LS: [[37, "Mike Benson"]],
    K: [[12, "Brett Lauther"]]
  },
  CWPG: {
    QB: [[8, "Zach Collaros"], [4, "Dru Brown"], [9, "Bryce Perkins"]],
    WR: [[86, "Kevens Clercius"], [10, "Nic Demski"], [83, "Tommy Nield"], [17, "Dorian Singer"], [12, "Tim White"], [80, "Ontaria Wilson"]],
    TE: [[87, "Dante Daniels"]],
    RB: [[20, "Brady Oliveira"], [25, "Michael Chris-Ike"]],
    OL: [[55, "Jarell Broxton"], [66, "Stanley Bryant"], [65, "Asotui Eli"], [64, "Tyler Elsbury"], [53, "Patrick Neufeld"], [61, "Gabe Wallace"]],
    DL: [[94, "Jake Ceresna"], [93, "Michael Fletcher"], [35, "Thiadric Hansen"], [5, "Willie Jefferson"], [44, "Kydran Jenkins"], [99, "Cameron Lawson"], [45, "David Reese"], [96, "Tanner Schmekel"]],
    LB: [[52, "Charles-Elliot Bouliane"], [47, "Tanner Cadwallader"], [33, "Tony Jones"], [48, "Lane Novak"], [34, "Connor Shay"], [19, "Kyrie Wilson"]],
    DB: [[32, "Michael Griffin II"], [21, "Nick Hallett"], [31, "Evan Holm"], [16, "Jake Kelly"], [6, "Redha Kramdi"], [2, "Jonathan Moxey"], [1, "Deatrick Nichols"], [7, "Ethan Stuart"], [23, "Trey Vaval"], [24, "Major Williams"]],
    K: [[14, "Sergio Castillo"]],
    LS: [[42, "Ian Leroux"]],
    P: [[18, "Jamieson Sheahan"]]
  },
  CHAM: {
    QB: [[5, "Tre Ford"], [16, "Jake Dolegala"], [4, "Cameron Peters"]],
    WR: [[87, "Jaelen Gill"], [14, "Kurleigh Gittens Jr."], [89, "Kenny Lawler"], [7, "Myron Mitchell"], [85, "Kiondré Smith"], [88, "Tyler Ternowski"], [11, "Isaiah Wooden"]],
    RB: [[37, "Larry Rountree III"], [27, "Johnny Augustine"], [44, "Daniel Bell"], [34, "Ante Milanovic-Litre"]],
    OL: [[53, "Jonathan Denis"], [66, "Liam Dobson"], [61, "Nathaniel Dumoulin Duguay"], [56, "Trevor Reid"], [57, "Brandon Revenberg"], [54, "Brayden Swartout"], [50, "Jakub Szott"]],
    DL: [[45, "Mitchell Agude"], [0, "Isaiah Bagnah"], [79, "De'Jon Benton"], [96, "Charbel Dabire"], [47, "Owen Hubert"], [22, "Mario Kendricks Jr."], [46, "Philip Ossai"], [77, "Brian Ugwu"]],
    LB: [[36, "Ryan Baker"], [32, "Jordan Crook"], [38, "Braxton Hill"], [48, "Wynton McManis"]],
    DB: [[20, "Devodric Bynum"], [23, "Devynn Cromwell"], [30, "Stavros Katsantonis"], [29, "Jake Nitychoruk"], [24, "Robert Panabaker"], [1, "Reggie Stubblefield"], [25, "Destin Talbert"], [6, "Zamari Walton"], [3, "Quavian White"]],
    K: [[33, "Marc Liegghio"]],
    P: [[31, "Nik Constantinou"]],
    LS: [[58, "Gordon Whyte"]]
  },
  CTOR: {
    QB: [[12, "Chad Kelly"], [4, "Nick Arbuckle"], [5, "Tucker Horn"]],
    WR: [[86, "Damonte Coxie"], [3, "Janarion Grant"], [82, "Tyler Kahmann"], [10, "Kevin Mital"], [15, "Makai Polk"], [81, "Tristan Ready"], [83, "David Ungerer"]],
    RB: [[38, "Cam Porter"], [21, "Isaiah Smith"], [45, "Jack Cassar"], [41, "Sebastian Parsalidis"]],
    OL: [[68, "Desmond Bland"], [62, "Ryan Hunter"], [67, "Chris Kolankowski"], [52, "Peter Nicastro"], [69, "Kendall Randolph"], [64, "Dakoda Shepley"], [56, "Frank Vreugdenhil"]],
    DL: [[97, "Dewayne Hendrix"], [99, "Ralph Holley"], [98, "Da'Marcus Johnson"], [95, "Jonathan Kongbo"], [42, "Shawn Lemon"], [92, "Paris Shand"], [91, "Soane Toia"]],
    LB: [[35, "Isaac Darkangelo"], [26, "Brian Harelimana"], [49, "Jordan Herdman-Reed"], [46, "Vi Jones"], [40, "Darius McKenzie"], [33, "Alexander Teubner"]],
    DB: [[1, "DaShaun Amos"], [34, "Bubba Bolden"], [28, "James Ceasar"], [37, "Dathan Hickey"], [23, "Benjie Franklin"], [9, "Louis-Philippe Gauthier"], [24, "Ethan John"], [6, "Adarius Pickett"]],
    P: [[14, "James Burnip"]],
    LS: [[47, "Adam Guillemette"]],
    K: [[70, "Lirim Hajrullahu"]]
  },
  COTT: {
    QB: [[13, "Jake Maier"], [17, "Bryson Barnes"], [3, "McLeod Bethel-Thompson"]],
    WR: [[7, "Ayden Eberhardt"], [2, "Justin Hardy"], [82, "Ethan Jordan"], [85, "Cade McDonald"], [83, "Kalil Pimpleton"], [81, "Keelan White"]],
    RB: [[25, "Daniel Adeboboye"], [34, "Mario Anderson"], [30, "Emeric Boutin"], [45, "Anthony Gosselin"], [89, "Jevoni Robinson"]],
    OL: [[63, "Zach Barlev"], [64, "Dino Boyd"], [61, "Drew Desjarlais"], [65, "Alassane Diouf"], [51, "Sean McEwen"], [54, "Julian Pearl"], [68, "Giordano Vaccaro"]],
    DL: [[95, "Amani Bledsoe"], [29, "Jessie Evans"], [76, "Kyron Johnson"], [90, "Cleyon Laing"], [94, "Charlie Parks"], [97, "Jelani Stafford"], [44, "Luiji Vilain"]],
    LB: [[0, "A. J. Allen"], [43, "Michael Brodrique"], [36, "Aaron Casey"], [19, "Lucas Cormier"], [1, "Nyles Morgan"], [32, "Kyahva Tezino"]],
    DB: [[20, "Alonzo Addae"], [27, "King Ambers"], [10, "Kahzir Brown"], [15, "Eric Cumberbatch"], [4, "Ahmari Harvey"], [23, "Scott Hutter"], [16, "Dionté Ruffin"], [28, "Sage Ryan"]],
    K: [[18, "Paul Geelen"]],
    P: [[33, "Noah Gettman"]],
    LS: [[59, "Lucus Spencer"]]
  },
  CMTL: {
    QB: [[10, "Davis Alexander"], [16, "Dustin Crum"], [18, "Caleb Evans"]],
    WR: [[82, "Kaseem Ferdinand"], [11, "Rohan Jones"], [83, "Mekhi Mews"], [6, "Tyson Philpot"], [4, "Charleston Rambo"], [85, "Tyler Snead"], [17, "Cole Spieker"], [89, "Jerreth Sterns"]],
    RB: [[8, "Stevie Scott III"], [39, "David Dallaire"], [38, "Jacob Mason"]],
    OL: [[62, "Nick Callender"], [65, "Sage Doxtater"], [59, "Cyrille Hogan-Saindon"], [54, "Justin Lawrence"], [66, "Pier-Olivier Lestage"], [52, "Tiger Shanks"], [68, "Donny Ventrelli"]],
    DL: [[91, "Isaac Adeyemi-Berglund"], [97, "Joshua Archibald"], [25, "Julian Howsare"], [94, "Mustafa Johnson"], [96, "Lwal Uguak"], [95, "Daniel Wise"], [98, "Dylan Wynn"]],
    LB: [[2, "Micah Awe"], [26, "Tyrice Beverette"], [9, "Geoffrey Cantin-Arku"], [34, "Alexandre Gagné"], [41, "Riley MacLeod"]],
    DB: [[23, "Nate Beauchemin"], [20, "Lorenzo Burns"], [21, "Don Callis"], [48, "Kabion Ento"], [1, "Robert Kennedy"], [22, "Shakespeare Louis"], [12, "Najee Murray"], [0, "Jonathan Sutherland"], [37, "Wesley Sutton"]],
    LS: [[50, "Louis-Philippe Bourassa"]],
    K: [[19, "José Maltos Díaz"]],
    P: [[36, "Joseph Zema"]]
  }
 };
 function league(canadian) {
  const label = canadian ? 'CFL' : 'UFL';
  'use strict';
  var KEY = canadian ? 'rbc27-cfl' : 'rbe-ufl', BASE = canadian ? 930000 : 920000, WEEKS = canadian ? 18 : 14, WEST = canadian ? 5 : 4;
  function club(name, mascot, code, primary, secondary, helmet, pants) {
    return { name: name, mascot: mascot, code: code, primary: primary, secondary: secondary, helmet: helmet, pants: pants };
  }
  // West first (0-4), then East (5-8).
  var CLUBS = canadian ? [
    club('BC', 'Lions', 'CBCL', 'f15a22', '101418', 'f15a22', 'ffffff'),
    club('Calgary', 'Stampeders', 'CCGY', 'c8102e', 'ffffff', 'c8102e', 'ffffff'),
    club('Edmonton', 'Elks', 'CEDM', '1f5b3a', 'f2b61f', '1f5b3a', 'f2b61f'),
    club('Saskatchewan', 'Roughriders', 'CSSK', '00694e', 'ffffff', '00694e', 'ffffff'),
    club('Winnipeg', 'Blue Bombers', 'CWPG', '17325c', 'b9975b', '17325c', 'b9975b'),
    club('Hamilton', 'Tiger-Cats', 'CHAM', '101418', 'ffb81c', '101418', 'ffb81c'),
    club('Toronto', 'Argonauts', 'CTOR', '14284b', '6cace4', '14284b', 'ffffff'),
    club('Ottawa', 'Redblacks', 'COTT', 'a6192e', '101418', '101418', '101418'),
    club('Montreal', 'Alouettes', 'CMTL', '7a1f35', '1d3c6e', '7a1f35', 'ffffff')
  ] : [
    club('Dallas','Renegades','UDAL','469bc2','171921','171921','ffffff'),
    club('Houston','Gamblers','UHOU','c8102e','101418','101418','ffffff'),
    club('St. Louis','Battlehawks','USTL','163e82','a6b0b8','163e82','a6b0b8'),
    club('Birmingham','Stallions','UBHM','aa182c','c7a252','c7a252','ffffff'),
    club('Columbus','Aviators','UCOL','14284b','ef6330','14284b','ffffff'),
    club('DC','Defenders','UDC','c8102e','ffffff','ffffff','ffffff'),
    club('Louisville','Kings','ULOU','473677','c7a252','473677','ffffff'),
    club('Orlando','Storm','UORL','183753','56bbdc','183753','ffffff')
  ];
  var FIRST = 'Aaron Andre Brady Bryce Caleb Cam Darius Devin Eli Evan Grant Isaiah Jaden Jalen Jordan Josh Kyle Logan Malik Marcus Mason Micah Noah Quentin Reggie Trent Trey Tyler Xavier Zach'.split(' ');
  var LAST = 'Adams Banks Bell Brooks Carter Coleman Cruz Dawson Ellis Fields Foster Gaines Greer Hayes Holland Jennings Lambert Mayfield Mercer Monroe Nash Okafor Parrish Porter Reyes Rhodes Sampson Sutton Tate Vance Walker Whitfield Woods York'.split(' ');
  var state = null, screen = null, view = 'hub', busy = false, note = '', page = null;
  var slot = KEY, me = null, leave = null;
  // Coach Mode and each career player keep separate saves.
  function load(key) {
    slot = key; state = null;
    try { state = JSON.parse(localStorage.getItem(slot) || 'null'); } catch (e) {}
    if (state) applyCanadianPlayers(state);
  }
  function applyCanadianPlayers(s) {
    if (!canadian || s.cflRosterVersion || !Array.isArray(s.teams) ||
        !CLUBS.every((_, i) => Array.isArray(s.teams[i]) && s.teams[i].length)) return;
    s.teams = s.teams.map(function (team, id) {
      if (!CLUBS[id]) return [];
      const pools = {};
      for (const [pos, rows] of Object.entries(canadianPlayers[CLUBS[id].code])) pools[pos] = rows.slice();
      // Reserve the engine's starting slots before assigning any substitutes.
      // Slotbacks fill TE, and the core splits linebackers and defensive backs.
      const slots = 'QB RB WR WR WR TE OL OL OL OL OL DL DL DL DL OLB OLB MLB DB DB S S K P'.split(' ');
      const available = team.slice().sort((a,b) => b.ovr - a.ovr);
      const ordered = [];
      for (const pos of slots) {
        const i = available.findIndex(p => p.pos === pos);
        if (i >= 0) ordered.push(available.splice(i,1)[0]);
      }
      const assigned = new Map();
      for (const p of ordered.concat(available)) {
        if (s.me && id === s.user && p.id === s.me.id) { assigned.set(p,p); continue; }
        const group = ({OLB:'LB',MLB:'LB',S:'DB',CB:'DB'})[p.pos] || p.pos;
        const row = pools[group]?.shift() || (group === 'TE' && pools.WR.shift()) ||
          (group === 'OL' && pools.LS.shift());
        if (!row) continue;
        const q = {...p, name:row[1], number:row[0], jersey:row[0]};
        delete q.last;
        delete q.nflPotential;
        assigned.set(p,q);
      }
      return team.filter(p => assigned.has(p)).map(p => assigned.get(p));
    });
    s.cflRosterVersion = 2026;
  }
  load(KEY);
  // Your career player takes over the starting spot at his position.
  function join(s, user) {
    var pos = { LB: 'OLB', CB: 'DB' }[me.pos] || me.pos, roster = s.teams[user];
    var spot = roster.filter(function (p) { return p.pos === pos; }).sort(function (a, b) { return b.ovr - a.ovr; })[0];
    if (!spot) throw Error('No roster spot for ' + me.pos);
    spot.name = me.name; spot.ovr = me.ovr; spot.age = me.age;
    s.rbDepthChart = { club: user, ids: [spot.id] };
    s.me = { id: spot.id, name: me.name, pos: me.pos, games: 0, stats: {} };
  }
  function tally(lines) {
    var line = lines && lines.get(state.me.id);
    state.me.games++;
    Object.keys(line || {}).forEach(function (k) { state.me.stats[k] = (state.me.stats[k] || 0) + line[k]; });
  }
  // A week you skip still counts: your player gets a line that fits his
  // position, his rating and how many points his club scored.
  function simLine(points) {
    var m = state.me, q = Math.max(0.6, Math.min(1.3, 1 + (m.ovr - 75) / 50));
    var roll = function (lo, hi) { return Math.round((lo + Math.random() * (hi - lo)) * q); };
    var tds = Math.floor(points / 7), some = function (share) {
      for (var i = 0, n = 0; i < tds; i++) if (Math.random() < share) n++;
      return n;
    };
    var pos = m.pos, line = {};
    if (pos === 'QB') {
      var att = 24 + rnd(15);
      line = { attempts: att, complete: Math.min(att, Math.round(att * Math.min(0.78, 0.52 * q + Math.random() * 0.16))),
        yards: roll(160, 300), touchdowns: some(0.7), int: Math.random() < 0.55 / q ? 1 + rnd(2) : 0 };
    } else if (pos === 'RB') line = { rush_yards: roll(30, 105), rush_touchdowns: some(0.3), yards: roll(0, 35) };
    else if (pos === 'WR' || pos === 'TE') {
      var catches = roll(2, pos === 'WR' ? 8 : 6);
      line = { complete: catches, yards: catches * (8 + rnd(8)), touchdowns: Math.min(catches, some(pos === 'WR' ? 0.3 : 0.2)) };
    } else if (pos !== 'K' && pos !== 'OL') line = { tackles: roll(pos === 'LB' ? 4 : 1, pos === 'LB' ? 10 : 6),
      sacks: Math.random() < (pos === 'DL' ? 0.4 : pos === 'LB' ? 0.25 : 0.05) * q ? 1 : 0,
      int: Math.random() < (pos === 'DB' || pos === 'S' ? 0.15 : 0.04) * q ? 1 : 0 };
    return line;
  }
  function statLine() {
    var m = state.me, s = m.stats, n = function (k) { return Math.round(s[k] || 0); };
    var parts = m.pos === 'QB' ? [n('complete') + '/' + n('attempts'), n('yards') + ' YDS', n('touchdowns') + ' TD', n('int') + ' INT']
      : m.pos === 'RB' ? [n('rush_yards') + ' RUSH YDS', n('rush_touchdowns') + ' TD', n('yards') + ' REC YDS']
      : m.pos === 'WR' || m.pos === 'TE' ? [n('complete') + ' CATCHES', n('yards') + ' YDS', n('touchdowns') + ' TD']
      : [n('tackles') + ' TKL', n('sacks') + ' SACKS', n('int') + ' INT'];
    if (m.pos === 'K' || m.pos === 'OL') parts = [];
    return [m.name.toUpperCase(), m.pos, m.games + ' GP'].concat(parts).join('  ');
  }

  function core() { return window.RBC27FranchiseCore; }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function save() {
    try { localStorage.setItem(slot, JSON.stringify(state)); return true; }
    catch (e) { note = 'COULD NOT SAVE: STORAGE IS FULL'; return false; }
  }

  // ---- league ----
  // Two full round robins of nine clubs: 18 weeks, 16 games and two byes each.
  function schedule() {
    var ring = CLUBS.map((_, i) => i).sort(function () { return Math.random() - 0.5; }), first = [];
    if (ring.length % 2) ring.push(-1);
    for (var r = 0; r < ring.length - 1; r++) {
      var games = [];
      for (var i = 0; i < ring.length / 2; i++) {
        var a = ring[i], b = ring[ring.length - 1 - i], flip = (r + i) % 2;
        if (a >= 0 && b >= 0) games.push({ home: flip ? b : a, away: flip ? a : b, h: null, a: null });
      }
      first.push(games);
      ring.splice(1, 0, ring.pop());
    }
    return first.concat(first.map(function (week) {
      return week.map(function (g) { return { home: g.away, away: g.home, h: null, a: null }; });
    }));
  }
  function division(id) { return id < WEST ? 0 : 1; }
  function standing(d) { return table().filter(function (r) { return division(r.id) === d; }); }
  async function create(user) {
    var C = core();
    await C.ensureRosters();
    // Retain the core slot IDs and scale ratings for alternate leagues.
    var s = C.create(user, 'Coach', Date.now() >>> 0);
    var used = {};
    s.teams = s.teams.map(function (roster, id) {
      if (id >= CLUBS.length) return [];
      return roster.map(function (p) {
        if (canadian) return {...p, ovr: Math.max(55, Math.min(86, p.ovr - 8)), years: 9};
        var first, last;
        do { first = FIRST[rnd(FIRST.length)]; last = LAST[rnd(LAST.length)]; } while (used[first + last] && Object.keys(used).length < 900);
        used[first + last] = 1;
        var q = Object.assign({}, p, { name: first + ' ' + last, ovr: Math.max(55, Math.min(86, p.ovr - 8 + rnd(5) - 2)), years: 9 });
        delete q.last; delete q.nflPotential;
        return q;
      });
    });
    s.market = []; s.weeks = schedule(); s.week = 1; s.year = 1; s.champs = [];
    applyCanadianPlayers(s);
    if (me) join(s, user);
    state = s;
    return save();
  }
  function table() {
    var rows = CLUBS.map(function (_, id) { return { id: id, w: 0, l: 0, t: 0, pf: 0, pa: 0 }; });
    state.weeks.slice(0, WEEKS).forEach(function (games) {
      games.forEach(function (g) {
        if (g.h === null) return;
        [[g.home, g.h, g.a], [g.away, g.a, g.h]].forEach(function (x) {
          var r = rows[x[0]];
          r.pf += x[1]; r.pa += x[2];
          r[x[1] > x[2] ? 'w' : x[1] < x[2] ? 'l' : 't']++;
        });
      });
    });
    return rows.sort(function (p, q) { return (q.w * 2 + q.t) - (p.w * 2 + p.t) || (q.pf - q.pa) - (p.pf - p.pa) || q.pf - p.pf; });
  }
  // The franchise renderer uses NFL indices. Expose identities only during play.
  let liveFixture = null;
  function scoreboard(game) {
    if (!liveFixture || !game) return game;
    const side = club => ({...club, color:club.primary,
      code:({CBCL:'BC',CCGY:'CGY',CEDM:'EDM',CSSK:'SSK',CWPG:'WPG',CHAM:'HAM',CTOR:'TOR',COTT:'OTT',CMTL:'MTL',UDAL:'DAL',UHOU:'HOU',USTL:'STL',UBHM:'BHM',UCOL:'COL',UDC:'DC',ULOU:'LOU',UORL:'ORL'})[club.code]});
    return {...game, away:side(liveFixture.away), home:side(liveFixture.home), scorebug:label.toLowerCase()};
  }
  function myGame() {
    var games = state.weeks[state.week - 1];
    return games && games.find(function (g) { return g.home === state.user || g.away === state.user; }) || null;
  }
  function simulate(g) {
    var C = core(), h = C.teamRatings(state, g.home), a = C.teamRatings(state, g.away);
    function points(off, def) { return Math.max(0, Math.round(19 + (off - def) * 3 + (Math.random() - 0.5) * 24)); }
    g.h = points(h[0], a[1]) + 2; g.a = points(a[0], h[1]);
    if (g.h === g.a) g[rnd(2) ? 'h' : 'a'] += 2;   // overtime: no ties
  }
  // Finish the week: play out the rest, then set up what comes next.
  function advance(score) {
    var games = state.weeks[state.week - 1], mine = myGame(), playoffs = state.week > WEEKS;
    games.forEach(function (g) {
      if (g === mine && score) { g.a = score[0]; g.h = score[1]; } else simulate(g);
      if (playoffs && g.h === g.a) g[rnd(2) ? 'h' : 'a'] += 3;
    });
    if (!score && mine && state.me) tally(new Map([[state.me.id, simLine(mine.home === state.user ? mine.h : mine.a)]]));
    var won = function (g) { return g.h > g.a ? g.home : g.away; };
    var game = function (home, away) { return { home: home, away: away, h: null, a: null }; };
    if (state.week === WEEKS) {
      // Division semifinals: second hosts third.
      state.seeds = [0, 1].map(function (d) { return standing(d).slice(0, 3).map(function (r) { return r.id; }); });
      state.weeks.push(state.seeds.map(function (s) { return game(s[1], s[2]); }));
    } else if (state.week === WEEKS + 1) {
      state.weeks.push(state.seeds.map(function (s, d) { return game(s[0], won(games[d])); }));
    } else if (state.week === WEEKS + 2) {
      state.weeks.push([game(won(games[0]), won(games[1]))]);
    } else if (state.week === WEEKS + 3) {
      state.champs.push({ year: state.year, team: won(games[0]) });
      state.phase = 'over';
      save();
      return;
    }
    state.week++;
    save();
  }
  function newSeason() {
    state.teams.forEach(function (roster) {
      roster.forEach(function (p) { p.age++; p.ovr = Math.max(55, Math.min(90, p.ovr + rnd(5) - 2)); });
    });
    state.year++; state.week = 1; state.phase = 'season'; state.weeks = schedule();
    save();
  }
  function play() {
    var match = window.RBC27FranchiseMatch;
    if (busy || !match || !myGame()) return;
    busy = true; note = '';
    if (screen) screen.style.display = 'none';
    // The match wants GameMaker colour order (blue, green, red).
    var bgr = function (h) { return h.slice(4) + h.slice(2, 4) + h.slice(0, 2); };
    var clubs = CLUBS.map(function (c) {
      return Object.assign({}, c, { primary: bgr(c.primary), secondary: bgr(c.secondary), helmet: bgr(c.helmet), pants: bgr(c.pants) });
    });
    // The home screen sits over the game; put it away for the match.
    if (window.RBC27Home) window.RBC27Home.close();
    var fixture = myGame();
    var options = { ufl: true, cfl: canadian, leagueArt: {
      home: identity(fixture.home), away: identity(fixture.away)
    } };
    if (state.me && me) {
      options.career = { id: state.me.id, fields: me.fields };
      window.RBC27LeaguePos = me.pos;   // you control only your position
    }
    liveFixture = options.leagueArt;
    function finish(score, error, lines) {
      liveFixture = null;
      busy = false; window.RBC27LeaguePos = null;
      if (score) {
        if (state.me) tally(lines);
        advance(score);
        note = 'FINAL SCORE SAVED';
      } else note = String(error || 'MATCH NOT PLAYED').toUpperCase();
      if (window.RBC27Home) window.RBC27Home.open();
      if (screen) { screen.style.display = 'flex'; view = 'hub'; draw(); }
    }
    try {
      const result = match.play(state, clubs, finish, options);
      if (result?.catch) result.catch(err => { if (busy) finish(null,err); });
    } catch(err) { if (busy) finish(null,err); else throw err; }
  }

  // ---- screen ----
  // Laid out like the NFL franchise hub: club colour, stars by the title,
  // the week timeline, framed standings and a row of buttons along the bottom.
  var logos = {};
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function identity(id) {
    var c = CLUBS[id];
    return { code: c.code, uid: BASE + id, name: c.name, mascot: c.mascot, primary: '#' + c.primary, secondary: '#' + c.secondary };
  }
  function logo(id, x, y, w, h) {
    var art = window.RBC27HighSchoolFields, url = window.RBC27Logos?.url?.(identity(id)) || logos[id];
    if (!url && art) url = logos[id] = art.menuLogoUrl(identity(id));
    return url ? '<img alt="" src="' + url + '" style="' + window.RBC27UI.at(x, y, w, h) + ';object-fit:contain;image-rendering:pixelated">' : '';
  }
  function text(x, y, w, s, size, extra) {
    var UI = window.RBC27UI;
    return '<div style="' + UI.at(x, y, w, 12) + ';font-size:' + UI.gp(size || 8) + ';white-space:nowrap;overflow:hidden;' + (extra || '') + '">' + esc(s) + '</div>';
  }
  var mid = 'text-align:center';
  function frame(title, x, y, w, h) {
    var UI = window.RBC27UI;
    return '<div class="rbc-ui-frame" style="' + UI.at(x, y, w, h) + '"><div class="rbc-ui-ft"><span style="font-size:' + UI.gp(7) + '">' + esc(title) + '</span></div></div>';
  }
  function box(label, x, y, w, h, left) {
    var UI = window.RBC27UI;
    return '<div class="rbc-ui-frame" style="' + UI.at(x, y, w, h) + ';filter:drop-shadow(0 ' + UI.gp(2) + ' 0 #606060)"></div>' +
      '<div style="' + UI.at(x, y - 4, w, 9) + ';display:flex;justify-content:' + (left ? 'flex-start;padding-left:' + UI.gp(8) : 'center') + ';white-space:nowrap">' +
      '<span style="background:var(--rbc-ui-fill,#0b3069);padding:0 ' + UI.gp(3) + '">' + esc(label) + '</span></div>';
  }
  function btn(label, act, x, y, w, h, size) {
    var UI = window.RBC27UI;
    return UI.button(label, { attrs: { 'data-act': act, style: UI.at(x, y, w, h) + ';font-size:' + UI.gp(size || 8) } });
  }
  function stars(x, y, w, n, side) {
    var UI = window.RBC27UI, full = Math.floor(n / 2), h = '';
    for (var i = 0; i < full; i++) h += '<b>★</b>';
    if (n % 2) h += '<b class="h">★</b>';
    return '<div style="' + UI.at(x, y, w, 12) + ';' + mid + '"><span class="rbc-ui-stars ' + side + '">' + h + '</span></div>';
  }
  function title(word) {
    var UI = window.RBC27UI;
    var d = UI.gp(1), n = UI.gp(-1), edge = 'text-shadow:' + d + ' 0 #101010,' + n + ' 0 #101010,0 ' + d + ' #101010,0 ' + n + ' #101010';
    var row = function (x, colors) {
      return colors.map(function (col, i) {
        return '<div style="' + UI.at(x + i * 18, 4, 18, 22) + ';font-size:' + UI.gp(23) + ';line-height:1;color:' + col + ';text-align:center;' + edge + '">★</div>';
      }).join('');
    };
    return UI.header(word) + row(112, ['#c8102e', '#ffffff', '#5b74c9']) + row(314, ['#5b74c9', '#ffffff', '#c8102e']);
  }
  function pill(x, w, label) {
    var UI = window.RBC27UI;
    return '<div class="rbc-ui-panel rbc-ui-pill" style="' + UI.at(x, 8, w, 16) + ';min-width:0">' + esc(label) + '</div>';
  }
  var full = function (id) { return CLUBS[id].name + ' ' + CLUBS[id].mascot; };
  function record(id) {
    var r = table().find(function (q) { return q.id === id; });
    return r.w + '-' + r.l + (r.t ? '-' + r.t : '');
  }
  function lum(hex) { var n = parseInt(hex, 16); return (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255; }
  // Secondary colour, unless white text or the white markers would vanish on it.
  function accent() { var c = CLUBS[state.user].secondary; return lum(c) > 0.85 ? '#969aa2' : '#' + c; }
  function weekName(n) { return n === WEEKS + 1 ? 'SEMIFINAL' : n === WEEKS + 2 ? 'DIV. FINAL' : n >= WEEKS + 3 ? (canadian ? 'GREY CUP' : 'UFL FINAL') : 'WEEK ' + n; }
  // Previous, current and next week on the grey schedule band.
  function timeline() {
    var UI = window.RBC27UI, band = accent();
    var h = '<div style="' + UI.at(0, 36, 480, 72) + ';background:' + band + ';box-shadow:0 0 0 100vmax ' + band + ';clip-path:inset(0 -100vmax)"></div>';
    var shade = 'text-shadow:' + UI.gp(.8) + ' ' + UI.gp(.8) + ' 0 #222';
    var weeks = [state.week - 1, state.week, state.week + 1];
    if (state.phase === 'over') weeks = [state.week - 1, state.week];
    var from = state.week > 1 ? 48 : 240, to = state.phase === 'over' || state.week >= WEEKS + 3 ? 240 : 480;
    h += '<div style="' + UI.at(from, 86, to - from, 2) + ';background:#fff;box-shadow:0 ' + UI.gp(2) + ' 0 #444"></div>';
    weeks.forEach(function (n, i) {
      var x = 48 + i * 192, games = state.weeks[n - 1];
      var g = games && games.find(function (q) { return q.home === state.user || q.away === state.user; });
      if (n < 1 || (n > WEEKS + 3)) return;
      var line = !g ? (n <= WEEKS ? 'BYE WEEK' : games ? 'NOT PLAYING' : 'TO BE DECIDED') : '';
      if (g) {
        var home = g.home === state.user;
        line = (home ? 'vs ' : 'at ') + CLUBS[home ? g.away : g.home].name.toUpperCase();
        if (g.h !== null) {
          var us = home ? g.h : g.a, them = home ? g.a : g.h;
          h += text(x - 60, 96, 120, (us > them ? 'W ' : us < them ? 'L ' : 'T ') + us + '-' + them, 7, mid + ';' + shade);
        }
      }
      h += text(x - 90, 46, 180, weekName(n), 8, mid + ';' + shade) + text(x - 95, 63, 190, line, 7, mid + ';' + shade) +
        '<div style="' + UI.at(x - 12, 81, 24, 12) + ';background:' + (n === state.week && state.phase !== 'over' ? '#ffda64' : '#fff') +
        ';border-radius:50%;box-shadow:0 ' + UI.gp(2) + ' 0 #444"></div>';
    });
    return h;
  }
  function hub() {
    var UI = window.RBC27UI, game = myGame(), over = state.phase === 'over', gold = '#ffda64';
    var h = title(label) + pill(8, 52, record(state.user)) + pill(420, 52, 'Y' + state.year) + timeline();
    if (over) h += text(20, 99, 440, 'CHAMPIONS · ' + full(state.champs[state.champs.length - 1].team), 8, mid + ';color:' + gold);
    else if (state.week > WEEKS) h += text(20, 96, 440, game ? (state.week > WEEKS + 2 ? (canadian ? 'THE GREY CUP' : 'UFL FINAL') : 'PLAYOFFS') : 'NOT PLAYING THIS WEEK', 8, mid + ';color:' + gold);
    // Standings by division. Tap the box for the other one.
    var d = page === null ? division(state.user) : page;
    var rank = standing(division(state.user)).findIndex(function (r) { return r.id === state.user; });
    h += box(d ? 'EAST' : 'WEST', 24, 128, 208, 80, 40) +
      '<div style="' + UI.at(166, 124, 60, 9) + ';background:var(--rbc-ui-fill,#0b3069)"></div>' +
      text(168, 124, 16, 'W', 8, mid) + text(188, 124, 16, 'L', 8, mid) + text(208, 124, 16, 'T', 8, mid);
    standing(d).forEach(function (r, i) {
      var y = 138 + i * 13.5, color = r.id === state.user ? 'color:' + gold : '';
      h += logo(r.id, 26, y - 2, 14, 11) + text(42, y, 122, CLUBS[r.id].name.toUpperCase(), 8, color) +
        text(168, y, 16, String(r.w), 8, mid + ';' + color) + text(188, y, 16, String(r.l), 8, mid + ';' + color) +
        text(208, y, 16, String(r.t), 8, mid + ';' + color);
    });
    h += '<div data-act="page" style="' + UI.at(24, 128, 208, 80) + ';cursor:pointer"></div>';
    // Season meter, where the franchise shows its fans bar.
    var done = over ? WEEKS + 3 : state.week - 1;
    h += box(over ? 'SEASON OVER' : weekName(state.week), 248, 128, 208, 32) +
      '<div style="' + UI.at(256, 136, 192, 17) + ';background:#000"></div>' +
      '<div style="' + UI.at(258, 138, Math.round(188 * done / (WEEKS + 3)), 13) + ';background:' + accent() + '"></div>';
    var rating = core().teamRatings(state, state.user);
    var place = ['1ST', '2ND', '3RD', '4TH', '5TH'][rank];
    h += box('PLACE', 248, 176, 64, 32) + text(248, 188, 64, place, 8, mid) +
      box('OFFENSE', 320, 176, 64, 32) + stars(320, 187, 64, rating[0], 'o') +
      box('DEFENSE', 392, 176, 64, 32) + stars(392, 187, 64, rating[1], 'd');
    var mine = state.me && (!note || note === 'FINAL SCORE SAVED');
    if (note && !mine && !over && state.week <= WEEKS) h += text(100, 214, 280, note, 7, mid);
    if (mine) h += text(20, 216, 440, statLine(), 7, mid + ';color:' + gold);
    // Bottom row.
    h += btn('NEW', 'reset', 50, 233, 39, 30, 7) + btn('SCORES', 'scores', 99, 233, 86, 30) +
      btn('ROSTER', 'roster', 195, 233, 86, 30);
    if (over) h += btn('NEW SEASON ▶', 'season', 339, 233, 134, 30);
    else if (game) h += btn('SIM WEEK', 'sim', 291, 233, 86, 30) + btn('PLAY ▶', 'play', 387, 233, 86, 30);
    else h += btn('SIM WEEK ▶', 'sim', 371, 233, 102, 30);
    return h;
  }
  function scores() {
    var over = state.phase === 'over';
    var last = state.weeks.slice(0, over ? state.week : state.week - 1).pop();
    var next = over ? null : state.weeks[state.week - 1];
    var h = title('SCORES');
    [[last, 'LAST RESULTS', 44], [next, 'THIS WEEK', 136]].forEach(function (part) {
      if (!part[0]) return;
      h += box(part[1], 80, part[2], 320, 80);
      part[0].forEach(function (g, i) {
        var y = part[2] + 9 + i * 14, a = CLUBS[g.away].name.toUpperCase(), b = CLUBS[g.home].name.toUpperCase();
        var color = g.home === state.user || g.away === state.user ? ';color:#ffda64' : '';
        h += text(104, y, 112, a, 8, 'text-align:right' + color) + text(304, y, 112, b, 8, color.slice(1)) +
          text(216, y, 88, g.h === null ? 'at' : g.a + ' - ' + g.h, 8, mid + color);
      });
    });
    return h;
  }
  function picker() {
    var UI = window.RBC27UI, h = title(label) + text(40, 36, 400, 'PICK YOUR TEAM', 9, mid);
    CLUBS.forEach(function (c, i) {
      var x = 8 + (i % 5) * 94, y = 54 + Math.floor(i / 5) * 84;
      h += UI.button(logo(i, 18, 6, 52, 34).replace('<img ', '<img class="cfl-mark" ') +
        '<span>' + esc(c.name.toUpperCase()) + '</span><span style="font-size:' + UI.gp(6) + '">' + esc(c.mascot.toUpperCase()) + '</span>',
        { cls: 'rbc-ui-tile cfl-tile', attrs: { 'data-act': 'team' + i, style: UI.at(x, y, 88, 72) + ';--rbc-ui-fill:#' + c.primary + ';font-size:' + UI.gp(6) } });
    });
    if (note) h += text(40, 224, 400, note, 7, mid);
    return h;
  }
  function roster() {
    var h = title('ROSTER') + pill(8, 100, CLUBS[state.user].mascot.toUpperCase()) +
      frame('OFFENSE', 8, 42, 228, 182) + frame('DEFENSE & KICKING', 244, 42, 228, 182);
    var list = core().lineup(state, state.user);
    [list.slice(0, 11), list.slice(11)].forEach(function (side, col) {
      side.forEach(function (p, i) {
        var x = 16 + col * 236, y = 52 + i * (col ? 13 : 15);
        h += text(x, y, 34, canadian && p.number != null ? p.pos + ' ' + p.number : p.pos, canadian ? 6 : 7, 'color:#ffda64') + text(x + 34, y, 140, p.name, 7) + text(x + 186, y, 28, String(Math.round(p.ovr)), 7, mid);
      });
    });
    h += btn('LINEUP ▶', 'lineup', 178, 227, 96, 26, 8);
    return h;
  }
  function draw() {
    var UI = window.RBC27UI, at = UI.at, color = state ? '#' + CLUBS[state.user].primary : null;
    var back = UI.icon('back', { label: 'Back', attrs: { 'data-act': 'back', style: at(8, 233, 32, 30) } });
    if (color) screen.style.setProperty('--rbc-ui-fill', color);
    else screen.style.removeProperty('--rbc-ui-fill');
    screen.querySelector('.rbc-ui-stage').innerHTML = (!state ? picker() : view === 'roster' ? roster() : view === 'scores' ? scores() : hub()) + back;
  }
  function close() {
    if (screen) screen.remove();
    screen = null;
    document.body.classList.remove('rbc-cfl-open');
    var done = leave; leave = null; me = null;
    // A finished match leaves the game in an empty room; reload to the menu.
    if (window.__rbcCflPlayed) location.reload();
    else if (done) done();
  }
  function click(e) {
    var el = e.target.closest('[data-act]');
    if (!el || busy) return;
    var a = el.getAttribute('data-act');
    note = '';
    if (a.indexOf('team') === 0) {
      busy = true; note = 'BUILDING THE LEAGUE...'; draw();
      create(Number(a.slice(4))).catch(function (err) { console.warn('[CFL]', err); note = 'COULD NOT BUILD THE LEAGUE'; })
        .then(function () { busy = false; view = 'hub'; if (note === 'BUILDING THE LEAGUE...') note = ''; if (screen) draw(); });
      return;
    }
    if (a === 'back') { if (view !== 'hub') view = 'hub'; else return close(); }
    else if (a === 'roster') view = 'roster';
    else if (a === 'lineup') {
      var ll = window.RBC27LineupLab;
      if (!ll || typeof ll.open !== 'function') { note = 'LINEUP UNAVAILABLE'; }
      else {
        var opened = ll.open({ league: canadian ? 'cfl' : 'ufl', onClose: function () { if (screen) { view = 'roster'; draw(); } } });
        if (!opened) note = 'START OR LOAD A LEAGUE FIRST';
      }
    }
    else if (a === 'scores') view = 'scores';
    else if (a === 'page') page = (page === null ? division(state.user) : page) ? 0 : 1;
    else if (a === 'sim') advance();
    else if (a === 'season') newSeason();
    else if (a === 'play') { window.__rbcCflPlayed = true; return play(); }
    else if (a === 'reset') {
      if (el.dataset.sure) { state = null; try { localStorage.removeItem(slot); } catch (e2) {} }
      else { el.dataset.sure = '1'; el.textContent = 'SURE?'; return; }
    }
    draw();
  }
  // open() is Coach Mode; open(player, onLeave) is your career player.
  async function open(player, onLeave) {
    if (!window.RBC27UI || !core() || screen) return;
    me = player || null; leave = onLeave || null; note = ''; page = null;
    load(me ? KEY + '-career:' + me.name : KEY);
    // A save for another position (same name, new career) starts over.
    if (me && state && state.me && state.me.pos !== me.pos) state = null;
    screen = document.createElement('div');
    screen.id = 'rbc-cfl';
    screen.className = 'rbc-ui-screen';
    screen.style.display = 'flex';
    screen.innerHTML = '<div class="rbc-ui-stage"></div>';
    document.body.appendChild(screen);
    document.body.classList.add('rbc-cfl-open');
    screen.addEventListener('click', click);
    view = 'hub';
    if (state) await core().ensureRosters().catch(function () {});
    if (window.RBC27HighSchoolFields) await window.RBC27HighSchoolFields.menuReady().catch(function () {});
    if (screen) draw();
  }

  if (canadian) setInterval(function () {
    var UI = window.RBC27UI, opt = document.querySelector('[data-act="options"].rbc-ui-btn');
    if (!UI || !opt || opt.parentNode.querySelector('#rbc-cfl-btn')) return;
    opt.insertAdjacentHTML('afterend', UI.button('CFL', { attrs: { id: 'rbc-cfl-btn', style: UI.at(283, 248, 35, 14) } }));
    opt.parentNode.querySelector('#rbc-cfl-btn').addEventListener('click', function (e) { e.stopPropagation(); open(); });
  }, 500);

  var css = document.createElement('style');
  css.textContent = '#rbc-cfl.rbc-ui-screen{z-index:2147483647}body.rbc-cfl-open #rbc-cfl-btn{visibility:hidden}' +
    '#rbc-cfl .rbc-ui-stage .cfl-tile{justify-content:flex-end;padding-bottom:calc(var(--rbc-gp)*5)}#rbc-cfl .cfl-mark{pointer-events:none}';
  document.head.appendChild(css);

  // The field loader paints each CFL home field with the club's colours.
  return {
    open: open,
    career: open,
    scoreboard,
    activeMatch: () => !!liveFixture,
    club: id => CLUBS[id] ? identity(id) : null,
    team: function (uid) {
      var c = CLUBS[Number(uid) - BASE];
      return c ? { code: c.code, uid: Number(uid), name: c.name, mascot: c.mascot, primary: '#' + c.primary, secondary: '#' + c.secondary } : null;
    },
    state: function () { return state; },
    save: save
  };
 }
 window.RBC27CFL = league(true);
 window.RBC27UFL = league(false);
})();

/* CFL before the snap: receiver motion (the waggle) and the 20-second play clock. */
(function (root) {
  'use strict';
  var CONTROLLER = 0x69, PLAYER = 0x6c, BALL = 0x6f, POPUP = 0x4f;
  var LIMIT = 20, BACK = 60, STEP = 0.55;
  var movers = null, used = 0, last = 0, box = null;

  function list(obj) {
    var out = [], all = root.GetWithArray(root.YYASSET_REF(obj));
    for (var k in all) if (Object.prototype.hasOwnProperty.call(all, k) && all[k]) out.push(all[k]);
    return out;
  }
  // Your offense lined up and waiting to snap.
  function preSnap() {
    try {
      if (root.RBCF !== true || typeof root.GetWithArray !== 'function') return null;
      var c = list(CONTROLLER)[0];
      if (!c || Number(c.gmlstate) !== 2 || Number(c.gmlkicking) !== 0) return null;
      if ([1, 2, 3, 4, 6].indexOf(Number(c.gmldown)) < 0) return null;
      if (root.RBDefense && root.RBDefense.opponent(c)) return null;
      var ball = list(BALL)[0];
      if (!ball || Number(ball.gmlstate) !== 0) return null;
      // Wait until the offense has actually lined up (not still in kickoff order).
      if (!list(PLAYER).some(function (p) { return p.gmloffense && Number(p.gmlposition) === 4; })) return null;
      return c;
    } catch (_) { return null; }
  }
  function shown(id) {
    var el = root.document.getElementById(id);
    return !!(el && el.offsetParent !== null);
  }
  // The clock waits while a question, the playbook or another tab is up.
  function held() { return root.document.hidden || list(POPUP).length > 0 || shown('rbc-playbook'); }

  function startMotion(c) {
    var wide = list(PLAYER).filter(function (p) { return p.gmloffense && Number(p.gmlposition) === 4; });
    movers = wide.map(function (p) {
      var home = Number(p.x), from = home - BACK * Number(p.gmlfacing), anim = p.gmlanim;
      p.x = from;
      try { root.gml_Script_s_set_anim(p, c, 2); } catch (_) {}
      return { p: p, c: c, home: home, at: from, anim: anim };
    });
  }
  function stepMotion(frames) {
    movers.forEach(function (m) {
      if (m.done) return;
      var dir = Number(m.p.gmlfacing);
      m.at += STEP * frames * dir;
      if ((m.at - m.home) * dir >= 0) {
        m.at = m.home;
        m.done = true;
        try { root.gml_Script_s_set_anim(m.p, m.c, m.anim); } catch (_) {}
      }
      m.p.x = m.at;
    });
  }
  // The one-yard neutral zone: nobody on defense lines up closer than that.
  function neutralZone(c) {
    var ball = Number(c.gmlx_scrim);
    list(0x6d).forEach(function (p) {
      if (!p.gmloffense && Math.abs(Number(p.x) - ball) <= 24) p.x = ball - 34 * Number(p.gmlfacing);
    });
  }
  function clock(seconds) {
    if (seconds === null) { if (box) box.style.display = 'none'; return; }
    if (!box) {
      box = root.document.createElement('div');
      box.id = 'rbc-playclock';
      box.style.cssText = 'position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:9000;' +
        'padding:4px 12px;border-radius:6px;background:rgba(0,0,0,.72);color:#fff;' +
        'font:14px RBCOperator8,monospace;pointer-events:none';
      root.document.body.appendChild(box);
    }
    box.style.display = '';
    box.style.color = seconds <= 5 ? '#ff6a5c' : '#fff';
    box.textContent = 'PLAY CLOCK ' + seconds;
  }
  function delayOfGame(c) {
    var half = root.rbHF ? root.rbHF() : 55;
    var from = Number(c.gmlscrimmage), to = Math.max(-half + 1, from - 5);
    c.gmlscrimmage = to;
    c.gmlyards = Number(c.gmlyards) + (from - to);
    if (root.RBC27Home && root.RBC27Home.toast) root.RBC27Home.toast('DELAY OF GAME: 5 YARDS');
    try { root.gml_Script_s_set_up_play(c, c, false); } catch (error) { console.error(error); }
  }
  function tick(now) {
    var dt = last ? Math.min(100, now - last) : 0;
    last = now;
    var c = preSnap();
    if (!c) {
      // Snapped or left the field: the next line-up starts fresh.
      var ball = root.RBCF === true && typeof root.GetWithArray === 'function' ? list(BALL)[0] : null;
      if (!ball || Number(ball.gmlstate) !== 0) { movers = null; used = 0; }
      clock(null);
    } else if (!held()) {
      neutralZone(c);
      if (!movers || !movers.length || !movers.every(function (m) { return Math.abs(Number(m.p.x) - m.at) < 0.01; })) startMotion(c);
      stepMotion(dt / 16.7);
      used += dt / 1000;
      if (used >= LIMIT) { used = 0; movers = null; delayOfGame(c); }
      clock(Math.max(0, Math.ceil(LIMIT - used)));
    }
    root.requestAnimationFrame(tick);
  }
  root.requestAnimationFrame(tick);
})(window);
