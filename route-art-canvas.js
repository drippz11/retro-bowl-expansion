(function () {
  const RouteArtCanvas = {
    canvas: null,
    ctx: null,
    visible: false,
    lineOfScrimmage: { x: 260, y: 240 },
    currentRoutes: null,
    hotRoutes: {},

    init() {
      this.canvas = document.createElement("canvas");
      this.canvas.id = "mcfb-route-canvas";
      Object.assign(this.canvas.style, {
        position: "fixed",
        top: "0",
        left: "0",
        width: "100vw",
        height: "100vh",
        pointerEvents: "none",
        zIndex: "99990",
        display: "none"
      });
      document.body.appendChild(this.canvas);
      this.ctx = this.canvas.getContext("2d");

      window.addEventListener("resize", () => this.resize());
      this.resize();

      window.addEventListener("mcfb:playSelected", (e) => {
        this.currentRoutes = e.detail?.play?.routes || null;
        this.hotRoutes = e.detail?.hotRoutes || {};
        this.show();
      });

      window.addEventListener("mcfb:hotRoute", (e) => {
        this.hotRoutes = e.detail || {};
        if (this.visible) this.render();
      });

      window.addEventListener("keydown", (e) => {
        if (e.key.toLowerCase() === "r") {
          this.visible ? this.hide() : this.show();
        }
      });

      window.addEventListener("mousedown", () => {
        if (this.visible) this.hide();
      });
    },

    resize() {
      if (!this.canvas) return;
      this.canvas.width = window.innerWidth;
      this.canvas.height = window.innerHeight;
      this.lineOfScrimmage = {
        x: Math.round(window.innerWidth * 0.34),
        y: Math.round(window.innerHeight * 0.52)
      };
      if (this.visible) this.render();
    },

    show() {
      this.visible = true;
      this.canvas.style.display = "block";
      this.render();
    },

    hide() {
      this.visible = false;
      this.canvas.style.display = "none";
    },

    getReceiverOffsets() {
      return {
        WR1: { dx: 0, dy: -135 },
        WR2: { dx: -8, dy: -85 },
        WR3: { dx: -12, dy: 85 },
        TE: { dx: 0, dy: 42 },
        TE1: { dx: 0, dy: 42 },
        TE2: { dx: 0, dy: -42 },
        RB: { dx: -48, dy: 12 }
      };
    },

    resolvePoints(pos, basePoints) {
      const override = this.hotRoutes[pos];
      if (override === "STREAK") return [[0, 0], [0, -135]];
      if (override === "SLANT") return [[0, 0], [0, -22], [55, -75]];
      if (override === "OUT") return [[0, 0], [0, -45], [-65, -45]];
      return basePoints;
    },

    render() {
      if (!this.ctx || !this.canvas) return;
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

      const losX = this.lineOfScrimmage.x;
      const losY = this.lineOfScrimmage.y;

      // Line of scrimmage marker (blue)
      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.75)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(losX, losY - 175);
      ctx.lineTo(losX, losY + 175);
      ctx.stroke();
      ctx.restore();

      const routes = this.currentRoutes || {
        WR1: [[0, 0], [0, -120]],
        WR2: [[0, 0], [0, -35], [45, -75]],
        TE: [[0, 0], [0, -25], [-40, -25]],
        RB: [[0, 0], [-20, 10], [-20, -45]]
      };

      const offsets = this.getReceiverOffsets();

      Object.entries(routes).forEach(([pos, pts], idx) => {
        const startOffset = offsets[pos] || { dx: 0, dy: (idx - 2) * 45 };
        const originX = losX + startOffset.dx;
        const originY = losY + startOffset.dy;
        const resolved = this.resolvePoints(pos, pts);

        // Madden color coding: primary read red, hot-route cyan, standard yellow
        const isHot = Boolean(this.hotRoutes[pos]);
        const isPrimary = idx === 0 && !isHot;
        const color = isHot ? "#38bdf8" : isPrimary ? "#ef4444" : "#facc15";

        ctx.save();
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.shadowColor = "rgba(0,0,0,0.8)";
        ctx.shadowBlur = 4;

        ctx.beginPath();
        resolved.forEach(([rx, ry], pIdx) => {
          // Convert vertical playbook coords (up = -y) to horizontal Retro Bowl field (right = +x)
          const screenX = originX + (-ry * 1.45);
          const screenY = originY + (rx * 1.15);
          if (pIdx === 0) ctx.moveTo(screenX, screenY);
          else ctx.lineTo(screenX, screenY);
        });
        ctx.stroke();

        // Draw arrow head at route stem end
        if (resolved.length >= 2) {
          const [px1, py1] = resolved[resolved.length - 2];
          const [px2, py2] = resolved[resolved.length - 1];
          const x1 = originX + (-py1 * 1.45);
          const y1 = originY + (px1 * 1.15);
          const x2 = originX + (-py2 * 1.45);
          const y2 = originY + (px2 * 1.15);
          const angle = Math.atan2(y2 - y1, x2 - x1);
          const headLen = 11;

          ctx.beginPath();
          ctx.moveTo(x2, y2);
          ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
          ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
          ctx.closePath();
          ctx.fill();
        }

        // Receiver icon circle
        ctx.beginPath();
        ctx.arc(originX, originY, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }
  };

  window.RouteArtCanvas = RouteArtCanvas;
  window.addEventListener("DOMContentLoaded", () => RouteArtCanvas.init());
})();
