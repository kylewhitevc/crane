/* CRANE — partner application.
   Static by design: no backend, no network call, no payment.
   It validates the form, mints a provisional code in the browser, and builds
   a mailto the applicant sends themselves. Nothing leaves the page until then. */

(function () {
  'use strict';

  var form = document.getElementById('pa-form');
  if (!form) return;

  var $ = function (id) { return document.getElementById(id); };
  var SITE = 'https://kylewhitevc.github.io/crane/';
  var TO = 'kpwhite330@gmail.com';
  var DRAFT_KEY = 'crane-partner-draft';
  var APP_KEY = 'crane-partner-app';
  var track = 'creator';

  var COPY = {
    creator: {
      name: 'Your name',
      namePh: 'Mika Vale',
      org: 'Handle',
      orgPh: '@mika_vale',
      kind: 'Main platform',
      kindPh: 'Choose a platform',
      kinds: ['Twitch', 'TikTok', 'YouTube', 'Kick', 'Instagram', 'Discord community', 'Other'],
      size: 'Audience size',
      sizePh: 'Choose a range',
      sizes: ['Under 1,000', '1,000 to 5,000', '5,000 to 25,000', '25,000 to 100,000', 'Over 100,000'],
      want: 'What you want',
      wants: ['An affiliate code and queue link', 'Host a live drop on my channel', 'A branded pile for my audience', 'All three, tell me what fits'],
      link: 'Channel link (optional)',
      linkPh: 'https://twitch.tv/yourname',
      codePrefix: 'CR-C'
    },
    venue: {
      name: 'Contact name',
      namePh: 'Alex Reyes',
      org: 'Venue or brand',
      orgPh: 'The Federal, Youngstown',
      kind: 'Venue type',
      kindPh: 'Choose a type',
      kinds: ['Barcade', 'Arcade', 'Bowling or family entertainment', 'Bar or restaurant', 'Retail or mall', 'Brand or agency', 'Other'],
      size: 'Monthly foot traffic',
      sizePh: 'Choose a range',
      sizes: ['Under 1,000', '1,000 to 5,000', '5,000 to 20,000', '20,000 to 100,000', 'Over 100,000'],
      want: 'What you want',
      wants: ['Host a rig on revenue share', 'Own a rig outright', 'A branded drop room', 'A one-off brand activation'],
      link: 'Website or social (optional)',
      linkPh: 'https://yourvenue.com',
      codePrefix: 'CR-V'
    }
  };

  function fillSelect(node, placeholder, options) {
    node.innerHTML = '';
    var first = document.createElement('option');
    first.value = '';
    first.textContent = placeholder;
    node.appendChild(first);
    options.forEach(function (label) {
      var o = document.createElement('option');
      o.value = label;
      o.textContent = label;
      node.appendChild(o);
    });
  }

  function applyTrack(next) {
    track = next;
    var c = COPY[track];

    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].setAttribute('aria-selected', tabs[i].getAttribute('data-track') === track ? 'true' : 'false');
    }
    $('pa-panel').setAttribute('aria-labelledby', 'pa-tab-' + track);

    $('pa-name-label').textContent = c.name;
    $('pa-name').placeholder = c.namePh;
    $('pa-org-label').textContent = c.org;
    $('pa-org').placeholder = c.orgPh;
    $('pa-kind-label').textContent = c.kind;
    $('pa-size-label').textContent = c.size;
    $('pa-want-label').textContent = c.want;
    $('pa-link-label').textContent = c.link;
    $('pa-link').placeholder = c.linkPh;

    fillSelect($('pa-kind'), c.kindPh, c.kinds);
    fillSelect($('pa-size'), c.sizePh, c.sizes);
    fillSelect($('pa-want'), 'Choose one', c.wants);

    $('pa-note').textContent = track === 'creator'
      ? 'No backend on this page. Your answers stay in this browser until your email app opens with them filled in.'
      : 'No backend on this page. Your answers stay in this browser until your email app opens with them filled in. A site survey is scheduled before any install.';
  }

  function setError(id, message) {
    var field = $(id);
    var err = $(id + '-err');
    if (err) err.textContent = message || '';
    if (field) {
      if (message) field.setAttribute('aria-invalid', 'true');
      else field.removeAttribute('aria-invalid');
    }
  }

  function value(id) { return ($(id).value || '').trim(); }

  function validate() {
    var bad = [];
    if (value('pa-name').length < 2) { setError('pa-name', 'Tell us who to talk to.'); bad.push('pa-name'); }
    else setError('pa-name', '');

    if (value('pa-org').length < 2) { setError('pa-org', track === 'creator' ? 'A handle is enough.' : 'Name the venue or brand.'); bad.push('pa-org'); }
    else setError('pa-org', '');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value('pa-email'))) { setError('pa-email', 'A working email is the only way we can reply.'); bad.push('pa-email'); }
    else setError('pa-email', '');

    if (value('pa-city').length < 3) { setError('pa-city', 'City and state, so we know the route.'); bad.push('pa-city'); }
    else setError('pa-city', '');

    if (!value('pa-kind')) { setError('pa-kind', 'Pick the closest one.'); bad.push('pa-kind'); }
    else setError('pa-kind', '');

    if (!value('pa-size')) { setError('pa-size', 'A range is fine.'); bad.push('pa-size'); }
    else setError('pa-size', '');

    if (!$('pa-consent').checked) { setError('pa-consent', 'The terms are short. Please read and accept them.'); bad.push('pa-consent'); }
    else setError('pa-consent', '');

    return bad;
  }

  function code() {
    var seed = track + '|' + value('pa-org') + '|' + value('pa-email') + '|' + Date.now();
    var h = 5381;
    for (var i = 0; i < seed.length; i++) h = ((h << 5) + h + seed.charCodeAt(i)) >>> 0;
    var alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var out = '';
    for (var j = 0; j < 5; j++) { out += alphabet[h % alphabet.length]; h = Math.floor(h / alphabet.length) + 7; }
    return COPY[track].codePrefix + '-' + out;
  }

  function build() {
    var app = {
      version: 1,
      track: track,
      code: code(),
      createdAt: new Date().toISOString(),
      name: value('pa-name'),
      org: value('pa-org'),
      email: value('pa-email'),
      city: value('pa-city'),
      kind: value('pa-kind'),
      size: value('pa-size'),
      want: value('pa-want'),
      link: value('pa-link'),
      notes: value('pa-notes')
    };
    return app;
  }

  function bodyFor(app) {
    var lines = [
      'CRANE partner application',
      '',
      'Track: ' + (app.track === 'creator' ? 'Creator / affiliate' : 'Venue / brand'),
      'Provisional code: ' + app.code,
      'Name: ' + app.name,
      'Handle or venue: ' + app.org,
      'Email: ' + app.email,
      'City: ' + app.city,
      (app.track === 'creator' ? 'Platform: ' : 'Venue type: ') + app.kind,
      (app.track === 'creator' ? 'Audience: ' : 'Traffic: ') + app.size,
      'Wants: ' + (app.want || 'not specified'),
      'Link: ' + (app.link || 'not given'),
      '',
      'Notes:',
      app.notes || '(none)',
      '',
      'Submitted from ' + SITE + 'partners/ on ' + app.createdAt,
      '',
      'I have read docs/PARTNERS.md and understand that no creator or brand sets win rate, claw strength or payout.'
    ];
    return lines.join('\n');
  }

  function saveDraft() {
    try {
      var draft = {
        track: track,
        name: value('pa-name'), org: value('pa-org'), email: value('pa-email'),
        city: value('pa-city'), kind: value('pa-kind'), size: value('pa-size'),
        want: value('pa-want'), link: value('pa-link'), notes: value('pa-notes')
      };
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch (e) { /* private mode: the form still works */ }
  }

  function loadDraft() {
    var raw;
    try { raw = window.localStorage.getItem(DRAFT_KEY); } catch (e) { return; }
    if (!raw) return;
    var d;
    try { d = JSON.parse(raw); } catch (e) { return; }
    if (!d || typeof d !== 'object') return;
    if (d.track === 'venue') track = 'venue';
    applyTrack(track);
    if (d.name) $('pa-name').value = d.name;
    if (d.org) $('pa-org').value = d.org;
    if (d.email) $('pa-email').value = d.email;
    if (d.city) $('pa-city').value = d.city;
    if (d.link) $('pa-link').value = d.link;
    if (d.notes) $('pa-notes').value = d.notes;
    if (d.kind) $('pa-kind').value = d.kind;
    if (d.size) $('pa-size').value = d.size;
    if (d.want) $('pa-want').value = d.want;
  }

  function copy(text, button) {
    var done = function () {
      var old = button.textContent;
      button.textContent = 'Copied';
      setTimeout(function () { button.textContent = old; }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallback(text, done); });
    } else {
      fallback(text, done);
    }
  }

  function fallback(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'absolute';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { /* leave it to the mail link */ }
    document.body.removeChild(ta);
  }

  function show(app) {
    var ref = SITE + 'collect/?ref=' + encodeURIComponent(app.code);
    $('pa-code').textContent = app.code;
    $('pa-code-kind').textContent = (app.track === 'creator' ? 'Creator' : 'Venue / brand') + ' · provisional · inactive until approved';
    $('pa-ref').textContent = ref;
    $('pa-mail').href = 'mailto:' + TO
      + '?subject=' + encodeURIComponent('CRANE partner application · ' + app.code)
      + '&body=' + encodeURIComponent(bodyFor(app));

    $('pa-success').hidden = false;
    $('pa-form').hidden = true;
    $('pa-success').scrollIntoView({ behavior: 'smooth', block: 'center' });

    $('pa-edit').onclick = function () {
      $('pa-success').hidden = true;
      $('pa-form').hidden = false;
      $('pa-name').focus();
    };
    $('pa-copy-code').onclick = function () { copy(app.code, $('pa-copy-code')); };
    $('pa-copy-ref').onclick = function () { copy(ref, $('pa-copy-ref')); };
    $('pa-download').onclick = function () {
      var blob = new Blob([JSON.stringify(app, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'crane-partner-' + app.code + '.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    };

    try { window.localStorage.setItem(APP_KEY, JSON.stringify(app)); } catch (e) { /* ignore */ }
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (validate().length) {
      var first = form.querySelector('[aria-invalid="true"]');
      if (first) first.focus();
      return;
    }
    var app = build();
    show(app);
    try { window.localStorage.removeItem(DRAFT_KEY); } catch (err) { /* ignore */ }
  });

  form.addEventListener('input', saveDraft);
  form.addEventListener('change', saveDraft);

  var tabs = document.querySelectorAll('.tab');
  for (var i = 0; i < tabs.length; i++) {
    tabs[i].addEventListener('click', function () {
      applyTrack(this.getAttribute('data-track'));
      $('pa-name').focus();
    });
  }

  applyTrack('creator');
  loadDraft();
})();
