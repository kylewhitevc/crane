// Headless smoke test for the claw simulator.
// Stubs canvas and rAF, then plays six aligned drops. Catches physics and state
// machine errors that a syntax check cannot see. It does not judge the feel.

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = fs.readFileSync(path.join(root, 'assets/claw.js'), 'utf8');

const gradient = { addColorStop() {} };
const ctx = new Proxy({}, {
  get(target, prop) {
    if (prop === 'canvas') return canvas;
    if (typeof prop === 'string' && prop.startsWith('create')) return () => gradient;
    if (prop in target) return target[prop];
    return () => {};
  },
  set(target, prop, value) { target[prop] = value; return true; }
});

const canvas = { width: 900, height: 620, getContext: () => ctx };
let pending = null;
const events = [];

const sandbox = {
  window: null,
  performance: { now: () => clock },
  requestAnimationFrame: (cb) => { pending = cb; return 1; },
  cancelAnimationFrame: () => {},
  addEventListener: () => {},
  localStorage: {
    getItem: () => null,
    setItem: () => {}
  }
};
sandbox.window = sandbox;
vm.createContext(sandbox);
new vm.Script(src, { filename: 'assets/claw.js' }).runInContext(sandbox);

let clock = 0;
function tick(ms = 16) {
  clock += ms;
  const cb = pending;
  if (!cb) throw new Error('animation loop stopped scheduling frames');
  pending = null;
  cb(clock);
}

const sim = sandbox.CraneSim.create(canvas, {
  onEvent: (e) => { events.push(e); }
});

tick();
for (let i = 0; i < 60; i++) tick();

const state0 = sim.getState();
if (state0.claw.state !== 'idle') throw new Error('claw did not start idle');
if (state0.prizes.length < 8) throw new Error('prize pile was not seeded');

let attempts = 0;
let wins = 0;
const creditsAtStart = sim.stats().credits;

for (let round = 0; round < 6; round++) {
  const s = sim.getState();
  const prize = s.prizes.slice().sort((a, b) => a.x - b.x)[round % s.prizes.length];
  const target = Math.max(90, Math.min(810, prize.x));

  sim.setDir(target > s.claw.x ? 1 : -1);
  let guard = 0;
  while (Math.abs(sim.getState().claw.x - target) > 4 && guard++ < 400) tick();
  sim.setDir(0);
  sim.drop();
  attempts++;

  const playsBefore = sim.stats().plays;
  let settled = 0;
  while (sim.getState().claw.state !== 'idle' && settled++ < 900) tick();

  const stats = sim.stats();
  if (stats.plays !== playsBefore) throw new Error('play count did not increment');
}

const stats = sim.stats();
const outcomes = events.filter((e) => e.type === 'outcome');
const plays = events.filter((e) => e.type === 'play');

wins = outcomes.filter((o) => o.win).length;

if (stats.plays !== 6) throw new Error('expected 6 plays, got ' + stats.plays);
if (stats.credits !== creditsAtStart - 6) throw new Error('credits did not debit per play');
if (outcomes.length !== 6) throw new Error('expected 6 labeled outcomes, got ' + outcomes.length);
if (!plays.every((p) => p.cls || p.cls === null)) throw new Error('play event missing target field');
if (!outcomes.every((o) => o.episodes === 3)) throw new Error('outcome did not carry 3 episodes');
if (wins < 1) throw new Error('no aligned drop ever succeeded across 6 attempts');

// The policy should advance after 8 plays' worth of work; six is enough to persist.
if (typeof stats.version !== 'string' || !stats.version.startsWith('v0.')) {
  throw new Error('policy version missing');
}
if (stats.best < 0) throw new Error('streak counter corrupted');

// Autopilot must drive the machine, not throw and not sit still.
sim.setAI(true);
const before = sim.stats().plays;
for (let i = 0; i < 60 * 40 && sim.stats().plays === before; i++) tick();
if (sim.stats().plays === before) throw new Error('AI autopilot never took a play');

sim.destroy();
console.log('sim smoke: ' + stats.plays + ' plays, ' + wins + ' wins, ' + stats.version + ' — ok');
