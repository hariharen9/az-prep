---
title: "Subscriptions and Management Groups"
description: "Understand subscriptions as billing and access boundaries and organize them at scale with management groups."
order: 1
duration: 15
objectives:
  - "Explain what a subscription is and why it acts as both a billing and an access boundary"
  - "Describe subscription offers and the process of changing offers"
  - "Build a management group hierarchy and explain inheritance and depth limits"
  - "Move subscriptions between management groups"
  - "Move resources between resource groups and subscriptions and predict what breaks"
  - "Request quota increases for regions, families, and vCPUs"
examTopics:
  - "AZ-104: Manage subscriptions and governance"
---

A subscription is the fundamental unit of Azure consumption. Everything you create — resource groups, virtual machines, storage accounts — lives **inside a subscription**. If you do not understand the subscription as a container, nothing else in Azure governance makes sense.

## What a subscription really is

A subscription has two distinct jobs, and the exam tests both:

| Boundary | What it controls | How |
|---|---|---|
| **Billing boundary** | Who pays and how usage is reported | A unique Azure billing entity; costs roll up per subscription |
| **Access boundary** | Who can do what | The management/administrative boundary: all access control (RBAC) and billing settings are scoped to it |

Key properties of a subscription:

- It is associated with exactly **one Microsoft Entra tenant** (directory). This single fact explains a huge number of "why can't this user see my resources" questions: users from another tenant cannot access the subscription unless granted guest access or B2B collaboration.
- You can have **multiple subscriptions per tenant**, each with its own administrators and billing arrangements.
- A subscription is itself a container: it holds **resource groups**, which hold **resources**.

```
Microsoft Entra tenant
└── Subscription (billing + access boundary)
    └── Resource group (lifecycle boundary)
        └── Resources (VMs, storage, networks...)
```

## Subscription offers

Every subscription has an **offer** — the type of agreement it is based on. Common offers include:

| Offer | Typical use |
|---|---|
| **Free Trial** | 30 days, credit; converts to Pay-As-You-Go |
| **Pay-As-You-Go** | No commitment, per-second billing |
| **Enterprise Agreement (EA)** / **Microsoft Customer Agreement (MCA)** | Large organizations, negotiated pricing |
| **Azure for Students** | Credit for verified students |
| **CSP** | Purchased through a Cloud Solution Provider partner |

You can **change the offer** of a subscription (for example, Trial → Pay-As-You-Go) without losing resources, as long as the target offer is available in your region and you have a valid payment method. On the free account, some services are free for 12 months and a spending credit applies — checking current spend is covered in the Cost Management lesson.

## Management groups

When you have more than a handful of subscriptions, you need a way to apply governance **once, at scale**. That is what **management groups** are for: containers that sit *above* subscriptions in the hierarchy, so RBAC assignments, Azure Policy assignments, and budgets can be inherited by everything below.

The hierarchy rules you must know cold:

| Rule | Value |
|---|---|
| Maximum depth of the hierarchy | **6 levels** (this excludes the subscription and resource group levels) |
| Root management group | A single **Tenant Root Group** is created automatically for every tenant |
| Every subscription | Must belong to **exactly one** management group (directly or via inheritance) |
| Elements in the hierarchy | Only **management groups and subscriptions** — resource groups and resources are **not** part of the MG hierarchy |
| Inheritance | Policy and RBAC assignments on a management group flow **down** to all child MGs and subscriptions |
| New management group | Created under a parent; can be reparented later |

```text
Tenant Root Group (level 1)
├── Platform (level 2)
│   ├── Management (level 3)        └─ subscription: mgmt-tools
│   └── Connectivity (level 3)      └─ subscription: hub-network
└── Landing Zones (level 2)
    ├── Corp (level 3)              └─ subscription: prod-a
    └── Sandbox (level 3)           └─ subscription: dev-1
```

A common design pattern (used in the Cloud Adoption Framework landing zones) is to separate **Platform** (networking, identity, monitoring) from **Landing Zones** (workloads), so a single policy at the root blocks insecure configurations everywhere while workload teams keep autonomy.

> 💡 **Tip:** Management groups are free. There is no cost to creating them, and they do not affect resource connectivity or performance — they are purely a governance container.

## Creating and moving subscriptions between management groups

Creating a management group in the portal: search **Management groups**, then **+ Add**, give it a name and an ID, and choose a parent. In the Azure CLI:

```azurecli
# Create a management group under the tenant root
az account management-group create --name LandingZones --display-name "Landing Zones"

# Create a child management group under an existing one
az account management-group create --name Corp --parent /providers/Microsoft.Management/managementGroups/LandingZones
```

PowerShell equivalent:

```powershell
New-AzManagementGroup -GroupName "LandingZones" -DisplayName "Landing Zones"
New-AzManagementGroup -GroupName "Corp" -ParentId "/providers/Microsoft.Management/managementGroups/LandingZones"
```

Moving a subscription between management groups is a metadata-only operation: **resources are not affected, nothing is redeployed, and there is no downtime**. But the subscription immediately starts inheriting the *new* branch's policy and RBAC assignments — which is exactly why people do it, and exactly what can surprise you.

```azurecli
# Move subscription 11111111-1111-1111-1111-111111111111 under the Corp management group
az account management-group subscription add --name Corp --subscription 11111111-1111-1111-1111-111111111111

# Remove it again
az account management-group subscription remove --name Corp --subscription 11111111-1111-1111-1111-111111111111
```

> ⚠️ **Watch out:** To move a subscription between management groups you need appropriate rights on **both** the source and the target (typically Owner or Contributor plus *Management Group Contributor* / hierarchy-write permissions at both ends). The exam loves the "you need permissions on both sides" detail.

## Moving resources between resource groups and subscriptions

Resources can be moved:

- **Resource group → resource group** (same subscription) — trivially supported for most resources.
- **Resource group in one subscription → resource group in another subscription** — supported, but **both subscriptions must be part of the same Microsoft Entra tenant**.
- **Subscription → subscription with a different tenant** — you must first transfer the subscription's directory (Change directory), then move resources.
- **Between regions** — moving a resource to a new region is *not* a move operation; you redeploy (some resources have a move-to-region feature, most do not).

What happens to each resource during a move:

| Property | Behavior during a move |
|---|---|
| Resource ID / region / availability | **Unchanged** — the resource is not recreated |
| Dependencies (NICs, disks attached to a VM, etc.) | Must move **together** — all interdependent resources must be in the same move operation |
| Tags, locks | Move with the resource (tags and locks stay) |
| RBAC assignments on the source resource group | **Do not follow** the resource — access from the new parent applies |
| Azure Policy assignments on the source scope | No longer apply; target scope's policies now apply |
| Role assignments on the resource itself | Stay on the resource |

> 📌 **Exam note:** The classic scenario: *"You move a VM to a different resource group and users can no longer access it."* Why? Because they had a role assignment **on the source resource group**, which does not travel with the resource. The fix is to reassign the role on the new resource group (or the resource itself).

Source resource group or subscription also matters for billing: after a move, costs are reported under the destination subscription from the move date onward.

## Requesting quota increases

Quotas are per-subscription, per-region, per-family limits enforced to prevent accidental overspend. When deployment fails with *"exceeded quota"*, you request an increase.

| Method | Steps |
|---|---|
| **Portal** | Search **Quotas** → select a provider (e.g., Compute) → filter by region → **New quota request** / adjust sliders → submit |
| **CLI** | `az vm list-usage --location eastus` to check, then `az support tickets create` for increases not adjustable in the portal |
| **Support request** | **Help + Support** → **Create a support request** → Issue type **Service and subscription limits (quotas)** |

```azurecli
# View compute quota usage in a region
az vm list-usage --location westeurope --output table
```

> 💡 **Tip:** Many quota increases are approved automatically and take minutes; some (very high vCPU counts, certain families) require a human review. Quota increases are **free** — you are only ever charged for the resources you actually run.

## Key takeaways

- A subscription is both a **billing boundary** (who pays) and an **access boundary** (RBAC and admin settings), tied to exactly one Entra tenant.
- **Management groups** sit above subscriptions; max hierarchy depth is **6 levels** (excluding subscription and resource group), and only MGs and subscriptions belong in the hierarchy.
- Policy and RBAC assignments on a management group are **inherited** by all children — apply governance once at the top.
- Moving a subscription between MGs changes only its inherited governance; moving a resource between resource groups/subscriptions keeps the resource intact but **does not carry RBAC or policy assignments from the old parent**.
- Interdependent resources must be moved **together**; cross-subscription moves require the **same tenant**.
- Quota increases are requested in the **Quotas** blade or via a support request and are free.

## Hands-on challenge

Do this in the free Azure portal — no cost:

1. Sign in to [portal.azure.com](https://portal.azure.com) with your free-account credentials.
2. Search **Management groups** in the top bar and open it.
3. Select **+ Create**. Name: `az104-landing-zones`, Management group ID: `az104-landing-zones`, parent: **Tenant Root Group**. Create it.
4. Create a second group `az104-corp` with parent `az104-landing-zones`.
5. Open `az104-landing-zones` and note the details pane: you are at hierarchy level 2. Use **Access control (IAM)** → **Role assignments** to see that you (the account owner) inherit Owner from the tenant root.
6. Search **Subscriptions**, open your subscription, and on its overview page select the **management group** link; use **Change management group** to move the subscription under `az104-corp`, then move it back to the root.
7. Search **Quotas**, select **Compute**, filter by a region near you, and inspect your vCPU quota usage. Cancel out without requesting a change.
8. Delete both management groups (**Management groups** → select each → **Delete**) to clean up.
