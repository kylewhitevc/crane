/* CRANE — page wiring for the simulated rig, stats and telemetry.
   Vanilla JS. No analytics, no network calls, no payment. */
(function () {
  'use strict';

  var canvas = document.getElementById('rig');
  if (!canvas || !window.CraneSim) return;

  var $ = function (id) { return document.getElementById(id); };
  var sim;
  var history = [];
  var logLines = [];
  var dpr = 1;

  function fitCanvas() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = window.CraneSim.W * dpr;
    canvas.height = window.CraneSim.H * dpr;
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function money(n) { return '$' + n.toFixed(2); }

  function renderStats() {
    if (!sim) return;
    var s = sim.stats();
    $('st-plays').textContent = String(s.plays);
    $('st-wins').textContent = String(s.wins);
    $('st-rate').textContent = Math.round(s.rate * 100) + '%';
    $('st-credits').textContent = String(s.credits);
    if ($('policy-version')) $('policy-version').textContent = s.version;
    if ($('st-best')) $('st-best').textContent = String(s.best);

    var strip = $('policy-strip');
    if (strip) {
      strip.innerHTML = '';
      for (var i = 0; i < 12; i++) {
        var d = document.createElement('i');
        var h = history[i];
        d.className = h === true ? 'win' : h === false ? 'miss' : '';
        strip.appendChild(d);
      }
    }
    var add = $('add-credits');
    if (add) add.hidden = s.credits > 0;
  }

  function log(html) {
    logLines.unshift(html);
    logLines = logLines.slice(0, 4);
    $('rig-log').innerHTML = logLines.join('<br>');
  }

  function stamp() {
    var d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ':' + String(d.getSeconds()).padStart(2, '0');
  }

  function classLabel(id) {
    if (!id) return '—';
    for (var i = 0; i < sim.classes.length; i++) if (sim.classes[i].id === id) return sim.classes[i].label;
    return id;
  }

  function boot() {
    fitCanvas();
    sim = window.CraneSim.create(canvas, {
      onEvent: function (e) {
        if (e.type === 'status') $('rig-status-text').textContent = e.text;
        if (e.type === 'credits') { renderStats(); }
        if (e.type === 'ready') { renderStats(); }
        if (e.type === 'play') {
          log('<span class="tag">' + stamp() + '</span> play #' + e.plays + ' · target ' + classLabel(e.cls) + ' · 3 episodes');
          renderStats();
        }
        if (e.type === 'grip') {
          log('<span class="tag">grip</span> force ' + e.force + '%' + (e.cls ? ' · ' + classLabel(e.cls) : ' · no contact'));
        }
        if (e.type === 'lift') {
          log('<span class="tag">lift</span> ' + classLabel(e.cls) + (e.slip ? ' · slip predicted' : ' · holding'));
        }
        if (e.type === 'slip') {
          log('<span class="bad">slip</span> episode labeled: failure');
        }
        if (e.type === 'outcome') {
          history.unshift(!!e.win);
          history = history.slice(0, 12);
          log(e.win
            ? '<span class="ok">delivered</span> ' + classLabel(e.cls) + ' · success label · streak ' + e.streak
            : '<span class="bad">miss</span> ' + classLabel(e.cls) + ' · failure label');
          renderStats();
        }
        if (e.type === 'reset') {
          history = [];
          log('<span class="tag">policy</span> reset to ' + sim.stats().version);
          renderStats();
        }
        if (e.type === 'ai') {
          $('rig-mode').textContent = e.on ? 'AI AUTOPILOT' : 'MANUAL';
        }
      }
    });

    // keyboard
    window.addEventListener('keydown', function (e) {
      if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
      var k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') { sim.setDir(-1); e.preventDefault(); }
      if (k === 'arrowright' || k === 'd') { sim.setDir(1); e.preventDefault(); }
      if (k === ' ' || k === 'enter') {
        if (document.activeElement && document.activeElement.tagName === 'BUTTON') return;
        sim.drop(); e.preventDefault();
      }
    });
    window.addEventListener('keyup', function (e) {
      var k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a' || k === 'arrowright' || k === 'd') sim.setDir(0);
    });

    // hold-to-move buttons
    [['mv-left', -1], ['mv-right', 1]].forEach(function (pair) {
      var el = $(pair[0]);
      if (!el) return;
      var start = function (ev) { ev.preventDefault(); sim.setDir(pair[1]); };
      var stop = function () { sim.setDir(0); };
      el.addEventListener('pointerdown', start);
      el.addEventListener('pointerup', stop);
      el.addEventListener('pointercancel', stop);
      el.addEventListener('pointerleave', stop);
      el.addEventListener('click', function () { sim.setDir(pair[1]); setTimeout(function () { sim.setDir(0); }, 90); });
    });

    $('btn-drop').addEventListener('click', function () { sim.drop(); });
    $('add-credits').addEventListener('click', function () { sim.addCredits(10); });
    $('btn-reset').addEventListener('click', function () {
      if (window.confirm('Reset the demo policy and local stats?')) sim.reset();
    });

    var ai = $('ai-toggle');
    if (ai) ai.addEventListener('change', function () { sim.setAI(ai.checked); });
    var assist = $('assist-toggle');
    if (assist) assist.addEventListener('change', function () { sim.setAssist(assist.checked); });

    window.addEventListener('resize', fitCanvas);
    renderStats();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
