---
title: "Azure DNS"
description: "Public and private Azure DNS zones, record types, alias records, delegation and custom DNS servers."
order: 5
duration: 15
objectives:
  - "Create public DNS zones and all common record types, including alias records"
  - "Delegate a domain from a registrar to Azure DNS name servers"
  - "Configure private DNS zones with VNet links and auto-registration"
  - "Choose between Azure-provided and custom DNS servers on a VNet"
  - "Forward queries to on-premises DNS and back"
examTopics:
  - "AZ-104: Implement and manage virtual networking"
---

DNS connects everything: users to your apps, VMs to each other, and hybrid networks to on-premises systems. On AZ-104 expect questions on record types, delegation, private zones, and VNet custom DNS settings.

## Azure DNS public zones

A public DNS zone hosts records answerable from the internet. Zone names are globally unique in Azure DNS; you pay per zone and per million queries.

**Record types:**

| Record | Purpose | Example |
|---|---|---|
| **A** | Name → IPv4 | `www` → 20.1.2.3 |
| **AAAA** | Name → IPv6 | `www` → 2001:db8::1 |
| **CNAME** | Name → another name (alias to any hostname) | `docs` → `contoso.github.io` |
| **MX** | Mail routing (priority + host) | `@` → `mail.contoso.com` |
| **TXT** | Free text — SPF, DKIM, domain verification | `"v=spf1 include:..."` |
| **SRV** | Service location (priority, weight, port, target) | `_sip._tcp` |
| **CAA** | Which CAs may issue certificates for the zone | `0 issue "digicert.com"` |
| **NS / SOA** | Zone delegation and zone metadata — auto-created, mostly read-only | |
| **PTR** | Reverse lookup (in reverse zones) | 3.2.1.20 → `www` |

**Alias records vs CNAME** — a favorite exam distinction:

| | CNAME | Alias record |
|---|---|---|
| Points to | Any **hostname** | Azure resource: public IP, Traffic Manager, Azure CDN, Front Door, App Service |
| At zone apex (`@`)? | **Not allowed** (SOA conflict) | **Allowed** |
| Tracks the target's IP changes | Yes (name-based) | Yes (resource-based, engine-level) |
| Cost/behavior | Standard | Same quota as A/AAAA records, synced automatically when target IP changes |

> 📌 **Exam note:** "Point the zone apex at a public IP / Traffic Manager profile" is the alias-record question. CNAME cannot do it; alias can. Also: alias records **do not count against the CNAME resolution chain**.

```azurecli
# Create a public zone and records
az network dns zone create --resource-group rg-dns --name contoso.com

az network dns record-set a add-record \
  --resource-group rg-dns \
  --zone-name contoso.com \
  --record-set-name www \
  --ipv4-address 20.1.2.3 \
  --ttl 300

az network dns record-set cname set-record \
  --resource-group rg-dns \
  --zone-name contoso.com \
  --record-set-name docs \
  --cname contoso.github.io

# Alias record at the apex to a public IP
az network dns record-set a create \
  --resource-group rg-dns \
  --zone-name contoso.com \
  --name "@" \
  --target-resource "/subscriptions/<sub>/resourceGroups/rg-net/providers/Microsoft.Network/publicIPAddresses/pip-web"
```

## Delegating a domain to Azure DNS

Delegation makes Azure DNS authoritative for your domain:

1. Create the zone in Azure DNS — Azure assigns **name servers** (e.g. `ns1-01.azure-dns.com`, `ns2-01.azure-dns.net`).
2. At your registrar (or parent zone), update the **NS records** to those name servers.
3. Verify with `nslookup -type=NS contoso.com` — answers must come from Azure's name servers.

```azurecli
az network dns zone show \
  --resource-group rg-dns \
  --name contoso.com \
  --query nameServers
```

> 💡 **Tip:** Registrar changes can take up to 48 hours to propagate. In exam questions, "update the NS records at the registrar" is always the answer to "make Azure DNS authoritative".

## Private DNS zones

Private zones resolve names **only** from linked VNets — perfect for internal names like `app.internal.contoso.com` or for the `privatelink.*` zones used by private endpoints.

Two key mechanics:

- **VNet link**: a private zone is usable by a VNet only when linked. Multiple VNets can link to one zone.
- **Auto-registration**: when enabled on a link, Azure automatically creates and maintains A records for every VM in that VNet (name → private IP). Records are cleaned up when VMs are deleted.

```azurecli
az network private-dns zone create \
  --resource-group rg-dns \
  --name internal.contoso.com

# Link the hub VNet WITH auto-registration
az network private-dns link vnet create \
  --resource-group rg-dns \
  --zone-name internal.contoso.com \
  --name link-hub \
  --virtual-network vnet-hub \
  --registration-enabled true

# Manual A record for a service in another VNet
az network private-dns record-set a add-record \
  --resource-group rg-dns \
  --zone-name internal.contoso.com \
  --record-set-name db01 \
  --ipv4-address 10.2.1.5
```

> ⚠️ **Watch out:** **Only one private zone per VNet can have auto-registration enabled** per zone name, and auto-registration only records VMs **in the linked VNet** — VMs in a peered VNet need their own linked zone (link the *same* zone to that VNet too, with or without registration). Also remember: private zones and public zones are separate resources even for the same name.

## Custom DNS settings on VNets

By default, a VNet uses **Azure-provided DNS** (`168.63.129.16`), which resolves internet names, VMs by their internal name within the same VNet, and public names of private endpoints — but **not** names in your private DNS zones unless linked, and **not** on-premises names.

| Setting | Behavior |
|---|---|
| Default (Azure-provided) | Internet names + intra-VNet names; no custom zones, no on-prem |
| **Custom DNS servers** | You list DNS server IPs (e.g. domain controllers, DNS forwarders) |
| Both | Custom servers take over entirely for the VNet — you must ensure they can resolve everything, including Azure names (forward unresolved to `168.63.129.16`) |

```azurecli
az network vnet update \
  --resource-group rg-network \
  --name vnet-hub \
  --dns-servers 10.0.0.4 10.0.0.5
```

Changing VNet DNS servers requires **restarting the VMs** (DHCP lease renewal) for them to pick up the new settings — a classic exam gotcha.

## Forwarding to on-premises and back

For hybrid name resolution:

- **Azure → on-prem**: set the VNet's custom DNS to your on-prem DNS servers (or to a DNS forwarder VM/Azure Firewall DNS proxy in the hub) that can resolve on-prem zones. Alternatively use an **Azure DNS Private Resolver** (inbound endpoint in the VNet; on-prem forwards to it) — the modern managed option.
- **On-prem → Azure**: forward Azure-hosted zones (private zones, `privatelink.*`) to the **Azure DNS Private Resolver's inbound endpoint** IP, or to `168.63.129.16` where reachable.
- **Conditional forwarding** is the mechanism in both directions — never "replicate the whole zone" as a first answer.

> 📌 **Exam note:** The **Azure DNS Private Resolver** replaces the old "deploy a DNS proxy VM" pattern: it has **inbound endpoints** (receive queries from on-prem) and **outbound endpoints + rulesets** (send Azure queries to on-prem resolvers). Know these two components by name.

## Key takeaways

- Public zones: A/AAAA/CNAME/MX/TXT/SRV/CAA + auto NS/SOA; delegation happens by setting NS records at the registrar.
- Alias records beat CNAME at the zone apex and can target Azure resources (public IP, Traffic Manager, Front Door, CDN).
- Private zones require **VNet links**; auto-registration (one linked VNet, VMs only) maintains A records automatically.
- VNet default DNS is Azure-provided (168.63.129.16); custom DNS servers replace it entirely, and VMs must restart to notice.
- Hybrid resolution = conditional forwarding in both directions; Azure DNS Private Resolver (inbound/outbound endpoints) is the managed solution.
- Private endpoint zones follow the `privatelink.<service>` naming pattern.

## Hands-on challenge

1. Register or simulate a zone `lab.local` as a private DNS zone; link it to your VNet with auto-registration.
2. Deploy two VMs and confirm `az network private-dns record-set a list` shows their auto-created records.
3. Add a manual record `db.lab.local` pointing at one VM's private IP and test `nslookup db.lab.local` from the other VM.
4. Change the VNet to custom DNS servers pointing at one of your VMs, restart VMs, and observe which names still resolve (and why Azure names break without forwarding).
5. Create a public zone for a domain you own (or a test domain) and list the assigned Azure name servers.
