/* Club art is packaged from the repository logos directory at build time. */
(function () {
  'use strict';
  var TEAMS = ['Birmingham Stallions', 'Columbus Aviators', 'Dallas Renegades', 'DC Defenders', 'Houston Gamblers',
    'Louisville Kings', 'Orlando Storm', 'St. Louis Battlehawks', 'BC Lions', 'Calgary Stampeders', 'Edmonton Elks',
    'Saskatchewan Roughriders', 'Winnipeg Blue Bombers', 'Hamilton Tiger-Cats', 'Toronto Argonauts', 'Ottawa Redblacks',
    'Montreal Alouettes'];
  function slug(s) { return String(s).toLowerCase().replace(/\./g, '').replace(/[^a-z0-9]+/g, '-'); }
  const clubPack = {};
  const ready = {}, badgeUrls = new Map();
  // Badge canvases used to stay at up to 512px for every club (~17 MB at
  // startup). 128px UI and 78px field tiles never need that much.
  function canvasCap(){
    try{
      if(window.RBC27PerfMode && window.RBC27PerfMode.on && window.RBC27PerfMode.on())return 160;
      const dm=Number(window.navigator && window.navigator.deviceMemory);
      const hc=Number(window.navigator && window.navigator.hardwareConcurrency);
      if((dm>0&&dm<=2)||(hc>0&&hc<=2))return 160;
    }catch(_){}
    return 384;
  }
  const loaded = Promise.all(TEAMS.map(function(name){
    const key=slug(name), files=clubPack[key];
    if(!files)return Promise.resolve();
    return new Promise(resolve=>{
      const sources=[files.png,files.svg].filter(Boolean);
      function attempt(){
        const src=sources.shift();
        if(!src){resolve();return;}
        const img=new Image();
        img.onerror=attempt;
        img.onload=()=>{
          try{
            const c=document.createElement('canvas'), scale=Math.min(src===files.svg?16:1,canvasCap()/Math.max(img.naturalWidth,img.naturalHeight));
            const w=c.width=Math.max(1,Math.round(img.naturalWidth*scale)),h=c.height=Math.max(1,Math.round(img.naturalHeight*scale));
            const x=c.getContext('2d');
            x.drawImage(img,0,0,w,h);
            const d=x.getImageData(0,0,w,h).data;
            let x0=w,y0=h,x1=-1,y1=-1;
            for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(d[(j*w+i)*4+3]>8){
              x0=Math.min(x0,i);y0=Math.min(y0,j);x1=Math.max(x1,i);y1=Math.max(y1,j);
            }
            if(x1<0)return attempt();
            ready[key]={img:c,x:x0,y:y0,w:x1-x0+1,h:y1-y0+1};
            badgeUrls.delete(key);
            resolve();
          }catch(_){attempt();}
        };
        img.src=src;
      }
      attempt();
    });
  }));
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

  window.RBC27Logos = {
    loaded,
    canvasCap,
    clearBadges(){badgeUrls.clear();},
    url(team) {
      const key=slug(team.name+' '+team.mascot);
      if(!ready[key]&&clubPack[key])return clubPack[key].png||clubPack[key].svg;
      if (!badgeUrls.has(key)) {
        const canvas=this.canvas(team,128,128);
        if(!canvas)return '';
        badgeUrls.set(key,canvas.toDataURL());
        while(badgeUrls.size>64)badgeUrls.delete(badgeUrls.keys().next().value);
      }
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

