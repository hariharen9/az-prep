---
title: "User Settings and Device Settings"
description: "Configure external collaboration (guest invite) permissions, user settings for apps and admin consent, and device join settings."
order: 5
duration: 15
objectives:
  - "Configure external collaboration settings that govern guest invitations"
  - "Manage user settings for app registrations and admin consent"
  - "Describe device join types and their settings"
  - "Harden user settings for security"
examTopics:
  - "AZ-104: Manage Microsoft Entra users and groups"
---

Tenants have tenant-wide user settings that decide what ordinary users can do: whether they can invite guests, register applications, consent to permissions, and use LinkedIn features. These toggles are small, but AZ-104 tests them directly — especially the guest invitation settings.

## External collaboration settings (guest invitations)

Path: **https://entra.microsoft.com > Entra ID > External identities > External collaboration settings**. These settings control who in your organization can invite guest users, and what guests can do after they arrive:

| Setting | What it controls | Options |
|---|---|---|
| **Guest user access** | How much of the directory guests can see | 1) Guests have the same access as members; 2) Guests have limited access to properties and memberships (default); 3) Guests are restricted to their own directory objects only |
| **Guest invite settings** | Who can send invitations | Anyone in the org can invite guest users (including guests and non-admins) — or restrict to members, specific roles, or admins only |
| **Enable guest self-service sign-up** | Whether external users can join via user flows | On/off (off by default) |
| **Collaboration restrictions** | Which external domains can be invited | Allow invitations to any domain (default) / deny specified domains / allow only specified domains |

Restrictions combine: **deny-list** and **allow-list** cannot be used at the same time; an allow-list implicitly denies everything else. B2B direct federation and SAML/WS-Fed identity providers have separate deny-list support.

> 📌 **Exam note:** If a question says "guests must not be able to see other users in the directory", the answer is setting guest user access to **"Guest users have limited access"** (default) or **"restricted"** — not touching invite settings. If it says "only the IT team may invite guests", restrict **guest invite settings** to specific roles/admins.

## User settings in the tenant

Path: **Entra ID > Users > User settings**. The toggles here are tenant-wide (some locked by policy):

- **App registrations**: *Users can register applications* — on by default. Turning it off means only admins (Application Administrator, Cloud Application Administrator, etc.) can register apps. For most secure environments, disabling this is recommended hardening.
- **External users**: links to the external collaboration settings above (guest invite permissions live here).
- **Administrative units**: link to AU management.
- **Microsoft Entra admin center**: *Restrict access to Microsoft Entra administration center* — when on, non-administrators cannot open the Entra admin center at all (they can still use the Azure portal for their own resources unless also restricted).
- **LinkedIn account connections**: *Yes/No/Yes, group-specific* — controls whether users consent to link their work and LinkedIn accounts for profile data in Microsoft apps.
- **Sign-in and access**: manage tenant-wide controls such as requiring registration of security information.

> ⚠️ **Watch out:** "Users can register applications" being **enabled** is the default. Exam scenarios that demand least privilege ("developers must not be able to create service principals unmanaged") resolve by disabling that toggle or assigning the Application Developer role to specific users.

## Enterprise application consent settings

Related, but found elsewhere: **Entra ID > Enterprise applications > Consent and permissions**. Here you control:

- **User consent for applications**: *Allow user consent for apps* / *Allow user consent for apps from verified publishers, for selected permissions* (recommended) / *Do not allow user consent*.
- **Admin consent requests**: let users request admin approval for apps they need; designate reviewers.
- **Group owner consent**: whether group owners (e.g., Teams owners) can consent to apps accessing group data — recommended to keep off or limited to verified publishers.

Consent settings and the app-registration toggle are separate controls: users could register apps (User settings) but still be blocked from consenting to risky permissions (Consent and permissions).

## Device settings overview

Path: **Entra ID > Devices > Device settings** (covered in depth in the device module, but know the shape of it here):

| Setting | Purpose |
|---|---|
| **Users may join devices to Microsoft Entra** | Who can perform **Entra join** (default: All users) |
| **Users may register their devices with Microsoft Entra** | Who can perform **Entra register** (needed for BYOD and sign-in to mobile) |
| **Additional local administrators on Microsoft Entra joined devices** | Users/groups that become local admins on joined devices |
| **Require multifactor authentication to register or join devices with Microsoft Entra** | Force MFA during join/register (recommended On) |

### The three device join states

| | Microsoft Entra registered | Microsoft Entra joined | Hybrid Entra joined |
|---|---|---|---|
| Typical device | Personal / BYOD (Windows, iOS, Android) | Corporate, cloud-first Windows | Corporate, domain-joined + synced to Entra |
| Sign-in | Work account added to personal device | Entra credentials on the device | Domain credentials (UPN match to Entra) |
| Who initiates | User (Settings > Access work or school) | User during OOBE or Settings | Admin via Group Policy/Configuration Manager + sync |
| Management via | MDM (Intune) | Intune / GPO-dual | GPO + Intune co-management |

> 💡 **Tip:** Device settings only govern **who may join/register** and baseline options. The actual device posture (compliance, encryption, MDM enrollment) is Intune territory — out of scope for AZ-104 beyond a conceptual understanding.

## Configuring user settings for security

A sensible hardening pass for a new tenant:

1. Disable **Users can register applications** (or restrict via the Application Developer role for the few who need it).
2. Set **Users can consent to apps** to the verified-publishers option, or fully deny, and enable **admin consent requests** with named reviewers.
3. In **External identities > External collaboration settings**, restrict guest invites to members only and set guest access to limited.
4. Restrict access to the **Entra admin center** to administrators.
5. Enable **Require MFA to register or join devices** in Device settings.
6. Enable **Security defaults** (or Conditional Access, per the next lesson) for baseline MFA.

You can inspect related objects programmatically — for example, listing registered devices and their join state:

```azurecli
az ad device list --query "[].{name:displayName, os:operatingSystem, state:accountEnabled}" -o table
```

Each of these is a toggle you can demonstrate in the free tier — no premium license required for the core toggles.

## Key takeaways

- **External collaboration settings** (Entra ID > External identities) govern guest access levels, who can invite guests, and domain allow/deny lists.
- Guest access has three levels: same as member, limited (default), restricted to own directory objects.
- **Users > User settings** controls whether users can register applications, access the Entra admin center, and link LinkedIn accounts.
- **Consent and permissions** (Enterprise applications) controls user consent, admin consent requests, and group-owner consent — separate from app registration rights.
- Device settings decide who may **Entra join / Entra register** devices and whether MFA is required to do so.
- Device states: Entra registered (BYOD), Entra joined (cloud-first corporate), Hybrid Entra joined (domain-joined + sync).
- Disabling self-service app registration and unreviewed user consent are standard tenant hardening steps.

## Hands-on challenge

1. Open **Entra ID > Users > User settings**. Find the **Users can register applications** toggle and note it is On; leave it on for this exercise.
2. Go to **Entra ID > External identities > External collaboration settings**. Record the current guest user access level (should be "limited access") and the guest invite setting.
3. Change **Guest invite settings** to *Only users assigned to specific admin roles can invite guest users*, save, then change it back and save. Confirm you can see how the restriction would work.
4. Open **Entra ID > Devices > Device settings**. Confirm **Require MFA to register or join devices** is On; if not, turn it on.
5. Open **Entra ID > Enterprise applications > Consent and permissions**. Read the three user-consent options and confirm admin consent requests are configured (or note that they are off).
6. Optional: attempt `az ad app create --display-name test-app` — it should succeed because users can register apps. Delete the app afterwards with `az ad app delete --id <appId>`.
