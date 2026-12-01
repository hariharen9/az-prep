---
title: "External Users and B2B Collaboration"
description: "Invite guest users, understand the B2B process and guest access levels, and clean up inactive guests with access reviews."
order: 7
duration: 15
objectives:
  - "Invite guest users and describe the B2B collaboration process"
  - "Configure guest access levels and redemption settings"
  - "Bulk-invite guests with CSV"
  - "Use access reviews to audit and remove inactive guests"
examTopics:
  - "AZ-104: Manage Microsoft Entra users and groups"
---

Collaboration with partners, vendors, and contractors happens through **Microsoft Entra B2B collaboration**: external users are invited into your tenant as **guests**, authenticate with their **own** credentials (from their home tenant, Google, Facebook, or an email one-time passcode), and access only the resources you share. No passwords to manage on your side, no synced accounts.

## The B2B invitation process

The flow, end to end:

1. **Invite** — an admin (or a user with invite rights) sends an invitation to the guest's email address.
2. **Redeem** — the guest clicks the link, authenticates with their identity (home Entra tenant, Microsoft account, Google, email OTP, or SAML/WS-Fed federation), and accepts the **consent/privacy terms**.
3. **Object created** — a user object of type `Guest` is created in your directory; the actual credentials stay with the guest's identity provider.
4. **Access** — the guest reaches whatever you shared: a group, an app assigned to them, a Teams channel, a SharePoint site, or Azure resources (if RBAC granted).

Where to invite from the portal:

- **Entra ID > Users > New user > Invite external user** — direct invitation with name, email, optional groups/roles, and a personal message.
- From a **group**: **Groups > <group> > Members > Add members** — invite straight into the group.
- From an **application**: **Enterprise applications > <app> > Users and groups** — invite and assign in one step.

CLI and PowerShell:

```azurecli
# Send a B2B invitation via Microsoft Graph
az rest --method post --url "https://graph.microsoft.com/v1.0/invitations" \
  --body '{"invitedUserEmailAddress":"partner@fabrikam.com","inviteRedirectUrl":"https://myapps.microsoft.com","sendInvitationMessage":true}'
```

```powershell
New-MgInvitation -InvitedUserEmailAddress "partner@fabrikam.com" `
  -InvitedUserDisplayName "Fabrikam Partner" `
  -InviteRedirectUrl "https://myapps.microsoft.com" `
  -SendInvitationMessage
```

> 💡 **Tip:** Guests appear in **Entra ID > Users** with **User type = Guest** and are identified by the external tenant in their identity column. `az ad user list --query "[?userType=='Guest']"` lists them all from the CLI.

## Guest access levels

Configured at **Entra ID > External identities > External collaboration settings** (covered in the settings lesson — recall the exam-relevant options):

| Level | What guests can see |
|---|---|
| **Same as members** | Full directory browsing like any member user |
| **Limited access** (default) | Properties and memberships of other users/groups — but not full directory browse |
| **Restricted** | Only their own profile; cannot see any other directory objects |

Guests' ability to *invite other guests* is also controlled there (default: **guests can invite**, tied to the "Anyone in the organization can invite guest users" toggle).

## Redemption and sign-in options

Under **External identities > All identity providers**, you configure how guests authenticate:

- **Microsoft Entra ID** (home tenant) and **Microsoft accounts** — enabled by default.
- **Email one-time passcode (OTP)** — guests without any Microsoft identity receive a code by email each sign-in; enabled by default in most tenants.
- **Google** and **Facebook** federation — for consumer identities.
- **SAML/WS-Fed identity provider federation** — direct federation with a partner's IdP.

The **invitation redemption experience** can be upgraded (or reverted) per-tenant under **External identities > Configure external collaboration settings > Manage** the redemption settings; guests who were invited with the old experience get a one-time prompt to update. The redemption endpoint is https://login.microsoftonline.com/redeem.

## Bulk inviting guests

For onboarding many partners: **Entra ID > Users > Bulk operations > Bulk invite**. Download the CSV template with columns like *Invited user email address*, *Display name*, *Invite redirect URL*, fill it in, and upload. Each row produces an invitation; the results file shows per-row status. Guests are not created until each one redeems their invitation.

> ⚠️ **Watch out:** A bulk-invited user object exists as *pending* (invitation not redeemed). If a partner says "I never got access", first check whether the **invitation was redeemed** — the user object will show as not yet redeemed, and the fix is to **resend the invitation**, not to recreate the account.

## Access reviews

**Access reviews** (Microsoft Entra ID Governance) let you regularly re-certify access: e.g., "every quarter, group owners confirm which guests still need membership in the Vendor group — remove everyone else."

Configuration shape (requires P2 for creators/reviewers of guest reviews):

1. **Entra ID > Identity Governance > Access reviews > New access review**.
2. Choose **what to review**: teams/groups (members or guest users only) or apps.
3. Choose **who reviews**: selected users, group owners, or **self-review** (guests review their own need).
4. Set **scope**: *Guest users only* is the classic guest-cleanup pattern.
5. Set recurrence (e.g., quarterly), duration, and **auto-apply results**: "Remove access" at review end.

If a reviewer takes no action, configure no-response behavior (remove access, keep, or get recommendations). Completed reviews provide an audit trail of who approved what.

## Cleaning up inactive guests

Besides access reviews, you can find stale guests with:

- **Sign-in logs / Workbooks**: guests with no sign-ins in N days (Entra ID > Monitoring > Sign-in logs, filter by user type).
- **Insights & reporting** under Identity Governance: guest activity insights.
- **Bulk operations**: select inactive guests under **Users** and run **Bulk delete**.

Recommended pattern for a tidy tenant: quarterly access review scoped to *guest users only* with auto-remove, plus a sign-in-log report as a backstop. Removed guests keep their home-tenant identity, so re-inviting them later is a fresh invitation — nothing to migrate.

> 📌 **Exam note:** "Periodically verify that guest users still require access and automatically remove those who don't" → **access review** of groups scoped to *Guest users only*, with auto-apply of results. "Clean up" alone may just mean bulk delete of inactive guests.

## Key takeaways

- B2B collaboration creates a `Guest` user object in your tenant while the guest keeps authenticating with their **own** identity provider — you never manage their credentials.
- Guests are invited from **Users > New user > Invite external user**, from groups, or from apps; bulk invites use a CSV template under **Bulk operations > Bulk invite**.
- Guest access levels: **same as members / limited (default) / restricted**, set in External collaboration settings.
- Identity providers for redemption include home Entra tenants, Microsoft accounts, **email one-time passcode**, Google, Facebook, and SAML/WS-Fed federation.
- Unredeemed invitations show as pending users — the fix is to **resend the invitation**.
- **Access reviews** scoped to *Guest users only* with auto-apply remove stale guests on a schedule (P2 feature).
- External collaboration settings also decide who may invite guests and whether guests can see directory content.

## Hands-on challenge

1. In https://entra.microsoft.com go to **Entra ID > Users > New user > Invite external user**. Invite a partner address you control (e.g., a second Outlook/Hotmail account), set User type **Guest**, and send.
2. Confirm the user appears under **All users** with type **Guest** and invitation state **Pending acceptance**.
3. From the guest mailbox, open the invitation email and click **Accept invitation**. Complete redemption with an email one-time passcode if prompted.
4. Refresh **All users** and confirm the guest's invitation state is now **Accepted** and their identity shows their external source.
5. Create a security group **Vendors** and add the guest. Then open **Entra ID > Identity Governance > Access reviews** and start configuring a review scoped to *Guest users only* on that group with self-review — note what license (P2) is requested, and stop there if you don't have it.
6. Clean up: delete the guest user (or leave it for the next module's exercises on guest permissions).
