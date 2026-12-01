---
title: "Azure Services Overview and Your AZ-104 Exam Roadmap"
description: "A guided tour of Azure's main service families, the AZ-104 exam domains with weights, and a realistic 6–8 week study plan."
order: 6
duration: 15
objectives:
  - "Identify Azure's main service families and one flagship service in each"
  - "Match everyday admin tasks to the right service family"
  - "List the AZ-104 exam domains and their approximate weights"
  - "Follow a realistic 6–8 week beginner study plan"
examTopics:
  - "Prerequisite knowledge"
---

## A tour of Azure's service families

Azure has hundreds of services. Don't panic — administrators work mostly inside eight families. For each family, know one flagship service by name; that vocabulary is what the rest of this course builds on.

### Compute
*Run code somewhere.* **Azure Virtual Machines** (full control, you patch the OS), **Azure App Service** (host web apps, PaaS), **Azure Functions** (run code triggered by events without managing servers), **Azure Container Instances** and **Azure Kubernetes Service (AKS)** (containers, with AKS orchestrating them at scale). **Azure Virtual Desktop** delivers full Windows desktops as a managed service.

### Networking
*Connect things.* **Azure Virtual Network (VNet)** is the private network fabric every resource plugs into; **Network Security Groups (NSGs)** are its firewalls; **Azure Load Balancer** and **Application Gateway** distribute traffic; **VPN Gateway** and **ExpressRoute** connect on-premises sites (VPN over the internet, ExpressRoute over a private line); **Azure DNS** hosts domains.

### Storage
*Keep data.* **Azure Blob Storage** (object storage for files, backups, media), **Azure Files** (managed SMB file shares), **Azure Disks** (virtual hard drives for VMs), **Queues** (message storage). Every storage account offers redundancy tiers — LRS, ZRS, GRS — connecting back to the regions lesson.

### Databases
*Structured data.* **Azure SQL Database** (managed SQL Server, PaaS), **Azure Database for PostgreSQL/MySQL** (managed open-source databases), **Azure Cosmos DB** (globally distributed NoSQL).

### Identity and access
*Who are you, and what may you do?* **Microsoft Entra ID** (formerly Azure Active Directory) — users, groups, sign-in, and app access; **Entra ID roles and RBAC** — authorization; **Entra ID P1/P2** features like conditional access. This is the single most important family for AZ-104.

### Security
*Protect it all.* **Microsoft Defender for Cloud** (security posture recommendations and threat protection), **Azure Key Vault** (store secrets, certificates, and keys), **Microsoft Sentinel** (cloud SIEM — security monitoring at scale).

### Cost management and governance
*Keep it under control.* **Azure Cost Management + Billing** (spend tracking, budgets, alerts), **Azure Policy** (enforce rules like required tags or allowed regions), **Azure Blueprints / template specs** (packaged compliant environments), **Azure Advisor** (personalized recommendations on cost, reliability, security).

### Monitoring
*Know what's happening.* **Azure Monitor** is the umbrella platform collecting metrics and logs; **Log Analytics** (Kusto query language, KQL, over those logs); **Application Insights** (application performance); **Azure Alerts** (notify when thresholds are breached).

> 💡 **Tip:** You don't memorize services — you learn to ask "what family solves this problem?" Need to host a WordPress site? App Service (Compute). Need to back up files? Blob Storage. Need to enforce "no resources in the wrong region"? Azure Policy. That mapping instinct is the real skill.

## The AZ-104 exam: domains and weights

The **AZ-104: Microsoft Azure Administrator** exam certifies hands-on administration. As of 2025, Microsoft lists these skill areas with approximate weights:

| AZ-104 domain | Approx. weight |
|---|---|
| Manage Azure identities and governance | 20–25% |
| Implement and manage storage | 15–20% |
| Deploy and manage Azure compute resources | 20–25% |
| Implement and manage virtual networking | 15–20% |
| Monitor and maintain Azure resources | 10–15% |

Four facts about the exam experience:

- **Format:** 40–60 questions, 100 minutes, passing score 700/1000. Question types include multiple choice, drag-and-drop, hot area, and **case studies** (long scenarios with multiple questions).
- **Prerequisites:** none formal, but Microsoft expects ~6 months of hands-on Azure administration experience. This foundations module is your ramp.
- **Renewal:** the certification is valid one year, renewable free online (via Microsoft Learn assessments).
- **Study materials:** Microsoft Learn's official AZ-104 learning path (free), and the documented skill outline at learn.microsoft.com/credentials/certifications/resources/study-guides/az-104.

> 📌 **Exam note:** Identity + governance and compute are the heaviest domains — expect Entra ID users/groups/RBAC, virtual machines, and VM scale sets to dominate. Virtual networking is famously the most technical, hands-on domain.

## A realistic 6–8 week study plan

Assume 5–8 hours per week: two or three evening sessions plus one hands-on lab session. **Every week includes hands-on work in a free-tier subscription** — reading without doing does not pass this exam.

| Week | Focus | Hands-on lab |
|---|---|---|
| **1** | Foundations (this module): concepts, portal, hierarchy, ARM/Bicep, regions | Create free account, Cloud Shell, deploy a Bicep template, tag practice |
| **2** | Entra ID: users, groups, RBAC roles, custom roles | Create users/groups, assign Reader/Contributor at group scope, test access |
| **3** | Governance + cost: subscriptions, management groups, Azure Policy, tags, budgets | Assign a built-in policy, create a budget with alert, use Cost Management |
| **4** | Storage: accounts, redundancy (LRS/ZRS/GRS), blob lifecycle, SAS tokens, Azure Files, Azure Backup | Create a storage account, upload blobs, set a lifecycle rule, share a SAS URL |
| **5** | Compute: VMs, availability sets/zones, VM scale sets, images, extensions, App Service | Deploy a VM via CLI, scale set with autoscale, deploy a web app to App Service |
| **6** | Networking: VNets, subnets, NSGs, peering, DNS, load balancer, VPN | Build two VNets, peer them, apply NSG rules, resolve via private DNS |
| **7** | Monitoring + review: Azure Monitor, Log Analytics, KQL basics, alerts, backup and recovery plans | Create an alert on a VM metric, run KQL queries in Log Analytics |
| **8** | Practice tests + weak areas: 2–3 timed practice exams, review every wrong answer, re-skim Microsoft Learn | Retake failed practice questions; deploy one end-to-end mini project combining weeks 2–6 |

> ⚠️ **Watch out:** The most common study-plan failure is watching videos only. AZ-104 tests *doing* — expect CLI, PowerShell, and portal walkthroughs in the questions. Budget at least a third of your time for hands-on labs, and keep everything in free-tier services (delete resource groups after each lab).

## Key takeaways

- Azure's eight admin-relevant families: **compute** (VMs, App Service, Functions, AKS), **networking** (VNets, NSGs, load balancers), **storage** (Blob, Files, Disks), **databases** (SQL Database, Cosmos DB), **identity** (Microsoft Entra ID + RBAC), **security** (Defender for Cloud, Key Vault), **cost/governance** (Cost Management, Azure Policy), **monitoring** (Azure Monitor, Log Analytics, alerts).
- AZ-104 weighs **identity/governance (20–25%)** and **compute (20–25%)** heaviest, followed by storage, networking, and monitoring.
- The exam is 40–60 questions in 100 minutes, pass at 700/1000, valid for one year with free online renewal.
- No formal prerequisites, but plan on hands-on practice — roughly a third of study time — because the exam tests operations, not trivia.
- A 6–8 week plan at 5–8 hours/week covers foundations → identity → governance → storage → compute → networking → monitoring → practice exams, one hands-on lab per week.
- Always clean up lab resources (delete the resource group) to protect your free credit.

## Hands-on challenge

1. **Map services to problems in the portal:**
   - Open `https://portal.azure.com` → click **☰ All services** and browse these categories: *Compute, Networking, Storage, Databases, Identity, Monitoring + Management*.
   - For each, pick one service you recognize from this lesson (e.g. Virtual Machines, Virtual Network, Storage accounts, Azure SQL Database, Microsoft Entra ID, Azure Monitor) and open its **create page** — read the options without creating anything.
2. **Start your study habit:**
   - Bookmark the official study guide: `https://learn.microsoft.com/credentials/certifications/resources/study-guides/az-104` — read the "Manage Azure identities and governance" section and note every sub-skill listed.
   - In Cloud Shell, list the service families you just saw as resource providers:
   ```bash
   az provider list --query "[].namespace" -o tsv | grep -E "Microsoft.Compute|Microsoft.Storage|Microsoft.Network|Microsoft.Web|Microsoft.Sql" | sort
   ```
