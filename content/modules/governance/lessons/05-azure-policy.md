---
title: "Azure Policy"
description: "Enforce organizational standards with policy definitions, initiatives, assignments, effects, and remediation."
order: 5
duration: 15
objectives:
  - "Distinguish policy definitions from initiatives and give built-in examples of each"
  - "Create assignments with exclusions and understand scope inheritance"
  - "Choose the right effect: Audit, Deny, Append, Modify, DeployIfNotExists, AuditIfNotExists"
  - "Evaluate compliance and drive remediation tasks"
  - "Contrast Azure Policy with RBAC"
examTopics:
  - "AZ-104: Manage subscriptions and governance"
---

Azure Policy is the enforcement engine for your organization's standards. RBAC answers *"who may do what"*; Policy answers *"what is allowed to exist and how it must be configured"*. As an AZ-104 administrator you will assign policies, interpret their effects, and remediate non-compliant resources — all exam-favorite skills.

## Definitions and initiatives

| Concept | What it is | Example |
|---|---|---|
| **Policy definition** | A single rule expressing a condition and an effect | *"Allowed locations"* — restricts deployments to approved regions |
| **Initiative definition** (policy set) | A **group of policy definitions** applied as one unit | *"Secure Cosmos DB"*, **CIS Microsoft Azure Foundations Benchmark**, *Azure Security Benchmark* |
| **Assignment** | A definition or initiative applied to a **scope** | Assign *Allowed locations* to a management group |
| **Exclusion** | A child scope (or resource selector) carved out of an assignment | Exclude the `rg-sandbox` resource group |

Built-in policy examples you should be able to name: **Allowed locations**, **Allowed resource types**, **Require a tag and its value on resources**, **Allowed virtual machine SKUs**, **Audit VMs that do not use managed disks**. Built-in initiatives: **Azure Security Benchmark** and **CIS Microsoft Azure Foundations Benchmark v3.0**.

Definitions live under **Policy → Definitions**; you can create custom ones in JSON:

```json
{
  "properties": {
    "displayName": "Require Environment tag on resource groups",
    "policyType": "Custom",
    "mode": "All",
    "parameters": {
      "tagName": { "type": "String", "defaultValue": "Environment" }
    },
    "policyRule": {
      "if": {
        "allOf": [
          { "field": "type", "equals": "Microsoft.Resources/subscriptions/resourceGroups" },
          { "field": "[concat('tags[', parameters('tagName'), ']')]", "exists": "false" }
        ]
      },
      "then": { "effect": "deny" }
    }
  }
}
```

```azurecli
# Assign a built-in initiative at the subscription scope
az policy assignment create \
  --name "cis-benchmark" \
  --display-name "CIS Microsoft Azure Foundations Benchmark" \
  --policy-set-definition "6a403b07-2dbc-4c4a-86e0-3a4b1a4d3f6a" \
  --scope "/subscriptions/11111111-1111-1111-1111-111111111111"

# Assign with an exclusion (resource group carved out)
az policy assignment create \
  --name "allowed-locations" \
  --policy "e56962a6-4747-49cd-b67b-bf8b01975c4c" \
  --params "{ 'listOfAllowedLocations': { 'value': ['westeurope','northeurope'] } }" \
  --not-scopes "/subscriptions/11111111-1111-1111-1111-111111111111/resourceGroups/rg-sandbox"
```

> 💡 **Tip:** An **exclusion** (`--not-scopes`) removes a child scope entirely from the assignment. An **exemption** is a finer-grained alternative: scoped to an individual resource, time-boxed, with a documented reason — useful when a single resource must skip otherwise-applicable policy.

## Effects — what happens when the condition matches

The `effect` in a policy rule determines the consequence. Know these cold:

| Effect | Behavior | Typical use |
|---|---|---|
| **Audit** | Creates a **warning event** in the activity log; resource stays compliant-visible as non-compliant | "Flag resources without the Owner tag" — no blocking |
| **Deny** | **Blocks** the request; user gets an error | "Only allow deployments in West Europe" |
| **Append** | **Adds properties** (e.g., tags) to the resource on create/update | "Force Department = IT tag" |
| **Modify** | Adds, updates, or removes resource properties **at create or update**; can **remediate existing** resources with a managed identity | "Enforce a tag and fix existing resources" |
| **DeployIfNotExists (DINE)** | Deploys a **template** when the condition is true but the related resource is missing | "Enable diagnostics settings on all VMs" |
| **AuditIfNotExists (AINE)** | Audits (does not deploy) when the related resource is missing | "Audit VMs without endpoint protection installed" |

How to keep them straight: **Deny** blocks; **Audit** complains; **Append/Modify** fix the incoming request; **DINE** fixes missing *related resources* by deploying; **AINE** only reports the missing thing. DINE and Modify need a **managed identity** on the assignment (and Contributor rights for it) to make changes.

> ⚠️ **Watch out:** Effects like **Deny, Modify, DeployIfNotExists** evaluate on **create and update**, and the compliance state of *existing* resources is evaluated every **~24 hours** (plus on assignment). A new assignment does not retroactively change existing resources — those show as non-compliant until **remediated**.

## Compliance and remediation

After assignment, **Policy → Compliance** shows the percentage of compliant resources per assignment, drillable to individual non-compliant resources with their error details. Evaluation triggers: new/updated resources, policy changes, and the ~24-hour cycle.

For existing non-compliant resources, create a **remediation task**:

```azurecli
# List non-compliant resources for an assignment
az policy assignment list --disable-scope-strict-match --output table

# Create a remediation task (for Modify/DINE policies) on a resource group
az policy remediation create \
  --name "remediate-tags" \
  --policy-assignment "allowed-locations" \
  --resource-group "rg-prod"
```

In the portal: **Policy → Remediation** → pick the policy assignment → resources to remediate → **Remediate**. For DINE/Modify tasks, Azure deploys the fix using the assignment's managed identity. Policies with **Deny** or **Audit** effects cannot be "remediated" by a task — existing resources must be fixed manually (or via a Modify variant).

## Scope inheritance

Assignments are **inherited by all child scopes**. A policy assigned to the **Tenant Root Group** applies to every subscription and resource in the tenant; one assigned to a resource group applies only within it. Child scopes cannot "turn off" a parent assignment — they can only be **excluded** (`notScopes`) or **exempted** by someone with rights on the assignment. This is exactly the same inheritance model as RBAC — one mental model, two enforcement systems.

## Policy vs RBAC

| | **Azure RBAC** | **Azure Policy** |
|---|---|---|
| Governs | **What users can do** (actions on resources) | **What resources may exist / how configured** |
| Scope levels | Management group, subscription, resource group, resource | Management group, subscription, resource group, (resource via exemption) |
| Denies | Allow-only model (deny assignments are Azure-managed) | **Deny effect** blocks creation/configuration changes |
| State | Permissions are evaluated at **request time** | Compliance is **continuously evaluated**, including existing resources |
| Examples | "User A can restart VMs" | "VMs must be in West Europe and tagged" |
| Default state | Deny by default (no assignment = no access) | Audit-only unless an effect changes behavior |

They are **complementary**: RBAC says the user *may* create a VM; Policy says *where* and *what kind*. You need both.

> 📌 **Exam note:** When a scenario says *"ensure ALL future AND existing resources comply"*, the pattern is: assign the policy (Audit or DINE), then create a **remediation task** for the existing ones. When it says *"prevent creation of X"*, the answer is **Deny**. When it says *"be notified but not blocked"*, it is **Audit**.

## Key takeaways

- **Definitions** are single rules; **initiatives** group them (Azure Security Benchmark, CIS benchmark).
- **Assignments** apply definitions at a scope and **inherit to children**; carve out with **exclusions** (`notScopes`) or **exemptions**.
- Effects: **Deny** blocks, **Audit** reports, **Append/Modify** fix properties (Modify can remediate), **DINE** deploys missing resources, **AINE** audits missing resources.
- Compliance is evaluated continuously plus a **~24-hour cycle**; existing resources become non-compliant and need **remediation tasks** (DINE/Modify use a managed identity).
- **RBAC = who can act; Policy = what is allowed to exist.** Both are needed; neither substitutes for the other.

## Hands-on challenge

Free-portal exercise (~15 minutes):

1. In [portal.azure.com](https://portal.azure.com), search **Policy** and open it.
2. Go to **Definitions**, set Category filter to *General*, and open the **Allowed locations** built-in — read its rule: field `location`, `notIn` a parameter list, effect **Deny**.
3. Go to **Assignments → Assign initiative or policy**. Basics: scope = your subscription. Policy definition: search and select **Allowed locations**. Parameters: check two regions near you.
4. Finish **Review + create**, then wait ~10 minutes.
5. Try to create a resource group `rg-faraway` in a region you did **not** allow (e.g., Southeast Asia). The portal should **block** it with a policy violation — Deny in action.
6. Create `rg-nearby` in an allowed region successfully.
7. Open **Policy → Compliance**, find your assignment, and confirm `rg-nearby` shows **Compliant**.
8. Clean up: **Policy → Assignments** → delete the assignment (the `rg-nearby` resource group can stay or be deleted).
