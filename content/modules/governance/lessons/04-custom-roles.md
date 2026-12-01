---
title: "Custom Roles"
description: "Design, create, update, and delete custom roles when no built-in role fits the principle of least privilege."
order: 4
duration: 15
objectives:
  - "Recognize when a custom role is required instead of a built-in role"
  - "Read and write a role definition JSON: Name, Actions, NotActions, DataActions, AssignableScopes"
  - "Create custom roles in the portal, CLI, and PowerShell"
  - "Apply wildcard permissions safely and follow custom role best practices"
  - "List, update, and delete custom roles"
examTopics:
  - "AZ-104: Manage subscriptions and governance"
---

Azure ships well over a hundred built-in roles, and the first rule of RBAC is to prefer them. But occasionally the principle of least privilege demands a permission set that no built-in role provides — for example, "can restart VMs and nothing else" or "can manage one specific resource type across two subscriptions." That is when you create a **custom role**.

## When you need a custom role

Reach for a custom role only when **no built-in role** matches the requirement:

- The user needs a **strict subset** of a built-in role (Contributor minus delete, say).
- The user needs a **combination** of permissions from different built-ins.
- Access must be limited to **specific resources or resource types** via `AssignableScopes`.

If a built-in role grants more than needed, that is a signal — but check the catalog first, because roles like *Virtual Machine Contributor* or *Backup Contributor* already cover many narrow scenarios.

## Role definition anatomy

A custom role is a JSON document. Every field matters for the exam:

```json
{
  "Name": "Virtual Machine Restarter",
  "Id": null,
  "IsCustom": true,
  "Description": "Can restart virtual machines, nothing else.",
  "Actions": [
    "Microsoft.Compute/virtualMachines/restart/action",
    "Microsoft.Compute/virtualMachines/read",
    "Microsoft.Resourcehealth/availabilityStatuses/read",
    "Microsoft.Support/*"
  ],
  "NotActions": [],
  "DataActions": [],
  "NotDataActions": [],
  "AssignableScopes": [
    "/subscriptions/11111111-1111-1111-1111-111111111111"
  ]
}
```

| Field | Meaning | Notes |
|---|---|---|
| **Actions** | Management-plane operations **allowed** | Format: `Microsoft.{Provider}/{resourceType}/{action}` |
| **NotActions** | Operations **subtracted** from Actions | Not a deny list! Effective actions = Actions − NotActions |
| **DataActions** | Data-plane operations **allowed** | E.g., blob content read/write inside a storage account |
| **NotDataActions** | Data-plane operations subtracted from DataActions | Same subtraction logic |
| **AssignableScopes** | Where the role **can be assigned** | Management groups, subscriptions, resource groups, or a specific resource — at least one required |
| **IsCustom** | `true` for custom roles | Set automatically by tooling |

How `NotActions` really works is a classic exam question. `NotActions` does **not** block an action granted by another role. If Role A allows `Microsoft.Compute/*` and Role B (assigned to the same user) has `Microsoft.Compute/virtualMachines/delete` in NotActions, the user can **still delete** VMs, because *any* allow anywhere wins. Subtraction only happens *within a single role definition*.

> ⚠️ **Watch out:** Wildcards: `*` alone means all actions; `Microsoft.Compute/*` means all Compute actions. A wildcard in Actions plus an entry in NotActions is the standard way to say "everything except X" *within one role*. But remember the cross-role rule above — another role with an explicit allow overrides your NotActions.

Common action verbs: `read`, `write`, `delete`, `action` (irregular operations like `restart/action` or `start/action`).

## Creating custom roles

### From an existing role (portal quick path)

The portal's easiest route: **Subscriptions → Access control (IAM) → Roles → find a similar role → ⋯ → Clone**. This opens the JSON editor pre-filled with the built-in's Actions — a great starting point for a subset role.

### Azure CLI

```azurecli
# Create a custom role from a JSON file
az role definition create --role-definition restarter.json

# List custom roles only (IsCustom)
az role definition list --custom-role-only true --output table

# View one role's definition JSON
az role definition list --name "Virtual Machine Restarter" --output json
```

### PowerShell

```powershell
# Create from JSON
New-AzRoleDefinition -InputFile .\restarter.json

# Start from a built-in and modify it in code
$role = Get-AzRoleDefinition "Virtual Machine Contributor"
$role.Id = $null
$role.Name = "Virtual Machine Restarter"
$role.Description = "Restart VMs only."
$role.Actions.Remove("Microsoft.Compute/virtualMachines/delete")
$role.AssignableScopes = @("/subscriptions/11111111-1111-1111-1111-111111111111")
New-AzRoleDefinition -Role $role
```

In the portal you can also use **Access control (IAM) → + Add → Add custom role**, choosing *Start from scratch*, *Start from a JSON*, or *Clone a role*.

## AssignableScopes rules

| You can set AssignableScopes to | Example |
|---|---|
| A subscription | `/subscriptions/<id>` |
| A resource group | `/subscriptions/<id>/resourceGroups/rg-prod` |
| A specific resource | `.../resourceGroups/rg-prod/providers/Microsoft.Compute/virtualMachines/vm1` |
| A management group | `/providers/Microsoft.Management/managementGroups/Platform` |
| The tenant root | `/` (allows assigning anywhere — avoid in practice) |

Only users with **Microsoft.Authorization/roleDefinitions/write** (Owner or User Access Administrator at the target scope) can create or modify a custom role scoped there. AssignableScopes is *not* an access control on the role's contents — it merely controls **where the role shows up and can be assigned**.

## Updating and deleting

```azurecli
# Update: put the full modified definition in a file with the role's Id
az role definition update --role-definition updated-restarter.json

# Delete a custom role by name
az role definition delete --name "Virtual Machine Restarter"
```

```powershell
Set-AzRoleDefinition -InputFile .\updated-restarter.json
Remove-AzRoleDefinition -Name "Virtual Machine Restarter" -Force
```

Rules to remember:

- Deleting a custom role **orphaned its assignments**; if the role is still assigned somewhere, deletion is blocked — remove the assignments first.
- Updates to a role definition can take a few minutes (up to ~30) to propagate to caches; new permissions may not be usable immediately.
- Built-in roles **cannot be modified or deleted** — only cloned.

> 📌 **Exam note:** `Id: null` in the JSON when creating, but the existing role's real GUID when **updating**. And custom role limits: about **5,000 per tenant** (fewer for Azure Government/China clouds).

## Best practices

- Prefer built-ins; clone the closest one and subtract with NotActions rather than starting from `*`.
- Keep `AssignableScopes` as narrow as the deployment reality — never `/` in production.
- Include support actions (`Microsoft.Support/*`) in operational roles so users can open tickets.
- Give custom roles clear, search-friendly names and `IsCustom: true` (automatic).
- Test new roles with a test user before broad rollout; remember propagation delay.
- Document them: the `Description` field is the only documentation that travels with the role.

## Key takeaways

- Custom roles exist for **least privilege** when no built-in fits; clone a built-in as a starting point.
- Definition anatomy: **Actions / NotActions** (management plane), **DataActions / NotDataActions** (data plane), **AssignableScopes** (where assignable).
- Effective permissions = **Actions minus NotActions** *within one role*; NotActions never overrides another role's explicit allow.
- Create with `az role definition create` / `New-AzRoleDefinition`; update with `update` / `Set-AzRoleDefinition`; delete only after removing assignments.
- ~**5,000 custom roles per tenant**; built-ins cannot be edited or deleted.

## Hands-on challenge

Free-portal exercise, 10 minutes:

1. In [portal.azure.com](https://portal.azure.com), open your subscription → **Access control (IAM) → Roles** tab.
2. Find **Virtual Machine Contributor** (filter type *BuiltInRole*), select **⋯ → Clone**.
3. In the JSON editor, rename it `az104-vm-restarter` and trim `Actions` down to: `Microsoft.Compute/virtualMachines/read`, `Microsoft.Compute/virtualMachines/restart/action`, `Microsoft.Resources/subscriptions/resourceGroups/read`, `Microsoft.Support/*`. Set `AssignableScopes` to your subscription. Review + create.
4. Back in **Roles**, filter type **CustomRole** and confirm your role appears.
5. Open the role → **JSON** view → note `IsCustom: true` and your scopes. Select **Edit** and remove one action, save, then re-check the JSON.
6. (Optional, needs a second user) Assign the custom role to a test user on a resource group containing a VM and verify they can restart but not delete it.
7. Clean up: remove any assignment, then **Roles → az104-vm-restarter → ⋯ → Delete**.
