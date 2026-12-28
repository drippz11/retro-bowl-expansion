import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {resolveInvites} from './discord-labels.mjs';
const communityInvites=await resolveInvites();
function patchSplash(s){
 const replace=(old,value)=>{if(!s.includes(old))throw Error("Splash anchor missing: "+old);s=s.replace(old,value)};
 replace('href="taz-network.png"','href="icons/expansion-mark.svg"');
 replace('aria-label="Taz Network presents Retro Bowl Ultimate by Jaxson Bunch. Original mod by TFM"','aria-label="Retro Bowl Expansion loading"');
 replace('src="taz-network.png"','src="icons/expansion-mark.svg"');
 replace('<h2>TAZ NETWORK</h2>','');
 replace('boot.querySelector(".rbu-card").style.display = "none";','boot.classList.add("rbu-resume");');
 replace('var min = seen ? 300 : 2200;','var min = seen ? 650 : 2200;');

 replace('<p class="rbu-sub">PRESENTS</p>','<p class="rbu-sub">EVERY LEVEL. EVERY ERA.</p>');
 replace('<p class="rbu-by">BY JAXSON BUNCH</p>','<p class="rbu-by">BY DRIPPZ_11</p>');
 replace('<p class="rbu-by">ORIGINAL MOD BY TFM</p>','');
 replace('<h1>RETRO BOWL ULTIMATE</h1>','<h1>RETRO BOWL EXPANSION</h1>');
 replace('<title>Retro Bowl Ultimate</title>','<title>Retro Bowl Expansion</title>');
 replace('content="RB ULTIMATE"','content="RETRO BOWL EXPANSION"');
 s=s.replaceAll('icons/menu-logo.png','icons/expansion-mark.svg');
 replace('</head>','<link rel="stylesheet" href="expansion-menu.css?v=crisp4">\n</head>');
 return s;
}
function patchMenu(s){
 const replace=(old,value)=>{if(!s.includes(old))throw Error("Menu anchor missing: "+old);s=s.replace(old,value)};
 replace('>RETRO BOWL ULTIMATE</h1>','>RETRO BOWL EXPANSION</h1>');
 replace('>BY JAXSON BUNCH</p>','>BY DRIPPZ_11</p>');
 replace('>TAZ NETWORK</span>','>THE GRIDIRON</span>');
 replace('icons/menu-logo.png','icons/expansion-mark.svg');
 replace('ORIGINAL MOD<br>BY TFM','INSPIRED BY TFM<br>&amp; THEOKLAHOMAMAN');
 replace('UI.at(24, 72, 120, 120)','UI.at(36, 77, 96, 96)');
 replace('inApp ? 214 : 191','181');
 replace('(inApp ? "" : UI.button("<b>GET THE APP</b>", { cls: "rbm-small", attrs: { "data-app": "open", style: place([22, 218, 124, 28]) } }))','UI.button("<b>DISCORD</b>", { cls: "rbm-small", attrs: { "data-app": "community", style: place([22, 218, 124, 28]) } })');
 replace("function appScreen(view) {","function appScreen(view) {\n    if (view === \"community\") {\n      const invites = COMMUNITY_INVITES;\n      const esc = value => String(value).replace(/[&<>\"']/g, c => ({\"&\":\"&amp;\",\"<\":\"&lt;\",\">\":\"&gt;\",'\"':\"&quot;\",\"'\":\"&#39;\"}[c]));\n      return '<h1 style=\"' + UI.at(0, 10, 480) + '\">COMMUNITY DISCORDS</h1>' +\n        '<p style=\"' + UI.at(0, 34, 480) + '\">CHOOSE A SERVER</p>' +\n        invites.map((item, i) => '<a class=\"rbc-ui-btn rbm-community\" href=\"' + esc(item.url) + '\" target=\"_blank\" rel=\"noopener noreferrer\" style=\"' + UI.at(22 + (i % 2) * 224, 62 + Math.floor(i / 2) * 70, 212, 58) + '\"><b>' + esc(item.label.toUpperCase()) + '</b><small>JOIN SERVER</small></a>').join(\"\") +\n        btn(\"BACK\", [22, 220, 90, 30], { \"data-app\": \"close\" });\n    }".replace("COMMUNITY_INVITES",JSON.stringify(communityInvites)));
 return s;
}
function patchNotice(s,links){
 const replace=(old,value)=>{if(!s.includes(old))throw Error("Notice anchor missing: "+old);s=s.replace(old,value)};
 replace('new URL("taz-network.png"','new URL("icons/expansion-mark.svg"');
 replace('var OFFICIAL_URL = "https://rbmod.tech/retro-bowl-ultimate/";','var RELATED_SITES = '+JSON.stringify(links)+';');
 replace('UNOFFICIAL SITE. PLAY THE OFFICIAL ONE:','UNOFFICIAL SITE. OTHER FOOTBALL SITES:');
 const begin=s.indexOf('    var link = document.createElement("a");');
 const end=s.indexOf('    var close = document.createElement("button");',begin);
 if(begin<0||end<0)throw Error('Notice links anchor missing');
 s=s.slice(0,begin)+`    text.appendChild(line);
    RELATED_SITES.forEach(function(site) {
      var link = document.createElement("a");
      link.href = site.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = site.label;
      link.style.display = "block";
      text.appendChild(link);
    });
`+s.slice(end);
 return s;
}
const preferredSites=[{"label":"VITRILX","url":"https://vitrilx.github.io/"},{"label":"RBC REMAKE","url":"https://rbcremake.pages.dev/"}];
const officialFallback={"label":"OFFICIAL RETRO BOWL COLLEGE","url":"https://www.newstargames.com/retro-bowl-college"};
async function checkSite(site){
 for(let attempt=0;attempt<2;attempt++){
  try{
   const response=await fetch(site.url,{redirect:'follow',signal:AbortSignal.timeout(8000),headers:{'User-Agent':'RetroBowlExpansion-LinkCheck/1.0'}});
   const status=response.status;
   if(response.body)await response.body.cancel().catch(()=>{});
   if(response.ok||status===401||status===403||status===429)return true;
  }catch(e){console.warn('Link check:',site.label,e.message);}
 }
 return false;
}
const linkResults=await Promise.all(preferredSites.map(checkSite));
const availableSites=preferredSites.filter((site,i)=>linkResults[i]);
const noticeSites=availableSites.length?availableSites:[officialFallback];
console.log('Notice links:',noticeSites.map(site=>site.url).join(', '));
const base=process.argv[2];if(!base)throw Error('Game folder required');
for(const [path,patch] of [['index.html',patchSplash],['js/menu.js',patchMenu],['host.js',s=>patchNotice(s,noticeSites)]]){const full=join(base,path),out=patch(readFileSync(full,'utf8'));if(/\btaz\b/i.test(out)||/\btfm\b/i.test(out.replace('INSPIRED BY TFM<br>&amp; THEOKLAHOMAMAN','')))throw Error('Remaining promotional branding: '+path);writeFileSync(full,out);}
mkdirSync(join(base,'icons'),{recursive:true});writeFileSync(join(base,'icons/expansion-mark.svg'),"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\"><path fill=\"#0a1726\" stroke=\"#d8edff\" stroke-width=\"3\" d=\"M10 8H110V74L60 113 10 74Z\"/><path fill=\"#173a46\" d=\"M17 15H103V70L60 104 17 70Z\"/><path fill=\"none\" stroke=\"#8be0bd\" stroke-width=\"2\" d=\"M22 26H98M22 49H98M22 72H98M35 19V79M85 19V79\"/><path fill=\"#f6d67c\" stroke=\"#081521\" stroke-width=\"4\" d=\"M36 78C22 63 37 34 83 28 98 45 82 75 36 78Z\"/><path fill=\"none\" stroke=\"#081521\" stroke-width=\"3\" d=\"M43 70L76 36M49 51L59 61M55 45L65 55M61 39L71 49\"/><path fill=\"#d8edff\" d=\"M54 86H66V96H54Z\"/></svg>");writeFileSync(join(base,'expansion-menu.css'),"/* Original menu presentation retained; custom logo only. */\n#rbu-boot img{object-fit:contain!important;border-radius:0!important}\n#rbm .rbc-ui-btn:focus-visible{outline:2px solid #e8c86a;outline-offset:2px}\n");

writeFileSync(join(base,'expansion-menu.css'),readFileSync(join(base,'expansion-menu.css'),'utf8')+"\n/* Galaxy backdrop on home and splash only; native controls unchanged. */\n#rbc-home #rbm,#rbu-boot{background-color:#0c1029;background-image:radial-gradient(ellipse at 22% 18%,#59357670,transparent 50%),radial-gradient(ellipse at 83% 70%,#20568b70,transparent 55%),radial-gradient(circle at 12% 15%,#fff 0 1px,transparent 1.6px),radial-gradient(circle at 72% 65%,#c5d4ff 0 1px,transparent 1.8px),radial-gradient(circle at 38% 82%,#e2dbff 0 .7px,transparent 1.4px),linear-gradient(140deg,#10132e,#241a40 54%,#091930)!important;background-size:auto,auto,91px 83px,137px 119px,53px 73px,auto!important}\n#rbc-home.rbh-show-slots #rbm{background:transparent!important}\n");

const host=readFileSync(new URL('./host.html',import.meta.url),'utf8');
const art=host.match(/data:image\/png;base64,([A-Za-z0-9+/=]+)/);
if(!art)throw Error('Player artwork missing from host favicon');
const bytes=Buffer.from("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",'base64');
if(bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error('Invalid PNG artwork');
writeFileSync(join(base,'icons/expansion-players.png'),bytes);
for(const path of ['index.html','js/menu.js']){
 const p=join(base,path);
 let html=readFileSync(p,'utf8');
 if(path==='index.html'){
  html=html.replace('src="icons/expansion-mark.svg"','src="icons/expansion-players.png?v=4"').replace('href="icons/expansion-mark.svg"','href="icons/expansion-players.png"').replace('menuLogo.src = "icons/expansion-mark.svg"','menuLogo.src = "icons/expansion-players.png?v=4"');
 }else html=html.replace('src="icons/expansion-mark.svg"','src="icons/expansion-players.png?v=4"');
 writeFileSync(p,html);
}
const galaxyCSS="#rbc-home:not(.rbh-show-slots),#rbc-home:not(.rbh-show-slots) #rbm,#rbu-boot{background:radial-gradient(ellipse at 22% 15%,#8b42bb77,transparent 53%),radial-gradient(ellipse at 80% 75%,#2466b98c,transparent 52%),radial-gradient(circle at 19% 31%,#fff 0 1px,transparent 1.8px),radial-gradient(circle at 72% 61%,#deebff 0 1px,transparent 1.7px),radial-gradient(circle at 39% 82%,#d9bfff 0 .8px,transparent 1.5px),linear-gradient(145deg,#050817,#24113d 54%,#060d23)!important;background-size:auto,auto,73px 67px,113px 97px,47px 59px,auto!important}\n#rbm-logo,#rbu-boot img{image-rendering:pixelated!important;object-fit:contain!important}\n#rbm .rbm-note{font-size:calc(var(--rbc-ui-gp,1px)*5.8)!important;line-height:1.45!important}\n";
writeFileSync(join(base,'expansion-menu.css'),readFileSync(join(base,'expansion-menu.css'),'utf8')+'\n'+galaxyCSS);

writeFileSync(join(base,'expansion-menu.css'),readFileSync(join(base,'expansion-menu.css'),'utf8')+'\n#rbm-logo{border-radius:50%;image-rendering:crisp-edges!important;image-rendering:pixelated!important;filter:none!important}#rbm p.rbm-note{font-size:clamp(9px,1.35vw,16px)!important;line-height:1.45!important;color:#f0db9b!important}');

writeFileSync(join(base,'expansion-menu.css'),readFileSync(join(base,'expansion-menu.css'),'utf8')+"\n/* Layered stadium lights and a pixel-field entrance. No extra load dependencies. */\n#rbu-boot{overflow:hidden;isolation:isolate}\n#rbu-boot::before{content:\"\";position:absolute;inset:0;z-index:-1;background:conic-gradient(from 155deg at 13% 0%,transparent 0deg,#b8ceff25 17deg,transparent 32deg),conic-gradient(from 172deg at 87% 0%,transparent 0deg,#eedbff25 17deg,transparent 32deg);animation:rbu-lights 4s ease-in-out infinite alternate;pointer-events:none}\n#rbu-boot::after{content:\"\";position:absolute;bottom:0;left:-10%;right:-10%;height:25%;z-index:-1;background:repeating-linear-gradient(90deg,transparent 0 9.6%,#c3e1c850 9.6% 10%),repeating-linear-gradient(0deg,#17473590 0 12%,#20594290 12% 24%);transform:perspective(32vh) rotateX(35deg);transform-origin:bottom;mask-image:linear-gradient(transparent,#000 55%)}\n#rbu-boot img{image-rendering:pixelated!important;border-radius:50%!important;filter:drop-shadow(0 0 2vmin #8d8bff50)}\n#rbu-boot h1{font-size:clamp(18px,5.7vmin,64px)!important;max-width:94vw;line-height:1.35;text-shadow:0 .4vmin #09091b}\n#rbu-boot.rbu-resume .rbu-card{gap:.8vmin}\n#rbu-boot.rbu-resume img{width:14vmin;height:14vmin}\n#rbu-boot .rbu-bar{width: min(52vmin,75vw);background:#070b1d;box-shadow:0 0 12px #b4c7ff44}\n#rbu-boot .rbu-bar i{background:linear-gradient(90deg,#b59b5f,#ffe2a3)}\n@keyframes rbu-lights{from{opacity:.5}to{opacity:1}}\n@media(prefers-reduced-motion:reduce){#rbu-boot::before{animation:none}}\n");

writeFileSync(join(base,'expansion-menu.css'),readFileSync(join(base,'expansion-menu.css'),'utf8')+'\n#rbm .rbm-community b{max-width:94%;text-align:center;white-space:normal;overflow-wrap:anywhere;line-height:1.45}');


// Extend the same original galaxy palette to save-slot, coach setup and
// career journey overlays. The native layouts, texts and routing stay intact.
const setupGalaxy="#rbc-home.rbh-show-slots,#rbc-coach-mode,#rbc-career,#rbc-journey,#rbc-coordinator-start{background:radial-gradient(ellipse at 15% 18%,#7439b76b,transparent 47%),radial-gradient(ellipse at 87% 76%,#2265ac70,transparent 55%),radial-gradient(circle at 17% 29%,#f1f5ff 0 1px,transparent 1.8px),radial-gradient(circle at 68% 54%,#d3e3ff 0 .9px,transparent 1.6px),radial-gradient(circle at 41% 81%,#cbb6ff 0 .8px,transparent 1.5px),linear-gradient(145deg,#050817,#211339 54%,#061022)!important;background-size:auto,auto,73px 67px,113px 97px,47px 59px,auto!important}\n#rbc-coach-mode .rbc-ui-stage,#rbc-career .rbc-ui-stage,#rbc-journey .rbc-ui-stage,#rbc-coordinator-start .rbc-ui-stage{background:transparent!important}\n#rbc-home .rbc-ui-btn:focus-visible,#rbc-coach-mode .rbc-ui-btn:focus-visible,#rbc-career .rbc-ui-btn:focus-visible,#rbc-journey .rbc-ui-btn:focus-visible,#rbc-coordinator-start .rbc-ui-btn:focus-visible,#rbc-coach-mode select:focus-visible{outline:2px solid #f7d68b!important;outline-offset:2px}\n";
writeFileSync(join(base,'expansion-menu.css'),readFileSync(join(base,'expansion-menu.css'),'utf8')+'\n'+setupGalaxy);

// Keep setup backgrounds consistent without changing native menu navigation.
writeFileSync(join(base,'expansion-menu.css'),readFileSync(join(base,'expansion-menu.css'),'utf8')+'\n#rbc-home.rbh-show-slots #rbm{background:transparent!important}#rbc-home .rbm-community:focus-visible{outline:2px solid #f7d68b!important;outline-offset:2px}@media(prefers-reduced-motion:reduce){#rbu-boot,#rbu-boot::before,#rbu-boot::after,#rbu-boot *{animation:none!important;transition:none!important}}');

// Match the mobile rotation gate to the expansion's galaxy theme.
const portraitIndex=join(base,'index.html');
let portraitHtml=readFileSync(portraitIndex,'utf8');
portraitHtml=portraitHtml.replaceAll('Rotate your phone to landscape to play Retro Bowl Ultimate.','Rotate your phone to landscape to play Retro Bowl Expansion.').replace('Turn your phone sideways to play. If the screen will not turn, switch off Rotation Lock in Control Center.','Rotate your phone to landscape to play Retro Bowl Expansion.');
writeFileSync(portraitIndex,portraitHtml);
const portraitCSS=join(base,'expansion-menu.css');
writeFileSync(portraitCSS,readFileSync(portraitCSS,'utf8')+'\n#rbc27-landscape-only{background:radial-gradient(ellipse at 20% 20%,#7439b788,transparent 55%),radial-gradient(ellipse at 80% 75%,#2265ac88,transparent 55%),radial-gradient(circle at 19% 31%,white 0 1px,transparent 1.8px),radial-gradient(circle at 72% 61%,#deebff 0 1px,transparent 1.7px),linear-gradient(145deg,#050817,#24113d 54%,#060d23)!important;background-size:auto,auto,73px 67px,113px 97px,auto!important;text-shadow:0 2px 6px #050817;box-sizing:border-box;}');
writeFileSync(portraitCSS,readFileSync(portraitCSS,'utf8')+'\nbody.rbu-options-galaxy::after{content:"";position:fixed;inset:0;z-index:2147483645;pointer-events:none;opacity:.24;mix-blend-mode:screen;background:radial-gradient(ellipse at 19% 22%,#8565df88,transparent 56%),radial-gradient(ellipse at 81% 73%,#3988d077,transparent 57%),radial-gradient(circle at 17px 23px,#fff 0 1px,transparent 1.5px),radial-gradient(circle at 61px 71px,#dce8ff 0 .8px,transparent 1.4px),radial-gradient(circle at 103px 39px,#eee2ff 0 .7px,transparent 1.3px);background-size:auto,auto,97px 83px,131px 113px,173px 149px;transition:opacity .25s ease}@media(prefers-reduced-motion:reduce){body.rbu-options-galaxy::after{transition:none}}');
