# Playbook — PB7 idle-after-handoff (firmware 4.2.1 regression)

## Symptom
PB7 units enter an idle state shortly after completing a pick-handoff, most
often in high-throughput aisles. Customer description usually sounds like:
"unit went idle", "stopped responding", "froze after handoff", "had to
restart it manually."

## Root cause
Motor controller race condition introduced in firmware **4.2.1**. The
controller fails to release a flag after the handoff state machine
completes, leaving the unit in a wait state until power-cycled.

## First diagnostic question
**"What firmware are you running on the affected units?"** If they say
4.2.1, you have a high-confidence match.

## Resolution — in priority order

### 1. Rollback to 4.2.0 (recommended for customer-facing aisles)
- Stable build with no known regression on this code path
- 15-minute deploy via FleetOps Dashboard → Fleet → Firmware → Rollback
- Confirm restart of each affected unit before exiting

### 2. Apply watchdog script (stopgap, not GA)
- File: `kb/pb7-watchdog.md` for installation steps
- Restarts the motor controller automatically on idle-timeout > 90s
- Acceptable for non-critical aisles only

### 3. Wait for 4.2.2
- 4.2.2 ships next Tuesday. Resolves the regression permanently.
- Not advisable if customer is in peak-volume window.

## Internal note template (paste into ticket after diagnosis)
```
Confirmed PB7 firmware 4.2.1 idle regression. Recommended (1) rollback to
4.2.0 immediately for affected aisles. Customer accepted. Verified
rollback via FleetOps console for units <ids>. 4.2.2 ships 2026-MM-DD,
will schedule upgrade then.
```

## Escalation criteria
Escalate to **Engineering** if:
- Customer reports the symptom on firmware ≠ 4.2.1 (different bug — needs investigation)
- Rollback to 4.2.0 fails or doesn't resolve the idle
- More than 5 units affected concurrently
