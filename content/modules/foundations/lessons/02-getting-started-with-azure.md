---
title: "Getting Started with Azure: Accounts, Portal, and Cloud Shell"
description: "Create a free account, tour the Azure portal, and start using Cloud Shell and the Azure mobile app."
order: 2
duration: 15
objectives:
  - "Create a free Azure account and explain what the free tier includes"
  - "Navigate the Azure portal: dashboard, global search, and resource blades"
  - "Open Cloud Shell and choose between Bash and PowerShell"
  - "Use the Azure mobile app for monitoring on the go"
  - "Know which support options exist and how to open a support request"
examTopics:
  - "Prerequisite knowledge"
---

## Creating your free Azure account

Anyone can create an Azure account in about five minutes at **https://azure.microsoft.com/free**. You will need:

1. **A Microsoft account** (an email such as an Outlook.com, Hotmail, or a new address you create — or a work/school account).
2. **A phone number** for identity verification.
3. **A credit or debit card** for identity verification only — Microsoft charges nothing unless you explicitly upgrade to pay-as-you-go.

What you get:

| Benefit | Details |
|---|---|
| **$200 credit** | Usable on *any* Azure service, valid for the **first 30 days** |
| **12 months of free services** | Popular services within monthly free limits, e.g. 750 hours of a B1s Linux VM, 5 GB storage, 250 GB SQL Database |
| **Always-free tier** | Over 55 services with permanent monthly allowances, e.g. Azure Functions 1M executions, Azure App Service 10 apps (F1 tier) |

> ⚠️ **Watch out:** The $200 credit expires after 30 days, but the 12-month free services and always-free allowances continue. "Free" services usually mean *free up to a monthly limit* — exceed the limit and usage starts billing. Always check the pricing page of a service before creating something you intend to leave running.

When you sign up, two things are created behind the scenes: an **Azure subscription** (the billing container — covered in the next lesson) and a **Microsoft Entra ID tenant** (the identity directory that holds your user account). A default subscription named something like *Azure subscription 1* appears in your account.

## The Azure portal tour

The portal at **https://portal.azure.com** is the graphical way to manage everything in Azure. Key pieces:

- **The header (top bar):** global **search** ("Type / to search") — the fastest way to find any service, resource, or setting. Search is every beginner's best friend: type "virtual machines" or the name of a resource you created and jump straight to it.
- **The services menu (☰ icon, top-left):** browse *all* services grouped by category (Compute, Networking, Storage, Databases...).
- **Blades:** each page is a full-height panel called a *blade*. Opening a resource (say, a storage account) opens a blade with its overview, plus a left-hand menu of settings (Networking, Access control, Tags...). Blades stack left-to-right; use breadcrumbs at the top to navigate back.
- **The dashboard:** the customizable home page of tiles. Click **Dashboard** in the top menu, then **Edit** to pin resources you care about — a VM's charts, cost data, service health — to your personal view. You can create multiple dashboards and share them with colleagues.
- **Cloud Shell icon:** a terminal prompt symbol in the header — more on it below.
- **Cost Management + Billing:** search for it to see your spend and set budget alerts early. Do this in week one, not month three.

> 💡 **Tip:** Everything you do in the portal can be automated. Most blades have an **Export template** button (under *Automation*) that generates the JSON definition of what you configured — a great way to learn how resources look as code.

## Cloud Shell: a terminal in your browser

Click the terminal icon in the portal header and Azure opens **Cloud Shell** — a browser-based command-line environment running on a temporary container, with the Azure CLI and Azure PowerShell already installed and authenticated as you. First launch asks you to create a storage account to persist your files; that small cost (fractions of a cent, or free-tier eligible) keeps your scripts and settings between sessions.

| | **Bash** | **PowerShell** |
|---|---|---|
| Shell experience | Linux bash with Azure CLI (`az`) | PowerShell 7 with the Az module |
| Command style | `az group create ...` | `New-AzResourceGroup ...` |
| Best for | Linux admins, DevOps tooling, CI/CD scripts | Windows admins, object-pipeline scripting |
| Switching | Select **Bash** from the shell dropdown | Select **PowerShell** from the dropdown |

You can also reach Cloud Shell standalone at **https://shell.azure.com**, or from **Visual Studio Code** via the Azure Account extension. Because Cloud Shell authenticates automatically, it is the zero-setup way to practice the commands in this course.

> 💡 **Tip:** In Cloud Shell, files saved in your `clouddrive` folder (the mounted Azure file share) survive between sessions; everything else on the temporary container resets when your session ends. Keep scripts and downloaded keys in `clouddrive`.

## The Azure mobile app

The **Azure mobile app** (iOS and Android) lets you monitor and manage resources from your phone: view resource health, check metrics and alerts, restart a VM, run a read-only Azure CLI command in Azure Cloud Shell from the app, and receive push notifications for alert rules you've configured. You cannot create most complex resources from it — think of it as an operations and monitoring tool for on-call engineers rather than a build tool.

## Support options

Knowing where to get help is a real skill:

- **Self-service documentation:** learn.microsoft.com/azure holds every product doc, plus **Azure Quickstart Templates** (github.com/Azure/azure-quickstart-templates) and Microsoft Learn training paths — free, and aligned to AZ-104.
- **Community support:** Microsoft Q&A (learn.microsoft.com/answers) and Stack Overflow for free questions.
- **Azure Service Health:** in the portal, search **Service Health** to see Azure-side outages and planned maintenance affecting your services — check here before assuming *your* configuration is broken.
- **Azure support plans:**
  - **Basic** — included with every subscription: billing and subscription management support only, no technical help.
  - **Developer** — lowest paid tier, business-hours technical response.
  - **Standard / Professional Direct / Premier** — progressively faster 24/7 responses, higher severity limits, and (on Premier) a Technical Account Manager.
- **Opening a support request:** portal → search **Help + support** → **Create a support request**. Choose the issue type (technical vs billing vs subscription), describe it, and pick a severity. Billing and subscription-management requests are free on every plan.

> 📌 **Exam note:** Know that **Basic support includes billing and subscription support but no technical support**, and that **Service Health** is where Azure communicates outages and planned maintenance *for your resources*. Both are frequent AZ-104 distractor pairs.

## Key takeaways

- A free account at azure.microsoft.com/free gives $200 credit for 30 days, 12 months of limited free services, and always-free allowances; a card is needed for identity verification, not charging.
- Signing up creates two objects: an Azure subscription (billing) and a Microsoft Entra ID tenant (identity).
- The portal (portal.azure.com) is built from stacked blades; global search is the fastest navigation, and dashboards let you pin the tiles you monitor daily.
- Cloud Shell is a browser terminal with Azure CLI and Azure PowerShell pre-installed and authenticated; Bash and PowerShell are switchable from the same shell dropdown, and `clouddrive` persists files.
- The Azure mobile app is for monitoring, alerts, quick actions, and read-only CLI on the go — not heavy resource creation.
- Basic support covers billing and subscription issues only; technical support requires a paid plan. Check **Service Health** for Azure-side outages.
- Use **Cost Management + Billing** to watch spend and set budget alerts from day one.

## Hands-on challenge

1. **Customize your dashboard:**
   - Sign in at `https://portal.azure.com` → select **Dashboard** in the top menu → **Edit** → **Add tiles** → search for **Service Health** and **Cost Management**, pin both, then click **Done**.
2. **Run your first Cloud Shell commands:**
   - Click the **terminal icon** in the portal header; if asked, create the Cloud Shell storage account (choose **Bash**).
   - Run these commands one at a time:
   ```bash
   az account show --output table
   az group create --name learn-demo-rg --location westeurope
   az group list --output table
   ```
   - `az account show` displays the subscription you're operating on; the second command creates a *resource group* (a logical container, explained next lesson) in West Europe; the third lists your groups. Then clean up to stay free:
   ```bash
   az group delete --name learn-demo-rg --yes --no-wait
   ```
