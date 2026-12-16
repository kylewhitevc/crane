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
  'collect/index.html', 'partners/index.html', 'play/index.html',
  'assets/site.css', 'assets/claw.js', 'assets/site.js', 'assets/investor.js',
  'assets/collect.js', 'assets/collect.css', 'assets/partners.js',
  'assets/play.js', 'assets/play.css',
  'assets/img/rig.jpg', 'assets/img/gripper.jpg', 'assets/img/venue.jpg', 'assets/img/shelf.jpg',
  'docs/MODEL.md', 'docs/PILOT.md', 'docs/BUILD.md', 'docs/PLAN.md', 'docs/PARTNERS.md',
  'docs/DATA.md', 'docs/RISK.md', 'docs/IP.md', 'docs/PRIOR.md', 'docs/BD.md',
  'README.md', 'AGENTS.md', 'COLLABORATORS.md', 'LICENSE', 'package.json',
  'tools/serve.mjs', '.nojekyll'
];
const missing = required.filter((p) => !exists(p));
if (missing.length) bad('missing files: ' + missing.join(', '));
else ok(required.length + ' required files present');

// 2. Internal links
const pages = ['index.html', 'investor/index.html', 'docs/index.html', 'collect/index.html', 'partners/index.html', 'play/index.html'];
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
for (const file of ['assets/claw.js', 'assets/site.js', 'assets/investor.js', 'assets/partners.js', 'assets/play.js']) {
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

// 4a. Element ids used by the first-rig script exist
{
  const html = read('play/index.html');
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  const script = read('assets/play.js');
  const refs = new Set([
    ...[...script.matchAll(/\$\('([^']+)'\)/g)].map((m) => m[1]),
    ...[...script.matchAll(/getElementById\('([^']+)'\)/g)].map((m) => m[1])
  ]);
  const absent = [...refs].filter((id) => !ids.has(id));
  if (absent.length) bad('play.js references missing ids: ' + absent.join(', '));
  else ok(refs.size + ' element ids used by play.js exist');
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
  [model.includes('115 days'), 'model doc states 115-day payback'],
  [read('docs/RISK.md').includes('prints its prize'), 'risk memo agrees on printed odds for a sponsor drop'],
  [index.includes('$662'), 'index states the room ops and payment cost'],
  [index.includes('$4,320'), 'index states the room contribution after the venue share'],
  [read('play/index.html').includes('Join the first-rig list'), 'first-rig page offers the list']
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

// 7a. Every measurement in shipped copy is US customary. A metric figure is a
// copy error: the page, the build book and the model have to agree.
{
  const files = [
    'index.html', 'investor/index.html', 'docs/index.html', 'collect/index.html',
    'partners/index.html', 'play/index.html', 'assets/claw.js', 'assets/site.js',
    'assets/collect.js', 'assets/partners.js', 'assets/investor.js', 'assets/play.js',
    'README.md', 'AGENTS.md'
  ].concat(fs.readdirSync(path.join(root, 'docs')).filter((f) => f.endsWith('.md')).map((f) => 'docs/' + f));
  // A bare metre needs the space, so a money abbreviation like $1.6M is not a hit.
  const metric = /\d+(?:\.\d+)?\s?(?:mm|cm|km|kg|kN|m\/s|m²|m2)\b|\d+(?:\.\d+)?\s+m\b/g;
  const hits = [];
  for (const f of files) {
    read(f).split('\n').forEach((line, i) => {
      const m = line.match(metric);
      if (m) hits.push(`${f}:${i + 1} ${m[0]}`);
    });
  }
  if (hits.length) bad('metric units in shipped copy: ' + hits.slice(0, 6).join(', '));
  else ok('all measurements are US customary (in, lb, lbf)');
}

// 7b. Plan arithmetic: the three-year table is recomputed from its inputs.
{
  const rigMonths = [36, 360, 1020];
  const revPer = 7200;      // 120 plays x 30 days x $2.00
  const gpPer = 5760;       // 120 plays x 30 days x $1.60
  const epPer = 10800;      // 3 episodes x 3,600 plays
  const dataPrice = [0, 0.15, 0.25];
  const opex = [900000, 2400000, 4800000];
  const capex = [264000, 836000, 1540000];

  const coin = rigMonths.map((m) => m * revPer);
  const data = rigMonths.map((m, i) => m * epPer * dataPrice[i]);
  const total = coin.map((c, i) => c + data[i]);
  const gross = rigMonths.map((m, i) => m * gpPer + data[i]);
  const ebitda = gross.map((g, i) => g - opex[i]);

  const expected = {
    coin: [259200, 2592000, 7344000],
    data: [0, 583200, 2754000],
    total: [259200, 3175200, 10098000],
    gross: [207360, 2656800, 8629200],
    ebitda: [-692640, 256800, 3829200]
  };
  const same = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= 1);
  for (const key of Object.keys(expected)) {
    if (!same(expected[key], { coin, data, total, gross, ebitda }[key])) {
      bad(`plan ${key} drifted: ${({ coin, data, total, gross, ebitda })[key].join(', ')}`);
    }
  }
  const yearOneNeed = opex[0] + capex[0] - gross[0];
  if (yearOneNeed !== 956640) bad(`year-one cash need drifted: ${yearOneNeed}`);
  if (yearOneNeed > 1500000) bad('year-one cash need exceeds the round');
  if (capex[1] !== 38 * 22000 || capex[2] !== 70 * 22000) bad('rig capex does not match the rig additions');
  ok(`plan: $${(total[0] / 1000).toFixed(1)}k / $${(total[1] / 1e6).toFixed(1)}M / $${(total[2] / 1e6).toFixed(1)}M revenue, $${yearOneNeed} year-one cash need`);
}

// 7c. Partner arithmetic: 15% of gross profit, the venue midpoint, the ceiling.
{
  const gp = 1.60, monthGp = 5760;
  const creatorCut = gp * 0.15;
  const venueShare = monthGp * 0.25;
  const craneKeeps = monthGp - venueShare;
  const capPayout = monthGp * 0.20;
  const capPlays = capPayout / creatorCut;

  if (!close(creatorCut, 0.24)) bad(`creator cut drifted: ${creatorCut}`);
  if (!close(venueShare, 1440)) bad(`venue midpoint drifted: ${venueShare}`);
  if (!close(craneKeeps, 4320)) bad(`CRANE keeps drifted: ${craneKeeps}`);
  if (!close(capPayout, 1152)) bad(`payout ceiling drifted: ${capPayout}`);
  if (!close(capPlays, 4800, 1)) bad(`ceiling play count drifted: ${capPlays}`);

  const terms = read('docs/PARTNERS.md');
  const termsChecks = [
    [terms.includes('$1,440'), 'partner terms state the venue midpoint'],
    [terms.includes('$4,320'), 'partner terms state the CRANE share'],
    [terms.includes('$1,152'), 'partner terms state the payout ceiling'],
    [terms.includes('4,800'), 'partner terms state the attributed-play ceiling'],
    [terms.includes('$57.60') && terms.includes('$326.40'), 'partner terms state the stream arithmetic'],
    [terms.includes('Never cash'), 'partner terms keep personal wins in item or credit'],
    [terms.includes('No legal review'), 'partner terms label themselves a draft']
  ];
  for (const [pass, label] of termsChecks) pass ? ok(label) : bad(label);
}

// 7d. The public documents the pages promise exist and are linked.
{
  const docsIndex = read('docs/index.html');
  const investor = read('investor/index.html');
  const linked = ['BUILD.md', 'PLAN.md', 'PARTNERS.md', 'IP.md', 'BD.md'];
  const missing = linked.filter((d) => !docsIndex.includes(d));
  if (missing.length) bad('data room index does not link: ' + missing.join(', '));
  else ok('data room index links the five documents');
  if (!investor.includes('docs/IP.md') && !investor.includes('../docs/IP.md')) bad('investor room does not link the IP posture');
  else ok('investor room links the IP posture');
}

// 7e. Concept imagery is local, present and light enough to ship.
{
  let heavy = 0;
  let total = 0;
  for (const img of ['rig', 'gripper', 'venue', 'shelf']) {
    const p = path.join(root, `assets/img/${img}.jpg`);
    if (!fs.existsSync(p)) { bad(`missing image: ${img}.jpg`); continue; }
    const size = fs.statSync(p).size;
    total += size;
    if (size > 250 * 1024) heavy++;
  }
  if (heavy) bad(`${heavy} image(s) over 250 KB`);
  else ok(`4 concept images, ${Math.round(total / 1024)} KB total`);
}

// 7f. The partner page is a real static form, not a dead button.
{
  const partners = read('partners/index.html');
  const js = read('assets/partners.js');
  const checks = [
    [partners.includes('id="pa-form"'), 'partner page has a form'],
    [!partners.includes('<form action='), 'partner form has no hidden POST endpoint'],
    [js.includes('mailto:'), 'partner script builds a mailto'],
    [js.includes("localStorage"), 'partner script keeps a local draft'],
    [js.includes('provisional'), 'partner code is labeled provisional'],
    [partners.includes('docs/PARTNERS.md'), 'partner page links the terms']
  ];
  for (const [pass, label] of checks) pass ? ok(label) : bad(label);
}

// 7g. BD arithmetic: the Tier 1 numbers are outputs of the model, not new inputs.
{
  const bd = read('docs/BD.md');
  const catalog = 1199 + 999 + 1499 + 1099 + 799 + 549 + 249 + 4200;
  const perPlay = catalog / 3600;
  const sponsorGpCeiling = 7200 - (0.12 * 3600) - (0.032 * 7200);
  const sponsorGpAfter20 = sponsorGpCeiling - 0.20 * 7200;
  const cranePerCreatorPlay = 1.60 * 0.85;
  const playsPer100Fee = 100 / cranePerCreatorPlay;
  const playsPer5000Fee = 5000 / cranePerCreatorPlay;
  const checks = [
    [close(catalog, 10593, 1), `catalog total $${catalog}`],
    [close(perPlay, 2.94, 0.01), `full-drop cost per play $${perPlay.toFixed(2)}`],
    [close(sponsorGpCeiling, 6537.6, 0.1), `sponsor-funded GP ceiling $${sponsorGpCeiling.toFixed(2)}`],
    [close(sponsorGpAfter20, 5097.6, 0.1), `GP after 20% sponsor share $${sponsorGpAfter20.toFixed(2)}`],
    [close(cranePerCreatorPlay, 1.36, 0.01), `CRANE GP after creator share $${cranePerCreatorPlay.toFixed(2)}`],
    [close(playsPer100Fee, 73.5, 0.5), `attributed plays per $100 creator fee ${playsPer100Fee.toFixed(1)}`],
    [close(playsPer5000Fee, 3676, 2), `attributed plays per $5,000 creator fee ${playsPer5000Fee.toFixed(0)}`],
    [bd.includes('$10,593'), 'BD states the catalog total'],
    [bd.includes('$2.94'), 'BD states the full-drop cost per play'],
    [bd.includes('$6,538'), 'BD states the sponsor-funded GP ceiling'],
    [bd.includes('$5,098'), 'BD states the GP after a 20% sponsor share'],
    [bd.includes('$1.36'), 'BD states CRANE GP after the creator share'],
    [bd.includes('735'), 'BD states the creator fee payback yardstick'],
    [bd.includes('3,676'), 'BD states the $5,000 creator fee payback'],
    [bd.includes('no contacts made, no deals signed'), 'BD discloses that no deal exists']
  ];
  for (const [pass, label] of checks) pass ? ok(label) : bad(label);
}

// 7h. The first-rig list is a static email request, not a payment or a booking.
{
  const play = read('play/index.html');
  const js = read('assets/play.js');
  const checks = [
    [play.includes('id="pl-form"'), 'first-rig page has a form'],
    [!play.includes('<form action='), 'first-rig form has no hidden POST endpoint'],
    [js.includes('mailto:'), 'first-rig script builds a mailto'],
    [js.includes('localStorage'), 'first-rig script keeps a local draft'],
    [play.includes('not built'), 'first-rig page says the rig is not built'],
    [play.includes('No payment is taken'), 'first-rig page says no payment is taken'],
    [play.includes('not a reservation'), 'first-rig page says the list is not a reservation'],
    [!play.includes('type="password"'), 'first-rig form asks for no password']
  ];
  for (const [pass, label] of checks) pass ? ok(label) : bad(label);
}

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
