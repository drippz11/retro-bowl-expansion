(function () {
  const RecruitingModal = {
    el: null,

    init() {
      this.injectStyles();
      this.buildModal();
      window.addEventListener("keydown", (e) => {
        if (e.key.toLowerCase() === "c" && !e.ctrlKey && !e.metaKey) {
          this.toggle();
        }
      });
    },

    injectStyles() {
      const style = document.createElement("style");
      style.textContent = `
        #rbe-recruiting-modal {
          position: fixed;
          inset: 0;
          background: rgba(6, 10, 19, 0.86);
          backdrop-filter: blur(6px);
          z-index: 100000;
          display: none;
          align-items: center;
          justify-content: center;
          font-family: 'Segoe UI', system-ui, sans-serif;
          color: #f8fafc;
        }
        #rbe-recruiting-modal.open { display: flex; }
        .rbe-rec-panel {
          width: min(860px, 95vw);
          max-height: 88vh;
          overflow-y: auto;
          background: #0f172a;
          border: 2px solid #38bdf8;
          border-radius: 12px;
          padding: 20px;
          box-shadow: 0 20px 50px rgba(0, 0, 0, 0.8);
        }
        .rbe-rec-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1px solid rgba(255,255,255,0.14);
          padding-bottom: 12px;
          margin-bottom: 16px;
        }
        .rbe-rec-stats {
          display: flex;
          gap: 14px;
          font-size: 13px;
          font-weight: 700;
        }
        .rbe-pill {
          background: rgba(56, 189, 248, 0.16);
          border: 1px solid #38bdf8;
          padding: 4px 10px;
          border-radius: 999px;
          color: #7dd3fc;
        }
        .rbe-prospect-row {
          display: grid;
          grid-template-columns: 1.6fr 0.7fr 1.6fr 1fr;
          align-items: center;
          gap: 12px;
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 8px;
          padding: 12px;
          margin-bottom: 10px;
        }
        .rbe-bar-wrap {
          width: 100%;
          height: 10px;
          background: rgba(255,255,255,0.12);
          border-radius: 999px;
          overflow: hidden;
        }
        .rbe-bar-fill {
          height: 100%;
          background: linear-gradient(90deg, #eab308, #22c55e);
          transition: width 0.25s ease;
        }
        .rbe-btn {
          background: #2563eb;
          color: #fff;
          border: none;
          border-radius: 6px;
          padding: 7px 12px;
          font-weight: 700;
          font-size: 12px;
          cursor: pointer;
        }
        .rbe-btn:hover { background: #1d4ed8; }
        .rbe-btn.secondary { background: #334155; }
        .rbe-btn.committed { background: #16a34a; cursor: default; }
      `;
      document.head.appendChild(style);
    },

    buildModal() {
      this.el = document.createElement("div");
      this.el.id = "rbe-recruiting-modal";
      this.el.innerHTML = `
        <div class="rbe-rec-panel">
          <div class="rbe-rec-top">
            <div>
              <div style="font-size:18px;font-weight:800;letter-spacing:0.04em;">CFB RECRUITING & TRANSFER PORTAL HUB</div>
              <div style="font-size:12px;color:#94a3b8;">Press [C] anytime to open/close Dynasty Recruiting Board</div>
            </div>
            <div class="rbe-rec-stats">
              <span class="rbe-pill" id="rbe-hours-pill">Hours: 500</span>
              <span class="rbe-pill" id="rbe-cap-pill">NFL Cap: $42.5M</span>
              <button class="rbe-btn secondary" id="rbe-adv-week">Advance Week</button>
              <button class="rbe-btn secondary" id="rbe-close-rec">✕</button>
            </div>
          </div>
          <div id="rbe-prospect-list"></div>
        </div>
      `;
      document.body.appendChild(this.el);

      document.getElementById("rbe-close-rec").onclick = () => this.toggle(false);
      document.getElementById("rbe-adv-week").onclick = () => {
        if (window.DynastyHub) {
          window.DynastyHub.advanceWeek();
          this.render();
        }
      };
    },

    toggle(forceState) {
      const next = typeof forceState === "boolean" ? forceState : !this.el.classList.contains("open");
      this.el.classList.toggle("open", next);
      if (next) this.render();
    },

    render() {
      const hub = window.DynastyHub;
      const list = document.getElementById("rbe-prospect-list");
      if (!hub || !list) return;

      document.getElementById("rbe-hours-pill").textContent = `Recruiting Hours: ${hub.state.recruitingHours}`;
      document.getElementById("rbe-cap-pill").textContent = `NFL Cap Space: $${hub.state.capSpaceMillions}M`;

      list.innerHTML = "";
      hub.state.prospects.forEach((p) => {
        const row = document.createElement("div");
        row.className = "rbe-prospect-row";
        const stars = "★".repeat(p.stars);
        const isCommitted = p.committed || p.interest >= 100;

        row.innerHTML = `
          <div>
            <div style="font-weight:700;font-size:15px;">${p.name} <span style="color:#eab308;">${stars}</span></div>
            <div style="font-size:12px;color:#94a3b8;">${p.pos} • Hometown: ${p.state} • Hours Invested: ${p.hoursSpent}</div>
          </div>
          <div style="font-weight:800;font-size:14px;color:#38bdf8;">${p.interest}% Interest</div>
          <div class="rbe-bar-wrap"><div class="rbe-bar-fill" style="width:${p.interest}%"></div></div>
          <div style="text-align:right;">
            <button class="rbe-btn ${isCommitted ? "committed" : ""}" ${isCommitted ? "disabled" : ""}>
              ${isCommitted ? "COMMITTED" : "Send Pitch (-50 Hrs)"}
            </button>
          </div>
        `;

        const btn = row.querySelector("button");
        if (!isCommitted) {
          btn.onclick = () => {
            hub.scoutAndPitch(p.id, 50);
            this.render();
          };
        }
        list.appendChild(row);
      });
    }
  };

  window.RecruitingModal = RecruitingModal;
  window.addEventListener("DOMContentLoaded", () => RecruitingModal.init());
})();
