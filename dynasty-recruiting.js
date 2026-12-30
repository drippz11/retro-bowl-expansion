(function () {
  const STORAGE_KEY = "rbe_dynasty_hub_v1";

  const DynastyHub = {
    state: {
      recruitingHours: 500,
      capSpaceMillions: 42.5,
      prospects: [
        { id: "p1", name: "Jalen Vance", pos: "QB", stars: 5, state: "GA", interest: 68, hoursSpent: 0 },
        { id: "p2", name: "Marcus Thorne", pos: "WR", stars: 4, state: "FL", interest: 54, hoursSpent: 0 },
        { id: "p3", name: "Devin Brooks", pos: "EDGE", stars: 5, state: "TX", interest: 41, hoursSpent: 0 },
        { id: "p4", name: "Kaleb Mercer", pos: "CB", stars: 4, state: "OH", interest: 75, hoursSpent: 0 }
      ]
    },

    load() {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        try { this.state = JSON.parse(saved); } catch (_) {}
      }
    },

    save() {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    },

    scoutAndPitch(prospectId, hours = 50) {
      if (this.state.recruitingHours < hours) return false;
      const target = this.state.prospects.find((p) => p.id === prospectId);
      if (!target) return false;

      this.state.recruitingHours -= hours;
      target.hoursSpent += hours;
      target.interest = Math.min(100, target.interest + Math.floor(hours * 0.35));
      this.save();
      return target;
    },

    advanceWeek() {
      this.state.recruitingHours = 500;
      this.state.prospects.forEach((p) => {
        if (p.interest >= 100) p.committed = true;
      });
      this.save();
    }
  };

  DynastyHub.load();
  window.DynastyHub = DynastyHub;
})();
