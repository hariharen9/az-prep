---
title: "Azure Monitor Overview: Metrics, Logs, and the Data Platform"
description: "Understand the pillars of Azure Monitor — metrics, logs, and the activity log — and how diagnostic settings route telemetry into a workspace."
order: 1
duration: 15
objectives:
  - "Explain the difference between Azure Monitor metrics and logs, and when to use each"
  - "Describe what the Azure activity log records, its retention, and how to export it"
  - "Configure diagnostic settings to route platform telemetry to a Log Analytics workspace, storage account, or Event Hub"
  - "Describe the relationship between Azure Monitor and Log Analytics workspaces"
examTopics:
  - "AZ-104: Implement and monitor an Azure infrastructure"
---

Azure Monitor is the unified observability service for the entire Azure platform. It collects, analyzes, and acts on telemetry from your cloud and on-premises environments, helping you maximize availability and performance. In AZ-104 terms, your job is not just to *read* monitoring data, but to **configure where data flows** — which is exactly what diagnostic settings are for.

## The three layers of Azure Monitor data

Azure Monitor organizes telemetry into a data platform with two fundamental store types: **metrics** and **logs**. Understanding which is which is a guaranteed exam point.

| Characteristic | Metrics | Logs |
|---|---|---|
| Data type | Numerical, time-stamped values | Rich, structured records (JSON rows) |
| Structure | Lightweight, pre-aggregated | Arbitrary schema per table |
| Analysis | Fast near-real-time math (avg, min, max, count) | Complex queries with Kusto Query Language (KQL) |
| Retention | 93 days for platform metrics | Varies by table (activity log free retention: 90 days) |
| Alerting | Metric alerts (lowest latency, cheapest) | Log alerts (scheduled queries) |
| Examples | CPU percentage, network in/out, request count | Activity log events, sign-in records, syslog, IIS logs |

> 💡 **Tip:** If a question says "you need the fastest, cheapest alert on a numeric threshold like CPU > 90%," the answer is a **metric alert**. If the question needs correlating, searching, or aggregating across complex records, it's a **log query / Log Analytics** answer.

## The pillars (data sources)

Azure Monitor collects from several sources, each landing in metrics, logs, or both:

- **Activity log** — platform-level records of *control plane* operations: who created, updated, or deleted a resource. It answers "who changed my VM's SKU yesterday?"
- **Resource logs** — *data plane* telemetry emitted *by* a resource (e.g., a Key Vault audit trail, NSG flow logs, a web app's HTTP logs). **These are not collected until you create a diagnostic setting.**
- **Host and guest OS data** — CPU, memory, disk, and processes from inside VMs, collected via agents (covered in the next lesson).
- **Application data** — Application Insights collects availability, performance, and usage telemetry for your applications.

## The activity log: what it records and how long it's kept

The activity log is a **platform log** that is enabled automatically — you do nothing to start it. It records every write operation (`PUT`, `POST`, `DELETE`) on resources in your subscription, including who initiated it, when, and the outcome. Read operations and operations of resources outside Azure (like the classic portal login events, which live in Microsoft Entra ID sign-in logs) are not included.

Key facts to memorize:

- Retention in the Azure portal (without configuration): **90 days**.
- It is **free** and available per subscription.
- It is viewable in the portal under **Activity Log**, or queried in Log Analytics via the `AzureActivity` table — but only *after* you export it.

### Exporting the activity log

The 90-day portal retention is not enough for auditing. Export the activity log (and all resource logs) using a **diagnostic setting** at subscription scope, sending to:

- A **Log Analytics workspace** (for KQL queries and longer retention)
- An **Azure storage account** (cheap archival — exported in hourly JSON blobs)
- An **Event Hub** (streaming to external SIEMs such as Splunk or an Azure-hosted analytics solution)

```azurecli
# Export the subscription activity log to a Log Analytics workspace
az monitor diagnostic-settings subscription create \
  --name activity-to-workspace \
  --location westeurope \
  --workspace /subscriptions/<sub-id>/resourceGroups/rg-monitor/providers/Microsoft.OperationalInsights/workspaces/law-prod \
  --logs '[{"category":"Administrative","enabled":true},{"category":"Security","enabled":true},{"category":"ServiceHealth","enabled":true}]'
```

> 📌 **Exam note:** "Diagnostic settings for the *activity log*" are configured at the **subscription** level, not on individual resources. Resource-level diagnostic settings cover resource logs only. Expect a question that tests whether you know which scope to use.

## Diagnostic settings on every resource

Any Azure resource that emits platform logs supports a diagnostic setting. It defines:

1. **Categories** of logs and metrics to collect (e.g., `AllMetrics`, audit, request categories).
2. **One or more destinations**: Log Analytics workspace, storage account, Event Hub, or a partner destination.

You can create up to **five diagnostic settings** per resource, and each resource can send data to a **maximum of five destinations** (one per type plus partner). Destinations don't have to be in the same region as the resource, though same-region is best practice for latency.

```azurecli
# Enable NSG flow logs destination + metrics for a VM's diagnostic setting
az monitor diagnostic-settings create \
  --resource $VM_ID \
  --name vm-diagnostics \
  --workspace $WORKSPACE_ID \
  --metrics '[{"category":"AllMetrics","enabled":true}]'
```

> ⚠️ **Watch out:** Diagnostic settings are **not retroactive**. Data flows only from creation forward. If someone asks "why is my workspace empty for last week?", the answer is that the setting didn't exist yet.

## Azure Monitor and the Log Analytics workspace

A **Log Analytics workspace** is the storage and query engine for Azure Monitor *logs*. Metrics live in the Azure Monitor metrics store (time-series database); logs land in workspaces. The relationship:

- Azure Monitor is the **service/umbrella**; Log Analytics is the **feature** (the workspace and log-query experience inside it).
- One workspace can collect logs from resources in any region and any subscription (within the same Microsoft Entra tenant, or cross-tenant with specific setups).
- Data in a workspace is organized into **tables** (e.g., `Heartbeat`, `AzureActivity`, `Perf`, `SigninLogs`) and queried with **KQL** in Log Analytics.
- Workspaces also back other services: Microsoft Sentinel, Microsoft Entra ID diagnostics, Container Insights, and VM insights.

### Workspace design at a glance

| Design decision | Typical guidance |
|---|---|
| Workspace per environment (prod/dev) | Separate for access control and retention policies |
| Workspace per region vs. central | Central workspace simplifies cross-resource queries and alerts |
| Access control mode | Resource-context vs. workspace-context permissions |
| Daily cap | Set to control cost; alerts fire at the threshold |

## Application Insights (a mention, not a deep dive)

**Application Insights** is the APM (application performance monitoring) part of Azure Monitor. It collects request rates, response times, failure rates, dependency calls, exceptions, and custom telemetry from your applications — instrumented via an SDK, auto-instrumentation, or the **OpenTelemetry** distribution. Its data can live in a classic resource or, in the modern **workspace-based** model, in a Log Analytics workspace. For AZ-104, know that Application Insights exists, it's for *application* telemetry (as opposed to *infrastructure* telemetry), and its data can be queried alongside other logs when workspace-based.

## Putting it together

A typical monitoring pipeline looks like this:

**Resources** → (agents + diagnostic settings) → **Metrics store + Log Analytics workspace** → **KQL queries, workbooks, dashboards** → **Alert rules + action groups**

As an AZ-104 administrator you'll be responsible for the middle of that chain: making sure the right data gets to the right place.

## Key takeaways

- Azure Monitor's data platform has two stores: **metrics** (numeric, fast, 93-day platform retention) and **logs** (rich records, queried with KQL).
- The **activity log** records control-plane write operations per subscription, is retained 90 days in the portal by default, and is free.
- Export the activity log with a **subscription-level diagnostic setting** to a workspace, storage account, or Event Hub.
- **Resource logs are not collected until a diagnostic setting exists**; settings support up to five destinations and are not retroactive.
- A **Log Analytics workspace** is the store and query engine for Azure Monitor logs, organized into tables queried with KQL.
- **Application Insights** handles application-level telemetry (requests, failures, dependencies), typically workspace-based today.
- The monitoring pipeline is: resources → diagnostic settings/agents → metrics + workspace → queries → alerts.

## Hands-on challenge

1. Create a Log Analytics workspace named `law-lab` in your resource group `rg-monitor-lab`.
2. Create a diagnostic setting on a resource of your choice (e.g., a storage account) that sends both `AllMetrics` and its audit categories to `law-lab`.
3. Configure a **subscription-level** diagnostic setting that exports the activity log's `Administrative` and `ServiceHealth` categories to `law-lab`.
4. In the portal, open **Activity Log** and find the `Create or Update` event for your workspace — note who performed it and the correlation ID.
5. In `law-lab`, run the KQL query `AzureActivity | take 10` and confirm rows are flowing. (Full KQL is coming in the next lesson.)
