# Playbook — ERP order sync delayed

## Symptom
Customer reports outbound orders aren't appearing in the PB7 pick queue
on time. Typical phrasing: "orders are 5-10 minutes behind", "Meridian
shows the order but the fleet doesn't see it yet."

## Diagnostic order

### 1. Confirm which ERP
Ask: "Which ERP are you on — Meridian, SAP, NetSuite?" The fix path
differs per connector.

### 2. Check connector status
- FleetOps Dashboard → Integrations → \<ERP name\>
- Status should be `Healthy`. If `Degraded` or `Failed`, the connector
  itself is the issue — escalate to Engineering with the connector
  status payload.

### 3. Check sync latency
- Same page → "Latency last 60 min" chart
- Target: p50 < 300ms, p99 < 2s. If p99 is spiking, the upstream ERP
  is slow (not us). Confirm with the customer's ERP admin.

## Common root causes by ERP

### Meridian
- v3.7 or older — connector requires v3.8+. Check `Connection Info` panel.
- API user is missing `inventory:write` — re-grant the scope.

### SAP S/4
- Gateway user expired or password reset — customer's IT needs to refresh
  the credential. Quote: "Sap gateway tokens expire every 90 days."
- IDoc queue is backed up on customer side — visible in customer's SAP,
  not on our side.

### NetSuite (beta)
- Beta-only known issue: rate limits trigger sporadically. Engineering is
  working on a sliding-window fix. Workaround: configure batch size of 25
  in the connector settings.

## Resolution paths
1. **Connector misconfig:** walk customer through reauth/scope fix, then
   add internal note documenting steps taken.
2. **Customer-side issue:** add internal note explaining the customer-side
   diagnosis. No escalation needed — wait for customer to fix.
3. **Our connector bug:** escalate to **Engineering** with the trace
   payload from FleetOps.
