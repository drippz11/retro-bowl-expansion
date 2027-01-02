/* Professional difficulty (above Heisman Realism).
 *
 * The fifth difficulty button lives in gameplay/difficulty.js (patched by
 * patch-professional.mjs). Base coverage and pocket tuning scale across all levels. Additional features apply on Professional
 * offline, and turns Professional from a label into football:
 *   - CPU pass rush: rating-scaled line resistance + first-step acceleration.
 *   - Disguised pressure: called blitzers align as coverage before the snap.
 *   - Adaptive coverage: repeated targets, routes, concepts, runs and holds
 *     shift coverage weights, fronts, safety help and blitz rate.
 *   - User QB pressure errors: release-direction error from pocket pressure,
 *     QB skill, fatigue, weather and home-field noise (bounded, never scripted).
 *   - CPU offense: clock, score, down/distance, team identity, personnel and
 *     the user's defensive tendencies drive the next play call.
 *   - Running/scrambling: quicker reads, better pursuit angles/closing burst
 *     and faster coverage rally on QB scrambles, all rated and condition-scaled.
 *   - Tackling and coverage: rated wrap-ups and faster route recovery.
 *   - Weather/HFA/fatigue: amplified through ratings and conditions.
 * No ratings are overwritten, no opponent becomes 5-star, and online/two-human
 * games are untouched.
 */
(function (root) {
  'use strict';
  if (!root || root.RBC27Professional || !root.RBC27) return;
  var R = root.RBC27;
  var OWNER = 'gameplay/professional';
  var VERSION = '1.2.0';
  var OFFENSE_ASSET = 0x6c, DEFENSE_ASSET = 0x6d;
  var CALLS = ['run', 'short', 'medium', 'long'];
  var DEEP_RE = /(post|streak|corner|seam|fade|wheel|deep|fly|vertical|go_?route|out_?and_?up)/i;
  var SHORT_RE = /(quick|slant|flat|out|screen|swing|texas|stick|hitch|spot|angle|speed_?out|drag|shallow)/i;
  var CROSS_RE = /(cross|drag|dig|mesh|shallow|under|in_?route|deep_?over)/i;

  // ---- Small helpers -------------------------------------------------------
  function num(v, d) { v = Number(v); return Number.isFinite(v) ? v : d; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function round(v, d) { var p = Math.pow(10, d || 0); return Math.round(v * p) / p; }
  function controller() {
    try { return R.controller ? R.controller() : null; } catch (_) { return null; }
  }
  function online() { try { return !!(R.online && R.online()); } catch (_) { return false; } }
  function bothHuman() { try { return !!(R.bothHuman && R.bothHuman()); } catch (_) { return false; } }
  function setting() {
    try {
      var d = root.RBC27Difficulty;
      var n = d && typeof d.setting === 'function' ? Number(d.setting()) : 4;
      return Number.isFinite(n) ? n : 4;
    } catch (_) { return 4; }
  }
  function selected() { return setting() === 5 && !online() && !bothHuman(); }
  function active(cont) {
    if (!selected() || bothHuman()) return false;
    cont = cont || controller();
    return !!(cont && typeof cont === 'object' &&
      (cont.gmlteam || cont.gmlteam_offense !== undefined || cont.gmlteam_score || cont.gmlstate !== undefined));
  }
  function sideInfo(c) {
    if (!c) return null;
    var human = Number(c.gmlhuman_team), off = Number(c.gmlpossession);
    if ((human !== 0 && human !== 1) || (off !== 0 && off !== 1)) return null;
    return { human: human, off: off, userOffense: off === human };
  }
  function isCpuDefense(c) { var s = sideInfo(c); return !!(s && s.userOffense); }
  function isCpuOffense(c) { var s = sideInfo(c); return !!(s && !s.userOffense); }
  function clockSeconds(c) {
    return Math.max(0, num(c && c.gmlminutes, 0) * 60 + num(c && c.gmlseconds, 0));
  }
  function readMapVal(map, key) {
    if (map == null || map === -4) return undefined;
    if (typeof map !== 'object' && typeof root.ds_map_find_value !== 'function') return undefined;
    try { return root.ds_map_find_value(map, key); } catch (_) { return undefined; }
  }
  function readMap(p, key) {
    return p ? readMapVal(p.gmlpmap, key) : undefined;
  }
  function liveList(asset) {
    try {
      if (typeof root.YYASSET_REF !== 'function' || typeof root.GetWithArray !== 'function') return [];
      var arr = root.GetWithArray(root.YYASSET_REF(asset));
      return Array.isArray(arr) ? arr.filter(Boolean) : [];
    } catch (_) { return []; }
  }
  function offensePlayers() {
    return liveList(OFFENSE_ASSET).filter(function (p) {
      return p && !p.gmldead && p.gmloffense !== false &&
        (p.gmloffense === true || p.gmlposition != null);
    });
  }
  function defensePlayers() {
    return liveList(DEFENSE_ASSET).filter(function (p) {
      return p && !p.gmldead && p.gmloffense !== true;
    });
  }
  function resolveRef(id) {
    if (id == null || id === -4) return null;
    if (typeof id === 'object' && id.gmlposition !== undefined) return id;
    try { var a = root.GetWithArray(id); return a && a[0]; } catch (_) { return null; }
  }
  function rawAttr(p, key, fallback) {
    var v = Number(readMap(p, key));
    if (Number.isFinite(v) && v > 0) return v;
    if (p) {
      v = Number(p['gml' + key]);
      if (Number.isFinite(v) && v > 0) return v;
      var alt = key === 'stamina' ? Number(p.gmlstamina) : NaN;
      if (Number.isFinite(alt) && alt > 0) return alt;
    }
    return fallback == null ? 5 : fallback;
  }
  function attrNum(p, key, fallback) { return clamp(rawAttr(p, key, fallback), 1, 10); }
  function conditionNum(p) {
    var c = Number(readMap(p, 'condition'));
    if (Number.isFinite(c)) return clamp(c / 100, 0, 1);
    return 1;
  }
  // Stamina rating and roster condition both matter; a tired team loses more
  // than a fresh one without turning an average starter into a bad player.
  function fitness(p) {
    if (!p) return 1;
    var st = attrNum(p, 'stamina', 5) / 10;
    var cond = conditionNum(p);
    return clamp((0.72 + 0.28 * st) * (0.85 + 0.15 * cond), 0.4, 1);
  }
  function powerOf(p) {
    if (!p) return 5;
    try {
      var r = root.RBGameplayRatings;
      if (r && typeof r.power === 'function') {
        var v = Number(r.power(p));
        if (Number.isFinite(v)) return clamp(v, 1, 10);
      }
    } catch (_) {}
    if (Number.isFinite(Number(p.power))) return clamp(Number(p.power), 1, 10);
    return (attrNum(p, 'strength', 5) + attrNum(p, 'skill', 5)) / 2;
  }
  function profileOf(c, side) {
    try {
      var f = root.RBFootballIQ;
      if (f && typeof f.profileForTeam === 'function') {
        var p = f.profileForTeam(c, side);
        if (p && typeof p === 'object') return p;
      }
    } catch (_) {}
    return { offense: 'multiple', defense: '4-3', aggression: 55, tempo: 60, discipline: 65,
      offenseRating: 5, defenseRating: 5, climate: 'mild', source: 'fallback' };
  }
  function weatherOf(c) {
    try {
      var f = root.RBFootballIQ;
      if (f && typeof f.weatherFor === 'function') {
        var w = f.weatherFor(c);
        if (w && w.effects) return w;
      }
    } catch (_) {}
    return { id: 'clear', label: 'CLEAR', indoor: false, tempF: 65, windMph: 0,
      effects: { passAccuracy: 0, kickDifficulty: 0, runBias: 0 } };
  }
  function crowdOf(c) {
    try {
      var f = root.RBFootballIQ;
      if (f && typeof f.crowdFor === 'function') {
        var w = f.crowdFor(c);
        if (w && typeof w === 'object') return w;
      }
    } catch (_) {}
    return { noise: 50, homeSide: 1, neutral: false, homeAdvantage: 0.5 };
  }
  function homeSideOf(c) {
    var cr = crowdOf(c);
    if (cr && cr.neutral) return null;
    if (cr && (cr.homeSide === 0 || cr.homeSide === 1)) return cr.homeSide;
    if (c && (c.gmlneutral === true || c.rbNeutral === true)) return null;
    return null;
  }
  function elapsedMs(c) {
    try {
      var start = Number(c && c.gmlplay_start);
      var now = root.g_pBuiltIn && typeof root.g_pBuiltIn.get_current_time === 'function' ?
        Number(root.g_pBuiltIn.get_current_time()) : NaN;
      if (Number.isFinite(start) && Number.isFinite(now) && now >= start) {
        var dt = now - start;
        if (dt >= 0 && dt < 20000) return dt;
      }
    } catch (_) {}
    return 900;
  }
  function teamKey(c) {
    try {
      var a = c.gmlteam && c.gmlteam[0], b = c.gmlteam && c.gmlteam[1];
      if (!a || !b) return '';
      return String(readMapVal(a, 'uid') || readMapVal(a, 'name') || '') + '|' +
        String(readMapVal(b, 'uid') || readMapVal(b, 'name') || '');
    } catch (_) { return ''; }
  }
  function findQb() {
    var list = offensePlayers();
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      if (p && !p.gmldead && Number(p.gmlposition) === 1) return p;
    }
    return null;
  }
  function nearestDefender(qb, list) {
    var best = Infinity, close = 0;
    if (!qb || !list) return { distance: Infinity, close: 0 };
    for (var i = 0; i < list.length; i++) {
      var d = list[i];
      if (!d || d.gmldead) continue;
      // A rusher still engaged by a blocker is not free pressure. This is the
      // engine's own convention for occupied defenders.
      if (d.gmltackling && d.gmltackling !== -4) continue;
      var dist = Math.hypot(num(d.x, 0) - num(qb.x, 0), num(d.y, 0) - num(qb.y, 0));
      if (dist < best) best = dist;
      if (dist <= 85) close++;
    }
    return { distance: best, close: close };
  }

  // ---- Pure football math --------------------------------------------------
  function pressureFrom(nearest, closeCount, elapsed) {
    nearest = Number(nearest);
    if (!Number.isFinite(nearest) || nearest >= 150) return 0;
    var prox = clamp((150 - nearest) / 115, 0, 1);
    var close = clamp(num(closeCount, 0), 0, 4) / 4;
    var time = clamp((num(elapsed, 0) - 600) / 1400, 0, 0.55);
    return clamp(prox * 0.82 + time * 0.32 + close * 0.12, 0, 1);
  }
  function weatherAccuracyMultiplier(weather) {
    var wx = (weather && weather.effects) || {};
    var indoor = !!(weather && weather.indoor);
    var m = 1 + clamp(-num(wx.passAccuracy, 0) * 5, 0, 0.4);
    if (!indoor) m += clamp((num(weather && weather.windMph, 0) - 15) / 80, 0, 0.16);
    return m;
  }
  function crowdMultiplier(weatherOrCrowd, homeSide, offSide, neutral) {
    if (neutral || (homeSide !== 0 && homeSide !== 1) || (offSide !== 0 && offSide !== 1)) return 1;
    var noise = clamp(num(weatherOrCrowd && weatherOrCrowd.noise, 50) / 100, 0, 1);
    return offSide === homeSide ? 0.95 : 1 + 0.25 * noise;
  }
  // Returns a throw-direction error in degrees, negative left / positive right.
  function throwError(opts) {
    opts = opts || {};
    var p = clamp(num(opts.pressure, 0), 0, 1);
    if (p <= 0.02) return 0;
    var skill = clamp(num(opts.skill, 5), 1, 10);
    var fit = clamp(num(opts.fitness, 1), 0.35, 1);
    var skillMul = clamp(1.3 - 0.075 * skill, 0.42, 1.1);
    var fatigueMul = 1 + (1 - fit) * 0.9;
    var weatherMul = weatherAccuracyMultiplier(opts.weather);
    var crowdMul = crowdMultiplier(opts.crowd, opts.homeSide, opts.offSide, opts.neutral);
    var base = 7.6 * Math.pow(p, 1.45) * skillMul * weatherMul * fatigueMul * crowdMul;
    if (opts.lob) base *= 0.85;
    base = clamp(base, 0, 8);
    var roll = Number.isFinite(Number(opts.roll)) ? clamp(Number(opts.roll), 0, 0.999999) : Math.random();
    return clamp(base * (roll * 2 - 1), -8, 8);
  }
  function cpuPressureReduction(pressure, skill, fit, weather) {
    var p = clamp(num(pressure, 0), 0, 1);
    if (p <= 0.04) return 0;
    var sk = clamp(num(skill, 5), 1, 10);
    var f = clamp(num(fit, 1), 0.35, 1);
    var wx = 1 + clamp(-num(weather && weather.effects && weather.effects.passAccuracy, 0) * 3, 0, 0.25);
    return clamp(0.11 * p * (1.15 - 0.06 * sk) * (1 + (1 - f) * 0.6) * wx, 0, 0.22);
  }
  // Pass protection multiplier for the user's OL when the CPU rushes.
  function passBlockFactor(rushRating, olRating, olFitness) {
    var rush = clamp(num(rushRating, 5), 1, 10), ol = clamp(num(olRating, 5), 1, 10);
    var fit = clamp(num(olFitness, 1), 0.35, 1);
    var edge = clamp((rush - ol) / 8, -0.6, 0.6);
    var f = 0.815 - 0.22 * edge;
    f *= 0.92 + 0.08 * fit;
    return clamp(f, 0.68, 0.96);
  }
  function tackleFactor(tacklerPower, carrierPower, tacklerFit, carrierFit) {
    var gap = clamp(num(tacklerPower, 5) - num(carrierPower, 5), -9, 9);
    var tf = clamp(num(tacklerFit, 1), 0.35, 1), cf = clamp(num(carrierFit, 1), 0.35, 1);
    var f = 1 + 0.11 + 0.027 * gap;
    f *= 0.94 + 0.06 * tf;
    f *= 1.06 - 0.06 * cf;
    return clamp(f, 0.82, 1.28);
  }
  function scrambleFactor(skill, fit, repeated) {
    var s = clamp(num(skill, 5), 1, 10) / 10;
    var f = 0.76 - 0.19 * s + (1 - clamp(num(fit, 1), 0.35, 1)) * 0.15;
    if (repeated) f *= 0.94;
    return clamp(f, 0.54, 0.95);
  }
  function readFactor(skill, fit, repeated) {
    var s = clamp(num(skill, 5), 1, 10) / 10;
    var f = 0.69 - 0.19 * s + (1 - clamp(num(fit, 1), 0.35, 1)) * 0.12;
    if (repeated) f *= 0.9;
    return clamp(f, 0.44, 0.94);
  }
  function recoveryFactor(skill, fit, repeated) {
    var s = clamp(num(skill, 5), 1, 10) / 10;
    var f = 0.81 - 0.33 * s + (1 - clamp(num(fit, 1), 0.35, 1)) * 0.12;
    if (repeated) f *= 0.9;
    return clamp(f, 0.42, 0.96);
  }
  function pursuitBurst(speed, fit, repeated) {
    var sp = clamp(num(speed, 5), 1, 10) / 10;
    var f = (0.04 + 0.035 * sp) * (0.6 + 0.4 * clamp(num(fit, 1), 0.35, 1));
    if (repeated) f *= 1.15;
    return clamp(f, 0, 0.075);
  }
  function rushAccelFactor(power, fit) {
    var p = clamp(num(power, 5), 1, 10) / 10;
    var f = 1 + (0.10 + 0.10 * p) * (0.7 + 0.3 * clamp(num(fit, 1), 0.35, 1));
    return clamp(f, 1.06, 1.20);
  }
  function routeDepth(routes) {
    var text = Array.isArray(routes) ? routes.join(' ') : String(routes || '');
    if (CROSS_RE.test(text)) return 'cross';
    if (DEEP_RE.test(text)) return 'deep';
    if (SHORT_RE.test(text)) return 'short';
    return 'medium';
  }
  function normalizePass(p) {
    p = p || {};
    var routes = Array.isArray(p.routes) ? p.routes.map(String) : [];
    var text = routes.join(' ') + ' ' + String(p.routeName || '');
    var depth = p.depth || p.routeDepth || routeDepth(text);
    return {
      kind: 'pass', targetKey: p.targetKey == null ? null : p.targetKey,
      targetPos: p.targetPos == null ? null : Number(p.targetPos),
      routes: routes, routeName: p.routeName ? String(p.routeName) : '',
      concept: p.concept ? String(p.concept) : '',
      depth: depth, routeDepth: depth,
      deep: depth === 'deep', short: depth === 'short', cross: depth === 'cross',
      holdMs: num(p.holdMs, 0), snap: p.snap
    };
  }
  function analyzeTendency(plays, passes) {
    plays = Array.isArray(plays) ? plays.slice(-10) : [];
    var passList = (Array.isArray(passes) ? passes.slice() : plays.filter(function (p) { return p && p.kind === 'pass'; }))
      .map(normalizePass).slice(-12);
    var recent = plays.slice(-8);
    var n = recent.length;
    var runs = 0, passPlays = 0;
    recent.forEach(function (p) { if (p && p.kind === 'run') runs++; else if (p && p.kind === 'pass') passPlays++; });
    var targetCounts = {}, routeCounts = {}, conceptCounts = {};
    passList.forEach(function (p) {
      if (p.targetKey) targetCounts[p.targetKey] = (targetCounts[p.targetKey] || 0) + 1;
      if (p.routeName) routeCounts[p.routeName] = (routeCounts[p.routeName] || 0) + 1;
      if (p.concept) conceptCounts[p.concept] = (conceptCounts[p.concept] || 0) + 1;
    });
    function topOf(counts) {
      var best = null, bestN = 0;
      for (var k in counts) if (counts[k] > bestN) { best = k; bestN = counts[k]; }
      return { key: best, count: bestN };
    }
    var lastPass = passList.length ? passList[passList.length - 1] : null;
    var last = recent.length ? recent[recent.length - 1] : null;
    var sameTargetStreak = 0, sameRouteStreak = 0, sameConceptStreak = 0;
    if (lastPass) {
      for (var i = passList.length - 1; i >= 0; i--) {
        if (lastPass.targetKey && passList[i].targetKey === lastPass.targetKey) sameTargetStreak++; else break;
      }
      for (i = passList.length - 1; i >= 0; i--) {
        if (lastPass.routeName && passList[i].routeName === lastPass.routeName) sameRouteStreak++; else break;
      }
      for (i = passList.length - 1; i >= 0; i--) {
        if (lastPass.concept && passList[i].concept === lastPass.concept) sameConceptStreak++; else break;
      }
    }
    var consecutiveRuns = 0, consecutivePasses = 0;
    for (i = recent.length - 1; i >= 0; i--) {
      if (recent[i] && recent[i].kind === 'run') consecutiveRuns++; else break;
    }
    for (i = recent.length - 1; i >= 0; i--) {
      if (recent[i] && recent[i].kind === 'pass') consecutivePasses++; else break;
    }
    var deep = 0, short = 0, cross = 0, holdSum = 0, holdN = 0;
    passList.forEach(function (p) {
      if (p.deep) deep++; else if (p.short) short++; else if (p.cross) cross++;
      if (p.holdMs > 0) { holdSum += p.holdMs; holdN++; }
    });
    var passN = passList.length || 0;
    var topTarget = topOf(targetCounts), topRoute = topOf(routeCounts), topConcept = topOf(conceptCounts);
    var targetShare = lastPass && lastPass.targetKey && passN ? (targetCounts[lastPass.targetKey] || 0) / passN : 0;
    var routeShare = lastPass && lastPass.routeName && passN ? (routeCounts[lastPass.routeName] || 0) / passN : 0;
    var conceptShare = lastPass && lastPass.concept && passN ? (conceptCounts[lastPass.concept] || 0) / passN : 0;
    var repeatedTarget = passN >= 3 && (sameTargetStreak >= 2 || (passN >= 4 && targetShare >= 0.5));
    var repeatedRoute = passN >= 3 && (sameRouteStreak >= 2 || (passN >= 4 && routeShare >= 0.5));
    var repeatedConcept = passN >= 3 && (sameConceptStreak >= 2 || (passN >= 4 && conceptShare >= 0.5));
    var deepRate = passN ? deep / passN : 0, shortRate = passN ? short / passN : 0, crossRate = passN ? cross / passN : 0;
    return {
      samples: n, passSamples: passN, runRate: n ? runs / n : 0, passRate: n ? passPlays / n : 0,
      consecutiveRuns: consecutiveRuns, consecutivePasses: consecutivePasses,
      sameTargetStreak: sameTargetStreak, sameRouteStreak: sameRouteStreak, sameConceptStreak: sameConceptStreak,
      targetShare: targetShare, routeShare: routeShare, conceptShare: conceptShare,
      repeatedTarget: repeatedTarget, repeatedRoute: repeatedRoute, repeatedConcept: repeatedConcept,
      repeatedDeep: passN >= 3 && deepRate >= 0.45, repeatedShort: passN >= 3 && shortRate >= 0.55,
      repeatedCross: passN >= 3 && crossRate >= 0.4,
      deepRate: deepRate, shortRate: shortRate, crossRate: crossRate,
      avgHoldMs: holdN ? holdSum / holdN : 0,
      topTarget: topTarget.key, topTargetCount: topTarget.count,
      topRoute: topRoute.key, topConcept: topConcept.key,
      lastKind: last ? last.kind : null,
      lastTargetKey: lastPass ? lastPass.targetKey : null,
      lastTargetPos: lastPass ? lastPass.targetPos : null,
      lastRouteName: lastPass ? lastPass.routeName : null
    };
  }
  function coverageFactors(t) {
    var f = [0, 0, 0, 0, 0];
    if (!t) return f;
    if (t.passSamples >= 3) {
      if (t.repeatedDeep) { f[2] += 0.25; f[3] += 0.30; f[4] += 0.05; }
      if (t.repeatedShort) { f[0] += 0.06; f[1] += 0.20; f[2] += 0.22; f[3] += 0.08; f[4] -= 0.04; }
      if (t.repeatedCross) { f[1] += 0.20; f[2] += 0.04; f[3] += 0.16; }
      if (t.repeatedTarget) { f[0] += 0.12; f[1] += 0.22; f[2] -= 0.02; f[3] += 0.06; f[4] -= 0.02; }
      if (t.repeatedConcept) { f[0] += 0.08; f[1] += 0.16; f[2] += 0.02; f[3] += 0.10; }
      if (t.avgHoldMs >= 2600) { f[1] += 0.05; f[2] += 0.12; f[3] += 0.14; f[4] += 0.04; }
    }
    if (t.samples >= 3) {
      if (t.runRate >= 0.58 || t.consecutiveRuns >= 2) { f[0] += 0.16; f[1] += 0.22; f[2] -= 0.06; f[3] += 0.10; f[4] -= 0.04; }
      if (t.passRate >= 0.62 || t.consecutivePasses >= 2) { f[1] += 0.04; f[2] += 0.12; f[3] += 0.12; }
    }
    return f;
  }
  function applyCoverageFactors(row, factors) {
    if (!Array.isArray(row) || row.length !== 5 || !Array.isArray(factors)) return row;
    var out = row.map(function (w, i) {
      return Math.max(0, num(w, 0)) * clamp(1 + num(factors[i], 0), 0.05, 5);
    });
    if (!(num(row[4], 0) > 0)) out[4] = 0;
    var total = out.reduce(function (a, b) { return a + b; }, 0);
    return total > 0 ? out : row;
  }
  function blitzDelta(t) {
    if (!t) return 0;
    var d = 0;
    if (t.passSamples >= 3) {
      if (t.avgHoldMs >= 2600) d += 0.14;
      if (t.repeatedDeep) d += 0.10;
      if (t.repeatedTarget) d += 0.04;
      if (t.repeatedShort && t.avgHoldMs > 0 && t.avgHoldMs < 1400) d -= 0.03;
    }
    if (t.samples >= 3 && t.consecutivePasses >= 2) d += 0.06;
    if (t.samples >= 3 && t.consecutiveRuns >= 2) d += 0.05;
    if (t.passSamples >= 4 && t.passRate >= 0.65) d += 0.04;
    return clamp(d, -0.06, 0.22);
  }
  function frontFor(t, baseFront) {
    if (!t || t.samples < 3) return baseFront;
    if (t.runRate >= 0.58 || t.consecutiveRuns >= 2) return 'pinched';
    if (t.passSamples >= 3 && (t.repeatedDeep || t.repeatedShort || t.avgHoldMs >= 2600 ||
        t.passRate >= 0.62 || t.consecutivePasses >= 2)) return 'spread';
    return baseFront;
  }
  function shadeWeight(t) {
    if (!t || t.passSamples < 3 || !t.lastTargetKey) return 0;
    var w = 0;
    if (t.repeatedTarget) {
      w = Math.max(w, Math.min(0.62, 0.28 + t.targetShare * 0.7 + (t.sameTargetStreak >= 2 ? 0.12 : 0)));
    }
    if (t.repeatedDeep && t.topTarget === t.lastTargetKey) w = Math.max(w, 0.55);
    if (t.repeatedConcept) w = Math.max(w, 0.32);
    return clamp(w, 0, 0.65);
  }
  function disguiseChance(profile, tendency) {
    var agg = clamp(num(profile && profile.aggression, 55), 1, 99);
    var dr = clamp(num(profile && profile.defenseRating, 5), 1, 10);
    var p = 0.40 + (agg - 50) / 240 + (dr - 5) * 0.045;
    if (tendency && (tendency.passRate >= 0.58 || tendency.repeatedDeep)) p += 0.10;
    if (tendency && tendency.repeatedTarget) p += 0.06;
    return clamp(p, 0.25, 0.8);
  }
  function analyzeDefenseSamples(samples) {
    samples = Array.isArray(samples) ? samples.slice(-8) : [];
    var n = samples.length, coverCounts = [0, 0, 0, 0, 0], blitz = 0;
    samples.forEach(function (s) {
      if (!s) return;
      var c = Number(s.coverage);
      if (c >= 0 && c <= 4) coverCounts[c]++;
      if (s.blitz) blitz++;
    });
    var last = n ? samples[n - 1] : null;
    var lastCoverage = last && Number.isFinite(Number(last.coverage)) ? Number(last.coverage) : null;
    var sameCoverageStreak = 0;
    if (lastCoverage !== null) {
      for (var i = n - 1; i >= 0; i--) {
        if (Number(samples[i].coverage) === lastCoverage) sameCoverageStreak++; else break;
      }
    }
    var controlledPos = last && last.controlledPos != null ? Number(last.controlledPos) : null;
    var controlStreak = 0;
    if (controlledPos !== null) {
      for (var j = n - 1; j >= 0; j--) {
        if (samples[j].controlledPos != null && Number(samples[j].controlledPos) === controlledPos) controlStreak++; else break;
      }
    }
    return {
      samples: n, coverage: lastCoverage, coverCounts: coverCounts,
      blitzRate: n ? blitz / n : 0,
      manRate: n ? (coverCounts[0] + coverCounts[1]) / n : 0,
      zoneRate: n ? (coverCounts[2] + coverCounts[3] + coverCounts[4]) / n : 0,
      sameCoverageStreak: sameCoverageStreak, lastCoverage: lastCoverage,
      lastBlitz: !!(last && last.blitz), front: last && last.front ? String(last.front) : null,
      controlledPos: controlledPos, controlStreak: controlStreak
    };
  }
  var OFF_MIX = {
    'air-raid': { run: 0.15, short: 0.40, medium: 0.30, long: 0.15 },
    'spread': { run: 0.22, short: 0.36, medium: 0.28, long: 0.14 },
    'pro-style': { run: 0.34, short: 0.29, medium: 0.25, long: 0.12 },
    'west-coast': { run: 0.30, short: 0.42, medium: 0.22, long: 0.06 },
    'power-run': { run: 0.52, short: 0.20, medium: 0.18, long: 0.10 },
    'triple-option': { run: 0.65, short: 0.18, medium: 0.12, long: 0.05 },
    'run-and-shoot': { run: 0.20, short: 0.40, medium: 0.28, long: 0.12 },
    'rpo': { run: 0.38, short: 0.30, medium: 0.24, long: 0.08 },
    'pistol': { run: 0.42, short: 0.26, medium: 0.22, long: 0.10 },
    'multiple': { run: 0.35, short: 0.28, medium: 0.24, long: 0.13 }
  };
  function cpuOffenseCall(input) {
    var o = input || {}, prof = o.profile || {}, st = o.state || {}, dt = o.defenseTendency || {};
    var mix = OFF_MIX[prof.offense] || OFF_MIX.multiple;
    var w = { run: num(mix.run, 0.3), short: num(mix.short, 0.3), medium: num(mix.medium, 0.25), long: num(mix.long, 0.15) };
    var base = CALLS.indexOf(o.base) >= 0 ? o.base : null;
    if (base) w[base] += 0.14;
    var aggr = clamp(num(prof.aggression, 55), 1, 99), ag = (aggr - 50) / 100;
    var wx = (o.weather && o.weather.effects) || {}, rb = num(wx.runBias, 0);
    w.run += rb * 1.8; w.short -= rb * 0.5; w.medium -= rb * 0.5; w.long -= rb * 0.35;
    var down = clamp(Math.round(num(st.down, 1)), 1, 4), distance = Math.max(1, num(st.distance, 10));
    var spot = clamp(num(st.spot, -25), -50, 50), quarter = Math.max(1, Math.round(num(st.quarter, 1)));
    var clock = Math.max(0, num(st.clock, 900)), diff = num(st.scoreDiff, 0);
    if (down >= 3) {
      if (distance <= 2) { w.run += 0.18; w.short += 0.16; w.medium -= 0.10; w.long -= 0.12; }
      else if (distance >= 8) { w.run -= 0.18; w.short += 0.02; w.medium += 0.12; w.long += 0.06 + Math.max(0, ag) * 0.05; }
      else { w.short += 0.08; w.medium += 0.05; w.run -= 0.04; w.long -= 0.04; }
    }
    if (down === 4) {
      if (distance <= 2) { w.run += 0.08; w.short += 0.10; }
      else if (distance >= 8) { w.run -= 0.10; w.medium += 0.08; w.long += 0.08 + Math.max(0, ag) * 0.06; }
      else { w.short += 0.08; w.medium += 0.08; w.run -= 0.06; }
    }
    if (down === 2) {
      if (distance <= 3) { w.run += 0.08; w.short += 0.06; w.long -= 0.04; }
      else if (distance >= 8) { w.run -= 0.10; w.short += 0.06; w.medium += 0.06; w.long += 0.03; }
    }
    if (down === 1) {
      if (distance <= 3) w.run += 0.07;
      else if (distance >= 11) { w.run -= 0.04; w.short += 0.04; w.medium += 0.04; }
      else { w.run += 0.03; w.short += 0.02; }
    }
    if (spot >= 45) { w.run += 0.24; w.short += 0.14; w.medium -= 0.10; w.long -= 0.26; }
    else if (spot >= 35) { w.run += 0.16; w.short += 0.10; w.medium -= 0.06; w.long -= 0.16; }
    if (spot <= -35) { w.run += 0.10; w.short += 0.12; w.medium -= 0.04; w.long -= 0.14; }
    var twoMin = (quarter === 2 || quarter === 4 || quarter >= 5) && clock <= 120;
    var late = quarter >= 4, note = '';
    if (twoMin) {
      if (diff < 0) {
        w.run -= 0.35; w.short += 0.15; w.medium += 0.22; w.long += 0.16 + (diff <= -8 ? 0.06 : 0);
        if (clock <= 35) { w.short += 0.10; w.medium += 0.06; w.long += 0.08; }
        note = 'two-minute comeback';
      } else if (diff > 0) {
        w.run += 0.32; w.short += 0.10; w.medium -= 0.12; w.long -= 0.20;
        if (clock <= 40) w.run += 0.14;
        note = 'two-minute clock';
      } else {
        w.short += 0.12; w.medium += 0.15; w.run -= 0.05; w.long += 0.02;
        note = 'two-minute tie';
      }
    } else if (late) {
      if (diff > 0) {
        if (clock <= 240) { w.run += 0.28; w.short += 0.05; w.medium -= 0.10; w.long -= 0.16; note = 'four-minute lead'; }
        else if (clock <= 360) { w.run += 0.12; w.short += 0.04; w.medium -= 0.05; w.long -= 0.08; }
      } else if (diff < 0 && clock <= 300) {
        w.run -= 0.08; w.short += 0.08; w.medium += 0.10; w.long += 0.05; note = 'late comeback';
      }
    } else if (quarter === 2 && clock <= 40 && diff >= 0) {
      w.run += 0.25; w.long -= 0.10; note = 'half clock';
    }
    var offR = num(o.offenseRating, num(prof.offenseRating, 5)), defR = num(o.defenseRating, 5);
    if (offR - defR >= 2) { w.medium += 0.06; w.long += 0.05; }
    else if (defR - offR >= 2) { w.run += 0.07; w.short += 0.07; w.long -= 0.05; }
    var rbSkill = num(o.rbSkill, 0), wrSkill = num(o.wrSkill, 0);
    if (rbSkill >= 8) w.run += 0.06; else if (rbSkill > 0 && rbSkill <= 4) w.run -= 0.05;
    if (wrSkill >= 8) { w.short += 0.04; w.medium += 0.04; w.long += 0.04; }
    if (dt && num(dt.samples, 0) >= 3) {
      var dLast = dt.lastCoverage != null ? dt.lastCoverage : dt.coverage;
      if (dt.lastBlitz || num(dt.blitzRate, 0) >= 0.45 || dLast === 0) {
        w.short += 0.20; w.run += 0.08; w.long -= 0.08; note = note || 'beats pressure';
      }
      if (num(dt.manRate, 0) >= 0.55) {
        w.short += 0.12; w.run += 0.10; w.medium += 0.04; w.long -= 0.03;
        if (offR >= defR + 1) { w.long += 0.07; w.medium += 0.05; }
      }
      if (num(dt.zoneRate, 0) >= 0.6) { w.medium += 0.12; w.run += 0.08; w.short -= 0.02; w.long += 0.03; }
      if (num(dt.sameCoverageStreak, 0) >= 2 && dLast != null) {
        if (dLast === 0) { w.short += 0.20; w.run += 0.10; }
        else if (dLast === 1) { w.medium += 0.16; w.short += 0.06; w.long += 0.06; }
        else if (dLast === 2) { w.medium += 0.18; w.long += 0.10; }
        else if (dLast === 3) { w.short += 0.18; w.run += 0.14; }
        else if (dLast === 4) { w.short += 0.18; w.run += 0.16; w.long -= 0.12; }
      }
      if (dt.front === 'pinched') { w.medium += 0.10; w.short += 0.04; w.run -= 0.04; }
      else if (dt.front === 'spread') { w.run += 0.14; w.short += 0.06; w.medium -= 0.04; }
      var cp = Number(dt.controlledPos);
      if (num(dt.controlStreak, 0) >= 2 && (cp === 6 || cp === 7)) {
        w.short += 0.14; w.run += 0.05; w.long -= 0.04; note = note || 'attacks user rush';
      } else if (num(dt.controlStreak, 0) >= 2 && (cp === 8 || cp === 9)) {
        w.run += 0.12; w.short += 0.08; w.medium -= 0.02;
      }
    }
    var recent = Array.isArray(o.recentCalls) ? o.recentCalls.filter(function (x) { return CALLS.indexOf(x) >= 0; }).slice(-6) : [];
    CALLS.forEach(function (k) { w[k] = Math.max(0.02, w[k]); });
    if (recent.length) {
      var counts = { run: 0, short: 0, medium: 0, long: 0 };
      recent.forEach(function (x) { counts[x]++; });
      var last = recent[recent.length - 1];
      CALLS.forEach(function (k) {
        if (k === last) w[k] *= 0.5;
        if (counts[k] >= 2) w[k] *= 0.72;
        if (counts[k] >= 3) w[k] *= 0.55;
      });
      if (recent.length >= 2 && recent[recent.length - 1] === recent[recent.length - 2]) w[last] *= 0.6;
    }
    // Urgent clock situations keep their identity even after repetition
    // penalties: a leading team still burns the clock, a trailing team still
    // pushes the ball downfield.
    if (twoMin && diff > 0) w.run = Math.max(w.run, w.short * 1.25, w.medium * 1.25, w.long * 1.25);
    if (twoMin && diff < 0) { w.run = Math.min(w.run, 0.04); w.long = Math.max(w.long, w.medium * 0.55); }
    var total = 0;
    CALLS.forEach(function (k) { w[k] = Math.max(0.02, w[k]); total += w[k]; });
    var weights = {};
    CALLS.forEach(function (k) { weights[k] = round(Math.max(0.02, w[k]) / total, 3); });
    var roll = Number.isFinite(Number(o.roll)) ? clamp(Number(o.roll), 0, 0.999999) : Math.random();
    var acc = 0, call = 'short';
    for (var i = 0; i < CALLS.length; i++) {
      acc += weights[CALLS[i]];
      if (roll < acc) { call = CALLS[i]; break; }
    }
    var reason = (prof.offense || 'multiple') + ' • ' + (note ||
      (down >= 3 ? 'third/fourth down' : spot >= 35 ? 'red zone' : 'situational'));
    return { call: call, weights: weights, reason: reason };
  }

  // ---- Match tendency state ------------------------------------------------
  var states = new WeakMap();
  function emptyState() {
    return { pair: '', lastSnap: null, lastResolvedSnap: null, passSnap: null,
      plays: [], passes: [], targetObjects: {}, defenseSamples: [], cpuCalls: [], lastCall: null,
      pendingControlledPos: null };
  }
  function resetState(s) {
    s.plays = []; s.passes = []; s.targetObjects = {}; s.defenseSamples = [];
    s.cpuCalls = []; s.passSnap = null; s.lastResolvedSnap = null; s.lastCall = null;
    s.pendingControlledPos = null;
  }
  function pushLimited(arr, value, limit) {
    arr.push(value);
    while (arr.length > limit) arr.shift();
  }
  function stateFor(cont) {
    if (!cont || typeof cont !== 'object') return null;
    var s = states.get(cont);
    var pair = teamKey(cont), snap = Number(cont.gmlsnaps);
    if (!s) { s = emptyState(); states.set(cont, s); }
    if ((s.pair && pair && pair !== s.pair) ||
        (Number.isFinite(snap) && s.lastSnap != null && snap < s.lastSnap - 3)) {
      resetState(s);
    }
    if (pair) s.pair = pair;
    if (Number.isFinite(snap)) s.lastSnap = snap;
    return s;
  }
  function receiverKey(r) {
    if (!r) return null;
    if (r.gmlpmap != null && r.gmlpmap !== -4) return 'p' + r.gmlpmap;
    if (r.gmlinum != null) return 'n' + r.gmlinum;
    return null;
  }
  function targetReceiver(ball, receivers) {
    var dir = Number(ball && ball.gmldirec);
    if (!Number.isFinite(dir) || !receivers || !receivers.length) return null;
    var best = null, bestGap = 28;
    receivers.forEach(function (r) {
      if (!r || r.gmldead) return;
      // Native ball.gmldirec uses standard atan2 degrees. GML point_direction
      // is mirrored for this engine (y grows down), so never use it here.
      var ang = Math.atan2(Number(r.y) - Number(ball.y), Number(r.x) - Number(ball.x)) * 180 / Math.PI;
      if (!Number.isFinite(ang)) return;
      var gap = Math.abs(((dir - ang) % 360 + 540) % 360 - 180);
      if (gap < bestGap) { bestGap = gap; best = r; }
    });
    return best;
  }
  function routeKeyFor(routes) {
    if (!routes || !routes.length) return '';
    return routes.slice().sort().join('+');
  }
  function recordPassPlay(cont, ball, qb) {
    var s = stateFor(cont);
    if (!s) return null;
    var snap = Number(cont.gmlsnaps);
    if (s.passSnap === snap) return null;
    s.passSnap = snap;
    var recs = offensePlayers().filter(function (p) {
      var pos = Number(p.gmlposition);
      return p && !p.gmldead && pos >= 2 && pos <= 4;
    });
    var target = targetReceiver(ball, recs);
    var routes = recs.map(function (r) { return String(r.gmlmy_route_name || ''); }).filter(Boolean);
    var key = target ? receiverKey(target) : null;
    var routeName = target && target.gmlmy_route_name ? String(target.gmlmy_route_name) : routeKeyFor(routes);
    var depth = routeDepth(routes);
    var concept = '';
    try {
      concept = String((cont.rbOffensePlan && cont.rbOffensePlan.concept) ||
        (Array.isArray(cont.rbRecentPassConcepts) && cont.rbRecentPassConcepts.length ?
          cont.rbRecentPassConcepts[cont.rbRecentPassConcepts.length - 1] : '') || '');
    } catch (_) {}
    var play = { kind: 'pass', targetKey: key, targetPos: target ? Number(target.gmlposition) : null,
      routes: routes, routeName: routeName, routeDepth: depth, depth: depth,
      concept: concept, holdMs: elapsedMs(cont), snap: snap };
    if (key && target) s.targetObjects[key] = target;
    pushLimited(s.passes, play, 12);
    pushLimited(s.plays, play, 16);
    return play;
  }
  function recordRunPlay(cont, carrier, snap) {
    var s = stateFor(cont);
    if (!s) return null;
    var side = num(carrier.y, 300) >= 300 ? 'right' : 'left';
    var play = { kind: 'run', side: side, snap: snap };
    pushLimited(s.plays, play, 16);
    return play;
  }
  function recordDefenseSample(s, sample) {
    if (!s || !sample) return null;
    pushLimited(s.defenseSamples, sample, 12);
    return sample;
  }
  function findFavoriteReceiver(c, s, t) {
    var key = t && (t.lastTargetKey || t.topTarget);
    if (!key) return null;
    var live = offensePlayers();
    for (var i = 0; i < live.length; i++) {
      if (live[i] && !live[i].gmldead && receiverKey(live[i]) === key) return live[i];
    }
    // Only use the saved reference when no live list is available (headless
    // or a minimal test harness). Never shade a stale pre-snap player.
    if (live.length) return null;
    var obj = s && s.targetObjects ? s.targetObjects[key] : null;
    return obj && !obj.gmldead ? obj : null;
  }
  function rosterFor(c, side) {
    try {
      var f = root.RBFootballIQ;
      if (f && typeof f.profileForTeam === 'function' && typeof f.collectRoster === 'function') {
        var r = f.collectRoster(c, side, profileOf(c, side));
        if (Array.isArray(r)) return r;
      }
    } catch (_) {}
    return [];
  }
  function rosterPower(entry) {
    if (!entry) return 5;
    if (Number.isFinite(Number(entry.power))) return clamp(Number(entry.power), 1, 10);
    var map = entry.map || entry;
    var s = Number(readMapVal(map, 'strength'));
    var k = Number(readMapVal(map, 'skill'));
    if (!Number.isFinite(s) || s <= 0) s = Number(entry.strength);
    if (!Number.isFinite(k) || k <= 0) k = Number(entry.skill);
    if (Number.isFinite(s) && s > 0 && Number.isFinite(k) && k > 0) return clamp((s + k) / 2, 1, 10);
    if (Number.isFinite(s) && s > 0) return clamp(s, 1, 10);
    return 5;
  }
  function rushRating(c, side) {
    var players = defensePlayers();
    var dl = players.filter(function (p) { return Number(p.gmlposition) === 6; });
    if (!dl.length) dl = players.filter(function (p) { return Number(p.gmlposition) === 6 || Number(p.gmlposition) === 7; });
    if (dl.length) {
      var vals = dl.map(powerOf).sort(function (a, b) { return b - a; }).slice(0, 4);
      return vals.reduce(function (a, b) { return a + b; }, 0) / vals.length;
    }
    var roster = rosterFor(c, side);
    var entries = roster.filter(function (p) { return p && (p.pos === 'DL' || p.posCode === 6); });
    if (!entries.length) entries = roster.filter(function (p) { return p && (p.pos === 'DL' || p.pos === 'LB' || p.posCode === 6 || p.posCode === 7); });
    if (entries.length) {
      var rv = entries.map(rosterPower).sort(function (a, b) { return b - a; }).slice(0, 4);
      return rv.reduce(function (a, b) { return a + b; }, 0) / rv.length;
    }
    return clamp(num(profileOf(c, side).defenseRating, 5), 1, 10);
  }
  function personnelFor(c, side, prof) {
    try {
      var f = root.RBFootballIQ;
      if (!f || typeof f.collectRoster !== 'function') return { rbSkill: null, wrSkill: null };
      var r = f.collectRoster(c, side, prof) || [];
      var rb = r.filter(function (x) { return x && x.pos === 'RB'; }).sort(function (a, b) { return num(b.skill, 0) - num(a.skill, 0); })[0];
      var wr = r.filter(function (x) { return x && (x.pos === 'WR' || x.pos === 'TE'); }).sort(function (a, b) { return num(b.skill, 0) - num(a.skill, 0); })[0];
      return { rbSkill: rb && rb.skill != null && Number.isFinite(Number(rb.skill)) ? Number(rb.skill) : null,
        wrSkill: wr && wr.skill != null && Number.isFinite(Number(wr.skill)) ? Number(wr.skill) : null };
    } catch (_) { return { rbSkill: null, wrSkill: null }; }
  }
  function tendencyFor(c) {
    var s = stateFor(c || controller());
    return s ? analyzeTendency(s.plays, s.passes) : { samples: 0, passSamples: 0, runRate: 0, passRate: 0,
      consecutiveRuns: 0, consecutivePasses: 0, repeatedTarget: false, repeatedDeep: false };
  }
  function defenseTendencyFor(c) {
    var s = stateFor(c || controller());
    return s ? analyzeDefenseSamples(s.defenseSamples) : { samples: 0, manRate: 0, zoneRate: 0, blitzRate: 0,
      sameCoverageStreak: 0, controlStreak: 0 };
  }

  // ---- Runtime handlers ----------------------------------------------------
  function addModifier(name, fn) {
    try {
      var m = R.modifiers && R.modifiers(name);
      if (m && typeof m.add === 'function') { m.add(OWNER, fn); return true; }
    } catch (_) {}
    return false;
  }
  function onPassReleased(result, ctx) {
    var cont = controller();
    try {
      if (!active(cont) || !ctx || !ctx.ball) return result;
      var b = ctx.ball;
      var info = sideInfo(cont);
      if (!info || !info.userOffense) return result;
      if (Number(b.gmlstate) !== 3) return result;
      var qb = findQb();
      if (!qb) return result;
      recordPassPlay(cont, b, qb);
      if (!Number.isFinite(Number(b.gmldirec))) return result;
      var defs = defensePlayers();
      var near = nearestDefender(qb, defs);
      var pressure = pressureFrom(near.distance, near.close, elapsedMs(cont));
      if (pressure <= 0.02) return result;
      var weather = weatherOf(cont), crowd = crowdOf(cont), home = homeSideOf(cont);
      var delta = throwError({
        pressure: pressure, skill: attrNum(qb, 'skill', 5), fitness: fitness(qb),
        weather: weather, crowd: crowd, homeSide: home, offSide: info.off, neutral: home === null,
        lob: !!b.rbLobMode, roll: Math.random()
      });
      if (Number.isFinite(delta) && delta !== 0) b.gmldirec = Number(b.gmldirec) + delta;
    } catch (_) {}
    return result;
  }
  function onPlayResolved(result, ctx) {
    try {
      var cont = (ctx && ctx.cont) || controller();
      if (!active(cont)) return result;
      var s = stateFor(cont), info = sideInfo(cont);
      if (!s || !info) return result;
      var snap = Number(cont.gmlsnaps);
      if (s.lastResolvedSnap === snap) return result;
      s.lastResolvedSnap = snap;
      if (Number(cont.gmlkicking || 0) !== 0) return result;
      if (info.userOffense) {
        if (s.passSnap === snap) return result;
        var holder = (ctx && ctx.holder) || resolveRef(ctx && ctx.ball && ctx.ball.gmlholder);
        if (!holder || !holder.gmloffense || holder.gmldead) return result;
        var pos = Number(holder.gmlposition);
        var state = Number(ctx && ctx.state);
        var isRun = pos === 2 || (pos === 1 && (holder.gmlqb_rushing || state === 5 || state === 19));
        if (isRun) recordRunPlay(cont, holder, snap);
      } else {
        var coverage = Number(cont.rbDefenseCoverage);
        if (!Number.isFinite(coverage)) coverage = Number(cont.gmldefensive_cover);
        var blitz = cont.rbDefenseBlitz;
        var slots = blitz && Array.isArray(blitz.slots) ? blitz.slots : [];
        var blitzName = blitz && blitz.name ? String(blitz.name) : (slots.length ? 'blitz' : 'none');
        var front = cont.rbDefenseLooks && cont.rbDefenseLooks.front ? String(cont.rbDefenseLooks.front) : '';
        var sel = root.RBDefense && root.RBDefense.selected ? root.RBDefense.selected : null;
        var controlledPos = sel ? Number(sel.gmlposition) : null;
        if (!Number.isFinite(controlledPos) || controlledPos < 1 || controlledPos > 11) controlledPos = s.pendingControlledPos;
        if (!Number.isFinite(controlledPos) || controlledPos < 1 || controlledPos > 11) controlledPos = null;
        recordDefenseSample(s, {
          coverage: Number.isFinite(coverage) ? coverage : null,
          blitz: slots.length > 0 || blitzName !== 'none', blitzName: blitzName,
          front: front, controlledPos: controlledPos, snap: snap
        });
      }
    } catch (_) {}
    return result;
  }
  function onCpuPassAccuracy(value, ctx) {
    try {
      if (!Number.isFinite(Number(value))) return value;
      var c = controller();
      if (!active(c)) return value;
      var info = sideInfo(c);
      if (!info || info.userOffense) return value;
      var qb = findQb();
      if (!qb) return value;
      var near = nearestDefender(qb, defensePlayers());
      var p = pressureFrom(near.distance, near.close, elapsedMs(c));
      if (p <= 0.04) return value;
      var red = cpuPressureReduction(p, attrNum(qb, 'skill', 5), fitness(qb), weatherOf(c));
      return clamp(Number(value) * (1 - red), 0.01, 0.99);
    } catch (_) { return value; }
  }
  // Scale reads, not catch outcomes. Only the CPU defending a human gets help.
  function coverageRead(c,p) {
    if (!isCpuDefense(c) || online() || bothHuman() || !p || p.gmldead || p.gmloffense ||
        (root.RBDefense && root.RBDefense.selected===p && root.RBDefense.liveSnap)) return 0;
    var scale=[0.07,0.13,0.22,0.34,0.54,1][setting()] || 0;
    return scale*(0.76+0.024*clamp(num(p.gmlskill,5),1,10));
  }
  function onBlockingResistance(value, ctx) {
    try {
      if (!Number.isFinite(Number(value))) return value;
      var c = (ctx && ctx.cont) || controller();
      if (!ctx || ctx.run || online() || bothHuman()) return value;
      var p = ctx.player;
      if (!p || !p.gmloffense || Number(p.gmlposition) !== 5) return value;
      var info = sideInfo(c);
      if (!info || !info.userOffense) return value;
      var dl = rushRating(c, info.human === 0 ? 1 : 0);
      var level=setting();
      var f = level===5 ? Math.max(0.64,passBlockFactor(dl,powerOf(p),fitness(p))*0.95)
        : 1-([0.008,0.015,0.025,0.04,0.065][level]||0);
      return Number(value) * f;
    } catch (_) { return value; }
  }
  function onTackleStrength(value, ctx) {
    try {
      if (!Number.isFinite(Number(value))) return value;
      var c = (ctx && ctx.cont) || controller();
      if (!active(c) || !ctx) return value;
      var info = sideInfo(c);
      if (!info || !info.userOffense) return value;
      var tackler = ctx.attacker, carrier = ctx.target;
      if (!tackler || !carrier || tackler.gmloffense !== false || carrier.gmloffense !== true) return value;
      var f = tackleFactor(powerOf(tackler), powerOf(carrier), fitness(tackler), fitness(carrier));
      return Number(value) * f;
    } catch (_) { return value; }
  }
  const boosted = new WeakMap();
  function onRatingsMatchSetup(result, ctx) {
    try {
      var c = (ctx && ctx.cont) || controller();
      const p = ctx && ctx.player;
      if (!p || !Number.isFinite(p.gmlmy_accel)) return result;
      // The engine can run setup twice on the same instance. Only undo our own
      // contribution when the engine has not already recalculated acceleration.
      const prev = boosted.get(p);
      if (prev && p.gmlmy_accel === prev.value) p.gmlmy_accel = prev.base;
      boosted.delete(p);
      if (!active(c) || !isCpuDefense(c) || p.gmlmy_accel <= 0 ||
          (p.gmloffense !== false && p.gmloffense !== 0)) return result;
      const pos = Number(p.gmlposition);
      if (![6,7,8,9].includes(pos)) return result;
      const base = p.gmlmy_accel;
      const factor = pos===6 ? rushAccelFactor(powerOf(p), fitness(p)) :
        1 + ((pos===7 ? 0.08 : 0.06) + 0.009 * attrNum(p,'speed',5)) * fitness(p);
      p.gmlmy_accel = base * factor;
      boosted.set(p,{base,value:p.gmlmy_accel});
    } catch (_) {}
    return result;
  }
  function onCatchTipped(tipped, ctx) {
    try {
      if (tipped) return tipped;
      var c = controller();
      if (!active(c) || !ctx || !ctx.inst) return tipped;
      var rec = ctx.inst;
      var pos = Number(rec.gmlposition);
      if (rec.gmloffense !== true || pos < 2 || pos > 4) return tipped;
      var wx = clamp(-num(weatherOf(c).effects && weatherOf(c).effects.passAccuracy, 0), 0, 0.06);
      if (wx <= 0.009) return tipped;
      var skill = attrNum(rec, 'skill', 5);
      var p = clamp(wx * 0.7 * (1.2 - 0.06 * skill) * (1 + (1 - fitness(rec)) * 0.5), 0, 0.06);
      if (Math.random() < p) return true;
    } catch (_) {}
    return tipped;
  }
  function onCoverageWeights(row, ctx) {
    try {
      var c = (ctx && ctx.cont) || controller();
      if (!active(c) || !isCpuDefense(c) || !Array.isArray(row) || row.length !== 5) return row;
      var s = stateFor(c);
      if (!s) return row;
      return applyCoverageFactors(row, coverageFactors(analyzeTendency(s.plays, s.passes)));
    } catch (_) { return row; }
  }
  function onDefenseFront(front, ctx) {
    try {
      var c = (ctx && ctx.cont) || controller();
      if (!active(c) || !isCpuDefense(c)) return front;
      var s = stateFor(c);
      if (!s) return front;
      return frontFor(analyzeTendency(s.plays, s.passes), front);
    } catch (_) { return front; }
  }
  function onBlitzChance(chance, ctx) {
    try {
      if (!Number.isFinite(Number(chance))) return chance;
      var c = (ctx && ctx.cont) || controller();
      if (!active(c) || !isCpuDefense(c)) return chance;
      var s = stateFor(c);
      if (!s) return chance;
      return clamp(Number(chance) + 0.09 + blitzDelta(analyzeTendency(s.plays, s.passes)), 0, 0.85);
    } catch (_) { return chance; }
  }
  function onShade(shade, ctx) {
    try {
      var c = (ctx && ctx.cont) || controller();
      if (!active(c) || !isCpuDefense(c)) return shade;
      var s = stateFor(c);
      if (!s) return shade;
      var t = analyzeTendency(s.plays, s.passes);
      var w = shadeWeight(t);
      if (w <= 0.05) return shade;
      var rec = findFavoriteReceiver(c, s, t);
      if (!rec) return shade;
      return { receiver: rec, weight: w };
    } catch (_) { return shade; }
  }
  function onRunReadDelay(delay, ctx) {
    try {
      if (!Number.isFinite(Number(delay))) return delay;
      var c = (ctx && ctx.cont) || controller();
      if (!active(c) || !isCpuDefense(c) || !ctx) return delay;
      var p = ctx.player, carrier = ctx.carrier;
      if (!p || p.gmloffense || p.gmldead || !carrier || !carrier.gmloffense) return delay;
      var pos = Number(carrier.gmlposition);
      if (pos !== 1 && pos !== 2) return delay;
      if (pos === 1 && carrier.gmlqb_rushing) return delay; // handled by scrambleDelay
      var t = tendencyFor(c);
      var repeated = t.runRate >= 0.58 || t.consecutiveRuns >= 2;
      var f = readFactor(attrNum(p, 'skill', 5), fitness(p), repeated);
      return Math.max(0, Math.round(Number(delay) * f));
    } catch (_) { return delay; }
  }
  function onScrambleDelay(delay, ctx) {
    try {
      if (!Number.isFinite(Number(delay))) return delay;
      var c = (ctx && ctx.cont) || controller();
      if (!active(c) || !isCpuDefense(c) || !ctx) return delay;
      var p = ctx.player, carrier = ctx.carrier;
      if (!p || p.gmloffense || p.gmldead || !carrier || !carrier.gmloffense) return delay;
      var pos = Number(carrier.gmlposition);
      if (pos !== 1 && pos !== 2) return delay;
      var t = tendencyFor(c);
      var f = scrambleFactor(attrNum(p, 'skill', 5), fitness(p), t.runRate >= 0.58);
      return Math.max(0, Math.round(Number(delay) * f));
    } catch (_) { return delay; }
  }
  function onInterceptShare(share, ctx) {
    try {
      var c = (ctx && ctx.cont) || controller();
      if (!active(c) || !isCpuDefense(c) || !ctx || !ctx.run) return share;
      var p = ctx.player, carrier = ctx.carrier;
      if (!p || p.gmloffense || p.gmldead || !carrier || !carrier.gmloffense) return share;
      var pos = Number(carrier.gmlposition);
      if (pos !== 1 && pos !== 2) return share;
      var dpos = Number(p.gmlposition);
      var skill = attrNum(p, 'skill', 5) / 10, fit = fitness(p);
      var bonus = dpos === 7 ? 0.22 : dpos === 6 ? 0.10 : dpos >= 8 ? 0.16 : 0.12;
      var t = tendencyFor(c);
      var extra = bonus * (0.6 + 0.6 * skill) * (0.8 + 0.2 * fit);
      if (t.runRate >= 0.58 || t.consecutiveRuns >= 2) extra += 0.05;
      return clamp(num(share, 0) + extra, 0, 0.72);
    } catch (_) { return share; }
  }
  function onPursuit(result, ctx) {
    try {
      var c = (ctx && ctx.cont) || controller();
      if (!active(c) || !isCpuDefense(c) || !ctx) return result;
      var p = ctx.player, b = ctx.ball;
      if (!p || p.gmloffense || p.gmldead || Number(p.gmlposition) === 6) return result;
      var def = root.RBDefense;
      if (def && def.selected === p && def.liveSnap) return result;
      if (!b || b.gmlis_dead || Number(b.gmlstate) !== 5) return result;
      var carrier = resolveRef(b.gmlholder);
      if (!carrier || !carrier.gmloffense || carrier.gmldead) return result;
      var pos = Number(carrier.gmlposition);
      if (![1,2,3,4].includes(pos)) return result;
      var read = p.rbRunRead;
      if (pos < 3 && (!read || read.frames < read.delay)) return result;
      if (Number(p.rbTackleBrakeFrames) > 0 || (p.gmltackling && p.gmltackling !== -4)) return result;
      var vx = Number(p.hspeed) || 0, vy = Number(p.vspeed) || 0;
      var speed = Math.hypot(vx, vy), accel = Number(p.gmlmy_accel) || 0;
      if (speed <= 0.25 || accel <= 0) return result;
      var t = tendencyFor(c);
      var burst = pursuitBurst(attrNum(p, 'speed', 5), fitness(p), t.runRate >= 0.58 || t.consecutiveRuns >= 2);
      var extra = accel * burst * Math.min(1, Math.max(0, num(p.gmljforce, 0)));
      p.hspeed = vx + vx / speed * extra;
      p.vspeed = vy + vy / speed * extra;
    } catch (_) {}
    return result;
  }
  function onRecoveryFrames(frames, ctx) {
    try {
      if (!Number.isFinite(Number(frames))) return frames;
      var c = (ctx && ctx.cont) || controller();
      if (!active(c) || !isCpuDefense(c) || !ctx) return frames;
      var p = ctx.player;
      if (!p || p.gmloffense || p.gmldead) return frames;
      var t = tendencyFor(c);
      var f = recoveryFactor(attrNum(p, 'skill', 5), fitness(p), t.passRate >= 0.58 || t.consecutivePasses >= 2);
      return clamp(Math.round(Number(frames) * f), 2, Math.max(2, Math.round(Number(frames))));
    } catch (_) { return frames; }
  }
  function onOffenseCall(call, ctx) {
    try {
      var c = (ctx && ctx.cont) || controller();
      if (!active(c) || !isCpuOffense(c)) return call;
      var s = stateFor(c);
      var info = sideInfo(c);
      if (!s || !info) return call;
      // Remember who the user had selected before the CPU offense picks its
      // play. At play resolution the live selection may already be cleared.
      var picked = root.RBDefense && root.RBDefense.selected;
      var pickedPos = picked ? Number(picked.gmlposition) : NaN;
      s.pendingControlledPos = pickedPos >= 1 && pickedPos <= 11 ? pickedPos : null;
      var poss = info.off;
      var prof = profileOf(c, poss), opp = profileOf(c, 1 - poss);
      var scores = Array.isArray(c.gmlteam_score) ? c.gmlteam_score : [0, 0];
      var personnel = personnelFor(c, poss, prof);
      var dt = analyzeDefenseSamples(s.defenseSamples);
      var input = {
        base: call, profile: prof, opponentDefense: opp, weather: weatherOf(c),
        state: { down: Number(c.gmldown), distance: Number(c.gmlyards), spot: Number(c.gmlscrimmage),
          quarter: Number(c.gmlquarter), clock: clockSeconds(c),
          scoreDiff: num(scores[poss], 0) - num(scores[1 - poss], 0),
          timeouts: Number(c.gmltimeouts) },
        recentCalls: s.cpuCalls.slice(-6), defenseTendency: dt,
        offenseRating: prof.offenseRating, defenseRating: opp.defenseRating,
        rbSkill: personnel.rbSkill, wrSkill: personnel.wrSkill
      };
      var out = cpuOffenseCall(input);
      pushLimited(s.cpuCalls, out.call, 8);
      s.lastCall = { call: out.call, reason: out.reason, weights: out.weights };
      return out.call;
    } catch (_) { return call; }
  }

  // ---- Disguised blitzes ---------------------------------------------------
  function applyDisguise(cont) {
    if (!cont) return;
    if (!active(cont) || !isCpuDefense(cont)) { cont.rbDefenseDisguise = false; return; }
    var blitz = cont.rbDefenseBlitz;
    var slots = blitz && Array.isArray(blitz.slots) ? blitz.slots : [];
    if (!blitz || blitz.name === 'none' || !slots.length) { cont.rbDefenseDisguise = false; return; }
    var s = stateFor(cont);
    var t = s ? analyzeTendency(s.plays, s.passes) : null;
    var prof = profileOf(cont, 1 - Number(cont.gmlhuman_team));
    cont.rbDefenseDisguise = Math.random() < disguiseChance(prof, t);
  }
  function installFormationWrapper() {
    if (typeof root.gml_Script_s_choose_defensive_formation !== 'function') return false;
    var previous = root.gml_Script_s_choose_defensive_formation;
    if (previous.__rbeProfessionalWrapped) return true;
    var wrapped = function () {
      var result = previous.apply(this, arguments);
      try { applyDisguise(controller()); } catch (_) {}
      return result;
    };
    wrapped.__rbeProfessionalWrapped = true;
    root.gml_Script_s_choose_defensive_formation = wrapped;
    try {
      var scripts = root.JSON_game && root.JSON_game.Scripts;
      if (Array.isArray(scripts)) {
        for (var i = 0; i < scripts.length; i++) if (scripts[i] === previous) scripts[i] = wrapped;
      }
    } catch (_) {}
    return true;
  }

  // ---- Install -------------------------------------------------------------
  addModifier('pass.released', onPassReleased);
  addModifier('pass.cpuAccuracy', onCpuPassAccuracy);
  addModifier('blocking.resistance', onBlockingResistance);
  addModifier('tackle.strength', onTackleStrength);
  addModifier('ratings.matchSetup', onRatingsMatchSetup);
  addModifier('catch.tipped', onCatchTipped);
  addModifier('defense.coverageWeights', onCoverageWeights);
  addModifier('defense.front', onDefenseFront);
  addModifier('defense.blitzChance', onBlitzChance);
  addModifier('defense.shade', onShade);
  addModifier('run.readDelay', onRunReadDelay);
  addModifier('run.scrambleDelay', onScrambleDelay);
  addModifier('run.interceptShare', onInterceptShare);
  addModifier('run.pursuit', onPursuit);
  addModifier('defense.recoveryFrames', onRecoveryFrames);
  addModifier('offense.call', onOffenseCall);
  addModifier('play.resolved', onPlayResolved);
  installFormationWrapper();

  root.RBC27Professional = {
    version: VERSION, owner: OWNER, coverageRead: coverageRead,
    active: active, selected: selected, setting: setting,
    tendency: tendencyFor, defenseTendency: defenseTendencyFor,
    _debug: {
      pressureFrom: pressureFrom, throwError: throwError, weatherAccuracyMultiplier: weatherAccuracyMultiplier,
      crowdMultiplier: crowdMultiplier, cpuPressureReduction: cpuPressureReduction,
      passBlockFactor: passBlockFactor, tackleFactor: tackleFactor,
      scrambleFactor: scrambleFactor, readFactor: readFactor, recoveryFactor: recoveryFactor,
      pursuitBurst: pursuitBurst, rushAccelFactor: rushAccelFactor,
      routeDepth: routeDepth, analyzeTendency: analyzeTendency, coverageFactors: coverageFactors,
      applyCoverageFactors: applyCoverageFactors, blitzDelta: blitzDelta, frontFor: frontFor,
      shadeWeight: shadeWeight, disguiseChance: disguiseChance,
      analyzeDefenseSamples: analyzeDefenseSamples, cpuOffenseCall: cpuOffenseCall,
      fitness: fitness, powerOf: powerOf, rushRating: rushRating, weatherOf: weatherOf, crowdOf: crowdOf,
      applyDisguise: applyDisguise, onOffenseCall: onOffenseCall, onPassReleased: onPassReleased,
      onBlockingResistance: onBlockingResistance, onTackleStrength: onTackleStrength,
      onCoverageWeights: onCoverageWeights, onDefenseFront: onDefenseFront, onBlitzChance: onBlitzChance,
      onShade: onShade, onRunReadDelay: onRunReadDelay, onScrambleDelay: onScrambleDelay,
      onInterceptShare: onInterceptShare, onPursuit: onPursuit, onRecoveryFrames: onRecoveryFrames,
      onCpuPassAccuracy: onCpuPassAccuracy, onCatchTipped: onCatchTipped,
      stateFor: stateFor, seed: function (cont, data) {
        var s = stateFor(cont);
        if (!s || !data) return s;
        if (Array.isArray(data.plays)) s.plays = data.plays.slice(-16);
        if (Array.isArray(data.passes)) s.passes = data.passes.slice(-12);
        if (Array.isArray(data.defenseSamples)) s.defenseSamples = data.defenseSamples.slice(-12);
        if (Array.isArray(data.cpuCalls)) s.cpuCalls = data.cpuCalls.slice(-8);
        s.lastResolvedSnap = null;
        return s;
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
