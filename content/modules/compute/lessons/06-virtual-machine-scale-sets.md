---
title: "Virtual Machine Scale Sets"
description: "Deploy and manage groups of identical, autoscaling VMs with orchestration modes, upgrade policies and autoscale rules."
order: 6
duration: 22
objectives:
  - "Explain why scale sets beat manual VM pools and compare uniform vs flexible orchestration"
  - "Configure overprovisioning and upgrade policies"
  - "Write autoscale rules with thresholds and cool-down periods"
  - "Deploy scale sets that spread across availability zones"
examTopics:
  - "AZ-104: Deploy and manage Azure compute resources"
---

A Virtual Machine Scale Set (VMSS) deploys and manages a set of identical, load-balanced VMs as one resource. Add instances with one operation, scale on metrics automatically, and roll out image updates across the fleet. It's the standard way to run a stateless tier at 99.99% availability across zones — and a major AZ-104 topic.

## Why scale sets

Without a scale set you'd create each VM by hand, wire each NIC to the load balancer, and update images one machine at a time. A VMSS gives you:

- **One resource** to create/scale/delete dozens or thousands of VMs.
- **Automatic distribution** of instances across fault domains/update domains (up to 1000 instances with a standard Marketplace image) or across zones.
- **Autoscale** on metrics or schedules.
- **Upgrades** applied fleet-wide with an upgrade policy.

## Orchestration modes: uniform vs flexible

| Aspect | **Uniform** (classic) | **Flexible** (modern default) |
|---|---|---|
| Instance model | Identical VMs, one shared profile | VMs can **mix sizes**, use images and settings |
| VM properties | Homogeneous, managed as instances | Full standard VM features: disks attached per VM, zones, etc. |
| Fault domain spread | Automatic (max 100 FDs) | You choose FD count per VMSS; VMs spread automatically |
| Mixing availability options | Set or zones | Can combine zones + FDs (best of both) |
| Autoscale | Built-in autoscale rules | Autoscale rules (with some limits) + optional orchestration via VMSS API |
| Use when | Simple identical web tiers, predictable scaling | Mixed workloads, need per-VM disks/features, want HA-style spread |
| Instance count max | 1,000 (standard image) | 1,000 |

**Uniform** is the model the classic autoscale engine was built on and what most exam scenarios describe. **Flexible** treats each VM as a first-class VM (you can `az vm` into them), supports mixing spot and standard VMs, and lets you keep using familiar VM management. When a question says "VMs with different sizes in one set" or "attach data disks per VM", the answer is **Flexible**.

## Overprovisioning

With **overprovisioning** (on by default for uniform), the scale set spins up **~10% extra instances** at creation, then deletes the surplus once enough succeed — because provisioning failures cluster around unlucky capacity spots, this dramatically improves provisioning success rates and speed. You are **not billed** for the extra, deleted VMs. If you're restoring from user data that counts instance starts, or an extension registration counts each boot, disable overprovisioning.

## Upgrade policies

When the image or VM model changes, instances update according to the policy:

| Policy | Behavior | Downtime |
|---|---|---|
| **Automatic** | Instances updated as soon as the model changes, in batches | Brief, rolling |
| **Rolling** | Updates in batches with optional pause between batches, health-checked | Controlled; you set max unhealthy %, pause time |
| **Manual** | Existing instances unchanged until you trigger `update-instances` | Only when you choose |

```azurecli
az vmss update \
  --resource-group rg-compute-weu --name vmss-web \
  --set virtualMachineProfile.storage.imageReference.id=$IMAGE_ID

# with a manual policy, apply to specific instances:
az vmss update-instances \
  --resource-group rg-compute-weu --name vmss-web \
  --instance-ids "*"
```

> 💡 **Tip:** Manual upgrade is the right answer when the exam says "updates must be applied only during approved maintenance windows" — automatic/rolling would hit instances immediately.

## Autoscale rules

Autoscale (Azure Monitor autoscale) grows or shrinks the instance count based on a metric. A **rule** has a **metric trigger** (metric, operator, threshold) and a **scale action** (direction, instance delta, cool-down).

Key concepts:

- **Threshold**: e.g. average CPU across instances > 70% for 10 minutes → scale out.
- **Scale-out / scale-in**: increase or decrease instance count by a delta (count or percent).
- **Cool-down**: minutes to wait after a scale action before another scale action triggered by the same rule fires — prevents flapping (rapid scale out/in oscillation). Typical: 5–15 minutes. Scale-in cool-downs are usually longer than scale-out ones.
- **Profile-based schedules**: default profile always applies; recurring profiles (e.g. weekday business hours) or fixed-date profiles override it.
- **Custom metrics**: scale on metrics pushed to Log Analytics/App Insights (e.g. queue depth from an app) using `metricNamespace`/`metricName` of a custom source.

```azurecli
az monitor autoscale create \
  --resource-group rg-compute-weu --resource-type Microsoft.Compute/virtualMachineScaleSets \
  --name as-web --min-count 2 --max-count 10 --count 2

# scale out
az monitor autoscale rule create \
  --autoscale-name as-web -g rg-compute-weu \
  --scale out 2 \
  --condition "Percentage CPU > 70 avg 10m" \
  --cool-down 5

# scale in
az monitor autoscale rule create \
  --autoscale-name as-web -g rg-compute-weu \
  --scale in 1 \
  --condition "Percentage CPU < 25 avg 10m" \
  --cool-down 15
```

> ⚠️ **Watch out:** Autoscale reads metrics like `Percentage CPU` (host level) without any agent, but guest metrics (memory) require the diagnostics/monitor agent. Classic trap: "autoscale on memory usage" → must install the Azure Monitor/diagnostics extension first. Also, if capacity is maxed at max-count, scale-out actions are ignored, not queued.

## Instance identity and zones

- Each instance has a **role assignment-able identity** — enable **system-assigned managed identity** on the scale set and every instance gets it (handy for Key Vault/blob access without secrets).
- **Zonal spread**: create the scale set with `--zones 1 2 3`; Azure distributes instances across zones automatically (`zoneBalance` controls strict vs best-effort spreading). Combined with a zone-redundant Standard Load Balancer or Application Gateway, this delivers 99.99%.

```azurecli
az vmss create \
  --resource-group rg-compute-weu \
  --name vmss-web \
  --image Ubuntu2204 \
  --instance-count 3 \
  --zones 1 2 3 \
  --admin-username azureadmin \
  --generate-ssh-keys \
  --lb-sku Standard \
  --upgrade-policy-mode automatic \
  --custom-data cloud-init.yaml
```

## Key takeaways

- A scale set is one resource managing many identical load-balanced VMs, with autoscale and fleet upgrades built in.
- **Uniform** = identical VMs, classic autoscale; **Flexible** = mix sizes/images, per-VM disks, VM-grade management.
- Overprovisioning creates ~10% extra VMs at creation (unbilled) to improve success rates; disable it if extension/identity logic counts boots.
- Upgrade policies: automatic (immediate), rolling (batches + health checks), manual (`update-instances` on your schedule).
- Autoscale rules = metric + threshold + scale action + **cool-down**; cool-down prevents flapping; scale-in cool-down should be longer.
- Host metrics like CPU work out of the box; memory/custom metrics need an agent or App Insights.
- `--zones 1 2 3` spreads instances across availability zones for 99.99% SLA with a zone-redundant load balancer.

## Hands-on challenge

Create a 3-zone Ubuntu scale set with a Standard load balancer, automatic upgrades, and autoscale between 2 and 10 instances: scale out at 70% CPU for 5 minutes, in at 25% for 10 minutes, cool-downs of 5/15 minutes. Load-test with `yes > /dev/null &` on two instances and watch `az vmss list-instances` grow. Then change the image to a newer gallery version and switch the policy to manual, confirming only `update-instances` triggers the update.
