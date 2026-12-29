/* Opening NFL redraft. Work on an isolated board until the coach confirms.
   The regular rookie draft, free agents, schedule and league RNG stay native. */
(function(root) {
  'use strict';
  const CLUBS = 32;
  const weights = {QB:9, DL:3, WR:3, DB:3, OL:2, OLB:2, S:1, K:-18, P:-23};
  const count = slots => {
    const n = {};
    for (const pos of slots) n[pos] = (n[pos] || 0) + 1;
    return n;
  };
  function create(league, club, core = root.RBC27FranchiseCore) {
    const slots = core.slots, rounds = slots.length;
    if (!Number.isInteger(club) || club < 0 || club >= CLUBS ||
        league.phase !== 'season' || league.year !== 1 || league.week !== 1 ||
        league.rbFantasy || league.teams.length !== CLUBS || rounds !== 24 ||
        league.teams.some(team => team.length !== rounds || core.needs(team).length)) {
      throw Error('Requires a complete new NFL league');
    }
    const players = league.teams.flat(), origin = new Map();
    league.teams.forEach((t,i) => t.forEach(p => origin.set(p.id, i)));
    if (origin.size !== CLUBS * rounds || players.some(p => !Number.isSafeInteger(p.id) ||
        !Number.isFinite(p.ovr) || !Number.isFinite(p.age))) throw Error('Incomplete player pool');
    let seed = league.seed >>> 0;
    function random() {
      seed = (Math.imul(1664525,seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const order = league.teams.map((_,i) => i);
    for (let i = CLUBS-1; i > 0; --i) {
      const j = Math.floor(random()*(i+1));
      [order[i],order[j]] = [order[j],order[i]];
    }
    // Each GM values development differently. Small, seeded differences keep
    // CPU runs reproducible after undo and break ties in historical imports.
    const youth = order.map(() => .15 + random()*.65);
    const potential = p => p.bars ? Math.max(p.ovr,core.overall(p.bars.slice(4))) : p.ovr;
    const rating = new Map(players.map(p => [p.id,potential(p)]));
    const rank = (p,id) => {
      const age = Math.max(-8,Math.min(6,27-p.age));
      const tie = (Math.imul((p.id ^ seed) + id*131, 2654435761) >>> 0)/4294967296;
      return p.ovr + (weights[p.pos] || 0) + youth[id]*(age + (rating.get(p.id)-p.ovr)*.55) + tie*2;
    };
    const available = new Map(players.map(p => [p.id,p]));
    const needs = order.map(() => count(slots)), log = [], checkpoints = [];
    let locked = false;
    const owner = n => order[Math.floor(n/CLUBS)%2 ? CLUBS-1-n%CLUBS : n%CLUBS];
    const best = id => {
      let top, score = -Infinity;
      for (const p of available.values()) {
        if (!needs[id][p.pos]) continue;
        const value = rank(p,id);
        if (value > score || (value === score && p.id < top.id)) { top=p; score=value; }
      }
      return top;
    };
    function take(p) {
      const team = owner(log.length);
      if (!p || !available.has(p.id) || !needs[team][p.pos]) throw Error('Ineligible selection');
      needs[team][p.pos]--;
      available.delete(p.id);
      log.push({team,p});
    }
    function simulate(all) {
      while (available.size && (all || owner(log.length) !== club)) take(best(owner(log.length)));
    }
    simulate(false);
    function pick(id, finish=false) {
      if (locked || !available.size) return false;
      const p = id == null ? best(club) : available.get(id);
      if (!p || !needs[club][p.pos]) return false;
      checkpoints.push(log.length);
      take(p);
      simulate(finish);
      return true;
    }
    function undo() {
      if (locked || !checkpoints.length) return false;
      const n = checkpoints.pop();
      while (log.length > n) {
        const {team,p}=log.pop();
        needs[team][p.pos]++;
        available.set(p.id,p);
      }
      return true;
    }
    function commit() {
      if (locked || available.size || league.rbFantasy || league.week!==1 || league.year!==1 ||
          league.phase!=='season' || log.length !== players.length) return false;
      const teams = order.map(() => []);
      for (const {team,p} of log) teams[team].push({...p});
      // Restore native depth order. Reprice under the same opening budget
      // as Franchise.create before native Coach Mode contract scaling.
      for (const team of teams) {
        if (team.length!==rounds || core.needs(team).length) return false;
        team.sort((a,b) => slots.indexOf(a.pos)-slots.indexOf(b.pos) || b.ovr-a.ovr || a.id-b.id);
        const scale=Math.min(1,250/team.reduce((sum,p)=>sum+core.cost(p.ovr),0));
        for (const p of team) p.salary=Math.max(1,Math.floor(core.cost(p.ovr)*scale));
      }
      const rbFantasy={order:order.slice(), picks:log.map(row=>row.p.id)};
      core.validate({...league,teams,rbFantasy});
      Object.assign(league,{teams,rbFantasy});
      locked=true;
      return true;
    }
    return {pick,undo,commit,origin,order,rating,log,needs:needs[club],available,
      recommendation:()=>best(club), canUndo:()=>checkpoints.length>0};
  }
  root.RBEFantasy={create};
})(window);
