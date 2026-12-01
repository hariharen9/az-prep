---
title: "High Availability: Availability Sets and Zones"
description: "Understand fault domains, update domains, availability zones and the VM SLA tiers so you can design VMs that survive failures and maintenance."
order: 2
duration: 18
objectives:
  - "Explain fault domains vs update domains and the default counts"
  - "Recite the SLA impact of single VMs, availability sets and zones"
  - "Choose between availability sets and availability zones for a scenario"
  - "Describe planned vs unplanned maintenance"
examTopics:
  - "AZ-104: Deploy and manage Azure compute resources"
---

A single Azure VM carries a 99.9% connectivity SLA — roughly 43 minutes of downtime per month. When a workload must survive hardware failure, host patching or even a datacenter incident, you distribute VMs across Azure's physical infrastructure using **availability sets** or **availability zones**. Knowing exactly how each works — and which SLA each earns — is a reliable source of exam points.

## The failure model: fault domains vs update domains

Inside every Azure datacenter, hosts are partitioned in two dimensions:

- **Fault domain (FD)**: a rack-level isolation boundary sharing a common power supply and network switch. A hardware failure (power, switch, NIC) takes down everything in one fault domain. Placing VMs in different FDs means a single rack failure cannot take down your whole app.
- **Update domain (UD)**: a grouping of hosts that Microsoft patches/reboots *together* during planned maintenance. Updates roll through update domains one at a time, so at most one UD is offline during host maintenance.

**Default counts when you create an availability set: up to 3 fault domains and 5 update domains** (you can configure up to 2–3 FDs and up to 20 UDs, depending on region; 5 is the default UD count). VMs assigned to an availability set are spread across these domains by the platform automatically.

> ⚠️ **Watch out:** These domains apply **only to VMs in the same availability set**. An FD or UD number means nothing for VMs that aren't in the set. Also note: an availability set is created first, then VMs are *added* to it at creation time — an existing VM cannot be moved into an availability set without recreation.

```azurecli
az vm availability-set create \
  --resource-group rg-compute-weu \
  --name availset-web \
  --platform-fault-domain-count 3 \
  --platform-update-domain-count 5

for i in 1 2 3; do
  az vm create \
    --resource-group rg-compute-weu \
    --name vm-web0$i \
    --image Ubuntu2204 \
    --availability-set availset-web \
    --admin-username azureadmin \
    --generate-ssh-keys
done
```

## Planned vs unplanned maintenance

- **Unplanned maintenance**: hardware failure, network/power issues, VM host crash. Azure mitigates with fault domains and auto-recovery (reboot to a healthy host).
- **Planned maintenance**: Microsoft updates the underlying platform — patching hypervisors, upgrading firmware. Handled by rolling updates through update domains, and customers can see/receive notifications. Both types are delivered to *at most one update domain at a time* when VMs are in an availability set.

## VM SLAs

The connectivity SLA depends on how you deploy:

| Deployment | SLA | Requirement |
|---|---|---|
| Single VM | **99.9%** | Any VM (all OS types) |
| Single VM with Premium SSD/Ultra for **all** OS and data disks | **99.9%** | Same figure, guaranteed with premium storage |
| Availability set (2+ VMs) | **99.95%** | VMs must be in the same set |
| Availability zone (VMs spread across zones) | **99.99%** | VMs across 2+ zones |
| Single VM zonal with Premium SSD/Ultra on all disks | **99.99%** | Zonal single-VM option |

> 📌 **Exam note:** Memorize the ladder: **99.9 → 99.95 (set) → 99.99 (zones)**. A question saying "99.99% VM connectivity required" is always answered with **availability zones**, never an availability set. A question asking "cheapest way to reach 99.95%" is an availability set with two VMs.

## Availability zones

An Azure **region** is made of three or more physically separate **availability zones**: independent datacenters with their own power, cooling and networking within roughly 100 km of each other. A zone failure (fire, flood, grid outage) does not affect the other zones.

```azurecli
az vm create \
  --resource-group rg-compute-weu \
  --name vm-web-z1 \
  --image Ubuntu2204 \
  --zone 1 \
  --admin-username azureadmin \
  --generate-ssh-keys
```

You place VMs explicitly into zones (`--zone 1`, `--zone 2`…) and load-balance across them (Standard Load Balancer is zone-redundant by default). Not every region has zones; not every VM size is available in every zone of a region.

## Availability sets vs zones — when to use which

| Aspect | Availability set | Availability zone |
|---|---|---|
| Protects against | Rack/hardware failure, host patching | Whole-datacenter failure |
| Scope | Within one datacenter | Across datacenters in a region |
| Protection from | Unplanned + planned maintenance | Regional/datacenter outage |
| SLA (2+ VMs) | 99.95% | 99.99% |
| Configuration | Platform auto-distributes VMs | You choose the zone per VM |
| Can combine? | Set is scoped to one zone | A zone can contain a set |
| Cost | Free | Free |
| Migration | VM must be recreated to join | VM can't change zone after creation |

Decision guidance:

- **Both:** For maximum resilience, deploy multiple VMs across multiple zones *and* put the VMs in each zone into an availability set. This covers rack failure and datacenter failure.
- **Regions without zones:** only availability sets are available.
- **Cheap HA for non-critical apps:** a 2-VM availability set reaches 99.95%.
- **Mission-critical apps:** zones + set, plus region-pair disaster recovery for true DR.

> 💡 **Tip:** Availability sets and zones are **free** — you pay nothing extra for the HA configuration itself, only for the extra VMs. Don't confuse "free" with "protects everything": they don't protect against application bugs, OS corruption or accidental deletion.

## Combining zones and sets

A VM in a set lives in exactly one zone; a zone can host many sets. Common pattern for a 6-VM web tier at 99.99%: 3 VMs in zone 1 inside set A, 3 VMs in zone 2 inside set B, behind a zone-redundant Standard Load Balancer. You cannot, however, put one availability set *across* zones — each set is pinned to one zone.

## Key takeaways

- Fault domains protect against rack-level hardware failure; update domains limit blast radius of planned host maintenance.
- Default availability set: **up to 3 fault domains, 5 update domains** (UDs configurable up to 20).
- SLA ladder: single VM 99.9%, availability set 99.95%, VMs across zones 99.99%.
- An existing VM cannot be retrofitted into an availability set or moved between zones without recreating it.
- Zones = separate datacenters in a region; sets = spread within one datacenter.
- For max HA, combine zones (VMs across zones) with sets (VMs within each zone in a set).
- Both mechanisms are free; Standard Load Balancer is zone-redundant by default and is the usual front door for HA VM pools.

## Hands-on challenge

In one region that supports zones, build the 6-VM pattern from this lesson with the CLI: two availability sets (one per zone), three VMs in each, all in one resource group and VNet. Use `az vm list --show-details` and `az vm availability-set list` to confirm the zone and set assignments, then calculate which deployment option would have been cheapest to reach 99.95% instead.
