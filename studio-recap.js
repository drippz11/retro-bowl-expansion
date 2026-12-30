(function () {
  const StudioRecap = {
    el: null,

    init() {
      this.injectStyles();
      this.buildOverlay();
      window.addEventListener("keydown", (e) => {
        if (e.key.toLowerCase() === "b" && !e.ctrlKey && !e.metaKey) {
          this.toggle();
        }
      });
    },

    injectStyles() {
      const style = document.createElement("style");
      style.textContent = `
        #rbe-studio-recap {
          position: fixed;
          inset: 0;
          background: rgba(5, 8, 16, 0.88);
          z-index: 100001;
          display: none;
          align-items: center;
          justify-content: center;
          font-family: 'Segoe UI', system-ui, sans-serif;
          color: #fff;
        }
        #rbe-studio-recap.open { display: flex; }
        .rbe-studio-card {
          width: min(740px, 94vw);
          background: linear-gradient(160deg, #111827, #1e293b);
          border: 2px solid #eab308;
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 24px 60px rgba(0,0,0,0.85);
        }
        .rbe-studio-banner {
          background: linear-gradient(90deg, #b91c1c, #1d4ed8);
          padding: 12px 18px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-weight: 900;
          letter-spacing: 0.08em;
          font-size: 14px;
        }
        .rbe-studio-body {
          padding: 18px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }
        .rbe-stat-box {
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.12);
          border-radius: 8px;
          padding: 12px;
        }
        .rbe-stat-box h4 {
          margin: 0 0 8px 0;
          font-size: 12px;
          text-transform: uppercase;
          color: #eab308;
        }
        .rbe-stat-line {
          display: flex;
          justify-content: space-between;
          font-size: 13px;
          padding: 4px 0;
          border-bottom: 1px solid rgba(255,255,255,0.06);
        }
      `;
      document.head.appendChild(style);
    },

    buildOverlay() {
      this.el = document.createElement("div");
      this.el.id = "rbe-studio-recap";
      this.el.innerHTML = `
        <div class="rbe-studio-card">
          <div class="rbe-studio-banner">
            <span>BROADCAST STUDIO REPORT • HALFTIME / FINAL</span>
            <button id="rbe-close-studio" style="background:rgba(0,0,0,0.4);color:#fff;border:1px solid #fff;border-radius:4px;padding:3px 9px;cursor:pointer;">CLOSE [B]</button>
          </div>
          <div class="rbe-studio-body">
            <div class="rbe-stat-box">
              <h4>Team Drive & Efficiency</h4>
              <div class="rbe-stat-line"><span>3rd Down Conversions</span><b id="rbe-3rd-conv">5 / 8 (62%)</b></div>
              <div class="rbe-stat-line"><span>Red Zone TD %</span><b id="rbe-rz-td">100% (3/3)</b></div>
              <div class="rbe-stat-line"><span>Time of Possession</span><b id="rbe-top">14:22</b></div>
              <div class="rbe-stat-line"><span>Explosive Plays (20+ Yds)</span><b id="rbe-explosive">4</b></div>
            </div>
            <div class="rbe-stat-box">
              <h4>Playoff & Top 25 Ticker</h4>
              <div class="rbe-stat-line"><span>#1 Georgia vs #4 Alabama</span><b>24 - 21 (4Q)</b></div>
              <div class="rbe-stat-line"><span>#2 Ohio State vs #7 Penn St</span><b>31 - 17 (FINAL)</b></div>
              <div class="rbe-stat-line"><span>#3 Texas vs #9 Oklahoma</span><b>28 - 28 (OT)</b></div>
              <div class="rbe-stat-line"><span>Projected CFP Seed</span><b style="color:#22c55e;">#2 BYE</b></div>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(this.el);
      document.getElementById("rbe-close-studio").onclick = () => this.toggle(false);
    },

    toggle(forceState) {
      const next = typeof forceState === "boolean" ? forceState : !this.el.classList.contains("open");
      this.el.classList.toggle("open", next);
    }
  };

  window.StudioRecap = StudioRecap;
  window.addEventListener("DOMContentLoaded", () => StudioRecap.init());
})();
