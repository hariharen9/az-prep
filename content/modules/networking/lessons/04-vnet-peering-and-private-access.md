---
title: "VNet Peering and Private Access"
description: "Connect VNets with peering, and expose PaaS privately with service endpoints, private endpoints and Private Link."
order: 4
duration: 20
objectives:
  - "Create regional and global VNet peering and recall its properties"
  - "Explain the non-transitivity trap, gateway transit and service chaining"
  - "Compare service endpoints and private endpoints in detail"
  - "Deploy a private endpoint with a private DNS zone integration"
  - "Describe Private Link and its components"
examTopics:
  - "AZ-104: Implement and manage virtual networking"
---

VNet peering connects two VNets so resources in each can communicate over the Microsoft backbone with **private IPs**. Private access technologies (service endpoints, private endpoints) let PaaS services live "inside" your network story. Both areas are heavily tested.

## VNet peering essentials

| Property | Detail |
|---|---|
| Types | **Regional** (same region) and **Global** (cross-region) |
| Traffic | Private, routed over the Microsoft backbone (not public internet) |
| Latency/bandwidth | Same as intra-VNet for global peering too |
| Transitivity | **NOT transitive** — peered A↔B and B↔C does NOT connect A↔C |
| Overlap | Address spaces must **not** overlap |
| Direction | Two links: outbound from A, inbound to B — created together via the portal, separately via CLI in different subscriptions |
| Cost | Charged per GB in both directions; global peering costs more than regional |
| After-creation | Address spaces and peering settings (some) can be updated |

> 📌 **Exam note:** The transitivity trap is the #1 peering question. If hub VNet is peered with Spoke1 and Spoke2, Spoke1 **cannot** reach Spoke2 through the hub unless you deploy an NVA (router) in the hub and configure routing (UDRs). Peering itself does not forward across hops.

## Gateway transit and remote gateways

A spoke VNet can use the hub's VPN/ExpressRoute gateway to reach on-premises networks:

- **Hub side**: enable `Allow gateway transit` (the hub owns the gateway).
- **Spoke side**: enable `Use remote gateways` (the spoke consumes the remote gateway).
- A VNet can have **only one gateway**; a spoke cannot use its own gateway *and* a remote one simultaneously.
- The spoke's effective routes must point on-prem traffic at the hub gateway (this works automatically through peering when `Use remote gateways` is set).

```azurecli
# Hub VNet: create peering to spoke, allowing gateway transit
az network vnet peering create \
  --resource-group rg-network \
  --name hub-to-spoke1 \
  --vnet-name vnet-hub \
  --remote-vnet vnet-spoke1 \
  --allow-vnet-access \
  --allow-gateway-transit

# Spoke VNet: reciprocal peering, using the hub's remote gateway
az network vnet peering create \
  --resource-group rg-network \
  --name spoke1-to-hub \
  --vnet-name vnet-spoke1 \
  --remote-vnet vnet-hub \
  --allow-vnet-access \
  --use-remote-gateway
```

Other peering flags: `--allow-forwarded-traffic` (needed when traffic is forwarded by an NVA rather than originating in the peer) and `--allow-vnet-access` (needed for actual bidirectional communication — without it, only traffic *to* the peer flows one way).

## Service chaining

Routing traffic through an intermediate hop — e.g. Spoke1 → hub NVA (firewall) → internet or Spoke2 — is **service chaining**. Requirements:

1. Hub NVA (e.g. Azure Firewall) with IP forwarding enabled.
2. **UDRs** on spoke subnets pointing at the NVA's IP.
3. Peering settings must `Allow forwarded traffic` on both sides.

## Service endpoints vs private endpoints

This comparison is a **guaranteed exam topic**:

| Aspect | Service endpoint | Private endpoint |
|---|---|---|
| What it does | Optimizes route from subnet to PaaS over Azure backbone | Gives the PaaS service a **private IP inside your subnet** |
| Identity of target | The whole service (e.g. all storage accounts in the region) | **One specific instance** (e.g. one storage account) |
| Resource keeps public IP? | Yes — access still uses the service's public endpoint | Service gets a private IP; public access can be fully disabled |
| Cost | Free | Small hourly + data charge |
| On-premises access | No (cannot reach service privately over VPN/ER) | **Yes** — on-prem can reach the private IP via private resolve + connectivity |
| DNS | No changes (service still resolves publicly) | Requires **private DNS zone** integration for resolution |
| Peered VNets / other VNets | Endpoint applies only to the configured subnet | Works from any VNet (and on-prem) with DNS resolution |
| NSG/UDR support | Traffic to service goes over backbone; still respects NSGs | Fully in-VNet; governed by NSGs and UDRs |
| Typical use | Quick lockdown of PaaS to specific subnets | Strict isolation, on-prem access, deny-public posture |

```azurecli
# Service endpoint: enable Microsoft.Storage on a subnet
az network vnet subnet update \
  --resource-group rg-network \
  --vnet-name vnet-hub \
  --name sn-data \
  --service-endpoints Microsoft.Storage

# Then restrict the storage account firewall to that subnet
az storage account network-rule add \
  --resource-group rg-storage \
  --account-name stdatapriv \
  --vnet-name vnet-hub \
  --subnet sn-data
```

> ⚠️ **Watch out:** With a service endpoint, the storage account still has a **public endpoint** — other users can reach it over the internet if its firewall allows. A private endpoint is the answer when the question says "the service must be reachable **only** privately, including from on-premises".

## Private endpoints + private DNS zones

A private endpoint creates a NIC-like resource with a private IP in your subnet. The hard part is **name resolution**: `mystorageaccount.blob.core.windows.net` must resolve to the private IP, not the public one. Azure automates this with **Private DNS Zones**:

| Service | Required private DNS zone name |
|---|---|
| Storage (blob) | `privatelink.blob.core.windows.net` |
| Storage (file) | `privatelink.file.core.windows.net` |
| Azure SQL | `privatelink.database.windows.net` |
| Key Vault | `privatelink.vaultcore.azure.net` |
| Azure Container Registry | `privatelink.azurecr.io` |

Flow: VNet linked to the private DNS zone → zone gets an **A record** `mystorageaccount` → resolver returns the private IP. From on-premises, forward the public DNS suffix to Azure DNS (or replicate the zone) so names resolve to private IPs.

```azurecli
# Private endpoint with private DNS integration in one shot
az network private-endpoint create \
  --resource-group rg-network \
  --name pe-sql01 \
  --vnet-name vnet-hub \
  --subnet sn-data \
  --private-connection-resource-id "/subscriptions/<sub>/resourceGroups/rg-data/providers/Microsoft.Sql/servers/sql-priv01" \
  --group-ids sqlServer \
  --connection-name conn-sql01

# Link a private DNS zone to the VNet
az network private-dns zone create \
  --resource-group rg-network \
  --name privatelink.database.windows.net

az network private-dns link vnet create \
  --resource-group rg-network \
  --zone-name privatelink.database.windows.net \
  --name link-hub \
  --virtual-network vnet-hub \
  --registration-enabled false
```

> 💡 **Tip:** When deploying via the portal, the "Private DNS zone integration" checkbox creates the zone and the A record automatically. On the exam, know the **zone naming pattern** (`privatelink.<service-domain>`) and the fact that a **VNet link** is what makes the zone usable.

## Private Link overview

Private Link is the umbrella technology: **Private endpoints** (consume a service privately) + **Private Link services** (publish your own service behind a standard internal load balancer so consumers reach it privately). Other tenants can consume your published service without any peering — traffic stays on the Microsoft backbone.

## Key takeaways

- Peering connects VNets privately over the backbone; regional and global have identical performance, different cost.
- **Peering is not transitive** — spoke-to-spoke via hub requires an NVA + UDRs (service chaining) and `Allow forwarded traffic`.
- Gateway transit: hub enables `Allow gateway transit`, spokes enable `Use remote gateways`.
- Service endpoints secure a subnet's route to a PaaS service (free, public endpoint remains); private endpoints put a private IP in your subnet (instance-specific, supports on-prem).
- Private endpoint name resolution needs a private DNS zone (`privatelink.*`) linked to the VNet.
- Private Link lets you publish and consume services across tenants privately.

## Hands-on challenge

1. Create a hub VNet (10.0.0.0/16) and two spoke VNets (10.1.0.0/16, 10.2.0.0/16); peer hub↔spoke1 and hub↔spoke2 with gateway transit enabled on the hub.
2. From a spoke1 VM, attempt to reach a spoke2 VM's private IP. Record the failure — explain why peering's non-transitivity caused it.
3. Deploy a storage account, create a private endpoint for blob in the hub, and let the portal integrate the private DNS zone.
4. From the hub VM, run `nslookup <storageaccount>.blob.core.windows.net` and confirm the answer is a **private** IP.
5. Disable the storage account's public network access and verify only the private endpoint still works.
