---
title: "Azure Backup: Vaults, Policies, and Restores"
description: "Protect VMs, files, shares, and databases with Recovery Services and Backup vaults — and know every restore path, from full VM to single file."
order: 4
duration: 20
objectives:
  - "Choose between a Recovery Services vault and a Backup vault"
  - "Configure a VM backup policy with schedule, retention, and instant restore"
  - "Restore a VM as a new VM, replace existing disks, or restore individual files"
  - "Explain soft delete, cross-region restore, and the MARS agent vs VM backup trade-offs"
examTopics:
  - "AZ-104: Implement and monitor an Azure infrastructure"
---

Azure Backup is the data-protection service for VMs, files, databases, and more. On the AZ-104 you must be fluent in three things: which **vault** to use, how **policies** define schedule and retention, and which **restore path** answers the question being asked.

## Vaults: Recovery Services vs Backup

Backups land in a vault. You have two vault types, and the exam expects you to pick correctly:

| | Recovery Services vault | Backup vault (enhanced) |
|---|---|---|
| Classic workloads | Azure VMs, SQL in VMs, SAP HANA, Azure Files, MARS, DPM/Azure Backup Server | Azure Blobs (operational + vaulted tier), Azure Disks |
| Security | Soft delete, immutable vaults, cross-region restore | Same modern features: immutability, soft delete, multi-user authorization |
| Identity | System-assigned managed identity | System-assigned managed identity |
| Choose when | Backing up VMs / in-VM databases / MARS | Backing up blobs or managed disks (new deployments) |

> 📌 **Exam note:** If the workload is an **Azure VM**, the answer is almost always a **Recovery Services vault**. Backup vaults shine for **blobs and disks**. Vaults are region-specific: create the vault in the same region as the data source.

## How VM backup works

When you back up an Azure VM:

1. A **VM snapshot** is taken (via a snapshot extension) — this is the "instant restore" point, kept up to 5 days.
2. Data transfers from the snapshot to the vault, where it's stored as **recovery points** in vault-standard storage (or vault-tier direct for enhanced policies).
3. **Backup policies** define the schedule (daily/weekly at a time, plus optional weekly/monthly/yearly retention tiers).

A policy looks like: "Backup daily at 02:00 UTC; keep daily recovery points 30 days; keep weekly points 12 weeks; keep monthly points 12 months; keep yearly points 7 years."

```azurecli
# Enable backup for a VM into an existing Recovery Services vault with the default policy
az backup protection enable-for-vm \
  --resource-group rg-monitor-lab \
  --vault-name rsv-prod \
  --vm vm01 \
  --policy-name DefaultPolicy

# Trigger an on-demand (adhoc) backup
az backup protection backup-now \
  --resource-group rg-monitor-lab \
  --vault-name rsv-prod \
  --item-name vm01 \
  --retain-until 30d
```

> 💡 **Tip:** **Instant restore** means the first recovery point is a snapshot in the VM's own region, so restores (especially file-level) start in minutes instead of waiting for vault transfer. The snapshot retention is a policy setting (1–5 days).

## Restores: four paths to know

| Restore option | What you get | Use when |
|---|---|---|
| **New VM** | Full VM deployed from the recovery point (same or different name/region/vNet) | Disaster recovery test, rebuild, migration |
| **Replace existing** | Overwrites disks of the existing VM from the recovery point | VM is broken, no need to keep current disks (a pre-restore backup is taken) |
| **Restore disks** | Managed disks restored to a storage account/region of your choice; you attach/rebuild yourself | Custom builds, clone into new resource group |
| **File-level recovery (FLR)** | Mounts a script that exposes backup volumes as drive letters inside the VM; copy files/folders out | "User deleted a file" — need one file back |

```powershell
# Restore a VM as a new VM using Azure PowerShell
$vault = Get-AzRecoveryServicesVault -Name rsv-prod
Set-AzRecoveryServicesVaultContext -Vault $vault
$item  = Get-AzRecoveryServicesBackupItem -BackupManagementType AzureVM -WorkloadType AzureVM -Name "vm01"
$rp    = Get-AzRecoveryServicesBackupRecoveryPoint -Item $item | Select-Object -First 1
$job = Restore-AzRecoveryServicesBackupItem `
  -RecoveryPoint $rp `
  -StorageAccountName "strsavtest" `
  -StorageAccountResourceGroupName "rg-monitor-lab" `
  -TargetResourceGroupName "rg-monitor-lab" `
  -VaultId $vault.ID
```

> ⚠️ **Watch out:** File-level recovery requires the recovery point to include the OS disk and works over HTTPS — and **Restored disks land in a staging storage account**, not directly attached. For **replace existing**, the original VM must still exist and be deallocated-capable; Azure snapshots the current disks first.

## Beyond VMs: the protection portfolio

Azure Backup also protects (all through vaults):

- **Azure Files shares** — snapshot-based or vaulted backups, with file/folder-level restores.
- **Azure Blobs** — operational tier (snapshots, same account) or vaulted tier (data copied to a separate vault-managed account, protecting against ransomware/account compromise).
- **SQL Server / SAP HANA in Azure VMs** — workload-aware streaming backups requiring registration and a workload extension.
- **On-premises machines via the MARS agent** (below), or via DPM/Azure Backup Server.

## MARS agent vs VM backup

The **Microsoft Azure Recovery Services (MARS)** agent is the lightweight Windows agent for backing up *on-premises* servers (or Azure VMs directly) **file/folder/system-state** data straight into a Recovery Services vault — no VM-level snapshot involved.

| Aspect | Azure VM backup (no agent in guest) | MARS agent |
|---|---|---|
| Scope | Entire VM (OS + data disks), crash-consistent | Selected files, folders, system state |
| Where | Azure VMs only | On-prem Windows servers or Azure VMs |
| App-consistency | Yes (VSS) | File/folder level, VSS for supported apps |
| Encryption | Managed by Azure; data encrypted in vault | Passphrase-encrypted (you keep the passphrase) |
| Restore granularity | Full VM, disks, or FLR for files | Files/folders only |

> 📌 **Exam note:** Scenario "You need to back up an on-premises Windows server's files to Azure with the least effort" → **MARS agent**. "Back up an entire Azure VM" → **Recovery Services vault + VM backup policy**. MARS is **Windows only** and needs an **initial seed + scheduled backups**; its passphrase is unrecoverable if lost.

## Safety features (2025 state)

- **Soft delete**: deleted backup data is retained 14 days (default, up to 180 for some workloads) even after "delete backup data," at no extra cost; protects against ransomware deletion.
- **Immutable vaults**: once enabled, backup data cannot be deleted before its expiry — even by admins.
- **Cross-region restore**: with GRS/zone-redundant + cross-region restore enabled, restore VMs in the paired secondary region *without* a manual failover.
- **Backup reports**: built-in Power BI-style reports in the vault (via a storage account + Log Analytics) covering jobs, usage, policies, and compliance.
- **Multi-user authorization (MUA)**: requires an extra approver (via Resource Guard) for critical operations like disabling soft delete.

## Key takeaways

- **Recovery Services vaults** for VMs, in-VM databases, Azure Files, MARS; **Backup vaults** for blobs and managed disks.
- Vaults are **region-scoped** — create them in the same region as the data.
- Policies define **schedule + multi-tier retention** (daily/weekly/monthly/yearly); **instant restore** keeps up to 5 days of snapshots for fast restores.
- Four VM restore paths: **new VM**, **replace existing**, **restore disks**, **file-level recovery**.
- **MARS** backs up Windows files/folders/system state from on-prem or Azure VMs directly to a vault, passphrase-encrypted.
- **Soft delete (14 days)** and **immutability** protect backup data from deletion; **cross-region restore** enables restores in the paired region.
- **Backup reports** in the vault give job success, usage, and compliance views.

## Hands-on challenge

1. Create a Recovery Services vault `rsv-lab` in your VM's region and enable **soft delete** (default) — confirm it's on.
2. Create a custom backup policy: daily at 03:00 UTC, daily retention 14 days, weekly 8 weeks; attach your VM.
3. Run an on-demand backup, then restore a single file from the VM using **file-level recovery** (run the script inside the VM).
4. Restore the VM as a **new VM** into a second resource group — verify it boots.
5. Try to delete the backup data, then watch it reappear under soft delete for 14 days.
