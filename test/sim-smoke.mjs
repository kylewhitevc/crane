// Headless test for the rig model in assets/claw.js.
// It plays the machine through its own API and checks the limits the model
// claims: 16/8 in/s and 32 in/s² from BUILD.md §4, the 7 lbf jaw ceiling, the
// 118 ms command path, the five DATA.md outcome labels, the episode record
// shape, the e-stop latch and a seed that reproduces a pile.
// It does not judge whether the machine feels like a claw.

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = fs.readFileSync(path.join(root, 'assets/claw.js'), 'utf8');

const gradient = { addColorStop() {} };
const canvas = { width: 900, height: 620, getContext: () => ctx };
const ctx = new Proxy({}, {
  get(target, prop) {
    if (prop === 'canvas') return canvas;
    if (typeof prop === 'string' && prop.startsWith('create')) return () => gradient;
    if (prop in target) return target[prop];
    return () => {};
  },
  set(target, prop, value) { target[prop] = value; return true; }
});

let clock = 0;
let pending = null;
const sandbox = {
  window: null,
  performance: { now: () => clock },
  requestAnimationFrame: (cb) => { pending = cb; return 1; },
  cancelAnimationFrame: () => { pending = null; },
  addEventListener: () => {},
  localStorage: { getItem: () => null, setItem: () => {} }
};
sandbox.window = sandbox;
vm.createContext(sandbox);
new vm.Script(src, { filename: 'assets/claw.js' }).runInContext(sandbox);

// One fixed 10 ms frame is one 100 Hz control step, so velocity changes can be
// compared against the acceleration cap directly.
function tick(ms = 10) {
  clock += ms;
  const cb = pending;
  if (!cb) throw new Error('animation loop stopped scheduling frames');
  pending = null;
  cb(clock);
}

function boot(opts) {
  pending = null;
  const events = [];
  const sim = sandbox.CraneSim.create(canvas, Object.assign({ onEvent: (e) => events.push(e) }, opts));
  tick(); tick();
  return { sim, events };
}

const started = boot({ seed: 20261207 });
const sim = started.sim;
const events = started.events;

const start = sim.getState();
if (start.claw.state !== 'idle') throw new Error('claw did not start idle');
if (start.prizes.length < 8) throw new Error('prize pile was not seeded');
if (sim.rig.xy_speed !== 16 || sim.rig.z_speed !== 8 || sim.rig.xy_accel !== 32) {
  throw new Error('gantry limits drifted from docs/BUILD.md §4');
}
if (sim.rig.jaw_force !== 7 || sim.rig.jaw_force_max !== 9 || sim.rig.jaw_open !== 4.5) {
  throw new Error('jaw limits drifted from docs/BUILD.md §4');
}
if (sim.rig.loop_hz !== 100) throw new Error('control loop is not 100 Hz');

let maxVx = 0, maxVz = 0, maxDv = 0;
let wins = 0;

// Empty bed first: a drop where the jaw envelope holds nothing is no_contact.
{
  const t = sim.moveTo(0.8);
  let n = 0;
  while (Math.abs(sim.getState().claw.x_in - t) > 0.04 && n++ < 900) tick();
  sim.drop();
  n = 0;
  while (sim.getState().claw.state === 'idle' && n++ < 60) tick();
  n = 0;
  while (sim.getState().claw.state !== 'idle' && n++ < 1500) tick();
  if (!sim.episodes().some((e) => e.outcome === 'no_contact')) {
    throw new Error('an empty jaw envelope was not labeled no_contact');
  }
  if (sim.stats().plays !== 1) throw new Error('the empty drop did not count as a play');
}

const creditsBefore = sim.stats().credits;

for (let round = 0; round < 6; round++) {
  const s = sim.getState();
  const prize = s.prizes.slice().sort((a, b) => a.x_in - b.x_in)[round % s.prizes.length];
  const target = sim.moveTo(prize.x_in);

  let guard = 0;
  let prevV = sim.getState().claw.vx;
  while (guard++ < 900) {
    const c = sim.getState().claw;
    maxVx = Math.max(maxVx, Math.abs(c.vx));
    maxDv = Math.max(maxDv, Math.abs(c.vx - prevV));
    prevV = c.vx;
    if (Math.abs(c.x_in - target) < 0.03 && Math.abs(c.vx) < 0.12) break;
    tick();
  }
  if (guard >= 900) throw new Error('gantry never reached the drop point');

  const playsBefore = sim.stats().plays;
  if (!sim.drop()) throw new Error('drop was refused at a settled gantry');
  if (sim.stats().plays !== playsBefore) throw new Error('credit was charged before the command arrived');
  let wait = 0;
  while (sim.stats().plays === playsBefore && wait++ < 60) tick();
  if (sim.stats().plays !== playsBefore + 1) throw new Error('drop command never arrived');
  if (sim.stats().credits !== creditsBefore - (round + 1)) throw new Error('credits did not debit per play');

  wait = 0;
  while (sim.getState().claw.state !== 'idle' && wait++ < 1500) {
    const c = sim.getState().claw;
    maxVx = Math.max(maxVx, Math.abs(c.vx));
    maxVz = Math.max(maxVz, Math.abs(c.vz));
    tick();
  }
  if (sim.getState().claw.state !== 'idle') throw new Error('play did not return to idle');
}

const stats = sim.stats();
const outcomes = events.filter((e) => e.type === 'outcome');
wins = outcomes.filter((o) => o.win).length;

if (stats.plays !== 7) throw new Error('expected 7 plays, got ' + stats.plays);
if (outcomes.length !== 7) throw new Error('expected 7 labeled outcomes, got ' + outcomes.length);
if (!outcomes.every((o) => o.episodes === 3)) throw new Error('outcome did not carry 3 episodes');
if (wins < 1) throw new Error('no aligned drop ever succeeded across 6 attempts');

// Motion limits. One tick is one 100 Hz step, so Δv cannot exceed 32 × 0.01.
if (maxVx > 16 * 1.01) throw new Error('X exceeded the 16 in/s belt speed: ' + maxVx.toFixed(2));
if (maxVz > 8 * 1.01) throw new Error('Z exceeded the 8 in/s lead screw speed: ' + maxVz.toFixed(2));
if (maxDv > 32 * 0.01 + 0.001) throw new Error('velocity changed faster than 32 in/s²: ' + maxDv.toFixed(3));

// The grip model has to respond to real load, not a random die.
const model = sandbox.CraneSim.model;
const base = { mass: 0.66, mu: 0.55, width: 1.9, offset: 0, load: 0.66 };
const centered = model.grip(base).margin;
const offAxis = model.grip(Object.assign({}, base, { offset: 0.95 })).margin;
const heavy = model.grip(Object.assign({}, base, { mass: 1.3, load: 1.3 })).margin;
const overloaded = model.grip(Object.assign({}, base, { load: 0.66 + 13 })).margin;
// The drop fill is a catalog: eight valuable prizes, each with the retail,
// material, grip width, mass and sponsor surface the page prints.
const fill = sandbox.CraneSim.model.classes;
if (fill.length !== 8) throw new Error('drop fill is not eight items: ' + fill.length);
for (const c of fill) {
  if (!(c.mass > 0 && c.width > 0 && c.width <= sim.rig.jaw_open)) throw new Error('fill item does not fit the jaw: ' + c.id);
  if (!c.data || !c.material || !c.brand) throw new Error('fill item is missing its catalog fields: ' + c.id);
  if (!(c.value > 0)) throw new Error('fill item has no retail value: ' + c.id);
}
if (new Set(fill.map((c) => c.id)).size !== fill.length) throw new Error('fill has duplicate ids');

// Contact geometry: a rounded case peels sooner than a flat back at the same
// load, a padded case sinks into the pads, and a smooth dense bar bottoms the
// pads out well below the commanded force.
const flat = model.grip({ mass: 1.2, mu: 0.45, width: 3, offset: 0, load: 1.2, shape: 'phone' }).cap;
const roundFace = model.grip({ mass: 1.2, mu: 0.45, width: 3, offset: 0, load: 1.2, shape: 'buds' }).cap;
if (!(roundFace < flat)) throw new Error('a round prize grips as well as a flat one');
const padded = model.grip({ mass: 0.13, mu: 0.24, width: 2.2, shape: 'buds' });
if (!(padded.soft >= 0.04)) throw new Error('the earbuds case does not deform under the pads');
const bar = model.grip({ mass: 0.07, mu: 0.2, width: 1.6, load: 0.07, shape: 'bar' });
if (!(bar.clamp <= 1)) throw new Error('a dense gold bar is modeled as a soft grip');

// The squeeze is a ramp: the same grasp can be lost at 3 lbf and held at 7.
const phone = { mass: 0.47, mu: 0.3, width: 3, shape: 'phone', load: 1.6, offset: 0 };
if (!(model.grip(phone, 3).margin < 1 && model.grip(phone, 7).margin > 1)) {
  throw new Error('the squeeze ramp does not decide a marginal grasp');
}

if (!(offAxis < centered)) throw new Error('grip margin does not fall when the prize is off the jaw axis');
if (!(heavy < centered)) throw new Error('grip margin does not fall with prize mass');
if (!(overloaded < 1)) throw new Error('13 lbf of external load still reports a hold');

// The episode has to be a record the rig's writer could have produced.
const episodes = sim.episodes();
if (episodes.length !== 7) throw new Error('expected 7 episodes, got ' + episodes.length);
const labels = new Set(['delivered', 'slipped', 'missed', 'no_contact', 'aborted']);
for (const rec of episodes) {
  if (rec.schema !== 'crane.episode/0.1') throw new Error('episode is not schema 0.1');
  if (rec.rig.id !== 'sim01') throw new Error('simulated episode does not identify itself as sim01');
  if (!labels.has(rec.outcome)) throw new Error('outcome outside the DATA.md set: ' + rec.outcome);
  if (!Array.isArray(rec.state) || rec.state.length < 3) throw new Error('episode carries no state trace');
  for (let i = 1; i < rec.state.length; i++) {
    if (rec.state[i].t_ms < rec.state[i - 1].t_ms) throw new Error('state trace runs backwards');
  }
  if (rec.action.latency_ms !== 118) throw new Error('action does not record the command path');
  if (rec.frames !== null || !rec.frames_reason) throw new Error('simulated episode claims camera frames');
  if (rec.quality.licensable !== false) throw new Error('simulated episode is marked licensable');
  if (!(rec.force.peak <= 7)) throw new Error('jaw force peak exceeded the 7 lbf ceiling: ' + rec.force.peak);
  if (!rec.episode_id.startsWith('sim01-')) throw new Error('episode id does not carry the sim rig prefix');
}

// E-stop: latches, refuses play, aborts the episode, and the aborted record is
// excluded rather than labeled a success.
sim.moveTo(15);
let g = 0;
while (Math.abs(sim.getState().claw.x_in - 15) > 0.04 && g++ < 900) tick();
const before = sim.stats().plays;
sim.drop();
g = 0;
while (sim.stats().plays === before && g++ < 60) tick();
if (!sim.estop()) throw new Error('e-stop did not latch');
if (sim.drop() !== false) throw new Error('a latched e-stop still accepted a play');
const aborted = sim.episodes().filter((e) => e.outcome === 'aborted');
if (!aborted.length) throw new Error('aborted play produced no excluded episode');
if (aborted[0].quality.licensable !== false) throw new Error('aborted episode is marked licensable');
sim.estop();
if (sim.faulted()) throw new Error('e-stop did not clear');

// Autopilot must drive the machine without throwing or sitting still.
const aiBefore = sim.stats().plays;
sim.setAI(true);
g = 0;
while (sim.stats().plays === aiBefore && g++ < 4000) tick();
if (sim.stats().plays === aiBefore) throw new Error('AI autopilot never took a play');
sim.setAI(false);
if (!sim.stats().version.startsWith('v0.')) throw new Error('policy version missing');

sim.destroy();

// Same seed, same pile: a record you cannot reproduce is not a dataset.
function fingerprint(seed) {
  const b = boot({ seed });
  b.sim.moveTo(19);
  for (let i = 0; i < 240; i++) tick();
  const f = b.sim.getState().prizes
    .map((p) => Math.round(p.x_in * 100) + ':' + Math.round(p.z_in * 100))
    .join(',');
  b.sim.destroy();
  return f;
}
if (fingerprint(4242) !== fingerprint(4242)) throw new Error('same seed produced a different pile');

console.log('rig model: ' + stats.plays + ' plays, ' + wins + ' delivered, ' +
  episodes.length + ' episodes, ' + Math.max(maxVx, maxVz).toFixed(1) + ' in/s peak — ok');
