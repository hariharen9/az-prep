---
title: "Containers: ACI and ACR"
description: "Run containers without servers with Azure Container Instances, and build, store and replicate images with Azure Container Registry."
order: 8
duration: 18
objectives:
  - "Explain containers vs VMs and when ACI is the right choice"
  - "Create single and multi-container ACI groups with CLI and YAML"
  - "Choose an ACR SKU and build images with ACR Tasks"
  - "Push and pull images through ACR securely"
examTopics:
  - "AZ-104: Deploy and manage Azure compute resources"
---

Containers package an application with its runtime into an immutable image that runs identically anywhere. Azure offers three ways to run them — **Container Instances** (serverless, per-container), **App Service for containers**, and **Azure Kubernetes Service** (orchestrated fleets) — plus **Azure Container Registry** to store images. This lesson covers the first, most exam-relevant pair: ACI and ACR.

## Containers vs VMs

| Aspect | Virtual machines | Containers |
|---|---|---|
| Virtualization level | Full OS + hypervisor per VM | Shares the host OS **kernel**; isolate processes |
| Size | GBs (OS image) | MBs (app + dependencies) |
| Boot time | Minutes | Seconds |
| Density | Few per host | Many per host |
| Isolation | Strong (hardware-level) | Weaker per-container (namespace/cgroups) |
| Use case | Full OS control, legacy apps | Microservices, CI jobs, burstable batch |

Containers don't virtualize hardware — they virtualize the OS view. That's why they start in seconds and pack densely, and why Windows containers can only run Windows-based images on Windows hosts (Linux containers otherwise).

## Azure Container Instances (ACI)

**ACI runs a single container (or a group of containers) on demand, billed per second, with no VM to manage.** It's the fastest path from image to running workload: no orchestrator, no cluster, no plan. Ideal for dev/test, job processing, CI builds and "burst" overflow from AKS (virtual nodes).

```azurecli
az container create \
  --resource-group rg-containers \
  --name aci-demo \
  --image mcr.microsoft.com/azuredocs/aci-helloworld \
  --ports 80 --dns-name-label aci-demo-weu \
  --cpu 2 --memory 4 \
  --os-type Linux

az container show -g rg-containers -n aci-demo \
  --query "{FQDN:ipAddress.fqdn,ProvisioningState:provisioningState}" -o table

az container logs  -g rg-containers -n aci-demo
az container exec  -g rg-containers -n aci-demo --exec-command /bin/sh
az container delete -g rg-containers -n aci-demo --yes
```

### Multi-container groups and sidecars

ACI's smallest unit is a **container group**: a set of containers scheduled on the **same host machine**, sharing **lifecycle, local network, storage volumes and IP**. The classic pattern is a **sidecar**: one container serves traffic while a second ships logs, scrapes metrics or refreshes content.

```yaml
apiVersion: 2021-10-01
location: westeurope
name: aci-web-logs
properties:
  containers:
    - name: web
      properties:
        image: mcr.microsoft.com/azuredocs/aci-helloworld
        ports:
          - port: 80
        resources:
          requests: { cpu: 1.0, memoryInGB: 1.5 }
    - name: sidecar-logger
      properties:
        image: mcr.microsoft.com/azuredocs/aci-tutorial-sidecar
        resources:
          requests: { cpu: 0.5, memoryInGB: 1.0 }
  osType: Linux
  restartPolicy: Always
  ipAddress:
    type: Public
    ports:
      - protocol: TCP
        port: 80
type: Microsoft.ContainerInstance/containerGroups
```

```azurecli
az container create -g rg-containers --file container-group.yaml
```

`restartPolicy` options: **Always**, **OnFailure**, **Never** (Never/OnFailure suit batch jobs). Containers in a group reach each other via `localhost`, and **volumes** (Azure Files mount, gitRepo, emptyDir, secret) can be shared between them.

> 💡 **Tip:** If an exam option says "share an Azure Files share between two containers on one host with a single public IP", it's an ACI **container group with an Azure Files volume** — not two separate ACI instances and not AKS.

## Azure Container Registry (ACR)

ACR is a private, managed Docker registry. You push images to `<registry>.azurecr.io`, and pull from ACI, AKS, App Service, or your dev machines.

| SKU | Purpose |
|---|---|
| **Basic** | Cost-optimized dev/learning |
| **Standard** | Increased storage/throughput for prod |
| **Premium** | **Geo-replication**, private link/private endpoints, content trust, customer-managed keys |

```azurecli
az acr create \
  --resource-group rg-containers \
  --name contosoregistry01 \
  --sku Premium \
  --admin-enabled false
```

### Build with ACR Tasks

ACR Tasks builds images **in Azure** — no local Docker required. It can build from a local directory, a GitHub repo (webhooks on commit), or on a schedule (base-image updates via `az acr task create --schedule`).

```azurecli
az acr build \
  --registry contosoregistry01 \
  --image webapp:v1 \
  --file Dockerfile .

az acr task create \
  --registry contosoregistry01 \
  --name task-webapp \
  --image webapp:{{.Run.ID}} \
  --context https://github.com/contoso/webapp.git#main \
  --branch main --commit-trigger-enabled true
```

### Geo-replication

Premium registries can **replicate to multiple regions**, so each regional service pulls from the closest replica — faster pulls, and regional outages don't block deployments.

```azurecli
az acr replication create \
  --registry contosoregistry01 \
  --location northeurope
```

### Authentication: admin user vs Microsoft Entra ID

| Method | How | Notes |
|---|---|---|
| **Microsoft Entra ID (recommended)** | `az acr login` (uses your identity) or managed identity / service principal | `az acr login` gets a token valid 3 hours; RBAC roles: `AcrPull`, `AcrPush`, `AcrQuarantineReader/Writer` |
| **Admin user** | Single username + password (two passwords) enabled on the registry | Simple, but shared credentials; intended for non-Entra scenarios |
| Service principal | `docker login` with SP appId/password | For CI/CD pipelines |

```azurecli
az acr login --name contosoregistry01

docker tag webapp:v1 contosoregistry01.azurecr.io/webapp:v1
docker push contosoregistry01.azurecr.io/webapp:v1

# run it on ACI from the registry using managed identity
az container create \
  -g rg-containers -n aci-from-acr \
  --image contosoregistry01.azurecr.io/webapp:v1 \
  --assign-identity \
  --registry-identity \
  --ports 80
```

> ⚠️ **Watch out:** The **admin user must be enabled** for `--admin-enabled`-style flows, but it's a *shared* credential and should be avoided for anything multi-user. Exam options pairing "secure, per-identity access" with ACR always resolve to **Entra ID / managed identity with AcrPull/AcrPush roles**, never the admin user.

> 📌 **Exam note:** Remember the flow: **az acr login → docker tag with the `<registry>.azurecr.io` prefix → docker push → pull from ACI/AKS**. Questions frequently test that images pushed to ACR must be tagged with the registry login server, or they simply won't push.

## Key takeaways

- Containers share the host kernel: MB-scale images, seconds to start, higher density than VMs but lighter isolation.
- ACI = serverless single containers/groups, billed per second; great for jobs, dev/test and burst scenarios.
- The ACI unit is the **container group**: same host, shared lifecycle/IP/network, `localhost` communication, ideal for sidecars; volumes (Azure Files, emptyDir, secret) share data.
- ACR SKUs: Basic → Standard → Premium; **geo-replication and private endpoints are Premium-only**.
- **ACR Tasks** builds images in Azure from local context, Git repos (commit-triggered) or schedules.
- Prefer **Entra ID auth** (az acr login, managed identities, AcrPull/AcrPush RBAC) over the shared admin user.
- Images must be tagged `<registry>.azurecr.io/name:tag` before `docker push`.

## Hands-on challenge

Create a Premium registry, build an image with `az acr build` from a small Dockerfile, replicate it to a second region, and run it on ACI with a managed identity (no admin user, no docker login). Then create a two-container group from YAML — app + sidecar — sharing an Azure Files volume and one public IP, and confirm with `az container exec` that the sidecar can read the app's files through the mount.
