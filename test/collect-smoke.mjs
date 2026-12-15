// CRANE Collect gate. Checks the model, then the page it is wired into.
// It cannot check whether the claw feels good.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as core from '../assets/collect.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let failed = 0;
const ok = (m) => console.log('  ok    ' + m);
const bad = (m) => { failed++; console.log('  FAIL  ' + m); };
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

console.log('\nCRANE Collect check\n');

// 1. Series registry
const grails = core.ITEMS.filter((i) => i.rarity === 'grail');
const ids = new Set(core.ITEMS.map((i) => i.id));
if (core.ITEMS.length !== 8) bad('series should have 8 items, has ' + core.ITEMS.length);
else ok('8 items in Series 1');
if (ids.size !== core.ITEMS.length) bad('duplicate item ids');
if (grails.length !== 1) bad('expected exactly one grail');
else ok('one grail: ' + grails[0].name);
for (const item of core.ITEMS) {
  if (!core.RARITY[item.rarity]) bad(item.id + ' has an unknown rarity');
  if (!item.mono || item.mono.length !== 2) bad(item.id + ' needs a 2-letter monogram');
}

// 2. Cabinet composition
const rand = core.mulberry32(42);
const caps = core.makeCabinet(rand);
if (caps.length !== 14) bad('cabinet should hold 14 capsules, holds ' + caps.length);
else ok('14 capsules in the cabinet');
const odds = core.cabinetOdds(caps);
const expected = { common: 7, uncommon: 4, rare: 2, grail: 1 };
for (const k of Object.keys(expected)) {
  if (odds[k] !== expected[k]) bad(`cabinet ${k}: expected ${expected[k]}, got ${odds[k]}`);
}
ok('composition is 7 / 4 / 2 / 1');
if (caps.some((c) => c.x < 240 || c.x > 950 || c.y < 400 || c.y > 600)) bad('capsule outside the pile');
if (caps.filter((c) => c.item.rarity === 'grail').length !== 1) bad('cabinet must contain exactly one grail');

// 3. Grab resolution: aim is the skill, high roll holds, low roll slips
const target = caps[0];
const centered = core.resolveGrab(caps, target.x, () => 0.999);
if (!centered.hit || centered.slip) bad('a centered high roll should hold');
else ok('centered drop holds on a high roll');
const slick = core.resolveGrab(caps, target.x, () => 0.0001);
if (!slick.slip) bad('a centered low roll should slip');
else ok('centered drop can still slip');
const edge = core.resolveGrab(caps, target.x + target.r + 9, () => 0.999);
if (!edge.hit) bad('edge aim inside the jaw span should still touch');
else ok('jaws reach the edge of the span');
const miss = core.resolveGrab(caps, 60, () => 0.999);
if (miss.hit) bad('a drop over the chute should grab nothing');
else ok('empty floor is a miss');

// 4. Rarity is harder to hold: same aim, many rolls
function holdRate(item, n) {
  const fake = [{ id: 'x', slot: 0, item, x: 500, y: 500, r: 30, gone: false }];
  let held = 0;
  const r = core.mulberry32(7);
  for (let i = 0; i < n; i++) {
    const res = core.resolveGrab(fake, 500, r);
    if (res.hit && !res.slip) held++;
  }
  return held / n;
}
const common = core.itemsFor('common')[0];
const grail = grails[0];
const cRate = holdRate(common, 4000);
const gRate = holdRate(grail, 4000);
if (!(cRate > gRate + 0.1)) bad(`common (${cRate.toFixed(2)}) should hold better than grail (${gRate.toFixed(2)})`);
else ok(`common holds ${(cRate * 100).toFixed(0)}%, grail ${(gRate * 100).toFixed(0)}%`);
if (cRate < 0.55 || cRate > 0.99) bad('common hold rate out of range: ' + cRate.toFixed(2));
if (gRate < 0.15 || gRate > 0.85) bad('grail hold rate out of range: ' + gRate.toFixed(2));

// 5. Rewards
const fresh = core.rewardFor(common, true, 0);
const dupe = core.rewardFor(common, false, 3);
if (fresh.episodes !== 3 || fresh.xp !== 30) bad('new item reward drifted');
if (dupe.xp !== 12 || dupe.shards !== 14) bad('duplicate reward drifted: ' + JSON.stringify(dupe));
else ok('rewards: new 30xp/5 shards, duplicate 12xp/14 shards, 3 episodes');

// 6. A thousand drops stay in a believable band
let pulls = 0, wins = 0;
const r2 = core.mulberry32(99);
const cabinet = core.makeCabinet(r2);
for (let i = 0; i < 1000; i++) {
  const aim = cabinet[Math.floor(r2() * cabinet.length)].x;
  const res = core.resolveGrab(cabinet, aim, r2);
  pulls++;
  if (res.hit && !res.slip) wins++;
}
const rate = wins / pulls;
if (rate < 0.25 || rate > 0.95) bad('win rate out of band: ' + rate.toFixed(2));
else ok(`1,000 aimed drops: ${wins} held (${(rate * 100).toFixed(0)}%)`);

// 7. The page it is wired into
const html = read('collect/index.html');
const js = read('assets/collect.js');
const pageIds = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
const dupes = [...new Set(pageIds.filter((id, i) => pageIds.indexOf(id) !== i))];
if (dupes.length) bad('duplicate ids: ' + dupes.join(', '));
else ok('page ids are unique');

const dynamic = new Set(['cl-again', 'cl-done', 'cl-msg']);
const wanted = [...new Set([...js.matchAll(/'(cl-[a-z-]+)'/g)].map((m) => m[1]))].filter((id) => !dynamic.has(id));
const absent = wanted.filter((id) => !pageIds.includes(id));
if (absent.length) bad('script references missing ids: ' + absent.join(', '));
else ok(wanted.length + ' script ids exist in the page');

for (const tag of ['div', 'section', 'main', 'aside', 'nav', 'footer', 'canvas']) {
  const open = (html.match(new RegExp('<' + tag + '\\b', 'g')) || []).length;
  const shut = (html.match(new RegExp('</' + tag + '>', 'g')) || []).length;
  if (open !== shut) bad(`<${tag}> ${open} open / ${shut} closed`);
}
ok('tag counts balanced');

for (const p of ['assets/collect.css', 'assets/collect.js', 'assets/site.css']) {
  if (!fs.existsSync(path.join(root, p))) bad('missing ' + p);
}
if (!html.includes('type="module"')) bad('the machine script must load as a module');
if (!html.includes('id="claw"')) bad('canvas is missing');
const remoteAssets = [...html.matchAll(/(?:src|href)="(https?:[^"]+)"/g)]
  .map((m) => m[1])
  .filter((u) => /\.(js|css|woff2?|png|jpe?g|webp)(\?|$)/.test(u));
if (remoteAssets.length) bad('collect page loads remote assets: ' + remoteAssets.join(', '));
else ok('no remote assets on the collect page');

console.log('');
if (failed) { console.log(failed + ' check(s) failed\n'); process.exit(1); }
console.log('Collect checks passed.\n');
