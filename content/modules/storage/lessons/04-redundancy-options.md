---
title: "Redundancy Options"
description: "Compare LRS, ZRS, GRS, GZRS, RA-GRS and RA-GZRS, read from the secondary endpoint, and understand failover and conversion rules."
order: 4
duration: 20
objectives:
  - "By the end you will be able to compare all six redundancy options by durability, zones and cost"
  - "By the end you will be able to read from the secondary endpoint of a read-access account"
  - "By the end you will be able to decide which redundancy fits a given availability and DR requirement"
  - "By the end you will be able to explain account failover and the allowed conversion directions"
examTopics:
  - "AZ-104: Implement and manage storage"
---

## The six options

Redundancy answers two questions: **how many copies**, and **where** — same rack (LRS), across availability zones (ZRS), or to a secondary region (GRS).

| Option | Copies | Location of copies | Availability zones | Read access to secondary | Durability (objects/year) |
| --- | --- | --- | --- | --- | --- |
| **LRS** | 3 | One datacenter, one region | ❌ | ❌ | ~11 nines |
| **ZRS** | 3 | 3 availability zones in the primary region | ✅ | ❌ | ~12 nines |
| **GRS** | 6 | 3× LRS in primary + 3× LRS in paired secondary region | ❌ | ❌ | ~16 nines |
| **GZRS** | 6 | 3× ZRS in primary + 3× LRS in secondary | ✅ | ❌ | ~16 nines |
| **RA-GRS** | 6 | Like GRS | ❌ | ✅ | ~16 nines |
| **RA-GZRS** | 6 | Like GZRS | ✅ | ✅ | ~16 nines |

Price rises down the table; archive tier is not available in GRS/GZRS secondary replication contexts (archive tier requires LRS/ ZRS/GRS primary but rehydration works in LRS/ZRS accounts — for exam purposes, remember archive is not supported on premium or with zone-redundant secondary in some cases).

> 💡 **Tip:** Decode the acronyms: **L**=Locally redundant, **Z**=Zone, **G**=Geo, **RA**=Read Access. "G" implies an extra LRS copy set in the paired region; "GZ" makes the primary side zone-redundant.

## The secondary endpoint and read access

RA-GRS and RA-GZRS expose a **secondary endpoint**:

```
Primary:  https://stgappdata2025demo.blob.core.windows.net
Secondary:https://stgappdata2025demo-secondary.blob.core.windows.net
```

```powershell
Get-AzStorageAccount -ResourceGroupName rg-storage-demo -Name stgappdata2025demo |
  Select-Object -ExpandProperty SecondaryEndpoints
```

- Replication to the secondary is **asynchronous**; the effective RPO is typically **under 15 minutes** but there is **no SLA** on the lag.
- Reads against the secondary can return slightly stale data; apps should handle eventual consistency.
- The secondary is **read-only** for RA-* accounts; for GRS/GZRS (without RA) it is not readable at all until failover.

> ⚠️ **Watch out:** "My boss needs to read data from the secondary region for reporting" → **RA-GRS**. "We must survive a regional outage with no data loss in the secondary" → GRS/GZRS **+ failover**. "A datacenter failure but the region is fine" → LRS→ZRS discussion.

## Account failover (customer-initiated)

With GRS, GZRS, RA-GRS or RA-GZRS, you can trigger **account failover** if the primary region becomes unavailable: the secondary becomes the new primary and the account becomes **locally redundant (LRS)** in that region. To regain geo-redundancy, reconfigure replication — Azure re-copies data back to the (now different) paired region.

```azurecli
# Initiate failover (cannot be cancelled once started)
az storage account failover \
  --name stgappdata2025demo \
  --resource-group rg-storage-demo \
  --yes
```

Facts to memorize:

- Failover changes the storage account's **region**; the account name/URLs stay the same.
- Data written after the last replicated change may be **lost** (asynchronous replication).
- After failover, the redundancy is **LRS** until you explicitly upgrade it.
- Portal path: **Storage account → Overview → Prepare for failover**.

## Choosing redundancy

| Requirement | Choose |
| --- | --- |
| Cheapest, data can be re-created | LRS |
| High availability within the region (datacenter/zone failure) | ZRS |
| Regional disaster recovery, lowest DR cost | GRS |
| Regional DR + zone resilience in primary | GZRS |
| DR + read the secondary locally (reporting, read scaling) | RA-GRS |
| DR + zone resilience + secondary reads | RA-GZRS |

## Changing redundancy — rules and directions

- You can switch between configurations **in the same group** in one step: LRS ↔ ZRS, LRS ↔ GRS/RA-GRS, LRS ↔ GZRS/RA-GZRS.
- You **cannot switch directly** from ZRS to GRS/GZRS (or RA-* variants) or back — you must go **through LRS** as an intermediate step (ZRS → LRS → GRS).
- You **cannot switch from/to premium** accounts, and ZRS is not available in every region.
- Changing redundancy does not interrupt access, but GRS/GZRS conversions involve a period where the secondary copy is being built.

```azurecli
# Convert LRS -> GRS
az storage account update \
  --name stgappdata2025demo \
  --resource-group rg-storage-demo \
  --sku Standard_GRS
```

> 📌 **Exam note:** When a question offers "upgrade ZRS to GZRS directly", it is a trap — the path is ZRS → LRS → GZRS. Also, the **secondary region is determined by the Azure region pairing** — you cannot choose an arbitrary secondary.

## Key takeaways

- LRS = 3 copies, one datacenter; ZRS = 3 copies, 3 zones; GRS/GZRS add an async copy in the paired region.
- RA-* variants expose a `-secondary` read endpoint for the paired region.
- Geo replication RPO is typically < 15 minutes but not SLA-guaranteed — expect possible data loss at failover.
- Customer-initiated failover promotes the secondary, which then becomes LRS.
- Conversion rules: LRS can move anywhere; ZRS to geo-redundant requires passing through LRS.
- Choose by requirement: cost (LRS), zone HA (ZRS), DR (GRS/GZRS), secondary reads (RA-*).

## Hands-on challenge

1. Check which redundancy options are available in your region: `az storage account list --query "[].{name:name,sku:sku.name}" -o table`, then review the region's zone support in the portal's *Change replication strategy* blade.
2. Create two accounts: one `Standard_LRS`, one `Standard_RAGRS`, in the same resource group.
3. On the RA-GRS account, fetch the secondary endpoints via PowerShell and read a blob list from the `-secondary` URL.
4. Convert the LRS account to GRS with the CLI, then attempt a direct ZRS→GRS conversion on a third account and observe the portal's guidance about the intermediate step.
5. (Concept only — don't run on production data) Walk through **Prepare for failover** in the portal and read the warnings about potential data loss and post-failover LRS state.
