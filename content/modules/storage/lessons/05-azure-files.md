---
title: "Azure Files and File Sync"
description: "Deploy SMB and NFS shares, configure permissions and identity-based authentication, mount on Windows and Linux, and use Azure File Sync."
order: 5
duration: 25
objectives:
  - "By the end you will be able to create SMB and NFS shares and choose standard vs premium tiers"
  - "By the end you will be able to configure share-level and file-level (NTFS) permissions with identity-based auth"
  - "By the end you will be able to mount an Azure file share on Windows and Linux"
  - "By the end you will be able to deploy Azure File Sync with cloud tiering and server registration"
examTopics:
  - "AZ-104: Implement and manage storage"
---

## SMB vs NFS

| | **SMB** | **NFS (NFS 4.1)** |
| --- | --- | --- |
| Protocols/OS | Windows (+ Linux) | Linux (no Windows client) |
| Identity auth | Entra Kerberos, AD DS, Microsoft Entra Domain Services | Only **source-IP-based authorization** from a private network |
| Port | 445 (TCP) | 2049 (must not be blocked) |
| Typical use | Lift-and-shift Windows file servers, DFS, home dirs | Linux workloads, containers, enterprise Linux apps |

NFS shares require a **premium (FileStorage) account** and are reachable only via a private endpoint or configured network access — never over the public internet.

## Tiers

- **Premium (FileStorage account kind)** — SSD, provisioned capacity model, shares from 100 GiB up to 100 TiB, high IOPS/throughput; supports both SMB and NFS.
- **Standard (GPv2)** — HDD, **pay-as-you-go** (consumed capacity), transaction charges; SMB only (NFS 4.1 not supported on standard).

> 💡 **Tip:** "Provisioned GiB with guaranteed IOPS" → premium FileStorage. "Pay only for what you use, Windows workloads, cost-sensitive" → standard GPv2.

## Creating a share

```azurecli
# Standard SMB share, 100 GiB quota
az storage share create \
  --account-name stgappdata2025demo \
  --name corporate \
  --quota 100

# Premium SMB share (account kind FileStorage), provisioned 500 GiB
az storage share-rm create \
  --resource-group rg-storage-demo \
  --storage-account stgpremfiles2025 \
  --name corporate \
  --quota 500
```

## Permissions

**Two layers** for identity-based (Entra) auth:

1. **Share-level** — Azure RBAC roles on the share/account: *Storage File Data SMB Share Reader*, *Storage File Data SMB Share Contributor*, *Storage File Data SMB Share Elevated Contributor* (needed to modify NTFS ACLs).
2. **File-level (NTFS ACLs)** — enforced by the file system, set from Windows with `icacls` over the mounted drive, exactly like on-premises.

Both must allow access: effective permission = intersection of RBAC and NTFS ACLs. With **storage account key** auth, RBAC is bypassed — key holders get superuser access.

## Identity options

| Identity | Scenario |
| --- | --- |
| **On-premises AD DS** | Joined machines sync identities with on-prem AD; needs Azure AD Connect (or AD sync to the FileSync service) |
| **Microsoft Entra Domain Services** | Cloud-only domain; enable domain services on the storage account |
| **Microsoft Entra Kerberos** | Hybrid or cloud identities, no domain controller deployment for the files; devices hybrid-joined |

> ⚠️ **Watch out:** For **NFS**, none of these apply — authorization is by source IP from approved networks/clients only.

## Mounting

### Windows (PowerShell, with key or Entra)

```powershell
# Persist the account key as a Windows credential (key auth)
cmdkey /add:stgappdata2025demo.file.core.windows.net `
  /user:AZURE\stgappdata2025demo `
  /pass:<storageAccountKey>

New-PSDrive -Name Z -PSProvider FileSystem `
  -Root "\\stgappdata2025demo.file.core.windows.net\corporate" -Persist
```

Port 445 must be open outbound; corporate networks often block it — the portal's *Connect* blade shows workarounds.

### Linux (SMB)

```bash
sudo apt install cifs-utils
sudo mkdir /mnt/corporate
sudo mount -t cifs //stgappdata2025demo.file.core.windows.net/corporate /mnt/corporate \
  -o vers=3.0,credentials=/etc/smbcredentials/stgappdata2025demo.cred,dir_mode=0777,file_mode=0777,serverino
```

## Azure File Sync

Keeps an **on-premises Windows Server's** folder in sync with an **Azure file share (cloud endpoint)**, letting you centralize backups and use **cloud tiering**.

Components:

1. **Storage Sync Service** — the top-level Azure resource (region-scoped).
2. **Sync group** — defines the sync topology: one cloud endpoint + one or more server endpoints.
3. **Cloud endpoint** — the Azure file share.
4. **Server endpoint** — a path on a registered Windows Server.
5. **Azure File Sync agent** — installed on the server; registers it to the Storage Sync Service.
6. **Cloud tiering** — hot files stay local; cold files become a **stub** (placeholder) and their data moves to Azure. Recalled automatically on access. Configured as a % of free space or date policy.

Deployment order:

```azurecli
# 1. Create the Storage Sync Service
az storagesync create --resource-group rg-storage-demo --name sss-corporate

# 2. On the Windows server: install the agent, then register (Get-AzStorageSyncServer / Register-AzStorageSyncServer from the agent's PowerShell module)

# 3. Create a sync group and endpoints (portal or PowerShell)
```

```powershell
# PowerShell: create sync group + endpoints (after registration)
$sync = New-AzStorageSyncGroup -ResourceGroupName rg-storage-demo -StorageSyncServiceName sss-corporate -Name sync-group-corporate
New-AzStorageSyncCloudEndpoint -ResourceGroupName rg-storage-demo -ParentStorageSyncServiceName sss-corporate -ParentSyncGroupName sync-group-corporate -Name cloud-corporate -StorageAccountResourceId <accountId> -AzureDataShareName corporate
New-AzStorageSyncServerEndpoint -ResourceGroupName rg-storage-demo -StorageSyncServiceName sss-corporate -SyncGroupName sync-group-corporate -Name server-endpoint-d -ServerResourceId <registeredServerId> -ServerLocalPath "D:\Corporate" -CloudTiering
```

> 📌 **Exam note:** File Sync supports **only Windows Server 2012 R2+ (up to Server 2025/2026)** and only **SMB** shares as cloud endpoints. NFS shares cannot be cloud endpoints. Multiple servers can sync to the same share (distributed topology), and conflicts keep both copies.

## Snapshots and backup

- **Share snapshots** are point-in-time read-only copies of the share, taken manually or via File Sync's scheduled snapshots; you restore by copying files back or restoring the share.
- **Azure Backup** protects shares natively: configure **Backup → Azure Backup** in the portal to enable daily backups with retention policies in a Recovery Services vault. File Sync plus Azure Backup is the recommended pattern for on-prem file servers.

## Key takeaways

- SMB for Windows (port 445), NFS 4.1 for Linux (port 2049, premium only, private-network only).
- Premium = provisioned SSD; standard = pay-as-you-go HDD on GPv2.
- Identity-based SMB auth uses two layers: Azure RBAC share roles **and** NTFS ACLs; effective access is the intersection.
- Three identity sources: on-prem AD DS, Microsoft Entra Domain Services, Entra Kerberos.
- Mount on Windows via `New-PSDrive` / `cmdkey`, on Linux via `mount -t cifs`.
- File Sync: agent → register server → Storage Sync Service → sync group → cloud + server endpoints; cloud tiering keeps stubs locally.
- Snapshot shares and protect them with Azure Backup; NFS shares cannot be File Sync endpoints.

## Hands-on challenge

1. Create a standard SMB share `corporate` with a 100 GiB quota in your lab account.
2. Mount it on Windows with `New-PSDrive` using a key credential, then unmount.
3. Assign *Storage File Data SMB Share Contributor* to your user, enable Entra-based auth, and mount with Entra credentials instead of the key.
4. On Linux, mount the same share with cifs and read a file placed from Windows.
5. Install the Azure File Sync agent on a Windows Server VM (or review the wizard), register it, create a sync group with a server endpoint on `D:\Corporate`, and enable **cloud tiering** with a 20% free-space policy.
6. Enable Azure Backup on the share and take a manual share snapshot; restore one file from it.
