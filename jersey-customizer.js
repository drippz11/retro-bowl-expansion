(function () {
  const STORAGE_KEY = "rbe_uniform_presets_v1";

  const JerseyCustomizer = {
    el: null,
    current: {
      teamName: "HOME TEAM",
      presetName: "Home Primary",
      helmet: "#1e3a8a",
      facemask: "#94a3b8",
      jersey: "#1e3a8a",
      numbers: "#ffffff",
      pants: "#e2e8f0",
      socks: "#1e3a8a",
      stripe: "#eab308"
    },
    savedPresets: [],

    init() {
      this.load();
      this.injectStyles();
      this.buildModal();
      window.addEventListener("keydown", (e) => {
        if (e.key.toLowerCase() === "j" && !e.ctrlKey && !e.metaKey) {
          this.toggle();
        }
      });
    },

    load() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) this.savedPresets = JSON.parse(raw);
      } catch (_) {}
    },

    savePreset() {
      const copy = { ...this.current, id: Date.now().toString() };
      this.savedPresets.unshift(copy);
      this.savedPresets = this.savedPresets.slice(0, 12);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.savedPresets));
      this.renderSavedList();
      window.dispatchEvent(new CustomEvent("rbe:uniformUpdated", { detail: this.current }));
    },

    injectStyles() {
      const style = document.createElement("style");
      style.textContent = `
        #rbe-jersey-modal {
          position: fixed;
          inset: 0;
          background: rgba(5, 8, 17, 0.88);
          backdrop-filter: blur(6px);
          z-index: 100003;
          display: none;
          align-items: center;
          justify-content: center;
          font-family: 'Segoe UI', system-ui, sans-serif;
          color: #f8fafc;
        }
        #rbe-jersey-modal.open { display: flex; }
        .rbe-j-panel {
          width: min(860px, 95vw);
          max-height: 90vh;
          overflow-y: auto;
          background: #0f172a;
          border: 2px solid #eab308;
          border-radius: 12px;
          padding: 20px;
          box-shadow: 0 24px 60px rgba(0, 0, 0, 0.85);
        }
        .rbe-j-grid {
          display: grid;
          grid-template-columns: 240px 1fr;
          gap: 20px;
          align-items: start;
        }
        .rbe-j-preview {
          background: radial-gradient(circle at center, #1e293b, #090d16);
          border: 1px solid rgba(255,255,255,0.14);
          border-radius: 10px;
          padding: 18px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
        }
        .rbe-j-controls {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
          gap: 10px;
        }
        .rbe-color-field {
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 8px;
          padding: 8px 10px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 12px;
          font-weight: 700;
        }
        .rbe-j-btn {
          background: #eab308;
          color: #090d16;
          border: none;
          border-radius: 6px;
          padding: 8px 14px;
          font-weight: 800;
          font-size: 12px;
          cursor: pointer;
        }
        .rbe-j-btn.sec {
          background: #334155;
          color: #fff;
        }
        .rbe-preset-chip {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: rgba(255,255,255,0.07);
          border: 1px solid rgba(255,255,255,0.16);
          border-radius: 999px;
          padding: 4px 10px;
          font-size: 12px;
          cursor: pointer;
          margin: 4px 4px 0 0;
        }
      `;
      document.head.appendChild(style);
    },

    buildModal() {
      this.el = document.createElement("div");
      this.el.id = "rbe-jersey-modal";
      this.el.innerHTML = `
        <div class="rbe-j-panel">
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(255,255,255,0.14);padding-bottom:12px;margin-bottom:16px;">
            <div>
              <div style="font-size:18px;font-weight:900;letter-spacing:0.04em;">JERSEY & UNIFORM EQUIPMENT ROOM</div>
              <div style="font-size:12px;color:#94a3b8;">Press [J] anytime to customize Helmets, Jerseys, Pants & Throwbacks</div>
            </div>
            <button class="rbe-j-btn sec" id="rbe-close-j">CLOSE [J]</button>
          </div>
          <div class="rbe-j-grid">
            <div class="rbe-j-preview" id="rbe-j-svg-wrap"></div>
            <div>
              <div style="display:flex;gap:8px;margin-bottom:12px;">
                <input id="rbe-j-team" type="text" value="HOME TEAM" placeholder="Team Name" style="flex:1;background:#1e293b;border:1px solid #475569;color:#fff;padding:7px 10px;border-radius:6px;font-weight:700;" />
                <input id="rbe-j-preset-name" type="text" value="Home Primary" placeholder="Combo Name (e.g. Blackout)" style="flex:1;background:#1e293b;border:1px solid #475569;color:#fff;padding:7px 10px;border-radius:6px;" />
              </div>
              <div class="rbe-j-controls" id="rbe-j-pickers"></div>
              <div style="display:flex;gap:8px;margin-top:14px;">
                <button class="rbe-j-btn" id="rbe-j-save">Save Uniform Combo</button>
                <button class="rbe-j-btn sec" id="rbe-j-iceman">Load '76 Creamsicle</button>
                <button class="rbe-j-btn sec" id="rbe-j-blackout">Load Midnight Blackout</button>
              </div>
              <div style="margin-top:14px;">
                <div style="font-size:11px;text-transform:uppercase;color:#94a3b8;font-weight:700;">Saved Locker Room Combos</div>
                <div id="rbe-j-saved-list"></div>
              </div>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(this.el);

      document.getElementById("rbe-close-j").onclick = () => this.toggle(false);
      document.getElementById("rbe-j-save").onclick = () => {
        this.current.teamName = document.getElementById("rbe-j-team").value || "TEAM";
        this.current.presetName = document.getElementById("rbe-j-preset-name").value || "Custom";
        this.savePreset();
      };
      document.getElementById("rbe-j-iceman").onclick = () => {
        Object.assign(this.current, {
          teamName: "TAMPA BAY '76",
          presetName: "Bucco Bruce Creamsicle",
          helmet: "#ffffff",
          facemask: "#f97316",
          jersey: "#fb923c",
          numbers: "#ffffff",
          pants: "#ffffff",
          socks: "#fb923c",
          stripe: "#dc2626"
        });
        this.syncInputs();
      };
      document.getElementById("rbe-j-blackout").onclick = () => {
        Object.assign(this.current, {
          presetName: "Saturday Night Blackout",
          helmet: "#090d16",
          facemask: "#eab308",
          jersey: "#090d16",
          numbers: "#eab308",
          pants: "#090d16",
          socks: "#eab308",
          stripe: "#ffffff"
        });
        this.syncInputs();
      };

      this.buildPickers();
      this.renderPreview();
      this.renderSavedList();
    },

    buildPickers() {
      const fields = [
        ["helmet", "Helmet Shell"],
        ["facemask", "Facemask"],
        ["jersey", "Jersey Base"],
        ["numbers", "Numbers"],
        ["stripe", "Accent / Stripe"],
        ["pants", "Pants"],
        ["socks", "Socks / Cleats"]
      ];
      const wrap = document.getElementById("rbe-j-pickers");
      wrap.innerHTML = "";
      fields.forEach(([key, label]) => {
        const div = document.createElement("div");
        div.className = "rbe-color-field";
        div.innerHTML = `<span>${label}</span><input type="color" data-ukey="${key}" value="${this.current[key]}" style="width:34px;height:24px;border:none;background:none;cursor:pointer;" />`;
        div.querySelector("input").oninput = (e) => {
          this.current[key] = e.target.value;
          this.renderPreview();
        };
        wrap.appendChild(div);
      });
    },

    syncInputs() {
      document.getElementById("rbe-j-team").value = this.current.teamName;
      document.getElementById("rbe-j-preset-name").value = this.current.presetName;
      document.querySelectorAll("[data-ukey]").forEach((inp) => {
        inp.value = this.current[inp.dataset.ukey];
      });
      this.renderPreview();
    },

    renderPreview() {
      const c = this.current;
      const wrap = document.getElementById("rbe-j-svg-wrap");
      if (!wrap) return;
      wrap.innerHTML = `
        <svg width="160" height="230" viewBox="0 0 160 230">
          <!-- Helmet -->
          <circle cx="80" cy="34" r="22" fill="${c.helmet}" stroke="#334155" stroke-width="2"/>
          <rect x="78" y="12" width="4" height="44" fill="${c.stripe}"/>
          <path d="M90 30 H106 V44 H88" fill="none" stroke="${c.facemask}" stroke-width="3"/>
          <!-- Jersey -->
          <path d="M45 64 L115 64 L132 95 L112 104 L106 86 L106 136 L54 136 L54 86 L48 104 L28 95 Z" fill="${c.jersey}" stroke="${c.stripe}" stroke-width="2"/>
          <text x="80" y="112" text-anchor="middle" fill="${c.numbers}" font-size="26" font-weight="900" font-family="Arial">12</text>
          <!-- Pants -->
          <path d="M55 138 H105 L110 188 H84 L80 160 L76 188 H50 Z" fill="${c.pants}" stroke="#334155" stroke-width="1.5"/>
          <line x1="54" y1="140" x2="51" y2="186" stroke="${c.stripe}" stroke-width="3"/>
          <line x1="106" y1="140" x2="109" y2="186" stroke="${c.stripe}" stroke-width="3"/>
          <!-- Socks -->
          <rect x="53" y="189" width="20" height="26" fill="${c.socks}"/>
          <rect x="87" y="189" width="20" height="26" fill="${c.socks}"/>
        </svg>
        <div style="font-weight:800;font-size:13px;text-align:center;">${c.teamName}</div>
        <div style="font-size:11px;color:#eab308;">${c.presetName}</div>
      `;
    },

    renderSavedList() {
      const box = document.getElementById("rbe-j-saved-list");
      if (!box) return;
      if (!this.savedPresets.length) {
        box.innerHTML = `<span style="font-size:12px;color:#64748b;">No saved combos yet.</span>`;
        return;
      }
      box.innerHTML = "";
      this.savedPresets.forEach((p) => {
        const chip = document.createElement("span");
        chip.className = "rbe-preset-chip";
        chip.innerHTML = `<span style="width:10px;height:10px;border-radius:50%;background:${p.jersey};display:inline-block;"></span> ${p.teamName} (${p.presetName})`;
        chip.onclick = () => {
          Object.assign(this.current, p);
          this.syncInputs();
        };
        box.appendChild(chip);
      });
    },

    toggle(force) {
      const next = typeof force === "boolean" ? force : !this.el.classList.contains("open");
      this.el.classList.toggle("open", next);
      if (next) this.renderPreview();
    }
  };

  window.JerseyCustomizer = JerseyCustomizer;
  window.addEventListener("DOMContentLoaded", () => JerseyCustomizer.init());
})();
