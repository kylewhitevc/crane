# Build-out: rig 0 and the route

Status: design not frozen · 6 December 2026 · zero units built
Owner: Kyle White. Robotics lead: open seat.
Companions: `PILOT.md` (schedule), `MODEL.md` (unit economics), `DATA.md`
(episode schema), `RISK.md` (regulatory gates), `PLAN.md` (three years).

This is the document a contract integrator, a machinist or a hired controls
engineer would build from. It is not a quote and it is not a drawing set. Where a
number is an assumption it says so; where it is a target it says that too.

## 1. What rig 0 is

One instrumented claw machine in one Youngstown room. A remote player queues,
moves a three-axis gantry, and drops a two-finger gripper on a prize. The machine
records what the gripper saw, what it did, the force it applied, and whether the
prize crossed the chute plane. That is the product: a paid play that produces a
mechanically labeled grasp.

**What it is**

- A commodity-parts cabinet, 48 × 36 × 78 in, with a 36 × 28 in prize field.
- A teleop machine with a safety layer that does not depend on the web app.
- A sensor package: overhead RGB, wrist RGB, jaw load cell, chute photoelectric
  pair, gantry encoders.
- A recorder that writes one episode per play in the `DATA.md` schema and refuses
  to write an episode it cannot label.

**What it is not**

- A trained grasp foundation model. Assist comes after 10,000 episodes.
- A shippable product. No UL listing, no payment certification, no venue deal.
- A custom gripper. Commodity parallel jaw first; a custom jaw is an optimization.
- A fleet. One machine, one room, 30 days of uptime before a second unit.

**Definition of done:** all twelve acceptance tests in section 11 pass on one
machine, in one room, over a 30-day window, with a written Ohio opinion on file
before the first paid play.

## 2. System architecture

Five subsystems, one control loop, one recorder. The safety layer sits beside the
application, not inside it.

```
  browser player ──► session broker (cloud)
                     queue · auth · billing
                              │ WSS: commands, video, telemetry
                     ┌────────▼─────────────┐
                     │ on-rig controller    │
                     │ Jetson-class, Linux  │
                     │ ┌──────────────────┐ │◄── E-stop, door interlock,
                     │ │ safety supervisor│ │    encoder limits, watchdog
                     │ └────────┬─────────┘ │
                     │ ┌────────▼─────────┐ │
                     │ │ motion + jaw     │ │
                     │ │ fixed 100 Hz     │ │
                     │ └───┬──────────┬───┘ │
                     └─────┼──────────┼─────┘
                     RS485 │          │ GPIO
                  ┌────────▼───┐  ┌───▼──────────┐
                  │ gripper    │  │ stepper      │
                  │ + load cell│  │ drivers X/Y/Z│
                  └────────────┘  └──────────────┘
```

The broker never commands motion directly. It submits a target and a drop; the
controller validates it against limits and the safety state before moving. If the
network drops mid-play, the controller parks the gantry, aborts the session and
marks the play refunded. It does not finish the grab.

## 3. Bill of materials

Single-unit commodity pricing, estimated December 2026. No supplier has quoted
this. A batch of ten is assumed to reduce the motion and structure lines.

| Group | Contents | Cost |
| --- | --- | ---: |
| Motion | 3 stepper motors, drivers, belts, pulleys, linear rail, drag chain, homing switches | $3,400 |
| Gripper and force | Parallel jaw, servo, jaw plates, 220 lb load cell, HX711 amplifier, wiring | $1,830 |
| Structure and cabinet | Extrusion frame, sheet panels, tempered glass, door, hinges, lock, chute, prize bay | $4,900 |
| Vision | Overhead camera, wrist camera, lenses, mounts, USB cabling, LED lighting | $990 |
| Compute, network, power | Jetson-class controller, SSD, 5G router, UPS, 24 V supply, panel, breakers, E-stop | $2,330 |
| Initial prize inventory | Roughly 180 novelty units across four mass bands (house fill) | $1,800 |
| Assembly and finishing | Powder coat, machining, fasteners, labor at build | $3,600 |
| Software and calibration | Controller image, broker deploy, calibration fixtures, test time | $1,150 |
| Permits and contingency | Electrical inspection, signage, 8% contingency | $2,000 |
| **Total** | | **$22,000** |

The landing page states $22,000 and `MODEL.md` uses it for payback. If the BOM
moves, both move, and `npm test` catches the copy that drifts.

## 4. Mechanical

- **Frame.** 1.5 × 1.5 in aluminum extrusion, eight verticals, gusseted at the
  corners. 400 lb assembled. Four leveling feet, two locking casters for service.
- **Axes.** X and Y on belt drive at 16 in/s; Z on a lead screw at 8 in/s.
  Acceleration capped at 32 in/s², which is what keeps cable sway manageable.
- **Gripper.** Two parallel jaws, 0–4.5 in opening, 9 lbf closing force, software
  ceiling at 7 lbf. Serrated pads first; smooth pads are a restock option for
  soft goods on the house fill.
- **Prize field.** 36 × 28 in, 14 in deep pile, with a 12° slope toward the
  chute so a released prize has one direction to travel.
- **Chute.** 6 in opening with a flexible flap that stops a prize bouncing back
  into the field. Anti-bridging bar 3.5 in above the floor.
- **Service access.** Rear door with a keyed latch and an interlock that cuts
  motion. The prize bay pulls out on a drawer slide for restock.
- **Footprint.** 48 × 36 in, 24 in rear clearance, 78 in height.

## 5. Electrical

| Circuit | Rating | Notes |
| --- | --- | --- |
| Mains inlet | 120 V, 15 A dedicated | Locking IEC, own breaker at the venue |
| Logic supply | 24 V, 10 A | Mean-well class, fused per rail |
| Stepper drives | 24–48 V | One per axis, common enable line |
| Gripper servo | 24 V | Separate fuse, current-limited |
| Cameras | 5 V, powered hub | Ferrite on each cable |
| E-stop | Normally closed, dual channel | Cuts drive enable, not logic |
| Door interlock | Normally closed | Cuts drive enable and lights a fault |
| UPS | 300 VA | Parks the gantry on mains loss |

The E-stop and interlock are wired in series into the drive enable, independent of
the controller. No remote command, firmware update or broker message can close
that circuit. This is the one part of the machine that is not software-defined.

## 6. Compute, network and latency

The controller runs a fixed 100 Hz loop. Cameras capture at 30 fps, timestamped at
exposure. The broker relays commands and an H.264 stream. Glass-to-glass target is
under 150 ms p95; the budget below sums to 138 ms and leaves 12 ms of headroom.

| Leg | Budget | Measured? |
| --- | ---: | --- |
| Camera exposure | 8 ms | To measure |
| Capture and encode | 12 ms | To measure |
| Venue uplink | 28 ms | Assumption |
| Jitter buffer | 35 ms | Assumption |
| Player decode | 14 ms | To measure |
| Player render | 6 ms | To measure |
| Input event | 4 ms | To measure |
| Command downlink | 9 ms | Assumption |
| Broker to controller | 16 ms | To measure |
| Motion start | 6 ms | To measure |
| **Total** | **138 ms** | 12 ms under the gate |

Every network leg is an assumption until a week of packet captures at the venue
exists. If p95 network latency exceeds 80 ms, the room needs fiber before the
cabinet ships.

## 7. Software

Processes on the controller, in priority order:

1. **Safety supervisor.** Separate process, own watchdog, reads E-stop, door,
   encoder limits and loop overrun. Can disable drives but cannot be disabled by
   the application.
2. **Motion and jaw loop.** 100 Hz. Consumes a validated target, runs trapezoidal
   profiles, reads encoders and load cell, enforces the 30 N jaw ceiling.
3. **Session agent.** Holds the current play, its state, and the command channel.
4. **Capture.** Two camera streams, timestamped, buffered to disk.
5. **Episode writer.** Assembles the record, validates required fields, writes it
   to the local queue, and marks it for upload.

A paid play is a state machine:

```
IDLE → ARMED → MOVING → DESCEND → CLOSE → LIFT → OVER_CHUTE → RELEASE → SCORED
                                  │                 │
                                  └── slip → RETRY? └── missed → SCORED
```

Any state can transition to `ABORTED` on a safety fault, a timeout, or a lost
broker. `ABORTED` refunds the play and never writes a success label. The chute
sensor and the operator log are compared at end of shift; a disagreement
quarantines the episode instead of training on it.

The browser rig model in `assets/claw.js` runs this same state machine and
writes the same record shape (`rig.id = sim01`), so the episode writer and its
validator can be tested before the cabinet exists.

## 8. Calibration and commissioning

| Step | Method | Pass condition |
| --- | --- | --- |
| Homing | Slow seek to each limit, store zero | Repeatable within 0.01 in |
| Steps/in | 20 in commanded move, dial indicator | Within 0.1% on X and Y |
| Jaw force | Load cell against a certified scale at 3 points | Within 5% at 2, 5, 7 lbf |
| Camera intrinsics | Printed checkerboard, 20 frames | Reprojection error under 0.5 px |
| Extrinsics | Overhead-to-wrist hand-eye routine | Under 0.08 in at the prize plane |
| Chute sensor | 50 manual drops, 50 manual misses | 100% agreement |
| Burn-in | 200 consecutive cycles | No fault, no missed label |

## 9. Venue install

- Site survey: floor level, outlet circuit, network path, ceiling height, lighting.
- Power: dedicated 15 A circuit, no shared compressor or fridge.
- Network: ethernet preferred; 5G accepted if the packet capture passes.
- Lighting: no direct downlight into the glass; the cabinet has its own LEDs.
- Payment: cashless only, QR at the cabinet, no cash box in the machine.
- Security: keyed rear door, tamper switch, cabinet bolted to the floor plate.
- Insurance: machine and public liability, named on the install agreement.
- Metering: plays and revenue reported from the broker, reconciled monthly with
  the venue share statement.

## 10. Restock and prize operations

Two fills use the same cabinet. Do not mix their economics.

**House fill.** Paid from the $2.00 play, at a $2.40 average prize cost. At
3,600 plays a month and a 9% win rate, 324 prizes leave the cabinet a month. A
200-unit load lasts about 18.5 days, so restock is twice a month.

- **Prize mix.** Four mass bands, $1.20 to $4.60 landed cost, weighted to $2.40
  average. The mix is the curriculum: heavier and off-center objects create the
  failure modes a policy is missing.
- **Serialized collectables.** Capsules carry a serial and a rarity class. The
  class sets mass and surface, so a grail is physically harder to hold. The
  serial record is written at load time and matched to the dispensed prize.
  This is the collectables room demo; it is not the landing-page fill.
- **Spoilage and shipping.** 2% damage allowance, shipping in the prize cost,
  fulfillment within two business days of a win.
- **Restock discipline.** A new batch is a new distribution. The batch id is on
  every episode so a buyer can stratify or exclude it.

**Sponsor-funded valuable drop.** A separate pool: a phone, a tablet, a camera,
a drone, a watch, a handheld, earbuds and a one-ounce gold bar, with US retail
from $249 to $4,200. At $2.00 a play the cabinet takes $7,200 a month, which
does not cover that pool. A sponsor pays for the prizes, and the cabinet prints
the odds for that drop.

- **Not in the unit model.** `MODEL.md` prices the house fill only. The 9% win
  rate and the $2.40 prize cost do not apply to a valuable drop.
- **Budget sets the odds.** Each drop has its own win rate, derived from the
  sponsor's prize budget and the retail value of the pool. The printed odds are
  the contract; the venue share, if any, is fixed before install.
- **Shape and surface.** Every pool prize is one of the cataloged shapes in
  `assets/claw.js`, so the jaw has a width, a mass and a contact patch to run
  on. A prize that is not in that list needs a new entry before it goes on the
  bed, not a guess at the grip.
- **Proof of value.** Retail values are catalog figures, not a quote and not
  a stock position. A drop goes live only when the sponsor's prizes are on hand
  and their serials are recorded.

## 11. Acceptance tests

| # | Test | Pass condition |
| --- | --- | --- |
| 1 | Consecutive cycles | 200 without a fault |
| 2 | Uptime | 95% over 72 hours |
| 3 | Latency | p95 glass-to-glass under 150 ms |
| 4 | Chute agreement | 99% against the operator log over 500 plays |
| 5 | Force trace completeness | 100% of scored episodes carry a trace |
| 6 | Episode integrity | Schema validation passes on every record |
| 7 | Refund path | Every aborted play refunds, none scores |
| 8 | E-stop | Drives disabled within 100 ms, from any state |
| 9 | Door interlock | Drives disabled, session aborted, prize bay safe |
| 10 | Network loss | Gantry parks, play aborts, no orphan motion |
| 11 | Restock swap | Under 10 minutes, non-engineer, no recalibration |
| 12 | Payment reconciliation | Broker ledger equals processor settlement |

## 12. Failure modes

| ID | Symptom | Likely cause | Fix | Spare | MTTR |
| --- | --- | --- | --- | --- | --- |
| FM-01 | Prize slips every time | Pads glazed, jaw force low | Clean or replace pads, recalibrate | Pads | 20 min |
| FM-02 | Gantry misses a step | Belt tension, driver overheat | Retension, clear airflow | Belt | 40 min |
| FM-03 | Chute scores a win with no prize | Single beam broken by a limb | Recalibrate pair, raise debounce to 120 ms | Sensor pair | 15 min |
| FM-04 | Frames out of sync | Camera timestamp drift, USB reset | Restart capture, re-sync extrinsics | Cable | 25 min |
| FM-05 | Load cell reads zero under load | Cable strain, amplifier fault | Reseat, two-point recalibrate | Amplifier | 20 min |
| FM-06 | Session drops mid-play | 5G handover, broker restart | Auto-abort, refund, park | None | 1 min |
| FM-07 | Reader takes payment, no credit | Offline queue full, broker timeout | Reconcile ledger, refund | None | 10 min |
| FM-08 | Cabinet fogs or overheats | Filter clogged, fan failed | Replace filter and fan | Filter, fan | 15 min |

Maintenance reserve is 1% of capex a month, about $220. A failure that repeats
three times gets a design change, not a faster fix.

## 13. Cost roll-up

Revenue lives in `MODEL.md`; this is the cost side, one rig at 3,600 plays.

| Line | Monthly | Basis |
| --- | ---: | --- |
| Connectivity, 5G 100 GB | $70 | Assumption |
| Maintenance reserve | $220 | 1% of capex |
| Payment fees | $230 | 3.2% of $7,200 |
| Prize cost | $778 | 324 wins × $2.40 (house fill) |
| Ops per play | $432 | $0.12 × 3,600 |
| Venue share | $1,440 | 25% of $5,760 net coin-op |
| Electricity | $7 | 60 W at $0.14/kWh |
| Insurance | $35 | Assumption |
| Cleaning | $40 | Assumption |
| **Total** | **$3,252** | $0.90 per play |
| **Contribution** | **$3,948** | $7,200 less total cost |

Payback on a $22,000 rig is 5.6 months at that contribution. At 30 plays a day it
does not pay back inside three years. Utilization, not margin, is the risk.

Ten rigs: $220,000 capex, $72,000 monthly revenue, $28,800 variable, $3,720 rig
fixed, $6,500 shared ops, **$32,980 contribution**, 6.7-month payback. At batch
pricing of $170,000 the payback is 5.2 months, and that price is a target, not a
quote.

## 14. Staffing and the twelve weeks

| Role | Time | Owns |
| --- | --- | --- |
| Controls engineer | Full time | Motion, safety, calibration, uptime |
| Founder | Full time | Venue, prizes, payment, legal, data buyers |
| Machinist, contract | 3 weeks | Frame, mounts, chute, panels |
| Integrator, contract | 2 weeks | Wiring, panel, inspection |

| Phase | Weeks | Gate |
| --- | --- | --- |
| Design freeze | 1–2 | BOM ordered, drawings signed, safety review done |
| Fabrication | 3–5 | Frame and cabinet assembled, glass fitted |
| Motion and sensing | 6–8 | 200 cycles, jaw force calibrated, cameras aligned |
| Software and broker | 8–10 | Paid-play state machine, refund path, episode writer |
| Install and burn-in | 11–12 | 72-hour uptime, latency measured, acceptance tests 1–12 |

## 15. Compliance gates

- Written Ohio skill-vs-chance opinion before the first paid play. `RISK.md`.
- Prize value caps set per state; no launch in a state without a review.
- Telemetry notice at the credit screen and on the machine. `DATA.md`.
- Retention: raw frames 24 months, derived episodes indefinite, no resale of
  identifiable play footage.
- Age gating where required; no player camera, audio or biometrics.
- Accessibility: reachable controls, 36 in clear approach, no reliance on audio.

## 16. Open items before cutting metal

1. **Soft-goods slip signal.** Jaw width may not separate slip on deformable
   house-fill objects. Test 50 pulls across three mass bands. If it fails, add a
   wrist force/torque sensor and re-cost the BOM.
2. **Cable sway at the bottom of travel.** High-speed video at 8 in/s with a
   0.66 lb prize. Damp mechanically first.
3. **Post-jam recalibration.** Time a non-engineer on a printed two-target
   routine. Over five minutes means the fixture is wrong.
4. **Latency on 5G.** One week of packet captures at the venue. Over 80 ms p95 on
   the network legs means fiber.
5. **Ohio opinion scope.** Must cover remote operation, shipped prizes and a
   per-play fee. If it excludes shipped prizes, launch is local pickup only.

Until those five are answered, the BOM is an estimate and the schedule is a plan.
That is the honest state of the build.
