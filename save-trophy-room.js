(function () {
  const TROPHY_KEY = "rbe_trophy_room_v1";

  const SaveTrophyRoom = {
    el: null,
    trophies: [
      { id: "cfp_natty", title: "CFP National Championship", year: "2026", team: "Custom Dynasty", count: 1 },
      { id: "heisman", title: "Heisman Memorial Trophy", year: "2026", team: "QB1 Franchise", count: 1 },
      { id: "retro_bowl", title: "Retro Bowl Lombardi", year: "2026", team: "NFL Franchise", count: 1 }
    ],

    init() {
      this.load();
      this.injectStyles();
      this.buildModal();
      window.addEventListener("keydown", (e) => {
        if (e.key.toLowerCase() === "t" && !e.ctrlKey && !e.metaKey) {
          this.toggle();
        }
      });
    },

    load() {
      try {
        const raw = localStorage.getItem(TROPHY_KEY);
        if (raw) this.trophies = JSON.parse(raw);
      } catch (_) {}
    },

    save() {
      localStorage.setItem(TROPHY_KEY, JSON.stringify(this.trophies));
    },

    awardTrophy(title, year, team) {
      this.trophies.unshift({ id: Date.now().toString(), title, year, team, count: 1 });
      this.save();
      this.render();
    },

    exportAllSaves() {
      const dump = {};
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        dump[k] = localStorage.getItem(k);
      }
      return btoa(unescape(encodeURIComponent(JSON.stringify(dump))));
    },

    importAllSaves(code) {
      const decoded = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
      Object.entries(decoded).forEach(([k, v]) => localStorage.setItem(k, v));
      location.reload();
    },

    injectStyles() {
      const style = document.createElement("style");
      style.textContent = `
        #rbe-trophy-modal {
          position: fixed;
          inset: 0;
          background: rgba(5, 8, 17, 0.9);
          backdrop-filter: blur(6px);
          z-index: 100005;
          display: none;
          align-items: center;
          justify-content: center;
          font-family: 'Segoe UI', system-ui, sans-serif;
          color: #f8fafc;
        }
        #rbe-trophy-modal.open { display: flex; }
        .rbe-tr-panel {
          width: min(840px, 95vw);
          max-height: 88vh;
          overflow-y: auto;
          background: #0f172a;
          border: 2px solid #eab308;
          border-radius: 12px;
          padding: 20px;
        }
        .rbe-tr-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: 12px;
          margin: 14px 0 20px 0;
        }
        .rbe-tr-card {
          background: linear-gradient(145deg, rgba(234,179,8,0.14), rgba(15,23,42,0.9));
          border: 1px solid #eab308;
          border-radius: 10px;
          padding: 14px;
          text-align: center;
        }
        .rbe-tr-btn {
          background: #eab308;
          color: #090d16;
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
      this.el.id = "rbe-trophy-modal";
      this.el.innerHTML = `
        <div class="rbe-tr-panel">
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(255,255,255,0.14);padding-bottom:12px;">
            <div>
              <div style="font-size:18px;font-weight:900;">TROPHY ROOM & SAVE BACKUP VAULT</div>
              <div style="font-size:12px;color:#94a3b8;">Press [T] anytime to view Championships or Export/Import Save Codes</div>
            </div>
            <button id="rbe-close-tr" style="background:#334155;color:#fff;border:none;border-radius:6px;padding:6px 12px;cursor:pointer;">CLOSE [T]</button>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;">
            <span style="font-size:13px;font-weight:800;color:#eab308;">CHAMPIONSHIP & AWARD CASE</span>
            <button class="rbe-tr-btn" id="rbe-add-natty">+ Add Championship Trophy</button>
          </div>
          <div class="rbe-tr-grid" id="rbe-tr-list"></div>

          <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.12);border-radius:8px;padding:14px;">
            <div style="font-size:13px;font-weight:800;margin-bottom:6px;">SAVE BACKUP & TRANSFER CODE (ALL EXPANSION DATA + GAME SAVES)</div>
            <textarea id="rbe-save-box" rows="3" placeholder="Click 'Generate Export Code' to copy your save, or paste a backup code here and click 'Restore Save'..." style="width:100%;background:#090d16;color:#38bdf8;border:1px solid #334155;border-radius:6px;padding:8px;font-family:monospace;font-size:11px;"></textarea>
            <div style="display:flex;gap:8px;margin-top:8px;">
              <button class="rbe-tr-btn" id="rbe-btn-export">Generate Export Code</button>
              <button class="rbe-tr-btn" id="rbe-btn-import" style="background:#22c55e;">Restore Save From Code</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(this.el);

      document.getElementById("rbe-close-tr").onclick = () => this.toggle(false);
      document.getElementById("rbe-add-natty").onclick = () => {
        const title = prompt("Trophy Name (e.g., Rose Bowl, CFP National Title, Super Bowl):", "CFP National Championship");
        if (title) this.awardTrophy(title, new Date().getFullYear().toString(), "User Dynasty");
      };
      document.getElementById("rbe-btn-export").onclick = () => {
        const box = document.getElementById("rbe-save-box");
        box.value = this.exportAllSaves();
        box.select();
      };
      document.getElementById("rbe-btn-import").onclick = () => {
        const code = document.getElementById("rbe-save-box").value;
        if (code) {
          try {
            this.importAllSaves(code);
          } catch (_) {
            alert("Invalid save backup code.");
          }
        }
      };
      this.render();
    },

    render() {
      const grid = document.getElementById("rbe-tr-list");
      if (!grid) return;
      grid.innerHTML = "";
      this.trophies.forEach((t) => {
        const card = document.createElement("div");
        card.className = "rbe-tr-card";
        card.innerHTML = `
          <div style="font-size:28px;">🏆</div>
          <div style="font-weight:900;font-size:14px;margin-top:4px;">${t.title}</div>
          <div style="font-size:12px;color:#eab308;margin-top:2px;">${t.year} • ${t.team}</div>
        `;
        grid.appendChild(card);
      });
    },

    toggle(force) {
      const next = typeof force === "boolean" ? force : !this.el.classList.contains("open");
      this.el.classList.toggle("open", next);
      if (next) this.render();
    }
  };

  window.SaveTrophyRoom = SaveTrophyRoom;
  window.addEventListener("DOMContentLoaded", () => SaveTrophyRoom.init());
})();
