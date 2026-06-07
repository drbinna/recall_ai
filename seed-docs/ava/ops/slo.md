# Northstar Fleet — SLO definitions

## Fleet uptime SLO
- **Target:** 99.4% measured per-shift (8-hour windows)
- **Definition:** percentage of scheduled fleet-hours where the fleet was actively executing the pick queue (excludes scheduled maintenance windows)
- **Measurement:** captured by FleetOps telemetry, exposed in the customer dashboard

## SLA support tiers
| Tier | Response (P1) | Coverage | Annual fee |
|------|----------------|-----------|------------|
| Standard | 4 business hours | 9×5 | included |
| Business | 2 business hours | 12×5 | $18,000/year |
| Premium | 30 minutes | 24/7 | $36,000/year |

## Current customer TTM uptime (trailing twelve months)
- Brightlane Logistics: 99.61% (above SLO)
- Atlas Fulfillment: (not yet in production)
- Kuroda Manufacturing: 98.9% (below SLO — being remediated, see incident-2025-12)

## Liquidated damages clause
- Pre-existing contracts (signed before Q2 2026) have no LD clause
- New contracts (signed after 2026-04-01) include LD: 5% monthly fee credit per 0.1% below SLO, capped at 25%/month
