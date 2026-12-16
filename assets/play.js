/* CRANE — first-rig list.
   Static by design: no backend, no network call, no payment.
   It validates the form, mints a reference in the browser and builds a mailto
   the visitor sends. Nothing leaves the page until then. */

(function () {
  'use strict';

  var form = document.getElementById('pl-form');
  if (!form) return;

  var $ = function (id) { return document.getElementById(id); };
  var TO = 'kpwhite330@gmail.com';
  var SITE = 'https://kylewhitevc.github.io/crane/';
  var DRAFT_KEY = 'crane-first-rig-draft';

  function value(id) { return ($(id).value || '').trim(); }

  function setError(id, message) {
    var field = $(id);
    var err = $(id + '-err');
    if (err) err.textContent = message || '';
    if (field) {
      if (message) field.setAttribute('aria-invalid', 'true');
      else field.removeAttribute('aria-invalid');
    }
  }

  function validate() {
    var bad = [];
    if (value('pl-name').length < 2) { setError('pl-name', 'Tell us who to call you.'); bad.push('pl-name'); }
    else setError('pl-name', '');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value('pl-email'))) { setError('pl-email', 'A working email is the only way we can reply.'); bad.push('pl-email'); }
    else setError('pl-email', '');

    if (value('pl-city').length < 3) { setError('pl-city', 'City and state, so we know the time zone.'); bad.push('pl-city'); }
    else setError('pl-city', '');

    if (!value('pl-interest')) { setError('pl-interest', 'Pick the closest one.'); bad.push('pl-interest'); }
    else setError('pl-interest', '');

    if (!value('pl-pay')) { setError('pl-pay', 'A guess is fine. It helps us size the first run.'); bad.push('pl-pay'); }
    else setError('pl-pay', '');

    if (!value('pl-fill')) { setError('pl-fill', 'Pick one, or no preference.'); bad.push('pl-fill'); }
    else setError('pl-fill', '');

    if (!$('pl-consent').checked) { setError('pl-consent', 'Please confirm the list is not a reservation.'); bad.push('pl-consent'); }
    else setError('pl-consent', '');

    return bad;
  }

  function makeRef() {
    var seed = value('pl-email') + '|' + value('pl-name') + '|' + Date.now();
    var h = 5381;
    for (var i = 0; i < seed.length; i++) h = ((h << 5) + h + seed.charCodeAt(i)) >>> 0;
    var alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var out = '';
    for (var j = 0; j < 5; j++) { out += alphabet[h % alphabet.length]; h = Math.floor(h / alphabet.length) + 7; }
    return 'CR-PL-' + out;
  }

  function build() {
    return {
      version: 1,
      kind: 'first-rig-list',
      ref: makeRef(),
      createdAt: new Date().toISOString(),
      name: value('pl-name'),
      email: value('pl-email'),
      handle: value('pl-handle'),
      city: value('pl-city'),
      interest: value('pl-interest'),
      pay: value('pl-pay'),
      fill: value('pl-fill'),
      notes: value('pl-notes')
    };
  }

  function bodyFor(app) {
    var lines = [
      'CRANE first-rig list request',
      '',
      'Reference: ' + app.ref + ' (reference only, not a reservation)',
      'Name: ' + app.name,
      'Email: ' + app.email,
      'Handle: ' + (app.handle || 'not given'),
      'City and state: ' + app.city,
      'Here for: ' + app.interest,
      'Would pay $2.00 for a remote play: ' + app.pay,
      'Prize mix: ' + app.fill,
      '',
      'Notes:',
      app.notes || '(none)',
      '',
      'Submitted from ' + SITE + 'play/ on ' + app.createdAt,
      '',
      'I understand rig 0 is not built, this is not a reservation, and no payment is taken.'
    ];
    return lines.join('\n');
  }

  function saveDraft() {
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify({
        name: value('pl-name'), email: value('pl-email'), handle: value('pl-handle'),
        city: value('pl-city'), interest: value('pl-interest'), pay: value('pl-pay'),
        fill: value('pl-fill'), notes: value('pl-notes')
      }));
    } catch (e) { /* private mode: the form still works */ }
  }

  function loadDraft() {
    var raw;
    try { raw = window.localStorage.getItem(DRAFT_KEY); } catch (e) { return; }
    if (!raw) return;
    var d;
    try { d = JSON.parse(raw); } catch (e) { return; }
    if (!d || typeof d !== 'object') return;
    if (d.name) $('pl-name').value = d.name;
    if (d.email) $('pl-email').value = d.email;
    if (d.handle) $('pl-handle').value = d.handle;
    if (d.city) $('pl-city').value = d.city;
    if (d.interest) $('pl-interest').value = d.interest;
    if (d.pay) $('pl-pay').value = d.pay;
    if (d.fill) $('pl-fill').value = d.fill;
    if (d.notes) $('pl-notes').value = d.notes;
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

  function show(app) {
    var message = bodyFor(app);
    $('pl-code').textContent = app.ref;
    $('pl-code-kind').textContent = 'Reference only · not a reservation';
    $('pl-mail').href = 'mailto:' + TO
      + '?subject=' + encodeURIComponent('CRANE first-rig list · ' + app.ref)
      + '&body=' + encodeURIComponent(message);

    $('pl-success').hidden = false;
    $('pl-form').hidden = true;
    $('pl-success').scrollIntoView({ behavior: 'smooth', block: 'center' });

    $('pl-edit').onclick = function () {
      $('pl-success').hidden = true;
      $('pl-form').hidden = false;
      $('pl-name').focus();
    };
    $('pl-copy').onclick = function () { copy(message, $('pl-copy')); };
    $('pl-download').onclick = function () {
      var blob = new Blob([JSON.stringify(app, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'crane-first-rig-' + app.ref + '.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    };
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
  loadDraft();
})();
