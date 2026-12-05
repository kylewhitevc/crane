// CRANE gate. Zero dependencies.
// Checks what a machine can prove: links, syntax, ids, tag balance, arithmetic.
// It does not prove the physics feels right or that a rig exists.

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let failed = 0;

function ok(msg) { console.log('  ok    ' + msg); }
function bad(msg) { failed++; console.log('  FAIL  ' + msg); }
function read(p) { return fs.readFileSync(path.join(root, p), 'utf8'); }
function exists(p) { return fs.existsSync(path.join(root, p)); }
function close(a, b, eps = 0.005) { return Math.abs(a - b) <= eps; }

console.log('\nCRANE check\n');

// 1. Required files
const required = [
  'index.html', 'investor/index.html', 'docs/index.html',
  'assets/site.css', 'assets/claw.js', 'assets/site.js', 'assets/investor.js',
  'docs/MODEL.md', 'docs/PILOT.md', 'docs/DATA.md', 'docs/RISK.md', 'docs/PRIOR.md',
  'README.md', 'AGENTS.md', 'COLLABORATORS.md', 'LICENSE', 'package.json',
  'tools/serve.mjs', '.nojekyll'
];
const missing = required.filter((p) => !exists(p));
if (missing.length) bad('missing files: ' + missing.join(', '));
else ok(required.length + ' required files present');

// 2. Internal links
const pages = ['index.html', 'investor/index.html', 'docs/index.html'];
let linkCount = 0;
for (const page of pages) {
  const dir = path.dirname(path.join(root, page));
  const html = read(page);
  const re = /(?:href|src)="([^"]+)"/g;
  let m;
  while ((m = re.exec(html))) {
    const ref = m[1];
    if (/^(https?:|mailto:|javascript:|data:|#)/.test(ref)) continue;
    const clean = ref.split('#')[0].split('?')[0];
    if (!clean) continue;
    linkCount++;
    let target = path.resolve(dir, clean);
    if (clean.endsWith('/')) target = path.join(target, 'index.html');
    if (!target.startsWith(root)) { bad(`${page}: link escapes root: ${ref}`); continue; }
    if (!fs.existsSync(target)) bad(`${page}: broken link ${ref}`);
  }
}
if (linkCount) ok(linkCount + ' internal links resolve');

// 3. Browser script syntax
for (const file of ['assets/claw.js', 'assets/site.js', 'assets/investor.js']) {
  try {
    new vm.Script(read(file), { filename: file });
    ok(file + ' parses');
  } catch (e) {
    bad(file + ': ' + e.message);
  }
}

// 4. Element ids used by the page script exist
{
  const html = read('index.html');
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  const script = read('assets/site.js');
  const refs = new Set([
    ...[...script.matchAll(/\$\('([^']+)'\)/g)].map((m) => m[1]),
    ...[...script.matchAll(/getElementById\('([^']+)'\)/g)].map((m) => m[1])
  ]);
  const optional = new Set(['st-best']);
  const absent = [...refs].filter((id) => !ids.has(id) && !optional.has(id));
  if (absent.length) bad('site.js references missing ids: ' + absent.join(', '));
  else ok(refs.size + ' element ids used by site.js exist');
}

// 4b. Duplicate ids: getElementById and label[for] resolve the first match,
// so a repeated id silently binds a control to the wrong node.
for (const page of pages) {
  const all = [...read(page).matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  const dupes = [...new Set(all.filter((id, i) => all.indexOf(id) !== i))];
  if (dupes.length) bad(`${page}: duplicate ids: ${dupes.join(', ')}`);
}
ok('element ids are unique per page');

// 5. Tag balance
for (const page of pages) {
  const html = read(page);
  for (const tag of ['div', 'section', 'table', 'tr', 'main', 'details', 'nav']) {
    const open = (html.match(new RegExp('<' + tag + '\\b', 'g')) || []).length;
    const shut = (html.match(new RegExp('</' + tag + '>', 'g')) || []).length;
    if (open !== shut) bad(`${page}: <${tag}> ${open} open / ${shut} closed`);
  }
}
ok('tag counts balanced across pages');

// 6. Copy arithmetic
const price = 2, win = 0.09, prize = 2.4, ops = 0.12, fee = 0.032;
const plays = 120, capex = 22000, episodes = 3, dataPrice = 0.35;

const gp = price - (win * prize + ops + price * fee);
const gpDay = gp * plays;
const payback = Math.round(capex / gpDay);
const annualRevenue = plays * price * 365;
const annualEpisodes = plays * episodes * 365;
const fleet12 = gp * plays * 30 * 12 * 12;
const withData = gp + episodes * dataPrice;

if (!close(gp, 1.60)) bad(`gross profit/play drifted: ${gp.toFixed(3)}`);
if (!close(gpDay, 192)) bad(`gross profit/day drifted: ${gpDay.toFixed(2)}`);
if (payback !== 115) bad(`payback drifted: ${payback}`);
if (annualRevenue !== 87600) bad(`annual revenue/rig drifted: ${annualRevenue}`);
if (annualEpisodes !== 131400) bad(`annual episodes/rig drifted: ${annualEpisodes}`);
if (!close(withData, 2.65)) bad(`data-enabled GP/play drifted: ${withData.toFixed(3)}`);
ok(`model: $${gp.toFixed(2)}/play, $${gpDay.toFixed(0)}/day, ${payback}-day payback, $${annualRevenue}/yr`);

// Creator channel arithmetic: 15% of gross profit, capped at 20%.
const creatorShare = 0.15, creatorCap = 0.20, streamPlays = 240;
const creatorCut = gp * creatorShare;
const creatorPerEpisode = creatorCut / episodes;
const streamNet = streamPlays * (gp - creatorCut);
if (!close(creatorCut, 0.24)) bad(`creator share/play drifted: ${creatorCut.toFixed(3)}`);
if (!close(creatorPerEpisode, 0.08)) bad(`creator cost/episode drifted: ${creatorPerEpisode.toFixed(3)}`);
if (!close(streamNet, 326.4, 0.01)) bad(`net GP on a 240-play stream drifted: ${streamNet.toFixed(2)}`);
if (creatorShare > creatorCap) bad('creator share exceeds the 20% payout ceiling');
ok(`gtm: $${creatorCut.toFixed(2)}/play, $${creatorPerEpisode.toFixed(2)}/episode, $${streamNet.toFixed(2)} net on a 240-play stream`);

const index = read('index.html');
const room = read('investor/index.html');
const model = read('docs/MODEL.md');

const copyChecks = [
  [index.includes('$1.60'), 'index states $1.60 gross profit'],
  [index.includes('~115'), 'index states ~115-day payback'],
  [index.includes('$87.6k'), 'index states $87.6k annual revenue per rig'],
  [room.includes('$829k'), 'investor room states $829k fleet profit'],
  [room.includes('115 days'), 'investor room states 115-day payback'],
  [room.includes('$1.50') || room.includes('$1,500,000'), 'investor room states the ask'],
  [room.includes('15% of gross profit'), 'investor room states the creator share'],
  [room.includes('20% of a rig'), 'investor room states the creator payout ceiling'],
  [room.includes('$0.24'), 'investor room states creator cost per play'],
  [room.includes('keep the item'), 'investor room states personal pulls keep the item'],
  [model.includes('$1.600'), 'model doc states $1.600'],
  [model.includes('$829k'), 'model doc states $829k'],
  [model.includes('115 days'), 'model doc states 115-day payback']
];
for (const [pass, label] of copyChecks) pass ? ok(label) : bad(label);

// 7. Honesty markers
const honesty = [
  [index.includes('Does not exist yet'), 'landing page carries a not-yet section'],
  [room.includes('zero'), 'investor room discloses the pre-rig state'],
  [read('docs/RISK.md').includes('Not legal advice'), 'risk memo is not legal advice'],
  [read('docs/DATA.md').includes('not a description of a dataset that exists'), 'data doc labels itself a spec']
];
for (const [pass, label] of honesty) pass ? ok(label) : bad(label);

// 8. No network dependencies in shipped pages
for (const page of pages) {
  const html = read(page);
  const remote = [...html.matchAll(/(?:src|href)="(https?:[^"]+)"/g)].map((m) => m[1]);
  const assets = remote.filter((u) => /\.(js|css|woff2?|png|jpe?g|webp)(\?|$)/.test(u));
  if (assets.length) bad(`${page}: remote asset dependencies: ${assets.join(', ')}`);
}
ok('no remote script, style or font dependencies');

console.log('');
if (failed) {
  console.log(failed + ' check(s) failed\n');
  process.exit(1);
}
console.log('All checks passed.\n');
