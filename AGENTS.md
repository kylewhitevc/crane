# Agent handoff: CRANE

You are picking this up cold. Read this file, then `README.md`, then
`docs/MODEL.md` and `docs/PILOT.md`. Do not start from memory of another project.

## Context in five lines

- What: remote claw rigs that fund contact-rich manipulation data.
- State: pre-seed, pre-revenue, pre-rig. A working browser simulation, a
  collectables drop room, a partner application and a costed rig design exist;
  no machine, no paid play, no data buyer, no approved partner.
- First unit: build rig 0 to the acceptance tests in `docs/PILOT.md`.
- Proof: `npm test` (links, syntax, ids, HTML balance, copy arithmetic), plus
  the rig's own uptime and latency gates when hardware exists.
- Rule: unmeasured is not zero, and an assumption is labeled as an assumption.

## What is real

- `assets/claw.js`: a rig model of the claw. Inch and pound-force frame, 16/8
  in/s and 32 in/s² from `docs/BUILD.md`, a 4.5 in jaw with a 7 lbf ceiling, a 100 Hz
  fixed loop, a 118 ms command path, a jaw close with a squeeze ramp, a per-
  material clamp ceiling and a creep-then-slip hold model, the
  five `docs/DATA.md` outcome labels, a latchable e-stop, and one
  `crane.episode/0.1` record per play with a JSON export (`rig.id = sim01`).
  A seed reproduces a pile. It draws a 3D cabinet in inches with a free camera
  (drag to orbit, wheel to zoom, double-click to reset); the second horizontal
  axis is a render lane, not a modeled coordinate.
- `assets/investor.js`: the per-rig model, derived only from its inputs.
- `assets/collect.js`: the collectables model (rarity, slip, serials, vault).
- `assets/partners.js`: the static partner application. It mints a provisional
  code and a mailto; it does not send, store or approve anything.
- `assets/play.js`: the static first-rig list. It validates in the browser,
  builds a mailto and keeps a local draft; it takes no payment and sends
  nothing.
- `docs/`: model, build book, three-year plan, pilot plan, episode schema, risk
  memo, IP posture, partner terms, source notes, BD target list.
- The site is static: no framework, no build, no dependencies, no network calls.

## What is not real

- Any live rig, paid play, revenue, signed venue or data buyer.
- Any first-rig list entry held on a server. The page only opens the visitor's
  email app.
- The rig model's grip and prize coefficients. They are tuned to the documented
  failure modes, not measured on a jaw; there is one horizontal axis, no camera
  and no load cell, and the sim's grasp rate is not the machine's 9% payout.
- The data price, win rate and utilization in the model. All assumptions.

## Non-negotiables

- No number in copy without a formula or a label. Do not invent traction.
- No paid play before a written Ohio skill-vs-chance opinion.
- No data sale before the consent and retention framework in `docs/DATA.md`.
- No player imagery, audio or biometrics. Cabinet cameras only.
- No key, token or customer record in this repository.
- No spend, publish, deploy, email or form submission without Kyle's yes.
- Push code. Commit every change that passes `npm test` and push it to
  `kylewhitevc/crane` before the turn ends, private or not. Kyle asked for this
  so work is never only on one machine. A hosted preview, a page deploy or a
  public announcement still needs a yes.
- No partner, creator, venue or brand sets win rate, claw strength, grip force or
  payout. A partner picks from a fixed menu; the odds are not negotiable.
- No further enabling IP detail goes public before a filing. Read `docs/IP.md`
  and run the novelty gate before publishing a mechanism.
- Keep the site dependency-free. Do not add a framework or a CDN.

## The next unit of work

Before partner outreach, build demand with the static first-rig list at `/play/`;
`docs/BD.md` is paused until the list has names and rig 0 has a playable date.

Two tracks, in order:

1. **Hire the controls engineer.** The rig plan is the job description; the
   acceptance tests are the interview.
2. **Build rig 0.** Twelve weeks per `docs/PILOT.md`. Definition of done: 200
   consecutive cycles, 95% uptime over 72 hours, p95 latency under 150 ms, and
   a chute sensor that agrees with the operator log on 99% of plays.

A deck is not done. A machine that runs is done.

## Where the work lives

- `index.html`, `collect/`, `partners/`, `assets/`: public site, simulation,
  drop room and partner application.
- `investor/`: investor room. Confidential; `noindex`.
- `docs/`: data room. If a claim changes, the doc and `npm test` change with it.
  `docs/BUILD.md` is the detailed build; `docs/PILOT.md` is the schedule and
  should point at it rather than drift.
- `test/check.mjs`: the gate. Add a check when you add a claim.

## Report

Cause, change, proof, risk, next. One screen. No plans.
