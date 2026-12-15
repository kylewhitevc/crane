# Source notes — what this repo inherited

CRANE is a standalone repository, outside the Startup Index projects. Before it
was written, the public and private repositories under `kylewhitevc` were read
for conventions, not copied for code. This file records what was adopted, so a
reader can tell inheritance from invention.

Read on 5 December 2026: `startup-index`, `startup-index-models`,
`startup-ecosystem`, `kylewhitevc` (profile), `lazarus-labs`, `steel-and-soil`.
Not read: the other private repositories listed on the account.

## startup-index

**Adopted**

- **"Unmeasured is not zero."** A missing signal is `null` with a reason, never
  a zero. In CRANE this becomes: a missing force trace is null-flagged, not
  trained on; a pre-revenue line is absent, not $0 with a growth chart.
- **Publish the method, not just the number.** The score had weights and a
  methodology document. CRANE has `MODEL.md` with every input and formula.
- **Synthetic data is stamped.** Their fixtures are labeled `SAMPLE DATA`
  everywhere they appear. CRANE labels every assumption "assumption" and has a
  "what does not exist yet" section on the landing page.
- **A deploy check that refuses bad data.** Their `deploy/check.js` blocks a
  build made from fixtures. CRANE's `npm test` checks links, syntax and the
  arithmetic that appears in the copy.
- **Static site, no dependencies.** Node scripts, plain HTML, a tiny static
  server. CRANE follows this: no framework, no build step, no CDN.

**Not adopted**

- Their MIT/CC BY split for an open dataset. CRANE's code is MIT; its investor
  documents are confidential and its future data licenses are commercial.

## startup-index-models

**Adopted**

- **Provenance on every record.** The model lab gates every corpus file on a
  source URL and refuses records without one. CRANE's episode schema carries
  rig, build, calibration and restock batch on every record.
- **A gate before a release, not after.** Their eval gate is a table a release
  must pass. CRANE's rig acceptance tests are pass/fail numbers, not adjectives.
- **Isolation rules in one line each.** Private repo, private weights, no key in
  a file, nothing published or spent without an owner's yes.
- **The expert-seat pattern.** Each seat owns one thing and escalates a named
  decision. CRANE's open hires are written the same way: controls owns uptime,
  ML owns the policy and the datasheet.
- **The agent handoff file.** Context in five lines, non-negotiables, next unit,
  a report of cause / change / proof / risk / next. That is `AGENTS.md` here.
- **Frontend-design anti-slop.** The house standard rejects the warm-cream
  generated-page ground, the centered gradient hero and the card grid as default
  taste. CRANE uses a graphite ground, one amber signal, hairlines and an
  asymmetric first screen.

**Not adopted**

- Their model-training pipeline. CRANE has no adapter to train yet, and a policy
  trained on 200 demo plays would be theater.

## startup-ecosystem

**Adopted**

- **One repository, one earn, one proof.** Their `projects.json` names what each
  project earns and how it proves a ship. CRANE's proof is `npm test`; its earn
  is a paid play and, later, a licensed episode.
- **A knowledge map instead of scattered notes.** This project keeps its
  decisions in `docs/` and its agent context in `AGENTS.md`.

## kylewhitevc (profile)

**Adopted**

- Positioning: physical AI for the machines American industry already runs.
  CRANE is that thesis moved into a consumer machine that collects data.
- Voice: short sentences, specific numbers, an explicit limitations section.
- Contact and location: Youngstown, Ohio; the public email on the profile.

## lazarus-labs

**Adopted**

- **A run order that does not need a prompt.** Their `RUN.md` is a standing
  order. `AGENTS.md` here carries the equivalent.
- **Agents report; the owner signs.** No spend, publish or send without a yes.

## steel-and-soil

**Adopted**

- **Static site as the published artifact.** Plain HTML and CSS in the repo,
  served directly. No build pipeline to rot.
- **A visible point of view.** Their site reads like a place, not a template.
  CRANE reads like a machine room.

## What is original

The claw rig concept, the grip/slip simulator, the episode schema, the unit
model, the investor room and all copy in this repository are original work for
this project. No code was copied from the source repositories.
