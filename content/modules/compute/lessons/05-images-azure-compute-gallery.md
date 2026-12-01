---
title: "Images and Azure Compute Gallery"
description: "Capture generalized and specialized images, build reusable golden images with Azure Compute Gallery, and replicate and share them across regions."
order: 5
duration: 18
objectives:
  - "Distinguish generalized from specialized images and when to Sysprep"
  - "Create image definitions and versions in an Azure Compute Gallery"
  - "Replicate gallery images across regions"
  - "Create a VM from a gallery image with the CLI"
examTopics:
  - "AZ-104: Deploy and manage Azure compute resources"
---

Provisioning every VM from a Marketplace image and hand-configuring it doesn't scale. The professional pattern is the **golden image**: configure one VM exactly as needed, capture it, and stamp out identical VMs from it. Azure Compute Gallery is the platform feature that stores, versions, replicates and shares those images.

## Generalized vs specialized images

| Aspect | Generalized image | Specialized image |
|---|---|---|
| Machine identity | Machine-specific info **removed** (hostname, user accounts, machine SID) | Preserved as-is |
| Windows prep | Requires **Sysprep** (`sysprep /generalize`) before capture | No Sysprep — in fact Sysprep must *not* have been run |
| Linux prep | `waagent -deprovision+user` | None |
| First boot of a new VM | Full OOBE/new-hostname setup; you supply credentials at creation | VM boots exactly like the original (same hostname, same local users) |
| VMs created | Each gets a unique identity — safe for domain join | Clones share identity — **hostname and machine SID duplicated** |
| Best for | Fleet deployment, goldens | Backup/recovery, migrating a specific VM, debugging a snapshot state |

> ⚠️ **Watch out:** Creating multiple VMs from a **specialized** image gives them the **same computer name and Windows SID**, which breaks domain membership and name resolution. For fleets, always generalize. Conversely, running Sysprep on a machine that a specialized image will capture ruins it (it resets the identity anyway and can break apps).

### Capturing a VM

**Portal**: VM → *Capture* → choose **Generalize** (checkbox) → create image, or send it to an Azure Compute Gallery. Note that capturing generalized in the portal auto-generalizes for you only when using the "Capture image" flow with the checkbox — but when using CLI you run Sysprep/waagent yourself *before* capturing.

**Windows (before a generalized capture):**

```powershell
# inside the VM, elevated
cd C:\Windows\System32\Sysprep
.\sysprep.exe /generalize /shutdown
```

The VM must end up **stopped (deallocated)** after Sysprep shuts it down.

**Linux (before a generalized capture):**

```bash
sudo waagent -deprovision+user -force
# then from your workstation:
az vm deallocate -g rg-compute-weu -n vm-golden
az vm generalize  -g rg-compute-weu -n vm-golden
```

`az vm generalize` marks the VM resource as generalized — forgetting this step makes `az vm capture` fail.

## Azure Compute Gallery

An **Azure Compute Gallery** (formerly Shared Image Gallery) is a repository hierarchy purpose-built for image management at scale:

- **Gallery** → top-level container in a region (replicated itself), organizes resources.
- **Image definition** → logical grouping: OS type, publisher, offer/SKU, plus metadata like minimum/max CPU, EULA, and **security type** (can be marked Trusted Launch/Confidential).
- **Image version** → the actual immutable artifact, tied to a snapshot/managed image, deployed to one or more **target regions** with a replica count.

Benefits: global replication of versions (each region keeps N replicas for scale), versioning with semantic names, sharing across subscriptions/tenants via RBAC, and faster, more reliable VM creation from region-local replicas.

```azurecli
az group create -n rg-gallery -l westeurope

az sig create --resource-group rg-gallery --gallery-name galProdImages

az sig image-definition create \
  --resource-group rg-gallery \
  --gallery-name galProdImages \
  --gallery-image-definition def-ubuntu-nginx \
  --publisher Contoso --offer WebServer --sku ubuntu2204 \
  --os-type Linux \
  --os-state generalized

az sig image-version create \
  --resource-group rg-gallery \
  --gallery-name galProdImages \
  --gallery-image-definition def-ubuntu-nginx \
  --gallery-image-version 1.0.0 \
  --source vm-golden_OsDisk_1 \
  --target-regions westeurope=2 northeurope=1 \
  --replica-count 2
```

Version names follow **semantic versioning** (e.g. `1.0.0`); `latest` resolves to the highest version when creating VMs. Replication regions can be updated later (`az sig image-version update`). Specialized image versions use `--os-state specialized` and produce VMs without an admin account prompt.

> 📌 **Exam note:** The source for an image version can be a VM, a managed image, a snapshot or another gallery version — questions usually just test that you know **definitions group, versions contain, galleries share**.

### Creating a VM from a gallery image

```azurecli
az vm create \
  --resource-group rg-compute-weu \
  --name vm-from-gallery \
  --image "/subscriptions/<sub>/resourceGroups/rg-gallery/providers/Microsoft.Compute/galleries/galProdImages/images/def-ubuntu-nginx/versions/1.0.0" \
  --admin-username azureadmin \
  --generate-ssh-keys

# or always use the newest version:
az vm create -g rg-compute-weu -n vm-from-gallery-latest \
  --image def-ubuntu-nginx \
  --gallery-image-definition def-ubuntu-nginx \
  --gallery-name galProdImages \
  --admin-username azureadmin --generate-ssh-keys
```

### Sharing

Sharing options for a gallery:

| Method | Scope |
|---|---|
| **RBAC** (default) | Subscriptions/users you grant roles to; cross-subscription and cross-tenant (with guest accounts) |
| **Role-based "Shared to subscriptions"** | Grant `Reader` on the gallery to other subscriptions |
| **Community gallery** | Public — anyone can list and use it |
| **Direct shared gallery** | Share with specific subscriptions/tenants without RBAC roles |

### Specialized capture caveats

- A specialized image retains the source VM's hostname, users and machine SID; use only for recovery or single-VM migration.
- You cannot capture a VM that is running Windows Sysprep (that generalizes it) and call it specialized.
- Linux specialized captures don't need `waagent -deprovision`.
- VMs from specialized versions are created **without** administrator credentials, because the source's credentials carry over.

> 💡 **Tip:** Azure Compute Gallery also stores **application versions** (gallery applications — packages like MSI/ZIP that VMs download at creation) and is now used to store **trusted-launch-ready** and **confidential VM** images. Expect at least one scenario asking you to "distribute a custom image to three regions with versioning" — the answer is always Compute Gallery, not a raw managed image or Storage blob.

## Managed images vs Compute Gallery

Raw "managed images" (a single-region, non-versioned artifact from `az image create`) still exist and still work, but are deprecated for new designs: no replication, no versioning, no scale. If both appear as options, Compute Gallery wins for anything beyond a one-off.

## Key takeaways

- Generalized images (Sysprep for Windows, `waagent -deprovision` for Linux) create unique-identity VMs; specialized images are byte-for-byte clones.
- Multiple VMs from a specialized image share hostname/SID — never use for fleets or domain join.
- Gallery hierarchy: **gallery → image definition → image versions**; versions replicate to target regions with configurable replica counts.
- Version names are semver; `latest` picks the highest version.
- `az vm generalize` must run before capturing a generalized image with the CLI.
- Sharing is via RBAC, subscription sharing, direct share, or community galleries.
- Managed images are legacy: single region, single "version".

## Hands-on challenge

Build a golden Ubuntu image with nginx preinstalled: create the VM, install nginx via cloud-init, run `waagent -deprovision+user`, then `generalize` and push it into a new gallery as version `1.0.0` replicated to two regions. Create two VMs from the image in both regions and verify nginx answers. Then add a Windows golden: capture with Sysprep and create a **specialized** definition, and explain in your notes which definition type you'd use for a domain-joined fleet and why.
