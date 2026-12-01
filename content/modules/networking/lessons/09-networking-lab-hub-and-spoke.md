---
title: "Capstone Lab: Hub-and-Spoke Network"
description: "Build a complete hub-and-spoke topology with peering, NSGs and ASGs, test connectivity, and route traffic through a hub NVA."
order: 9
duration: 30
objectives:
  - "Build a hub-and-spoke topology with VNet peering from scratch"
  - "Deploy test VMs in spoke subnets and verify peered connectivity"
  - "Apply NSGs with ASGs to restrict tier-to-tier traffic"
  - "Configure UDRs to route spoke traffic through a hub NVA (service chaining)"
  - "Diagnose failures with Network Watcher tools from lesson 8"
examTopics:
  - "AZ-104: Implement and manage virtual networking"
---

This capstone ties the module together: you will build the architecture that appears in countless exam questions and real Azure landing zones — **hub-and-spoke with central connectivity and security**.

## Target architecture

```text
                ┌────────────────────────┐
   on-prem ─────│  vnet-hub 10.0.0.0/16  │──── internet
                │  - AzureFirewallSubnet │
                │  - GatewaySubnet       │
                └───────────┬────────────┘
                    peering │ peering
        ┌───────────────────┴───────────────────┐
┌───────┴──────────────┐          ┌───────────────┴──────┐
│ vnet-spoke1          │          │ vnet-spoke2          │
│ 10.1.0.0/16          │          │ 10.2.0.0/16          │
│  sn-app 10.1.1.0/24  │          │  sn-app 10.2.1.0/24  │
└──────────────────────┘          └──────────────────────┘
```

Everything below uses the Azure CLI. Create a resource group first:

```bash
az group create --name rg-netlab --location westeurope
```

## Step 1 — VNets and subnets

```azurecli
# Hub with a dedicated subnet for the NVA (Azure Firewall)
az network vnet create \
  --resource-group rg-netlab --name vnet-hub \
  --address-prefix 10.0.0.0/16 --subnet-name sn-shared --subnet-prefix 10.0.0.0/24

az network vnet subnet create \
  --resource-group rg-netlab --vnet-name vnet-hub \
  --name AzureFirewallSubnet --address-prefix 10.0.1.0/24

# Spokes
az network vnet create \
  --resource-group rg-netlab --name vnet-spoke1 \
  --address-prefix 10.1.0.0/16 --subnet-name sn-app --subnet-prefix 10.1.1.0/24

az network vnet create \
  --resource-group rg-netlab --name vnet-spoke2 \
  --address-prefix 10.2.0.0/16 --subnet-name sn-app --subnet-prefix 10.2.1.0/24
```

> ⚠️ **Watch out:** Non-overlapping address spaces (10.0, 10.1, 10.2) are mandatory for peering. If a question shows two VNets both using 10.1.0.0/16 and asks "peer them", the answer is "cannot — overlapping address spaces".

## Step 2 — Peering with gateway transit

```azurecli
# Hub -> spoke (hub allows its gateway to be used)
az network vnet peering create \
  --resource-group rg-netlab --name hub-to-spoke1 \
  --vnet-name vnet-hub --remote-vnet vnet-spoke1 \
  --allow-vnet-access --allow-gateway-transit

az network vnet peering create \
  --resource-group rg-netlab --name spoke1-to-hub \
  --vnet-name vnet-spoke1 --remote-vnet vnet-hub \
  --allow-vnet-access --use-remote-gateway

# Repeat for spoke2
az network vnet peering create \
  --resource-group rg-netlab --name hub-to-spoke2 \
  --vnet-name vnet-hub --remote-vnet vnet-spoke2 \
  --allow-vnet-access --allow-gateway-transit

az network vnet peering create \
  --resource-group rg-netlab --name spoke2-to-hub \
  --vnet-name vnet-spoke2 --remote-vnet vnet-hub \
  --allow-vnet-access --use-remote-gateway

az network vnet peering list \
  --resource-group rg-netlab \
  --query "[].{name:name, state:peeringState}"
```

All peerings must report **`Connected`** — a lone `Initiated` state means the reciprocal peer is missing.

## Step 3 — Deploy test VMs in the spokes

```bash
# Simple cloud-init to install a web server and identify the VM
cat > cloud-init.yaml <<'EOF'
#cloud-config
packages:
  - nginx
write_files:
  - path: /var/www/html/index.html
    content: "Hello from SPOKE1"
runcmd:
  - systemctl restart nginx
EOF

az vm create \
  --resource-group rg-netlab --name vm-spoke1 \
  --image Ubuntu2204 --size Standard_B1s \
  --vnet-name vnet-spoke1 --subnet sn-app \
  --custom-data cloud-init.yaml \
  --public-ip-address "" --admin-username azureuser --generate-ssh-keys

az vm create \
  --resource-group rg-netlab --name vm-spoke2 \
  --image Ubuntu2204 --size Standard_B1s \
  --vnet-name vnet-spoke2 --subnet sn-app \
  --custom-data cloud-init.yaml \
  --public-ip-address "" --admin-username azureuser --generate-ssh-keys
```

Note `--public-ip-address ""`: **no public IPs** — these VMs are private-only, which is exactly the hub-and-spoke pattern.

Get their private IPs and test peered connectivity. Use **Azure Bastion or a jump VM in the hub** (here: a quick serial/console or a temporary VM) to run:

```bash
# From inside vm-spoke1
curl http://10.2.1.4      # should return "Hello from SPOKE2"
ping 10.2.1.4             # should work
```

If it fails: run `az network watcher test-ip-flow` and check peering state — remember, peerings need to exist in **both directions**.

## Step 4 — NSGs with ASGs restricting traffic

Allow only the spoke1 "web tier" to reach spoke2 "db tier" on 443, and SSH only from a management ASG:

```azurecli
az network asg create --resource-group rg-netlab --name asg-web
az network asg create --resource-group rg-netlab --name asg-db

az network nic ip-config update \
  --resource-group rg-netlab --nic-name vm-spoke1VMNic \
  --name ipconfig1 --application-security-groups asg-web

az network nic ip-config update \
  --resource-group rg-netlab --nic-name vm-spoke2VMNic \
  --name ipconfig1 --application-security-groups asg-db

# Subnet-level NSG on spoke2 enforcing db tier rules
az network nsg create --resource-group rg-netlab --name nsg-spoke2

az network nsg rule create \
  --resource-group rg-netlab --nsg-name nsg-spoke2 \
  --name Allow-Web-To-DB-443 \
  --priority 110 --access Allow --protocol Tcp \
  --source-address-prefixes VirtualNetwork \
  --destination-port-range 443

az network nsg rule create \
  --resource-group rg-netlab --nsg-name nsg-spoke2 \
  --name Deny-All-Else \
  --priority 4000 --access Deny --protocol '*' \
  --source-address-prefixes '*' --destination-port-range '*'

az network vnet subnet update \
  --resource-group rg-netlab --vnet-name vnet-spoke2 \
  --name sn-app --network-security-group nsg-spoke2
```

> 📌 **Exam note:** A rule can reference an ASG only on **one** side (source-asgs XOR destination-address-prefixes-style mixing is limited); the cleanest exam-recognized pattern is ASG-to-ASG rules. Also remember priorities: lower number wins, first match stops evaluation.

Test again from spoke1: HTTP (80) should now be **blocked** by `Deny-All-Else` while 443 flows — proving the NSG works at subnet level.

## Step 5 — Route spoke traffic through the hub NVA (UDR / service chaining)

The concept: force spoke-to-spoke and spoke-to-internet traffic through a central appliance (Azure Firewall or any NVA VM with IP forwarding enabled).

```azurecli
# Route table: all spoke-to-spoke and internet traffic goes to the NVA
az network route-table create \
  --resource-group rg-netlab --name rt-spoke

az network route-table route create \
  --resource-group rg-netlab --route-table-name rt-spoke \
  --name via-hub-nva \
  --address-prefix 10.2.0.0/16 \
  --next-hop-type VirtualAppliance \
  --next-hop-ip-address 10.0.1.4

az network route-table route create \
  --resource-group rg-netlab --route-table-name rt-spoke \
  --name to-internet-via-hub \
  --address-prefix 0.0.0.0/0 \
  --next-hop-type VirtualAppliance \
  --next-hop-ip-address 10.0.1.4

# Attach to spoke1 subnet
az network vnet subnet update \
  --resource-group rg-netlab --vnet-name vnet-spoke1 \
  --name sn-app --route-table rt-spoke
```

For this to actually forward traffic, the NVA must:

1. Exist at 10.0.1.4 (here: an Azure Firewall deployed into `AzureFirewallSubnet` — it provides that IP automatically).
2. Have **IP forwarding enabled** (automatic for Azure Firewall; required on a manual NVA VM).
3. Have peering set with **`--allow-forwarded-traffic`** on both sides — without it, forwarded traffic is dropped.

```azurecli
# Enable forwarded traffic on peerings (update existing)
az network vnet peering update \
  --resource-group rg-netlab --name hub-to-spoke1 \
  --vnet-name vnet-hub --allow-forwarded-traffic

az network vnet peering update \
  --resource-group rg-netlab --name spoke1-to-hub \
  --vnet-name vnet-spoke1 --allow-forwarded-traffic
```

Then verify with lesson 8's tools:

```azurecli
az network watcher show-next-hop \
  --resource-group rg-netlab --vm vm-spoke1 \
  --source-ip 10.1.1.4 --dest-ip 10.2.1.4
# expect: nextHopType = VirtualAppliance
```

## Step 6 — Clean-up checklist

```bash
az group delete --name rg-netlab --yes --no-wait
```

> 💡 **Tip:** Practicing this lab until you can build it from memory is the single best networking exam prep: it exercises VNets, subnets, peering (with both gateway and forwarded-traffic flags), ASGs, NSG priorities, UDRs and Network Watcher — the exact skills the exam tests.

## Key takeaways

- Hub-and-spoke centralizes shared services (firewall, gateways, DNS) in the hub; spokes host workloads.
- Peering needs **two reciprocal peerings**; both must be `Connected` and address spaces must not overlap.
- Gateway transit: hub `Allow gateway transit`, spokes `Use remote gateways`; service chaining also needs `Allow forwarded traffic`.
- ASGs model application tiers so NSG rules survive IP changes; subnet NSGs enforce coarse policy with priority-ordered rules.
- UDRs with `VirtualAppliance` next-hop steer spoke traffic through the hub NVA — the NVA must forward and both peerings must allow forwarded traffic.
- Network Watcher (`test-ip-flow`, `show-next-hop`) is how you *prove* where traffic goes and which rule decides.

## Hands-on challenge

1. Complete every step above end-to-end; capture the final `peering list` output showing all four peerings `Connected`.
2. Break it deliberately: disable `Allow forwarded traffic` on one peering and prove the spoke-to-spoke path fails with `show-next-hop`.
3. Add a third spoke (10.3.0.0/16) yourself, with its own ASG and NSG, reusing the pattern.
4. Write the rule set that allows only asg-web → asg-db on 1433 and nothing else inbound, using ASG-based rules instead of prefix-based ones.
5. Replace the concept NVA with Azure Firewall and explain (in writing) how the 0.0.0.0/0 UDR changes the egress path of the spokes.
