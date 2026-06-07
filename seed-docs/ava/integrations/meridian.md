# Meridian ERP Integration

## Status: GA (v4.2, shipped Q1 2026)

## What it does
- Bidirectional sync of orders, inventory positions, and SKU master data between Northstar fleet ops and Meridian
- Push-based: fleet pick events stream into Meridian as inventory deltas within 200ms
- Pull-based: Meridian outbound orders auto-populate the pick queue

## Customer prerequisites
- Meridian ERP v3.8 or newer
- Meridian API user with `inventory:write` and `orders:read` scopes
- Network egress from the warehouse subnet to the Meridian Cloud API (TLS 1.3)

## Setup time
- Typical: 4–6 hours of joint engineering, scheduled in two sessions

## Pricing
- $18,000/year connector subscription (see pricing/q2-2026.md)
- Pilot waiver: integration fee waived for pilots converting within 90 days

## Active customers on Meridian
- Brightlane Logistics (240 SKU lines, prod since 2026-03)
- Atlas Fulfillment (in active RFP, evaluating)
