# Unit economics

Status: model v0.1 · 5 December 2026 · pre-revenue
Owner: Kyle White. Nothing in this file is an audited result.

This is the arithmetic behind the investor room. The interactive version is
`investor/index.html`; this file is the version a reader can check.

## The one-line model

A rig sells plays. A play sells a prize with some probability. Instrumenting the
rig turns each play into three labeled episodes, which may be licensed. Coin-op
has to stand on its own; the data line is the upside.

## Inputs

| Input | Default | Range | Status |
| --- | ---: | ---: | --- |
| Price per play | $2.00 | $1–5 | Assumption, anchored on arcade pricing |
| Win rate | 9.0% | 2–30% | Assumption; must be measured on rig 0 |
| Average prize cost | $2.40 | $0.50–6 | Assumption from the house fill: a mixed novelty bin |
| Plays per rig day | 120 | 20–300 | Assumption; 5 plays/hour over 24h at low utilization |
| Rig build cost | $22,000 | $8k–40k | Costed BOM, `PILOT.md` |
| Ops per play | $0.12 | $0–1 | Restock, cleaning, support, payment disputes |
| Payment fee | 3.2% | 0–6% | Percentage only; excludes the fixed per-ticket fee |
| Episodes per play | 3 | 0–8 | Approach / grasp / lift |
| Data price per episode | $0.35 | $0–2 | **Unproven**; the point of the first paid pilot |

## Formulas

```
revenue      = price + (episodes × data_price)      # data term only if enabled
prize_cost   = win_rate × prize_cost_avg
fee_cost     = price × fee_pct
cost         = prize_cost + ops + fee_cost
gross_profit = revenue − cost
margin       = gross_profit / revenue
gp_day       = gross_profit × plays_per_day
gp_month     = gp_day × 30
payback_days = capex / gp_day
episodes_yr  = plays_per_day × 365 × episodes
```

No rent, freight, labor, spoilage, chargebacks, fixed card fees, refunds,
taxes or financing costs. Those belong in a P&L, not a per-play model.

## Two fills, one model

This model prices the **house fill**: a mixed novelty bin at a $2.40 average,
paid from the play price. Every table below uses that line.

The **valuable drop** is a separate, sponsor-funded pool: a phone, a tablet, a
camera, a drone, a watch, a handheld, earbuds and a one-ounce gold bar, as
listed in `assets/claw.js` and on the landing page. At $2.00 a play the cabinet
takes $7,200 a month. That cannot fund a pool whose prizes cost $249 to $4,200,
so a sponsor pays for the prizes and the cabinet prints the odds for that drop.
The drop is not in this model, because no sponsor has committed and no odds are
set. Do not read the 80% margin below as a margin on a valuable drop.

The win rate of 9.0% is a payout setting on the house fill. A valuable drop
needs its own win rate, its own prize budget and its own printed odds, and each
sponsor drop is priced on its own. The grip model runs on both fills, because
every cataloged prize carries a width, a mass and a contact patch.

## Baseline, coin-op only

| Line | Value |
| --- | ---: |
| Revenue per play | $2.00 |
| Prize cost | $0.216 |
| Payment fee | $0.064 |
| Ops | $0.120 |
| **Gross profit per play** | **$1.600** |
| Gross margin | 80.0% |
| Gross profit per rig day | $192.00 |
| Gross profit per rig month | $5,760 |
| Rig payback | 115 days |

## Baseline with data licensing at $0.35

| Line | Value |
| --- | ---: |
| Revenue per play | $3.05 |
| Cost per play | $0.40 |
| **Gross profit per play** | **$2.65** |
| Gross margin | 86.9% |
| Gross profit per rig day | $318 |
| Rig payback | 69 days |

## Fleet scenarios, coin-op only

| Rigs | Annual gross profit | Annual episodes | What it proves |
| ---: | ---: | ---: | --- |
| 12 | $829k | 1.58M | Payback at a small fleet |
| 100 | $6.9M | 13.1M | A real dataset, one region |
| 500 | $34.6M | 65.7M | Licensing becomes the point |

Annual coin-op revenue per rig at 120 plays/day × $2.00 = $87,600.
Annual episodes per rig = 131,400. Both are outputs of the assumptions above.

## Sensitivity to the data price

Coin-op inputs held at baseline.

| Data $/episode | GP/play | GP/day | Payback |
| ---: | ---: | ---: | ---: |
| $0.00 | $1.60 | $192 | 115 days |
| $0.10 | $1.90 | $228 | 96 days |
| $0.35 | $2.65 | $318 | 69 days |
| $0.75 | $3.85 | $462 | 48 days |

## What would make this wrong

- **Win rate.** At 20% the prize line reaches $0.48/play and margin falls to
  ~67%. Win rate is a payout decision, not a marketing number.
- **Plays per day.** At 30 plays/day, payback is 458 days. Utilization, not
  margin, is the risk in a route business.
- **Prize cost.** A $4.00 average at a 12% win rate costs $0.48/play on the
  house fill. A valuable drop that is not sponsor-funded breaks this model at
  the first win.
- **Data price.** At zero the company is a coin-op operator. That is still a
  business; it is not the business being raised for.

## Reproduce

`npm test` checks the baseline arithmetic, fleet numbers and the sensitivity
table against this file. If a number changes, the test changes with it.
