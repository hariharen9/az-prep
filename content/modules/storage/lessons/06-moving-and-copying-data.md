---
title: "Moving and Copying Data"
description: "Move data with AzCopy, Storage Explorer, Import/Export, and Data Box, and replicate objects between accounts."
order: 6
duration: 20
objectives:
  - "By the end you will be able to authenticate and transfer data with AzCopy, including sync"
  - "By the end you will be able to use Azure Storage Explorer for GUI-based transfers"
  - "By the end you will be able to choose Import/Export vs Data Box based on data volume and direction"
  - "By the end you will be able to configure object replication between two accounts"
examTopics:
  - "AZ-104: Implement and manage storage"
---

## AzCopy

**AzCopy** is a command-line utility for copying data to, from and between storage accounts. It is the exam's default answer for scripting large, parallel, resumable transfers. AzCopy V10 works on Windows, Linux and macOS.

Authentication — the recommended way is Entra ID:

```powershell
azcopy login                       # interactive browser sign-in
azcopy login --identity            # managed identity (system-assigned)
# Then transfer using a resource URL, no SAS needed:
azcopy copy "D:\logs\*" "https://stgappdata2025demo.blob.core.windows.net/logs?sv=..." 
```

Common commands:

```bash
# Copy a folder of files into a container (recursive)
azcopy copy '/data/exports' 'https://stgappdata.blob.core.windows.net/exports?SAS' --recursive

# Copy between two storage accounts (must append SAS to both, or use login on the source side)
azcopy copy 'https://src.blob.core.windows.net/c1?SAS1' 'https://dst.blob.core.windows.net/c1?SAS2' --recursive

# Synchronize: mirror a directory to a container, copying only changed files
azcopy sync '/data/exports' 'https://stgappdata.blob.core.windows.net/exports?SAS' --recursive

# Remove blobs not present locally anymore
azcopy sync '/data/exports' 'https://stgappdata.blob.core.windows.net/exports?SAS' --recursive --delete-destination=true
```

Useful flags: `--recursive`, `--recursive` for directories, `--include-pattern` / `--exclude-pattern`, `--cap-mbps` (throttle), `--overwrite=false` (skip existing), `--check-length` for verification. `sync` compares timestamps and copies only changed files; `copy` overwrites (unless told not to).

> ⚠️ **Watch out:** `azcopy copy` **overwrites** destination files by default; `azcopy sync` copies only **newer** files. For a one-time bulk load, use copy; for keeping two locations identical, use sync. Also, `--delete-destination` on sync defaults to **false** — set it to `true`/`prompt` only if you really want mirroring with deletions.

## Azure Storage Explorer

A free **desktop GUI** for managing accounts: browse containers/shares/queues/tables, upload/download with drag and drop, connect via Entra ID, SAS, connection strings, or AzCopy's engine (it uses AzCopy under the hood for transfers). Also available as a **web** version in the portal. Use it for ad-hoc exploration; use AzCopy for scripted, repeatable transfers.

## Azure Import/Export service

Ship **your own physical hard drives** to a Microsoft datacenter.

| | **Import job** | **Export job** |
| --- | --- | --- |
| Direction | On-prem disks → Azure (Blob only) | Azure (Blob only) → disks shipped to you |
| Preparation | `WAImportExport` tool writes data to BitLocker-encrypted drives and generates journal files | Microsoft prepares drives with your data; you specify export via manifest |
| Metadata | Drives are BitLocker encrypted; you supply the BitLocker key in the job | Delivered encrypted; unlock with the key from the job |

Create a job: **Storage account → Data transfer → Import/Export → Create job**, then ship the drives with the tracking number. Best when you have TBs of data and limited bandwidth, but you handle the drive logistics yourself.

## Azure Data Box family

Microsoft sends **you** the appliance (Microsoft-owned, secure, wiped after return) for bulk one-time or periodic migration.

| Device | Capacity | Interface |
| --- | --- | --- |
| **Data Box Disk** | Up to ~35 TB total (up to 8 SSD disks) | USB / SATA, plug into your server |
| **Data Box** | ~80 TB usable | Rack-mountable, standard network (1/10/25/40 GbE) |
| **Data Box Heavy** | ~770 TB usable | Large rack appliance |
| **Data Box Gateway** | Virtual appliance for ongoing online transfer | VM on-prem, writes to Azure over the network |

Workflow: order → receive → copy data (validated) → ship back → Microsoft uploads to your storage account(s) → data securely erased from the device.

> 📌 **Exam note:** Decision rule for offline transfer: data **< ~35 TB** → Data Box **Disk**; **80 TB-ish** → Data Box; **massive (hundreds of TB)** → Data Box Heavy. You **own the drives** in Import/Export; Microsoft **owns the appliance** in Data Box. Import/Export = blob-only; Data Box supports blobs and Azure Files.

## Choosing between online and offline transfer

| Scenario | Tool |
| --- | --- |
| Continuous/scripted copy between accounts or regions | AzCopy |
| GUI, occasional files | Storage Explorer |
| Internal app-to-app, periodic online sync | AzCopy / Data Box Gateway |
| One-time migration with no/limited bandwidth, up to ~35 TB | Data Box Disk |
| Same, ~80 TB | Data Box |
| Hundreds of TB | Data Box Heavy |
| Export blobs out of Azure on your own drives | Import/Export export job |

## Network considerations

- Transfers over the public endpoint consume bandwidth and may traverse firewalls; for large or recurring transfers use **private endpoints/VNet integration**.
- `--cap-mbps` throttles AzCopy to protect other workloads.
- Latency matters: copying between accounts in different regions pays cross-region latency; parallelism (AzCopy manages it automatically) and chunked block uploads maximize throughput.

## Object replication

Asynchronously copies **block blobs** from a **source** account/container to a **destination** account/container, useful for minimizing latency (bring data closer to users) or DR within the same region pair. Requirements:

- **Both accounts must have versioning enabled** (and change feed on the source is used internally).
- Blob-level policies for source and destination (via a JSON policy file or the portal), applied at account level.

```azurecli
az storage account or-policy create \
  --resource-group rg-storage-demo \
  --account-name stgappdata2025demo \
  --policy @orpolicy.json
```

```json
{
  "properties": {
    "sourceAccount": "/subscriptions/<sub>/resourceGroups/rg-storage-demo/providers/Microsoft.Storage/storageAccounts/stgappdata2025demo",
    "destinationAccount": "/subscriptions/<sub>/resourceGroups/rg-storage-demo/providers/Microsoft.Storage/storageAccounts/stgdr2025demo",
    "rules": [
      {
        "ruleId": "rule-1",
        "sourceContainer": "images",
        "destinationContainer": "images",
        "filters": { "prefixMatch": ["reports/"], "minCreationTime": "2025-01-01T00:00Z" }
      }
    ]
  }
}
```

> 💡 **Tip:** Object replication ≠ geo-redundancy. GRS/GZRS is account-level disaster replication to the paired region, read-only on the secondary. Object replication is a *policy-driven, active-copy* feature you configure between any two accounts — both copies are fully usable.

## Key takeaways

- AzCopy is the scripted-transfer tool: `login` (Entra/managed identity), `copy` (overwrites by default), `sync` (only changed files).
- Storage Explorer is the free GUI client, powered by AzCopy, connectable via Entra, SAS or keys.
- Import/Export uses **your** BitLocker-encrypted drives; import and export are **blob-only**.
- Data Box family: Disk (~35 TB) → Data Box (~80 TB) → Heavy (~770 TB), Microsoft-owned appliances; Gateway for continuous online transfer.
- Data Box supports blobs and files; Import/Export does not handle file shares.
- Object replication copies block blobs between accounts, requires versioning on both sides, and is configured by policy.

## Hands-on challenge

1. Install AzCopy, then `azcopy login` with your Entra account.
2. Create a local folder with 20 files and `azcopy copy` it (recursive) into a container; verify the blob count.
3. Modify two files and run `azcopy sync`; confirm only two blobs changed (check Last-Modified in the portal).
4. Run the same sync with `--delete-destination=true` after deleting one local file, and observe the mirrored deletion.
5. In the portal, configure **object replication** between your lab account and a second account (enable versioning on both first), then upload a blob and confirm it appears in the destination.
6. Sketch a migration plan: 40 TB from an on-prem site with 50 Mbps uplink — choose the tool and justify why AzCopy would take weeks.
