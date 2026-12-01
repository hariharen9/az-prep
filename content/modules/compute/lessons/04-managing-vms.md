---
title: "Managing VMs"
description: "Resize, move, redeploy and troubleshoot VMs, manage disks and snapshots, and know exactly what remains after deleting a VM."
order: 4
duration: 20
objectives:
  - "Resize VMs and understand downtime implications"
  - "Move VMs across resource groups, subscriptions and regions"
  - "Manage disks: attach/detach, expand, snapshot full vs incremental"
  - "Avoid the classic deletion trap: disks, NICs and IPs left behind"
examTopics:
  - "AZ-104: Deploy and manage Azure compute resources"
---

Day-2 operations are where the AZ-104 lives: resizing a struggling VM, expanding a full disk, taking snapshots before a risky change, and cleaning up properly after deletion. Each of these has a trap that exam questions love.

## Resizing VMs

Resizing changes the VM's hardware profile. Whether it causes downtime depends on hardware availability:

| Situation | Behavior |
|---|---|
| New size available on the same cluster | Resize, restart only of the VM (brief reboot) |
| New size not available on current hardware | VM is **deallocated** (stopped) first, then resized, then restarted — full downtime, public IP (dynamic) may change |

```azurecli
# list sizes available in the region for your subscription
az vm list-vm-resize-options \
  --resource-group rg-compute-weu --name vm-web01 -o table

az vm resize \
  --resource-group rg-compute-weu --name vm-web01 \
  --size Standard_D4s_v5
```

```powershell
$vm = Get-AzVM -ResourceGroupName rg-compute-weu -Name vm-web01
$vm.HardwareProfile.VmSize = "Standard_D4s_v5"
Update-AzVM -VM $vm -ResourceGroupName rg-compute-weu
```

> ⚠️ **Watch out:** To resize between VM *families* (e.g. D-series to E-series) you often must stop/deallocate the VM first. Check availability with `az vm list-vm-resize-options` before promising zero downtime. Also remember: a deallocated VM with a **dynamic** Basic public IP can get a new IP on restart — Standard SKU IPs are static.

## Moving VMs

- **Across resource groups / subscriptions**: supported and usually quick, but the VM and **all its dependencies must move together** — NIC, disks, availability set, public IP. Azure validates the dependency chain; use `az resource move` with all resource IDs.
- **Across regions**: not natively supported via "Move" for VMs. Options: use Azure Resource Mover, or rebuild from snapshots/images in the target region. Support depends on the resources (e.g. zonal resources can't move freely).

```azurecli
az resource move \
  --destination-group rg-destination \
  --ids <nic-id> <disk-id> <vm-id> <public-ip-id>
```

Subscription moves require the source and destination subscriptions to be within the same Microsoft Entra tenant, and the resource provider of every resource must be registered in the target subscription.

## Redeploy and auto-shutdown

- **Redeploy** moves the VM to a new node on the same host cluster. Use it when a VM is unreachable due to host-level trouble (e.g. stuck, no RDP/SSH, wrong internal state). It restarts the VM — you lose the temp disk and dynamic IPs may change.
- **Auto-shutdown**: a per-VM schedule (Management tab or `az vm auto-shutdown`) that deallocates the VM daily — a cost saver for dev/test, since you stop paying for compute when deallocated (disks still cost money).

```azurecli
az vm auto-shutdown -g rg-compute-weu -n vm-web01 --time 1900
az vm redeploy   -g rg-compute-weu -n vm-web01
```

## Running commands

**Run Command** executes scripts inside a VM without any inbound connectivity (it uses the VM Agent over the Azure fabric — works even without a public IP, as long as the agent can reach Azure).

```azurecli
az vm run-command invoke \
  --resource-group rg-compute-weu --name vm-web01 \
  --command-id RunShellScript \
  --scripts "df -h && systemctl status nginx"

az vm run-command invoke \
  --resource-group rg-compute-weu --name vm-win01 \
  --command-id RunPowerShellScript \
  --scripts "Get-Service -Name W3SVC"
```

> 💡 **Tip:** Run Command is the fastest troubleshooting tool in the exam scenario toolkit: "you need to check disk usage on a VM that has no public IP and no Bastion" → Run Command.

## Disks: attach, detach, expand

Attaching/detaching data disks is an online operation for most VM sizes (no restart needed to attach; detaching is safe after unmounting in the OS).

**Expanding a disk** requires the VM to be **stopped (deallocated)** for OS disks; data disks can often be expanded while running on premium-capable VMs. After expanding in Azure, the OS still sees the old size until you extend the volume inside the guest OS.

```azurecli
# expand the OS disk to 256 GB
az vm deallocate -g rg-compute-weu -n vm-web01
az disk update -g rg-compute-weu -n vm-web01_OsDisk_1 --size-gb 256
az vm start -g rg-compute-weu -n vm-web01
```

Then inside the VM extend the volume:

```powershell
# Windows (disk 2 = the attached data disk)
$size = (Get-PartitionSupportedSize -DiskNumber 2)
Resize-Partition -DiskNumber 2 -PartitionNumber 2 -Size $size.SizeMax
```

```bash
# Linux (assumes /dev/sdc, partition 1)
sudo growpart /dev/sdc 1
sudo resize2fs /dev/sdc1        # ext4
# or: sudo xfs_growfs /data     # xfs
```

## Snapshots

A **snapshot** is a point-in-time, read-only copy of a disk stored in the same region (by default). They're the quick backup/copy tool for pre-change safety and image creation.

| Aspect | Full snapshot | Incremental snapshot |
|---|---|---|
| Storage | Copies the whole disk | Stores only **changed blocks** since the last snapshot |
| Cost | Full disk size | Grows with churn only |
| Creation speed | Slower (full copy) | Fast |
| Best for | Standalone copies, moving data | Frequent backups of large disks |

Incremental snapshots are the default recommendation; both can be copied across regions (`az snapshot grant-access` + `az copy` or `az disk create` in a target region) for DR.

```azurecli
az snapshot create \
  --resource-group rg-compute-weu \
  --name snap-web01-os \
  --source "$(az disk show -g rg-compute-weu -n vm-web01_OsDisk_1 --query id -o tsv)"
```

> 📌 **Exam note:** Snapshots are **per-disk**, not per-VM. To capture a consistent multi-disk state you need a backup solution (Azure Backup) or a crash-consistent moment. Also: you can snapshot a disk attached to a **running** VM (crash-consistent), but app-consistent snapshots come from Azure Backup's VSS integration.

## VM Insights and monitoring

**VM Insights** (part of Azure Monitor) gives an inventory + performance view of VMs: CPU, memory, disk and network charts plus a dependency map of processes and connections. It requires the **Azure Monitor Agent** and a **Data Collection Rule** (performance counters + dependencies), shipping data to a Log Analytics workspace. VM Insights is the modern replacement for the legacy dependency agent model — if an exam option says "install the Log Analytics agent", it's outdated.

## Deleting a VM: what remains (the classic trap)

Deleting a VM in the portal (or `az vm delete`) removes **only the VM resource**. These survive, keep existing and **keep billing**:

- OS disk and data disks (managed disks)
- NIC(s)
- Public IP address
- (Historically) boot diagnostics storage blobs

> ⚠️ **Watch out:** This is one of the most repeated exam traps and real-world cost leaks. After deleting a VM, delete its disks, NICs and public IP explicitly — or verify with `az resource list -g rg-compute-weu`. Portal deletion of a whole **resource group** removes everything at once.

## Key takeaways

- Resizing to a size unavailable on the current cluster forces deallocation; check with `az vm list-vm-resize-options`.
- Moving a VM between resource groups/subscriptions moves all dependent resources together; between regions, use Resource Mover or rebuild from images.
- Redeploy = new host on same cluster, for host-level issues; auto-shutdown deallocates on schedule for dev/test savings.
- Run Command runs scripts inside a VM with no inbound network requirements.
- Disk expansion = resize in Azure (OS disk needs deallocation) + extend volume inside the guest OS.
- Full snapshots copy everything; incremental snapshots store only changed blocks and are cheaper for frequent backups.
- Deleting a VM leaves disks, NICs and public IPs behind — clean them up explicitly.

## Hands-on challenge

Take a running Ubuntu VM and: (1) snapshot its OS disk (incremental), (2) resize it from B2s to D2s_v5 and record whether a deallocation was required, (3) expand a data disk to 128 GB and extend the filesystem inside the guest with `growpart`, (4) delete the VM, then list remaining resources and delete the orphans. Finish by restoring a new VM from the snapshot using `az disk create` + `az vm create --attach-os-disk`.
