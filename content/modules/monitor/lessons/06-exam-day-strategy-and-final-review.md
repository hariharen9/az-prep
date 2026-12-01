---
title: "Exam Day Strategy and Final Review"
description: "Logistics, scheduling, a 60-point skills checklist, time management per question type, and the ultimate service-by-service cram sheet for AZ-104."
order: 6
duration: 25
objectives:
  - "Know the AZ-104 exam format, question types, scoring, and scheduling process"
  - "Apply time-management rules per question type, including case studies"
  - "Self-assess readiness against a 60-point must-know skills checklist"
  - "Execute a final-week study plan and know the post-certification path to AZ-305"
examTopics:
  - "AZ-104 exam preparation"
---

You've made it to the last lesson — monitoring, backup, and DR are behind you, and so is the rest of the blueprint. This lesson is about converting knowledge into a pass: exam mechanics, the final week, a 60-point self-check, per-question time strategy, and a cram sheet you review the night before.

## Exam logistics

| Fact | Value |
|---|---|
| Exam code / title | AZ-104: Microsoft Azure Administrator |
| Number of questions | ~40–60 (varies) |
| Time | 100 minutes (plus pre-exam survey time; extra time is NOT added for case studies) |
| Passing score | **700 / 1000** (scaled) |
| Question types | Multiple choice (single + multiple answer), drag & drop, hot area, case studies, active-screen labs, yes/no series |
| Format options | Pearson VUE test center or online proctored (OnVUE) |
| Cost | ~$165 USD (varies by country) |
| Retake policy | Must wait 24 hours after a failed first attempt; 5 attempts per year max |
| Results | Most questions scored immediately; some beta content scored later |

> 📌 **Exam note:** Case studies appear **first** and their time is shared with the rest of the exam — you can revisit within the same case study but not return to them later once you move on. Mark case-study questions as **review** only if you plan to come back *before* leaving the case study.

### Question types — how each behaves

- **Multiple choice**: single answer (radio) or "choose 2/3" (checkbox). Checkbox questions often have a partially-credit-free, all-or-nothing score.
- **Drag & drop**: often ordered lists (sequence of steps) or matching. You can drag items back; blank slots score as wrong.
- **Case studies**: a business scenario + requirements tabs, then 5–10 questions referencing them. Read the **Requirements** and **Existing Environment** tabs before answering.
- **Active-screen labs**: you perform real tasks in a live Azure portal simulation (create a VM, set a diagnostic setting). Only the *end state* is graded — how you get there doesn't matter. Use search in the simulated portal if you get lost.

## Registration and scheduling

1. Create/verify your account on the Microsoft Certification (Pearson VUE) portal; your legal name must match your ID.
2. Choose in-person test center or **online proctored** — online requires a quiet room, working webcam/mic, and a room scan; no smartwatches, phones, or second monitors.
3. Free retake vouchers are sometimes available via **Microsoft Learn exam offers** — check before paying.
4. Reschedule/cancel for free up to ~24–48 hours before the appointment.
5. Arrive/log in 30 minutes early for check-in.

## The final week

- **7 days out**: full practice test under exam conditions; log every wrong answer by module.
- **5 days out**: re-study only weak modules (most people: KQL/alerts, DCRs, ASR details).
- **3 days out**: second practice test; target consistently >85%.
- **1 day out**: read only the cram sheet (below) and your own error log. No new topics.
- **Night before**: stop studying, sleep. **Morning of**: skim cram sheet, light food, arrive early.

## 60-point self-check checklist

Score yourself: each item you can do cold = 1 point. **50+ = ready; 40–49 = close, drill the gaps; <40 = postpone.**

**Identity & Entra (1–10)**
1. Create users/groups and assign licenses
2. Configure self-service password reset (SSPR)
3. Create conditional access policies (MFA requirements)
4. Role-based access: assign built-in roles at MG/sub/RG scope
5. Create custom RBAC roles (Actions, NotActions, AssignableScopes)
6. Entra Join vs Hybrid Join vs registered
7. Manage device identities and join settings
8. Governance: tags, resource locks (CanNotDelete vs ReadOnly)
9. Azure Policy: definitions, assignments, effects
10. Management groups hierarchy and inheritance

**Storage (11–20)**
11. Create storage accounts; choose SKU (LRS/ZRS/GRS/GZRS/RA-)
12. Configure blob lifecycle management policies
13. Generate SAS tokens (service, account, user delegation) and stored access policies
14. Configure blob soft delete, versioning, snapshots
15. Azure Files: SMB/NFS shares, share snapshots, identity options
16. Storage encryption keys (Microsoft-managed vs customer-managed in Key Vault)
17. Object replication and blob access tiers (hot/cool/cold/archive)
18. azcopy, Storage Explorer, and Import/Export jobs
19. Storage diagnostics settings and alerts
20. Soft delete for Azure Files shares

**Compute (21–30)**
21. Create VMs with availability sets vs Availability Zones
22. Scale sets: manual vs autoscale rules
23. VM extensions and desired-state tooling
24. Resize, move, and redeploy VMs
25. Attach/detach disks; convert unmanaged→managed
26. App Service plans, slots, and slot swap
27. Containers: Azure Container Apps/Instances basics
28. ARM/Bicep template basics and deployment
29. VMSS instance protection and rolling upgrades
30. Azure Migrate assessment and migration basics

**Networking (31–40)**
31. VNets, subnets, and NSGs (priority rules, service tags)
32. Application security groups
33. VNet peering and its transitivity limits
34. Azure DNS zones (public/private), records, and delegation
35. Load Balancer vs Application Gateway (L4 vs L7)
36. Network Watcher tools: IP flow verify, next hop, packet capture, NSG flow logs
37. Azure Firewall vs NSG vs WAF
38. VPN Gateway and ExpressRoute basics
39. Private endpoints and service endpoints
40. User-defined routes and route tables

**Monitoring, Backup, DR (41–50)**
41. Create diagnostic settings for resources and subscription activity log
42. Write KQL: where, project, summarize, extend, count, time filters
43. Connect VMs with Azure Monitor Agent + data collection rules
44. Metric vs log vs activity log alerts — pick the right one
45. Create action groups (email/SMS/webhook/Logic App/ITSM)
46. Alert processing rules and smart groups
47. Create Recovery Services vault and VM backup policy
48. Restore paths: new VM, replace existing, disks, file-level recovery
49. Soft delete, immutable vaults, cross-region restore, backup reports
50. ASR: enable replication, test/planned/unplanned failover, recovery plans, RPO/RTO

**Exam-craft (51–60)**
51. I read the requirement tabs before case-study questions
52. I can flag and return to questions without panic
53. I skip and return to labs that block me
54. I don't leave multiple-answer questions partially filled
55. I know my retake/withdrawal options
56. I've done at least two timed practice exams
57. I have an error log of past mistakes, organized by module
58. I know the per-question time budget and track it
59. I've practiced in the real portal (labs beat reading)
60. I know what to do the night before: sleep, not cram

## Time management per question type

With 100 minutes for ~40–60 questions, your budget is roughly **1.5–2 minutes per question**:

| Type | Budget | Rule |
|---|---|---|
| Multiple choice | ~1.5 min | Read the *last* sentence of a long scenario first — it's usually the actual question |
| Drag & drop / matching | ~2 min | Do the certain items first; revisit if time |
| Case studies (per case) | ~10–12 min for the whole case | Read Requirements tab; answer what you can immediately, flag the rest — do NOT leave the case study with flagged items |
| Active-screen labs | ~8–10 min total | End state is what counts; if stuck >5 min, complete other questions first |
| Yes/no series | ~30 sec each | They usually build a single scenario — the statements are related |

> 💡 **Tip:** Do a **time check at the 50-minute mark**: you should be past question 25–30 (or done with both case studies). If not, accelerate MCQs and bank time for labs/cases.

> ⚠️ **Watch out:** For online-proctored exams, technical check-in failures burn your appointment — test your room, internet, and ID requirements the day before, and keep your phone out of reach (touching it = exam terminated).

## After you pass

- Your certificate appears in the Microsoft Credential/Taxonomy dashboard within ~24–48 hours.
- Add **AZ-104** to LinkedIn with the verification URL.
- Natural next step: **AZ-305: Azure Solutions Architect Expert** (AZ-104 is a prerequisite), or specialize with **AZ-500 (Security)** or **DevOps/Network Engineer** tracks. Your Azure Administrator certification also grants a **25% discount voucher** on the next Microsoft exam in many cases.
- Renewal: Microsoft role-based certifications now **expire in 12 months** and are renewed **free online** (a short untimed assessment) — set a renewal reminder.

## The ultimate cram sheet: service → must-remember

| Service | Must-remember facts |
|---|---|
| Azure Monitor | Metrics = numeric/93-day; Logs = KQL in workspace; activity log = control-plane, 90-day portal retention |
| Diagnostic settings | Per resource (5 max) or subscription level for activity log; destinations: workspace, storage, Event Hub |
| Log Analytics | 31-day default retention; 730 max interactive; 12-year total; tables like Heartbeat, Perf, AzureActivity |
| AMA + DCR | Agent needs an associated DCR to collect; managed identity auth; replaced legacy MMA agent |
| KQL | where → project/extend → summarize by bin() → render; generated names like count_ |
| Metric alerts | Fastest/cheapest; window size + aggregation type + frequency; severity 0–4 |
| Log alerts | Scheduled KQL query; slower, cost per run; use for guest/Perf data like memory |
| Activity log alerts | Fires on control-plane events; Service Health alerts for platform issues |
| Action groups | Email/SMS/voice/push/webhook/LogicApp/Function/runbook/ITSM; reusable; short name ≤12 chars |
| Alert processing rules | Suppress/reroute at scale, schedule-aware; smart groups = ML clustering of fired alerts |
| Recovery Services vault | For VMs, SQL/HANA in VMs, Azure Files, MARS; region-scoped; soft delete 14 days |
| Backup vault | For blobs and managed disks; immutability + MUA |
| VM backup policy | Schedule + daily/weekly/monthly/yearly retention; instant restore snapshots ≤5 days |
| Restores | New VM / replace existing / restore disks / file-level recovery (script in VM) |
| MARS agent | Windows files/folders/system state; passphrase-encrypted; on-prem or Azure VMs |
| ASR | Replicates VMs; mobility agent + cache account; RPO minutes; test/planned/unplanned failover; commit; recovery plans |
| Region pairs | West Europe ↔ North Europe; prioritized DR, sequenced updates |
| RBAC/Policy/Locks | Locks (CanNotDelete/ReadOnly) override RBAC; Policy audits/enforces; tags for cost/reporting |
| Storage SKUs | GRS/GZRS pair with RA- prefix for read access; archive tier rehydration hours |
| DNS/Load balancing | LB = L4, App Gateway = L7+WAF; Azure DNS for public/private zones |

## Key takeaways

- AZ-104: ~40–60 questions, **100 minutes**, **pass 700/1000**, case studies first with no dedicated extra time.
- Read **Requirements tabs** before case-study questions and never leave a case study with flagged items.
- Budget ~1.5 min per MCQ; time-check yourself at the 50-minute mark; labs are graded on end state only.
- The final week is for practice tests, error logs, and the cram sheet — not new material.
- The 60-point self-check is your objective readiness gate: 50+ means schedule, 40–49 means drill, below 40 means postpone.
- After passing: verify credentials, add to LinkedIn, plan **AZ-305**, and remember the free 12-month online renewal.

## Final self-assessment checklist

Before exam day, confirm you can honestly check every line:

- [ ] I have completed all 6 modules and their quizzes with consistent scores
- [ ] I have done at least two **timed, full-length** practice exams above 85%
- [ ] I maintain an error log and have re-studied every weak topic it lists
- [ ] I can write KQL with `where`, `project`, `summarize`, `extend`, and time filters from memory
- [ ] I can explain the difference between metric, log, and activity log alerts and pick correctly in a scenario
- [ ] I can describe DCRs, AMA, and why a VM without a DCR association sends no data
- [ ] I know all four VM restore paths and when soft delete saves me
- [ ] I can define RPO vs RTO and describe ASR failover types without notes
- [ ] I know the exam format, question types, and my per-question time budget
- [ ] My scheduling, ID, and (if online) proctoring environment are confirmed
- [ ] I have slept at least 7 hours the night before the exam
