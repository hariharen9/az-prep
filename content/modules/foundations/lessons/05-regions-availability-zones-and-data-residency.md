---
title: "Regions, Availability Zones, and Data Residency"
description: "Where your Azure resources physically live: regions, region pairs, geographies, availability zones, and what it all means for SLAs."
order: 5
duration: 20
objectives:
  - "Define regions, geographies, and region pairs"
  - "Explain data residency and why it constrains where you deploy"
  - "Describe availability zones and differentiate zonal vs zone-redundant services"
  - "Compare availability sets with availability zones"
  - "Relate these choices to SLA percentages"
examTopics:
  - "Prerequisite knowledge"
---

## Regions: the physical map of Azure

A **region** is a geographic area on the planet containing at least one, but typically multiple, datacenters connected by a low-latency dedicated network. When you create a resource you pick its region — say **West Europe** (Netherlands) or **East US** (Virginia) — and that determines where the physical hardware running your VM actually sits, and roughly how far your data must travel to reach users.

Three practical criteria for choosing a region:

1. **Latency to users** — pick the region closest to your customers.
2. **Data residency / compliance** — some data must legally stay in a country or area.
3. **Service and pricing** — not every service is in every region, and pricing varies slightly by region.

Azure publishes its full region list with a live status map at **azure.microsoft.com/explore/global-infrastructure/geographies**. In 2025 there are 60+ Azure regions across more than 140 availability zones worldwide.

> 💡 **Tip:** Some regions are **limited-access** (you must apply, e.g. certain government or disaster-recovery regions) and some are **preview** regions hosting new services early. For normal work, any *public* region in the picker is available to you.

## Geographies and region pairs

A **geography** is a discrete market — usually a continent or country boundary — that preserves data residency and compliance guarantees. Examples: *Europe*, *United States*, *Brazil*, *India*. Data stored in a geography (outside exceptions like Brazil) is not replicated outside it.

Within a geography, each region is **paired with another region** at least 300 miles away:

| Primary region | Paired region | Geography |
|---|---|---|
| East US | West US | United States |
| West Europe | North Europe | Europe |
| Brazil South | South Central US | Brazil (paired *outside* its geography) |

Why pairs matter:

- **Platform updates roll out sequentially** across the pair — one region patched at a time, limiting blast radius.
- **Broad outages trigger recovery into the pair** — some platform services (like geo-redundant storage, GRS) replicate automatically to the paired region.
- **Priority in disasters:** one region of each pair is restored first.

Note the Brazil South exception: its pair lies outside its geography because there is no in-country partner — a classic exam fact.

## Data residency

**Data residency** is the legal/geographic rule about where customer data is *physically stored*. Regulations such as the EU's GDPR require that personal data of EU citizens stay within approved boundaries. Because Azure geographies map onto those boundaries, choosing the right region is a *compliance* decision, not just a performance one. If your customer base is in the EU and your regulator says "data stays in the EU," you deploy in a European region — and GRS replication to the pair keeps you inside the geography.

## Availability zones

A single datacenter can lose power, flood, or catch fire. **Availability zones (AZs)** are the answer: within a *supported* region, Azure maintains **three or more physically separate datacenter groups**, each with independent power, cooling, and networking. These zones are connected by very low-latency private links so multi-zone deployments still behave like one region.

Terminology you must get right:

| Term | Meaning | Example |
|---|---|---|
| **Zonal** (pinned) service | You *choose* the specific zone(s) a resource is pinned to | A VM placed in Zone 1 |
| **Zone-redundant** service | Azure *automatically spreads* the resource across three zones | A zone-redundant storage account, or a VM scale set spanning zones |
| **Non-regional / always available** | Global services with no regional dependency | Microsoft Entra ID, Azure DNS, Azure Front Door |

If you deploy a VM as zonal in Zone 1 and Zone 1 fails, that VM is down until the zone recovers. If you deploy two VMs — one in Zone 1, one in Zone 2 — a single-zone failure takes down only one. If your service is *zone-redundant*, a single-zone failure causes (at most) a brief blip; Azure handles the failover for you.

### Availability sets vs availability zones

| | **Availability set** | **Availability zone** |
|---|---|---|
| Protects against | Hardware/rack failure *and* planned maintenance within one datacenter | Entire-datacenter loss |
| Scope | Fault domains (2–3) and update domains (up to 20) inside one datacenter | Separate datacenter groups across the region |
| Use when | Region has no AZ support, or legacy configuration | Modern default in any AZ-supported region |
| Notable | Can't be changed after VM creation; VM must be added at creation time | Requires an AZ-supported region and VM size |

**Fault domains** share a common power and network switch (like a server rack); **update domains** group VMs so planned maintenance reboots them group by group, not all at once. You cannot convert an existing VM between availability set and zone — the choice is made at VM creation.

> ⚠️ **Watch out:** Availability sets protect against *datacenter-internal* failures; zones protect against *datacenter loss*. An exam question saying "an entire datacenter burns down" is asking about zones (or region pairs), never about availability sets.

## SLA implications

A **Service Level Agreement (SLA)** is Microsoft's availability commitment — e.g. 99.9% — with service credits if it's missed. Key rules:

- **No SLA exists for a single free-tier or single-instance VM** (unless it's a *premium* SSD single instance, which gets 99.9%).
- **Two or more VMs in an availability set** → 99.95%.
- **Two or more VMs across availability zones** → 99.99%.
- **Zone-redundant services** publish their own higher SLAs (e.g. zone-redundant SQL Database at 99.99%).

Nine-digits arithmetic: 99.9% allows about **8.76 hours** of downtime a year; 99.99% allows about **52.6 minutes**. Multiply SLAs *across* dependent services, which always makes the total lower — an app on a 99.95% service behind a 99.99% service yields roughly 99.94%.

> 📌 **Exam note:** Memorize the trio: **1 VM (no SLA) < 2+ VMs in an availability set (99.95%) < 2+ VMs across zones (99.99%)**. And know that the SLA is void if you expose only one instance or violate the documented configuration.

## Key takeaways

- A **region** is a set of datacenters in a geographic area; choose regions by latency, compliance, and available services/pricing.
- A **geography** is a market boundary (e.g. Europe, United States) that enforces **data residency**; region **pairs** within it provide sequential updates, paired replication, and disaster-recovery priority — with Brazil South's pair outside its geography as the exception.
- **Availability zones** are ≥3 separate datacenter groups within a supported region; **zonal** = you pin resources to a zone, **zone-redundant** = Azure spreads them automatically, and services like Entra ID are **non-regional**.
- **Availability sets** guard against in-datacenter hardware and maintenance failures via fault/update domains; **zones** guard against whole-datacenter loss; you can't convert between them after creation.
- SLAs scale with redundancy: single VM no SLA → availability set 99.95% → zones 99.99%; multi-service totals multiply downward.
- Data residency is a legal requirement that region (and geography) choice must satisfy before performance considerations.

## Hands-on challenge

1. **Explore regions and zones from Cloud Shell:**
   ```bash
   # List regions available to your subscription
   az account list-locations --output table

   # Check zone support for a region
   az vm list-skus --location eastus --zone --output table | head -20
   ```
   - Notice which resource types and sizes support zones in East US.
2. **Compare SLAs in the portal:**
   - Search **Virtual machines** → **Create** → and on the **Availability** tab (under Availability options) cycle between **No infrastructure redundancy required**, **Availability set**, and **Availability zones** — read the descriptions; the SLA implications you learned appear right in the portal.
   - Cancel the creation without deploying anything (no cost incurred).
