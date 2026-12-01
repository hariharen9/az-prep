---
title: "Hybrid Connectivity: VPN Gateway and ExpressRoute"
description: "Site-to-site and point-to-site VPN, VNet-to-VNet, ExpressRoute circuits and peerings, and choosing the right connectivity option."
order: 6
duration: 20
objectives:
  - "Create a VPN gateway with the required gateway subnet and choose a SKU"
  - "Configure site-to-site VPN with BGP or static routes, and point-to-site VPN"
  - "Describe ExpressRoute circuits, peerings and FastPath"
  - "Compare VPN and ExpressRoute for hybrid scenarios"
  - "Design failover using active-active and VPN+ER combinations"
examTopics:
  - "AZ-104: Implement and manage virtual networking"
---

Hybrid connectivity links your Azure VNets to on-premises networks. The exam expects you to pick the right technology, know the GatewaySubnet requirement, and understand BGP, SKUs and ExpressRoute peerings.

## VPN Gateway

A VPN Gateway is a specific type of virtual network gateway that sends encrypted traffic over the public internet via IPsec/IKE tunnels. Deployment always requires:

1. A subnet named exactly **`GatewaySubnet`** in the VNet, **/27 or larger** (some legacy guidance says /28; /27 is the safe answer and required for newer features).
2. No NSG applied to the GatewaySubnet (it blocks gateway control traffic).
3. A **public IP** (Standard, static) for the gateway.

```azurecli
# 1. Create the gateway subnet
az network vnet subnet create \
  --resource-group rg-network \
  --vnet-name vnet-hub \
  --name GatewaySubnet \
  --address-prefix 10.0.255.0/27

# 2. Public IP + gateway
az network public-ip create \
  --resource-group rg-network \
  --name pip-gw \
  --sku Standard

az network vnet-gateway create \
  --resource-group rg-network \
  --name gw-hub \
  --public-ip-address pip-gw \
  --vnet vnet-hub \
  --gateway-type Vpn \
  --vpn-gateway-generation Generation2 \
  --sku VpnGw2 \
  --no-wait
```

Gateway creation takes **~25–45 minutes** — never expect it instantly in a lab.

## Site-to-site (S2S) VPN

Connects an on-prem network (VPN device — firewall/router with public IP) to Azure over IPsec.

- **Local network gateway**: the Azure object describing the on-prem side (public IP + address prefixes).
- **Connection**: links the gateway to the local network gateway, with a shared key (PSK).
- **Static routing**: you list on-prem prefixes manually in the local network gateway. Fine for small, stable networks.
- **BGP**: the gateways exchange routes dynamically — needed for many/variable prefixes, failover, and is **required** for ExpressRoute+VPN coexistence failover designs.

```azurecli
# Local network gateway (on-prem definition)
az network local-gateway create \
  --resource-group rg-network \
  --name lng-onprem \
  --gateway-ip-address 203.0.113.10 \
  --local-address-prefixes 192.168.0.0/16

# S2S connection
az network vpn-connection create \
  --resource-group rg-network \
  --name conn-s2s \
  --vnet-gateway1 gw-hub \
  --local-gateway2 lng-onprem \
  --shared-key "SuperSecretKey123"
```

## Point-to-site (P2S) VPN

Individual clients (laptops, engineers) connect to Azure — no VPN device needed.

| Authentication | Notes |
|---|---|
| **Certificates** | Self-signed or enterprise CA; root cert uploaded to gateway, client certs installed on machines |
| **Entra ID (OpenVPN)** | Azure VPN Client, Entra authentication, MFA-capable |
| **RADIUS** | Third-party auth servers |

P2S uses **OpenVPN** or **IKEv2** protocols. The exam's "OpenAPI" mention is actually **OpenVPN** — know the protocol, not a fake API.

```azurecli
# Add a P2S configuration with certificate auth
az network vnet-gateway update \
  --resource-group rg-network \
  --name gw-hub \
  --address-prefixes 172.16.100.0/24 \
  --vpn-client-protocol IkeV2
```

## VNet-to-VNet

VNets connect to each other via VPN when peering is impossible (different subscriptions/tenants with restrictions, or regions where you want encrypted transit). It uses the same gateway infrastructure — both VNets need VPN gateways. Prefer **peering** when possible (no gateways, lower cost, higher bandwidth).

## ExpressRoute

ExpressRoute extends your on-prem network into Azure over a **private circuit** from a connectivity provider — not the public internet.

| Concept | Detail |
|---|---|
| **Circuit** | The provisioned line (1 Gbps–10 Gbps; metered vs unlimited plans) |
| **Peerings** | **Azure Private** (to VNets, private IPs), **Microsoft peering** (public services like Office 365/Dynamics; needed for Entra-related traffic) |
| **Azure public peering** | **Deprecated/retired** — do not pick it on the exam |
| **FastPath** | Routes data traffic directly from on-prem to the VM's NIC, bypassing the gateway — reduces latency; control plane still via gateway |
| **Circuits per gateway** | Up to 4 ER circuits can connect to one VPN/ER gateway |

```azurecli
# Create an ExpressRoute circuit (provider does the physical provisioning)
az network express-route create \
  --resource-group rg-network \
  --name er-circuit1 \
  --bandwidth 1000 \
  --provider "Equinix" \
  --peering-location "Amsterdam" \
  --sku-family MeteredData \
  --sku-tier Standard

# Configure Azure private peering
az network express-route peering create \
  --resource-group rg-network \
  --circuit-name er-circuit1 \
  --peering-type AzurePrivatePeering \
  --peer-asn 65010 \
  --primary-peer-subnet 10.100.0.0/30 \
  --secondary-peer-subnet 10.100.0.4/30 \
  --vlan-id 100
```

## VPN vs ExpressRoute — decision table

| Aspect | VPN Gateway | ExpressRoute |
|---|---|---|
| Path | Encrypted over **public internet** | **Private** circuit via provider |
| Bandwidth | Up to 10 Gbps aggregate (VpnGw SKUs) | 1–10 Gbps+ per circuit |
| Latency | Variable (internet) | Predictable, low |
| SLA | 99.9% (active-active) | 99.95%+ (redundant pair) |
| Setup time | Minutes–hour | Days–weeks (provider provisioning) |
| Cost | Low | Higher (circuit + provider fees) |
| Encryption | IPsec by default | Not encrypted by default (add MACsec or tunnel over it) |
| Best for | Small/medium workloads, dev/test, quick setup | Production, compliance, large data transfers |

## Choosing connectivity by scenario

| Scenario | Answer |
|---|---|
| Individual users need access | **P2S** |
| Office/DC ↔ Azure, cost-sensitive | **S2S VPN** |
| Production, guaranteed latency/bandwidth, compliance | **ExpressRoute** |
| Many VNets share one gateway | Peering + **gateway transit** |
| Maximum resilience for on-prem link | **ER (primary) + S2S VPN (failover)**, BGP required |
| VNets across subscriptions/tenants, isolation required | VNet-to-VNet VPN or peering |

> 💡 **Tip:** ER + S2S VPN failover on the same gateway requires **BGP** on both connections and the gateway must support coexistence. Static routes cannot fail over automatically.

> ⚠️ **Watch out:** An **active-active** VPN gateway uses two public IPs and two tunnels to the same on-prem device for higher SLA. When the question says "99.9% uptime for the VPN tunnel", the answer is active-active configuration.

## Key takeaways

- Every virtual network gateway needs a subnet named **GatewaySubnet**, /27 or larger, with no NSG.
- S2S uses a local network gateway (on-prem IP + prefixes) + connection with shared key; BGP enables dynamic routing and failover.
- P2S serves individual clients with certificate, Entra ID or RADIUS authentication using OpenVPN/IKEv2.
- ExpressRoute = private provider circuit with **Azure Private** and **Microsoft** peerings (public peering is retired); FastPath bypasses the gateway for data traffic.
- VPN: cheap, fast to deploy, internet-based. ExpressRoute: private, predictable, higher SLA, longer provisioning.
- Recommended failover design: ExpressRoute primary + S2S VPN backup with BGP; active-active gateways raise VPN SLA to 99.9%.

## Hands-on challenge

1. Create a VNet with a `GatewaySubnet` (/27) and provision a VpnGw2 gateway (note the ~30 minute wait — use `--no-wait`).
2. Simulate on-prem with a second VNet + gateway; create an S2S connection between them with a shared key.
3. Verify the connection with `az network vpn-connection show --query connectionStatus`.
4. Enable BGP on both gateways and observe the ASNs in the output.
5. Write down (or diagram) the failover design you would propose for a bank moving workloads to Azure, naming the primary and backup technology.
