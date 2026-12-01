---
title: "Azure Kubernetes Service"
description: "Deploy and manage AKS clusters: architecture, node pools, scaling with cluster and pod autoscalers, networking, storage and upgrades."
order: 9
duration: 25
objectives:
  - "Describe AKS architecture: managed control plane and node pools"
  - "Create a cluster with az aks create and manage node pools"
  - "Scale with manual counts, cluster autoscaler, HPA and KEDA"
  - "Compare kubenet with Azure CNI and use PVC-based storage"
examTopics:
  - "AZ-104: Deploy and manage Azure compute resources"
---

Azure Kubernetes Service (AKS) is managed Kubernetes: Microsoft runs the **control plane** (API server, etcd, scheduler, controllers) for free, and you pay only for the **agent nodes** (and load balancers/egress you consume). The AZ-104 focuses on *administrating* clusters — creating them, managing node pools, scaling, networking, storage and upgrades — not on app development inside them.

## AKS architecture

- **Control plane (managed, free)**: Azure operates the Kubernetes API server, etcd store, scheduler and controllers across a replicated setup. You interact with it via `kubectl` or the Azure API; you never patch it.
- **Node pools**: sets of identical agent VMs. Every cluster has at least one **system node pool** (runs core pods: CoreDNS, metrics-server, tunnel front) and can add **user node pools** for workloads.
- Each node is a standard VM scale set instance under the hood, in your subscription (or, rarely, a nodeless "serverless" option via virtual nodes on ACI).

| | System node pool | User node pool |
|---|---|---|
| Purpose | Core system pods | Your application pods |
| Required? | At least one | Optional |
| Taint | `CriticalAddonsOnly` (can be removed) | none by default |
| Spot instances | Not recommended | Supported |

## Creating a cluster

```azurecli
# create resource group and cluster
az group create --name rg-aks --location westeurope

az aks create \
  --resource-group rg-aks \
  --name aks-prod-weu \
  --node-count 3 \
  --node-vm-size Standard_D2s_v5 \
  --zones 1 2 3 \
  --enable-cluster-autoscaler \
  --min-count 3 --max-count 10 \
  --network-plugin azure \
  --enable-managed-identity \
  --generate-ssh-keys

# get kubeconfig and verify
az aks get-credentials \
  --resource-group rg-aks --name aks-prod-weu

kubectl get nodes -o wide
```

`az aks get-credentials` merges the cluster context into `~/.kube/config`; `kubectl` then talks to the managed API server. RBAC with Entra integration can scope who may do what.

## Node pool management

```azurecli
# add a user node pool for GPU workloads
az aks nodepool add \
  --resource-group rg-aks --cluster-name aks-prod-weu \
  --name gpupool --node-count 1 \
  --node-vm-size Standard_NC6s_v3

# scale a pool manually
az aks nodepool scale \
  --resource-group rg-aks --cluster-name aks-prod-weu \
  --name gpupool --node-count 3

# upgrade a single node pool's Kubernetes version
az aks nodepool upgrade \
  --resource-group rg-aks --cluster-name aks-prod-weu \
  --name gpupool --kubernetes-version 1.30.5
```

Node pools let you isolate workloads (Linux/Windows pools, spot pools for interruptible jobs, different sizes) and upgrade them independently.

## Scaling options

| Mechanism | Scales what | Trigger |
|---|---|---|
| Manual | Node count | You (`az aks scale` / `nodepool scale`) |
| **Cluster Autoscaler (CA)** | Node count up/down | Pending pods that can't schedule / underutilized nodes |
| **Horizontal Pod Autoscaler (HPA)** | Number of pod replicas | CPU/memory or custom metrics per deployment |
| KEDA | Pod replicas (and jobs) | External event sources (queue length, Kafka, etc.) |

They compose: HPA adds pods → pods become unschedulable → CA adds nodes.

```bash
# HPA: 2 to 10 replicas, target 60% CPU
kubectl autoscale deployment webapp --min=2 --max=10 --cpu-percent=60
kubectl get hpa -w
```

> 💡 **Tip:** The cluster autoscaler respects **node pool min/max counts** and pod disruption budgets — if it can't evict a pod to drain a node (no PDB allowance), it won't scale in.

## Networking: kubenet vs Azure CNI

| Aspect | **kubenet** | **Azure CNI** |
|---|---|---|
| Pod IPs | From a separate virtual CIDR; nodes NAT outbound | Pod gets a **real VNet IP** directly |
| VNet IP consumption | Low (one per node) | High (an IP per **pod** — plan subnets accordingly!) |
| Routing | Azure route table forwards pod traffic | Native VNet routing |
| Performance | Slightly higher latency | Best (direct) |
| Cross-VNet/pod direct reach | No (needs routing config) | Yes — pods reachable in VNet |
| Best for | Small clusters, IP-constrained VNets, cost | Prod needing VNet integration, Network Policies perf |

The classic exam trap: "pods must be directly addressable in the VNet" → **Azure CNI**; "VNet is running out of IPs" → **kubenet** (or Azure CNI with dynamic IP allocation). Azure CNI requires careful subnet sizing: nodes *and* pods consume addresses.

> ⚠️ **Watch out:** With Azure CNI, a /24 subnet fills fast: nodes + every running pod each take an IP. Under-provisioned subnets cause cryptic scale-out failures.

## Storage: volumes and PVCs

Kubernetes abstracts storage with `PersistentVolume` (PV — the actual disk) and `PersistentVolumeClaim` (PVC — a user's request). AKS ships **Azure Disk CSI** (RWO — one node) and **Azure Files CSI** (RWX — many pods/nodes) drivers, so PVCs dynamically create managed disks or file shares.

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: data-pvc
spec:
  accessModes: ["ReadWriteOnce"]
  storageClassName: managed-csi-premium
  resources:
    requests:
      storage: 64Gi
```

```bash
kubectl apply -f pvc.yaml
kubectl get pvc   # Bound = a managed disk was created in the node resource group
```

Remember: the node resource group (`MC_<rg>_<cluster>_<region>`) contains all cluster-created resources — disks, NICs, load balancers, scale sets. Don't delete it manually.

## Upgrades

Kubernetes versions move fast, and AKS supports only N-2 (a cluster must be within two minor versions of a supported release). Upgrades are **rolling**: cordon and drain nodes one at a time, replace with upgraded nodes; pods migrate per disruption budgets.

```azurecli
az aks get-upgrades \
  --resource-group rg-aks --name aks-prod-weu -o table

az aks upgrade \
  --resource-group rg-aks --name aks-prod-weu \
  --kubernetes-version 1.30.5

# optional: automatic channel
az aks update -g rg-aks -n aks-prod-weu \
  --auto-upgrade-channel patch
```

> 📌 **Exam note:** Upgrade control plane and node pools **one minor version at a time**, mind API deprecations between versions, and remember both control plane and nodes must be upgraded (or the node pool set to match). `--auto-upgrade-channel {patch, stable, node-image, none}` automates it.

## Key takeaways

- AKS control plane is managed and free; you pay for agent nodes and consumed load balancers/egress.
- At least one **system node pool** hosts core pods; add **user pools** for workloads (Windows, GPU, spot).
- Scaling layers: manual node count → **cluster autoscaler** (nodes, driven by pending pods) → **HPA** (pod replicas, CPU/memory) → KEDA (event-driven, e.g. queues).
- `az aks get-credentials` merges kubeconfig; kubectl hits the managed API server.
- **kubenet** conserves VNet IPs (NAT per node); **Azure CNI** gives pods real VNet IPs — size subnets for pods too.
- PV/PVC with Azure Disk (RWO) and Azure Files (RWX) CSI drivers provision real Azure storage dynamically.
- Cluster resources live in the auto-created `MC_*` node resource group.
- Upgrade in single minor-version steps (N-2 support window); rolling upgrades drain nodes; auto-upgrade channels exist.

## Hands-on challenge

Create a 3-node AKS cluster across three zones with the cluster autoscaler (3–8 nodes) and Azure CNI. Deploy a 2-replica app with a Premium SSD PVC, add an HPA (2–10 at 60% CPU), and load-test until the HPA scales. Add a spot user node pool, cordon and drain a node to watch the autoscaler rebalance, then upgrade the cluster one minor version and verify all pools match. Finish by inspecting the `MC_*` resource group to identify every resource AKS created.
