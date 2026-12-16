# CRANE

**Remote claw rigs whose players fund contact-rich manipulation data.**

A claw machine is a manipulation task with a coin slot: a gripper, a pile of
unknown objects, gravity, a mechanical success label, and a public that pays to
operate it. CRANE instruments the rig, streams the play, and licenses the
resulting episodes to teams training robot policies.

This repository is the standalone project: the playable simulation, the public
site, the investor room and the data room. It is not part of Startup Index.

## State

| | |
| --- | --- |
| Stage | Pre-seed, pre-revenue, pre-rig |
| Rigs built | 0 |
| Paid plays | 0 |
| Episodes collected | 0 |
| Data buyers signed | 0 |
| Working today | Browser simulation, first-rig list (static, no payment), collectables drop room, partner application, rig-0 build book, unit model, three-year plan, episode schema, risk memo, IP screen |
| Site | Static, no dependencies, no build step |

The landing page says the same thing on its "what is real / what is not" section.
Unmeasured is not zero.

## The loop

```
player pays ──► remote claw play ──► prize dispensed?
                                          │
                       ┌──────────────────┴──────────────────┐
                       ▼                                     ▼
                 success label                          failure label
                       └──────────────┬──────────────────────┘
                                      ▼
                        3 contact-rich episodes
                                      ▼
                     grasp policy improves (assist)
                                      ▼
                     longer sessions, more plays
                                      ▼
                          more labeled episodes
```

Coin-op pays for collection. The data is the asset. The machine gets better at
the one thing robot arms are still bad at.

## Repository map

```
index.html            Landing page + playable simulated rig
play/                 First-rig offer and list (static, no payment)
collect/              Live collectables drop room (demo, no payment)
partners/             Creator, venue and brand application
investor/             Investor room (thesis, model, market, moat, plan, risks, ask)
docs/                 Data room: model, build book, plan, schema, risk, IP, partner terms
assets/claw.js        Rig model: inch frame, gantry and jaw limits, grip model, episodes
assets/site.js        Demo controls, stats, telemetry log, episode export
assets/play.js        First-rig list: local validation and mailto builder
assets/play.css       First-rig page styles
assets/investor.js    Interactive per-rig unit-economics calculator
assets/collect.js     Collectables model and drop-room UI
assets/partners.js    Static partner application, code and mailto builder
assets/img/           Concept renders: rig, gripper, venue, shelf
assets/site.css       Design system
tools/serve.mjs       Zero-dependency static server
test/check.mjs        Links, syntax, copy arithmetic, plan, partner terms, HTML balance
```

## Run

Node 20+. Nothing to install.

```bash
npm run serve        # http://localhost:4173
npm test             # the proof
```

`npm run serve` binds `0.0.0.0:4173` so it also works from a VM preview.
Open `/` for the rig and `/investor/` for the room.

## Proof

`npm test` checks, not claims:

- every internal `href` and `src` resolves to a file (or a directory index);
- every browser script parses;
- every element id used by `site.js` exists in the page;
- `<div>`, `<section>`, `<table>`, `<tr>` and `<main>` tags balance;
- the unit economics in the copy match the formulas in `docs/MODEL.md`:
  $1.60 gross profit per $2 play, $192 per rig-day, 115-day payback,
  $87,600 annual revenue per rig, $829k annual gross profit at 12 rigs;
- the three-year table in `docs/PLAN.md` recomputes from its inputs, including
  the $956,640 year-one cash need and the 38 and 70 rig additions in years two
  and three;
- the partner terms agree with the model: $0.24 of creator share a play, $1,440
  a month to a venue at the 25% midpoint, $1,152 as the 20% payout ceiling;
- the rig model holds the machine's limits: 16 and 8 in/s, 32 in/s²,
  a 7 lbf jaw ceiling, a 118 ms command path and a 100 Hz loop, each asserted
  against `docs/BUILD.md`;
- every play it records is a `crane.episode/0.1` record with one of the five
  `docs/DATA.md` outcome labels, a 30 Hz state trace and `licensable: false`;
- one seed reproduces one pile, so a captured play can be replayed exactly;
- the partner form is a real static flow, with no hidden POST endpoint;
- the first-rig list builds an email request in the browser, keeps a local draft
  and takes no payment;
- the four concept renders exist and stay under 250 KB each.

It does not test the physics feel, the investor's judgment, or a machine that
does not exist. Those are named as limitations, not covered by a green check.

## Deploy

Static site, published from the repository root with GitHub Pages
(`main` / `/`, `.nojekyll` included). No build step, no server, no secrets.

## Visibility

This repository is public because GitHub Pages serves the site from it on the
free plan. The investor room and data room carry `noindex` and `robots.txt`
disallows crawling, but that is not access control: every document here is
readable by anyone with the URL. Do not add personal data, a cap table, customer
records or a legal opinion to this repository. When the room needs a real gate,
move it to a host with authentication and keep this repo as the marketing site.

## Design and engineering rules inherited

See `docs/PRIOR.md` for the specific practices taken from the other
`kylewhitevc` repositories — "unmeasured is not zero", provenance on every
record, a gate before a release, a handoff file an agent can pick up cold, and
the house anti-slop design standard.

## Collaborators and agent access

See `COLLABORATORS.md`. The repository owner is `@kylewhitevc`. An AI agent
cannot hold a GitHub account or accept a collaborator invitation; the agent that
built this works through the owner's connected GitHub integration and is
credited in that file rather than added as an account.

## License

Code (`assets/`, `test/`, `tools/`) is MIT. Documents and copy (`docs/`,
`index.html`, `investor/`) are confidential investor material and are not for
redistribution. See `LICENSE`.

## Limits

- The landing-page rig is a model of the machine, not the machine: one
  horizontal axis, no cameras, no load cell, and grip coefficients tuned to the
  documented failure modes rather than measured on a jaw. It is enough to
  exercise the play state machine, the recorder and the validator, not to
  predict a real jaw.
- The view is a free camera around the cabinet: drag to orbit, wheel to zoom,
  double-click to reset. The cabinet, bed, gantry, gripper and prizes are drawn
  in inches and lit in 3D, so you can stand anywhere around it. The machine's
  second horizontal axis is not simulated: the gripper's depth follows the
  render lane of the prize it is working, which is a projection of the two-axis
  model, not a modeled Y coordinate.
- The grip is a close, not a coin flip: the pads travel until they meet the
  item, force ramps to the 7 lbf ceiling over 140 ms, and each material has a
  usable clamp it can transmit before the pads bottom out (about 0.9 lbf on a
  gold bar, 3.2 on a phone). Under a friction margin of about 1.2 the contact creeps,
  so a prize walks down the grip face and either re-seats or falls. The clamp
  ceilings and creep rate are tuned, not measured on a jaw.
- Its pile is easier than a paid play. An aimed, unoccluded grasp holds roughly
  four times in five against the simulation's own aim; the model's 9% is a
  payout setting on the prize mix, not the gripper's success rate.
- The drop fill is eight valuable prizes, defined once in `assets/claw.js`,
  drawn by the cabinet's painter and printed on the landing page from that list.
  Their masses, widths and retail values are catalog figures the model runs
  on, not measurements of a shipment or a prize-pool quote.
- The render places prizes in three depth lanes so the 36 × 28 in bed reads as
  a bed. That is a projection: the model has one horizontal axis and every
  record still carries `y_in: 0`.
- The model's data price, win rate and utilization are assumptions. No paid
  pilot has priced an episode.
- No legal opinion exists on skill-vs-chance in Ohio. Paid play does not ship
  before one does.
- The rig BOM is an estimate from commodity part pricing, not a quote. `docs/BUILD.md`
  carries the full line items and a total of $22,000; no supplier has quoted it.
- The images on the site are renders from the design, not photographs of a
  machine. The captions say so.
- A provisional partner code is minted in the browser and is inactive. Nothing
  on `/partners/` takes a payment, reserves a machine or sends an application
  without the applicant sending the email.
- The first-rig list at `/play/` is an email request, not a booking system. The
  page stores a draft only in the visitor's browser and opens their email app;
  it does not keep a list on a server and it takes no payment.
