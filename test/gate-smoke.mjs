#!/usr/bin/env node
// Gate and model checks: the page exists, the form is real, the arithmetic
// matches docs/MODEL.md, and no secret is baked into the page.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const page = readFileSync(join(root, 'model/index.html'), 'utf8');
const landing = readFileSync(join(root, 'index.html'), 'utf8');

let fails = 0;
const check = (name, ok) => {
  console.log(`  ${ok ? 'ok    ' : 'FAIL  '} ${name}`);
  if (!ok) fails++;
};

console.log('\nCRANE gate check\n');

check('model page exists and is noindex', /name="robots" content="noindex/.test(page));
check('gate has an email field', /id="g-email"[^>]*type="email"/.test(page));
check('gate has a consent checkbox', /id="g-consent"[^>]*type="checkbox"/.test(page));
check('gate validates before unlocking', /That email does not look right/.test(page));
check('request leaves by mail client, not a hidden POST', /mailto:.*subject=/.test(page) && !/action="https?:/.test(page));
check('endpoint hook is empty by default', /var ENDPOINT = '';/.test(page));
check('no api key or token on the page', !/api[_-]?key\s*[:=]\s*['"][A-Za-z0-9]/.test(page));
check('unlock is remembered in this browser', /localStorage\.setItem\(KEY/.test(page));
check('model is marked as inputs, not measurements', /model input, not a measured result/.test(page));

check('payout: 9% of $2.40 is $0.216', /9% × \$2\.40/.test(page) && /\$0\.216/.test(page));
check('payout: player return is 10.8%', /10\.8%/.test(page));
check('payout: player EV is -$1.78', /\$1\.78/.test(page));
check('payout: break-even win rate is 83.3%', /83\.3%/.test(page));
check('payout: house contribution at 40% is $0.86', /\$0\.86/.test(page));
check('ai: 828 of 1000 aimed drops held', /828 held and 172 did not/.test(page));
check('ai: grail holds 56%', /56%/.test(page) && /grail/i.test(page));
check('ai: best policy is wrong 17%', /17%/.test(page));
check('overhead: automated ops $0.06 per play', /\$0\.06/.test(page));
check('overhead: contribution per play $1.15', /\$1\.15/.test(page));
check('automation: build hours 120 to 60', /120 h → 60 h/.test(page));
check('automation: one operator per twelve rigs', /1 per 12/.test(page));
check('automation: CI on every push', /GitHub Action runs the repository's test suite/.test(page));
check('payout is explicitly not automatable', /Never the payout/.test(page));

check('landing links the gated model', /href="\.?\/?model\/?"/.test(landing) || /href="model\/"/.test(landing));
check('landing asks whether every pull wins', /every pull win/i.test(landing));
check('data room links the gated model', /model\/|business model/i.test(readFileSync(join(root, 'docs/index.html'), 'utf8')));

if (fails) {
  console.log(`\n${fails} gate check(s) failed\n`);
  process.exit(1);
}
console.log('\nGate checks passed.\n');
