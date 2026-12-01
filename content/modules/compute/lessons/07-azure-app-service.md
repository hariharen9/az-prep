---
title: "Azure App Service"
description: "Deploy web apps on managed App Service plans, use deployment slots for zero-downtime releases, and scale and secure apps with custom domains and TLS."
order: 7
duration: 22
objectives:
  - "Choose an App Service plan tier and scale up vs out"
  - "Deploy apps with GitHub Actions, zip deploy and local Git"
  - "Use deployment slots, slot settings and auto swap correctly"
  - "Configure custom domains, TLS bindings, app settings and backups"
examTopics:
  - "AZ-104: Deploy and manage Azure compute resources"
---

Azure App Service is platform-as-a-service (PaaS) web hosting: you deploy code or a container, and Azure runs the IIS/Kestrel/nginx runtime, patching, scaling and load balancing. For the AZ-104 you must be fluent in plans and scaling, deployment methods, and especially **deployment slots** — one of the most-tested features on the exam.

## App Service plans

Every app lives in an **App Service plan** — the pool of VM instances your apps run on, with a **pricing tier** that determines features and instance size. All apps in a plan share its instances.

| Tier family | Includes | Key features |
|---|---|---|
| **Free / Shared** | F1, D1 | Dev/test only, shared compute, no SLA, no slots |
| **Basic** | B1–B3 | Dedicated VMs, custom domains + TLS, manual scale |
| **Standard** | S1–S3 | **Deployment slots** (5), autoscale, daily backups |
| **PremiumV2/V3** | P1v2–P3v3, P0v3–P5 | More slots (20), more instances, better hardware |
| **Isolated** | I1–I3 (App Service Environment) | VNet-injected dedicated environment, private endpoints |

Features are **tier-gated**: deployment slots, autoscale and scheduled backups require **Standard or higher**. That gate is a frequent exam discriminator: "the app needs blue/green deployments and autoscale, minimize cost" → **Standard**.

```azurecli
az appservice plan create \
  --resource-group rg-web --name plan-web-prod \
  --sku S1 --is-linux

az webapp create \
  --resource-group rg-web --plan plan-web-prod \
  --name webapp-contoso-01 \
  --runtime "NODE:20-lts"
```

## Deployment methods

| Method | How | Best for |
|---|---|---|
| **GitHub Actions** | Portal-generated workflow builds & deploys on push | Teams on GitHub; CI/CD |
| **Zip deploy** | `az webapp deploy` or drag-drop into Kudu | Quick pushes, artifacts |
| **Local Git** | `git push` to the app's Git URL | Simple Git-based flow |
| **Run from package** | App runs from a mounted ZIP | Immutable deployments |
| Containers | `az webapp create --deployment-container-image-name` | Custom stacks |

```azurecli
# zip deploy
zip -r site.zip ./dist
az webapp deploy \
  --resource-group rg-web --name webapp-contoso-01 \
  --src-path site.zip --type zip

# local git
az webapp deployment source config-local-git \
  -g rg-web -n webapp-contoso-01
git remote add azure <url-from-output>
git push azure main
```

## Deployment slots

A **deployment slot** is a live app instance with its own hostname (e.g. `webapp-contoso-01-staging.azurewebsites.net`) sharing the same plan. You deploy to **staging**, validate, then **swap** with production — a near-instant, zero-downtime release with automatic warm-up and rollback (swap back).

```azurecli
az webapp deployment slot create \
  -g rg-web -n webapp-contoso-01 --slot staging

az webapp deploy -g rg-web -n webapp-contoso-01 \
  --slot staging --src-path site.zip --type zip

# swap staging -> production
az webapp deployment slot swap \
  -g rg-web -n webapp-contoso-01 \
  --slot staging --target-slot production

# one-click rollback = swap back
```

**Settings and the swap trap.** On swap, some settings **stick with the slot** (slot settings) and some **swap** with it:

| Behavior on swap | Settings |
|---|---|
| **Swap** (follow the app) | Connection strings and app settings that are *not* marked as slot settings |
| **Stick with slot** (don't swap) | Any app setting/connection string marked as a **slot setting** (deployment slot setting), TLS bindings, always-on, diagnostic settings |

> ⚠️ **Watch out:** Classic exam trap: production uses a **production database connection string**, staging uses the test database. Mark the connection string as a **slot setting** (`az webapp config appsettings set --slot-settings`) or swapping staging into prod would point production at the **test database**. Conversely, if a *new* setting should travel to prod on swap, it must NOT be a slot setting.

**Auto swap**: configure the staging slot to swap to production automatically when deployment completes — great for CI, risky without validation. **Swap with preview** (`--preserve-vnet` / multi-phase swap) lets you test the destination's settings before committing.

## Scaling: up vs out

- **Scale up** = change the plan to a bigger tier/bigger instance size (more CPU/RAM per instance). Vertical.
- **Scale out** = add more **instances** of the plan (horizontal). Requires Standard+ for **autoscale**; Basic supports manual instance count only.
- **Scale in** = remove instances (autoscale rules shrink it again).

```azurecli
# scale up (tier)
az appservice plan update -g rg-web -n plan-web-prod --sku P1v3
# scale out (instances / autoscale)
az appservice plan update -g rg-web -n plan-web-prod --number-of-workers 3
```

Autoscale on App Service works exactly like scale-set autoscale (metrics, thresholds, cool-down), configured on the **plan**.

## Custom domains, TLS and app settings

- **Custom domain**: verify ownership by adding a TXT/CNAME record, then bind. Requires Basic+; A-records use the domain-verification ID.
- **TLS binding**: upload a certificate (App Service Certificate, Key Vault, or PFX) and bind it with **SNI SSL** (standard; supports many certs per IP) or **IP-based SSL** (dedicated IP, legacy). Minimum TLS version and HTTPS-only redirect are app settings.

```azurecli
az webapp config hostname add \
  -g rg-web --webapp-name webapp-contoso-01 --hostname www.contoso.com

az webapp config ssl bind \
  -g rg-web -n webapp-contoso-01 \
  --certificate-thumbprint <thumb> --ssl-type SNI

az webapp update -g rg-web -n webapp-contoso-01 --https-only true
az webapp config set -g rg-web -n webapp-contoso-01 --min-tls-version 1.2
```

- **App settings / environment variables**: injected into the app as environment variables (e.g. `WEBSITE_...` are reserved). Linux containers consume them as env vars too. Connection strings live in a separate section with a type hint.

```azurecli
az webapp config appsettings set \
  -g rg-web -n webapp-contoso-01 \
  --settings WEBSITE_RUN_FROM_PACKAGE="https://..." API_URL="https://api.contoso.com"

az webapp config connection-string set \
  -g rg-web -n webapp-contoso-01 -t SQLAzure \
  --settings DefaultConnection="Server=tcp:..."
```

## Backups and networking basics

- **Backups**: scheduled (Standard+ tier required for scheduled; manual available everywhere) full backups of app files + configuration + connected databases (SQL/MySQL in-app) to a storage account, restorable to the same or another app/slot.
- **Networking**: by default apps accept public traffic. Options by tier: **service endpoints / private endpoints** to lock access (Premium/Isolated needed for private endpoints in many cases), **VNet integration** for outbound access to a VNet (Standard+), hybrid connections, and **App Service Environment** (Isolated) for full VNet injection. Access restrictions (IP rules and service tags) can firewall inbound requests at any tier.

> 📌 **Exam note:** Remember the three Standard-gated features together: **slots, autoscale, scheduled backups**. Any "cheapest tier that supports X" question resolves by checking this list against tier minimums.

## Key takeaways

- Apps run in App Service plans; all apps in a plan share its instances and tier features.
- **Slots, autoscale and scheduled backups require Standard tier or above** — the classic cheapest-tier exam answer.
- Deploy via GitHub Actions, zip deploy, local Git or containers; run-from-package makes deployments immutable.
- Swap staging→production for zero-downtime releases; swap back to roll back instantly.
- **Slot settings stick with the slot**: mark environment-specific connection strings as slot settings or prod will get staging's values.
- Scale up = bigger tier/instance; scale out = more instances (autoscale needs Standard+).
- Custom domains need Basic+; use SNI TLS bindings; enforce HTTPS-only and minimum TLS 1.2.
- Backups store app + config (+ databases) to Storage; VNet integration is outbound, private endpoints/ASE are for private inbound.

## Hands-on challenge

Create a Linux Standard plan with a Node app; add a `staging` slot; deploy two different versions to staging and production. Set `DB_HOST` to different values per slot, mark production's connection string as a slot setting, then swap staging→production and inspect which values landed where (Kudu → Environment). Finally: bind a custom domain, enforce HTTPS-only + TLS 1.2, take a manual backup, and configure autoscale 1→5 on CPU 70%.
