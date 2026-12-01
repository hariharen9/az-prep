---
title: "Cost Management"
description: "Analyze, control, and reduce Azure spend with cost analysis, budgets, alerts, and commitment-based savings."
order: 7
duration: 15
objectives:
  - "Navigate Cost Management + Billing and analyze costs by scope, service, resource, and tag"
  - "Create budgets with alert thresholds and action groups"
  - "Choose the right saving option: reservations, savings plans, or spot"
  - "Check spend on a free account and find per-resource costs"
  - "Use the pricing and TCO calculators for planning"
examTopics:
  - "AZ-104: Manage subscriptions and governance"
---

Governance is not only about *who may do what* — it is also about *how much it costs*. **Cost Management + Billing** is the Azure service for viewing, analyzing, and controlling spend, and AZ-104 expects you to drive budgets, alerts, and savings decisions with it.

## Cost Management + Billing

Cost Management is built into the portal: search **Cost Management + Billing**, or from any subscription blade select **Cost Management**. The two workhorses:

| Tool | What it does |
|---|---|
| **Cost analysis** | Interactive charts of actual + forecasted costs, sliceable by service, resource group, resource, location, tag, and time |
| **Cost alerts** | Email notifications when spending crosses budget thresholds or anomalous patterns appear |

**Scope** matters: cost analysis can run at management group, subscription, resource group, or even individual-resource scope (open the resource → **Cost management** → *View costs*). Everything inherits the subscription's billing data; a management-group scope rolls up all children.

> 💡 **Tip:** Cost data can lag by up to **8–24 hours**, and a brand-new subscription may show nothing for a day. Don't panic when today's spend is zero — and never use "today's cost" as evidence of a working deployment.

## Cost analysis in practice

Open **Cost analysis** and build a view:

1. Pick a scope (subscription by default) and a date range (this month, last 7 days, custom).
2. **Group by** Service, Resource group, **Tag** (see the tags lesson), or Location.
3. Toggle **Actual cost** vs **Amortized cost** — amortized spreads an upfront reservation purchase across the term, which is the honest view for committed spending.
4. Switch chart types: stacked column for trends, table for detail; **Export to Excel/CSV** for reporting.

To find the cost of **one specific resource**: open the resource's page → **Cost management → View costs**, or in cost analysis filter by Resource. This is the quickest exam-aligned answer to "how do I see what a single VM costs this month?"

## Budgets with alert thresholds

A **budget** sets a spending target for a scope (subscription, resource group, or filtered by tag/resource) and fires alerts at thresholds.

Creating one in the portal: **Cost Management + Billing → Budgets → + Add** → choose scope → set amount (monthly, reset period) → add **alert conditions** at percentages of the budget (e.g., 50%, 80%, 100%) → each threshold can email recipients **and/or trigger an action group** → save. Budgets also show a **forecast**: Azure predicts end-of-month spend and can alert on *forecasted* breach before it happens.

```powershell
# Create a budget of $100/month with a 90% alert threshold
New-AzConsumptionBudget -Amount 100 `
  -Name "monthly-budget" `
  -Category Cost `
  -TimeGrain Monthly `
  -StartDate 2025-01-01 `
  -EndDate 2026-01-01 `
  -ContactEmail "admin@contoso.com"
```

To go beyond email, wire the alert to an **action group** (email, SMS, webhook, logic app, function) so a breach can trigger automation — for example, a runbook that shuts down non-production VMs. The budget alert webhook posts to the action group's endpoint when the threshold is met.

> ⚠️ **Watch out:** A budget alert **does not stop spending** by itself. Azure bills you even past 100% of budget; the alert is a notification (unless you add automation via action groups to shut resources down). The exam tests this distinction.

```azurecli
# Check current usage/spend quickly from the CLI
az consumption usage list --top 5 --output table
```

## Saving money: commitments and spot

| Option | Commitment | Discount | Best for |
|---|---|---|---|
| **Reserved Instances / Reserved VM Instances** | 1 or 3 years, specific size/region | Up to ~72% vs pay-as-you-go | Steady, predictable workloads |
| **Azure Savings Plan** | 1 or 3 years, $/hour commitment | Up to ~65% | Flexible use across services/sizes/regions |
| **Spot VMs** | None | Up to ~90% | Interruptible workloads (batch, CI agents); Azure may **evict** the VM |
| **Reservations for other services** | 1/3 years | Varies | Azure SQL DB, Cosmos DB, Synapse, Blob storage, App Service, etc. |

Decision logic for the exam: predictable, always-on, fixed configuration → **reservation**; predictable *spend* but varying services/sizes → **savings plan**; fault-tolerant, interruptible → **spot**. Reservations and savings plans apply automatically to eligible usage; unused reservation hours are wasted (you pay regardless).

Other levers worth knowing: **auto-shutdown** on VMs (default schedule in portal), right-sizing with Azure Advisor / Cost Management recommendations, and **Azure Hybrid Benefit** (reusing Windows Server/SQL licenses).

## Planning tools

- **Pricing calculator** ([azure.microsoft.com/pricing/calculator](https://azure.microsoft.com/pricing/calculator)): configure services and estimate monthly cost before you deploy — supports reserved pricing, savings plans, and hybrid benefit toggles.
- **TCO calculator** ([azure.microsoft.com/pricing/tco/calculator](https://azure.microsoft.com/pricing/tco/calculator)): compares on-premises total cost of ownership (hardware, power, networking, labor) against an equivalent Azure deployment over 5 years. Use TCO for *migration business cases*, the pricing calculator for *solution estimates*.

## Free account spend and billing access

On a **free account**, you can check spending under **Cost Management + Billing** (or **Subscriptions → your subscription → Cost analysis**): the free credit appears, services free for 12 months are marked, and ** spending limits / alerts** protect you from surprise charges. The free account includes a spending limit that stops service when the credit is exhausted (on some offer types) — but resources you created past the free tier still bill, so check **cost analysis** by service to see exactly what is consuming credit.

> 📌 **Exam note:** Typical scenario wording: *"You must receive an email when monthly spend exceeds $500"* → **budget with an alert threshold** (Cost Management → Budgets). *"You must be notified and shut down non-prod VMs when the threshold is hit"* → budget alert **plus an action group** with a runbook. *"Estimate cost before deployment"* → **pricing calculator**. *"Justify migration to management"* → **TCO calculator**.

## Key takeaways

- **Cost analysis** slices actual and amortized costs by service, resource group, resource, location, and **tag** at any scope; data lags up to ~24 hours.
- **Budgets** define spending targets with percentage alert thresholds; alerts email people or trigger **action groups** — but **never stop spend by themselves**.
- **Reservations** (fixed, up to ~72% off), **savings plans** (flexible, up to ~65%), and **spot** (interruptible, up to ~90%) are the commitment-based savings options.
- **Pricing calculator** estimates deployments; **TCO calculator** builds on-prem vs Azure business cases.
- Per-resource cost: open the resource → **Cost management → View costs**, or filter cost analysis by resource.
- Free-account spend is visible in **Cost Management + Billing**, including credit usage and free-tier status.

## Hands-on challenge

Free-portal exercise (~10 minutes):

1. Open **Cost Management + Billing** from the portal top search. If prompted, select your subscription scope.
2. Open **Cost analysis**: set *View* to **Cost by service**, time range **Last 7 days**. Identify your top-costing service.
3. Change **Group by** to **Resource** and find the cost of a single resource you created in earlier lessons.
4. Create a budget: **Budgets → + Add** → scope: your subscription → amount **$1** (safe for a free account), reset **Monthly** → alert at **80% of budgeted amount** with your email → save. You now have a working alert pipeline at no cost.
5. Open the **Pricing calculator** at [azure.microsoft.com/pricing/calculator](https://azure.microsoft.com/pricing/calculator), add a **B1s Linux VM** and a **Blob storage** block, and read the estimated monthly total.
6. Explore **Azure Advisor** in the portal (search *Advisor*) and look under **Cost** for recommendations on your subscription.
7. Clean up: optionally delete the budget (**Budgets → ⋯ → Delete**).
