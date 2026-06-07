# Northstar SLA — terms (current as of Q2 2026)

## Fleet uptime SLO
- **Target:** 99.4% per-shift (measured in 8-hour windows)
- **Definition:** percentage of scheduled fleet-hours where the fleet was
  actively executing the pick queue
- **Exclusions:** scheduled maintenance windows; customer-initiated downtime

## Support response tiers
| Tier | P1 response | Coverage hours | Annual fee |
|------|-------------|-----------------|-------------|
| Standard | 4 business hours | 9×5 | included |
| Business | 2 business hours | 12×5 | $18,000 |
| Premium | 30 minutes      | 24/7 | $36,000 |

## Liquidated damages (NEW contracts only)
- **Contracts signed before 2026-04-01:** NO liquidated damages clause
- **Contracts signed after 2026-04-01:** LD clause applies:
  - 5% monthly fee credit per 0.1% below 99.4% SLO
  - Capped at 25% monthly credit
  - Measured per-customer, rolling 30-day window

## How to quote SLA in a customer call
- Check contract date FIRST. If pre-2026-04-01, do NOT promise LD credits.
- Quote the relevant SLO and tier from above
- For LD-eligible contracts, walk the math live if customer asks ("at 99.2%
  you'd earn 10% off this month's fee, ~$3,000 for a $30k/mo account")

## Escalate to Account Management if:
- Customer disputes a measurement (calls for credit reconciliation)
- Customer is on Standard and wants to upgrade mid-contract
- Customer references a non-standard SLA term in their MSA — read the actual MSA
