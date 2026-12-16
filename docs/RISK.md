# Risk and regulatory memo

Status: draft for counsel · 5 December 2026
Not legal advice. This file lists what has to be answered before a paid play.

## 1. Skill vs chance

A claw machine sits on a spectrum that state law draws differently. The design
choices that push toward skill-weighted amusement:

- The player controls both axes and the drop; the machine does not choose.
- Grip strength is constant across plays and disclosed as such.
- The prize mix and the payout table are fixed per restock batch.
- Assist suggests a target; it does not execute the drop or change grip force.
- No cash payout, no progressive jackpot, and no "near miss" reel. The house
  fill does not display odds. A sponsor-funded valuable drop prints its prize
  schedule and odds before play, subject to counsel's review.

Open questions for Ohio counsel:

1. Does remote operation change the analysis versus a cabinet in a venue?
2. What prize-value cap applies, and does a shipped prize change it?
3. Is a per-play fee with a merchandise prize a sale of amusement or a wager?
4. What notices, age limits and record-keeping are required at the credit screen?
5. Do the answers differ for the two expansion states on the launch list?

No paid play ships before a written opinion. This is budgeted in the round and is
the first diligence item, not a footnote.

## 2. Payout and financial

| Risk | Why it matters | Mitigation |
| --- | --- | --- |
| Win rate drifts up | Prize cost eats the margin | Weekly measured win rate per batch; claw force fixed; prize mix rebalanced |
| Assist lifts completion too far | Better AI becomes a payout liability | Assist capped; payout table owned by ops, not the model |
| Utilization below plan | Payback stretches; route capex stranded | One rig before a fleet; partner venues before owned sites |
| Prize supply and shipping | Cost and delay | Local novelty wholesaler; standard classes; no fragile one-offs |
| Payment disputes | Small tickets attract chargebacks | Clear credit terms; session cap; processor with arcade experience |

## 3. Hardware and operations

- Gripper jam on irregular plush is the expected first failure. Design for a
  five-minute clearance by a non-engineer.
- Uptime gate: 95% over 72 hours before a second rig is ordered.
- Latency gate: p95 glass-to-glass under 150 ms on the pilot network.
- Spares on shelf: one gripper, one stepper driver, one camera, one load cell.
- E-stop and a physical disconnect that does not depend on the web app.

## 4. Privacy and data

- Cabinet cameras only; no player imagery or audio.
- Telemetry notice at the credit screen; retention published.
- No PII in episode records; deletion by ticket id.
- Buyer licenses are non-exclusive and do not include raw footage of people.
- A privacy complaint or a regulator letter pauses collection, not the site.

## 5. Commercial

- **Buyer concentration.** One lab can become most of the data revenue. Target
  three paying buyers before a fleet decision.
- **Price discovery.** $0.35/episode is an assumption. The first pilot is priced
  before a second rig is built.
- **Incumbent response.** An online claw operator can instrument a rig faster
  than a data vendor can build distribution. Speed and location contracts are
  the defense.
- **Data quality claim.** If episodes are not measurably better than teleop per
  dollar, the thesis fails. The datasheet and buyer audit exist to test that.

## 6. Key person

Single founder, no robotics engineer yet. The round funds hire #1. Until then,
the build plan depends on contract integration help and the founder's operating
experience. This is disclosed in the room rather than smoothed over.

## 7. Kill criteria

The company should stop or pivot if any of these is true at month nine:

- Rig 0 has not held 95% uptime over a 30-day window.
- A paid pilot prices episodes below $0.10, or no lab will run a paid pilot.
- Paid remote play cannot be offered lawfully in the first target state.
- Coin-op gross margin falls below 55% after measured prize and payment costs.

## 8. What this memo is not

It is not a legal opinion, a security audit, a privacy impact assessment or a
financial statement. It is the list of questions a serious investor should ask,
written down before they ask it.
