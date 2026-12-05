/* CRANE Collect — Series 1 demo.
   Pure model at the top (tested in test/collect-smoke.mjs), then one canvas
   machine. No dependencies, no network, no sound. Collectables are fictional
   and every credit is a demo credit. */

export const RARITY = {
  common:   { label: 'Common',   color: '#8D968F', weight: 1.00, slip: 0.10 },
  uncommon: { label: 'Uncommon', color: '#7FB08B', weight: 1.05, slip: 0.16 },
  rare:     { label: 'Rare',     color: '#A08CE8', weight: 1.15, slip: 0.24 },
  grail:    { label: 'Grail',    color: '#F0A03C', weight: 1.35, slip: 0.38 }
};

export const ITEMS = [
  { id: 'byte-fox',     name: 'Byte Fox',      mono: 'BF', rarity: 'common',   run: 5000 },
  { id: 'moss-gremlin', name: 'Moss Gremlin',  mono: 'MG', rarity: 'common',   run: 5000 },
  { id: 'tin-toad',     name: 'Tin Toad',      mono: 'TT', rarity: 'common',   run: 5000 },
  { id: 'static-bat',   name: 'Static Bat',    mono: 'SB', rarity: 'uncommon', run: 2500 },
  { id: 'lava-pup',     name: 'Lava Pup',      mono: 'LP', rarity: 'uncommon', run: 2500 },
  { id: 'holo-koi',     name: 'Hologram Koi',  mono: 'HK', rarity: 'rare',     run: 500 },
  { id: 'midnight-moth',name: 'Midnight Moth', mono: 'MM', rarity: 'rare',     run: 500 },
  { id: 'prism-dragon', name: 'Prism Dragon',  mono: 'PD', rarity: 'grail',    run: 50 }
];

export const SET_SIZE = ITEMS.length;
const COMPOSITION = [['common', 7], ['uncommon', 4], ['rare', 2], ['grail', 1]];
const SLOTS = [
  [320, 430], [445, 430], [570, 430], [695, 430], [820, 430],
  [280, 497], [405, 497], [530, 497], [655, 497], [780, 497], [905, 497],
  [345, 562], [470, 562], [595, 562]
];

/* ---- pure model ---------------------------------------------------------- */

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(list, rand) { return list[Math.floor(rand() * list.length)]; }

export function itemsFor(rarity) { return ITEMS.filter((i) => i.rarity === rarity); }

export function shuffle(list, rand) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = list[i]; list[i] = list[j]; list[j] = tmp;
  }
  return list;
}

/** 14 capsules: 7 common, 4 uncommon, 2 rare, 1 grail — laid out in the pile. */
export function makeCabinet(rand) {
  const bag = [];
  COMPOSITION.forEach(function (pair) {
    const rarity = pair[0], n = pair[1];
    for (let i = 0; i < n; i++) bag.push(pick(itemsFor(rarity), rand));
  });
  shuffle(bag, rand);
  return bag.map(function (item, i) {
    const slot = SLOTS[i];
    return {
      id: 'cap' + i,
      slot: i,
      item: item,
      x: slot[0],
      y: slot[1],
      r: 26 + rand() * 7,
      rot: (rand() - 0.5) * 0.6,
      attached: false,
      gone: false
    };
  });
}

/** Odds a buyer would see: what is physically in the cabinet right now. */
export function cabinetOdds(caps) {
  const out = { common: 0, uncommon: 0, rare: 0, grail: 0 };
  caps.forEach(function (c) { if (!c.gone) out[c.item.rarity]++; });
  return out;
}

/**
 * A drop at aimX. The claw grabs the nearest capsule inside its jaw span, then
 * may slip: heavier and rarer capsules hold worse. Aim is the skill.
 */
export function resolveGrab(caps, aimX, rand) {
  let best = null, bestD = Infinity;
  caps.forEach(function (c) {
    if (c.gone) return;
    const d = Math.abs(c.x - aimX);
    if (d < c.r + 10 && d < bestD) { best = c; bestD = d; }
  });
  if (!best) return { hit: false, capsule: null, slip: false, chance: 0 };
  const g = RARITY[best.item.rarity];
  const offset = bestD / (best.r + 10);
  const grip = Math.max(0.05, 0.95 - offset * 0.45 - (g.weight - 1) * 0.3);
  const slipChance = Math.min(0.85, Math.max(0.02, g.slip + (1 - grip) * 0.4));
  return { hit: true, capsule: best, slip: rand() < slipChance, chance: 1 - slipChance };
}

export function rewardFor(item, isNew, streak) {
  return {
    xp: isNew ? 30 : 12,
    shards: isNew ? 5 : 8 + Math.min(streak, 5) * 2,
    episodes: 3
  };
}

/* ---- machine ------------------------------------------------------------- */

function boot() {
  const byId = function (id) { return document.getElementById(id); };
  const canvas = byId('claw');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');

  const W = 1000, H = 640;
  const HOME_Y = 150, RAIL_Y = 92, CHUTE_X = 118, CHUTE_Y = 560;
  const AIM_MIN = 250, AIM_MAX = 930;
  const HOST = 'Mika Vale';
  const KEY = 'crane.collect.v1';
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const BOTS = ['pixelpete', 'kawaiikoi', 'dropgod', 'toadlord', 'vhs_kid', 'grabgoblin', 'no_scope', 'clawfather', 'sundae', 'soft_serve'];
  const CHATTER = [
    'that pile is loaded tonight',
    'grail or nothing',
    'chat do not let him grab the tail',
    'third pull, third fox. unbelievable',
    'someone clip that slip',
    'the moth is right there',
    'shoutout pulls hit different',
    'my shards are burning a hole in my pocket',
    'coach says left, coach is always right',
    'rig 0 never misses twice'
  ];

  function defaults() {
    return { vault: {}, shards: 0, xp: 0, pulls: 0, wins: 0, streak: 0, best: '', handle: '', shoutout: true, coach: false, setPaid: false, serial: 0 };
  }
  let S = defaults();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) S = Object.assign(defaults(), JSON.parse(raw));
  } catch (e) { /* storage is optional */ }

  function save() {
    try { window.localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ }
  }

  let rand = mulberry32((Date.now() % 100000) + 7);
  let caps = makeCabinet(rand);
  let clawX = 560, clawY = HOME_Y, jaws = 1;
  let phase = 'aim', t0 = 0, held = null, targetY = HOME_Y, carried = false;
  let shake = 0, particles = [], pulling = false, auto = false;
  let viewers = 1184, hype = 26, pendingReveal = null;

  const now = function () { return performance.now(); };
  const clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  const ease = function (k) { return 1 - Math.pow(1 - k, 3); };
  const rnd = function (a, b) { return a + Math.random() * (b - a); };

  /* ---- dom helpers ---- */
  const el = {};
  ['cl-viewers', 'cl-pulls', 'cl-left', 'cl-right', 'cl-drop', 'cl-guest', 'cl-coach-toggle',
   'cl-shout-toggle', 'cl-handle', 'cl-status', 'cl-chat', 'cl-hype', 'cl-hype-pct', 'cl-stats',
   'cl-odds', 'cl-vault', 'cl-set', 'cl-set-bar', 'cl-shards', 'cl-grail-pull', 'cl-reset',
   'cl-reveal', 'cl-card', 'cl-again', 'cl-toast'].forEach(function (id) { el[id] = byId(id); });

  function say(text, kind) {
    if (!el['cl-chat']) return;
    const row = document.createElement('div');
    row.className = 'cl-msg' + (kind ? ' ' + kind : '');
    row.textContent = text;
    el['cl-chat'].appendChild(row);
    while (el['cl-chat'].children.length > 28) el['cl-chat'].removeChild(el['cl-chat'].firstChild);
    el['cl-chat'].scrollTop = el['cl-chat'].scrollHeight;
  }

  function status(text) { if (el['cl-status']) el['cl-status'].textContent = text; }

  function toast(text) {
    const node = el['cl-toast'];
    if (!node) return;
    node.textContent = text;
    node.classList.add('on');
    window.clearTimeout(toast.timer);
    toast.timer = window.setTimeout(function () { node.classList.remove('on'); }, 2600);
  }

  function level() { return Math.floor(S.xp / 120) + 1; }
  function owned() { return Object.keys(S.vault).filter(function (k) { return S.vault[k] > 0; }).length; }

  /* ---- painting the page ---- */
  function paint() {
    if (el['cl-shards']) el['cl-shards'].textContent = String(S.shards);
    if (el['cl-pulls']) el['cl-pulls'].textContent = String(S.pulls);
    if (el['cl-viewers']) el['cl-viewers'].textContent = viewers.toLocaleString('en-US');
    if (el['cl-hype']) el['cl-hype'].style.width = clamp(hype, 2, 100) + '%';
    if (el['cl-hype-pct']) el['cl-hype-pct'].textContent = Math.round(hype) + '%';
    if (el['cl-set']) el['cl-set'].textContent = owned() + ' of ' + SET_SIZE + ' in Series 1';
    if (el['cl-set-bar']) el['cl-set-bar'].style.width = (owned() / SET_SIZE * 100) + '%';

    if (el['cl-stats']) {
      el['cl-stats'].innerHTML =
        '<div><b>' + S.pulls + '</b><span>pulls</span></div>' +
        '<div><b>' + S.wins + '</b><span>wins</span></div>' +
        '<div><b>' + (S.pulls * 3) + '</b><span>episodes</span></div>' +
        '<div><b>' + level() + '</b><span>level</span></div>';
    }

    if (el['cl-odds']) {
      const o = cabinetOdds(caps);
      el['cl-odds'].innerHTML = ['grail', 'rare', 'uncommon', 'common'].map(function (k) {
        const r = RARITY[k];
        return '<div class="cl-odd"><i style="background:' + r.color + '"></i>' +
          '<span>' + r.label + '</span><b>' + o[k] + ' in 14</b></div>';
      }).join('');
    }

    if (el['cl-vault']) {
      el['cl-vault'].innerHTML = ITEMS.map(function (item) {
        const r = RARITY[item.rarity];
        const n = S.vault[item.id] || 0;
        return '<div class="cl-item' + (n ? ' got' : '') + '" style="--rar:' + r.color + '">' +
          '<div class="cl-mono">' + (n ? item.mono : '?') + '</div>' +
          '<div class="cl-item-name">' + (n ? item.name : 'Undiscovered') + '</div>' +
          '<div class="cl-item-meta">' + r.label + (n > 1 ? ' · ×' + n : '') + '</div>' +
        '</div>';
      }).join('');
    }

    if (el['cl-grail-pull']) {
      el['cl-grail-pull'].disabled = S.shards < 12;
      el['cl-grail-pull'].textContent = S.shards >= 12 ? 'Grail pull · 12 shards' : 'Grail pull · need 12 shards';
    }
    if (el['cl-handle'] && el['cl-handle'].value !== S.handle) el['cl-handle'].value = S.handle;
    if (el['cl-shout-toggle']) el['cl-shout-toggle'].checked = !!S.shoutout;
    if (el['cl-coach-toggle']) el['cl-coach-toggle'].checked = !!S.coach;

    save();
  }

  /* ---- canvas ---- */
  function bestTarget() {
    let best = null, score = -1;
    caps.forEach(function (c) {
      if (c.gone) return;
      let s = 1;
      if (c.item.rarity === 'grail') s = 6;
      else if (c.item.rarity === 'rare') s = 4;
      else if (c.item.rarity === 'uncommon') s = 2.4;
      s = s / (1 + Math.abs(c.x - clawX) / 240);
      if (s > score) { score = s; best = c; }
    });
    return best;
  }

  function nearest() {
    let best = null, d = Infinity;
    caps.forEach(function (c) {
      if (c.gone) return;
      const dist = Math.abs(c.x - clawX);
      if (dist < c.r + 12 && dist < d) { d = dist; best = c; }
    });
    return best;
  }

  function draw() {
    const t = now();
    ctx.save();
    if (shake > 0.3 && !reduce) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#151C16');
    bg.addColorStop(0.55, '#0F1410');
    bg.addColorStop(1, '#080B09');
    ctx.fillStyle = bg;
    ctx.fillRect(-30, -30, W + 60, H + 60);

    // cabinet frame
    ctx.strokeStyle = '#2C342D';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, W - 48, H - 48);

    // marquee bulbs
    for (let i = 0; i < 18; i++) {
      const x = 48 + i * (W - 96) / 17;
      const on = (Math.floor(t / 380) + i) % 3 === 0;
      ctx.beginPath();
      ctx.arc(x, 44, 4, 0, Math.PI * 2);
      ctx.fillStyle = on ? '#F0A03C' : '#37402F';
      ctx.fill();
    }

    // rail
    ctx.fillStyle = '#1D2420';
    ctx.fillRect(226, 82, W - 300, 10);
    ctx.fillStyle = '#2B332C';
    ctx.fillRect(226, 82, W - 300, 3);

    // chute
    ctx.fillStyle = '#0A0E0B';
    ctx.fillRect(56, 470, 124, 128);
    ctx.strokeStyle = '#39422F';
    ctx.lineWidth = 2;
    ctx.strokeRect(56, 470, 124, 128);
    ctx.fillStyle = 'rgba(240,160,60,0.16)';
    ctx.fillRect(56, 470, 124, 6);
    ctx.fillStyle = '#6E786F';
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillText('PRIZE', 92, 590);

    // floor shadow
    const floor = ctx.createRadialGradient(600, 590, 40, 600, 590, 420);
    floor.addColorStop(0, 'rgba(240,160,60,0.06)');
    floor.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = floor;
    ctx.fillRect(0, 380, W, 260);

    // aim guide
    if (phase === 'aim' && !pulling) {
      const near = nearest();
      ctx.save();
      ctx.setLineDash([5, 7]);
      ctx.strokeStyle = S.coach && bestTarget() ? 'rgba(240,160,60,0.5)' : 'rgba(233,230,220,0.16)';
      ctx.beginPath();
      ctx.moveTo(clawX, 108);
      ctx.lineTo(clawX, 600);
      ctx.stroke();
      ctx.restore();
      if (near) {
        ctx.beginPath();
        ctx.arc(near.x, near.y, near.r + 7, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(233,230,220,0.35)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    // coach ring on the recommended capsule
    if (S.coach && phase === 'aim' && !pulling) {
      const b = bestTarget();
      if (b) {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r + 11 + Math.sin(t / 260) * 2, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(240,160,60,0.85)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // capsules
    caps.forEach(function (c) {
      if (c.gone) return;
      const bob = Math.sin(t / 900 + c.slot) * 1.2;
      const x = c.x, y = c.y + bob;
      if (!c.attached) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(c.rot);
        const col = RARITY[c.item.rarity].color;
        ctx.beginPath();
        ctx.arc(0, 0, c.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(20,26,21,0.9)';
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-c.r * 0.3, -c.r * 0.35, c.r * 0.22, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fill();
        ctx.fillStyle = col;
        ctx.font = 'bold ' + Math.round(c.r * 0.55) + 'px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(c.item.mono, 0, 1);
        ctx.restore();
      }
    });

    // cable + claw
    ctx.strokeStyle = '#98A199';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(clawX, RAIL_Y);
    ctx.lineTo(clawX, clawY - 22);
    ctx.stroke();

    ctx.fillStyle = '#B9B6AA';
    ctx.fillRect(clawX - 12, clawY - 30, 24, 12);
    ctx.fillStyle = '#8A9187';
    ctx.fillRect(clawX - 12, clawY - 22, 24, 4);

    const spread = 5 + jaws * 15;
    ctx.strokeStyle = '#E9E6DC';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    [-1, 1].forEach(function (s) {
      ctx.beginPath();
      ctx.moveTo(clawX + s * 5, clawY - 16);
      ctx.quadraticCurveTo(clawX + s * (spread + 6), clawY - 2, clawX + s * spread, clawY + 16);
      ctx.stroke();
    });

    // held capsule rides the claw
    if (held && held.attached) {
      const col = RARITY[held.item.rarity].color;
      ctx.beginPath();
      ctx.arc(clawX, clawY + 34, held.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(20,26,21,0.95)';
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.font = 'bold ' + Math.round(held.r * 0.55) + 'px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(held.item.mono, clawX, clawY + 35);
    }

    // glass sheen
    const sheen = ctx.createLinearGradient(0, 60, W, 520);
    sheen.addColorStop(0, 'rgba(255,255,255,0.035)');
    sheen.addColorStop(0.35, 'rgba(255,255,255,0)');
    sheen.addColorStop(1, 'rgba(255,255,255,0.02)');
    ctx.fillStyle = sheen;
    ctx.fillRect(28, 60, W - 56, 540);

    // particles
    particles = particles.filter(function (p) { return p.life > 0; });
    particles.forEach(function (p) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.12;
      p.life -= 1;
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.s, p.s);
    });
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  function burst(x, y, color, n) {
    if (reduce) return;
    for (let i = 0; i < n; i++) {
      particles.push({ x: x, y: y, vx: rnd(-4.5, 4.5), vy: rnd(-7, -1), s: rnd(2, 5), life: 60, max: 60, color: color });
    }
  }

  /* ---- pull sequence ---- */
  function setAim(x) {
    if (pulling) return;
    clawX = clamp(x, AIM_MIN, AIM_MAX);
    status('Claw ' + Math.round((clawX - AIM_MIN) / (AIM_MAX - AIM_MIN) * 100) + '% · ' + (S.coach && bestTarget() ? 'coach: ' + bestTarget().item.name : 'cabinet loaded'));
    draw();
  }

  function drop() {
    if (pulling) return;
    pulling = true;
    S.pulls += 1;
    S.serial += 1;
    phase = 'down';
    t0 = now();
    held = null;
    jaws = 1;
    clawY = HOME_Y;
    const near = nearest();
    targetY = near ? near.y + 2 : 556;
    status('Dropping on ' + (near ? near.item.name : 'empty floor'));
    paint();
  }

  function resolve() {
    const res = resolveGrab(caps, clawX, Math.random);
    if (!res.hit) {
      say('@' + pick(BOTS, Math.random) + ' · air grab. the pile wins that one.', 'miss');
      return null;
    }
    if (res.slip) {
      say('SLIP — the ' + res.capsule.item.name + ' rolled off the jaw.', 'miss');
      shake = Math.max(shake, 5);
      burst(res.capsule.x, res.capsule.y, RARITY[res.capsule.item.rarity].color, 10);
      return null;
    }
    return res.capsule;
  }

  function finishPull(item, slot) {
    const isNew = !(S.vault[item.id] > 0);
    const reward = rewardFor(item, isNew, S.streak);
    S.vault[item.id] = (S.vault[item.id] || 0) + 1;
    S.shards += reward.shards;
    S.xp += reward.xp;
    S.wins += 1;
    S.streak += 1;
    if (!S.best || rank(item.rarity) > rank(S.best)) S.best = item.rarity;
    hype = clamp(hype + (item.rarity === 'grail' ? 38 : item.rarity === 'rare' ? 22 : 12), 0, 100);

    restock(slot);
    showReveal(item, isNew, reward);
    paint();
    if (owned() === SET_SIZE && !S.setPaid) {
      S.setPaid = true;
      S.shards += 60;
      toast('Series 1 complete · +60 shards');
      say('SET COMPLETE. every Neon Beast is in the vault.', 'win');
      paint();
    }
  }

  function restock(slot) {
    const hasGrail = caps.some(function (c) { return !c.gone && c.item.rarity === 'grail'; });
    let rarity;
    const roll = Math.random();
    if (!hasGrail && roll < 0.16) rarity = 'grail';
    else if (roll < 0.30) rarity = 'rare';
    else if (roll < 0.56) rarity = 'uncommon';
    else rarity = 'common';
    const item = pick(itemsFor(rarity), Math.random);
    caps[slot].item = item;
    caps[slot].gone = false;
    caps[slot].attached = false;
    caps[slot].rot = (Math.random() - 0.5) * 0.6;
    caps[slot].r = 26 + Math.random() * 7;
  }

  function rank(r) { return { common: 1, uncommon: 2, rare: 3, grail: 4 }[r] || 0; }

  function step() {
    const t = now();
    const k = function (ms) { return Math.min(1, (t - t0) / ms); };

    if (phase === 'down') {
      clawY = HOME_Y + (targetY - HOME_Y) * ease(k(620));
      if (k(620) >= 1) { phase = 'close'; t0 = t; }
    } else if (phase === 'close') {
      jaws = 1 - k(280);
      if (k(280) >= 1) {
        held = resolve();
        if (held) held.attached = true;
        phase = 'up'; t0 = t;
      }
    } else if (phase === 'up') {
      clawY = targetY + (HOME_Y - targetY) * ease(k(560));
      if (k(560) >= 1) {
        if (held) { phase = 'carry'; t0 = t; }
        else { phase = 'settle'; t0 = t; }
      }
    } else if (phase === 'carry') {
      const from = clawX;
      clawX = from + (CHUTE_X - from) * ease(k(680));
      if (k(680) >= 1) { phase = 'release'; t0 = t; }
    } else if (phase === 'release') {
      jaws = k(220);
      if (k(220) >= 1) {
        if (held) { held.attached = false; held.x = CHUTE_X; held.y = CHUTE_Y; }
        phase = 'fall';
        t0 = t;
      }
    } else if (phase === 'fall') {
      if (k(280) >= 1) {
        const item = held ? held.item : null;
        const slot = held ? held.slot : -1;
        if (held) { held.gone = true; }
        held = null;
        phase = 'settle';
        t0 = t;
        pulling = false;
        if (item) finishPull(item, slot);
        else { S.streak = 0; paint(); }
      }
    } else if (phase === 'settle') {
      if (k(260) >= 1) {
        phase = 'aim';
        jaws = 1;
        clawY = HOME_Y;
        pulling = false;
        if (!auto) status('Ready · ' + (S.coach ? 'coach on' : 'pick your capsule'));
        auto = false;
      }
    }
  }

  function loop() {
    step();
    draw();
    if (shake > 0) shake *= 0.9;
    if (hype > 22) hype -= 0.06;
    requestAnimationFrame(loop);
  }

  /* ---- reveal ---- */
  function showReveal(item, isNew, reward) {
    const r = RARITY[item.rarity];
    const serial = String(S.serial).padStart(4, '0') + ' / ' + item.run;
    const handle = (S.handle || 'you').replace(/[^a-zA-Z0-9_]/g, '');
    const shout = S.shoutout
      ? '<div class="cl-shout"><b>Shoutout included</b><span>' + HOST + ' records a 20s video for @' + handle + ': “this ' + item.name + ' is yours.”</span></div>'
      : '';
    if (el['cl-card']) {
      el['cl-card'].innerHTML =
        '<p class="cl-rarity" style="color:' + r.color + '">' + r.label + ' · Series 1</p>' +
        '<div class="cl-hero" style="--rar:' + r.color + '"><span>' + item.mono + '</span></div>' +
        '<h3>' + item.name + '</h3>' +
        '<p class="cl-serial mono">Serial #' + serial + (isNew ? ' · new' : ' · duplicate') + '</p>' +
        '<div class="cl-rewards">' +
          '<div><b>+3</b><span>episodes captured</span></div>' +
          '<div><b>+' + reward.shards + '</b><span>shards</span></div>' +
          '<div><b>+' + reward.xp + '</b><span>XP</span></div>' +
        '</div>' + shout +
        '<div class="cl-card-actions"><button class="btn" id="cl-again" type="button">Pull again</button>' +
        '<button class="btn ghost" id="cl-done" type="button">Back to the floor</button></div>';
    }
    if (el['cl-reveal']) {
      el['cl-reveal'].hidden = false;
      el['cl-reveal'].classList.add('on');
    }
    const color = r.color;
    burst(CHUTE_X, CHUTE_Y - 40, color, item.rarity === 'grail' ? 46 : 18);
    if (item.rarity === 'grail' || item.rarity === 'rare') {
      shake = item.rarity === 'grail' ? 14 : 8;
      say(item.rarity === 'grail' ? 'GRAIL. a Prism Dragon just left the cabinet.' : 'RARE — ' + item.name + ' off the pile.', 'win');
    } else {
      say('@' + pick(BOTS, Math.random) + ' · ' + item.name + ' out of the chute.', 'win');
    }
    hype = clamp(hype + (item.rarity === 'grail' ? 20 : 8), 0, 100);
    bindCard();
  }

  function bindCard() {
    const again = byId('cl-again'), done = byId('cl-done');
    if (again) again.addEventListener('click', function () { closeReveal(); drop(); });
    if (done) done.addEventListener('click', closeReveal);
  }

  function closeReveal() {
    if (!el['cl-reveal']) return;
    el['cl-reveal'].classList.remove('on');
    el['cl-reveal'].hidden = true;
    paint();
  }

  /* ---- events ---- */
  function bind() {
    if (el['cl-left']) el['cl-left'].addEventListener('click', function () { setAim(clawX - 28); });
    if (el['cl-right']) el['cl-right'].addEventListener('click', function () { setAim(clawX + 28); });
    if (el['cl-drop']) el['cl-drop'].addEventListener('click', drop);
    if (el['cl-guest']) el['cl-guest'].addEventListener('click', guestPull);
    if (el['cl-coach-toggle']) el['cl-coach-toggle'].addEventListener('change', function (e) { S.coach = e.target.checked; paint(); draw(); });
    if (el['cl-shout-toggle']) el['cl-shout-toggle'].addEventListener('change', function (e) { S.shoutout = e.target.checked; paint(); });
    if (el['cl-handle']) el['cl-handle'].addEventListener('input', function (e) { S.handle = e.target.value.slice(0, 18); save(); });
    if (el['cl-reset']) el['cl-reset'].addEventListener('click', function () {
      S = defaults();
      caps = makeCabinet(rand);
      paint(); draw();
      toast('Vault reset');
    });
    if (el['cl-grail-pull']) el['cl-grail-pull'].addEventListener('click', grailPull);
    if (el['cl-reveal']) el['cl-reveal'].addEventListener('click', function (e) { if (e.target === el['cl-reveal']) closeReveal(); });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { setAim(clawX - 28); e.preventDefault(); }
      else if (e.key === 'ArrowRight') { setAim(clawX + 28); e.preventDefault(); }
      else if (e.key === ' ' && !pulling && document.activeElement.tagName !== 'INPUT') { drop(); e.preventDefault(); }
      else if (e.key === 'Escape' && el['cl-reveal'] && !el['cl-reveal'].hidden) closeReveal();
    });
  }

  function guestPull() {
    if (pulling) return;
    const bot = pick(BOTS, Math.random);
    const target = bestTarget();
    say('@' + bot + ' is up. “let me cook.”', 'guest');
    if (!target) { drop(); return; }
    auto = true;
    const from = clawX;
    const to = clamp(target.x + rnd(-14, 14), AIM_MIN, AIM_MAX);
    const start = now();
    (function slide() {
      const k = Math.min(1, (now() - start) / 520);
      clawX = from + (to - from) * ease(k);
      if (k < 1) requestAnimationFrame(slide);
      else drop();
    })();
  }

  function grailPull() {
    if (S.shards < 12 || pulling) return;
    S.shards -= 12;
    const item = ITEMS.find(function (i) { return i.rarity === 'grail'; });
    const isNew = !(S.vault[item.id] > 0);
    S.pulls += 1; S.serial += 1;
    S.vault[item.id] = (S.vault[item.id] || 0) + 1;
    S.xp += 30;
    S.streak += 1;
    S.wins += 1;
    if (!S.best) S.best = 'grail';
    hype = clamp(hype + 30, 0, 100);
    paint();
    showReveal(item, isNew, { shards: 0, xp: 30, episodes: 3 });
    say('12 shards in, Prism Dragon out. that is the trade.', 'win');
  }

  function ambient() {
    window.setInterval(function () {
      viewers = clamp(viewers + Math.round(rnd(-9, 11)), 900, 2400);
      if (el['cl-viewers']) el['cl-viewers'].textContent = viewers.toLocaleString('en-US');
    }, 4200);
    window.setInterval(function () {
      if (document.hidden) return;
      if (Math.random() < 0.55) say('@' + pick(BOTS, Math.random) + ' · ' + pick(CHATTER, Math.random));
    }, 6500);
  }

  bind();
  paint();
  setAim(560);
  draw();
  loop();
  ambient();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
}
