---
title: "What Is Cloud Computing and Azure?"
description: "Cloud computing from zero: what it is, IaaS vs PaaS vs SaaS, deployment models, CapEx vs OpEx, and the shared responsibility model."
order: 1
duration: 15
objectives:
  - "Define cloud computing in plain language and explain its five essential characteristics"
  - "Compare IaaS, PaaS, and SaaS using real Azure services"
  - "Distinguish public, private, and hybrid cloud deployment models"
  - "Explain CapEx vs OpEx and how cloud changes the economics of IT"
  - "Describe the shared responsibility model for each service type"
examTopics:
  - "Prerequisite knowledge"
---

## What is cloud computing?

**Cloud computing** is the delivery of computing services — servers, storage, databases, networking, software — over the internet (**the cloud**) on a **pay-as-you-go** basis. Instead of buying a physical server, racking it in a closet, and hoping it never fails, you rent computing power from a provider like Microsoft Azure, spin it up in minutes, and pay only while you use it.

NIST (the US National Institute of Standards and Technology) defines cloud computing with **five essential characteristics**:

| Characteristic | What it means |
|---|---|
| **On-demand self-service** | You create resources yourself in minutes, no phone call to a vendor needed |
| **Broad network access** | Services are reachable over standard internet protocols from anywhere |
| **Resource pooling** | The provider shares physical hardware across many customers (multi-tenancy) |
| **Rapid elasticity** | Add capacity instantly when traffic spikes, release it when demand drops |
| **Measured service** | Usage is metered and billed precisely — like an electricity meter |

Microsoft Azure is Microsoft's cloud platform: hundreds of services running in Microsoft-owned datacenters in more than 60 regions worldwide. You interact with Azure through a web portal (portal.azure.com), command-line tools, or automation — never directly with the hardware.

> 💡 **Tip:** A helpful mental model: electricity. Nobody builds their own power plant; you plug into the grid and pay for what you consume. Cloud computing does the same for computing.

## The shared responsibility model

Security in the cloud is a **shared responsibility**: some things are always Microsoft's job, some are always yours, and some shift depending on the service type.

- **Always Microsoft's responsibility (the "security **of** the cloud"):** physical datacenters, hardware, network infrastructure, hypervisors (the software that runs virtual machines on physical servers).
- **Always your responsibility (the "security **in** the cloud"):** your data and information, identities and permissions, protecting accounts and data from unauthorized access.

What changes is the operating system and networking layer:

| Service type | Microsoft manages | You manage |
|---|---|---|
| **On-premises** (for comparison) | Nothing — you do it all | Everything: hardware, OS, patching, apps, data |
| **IaaS** (Infrastructure as a Service) | Physical infrastructure, hypervisor | OS, patching, networking config, apps, data |
| **PaaS** (Platform as a Service) | Infrastructure + OS + runtime | Your application code, data, access rules |
| **SaaS** (Software as a Service) | Everything up to the application | Your data, users, and who can sign in |

The trade-off: the less you manage, the less control you have. PaaS and SaaS are faster to start but give you fewer knobs to turn.

## IaaS, PaaS, and SaaS — with real Azure examples

**IaaS — Infrastructure as a Service.** You rent raw building blocks: virtual machines (VMs), virtual networks, disks. You install and manage the operating system, patches, and everything above it. Maximum flexibility, maximum work.

- Real examples: **Azure Virtual Machines**, **Azure Virtual Networks**, **Azure Disk Storage**. If you migrate an old physical server to a VM unchanged, that's IaaS.

**PaaS — Platform as a Service.** You supply your code and data; Azure supplies the runtime, scaling, operating system, and patching. You never see a server, even though one exists under the hood.

- Real examples: **Azure App Service** (host web apps and APIs), **Azure Functions** (run small pieces of code without any server at all — "serverless"), **Azure SQL Database** (a managed database, not a VM running SQL Server).

**SaaS — Software as a Service.** A complete application delivered to end users over the internet. You don't build or host it; you just configure and use it.

- Real examples: **Microsoft 365** (Outlook, Word, Teams), **Dynamics 365**, **OneDrive**. Your email is somebody else's managed app — that's SaaS.

A quick litmus test: "Who patches the operating system?" — You (IaaS), Microsoft (PaaS), or "there is no OS I'd care about, I just use the app" (SaaS).

> ⚠️ **Watch out:** A very common beginner trap on exams and in interviews: **Azure SQL Database is PaaS, not IaaS.** It's a *managed database service*. If you run SQL Server installed on an Azure VM, *that* is IaaS. The difference is who manages the OS and database engine.

## Public, private, and hybrid cloud

| Model | Definition | Example |
|---|---|---|
| **Public cloud** | Services run on the provider's infrastructure, shared with other customers, accessed over the internet | Azure, AWS, Google Cloud |
| **Private cloud** | Dedicated cloud infrastructure for a single organization, on-premises or hosted — self-service and elastic, but for you alone | Azure Stack HCI in your own datacenter |
| **Hybrid cloud** | Public and private clouds combined, with apps and data that can move or span both | A bank keeping customer records on-premises for compliance while running its website on Azure |

Multi-cloud — using more than one public provider (say, Azure and AWS) — is also common in large organizations, usually to avoid vendor lock-in or because of mergers.

The most common real-world model today is **hybrid**: organizations keep some workloads on-premises (legacy systems, strict data rules) and use the public cloud for everything else. Azure leans into this with services like **Azure Arc**, which lets you manage on-premises and multi-cloud servers from the same Azure tools.

## CapEx vs OpEx — the economics of cloud

Traditional IT spending is **CapEx** (capital expenditure): big up-front investments in hardware and buildings, depreciated over years. You must predict demand years in advance. Buy too little and you can't scale; buy too much and it sits idle — and idle hardware still costs money, power, and cooling.

Cloud spending is **OpEx** (operational expenditure): you pay as you go for what you actually use, month by month. Spinning up a server takes minutes and stops costing money the moment you delete it. No up-front hardware, no guessing at peak capacity, no hardware refresh cycles.

This also shifts the *risk*: with CapEx you carry the cost of over-provisioning; with OpEx, the cloud provider absorbs that risk by pooling demand across thousands of customers.

> 📌 **Exam note:** Memorize the mapping: cloud billing = OpEx, on-premises hardware purchases = CapEx, and remember that PaaS and SaaS reduce your patching and maintenance burden further. These one-liner facts show up constantly as exam distractors.

## Why Azure? Scale, regions, and hybrid

Three reasons organizations choose Azure:

1. **Global scale.** Azure runs in more than 60 regions — geographic areas containing one or more datacenters — more than any other major cloud provider. You can deploy an app in Tokyo, copy it to Brazil, and serve users everywhere with low latency.
2. **Elastic capacity.** Azure's datacenters hold hundreds of thousands of servers. When your traffic spikes 10x during a product launch, you scale in minutes — something impossible with owned hardware.
3. **Hybrid strength.** Microsoft already dominates the enterprise IT landscape (Windows Server, Active Directory, Microsoft 365). Tools like **Microsoft Entra ID** (Azure's identity service, formerly Azure Active Directory), **Azure Arc**, and **Azure Stack** make Azure the smoothest path for organizations with one foot on-premises and one in the cloud.

Other factors worth knowing: Azure SLAs (Service Level Agreements) commit to up to 99.99% availability for many services; a pay-as-you-go pricing calculator (azure.microsoft.com/pricing/calculator) lets you estimate costs before you spend anything; and Azure actually became profitable using hardware built for Windows Server workloads — the cloud reuses what enterprises already bought.

## Key takeaways

- Cloud computing = on-demand, self-service access to computing resources over the internet, metered and billed as you use them (pay-as-you-go).
- IaaS (VMs, virtual networks) = you manage the OS; PaaS (App Service, Azure Functions, Azure SQL Database) = Microsoft manages the platform, you manage code and data; SaaS (Microsoft 365) = you just use the app.
- Public cloud shares provider infrastructure with other tenants; private cloud is dedicated to one organization; hybrid combines both, and Azure Arc ties them together.
- Cloud shifts IT spending from CapEx (big up-front hardware buys) to OpEx (pay-for-what-you-use), removing the risk of over-provisioning.
- The shared responsibility model: Microsoft is always responsible for the physical layer ("security *of* the cloud"); you are always responsible for your data and identities ("security *in* the cloud"); the OS and runtime layers shift toward Microsoft as you move from IaaS to SaaS.
- Azure's differentiators: global scale (60+ regions), instant elasticity, and best-in-class hybrid and enterprise integration.

## Hands-on challenge

1. **Create your free Azure account (no charge to look around):**
   - Go to `https://azure.microsoft.com/free` and click **Start free**.
   - Sign in with (or create) a Microsoft account, verify your identity by phone, and add a credit card for identity verification (you won't be charged without upgrading).
   - You get **$200 of credit for 30 days** plus 12 months of popular free services and an "always free" tier.
2. **Take a quick tour of the Azure portal:**
   - Browse to `https://portal.azure.com` and sign in.
   - In the top search bar, type **Virtual machines** and open the blade (a "blade" is a full-height panel in the portal). Don't create one yet — just notice the options: region, image, size.
   - Search for **App Services** and compare: notice you never choose an OS or disk — that's PaaS in action, versus the IaaS VM experience.
