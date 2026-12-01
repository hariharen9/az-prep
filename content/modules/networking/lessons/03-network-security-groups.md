---
title: "Network Security Groups and Application Security Groups"
description: "Master NSG rule anatomy, evaluation order, service tags, ASGs and effective rules troubleshooting."
order: 3
duration: 20
objectives:
  - "Break down an NSG rule into priority, direction, port, protocol, source and destination"
  - "Explain default rules and the evaluation order of security rules"
  - "Use service tags to simplify rules"
  - "Group VMs with application security groups and use them in rules"
  - "Apply NSGs at subnet and NIC level and diagnose effective rules"
  - "Describe NSG flow logs and traffic analytics"
examTopics:
  - "AZ-104: Implement and manage virtual networking"
---

A **Network Security Group (NSG)** is a firewall of ordered rules that filter traffic at the **subnet** or **NIC** level. NSG questions appear constantly on AZ-104 — both direct ("which rule allows this?") and scenario-based ("why can't the VM connect?").

## NSG rule anatomy

Every rule has:

| Property | Values | Notes |
|---|---|---|
| **Name** | string | Unique within the NSG |
| **Priority** | 100–4096 | Lower number = processed first; must be unique within the NSG and direction |
| **Direction** | Inbound / Outbound | Rules are evaluated per direction |
| **Source** | IP/CIDR, service tag, or ASG | Optional port range on source |
| **Destination** | IP/CIDR, service tag, or ASG | Optional port range |
| **Protocol** | TCP, UDP, ICMP, Any | |
| **Action** | Allow / Deny | First match wins |
| **Port range** | e.g. 443, 80–85, `*` | Per source/destination as above |

## Default rules

Every NSG ships with default rules (priority 65000+, cannot be deleted, but can be overridden by your own higher-priority rules):

| Default rule | Priority | Action | Meaning |
|---|---|---|---|
| AllowVnetInBound | 65000 | Allow | Traffic within the VNet |
| AllowAzureLoadBalancerInBound | 65001 | Allow | Health probes and LB traffic |
| DenyAllInBound | 65500 | Deny | Everything else inbound |
| AllowVnetOutBound | 65000 | Allow | Traffic within the VNet |
| AllowInternetOutBound | 65001 | Allow | Outbound to internet |
| DenyAllOutBound | 65500 | Deny | Everything else outbound |

> ⚠️ **Watch out:** The default posture is **allow outbound to internet, deny all inbound from internet**. RDP/SSH to a new VM fails not because of VM configuration but because of `DenyAllInBound` — you must add an allow rule with priority < 65500.

## Evaluation order

1. Rules are evaluated **within a single NSG, per direction, lowest priority first**.
2. **First match wins** — evaluation stops at the first matching rule (Allow *or* Deny).
3. When both a **subnet NSG** and a **NIC NSG** apply to inbound traffic: **subnet NSG is evaluated first**, then the NIC NSG. **Both must allow** the traffic for it to pass.
4. Outbound from a VM: **NIC NSG first**, then subnet NSG.

```text
Inbound:  Internet → [Subnet NSG] → [NIC NSG] → VM
Outbound: VM → [NIC NSG] → [Subnet NSG] → Internet
```

> 📌 **Exam note:** "Both must allow" for inbound is the single most-tested NSG fact. If the subnet NSG denies RDP, adding an allow rule on the NIC NSG does nothing — fix the subnet NSG or remove it.

## Service tags

Service tags are Microsoft-maintained IP groups. Use them instead of chasing IP lists:

| Tag | Covers |
|---|---|
| `Internet` | Public internet (excluding some Azure ranges) |
| `VirtualNetwork` | The VNet, peered VNets and on-prem (via gateway) |
| `AzureLoadBalancer` | Azure LB health probes |
| `AzureCloud` | All Azure public IPs (region variants: `AzureCloud.WestEurope`) |
| `Sql`, `Storage`, `KeyVault`, `EventHub` | The PaaS service (with optional `.<region>`) |
| `GatewayManager` | Gateway management traffic |
| `AzureActiveDirectory`, `AzureMonitor` | Entra ID and monitoring endpoints |

```azurecli
az network nsg rule create \
  --resource-group rg-network \
  --nsg-name nsg-web \
  --name Allow-HTTPS \
  --priority 200 \
  --direction Inbound \
  --access Allow \
  --protocol Tcp \
  --source-address-prefix Internet \
  --source-port-range '*' \
  --destination-address-prefix '*' \
  --destination-port-range 443

# Deny a specific source range with a lower priority number
az network nsg rule create \
  --resource-group rg-network \
  --nsg-name nsg-web \
  --name Deny-BadActor \
  --priority 100 \
  --access Deny \
  --protocol '*' \
  --source-address-prefixes 203.0.113.0/24 \
  --destination-port-range '*'
```

## Application Security Groups (ASGs)

**ASGs** let you group VM NICs logically (e.g. "Webservers", "Databases") and write NSG rules using group names instead of IPs. This removes IP-management pain: when a VM's IP changes or a new web VM is deployed, you just update group membership — the rules never change.

Set up:

1. Create ASGs: `asg-web`, `asg-db`.
2. Assign NICs to the ASGs.
3. Write NSG rules using ASGs as source/destination.

```azurecli
# Create ASGs
az network asg create --resource-group rg-network --name asg-web
az network asg create --resource-group rg-network --name asg-db

# Add a NIC's IP config to an ASG
az network nic ip-config update \
  --resource-group rg-network \
  --nic-name nic-web01 \
  --name ipconfig1 \
  --application-security-groups asg-web

# NSG rule: allow ASG-web to reach ASG-db on 1433 only
az network nsg rule create \
  --resource-group rg-network \
  --nsg-name nsg-app \
  --name Allow-Web-To-DB \
  --priority 110 \
  --access Allow \
  --protocol Tcp \
  --source-asgs asg-web \
  --destination-asgs asg-db \
  --destination-port-range 1433
```

> ⚠️ **Watch out:** ASGs can only be used in NSG rules **within the same VNet region context** — all NICs in an ASG must be in the same region, and the NSG using ASGs must be applied to NICs/subnets in that region. ASGs cannot reference IP addresses, and a NIC must be in the ASG *before* rules depending on membership take effect (no restart needed — it's immediate).

## Subnet vs NIC level

| Aspect | Subnet NSG | NIC NSG |
|---|---|---|
| Scope | All resources in the subnet | One NIC |
| Inbound order for VM | Evaluated first | Evaluated second |
| Best practice | Broad segmentation rules | Fine-grained per-VM rules |
| Attach/detach | Subnet settings | NIC settings |

Best practice: prefer **subnet-level NSGs** for coarse segmentation (web/app/db tiers) and use NIC/ASG rules for per-tier exceptions. Many organizations use only subnet NSGs with ASGs as destinations.

## Effective rules and flow logs

- **Effective security rules** = merged view of NIC NSG + subnet NSG + default rules, as Azure actually applies them. View in portal (NIC → Effective security rules) or `az network nic list-effective-nsg`. This is your first stop when "the rule is right but traffic fails".
- **NSG flow logs** capture metadata (5-tuple, allow/deny, bytes) of flows through an NSG. Stored in a storage account; now part of **Virtual Network Manager flow logs** (NSG flow logs are being superseded — the exam may reference either name).
- **Traffic analytics** processes flow logs with Log Analytics to visualize top talkers, threat sources and geographic patterns.

```azurecli
# Create a log analytics-backed flow log
az network watcher flow-log create \
  --resource-group rg-network \
  --nsg nsg-web \
  --name nsg-web-flowlog \
  --storage-account stnetworkdiag \
  --retention 7 \
  --interval 60 \
  --log-analytics-workspace ws-logs \
  --traffic-analytics
```

## Common troubleshooting patterns

| Symptom | Likely cause | Fix |
|---|---|---|
| RDP/SSH blocked | DenyAllInBound default | Add allow rule priority < 65500 on the **subnet** NSG |
| Works from VNet, fails from internet | Only VNet-inbound allow rule exists | Add Internet-sourced allow rule |
| New allow rule has no effect | Existing higher-priority deny, or evaluated at other level (subnet vs NIC) | Check effective rules, adjust priority |
| Rule "disappears" | Created in the wrong NSG or wrong direction | Verify the NSG attached to the correct subnet/NIC |
| PaaS access blocked | No service endpoint / missing service tag rule | Add service endpoint or tag-based rule |

## Key takeaways

- NSG rules: lower priority wins, first match stops evaluation; defaults deny all inbound and allow outbound.
- Inbound to a VM: subnet NSG is evaluated **before** NIC NSG and **both must allow**.
- Service tags replace brittle IP lists; `VirtualNetwork` includes peered VNets and on-prem ranges.
- ASGs group NICs logically; rules reference groups, surviving IP churn. ASG NICs must be in the same region.
- Effective security rules (NIC → Effective security rules) is the authoritative merged view — always diagnose there first.
- Flow logs + traffic analytics give you visibility into what is actually being allowed or denied.

## Hands-on challenge

1. Deploy two VMs in the same subnet with NSGs that deny all inbound by default.
2. Create ASGs `asg-web` and `asg-mgmt`; assign each VM to one.
3. Write rules that: allow HTTP/HTTPS from Internet to `asg-web`, allow RDP only from `asg-mgmt` to `asg-web`, and deny all other inbound.
4. Test connectivity, then run `az network nic list-effective-nsg` and find your rules in the output.
5. Deliberately add a deny rule with priority 90 blocking port 80, then use effective rules and flow logs to prove why the traffic failed.
