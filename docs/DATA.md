# Episode data

Status: schema v0.1 · pre-rig · no episodes collected
This is a specification, not a description of a dataset that exists.

## Principles

1. **The label is mechanical.** A prize in the chute is a success. Anything else
   is a failure with a cause. No human annotator decides the outcome.
2. **Provenance on every record.** Rig id, build hash, calibration date, restock
   batch and capture timestamp travel with the episode.
3. **No player data.** Cameras point inside the cabinet. No audio, no player
   imagery, no biometrics, no account data in the record.
4. **Unmeasured is not zero.** A missing force trace is `null` with a reason, not
   a zero that would poison training.
5. **Splits are by rig and restock batch**, never random by frame. Otherwise the
   same pile leaks across train and eval.

## Record

```json
{
  "schema": "crane.episode/0.1",
  "episode_id": "rig01-2027-01-14-000842",
  "rig": { "id": "rig01", "build": "b0.3.1", "calibrated_at": "2027-01-12T18:04:00Z" },
  "captured_at": "2027-01-14T21:12:07.412Z",
  "batch": "restock-2027-01-14-a",
  "assist": { "tier": "suggest", "policy": "v0.3.2" },
  "object": { "class": "plush_bear", "mass_band": "2.0-2.5lb", "pose_estimate": "upright" },
  "frames": {
    "overhead": "s3://.../rig01/000842/overhead.mp4",
    "wrist":    "s3://.../rig01/000842/wrist.mp4",
    "fps": 30,
    "dropped_frames": 0
  },
  "state": [
    { "t_ms": 0,   "x_in": 4.6, "y_in": 1.6, "z_in": 20.2, "jaw_in": 3.3, "tension_lbf": 0.1 }
  ],
  "action": { "source": "human_remote", "drop_x_in": 17.0, "latency_ms": 118 },
  "force": { "unit": "lbf", "trace_hz": 60, "peak": 1.6, "samples_ref": "s3://.../force.npy" },
  "outcome": "delivered",
  "outcome_detail": null,
  "segments": ["approach", "grasp", "lift"],
  "consent": { "notice_version": "2027-01-01", "telemetry": true }
}
```

## Simulated episodes

`assets/claw.js` writes records in this schema with `rig.id = "sim01"`, so the
episode writer and the validator can be exercised before a cabinet exists.

- `frames` is `null`, `frames_reason` says why, and `quality.frames` is `absent`:
  the model has no overhead or wrist camera.
- `force.peak` is the commanded clamp force and `force.samples_ref` is `null`
  with a reason: the model has no load cell.
- `rig.calibrated_at` is `null`, `consent.telemetry` is `false` and
  `quality.licensable` is `false`. A simulated episode is never sold.
- `state_hz` is 30, sampled from the 100 Hz loop, and `y_in` is 0 because the
  model has one horizontal axis; `quality.axes` says `x,z`.

Schema compatibility is not provenance. A `sim01` record is a test fixture and
must never enter a delivery, a datasheet or a training set.

## Outcomes

| Value | Meaning | Usable as |
| --- | --- | --- |
| `delivered` | Prize crossed the chute plane | Positive grasp + transport |
| `slipped` | Held, then lost during lift or travel | Negative grip-force / friction case |
| `missed` | Jaws closed on nothing or lost the object at close | Negative approach / pose case |
| `no_contact` | No object inside the jaw envelope | Negative target-selection case |
| `aborted` | E-stop, jam, network loss | Excluded from training; kept for uptime |

The browser model produces all five labels: a released prize is `delivered`, a
friction margin under 1 during lift or travel is `slipped`, a prize outside the
jaw envelope or too wide is `missed`, an empty jaw envelope is `no_contact`, and
the e-stop or the 25 s play timeout is `aborted`.

## Quality gates before an episode is licensable

- Frame/action sync drift under one frame at 30 fps.
- Force trace present for the full grasp and lift, or the episode is `null`-flagged.
- Dropped frames under 0.5% of the clip.
- Calibration date within 30 days.
- No unresolved jam or E-stop in the window.
- Outcome agrees with the chute sensor and the operator log; a disagreement is
  quarantined, not averaged.

## Consent and notice (draft — counsel review required)

> CRANE records the machine, not you. The cameras point inside the prize cabinet
> and record the claw, the prizes and the play. We do not record your face,
> voice or device camera. Play telemetry is used to improve the machine and may
> be licensed in de-identified form to robotics researchers. Raw footage is kept
> for 24 months; derived episodes may be retained. You can request deletion of a
> play by its ticket id.

Paid play requires this notice at the credit screen, not buried in terms.
Under-18 play follows venue policy and applicable law.

## Retention

| Data | Window |
| --- | --- |
| Raw frames | 24 months |
| Derived episodes and labels | Indefinite, de-identified |
| Payment records | Per processor and tax requirements |
| Support tickets | 12 months |

## License to a buyer

- Non-exclusive, per-episode or per-terabyte, no model weights.
- Datasheet ships with every delivery: rig count, object classes, outcome mix,
  failure-mode distribution, known gaps, collection window.
- No resale of raw footage containing a person. There should never be one.
- Buyer audit right on label generation, not on other buyers' records.

## What is not collected

Player identity in the demo; faces; voices; precise location; device fingerprints;
keystroke or pointer telemetry beyond the play command; anything from a phone
sensor. If a future feature needs it, it gets a separate notice and a separate
record — not a quiet field in this schema.
