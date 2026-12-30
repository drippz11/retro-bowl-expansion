(function () {
  const RTG_KEY = "rbe_rtg_career_v1";

  const RTGCareerMode = {
    el: null,
    state: {
      playerName: "D.J. Vance",
      position: "QB",
      stage: "High School Senior",
      stars: 4,
      coachTrust: 78,
      nilValue: 185000,
      gpa: 3.6,
      committedSchool: "Uncommitted",
      offers: [
        { school: "Georgia", tier: "5-Star Powerhouse", role: "QB2 Battle", nilBonus: 250000 },
        { school: "Oregon", tier: "5-Star Air Raid", role: "Day 1 Starter", nilBonus: 320000 },
        { school: "Miami", tier: "4-Star Contender", role: "Day 1 Starter", nilBonus: 290000 },
        { school: "Boise State", tier: "Group of 5 Star", role: "Captain / Starter", nilBonus: 110000 }
      ]
    },

    init() {
      this.load();
      this.injectStyles();
      this.buildModal();
      window.addEventListener("keydown", (e) => {
        if (e.key.toLowerCase() === "k" && !e.ctrlKey && !e.metaKey) {
          this.toggle();
        }
      });
    },

    load() {
      try {
        const raw = localStorage.getItem(RTG_KEY);
        if (raw) this.state = JSON.parse(raw);
      } catch (_) {}
    },

    save() {
      localStorage.setItem(RTG_KEY, JSON.stringify(this.state));
    },

    trainStat(type) {
      if (type === "film") {
        this.state.coachTrust = Math.min(100, this.state.coachTrust + 6);
      } else if (type === "nil") {
        this.state.nilValue += 45000;
      } else if (type === "camp") {
        this.state.stars = Math.min(5, this.state.stars + 1);
      }
      this.save();
      this.render();
    },

    commitToSchool(offer) {
      this.state.committedSchool = offer.school;
      this.state.stage = `College (${offer.school})`;
      this.state.nilValue += offer.nilBonus;
      this.save();
      this.render();
    },

    injectStyles() {
      const style = document.createElement("style");
      style.textContent = `
        #rbe-rtg-modal {
          position: fixed;
          inset: 0;
          background: rgba(5, 8, 17, 0.9);
          backdrop-filter: blur(6px);
          z-index: 100006;
          display: none;
          align-items: center;
          justify-content: center;
          font-family: 'Segoe UI', system-ui, sans-serif;
          color: #f8fafc;
        }
        #rbe-rtg-modal.open { display: flex; }
        .rbe-rtg-panel {
          width: min(840px, 95vw);
          max-height: 88vh;
          overflow-y: auto;
          background: #0f172a;
          border: 2px solid #22c55e;
          border-radius: 12px;
          padding: 20px;
        }
        .rbe-rtg-kpis {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 10px;
          margin: 14px 0;
        }
        .rbe-rtg-kpi {
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 8px;
          padding: 10px;
          text-align: center;
        }
        .rbe-offer-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 8px;
          padding: 10px 14px;
          margin-bottom: 8px;
        }
        .rbe-rtg-btn {
          background: #22c55e;
          color: #052e16;
          border: none;
          border-radius: 6px;
          padding: 7px 12px;
          font-weight: 800;
          font-size: 12px;
          cursor: pointer;
        }
      `;
      document.head.appendChild(style);
    },

    buildModal() {
      this.el = document.createElement("div");
      this.el.id = "rbe-rtg-modal";
      this.el.innerHTML = `
        <div class="rbe-rtg-panel">
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(255,255,255,0.14);padding-bottom:12px;">
            <div>
              <div style="font-size:18px;font-weight:900;">ROAD TO GLORY • HIGH SCHOOL TO PRO CAREER</div>
              <div style="font-size:12px;color:#94a3b8;">Press [K] anytime to manage Star Rating, Coach Trust, NIL & College Offers</div>
            </div>
            <button id="rbe-close-rtg" style="background:#334155;color:#fff;border:none;border-radius:6px;padding:6px 12px;cursor:pointer;">CLOSE [K]</button>
          </div>

          <div class="rbe-rtg-kpis" id="rbe-rtg-kpis"></div>

          <div style="display:flex;gap:10px;margin-bottom:16px;">
            <button class="rbe-rtg-btn" id="rbe-act-film">Watch Film (+Coach Trust)</button>
            <button class="rbe-rtg-btn" id="rbe-act-nil" style="background:#eab308;">Sign NIL Brand Deal (+$45k)</button>
            <button class="rbe-rtg-btn" id="rbe-act-camp" style="background:#38bdf8;">Elite 11 Camp (+Star Rating)</button>
          </div>

          <div style="font-size:13px;font-weight:800;color:#22c55e;margin-bottom:8px;">SCHOLARSHIP OFFERS & DEPTH CHART ROLE</div>
          <div id="rbe-rtg-offers"></div>
        </div>
      `;
      document.body.appendChild(this.el);

      document.getElementById("rbe-close-rtg").onclick = () => this.toggle(false);
      document.getElementById("rbe-act-film").onclick = () => this.trainStat("film");
      document.getElementById("rbe-act-nil").onclick = () => this.trainStat("nil");
      document.getElementById("rbe-act-camp").onclick = () => this.trainStat("camp");
      this.render();
    },

    render() {
      const s = this.state;
      const kpis = document.getElementById("rbe-rtg-kpis");
      if (!kpis) return;

      kpis.innerHTML = `
        <div class="rbe-rtg-kpi"><div style="font-size:11px;color:#94a3b8;">CAREER STAGE</div><div style="font-weight:900;font-size:14px;">${s.stage}</div></div>
        <div class="rbe-rtg-kpi"><div style="font-size:11px;color:#94a3b8;">RECRUIT RATING</div><div style="font-weight:900;font-size:15px;color:#eab308;">${"★".repeat(s.stars)}</div></div>
        <div class="rbe-rtg-kpi"><div style="font-size:11px;color:#94a3b8;">COACH TRUST</div><div style="font-weight:900;font-size:15px;color:#38bdf8;">${s.coachTrust} / 100</div></div>
        <div class="rbe-rtg-kpi"><div style="font-size:11px;color:#94a3b8;">NIL VALUATION</div><div style="font-weight:900;font-size:15px;color:#22c55e;">$${s.nilValue.toLocaleString()}</div></div>
      `;

      const list = document.getElementById("rbe-rtg-offers");
      list.innerHTML = "";
      s.offers.forEach((o) => {
        const isCommitted = s.committedSchool === o.school;
        const row = document.createElement("div");
        row.className = "rbe-offer-row";
        row.innerHTML = `
          <div>
            <div style="font-weight:800;font-size:15px;">${o.school} <span style="font-size:12px;color:#94a3b8;">(${o.tier})</span></div>
            <div style="font-size:12px;color:#38bdf8;">Projected Role: ${o.role} • Signing NIL: +$${o.nilBonus.toLocaleString()}</div>
          </div>
          <button class="rbe-rtg-btn" ${isCommitted ? "disabled" : ""}>${isCommitted ? "COMMITTED ✓" : "Commit Hat Ceremony"}</button>
        `;
        if (!isCommitted) {
          row.querySelector("button").onclick = () => this.commitToSchool(o);
        }
        list.appendChild(row);
      });
    },

    toggle(force) {
      const next = typeof force === "boolean" ? force : !this.el.classList.contains("open");
      this.el.classList.toggle("open", next);
      if (next) this.render();
    }
  };

  window.RTGCareerMode = RTGCareerMode;
  window.addEventListener("DOMContentLoaded", () => RTGCareerMode.init());
})();
