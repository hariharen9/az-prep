---
title: "IP Addressing"
description: "Public and private IPs, Basic vs Standard SKUs, allocation methods and NIC fundamentals."
order: 2
duration: 15
objectives:
  - "Differentiate public IP SKUs (Basic vs Standard) and their behaviors"
  - "Assign dynamic and static private IPs to NICs"
  - "Associate public IPs with VMs, load balancers and other resources"
  - "Move and reserve IPs across resources"
  - "Describe NIC properties: MAC, multiple NICs, accelerated networking"
examTopics:
  - "AZ-104: Implement and manage virtual networking"
---

Every network interface in Azure needs IP addressing: a **private IP** from the subnet it sits in, and optionally one or more **public IPs** for internet-facing communication. Getting SKU and allocation choices right is a frequent AZ-104 question theme.

## Private IP addresses

A private IP is assigned to a **NIC** (or directly to certain resources like an internal load balancer or a private endpoint) from the address range of its subnet. Two allocation methods:

- **Dynamic**: Azure picks any available address in the subnet. It persists for the lifetime of the NIC (it does not change on reboot) but is released if the NIC is deleted, the VM is deallocated and re-allocated to another host... actually the key exam fact: with dynamic allocation, the IP stays the same until the resource is deleted or you change the method.
- **Static**: you pick a specific, unused address from the subnet. The address is reserved as long as the NIC exists. Required for internal load balancer frontends, DNS servers, and anything that must not change.

```azurecli
# Create a NIC with a static private IP
az network nic create \
  --resource-group rg-network \
  --name nic-app01 \
  --vnet-name vnet-hub \
  --subnet sn-app \
  --private-ip-address 10.0.1.10

# Change an existing NIC config to static
az network nic ip-config update \
  --resource-group rg-network \
  --nic-name nic-app01 \
  --name ipconfig1 \
  --private-ip-address 10.0.1.10 \
  --set privateIPAllocationMethod=Static
```

```powershell
$nic = Get-AzNetworkInterface -Name nic-app01 -ResourceGroupName rg-network
$nic.IpConfigurations[0].PrivateIpAllocationMethod = "Static"
$nic.IpConfigurations[0].PrivateIpAddress = "10.0.1.10"
$nic | Set-AzNetworkInterface
```

> ⚠️ **Watch out:** A dynamic private IP **does not change on VM restart or reboot**. It only changes if the NIC is deleted, or if the VM's NIC is re-created. Don't mark "reboot changes the IP" as correct on exam questions.

## Public IP addresses — Basic vs Standard

This comparison is **guaranteed exam material**:

| Feature | Basic (retired) | Standard |
|---|---|---|
| Availability zones | Not zone-aware | Zone-redundant or zonal |
| Allocation method | **Dynamic or static** | **Static only** |
| Security | Open by default (when associated) | **Secure by default** — closed inbound unless in an NSG/security rule |
| Association | VM NICs, LBs, VPN gateways | NICs, Standard LBs, App Gateways, etc. |
| Routing preference | No | Yes (Microsoft network vs ISP) |
| Global tier | No | Yes (global cross-region LB) |
| Current availability | Retired for new deployments (Sept 2025) | Default choice |

Key behaviors to memorize:

- Standard public IPs are **always static**. A question offering "dynamic allocation with a Standard SKU public IP" is wrong.
- Standard public IPs are **closed to inbound traffic by default** — you must allow it with an NSG.
- Basic public IPs supported dynamic allocation and were open by default; they are now retired for new deployments, but legacy questions may still describe them.
- Standard supports **availability zone selection**: pick a specific zone (zonal) or none (zone-redundant).

```azurecli
az network public-ip create \
  --resource-group rg-network \
  --name pip-app01 \
  --sku Standard \
  --allocation-method Static \
  --zone 1
```

## Associating IPs with resources

A public IP is never attached to a VM directly — it is attached to a **NIC's IP configuration**, or to a load balancer frontend, gateway, firewall or bastion host.

| Resource | Public IP association point | Private IP association point |
|---|---|---|
| Virtual machine | NIC IP config | NIC IP config |
| Azure Load Balancer | Frontend IP configuration | Frontend IP configuration (internal) |
| Application Gateway | Frontend IP configuration | Frontend IP configuration (internal) |
| VPN Gateway / ExpressRoute | Gateway itself | GatewaySubnet (no choice) |
| Azure Firewall | Firewall | Firewall subnet |
| Private Endpoint | Not allowed | NIC-like auto-generated |

One NIC supports multiple IP configurations: several private IPs (up to 256) and one public IP per configuration.

```azurecli
# Add a second IP config with a public IP to an existing NIC
az network nic ip-config create \
  --resource-group rg-network \
  --nic-name nic-app01 \
  --name ipconfig2 \
  --private-ip-address 10.0.1.11 \
  --public-ip-address pip-app01
```

> 📌 **Exam note:** You can move a public IP from one resource to another by **dissociating** it from the first resource, then associating it with the second. To keep a public IP permanently (e.g. for a DNS record), ensure it is **static** — dynamic Basic addresses were released on deallocation.

## Moving and reserving IPs

- An **unused static public IP** costs a (small) fee; unused dynamic Basic IPs were free. A static public IP reserved for a future use is the exam answer for "reserve an address".
- To preserve a private IP across a VM rebuild, use static allocation and keep the same NIC, or script the IP assignment.
- **Public IP prefixes** (covered less on AZ-104 but worth knowing): reserve a contiguous block (/28 to /26 range, e.g. 16–128 addresses) from which you carve out individual public IPs — useful for firewall allow-listing.

```azurecli
# Create a public IP prefix and carve an IP from it
az network public-ip prefix create \
  --resource-group rg-network \
  --name pipfx-1 \
  --length 28

az network public-ip create \
  --resource-group rg-network \
  --name pip-from-prefix \
  --public-ip-prefix pipfx-1 \
  --sku Standard
```

## NIC fundamentals

A **network interface (NIC)** is the resource that connects a VM to a VNet. Facts that appear in questions:

- Every VM has **at least one NIC**. You add/remove NICs only when the VM is **deallocated (stopped)**, and the number supported depends on the **VM size**.
- Each NIC has one or more **IP configurations**; the **primary** IP configuration handles default gateway and DNS.
- A NIC's **MAC address** is assigned when created and **persists across restarts** but changes if the NIC is deleted and re-created — a classic breakage point for MAC-based license binding.
- **Accelerated networking** (SR-IOV) reduces latency and CPU usage by bypassing the virtual switch; available on most modern VM sizes, enabled at NIC creation (or on a stopped/deallocated VM).
- Each NIC's IP configuration can have its own DNS servers; VM-level effective DNS comes from the VNet settings unless overridden on the NIC.

```azurecli
# Enable accelerated networking (VM must be deallocated if it already exists)
az network nic update \
  --resource-group rg-network \
  --name nic-app01 \
  --accelerated-networking true

# Check NIC effective network security and route tables
az network nic list-effective-nsg \
  --resource-group rg-network \
  --name nic-app01
```

> 💡 **Tip:** When a VM "loses its IP" after someone recreates it, the cause is almost always a **new NIC** — new NIC = new private IP (even if dynamic) and new MAC. Attach the original NIC to the VM to preserve both.

## Key takeaways

- Private IPs are assigned to NICs (or LB/gateway frontends) from the subnet range; static lets you choose, dynamic lets Azure choose.
- Dynamic private IPs persist across reboots; they change only when the NIC is deleted/recreated.
- Standard public IPs: static only, secure by default, zone-aware, and the only SKU available for new deployments (Basic retired September 2025).
- Public IPs associate to NIC IP configurations or load balancer/gateway frontends — never to a VM object directly.
- NICs: VM size governs max NIC count; NICs can be added/removed only when stopped; MAC persists across reboots but not NIC recreation.
- Accelerated networking provides SR-IOV low latency and is enabled per NIC.
- Public IP prefixes reserve contiguous blocks for predictable outbound addresses.

## Hands-on challenge

1. Create a Standard static public IP `pip-lab01` with `--zone 1` in your resource group.
2. Create a NIC `nic-lab01` in a subnet with a static private IP of your choice, then attach the public IP to an IP configuration.
3. Confirm the IP configuration with `az network nic ip-config list`.
4. Deallocate a test VM, try switching its NIC to accelerated networking, then start it and verify with `az network nic show --query enableAcceleratedNetworking`.
5. Explain (in your notes) what happens to the private IP if you delete and recreate the NIC.
