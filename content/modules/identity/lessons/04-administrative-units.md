---
title: "Administrative Units"
description: "Delegate role administration over subsets of users, groups and devices using administrative units, including restricted management."
order: 4
duration: 12
objectives:
  - "Explain what administrative units are and when to use them"
  - "Scope Entra roles to administrative units"
  - "Create and manage admin units in the portal and CLI"
  - "Use restricted management administrative units"
  - "Contrast administrative units with Azure management groups"
examTopics:
  - "AZ-104: Manage Microsoft Entra users and groups"
---

Large organizations rarely want every IT admin to be a Global Administrator of the whole tenant. **Administrative units (AUs)** let you restrict Entra role permissions to a subset of users, groups, or devices — for example, giving a regional support team the Password Administrator role over only their own region's users.

## What an administrative unit is

An administrative unit is a container within a tenant. You place **users, groups, or devices** inside it, then assign **Entra roles scoped to that AU**. A user assigned the Helpdesk Administrator role over the "Sydney" AU can manage only the users in that AU — they see nothing outside it.

Key facts:

- AUs are a **premium feature**: managing AUs requires an Entra ID P1 license for the AU admins and affected users (licensing is enforced for AU-based role assignments).
- Roles assigned at AU scope are a **subset** of tenant-wide assignments — permissions stop at the AU boundary.
- The roles you can assign at AU scope are limited to a supported set: **User Administrator, Helpdesk Administrator, Password Administrator, Groups Administrator, Intune Administrator, Authentication Administrator, Cloud Device Administrator, License Administrator, Teams Administrator, and several others**. Not all roles are AU-scopable (for example, Global Administrator obviously is not).
- You can also use **role-assignable groups** inside AUs to reduce the number of individual assignments.

## Use cases

| Scenario | AU answer |
|---|---|
| Regional IT delegation | One AU per region/campus; assign Helpdesk Administrator + User Administrator scoped to each |
| Departmental self-service | AU per department; department leads get Groups Administrator within it |
| Restricting helpdesk password resets | Password Administrator over the AU containing only support-managed users |
| Protecting exec accounts | Restricted management AU (below) |
| Device management by site | AU containing site devices; Intune Administrator scoped to it |

AUs are the Entra ID analog of AD DS OUs — a way to delegate administration over a subset of objects. But AUs carry **no Group Policy**; they only scope role assignments.

> 📌 **Exam note:** The exam often frames AUs as "the IT staff in each branch should only manage users in their own branch." The answer is: create AUs per branch and assign the appropriate Entra role scoped to each AU — not role-assignable groups, not management groups.

## Creating and populating an AU

Portal: **Entra ID > Administrative units > New administrative unit**. Give it a name, description, and optionally **add role assignments and members at creation time**. Membership can be **assigned** (you add users/groups/devices manually) or **dynamic** (a rule, like dynamic groups).

```azurecli
# Create an AU
az rest --method post --url "https://graph.microsoft.com/v1.0/administrativeUnits" \
  --body '{"displayName":"Sydney","description":"Sydney branch staff"}'

# List AUs
az rest --method get --url "https://graph.microsoft.com/v1.0/administrativeUnits"
```

```powershell
# Microsoft Graph PowerShell
New-MgDirectoryAdministrativeUnit -DisplayName "Sydney" -Description "Sydney branch staff"
Get-MgDirectoryAdministrativeUnit

# Add a member and a scoped role assignment
$au = Get-MgDirectoryAdministrativeUnit -Filter "displayName eq 'Sydney'"
New-MgDirectoryAdministrativeUnitMember -AdministrativeUnitId $au.Id -DirectoryObjectId <userOrGroupId>
```

Users, groups, and devices can belong to **multiple AUs**. Removing a user from an AU doesn't delete the user — it just removes them from that AU's role scope.

## Assigning roles scoped to an AU

Two equivalent paths:

1. From the AU: **Entra ID > Administrative units > <AU> > Roles and administrators > Add assignments** → choose role (e.g., Helpdesk Administrator) → choose assignee (user or group).
2. From the role: **Entra ID > Roles and administrators > Helpdesk Administrator > + Add assignments**, then scope to the AU under "Assignments scoping".

The scoped admin then experiences Entra admin center filtered to their AU: under **Users** they see only AU members, and their actions (reset password, block sign-in, edit properties) succeed only for those users.

> ⚠️ **Watch out:** AU-scoped permissions apply to the **directory objects** in the AU. An AU admin with User Administrator scope can manage user attributes and group memberships of AU members, but this does **not** grant any Azure subscription RBAC. AUs and Azure resource permissions are entirely separate systems.

## Restricted management administrative units

A **restricted management administrative unit** is a hardened AU. Objects inside it can be modified **only** by admins whose role assignment is scoped to that specific AU (or tenant-wide privileged roles like Global Administrator and Privileged Role Administrator).

Why it matters: by default, a tenant-wide User Administrator can edit *any* user. If you put the CEO's account in a normal AU, that User Administrator can still change the CEO's properties. In a **restricted** AU, the tenant-wide User Administrator loses the ability to modify those accounts — only the AU-scoped admins (and Global Admin / PRA) retain it.

- Portal: on the **New administrative unit** page (or an existing AU), toggle **Restricted management**.
- API: `"isMemberManagementRestricted": true` on the AU resource.

Use it for executive accounts, break-glass accounts, and other high-value identities that only a named team should touch.

> 💡 **Tip:** Restricted management applies to role permissions over the objects, not to sign-in or MFA policy. If the requirement is "only these admins can modify these accounts", restricted management AU is the answer; if it's "these accounts require MFA", that's Conditional Access.

## Administrative units vs. Azure management groups

A common confusion — these operate in completely different layers:

| | Administrative unit | Management group |
|---|---|---|
| Scope | Identity objects: users, groups, devices (directory-level) | Azure subscriptions (resource hierarchy) |
| Purpose | Delegate Entra roles over object subsets | Organize subscriptions for Azure Policy, RBAC inheritance, and cost rollup |
| Where managed | Microsoft Entra admin center | Azure portal — Management groups |
| Roles involved | Entra directory roles (User Admin, Helpdesk Admin…) | Azure RBAC roles (Owner, Contributor…) |
| Affects | Who can manage directory objects | Policy/compliance and access across subscriptions |

> 📌 **Exam note:** If the question involves **users/groups/devices and directory roles**, it's an administrative unit. If it involves **subscriptions, Azure Policy, or resource hierarchy**, it's a management group.

## Key takeaways

- Administrative units are containers for users, groups, and devices that scope **Entra role assignments** to a subset of the tenant.
- AU-scoped roles support only a subset of roles (User Administrator, Helpdesk Administrator, Password Administrator, Groups Administrator, etc.).
- AU membership can be assigned or dynamic; objects can be in multiple AUs; removing from an AU doesn't delete the object.
- AU admins manage only AU members — e.g., a Helpdesk Administrator scoped to "Sydney" resets passwords for Sydney users only.
- **Restricted management AUs** block tenant-wide role admins from modifying the contained objects; only AU-scoped (and Global Admin/Privileged Role Admin) assignments work.
- AUs delegate directory administration; Azure management groups organize subscriptions — different layers, never interchangeable.
- Managing AUs requires Entra ID P1 licensing for the admins involved.

## Hands-on challenge

1. In https://entra.microsoft.com, create two test users: `branch-manager@<yourdomain>.onmicrosoft.com` and `branch-staff@<yourdomain>.onmicrosoft.com`.
2. Go to **Entra ID > Administrative units > New administrative unit**. Name it **North Branch**, and toggle **Restricted management** on (to see the option), then create.
3. Open the AU > **Members** > Add members, and add `branch-staff`.
4. Go to the AU > **Roles and administrators** > Add assignments, and assign **User Administrator** to `branch-manager`.
5. Sign in as `branch-manager` (set a password first via **Reset password**), open **Entra ID > Users**, and confirm they can see and edit `branch-staff` but not your admin account (which sits outside the AU).
6. Toggle the AU to **Restricted management** if you skipped step 2, then verify that a *tenant-wide* assignment would no longer modify `branch-staff` (you can validate by reading the AU properties — don't risk locking your own admin out).
7. Clean up: remove role assignment, delete the AU, delete the test users.
