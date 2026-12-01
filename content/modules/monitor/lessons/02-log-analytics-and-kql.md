---
title: "Log Analytics Workspaces and KQL Fundamentals"
description: "Create and manage Log Analytics workspaces, connect VMs with the Azure Monitor Agent and data collection rules, and write practical KQL queries."
order: 2
duration: 20
objectives:
  - "Create a Log Analytics workspace and configure its retention"
  - "Write KQL queries using search, where, project, summarize, count, and extend with time filters"
  - "Connect Azure VMs to a workspace using the Azure Monitor Agent and data collection rules (DCRs)"
  - "Use VM insights to assess VM health and performance"
examTopics:
  - "AZ-104: Implement and monitor an Azure infrastructure"
---

The Log Analytics workspace is where your monitoring data lives and where you'll spend your query time. This lesson covers creating a workspace, connecting machines to it with the modern agent stack, and the KQL fundamentals that appear on the exam.

## Creating a Log Analytics workspace

A workspace is an Azure resource (`Microsoft.OperationalInsights/workspaces`) with its own permissions, pricing tier, retention, and region. Two properties matter most on the exam:

- **Region** — determines where data is stored. Pick a region near your sources (or the same one) to minimize egress.
- **Retention** — **interactive retention** defaults to **31 days** per table and can be set from 30 up to **730 days** (2 years) per table. Longer-term retention ("data retention" beyond interactive) can extend to 12 years at lower cost.

```azurecli
# Create a workspace with 60-day interactive retention
az monitor log-analytics workspace create \
  --resource-group rg-monitor-lab \
  --workspace-name law-prod \
  --location westeurope \
  --retention-time 60

# Check workspace details
az monitor log-analytics workspace show \
  --resource-group rg-monitor-lab \
  --workspace-name law-prod \
  --query "{customerId:customerId, sku:sku.name, retention:retentionInDays}"
```

> 📌 **Exam note:** Retention questions love the numbers: **31 days default, up to 730 days interactive retention, 12 years total retention (long-term)**. Free legacy workspaces are gone; all modern workspaces are pay-as-you-go or commitment tiers.

## Connecting VMs: Azure Monitor Agent and DCRs

The modern data-collection stack has two pieces:

- **Azure Monitor Agent (AMA)** — the replacement for the legacy Log Analytics agent (MMA/OMS, retired August 2024). AMA runs on Azure VMs, Arc-enabled servers, and can authenticate via **managed identity** (no workspace keys).
- **Data Collection Rules (DCRs)** — the configuration that tells the agent *what* to collect (perf counters, Windows Event Logs, syslog, custom logs) and *where* to send it (which workspace and destination). VMs are associated with one or more DCRs.

```azurecli
# Create a DCR that collects perf counters and Windows events, and associate a VM
az monitor data-collection rule create \
  --resource-group rg-monitor-lab \
  --name dcr-vm-windows \
  --location westeurope \
  --destinations "logAnalytics=law-prod" \
  --data-sources "perfCounters=[{name='CPU',streams=['Microsoft-Perf'],samplingFrequencyInSeconds=60,counterSpecifiers=['\\Processor(_Total)\\% Processor Time']}]"

# Associate the VM with the rule (this is what deploys/points the agent)
az monitor data-collection rule association create \
  --name vm01-dcr-assoc \
  --resource vm01 \
  --rule-id /subscriptions/<sub>/resourceGroups/rg-monitor-lab/providers/Microsoft.Insights/dataCollectionRules/dcr-vm-windows
```

When you enable VM insights from the portal, Azure can install AMA and create the DCR for you. Key facts:

| Aspect | Azure Monitor Agent (AMA) | Legacy Log Analytics agent (retired) |
|---|---|---|
| Status | Current, recommended | Retired Aug 2024 |
| Authentication | Managed identity | Workspace ID + key |
| Configuration | Data collection rules | Multi-homing settings, workspace config |
| Scope | Azure VMs, Arc servers, on-prem via Arc | Azure VMs and direct on-prem |
| Cost control | Centralized DCRs, sampling | Per-workspace |

> ⚠️ **Watch out:** AMA collects only what the associated **DCR** says. A VM with AMA installed but no DCR association sends (almost) nothing. If a lab says "VM isn't reporting perf data," check the DCR association and the DCR's data sources first.

## VM insights

**VM insights** monitors the health and performance of your VMs at scale, collecting a predefined set of performance counters (CPU, memory, disk, network) and dependency maps (process-to-process connections). It's enabled per VM or at scale (subscription/resource group) via policy, and it uses AMA + a DCR behind the scenes. In the portal it gives you:

- **Performance** view: charts of key counters over time.
- **Map** view: discovered processes and connections to other machines.
- Inventory of monitored/unmonitored machines.

## KQL fundamentals

Kusto Query Language reads like a pipeline: each statement takes a table, filters or transforms it, and pipes (`|`) the result onward. The exam (and real life) leans on these operators:

| Operator | What it does | Example |
|---|---|---|
| `where` | Filters rows by a condition | `where CounterName == "% Processor Time"` |
| `project` | Picks which columns to keep | `project TimeGenerated, Computer, CounterValue` |
| `extend` | Adds a computed column | `extend DurationMin = Duration_s / 60` |
| `summarize` | Aggregates groups of rows | `summarize avgCPU=avg(CounterValue) by Computer` |
| `count` | Counts rows | `Perf \| count` |
| `search` | Fuzzy full-text search across columns/tables | `search "Failed"` |
| `order by` / `sort` | Sorts results | `order by TimeGenerated desc` |
| `top` | First N rows after sorting | `top 5 by CounterValue desc` |
| `render` | Visualizes output as a chart | `render timechart` |

### Time filtering

Almost every real query filters on time first — it's also the cheapest filter you can write:

```kql
Perf
| where TimeGenerated > ago(1h)              // last hour
| where CounterName == "% Processor Time"
| where ObjectName == "Processor" and InstanceName == "_Total"
| summarize avgCPU = avg(CounterValue) by Computer, bin(TimeGenerated, 5m)
| render timechart
```

`ago(1h)`, `ago(1d)`, and `between (start .. end)` with `datetime(...)` are the three patterns to know.

### Ten practical queries to internalize

```kql
// 1. Heartbeat — is the VM online? One row per agent per minute
Heartbeat
| where TimeGenerated > ago(15m)
| summarize max(TimeGenerated) by Computer

// 2. Machines that stopped sending heartbeats (health watch)
Heartbeat
| where TimeGenerated > ago(2h)
| summarize lastSeen = max(TimeGenerated) by Computer
| where lastSeen < ago(15m)

// 3. Activity log: who deleted resources?
AzureActivity
| where OperationNameValue =~ "Microsoft.Compute/virtualMachines/delete"
| project TimeGenerated, Caller, ResourceGroup, ActivityStatusValue

// 4. Failed ARM operations in the last day
AzureActivity
| where TimeGenerated > ago(1d)
| where ActivityStatusValue == "Failed"
| summarize failures = count() by OperationNameValue, Caller

// 5. Average CPU per VM, last 24h
Perf
| where TimeGenerated > ago(24h)
| where CounterName == "% Processor Time" and InstanceName == "_Total"
| summarize avg(CounterValue) by Computer

// 6. Peak CPU per VM (find the hot one)
Perf
| where TimeGenerated > ago(24h)
| where CounterName == "% Processor Time"
| summarize peakCPU = max(CounterValue) by Computer
| order by peakCPU desc

// 7. Failed Microsoft Entra sign-ins
SigninLogs
| where TimeGenerated > ago(1d)
| where ResultType != 0
| summarize count() by UserPrincipalName, AppDisplayName

// 8. Free disk space below 10%
Perf
| where ObjectName == "LogicalDisk" and CounterName == "% Free Space"
| summarize min(CounterValue) by Computer, InstanceName
| where min_CounterValue < 10

// 9. Extend: convert bytes to GB and label size class
Perf
| where CounterName == "Available MBytes"
| extend GB = round(CounterValue / 1024.0, 2)
| extend Health = iff(GB < 1, "LOW", "OK")
| project TimeGenerated, Computer, GB, Health

// 10. Top 5 busiest computers by event count
Event
| where TimeGenerated > ago(1d)
| summarize events = count() by Computer
| top 5 by events desc
```

> 💡 **Tip:** `summarize count()` produces a column literally named `count_`; if you aggregate with `avg(CounterValue)` you get `avg_CounterValue`. Referencing those exact generated names in a `where` after `summarize` is a classic KQL gotcha.

## Key takeaways

- A Log Analytics workspace stores logs in tables, defaults to **31-day interactive retention**, and supports up to **730 days interactive / 12 years total**.
- The **Azure Monitor Agent** replaced the legacy Log Analytics agent; it authenticates with managed identity and is configured by **data collection rules**.
- A VM sends data only when it is **associated with a DCR** whose data sources include what you need.
- **VM insights** gives predefined performance charts and dependency maps using AMA + DCRs.
- KQL pipelines: filter with `where` (time first), shape with `project`/`extend`, aggregate with `summarize ... by ... bin(...)`, and visualize with `render`.
- `Heartbeat` proves a machine is alive; `AzureActivity` shows control-plane operations; `Perf` holds counters; `SigninLogs` holds Entra sign-ins.
- Generated `summarize` columns (`count_`, `avg_...`) have auto names — remember them when chaining operators.

## Hands-on challenge

1. Create a workspace `law-lab` (31-day retention is fine).
2. Enable **VM insights** on a test VM and let the portal create the DCR and install AMA for you.
3. Wait ~10 minutes, then run query #1 above — confirm your VM reports a Heartbeat.
4. Run query #5 and #6 against your VM. Compare average vs. peak CPU.
5. Modify query #9 to flag any VM with available memory under 2 GB, and render the result as a `timechart`.
