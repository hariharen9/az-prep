---
title: "Alert Rules, Action Groups, and Alert Processing"
description: "Build metric, log, and activity log alerts, wire them to action groups, and tune noise with processing rules and smart groups."
order: 3
duration: 20
objectives:
  - "Choose between metric, log, and activity log alert rules for a given scenario"
  - "Configure thresholds, aggregation granularity, and frequency on an alert rule"
  - "Create action groups with email, SMS, webhook, Logic App, and ITSM actions"
  - "Reduce alert noise with alert processing rules and understand smart groups"
examTopics:
  - "AZ-104: Implement and monitor an Azure infrastructure"
---

Monitoring data is only useful when something tells you it went wrong. Alert rules watch your telemetry and fire when conditions are met; action groups decide who gets told and how. This pairing is one of the most heavily tested AZ-104 monitoring topics.

## Anatomy of an alert rule

Every alert rule has three parts:

1. **Condition** — the *signal* (metric or log query) plus the logic (threshold, operator, aggregation).
2. **Actions** — one or more **action groups** invoked when the alert fires.
3. **Details** — name, description, severity, resource group, and whether it's enabled on creation.

### The three alert types

| | Metric alert | Log alert | Activity log alert |
|---|---|---|---|
| Source | Metrics store (platform metrics) | Log Analytics workspace (KQL query) | Activity log events |
| Latency | Near real-time (evaluated every 1 min possible) | Slower — runs the query on a schedule (as low as every 5 min) | Near real-time on event arrival |
| Cost | Cheapest | Priced per query execution | Low fixed price |
| Best for | Numeric thresholds: CPU %, availability, latency | Correlated/aggregated analysis across tables | "Someone deleted the VM" / service health events |
| Multi-resource | Yes (same region) | Yes (cross-resource and cross-workspace queries) | Per subscription/resource group scope |

> 📌 **Exam note:** "Get notified when an Azure outage occurs in my region" → **Service Health** alert (a type of activity log alert scoped to subscription). "Get notified when a resource is deleted" → **activity log alert** on the delete operation. "Get notified when CPU > 90%" → **metric alert**. Match the signal to the question.

### Signals and thresholds (the classic VM CPU scenario)

The exam's favorite scenario: **"Alert when a VM's CPU exceeds X% for Y minutes."**

A metric alert condition defines:

- **Signal**: e.g., `Percentage CPU`.
- **Aggregation granularity** (evaluation window): e.g., **5 minutes** — how big each bucket is.
- **Aggregation type**: Average, Maximum, Minimum, Total, Count.
- **Operator and threshold**: `Greater than 90`.
- **Frequency**: how often to evaluate (e.g., every 1 minute, checking each 5-minute bucket).

```azurecli
# Metric alert: average CPU > 90% over 5-minute windows, checked every minute
az monitor metrics alert create \
  --name "vm-high-cpu" \
  --resource-group rg-monitor-lab \
  --scopes $VM_ID \
  --condition "avg Percentage CPU > 90" \
  --window-size 5m \
  --evaluation-frequency 1m \
  --severity 2 \
  --action $ACTION_GROUP_ID \
  --description "Fire when avg CPU exceeds 90% for 5 minutes"
```

To approximate "for Y minutes," set the **window size** (granularity) to Y and require the condition to hold within it — e.g., window 15m with `avg > 90` means sustained high CPU. For "more than N occurrences," metric alerts support a second condition ("trigger alert when: total violations > N").

> ⚠️ **Watch out:** Metric alerts on VMs can only use metrics already emitted by the platform (like `Percentage CPU`). **Available memory** is *not* a standard platform metric for Windows VMs — that data comes from the guest via AMA into `Perf`, which means the alert must be a **log alert** (querying Perf) or use VM insights-based metric collection. Exam questions exploit exactly this distinction.

### Alert states and severities

- **Severity 0 (critical)** → Severity 4 (verbose). Reserve 0–1 for page-a-human events.
- Alert lifecycle: **New → Acknowledged → Closed**. An alert fires (state *Fired*) when the condition is true and resolves (*Resolved*) when it stops being true (metric alerts only — log alerts stay fired until closed manually).

## Action groups

An **action group** is a reusable, named set of notification and action targets attached to alert rules. When an alert fires, all actions in the group run.

| Action type | Notes / limits |
|---|---|
| Email | Max 1,000 in one group; rate-limited per address |
| SMS | Max 10; per-phone rate limits (max ~1 SMS/5 min per phone per group) |
| Azure app push | Push to the Azure mobile app |
| Voice call | Max 10 phone numbers |
| Webhook | Max 10; POSTs a JSON payload (Logic Apps, Azure Functions, Automation runbooks) |
| Logic App | Triggers a workflow |
| Function App | Calls an HTTP-triggered function |
| Automation runbook | Runs a runbook to remediate |
| ITSM | Connects to ServiceNow and others via the IT Service Management connector |

```azurecli
# Create an action group with email + webhook, then attach it to an alert
az monitor action-group create \
  --name ag-oncall \
  --resource-group rg-monitor-lab \
  --short-name oncall \
  --action email admin admin@contoso.com \
  --action webhook logicapp https://prod-12.westeurope.logic.azure.com/...

az monitor metrics alert update \
  --name vm-high-cpu \
  --resource-group rg-monitor-lab \
  --add-actions $ACTION_GROUP_ID
```

> 💡 **Tip:** Action groups are resources in their own right — build a handful (on-call, security, leadership) and reuse them across dozens of alert rules. The **short name** (max 12 chars) appears in the SMS/email so recipients know which group paged them.

## Alert processing rules

**Alert processing rules** (formerly action rules) modify alert behavior *at scale* without touching each alert rule:

- **Suppress** notifications during a maintenance window (schedule-aware).
- **Filter** alerts by resource group, resource, severity, or monitor condition, then apply or remove action groups.
- **Add or replace** action groups on a whole resource group's alerts.

Example: suppress all Severity 3–4 alerts in `rg-prod` every Saturday 22:00–06:00.

## Smart groups

Alert storms create hundreds of related alerts. **Smart groups** use machine learning to cluster related alerts fired in the same window (same resource, same signal) into one entity, so you can manage/acknowledge them together. Smart groups reduce noise; they don't replace properly scoped rules.

> 📌 **Exam note:** Distinguish the three noise-control tools: **action groups** = *who is notified*; **alert processing rules** = *suppress/reroute notifications at scale*; **smart groups** = *auto-clustering of fired alerts for management*. Expect one "which feature does X" question per tool.

## Key takeaways

- Every alert rule = **condition (signal + logic) + action group(s) + severity/details**.
- **Metric alerts** are near-real-time and cheapest; **log alerts** run scheduled KQL; **activity log alerts** fire on control-plane events; **Service Health** alerts cover platform outages.
- The classic scenario "CPU > 90% for Y minutes" = metric alert with **aggregation granularity = Y**, **avg aggregation**, threshold 90, high frequency.
- Memory-based VM alerts usually require **log alerts on Perf** (guest data), not platform metrics.
- **Action groups** centralize notification targets (email, SMS, voice, webhook, Logic Apps, Functions, runbooks, ITSM).
- **Alert processing rules** suppress or reroute notifications at scale on schedules/filters.
- **Smart groups** cluster related fired alerts with ML to cut noise.

## Hands-on challenge

1. Create an action group `ag-lab` with your own email (test it — you'll get a confirmation mail).
2. Create a metric alert on your VM: `Percentage CPU avg > 80`, window 5m, evaluation 1m, severity 2, attached to `ag-lab`.
3. Stress the VM (e.g., run a CPU load loop) and watch the alert transition **New → Fired** in the Alerts blade.
4. Create an **activity log alert** that fires when a VM in the resource group is deleted (severity 1).
5. Create an **alert processing rule** that suppresses `ag-lab` notifications for the resource group on a schedule, and verify the next firing produces no email.
