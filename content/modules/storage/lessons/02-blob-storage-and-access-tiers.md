---
title: "Blob Storage and Access Tiers"
description: "Work with containers and blob types, hot/cool/cold/archive tiers, lifecycle policies, and blob data-protection features."
order: 2
duration: 25
objectives:
  - "By the end you will be able to create containers and choose the right blob type"
  - "By the end you will be able to select and change access tiers and rehydrate archived blobs"
  - "By the end you will be able to author a lifecycle management policy in JSON"
  - "By the end you will be able to configure soft delete, versioning and snapshots"
examTopics:
  - "AZ-104: Implement and manage storage"
---

## Containers and blob types

Blobs live in **containers**. A container is created under the account's blob endpoint and, by default, has **no public access** — access comes from the account key, a SAS, or Microsoft Entra roles.

```azurecli
az storage container create \
  --account-name stgappdata2025demo \
  --name images \
  --auth-mode login
```

Three blob types:

| Type | Optimized for | Can you modify content? |
| --- | --- | --- |
| **Block blob** | Discrete objects: documents, images, backups, logs | Yes — upload blocks, commit them; up to ~190.7 TiB |
| **Append blob** | Append-only workloads: auditing, logging | Only by appending to the end; existing blocks are immutable |
| **Page blob** | Random read/write: VHD disks for VMs | Yes — random 512-byte pages; up to 8 TB (or premium larger) |

> 💡 **Tip:** VM OS and data disks are page blobs behind the scenes. If a scenario mentions "VHD" — think page blob.

## Access tiers

| Tier | Target data | Relative cost | Retrieval |
| --- | --- | --- | --- |
| **Hot** | Frequently accessed | Highest storage, lowest access | Instant |
| **Cool** | Infrequently accessed (≥ 30 days) | Lower storage, higher access | Instant, small per-GB retrieval fee |
| **Cold** | Rarely accessed (≥ 90 days) | Lower storage than cool, higher access cost | Instant, higher retrieval fee |
| **Archive** | Compliance/backup, ≥ 180 days | Lowest storage | Offline — must **rehydrate** first (hours), high retrieval cost |

Key facts:

- The tier can be set **per blob** (in GPv2) or as the **default account-level tier**.
- Archive is available **only at the blob level**, never account level.
- **Changing tiers** is an online operation **hot ↔ cool ↔ cold**, and hot/cool/cold → archive is instant.
- **Archive → hot/cool/cold** requires **rehydration**: *Standard priority* (up to ~15 hours) or *High priority* (under 1 hour for blobs under 10 GB, billed at a premium).
- An **early deletion fee** applies if a blob is deleted or moved out of a tier before its minimum: cool 30 days, cold 90 days, archive 180 days.

> ⚠️ **Watch out:** You **cannot** read an archived blob directly. Reading it while archived fails until rehydration completes. Snapshotting an archived blob is also not possible.

```azurecli
# Move a blob to cool
az storage blob set-tier \
  --account-name stgappdata2025demo \
  --container-name images \
  --name report.pdf \
  --tier Cool

# Start rehydration from archive to hot, high priority
az storage blob set-tier \
  --account-name stgappdata2025demo \
  --container-name images \
  --name old-backup.vhd \
  --tier Hot \
  --rehydrate-priority High
```

## Lifecycle management policies

Lifecycle management (LCM) automates tier moves and deletions based on **last modified** or **last accessed** time. Rules are defined in JSON and applied at account level (preview for containers).

```json
{
  "rules": [
    {
      "enabled": true,
      "name": "tierOldBlobsThenDelete",
      "type": "Lifecycle",
      "definition": {
        "filters": {
          "blobTypes": ["blockBlob"],
          "prefixMatch": ["images/"]
        },
        "actions": {
          "baseBlob": {
            "tierToCool": { "daysAfterModificationGreaterThan": 30 },
            "tierToArchive": { "daysAfterModificationGreaterThan": 90 },
            "delete": { "daysAfterModificationGreaterThan": 365 }
          },
          "snapshot": {
            "delete": { "daysAfterCreationGreaterThan": 90 }
          }
        }
      }
    }
  ]
}
```

```azurecli
az storage account management-policy create \
  --account-name stgappdata2025demo \
  --resource-group rg-storage-demo \
  --policy @lifecycle.json
```

> 📌 **Exam note:** LCM runs **once per day**. Days are counted after *last modified* (or last accessed, if enabled). Know the JSON keys: `rules`, `filters` (`blobTypes`, `prefixMatch`), `actions` (`baseBlob`, `snapshot`, `version`).

## Data protection features

| Feature | What it protects against |
| --- | --- |
| **Blob versioning** | Overwrites/deletes — previous version kept automatically |
| **Soft delete for blobs** | Deletion — blob recoverable for a retention period (1–365 days) |
| **Soft delete for containers** | Container deletion — recoverable for retention period |
| **Snapshots** | Point-in-time read-only copy, created **manually** by you |
| **Immutability policies** | Regulatory WORM — write-once-read-many, time-based or legal hold |

**Versioning**: when enabled, overwriting or deleting a blob creates a **previous version** automatically. Delete the current blob and you can restore it from the latest version (which becomes the current one).

**Soft delete**: a deleted blob goes to a "deleted blobs" list for the retention window and can be undeleted. The same concept exists for containers. You can undelete a soft-deleted blob **with its versions and snapshots** in one action.

**Snapshots** are **manual**, point-in-time, read-only copies you trigger yourself. They persist as long as you keep them and cost storage for the delta. A snapshot survives even if the source blob is deleted (when soft delete/versioning also cover it, depending on configuration).

```azurecli
# Take a manual snapshot
az storage blob snapshot \
  --account-name stgappdata2025demo \
  --container-name images \
  --name report.pdf \
  --auth-mode key
```

**Immutability** (WORM): a *time-based retention policy* blocks modification/deletion until the interval expires; a *legal hold* has no end date until explicitly cleared. Container-level only, and version-level immutability allows tier changes.

> ⚠️ **Watch out:** LCM `delete` actions respect immutability — a blob under an immutability policy or legal hold will **not** be deleted by lifecycle rules until released.

## Key takeaways

- Block blobs = general objects, append blobs = logs, page blobs = VHDs.
- Tiers: hot → cool → cold → archive, trading storage price for access price; archive is blob-level only and offline.
- Tier changes among online tiers are instant; archive rehydration takes up to 15 h (standard) or under ~1 h (high priority).
- Early-deletion fees: cool 30 d, cold 90 d, archive 180 d.
- Lifecycle policies are JSON, run daily, and can tier or delete base blobs, versions and snapshots by age.
- Versioning, soft delete (blobs and containers), and snapshots each protect against different loss scenarios.
- Immutability policies provide WORM compliance; lifecycle deletes honor them.

## Hands-on challenge

1. Create containers `images` and `archive` in your lab account; upload two files to `images`.
2. Manually set one blob to `Archive`, then attempt to download it and observe the error.
3. Start rehydration with `--rehydrate-priority High` and poll `az storage blob show` until `archiveStatus` clears.
4. Write a lifecycle policy JSON that moves `images/*` blobs to cool after 7 days and deletes snapshots after 30 days; apply it with the CLI.
5. Enable blob soft delete (7 days) and versioning in the portal (**Data management → Data protection**), delete a blob, and restore it from the deleted-blobs list.
