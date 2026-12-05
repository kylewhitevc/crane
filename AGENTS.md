# Agent handoff: CRANE

You are picking this up cold. Read this file, then `README.md`, then
`docs/MODEL.md` and `docs/PILOT.md`. Do not start from memory of another project.

## Context in five lines

- What: remote claw rigs that fund contact-rich manipulation data.
- State: pre-seed, pre-revenue, pre-rig. A working browser simulation and a
  costed rig design exist; no machine, no paid play, no data buyer.
- First unit: build rig 0 to the acceptance tests in `docs/PILOT.md`.
- Proof: `npm test` (links, syntax, ids, HTML balance, copy arithmetic), plus
  the rig's own uptime and latency gates when hardware exists.
- Rule: unmeasured is not zero, and an assumption is labeled as an assumption.

## What is real

- `assets/claw.js`: a 2D claw simulator with grip scoring, slip probability,
  a bandit-style target policy and local persistence.
- `assets/investor.js`: the per-rig model, derived only from its inputs.
- `docs/`: model, rig plan, episode schema, risk memo, source notes.
- The site is static: no framework, no build, no dependencies, no network calls.

## What is not real

- Any live rig, paid play, revenue, signed venue or data buyer.
- The simulator's physics. It is tuned to teach the loop, not to predict a jaw.
- The data price, win rate and utilization in the model. All assumptions.

## Non-negotiables

- No number in copy without a formula or a label. Do not invent traction.
- No paid play before a written Ohio skill-vs-chance opinion.
- No data sale before the consent and retention framework in `docs/DATA.md`.
- No player imagery, audio or biometrics. Cabinet cameras only.
- No key, token or customer record in this repository.
- No spend, publish, deploy or email without Kyle's yes.
- Keep the site dependency-free. Do not add a framework or a CDN.

## The next unit of work

Two tracks, in order:

1. **Hire the controls engineer.** The rig plan is the job description; the
   acceptance tests are the interview.
2. **Build rig 0.** Twelve weeks per `docs/PILOT.md`. Definition of done: 200
   consecutive cycles, 95% uptime over 72 hours, p95 latency under 150 ms, and
   a chute sensor that agrees with the operator log on 99% of plays.

A deck is not done. A machine that runs is done.

## Where the work lives

- `index.html`, `assets/`: public site and simulation.
- `investor/`: investor room. Confidential; `noindex`.
- `docs/`: data room. If a claim changes, the doc and `npm test` change with it.
- `test/check.mjs`: the gate. Add a check when you add a claim.

## Report

Cause, change, proof, risk, next. One screen. No plans.
