---
title: "RBAC Fundamentals"
description: "Master the RBAC model — security principals, role definitions, scopes, inheritance, and how Azure roles differ from Entra roles."
order: 2
duration: 15
objectives:
  - "Describe the four components of an Azure RBAC model: security principal, role definition, scope, and role assignment"
  - "Explain how role assignments are inherited through management group, subscription, resource group, and resource scopes"
  - "Distinguish Azure RBAC roles from Microsoft Entra roles and choose the right one for a scenario"
  - "Explain how new role assignments propagate and how to verify effective access"
  - "Describe deny assignments and how they override allow assignments"
examTopics:
  - "AZ-104: Manage subscriptions and governance"
---

Azure RBAC (role-based access control) is the authorization system for Azure resources. Its purpose is **separation of duties**: you grant only the access users need, scoped only to where they need it. Almost every AZ-104 access question reduces to one mental model: *who* gets *what role* at *what scope*.

## The four building blocks

| Component | What it is | Examples |
|---|---|---|
| **Security principal** | An object that requests access to Azure resources | User, group, service principal, managed identity |
| **Role definition** | A named collection of permissions (allowed actions) | Reader, Contributor, Storage Blob Data Contributor, custom roles |
| **Scope** | The set of resources the access applies to | Management group, subscription, resource group, resource |
| **Role assignment** | The act of binding the three above: principal + definition + scope | "User A is Contributor on resource group RG1" |

```text
Role assignment = security principal + role definition + scope
```

The security principal you should almost always pick for people is a **Microsoft Entra group**: assign the role to the group, and manage membership — not assignments — over time. **Service principals** (app registrations with credentials) and **managed identities** (identities managed by Azure for a resource) are how applications and services authenticate.

> 💡 **Tip:** A managed identity is a special service principal whose credentials Azure rotates for you. When an exam scenario says "an app needs to read a storage account without storing credentials," the answer is a managed identity role assignment.

## Scope hierarchy and inheritance

Scopes form a hierarchy, and role assignments **flow down**:

```text
Management group          (broadest)
└── Subscription
    └── Resource group
        └── Resource      (narrowest)
```

A role assigned at any level is **inherited by every child scope**. Assign Reader at the subscription and the user can read everything in it. Assign Contributor at a resource group and they can manage only that resource group. You cannot "punch a hole" in inheritance with another assignment — there is no per-user deny in the standard allow model (deny assignments are covered below and are reserved for Azure-managed scenarios).

Best practice ladder:

1. **Least privilege**: assign the narrowest role at the narrowest scope that works.
2. Use **Reader** instead of Contributor when users only need to view.
3. Put assignments at the **resource group** level for teams owning a workload; at the **management group** level only for tenant-wide roles.

## Azure RBAC roles vs Microsoft Entra roles — the classic trap

This is the single most-tested distinction in the governance domain. The two role systems live in different places and control different things:

| | **Azure RBAC roles** | **Microsoft Entra roles** |
|---|---|---|
| What they control | **Azure resources** (VMs, storage, VNets, resource groups) | **Entra directory objects** (users, groups, apps, licenses) |
| Managed in | Azure portal → **Access control (IAM)** on any resource | Entra admin center → **Roles and administrators** |
| Scope hierarchy | Management group → subscription → resource group → resource | Tenant-wide (some roles can be scoped to a single app or administrative unit) |
| Examples | Owner, Contributor, Reader, Storage Blob Data Contributor | Global Administrator, User Administrator, Application Administrator |
| Can they grant each other's powers? | No — an Azure Owner **cannot** manage users, and a Global Administrator **cannot** manage Azure resources by default | Same, from the other side |

> ⚠️ **Watch out:** Global Administrator is the only Entra role that can **elevate** itself: via **Entra ID → Manage → Properties → Access management for Azure resources → Yes**, a Global Admin gets the **User Access Administrator** role on the **tenant root management group** (all subscriptions). This "elevation" is a favorite exam scenario — remember it grants User Access Administrator (to manage *access*), not Owner or Contributor.

Scenario checks that come up repeatedly:

- "A user must be able to **create and delete user accounts**" → Entra role (**User Administrator**).
- "A user must be able to **restart virtual machines**" → Azure RBAC (**Virtual Machine Contributor**, or Contributor) at the right scope.
- "A user must manage **access to Azure resources** but not manage the resources" → Azure RBAC **User Access Administrator** (or Owner).

## How assignments propagate

When you create a role assignment, it is written to Azure Resource Manager and becomes effective for the principal. Two propagation details the exam tests:

1. **New assignments take effect within a few minutes** (typically up to ~5, occasionally up to 30 after cache invalidation). If a user "still can't do it," don't re-assign — wait, and have them sign out/in or refresh.
2. **Removing an assignment** can similarly take time to stop applying. Critically, if you delete a user/group/principal without removing its assignments first, the orphaned assignments remain visible as "Identity not found" until cleaned up.

You can verify what a principal can actually do:

```azurecli
# List role assignments for a signed-in user (effective access)
az role assignment list --assignee user@contoso.com --all --output table

# List role assignments at a specific scope, including inherited ones
az role assignment list --resource-group rg-prod --include-inherited --output table
```

In the portal, **Access control (IAM)** on any resource has a **Check access** tab where you search for a user and see every assignment that applies, including inherited ones from parent scopes.

## Deny assignments

Azure RBAC is an **allow model** — a role definition lists what a principal is permitted to do. On top of that, Microsoft applies **deny assignments**: a set of *blocked actions* that take precedence over any allow, even Owner.

Key facts:

| Fact | Detail |
|---|---|
| Who creates them | **Azure only** — you cannot create deny assignments directly; they are applied when Azure protects a resource |
| Typical triggers | **Azure Blueprints** (lock task), Azure-managed applications, Azure created/managed resources like a subnet managed by AKS or a recovery-point stack |
| What they do | Block specified actions for specified principals at a scope, **overriding all role assignments** |
| Where you see them | **Access control (IAM) → Deny assignments** tab (requires read access to the scope) |
| Format | Like a role definition: DeniedActions, DeniedDataActions, Principals, ExcludePrincipals, child scopes |

> 📌 **Exam note:** If a question says *"even the subscription Owner cannot delete this resource"*, the intended answer is almost always a **deny assignment** (often from a Blueprint with a read-only lock) — not a resource lock (which has a distinct error message) and not RBAC.

## Putting the model together

Given any access problem, answer three questions in order:

1. **Who?** → the security principal (prefer an Entra group).
2. **What?** → the role definition (least privilege; built-in before custom).
3. **Where?** → the scope (narrowest effective level).

If the requirement is about *directory objects* instead of *Azure resources*, switch systems entirely: it is an Entra role, assigned in the Entra admin center — not an Azure role assignment.

## Key takeaways

- A role assignment binds a **security principal** (user, group, service principal, managed identity) to a **role definition** at a **scope**.
- Assignments **inherit down** the management group → subscription → resource group → resource hierarchy.
- **Azure RBAC roles govern Azure resources; Entra roles govern the directory** — they never substitute for each other.
- Global Administrator can **elevate** to **User Access Administrator** at the tenant root to manage Azure access.
- Role changes take a few minutes to propagate; use **Check access** in Access control (IAM) to see effective, inherited access.
- **Deny assignments** are Azure-created blocks that override all role assignments (Blueprints, managed apps); you cannot create them yourself.

## Hands-on challenge

Do this in the free Azure portal:

1. In [portal.azure.com](https://portal.azure.com), open your subscription and go to **Access control (IAM)**. Select the **Roles** tab and scroll through the list — note that **Owner, Contributor, Reader** appear at the top as the "common" roles.
2. Select the **Check access** tab, search for your own account, and inspect the report: you should see Owner at the subscription scope, plus any inherited assignments.
3. In the Entra admin center ([entra.microsoft.com](https://entra.microsoft.com)), go to **Roles and administrators**, open **User Administrator**, and note the **Assignments** list and the *directory* permissions it carries (create users, manage groups). Do not assign anything.
4. Back in the Azure portal, open any resource group → **Access control (IAM) → Check access** and verify that your subscription-level Owner is shown as **inherited** — proof of scope inheritance.
5. On **Access control (IAM) → Deny assignments** for your subscription (if visible), open any entry and read the *DeniedActions* to see how Azure blocks specific operations regardless of your roles.
6. Leave all settings unchanged — this challenge is read-only.
