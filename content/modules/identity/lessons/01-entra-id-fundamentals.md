---
title: "Microsoft Entra ID Fundamentals"
description: "Understand tenants, directories, domains, and how Entra ID differs from on-premises Active Directory."
order: 1
duration: 15
objectives:
  - "Describe what a Microsoft Entra tenant and directory are"
  - "Compare Microsoft Entra ID with Active Directory Domain Services"
  - "Explain initial domains, custom domains, and tenant IDs"
  - "Create a new directory and configure tenant properties"
examTopics:
  - "AZ-104: Manage Microsoft Entra users and groups"
---

Before you can manage a single user, you need to understand the container that holds them: the **tenant**. In Microsoft Entra ID (formerly Azure Active Directory), every identity object lives inside a tenant — and every Azure subscription trusts exactly one tenant for identity. Master this lesson's concepts and the rest of the module falls into place.

## What is a tenant, and what is a directory?

A **Microsoft Entra tenant** is a dedicated, isolated instance of the Microsoft Entra ID service that your organization receives when it signs up for a Microsoft cloud service such as Azure, Microsoft 365, or Dynamics 365. One tenant = one organization's identity boundary.

A **directory** is the data inside that tenant: users, groups, service principals, managed identities, applications, and devices. In practice the terms are used almost interchangeably — when you see "directory" in documentation or on the exam, think "the tenant's identity store."

Every tenant has a globally unique **Tenant ID** — a GUID such as `72f988bf-86f1-41af-91ab-2d7cd011db47`. You can find it in the Microsoft Entra admin center under **Entra ID > Overview > Properties** (Tenant ID), or with:

```azurecli
az account show --query tenantId -o tsv
az ad signed-in-user show
```

You can have **multiple tenants** — for example, one for development and one for production. Resources in an Azure subscription always authenticate against the tenant the subscription is linked to; you can transfer a subscription between tenants if you own both.

> 💡 **Tip:** Use **Microsoft Entra admin center** at https://entra.microsoft.com for all identity work. The old Azure Active Directory blade in the Azure portal (portal.azure.com) still works in 2025, but Entra admin center is the current home for identity administration — and the exam portal paths reflect that.

## Microsoft Entra ID vs. Active Directory Domain Services

The single most confused comparison on AZ-104. AD DS (on-premises) and Entra ID (cloud) are different services with different designs — not the same product in two places.

| Aspect | Active Directory Domain Services (AD DS) | Microsoft Entra ID |
|---|---|---|
| Hosting | On-premises domain controllers you maintain | Microsoft-hosted cloud service, no servers to patch |
| Primary protocol | Kerberos + NTLM | HTTP/HTTPS protocols: SAML, WS-Federation, OpenID Connect (OAuth 2.0) |
| Objects | Users, groups, computers, OUs, GPOs | Users, groups, service principals, applications, devices |
| Structure | Hierarchical forest/tree/domain/OU | Flat structure; administrative units and groups for organization |
| Delegation model | Group Policy (GPO), OUs, fine-grained delegation | Roles (RBAC), Conditional Access, administrative units |
| Machine trust | Computers joined to domain authenticate via Kerberos | Devices **joined or registered** to Entra ID; trust via device objects |
| Authentication | Domain controller validates credentials | Entra ID validates credentials; MFA, Conditional Access, and risk-based protection built in |
| Query/API | LDAP, Win32 APIs | Graph API (REST), PowerShell (Microsoft.Graph / Az modules), Azure CLI |
| Network | Requires line of sight to domain controllers | Internet-reachable endpoints, geo-distributed |

Two integration models connect the worlds, and you should be able to name them:

1. **Password hash synchronization (PHS)** — the recommended and default option in Microsoft Entra Connect. A hash of each user's password hash is synced to Entra ID so users sign in with the same password in the cloud. Also enables leak-credential detection and home realm discovery, and is required for some features (e.g., leaked credentials reports).
2. **Pass-through authentication (PTA)** — passwords are validated against on-premises domain controllers via lightweight agents. No password hashes leave your network, but the agents must be online.
3. **Federation (AD FS)** — authentication is delegated entirely to an on-premises federation server. Highest complexity, now discouraged for new deployments.

> ⚠️ **Watch out:** Entra ID has **no Organizational Units and no Group Policy**. If an exam question asks how to apply different password policies or settings to different sets of users, the answer is never OUs/GPOs — think groups, administrative units, or Conditional Access.

## Initial domain and custom domains

Every new tenant automatically gets an **initial domain**: `<yourname>.onmicrosoft.com`. This name is permanent — you cannot change or delete it. Users created with only the initial domain get UPNs like `alice@contoso.onmicrosoft.com`.

Almost every organization adds **custom domain names**, e.g. `contoso.com`, so users sign in as `alice@contoso.com`. Adding a custom domain involves:

1. In https://entra.microsoft.com go to **Entra ID > Settings > Domain names > Add custom domain**.
2. Add the DNS **TXT (MS=MSxxxxxx)** verification record at your registrar.
3. Select **Verify**.

Each tenant can own up to 900 managed domain names, and a custom domain can only be verified by one tenant at a time. A domain can also be made **primary** — the default domain preselected when you create new users.

> 📌 **Exam note:** Know that the initial `.onmicrosoft.com` domain cannot be renamed, and that verifying a custom domain requires a TXT record. Scenario questions frequently pair "users must sign in with their corporate email addresses" with the answer "add and verify a custom domain."

## Creating a new directory

You can create an additional tenant from the Azure portal:

1. Sign in to https://portal.azure.com.
2. Search for **Microsoft Entra ID** and select **Manage tenants**.
3. Select **Create**, choose **Microsoft Entra ID** (workforce tenant type).
4. Provide organization name, initial domain name, and country/region. Country cannot be changed later.
5. Select **Review + Create**.

Creation takes about a minute; you become the **Global Administrator** of the new tenant because your account is added as an external member user.

Tenant type matters: a **workforce tenant** holds employees and is what AZ-104 focuses on. An **external tenant** is used for customer identity (CIAM) scenarios — out of scope for this exam.

## Tenant properties

Under **Entra ID > Overview > Properties** you configure tenant-wide properties:

- **Name and initial domain** (read-only for the initial domain).
- **Technical contact** — the email address notified about service issues.
- **Global contact**.
- **Privacy profile URL and Privacy contact** — surfaced to users at sign-in and in org information; required in some regions.

On the same Properties page you also find tenant-wide toggles such as **Default user role permissions** (link to user settings, covered in a later lesson), **Security defaults** toggle (covered in the MFA lesson), and access to the **Manage security defaults** setting.

> 💡 **Tip:** When asked to show which tenant you are operating in from the CLI, `az account show --query tenantId` is the fast answer. In PowerShell (Microsoft Graph SDK), use `Get-MgOrganization` or `(Get-MgContext).TenantId`.

## Key takeaways

- A tenant is the isolated instance of Microsoft Entra ID; the directory is its identity store; every tenant has a unique Tenant ID (GUID).
- Every tenant gets a permanent, unchangeable `<name>.onmicrosoft.com` initial domain; custom domains are added and verified via a TXT DNS record.
- Entra ID is not AD DS in the cloud: no OUs, no GPOs, no Kerberos; it uses a flat structure, REST/Graph APIs, and HTTP-based auth protocols.
- Hybrid auth options are password hash sync (recommended), pass-through authentication, and federation.
- Create new tenants from **Microsoft Entra ID > Manage tenants > Create**; choose workforce vs external tenant type.
- Tenant properties (technical contact, privacy profile) are managed under **Entra ID > Overview > Properties**.

## Hands-on challenge

Do this entirely in the free tier — no paid features needed:

1. Go to https://entra.microsoft.com and open **Entra ID > Overview**. Record your **Tenant ID** and **Primary domain**.
2. Open **Settings > Domain names**. Note the initial `.onmicrosoft.com` domain and that it is marked as the initial domain (renaming is not offered).
3. From the Azure portal (https://portal.azure.com), create a second tenant: **Microsoft Entra ID > Manage tenants > Create**, name it `sandbox-dev`, initial domain `sandbox-dev<random>.onmicrosoft.com`.
4. Switch to the new tenant's directory and confirm under **Overview > Properties** that you are listed as a member user with the Global Administrator role.
5. Run `az ad signed-in-user show` locally and identify the tenant ID in the output — confirm it matches step 1. Delete the sandbox tenant when finished to keep your environment clean.
