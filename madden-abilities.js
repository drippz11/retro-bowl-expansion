(function () {
  const STORAGE_KEY = "rbe_madden_abilities_v1";

  const MaddenAbilitiesEngine = {
    catalog: null,
    roster: [
      { id: "qb1", name: "QB1 Franchise", pos: "QB", ovr: 94, tier: "XF", xfactor: "bazooka", superstar: ["gunslinger", "hot_route_master"], streak: 0, inZone: false },
      { id: "wr1", name: "WR1 Alpha", pos: "WR", ovr: 92, tier: "XF", xfactor: "double_me", superstar: ["route_technician"], streak: 0, inZone: false },
      { id: "rb1", name: "RB1 Workhorse", pos: "RB", ovr: 89, tier: "SS", xfactor: null, superstar: ["human_joystick"], streak: 0, inZone: false },
      { id: "dl1", name: "EDGE Disruptor", pos: "DL", ovr: 91, tier: "XF", xfactor: "unstoppable_force", superstar: [], streak: 0, inZone: false },
      { id: "db1", name: "CB1 Lockdown", pos: "DB", ovr: 90, tier: "SS", xfactor: null, superstar: ["pick_artist"], streak: 0, inZone: false }
    ],

    async init() {
      this.load();
      try {
        const res = await fetch("./expansion/madden-abilities-data.json");
        this.catalog = await res.json();
      } catch (err) {
        console.warn("[MaddenAbilitiesEngine] Fallback catalog mode.", err);
      }
      this.injectStyles();
      this.buildUI();
      this.bindControls();
    },

    load() {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        try { this.roster = JSON.parse(saved); } catch (_) {}
      }
    },

    save() {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.roster));
    },

    getAbility(id) {
      if (!this.catalog || !id) return null;
      return this.catalog.abilities.find((a) => a.id === id) || null;
    },

    recordPlayProgress(playerId, success = true) {
      const player = this.roster.find((p) => p.id === playerId);
      if (!player || !player.xfactor) return;

      if (success) {
        player.streak += 1;
        if (player.streak >= 3 && !player.inZone) {
          player.inZone = true;
          this.showZoneAlert(player);
        }
      } else {
        player.streak = 0;
        player.inZone = false;
      }
      this.save();
      this.render();
      window.dispatchEvent(new CustomEvent("mcfb:abilitiesUpdated", { detail: this.roster }));
    },

    toggleZoneManual(playerId) {
      const player = this.roster.find((p) => p.id === playerId);
      if (!player || !player.xfactor) return;
      player.inZone = !player.inZone;
      player.streak = player.inZone ? 3 : 0;
      if (player.inZone) this.showZoneAlert(player);
      this.save();
      this.render();
    },

    equipAbility(playerId, slotType, abilityId) {
      const player = this.roster.find((p) => p.id === playerId);
      if (!player) return;
      if (slotType === "XF") {
        player.xfactor = abilityId || null;
        player.inZone = false;
        player.streak = 0;
      } else if (slotType === "SS") {
        if (!player.superstar.includes(abilityId)) {
          player.superstar = [...player.superstar.slice(-1), abilityId];
        }
      }
      this.save();
      this.render();
    },

    showZoneAlert(player) {
      const ab = this.getAbility(player.xfactor);
      const toast = document.getElementById("rbe-xf-toast");
      if (!toast) return;
      toast.innerHTML = `<span style="color:#ef4444;font-weight:900;">✖ X-FACTOR IN THE ZONE:</span> <b>${player.name}</b> — ${ab ? ab.name : player.xfactor}`;
      toast.classList.add("show");
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => toast.classList.remove("show"), 3600);
    },

    injectStyles() {
      const style = document.createElement("style");
      style.textContent = `
        #rbe-abilities-modal {
          position: fixed;
          inset: 0;
          background: rgba(6, 9, 18, 0.88);
          backdrop-filter: blur(6px);
          z-index: 100002;
          display: none;
          align-items: center;
          justify-content: center;
          font-family: 'Segoe UI', system-ui, sans-serif;
          color: #f8fafc;
        }
        #rbe-abilities-modal.open { display: flex; }
        .rbe-ab-panel {
          width: min(880px, 95vw);
          max-height: 88vh;
          overflow-y: auto;
          background: #0b1120;
          border: 2px solid #ef4444;
          border-radius: 12px;
          padding: 20px;
          box-shadow: 0 24px 60px rgba(0, 0, 0, 0.85);
        }
        .rbe-ab-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1px solid rgba(255,255,255,0.14);
          padding-bottom: 12px;
          margin-bottom: 16px;
        }
        .rbe-ab-card {
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.12);
          border-radius: 10px;
          padding: 14px;
          margin-bottom: 12px;
          display: grid;
          grid-template-columns: 1.4fr 2fr 1.1fr;
          gap: 14px;
          align-items: center;
        }
        .rbe-ab-card.in-zone {
          border-color: #ef4444;
          box-shadow: 0 0 18px rgba(239, 68, 68, 0.35);
          background: rgba(239, 68, 68, 0.08);
        }
        .rbe-tier-badge {
          display: inline-block;
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 11px;
          font-weight: 900;
          letter-spacing: 0.05em;
          color: #fff;
        }
        .rbe-ab-pill {
          display: inline-block;
          background: rgba(255,255,255,0.08);
          border: 1px solid rgba(255,255,255,0.18);
          border-radius: 6px;
          padding: 4px 8px;
          font-size: 12px;
          margin: 3px 4px 3px 0;
        }
        .rbe-ab-btn {
          background: #1e293b;
          color: #fff;
          border: 1px solid rgba(255,255,255,0.2);
          border-radius: 6px;
          padding: 6px 10px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
        }
        .rbe-ab-btn.active {
          background: #dc2626;
          border-color: #f87171;
        }
        #rbe-xf-toast {
          position: fixed;
          top: 18px;
          left: 50%;
          transform: translateX(-50%) translateY(-80px);
          background: rgba(15, 23, 42, 0.96);
          border: 2px solid #ef4444;
          color: #fff;
          padding: 10px 18px;
          border-radius: 999px;
          font-size: 13px;
          z-index: 100005;
          transition: transform 0.3s ease;
          box-shadow: 0 10px 25px rgba(0,0,0,0.7);
        }
        #rbe-xf-toast.show { transform: translateX(-50%) translateY(0); }
      `;
      document.head.appendChild(style);
    },

    buildUI() {
      const toast = document.createElement("div");
      toast.id = "rbe-xf-toast";
      document.body.appendChild(toast);

      const modal = document.createElement("div");
      modal.id = "rbe-abilities-modal";
      modal.innerHTML = `
        <div class="rbe-ab-panel">
          <div class="rbe-ab-header">
            <div>
              <div style="font-size:18px;font-weight:900;letter-spacing:0.04em;">SUPERSTAR X-FACTOR & ABILITIES ROSTER</div>
              <div style="font-size:12px;color:#94a3b8;">Press [X] anytime to manage X-Factors, Superstar Abilities & Zone Triggers</div>
            </div>
            <button class="rbe-ab-btn" id="rbe-close-ab">CLOSE [X]</button>
          </div>
          <div id="rbe-ab-list"></div>
        </div>
      `;
      document.body.appendChild(modal);
      document.getElementById("rbe-close-ab").onclick = () => this.toggle(false);
    },

    toggle(forceState) {
      const modal = document.getElementById("rbe-abilities-modal");
      if (!modal) return;
      const next = typeof forceState === "boolean" ? forceState : !modal.classList.contains("open");
      modal.classList.toggle("open", next);
      if (next) this.render();
    },

    render() {
      const list = document.getElementById("rbe-ab-list");
      if (!list) return;
      list.innerHTML = "";

      this.roster.forEach((p) => {
        const card = document.createElement("div");
        card.className = `rbe-ab-card ${p.inZone ? "in-zone" : ""}`;
        const xf = this.getAbility(p.xfactor);
        const badgeBg = p.tier === "XF" ? "#dc2626" : "#ca8a04";

        const ssHtml = (p.superstar || [])
          .map((sid) => {
            const sa = this.getAbility(sid);
            return `<span class="rbe-ab-pill" style="border-color:#eab308;">★ ${sa ? sa.name : sid}</span>`;
          })
          .join("");

        card.innerHTML = `
          <div>
            <span class="rbe-tier-badge" style="background:${badgeBg};">${p.tier === "XF" ? "X-FACTOR" : "SUPERSTAR"}</span>
            <div style="font-size:16px;font-weight:800;margin-top:4px;">${p.name} <span style="color:#94a3b8;font-size:13px;">(${p.pos} • ${p.ovr} OVR)</span></div>
            <div style="font-size:11px;color:#94a3b8;margin-top:2px;">Zone Streak: ${p.streak}/3 ${p.inZone ? "• <b style='color:#ef4444;'>IN THE ZONE</b>" : ""}</div>
          </div>
          <div>
            ${xf ? `<div style="margin-bottom:6px;"><span class="rbe-ab-pill" style="border-color:#ef4444;">✖ <b>${xf.name}</b>: ${xf.effect}</span></div>` : ""}
            <div>${ssHtml || "<span style='font-size:12px;color:#64748b;'>No passive Superstar abilities equipped</span>"}</div>
          </div>
          <div style="text-align:right;">
            ${p.xfactor ? `<button class="rbe-ab-btn ${p.inZone ? "active" : ""}" data-zone="${p.id}">${p.inZone ? "Zone Active" : "Activate Zone"}</button>` : ""}
          </div>
        `;

        const zoneBtn = card.querySelector("[data-zone]");
        if (zoneBtn) {
          zoneBtn.onclick = () => this.toggleZoneManual(p.id);
        }
        list.appendChild(card);
      });
    },

    bindControls() {
      window.addEventListener("keydown", (e) => {
        if (e.key.toLowerCase() === "x" && !e.ctrlKey && !e.metaKey) {
          this.toggle();
        }
      });
    }
  };

  window.MaddenAbilitiesEngine = MaddenAbilitiesEngine;
  window.addEventListener("DOMContentLoaded", () => MaddenAbilitiesEngine.init());
})();
