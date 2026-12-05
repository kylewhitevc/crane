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
| Working today | Browser simulation, rig-0 BOM, unit model, episode schema, risk memo |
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
investor/             Investor room (thesis, model, market, risks, ask)
docs/                 Data room: model, pilot plan, schema, risk, source notes
assets/claw.js        Claw simulator: physics, grip/slip model, AI policy
assets/site.js        Demo controls, stats, telemetry log
assets/investor.js    Interactive per-rig unit-economics calculator
assets/site.css       Design system
tools/serve.mjs       Zero-dependency static server
test/check.mjs        Links, syntax, copy arithmetic, HTML balance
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
  $87,600 annual revenue per rig, $829k annual gross profit at 12 rigs.

It does not test the physics feel, the investor's judgement, or a machine that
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

## Licence

Code (`assets/`, `test/`, `tools/`) is MIT. Documents and copy (`docs/`,
`index.html`, `investor/`) are confidential investor material and are not for
redistribution. See `LICENSE`.

## Limits

- The simulation on the landing page is a game, not the rig software. Its
  physics is tuned to teach the loop, not to predict a real gripper.
- The model's data price, win rate and utilization are assumptions. No paid
  pilot has priced an episode.
- No legal opinion exists on skill-vs-chance in Ohio. Paid play does not ship
  before one does.
- The rig BOM is an estimate from commodity part pricing, not a quote.
