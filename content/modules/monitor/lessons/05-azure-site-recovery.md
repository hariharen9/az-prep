---
title: "Azure Site Recovery: Replication, Failover, and Recovery Plans"
description: "Design BCDR with RPO and RTO in mind, replicate Azure VMs between regions, and execute test, planned, and unplanned failovers."
order: 5
duration: 20
objectives:
  - "Define RPO and RTO precisely and match them to an organization's requirements"
  - "Describe ASR architecture: configuration, process, and mobility service components"
  - "Enable replication of an Azure VM to a secondary region and run test, planned, and unplanned failovers"
  - "Use recovery plans to orchestrate multi-VM failover with dependencies"
  - "Compare ASR and Azure Backup and know Azure region pairs"
examTopics:
  - "AZ-104: Implement and monitor an Azure infrastructure"
---

Azure Backup protects *data*. **Azure Site Recovery (ASR)** protects *workload continuity*: it keeps your VMs and services running (or quickly recoverable) in a secondary location when disaster strikes. For AZ-104, the required depth is: BCDR vocabulary, replication setup for Azure VMs, and the failover lifecycle.

## BCDR vocabulary: RPO vs RTO

Two terms examiners love, and people constantly swap:

| Term | Question it answers | Driven by | ASR example |
|---|---|---|---|
| **RPO** — Recovery Point Objective | *How much data can we afford to lose?* (measured backward in time from the disaster) | Replication frequency | ASR replicates continuously, so RPO is typically minutes |
| **RTO** — Recovery Time Objective | *How long can we afford to be down?* (measured from failure to service restored) | Failover speed, automation | ASR failover of VMs takes minutes; recovery plans speed it up |

> 💡 **Tip:** Memory hook — RPO = **P**oint in time (data loss), RTO = **T**ime to run (downtime). An org with RPO 15 min / RTO 2 hours tolerates losing 15 minutes of data and must be back online within 2 hours.

## ASR architecture for Azure-to-Azure replication

When you replicate an Azure VM from a primary to a secondary region, these pieces come into play:

- **Site Recovery service** (control plane) — orchestrates replication; in Azure-to-Azure scenarios you don't deploy a configuration server (that's for VMware/physical setups).
- **Mobility service (agent)** — installed on each protected VM (automatic push installation when you enable replication); captures disk writes and sends them to the cache storage account.
- **Cache storage account** — a standard storage account in the source region that receives replication data and stages it.
- **Target storage account** — the replica disks in the secondary region, continuously updated with changes.
- **Target resource group, vNet, and availability set** — where the failed-over VM will be created in the secondary region.

Data flow: **VM disk → Mobility service → cache account → (ASR service manages) → target storage disks in the secondary region**. Replication is asynchronous and continuous, which is why RPO is measured in minutes.

```azurecli
# Enable replication of an Azure VM to a secondary region (West Europe -> North Europe)
az resource create \
  --resource-group rg-monitor-lab \
  --name "vm01-replication" \
  --resource-type "Microsoft.RecoveryServices/vaults/replicationFabrics/replicationProtectionContainers/replicationProtectedItems" \
  --parent "vaults/rsv-dr" \
  --is-full-object \
  --properties '{"properties":{}}'
```

In practice you'll do this in the portal: choose the VM → **Disaster recovery** → pick target region → ASR creates the vault, cache account, and policy (or reuses them). The **replication policy** defines the **recovery point retention** (e.g., 24 hours of points) and **app-consistent snapshot frequency** (e.g., every 4 hours).

## Failover: test, planned, unplanned

| Failover type | Purpose | Effect on source |
|---|---|---|
| **Test failover** | Validate BCDR without impact; creates VMs in an isolated test network | No effect; source keeps running; cleanup removes test VMs |
| **Planned failover** | Scheduled events, maintenance, migrations; zero data loss | Source VMs shut down; final sync; direction can be reversed (fail back) |
| **Unplanned failover** | Real disaster (source region down); accepts some data loss up to RPO | Source unavailable; VMs come up in the secondary region from latest replica |

The lifecycle of a real failover: **Failover → Commit** (finalizes, target VMs are authoritative) → optionally **Fail back / reprotect** (replicate back to the original region once it recovers).

```powershell
# Test failover in PowerShell, then clean up
$vault = Get-AzRecoveryServicesVault -Name rsv-dr
$fabrics = Get-AzRecoveryServicesAsrFabric
$item = Get-AzRecoveryServicesAsrReplicationProtectedItem -ProtectionContainer $containers[0] -FriendlyName "vm01"
Start-AzRecoveryServicesAsrTestFailoverJob -ReplicationProtectedItem $item `
  -AzureVMNetworkId "/subscriptions/<sub>/resourceGroups/rg-dr/providers/Microsoft.Network/virtualNetworks/vnet-dr-test"
```

> ⚠️ **Watch out:** **Test failover requires a separate (non-production) vNet** in the target region — if you point it at the production DR network, you can cause IP conflicts and real disruptions. And a failover isn't finished until you **commit**; leaving it uncommitted keeps the job in a pending state.

## Recovery plans

A **recovery plan** groups VMs into ordered **groups** so they fail over together and in sequence, with manual or automated steps between groups. Classic example: group 1 = SQL VM (starts first), group 2 = web/app VMs (start after SQL), with a script between groups to update connection strings. Recovery plans reduce RTO by automating the boot order and dependencies.

## ASR vs Azure Backup

| | Azure Backup | Azure Site Recovery |
|---|---|---|
| Protects | Data (recovery points) | Workload availability (replicated VMs) |
| Granularity | VM, disk, file, folder | Entire VM (bootable replica) |
| Recovery | Restore from a point in time | Fail over and run in the secondary region |
| RPO | Hours (backup schedule) | Minutes (continuous replication) |
| Cost driver | Backup storage + protected instances | Replicated storage + per-VM protection |
| Together | Yes — best practice: ASR for continuity, Backup for point-in-time data recovery (e.g., ransomware rollback) | |

> 📌 **Exam note:** If the question says "business continuity during a region outage / keep VMs running," the answer is **ASR**. If it says "recover data from yesterday / deleted file," it's **Azure Backup**. Both use Recovery Services vaults, but they're different features.

## Azure region pairs

Most regions are paired with another region in the same geography (e.g., **West Europe ↔ North Europe**, **East US ↔ West US**). Pairing gives: prioritized recovery of one region per pair, sequential platform updates, and metadata replication within geography. For Azure-to-Azure **cross-region replication, the target must typically be an Azure region**; ASR supports replication to a secondary region of your choice (region pairs are recommended for best platform support and update sequencing). **Zone-redundant (ZRS) storage and Availability Zones** handle intra-region resilience; ASR handles inter-region.

## Key takeaways

- **RPO** = acceptable data loss (replication frequency); **RTO** = acceptable downtime (failover speed).
- Azure-to-Azure replication uses the **mobility service agent**, a **cache storage account**, and **target storage** in the secondary region — no configuration server needed.
- **Test failover** is non-disruptive and needs an isolated vNet; **planned failover** is zero-data-loss and shuts the source down; **unplanned failover** is for real disasters.
- A failover job ends only after **commit**; **reprotect/fail back** reverses direction when the source region recovers.
- **Recovery plans** order VM groups with scripts/manual steps to honor dependencies and cut RTO.
- **Backup = data recovery; ASR = workload continuity** — most mature deployments use both.
- Azure **region pairs** (e.g., West Europe ↔ North Europe) provide prioritized, sequenced disaster-recovery behavior within the same geography.

## Hands-on challenge

1. Pick a test VM and enable **disaster recovery** to a paired region via the portal; note the vault, cache account, and replication policy ASR creates.
2. Watch **Replicated items** until initial replication reaches 100%, then check the **RPO** shown for the VM.
3. Run a **test failover** into a throwaway vNet, verify the test VM boots, then run **cleanup test failover**.
4. Create a **recovery plan** with two groups (a "database" VM in group 1, an "app" VM in group 2) and review the boot-order logic.
5. Document your design: what RPO and RTO does this setup give you, and what would you change to meet RPO 5 minutes / RTO 1 hour?
