# Sam — escalation matrix

Use this to pick the right team or person when calling escalate_to_specialist.

## By symptom type

| Symptom / topic | Escalate to (group name) | Why |
|---|---|---|
| Firmware bug / regression | `Engineering` | Eng owns the firmware code path |
| Hardware fault (motor, sensor) | `Field Ops` | Need on-site or RMA action |
| Integration error (Meridian / SAP / NetSuite connector) | `Engineering` | Connector code lives in eng |
| Performance / throughput degradation | `Engineering` | Telemetry + tuning |
| SLA dispute / contract question | `Account Management` | Customer success owns relationship |
| Pricing / billing question | `Account Management` | Finance handoff happens here |
| Pilot conversion / expansion | `Account Management` | Sales is upstream — AM holds the relationship |
| Security incident / data question | `Security` | Compliance + audit trail |

## By customer

| Customer | Primary AE | Primary AM |
|---|---|---|
| Brightlane Logistics | Maya Okafor | Maya Okafor |
| Atlas Fulfillment | Maya Okafor | (in handoff) |
| Kuroda Manufacturing | (no AE yet) | Jules Pemberton |
| Northbridge Foods | Maya Okafor | (none) |

When escalating to a specific person, use their email (e.g. `maya@northstar.ai`).
When escalating to a team queue, use the group name (e.g. `Engineering`).

## Priority guidance
- `urgent`: production fleet fully down, multi-customer outage, security incident
- `high`: production fleet partially down (>20% impacted), customer in peak window
- `normal`: routine issue, customer not blocked
- `low`: question / how-to, no immediate impact
