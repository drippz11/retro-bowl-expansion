(function () {
  const CollegeGameDay = {
    el: null,
    matchup: {
      location: "Athens, GA • Sanford Stadium",
      crowdMood: "ELECTRIC (118 dB)",
      homeTeam: "#1 Georgia Bulldogs",
      awayTeam: "#4 Alabama Crimson Tide",
      spread: "UGA -3.5 • O/U 56.5",
      rivalryTrophy: "SEC Championship & Playoff #1 Seed",
      headgearPick: null
    },

    init() {
      this.injectStyles();
      this.buildModal();
      window.addEventListener("keydown", (e) => {
        if (e.key.toLowerCase() === "g" && !e.ctrlKey && !e.metaKey) {
          this.toggle();
        }
      });
    },

    injectStyles() {
      const style = document.createElement("style");
      style.textContent = `
        #rbe-gameday-modal {
          position: fixed;
          inset: 0;
          background: rgba(6, 9, 18, 0.9);
          backdrop-filter: blur(6px);
          z-index: 100004;
          display: none;
          align-items: center;
          justify-content: center;
          font-family: 'Segoe UI', system-ui, sans-serif;
          color: #fff;
        }
        #rbe-gameday-modal.open { display: flex; }
        .rbe-gd-card {
          width: min(820px, 95vw);
          background: linear-gradient(155deg, #0f172a, #1e293b);
          border: 2px solid #ef4444;
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 25px 60px rgba(0, 0, 0, 0.85);
        }
        .rbe-gd-top {
          background: linear-gradient(90deg, #b91c1c, #7f1d1d);
          padding: 14px 20px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .rbe-gd-body { padding: 20px; }
        .rbe-gd-desk {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
          margin: 16px 0;
        }
        .rbe-analyst {
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.12);
          border-radius: 8px;
          padding: 12px;
          text-align: center;
        }
        .rbe-gd-btn {
          background: #eab308;
          color: #090d16;
          border: none;
          border-radius: 6px;
          padding: 9px 16px;
          font-weight: 900;
          font-size: 13px;
          cursor: pointer;
        }
      `;
      document.head.appendChild(style);
    },

    buildModal() {
      this.el = document.createElement("div");
      this.el.id = "rbe-gameday-modal";
      this.el.innerHTML = `
        <div class="rbe-gd-card">
          <div class="rbe-gd-top">
            <div>
              <div style="font-size:11px;letter-spacing:0.14em;font-weight:800;color:#fca5a5;">LIVE PRE-GAME BROADCAST DESK</div>
              <div style="font-size:20px;font-weight:900;">COLLEGE GAMEDAY • SATURDAY SHOWDOWN</div>
            </div>
            <button id="rbe-close-gd" style="background:rgba(0,0,0,0.4);color:#fff;border:1px solid #fff;border-radius:5px;padding:5px 10px;cursor:pointer;">CLOSE [G]</button>
          </div>
          <div class="rbe-gd-body">
            <div style="display:flex;justify-content:space-between;background:rgba(0,0,0,0.35);padding:12px 16px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);">
              <div>
                <div style="font-size:12px;color:#94a3b8;">BROADCAST SITE</div>
                <div style="font-weight:800;font-size:15px;" id="rbe-gd-loc"></div>
              </div>
              <div style="text-align:right;">
                <div style="font-size:12px;color:#94a3b8;">STAKES & ODDS</div>
                <div style="font-weight:800;font-size:15px;color:#eab308;" id="rbe-gd-odds"></div>
              </div>
            </div>

            <div style="text-align:center;margin:18px 0 8px 0;">
              <div style="font-size:22px;font-weight:900;" id="rbe-gd-teams"></div>
              <div style="font-size:12px;color:#38bdf8;margin-top:4px;" id="rbe-gd-stakes"></div>
            </div>

            <div class="rbe-gd-desk">
              <div class="rbe-analyst">
                <div style="font-size:11px;color:#94a3b8;">ANALYST DESK #1</div>
                <div style="font-weight:800;margin:4px 0;">Rece & Kirk</div>
                <div style="font-size:13px;color:#22c55e;font-weight:700;">Pick: Home Cover</div>
              </div>
              <div class="rbe-analyst">
                <div style="font-size:11px;color:#94a3b8;">ANALYST DESK #2</div>
                <div style="font-weight:800;margin:4px 0;">Desmond & Pat</div>
                <div style="font-size:13px;color:#38bdf8;font-weight:700;">Pick: Over 56.5</div>
              </div>
              <div class="rbe-analyst" id="rbe-headgear-box">
                <div style="font-size:11px;color:#94a3b8;">LEE'S HEADGEAR PICK</div>
                <div style="font-weight:800;margin:4px 0;" id="rbe-headgear-result">Waiting for Mascot Head...</div>
                <button class="rbe-gd-btn" id="rbe-put-headgear" style="margin-top:6px;padding:5px 10px;font-size:11px;">Put On Headgear!</button>
              </div>
            </div>

            <div style="text-align:center;margin-top:14px;">
              <button class="rbe-gd-btn" id="rbe-gd-kickoff">KICKOFF GAME & ACTIVATE STADIUM PULSE</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(this.el);

      document.getElementById("rbe-close-gd").onclick = () => this.toggle(false);
      document.getElementById("rbe-put-headgear").onclick = () => {
        const pick = Math.random() > 0.45 ? this.matchup.homeTeam : this.matchup.awayTeam;
        this.matchup.headgearPick = pick;
        document.getElementById("rbe-headgear-result").innerHTML = `<span style="color:#eab308;">"${pick}!"</span>`;
      };
      document.getElementById("rbe-gd-kickoff").onclick = () => {
        if (window.MaddenCFBEngine) {
          window.MaddenCFBEngine.setStadiumPulse(3);
        }
        this.toggle(false);
      };
      this.render();
    },

    render() {
      document.getElementById("rbe-gd-loc").textContent = `${this.matchup.location} (${this.matchup.crowdMood})`;
      document.getElementById("rbe-gd-odds").textContent = this.matchup.spread;
      document.getElementById("rbe-gd-teams").textContent = `${this.matchup.awayTeam}  @  ${this.matchup.homeTeam}`;
      document.getElementById("rbe-gd-stakes").textContent = this.matchup.rivalryTrophy;
    },

    toggle(force) {
      const next = typeof force === "boolean" ? force : !this.el.classList.contains("open");
      this.el.classList.toggle("open", next);
      if (next) this.render();
    }
  };

  window.CollegeGameDay = CollegeGameDay;
  window.addEventListener("DOMContentLoaded", () => CollegeGameDay.init());
})();
