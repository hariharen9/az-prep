---
title: "VM Planning and Creation"
description: "Choose VM sizes and disk types, create virtual machines from the portal, CLI and PowerShell, and connect securely with Azure Bastion."
order: 1
duration: 20
objectives:
  - "Choose the right VM series and size for a workload"
  - "Create a VM with portal, Azure CLI and PowerShell, including OS and data disks"
  - "Compare managed disk types and know when to use ephemeral OS disks"
  - "Connect to a VM securely with Azure Bastion"
examTopics:
  - "AZ-104: Deploy and manage Azure compute resources"
---

Azure virtual machines (VMs) are the most fundamental IaaS compute resource in Azure, and "deploy and configure virtual machines" is one of the most heavily tested AZ-104 skills. Getting a VM deployment right starts before you click **Create**: you need to pick a size that matches the workload, pick an image, plan your disks, and decide how you will connect to the machine.

## VM naming and planning considerations

A VM name becomes the computer name (Windows host name) by default. Names must be 15 characters or fewer for Windows VMs (NetBIOS limit) and 64 for Linux. Changing the computer name later does **not** happen just by renaming the Azure resource — you would have to rename it inside the OS. Plan names that encode environment, region and purpose, for example `vm-prod-weu-web01`. Also plan the resource group: VMs, NICs, disks and public IPs are separate resources, so a single VM creates several related objects, usually placed in one resource group for lifecycle simplicity.

## VM series and sizes

Azure VM sizes are grouped into families, each tuned for a workload class. You do not need to memorize every size, but you must know what each family is optimized for:

| Series | Optimized for | Typical use |
|---|---|---|
| **B** (Burstable) | Low, spiky CPU usage | Dev/test, small web apps, low-traffic servers |
| **D** (General purpose, Dv4/Dv5/Dasv5…) | Balanced CPU:memory (≈1:4) | Web servers, small databases, most general workloads |
| **E** (Memory optimized) | High memory:CPU (≈1:8) | In-memory caches, SQL Server, big data |
| **F** (Compute optimized) | High CPU:memory (≈1:2) | Batch processing, analytics, game servers, API front ends |
| GPU / H | GPU or high-performance compute | ML training, rendering, HPC |

B-series VMs have a baseline CPU performance and can **burst** above it using accumulated credits. They are the cheapest way to run machines that are mostly idle. If a VM consistently runs at 100% CPU, it will exhaust its credits and be throttled — a classic exam scenario signaling that B-series was the wrong choice and the workload needs D- or F-series instead.

> 💡 **Tip:** The size affects more than CPU and RAM. Each size has a maximum number of NICs, max data disks, and max IOPS/throughput. If your design needs 8 data disks, verify the size supports it before deploying.

## Marketplace images

A VM starts from an **image**: a pre-built OS disk template. The Azure Marketplace offers thousands of publisher→offer→SKU→version combinations — plain Windows Server and Ubuntu, plus licensed products (SQL Server, RHEL, SAP images). When using the CLI, `az vm create --image` accepts URN aliases like `Win2022Datacenter` or `Ubuntu2204`. Marketplace terms for licensed images (e.g. BYOL vs pay-as-you-go SQL) must be accepted before use. You can also use your own images via Azure Compute Gallery (covered in lesson 5).

## Creating a VM

### Portal

In the portal, **Create a resource → Virtual machine**. Key tabs: *Basics* (subscription/RG, name, region, availability options, image, size, admin account, inbound ports), *Disks* (OS disk type, data disks), *Networking* (VNet/subnet, NIC NSG, public IP), *Management* (auto-shutdown, monitoring, backup) and *Advanced* (extensions, custom data / cloud-init).

### Azure CLI

```azurecli
az group create --name rg-compute-weu --location westeurope

az vm create \
  --resource-group rg-compute-weu \
  --name vm-web01 \
  --image Ubuntu2204 \
  --size Standard_B2s \
  --admin-username azureadmin \
  --generate-ssh-keys \
  --os-disk-size-gb 128 \
  --public-ip-sku Standard \
  --data-disk-sizes-gb 64 128

az vm open-port --resource-group rg-compute-weu --name vm-web01 --port 80
```

### PowerShell

```powershell
New-AzResourceGroup -Name rg-compute-weu -Location westeurope

$cred = Get-Credential   # prompts for local admin user/password

New-AzVM `
  -ResourceGroupName rg-compute-weu `
  -Name vm-web01 `
  -Image Win2022Datacenter `
  -Size Standard_D2s_v5 `
  -Credential $cred `
  -OpenPorts 3389,80
```

> ⚠️ **Watch out:** `New-AzVM` without an explicit VNet/subnet quietly creates a *new* VNet for the VM. In real designs, always pass an existing VNet/subnet so your VM joins the intended network.

## OS and data disks — managed disk types

Azure **managed disks** are storage Azure manages for you: no storage accounts, you just pick a type and size. The OS disk holds the boot volume; you typically add **data disks** for application data.

| Disk type | Best for | Backed by | Relative cost |
|---|---|---|---|
| Standard HDD | Backup, infrequent access, dev/test | HDD | Lowest |
| Standard SSD | Lightly used VMs, web servers | SSD | Low |
| Premium SSD | Production VMs, databases | SSD | Medium |
| Premium SSD v2 | High-performance general purpose, independent IOPS/throughput sizing | SSD | Better price/perf than Premium |
| Ultra Disk | Top-tier IO: SAP HANA, top-tier databases | NVMe/flash | Highest |

Key facts per type:

- **Standard HDD/SSD**: sizes are fixed tiers (e.g. S30 = 1 TiB) with bundled IOPS/throughput.
- **Premium SSD**: per-disk IOPS/MBps scale with size tiers; supports hosting multiple disks on a single VM with **Premium storage caching**. Requires a VM size that supports Premium storage (`s` sizes, e.g. Standard_D2s_v5).
- **Premium SSD v2**: IOPS and throughput configured independently of disk size, no caching, not usable as OS disk (as of 2025 it supports data disks; regional availability is limited).
- **Ultra Disk**: sub-millisecond latency, IOPS/MBps adjustable at runtime, attachable/detachable without restart, data disks only, limited regions and sizes.

> 📌 **Exam note:** Remember that Premium SSD v2 and Ultra disks are **data disks only** — an OS disk must be Standard HDD/SSD or Premium SSD. Also, if you see "worksloads needs 160,000 IOPS with independently resizable throughput", the answer is Ultra Disk (or Premium v2 if Ultra isn't listed).

### Ephemeral OS disks

An **ephemeral OS disk** is stored on the VM's local (temporary) disk, not in Azure Storage. It provides near-zero read/write latency, is free of storage cost, and supports faster reimaging. The trade-off: **all data is lost on a VM stop/deallocate** (a reboot preserves it). Use it for stateless workloads like container hosts and CI agents.

```azurecli
az vm create \
  --resource-group rg-compute-weu \
  --name vm-ephemeral \
  --image Ubuntu2204 \
  --ephemeral-os-disk true \
  --admin-username azureadmin \
  --generate-ssh-keys
```

> 💡 **Tip:** Exam questions often describe "a stateless build agent that must be recreated quickly and cheaply, with no persisted OS state" — that is the ephemeral OS disk scenario.

## Adding data disks in PowerShell

```powershell
$diskConfig = New-AzDiskConfig -Location westeurope -CreateOption Empty `
  -DiskSizeGB 256 -SkuName Premium_LRS

$dataDisk = New-AzDisk -ResourceGroupName rg-compute-weu `
  -DiskName vm-web01-data01 -Disk $diskConfig

$vm = Get-AzVM -ResourceGroupName rg-compute-weu -Name vm-web01
Add-AzVMDataDisk -VM $vm -Name vm-web01-data01 -CreateOption Attach `
  -ManagedDiskId $dataDisk.Id -Lun 0
Update-AzVM -ResourceGroupName rg-compute-weu -VM $vm
```

After attaching, the disk appears inside the OS but must still be initialized/partitioned (Windows Disk Management or `fdisk`/`mkfs` on Linux).

## Connecting securely: Azure Bastion

The old way — a public IP with an NSG rule opening RDP/SSH to the internet — is exactly what exam scenarios now steer you away from. **Azure Bastion** provides RDP/SSH connectivity to VMs *through the Azure portal* (or a native client) over TLS, with **no public IP on the VM** and no inbound port 22/3389 exposed. Bastion deploys into a VNet and gives you a browser session.

```azurecli
az network public-ip create --resource-group rg-compute-weu --name pip-bastion --sku Standard

az network vnet subnet create \
  --resource-group rg-compute-weu \
  --vnet-name vnet-compute \
  --name AzureBastionSubnet \
  --address-prefixes 10.0.1.0/26

az network bastion create \
  --resource-group rg-compute-weu \
  --name bastion-weu \
  --public-ip-address pip-bastion \
  --vnet-name vnet-compute
```

The subnet **must** be named `AzureBastionSubnet`, and a /26 is the recommended minimum. Once deployed, connect from the VM's portal page — credentials are entered in the portal and never leave Azure. Bastion also supports key-based SSH and file transfer (depending on SKU).

> ⚠️ **Watch out:** The Bastion subnet name is case-sensitive and must be exactly `AzureBastionSubnet`. You cannot attach other resources to it, and the subnet cannot be deleted while Bastion is deployed.

## Key takeaways

- B-series is for bursty/idle workloads; D-series is the balanced default; E-series for memory-heavy apps; F-series for CPU-heavy apps.
- Managed disks come in Standard HDD/SSD, Premium SSD, Premium SSD v2 and Ultra; Premium v2 and Ultra are data-disk-only.
- Ephemeral OS disks live on local storage: fast and free, but wiped on deallocation — ideal for stateless VMs.
- VMs, NICs, disks and IPs are separate resources; a VM name must be ≤15 chars for Windows to match the OS computer name.
- `New-AzVM` creates a new VNet if you don't specify one; CLI `az vm create` similarly defaults to a new VNet.
- Azure Bastion gives browser-based RDP/SSH over TLS with no public IP or exposed management ports on the VM.
- The Bastion subnet must be named `AzureBastionSubnet` (≥ /26 recommended).

## Hands-on challenge

Deploy a two-disk Ubuntu VM in your subscription using only the CLI: create the resource group and VM with a 128 GB OS disk and two 64 GB Premium SSD data disks, enable auto-shutdown at 19:00, deploy Bastion into the same VNet, then remove the VM **and** every orphaned resource (NIC, disks, public IP) without deleting the resource group. Verify with `az resource list --resource-group rg-compute-weu` that only Bastion and its dependencies remain.
