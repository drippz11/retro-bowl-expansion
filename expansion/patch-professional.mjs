// Adds the Professional difficulty layer to the compiled RBC27 modules:
// - gameplay/difficulty.js: fifth setting 5, save field rb_realism_base=5,
//   Professional forces Realism, cycles through menus, stamps game names.
// - realism.js: Pro uses the top Realism table (button 5 maps to 4).
// - defense-rework.js: disguised-blitz alignment, recovery frames and scramble
//   read modifiers, all driven by expansion/professional.js.
// - career / player-career / pro-franchise difficulty pickers include Pro.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

const base=process.argv[2];
if(!base)throw Error('Game folder required');
const MARK='/* rbe-professional */';
function file(name){return join(base,'js',name+'.js');}
function patch(name,edits){
  const p=file(name);
  let s=readFileSync(p,'utf8');
  if(s.includes(MARK)){console.log('already patched',name.slice(0,8));return;}
  for(const [a,b] of edits){
    const count=s.split(a).length-1;
    if(count!==1)throw Error('Professional anchor changed in '+name.slice(0,8)+' ('+count+'): '+a.slice(0,110));
    s=s.replace(a,b);
  }
  writeFileSync(p,s+'\n'+MARK+'\n');
}

// ---- gameplay/difficulty.js ------------------------------------------------
patch('p4cb33e51cdc912fe29c0f99323ded7ba93eb1d1754cabf1c5a79df75d0e432dd',[
[`  function setting() {
    var m = master();
    if (!m) return 2;
    if (m.rbRealism === true && !online() && [1, 2, 3, 4].includes(Number(m.rbRealismBase)))
      return Number(m.rbRealismBase);
    var n = Number(m.gmlop_difficulty);
    if (![1, 2, 3, 4].includes(n)) {
      m.gmlop_difficulty = 4; // Default to Heisman.
      return 4;
    }
    return n;
  }`,
`  function isPro(m) {
    m = m || master();
    return !!(m && m.rbProfessional === true && m.rbRealism === true);
  }
  function bothHuman() {
    try { return !!(root.RBC27.bothHuman && root.RBC27.bothHuman()); } catch (_) { return false; }
  }
  function setting() {
    var m = master();
    if (!m) return 2;
    // Professional (5) sits above Heisman Realism and always runs offline
    // with Realism's model on. Online H2H ignores it like every Realism rule.
    if (!online() && isPro(m) && m.rbRealismBase === 4) return 5;
    if (m.rbRealism === true && !online() && [1, 2, 3, 4].includes(Number(m.rbRealismBase)))
      return Number(m.rbRealismBase);
    var n = Number(m.gmlop_difficulty);
    if (![1, 2, 3, 4].includes(n)) {
      m.gmlop_difficulty = 4; // Default to Heisman.
      return 4;
    }
    return n;
  }`],
[`  function store(m, button, realismOn) {
    m.rbRealism = !!realismOn;
    m.rbRealismBase = button;
    m.gmlop_difficulty = realismOn ? Math.min(button, REALISM_NATIVE_MAX) : button;
  }`,
`  function store(m, button, realismOn) {
    button = Number(button);
    if (button === 5) {
      // Keep the native engine off its flat-5-star Heisman checks; the
      // Professional layer (expansion-professional.js) adds the football.
      m.rbProfessional = true;
      m.rbRealism = true;
      m.rbRealismBase = 4;
      m.gmlop_difficulty = REALISM_NATIVE_MAX;
      return;
    }
    m.rbProfessional = false;
    m.rbRealism = !!realismOn;
    m.rbRealismBase = button;
    m.gmlop_difficulty = realismOn ? Math.min(button, REALISM_NATIVE_MAX) : button;
  }`],
[`  function setDifficulty(n) {
    var m = master();
    if (!m || ![1,2,3,4].includes(Number(n))) return false;
    store(m, Number(n), realismOn());
    return true;
  }
  function cycle() {
    setDifficulty(setting() % 4 + 1);
  }
  function toggleRealism() {
    var m = master();
    if (!m) return;
    store(m, setting(), !realismOn());
  }`,
`  function setDifficulty(n) {
    var m = master();
    n = Number(n);
    if (!m || ![1,2,3,4,5].includes(n)) return false;
    var wasPro = isPro(m);
    if (n === 5) {
      store(m, 5, true);
      return true;
    }
    // Leaving Professional returns to the selected regular level with Realism
    // off, so the cycle back to Freshman is not hidden Realism + Freshman.
    store(m, n, wasPro ? false : realismOn());
    return true;
  }
  function cycle() {
    var cur = setting();
    setDifficulty(cur >= 5 ? 1 : cur + 1);
  }
  function toggleRealism() {
    var m = master();
    if (!m || isPro(m)) return; // Professional is always Realism.
    store(m, setting(), !realismOn());
  }`],
[`  RBC27.hook('s_get_difficulty_str', OWNER, function (previous) {
    difficultyName = function (inst, other, n) { return String(previous.call(root, inst, other, n)).toUpperCase(); };
    return function (inst, other, requested) {
      if (requested === 0 || requested == null || inst && requested === inst.undefined) requested = setting();
      return previous.call(this, inst, other, requested);
    };
  });`,
`  RBC27.hook('s_get_difficulty_str', OWNER, function (previous) {
    difficultyName = function (inst, other, n) {
      if (Number(n) === 5) return 'PROFESSIONAL';
      return String(previous.call(root, inst, other, n)).toUpperCase();
    };
    return function (inst, other, requested) {
      if (Number(requested) === 5) return 'Professional';
      if (requested === 0 || requested == null || inst && requested === inst.undefined) requested = setting();
      if (Number(requested) === 5) return 'Professional';
      return previous.call(this, inst, other, requested);
    };
  });`],
[`    var was = String(root.ds_map_find_value(fix, 'difficulty'));
    var sim = String(root.gml_Script_s_str(m, m, 'ui_Sim'));
    var now = null;
    if (nativeNames(m, m)[was]) now = REALISM_NAME;
    else if (/^ [EMHX]$/.test(was.slice(sim.length)) && was.indexOf(sim) === 0) now = sim + ' R';
    if (now) root.ds_map_set(fix, 'difficulty', now);`,
`    var was = String(root.ds_map_find_value(fix, 'difficulty'));
    var sim = String(root.gml_Script_s_str(m, m, 'ui_Sim'));
    var now = null;
    if (nativeNames(m, m)[was]) now = setting() === 5 ? 'Professional' : REALISM_NAME;
    else if (/^ [EMHX]$/.test(was.slice(sim.length)) && was.indexOf(sim) === 0)
      now = setting() === 5 ? 'Professional' : sim + ' R';
    if (now) root.ds_map_set(fix, 'difficulty', now);`],
[`    var on = r === -1 ? legacyRealism() : r === 1;
    var n = Number(value);
    // The old REALISM picker slot saved op_difficulty 3 and no base.
    if (![1, 2, 3, 4].includes(base)) base = on ? 3 : ([1, 2, 3, 4].includes(n) ? n : 2);
    if (m) store(m, base, on);
    return on ? Math.min(base, REALISM_NATIVE_MAX) : base;`,
`    var on = r === -1 ? legacyRealism() : r === 1;
    var n = Number(value);
    // The old REALISM picker slot saved op_difficulty 3 and no base.
    // Professional saves rb_realism_base=5 + rb_realism=1 and always loads
    // with Realism on; existing 1-4 saves keep their exact meaning.
    if (![1, 2, 3, 4, 5].includes(base)) base = on ? 3 : ([1, 2, 3, 4].includes(n) ? n : 2);
    if (base === 5) on = true;
    if (m) store(m, base, on);
    return base === 5 ? REALISM_NATIVE_MAX : (on ? Math.min(base, REALISM_NATIVE_MAX) : base);`],
[`    defender: function (cont) { return online() ? 4 : table(cont); },
    // REALISM switch label for menus/settings.js.
    realismLabel: function () { return realismOn() ? 'ON' : 'OFF'; },
    brain: function (cont) {
      var r = root.RBC27Realism, b = r && typeof r.brainLevel === 'function' ? r.brainLevel(cont) : null;
      return b !== null && b !== undefined ? b : table(cont);
    }`,
`    professional: function () { return !online() && !bothHuman() && isPro() && setting() === 5; },
    defender: function (cont) { return online() || bothHuman() ? 4 : (setting() === 5 ? 2 : table(cont)); },
    // REALISM switch label for menus/settings.js.
    realismLabel: function () { return setting() === 5 ? 'ALWAYS ON' : (realismOn() ? 'ON' : 'OFF'); },
    brain: function (cont) {
      if (setting() === 5 && !bothHuman()) return 4;
      var r = root.RBC27Realism, b = r && typeof r.brainLevel === 'function' ? r.brainLevel(cont) : null;
      return b !== null && b !== undefined ? b : table(cont);
    }`]
]);

// ---- realism.js: Separate CPU pace for offline Professional ---------------
patch('p2237e5119b2afe26dd344ec8fa24a744014cf51acb6d894fdea15e86935169d6',[
[`    var d = root.RBC27Difficulty, n = d ? Number(d.setting()) : 3;
    return EVEN_SHIFT[n] !== undefined ? n : 3;`,
`    var d = root.RBC27Difficulty, n = d ? Number(d.setting()) : 3;
    if (n === 5) n = 4; // Keep the native four-way lookup in bounds.
    return EVEN_SHIFT[n] !== undefined ? n : 3;`],
[`    buffTable: function () {
      var share = paceShare();`,
`    buffTable: function () {
      // Re-evaluate every matchup so changing difficulty never leaks the boost.
      if (root.RBC27Difficulty && root.RBC27Difficulty.professional &&
          root.RBC27Difficulty.professional()) return [1.32, 1.38, 1.44, 1.49];
      var share = paceShare();`]
]);

// ---- defense-rework.js: disguise + recognition hooks -----------------------
patch('p88ded8c1d4cc4b125e307eb8ea839bc47e3c89728784adfd35d5be0e5229aa05',[
["    // 24-32 simulation frames to recognize the pass (4 more than before).","    // The base read scales with difficulty for CPU defenders."],
["var cushionYards = slot >= 7 ?","if(Number(p.gmlposition)===7 && number(target.hspeed,0)*dir>0.4)leadFrames+=5*coverageRead(cont,p);\n    var cushionYards = slot >= 7 ?"],
["var lead = role === 4 ? 14 : 9;","var lead = (role === 4 ? 14 : 9) + (Number(p.gmlposition)===7 ? 5*coverageRead(cont,p) : 0);"],
["  function deepSafetyMove(p,cont,players,spec) {",
 "  function coverageRead(cont,p) {\n    return root.RBC27Professional?.coverageRead?.(cont,p) || 0;\n  }\n  function deepSafetyMove(p,cont,players,spec) {\n    var read=coverageRead(cont,p);"],
["if(role!==3&&role!==4)continue; // RB underneath is handled by linebackers.",
 "// Carry a vertical wheel only once the back clears the underneath zone.\n      if(role!==3&&role!==4&&!(role===2&&read>0&&(r.x-scrim)*dir>110&&r.hspeed*dir>0.4))continue;"],
["if(lateral>spec.width/2+38+",
 "if(lateral>spec.width/2+38+45*read+"],
["var ahead=gain+Math.max(0,forward)*16;",
 "var ahead=gain+Math.max(0,forward)*(16+19*read);"],
["var score=ahead-lateral*0.65+",
 "var score=ahead-lateral*(0.65-0.16*read)+"],
["targetDepth+velocity*10+cushion",
 "targetDepth+velocity*(10+6*read)+cushion"],
["ty=spec.y+clamp((number(target.y,spec.y)-spec.y)*0.65,-travel,travel);",
 "travel+=read*100;\n      ty=spec.y+clamp((number(target.y,spec.y)+number(target.vspeed,0)*read*8-spec.y)*(0.65+0.32*read),-travel,travel);"],
["setMove(p,clampLiveX(tx),fieldY(ty),0.92);",
 "setMove(p,clampLiveX(tx),fieldY(ty),0.92+0.08*read);"],
["setMove(p, clampLiveX(handedOff.x + 14 * handoffDir + number(handedOff.hspeed, 0) * 6),\n          fieldY(handedOff.y + number(handedOff.vspeed, 0) * 6), force);",
 "var anticipation=Number(p.gmlposition)===7?coverageRead(cont,p):0;\n        var lead=6+anticipation*5;\n        setMove(p, clampLiveX(handedOff.x + 14 * handoffDir + number(handedOff.hspeed, 0) * lead),\n          fieldY(handedOff.y + number(handedOff.vspeed, 0) * lead), force+0.06*anticipation);"],
["function dbReactionFrames(p) {",
 "function dbReactionFrames(p,cont) {"],
["return clamp(Math.round(33-read*0.55-stamina*0.35),24,32);",
 "return clamp(Math.round(33-read*0.55-stamina*0.35),24,32)-Math.round(14*coverageRead(cont,p));"],
["arrival.age < dbReactionFrames(p) ||",
 "arrival.age < dbReactionFrames(p,cont) ||"],
["        (Number(p.gmlposition)!==8 && Number(p.gmlposition)!==9) ||\n        arrival.age < dbReactionFrames(p)) return false;",
 "        (Number(p.gmlposition)!==8 && Number(p.gmlposition)!==9 &&\n         !(Number(p.gmlposition)===7 && coverageRead(cont,p)>0)) ||\n        arrival.age < dbReactionFrames(p,cont)) return false;"],
["inZone && passThreat && dist<125;",
 "inZone && passThreat && dist<125+55*coverageRead(cont,p);"],
["dist>(receiverClose?310:235)) return false;",
 "dist>(receiverClose?310:235+55*coverageRead(cont,p))) return false;"],
[`    if (slot >= 5 && blitzing(cont, slot)) {
      // Show the called extra pressure near the line instead of deep in coverage.
      x = scrim + dir * (slot === 11 ? 42 : 26);
    }`,
`    if (slot >= 5 && blitzing(cont, slot) && !cont.rbDefenseDisguise) {
      // Show the called extra pressure near the line instead of deep in coverage.
      // A disguised blitzer lines up in his normal coverage look first.
      x = scrim + dir * (slot === 11 ? 42 : 26);
    }`],
[`      function priority(s){return isDeepSafety({gmlinum:s},cont)?0:blitzing(cont,s)?1:owners[s]?2:3;}`,
`      function priority(s){return isDeepSafety({gmlinum:s},cont)?0:(blitzing(cont,s)&&!cont.rbDefenseDisguise)?1:owners[s]?2:3;}`],
[`      var base=ideal[slot], receiver=owners[slot], deep=isDeepSafety({gmlinum:slot},cont), blitz=blitzing(cont,slot);`,
`      var base=ideal[slot], receiver=owners[slot], deep=isDeepSafety({gmlinum:slot},cont), blitz=blitzing(cont,slot)&&!cont.rbDefenseDisguise;`],
[`      var stamina = clamp(number(p.gmlstamina, 5), 1, 10);
      if (recovery.frames < Math.round(13 - stamina * 0.9)) return;`,
`      var stamina = clamp(number(p.gmlstamina, 5), 1, 10);
      var recoveryFrames = Math.round(13 - stamina * 0.9);
      if (root.RBC27 && root.RBC27.modifiers) {
        var adjustedFrames = Number(root.RBC27.modifiers('defense.recoveryFrames').apply(recoveryFrames,
          {player:p, cont:cont, target:target}));
        if (Number.isFinite(adjustedFrames)) recoveryFrames = Math.max(1, Math.round(adjustedFrames));
      }
      if (recovery.frames < recoveryFrames) return;`],
[`      if (scramble) delay = scrambleDelay(p, cont, rushing, stamina);
      else if (readDelayModifiers) delay = Math.max(0, Math.round(Number(readDelayModifiers.apply(delay,`,
`      if (scramble) {
        delay = scrambleDelay(p, cont, rushing, stamina);
        if (root.RBC27 && root.RBC27.modifiers) {
          var adjustedScramble = Number(root.RBC27.modifiers('run.scrambleDelay').apply(delay,
            {player:p, cont:cont, ball:ball, carrier:carrier, rushing:rushing, stamina:stamina}));
          if (Number.isFinite(adjustedScramble)) delay = Math.max(0, Math.round(adjustedScramble));
        }
      }
      else if (readDelayModifiers) delay = Math.max(0, Math.round(Number(readDelayModifiers.apply(delay,`]
]);

// ---- career-mode difficulty picker -----------------------------------------
patch('pc0b8a30f0729e6410bf4a8a1c924ae697cbf0da5c5a396452e891346ea08104e',[
[`    return [1,2,3,4].includes(n)?n:d.setting();`,
`    return [1,2,3,4,5].includes(n)?n:d.setting();`],
[`      var next=careerDifficulty()%4+1;`,
`      var next=careerDifficulty()%5+1;`],
[`    var difficulty=['','EASY','MEDIUM','HARD','HEISMAN'][n];`,
`    var difficulty=['','EASY','MEDIUM','HARD','HEISMAN','PROFESSIONAL'][n];`]
]);

// ---- career settings difficulty buttons ------------------------------------
patch('pf5c48a701878b1e30b38a5aa1ff62f41d47efa00cc9dae09721722aa8049af71',[
[`      if(k==='difficulty'&&real)write('realism',false);
      if(k==='menus'){H.ui.menus?.set(v);return;}
      if(demo){demo[k]=v;return;}
      if(k==='difficulty'){
        if(D.set(v)&&x.setup)x.s.difficulty=v;
      }else if(k==='realism'){
        if(D.realismOn()!==v)D.toggleRealism();
        if(x.setup)x.s.realism=v;
      }`,
`      if(k==='menus'){H.ui.menus?.set(v);return;}
      if(demo){demo[k]=v;return;}
      if(k==='difficulty'){
        if(Number(v)===5){
          if(D.set(5)&&x.setup){x.s.difficulty=5;x.s.realism=true;}
          if(!x.setup&&D.set)try{D.set(5);}catch(_){}
        }else{
          if(real&&n!==5)write('realism',false);
          if(x.setup)x.s.realism=false;
          if(D.set(v)&&x.setup)x.s.difficulty=v;
        }
      }else if(k==='realism'){
        if(n===5)return; // Professional always keeps Realism on.
        if(D.realismOn()!==v)D.toggleRealism();
        if(x.setup)x.s.realism=v;
      }`],
[`    let out=box(10,34,460,63)+t('DIFFICULTY',18,37,126,19,9,gold)+`,
`    let out=box(10,34,460,76)+t('DIFFICULTY',18,37,126,19,9,gold)+`],
[`      t(real?'Pick a level to turn Realism off':'Choose the level for your next game',144,37,316,19,8,muted,'right');
    ['EASY','MEDIUM','ALL-AMERICAN','HEISMAN'].forEach((label,i)=>{
      out+=H.button(label,16+i*113,59,108,31,()=>write('difficulty',i+1),!real&&n===i+1?'j-selected':'j-tab');
    });`,
`      t(n===5?'Professional rules active; Realism is always on':(real?'Pick a level to turn Realism off':'Choose the level for your next game'),144,37,316,19,8,muted,'right');
    [['EASY',1],['MEDIUM',2],['ALL-AMERICAN',3],['HEISMAN',4]].forEach(([label,value],i)=>{
      out+=H.button(label,16+i*113,57,108,22,()=>write('difficulty',value),(n===value&&(!real||value===5))?'j-selected':'j-tab');
    });
    out+=H.button('PROFESSIONAL',16,82,428,22,()=>write('difficulty',5),(n===5&&real)?'j-selected':'j-tab');`],
[`      ['QUARTERS','length',(2+Number(q))+' MIN',S?.nextMatchLength(q)??0],toggle('REALISM','realism',real),`,
`      ['QUARTERS','length',(2+Number(q))+' MIN',S?.nextMatchLength(q)??0],['REALISM','realism',n===5?'ALWAYS ON':(real?'ON':'OFF'),!real],`],
[`      const l=10+i%2*233,y=101+26*Math.floor(i/2);
      out+=t(label,l+5,y,112,24,8)+H.button(value,l+118,y,109,24,()=>write(key,next),'j-tab');`,
`      const l=10+i%2*233,y=114+24*Math.floor(i/2);
      out+=t(label,l+5,y,112,22,8)+H.button(value,l+118,y,109,22,()=>write(key,next),'j-tab');`]
]);

// ---- pro franchise difficulty picker ---------------------------------------
patch('p105a639f97a425034bdc03b91e38e7e7fa20947554100241dfbda0c6e4c462fc',[
[`    return (m&&root.gml_Script_s_get_difficulty_str?.(m,m,n)||['','Freshman','Varsity','All-American','Heisman'][n]).toUpperCase();`,
`    return (m&&root.gml_Script_s_get_difficulty_str?.(m,m,n)||['','Freshman','Varsity','All-American','Heisman','Professional'][n]).toUpperCase();`],
[`        d.difficulty=d.difficulty%4+1;level.rbLabel=level.gmltext=difficulty(d.difficulty);`,
`        d.difficulty=d.difficulty%5+1;level.rbLabel=level.gmltext=difficulty(d.difficulty);`]
]);

// ---- pro franchise save validation + Pro save realism ----------------------
patch('pb7bd4e3a3472db13b75d214aa17f53f420e711eb70e6bb3d8d9df99cff424289',[
[`    check([1,2,3,4].includes(s.difficulty)&&typeof s.realism==='boolean'&&`,
 `    check([1,2,3,4,5].includes(s.difficulty)&&typeof s.realism==='boolean'&&(s.difficulty!==5||s.realism===true)&&`],
[`    const s={version:1,user,difficulty,realism:false,matchLength:0,teamColors:true,scorebug:'rbc27',face,`,
 `    const s={version:1,user,difficulty,realism:Number(difficulty)===5,matchLength:0,teamColors:true,scorebug:'rbc27',face,`]
]);

// ---- franchise match staging: set difficulty before checking Realism --------
patch('p2155fe67800f4efef76dfe8cffc3e0fef8fa26653034171126ad3221e03e9eff',[
[`        run.previous={setting:d.setting(),realism:d.realismOn()};
        if(d.realismOn()!==!!s.realism)d.toggleRealism();
        d.set(s.difficulty??4);`,
 `        run.previous={setting:d.setting(),realism:d.realismOn()};
        // Apply the level first: entering Professional turns Realism on and
        // leaving it turns Realism off. A Pro save always wants Realism on.
        var wantRealism=Number(s.difficulty)===5?true:!!s.realism;
        d.set(s.difficulty??4);
        if(d.realismOn()!==wantRealism)d.toggleRealism();`],
[`      const d=root.RBC27Difficulty;
      if(d.realismOn()!==run.previous.realism)d.toggleRealism();
      d.set(run.previous.setting);`,
 `      const d=root.RBC27Difficulty;
      d.set(run.previous.setting);
      if(d.realismOn()!==run.previous.realism)d.toggleRealism();`]
]);

// ---- options / franchise options: restore and open ordering ----------------
patch('pdc8d152e984f876c2244089c26c62ee91ab90c091928a7b68ec3bf76bda0e9ae',[
[`    if (d.realismOn() !== ctx.previous.realism) d.toggleRealism();
    d.set(ctx.previous.difficulty);`,
 `    d.set(ctx.previous.difficulty);
    if (d.realismOn() !== ctx.previous.realism) d.toggleRealism();`],
[`      if (d.realismOn() !== !!state.realism) d.toggleRealism();
      d.set(state.difficulty);`,
 `      d.set(state.difficulty);
      var wantRealism = Number(state.difficulty) === 5 ? true : !!state.realism;
      if (d.realismOn() !== wantRealism) d.toggleRealism();`]
]);

// ---- player career level loader: set difficulty before Realism -------------
patch('p64fc5dd02e3276136c8640fb910f773e523a8b04bd4ae4e7c8c26867c9d663ad',[
[`    if(typeof h.realism==='boolean'&&h.realism!==d.realismOn())d.toggleRealism();
    if(h.difficulty!=null)d.set(h.difficulty);`,
 `    if(h.difficulty!=null)d.set(h.difficulty);
    var want=Number(h.difficulty)===5?true:h.realism;
    if(typeof want==='boolean'&&want!==d.realismOn())d.toggleRealism();`]
]);

console.log('professional patches applied');
