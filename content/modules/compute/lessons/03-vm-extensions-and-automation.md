---
title: "VM Extensions and Automation"
description: "Configure VMs after deployment with extensions, cloud-init and custom/user data, and choose between passwords and SSH keys."
order: 3
duration: 15
objectives:
  - "Deploy and manage VM extensions (Custom Script, DSC, Azure Monitor agent)"
  - "Use cloud-init to configure Linux VMs at first boot"
  - "Distinguish custom data from user data"
  - "Choose between password and SSH key authentication"
examTopics:
  - "AZ-104: Deploy and manage Azure compute resources"
---

A freshly created VM is a blank machine. Azure gives you several mechanisms to configure it — at creation time with **cloud-init/custom data**, or after creation with **VM extensions**. The exam expects you to know which tool solves which problem and, importantly, which ones run *once* versus which can be re-run.

## VM extensions

A **VM extension** is a small piece of software Azure runs inside the VM to perform configuration or management. Extensions are attached to the VM resource, executed by the **VM Agent** (installed by default on Marketplace images), and can be installed at VM creation or any time afterwards.

Common extensions:

| Extension | Purpose | Notes |
|---|---|---|
| **Custom Script Extension (CSE)** | Download and run a script (PowerShell/Bash) | Runs *once* per VM per config; classic "install IIS" tool |
| **PowerShell Desired State Configuration (DSC)** | Declare desired OS state; auto-remediates drift | Handles config files, features, packages |
| **Azure Monitor Agent (AMA)** | Collects logs/metrics to Log Analytics/Data Collection Rules | Replaces legacy Log Analytics/Diagnostics agents |
| **Network Watcher / AEM / VMAccess** | Diagnostics, monitoring, access reset | VMAccess resets SSH keys/passwords |
| **Application Health** | Reports health to load balancer/scale set | Used by rolling upgrades |

### Custom Script Extension

```azurecli
az vm extension set \
  --resource-group rg-compute-weu \
  --vm-name vm-web01 \
  --name CustomScriptExtension \
  --publisher Microsoft.Compute \
  --settings '{"fileUris":["https://mystorageacct.blob.core.windows.net/scripts/install-nginx.sh"]}' \
  --protected-settings '{"commandToExecute":"./install-nginx.sh"}'
```

Windows equivalent uses `--name CustomScriptExtension --publisher Microsoft.Compute` with `commandToExecute: powershell -ExecutionPolicy Unrestricted -File install-iis.ps1`. Secrets go into `protectedSettings`, which is encrypted and not shown in `az vm extension show` output.

> ⚠️ **Watch out:** The Custom Script Extension runs only **once** with the same settings. Re-running it requires changing the settings (e.g. bumping a timestamp parameter) or removing/re-adding it. If a scenario says "the script must run on every boot", CSE is the wrong answer — use cloud-init per-boot directives or a real configuration-management tool.

### PowerShell DSC

DSC declares *state* rather than steps: you write a `.ps1` configuration, compile it to a `.mof`, and Azure enforces it.

```powershell
configuration InstallIIS {
    Node localhost {
        WindowsFeature WebServer {
            Ensure = 'Present'
            Name   = 'Web-Server'
        }
    }
}
InstallIIS
# publishes the resulting localhost.mof into a zip with DSC extension:
Publish-AzVMDscConfiguration -ConfigurationPath .\InstallIIS.ps1 `
  -OutputArchivePath .\InstallIIS.zip

Set-AzVMDscExtension -ResourceGroupName rg-compute-weu `
  -VMName vm-web01 -ArchiveBlobName InstallIIS.zip `
  -ArchiveStorageAccountName mystorageacct -ConfigurationName InstallIIS
```

Unlike CSE, DSC continuously enforces state: if someone uninstalls IIS, DSC (with the default push/pull behavior on the node) can restore it.

### Azure Monitor Agent

The **Azure Monitor Agent (AMA)** collects logs and performance counters from VMs and sends them to a Log Analytics workspace according to **Data Collection Rules (DCRs)**. One AMA can serve multiple DCRs, and DCRs can target many VMs — this is the current standard for VM monitoring, replacing the deprecated Microsoft Monitoring Agent and Azure Diagnostics extension.

```azurecli
az monitor data-collection rule create \
  --resource-group rg-compute-weu \
  --name dcr-vm-logs \
  --location westeurope \
  --workspace-data-sources performance-counters '{\"counterSpecifiers\":[\"\\\\Processor(_Total)\\\\% Processor Time\"],\"streams\":[\"Microsoft-Perf\"],\"samplingFrequencyInSeconds\":60}' \
  --destinations log-analytics '{"workspaceResourceId":"/subscriptions/<sub>/resourceGroups/rg-observability/providers/microsoft.operationalinsights/workspaces/law-prod"}'

az monitor data-collection rule association create \
  --name assoc-vm-web01 \
  --rule-id "$(az monitor data-collection rule show -g rg-compute-weu -n dcr-vm-logs --query id -o tsv)" \
  --resource "/subscriptions/<sub>/resourceGroups/rg-compute-weu/providers/Microsoft.Compute/virtualMachines/vm-web01"
```

## Installing extensions via ARM templates

In an ARM/Bicep template, extensions are child resources of the VM:

```json
{
  "type": "Microsoft.Compute/virtualMachines/extensions",
  "name": "[concat(variables('vmName'), '/installnginx')]",
  "apiVersion": "2023-03-01",
  "location": "[resourceGroup().location]",
  "dependsOn": ["[resourceId('Microsoft.Compute/virtualMachines', variables('vmName'))]"],
  "properties": {
    "publisher": "Microsoft.Compute",
    "type": "CustomScriptExtension",
    "typeHandlerVersion": "1.10",
    "autoUpgradeMinorVersion": true,
    "settings": {
      "fileUris": ["https://mystorageacct.blob.core.windows.net/scripts/install-nginx.sh"]
    },
    "protectedSettings": {
      "commandToExecute": "sh install-nginx.sh"
    }
  }
}
```

> 📌 **Exam note:** The VM **must be running** to install an extension. If a template deploys a VM in a deallocated state, the extension fails. Also remember `autoUpgradeMinorVersion` lets the handler update itself.

## cloud-init for Linux

**cloud-init** is the Linux industry standard for first-boot configuration. Azure's Linux Marketplace images support it natively: you pass YAML, and it runs during provisioning — creating users, writing files, installing packages *before* the VM reports as ready. It is faster and more flexible than CSE for Linux, and it runs **once at first boot**.

```yaml
#cloud-config
package_upgrade: true
packages:
  - nginx
  - git
write_files:
  - path: /var/www/html/index.html
    content: |
      <h1>Deployed by cloud-init</h1>
users:
  - name: deployuser
    groups: sudo
    shell: /bin/bash
    sudo: ALL=(ALL) NOPASSWD:ALL
    ssh_authorized_keys:
      - ssh-rsa AAAAB3Nza...user@laptop
runcmd:
  - systemctl enable nginx
  - systemctl start nginx
```

```azurecli
az vm create \
  --resource-group rg-compute-weu \
  --name vm-cloudinit \
  --image Ubuntu2204 \
  --admin-username azureadmin \
  --generate-ssh-keys \
  --custom-data cloud-init.yaml

# troubleshoot what cloud-init did:
az vm run-command invoke -g rg-compute-weu -n vm-cloudinit \
  --command-id RunShellScript --scripts "cat /var/log/cloud-init-output.log"
```

## Custom data vs user data

| Aspect | Custom data | User data |
|---|---|---|
| What it is | Data passed at VM creation, consumed by cloud-init (Linux) or as an unattend script (Windows) | Arbitrary blob attached to the VM resource |
| Availability | Only during **first boot** (cloud-init consumes it) | Persisted; retrievable at **any time** via Instance Metadata Service (IMDS) |
| Retrieve | `/var/lib/waagent/CustomData` or IMDS during provisioning | `http://169.254.169.254/metadata/instance/compute/userData?api-version=2021-01-01&format=text` (base64) |
| Update | Not after creation | Can be updated on the VM/scale-set VM |
| Size limit | 64 KB | 64 KB |

> 💡 **Tip:** If a question wants data readable *throughout* the VM's life (e.g. an app config fetched from IMDS), the answer is **user data**. If it's a one-time bootstrap script, it's **custom data / cloud-init**.

## Password vs SSH keys at creation

- **Windows VMs**: username + password, or you can leave credentials unset and use Azure AD/Entra-based login. Passwords have complexity requirements; Azure validates them.
- **Linux VMs**: either a password or an **SSH key pair**. Keys are recommended: `az vm create --generate-ssh-keys` creates `~/.ssh/id_rsa`/`.id_rsa.pub` (or use `--ssh-key-values` with an existing public key or a key in Azure Key Vault). SSH keys can't be brute-forced like passwords, and the private key never leaves your machine.

## Key takeaways

- VM extensions run inside the VM via the VM Agent; the VM must be running when they're installed.
- Custom Script Extension runs once per unique configuration; DSC enforces ongoing desired state; Azure Monitor Agent ships logs/metrics via Data Collection Rules.
- cloud-init is the preferred Linux first-boot configurator; logs live in `/var/log/cloud-init-output.log`.
- Custom data = first-boot bootstrap only; user data = persisted, updatable, readable from IMDS at any time.
- Secrets for extensions belong in `protectedSettings`, not `settings`.
- Prefer SSH keys for Linux VMs; `--generate-ssh-keys` or Key Vault-stored keys.
- Both custom and user data are limited to 64 KB.

## Hands-on challenge

Deploy an Ubuntu VM with cloud-init that upgrades packages, installs Docker, adds a `deploy` user with your SSH key, and writes a version file. Then: (1) use `az vm run-command invoke` to print `cloud-init status --long`; (2) update the VM's **user data** with a JSON config and retrieve it from inside the VM via the Instance Metadata Service; (3) install the Custom Script Extension to run a second script and observe that it will not re-run unless settings change.
