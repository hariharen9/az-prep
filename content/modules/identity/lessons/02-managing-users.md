---
title: "Managing Users"
description: "Create, configure, reset, delete and restore users in the portal, Azure CLI and PowerShell, including bulk operations."
order: 2
duration: 20
objectives:
  - "Create and manage users in the portal, Azure CLI, and PowerShell"
  - "Distinguish member and guest user types"
  - "Reset passwords and manage authentication methods"
  - "Delete, restore, and permanently delete users"
  - "Perform bulk create operations with CSV"
examTopics:
  - "AZ-104: Manage Microsoft Entra users and groups"
---

User management is the bread and butter of the AZ-104 identity domain. Expect at least one direct question on creating or restoring users, and expect the answer options to mix portal paths, CLI, and PowerShell — so learn all three.

## Anatomy of a user object

Open https://entra.microsoft.com and go to **Entra ID > Users > All users**, then select any user. The properties that matter for the exam:

| Property | Meaning | Notes |
|---|---|---|
| **User principal name (UPN)** | Sign-in name, e.g. `alice@contoso.com` | Must be globally unique in the tenant; can be changed later |
| **Display name** | Shown in the UI | Not unique |
| **Mail nickname** | Alias portion of the email | Defaults to the UPN prefix |
| **Usage location** | Country for license assignment | **Required before assigning a license** |
| **User type** | `Member` or `Guest` | Members = internal; Guests = B2B external |
| **Job info / Contact info** | Title, department, manager, phone | Manager assignment enables org chart and approval chains (e.g., SSPR) |
| **Identities** | Local account (initial domain UPN) or external identities for guests | |
| **Groups and roles** | Group memberships and Entra role assignments | |

> ⚠️ **Watch out:** You cannot assign a Microsoft 365 license to a user without a **usage location** set. Exam scenario questions love pairing "assign licenses to 500 new users" with the trap of forgetting usage location.

## Creating a user in the portal

1. Go to **Entra ID > Users > New user > Create new user**.
2. Fill in **Identity basics**: user principal name (choose the domain from the dropdown — custom or initial), display name, and optionally password.
3. If you let Entra auto-generate the password, you must copy it immediately — it is shown once and the user is forced to change it at first sign-in.
4. Set **Properties** (usage location, job info) and **Assignments** (groups and roles) in the same wizard.
5. Select **Review + create**.

## Creating users with Azure CLI

```azurecli
# Create a user with a fixed password
az ad user create \
  --display-name "Alice Smith" \
  --user-principal-name alice@contoso.com \
  --password "P@ssw0rd-ChangeMe!" \
  --force-change-password-next-sign-in true \
  --job-title "Finance Analyst" \
  --department "Finance"

# List users, find a user by UPN
az ad user list --query "[].{upn:userPrincipalName, id:id}" -o table
az ad user show --id alice@contoso.com

# Update and delete
az ad user update --id alice@contoso.com --job-title "Senior Analyst"
az ad user delete --id alice@contoso.com
```

## Creating users with PowerShell

The AZ-104 exam targets two PowerShell surfaces: the **Az module** (`New-AzADUser`) and the **Microsoft Graph SDK** (`New-MgUser`). Both appear in practice questions; know the Graph one for license scenarios.

```powershell
# Az module (Azure PowerShell)
$pw = ConvertTo-SecureString "P@ssw0rd-ChangeMe!" -AsPlainText -Force
New-AzADUser -DisplayName "Bob Jones" `
  -UserPrincipalName "bob@contoso.com" `
  -MailNickname "bob" `
  -Password $pw `
  -AccountEnabled $true

# Microsoft Graph PowerShell SDK
New-MgUser -DisplayName "Bob Jones" `
  -UserPrincipalName "bob@contoso.com" `
  -MailNickname "bob" `
  -UsageLocation "US" `
  -AccountEnabled `
  -PasswordProfile @{ Password = "P@ssw0rd-ChangeMe!"; ForceChangePasswordNextSignIn = $true }

# Assign a license (requires usage location!)
Set-MgUserLicense -UserId bob@contoso.com `
  -AddLicenses @{ SkuId = (Get-MgSubscribedSku | Where-Object SkuPartNumber -eq 'ENTERPRISEPACK').SkuId } `
  -RemoveLicenses @()
```

> 💡 **Tip:** `New-AzADUser` requires `-MailNickname`. If you forget it the command fails — a classic wrong-answer distractor in exam questions that omit a required parameter.

## Member vs. guest user types

| | Member | Guest |
|---|---|---|
| Source | Created in tenant, or synced from AD | Invited via B2B collaboration |
| User type value | `Member` | `Guest` (can be changed to `Member` after invite) |
| Typical sign-in | Corporate credentials | Own credentials from home tenant (or one-time passcode) |
| Default permissions | Reduced but more than guest | Highly restricted by default (see User settings lesson) |

The user type is just an attribute — you can flip a guest to a member under **Profile > Edit user type**, which usually grants them the default member permissions of the tenant.

## Passwords: reset and self-managed

To reset a user's password as an admin: select the user under **Entra ID > Users > All users**, then **Reset password**. A temporary password is generated (or you can supply one); the user must change it at next sign-in.

CLI and PowerShell equivalents:

```azurecli
az ad user update --id alice@contoso.com --password "New-Temp-Pass!" --force-change-password-next-sign-in true
```

```powershell
Set-AzADUser -UserPrincipalName alice@contoso.com -Password $pw -ForceChangePasswordNextSignIn $true
Update-MgUser -UserId alice@contoso.com -PasswordProfile @{ Password = "New-Temp-Pass!"; ForceChangePasswordNextSignIn = $true }
```

> 📌 **Exam note:** Administrators resetting a password do **not** need the user's old password. Users resetting their own password without it is exactly what SSPR (next lesson) is for.

## Delete, restore, and permanent deletion

Deleting a user is a soft delete: the user moves to the **Deleted users** view and is retained for **30 days**, during which it can be restored with all relationships (group memberships, etc.) intact.

- Portal: **Entra ID > Users > Deleted users** → select the user → **Restore user**. **Permanently delete** is also available here and is irreversible.
- CLI: `az ad user delete` soft-deletes; restore via Graph: `az rest --method post --url "https://graph.microsoft.com/v1.0/directory/deletedItems/<objectId>/restore"`. (`az ad user restore` is not available in current CLI — use Microsoft Graph.)
- Graph PowerShell: `Restore-MgDirectoryDeletedItem -DirectoryObjectId <id>`.

Once permanently deleted (or after 30 days), the object ID is gone forever. If a user was recreated with the same UPN after deletion, the old object cannot be restored into that identity.

## Bulk operations

For onboarding dozens or thousands of users, use **bulk create**:

1. **Entra ID > Users > Bulk operations > Bulk create**.
2. **Download the CSV template**, fill it in (UPN, display name, initial password, usage location, etc.).
3. **Upload** the CSV. Entra validates each row and shows a per-row success/failure summary; download the results file to see any errors.
4. Bulk operations run asynchronously — close the browser is fine, results are available later.

Available bulk operations: **Bulk create**, **Bulk invite** (for guests), **Bulk delete**, and **Bulk restore** (deleted users). Each has its own CSV template with fixed column names.

> 💡 **Tip:** The CSV template is strict — extra columns cause validation failures. Fill only the provided columns and keep the header row untouched.

## Searching and filtering users

Under **All users** you can:

- **Search** by name, UPN, or object ID (supports wildcards in some fields).
- **Add filter**: filter by user type, department, job title, sync status (cloud vs synced from AD), and more.
- Use **Add column** to surface properties like usage location.

CLI quick searches:

```azurecli
az ad user list --filter "startsWith(displayName,'A')" --query "[].userPrincipalName" -o tsv
az ad user list --query "length([])"   # count users
```

## Key takeaways

- Users are managed at **Entra ID > Users** in https://entra.microsoft.com, or via `az ad user create` / `New-AzADUser` / `New-MgUser`.
- The UPN is the sign-in identity and must be unique; the initial password is shown once and changed at first sign-in.
- **Usage location is required before license assignment** — a frequent exam trap.
- Deleted users are retained for 30 days in **Deleted users** and can be restored; permanent deletion is irreversible.
- Bulk create/invite/delete/restore use downloadable CSV templates and run asynchronously.
- Admin password resets do not require the old password; users change a temporary password at next sign-in.
- User type is `Member` or `Guest`; guest user type can be edited after invitation.

## Hands-on challenge

1. In https://entra.microsoft.com, create user `hr-user1@<yourdomain>.onmicrosoft.com` with display name "HR User One", usage location **United States**, and an auto-generated password. Copy the password.
2. Sign in at https://portal.azure.com as `hr-user1` and confirm you are forced to change the password. Sign out.
3. In a terminal, run `az ad user show --id hr-user1@<yourdomain>.onmicrosoft.com --query "{upn:userPrincipalName, type:userType, usage:usageLocation}"` and verify the values.
4. Update the user's job title with `az ad user update --id hr-user1@<yourdomain>.onmicrosoft.com --job-title "HR Specialist"`.
5. Delete the user in the portal, then go to **Users > Deleted users** and **Restore** it. Confirm the job title survived the restore.
6. Run **Bulk create** with the CSV template to add two users (`bulk-user1`, `bulk-user2`). Download the results file and confirm both rows succeeded, then delete them via **Bulk delete**.
