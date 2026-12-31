/* Your own UFL and CFL logos. Save a PNG over any blank file in the logos
 * folder. A file that is still blank (or missing) keeps the lettered badge. */
(function () {
  'use strict';
  var TEAMS = ['Birmingham Stallions', 'Columbus Aviators', 'Dallas Renegades', 'DC Defenders', 'Houston Gamblers',
    'Louisville Kings', 'Orlando Storm', 'St. Louis Battlehawks', 'BC Lions', 'Calgary Stampeders', 'Edmonton Elks',
    'Saskatchewan Roughriders', 'Winnipeg Blue Bombers', 'Hamilton Tiger-Cats', 'Toronto Argonauts', 'Ottawa Redblacks',
    'Montreal Alouettes'];
  function slug(s) { return String(s).toLowerCase().replace(/\./g, '').replace(/[^a-z0-9]+/g, '-'); }
  var ready = {};
  TEAMS.forEach(function (name) {
    var key = slug(name), img = new Image();
    img.onload = function () {
      try {
        // Find the drawn part, so padding around a logo does not shrink it.
        var c = document.createElement('canvas'), w = c.width = img.naturalWidth, h = c.height = img.naturalHeight;
        var x = c.getContext('2d');
        x.drawImage(img, 0, 0);
        var d = x.getImageData(0, 0, w, h).data, x0 = w, y0 = h, x1 = -1, y1 = -1;
        for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) {
          if (d[(j * w + i) * 4 + 3] > 8) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
        }
        if (x1 >= 0) ready[key] = { img: img, x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
      } catch (e) { console.warn('[Logos] ' + key, e); }
    };
    img.src = 'logos/' + key + '.png?v=2';
  });
  // Original club shields fill gaps in the local art pack.
  function shield(team, w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const size = Math.min(w,h);
    ctx.translate((w-size)/2,(h-size)/2);
    ctx.scale(size/100,size/100);
    ctx.beginPath();
    for (const [x,y] of [[6,14],[50,3],[94,14],[94,58],[80,79],[50,97],[20,79],[6,58]]) ctx.lineTo(x,y);
    ctx.closePath();
    ctx.fillStyle = team.primary;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = team.secondary;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = team.secondary;
    ctx.fillRect(24,19,52,6);
    ctx.fillRect(35,75,30,5);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.font = '900 40px monospace';
    ctx.fillText(team.code.slice(1),50,63,76);
    return canvas;
  }
  const badgeUrls = new Map();
  window.RBC27Logos = {
    url(team) {
      const key = team.code;
      if (!badgeUrls.has(key)) badgeUrls.set(key,this.canvas(team,128,128).toDataURL());
      return badgeUrls.get(key);
    },
    field(home, away, neutral, turf) {
      const tile = document.createElement('canvas');
      tile.width = 1300;
      tile.height = 237;
      const ctx = tile.getContext('2d');
      ctx.drawImage(turf,0,0);
      for (const [x,team,angle] of [[100,home,-1],[1201,neutral?away:home,1]]) {
        ctx.save();
        ctx.translate(x,117);
        ctx.rotate(angle*Math.PI/2);
        ctx.fillStyle = team.primary;
        ctx.fillRect(-84,-49,168,98);
        ctx.fillStyle = team.secondary;
        ctx.fillRect(-84,-44,168,5);
        ctx.fillRect(-84,39,168,5);
        ctx.fillStyle = '#fff';
        ctx.font = '900 29px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(team.mascot.toUpperCase(),0,9,158);
        ctx.restore();
      }
      ctx.drawImage(this.canvas(home,78,78),611,78);
      return tile;
    },
    // A fresh canvas each time: the field painter discards it after use.
    canvas: function (team, w, h) {
      var art = team && ready[slug(team.name + ' ' + team.mascot)];
      if (!art) return team?.code && TEAMS.includes(team.name+' '+team.mascot) ? shield(team,w,h) : null;
      var c = document.createElement('canvas'), x = c.getContext('2d');
      c.width = w; c.height = h;
      var k = Math.min(w / art.w, h / art.h), dw = Math.round(art.w * k), dh = Math.round(art.h * k);
      x.imageSmoothingQuality = 'high';
      x.drawImage(art.img, art.x, art.y, art.w, art.h, Math.round((w - dw) / 2), Math.round((h - dh) / 2), dw, dh);
      return c;
    }
  };
})();
