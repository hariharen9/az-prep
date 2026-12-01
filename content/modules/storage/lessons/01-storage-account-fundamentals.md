---
title: "Storage Account Fundamentals"
description: "Understand what a storage account is, its services, kinds, performance tiers, naming rules, and how to create one securely."
order: 1
duration: 20
objectives:
  - "By the end you will be able to explain the four Azure Storage services and their endpoints"
  - "By the end you will be able to choose the correct storage account kind and performance tier for a scenario"
  - "By the end you will be able to create a storage account via the portal, Azure CLI and PowerShell"
  - "By the end you will be able to apply the storage account naming rules and security settings"
examTopics:
  - "AZ-104: Implement and manage storage"
---

## What is a storage account?

A **storage account** is the top-level container for all Azure Storage services. Every blob, file share, queue and table you use lives inside one. The account defines a globally unique name, the default redundancy, the performance tier, and the security settings that apply to everything inside it.

Each service inside the account is exposed through a **service endpoint** built from the account name:

| Service | Endpoint example | What it stores |
| --- | --- | --- |
| Blob | `https://stgappdata.blob.core.windows.net` | Unstructured objects: images, backups, logs, VHDs |
| File | `https://stgappdata.file.core.windows.net` | SMB/NFS file shares (lift-and-shift file servers) |
| Queue | `https://stgappdata.queue.core.windows.net` | Messages for asynchronous app decoupling |
| Table | `https://stgappdata.table.core.windows.net` | NoSQL key/attribute structured data |

> 📌 **Exam note:** The account name must be **globally unique across all of Azure**, not just within your subscription. It is part of the public URL.

## Account kinds

| Kind | Use case | Notes |
| --- | --- | --- |
| **General-purpose v2 (GPv2)** | Default choice for everything | Supports blobs, files, queues, tables, all access tiers, all redundancy options |
| **General-purpose v1 (GPv1)** | Legacy accounts only | No access tiers (hot/cool/archive), lower transaction prices but higher capacity price; cannot use newer features |
| **BlockBlobStorage** | Premium performance for blobs only | Block and append blobs only, no tiers, no queues/tables/files |
| **FileStorage** | Premium performance for Azure Files only | High-IOPS SMB/NFS file shares; no blob/queue/table |

> ⚠️ **Watch out:** If an exam question says "lowest cost" or "access tiers" (hot/cool/archive), the answer must be **GPv2**. GPv1 does not support tiers, and you cannot switch to hot/cool/archive from GPv1.

## Performance tiers

- **Standard** — magnetic/HDD-backed, backed by all redundancy options, cheapest.
- **Premium** — SSD-backed, low consistent latency. Premium access types are set at account creation and **cannot be changed later**:
  - **Premium block blobs** (kind `BlockBlobStorage`) — high transaction rates for small objects.
  - **Premium file shares** (kind `FileStorage`) — enterprise SMB/NFS shares, supports NFS too.
  - **Premium page blobs** (kind `StorageV2` with premium performance, page blob access type) — VHDs for VMs.

> 💡 **Tip:** Premium block blob accounts do **not** support hot/cool/cold/archive tiers — the entire account is always the premium tier.

## Creating a storage account

### Portal

**Home → Create a resource → Storage account → Create.** Key blades:

1. **Basics** — subscription, resource group, unique name, region, performance, redundancy.
2. **Advanced** — *Allow enabling anonymous access on individual containers* (off by default), *Enable storage account key access* (shared key), minimum TLS version, soft delete options, hierarchical namespace (ADLS Gen2).
3. **Networking** — public endpoint or private endpoints, firewall rules.
4. **Data protection** — soft delete, versioning, point-in-time restore.

### Azure CLI

```azurecli
az group create --name rg-storage-demo --location westeurope

az storage account create \
  --name stgappdata2025demo \
  --resource-group rg-storage-demo \
  --location westeurope \
  --sku Standard_GRS \
  --kind StorageV2 \
  --access-tier Hot \
  --https-only true \
  --min-tls-version TLS1_2
```

### PowerShell

```powershell
New-AzStorageAccount -ResourceGroupName rg-storage-demo `
  -Name stgappdata2025demo `
  -Location westeurope `
  -SkuName Standard_GRS `
  -Kind StorageV2 `
  -AccessTier Hot `
  -EnableHttpsTrafficOnly $true `
  -MinimumTlsVersion TLS1_2
```

## Naming rules — the classic exam trap

Storage account names must satisfy **all** of these:

- **3–24 characters** long.
- **Lowercase letters and numbers only** — no uppercase, no hyphens, no underscores, no special characters.
- **Globally unique** across all Azure.
- Must **start with a letter or number**.

`My-Storage_Account` ❌ | `stgappdata2025` ✅

> ⚠️ **Watch out:** Exam questions frequently give names with uppercase letters or hyphens and ask why deployment failed. Also remember: the name cannot be changed after creation — you must create a new account and copy data.

## Encryption and secure transfer

- **Encryption at rest** is enabled for **all** storage accounts by default and cannot be disabled. All data — blobs, files, queues, tables, disk images — is encrypted with Microsoft-managed keys, or with **customer-managed keys (CMK)** stored in Azure Key Vault.
- **Secure transfer required** forces all REST calls and SMB shares over HTTPS/TLS 1.2+ (SMB 3.0 with encryption). You can disable it, but it is on by default and recommended.
- **Minimum TLS version** can be pinned (TLS 1.2 recommended).

## Other creation-time settings to know

- **Hierarchical namespace (ADLS Gen2)** — adds real folders and ACLs for big-data analytics; enabled at creation only.
- **Network access** — default is public endpoint enabled from all networks; you can restrict to selected virtual networks and IPs, or disable public access and use private endpoints.

## Key takeaways

- A storage account exposes four services: Blob, File, Queue and Table, each with its own endpoint derived from the globally unique account name.
- **General-purpose v2** is the default kind; GPv1 is legacy and lacks access tiers.
- Standard = HDD/cheap; Premium = SSD and is locked to block blobs, file shares or page blobs at creation.
- Names: 3–24 chars, lowercase + digits only, globally unique, never changeable.
- Encryption at rest is always on; customer-managed keys live in Azure Key Vault.
- "Secure transfer required" and minimum TLS version enforce HTTPS/TLS for every request.

## Hands-on challenge

1. Create a resource group `rg-lab-storage` in your nearest region.
2. Create a storage account named `stglab<yourinitials><random4digits>` with GPv2, Standard_LRS, hot tier, HTTPS-only and TLS 1.2 — via CLI.
3. Verify the blob and file endpoints with `az storage account show --name <name> --resource-group rg-lab-storage --query primaryEndpoints`.
4. Try creating an account named `My_Storage` and observe the validation error — confirm you can explain every rule it breaks.
5. Toggle "Secure transfer required" off in the portal, review what changed, then turn it back on.
