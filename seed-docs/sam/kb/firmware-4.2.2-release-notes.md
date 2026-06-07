# Firmware 4.2.2 — release notes

## Ships
2026-MM-DD (Tuesday)

## What's fixed
- **PB-FIRMWARE-2419** — resolves the idle-after-handoff regression on
  4.2.1. Motor controller now correctly releases the wait flag on
  handoff completion.
- **PB-FIRMWARE-2421** — fixes a rare battery-telemetry off-by-one that
  occasionally over-reported state of charge by 1-3%.

## What's new
- Watchdog default: motor-controller-watchdog promoted to standard
  behavior. No external script needed after this firmware.
- Telemetry: added `handoff_state_machine.duration_p99` to fleet metrics,
  visible in FleetOps Dashboard → Telemetry → Custom Charts.

## Upgrade path
- 4.2.0 → 4.2.2: direct, hot-swappable
- 4.2.1 → 4.2.2: direct (recommended)
- Older than 4.1.x: requires intermediate hop through 4.1.0 first

## Customer talking points
- "4.2.2 ships next Tuesday. It permanently resolves the idle issue you
  saw and bakes in the watchdog by default."
- "We recommend upgrading the same week to clear the regression backlog."
