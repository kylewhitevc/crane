/* CRANE — remote claw rig simulator.
   No dependencies. Deterministic-enough 2D physics for a browser demo.
   The simulator is a game, not the rig software. See README "What is not real". */
(function (global) {
  'use strict';

  var W = 900, H = 620;
  var FLOOR = 548, RAIL = 112, CHUTE_X = 118, HOME_X = 118;
  var G = 980;
  var JAW_HALF = 44;

  var CLASSES = [
    { id: 'bear',  label: 'Bear',  color: '#BA6A3D', accent: '#E7B183', mass: 0.72, r: 27, shape: 'bear' },
    { id: 'bot',   label: 'Bot',   color: '#6B8C79', accent: '#B7CDBF', mass: 0.94, r: 24, shape: 'box'  },
    { id: 'ring',  label: 'Ring',  color: '#C4A04C', accent: '#F0D79C', mass: 0.38, r: 19, shape: 'ring' },
    { id: 'cube',  label: 'Cube',  color: '#858A94', accent: '#D2D6DD', mass: 1.08, r: 23, shape: 'cube' },
    { id: 'plush', label: 'Plush', color: '#AA513C', accent: '#E3A08D', mass: 0.60, r: 29, shape: 'bear' },
    { id: 'orb',   label: 'Orb',   color: '#786BA3', accent: '#C2B7E6', mass: 0.54, r: 22, shape: 'orb'  }
  ];

  var START = [
    [300, 0], [368, 0], [436, 0], [516, 0], [592, 0], [676, 0], [760, 0],
    [338, 1], [470, 1], [624, 1], [704, 1]
  ];

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }

  function create(canvas, opts) {
    opts = opts || {};
    var ctx = canvas.getContext('2d');
    var emit = opts.onEvent || function () {};

    var store = {
      policy: {},   // class id -> { tries, wins, bias }
      plays: 0,
      wins: 0,
      streak: 0,
      best: 0,
      credits: 12
    };

    var prizes = [];
    var sparks = [];
    var claw = {
      x: HOME_X, y: RAIL, open: 1, held: null,
      state: 'idle', timer: 0, dir: 0, targetX: null, slip: false
    };
    var ai = false, assist = true;
    var aiCooldown = 0, aiTarget = null;
    var status = 'Rig idle. Move the claw, then drop.';
    var lastGrip = 0;
    var winFlash = 0, missFlash = 0;
    var running = true, raf = 0, last = 0;

    /* ---------- persistence ---------- */
    try {
      var raw = global.localStorage && global.localStorage.getItem('crane.policy.v1');
      if (raw) {
        var saved = JSON.parse(raw);
        if (saved && saved.policy) {
          store.policy = saved.policy;
          store.plays = saved.plays || 0;
          store.wins = saved.wins || 0;
          store.best = saved.best || 0;
        }
      }
    } catch (e) { /* private mode: run in memory */ }

    function save() {
      try {
        global.localStorage.setItem('crane.policy.v1', JSON.stringify({
          policy: store.policy, plays: store.plays, wins: store.wins, best: store.best
        }));
      } catch (e) { /* ignore */ }
    }

    function classOf(p) {
      for (var i = 0; i < CLASSES.length; i++) if (CLASSES[i].id === p.cls) return CLASSES[i];
      return CLASSES[0];
    }

    function policyFor(id) {
      if (!store.policy[id]) store.policy[id] = { tries: 0, wins: 0, bias: 0 };
      return store.policy[id];
    }

    function makePrize(x, drop) {
      var c = pick(CLASSES);
      return {
        cls: c.id, x: x, y: drop ? -40 : FLOOR - c.r,
        r: c.r, vx: 0, vy: drop ? 40 : 0, rot: rand(-0.25, 0.25),
        vrot: 0, mass: c.mass, held: false, fade: 0
      };
    }

    function restock() {
      if (prizes.length >= 5) return;
      var slots = [270, 350, 430, 510, 590, 670, 750];
      for (var i = 0; i < 3; i++) {
        prizes.push(makePrize(slots[(Math.random() * slots.length) | 0] + rand(-16, 16), true));
      }
    }

    START.forEach(function (s) {
      prizes.push(makePrize(s[0] + rand(-8, 8), false));
      prizes[prizes.length - 1].y -= s[1] * 54;
    });

    /* ---------- physics ---------- */
    function settle(dt) {
      for (var i = 0; i < prizes.length; i++) {
        var p = prizes[i];
        if (p.held) continue;
        p.vy += G * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.985;
        p.rot += p.vrot * dt;
        p.vrot *= 0.96;
        if (p.rot > 0.5) p.rot = 0.5;
        if (p.rot < -0.5) p.rot = -0.5;

        if (p.y + p.r > FLOOR) {
          p.y = FLOOR - p.r;
          if (p.vy > 90) p.vy *= -0.26; else p.vy = 0;
          p.vx *= 0.9;
        }
        if (p.x - p.r < 58) { p.x = 58 + p.r; p.vx = Math.abs(p.vx) * 0.4; }
        if (p.x + p.r > W - 58) { p.x = W - 58 - p.r; p.vx = -Math.abs(p.vx) * 0.4; }

        for (var j = i + 1; j < prizes.length; j++) {
          var q = prizes[j];
          if (q.held) continue;
          var dx = q.x - p.x, dy = q.y - p.y;
          var min = p.r + q.r - 2;
          var d2 = dx * dx + dy * dy;
          if (d2 < min * min && d2 > 0.01) {
            var d = Math.sqrt(d2);
            var push = (min - d) * 0.42;
            var nx = dx / d, ny = dy / d;
            var wp = q.mass / (p.mass + q.mass), wq = 1 - wp;
            p.x -= nx * push * wp; p.y -= ny * push * wp;
            q.x += nx * push * wq; q.y += ny * push * wq;
            p.vx -= nx * 12 * wp; q.vx += nx * 12 * wq;
          }
        }
      }
    }

    /* ---------- actions ---------- */
    function setStatus(s) { status = s; emit({ type: 'status', text: s }); }

    function beginDrop() {
      if (claw.state !== 'idle') return false;
      if (store.credits <= 0) { setStatus('Out of demo credits. Add ten.'); emit({ type: 'credits' }); return false; }
      store.credits--;
      claw.state = 'drop';
      claw.timer = 0;
      claw.targetX = null;
      store.plays++;
      var near = nearestTarget();
      emit({ type: 'play', plays: store.plays, credits: store.credits, cls: near ? near.cls : null });
      setStatus('Drop at x=' + Math.round(claw.x) + '. Jaws closing on contact.');
      return true;
    }

    function drop() { return beginDrop(); }

    function nearestTarget() {
      var best = null, bestD = 1e9;
      for (var i = 0; i < prizes.length; i++) {
        var d = Math.abs(prizes[i].x - claw.x);
        if (d < bestD) { bestD = d; best = prizes[i]; }
      }
      return bestD < 90 ? best : null;
    }

    function tryGrip() {
      var cands = [];
      for (var i = 0; i < prizes.length; i++) {
        var p = prizes[i];
        var dx = Math.abs(p.x - claw.x);
        var reach = p.y - claw.y;
        if (dx < JAW_HALF + p.r * 0.4 && reach > 4 && reach < 124) {
          var align = 1 - dx / (JAW_HALF + p.r * 0.4);
          var depth = 1 - Math.abs(p.y - (claw.y + 52)) / 110;
          cands.push({ p: p, score: align * 0.85 + depth * 0.15 });
        }
      }
      if (!cands.length) {
        lastGrip = 0;
        emit({ type: 'grip', force: 0, cls: null });
        return null;
      }
      cands.sort(function (a, b) { return b.score - a.score; });
      var c = cands[0];
      var cdef = classOf(c.p);
      var need = 0.34 + (c.p.mass - 0.4) * 0.16;
      lastGrip = c.score;
      emit({ type: 'grip', force: Math.round(c.score * 100), cls: c.p.cls, mass: c.p.mass });
      if (c.score >= need) {
        c.p.held = true;
        return c.p;
      }
      // A failed grip still moves the object: the pile is the environment.
      c.p.vx += (c.p.x - claw.x) * 2.4;
      c.p.vy -= 60;
      return null;
    }

    function finish(win, cls) {
      if (win) {
        store.wins++;
        store.streak++;
        if (store.streak > store.best) store.best = store.streak;
        winFlash = 1;
        setStatus('Prize delivered. Episode labeled: success.');
      } else {
        store.streak = 0;
        missFlash = 1;
        setStatus('No grip. Episode labeled: failure.');
      }
      if (cls) {
        var pol = policyFor(cls);
        pol.tries++;
        if (win) pol.wins++;
      }
      save();
      emit({
        type: 'outcome', win: win, cls: cls || null,
        episodes: 3, plays: store.plays, wins: store.wins,
        streak: store.streak, best: store.best, credits: store.credits
      });
      restock();
    }

    function burst(x, y, color) {
      for (var i = 0; i < 26; i++) {
        sparks.push({
          x: x, y: y, vx: rand(-180, 180), vy: rand(-320, -60),
          life: rand(0.5, 1.1), max: 1.1, color: color, size: rand(1.5, 4)
        });
      }
    }

    /* ---------- AI ---------- */
    function classValue(id) {
      var p = policyFor(id);
      var rate = p.tries ? p.wins / p.tries : 0.5;
      return rate * 0.72 + (1 - p.bias / 90) * 0.14 + 0.14;
    }

    function chooseTarget() {
      if (!prizes.length) return null;
      var eps = store.plays < 6 ? 0.45 : 0.18;
      if (Math.random() < eps) return pick(prizes);
      var best = null, bestV = -1;
      for (var i = 0; i < prizes.length; i++) {
        var p = prizes[i];
        var v = classValue(p.cls) - Math.abs(p.x - HOME_X) / 2600;
        if (v > bestV) { bestV = v; best = p; }
      }
      return best;
    }

    function aiAim(p) {
      var pol = policyFor(p.cls);
      var noise = Math.max(1.5, 15 - store.plays * 0.22);
      return p.x + pol.bias + rand(-noise, noise);
    }

    function aiTick(dt) {
      if (!ai) return;
      aiCooldown = Math.max(0, aiCooldown - dt);
      if (aiCooldown > 0) return;
      if (claw.state === 'idle') {
        if (!aiTarget) {
          aiTarget = chooseTarget();
          if (aiTarget) { claw.targetX = clamp(aiAim(aiTarget), 80, W - 80); }
          return;
        }
        if (claw.targetX == null) claw.targetX = clamp(aiAim(aiTarget), 80, W - 80);
        var d = claw.targetX - claw.x;
        if (Math.abs(d) > 2.5) {
          claw.x += clamp(d * dt * 6, -420 * dt, 420 * dt);
        } else {
          claw.x = claw.targetX;
          if (store.credits <= 0) store.credits += 10;
          beginDrop();
        }
      }
    }

    function noteBias(cls, offset) {
      if (!cls) return;
      var pol = policyFor(cls);
      pol.bias = clamp(pol.bias * 0.7 + offset * 0.3, -30, 30);
    }

    /* ---------- loop ---------- */
    function update(dt) {
      settle(dt);
      aiTick(dt);

      if (claw.state === 'idle') {
        if (claw.dir) {
          claw.x = clamp(claw.x + claw.dir * 300 * dt, 76, W - 76);
        }
      } else if (claw.state === 'drop') {
        claw.y += 250 * dt;
        var reach = FLOOR - 96;
        if (claw.y >= reach) { claw.y = reach; claw.state = 'close'; claw.timer = 0; }
      } else if (claw.state === 'close') {
        claw.timer += dt;
        claw.open = clamp(1 - claw.timer / 0.28, 0, 1);
        if (claw.timer > 0.28) {
          if (!claw.held) {
            var offset = claw.x - (aiTarget ? aiTarget.x : claw.x);
            claw.held = tryGrip();
            if (claw.held) {
              claw.held.x = claw.x;
              claw.held.y = claw.y + 52;
              claw.slip = Math.random() < clamp(0.02 + (claw.held.mass - 0.5) * 0.28, 0.02, 0.34);
              noteBias(aiTarget ? aiTarget.cls : claw.held.cls, offset);
              emit({ type: 'lift', cls: claw.held.cls, slip: claw.slip });
            }
          }
          claw.state = 'lift';
          claw.timer = 0;
        }
      } else if (claw.state === 'lift') {
        claw.timer += dt;
        claw.y -= 205 * dt;
        if (claw.held) {
          claw.held.x += (claw.x - claw.held.x) * Math.min(1, dt * 12);
          claw.held.y = claw.y + 52;
          claw.held.rot = Math.sin(claw.timer * 3.4) * 0.08;
        }
        if (claw.slip && claw.timer > 0.55 && claw.held) {
          claw.held.held = false;
          claw.held.vy = 40;
          emit({ type: 'slip', cls: claw.held.cls });
          claw.held = null;
          claw.slip = false;
        }
        if (claw.y <= RAIL) {
          claw.y = RAIL;
          claw.state = claw.held ? 'home' : 'reset';
          claw.timer = 0;
          if (!claw.held) finish(false, aiTarget ? aiTarget.cls : null);
        }
      } else if (claw.state === 'home') {
        var dx = CHUTE_X - claw.x;
        claw.x += clamp(dx, -335 * dt, 335 * dt);
        if (claw.held) {
          claw.held.x += (claw.x - claw.held.x) * Math.min(1, dt * 14);
          claw.held.y = claw.y + 52;
        }
        if (Math.abs(CHUTE_X - claw.x) < 3) {
          claw.x = CHUTE_X;
          claw.state = 'release';
          claw.timer = 0;
        }
      } else if (claw.state === 'release') {
        claw.timer += dt;
        claw.open = Math.min(1, claw.timer / 0.3);
        if (claw.timer > 0.18 && claw.held) {
          var won = claw.held.x < 200;
          var c = claw.held.cls;
          claw.held.held = false;
          claw.held = null;
          if (won) burst(CHUTE_X + 20, FLOOR - 60, '#F0A03C');
          finish(won, c);
          aiTarget = null;
          claw.state = 'reset';
          claw.timer = 0;
          aiCooldown = 1.1;
        }
      } else if (claw.state === 'reset') {
        claw.timer += dt;
        claw.open = Math.min(1, claw.timer / 0.25);
        if (claw.timer > 0.55) {
          claw.state = 'idle';
          claw.x = HOME_X;
          claw.y = RAIL;
          claw.open = 1;
        }
      }

      for (var i = sparks.length - 1; i >= 0; i--) {
        var s = sparks[i];
        s.life -= dt;
        s.vy += 520 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.life <= 0) sparks.splice(i, 1);
      }
      winFlash = Math.max(0, winFlash - dt * 1.2);
      missFlash = Math.max(0, missFlash - dt * 1.6);
    }

    /* ---------- drawing ---------- */
    function rrect(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    function drawPrize(p) {
      var c = classOf(p);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = p.fade ? 1 - p.fade : 1;
      ctx.fillStyle = c.color;
      ctx.strokeStyle = 'rgba(10,12,11,0.45)';
      ctx.lineWidth = 1.5;

      if (c.shape === 'bear') {
        ctx.beginPath();
        ctx.arc(-p.r * 0.62, -p.r * 0.66, p.r * 0.34, 0, Math.PI * 2);
        ctx.arc(p.r * 0.62, -p.r * 0.66, p.r * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, p.r, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = c.accent;
        ctx.beginPath(); ctx.arc(0, p.r * 0.18, p.r * 0.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#171A17';
        ctx.beginPath();
        ctx.arc(-p.r * 0.3, -p.r * 0.18, 2.3, 0, Math.PI * 2);
        ctx.arc(p.r * 0.3, -p.r * 0.18, 2.3, 0, Math.PI * 2);
        ctx.fill();
      } else if (c.shape === 'box') {
        rrect(-p.r * 0.82, -p.r * 0.82, p.r * 1.64, p.r * 1.64, 5);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = c.accent;
        rrect(-p.r * 0.34, -p.r * 0.3, p.r * 0.68, p.r * 0.42, 3); ctx.fill();
        ctx.fillStyle = '#171A17';
        ctx.beginPath();
        ctx.arc(-p.r * 0.2, -p.r * 0.12, 2, 0, Math.PI * 2);
        ctx.arc(p.r * 0.2, -p.r * 0.12, 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (c.shape === 'ring') {
        ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath(); ctx.arc(0, 0, p.r * 0.44, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      } else if (c.shape === 'cube') {
        ctx.fillRect(-p.r * 0.72, -p.r * 0.72, p.r * 1.44, p.r * 1.44);
        ctx.strokeRect(-p.r * 0.72, -p.r * 0.72, p.r * 1.44, p.r * 1.44);
        ctx.fillStyle = c.accent;
        ctx.fillRect(-p.r * 0.72, -p.r * 0.72, p.r * 0.26, p.r * 1.44);
      } else {
        var g = ctx.createRadialGradient(-p.r * 0.3, -p.r * 0.35, 2, 0, 0, p.r);
        g.addColorStop(0, c.accent);
        g.addColorStop(1, c.color);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    function drawClaw() {
      var y = claw.y;
      ctx.strokeStyle = '#A9B3AC';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(claw.x, 78); ctx.lineTo(claw.x, y); ctx.stroke();

      ctx.fillStyle = '#2A302C';
      rrect(claw.x - 26, 78, 52, 26, 5); ctx.fill();
      ctx.fillStyle = '#F0A03C';
      ctx.fillRect(claw.x - 9, 86, 18, 4);

      ctx.save();
      ctx.translate(claw.x, y);
      ctx.fillStyle = '#3A423D';
      rrect(-15, -6, 30, 22, 4); ctx.fill();
      ctx.strokeStyle = '#C9D0CA';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      var spread = 6 + claw.open * 24;
      [-1, 1].forEach(function (s) {
        ctx.beginPath();
        ctx.moveTo(s * 5, 10);
        ctx.quadraticCurveTo(s * spread * 0.8, 30, s * (spread - 4), 48);
        ctx.quadraticCurveTo(s * (spread + 5), 58, s * (spread - 8), 64);
        ctx.stroke();
      });
      ctx.restore();

      if (claw.state === 'close' || claw.state === 'drop') {
        var v = Math.round(lastGrip * 100);
        ctx.fillStyle = 'rgba(10,12,11,0.7)';
        rrect(claw.x + 34, y - 22, 54, 20, 4); ctx.fill();
        ctx.fillStyle = lastGrip > 0.5 ? '#F0A03C' : '#8D968F';
        ctx.font = '11px ui-monospace, monospace';
        ctx.fillText('grip ' + v, claw.x + 41, y - 8);
      }
    }

    function drawAssist() {
      if (!assist || ai || claw.state !== 'idle') return;
      if (!prizes.length) return;
      var best = null, bestV = -1;
      for (var i = 0; i < prizes.length; i++) {
        var v = classValue(prizes[i].cls) - Math.abs(prizes[i].x - claw.x) / 2400;
        if (v > bestV) { bestV = v; best = prizes[i]; }
      }
      if (!best) return;
      var x = best.x, y = best.y;
      ctx.save();
      ctx.strokeStyle = 'rgba(240,160,60,0.75)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 5]);
      var s = 16, o = 4;
      ctx.beginPath();
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) {
        ctx.moveTo(x + q[0] * o, y + q[1] * (best.r + o) - q[1] * s);
        ctx.lineTo(x + q[0] * o, y + q[1] * (best.r + o));
        ctx.lineTo(x + q[0] * (o + s), y + q[1] * (best.r + o));
      });
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(240,160,60,0.9)';
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillText('PICK ' + classOf(best).label.toUpperCase(), x + best.r + 8, y - best.r - 4);
      ctx.restore();
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);

      // room / backdrop
      var bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#0C100E');
      bg.addColorStop(1, '#080A09');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // machine body
      ctx.fillStyle = '#151A17';
      rrect(34, 28, W - 68, H - 56, 14); ctx.fill();
      ctx.strokeStyle = '#2A302C';
      ctx.lineWidth = 1;
      ctx.stroke();

      // marquee bulbs
      for (var b = 0; b < 18; b++) {
        var bx = 58 + b * ((W - 116) / 17);
        var glow = 0.35 + 0.25 * Math.sin(performance.now() / 620 + b);
        ctx.fillStyle = 'rgba(240,160,60,' + glow + ')';
        ctx.beginPath(); ctx.arc(bx, 46, 2.6, 0, Math.PI * 2); ctx.fill();
      }

      // glass interior
      var glass = ctx.createLinearGradient(0, 70, W, 560);
      glass.addColorStop(0, 'rgba(38,48,42,0.42)');
      glass.addColorStop(0.55, 'rgba(16,20,18,0.25)');
      glass.addColorStop(1, 'rgba(38,48,42,0.35)');
      ctx.fillStyle = glass;
      rrect(58, 70, W - 116, 490, 8); ctx.fill();
      ctx.strokeStyle = 'rgba(180,196,186,0.16)';
      ctx.stroke();

      // floor + chute
      ctx.fillStyle = '#1A201C';
      ctx.fillRect(58, FLOOR, W - 116, 560 - FLOOR);
      ctx.fillStyle = '#0A0C0B';
      ctx.fillRect(58, FLOOR - 8, 152, 60);
      ctx.strokeStyle = 'rgba(240,160,60,0.55)';
      ctx.strokeRect(58, FLOOR - 8, 152, 60);
      ctx.fillStyle = 'rgba(240,160,60,0.85)';
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillText('CHUTE', 66, FLOOR + 66);
      ctx.fillStyle = 'rgba(180,196,186,0.35)';
      ctx.fillText('PRIZE PIT', 250, FLOOR + 66);

      // rail
      ctx.strokeStyle = 'rgba(180,196,186,0.22)';
      ctx.beginPath(); ctx.moveTo(70, 78); ctx.lineTo(W - 70, 78); ctx.stroke();

      // shelf shadow
      var sh = ctx.createRadialGradient(W / 2, FLOOR, 20, W / 2, FLOOR, 380);
      sh.addColorStop(0, 'rgba(0,0,0,0.5)');
      sh.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sh;
      ctx.fillRect(58, FLOOR - 60, W - 116, 60);

      prizes.forEach(drawPrize);
      drawAssist();
      drawClaw();

      // glass sheen
      ctx.save();
      ctx.globalAlpha = 0.05;
      ctx.fillStyle = '#E9E6DC';
      ctx.beginPath();
      ctx.moveTo(100, 70); ctx.lineTo(210, 70); ctx.lineTo(120, 560); ctx.lineTo(58, 560);
      ctx.closePath(); ctx.fill();
      ctx.restore();

      ctx.fillStyle = 'rgba(233,230,220,0.5)';
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillText('RIG 01 · SIMULATED', W - 190, 590);
      ctx.fillStyle = 'rgba(233,230,220,0.28)';
      ctx.fillText('YOUNGSTOWN, OH', W - 190, 604);

      if (winFlash > 0) {
        ctx.fillStyle = 'rgba(240,160,60,' + winFlash * 0.07 + ')';
        ctx.fillRect(0, 0, W, H);
      }
      if (missFlash > 0) {
        ctx.fillStyle = 'rgba(196,100,59,' + missFlash * 0.05 + ')';
        ctx.fillRect(0, 0, W, H);
      }

      sparks.forEach(function (s) {
        ctx.globalAlpha = Math.max(0, s.life / s.max);
        ctx.fillStyle = s.color;
        ctx.fillRect(s.x, s.y, s.size, s.size);
      });
      ctx.globalAlpha = 1;

      // HUD
      ctx.fillStyle = 'rgba(8,10,9,0.72)';
      rrect(70, 84, 250, 30, 4); ctx.fill();
      ctx.fillStyle = '#E9E6DC';
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillText(status.slice(0, 42), 82, 103);
    }

    function frame(ts) {
      if (!running) return;
      if (!last) last = ts;
      var dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      update(dt);
      draw();
      raf = global.requestAnimationFrame(frame);
    }

    /* ---------- input ---------- */
    function setDir(d) { claw.dir = claw.state === 'idle' ? d : 0; }
    function setAI(on) {
      ai = !!on;
      aiTarget = null;
      if (ai && claw.state === 'idle') aiTick(0.016);
      emit({ type: 'ai', on: ai });
    }
    function setAssist(on) { assist = !!on; }
    function reset() {
      store.policy = {}; store.plays = 0; store.wins = 0; store.streak = 0; store.best = 0;
      store.credits = 12;
      prizes.length = 0;
      START.forEach(function (s) {
        prizes.push(makePrize(s[0] + rand(-8, 8), false));
        prizes[prizes.length - 1].y -= s[1] * 54;
      });
      claw.x = HOME_X; claw.y = RAIL; claw.open = 1; claw.held = null;
      claw.state = 'idle'; claw.targetX = null;
      aiTarget = null; aiCooldown = 0;
      save();
      setStatus('Policy reset to v0.1. The machine is relearning.');
      emit({ type: 'reset', plays: 0, wins: 0, credits: 12 });
    }
    function addCredits(n) {
      store.credits += n;
      emit({ type: 'credits', credits: store.credits });
      setStatus('Demo credits: ' + store.credits + '. No payment is taken.');
    }

    function stats() {
      var rate = store.plays ? store.wins / store.plays : 0;
      return {
        plays: store.plays, wins: store.wins, credits: store.credits,
        streak: store.streak, best: store.best,
        rate: rate,
        version: 'v0.' + (1 + Math.floor(store.plays / 8)) + '.' + (store.plays % 8)
      };
    }

    function destroy() { running = false; cancelAnimationFrame(raf); }

    global.addEventListener && global.addEventListener('resize', function () { /* draw() reads CSS size */ });

    raf = global.requestAnimationFrame(frame);
    emit({ type: 'ready' });
    emit({ type: 'credits', credits: store.credits });

    return {
      drop: drop, setDir: setDir, setAI: setAI, setAssist: setAssist,
      reset: reset, addCredits: addCredits, stats: stats, destroy: destroy,
      classes: CLASSES,
      getState: function () { return { claw: claw, prizes: prizes, ai: ai, status: status }; }
    };
  }

  global.CraneSim = { create: create, W: W, H: H };
})(window);
