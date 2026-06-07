# KB — PB7 idle-watchdog script

## What it does
Background script that monitors PB7 motor controller state and forces a
controller restart if `idle_timeout > 90s`. Stopgap for the firmware
4.2.1 idle bug; supersedes by 4.2.2 firmware update.

## Installation
Ship the script to affected units via FleetOps:
1. **Fleet → Tools → Push Script**
2. Select script `pb7-watchdog-v1.sh` (in the standard script library)
3. Target units (same as rollback selection)
4. Schedule: "Run on boot, restart on exit"
5. Hit **Deploy**

## Verification
- Script appears in unit's process list within 30s of boot
- Log line `[watchdog] armed; idle_timeout=90s` confirms healthy install
- First trigger event will log `[watchdog] motor controller restart issued`

## Limitations
- Not GA — intended as a 7-day stopgap until 4.2.2 ships
- May mask other intermittent motor issues; remove after firmware update
- Adds ~2% CPU overhead per unit

## Removal
Once 4.2.2 is deployed:
1. **Fleet → Tools → Remove Script**
2. Select `pb7-watchdog-v1.sh`
3. Target the same units
4. Confirm script no longer appears in process list
