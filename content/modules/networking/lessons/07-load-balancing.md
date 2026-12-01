---
title: "Load Balancing: Azure Load Balancer, Application Gateway and the Decision Map"
description: "Layer-4 load balancing with Azure Load Balancer, layer-7 with Application Gateway, and choosing between LB, App Gateway, Front Door and Traffic Manager."
order: 7
duration: 20
objectives:
  - "Configure Azure Load Balancer SKUs, frontend/backend pools, health probes and rules"
  - "Use HA ports and outbound rules on Standard Load Balancer"
  - "Deploy Application Gateway with listeners, path-based and multi-site routing and WAF"
  - "Choose the right load balancer for a scenario from the four-way decision table"
examTopics:
  - "AZ-104: Implement and manage virtual networking"
---

Load balancing questions are guaranteed on AZ-104. You must know two products deeply (Azure Load Balancer, Application Gateway) and two by comparison (Front Door, Traffic Manager).

## Azure Load Balancer (L4)

Azure Load Balancer distributes **TCP/UDP** traffic at **Layer 4**. It operates at transport level — no HTTP awareness.

**Anatomy:**

- **Frontend IP configuration** — the VIP (public IP, or private IP for internal LB).
- **Backend pool** — NICs or VM scale set instances that receive traffic.
- **Health probes** — determine which backends receive flows (HTTP probe path, port, interval, unhealthy threshold).
- **Load balancing rules** — map frontend port → backend port, tie probe to backend, define persistence and floating IP.

**Basic vs Standard SKU** (Basic is retired for new deployments — Sept 2025 — but the comparison remains exam-relevant):

| Feature | Basic (retired) | Standard |
|---|---|---|
| SLA | None | **99.99%** |
| Availability zones | Not supported | Zone-redundant by default |
| Backend pool members | VMs in an availability set, single VM | **Any VM in the VNet**, scale sets, IP-based |
| Health probes | TCP, HTTP | TCP, HTTP, **HTTPS** |
| Outbound rules | No | **Yes** (explicit SNAT control) |
| HA ports | No | **Yes** (load-balance all ports — for NVAs) |
| Secure by default | Open | **Closed** — needs NSG allow rules |
| Global/multi-region | No | Cross-region LB tier available |

**Public vs internal:** a public LB maps a public IP to backends (internet-facing apps); an internal LB has a private frontend IP inside the VNet (tier-to-tier balancing, e.g. web→app tier).

```azurecli
# Standard public load balancer, end to end
az network public-ip create --resource-group rg-lb --name pip-lb --sku Standard

az network lb create \
  --resource-group rg-lb \
  --name lb-web \
  --sku Standard \
  --public-ip-address pip-lb \
  --frontend-ip-name fe-pool \
  --backend-pool-name be-pool

az network lb probe create \
  --resource-group rg-lb \
  --lb-name lb-web \
  --name hp-http \
  --protocol Http \
  --port 80 \
  --path "/healthz" \
  --interval 15 \
  --threshold 2

az network lb rule create \
  --resource-group rg-lb \
  --lb-name lb-web \
  --name rule-http \
  --protocol Tcp \
  --frontend-port 80 \
  --backend-port 80 \
  --frontend-ip-name fe-pool \
  --backend-pool-name be-pool \
  --probe-name hp-http

# Add VMs to the backend pool
az network nic ip-config address-pool add \
  --resource-group rg-lb \
  --nic-name nic-web01 \
  --ip-config-name ipconfig1 \
  --lb-name lb-web \
  --address-pool be-pool
```

**Health probes:** an unhealthy backend stops receiving new flows. Probe types: TCP (port open), HTTP/HTTPS (expects HTTP 200 on a path). Default interval 15s (newer defaults 5s) with 2 failures to mark down. **The probe path must return 200** — pointing it at a page that 404s takes the whole pool "down".

**HA ports rule:** frontend/backend port = 0 load-balances **all ports** — used behind NVAs (firewalls) so any port flows through the appliance.

**Outbound rules:** Standard LB gives **SNAT** to backends only when they have no other outbound path. Outbound rules explicitly control public IP used, ports allocated, and idle timeout.

> ⚠️ **Watch out:** With Standard LB, backend VMs have **no outbound internet access unless** you configure outbound rules (or give them public IPs / NAT Gateway). This is a favorite "VM can't reach the internet after I upgraded the LB" question.

## Application Gateway (L7)

Application Gateway is a **Layer 7** (HTTP/HTTPS) load balancer — it understands URLs, hosts, cookies and TLS.

**Key capabilities:**

- **Path-based routing**: `/images/*` → image pool, `/video/*` → video pool, default → default pool.
- **Multi-site routing**: host headers route `shop.contoso.com` and `blog.contoso.com` to different backends on one gateway.
- **TLS termination** and **end-to-end TLS**.
- **WAF** (Web Application Firewall) SKU: OWASP Top 10 protection, CRS rule sets, custom rules, prevention vs detection mode.
- **Session affinity** (cookies), **WebSockets/HTTP2**, **redirects**, **rewrites**.
- **v2 SKU**: static public IP, autoscaling (0–125 instances), zone redundancy, better performance. **v1 is retired** — always choose v2 in answers.

**Anatomy:** listeners (front-end: IP, port, certificate) → routing rules → backend pools + **HTTP settings** (backend port, protocol, probe, affinity) → backend targets (NICs, IPs, FQDNs, App Services, scale sets).

```azurecli
# Application Gateway v2 with WAF
az network application-gateway create \
  --resource-group rg-lb \
  --name agw-web \
  --sku WAF_v2 \
  --capacity 2 \
  --public-ip-address pip-agw \
  --vnet-name vnet-hub \
  --subnet sn-appgw \
  --servers 10.0.1.10 10.0.1.11

# Add path-based routing rule
az network application-gateway url-path-map create \
  --resource-group rg-lb \
  --gateway-name agw-web \
  --name pm-images \
  --paths "/images/*" \
  --address-pool be-images \
  --default-address-pool be-pool \
  --default-http-settings hs-default \
  --http-settings hs-default

az network application-gateway rule create \
  --resource-group rg-lb \
  --gateway-name agw-web \
  --name rule-images \
  --http-listener listener-80 \
  --url-path-map pm-images
```

Application Gateway needs its **own dedicated subnet** (no other resources; /27 or larger recommended for v2).

> 📌 **Exam note:** "Route by **URL path**" or "route by **host name**" → Application Gateway. "Distribute TCP/UDP" → Load Balancer. "Protect against SQL injection/XSS" → App Gateway **WAF**.

## The four-way decision table

| | **Traffic Manager** | **Front Door** | **Application Gateway** | **Azure Load Balancer** |
|---|---|---|---|---|
| Layer | **DNS** (L3–L7?) | L7 HTTP/HTTPS | L7 HTTP/HTTPS | **L4** TCP/UDP |
| Scope | **Global** (DNS-based) | **Global** (anycast, edge) | **Regional** | **Regional** |
| Endpoints | Any public endpoint (on-prem, other clouds) | Public HTTP endpoints | VMs/IPs in your VNet | VMs/IPs in your VNet |
| TLS/HTTP awareness | No (DNS only) | Yes, with WAF | Yes, with WAF | No |
| Caching/CDN | No | **Yes** | No | No |
| Health checks | Endpoint monitors | HTTP/HTTPS probes | Probes | Probes |
| Typical use | Multi-region app, non-HTTP, gradual DNS failover | Global web app, acceleration, WAF at edge | Regional web tier, path/host routing, WAF | Non-HTTP traffic, internal tiers, NVAs |

Rules of thumb:

- **Fastest, global, users worldwide, web** → Front Door.
- **Global but non-HTTP** (e.g. custom TCP, SMTP) → Traffic Manager.
- **Regional web, path/multi-site routing** → Application Gateway.
- **Regional TCP/UDP** → Azure Load Balancer.
- Common pattern: **Front Door → Application Gateway → internal Load Balancer** (each layer adds global reach, L7 routing, L4 distribution).

## Key takeaways

- Azure LB = L4 TCP/UDP, regional; Standard SKU: 99.99% SLA, zone-redundant, HTTPS probes, HA ports, outbound rules, secure by default.
- Health probes decide traffic: a probe on a 404 path takes backends out of rotation.
- Standard LB blocks outbound SNAT until you add outbound rules — a classic troubleshooting exam item.
- Application Gateway = L7 with listeners, path-based/multi-site routing, TLS, session affinity and WAF; v2 autoscaling with dedicated subnet.
- Decision map: DNS/global = Traffic Manager; global HTTP + CDN/WAF = Front Door; regional L7 = App Gateway; regional L4 = Load Balancer.
- Know one composed architecture: Front Door (global) → App Gateway (L7 regional) → internal LB (L4 tier).

## Hands-on challenge

1. Deploy two Ubuntu VMs with a simple `index.html` and differing hostnames.
2. Build a Standard public LB with an HTTP probe and rule per the lesson; browse the public IP repeatedly and watch responses alternate.
3. Stop one VM and verify the probe drains it (`az network lb show` / check response only from the healthy VM).
4. Test outbound: from a backend VM run `curl ifconfig.me` — if it fails, add an outbound rule and retry.
5. Deploy an Application Gateway v2 and configure path-based routing: `/api/*` to one backend pool, everything else to another.
