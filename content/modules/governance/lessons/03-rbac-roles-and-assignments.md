---
title: "RBAC Roles and Assignments"
description: "Work fluently with the key built-in roles and create, list, and remove role assignments in the portal, CLI, and PowerShell."
order: 3
duration: 15
objectives:
  - "Choose the right built-in role for common AZ-104 scenarios, including data-plane roles"
  - "Explain the difference between classic management roles and data-plane roles such as Storage Blob Data Contributor"
  - "Create, list, and remove role assignments using the portal, Azure CLI, and PowerShell"
  - "Recognize assignment limits and best practices for service principal assignments"
examTopics:
  - "AZ-104: Manage subscriptions and governance"
---

You now know the RBAC *model*. This lesson is about fluency: which built-in role solves which scenario, and how to actually create and manage assignments — a hands-on skill tested with portal and command-line questions alike.

## The key built-in roles

| Role | Can do | Cannot do |
|---|---|---|
| **Owner** | Everything, **including granting access to others** (manage role assignments) | Nothing — full control at the scope |
| **Contributor** | Create and manage all resources at the scope | **Cannot grant access** to others |
| **Reader** | View everything at the scope | Cannot make changes |
| **User Access Administrator** | Manage **access only**: view and assign roles (and manage locks) | Cannot create, modify, or delete resources |
| **Role Based Access Control Administrator** | Manage role assignments (modern alternative to User Access Administrator) | Cannot manage resources |
| **Virtual Machine Contributor** | Manage VMs (start, stop, create, resize) | Cannot manage the VNet/subnet they connect to; no VM login |
| **Network Contributor** | Manage VNets, NSGs, NICs, public IPs | Cannot see/manage other resource types |

> ⚠️ **Watch out:** The exam's favorite trap. A scenario says *"user must be able to create and manage VMs but must not grant access"* → **Contributor** or **Virtual Machine Contributor**, **never Owner**. If the same scenario adds *"and manage access to the VMs"* → add **User Access Administrator**. Owner = Contributor + access management; it is *never* the answer when the requirement excludes granting access.

## Management plane vs data plane — the classic trap

Most built-in roles (Contributor, Owner) operate on the **management plane**: creating, deleting, configuring resources. But *using* a resource — reading blobs, writing to a queue — is the **data plane**. A user with Contributor on a storage account **cannot read a single blob** unless they also hold a data role and have account-level access keys disabled (or use Entra auth).

| Role | Plane | Effect on a storage account |
|---|---|---|
| **Contributor** | Management | Create/delete/configure the account, keys included |
| **Storage Blob Data Contributor** | Data | Read, write, delete **blob contents** using Entra credentials |
| **Storage Blob Data Reader** | Data | Read blob contents only |
| **Storage Account Key Operator** | Management | List/regenerate account access keys (which implicitly grants full data access via those keys!) |

The same pattern exists for queues (**Storage Queue Data Contributor**) and files (**Storage File Data SMB Share Contributor/Reader**). **Key Vault Secrets User** grants *read* of secret *values* — plain Reader shows only metadata.

> 📌 **Exam note:** *"Users must be able to upload and download blobs by using their Microsoft Entra credentials"* → assign **Storage Blob Data Contributor** at the required scope. Contributor is not enough; Storage Account Key Operator is a back-door answer that works only through keys, not Entra auth.

## Creating assignments

### Portal

On any scope (management group, subscription, resource group, or resource): **Access control (IAM) → + Add → Add role assignment** → pick the role → **Members**: select users/groups/service principals → **Review + assign**. The **Conditions** tab allows delegating assignment management with constraints (for example, assigning only specific roles to only specific groups) — an advanced pattern worth recognizing.

### Azure CLI

```azurecli
# Assign Contributor on a resource group to a user
az role assignment create \
  --role "Contributor" \
  --assignee "user@contoso.com" \
  --resource-group "rg-prod"

# Assign Reader at the subscription scope
az role assignment create \
  --role "Reader" \
  --assignee "user@contoso.com" \
  --subscription "11111111-1111-1111-1111-111111111111"

# Assign a data role scoped to a single storage account
az role assignment create \
  --role "Storage Blob Data Contributor" \
  --assignee "user@contoso.com" \
  --scope "/subscriptions/11111111-1111-1111-1111-111111111111/resourceGroups/rg-data/providers/Microsoft.Storage/storageAccounts/stproddata"
```

### PowerShell

```powershell
# Assign Contributor on a resource group
New-AzRoleAssignment -SignInName "user@contoso.com" `
  -RoleDefinitionName "Contributor" `
  -ResourceGroupName "rg-prod"

# Assign Reader to an Entra group at the subscription scope
New-AzRoleAssignment -ObjectId <group-object-id> `
  -RoleDefinitionName "Reader" `
  -Scope "/subscriptions/11111111-1111-1111-1111-111111111111"

# Remove an assignment
Remove-AzRoleAssignment -SignInName "user@contoso.com" `
  -RoleDefinitionName "Contributor" `
  -ResourceGroupName "rg-prod"
```

Notice the trio of parameters in every command: `--assignee` (principal), `--role` (definition), and the scope via `--resource-group`, `--subscription`, or `--scope`. The CLI/PowerShell surface is just the model.

## Listing and removing assignments

```azurecli
# All assignments for one user across everything
az role assignment list --assignee "user@contoso.com" --all --output table

# All assignments in a resource group, including inherited
az role assignment list --resource-group "rg-prod" --include-inherited --output table
```

In the portal: **Access control (IAM) → Role assignments** lists who has what; each row can be removed with **Remove**. Filtering by role type *Role* vs *Group* vs *Service principal* helps when a subscription has thousands of assignments.

> 💡 **Tip:** When removing access for a departed user, first check for assignments to **groups** they belong to — removing their group membership may be enough, and is cleaner than hunting individual assignments.

## Limits and service principals

| Limit | Value |
|---|---|
| Role assignments per subscription | **~4,000** (limit raised from the old 2,000; don't rely on a hard number, but know it is *per subscription* and *thousands, not hundreds*) |
| Custom roles per tenant | ~5,000 |
| Mitigation | Assign roles to **groups** instead of individual users — one assignment covers many users |

For **service principals** (apps, CI/CD pipelines, managed identities):

- You can assign by `--assignee <appId-or-objectId>` just like a user.
- Best practice: use a **managed identity** where possible — no credential to store or rotate.
- For an app registration that exists in *another* tenant, or a principal created moments ago, `--assignee` may fail with *"principal does not exist"* because the directory hasn't replicated — use the full object ID and retry, or specify `--assignee-object-id` with `--assignee-principal-type`.
- Prefer scoping pipeline identities to the specific resource group they deploy to, with Contributor there — not at the subscription level.

> ⚠️ **Watch out:** Assignments to deleted users/groups appear as **"Identity not found"** in the portal. They are orphaned and should be removed — but note they still count against limits until deleted.

## Key takeaways

- **Owner** = Contributor + ability to manage access; **Contributor** cannot grant access; **Reader** is view-only; **User Access Administrator** manages access only.
- Management-plane roles (Contributor) don't grant **data-plane** access — use roles like **Storage Blob Data Contributor** for content access with Entra credentials.
- Every assignment is `principal + role + scope`; create with portal (Access control IAM), `az role assignment create`, or `New-AzRoleAssignment`.
- List with `az role assignment list --all` / `--include-inherited`; remove with `az role assignment delete` or `Remove-AzRoleAssignment`.
- Limits: roughly **4,000 assignments per subscription**; mitigate by assigning to **groups**.
- Orphaned assignments ("Identity not found") remain after principal deletion and should be cleaned up.

## Hands-on challenge

Do this in the free Azure portal (costs nothing):

1. Create a resource group `rg-rbac-lab` in your region if you don't have one.
2. Entra admin center ([entra.microsoft.com](https://entra.microsoft.com)) → **Groups** → create a security group `az104-operators` and add a second test user (create one under **Users** if needed — a free tenant allows creating users).
3. In the Azure portal, open `rg-rbac-lab` → **Access control (IAM) → + Add → Add role assignment**. Role: **Contributor**. Members: `az104-operators`. Assign.
4. Sign in to the portal in a private browser window as the test user and confirm they can see `rg-rbac-lab` and create (then immediately delete) an empty storage account in it — Contributor in action.
5. As the test user, click **Access control (IAM)** and verify there is **no + Add button experience** for roles — Contributors cannot manage access.
6. Back as your admin account: **Access control (IAM) → Role assignments**, filter by group, find `az104-operators`, and select **Remove**.
7. Verify in the **Check access** tab that the test user no longer has access.
