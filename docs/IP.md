# Intellectual property

Status: screened, unfiled · 6 December 2026
No patent application has been filed. No attorney has been engaged. This page is
not legal advice, and it is deliberately not a description of an invention.

## The posture

The moat is not a patent. It is a route of instrumented machines, a prize supply
chain, and a growing pile of outcome-labeled episodes that only exists because
people paid to play. A patent is a hedge against a well-funded copy, not the
reason the company works.

That said, the mechanisms here were screened properly rather than assumed to be
unprotectable. The result is uncomfortable and worth stating on a public page:

1. The broad ideas are already in the prior art.
2. Most of CRANE's own detail is already public, on this site.
3. A public disclosure before filing is a novelty event in most jurisdictions.

## What was screened

Seven areas, at the level of a category rather than a mechanism:

| Area | Public today? | Where it is disclosed |
| --- | --- | --- |
| Labeling a grasp by whether the prize reached the chute | Yes | `index.html` §03, `docs/DATA.md` |
| Pairing a jaw force trace with that mechanical label | Yes | `index.html` §03, `investor/` §04 |
| A paid play that funds the collection of its own episode | Yes | `index.html` §04, `investor/` §01 |
| An assist policy that is barred from changing the payout table | Yes, in principle | `investor/` §03, `docs/RISK.md` §1 |
| A collectable whose rarity sets how hard it is to hold | Yes | `assets/collect.js`, `collect/` |
| Creator attribution on remote pulls, paid in item or credit | Yes | `investor/` §08 |
| A remote queue with a latency budget | Yes | `index.html` §02, `docs/PILOT.md` |

The part that is not public is a design rather than a build: how the assist cap
would be held in the control plane, and how a policy release would be gated
against a fixed payout schedule. Nothing on this site describes that
arrangement, because nothing has built it. It stays unpublished until a filing
exists.

## Prior art, spot-checked

A short check was enough to find close references, which is why the broad claims
should be treated as dead:

- **US20180096559A1**, machine learning controller for prize dispensing
  machines: monitors the force needed to hold a prize and stores the force
  recorded just before the prize drops.
- **EP1832319B1**, grabbing device with gripping-force control: weighs the
  grabbed object and stores win statistics per attempt.
- **US20200306623A1**, claw machine control with prize-passage sensors and
  scoring.
- **DeepClaw**, an arcade claw machine used as an object-grasping platform for
  robot learning.
- **RoboTurk**, crowdsourced remote teleoperation used to collect a manipulation
  dataset at scale.

Anyone who tells you the category is open has not run the search.

## What this means for the site

- **The demo is a disclosure.** Publishing the simulator, the episode schema and
  the collectable model put those mechanisms on the record. In the United
  States a filing within one year of a disclosure is generally still possible.
  In most other jurisdictions there is no such grace period. Treat the site as a
  bar, not a placeholder.
- **No further enabling detail ships before a filing.** New pages, posts, decks
  and emails are checked against the novelty gate in the private patent-lab
  repository before they go out. A design that is not ready to publish is not
  published to look impressive.
- **The screen is private.** The candidate list, the claim sketches, the search
  strings and the kill criteria live in `patent-lab`, not here. This page names
  categories; it does not teach anyone how to build them.
- **One provisional is the near-term action.** The highest-value candidate, the
  control-plane separation that keeps a learned policy away from the payout
  table, is not yet public. It is recommended as a single provisional at the
  lab's per-filing cost, with attorney review before anything is sent.

## What CRANE will not do

- Claim a patent is filed when it is not.
- Publish a mechanism to win a launch, then discover the disclosure killed it.
- Patent a business model and call it a moat. The route and the episodes are the
  defensible assets; a method claim on creator payouts is not.
- Treat this page as freedom to operate. A clearance search is a separate piece
  of work, and it has not been done.

Regulatory and commercial risk sits in [docs/RISK.md](RISK.md). The private
screen, its prior-art strings and the filing order sit in `patent-lab`.
