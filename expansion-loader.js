(function () {
  const MODULES = [
    "./expansion/dynasty-recruiting.js",
    "./expansion/madden-cfb-overlay.js",
    "./expansion/route-art-canvas.js",
    "./expansion/recruiting-modal.js",
    "./expansion/studio-recap.js",
    "./expansion/madden-abilities.js",
    "./expansion/jersey-customizer.js",
    "./expansion/gameday-show.js",
    "./expansion/save-trophy-room.js",
    "./expansion/rtg-career-mode.js"
  ];

  function loadScriptsSequentially(index = 0) {
    if (index >= MODULES.length) {
      buildExpansionDock();
      return;
    }
    const script = document.createElement("script");
    script.src = MODULES[index];
    script.onload = () => loadScriptsSequentially(index + 1);
    script.onerror = () => {
      console.warn("[RBE Loader] Skipped missing module:", MODULES[index]);
      loadScriptsSequentially(index + 1);
    };
    document.body.appendChild(script);
  }

  function buildExpansionDock() {
    if (document.getElementById("rbe-master-dock")) return;
    const dock = document.createElement("div");
    dock.id = "rbe-master-dock";
    Object.assign(dock.style, {
      position: "fixed",
      top: "10px",
      left: "50%",
      transform: "translateX(-50%)",
      display: "flex",
      flexWrap: "wrap",
      gap: "6px",
      background: "rgba(9, 13, 22, 0.9)",
      border: "1px solid rgba(255, 255, 255, 0.18)",
      borderRadius: "999px",
      padding: "5px 12px",
      zIndex: "99995",
      fontFamily: "'Segoe UI', system-ui, sans-serif",
      boxShadow: "0 8px 24px rgba(0,0,0,0.6)"
    });

    const buttons = [
      { label: "Playbook [P]", fn: () => document.getElementById("mcfb-hud")?.classList.toggle("visible") },
      { label: "Routes [R]", fn: () => window.RouteArtCanvas && (window.RouteArtCanvas.visible ? window.RouteArtCanvas.hide() : window.RouteArtCanvas.show()) },
      { label: "X-Factors [X]", fn: () => window.MaddenAbilitiesEngine?.toggle() },
      { label: "Recruiting [C]", fn: () => window.RecruitingModal?.toggle() },
      { label: "RTG Career [K]", fn: () => window.RTGCareerMode?.toggle() },
      { label: "Jerseys [J]", fn: () => window.JerseyCustomizer?.toggle() },
      { label: "GameDay [G]", fn: () => window.CollegeGameDay?.toggle() },
      { label: "Studio [B]", fn: () => window.StudioRecap?.toggle() },
      { label: "Trophies/Save [T]", fn: () => window.SaveTrophyRoom?.toggle() }
    ];

    buttons.forEach((b) => {
      const btn = document.createElement("button");
      btn.textContent = b.label;
      Object.assign(btn.style, {
        background: "rgba(255,255,255,0.08)",
        color: "#f8fafc",
        border: "1px solid rgba(255,255,255,0.14)",
        borderRadius: "999px",
        padding: "3px 9px",
        fontSize: "11px",
        fontWeight: "700",
        cursor: "pointer"
      });
      btn.onmouseenter = () => (btn.style.background = "#2563eb");
      btn.onmouseleave = () => (btn.style.background = "rgba(255,255,255,0.08)");
      btn.onclick = b.fn;
      dock.appendChild(btn);
    });

    document.body.appendChild(dock);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => loadScriptsSequentially(0));
  } else {
    loadScriptsSequentially(0);
  }
})();
