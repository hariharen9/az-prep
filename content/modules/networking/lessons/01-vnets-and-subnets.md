---
title: "VNets and Subnets"
description: "Understand Azure Virtual Networks, address spaces, CIDR math, subnet rules and the five reserved IP addresses per subnet."
order: 1
duration: 20
objectives:
  - "Explain what a VNet is and how it provides isolation and private connectivity"
  - "Read and apply CIDR notation and calculate subnets and usable hosts"
  - "Create a VNet and subnets using the portal, Azure CLI and PowerShell"
  - "Choose between service endpoints subnets and delegated subnets"
  - "Recall key Azure networking limits and the 5 reserved IPs per subnet"
examTopics:
  - "AZ-104: Implement and manage virtual networking"
---

An Azure Virtual Network (VNet) is your private network in the cloud — the fundamental building block of Azure networking. It is a logically isolated segment of the Azure network where you deploy VMs, load balancers, App Service environments, databases and other resources that communicate over private IP addresses.

## Core concepts

- **VNet**: a private address space in one region, defined by one or more CIDR blocks. Resources inside a VNet can communicate freely (unless you restrict with NSGs).
- **Subnet**: a subdivision of the VNet's address space. You deploy resources *into subnets*, never directly into a VNet. Subnets let you segment traffic and attach NSGs, route tables and service endpoints.
- **Region-bound**: a VNet exists in a single Azure region. To connect VNets in different regions you need peering, VPN or ExpressRoute.
- **No transit by default**: even VMs in the same VNet subnet talk directly; but VNets do not automatically talk to each other.

## CIDR notation — worked examples

CIDR (Classless Inter-Domain Routing) notation writes an IP block as `address/prefix`, where the prefix is the number of fixed leading bits.

| CIDR | Subnet mask | Addresses | Usable hosts* | Example scope |
|---|---|---|---|---|
| 10.0.0.0/8 | 255.0.0.0 | 16,777,216 | — | Never allowed in Azure |
| 10.0.0.0/16 | 255.255.0.0 | 65,536 | 65,534 | A full VNet |
| 10.1.0.0/24 | 255.255.255.0 | 256 | 251 | One department subnet |
| 10.1.2.0/26 | 255.255.255.192 | 64 | 59 | A tiny subnet |

\* "Usable" in the generic sense; in Azure, see the reserved-IP rule below.

**Worked example 1 — how many /24 subnets fit in a /16?**
A /16 has 16 variable bits left; a /24 uses 8 of them for hosts. So subnets = 2^(24−16) = **256 subnets**, each with 256 addresses.

**Worked example 2 — the /26 trap.**
A /26 contains 2^(32−26) = 64 addresses. Ranges: `10.1.2.0/26` covers `10.1.2.0` → `10.1.2.63`; the next /26 starts at `10.1.2.64`. Exam questions often ask which subnet an IP belongs to — compute the block boundaries in multiples of 64.

**Worked example 3 — sizing a subnet.**
You need 100 VMs in a subnet. 100 usable + 5 reserved = 105 addresses → a /24 (251 usable in Azure) works; a /25 (128 total, 123 usable) also works. A /26 (64 total) does not.

> 💡 **Tip:** Memorize the powers of two ladder: /24 = 256, /25 = 128, /26 = 64, /27 = 32, /28 = 16 addresses. Nearly every AZ-104 addressing question is solvable with just these.

## The five reserved IPs in every subnet

This is a **classic exam trap**. Azure reserves **five IP addresses** in *every* subnet, including tiny ones:

| Address | Purpose |
|---|---|
| First address (e.g. `10.0.0.0`) | Network address |
| Second (`10.0.0.1`) | Default gateway (reserved by Azure) |
| Third and fourth (`10.0.0.2`, `10.0.0.3`) | Mapped by Azure to the Azure DNS service |
| Last (`10.0.0.255`) | Network broadcast (reserved) |

So a /24 subnet does **not** give you 254 usable IPs — it gives **251** (256 − 5). Even a /29 gives only 3. If an exam question counts "available addresses", always subtract 5.

> ⚠️ **Watch out:** Azure does not allow /0, /1, /2 ... up to /7 address spaces, nor /31 or /32 subnets. The smallest allowed subnet is /29, and the VNet address space cannot overlap with another peered VNet or your on-premises ranges.

## Creating a VNet and subnets

**Portal:** Virtual networks → Create → enter resource group, name, region, IPv4 address space (e.g. `10.0.0.0/16`) → add a subnet (e.g. `sn-app`, `10.0.1.0/24`). The wizard creates a default subnet `10.0.0.0/24` if you accept defaults. On the Security tab you can enable Bastion, DDoS protection and firewall options.

**Azure CLI:**

```azurecli
az network vnet create \
  --resource-group rg-network \
  --name vnet-hub \
  --address-prefix 10.0.0.0/16 \
  --subnet-name sn-app \
  --subnet-prefix 10.0.1.0/24

az network vnet subnet create \
  --resource-group rg-network \
  --vnet-name vnet-hub \
  --name sn-data \
  --address-prefix 10.0.2.0/24
```

**PowerShell:**

```powershell
$subnet = New-AzVirtualNetworkSubnetConfig -Name "sn-app" `
  -AddressPrefix "10.0.1.0/24"

New-AzVirtualNetwork -Name "vnet-hub" -ResourceGroupName "rg-network" `
  -Location "westeurope" -AddressPrefix "10.0.0.0/16" -Subnet $subnet

# Add another subnet to an existing VNet
$vnet = Get-AzVirtualNetwork -Name "vnet-hub" -ResourceGroupName "rg-network"
Add-AzVirtualNetworkSubnetConfig -Name "sn-data" -AddressPrefix "10.0.2.0/24" -VirtualNetwork $vnet
$vnet | Set-AzVirtualNetwork
```

> 📌 **Exam note:** You can **add address spaces and grow subnets** (e.g. /25 → /24) after creation, as long as they do not overlap with other subnets, peered VNets or connected on-prem networks, and no VMs are attached to the subnet being resized. You cannot delete the only remaining subnet if the VNet is in use by a gateway.

## Service subnets vs delegated subnets

- **Regular subnets** host VMs and standard resources.
- **GatewaySubnet**: mandatory, fixed name, for VPN/ExpressRoute gateways. You cannot attach VMs to it and you cannot change its name. It must be at least /27 (some gateway SKUs need /28 minimum but /27 is the safe exam answer).
- **AzureBastionSubnet**: mandatory for Azure Bastion, minimum /26.
- **Delegated subnets**: a subnet delegated to a specific PaaS service (e.g. `Microsoft.Sql/managedInstances`, `Microsoft.Web/serverfarms`, `Microsoft.ContainerInstance/containerGroups`). A delegated subnet can host **only that one service**, but that service can use *multiple* delegated subnets. Delegation gives the service explicit placement into your VNet so it gets private IPs.

```azurecli
az network vnet subnet create \
  --resource-group rg-network \
  --vnet-name vnet-hub \
  --name sn-mi \
  --address-prefix 10.0.3.0/24 \
  --delegations Microsoft.Sql/managedInstances
```

> 💡 **Tip:** Delegation is about *which service owns the subnet*; service endpoints (covered in lesson 4) are about *securing access to PaaS over the backbone*. Do not mix these two concepts on the exam.

## Key limits to remember

| Limit | Value |
|---|---|
| Private IP addresses per VNet | 65,536 |
| Address prefixes per VNet | 1,000 (with standard limits; regional quotas apply) |
| Subnets per VNet | 3,000 |
| NICs per VM | Up to number of vCPUs (most sizes: 2–8; some up to 15) |
| NICs per VM size minimum | 2 for most multi-NIC scenarios |
| Smallest subnet | /29 |
| GatewaySubnet | /27 or larger recommended |

> ⚠️ **Watch out:** The number of NICs a VM supports is determined by its **VM size**, not by Azure in general. A question giving a VM size and asking "can it have 4 NICs?" is testing whether you check the size's NIC limit.

## Key takeaways

- A VNet is a regional, isolated private network defined by CIDR address spaces; resources are deployed into subnets.
- CIDR math: /24 = 256 addresses, /25 = 128, /26 = 64, /27 = 32, /28 = 16 — know the ladder.
- Azure reserves **5 IPs per subnet**: network, gateway (x1), DNS (x2) and broadcast — count them when sizing.
- Special subnets: `GatewaySubnet` (≥/27, fixed name), `AzureBastionSubnet` (≥/26), delegated subnets for single PaaS services.
- Address spaces and subnets can be expanded post-creation if there is no overlap and no attached NICs (for subnet resize).
- NIC count per VM is capped by the VM size; private IPs per NIC is 256 by default.

## Hands-on challenge

1. Create a VNet `vnet-lab` with address space `172.16.0.0/16` and three subnets: `sn-web` (172.16.1.0/24), `sn-app` (172.16.2.0/24), `sn-db` (172.16.3.0/26).
2. Answer before deploying: how many usable host addresses does `sn-db` have? (Hint: 64 − 5.)
3. Try to resize `sn-db` to /24 using the CLI (`az network vnet subnet update --address-prefixes`). If it fails because of attached resources, inspect the error and explain it.
4. Delegate a fourth subnet to `Microsoft.ContainerInstance/containerGroups` and verify with `az network vnet subnet show --query delegations`.
