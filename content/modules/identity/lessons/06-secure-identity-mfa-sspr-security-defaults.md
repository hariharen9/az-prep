---
title: "Securing Identity: MFA, SSPR and Security Defaults"
description: "Enable per-user MFA, configure self-service password reset, and compare security defaults with Conditional Access."
order: 6
duration: 20
objectives:
  - "Enable and manage per-user MFA in the Entra admin center"
  - "Configure SSPR: authentication methods, registration, and groups"
  - "Explain SSPR password policies for admins"
  - "Compare security defaults with Conditional Access"
examTopics:
  - "AZ-104: Manage Microsoft Entra users and groups"
---

Three mechanisms secure sign-ins in Entra ID at the administrator level: **security defaults** (free, one-click baseline), **Conditional Access** (policy engine, premium), and **per-user MFA** (legacy, still examinable). Add **self-service password reset (SSPR)** and you have the complete AZ-104 identity-protection toolkit.

## Security defaults vs Conditional Access

| | Security defaults | Conditional Access |
|---|---|---|
| License | Free | Microsoft Entra ID P1 |
| Configuration | One toggle, prebuilt policies | Fully custom policies (if/then rules) |
| What it enforces | MFA registration for all users; MFA for admins; block legacy authentication; users + MFA for portal access | Granular: by user/group, app, location, device, risk level |
| Exclusions | Admins excluded from MFA are prompted to register in 14 days | Explicit exclude groups/users |
| Best for | Small orgs, pilots, quick protection | Anything with P1 — replace security defaults |

Security defaults are toggled at **Entra ID > Overview > Properties > Manage security defaults** — set to **Enabled**, or **Disabled** if you are adopting Conditional Access. They are mutually exclusive: enabling Conditional Access policies requires disabling security defaults, and vice versa.

> 📌 **Exam note:** If the scenario says "no budget for P1, need baseline MFA and legacy auth blocked" → **security defaults**. If it says "require MFA only for users in the Finance group when signing in from outside the corporate network" → **Conditional Access**. The word "only" or any condition usually signals Conditional Access.

## Per-user MFA (the legacy method)

Path: **https://entra.microsoft.com > Entra ID > Users > Per-user MFA**. This opens the classic MFA portal where you:

1. Select users (checkboxes, multi-select supported).
2. **Enable** — the user is prompted to register MFA at next sign-in.
3. **Enforce** — switches the user's state to *enforced*, requiring MFA at every sign-in (after registration grace).
4. **Disable** — removes per-user MFA.

Per-user MFA is superseded by Conditional Access and security defaults and should be avoided for new deployments, but you must recognize it: it is configured **per user** (or in bulk via the list), not via group policy.

> ⚠️ **Watch out:** Per-user MFA and Conditional Access interact badly. If a user is MFA-enabled per-user, a Conditional Access "grant MFA" policy is redundant for them, and the per-user state can cause unexpected challenges. When adopting CA, disable per-user MFA states.

## Self-service password reset (SSPR)

SSPR lets users reset their own password without a helpdesk call, after verifying their identity with a second factor. Configure it at **Entra ID > Protection > Password reset**.

### The configuration pieces

1. **Properties** — who gets SSPR:
   - *None* — disabled.
   - *Selected* — only members of a chosen **security group** (one group only; nested groups not supported for SSPR scoping) get SSPR.
   - *All* — every user in the tenant.
2. **Authentication methods** — how many methods users must have registered (reset requires the number you set, default **1**, recommended **2**) and which methods are allowed:
   - Mobile app notification (Microsoft Authenticator push)
   - Mobile app code (TOTP)
   - Email (external address)
   - Mobile phone (SMS/call)
   - Office phone
   - Security questions (only for **non-admin** accounts; you configure how many to register and to solve)
3. **Registration** — whether users are prompted to register at next sign-in (*Require users to register when signing in*, recommended On) and the number of days before users are asked to reconfirm their methods (default 180).
4. **Notifications** — notify users on password resets, and notify other admins when an admin resets their own password.
5. **Customization** — custom helpdesk link, custom sign-in page branding, and which contact method appears first.

Users register and manage methods at https://aka.ms/ssprsetup (or **Security info** at https://mysignins.microsoft.com/security-info). The self-reset page is https://aka.ms/sspr.

### Admin password policies under SSPR

Admin accounts get stricter rules — this is a favorite exam detail:

| | Regular users | Administrators |
|---|---|---|
| Two-gate verification (2 methods) | Configurable (1 or 2) | **Always required** — two gates, cannot be reduced |
| Security questions | Allowed | **Not allowed** |
| Reset from managed devices on a trusted network | Allowed (one gate) | **Not allowed** — always two gates |
| Methods available | Email, phone, Authenticator, security questions, office phone | Authenticator notification/code, email, mobile phone, office phone |

> 📌 **Exam note:** "Administrators must provide two methods and cannot use security questions" — memorize it. Also remember SSPR in *Selected* mode requires exactly one group, and that group **cannot** be a Microsoft 365 group for this purpose — use a security group (M365 groups actually do work as of recent updates, but the classic exam answer and best practice is a security group).

### Combining SSPR with password writeback

For hybrid tenants, **password writeback** (Entra Connect / Cloud Sync component) pushes SSPR-changed passwords back to on-premises AD DS — requires P1. Without it, users who change passwords via SSPR still sign in on-prem with the old one. Writeback is enabled in the Entra Connect wizard or Cloud Sync agent.

## Password policies in Entra ID

Default cloud password policy: minimum 8 characters, 3 of 4 categories (lower, upper, digit, symbol), and users must change passwords every 90 days only if configured (default: passwords don't expire for cloud-only tenants). Custom banned-password lists and smart lockout live under **Protection > Authentication methods / Password Protection** (custom banned passwords needs P1).

## Testing and reporting

- SSPR has a **test** experience: under **Password reset > Properties** you can verify your own configuration, or use the https://aka.ms/sspr portal with a test user.
- **Entra ID > Users > Password reset** reports show registrations and resets per method — useful for proving rollout coverage.
- Authentication methods can also be centrally **locked down** under **Protection > Authentication methods > Policies** (a newer admin experience replacing legacy per-user method settings) — for AZ-104, know it exists and that Authenticator registration campaigns can nudge users.

Scripting the tenant's sign-in security state is handy for audits — for example, confirming whether security defaults are enabled via Microsoft Graph:

```azurecli
az rest --method get \
  --url "https://graph.microsoft.com/v1.0/policies/identitySecurityDefaultsEnforcementPolicy" \
  --query isEnabled
```

## Key takeaways

- Security defaults (free) give baseline MFA + legacy auth blocking; Conditional Access (P1) replaces them with granular policies; the two are mutually exclusive.
- Per-user MFA is the legacy per-account switch at **Users > Per-user MFA** (Enable → Enforce → Disable); prefer CA/security defaults.
- SSPR scope: **None / Selected (one security group) / All**; recommended 2 authentication methods to reset.
- Users register methods at https://aka.ms/ssprsetup and reset at https://aka.ms/sspr.
- Admins under SSPR always need **two verification gates** and can never use security questions.
- Registration prompt at sign-in and 180-day reconfirmation are the standard SSPR registration settings.
- In hybrid tenants, **password writeback** is required so SSPR changes reach on-premises AD.

## Hands-on challenge

1. Open **Entra ID > Overview > Properties** and note whether **Security defaults** are enabled. If disabled, enable them, sign out, and sign in — observe the MFA registration prompt.
2. Go to **Entra ID > Users > Per-user MFA**. Select your test user and choose **Enable**. Confirm the user's MFA status changes to *Enabled*.
3. Create a security group **SSPR-Pilot** under **Groups** and add your test user.
4. Open **Entra ID > Protection > Password reset**:
   - Properties: SSPR = **Selected**, group = **SSPR-Pilot**.
   - Authentication methods: require **2** to reset, allow Email and Mobile phone.
   - Registration: enable *Require users to register when signing in*, reconfirm every 180 days.
5. Sign in as the test user at https://aka.ms/ssprsetup and register two methods.
6. Sign out, go to https://aka.ms/sspr, and complete a self-service password reset using the registered methods.
7. Verify under **Password reset > Reports** that the reset appears. Clean up: set SSPR back to *None*, remove the group, disable per-user MFA.
