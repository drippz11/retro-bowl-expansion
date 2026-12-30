(function () {
  const MaddenCFBEngine = {
    data: null,
    mode: "CFB",
    activePlay: null,
    pulseTier: 0,
    hotRoutes: {},

    async init() {
      try {
        const res = await fetch("./expansion/madden-cfb-data.json");
        this.data = await res.json();
      } catch (err) {
        console.warn("[MaddenCFBEngine] Could not load JSON, using fallback data.", err);
      }
      this.injectStyles();
      this.buildHUD();
      this.bindControls();
    },

    injectStyles() {
      const style = document.createElement("style");
      style.textContent = `
        #mcfb-hud {
          position: fixed;
          bottom: 16px;
          left: 50%;
          transform: translateX(-50%);
          width: min(760px, 94vw);
          background: linear-gradient(135deg, rgba(10, 14, 24, 0.94), rgba(22, 30, 48, 0.94));
          border: 2px solid #eab308;
          border-radius: 10px;
          color: #f8fafc;
          font-family: 'Segoe UI', system-ui, sans-serif;
          padding: 12px 16px;
          z-index: 99999;
          box-shadow: 0 12px 30px rgba(0, 0, 0, 0.65);
          display: none;
        }
        #mcfb-hud.visible { display: block; }
        .mcfb-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1px solid rgba(255,255,255,0.15);
          padding-bottom: 8px;
          margin-bottom: 10px;
          font-size: 13px;
          text-transform: uppercase;
          letter-spacing: 0.06em;
        }
        .mcfb-badge {
          background: #eab308;
          color: #090d16;
          font-weight: 800;
          padding: 2px 8px;
          border-radius: 4px;
        }
        .mcfb-plays {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
          gap: 10px;
        }
        .mcfb-play-card {
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.14);
          border-radius: 8px;
          padding: 10px;
          cursor: pointer;
          transition: all 0.15s ease;
        }
        .mcfb-play-card:hover, .mcfb-play-card.selected {
          border-color: #38bdf8;
          background: rgba(56, 189, 248, 0.16);
        }
        .mcfb-play-title { font-weight: 700; font-size: 14px; color: #fff; }
        .mcfb-play-meta { font-size: 11px; color: #94a3b8; margin-top: 3px; }
        #mcfb-pulse-banner {
          position: fixed;
          top: 56px;
          right: 16px;
          background: rgba(185, 28, 28, 0.92);
          color: #fff;
          padding: 6px 12px;
          border-radius: 6px;
          font-weight: 700;
          font-size: 12px;
          z-index: 99998;
          display: none;
          animation: mcfbShake 0.35s infinite;
        }
        @keyframes mcfbShake {
          0%, 100% { transform: translate(0, 0); }
          25% { transform: translate(-2px, 1px); }
          75% { transform: translate(2px, -1px); }
        }
      `;
      document.head.appendChild(style);
    },

    buildHUD() {
      const hud = document.createElement("div");
      hud.id = "mcfb-hud";
      hud.innerHTML = `
        <div class="mcfb-header">
          <div><span class="mcfb-badge" id="mcfb-mode-label">CFB PLAYBOOK</span> &nbsp;Pre-Snap Play Call</div>
          <div>Hot Routes: <b>[1]</b> Streak &nbsp;<b>[2]</b> Slant &nbsp;<b>[3]</b> Out &nbsp;<b>[P]</b> Close</div>
        </div>
        <div class="mcfb-plays" id="mcfb-play-list"></div>
      `;
      document.body.appendChild(hud);

      const pulse = document.createElement("div");
      pulse.id = "mcfb-pulse-banner";
      document.body.appendChild(pulse);

      this.renderPlays();
    },

    renderPlays() {
      const container = document.getElementById("mcfb-play-list");
      if (!container || !this.data) return;

      const bookKey = this.mode === "CFB" ? "spread_cfb" : "pro_style_nfl";
      const book = this.data.playbooks[bookKey];
      document.getElementById("mcfb-mode-label").textContent = book.name;

      container.innerHTML = "";
      book.formations.forEach((formation) => {
        formation.plays.forEach((play) => {
          const card = document.createElement("div");
          card.className = "mcfb-play-card";
          card.innerHTML = `
            <div class="mcfb-play-title">${play.name}</div>
            <div class="mcfb-play-meta">${formation.name} • ${play.type} (${play.concept})</div>
          `;
          card.onclick = () => this.selectPlay(play, card);
          container.appendChild(card);
        });
      });
    },

    selectPlay(play, cardEl) {
      this.activePlay = play;
      document.querySelectorAll(".mcfb-play-card").forEach((c) => c.classList.remove("selected"));
      if (cardEl) cardEl.classList.add("selected");

      window.dispatchEvent(
        new CustomEvent("mcfb:playSelected", {
          detail: { mode: this.mode, play, hotRoutes: this.hotRoutes }
        })
      );
    },

    setStadiumPulse(tier) {
      this.pulseTier = tier;
      const banner = document.getElementById("mcfb-pulse-banner");
      if (!banner || !this.data) return;

      if (tier <= 0) {
        banner.style.display = "none";
        return;
      }
      const info = this.data.stadiumPulseTiers[Math.min(tier - 1, 2)];
      banner.textContent = `STADIUM PULSE: ${info.label} (${info.crowdDb} dB)${info.audiblesLocked ? " — AUDIBLES LOCKED" : ""}`;
      banner.style.display = "block";
    },

    bindControls() {
      window.addEventListener("keydown", (e) => {
        if (e.key.toLowerCase() === "p") {
          document.getElementById("mcfb-hud").classList.toggle("visible");
        } else if (e.key.toLowerCase() === "m") {
          this.mode = this.mode === "CFB" ? "NFL" : "CFB";
          this.renderPlays();
        } else if (e.key.toLowerCase() === "h") {
          this.setStadiumPulse((this.pulseTier + 1) % 4);
        } else if (["1", "2", "3"].includes(e.key)) {
          if (this.pulseTier >= 2) return;
          const map = { "1": "STREAK", "2": "SLANT", "3": "OUT" };
          this.hotRoutes.WR1 = map[e.key];
          window.dispatchEvent(new CustomEvent("mcfb:hotRoute", { detail: this.hotRoutes }));
        }
      });
    }
  };

  window.MaddenCFBEngine = MaddenCFBEngine;
  window.addEventListener("DOMContentLoaded", () => MaddenCFBEngine.init());
})();
