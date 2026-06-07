# Runbook — Firmware rollback (PB7 / PB7-XL / LM3)

## Pre-flight
- Confirm target firmware version exists in FleetOps Image Registry
- Confirm fleet has an active maintenance window OR customer has accepted
  the brief pause (rollback takes ~15 min per unit, can run rolling)
- Capture current firmware version per unit before rollback (FleetOps →
  Fleet → Inventory → export CSV)

## Steps (FleetOps Dashboard)
1. Go to **Fleet → Firmware**.
2. Filter to the affected units (by aisle, by symptom group, or
   specific unit IDs).
3. Click **Rollback**. Select the target version (e.g. `4.2.0`).
4. Choose deployment mode:
   - **Rolling** (recommended): 1 unit at a time, verify each before next
   - **Parallel**: all selected units at once — only if maintenance window
5. Hit **Deploy**. Watch the progress strip; each unit cycles through
   `downloading → flashing → restarting → ready`.
6. Verify completion: each unit's firmware column in **Inventory** shows
   the target version and `Status: Ready`.

## Post-flight verification
- Trigger a test pick on at least one affected unit (FleetOps → Unit → Diagnostics → Test Pick)
- Confirm normal handoff completes without idle
- Wait 30 minutes, re-check telemetry — no new idle events should appear

## Rollback safety
- 4.2.0 → 4.2.1 → 4.2.2 are all hot-swappable, no factory reset needed
- Older than 4.1.x requires a power-cycle staging step — see eng for help
- Customer SLA continues to apply during rollback windows

## Escalation
If rollback fails on any unit (status stuck at `flashing` > 10 min, or
unit doesn't return to `Ready`), page **Engineering** with the unit ID and
the rollback job ID.
