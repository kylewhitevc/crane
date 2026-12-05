# Rig 0 — build plan and bill of materials

Status: design · 5 December 2026 · zero units built
Owner: Kyle White. Robotics lead: open seat.

## Goal

One instrumented claw machine in a Youngstown room that a remote player can
operate, that labels its own outcomes, and that stays up for 30 days. Not a
fleet. Not a venue. One machine that produces a datasheet.

## Acceptance criteria

| Test | Pass mark |
| --- | --- |
| Continuous cycles | 200 consecutive drop cycles without a jam |
| Uptime | 95% over 72 hours, then 95% over 30 days |
| Latency | p95 glass-to-glass under 150 ms on the pilot network |
| Grip force repeatability | ±5% at a fixed jaw command |
| Label agreement | Chute sensor and operator log agree on 99% of plays |
| Clearance | A jam cleared by a non-engineer in under 5 minutes |
| Safety | E-stop cuts motion independent of the web app |

## Bill of materials (estimate, USD)

| Item | Spec | Cost |
| --- | --- | ---: |
| Frame and panels | 4040 extrusion, 1.2 × 0.9 × 2.0 m, acrylic | 2,600 |
| 3-axis gantry | NEMA23 steppers, belts, linear rail, drivers | 3,400 |
| Gripper | Two-finger parallel, servo, 80 mm opening | 1,450 |
| Force sensing | Jaw load cell + amplifier, 0–50 N | 380 |
| Overhead camera | 1080p60, USB3, global shutter preferred | 420 |
| Wrist camera | Compact global-shutter module | 310 |
| Lighting | Two LED panels, diffusers, no flicker at 60 fps | 260 |
| Controller | Mini PC or Jetson Orin Nano class | 900 |
| Power and safety | PSU, wiring, e-stop, interlock, surge | 780 |
| Cabinet | Glass, chute, locks, card/coin reader | 2,300 |
| Prize inventory | 200 mixed plush/novelty units + rack | 1,800 |
| Network | 5G router with failover, UPS | 650 |
| Assembly | 80 hours at $45/hour | 3,600 |
| Software and calibration | Bring-up, calibration rig, spares | 1,150 |
| Freight, permits, contingency | | 2,000 |
| **Total** | | **22,000** |

The $22,000 is the model's capex input. A batch of ten should land nearer
$16,000–$18,000 per unit; that is a target, not a quote.

## Schedule

| Week | Work | Proof |
| ---: | --- | --- |
| 1–2 | Design freeze: reach envelope, jaw geometry, camera mounts | Drawings and a reach check |
| 3–6 | Build frame, gantry, gripper, cabinet | Machine moves on all three axes |
| 7 | Cameras, load cell, lighting, network | Calibrated frames and force trace |
| 8–9 | Local teleop bring-up, 200 cycles | Jam log and cycle count |
| 10 | Latency and label test | p95 latency, chute agreement |
| 11 | First remote session, staff only | Recording and a clean episode |
| 12 | First paid play, if counsel has signed off | Receipt and a labeled episode |

## Build order that avoids the usual mistake

1. **Teleop first.** A human operates the rig locally for two weeks before any
   remote player or policy touches it. This finds the mechanical failures.
2. **Label second.** The chute sensor and the operator log must agree before the
   data is worth anything.
3. **Policy third.** Assist is added after 10,000 episodes, not before. A policy
   trained on 200 plays is a demo, not a product.

## What rig 0 will not have

- A custom gripper. Commodity first; the custom jaw is a later optimization.
- A trained grasp foundation model. Start with a small policy and a good dataset.
- A second venue. One room, one machine, one month of uptime.
- A shipped-prize logistics chain. Local pickup first; shipping is a later cost.

## Open engineering questions

- Plush deformation makes jaw width a poor proxy for grip. Does the load cell
  alone give a usable slip signal?
- Cable sway at the bottom of travel: damp it mechanically or model it?
- Overhead and wrist frames drift after a jam. What is the cheapest automatic
  recalibration that a non-engineer can run?
- Is 150 ms achievable on a 5G failover link, or does the pilot need wired
  fibre at the room?
