// Virtual stick feeds the same heading and force fields as the native controller.
(function (root) {
  'use strict';
  if (!root.document || !root.PointerEvent) return;
  const document = root.document;
  const base = document.createElement('div');
  const knob = document.createElement('div');
  base.id = 'rbc27-stick';
  base.setAttribute('aria-hidden', 'true');
  base.style.cssText = 'position:fixed;left:calc(3vw + env(safe-area-inset-left,0px));bottom:calc(3vh + env(safe-area-inset-bottom,0px));border-radius:50%;background:rgba(0,0,0,.28);border:3px solid rgba(255,255,255,.55);box-sizing:border-box;z-index:9999;display:none;touch-action:none;user-select:none';
  knob.style.cssText = 'position:absolute;left:50%;top:50%;border-radius:50%;background:rgba(255,255,255,.75);pointer-events:none';
  base.appendChild(knob);
  document.body.appendChild(base);

  const sizes = {small: 88, medium: 112, large: 144};
  const deadZone = 0.16;
  let size, reach, activeUntil = 0, pointerId = null, target = null;
  let x = 0, y = 0;

  function move(event) {
    const box = base.getBoundingClientRect();
    const dx = event.clientX - box.left - box.width / 2;
    const dy = event.clientY - box.top - box.height / 2;
    const length = Math.hypot(dx, dy);
    const force = Math.min(1, Math.max(0, (length / reach - deadZone) / (1 - deadZone)));
    x = force ? force * dx / length : 0;
    y = force ? force * dy / length : 0;
    const scale = length > reach ? reach / length : 1;
    knob.style.transform = 'translate(-50%, -50%) translate(' + dx * scale + 'px,' + dy * scale + 'px)';
  }

  function reset() {
    const released = pointerId;
    pointerId = null;
    target = null;
    x = y = 0;
    knob.style.transform = 'translate(-50%, -50%)';
    if (released !== null && base.hasPointerCapture(released)) base.releasePointerCapture(released);
  }
  reset();

  function swallow(event) {
    event.preventDefault();
    event.stopPropagation();
  }

  base.addEventListener('pointerdown', event => {
    swallow(event);
    if (pointerId !== null || Date.now() > activeUntil) return;
    pointerId = event.pointerId;
    base.setPointerCapture(pointerId);
    move(event);
  });
  base.addEventListener('pointermove', event => {
    if (event.pointerId !== pointerId) return;
    swallow(event);
    move(event);
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    base.addEventListener(name, event => {
      if (event.pointerId !== pointerId) return;
      swallow(event);
      reset();
    });
  }
  for (const name of ['touchstart', 'touchmove', 'touchend', 'touchcancel', 'click']) {
    base.addEventListener(name, swallow, {passive: false});
  }
  root.addEventListener('blur', reset);
  root.addEventListener('pagehide', reset);

  function offer(player, controller, role) {
    const key = role + ':' + player.id + ':' + (controller.rbDefensePlanSerial || 0);
    if (target !== key) {
      // A defender switch should keep the thumb already steering this snap.
      if (role !== 'defender' || !target?.startsWith('defender:') ||
          target.split(':')[2] !== key.split(':')[2] || Date.now() > activeUntil) reset();
      target = key;
    }
    activeUntil = Date.now() + 180;
    if (pointerId === null) return false;
    const force = Math.hypot(x, y);
    if (force) player.gmljdir = root.point_direction(0, 0, x, y);
    player.gmljforce = force;
    return true;
  }

  // QB Scramble can offer control independently of the optional defense runtime.
  root.RBUJoystick = {
    switchPosition(w, h, safeLeft) {
      if (size === 'off' || base.style.display !== 'block' || !target?.startsWith('defender:')) return null;
      const canvas = document.getElementById('canvas')?.getBoundingClientRect();
      const stick = base.getBoundingClientRect();
      const gw = Number(root.display_get_gui_width?.()), gh = Number(root.display_get_gui_height?.());
      if (!canvas?.width || !canvas.height || !stick.width || !stick.height ||
          !(gw > w && gh > h) || !Number.isFinite(gw + gh)) return null;
      const x = (stick.left + stick.width / 2 - canvas.left) * gw / canvas.width - w / 2;
      const y = (stick.top - canvas.top - 12) * gh / canvas.height - h;
      return {x: Math.round(Math.max(safeLeft, Math.min(gw - w, x))), y: Math.max(0, Math.floor(y))};
    },
    offerQB(player) {
      if (size === 'off' || root.global?.gmlgamepad || root.RBC27?.online?.()) return null;
      const key = 'qb:' + player.id;
      if (target !== key) { reset(); target = key; }
      activeUntil = Date.now() + 180;
      return pointerId === null ? null : {x, y};
    }
  };

  function offense(player) {
    const api = root.RBC27;
    const cont = api.controller();
    const ball = root.RBDefense?.ball?.();
    if (!player?.gmloffense || player.gmldead || !cont || !ball || ball.gmlis_dead ||
        Number(cont.gmlstate) !== 2 || Number(cont.gmlkicking) !== 0 ||
        ![5, 9].includes(Number(ball.gmlstate)) || ball.gmlholder != player.id ||
        Number(cont.gmlpossession) !== Number(cont.gmlhuman_team) ||
        !api.modifiers('control.localPlayer').apply(true, {player, cont})) return;
    if (target === 'qb:' + player.id && Date.now() < activeUntil) return;
    if (!offer(player, cont, 'carrier')) return;
    if (player.gmlmy_route != null && root.path_exists(player.gmlmy_route)) {
      root.path_delete(player.gmlmy_route);
      player.gmlmy_route = -1;
    }
  }

  let installed = false;
  function tick() {
    const api = root.RBC27;
    const defense = root.RBDefense;
    if (!installed && api?.hook && typeof defense?.steer === 'function') {
      // The native touch controller owns s_get_destination and calls this
      // modifier after route movement. Leave its other listeners intact.
      api.modifiers('control.cpuReceiverOffense').add('expansion/joystick', (value, ctx) => {
        if (size !== 'off' && !api.online() && !root.global?.gmlgamepad && ctx?.player) offense(ctx.player);
        return value;
      });
      const nativeSteer = defense.steer;
      defense.steer = function (player) {
        const result = nativeSteer.apply(this, arguments);
        if (size === 'off' || api.online() || root.global?.gmlgamepad ||
            !player || player.gmldead || (player.gmltackling && player.gmltackling !== -4)) return result;
        const cont = api.controller();
        if (cont && defense.selected === player && defense.liveSnap && defense.playing(cont)) {
          offer(player, cont, 'defender');
        }
        return result;
      };
      installed = true;
    }
    let selection;
    try { selection = root.localStorage.getItem('rbc27.joystickSize'); } catch (_) {}
    if (selection !== size) reset();
    size = selection;
    const diameter = sizes[size] || sizes.medium;
    reach = diameter * 0.36;
    const show = size !== 'off' && !document.hidden && Date.now() < activeUntil;
    const display = show ? 'block' : 'none';
    if (base.style.display !== display) {
      if (!show) reset();
      base.style.display = display;
    }
    const pixels = diameter + 'px';
    if (base.style.width !== pixels) {
      base.style.width = base.style.height = pixels;
      knob.style.width = knob.style.height = Math.round(diameter * 0.43) + 'px';
    }
  }

  document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });
  tick();
  root.setInterval(tick, 50);
})(window);
