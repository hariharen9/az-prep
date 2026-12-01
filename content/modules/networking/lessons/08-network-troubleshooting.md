---
title: "Network Troubleshooting with Network Watcher"
description: "Diagnose connectivity with IP flow verify, next hop, connection troubleshoot, effective rules, packet capture and connection monitor."
order: 8
duration: 15
objectives:
  - "Verify traffic flows with IP flow verify and next hop"
  - "Run connection troubleshoot and connection monitor for end-to-end diagnosis"
  - "Read effective security rules and effective routes"
  - "Capture packets and analyze NSG flow logs"
  - "Map topologies and diagnose VPN connectivity"
  - "Resolve the most common Azure network failure scenarios"
examTopics:
  - "AZ-104: Implement and manage virtual networking"
---

Network Watcher is Azure's monitoring and diagnostics suite for networking. The exam presents broken-network scenarios and asks which tool diagnoses the problem — knowing **which tool does what** is the core skill.

## The tool map

| Tool | What it answers |
|---|---|
| **IP flow verify** | "Can traffic from this source to this destination on this port flow in/out of this VM? Which NSG rule blocked it?" |
| **Next hop** | "Where does a packet to IP X actually go next — route, hop type?" (detects black holes, wrong UDRs) |
| **Connection troubleshoot** | End-to-end check between VMs/on-prem: latency, blocked NSG, unreachable — combines IP flow + next hop |
| **Effective security rules** | The merged NSG view (NIC + subnet + defaults) actually applied to a NIC |
| **Effective routes** | The merged route table (system + UDR + BGP) applied to a NIC |
| **Packet capture** | Raw pcap of a VM's traffic, stored in a storage account; optional filters |
| **NSG flow logs** | Metadata records of allowed/denied flows through NSGs (+ traffic analytics) |
| **Topology** | Visual resource map of VNets, NICs, and their relationships |
| **Connection monitor** | Continuous, scheduled reachability/latency monitoring with alerts (successor of legacy connection monitor) |
| **VPN diagnostics** | Troubleshoot VPN gateway/connections, capture gateway diagnostics |

## IP flow verify

Tests whether a specific flow is allowed — and **which security rule** blocked it. Instant answer, no agent needed.

```azurecli
# Is inbound RDP from 203.0.113.50 to this VM allowed?
az network watcher test-ip-flow \
  --resource-group rg-network \
  --vm vm-app01 \
  --direction Inbound \
  --protocol TCP \
  --local 10.0.1.10:3389 \
  --remote 203.0.113.50:55000

# Typical denial output
# {
#   "access": "Deny",
#   "ruleName": "DenyAllInBound"     <-- the exact blocking rule
# }
```

> 💡 **Tip:** If the answer names a default rule (`DenyAllInBound`), you forgot an allow rule. If it names your own deny rule, adjust priorities. IP flow verify also tests **outbound** direction — useful when a VM can't reach a PaaS service.

## Next hop

Given a VM and a destination IP, Azure reports the **next hop type**: VirtualNetwork, VirtualAppliance (your UDR target), Internet, VirtualNetworkGateway, or **None** (= black hole).

```azurecli
az network watcher show-next-hop \
  --resource-group rg-network \
  --vm vm-app01 \
  --source-ip 10.0.1.10 \
  --dest-ip 172.16.5.20

# If "nextHopType": "None" -> the packet is dropped: a route black hole
```

This is the tool for "I added a UDR and now the subnet can't reach anything" — it proves which route is winning.

## Connection troubleshoot and connection monitor

- **Connection troubleshoot** (on-demand): tests VM→VM, VM→URL/FQDN, or VM→on-prem. Reports reachability, latency, and the blocking hop (NSG rule or route) along the path. Requires the Network Watcher extension on source/dest VMs.
- **Connection monitor** (continuous): scheduled probes with latency/loss metrics, alerts and dashboards — use when the question mentions *ongoing monitoring* or *alerting*, not one-time diagnosis.

```azurecli
az network watcher test-connectivity \
  --resource-group rg-network \
  --source-resource vm-app01 \
  --dest-resource vm-db01 \
  --dest-port 1433 \
  --protocol Tcp
```

## Effective rules and routes

When "the NSG looks right but traffic fails", stop reasoning and **read what Azure actually applies**:

```azurecli
# Merged security rules for the NIC
az network nic list-effective-nsg \
  --resource-group rg-network \
  --name nic-app01

# Merged routes for the NIC
az network nic show-effective-route-table \
  --resource-group rg-network \
  --name nic-app01
```

Effective routes list system routes, UDRs (with source `User`), BGP-propagated routes and peered VNet routes — **longest prefix match wins**; among equals, UDR beats BGP beats system routes.

> 📌 **Exam note:** Effective security rules and effective routes are **read-only views** — you can't change them, only the underlying NSG/route table. Questions phrase this as "which two things should you review first?" for any connectivity failure.

## Packet capture and flow logs

**Packet capture** writes a pcap to a storage account (requires the Network Watcher agent on the VM, and storage access). Filters narrow by IPs, ports, protocol. Ideal for application-level debugging (TCP resets, retransmits, TLS handshakes).

```azurecli
az network watcher packet-capture create \
  --resource-group rg-network \
  --vm vm-app01 \
  --name pc-app01 \
  --storage-account stnetworkdiag \
  --time-limit 300 \
  --filters '[{"protocol":"TCP","localPort":"443"}]'
```

**NSG flow logs** record all flows through an NSG (5-tuple, decision, bytes/packets) to storage; **traffic analytics** enriches them into Log Analytics insights. For "which IP sent the most denied traffic last week?" the answer is flow logs + traffic analytics, not packet capture.

## VPN diagnostics

`az network watcher troubleshooting start` on a gateway or connection runs deep diagnostics and writes a report to storage — used for tunnel establishment failures and intermittent drops.

```azurecli
az network watcher troubleshooting start \
  --resource-group rg-network \
  --resource conn-s2s \
  --resource-type vpnConnection \
  --storage-account stnetworkdiag \
  --storage-path "https://stnetworkdiag.blob.core.windows.net/diag"
```

## Common failure scenarios and resolutions

| Symptom | First diagnostic | Typical cause & fix |
|---|---|---|
| Inbound port blocked | IP flow verify (inbound) | Missing allow rule vs `DenyAllInBound`; add rule or fix subnet NSG |
| VM can't reach another subnet | Next hop | Wrong/missing UDR; black hole (`None`) route |
| VM can't reach internet after LB Standard | Outbound rules check | Standard LB SNAT — add outbound rule |
| PaaS unreachable from VNet | IP flow verify + service endpoint check | No service endpoint / private endpoint DNS missing |
| On-prem can't resolve Azure private names | DNS tests | No DNS Private Resolver inbound endpoint / forwarding missing |
| Intermittent app slowness | Connection monitor | Latency/loss trending; add monitoring + alerting |
| "Rule added but nothing changed" | Effective security rules | Priority conflict or rule added to wrong NSG/direction |
| Spoke can't reach on-prem via hub | Next hop + peering settings | `Use remote gateways` not enabled on spoke peering |

## Key takeaways

- IP flow verify = instant per-flow verdict **with the blocking rule name**; tests inbound and outbound.
- Next hop exposes routing decisions and black holes; effective route tables show the winning routes (longest prefix wins).
- Connection troubleshoot is one-shot end-to-end; connection monitor is continuous with alerts.
- Effective security rules is the authoritative merged NSG view — always read it before editing rules blindly.
- Packet capture = deep raw analysis to storage; flow logs + traffic analytics = aggregate flow metadata and trends.
- VPN troubleshooting runs against the gateway/connection and outputs a diagnostic report.

## Hands-on challenge

1. Deploy two VMs in different subnets with a deny-everything NSG on one subnet.
2. Run `az network watcher test-ip-flow` for RDP inbound and record the blocking rule name.
3. Add an allow rule, re-run, and confirm `access: Allow`.
4. Create a UDR pointing a subnet at a non-existent IP (10.255.0.1), run `show-next-hop`, and observe the `VirtualAppliance`/`None` result.
5. Start a 60-second packet capture on a VM while pinging it; download the pcap from the storage account and open it in Wireshark.
6. Run `test-connectivity` between the two VMs and read the latency and hop results.
