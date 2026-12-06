# Three-year plan

Status: model, not forecast · 6 December 2026
Owner: Kyle White · Every input is listed. Nothing here is measured revenue.

This is the unit model in `MODEL.md` extended over three years, with the data
price held below the $0.35 used in the room and set to zero in year one, because
no data buyer exists. It replaces no forecast, because there is no forecast to
replace. It is the arithmetic an investor should attack first.

## The table

| Line | Year 1 | Year 2 | Year 3 |
| --- | ---: | ---: | ---: |
| Rigs at year end | 12 | 50 | 120 |
| Average rigs operating | 3 | 30 | 85 |
| Rig-months | 36 | 360 | 1,020 |
| Price per play | $2.00 | $2.00 | $2.00 |
| Plays per rig day | 120 | 120 | 120 |
| Coin-op revenue | $259,200 | $2,592,000 | $7,344,000 |
| Data price per episode | $0.00 | $0.15 | $0.25 |
| Episodes | 388,800 | 3,888,000 | 11,016,000 |
| Data licence revenue | $0 | $583,200 | $2,754,000 |
| Total revenue | $259,200 | $3,175,200 | $10,098,000 |
| Gross profit | $207,360 | $2,656,800 | $8,629,200 |
| Operating cost | $900,000 | $2,400,000 | $4,800,000 |
| EBITDA | -$692,640 | $256,800 | $3,829,200 |
| Rig capex | $264,000 | $836,000 | $1,540,000 |

## How each line is built

- **Coin-op revenue.** Rig-months × 3,600 plays × $2.00. A rig-month is 120 plays
  a day for 30 days. That 120 is an assumption from the unit model, not a count.
- **Rig-months.** Average rigs operating × 12. Year one averages 3 because the
  first machine ships in month four; year two averages 30; year three averages 85.
- **Episodes.** Rig-months × 10,800. Three episodes per paid play, and a failed
  play still produces them.
- **Gross profit.** Rig-months × $5,760, plus data revenue. The $5,760 is $1.60
  of coin-op gross profit per play at 3,600 plays, and it already carries prize
  cost, payment fees and $0.12 of ops per play.
- **Operating cost.** A founder estimate for a team, a room in Youngstown, legal,
  support and software. It is not a quote and it is not a payroll schedule.
- **Rig capex.** $22,000 for each rig added that year. A batch of ten is assumed
  to reduce this; the plan does not bank the reduction.

## Funding

| | Amount |
| --- | ---: |
| Year 1 operating cost | $900,000 |
| Year 1 rig capex | $264,000 |
| Less year 1 gross profit | -$207,360 |
| **Year 1 cash need** | **$956,640** |

The $1.5M pre-seed covers year one with about $540,000 of buffer for the legal
opinion, spares, freight and the months where a rig is down. It does not fund a
fleet.

Year two adds 38 rigs, which is $836,000 of capex against $256,800 of EBITDA.
That gap is why a $2.0M seed is assumed in year two. This round does not reach
120 machines on its own, and a plan that claimed it would is the first thing a
diligence call would break.

## The four assumptions that matter

1. **Utilisation.** 120 paid plays a day in a real room. Halve it and the payback
   doubles before any data revenue exists.
2. **Prize cost.** $2.40 average at a 9% win rate. Collectables can raise the
   ticket price and the prize cost together; the margin is what has to hold.
3. **Data price.** The plan needs $0.15 an episode in year two, which is less than
   half the model's $0.35. If the first paid pilot lands under $0.10, the data
   thesis is dead and the company is a coin-op operator.
4. **Uptime.** 95% is the gate. Below it, capex is unchanged, revenue falls and
   the dataset thins at the same time.

## Sensitivities, all else equal

| Change | Effect on year 2 gross profit |
| --- | ---: |
| Plays per day 120 → 90 | -$518,400 |
| Data price $0.15 → $0.00 | -$583,200 |
| Prize cost $2.40 → $3.00 at 9% win | -$233,280 |
| Price per play $2.00 → $1.75 | -$324,000 |

Each of these is a single line of arithmetic on the same base. None of them has
been measured on a machine, because no machine exists.

## What this plan is not

- Not a revenue forecast. There is no revenue.
- Not a hiring plan with salaries attached.
- Not a cap table or a valuation.
- Not a promise that year two is fundable.

The numbers are checkable by `npm test`, which recomputes the table from the
assumptions and fails if the copy drifts from the arithmetic.
