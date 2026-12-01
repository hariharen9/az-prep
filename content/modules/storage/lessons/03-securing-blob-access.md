---
title: "Securing Blob Access"
description: "Compare account keys, service/account/user delegation SAS, stored access policies, Entra RBAC data roles, and encryption keys."
order: 3
duration: 25
objectives:
  - "By the end you will be able to choose between service, account and user delegation SAS"
  - "By the end you will be able to build a SAS token URL and use stored access policies to revoke access"
  - "By the end you will be able to disable shared key access and grant data access with Entra RBAC roles"
  - "By the end you will be able to explain Microsoft-managed vs customer-managed encryption keys"
examTopics:
  - "AZ-104: Implement and manage storage"
---

## Three ways to authorize storage access

1. **Shared Key (account keys)** — full control of everything in the account. Two 512-bit base64 keys, regenerable. Programs embed them via connection strings. Powerful but all-or-nothing.
2. **Shared Access Signature (SAS)** — a signed URI granting **scoped** access: which service, which container, which permissions, which time window.
3. **Microsoft Entra ID (OAuth)** — RBAC roles like *Storage Blob Data Contributor* grant data access to users, groups, managed identities and service principals. Recommended for everything internal.

## SAS types

| | **Service SAS** | **Account SAS** | **User delegation SAS** |
| --- | --- | --- | --- |
| Signed with | Account key | Account key | **Entra credentials** (user delegation key) |
| Scope | One service, resources, permissions | One or more services, account-level operations | One service (blob only), resources, permissions |
| Can grant | Service + object perms | Service + **account** perms (e.g., read throughput settings, create containers across services) | Service + object perms |
| Revocation | Regenerate account key **or** stored access policy | Regenerate account key | Revoke the delegation key / remove role / wait for expiry |
| Best for | Granular temp access to blobs/files/queues/tables | Broad admin-style temp access | **Most secure** — no account key involved; blob storage only |

> 💡 **Tip:** Microsoft's current guidance: prefer **user delegation SAS** whenever possible because revocation is tied to Entra, not a shared key. Account SAS is the only type that can grant *account-level* operations.

## SAS token anatomy

```
https://stgappdata2025demo.blob.core.windows.net/images/report.pdf
  ?sv=2024-05-04        & signed API version
  &ss=b                 & services (b=lob, f=ile, q=ueue, t=able)
  &srt=co               & resource types (c=ontainer, o=bject, s=ervice)
  &sp=racw              & permissions (r,e,a,d, w,rite, d,elete, l,ist, c,reate, a,dd, u,pdate, p,rocess)
  &se=2025-12-31T23:59Z & expiry
  &st=2025-12-01T00:00Z & start
  &spr=https            & permitted protocol
  &sip=203.0.113.0-203.0.113.10 & permitted IP range
  &sig=...              & HMAC signature
```

```azurecli
# Generate a user delegation SAS for one blob, 2 hours, read-only
end=`date -u -d "2 hours" '+%Y-%m-%dT%H:%MZ'`
az storage blob generate-sas \
  --account-name stgappdata2025demo \
  --container-name images \
  --name report.pdf \
  --permissions r \
  --expiry $end \
  --as-user \
  --auth-mode login \
  --https-only
```

## Stored access policies — the revocation trap

A **stored access policy** is defined **on the container** (or share/queue/table) and can hold the start, expiry and permissions for any SAS referencing it. Its superpower: **changing or deleting the policy revokes or modifies all SAS tokens that reference it — immediately, without regenerating account keys**.

```azurecli
az storage container policy create \
  --account-name stgappdata2025demo \
  --container-name images \
  --name uploads-policy \
  --permissions rw \
  --start 2025-12-01T00:00Z \
  --expiry 2026-01-01T00:00Z
```

> ⚠️ **Watch out (classic exam trap):** A SAS created **directly with its own expiry/permissions** (ad hoc) can **only** be revoked by regenerating the account key or deleting the SAS-protected resource — not by "changing a policy". Only SAS **tied to a stored access policy** can be revoked by editing that policy. If a question asks "how do you revoke this SAS without affecting other clients?" — the answer involves a stored access policy.

## Disabling shared key access

On the account: **Settings → Configuration → "Allow storage account key access" → Disabled**. After that, all requests must use Entra ID (or user delegation SAS). CLI:

```azurecli
az storage account update \
  --name stgappdata2025demo \
  --resource-group rg-storage-demo \
  --allow-shared-key-access false
```

CLI commands against the account must then use `--auth-mode login` (your Entra identity). Managed identities and service principals keep working.

## Public access levels and Entra data roles

Container public access is **off by default**; enabling it requires the account-level "allow anonymous access" setting to be on first. Levels: **Private**, **Blob** (anonymous read of blobs, not list), **Container** (anonymous read + list).

RBAC **data plane** roles (assign at subscription, resource group, account, container or filesystem scope):

| Role | Read | Write/Delete | Manage (ACL/leases/policies) |
| --- | --- | --- | --- |
| Storage Blob Data Reader | ✅ | ❌ | ❌ |
| Storage Blob Data Contributor | ✅ | ✅ | ❌ |
| Storage Blob Data Owner | ✅ | ✅ | ✅ (set POSIX ACLs, immutability) |

> 📌 **Exam note:** Roles like *Storage Account Contributor* and *Reader and Data Access* are **management plane** — they manage the account, not the data. "Reader and Data Access" additionally can list/regenerate keys (and thus reach the data via keys), but a user with only *Reader* **cannot** read blobs. The Data roles are the ones that grant direct Entra data access.

**Managed identity access** — the app-auth pattern:

```azurecli
# Grant a VM's managed identity read access to the container
principalId=$(az vm show -g rg-app -n vm-webapp --query identity.principalId -o tsv)
az role assignment create \
  --assignee-object-id $principalId \
  --assignee-principal-type ServicePrincipal \
  --role "Storage Blob Data Reader" \
  --scope /subscriptions/<sub>/resourceGroups/rg-storage-demo/providers/Microsoft.Storage/storageAccounts/stgappdata2025demo/blobServices/default/containers/images
```

## Encryption keys

- **Microsoft-managed keys (MMK)** — default, zero effort, key rotation handled by Microsoft.
- **Customer-managed keys (CMK)** — you store a key in **Azure Key Vault** (or Managed HSM), create the account with `--encryption-key-source Microsoft.Keyvault` and reference the key via a user-assigned managed identity. You control rotation (Key Vault rotation policies or manual), can disable the key to make all data unreadable, and get audit logs of key use. CMK is configured at the **account level** and covers all services.

> 💡 **Tip:** CMK requires the storage account's managed identity to have **Key Vault cryptographic permissions** (get, wrapKey, unwrapKey) — forgetting this permission is a common real-world failure.

## Key takeaways

- Authorize with Entra RBAC (recommended), SAS (temporary external access) or shared keys (avoid; disable when possible).
- Service SAS = one service, account SAS = multiple services + account ops, user delegation SAS = Entra-signed, most secure.
- SAS permissions letters: read/write/delete/list/add/create/update/process.
- Stored access policies allow **revocation without key regeneration** — ad-hoc SAS cannot be revoked that way.
- Disable "Allow storage account key access" to force Entra authentication.
- Data roles (Blob Data Reader/Contributor/Owner) grant data access; management roles like Storage Account Contributor do not read blobs directly.
- CMK lives in Key Vault, uses a managed identity, and gives you control over rotation and revocation.

## Hands-on challenge

1. Disable shared key access on your lab account and confirm `az storage blob list` with key auth now fails.
2. Assign yourself *Storage Blob Data Contributor* on the container and verify `--auth-mode login` works.
3. Generate a user delegation SAS (read-only, 1 hour) for a blob and download it anonymously with curl.
4. Create a stored access policy with 24-hour expiry, issue a SAS referencing it, then **revoke access by updating the policy** and re-test.
5. Regenerate the account keys in the portal and reason about which clients would break.
