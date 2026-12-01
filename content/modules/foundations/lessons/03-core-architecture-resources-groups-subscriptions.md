---
title: "Core Architecture: Resources, Resource Groups, Subscriptions, and Management Groups"
description: "How Azure organizes everything: resources in resource groups, in subscriptions, in management groups — plus the Entra ID relationship."
order: 3
duration: 20
objectives:
  - "Define resources and resource groups and apply resource group rules"
  - "Move resources between resource groups and regions"
  - "Explain what subscriptions are for and how billing works"
  - "Describe management groups and the full Azure hierarchy"
  - "Explain how a Microsoft Entra ID account relates to an Azure subscription"
examTopics:
  - "Prerequisite knowledge"
---

## Resources: the atoms of Azure

A **resource** is any item you create in Azure: a virtual machine (VM), a storage account, a virtual network, a database, an App Service plan. Every resource has:

- A **name** (unique within its type + context, e.g. globally unique for public endpoints),
- A **region** (physical location),
- A **resource group** (its container),
- **Tags** (optional key/value labels like `env=prod`), and
- Its own **settings, identity, and billing**.

You can view, create, and delete resources in the portal (search the resource type, or open **Resource groups** and look inside a group), or with the CLI and PowerShell.

## Resource groups: logical containers

A **resource group** is a logical container that holds related resources for a solution. Crucial: a resource group is **free and logical, not physical** — it does not itself have a location you deploy servers into, although it has a region *property* that stores metadata about where the resources in it live.

Why group resources? Three big reasons:

1. **Lifecycle management.** Deploy, update, and delete everything for a project together. Delete the group and every resource inside vanishes — no orphaned test VMs costing money.
2. **Access control.** Apply role-based access control (RBAC — Azure's permission system) at the group level: give a contractor access to one group, not the whole subscription.
3. **Organization and billing.** Filter costs, apply tags, and report by group.

**The rules of resource groups:**

| Rule | Detail |
|---|---|
| One group per resource | A resource must belong to exactly one resource group at any time |
| Scope for RBAC and policies | Permissions and policies can be applied at the group level |
| Region of the group | The group's region stores the group's *metadata*; resources inside can live in any region |
| Resource types limited | Not every resource type can be moved; some (e.g. Azure AD Domain Services, some nested deployments) cannot move between groups |
| Deletion is cascading | Deleting a group deletes all resources in it — check twice before confirming |
| Naming | Free-form but must be unique within the subscription (and lowercase-friendly for CLI) |

> ⚠️ **Watch out:** Resource group **deletion cannot be undone**. When the portal asks you to type the group's name to confirm, it is not being dramatic — everything inside is gone. For anything important, delete individual resources, or export a template first (Automation → Export template on the group's blade).

### Moving resources between groups (and regions)

You can **move** resources to another resource group (or another subscription) — the resource moves as-is, no data loss, though operations are locked during the move and dependencies (like a VM and its NICs) must move together. In the portal: open the resource → **Move** in the toolbar → **Move to another resource group**. Via CLI: `az resource move --destination-group <group> --ids <resourceIds>`.

**Moving to a different region** is different: there is no direct "move" for most resources. The supported pattern is export a template (or use Azure Resource Mover), redeploy in the new region, then migrate data and delete the originals.

## Subscriptions: the billing and management boundary

A **subscription** is a logical container for resource groups that is tied to **billing** and serves as the unit of management, quotas, and access control. Every Azure resource belongs to exactly one subscription, and usage is billed per subscription.

Why more than one subscription? Organizations commonly separate them by:

- **Environment:** production vs development vs testing (so a dev experiment can never disturb prod),
- **Department or cost center:** Marketing's usage bills to Marketing,
- **Organizational boundaries or legal entities,** and
- **Quota and billing isolation.**

Each subscription trusts one **Microsoft Entra ID** tenant (directory). You can transfer a subscription to a different tenant, and there is **no cost** to create additional subscriptions under the same account.

## Management groups: organizing subscriptions

When you have many subscriptions, **management groups** let you apply governance — RBAC and **Azure Policy** (rules enforcing things like "no VMs without tags") — across them at once. The hierarchy:

```
Management group (root)
└── Management groups (up to 6 levels deep)
    └── Subscriptions
        └── Resource groups
            └── Resources
```

Governance settings **inherit downward**: put a policy on a management group and every subscription, resource group, and resource below it must comply. A management group can hold other management groups and subscriptions, but not resource groups directly — resource groups attach to subscriptions only.

> 📌 **Exam note:** Memorize the hierarchy and what each level can contain: **management groups → subscriptions → resource groups → resources**. Exams love asking "where can a resource group live?" (in a subscription, not a management group) and "where do inherited policies apply from?" (any level above the target).

## Entra ID vs Azure subscription: the relationship

Two different systems are involved when you sign into Azure:

- **Microsoft Entra ID** (formerly Azure Active Directory, "Azure AD") is the **identity and access** service: it stores users, groups, and app registrations and verifies who you are.
- An **Azure subscription** is a **billing and resource container** that *trusts* one Entra tenant for authentication.

The mapping: one Entra tenant can trust many subscriptions; a subscription trusts exactly one Entra tenant. When you create a free account, you get a default tenant and a default subscription that trusts it. If your company account is added to another company's subscription, you authenticate against *your* tenant but deploy into *their* subscription.

> 💡 **Tip:** In the portal, check the **Switch directory** icon (a book/cog icon in the header) to see which Entra tenant you're signed into, and **Subscriptions** to see which subscriptions you have access to. Beginners often "lose" resources that are simply in a different directory context.

## Azure Policy (a quick preview)

While governance is a later module's deep dive, know now that **Azure Policy** is the rules engine attached at any hierarchy level (management group, subscription, resource group). Policies enforce or audit things like allowed regions, required tags, or allowed VM sizes. RBAC controls *who can do what*; Policy controls *what is allowed to exist*. Together they're the governance backbone of the hierarchy.

## Key takeaways

- A **resource** is any Azure item (VM, storage account, database); every resource belongs to exactly one resource group in one subscription.
- **Resource groups** are logical, free containers used for lifecycle (deploy/delete together), RBAC scope, and organization; their region stores metadata only, and deletion cascades to all contained resources.
- Resources can be **moved** between groups or subscriptions (with constraints, and dependent resources must move together); moving to a new *region* requires redeployment, not a move.
- **Subscriptions** are billing and management boundaries; organizations separate them by environment, department, and quota needs — extra subscriptions cost nothing.
- **Management groups** sit above subscriptions (up to 6 levels) and let RBAC and Azure Policy inherit across many subscriptions; the hierarchy is management group → subscription → resource group → resource.
- **Microsoft Entra ID** handles identity; a subscription trusts exactly one Entra tenant, while one tenant can trust many subscriptions.

## Hands-on challenge

1. **Create and destroy a complete lifecycle in one group:**
   - In Cloud Shell (Bash):
   ```bash
   az group create --name challenge-rg --location eastus
   az storage account create --name challenge$RANDOM --resource-group challenge-rg --location eastus --sku Standard_LRS
   az resource list --resource-group challenge-rg --output table
   az group delete --name challenge-rg --yes --no-wait
   ```
   - You created a group, a storage account inside it, listed it, then deleted the whole group with one command — the lifecycle benefit in action.
2. **Explore the hierarchy in the portal:**
   - Search **Resource groups** and open one you created; note the region column and every listed resource.
   - Search **Subscriptions** and open yours; find **Usage + quotas** and see per-region limits.
   - Search **Management groups** and notice the root management group (tenant root) — subscriptions attach under it.
