---
title: "Lab: Secure a Storage Account"
description: "Capstone lab — create a hardened storage account, manage blobs with lifecycle rules, grant Entra access, generate a user delegation SAS, and rehearse failover."
order: 7
duration: 40
objectives:
  - "By the end you will be able to create a storage account with shared key access disabled"
  - "By the end you will be able to upload blobs and apply a lifecycle management policy"
  - "By the end you will be able to grant data access with Entra RBAC and issue a user delegation SAS"
  - "By the end you will be able to configure geo-redundancy and walk through the failover workflow"
examTopics:
  - "AZ-104: Implement and manage storage"
---

## Scenario

Your company stores compliance documents in Azure. Requirements: no shared keys, no anonymous access, automatic tiering of old documents, access granted via Microsoft Entra ID, temporary vendor access via SAS, and regional disaster recovery with the ability to read from the secondary region.

You will build all of it end to end.

## Requirements-to-feature map

| Requirement | Feature you will configure |
| --- | --- |
| No shared keys, no anonymous access | Disable shared key access, blob public access off |
| Automatic tiering of old documents | Lifecycle management policy |
| Entra-based internal access | RBAC data roles (Storage Blob Data Contributor) |
| Temporary vendor access | User delegation SAS |
| Regional DR + secondary reads | RA-GRS and account failover |

## Task 1 — Create the storage account

Portal: **Home → Create a resource → Storage account → Create**

- Resource group: `rg-secure-lab` | Name: `stgcompliance<initals><4 digits>` | Region: your region
- Performance: **Standard** | Redundancy: start with **LRS** (we upgrade later)
- Advanced tab: **Allow enabling anonymous access on individual containers = Disabled**; **Secure transfer required = Enabled**; Minimum TLS = 1.2
- Data protection tab: leave defaults (enable later via CLI)

CLI equivalent:

```azurecli
az group create --name rg-secure-lab --location westeurope

az storage account create \
  --name stgcomplab1234 \
  --resource-group rg-secure-lab \
  --location westeurope \
  --sku Standard_LRS \
  --kind StorageV2 \
  --access-tier Hot \
  --https-only true \
  --min-tls-version TLS1_2 \
  --allow-blob-public-access false
```

> 💡 **Tip:** `--allow-blob-public-access false` disables anonymous access at the account level — the strongest posture and the current Azure default for new accounts.

## Task 2 — Disable shared key access

Portal: **Storage account → Settings → Configuration → Allow storage account key access → Disabled → Save**.

```azurecli
az storage account update \
  --name stgcomplab1234 \
  --resource-group rg-secure-lab \
  --allow-shared-key-access false
```

From now on, every CLI call must use `--auth-mode login` (your Entra identity) or a user delegation SAS. Test that key-based listing fails:

```azurecli
# This now FAILS (key auth refused)
az storage container list --account-name stgcomplab1234

# This WORKS (Entra auth)
az storage container list --account-name stgcomplab1234 --auth-mode login -o table
```

## Task 3 — Containers, blobs and lifecycle policy

```azurecli
# Container with private access
az storage container create \
  --account-name stgcomplab1234 \
  --name documents \
  --auth-mode login

# Upload a blob
az storage blob upload \
  --account-name stgcomplab1234 \
  --container-name documents \
  --name policy-2025.pdf \
  --auth-mode login \
  --file ./policy-2025.pdf
```

Create `lifecycle.json` — cool after 30 days, archive after 90, delete after 365; delete old snapshots:

```json
{
  "rules": [
    {
      "enabled": true,
      "name": "complianceTiering",
      "type": "Lifecycle",
      "definition": {
        "filters": {
          "blobTypes": ["blockBlob"],
          "prefixMatch": ["documents/"]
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
  --account-name stgcomplab1234 \
  --resource-group rg-secure-lab \
  --policy @lifecycle.json
```

Verify in the portal: **Data management → Lifecycle management**.

## Task 4 — Grant Entra-based access with RBAC

Portal: **Storage account → Access Control (IAM) → Add → Add role assignment → Job function roles → Storage Blob Data Contributor → Members: your user → Review + assign**.

Scope it to the container for least privilege:

```azurecli
az role assignment create \
  --assignee "<your-user@tenant>" \
  --role "Storage Blob Data Contributor" \
  --scope "/subscriptions/<sub>/resourceGroups/rg-secure-lab/providers/Microsoft.Storage/storageAccounts/stgcomplab1234/blobServices/default/containers/documents"
```

> ⚠️ **Watch out:** If you create the assignment in the portal on the account and it doesn't take effect immediately, wait a couple of minutes and sign out/in — **RBAC role assignments can take up to 5 minutes to propagate**. Also confirm the "Allow storage account key access" setting is disabled; otherwise key auth might mask an RBAC problem.

## Task 5 — User delegation SAS for the vendor

Because shared key access is disabled, use a **user delegation SAS** signed by your Entra credentials:

```azurecli
end=$(date -u -d "4 hours" '+%Y-%m-%dT%H:%MZ')
az storage blob generate-sas \
  --account-name stgcomplab1234 \
  --container-name documents \
  --name policy-2025.pdf \
  --permissions r \
  --expiry $end \
  --as-user \
  --auth-mode login \
  --https-only
```

Test it anonymously (no `az login` data used):

```bash
curl -o downloaded.pdf "https://stgcomplab1234.blob.core.windows.net/documents/policy-2025.pdf?SASTOKEN"
```

Verify: download succeeds, and a **write** permission attempt on the same URL fails (403).

## Task 6 — GRS + read-access and failover walkthrough

Upgrade to **RA-GRS** so the vendor's reports can be read from the paired region:

```azurecli
az storage account update \
  --name stgcomplab1234 \
  --resource-group rg-secure-lab \
  --sku Standard_RAGRS
```

Portal check: **Overview** now shows Primary and Secondary endpoints (`...-secondary.blob.core.windows.net`).

Then rehearse failover (use a throwaway account or a subscription where data loss is acceptable — **failover may lose data written since the last replication**):

1. Portal: **Storage account → Overview → Prepare for failover** — review the warning about asynchronous replication and potential data loss.
2. Conceptually: click **Start failover** → secondary region becomes primary, redundancy drops to **LRS**.
3. Re-configure `Standard_RAGRS` afterwards to re-establish geo-redundancy toward the (new) paired region.

> 📌 **Exam note:** On the exam you will be asked *what happens* at failover, not to perform it: secondary becomes primary, URLs are unchanged, replication status becomes LRS, and unreplicated writes may be lost. Know the sequence by heart.

## Key takeaways

- Build the account with HTTPS-only, TLS 1.2, anonymous access disabled and shared key access disabled.
- After disabling shared keys, all CLI/SDK access uses `--auth-mode login`, managed identities or user delegation SAS.
- Lifecycle policies tier and delete blobs by age (30/90/365 pattern) and run once per day.
- Entra data access = RBAC role assignment at account or container scope; propagation can take minutes.
- User delegation SAS works without account keys and is the vendor-access pattern when shared keys are off.
- RA-GRS gives a readable secondary; failover promotes it, leaves the account LRS, and may lose recent writes.

## Hands-on challenge — full validation

1. Confirm every security baseline in the portal: Configuration blade shows key access disabled, TLS 1.2, secure transfer on; no container has public access.
2. Prove the authorization matrix: key auth fails, your Entra user can upload, a second user without the role cannot, and the vendor SAS can read but not write.
3. Delete a blob and restore it using soft delete (enable a 7-day retention first under **Data management → Data protection**).
4. From the CLI, list blobs via the `-secondary` endpoint of your RA-GRS account.
5. Write a one-paragraph "runbook" describing the exact steps your team performs during a regional outage — from detecting primary failure to completing failover and re-enabling geo-redundancy.
