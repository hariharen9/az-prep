---
title: "Managing Groups"
description: "Security groups vs Microsoft 365 groups, membership types, dynamic membership rules, and group-based access assignment."
order: 3
duration: 20
objectives:
  - "Choose between security groups and Microsoft 365 groups"
  - "Configure assigned and dynamic membership"
  - "Write dynamic membership rule syntax"
  - "Assign access to apps, roles, and resources via groups"
  - "Manage group owners and self-service settings"
examTopics:
  - "AZ-104: Manage Microsoft Entra users and groups"
---

Groups are how you assign access at scale in Entra ID — to applications, Azure resources, roles, and licenses. The exam tests two things hard: **security group vs Microsoft 365 group**, and **dynamic membership rule syntax**. Master both here.

## Security groups vs Microsoft 365 groups

| | Security group | Microsoft 365 group |
|---|---|---|
| Purpose | Control access to resources (apps, roles, Azure resources, licenses) | Collaboration: shared mailbox, calendar, SharePoint site, Teams, Planner |
| Created in | Entra ID, portal, CLI, PowerShell, Graph | Entra ID, Outlook, Teams, SharePoint, M365 admin center |
| "Give me a Teams site" | No | Yes — creating an M365 group can provision a Teams team |
| Membership | Assigned, dynamic user, or dynamic device | Assigned or dynamic (user only) |
| Guest access | Supported (B2B) | Supported, with M365-specific settings |
| Can be used for Azure RBAC | Yes — assign the group to a role on a subscription/resource | Yes, but not recommended |
| Dynamic device membership | Yes | No |

> 📌 **Exam note:** When a question says "grant a group of users access to an application or Azure resources", the answer is a **security group**. When it says "provide a team with a shared mailbox, calendar, and Teams workspace", the answer is a **Microsoft 365 group**. Never swap them.

## Creating groups

Portal: **Entra ID > Groups > New group**. Choose group type, membership type, name, owners, and members.

```azurecli
az ad group create --display-name "Finance-App-Access" --mail-nickname "FinanceAppAccess"
az ad group member add --group "Finance-App-Access" --member-id <userObjectId>
az ad group member list --group "Finance-App-Access" --query "[].userPrincipalName" -o tsv
```

```powershell
New-AzADGroup -DisplayName "Finance-App-Access" -MailNickname "FinanceAppAccess"
Add-AzADGroupMember -TargetGroupDisplayName "Finance-App-Access" -MemberUserPrincipalName "alice@contoso.com"
```

Creating a group does not require a license; licenses are consumed when you assign them **to** the group.

## Membership types

| Membership type | How membership is decided | Notes |
|---|---|---|
| **Assigned** | You add members manually (or via API/bulk) | Simplest; no license needed |
| **Dynamic user** | A rule evaluates user attributes; membership updates automatically | Requires Entra ID P1 license per **user who is a member of at least one dynamic group** |
| **Dynamic device** | A rule evaluates device attributes (e.g., deviceOSType) | Security groups only; requires P1 for the devices' users |

Dynamic groups have **no manual membership editing** — you manage the rule, not the members. When a user's attributes change (department, city, etc.), Entra processes the change and adds/removes them automatically. Processing is generally quick for small changes, but rule changes that reevaluate the whole tenant can take longer.

> 💡 **Tip:** If a user isn't appearing in a dynamic group, check **Group > Dynamic membership members** and run the rule evaluation there, and confirm the user's attributes (e.g., `department`) are actually populated.

## Dynamic membership rule syntax

Rules are strings built from **properties**, **operators**, and **values**, combined with `-and`, `-or`, and `!` (not). Full syntax lives at **Group > Dynamic membership members > Edit dynamic membership rule**, which offers a simple rule builder and a rule syntax reference.

```text
(user.department -eq "Sales")
(user.department -eq "Sales") -and (user.country -eq "US")
(user.jobTitle -match "Engineer")
(user.department -in ["Sales","Marketing"])
!(user.accountEnabled -eq false)
(user.userType -eq "Guest") -and (user.department -eq "Contoso")
(device.deviceOSType -eq "Windows") -and (device.deviceOwnership -eq "Company")
```

Key operators and properties:

- Comparison operators: `-eq`, `-ne`, `-ge`, `-gt`, `-le`, `-lt`
- Collection/string operators: `-in`, `-match`, `-startsWith`, `-endsWith`, `-contains`
- Multi-value properties: `(user.otherMails -contains "alias@contoso.com")`
- Common user properties: `department`, `jobTitle`, `city`, `country`, `userType`, `accountEnabled`, `manager` (via extension syntax)
- Common device properties: `deviceOSType`, `deviceOSVersion`, `deviceOwnership`, `deviceCategory`

Rules are case-sensitive for property names and use PowerShell-style property casing (`user.department`, not `user.Department`). String values are quoted; booleans are `true`/`false` unquoted in most rule contexts.

> ⚠️ **Watch out:** Rule evaluation is **case-insensitive** for string values in practice, but the property casing matters — writing `user.departmant` or invalid syntax makes the rule fail validation, and Entra tells you the rule is invalid rather than guessing.

## Assigning access with groups

Groups are the recommended way to grant access everywhere:

- **Applications (SaaS/enterprise apps):** Under an Enterprise Application, **Users and groups > Add user/group**, assign the group. Or set the app's user assignment requirement so only assigned groups can sign in.
- **Entra roles:** **Entra ID > Roles and administrators > role > Add assignments** — you can assign a role to a group (this is now standard; role-assignable groups must be created with the "Entra roles can be assigned to the group" flag).
- **Azure RBAC:** In the Azure portal, **Access control (IAM) > Add role assignment** on a subscription, resource group, or resource — grant the role to a security group. Members inherit the permission.
- **Licenses:** **Entra ID > Billing > Licenses > product > Licensed groups** — assign the license to a group; members receive it automatically, including new joiners in dynamic groups.

> 📌 **Exam note:** Group-based license assignment requires the users to have a **usage location** (Entra inherits it from the user, or you set the tenant default). New members added to a licensed group get licensed automatically — no per-user work.

## Group owners

Each group has one or more **owners** (set under **Group > Owners > Add owners**). Owners can:

- Edit group properties and membership (for assigned groups),
- Approve or deny join requests if the group is self-service joinable,
- Delete the group (an owner can delete their own group).

Ownership is not membership — an owner is not automatically a member. Adding owners lets you delegate group administration without granting admins extra roles.

## Self-service group management

Under **Entra ID > Groups > General** you configure tenant-wide group settings:

- **Self Service Group Management**: users can create Microsoft 365 groups and security groups (per-group toggles: "Users can create Microsoft 365 groups", "Users can create security groups", "Users who can manage security groups").
- Per group: **Membership kind > Configured** lets users request to join a group; owners approve requests under **Group > Pending members**.
- Users can create and manage their own groups from **My Groups** (https://mygroups.microsoft.com), including requesting membership in groups that allow it.

> ⚠️ **Watch out:** Dynamic groups can never have manual members, join requests, or owners approving members — those controls are disabled. If a question requires "users must request to join", the group must be **assigned** membership with join approval configured.

## Managing groups day-to-day

Useful operations you should be able to name or run:

```azurecli
# List groups and their membership counts
az ad group list --query "[].{name:displayName, id:id}" -o table
az ad group show --group "Finance-App-Access" --query id

# Delete a group (members lose access — check dependencies first!)
az ad group delete --group "Finance-App-Access"
```

Deleting a group removes all access granted through it. There is **no recycle bin restore for deleted groups via the portal UI** in Entra ID — deleted Microsoft 365 groups can be restored for 30 days (they're backed by a mailbox), but deleted security groups are gone immediately.

## Key takeaways

- Security groups grant access; Microsoft 365 groups provision collaboration (mailbox, Teams, SharePoint). Match the scenario to the group type.
- Membership types: **assigned**, **dynamic user**, **dynamic device** (security groups only for devices).
- Dynamic rules use syntax like `(user.department -eq "Sales") -and (user.country -eq "US")` with operators `-eq`, `-in`, `-match`, `-startsWith`.
- Dynamic membership requires **Entra ID P1**; manual membership editing is disabled for dynamic groups.
- Groups are the recommended way to assign app access, Entra roles, Azure RBAC, and licenses.
- Group owners manage membership and approvals but are not members by default; self-service join requires assigned membership.
- Deleting a group revokes its access immediately; security groups are not restorable.

## Hands-on challenge

1. In https://entra.microsoft.com create a security group **Sales-US** with **Assigned** membership and add yourself as owner.
2. Set your own user's `department` to `Sales` and `country` to `United States` under **Users > your user > Edit properties > Job info**.
3. Edit the group's membership type to **Dynamic user** and set the rule `(user.department -eq "Sales") -and (user.country -eq "United States")`. After a few minutes, check **Dynamic membership members** — your user should appear without being manually added.
4. Try to manually add a second user to the dynamic group and observe that manual editing is disabled.
5. Create a Microsoft 365 group **Marketing-Team** and confirm it appears with a mailbox/Teams option — note the difference in what gets provisioned.
6. Clean up: delete both groups.
