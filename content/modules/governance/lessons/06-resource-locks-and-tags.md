---
title: "Resource Locks and Tags"
description: "Protect resources with locks and organize, govern, and report on them with a tagging strategy."
order: 6
duration: 15
objectives:
  - "Apply ReadOnly and CanNotDelete locks and explain inheritance across scopes"
  - "Identify who can manage locks and why locking breaks operations like autoscale"
  - "Apply tags and respect tag rules, limits, and case-insensitivity"
  - "Design a tagging strategy and report on cost by tags"
  - "Apply tags at scale using Azure Policy"
examTopics:
  - "AZ-104: Manage subscriptions and governance"
---

Locks and tags are the two lightweight governance tools every AZ-104 administrator uses daily: locks **protect** resources from accidental change or deletion, tags **organize** them for cost, reporting, and automation.

## Resource locks

A lock prevents *anyone* — including subscription **Owners** — from performing an operation, regardless of RBAC role. There are exactly two lock levels:

| Lock | Blocks | Still allows |
|---|---|---|
| **ReadOnly** | Any **write** operation: create, update, delete of the resource (and its configuration) | Read operations |
| **CanNotDelete** (Delete lock) | **Deletion** only | All reads, updates, and configuration changes |

Locks can be applied at the **subscription, resource group, or resource** level and are **inherited** by everything below — a ReadOnly lock on a resource group makes every resource inside it read-only.

Who can manage locks: any principal with **Microsoft.Authorization/locks/write** and **.../locks/delete** actions — that is included in **Owner** and **User Access Administrator** (and the modern **Role Based Access Control Administrator**). Plain **Contributor cannot** create or delete locks. The PowerShell SDK equivalent in portal terms: locks live under **Settings → Locks** on any resource, resource group, or subscription.

> ⚠️ **Watch out:** The classic trap: **locking breaks operations**. A ReadOnly lock on a resource group prevents the **storage account from listing its keys** (a write/`listkeys` operation) and blocks **VMs from starting/stopping** if applied at the wrong scope. A lock on the resource group containing an autoscaling VM set can **break autoscale**, because scaling writes metadata. Delete locks on production resources also cause well-known failures: backups that rely on deleting old recovery points, AKS upgrades that replace nodes, and SQL transparent-data-encryption key rotation. If an operation "suddenly" fails with *AuthorizationFailed / ScopeLocked*, check for a lock — including inherited ones from the parent resource group or subscription.

```azurecli
# Add a CanNotDelete lock to a resource group
az lock create --name "prod-lock" --lock-type "CanNotDelete" --resource-group "rg-prod"

# Add a ReadOnly lock to a single resource
az lock create --name "data-lock" --lock-type "ReadOnly" \
  --resource-group "rg-data" \
  --resource-name "stproddata" --resource-type "Microsoft.Storage/storageAccounts"

# List and delete locks
az lock list --resource-group "rg-prod" --output table
az lock delete --name "prod-lock" --resource-group "rg-prod"
```

```powershell
New-AzResourceLock -LockName "prod-lock" -LockLevel CanNotDelete -ResourceGroupName "rg-prod"
Get-AzResourceLock -ResourceGroupName "rg-prod"
Remove-AzResourceLock -LockName "prod-lock" -ResourceGroupName "rg-prod"
```

> 📌 **Exam note:** To delete a locked resource you must **delete the lock first** — even the Owner cannot delete a locked resource directly. Also remember: locks are **not** RBAC. They don't restrict *users*; they restrict *operations* for everyone.

## Tags

A tag is a **name/value pair** of metadata applied to resources, resource groups, and subscriptions. Tags enable cost reporting, filtering, automation (e.g., Azure Policy), and organizational accountability.

Tag rules and limits to know:

| Rule | Detail |
|---|---|
| Case sensitivity | Tag **names** are case-insensitive for operations, but the portal displays as entered; tag *values* are case-sensitive as stored — the safest exam answer: tags are treated as **case-insensitive** for retrieval/update |
| Inheritance | Tags do **not** inherit from parent resource groups or subscriptions by default — each resource must be tagged (Policy can enforce/append) |
| Limits | **50 tag name/value pairs per resource** (resource groups support more in some tooling — remember 50 as the safe exam number); name limited to 512 chars, value 256 |
| Resource types | Not all resource types accept tags — some (e.g., classic resources, certain networking objects like subnets, and some identity/management-plane resources) do not |
| Application | Tag the **resource group** and new resources may optionally inherit depending on tooling — but Policy-based tag enforcement is the reliable approach |

```azurecli
# Tag a resource group
az group update --name "rg-prod" --set tags.Environment=Production tags.Owner="it@contoso.com"

# Tag a single resource
az resource tag --tags Environment=Production --name "stproddata" \
  --resource-group "rg-data" --resource-type "Microsoft.Storage/storageAccounts"

# List resources by tag
az resource list --tag Environment=Production --output table
```

```powershell
$rg = Get-AzResourceGroup -Name "rg-prod"
Set-AzResourceGroup -Name "rg-prod" -Tag @{ Environment = "Production"; CostCenter = "CC-123" }
```

## Tagging strategy

A good strategy answers *who, what, and how much*. Common categories:

| Category | Example tags | Used for |
|---|---|---|
| Workload / application | `App=WebShop` | Grouping resources by project |
| Environment | `Env=Prod`, `Env=Test`, `Env=Dev` | Lifecycle and policy targeting |
| Ownership | `Owner=`, `Team=` | Accountability, notifications |
| Cost tracking | `CostCenter=CC-123`, `Project=` | Chargeback and budgets |
| Criticality | `Criticality=High` | DR prioritization |

Rules of thumb: define the taxonomy **once, centrally**, document it, and **enforce with Policy** (a *Require a tag* definition with **Deny**, plus **Append/Modify** to add missing tags automatically). Never rely on people remembering to tag.

## Cost and reporting by tags

In **Cost Management + Billing → Cost analysis**, group costs **by tag** to see spend per environment, team, or cost center. Tags on resources flow into cost data within **24 hours**; costs are attributed to the resource's tags even inside resource groups. You can also export cost data and use tags in Excel/Power BI, and create **budgets filtered by tag** (next lesson).

> 💡 **Tip:** Retagging a resource changes future cost reports, not history — cost analysis shows costs under the tag present on each day, so reporting "by tag" works best going forward once a standard is enforced.

## Applying tags at scale with Policy

The reliable pattern for existing and future resources:

1. Assign **Require a tag and its value on resources** with effect **Deny** → blocks untagged creation.
2. Assign the **Modify** variant (e.g., *Modify to add a specified tag and value*) with **remediation** → fixes existing resources using the assignment's managed identity.

> ⚠️ **Watch out:** Deny-based tag policies block **untagged resource group creation**, which breaks automated deployments that forgot tags. In CI/CD-heavy environments prefer **Modify + remediation** (auto-fixes) over Deny (hard stop), or exclude deployment pipelines' scopes.

## Key takeaways

- Locks: **ReadOnly** blocks writes; **CanNotDelete** blocks deletion; locks **inherit** down scopes and bind **everyone, even Owners**.
- Lock management requires **Microsoft.Authorization/locks/write** — Owner and User Access Administrator have it; plain Contributor does not.
- Locks **break operations**: listKeys, autoscale, backups, AKS upgrades — remove/adjust locks before maintenance.
- Tags are name/value metadata, **max 50 per resource**, not inherited by default; enforce with **Policy (Deny) or Modify + remediation**.
- **Cost analysis → group by tag** gives per-environment/per-team spend; budgets can filter by tag.

## Hands-on challenge

Free-portal exercise (~10 minutes):

1. Create resource group `rg-locks-lab` and inside it a storage account `stlockslab<yourinitials>` (standard LRS, cheapest options).
2. On `rg-locks-lab` → **Settings → Locks → + Add**: name `delete-lock`, type **Delete**. Try to delete the storage account — the deletion is **refused**.
3. Remove the lock, then add a **Read-only** lock on the resource group. Try to change the storage account's configuration (e.g., change its access tier or add a blob) — write operations fail.
4. Remove the Read-only lock. Notice the portal offers to remove it for you before certain operations.
5. Tag the resource group: **Tags** → add `Environment` = `Lab` and `Owner` = your email.
6. Open **Cost Management + Billing → Cost analysis**, set the time range to *Last 7 days*, and **Group by: Tag Environment** — see your lab spend categorized.
7. Clean up: delete `rg-locks-lab` (all locks removed in step 4).
