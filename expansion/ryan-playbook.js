/* Play calling and play editor.
 * Before a snap on offense a PLAYBOOK button opens the Playbook Command Center:
 * a staff pick for the current situation, a grouped play library, saved custom
 * plays and a route editor. AUTO leaves the game's own random routes alone.
 * Nothing changes unless a play is picked or saved in the editor.
 */
(function (root) {
  'use strict';
  if (!root || root.RBC27Playbook) return;
  var KEY = 'rbc27-playbook';
  var PATH = 0x05000000, PLAYERS = 0x6c, CONTROLLER = 0x69;

  // name: [engine route name, path asset]
  var ROUTES = {
    flat: ['route_flat', 0x00], slant: ['route_slant', 0x01], hitch: ['route_hitch', 0x17],
    curl: ['route_curl', 0x03], comeback: ['route_comeback', 0x04], out: ['route_out2', 0x06],
    dig: ['route_dig2', 0x09], post: ['route_post', 0x0b], corner: ['route_corner', 0x0c], go: ['route_streak', 0x0d],
    swing: ['route_fb_flat2', 0x14], check: ['route_fb_2', 0x0f], angle: ['route_fb_3', 0x10],
    arrow: ['route_fb_4', 0x11], wheel: ['route_fb_1', 0x0e], side: ['route_fb_flat', 0x13]
  };
  var LABEL = { flat: 'FLAT', slant: 'SLANT', hitch: 'HITCH', curl: 'CURL', comeback: 'COMEBACK', out: 'OUT', dig: 'DIG',
    post: 'POST', corner: 'CORNER', go: 'GO', swing: 'SWING', check: 'CHECK DOWN', angle: 'ANGLE', arrow: 'ARROW',
    wheel: 'OUT AND UP', side: 'FLAT' };
  var WIDE = ['slant', 'hitch', 'curl', 'comeback', 'out', 'dig', 'post', 'corner', 'go'];
  var BACK = ['side', 'swing', 'check', 'angle', 'arrow', 'wheel'];
  var SPOTS = [
    { id: 'wr1', label: 'TOP WR', list: WIDE }, { id: 'wr2', label: 'BOTTOM WR', list: WIDE },
    { id: 'slot', label: 'SLOT WR', list: WIDE }, { id: 'te', label: 'TIGHT END', list: WIDE }, { id: 'rb', label: 'RUNNING BACK', list: BACK }
  ];
  var CAT_LABEL = { QUICK: 'QUICK GAME', DROPBACK: 'DROPBACK', DEEP: 'DEEP SHOTS', BACKFIELD: 'BACKFIELD' };
  var CAT_BLURB = {
    QUICK: 'Fast throws that beat pressure and soft coverage.',
    DROPBACK: 'Layered concepts for medium yardage and zone reads.',
    DEEP: 'Downfield shots that stretch the defense vertically.',
    BACKFIELD: 'Routes that use the running back as an outlet or receiver.'
  };
  var PRESET_DEFS = [
    { id: 'SLANTS', cat: 'QUICK', desc: 'Two quick slants with hitches behind them. Gets the ball out fast against pressure.', best: 'Blitzes, short yardage and the red zone.',
      play: { wr1: 'slant', wr2: 'slant', slot: 'hitch', te: 'hitch', rb: 'side' } },
    { id: 'QUICK', cat: 'QUICK', desc: 'Double hitch with a slant and an arrow check. A simple chain-mover.', best: 'First down and soft off coverage.',
      play: { wr1: 'hitch', wr2: 'hitch', slot: 'slant', te: 'out', rb: 'arrow' } },
    { id: 'CURLS', cat: 'QUICK', desc: 'Curl routes with an out and a swing behind them. Finds the holes in a soft zone.', best: 'Second and medium against zone coverage.',
      play: { wr1: 'curl', wr2: 'curl', slot: 'out', te: 'hitch', rb: 'swing' } },
    { id: 'OUTS', cat: 'QUICK', desc: 'Double out cuts with a slant-dig combo and an angle check. Gets feet down near the sideline.', best: 'Two-minute offense and sideline throws.',
      play: { wr1: 'out', wr2: 'out', slot: 'slant', te: 'dig', rb: 'angle' } },
    { id: 'SMASH', cat: 'DROPBACK', desc: 'Corner-hitch smash concept with a check route underneath.', best: 'Cover 3 and second and seven.',
      play: { wr1: 'corner', wr2: 'hitch', slot: 'out', te: 'curl', rb: 'check' } },
    { id: 'MESH', cat: 'DROPBACK', desc: 'Crossing dig routes behind a shallow swing. Puts two receivers in the middle of the field.', best: 'Man coverage and third and medium.',
      play: { wr1: 'dig', wr2: 'dig', slot: 'out', te: 'hitch', rb: 'swing' } },
    { id: 'CROSSERS', cat: 'DROPBACK', desc: 'Deep post with dig routes working the middle of the field.', best: 'Second and long and the middle of the field.',
      play: { wr1: 'post', wr2: 'dig', slot: 'dig', te: 'curl', rb: 'angle' } },
    { id: 'FLOOD', cat: 'DROPBACK', desc: 'Three-level flood to one side with a checkdown behind it.', best: 'Zone coverage and second and eight.',
      play: { wr1: 'go', wr2: 'out', slot: 'curl', te: 'hitch', rb: 'side' } },
    { id: 'VERTICALS', cat: 'DEEP', desc: 'Four vertical stems with a post from the tight end. Stretches both safeties.', best: 'Third and long against single-high safety.',
      play: { wr1: 'go', wr2: 'go', slot: 'go', te: 'post', rb: 'check' } },
    { id: 'DEEP SHOT', cat: 'DEEP', desc: 'Post-corner combination with dig routes behind it. A true shot play.', best: 'Play-action shots and long yardage.',
      play: { wr1: 'post', wr2: 'corner', slot: 'dig', te: 'dig', rb: 'side' } },
    { id: 'ANGLE WHEEL', cat: 'DEEP', desc: 'Wheel route from the back with verticals clearing the middle.', best: 'Man coverage on the back and second and short.',
      play: { wr1: 'go', wr2: 'post', slot: 'out', te: 'curl', rb: 'wheel' } },
    { id: 'HB SWING', cat: 'BACKFIELD', desc: 'Quick swing to the back with blockers in front. A safe answer to pressure.', best: 'Blitzes, checkdowns and third and medium.',
      play: { wr1: 'slant', wr2: 'hitch', slot: 'curl', te: 'out', rb: 'swing' } },
    { id: 'CHECK RELEASE', cat: 'BACKFIELD', desc: 'Hitch and curl routes with a late check release from the back.', best: 'Man coverage and second and long.',
      play: { wr1: 'hitch', wr2: 'curl', slot: 'slant', te: 'hitch', rb: 'check' } }
  ];
  var PRESETS = {}, INFO = {};
  PRESET_DEFS.forEach(function (def) { PRESETS[def.id] = def.play; INFO[def.id] = { id: def.id, name: def.id, cat: def.cat, desc: def.desc, best: def.best }; });
  var CATEGORIES = ['QUICK', 'DROPBACK', 'DEEP', 'BACKFIELD'];
  var CUSTOM = ['MY PLAY 1', 'MY PLAY 2', 'MY PLAY 3'];
  var DEFAULT_CUSTOM = { wr1: 'slant', wr2: 'go', slot: 'out', te: 'curl', rb: 'swing' };

  function load() {
    var s = null;
    try { s = JSON.parse(root.localStorage.getItem(KEY)); } catch (_) {}
    s = s && typeof s === 'object' ? s : {};
    s.custom = s.custom || {};
    CUSTOM.forEach(function (name) {
      var play = s.custom[name] = s.custom[name] || { wr1: 'slant', wr2: 'go', slot: 'out', te: 'curl', rb: 'swing' };
      SPOTS.forEach(function (spot) { if (spot.list.indexOf(play[spot.id]) < 0) play[spot.id] = spot.list[0]; });
    });
    if (!PRESETS[s.call] && !s.custom[s.call] && s.call !== 'AUTO') s.call = 'AUTO';
    return s;
  }
  var state = load();
  function save() { try { root.localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) {} }
  function playOf(name) { return PRESETS[name] || state.custom[name] || null; }
  function callInfo(name) {
    if (name === 'AUTO') return { id: 'AUTO', name: 'AUTO', cat: 'ENGINE', desc: 'The native engine keeps its own route choice.', best: 'Any situation.' };
    if (INFO[name]) return INFO[name];
    if (state.custom[name]) return { id: name, name: name, cat: 'CUSTOM', desc: 'Your saved custom route combination.', best: 'Any situation.' };
    return null;
  }
  function samePlay(a, b) {
    return !!a && !!b && SPOTS.every(function (s) { return a[s.id] === b[s.id]; });
  }
  // Pick an untouched slot first, then the slot being edited, then any slot
  // that is not the active call, so copying a preset does not destroy a play by accident.
  function copySlot() {
    var i, name;
    for (i = 0; i < CUSTOM.length; i++) { name = CUSTOM[i]; if (samePlay(state.custom[name], DEFAULT_CUSTOM)) return name; }
    if (editing && state.custom[editing]) return editing;
    for (i = 0; i < CUSTOM.length; i++) { name = CUSTOM[i]; if (name !== state.call) return name; }
    return CUSTOM[0];
  }

  function list(obj) {
    if (typeof root.GetWithArray !== 'function' || typeof root.YYASSET_REF !== 'function') return [];
    var out = [];
    try {
      var all = root.GetWithArray(root.YYASSET_REF(obj));
      if (!all) return out;
      for (var k in all) if (Object.prototype.hasOwnProperty.call(all, k) && all[k]) out.push(all[k]);
    } catch (_) {}
    return out;
  }
  // The controller and ball while the player's offense is waiting to snap.
  function preSnap() {
    try {
      if (typeof root.GetWithArray !== 'function' || !root.global || !root.global.gmlmaster_ball) return null;
      if (root.RBC27 && root.RBC27.online && root.RBC27.online()) return null;
      var c = list(CONTROLLER)[0];
      if (!c || Number(c.gmlstate) !== 2 || Number(c.gmlkicking) !== 0) return null;
      if ([1, 2, 3, 4, 6].indexOf(Number(c.gmldown)) < 0) return null;
      if (root.RBDefense && root.RBDefense.opponent(c)) return null;
      var ball = list(0x6f)[0];
      if (!ball || Number(ball.gmlstate) !== 0) return null;
      return c;
    } catch (_) { return null; }
  }
  function currentController() {
    try { return list(CONTROLLER)[0] || null; } catch (_) { return null; }
  }

  // A third receiver shares a side with one of the others: he is the slot.
  function spotOf(p, players) {
    var pos = Number(p.gmlposition);
    if (pos === 4) {
      var top = Number(p.y) < 300;
      var mates = players.filter(function (q) { return Number(q.gmlposition) === 4 && (Number(q.y) < 300) === top; });
      // The slot is the one lined up nearer the middle of the field.
      var inner = mates.some(function (q) { return q !== p && Math.abs(Number(q.y) - 300) > Math.abs(Number(p.y) - 300); });
      return inner ? 'slot' : top ? 'wr1' : 'wr2';
    }
    if (pos === 3) return p.gmlte_blocking ? null : 'te';
    if (pos === 2) return 'rb';
    return null;
  }
  function makePath(route, facing) {
    var path = root.path_duplicate(root.YYASSET_REF(PATH + ROUTES[route][1]));
    // Same left/right flip the game applies to its own routes.
    if (Number(facing) === -1) {
      root.path_mirror(path);
      root.path_shift(path, -root.path_get_x(path, 0), 0);
    }
    return path;
  }
  var changed = [];
  function restore(entry) {
    entry.p.gmlmy_route = entry.path;
    entry.p.gmlmy_route_name = entry.name;
    root.path_delete(entry.mine);
    entry.p.rbPlay = null;
  }
  function apply() {
    var players = list(PLAYERS);
    // Players are rebuilt every snap: free the paths held for the old ones.
    changed = changed.filter(function (entry) {
      if (players.indexOf(entry.p) >= 0) return true;
      try { if (root.path_exists(entry.path)) root.path_delete(entry.path); } catch (_) {}
      return false;
    });
    var play = playOf(state.call);
    var stamp = play ? state.call + JSON.stringify(play) : null;
    players.forEach(function (p) {
      if ((p.rbPlay || null) === stamp) return;
      var i = changed.findIndex(function (entry) { return entry.p === p; });
      if (i >= 0) { restore(changed[i]); changed.splice(i, 1); }
      var spot = play && spotOf(p, players);
      if (!spot || !root.path_exists(p.gmlmy_route)) return;
      var mine = makePath(play[spot], p.gmlfacing);
      changed.push({ p: p, path: p.gmlmy_route, name: p.gmlmy_route_name, mine: mine });
      p.gmlmy_route = mine;
      p.gmlmy_route_name = ROUTES[play[spot]][0];
      p.rbPlay = stamp;
    });
  }

  // ---- situation read and staff pick ------------------------------------
  function number(v, fallback) { var n = Number(v); return Number.isFinite(n) ? n : fallback; }
  function fieldSpot(field) {
    if (field === 0) return 'MIDFIELD';
    return field < 0 ? 'OWN ' + Math.max(1, Math.min(50, 50 + Math.round(field))) : 'OPP ' + Math.max(1, Math.min(50, 50 - Math.round(field)));
  }
  function readSituation(cont) {
    var c = cont || currentController() || {};
    var down = number(c.gmldown, 1), distance = Math.max(1, Math.round(number(c.gmlyards, 10)));
    var quarter = Math.max(1, number(c.gmlquarter, 1));
    var mins = Number(c.gmlminutes), secs = Number(c.gmlseconds);
    var seconds = Number.isFinite(mins) && Number.isFinite(secs) && mins >= 0 && secs >= 0 ? mins * 60 + secs : null;
    var field = number(c.gmlscrimmage, 0);
    var side = Number(c.gmlpossession) === 1 ? 1 : 0;
    var scores = Array.isArray(c.gmlteam_score) ? c.gmlteam_score : [0, 0];
    var margin = number(scores[side], 0) - number(scores[1 - side], 0);
    var redZone = field >= 35, goalLine = field >= 45;
    var regulation = quarter >= 2 && quarter <= 4 && seconds !== null;
    var twoMinute = regulation && seconds > 0 && seconds <= 120;
    var fourMinute = regulation && seconds > 120 && seconds <= 240;
    var hailMary = regulation && seconds <= 10 && margin <= 0 && (down >= 3 || distance >= 15);
    var timeouts = null;
    if (side === 0 && c.gmltimeouts != null) timeouts = Array.isArray(c.gmltimeouts) ? c.gmltimeouts.length : number(c.gmltimeouts, null);
    if (side === 1 && c.gmltimeouts_p2 != null) timeouts = Array.isArray(c.gmltimeouts_p2) ? c.gmltimeouts_p2.length : number(c.gmltimeouts_p2, null);
    var tags = [];
    if (redZone) tags.push('RED ZONE');
    if (goalLine) tags.push('GOAL LINE');
    if (quarter >= 5) tags.push('OVERTIME');
    if (twoMinute) tags.push('TWO MINUTE');
    if (fourMinute) tags.push('FOUR MINUTE');
    if (hailMary) tags.push('HAIL MARY');
    if (down === 6) tags.push('TWO POINT');
    if (down === 4) tags.push('FOURTH DOWN');
    if (down === 3) tags.push('THIRD DOWN');
    if (margin < 0) tags.push('TRAILING');
    else if (margin > 0) tags.push('LEADING');
    return { down: down, distance: distance, quarter: quarter, seconds: seconds, field: field, fieldLabel: fieldSpot(field), margin: margin,
      redZone: redZone, goalLine: goalLine, twoMinute: twoMinute, fourMinute: fourMinute, hailMary: hailMary, timeouts: timeouts, tags: tags };
  }
  function downText(cont) {
    var s = cont && cont.down != null ? cont : readSituation(cont);
    if (s.down === 6) return 'TWO-POINT TRY';
    var nth = { 1: '1ST', 2: '2ND', 3: '3RD', 4: '4TH' }[s.down] || '1ST';
    return nth + ' & ' + (s.distance >= 99 ? 'GOAL' : Math.max(1, Math.round(s.distance)));
  }
  function clockText(s) {
    if (s.seconds === null) return 'Q' + s.quarter;
    var m = Math.floor(s.seconds / 60), sec = s.seconds % 60;
    return 'Q' + s.quarter + ' · ' + m + ':' + (sec < 10 ? '0' : '') + sec;
  }
  function recommend(cont) {
    var s = readSituation(cont), id = 'CURLS', why = 'Balanced curl-flat concept fits this down and distance.';
    if (s.down === 6) {
      id = 'SLANTS'; why = 'Quick inside cuts win against a pressure look on the two-point try.';
    } else if (s.hailMary) {
      id = 'VERTICALS'; why = 'Four vertical stems give the receivers a chance to box out near the goal line.';
    } else if (s.redZone) {
      id = s.distance <= 5 ? 'SLANTS' : 'QUICK';
      why = s.distance <= 5 ? 'Short field. Quick slants create a rub and a fast throwing window.' : 'The goal line closes fast. Double hitches and a slant give a safe answer.';
    } else if (s.down === 4) {
      if (s.distance <= 4) { id = 'QUICK'; why = 'Fourth and short. The quick game gets the ball out before the rush arrives.'; }
      else if (s.distance >= 10) { id = 'DEEP SHOT'; why = 'Fourth and long. Take a shot downfield with a post-corner combination.'; }
      else { id = 'CURLS'; why = 'Fourth and medium. Curl-flat puts a receiver in the soft spot beyond the sticks.'; }
    } else if ((s.twoMinute || s.fourMinute) && s.margin > 0) {
      id = 'HB SWING'; why = 'Leading late. A safe swing to the back protects the ball and keeps the clock moving.';
    } else if (s.twoMinute && s.margin <= 0) {
      id = s.margin < 0 ? 'OUTS' : 'CURLS';
      why = s.margin < 0 ? 'Two-minute drill while trailing. Sideline out cuts stop the clock.' : 'Tied in the two-minute window. Safe curls and an out keep the chains moving.';
    } else if (s.down === 3 && s.distance >= 8) {
      id = s.distance >= 12 ? 'VERTICALS' : 'CROSSERS';
      why = s.distance >= 12 ? 'Third and very long. Four verticals clear space for the tight end post.' : 'Third and long. Crossing dig routes attack the middle of the zone.';
    } else if (s.distance <= 4) {
      id = s.down === 1 ? 'SLANTS' : 'QUICK';
      why = 'Short yardage. Quick breaking routes beat tight coverage.';
    } else if (s.down === 1 && s.distance >= 13) {
      id = 'DEEP SHOT'; why = 'First and very long. Take a shot with a post-corner combination.';
    } else if (s.down === 1 && s.distance >= 10) {
      id = 'SMASH'; why = 'First and ten. Smash puts a corner route over a hitch with a check underneath.';
    } else if (s.distance >= 10) {
      id = 'VERTICALS'; why = 'Long yardage. Four verticals stretch the defense and open the intermediate window.';
    } else if (s.down === 1) {
      id = 'SMASH'; why = 'First down. Smash puts a corner route over a hitch with a check underneath.';
    } else if (s.down === 2) {
      id = 'FLOOD'; why = 'Second and medium. A three-level flood stresses the zone defenders.';
    }
    var info = INFO[id];
    return { id: id, name: info.id, cat: info.cat, play: PRESETS[id], desc: info.desc, best: info.best, why: why, situation: s };
  }

  // Last names of the players on the field, by spot.
  function names() {
    var out = {}, players = list(PLAYERS);
    players.forEach(function (p) {
      var spot = spotOf(p, players);
      if (!spot || !p.gmlpmap) return;
      var name = root.ds_map_find_value(p.gmlpmap, 'lname');
      if (typeof name === 'string' && name) out[spot] = name.toUpperCase();
    });
    return out;
  }
  function hasPaths() {
    return typeof root.path_duplicate === 'function' && typeof root.path_get_number === 'function' &&
      typeof root.path_get_point_x === 'function' && typeof root.path_get_point_y === 'function' && typeof root.path_delete === 'function';
  }
  // Route points for one spot, in diagram pixels.
  function points(play, spot, dir, scrim) {
    var path = root.path_duplicate(root.YYASSET_REF(PATH + ROUTES[play[spot]][1]));
    var sx = scrim + STARTS[spot][0] * dir, sy = STARTS[spot][1];
    // Positive route y breaks toward the middle of the field.
    var inward = sy > 135 ? -1 : 1, out = [[sx, sy]];
    for (var i = 0; i < root.path_get_number(path); i++) {
      out.push([sx + root.path_get_point_x(path, i) * dir, sy + root.path_get_point_y(path, i) * inward]);
    }
    root.path_delete(path);
    return out;
  }
  var COLORS = { wr1: '#ffd84a', wr2: '#ff8a80', slot: '#d7a8ff', te: '#8ef0ff', rb: '#ffffff' };
  var STARTS = { wr1: [0, 34], wr2: [0, 236], slot: [-20, 206], te: [0, 88], rb: [-70, 122] };

  // ---- field diagram -----------------------------------------------------
  function draw(canvas, play, dir, run, mini) {
    if (!canvas || typeof canvas.getContext !== 'function') return;
    var g = canvas.getContext('2d');
    if (!g || typeof g.fillRect !== 'function') return;
    var w = 400, h = 270;
    if (g.setTransform) g.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    g.clearRect(0, 0, w, h);
    for (var x = 0; x < w; x += 40) { g.fillStyle = (x / 40) % 2 ? '#164d38' : '#1b5c43'; g.fillRect(x, 0, 40, h); }
    g.fillStyle = 'rgba(225,255,238,.2)';
    for (var line = 20; line < w; line += 40) g.fillRect(line, 0, 1.5, h);
    g.fillStyle = 'rgba(225,255,238,.14)';
    for (var hash = 0; hash < w; hash += 40) { g.fillRect(hash + 16, 7, 2, 8); g.fillRect(hash + 16, h - 15, 2, 8); }
    if (!mini) {
      g.fillStyle = 'rgba(236,255,245,.4)'; g.font = '700 10px Arial,sans-serif'; g.textAlign = 'center';
      for (var num = 0; num < w; num += 80) g.fillText(String((num / 80) * 20 || 20), num + 20, 20);
    }
    var scrim = dir === -1 ? 290 : 110;
    var togo = number((currentController() || {}).gmlyards, 10);
    g.fillStyle = '#4ee3ff'; g.fillRect(scrim - 1.5, 0, 3, h);
    if (togo > 0 && togo * 20 < 290) {
      var firstX = scrim + togo * 20 * dir;
      g.fillStyle = '#ffe04d';
      if (g.setLineDash) { g.save(); g.setLineDash([7, 5]); g.strokeStyle = '#ffe04d'; g.lineWidth = 2; g.beginPath(); g.moveTo(firstX, 0); g.lineTo(firstX, h); g.stroke(); g.restore(); }
      else g.fillRect(firstX - 1.5, 0, 3, h);
    }
    // Offensive line and quarterback.
    g.fillStyle = 'rgba(240,250,255,.72)';
    [105, 120, 135, 150, 165].forEach(function (y) { g.fillRect(scrim - 14 * dir - 5, y - 5, 10, 10); });
    g.fillStyle = '#081521'; g.beginPath(); g.arc(scrim - 56 * dir, 135, 11, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#4ee3ff'; g.beginPath(); g.arc(scrim - 56 * dir, 135, 7, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#071321'; g.font = '800 8px Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('QB', scrim - 56 * dir, 135.5);
    if (!play) {
      g.fillStyle = 'rgba(234,248,255,.9)'; g.font = '900 ' + (mini ? 42 : 58) + 'px Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('AUTO', w / 2, h / 2 + 8);
      g.font = '700 11px Arial,sans-serif'; g.fillStyle = 'rgba(160,215,235,.85)'; g.fillText('ENGINE CALL', w / 2, h / 2 + 44);
      return;
    }
    if (!hasPaths()) return;
    SPOTS.forEach(function (spot) {
      var pts;
      try { pts = points(play, spot.id, dir, scrim); } catch (_) { return; }
      if (!pts || pts.length < 2) return;
      var colour = COLORS[spot.id];
      var drawLine = function (dx, col, width) {
        g.strokeStyle = col; g.fillStyle = col; g.lineWidth = width; g.lineJoin = 'round'; g.lineCap = 'round';
        g.beginPath(); g.moveTo(pts[0][0] + dx, pts[0][1] + dx);
        for (var k = 1; k < pts.length; k++) g.lineTo(pts[k][0] + dx, pts[k][1] + dx);
        g.stroke();
      };
      drawLine(3, 'rgba(2,8,14,.65)', 8);
      drawLine(0, colour, mini ? 5 : 4.5);
      // Arrowhead at the route break or endpoint.
      var end = pts[pts.length - 1], prev = pts[pts.length - 2];
      var dx = end[0] - prev[0], dy = end[1] - prev[1], len = Math.hypot(dx, dy) || 1;
      var ux = dx / len, uy = dy / len, size = mini ? 7 : 8;
      g.fillStyle = colour; g.beginPath();
      g.moveTo(end[0] + ux * size * 0.6, end[1] + uy * size * 0.6);
      g.lineTo(end[0] - ux * size - uy * size * 0.55, end[1] - uy * size + ux * size * 0.55);
      g.lineTo(end[0] - ux * size + uy * size * 0.55, end[1] - uy * size - ux * size * 0.55);
      g.closePath(); g.fill();
      // The player marker: at the line, or moving along his route in the editor.
      var at = pts[0];
      if (run != null) {
        var total = 0, legs = [];
        for (var i = 1; i < pts.length; i++) { legs.push(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); total += legs[i - 1]; }
        var left = Math.min(total, run);
        at = pts[pts.length - 1];
        for (var j = 0; j < legs.length; j++) {
          if (left <= legs[j]) { var f = legs[j] ? left / legs[j] : 0; at = [pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f]; break; }
          left -= legs[j];
        }
      }
      g.fillStyle = 'rgba(3,9,15,.92)'; g.beginPath(); g.arc(at[0], at[1], mini ? 8 : 9, 0, Math.PI * 2); g.fill();
      g.fillStyle = colour; g.beginPath(); g.arc(at[0], at[1], mini ? 5 : 5.5, 0, Math.PI * 2); g.fill();
    });
  }

  // ---- command center UI -------------------------------------------------
  var button, panel, editing = null, view = { tab: 'plan', cat: 'ALL', selected: null }, frameId = 0, doc = null, renderedTab = null;
  var statusTimer = 0;
  function close() {
    if (!panel) return;
    panel.style.display = 'none';
    if (root.cancelAnimationFrame) root.cancelAnimationFrame(frameId);
    editing = null; renderedTab = null;
    if (button && button.style.display !== 'none' && button.focus) { try { button.focus(); } catch (_) {} }
  }
  function call(name) { state.call = name; save(); close(); tick(); }
  function field(key) {
    try { return Number(list(CONTROLLER)[0][key]); } catch (_) { return NaN; }
  }
  function facing() { return field('gmldrivedir') === -1 ? -1 : 1; }
  function teamColor() {
    var v = Number(root.global && root.global.gmlc_background);
    if (!(v >= 0)) return '#0b3b67';
    var hex = function (n) { return ('0' + (n & 255).toString(16)).slice(-2); };
    return '#' + hex(v) + hex(v >> 8) + hex(v >> 16); // engine colours are BGR
  }

  function node(tag, cls, text, attrs) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = String(text);
    if (attrs) for (var k in attrs) {
      if (!Object.prototype.hasOwnProperty.call(attrs, k)) continue;
      if (k === 'onClick') e.addEventListener('click', function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); attrs.onClick(ev); });
      else if (k === 'onChange') e.addEventListener('change', function (ev) { attrs.onChange(ev); });
      else e.setAttribute(k, attrs[k]);
    }
    return e;
  }
  function add(parent) {
    for (var i = 1; i < arguments.length; i++) if (arguments[i]) parent.appendChild(arguments[i]);
    return parent;
  }
  function fill(parent, kids) {
    if (parent.replaceChildren) parent.replaceChildren.apply(parent, kids);
    else { while (parent.firstChild) parent.removeChild(parent.firstChild); for (var i = 0; i < kids.length; i++) parent.appendChild(kids[i]); }
  }
  function buttonEl(label, cls, fn, attrs) {
    var a = { type: 'button', onClick: fn };
    if (attrs) for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) a[k] = attrs[k];
    return node('button', 'rbc-pb-btn ' + (cls || ''), label, a);
  }
  function chip(text, cls) { return node('span', 'rbc-pb-chip ' + (cls || ''), text); }
  function canvasEl(key, cls, mini) {
    var c = node('canvas', cls || 'rbc-pb-canvas', null, { 'data-draw': key, 'aria-hidden': 'true' });
    c.width = 400; c.height = 270;
    return c;
  }
  function paintCanvases(list) {
    list.forEach(function (item) {
      try { draw(item.canvas, item.play, item.dir, item.run, item.mini); } catch (_) {}
    });
  }
  function routeRows(play, who, refs) {
    var wrap = node('div', 'rbc-pb-routes');
    SPOTS.forEach(function (spot) {
      var row = node('div', 'rbc-pb-route');
      var dot = node('span', 'rbc-pb-dot');
      dot.style.background = COLORS[spot.id];
      var label = node('b', null, LABEL[play[spot.id]]);
      if (refs) refs[spot.id] = label;
      add(row, dot, node('span', 'rbc-pb-route-pos', spot.label + (who && who[spot.id] ? ' · ' + who[spot.id] : '')), label);
      wrap.appendChild(row);
    });
    return wrap;
  }
  function metric(label, value, sub) {
    var m = node('div', 'rbc-pb-metric');
    add(m, node('small', null, label), node('b', null, value), sub ? node('span', null, sub) : null);
    return m;
  }
  function setStatus(text) {
    var el = panel && panel.querySelector && panel.querySelector('.rbc-pb-status');
    if (el) { el.textContent = text; el.classList && el.classList.add('is-shown'); }
    if (statusTimer) clearTimeout(statusTimer);
    if (root.setTimeout) statusTimer = root.setTimeout(function () { var cur = panel && panel.querySelector && panel.querySelector('.rbc-pb-status'); if (cur && cur.classList) cur.classList.remove('is-shown'); }, 2600);
  }

  function planTab(dir) {
    var rec = recommend(), sit = rec.situation, wrap = node('div', 'rbc-pb-grid2');
    var left = node('div', 'rbc-pb-panel rbc-pb-field-panel');
    add(left, node('div', 'rbc-pb-kicker', 'STAFF PICK DIAGRAM'), node('h2', 'rbc-pb-h2', rec.name + ' · 5-MAN CONCEPT'));
    var field = node('div', 'rbc-pb-fieldbox');
    var big = canvasEl('plan', 'rbc-pb-canvas'); add(field, big); left.appendChild(field);
    left.appendChild(routeRows(rec.play, names()));
    var right = node('div', 'rbc-pb-stack');
    var hero = node('div', 'rbc-pb-panel rbc-pb-hero');
    add(hero, node('div', 'rbc-pb-kicker', 'STAFF PICK · ' + downText(sit) + ' · ' + clockText(sit)),
      node('h2', 'rbc-pb-h2', rec.name), node('p', 'rbc-pb-desc', rec.why));
    var heroChips = node('div', 'rbc-pb-chips');
    heroChips.appendChild(chip(CAT_LABEL[rec.cat] || rec.cat));
    if (sit.tags.length) sit.tags.slice(0, 4).forEach(function (t) { heroChips.appendChild(chip(t, 'is-soft')); });
    if (state.call === rec.id) heroChips.appendChild(chip('ACTIVE CALL', 'is-live'));
    hero.appendChild(heroChips);
    var heroActions = node('div', 'rbc-pb-actions');
    add(heroActions,
      buttonEl('CALL THIS PLAY', 'is-primary', function () { call(rec.id); }, { 'data-call': rec.id, 'aria-label': 'Call ' + rec.name }),
      buttonEl('OPEN IN LIBRARY', '', function () { view.tab = 'library'; view.selected = rec.id; render(); }));
    hero.appendChild(heroActions);
    right.appendChild(hero);
    var read = node('div', 'rbc-pb-panel');
    add(read, node('div', 'rbc-pb-kicker', 'SITUATION READ'), node('h3', 'rbc-pb-h3', sit.fieldLabel + ' · ' + (sit.margin === 0 ? 'TIED' : (sit.margin > 0 ? 'LEADING BY ' + sit.margin : 'TRAILING BY ' + Math.abs(sit.margin)))));
    var metrics = node('div', 'rbc-pb-metrics');
    add(metrics,
      metric('DOWN & DISTANCE', downText(sit), sit.distance + (sit.distance === 1 ? ' yard to go' : ' yards to go')),
      metric('CLOCK', sit.seconds === null ? 'Q' + sit.quarter : clockText(sit).split(' · ')[1], 'Quarter ' + sit.quarter),
      metric('BALL ON', sit.fieldLabel.split(' ')[0], sit.fieldLabel.split(' ').slice(1).join(' ') || '50'));
    read.appendChild(metrics);
    var readTags = node('div', 'rbc-pb-chips');
    if (!sit.tags.length) readTags.appendChild(chip('NORMAL DOWN', 'is-soft'));
    else sit.tags.forEach(function (t) { readTags.appendChild(chip(t, 'is-soft')); });
    read.appendChild(readTags);
    right.appendChild(read);
    var scheme = null;
    try { scheme = root.RBUPlaybooks && root.RBUPlaybooks.get ? root.RBUPlaybooks.get() : null; } catch (_) {}
    if (scheme) {
      var schemePanel = node('div', 'rbc-pb-panel rbc-pb-scheme');
      add(schemePanel, node('div', 'rbc-pb-kicker', 'CPU GAME PLAN'), node('p', 'rbc-pb-desc', 'Offense: ' + (scheme.custom && scheme.custom.name ? scheme.custom.name : scheme.offense) + ' · Defense: ' + (scheme.custom && scheme.custom.name ? scheme.custom.name : scheme.defense)));
      if (root.RBUPlaybooks && root.RBUPlaybooks.show) schemePanel.appendChild(buttonEl('OPEN SCHEME DESIGNER', '', function () { close(); root.RBUPlaybooks.show(); }));
      right.appendChild(schemePanel);
    }
    add(wrap, left, right);
    return { wrap: wrap, canvases: [{ canvas: big, play: rec.play, dir: dir }] };
  }

  function libraryCard(id, dir) {
    var info = callInfo(id), play = id === 'AUTO' ? null : playOf(id);
    var card = node('button', 'rbc-pb-card' + (view.selected === id ? ' is-selected' : '') + (state.call === id ? ' is-active' : ''), null, { type: 'button', 'data-select': id, 'data-focus': 'select:' + id, 'aria-label': 'Select ' + info.name, 'aria-pressed': view.selected === id ? 'true' : 'false' });
    var canvas = canvasEl(id, 'rbc-pb-mini');
    var head = node('div', 'rbc-pb-card-head');
    add(head, node('span', 'rbc-pb-card-cat', id === 'AUTO' ? 'ENGINE' : CAT_LABEL[info.cat]), state.call === id ? chip('ACTIVE', 'is-live') : null);
    var sub = id === 'AUTO' ? 'Let the engine choose routes.' : (LABEL[play.wr1] + ' · ' + LABEL[play.rb]);
    add(card, canvas, head, node('b', 'rbc-pb-card-name', info.name), node('span', 'rbc-pb-card-sub', sub));
    card.addEventListener('click', function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); view.selected = id; render(); });
    return { card: card, canvas: canvas, play: play };
  }
  function libraryTab(dir) {
    var wrap = node('div', 'rbc-pb-grid2');
    var left = node('div', 'rbc-pb-panel');
    add(left, node('div', 'rbc-pb-kicker', 'PLAY LIBRARY'), node('h2', 'rbc-pb-h2', 'CHOOSE A CONCEPT'));
    var cats = node('div', 'rbc-pb-chips rbc-pb-filter');
    var tabs = ['ALL'].concat(CATEGORIES);
    tabs.forEach(function (cat) {
      var b = buttonEl(cat === 'ALL' ? 'ALL PLAYS' : CAT_LABEL[cat], 'rbc-pb-filterbtn' + (view.cat === cat ? ' is-on' : ''), function () {
        view.cat = cat; var body = panel && panel.querySelector ? panel.querySelector('.rbc-pb-body') : null; if (body) body.scrollTop = 0; render();
      }, { 'aria-pressed': view.cat === cat ? 'true' : 'false', 'data-focus': 'filter:' + cat });
      cats.appendChild(b);
    });
    left.appendChild(cats);
    var grid = node('div', 'rbc-pb-cards'), canvases = [], items = [];
    if (view.cat === 'ALL') items.push({ id: 'AUTO' });
    PRESET_DEFS.forEach(function (d) { if (view.cat === 'ALL' || view.cat === d.cat) items.push(d); });
    if (!items.length) left.appendChild(node('p', 'rbc-pb-desc', 'No concepts in this group yet.'));
    items.forEach(function (item) {
      var made = libraryCard(item.id || item, dir);
      grid.appendChild(made.card); canvases.push({ canvas: made.canvas, play: made.play, dir: dir, mini: true });
    });
    left.appendChild(grid);
    var right = node('div', 'rbc-pb-panel rbc-pb-detail');
    var id = view.selected || (state.call !== 'AUTO' && INFO[state.call] ? state.call : recommend().id);
    if (id === 'AUTO') {
      add(right, node('div', 'rbc-pb-kicker', 'ENGINE DEFAULT'), node('h2', 'rbc-pb-h2', 'AUTO PLAY CALL'),
        node('p', 'rbc-pb-desc', 'The native engine keeps its own route choice for every receiver. Use this when you want no override.'),
        buttonEl('RUN AUTO', 'is-primary', function () { call('AUTO'); }, { 'data-call': 'AUTO', 'aria-label': 'Run auto play call' }));
      add(wrap, left, right);
      return { wrap: wrap, canvases: canvases };
    }
    var info = INFO[id] || infoForCustom(id);
    if (!info) { id = recommend().id; info = INFO[id]; }
    var play = playOf(id);
    var hero = canvasEl('detail-' + id, 'rbc-pb-canvas');
    var field = node('div', 'rbc-pb-fieldbox'); field.appendChild(hero);
    add(right, node('div', 'rbc-pb-kicker', CAT_LABEL[info.cat] + ' · 5-MAN CONCEPT' + (state.call === id ? ' · ACTIVE CALL' : '')),
      node('h2', 'rbc-pb-h2', info.name), field, node('p', 'rbc-pb-desc', info.desc),
      node('div', 'rbc-pb-best', 'BEST FOR: ' + info.best + ' ' + (CAT_BLURB[info.cat] || '')));
    right.appendChild(routeRows(play, names()));
    var acts = node('div', 'rbc-pb-actions');
    add(acts, buttonEl('RUN THIS PLAY', 'is-primary', function () { call(id); }, { 'data-call': id, 'aria-label': 'Run ' + info.name }),
      buttonEl('EDIT A CUSTOM COPY', '', function () {
        var slot = copySlot();
        state.custom[slot] = { wr1: play.wr1, wr2: play.wr2, slot: play.slot, te: play.te, rb: play.rb };
        save(); editing = slot; view.tab = 'editor'; render();
        setStatus('Copied ' + info.name + ' into ' + slot + '.');
      }));
    right.appendChild(acts);
    canvases.push({ canvas: hero, play: play, dir: dir });
    add(wrap, left, right);
    return { wrap: wrap, canvases: canvases };
  }
  function infoForCustom(name) { return state.custom[name] ? { id: name, name: name, cat: 'CUSTOM', desc: 'Your saved custom route combination.', best: 'Any situation.' } : null; }

  function customTab(dir) {
    var wrap = node('div', 'rbc-pb-panel'), grid = node('div', 'rbc-pb-cards'), canvases = [];
    add(wrap, node('div', 'rbc-pb-kicker', 'MY PLAYBOOK'), node('h2', 'rbc-pb-h2', 'SAVED CUSTOM PLAYS'),
      node('p', 'rbc-pb-desc', 'Three custom slots stay on this device. Run one now or open the editor to change its routes.'));
    CUSTOM.forEach(function (name) {
      var play = state.custom[name], card = node('div', 'rbc-pb-card rbc-pb-saved' + (state.call === name ? ' is-active' : ''));
      var canvas = canvasEl(name, 'rbc-pb-mini'); canvas.width = 400; canvas.height = 270;
      var head = node('div', 'rbc-pb-card-head');
      add(head, node('span', 'rbc-pb-card-cat', 'CUSTOM'), state.call === name ? chip('ACTIVE', 'is-live') : null);
      var acts = node('div', 'rbc-pb-card-actions');
      add(acts,
        buttonEl('RUN', 'is-primary is-small', function () { call(name); }, { 'data-call': name, 'aria-label': 'Run ' + name }),
        buttonEl('EDIT', 'is-small', function () { editing = name; view.tab = 'editor'; render(); }, { 'aria-label': 'Edit ' + name }));
      add(card, canvas, head, node('b', 'rbc-pb-card-name', name), node('span', 'rbc-pb-card-sub', LABEL[play.wr1] + ' · ' + LABEL[play.wr2] + ' · ' + LABEL[play.rb]), acts);
      grid.appendChild(card); canvases.push({ canvas: canvas, play: play, dir: dir, mini: true });
    });
    wrap.appendChild(grid);
    return { wrap: wrap, canvases: canvases };
  }

  function editorTab(dir) {
    if (!editing || !state.custom[editing]) editing = CUSTOM[0];
    var play = state.custom[editing], who = names();
    var wrap = node('div', 'rbc-pb-grid2');
    var left = node('div', 'rbc-pb-panel rbc-pb-field-panel');
    var slots = node('div', 'rbc-pb-chips rbc-pb-slots');
    CUSTOM.forEach(function (name) {
      slots.appendChild(buttonEl(name, 'rbc-pb-filterbtn' + (editing === name ? ' is-on' : ''), function () { editing = name; render(); }, { 'aria-label': 'Edit ' + name, 'data-focus': 'slot:' + name }));
    });
    add(left, node('div', 'rbc-pb-kicker', 'PLAY EDITOR'), slots, node('h2', 'rbc-pb-h2', editing + ' · ROUTE DESIGN'));
    var field = node('div', 'rbc-pb-fieldbox');
    var big = canvasEl('editor', 'rbc-pb-canvas'); add(field, big); left.appendChild(field);
    var editNote = node('p', 'rbc-pb-desc', 'Each route runs with the real native route paths. Pick assignments on the right, then run the play.');
    left.appendChild(editNote);
    var rowsRefs = {};
    left.appendChild(routeRows(play, who, rowsRefs));
    var right = node('div', 'rbc-pb-stack');
    var assign = node('div', 'rbc-pb-panel');
    add(assign, node('div', 'rbc-pb-kicker', 'ASSIGNMENTS · TAP TO CHANGE'), node('h3', 'rbc-pb-h3', 'FIVE RECEIVERS'));
    SPOTS.forEach(function (spot) {
      var row = node('label', 'rbc-pb-editrow');
      var dot = node('span', 'rbc-pb-dot'); dot.style.background = COLORS[spot.id];
      var name = node('span', 'rbc-pb-editwho'); add(name, dot, node('b', null, spot.label), node('small', null, who[spot.id] || ''));
      var select = node('select', 'rbc-pb-select', null, { 'aria-label': spot.label + ' route' });
      spot.list.forEach(function (route) { var opt = node('option', null, LABEL[route], { value: route }); select.appendChild(opt); });
      select.value = play[spot.id];
      select.addEventListener('change', function () {
        if (spot.list.indexOf(select.value) < 0) return;
        play[spot.id] = select.value; save();
        if (rowsRefs[spot.id]) rowsRefs[spot.id].textContent = LABEL[select.value];
        try { draw(big, play, dir, null, false); } catch (_) {}
        setStatus(spot.label + ' set to ' + LABEL[select.value] + '. Saved for ' + editing + '.');
      });
      add(row, name, select); assign.appendChild(row);
    });
    right.appendChild(assign);
    var loadPanel = node('div', 'rbc-pb-panel');
    add(loadPanel, node('div', 'rbc-pb-kicker', 'START FROM A CONCEPT'), node('p', 'rbc-pb-desc', 'Load a preset into this custom slot, then change only the routes you want.'));
    var loadSelect = node('select', 'rbc-pb-select', null, { 'aria-label': 'Preset concept to load' });
    PRESET_DEFS.forEach(function (d) { loadSelect.appendChild(node('option', null, d.name + ' · ' + CAT_LABEL[d.cat], { value: d.id })); });
    loadPanel.appendChild(loadSelect);
    var loadRow = node('div', 'rbc-pb-actions');
    add(loadRow, buttonEl('LOAD INTO SLOT', '', function () {
      var src = PRESETS[loadSelect.value]; if (!src) return;
      state.custom[editing] = { wr1: src.wr1, wr2: src.wr2, slot: src.slot, te: src.te, rb: src.rb };
      save(); render(); setStatus('Loaded ' + loadSelect.value + ' into ' + editing + '.');
    }), buttonEl('RESET SLOT', '', function () {
      state.custom[editing] = { wr1: DEFAULT_CUSTOM.wr1, wr2: DEFAULT_CUSTOM.wr2, slot: DEFAULT_CUSTOM.slot, te: DEFAULT_CUSTOM.te, rb: DEFAULT_CUSTOM.rb };
      save(); render(); setStatus(editing + ' reset to the default routes.');
    }));
    loadPanel.appendChild(loadRow);
    right.appendChild(loadPanel);
    var acts = node('div', 'rbc-pb-panel rbc-pb-actions rbc-pb-editor-actions');
    add(acts,
      buttonEl('SAVE & RUN THIS PLAY', 'is-primary', function () { call(editing); }, { 'data-call': editing, 'aria-label': 'Save and run ' + editing }),
      buttonEl('BACK TO MY PLAYS', '', function () { view.tab = 'custom'; render(); }));
    right.appendChild(acts);
    add(wrap, left, right);
    return { wrap: wrap, canvases: [{ canvas: big, play: play, dir: dir }], animate: big };
  }

  function tabHeader() {
    var defs = [['plan', '01', 'GAME PLAN'], ['library', '02', 'PLAY LIBRARY'], ['custom', '03', 'MY PLAYS'], ['editor', '04', 'PLAY EDITOR']];
    var tabs = node('div', 'rbc-pb-tabs', null, { role: 'tablist', 'aria-label': 'Playbook sections' });
    defs.forEach(function (d) {
      var b = node('button', 'rbc-pb-tab' + (view.tab === d[0] ? ' is-active' : ''), null, { type: 'button', role: 'tab', 'aria-selected': view.tab === d[0] ? 'true' : 'false', 'data-tab': d[0], 'data-focus': 'tab:' + d[0] });
      add(b, node('b', null, d[1]), node('span', null, d[2]));
      b.addEventListener('click', function (ev) {
        if (ev && ev.stopPropagation) ev.stopPropagation();
        view.tab = d[0];
        if (view.tab === 'editor' && (!editing || !state.custom[editing])) editing = CUSTOM[0];
        render();
      });
      tabs.appendChild(b);
    });
    return tabs;
  }

  function render() {
    if (!panel) return;
    if (root.cancelAnimationFrame) root.cancelAnimationFrame(frameId);
    var sameTab = renderedTab === view.tab, oldBody = sameTab && panel.querySelector ? panel.querySelector('.rbc-pb-body') : null;
    var prevScroll = oldBody ? oldBody.scrollTop || 0 : 0;
    var activeEl = doc && doc.activeElement, focusKey = activeEl && activeEl !== panel && activeEl.getAttribute ? activeEl.getAttribute('data-focus') : null;
    var dir = facing(), s = readSituation();
    var frame = node('div', 'rbc-pb-frame');
    var top = node('div', 'rbc-pb-top'), brand = node('div', 'rbc-pb-brand');
    var mark = node('div', 'rbc-pb-mark', 'PB', { 'aria-hidden': 'true' });
    var titleBox = node('div', 'rbc-pb-brandtext');
    add(titleBox, node('div', 'rbc-pb-eyebrow', 'RETRO BOWL EXPANSION · PRE-SNAP PLAY CALL'));
    var h1 = node('h1', 'rbc-pb-title', 'PLAYBOOK ');
    h1.appendChild(node('span', null, 'COMMAND CENTER'));
    titleBox.appendChild(h1);
    add(brand, mark, titleBox);
    var sitBox = node('div', 'rbc-pb-situation');
    var down = node('div', 'rbc-pb-down'); add(down, node('small', null, 'SITUATION'), node('b', null, downText(s)));
    sitBox.appendChild(down);
    if (state.call) sitBox.appendChild(chip('CALL: ' + state.call, 'is-soft'));
    sitBox.appendChild(buttonEl('EXIT', 'rbc-pb-exit', close, { 'aria-label': 'Close playbook' }));
    add(top, brand, sitBox);
    frame.appendChild(top);
    frame.appendChild(tabHeader());
    var body = node('div', 'rbc-pb-body'), out;
    if (view.tab === 'library') out = libraryTab(dir);
    else if (view.tab === 'custom') out = customTab(dir);
    else if (view.tab === 'editor') out = editorTab(dir);
    else out = planTab(dir);
    body.appendChild(out.wrap);
    frame.appendChild(body);
    var status = node('div', 'rbc-pb-status', '', { 'aria-live': 'polite' });
    frame.appendChild(status);
    fill(panel, [frame]);
    panel.style.display = 'flex';
    panel.setAttribute('data-tab', view.tab);
    renderedTab = view.tab;
    var nextBody = panel.querySelector ? panel.querySelector('.rbc-pb-body') : null; if (nextBody) nextBody.scrollTop = prevScroll;
    paintCanvases(out.canvases || []);
    if (out.animate && root.requestAnimationFrame) {
      var canvas = out.animate, shown = editing, began = null;
      var loop = function (now) {
        if (!panel || panel.style.display === 'none' || view.tab !== 'editor' || editing !== shown) return;
        if (began == null) began = now;
        try { draw(canvas, state.custom[shown], dir, Math.max(0, (now - began) % 2600 - 300) * 0.2, false); } catch (_) {}
        frameId = root.requestAnimationFrame(loop);
      };
      frameId = root.requestAnimationFrame(loop);
    }
    var restore = focusKey && panel.querySelector ? panel.querySelector('[data-focus="' + focusKey.replace(/"/g, '') + '"]') : null;
    if (restore && restore.focus) { try { restore.focus({ preventScroll: true }); } catch (_) { try { restore.focus(); } catch (_) {} } }
    else if (panel.focus) { try { panel.focus({ preventScroll: true }); } catch (_) { try { panel.focus(); } catch (_) {} } }
  }
  function open(tab) {
    if (!panel) build();
    if (!panel) return;
    if (tab) view.tab = tab;
    if (view.tab === 'editor' && (!editing || !state.custom[editing])) editing = CUSTOM[0];
    if (view.tab === 'library' && !view.selected) view.selected = state.call !== 'AUTO' && INFO[state.call] ? state.call : recommend().id;
    render();
  }

  // Keep taps on these controls from reaching the field underneath.
  function shield(nodeEl) {
    ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchmove', 'touchend', 'click', 'keydown', 'keyup', 'keypress']
      .forEach(function (type) { nodeEl.addEventListener(type, function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); }, { passive: true }); });
  }
  function build() {
    doc = root.document;
    if (!doc || !doc.head || !doc.body) return;
    var css = doc.createElement('style');
    css.id = 'rbc-pb-css';
    css.textContent = [
      '#rbc-play-btn{position:fixed;left:calc(env(safe-area-inset-left,0px) + 10px);transform:none;top:calc(env(safe-area-inset-top,0px) + 8px);z-index:2147483640;display:none;align-items:center;gap:7px;height:32px;padding:0 12px;border:1px solid rgba(98,225,255,.72);border-radius:3px;background:linear-gradient(180deg,#102a43 0%,#071422 100%);color:#effaff;font:800 11px/1 Bahnschrift,"Arial Narrow","Roboto Condensed",Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;box-shadow:0 3px 0 #02070d,0 0 16px rgba(64,217,255,.22);cursor:pointer;touch-action:manipulation;white-space:nowrap}',
      '#rbc-play-btn:before{content:"";width:8px;height:8px;flex:0 0 auto;background:#bcff4d;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)}',
      '#rbc-pb-screen{position:fixed;inset:0;z-index:2147483647;display:none;align-items:center;justify-content:center;padding:10px;box-sizing:border-box;background:radial-gradient(ellipse at 50% 0,rgba(22,57,92,.76),rgba(2,6,12,.94) 72%);color:#eef8ff;font-family:Bahnschrift,"Arial Narrow","Roboto Condensed",Arial,sans-serif;letter-spacing:.02em;outline:none}',
      '#rbc-pb-screen *{box-sizing:border-box}',
      '.rbc-pb-frame{width:min(1180px,98vw);height:min(740px,96vh);display:flex;flex-direction:column;background:linear-gradient(145deg,#0b1c2e 0%,#071321 58%,#060e19 100%);border:1px solid rgba(112,188,236,.34);border-top:3px solid #4ee3ff;box-shadow:0 26px 70px rgba(0,0,0,.74),0 0 0 1px rgba(0,0,0,.75),inset 0 1px 0 rgba(255,255,255,.06);overflow:hidden;position:relative;outline:none}',
      '.rbc-pb-frame:before{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(90deg,rgba(255,255,255,.018) 0 1px,transparent 1px 80px);z-index:0}',
      '.rbc-pb-top{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:15px 18px 13px;border-bottom:1px solid rgba(112,188,236,.22);position:relative;z-index:1;background:linear-gradient(90deg,rgba(14,43,68,.8),rgba(6,17,29,.35))}',
      '.rbc-pb-brand{display:flex;align-items:center;gap:12px;min-width:0}',
      '.rbc-pb-mark{width:42px;height:42px;flex:0 0 auto;display:grid;place-items:center;border:1px solid rgba(78,227,255,.55);background:linear-gradient(145deg,#143b5e,#081a2b);color:#4ee3ff;font:900 18px/1 Bahnschrift,Arial,sans-serif;letter-spacing:.02em;clip-path:polygon(0 0,100% 0,100% 70%,70% 100%,0 100%)}',
      '.rbc-pb-eyebrow{font:800 9.5px/1.2 "Arial Narrow",Arial,sans-serif;letter-spacing:.23em;color:#78b8d8;text-transform:uppercase;margin-bottom:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.rbc-pb-title{margin:0;font:900 clamp(18px,2.4vw,26px)/1.05 Bahnschrift,"Arial Narrow",Arial,sans-serif;letter-spacing:.03em;color:#f4fbff;text-transform:uppercase;white-space:nowrap}',
      '.rbc-pb-title span{color:#4ee3ff}',
      '.rbc-pb-situation{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:8px;flex:0 0 auto;max-width:52%}',
      '.rbc-pb-down{padding:7px 12px 6px;border-left:2px solid #bcff4d;background:rgba(5,15,26,.9);display:flex;flex-direction:column;gap:3px;text-align:left}',
      '.rbc-pb-down small{font:800 8.5px/1 "Arial Narrow",Arial,sans-serif;letter-spacing:.16em;color:#80a7c2;text-transform:uppercase}',
      '.rbc-pb-down b{font:900 15px/1 Bahnschrift,"Arial Narrow",Arial,sans-serif;color:#f3fbff;letter-spacing:.04em;white-space:nowrap}',
      '.rbc-pb-tabs{display:flex;gap:2px;padding:0 18px;background:rgba(3,10,18,.62);border-bottom:1px solid rgba(112,188,236,.2);position:relative;z-index:1;overflow-x:auto;scrollbar-width:none;flex:0 0 auto}',
      '.rbc-pb-tabs::-webkit-scrollbar{display:none}',
      '.rbc-pb-tab{appearance:none;-webkit-appearance:none;border:0;border-bottom:2px solid transparent;background:transparent;color:#7fa7c4;padding:12px 14px 10px;min-height:42px;font:800 11px/1 Bahnschrift,"Arial Narrow",Arial,sans-serif;letter-spacing:.11em;text-transform:uppercase;cursor:pointer;white-space:nowrap;display:flex;align-items:center;gap:7px;flex:0 0 auto}',
      '.rbc-pb-tab b{font:800 9px/1 ui-monospace,Consolas,monospace;color:#5e8dab;border:1px solid rgba(125,178,214,.35);padding:2px 4px;border-radius:2px}',
      '.rbc-pb-tab:hover{color:#d5efff}',
      '.rbc-pb-tab.is-active{color:#fff;border-bottom-color:#4ee3ff;background:linear-gradient(180deg,transparent,rgba(78,227,255,.1))}',
      '.rbc-pb-tab.is-active b{color:#061321;background:#4ee3ff;border-color:#4ee3ff}',
      '.rbc-pb-body{flex:1;min-height:0;overflow:auto;padding:16px 18px 14px;position:relative;z-index:1;scrollbar-color:#315c7a #071321}',
      '.rbc-pb-body::-webkit-scrollbar{width:8px;height:8px}.rbc-pb-body::-webkit-scrollbar-thumb{background:#2f5d7e;border-radius:4px}.rbc-pb-body::-webkit-scrollbar-track{background:#071321}',
      '.rbc-pb-grid2{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(280px,.85fr);gap:14px;align-items:start}',
      '.rbc-pb-stack{display:flex;flex-direction:column;gap:12px;min-width:0}',
      '.rbc-pb-panel{background:linear-gradient(155deg,rgba(15,39,62,.86),rgba(7,20,35,.92));border:1px solid rgba(112,188,236,.25);border-radius:3px;padding:14px;position:relative;min-width:0}',
      '.rbc-pb-panel:before{content:"";position:absolute;left:0;top:0;width:34px;height:2px;background:#4ee3ff}',
      '.rbc-pb-kicker{font:800 9.5px/1.2 "Arial Narrow",Arial,sans-serif;letter-spacing:.18em;color:#6fc9e8;text-transform:uppercase;margin-bottom:7px}',
      '.rbc-pb-h2{margin:0 0 10px;font:900 clamp(17px,2vw,24px)/1.05 Bahnschrift,"Arial Narrow",Arial,sans-serif;letter-spacing:.03em;color:#f3fbff;text-transform:uppercase;overflow-wrap:anywhere}',
      '.rbc-pb-h3{margin:0 0 8px;font:800 11px/1.3 Bahnschrift,"Arial Narrow",Arial,sans-serif;letter-spacing:.09em;color:#e7f6ff;text-transform:uppercase}',
      '.rbc-pb-desc{margin:0 0 10px;font:500 12.5px/1.5 "Arial Narrow",Arial,sans-serif;color:#b9d3e5;letter-spacing:.015em}',
      '.rbc-pb-field-panel{padding:13px}',
      '.rbc-pb-fieldbox{border:1px solid rgba(78,227,255,.28);background:#0a2019;overflow:hidden;border-radius:2px;margin:0 0 10px;position:relative}',
      '.rbc-pb-canvas{display:block;width:100%;height:auto;aspect-ratio:400/270;image-rendering:auto;border-radius:2px}',
      '.rbc-pb-mini{display:block;width:100%;height:auto;aspect-ratio:400/270;border:1px solid rgba(112,188,236,.2);border-radius:2px;background:#143f30}',
      '.rbc-pb-hero{border-left:2px solid #bcff4d}',
      '.rbc-pb-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 11px}',
      '.rbc-pb-chip{display:inline-flex;align-items:center;min-height:22px;padding:3px 7px;border:1px solid rgba(78,227,255,.45);background:rgba(6,26,42,.82);color:#9feaff;font:800 9px/1.1 "Arial Narrow",Arial,sans-serif;letter-spacing:.11em;text-transform:uppercase;white-space:nowrap}',
      '.rbc-pb-chip.is-soft{border-color:rgba(147,177,199,.32);color:#b7cfdf;background:rgba(6,17,29,.6)}',
      '.rbc-pb-chip.is-live{border-color:#bcff4d;background:#bcff4d;color:#071321}',
      '.rbc-pb-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px}',
      '.rbc-pb-btn{appearance:none;-webkit-appearance:none;position:relative;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:40px;padding:9px 14px;border:1px solid rgba(136,202,235,.44);background:linear-gradient(180deg,#143451,#0b2238);color:#eaf7ff;font:800 10.5px/1.1 Bahnschrift,"Arial Narrow",Arial,sans-serif;letter-spacing:.09em;text-transform:uppercase;cursor:pointer;touch-action:manipulation;clip-path:polygon(0 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%)}',
      '.rbc-pb-btn:hover,.rbc-pb-btn:focus-visible{border-color:#4ee3ff;background:linear-gradient(180deg,#1a4469,#0c2a45);outline:none}',
      '.rbc-pb-btn:focus-visible{box-shadow:0 0 0 2px #071321,0 0 0 4px #4ee3ff}',
      '.rbc-pb-btn.is-primary{border-color:#4ee3ff;background:linear-gradient(180deg,#73edff,#31c9e8);color:#04121f;font-weight:900}',
      '.rbc-pb-btn.is-primary:hover,.rbc-pb-btn.is-primary:focus-visible{background:linear-gradient(180deg,#b1f7ff,#5bdef7)}',
      '.rbc-pb-btn.is-small{min-height:34px;padding:7px 11px;font-size:9.5px}',
      '.rbc-pb-exit{padding:8px 12px;min-height:36px;border-color:rgba(255,157,111,.5);background:rgba(34,15,15,.6);color:#ffd7c6}',
      '.rbc-pb-filter{margin-bottom:12px}',
      '.rbc-pb-filterbtn{clip-path:none;min-height:32px;padding:6px 10px;font-size:9px;letter-spacing:.1em}',
      '.rbc-pb-filterbtn.is-on{border-color:#4ee3ff;background:rgba(78,227,255,.16);color:#eafcff;box-shadow:inset 0 -2px 0 #4ee3ff}',
      '.rbc-pb-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(158px,1fr));gap:9px}',
      '.rbc-pb-card{appearance:none;-webkit-appearance:none;display:flex;flex-direction:column;align-items:stretch;gap:7px;text-align:left;padding:8px;background:linear-gradient(160deg,#0f273e,#0a1a2b);border:1px solid rgba(112,188,236,.25);border-radius:2px;color:#eaf7ff;cursor:pointer;min-width:0;font-family:inherit;transition:border-color .12s ease,transform .12s ease,box-shadow .12s ease}',
      'button.rbc-pb-card:hover,button.rbc-pb-card:focus-visible{border-color:#4ee3ff;transform:translateY(-1px);box-shadow:0 7px 16px rgba(0,0,0,.35);outline:none}',
      'button.rbc-pb-card:focus-visible{box-shadow:0 0 0 2px #071321,0 0 0 4px #4ee3ff}',
      '.rbc-pb-card.is-selected{border-color:#4ee3ff;box-shadow:inset 0 0 0 1px rgba(78,227,255,.5),0 0 16px rgba(78,227,255,.16);background:linear-gradient(160deg,#123451,#0b2034)}',
      '.rbc-pb-card.is-active{border-color:rgba(188,255,77,.65)}',
      '.rbc-pb-card.is-selected.is-active{border-color:#4ee3ff}',
      '.rbc-pb-saved{cursor:default}',
      '.rbc-pb-card-head{display:flex;align-items:center;justify-content:space-between;gap:5px;min-height:19px}',
      '.rbc-pb-card-cat{font:800 8.5px/1.1 "Arial Narrow",Arial,sans-serif;letter-spacing:.13em;color:#68c8e8;text-transform:uppercase}',
      '.rbc-pb-card-name{font:900 13px/1.1 Bahnschrift,"Arial Narrow",Arial,sans-serif;letter-spacing:.04em;color:#f5fcff;text-transform:uppercase;overflow-wrap:anywhere}',
      '.rbc-pb-card-sub{font:600 10px/1.3 "Arial Narrow",Arial,sans-serif;color:#91b4ca;letter-spacing:.04em;text-transform:uppercase;overflow-wrap:anywhere}',
      '.rbc-pb-card-actions{display:flex;gap:6px;margin-top:2px}',
      '.rbc-pb-card-actions .rbc-pb-btn{flex:1 1 0;padding-left:8px;padding-right:8px}',
      '.rbc-pb-detail{min-width:0;position:sticky;top:0;max-height:calc(96vh - 180px);overflow:auto;scrollbar-width:thin;scrollbar-color:#315c7a #071321}',
      '.rbc-pb-detail .rbc-pb-actions{position:sticky;bottom:-2px;z-index:2;margin-top:4px;padding:10px 0 2px;background:linear-gradient(180deg,rgba(8,27,45,0),rgba(8,27,45,.96) 32%)}',
      '.rbc-pb-best{border-left:2px solid #bcff4d;padding:6px 9px;background:rgba(5,17,27,.55);font:700 10.5px/1.45 "Arial Narrow",Arial,sans-serif;letter-spacing:.035em;color:#c9e5ef;margin:0 0 10px}',
      '.rbc-pb-routes{display:grid;grid-template-columns:1fr;gap:5px}',
      '.rbc-pb-route{display:flex;align-items:center;gap:8px;padding:5px 8px;background:rgba(4,14,25,.55);border:1px solid rgba(112,188,236,.14);min-height:30px}',
      '.rbc-pb-route-pos{flex:1;min-width:0;font:700 10px/1.2 "Arial Narrow",Arial,sans-serif;letter-spacing:.07em;color:#a6c6d9;text-transform:uppercase;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.rbc-pb-route b{font:800 10.5px/1.2 Bahnschrift,"Arial Narrow",Arial,sans-serif;letter-spacing:.05em;color:#f1fbff;white-space:nowrap}',
      '.rbc-pb-dot{width:9px;height:9px;flex:0 0 auto;border-radius:50%;box-shadow:0 0 0 1px rgba(0,0,0,.7)}',
      '.rbc-pb-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0 0 11px}',
      '.rbc-pb-metric{display:flex;flex-direction:column;gap:4px;padding:9px 9px 8px;background:rgba(4,14,25,.72);border:1px solid rgba(112,188,236,.2);min-width:0}',
      '.rbc-pb-metric small{font:800 8px/1.2 "Arial Narrow",Arial,sans-serif;letter-spacing:.13em;color:#7fa6c0;text-transform:uppercase}',
      '.rbc-pb-metric b{font:900 18px/1 Bahnschrift,"Arial Narrow",Arial,sans-serif;color:#fff;letter-spacing:.02em;white-space:nowrap}',
      '.rbc-pb-metric span{font:600 9.5px/1.3 "Arial Narrow",Arial,sans-serif;color:#9cbfd3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.rbc-pb-scheme .rbc-pb-desc{margin-bottom:8px}',
      '.rbc-pb-slots{margin-bottom:8px}',
      '.rbc-pb-editrow{display:grid;grid-template-columns:minmax(104px,.8fr) minmax(0,1.2fr);align-items:center;gap:9px;padding:7px 0;border-bottom:1px solid rgba(112,188,236,.14)}',
      '.rbc-pb-editrow:last-child{border-bottom:0}',
      '.rbc-pb-editwho{display:flex;align-items:center;gap:7px;min-width:0;flex-wrap:wrap}',
      '.rbc-pb-editwho b{font:800 10px/1.2 Bahnschrift,"Arial Narrow",Arial,sans-serif;letter-spacing:.07em;color:#d9edf8;white-space:nowrap}',
      '.rbc-pb-editwho small{font:700 9.5px/1.2 "Arial Narrow",Arial,sans-serif;letter-spacing:.06em;color:#7fa6c0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}',
      '.rbc-pb-select{width:100%;min-height:42px;padding:8px 10px;background:#071a2b;color:#f1fbff;border:1px solid rgba(112,188,236,.42);border-radius:2px;font:700 11px/1.2 Bahnschrift,"Arial Narrow",Arial,sans-serif;letter-spacing:.04em}',
      '.rbc-pb-select:focus-visible{outline:2px solid #4ee3ff;outline-offset:1px}',
      '.rbc-pb-editor-actions{margin-top:0}',
      '.rbc-pb-status{position:absolute;left:50%;bottom:12px;transform:translate(-50%,12px);z-index:5;max-width:90%;padding:8px 14px;border:1px solid rgba(188,255,77,.6);background:rgba(5,20,17,.96);color:#dcffb0;font:700 10.5px/1.3 "Arial Narrow",Arial,sans-serif;letter-spacing:.07em;text-transform:uppercase;text-align:center;opacity:0;pointer-events:none;transition:opacity .15s ease,transform .15s ease}',
      '.rbc-pb-status.is-shown{opacity:1;transform:translate(-50%,0)}',
      '@media(max-width:840px){.rbc-pb-frame{height:min(780px,97vh)}.rbc-pb-top{padding:12px 14px 11px;align-items:flex-start}.rbc-pb-situation{max-width:56%;gap:6px}.rbc-pb-exit{min-height:34px;padding:7px 10px}.rbc-pb-title{font-size:clamp(16px,4.5vw,22px)}.rbc-pb-eyebrow{font-size:8.5px;letter-spacing:.16em}.rbc-pb-body{padding:13px 14px 12px}.rbc-pb-tabs{padding:0 10px}.rbc-pb-tab{padding:11px 11px 9px;font-size:10px}}',
      '@media(max-width:700px){.rbc-pb-grid2{grid-template-columns:minmax(0,1fr)}.rbc-pb-detail{position:static;max-height:none;overflow:visible}.rbc-pb-detail .rbc-pb-actions{position:static;background:none;padding:0}}',
      '@media(max-width:540px){.rbc-pb-frame{height:97vh;width:99vw}.rbc-pb-mark{width:36px;height:36px;font-size:15px}.rbc-pb-brand{gap:9px}.rbc-pb-title{white-space:normal;font-size:16px;line-height:1.02}.rbc-pb-eyebrow{display:none}.rbc-pb-situation{max-width:52%}.rbc-pb-down{padding:5px 8px}.rbc-pb-down small{font-size:7.5px}.rbc-pb-down b{font-size:12px}.rbc-pb-situation>.rbc-pb-chip{display:none}.rbc-pb-body{padding:11px 10px 10px}.rbc-pb-panel{padding:11px}.rbc-pb-cards{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.rbc-pb-card{padding:6px;gap:5px}.rbc-pb-card-name{font-size:11.5px}.rbc-pb-card-sub{font-size:8.5px}.rbc-pb-card-actions{flex-direction:column}.rbc-pb-card-actions .rbc-pb-btn{width:100%}.rbc-pb-metrics{grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}.rbc-pb-metric{padding:7px 6px}.rbc-pb-metric b{font-size:15px}.rbc-pb-metric span{font-size:8.5px;white-space:normal}.rbc-pb-editrow{grid-template-columns:minmax(86px,.9fr) minmax(0,1.1fr);gap:7px}.rbc-pb-editwho small{display:none}.rbc-pb-btn{min-height:42px;padding:9px 11px;font-size:10px}.rbc-pb-btn.is-small{min-height:38px}.rbc-pb-actions{gap:6px}.rbc-pb-tab b{display:none}.rbc-pb-tab{padding:11px 10px 9px}.rbc-pb-field-panel{padding:9px}.rbc-pb-status{bottom:8px;font-size:9px}}',
      '@media(max-height:520px){.rbc-pb-frame{height:97vh}.rbc-pb-grid2{grid-template-columns:minmax(0,1fr)}.rbc-pb-detail{position:static;max-height:none;overflow:visible}.rbc-pb-detail .rbc-pb-actions{position:static;background:none;padding:0}.rbc-pb-fieldbox{max-width:520px}.rbc-pb-top{padding:9px 14px 8px}.rbc-pb-eyebrow{display:none}.rbc-pb-body{padding:10px 14px}}',
      '@media(prefers-reduced-motion:reduce){.rbc-pb-card,.rbc-pb-status{transition:none}}'
    ].join('');
    doc.head.appendChild(css);
    button = doc.createElement('button');
    button.type = 'button';
    button.id = 'rbc-play-btn';
    button.className = 'rbc-play-btn';
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-label', 'Open Playbook Command Center');
    button.style.display = 'none';
    button.addEventListener('click', function (ev) { if (ev.preventDefault) ev.preventDefault(); if (ev.stopPropagation) ev.stopPropagation(); view.tab = 'plan'; editing = null; open('plan'); });
    panel = doc.createElement('div');
    panel.id = 'rbc-pb-screen';
    panel.className = 'rbc-pb-screen';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', 'Playbook Command Center');
    panel.setAttribute('tabindex', '-1');
    panel.style.display = 'none';
    panel.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { if (ev.preventDefault) ev.preventDefault(); close(); } });
    shield(button); shield(panel);
    // Capture on window so the game's own key handlers cannot take Tab or Escape first.
    if (root.addEventListener) root.addEventListener('keydown', function (ev) {
      if (!panel || panel.style.display === 'none') return;
      var key = ev && ev.key;
      if (key === 'Escape') { if (ev.preventDefault) ev.preventDefault(); if (ev.stopPropagation) ev.stopPropagation(); close(); return; }
      if (key !== 'Tab' || !panel.querySelectorAll) return;
      var nodes = Array.prototype.filter.call(panel.querySelectorAll('button,select,input,[tabindex]'), function (el) {
        return !el.disabled && el.tabIndex !== -1 && el.offsetParent !== null;
      });
      if (!nodes.length) return;
      var first = nodes[0], last = nodes[nodes.length - 1], active = doc && doc.activeElement;
      var outside = !active || active === panel || (doc && panel.contains && !panel.contains(active));
      var go = null;
      if (ev.shiftKey && (active === first || outside)) go = last;
      else if (!ev.shiftKey && (active === last || outside)) go = first;
      if (!go) return;
      if (ev.preventDefault) ev.preventDefault(); if (ev.stopPropagation) ev.stopPropagation();
      try { go.focus(); } catch (_) {}
    }, true);
    doc.body.appendChild(button);
    doc.body.appendChild(panel);
  }

  function paused() {
    try { return list(CONTROLLER).length === 0; } catch (_) { return true; }
  }
  function tick() {
    if (!button) return;
    var c = preSnap();
    if (!c) {
      if (button.style.display !== 'none') button.style.display = 'none';
      if (panel && panel.style.display !== 'none' && (panel.style.display === 'flex' || paused())) close();
      return;
    }
    try { apply(); } catch (e) { console.warn('[Playbook]', e); }
    var label = 'PLAYBOOK: ' + state.call;
    if (button.textContent !== label) button.textContent = label;
    if (button.style.setProperty) button.style.setProperty('--rbc-pb-accent', teamColor()); else button.style['--rbc-pb-accent'] = teamColor();
    var hostDoc = doc || root.document;
    var other = hostDoc && hostDoc.querySelectorAll ? Array.prototype.some.call(hostDoc.querySelectorAll('.rbc-ui-screen'), function (s) { return s !== panel && s.style.display === 'flex'; }) : false;
    var pauseOpen = hostDoc && hostDoc.querySelector ? !!hostDoc.querySelector('#rbc-pause[style*="flex"]') : false;
    var shown = other || (panel && panel.style.display === 'flex') || pauseOpen ? 'none' : 'flex';
    if (button.style.display !== shown) button.style.display = shown;
  }

  root.RBC27Playbook = {
    open: function (tab) { editing = null; view.tab = tab || 'plan'; open(view.tab); },
    call: call,
    state: function () { return state; },
    presets: function () { return PRESET_DEFS.map(function (d) { return { id: d.id, name: d.name, cat: d.cat, desc: d.desc, best: d.best, play: d.play }; }); },
    categories: function () { return CATEGORIES.slice(); },
    labels: function () { return LABEL; },
    spots: function () { return SPOTS.map(function (s) { return { id: s.id, label: s.label }; }); },
    recommend: recommend,
    readSituation: readSituation,
    tick: tick
  };
  function start() { build(); if (root.setInterval) root.setInterval(tick, 100); }
  if (root.document && root.document.body) start(); else if (root.document) root.document.addEventListener('DOMContentLoaded', start);
})(typeof window !== 'undefined' ? window : null);
