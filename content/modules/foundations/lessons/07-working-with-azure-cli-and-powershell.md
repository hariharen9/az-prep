---
title: "Working with Azure CLI and Azure PowerShell"
description: "Install and authenticate the two command-line tools, deploy templates, learn day-1 commands, and know when to use Bash vs PowerShell."
order: 7
duration: 20
objectives:
  - "Install the Azure CLI and the Az PowerShell module locally"
  - "Authenticate with az login and Connect-AzAccount"
  - "Deploy an ARM/Bicep template from the command line"
  - "Work with variables in both Bash and PowerShell"
  - "Compare Azure PowerShell and CLI syntax and choose the right tool"
examTopics:
  - "Prerequisite knowledge"
---

## Two tools, one platform

Azure gives administrators two official command-line tools. Both talk to the same ARM layer (the portal and REST APIs too — remember, one engine underneath):

| | **Azure CLI** | **Azure PowerShell** |
|---|---|---|
| Command style | `az <group> <command>` | `<Verb>-Az<Noun>` |
| Runs in | Any shell: Bash, cmd, PowerShell, Cloud Shell | PowerShell sessions |
| Default output | JSON (change with `-o table`) | Formatted objects (tables by default) |
| Best for | Linux/DevOps engineers, CI/CD, cross-platform scripts | Windows admins, automation with object pipelines |
| Install size | Small (~50 MB) | Larger (module set per service) |

> 💡 **Tip:** You do not have to pick a favorite. Both tools can manage 100% of Azure, and Cloud Shell offers both with one dropdown switch. Learn one well, be able to *read* the other — exam questions freely mix both.

## Installing locally

**Azure CLI** (Windows, macOS, Linux):

```bash
# Windows (winget or the MSI from learn.microsoft.com/cli/azure/install-azure-cli-windows)
winget install --id Microsoft.AzureCLI

# Linux (Ubuntu/Debian)
curl -sL https://aka.ms/InstallAzureCLIDeb | sudo bash

# macOS
brew install azure-cli

# Verify
az version
```

**Azure PowerShell** — requires PowerShell 7 (cross-platform) and installs the Az module:

```powershell
# Install for the current user only (no admin rights needed)
Install-Module -Name Az -Repository PSGallery -Scope CurrentUser

# Verify
Get-InstalledModule Az
Connect-AzAccount
```

> ⚠️ **Watch out:** Don't mix the old `AzureRM` module with `Az` — AzureRM is retired; anything referencing it is outdated. Also, in PowerShell the Az module auto-loads submodules on first use; `Install-Module Az` installs the whole family, which is why it takes a few minutes.

## Authenticating

```bash
# Azure CLI — opens a browser for interactive sign-in
az login

# List your subscriptions and pick one explicitly
az account list --output table
az account set --subscription "My Subscription Name"
```

```powershell
# Azure PowerShell — same interactive flow
Connect-AzAccount

# List and select a subscription (subscription is the context object)
Get-AzSubscription
Set-AzContext -Subscription "My Subscription Name"
```

Both commands open a browser (or give you a device code on a headless machine: `az login --use-device-code`). For unattended automation you'd use a **service principal** or **managed identity** instead — covered in the identity module. The key concept: you sign in with an *identity* from Microsoft Entra ID, and your commands run under whatever *subscription context* is active.

## Deploying an ARM/Bicep template

```bash
# CLI
az group create --name cli-lab-rg --location eastus
az deployment group create \
  --resource-group cli-lab-rg \
  --template-file main.bicep \
  --parameters storageName=stclilab001
```

```powershell
# Azure PowerShell
New-AzResourceGroup -Name cli-lab-rg -Location eastus
New-AzResourceGroupDeployment `
  -ResourceGroupName cli-lab-rg `
  -TemplateFile main.bicep `
  -storageName stclilab001
```

Notice the mapping: `az deployment group create` ↔ `New-AzResourceGroupDeployment`; `az group create` ↔ `New-AzResourceGroup`. The verbs rhyme across tools, which makes switching less painful.

## Variables: Bash vs PowerShell

```bash
# Bash — no spaces around =, $ to read
rgName="bicep-lab-rg"
location="eastus"
az group create --name $rgName --location $location

# Query (JMESPath) into a variable
vmId=$(az vm show -g $rgName -n myVM --query id -o tsv)
echo $vmId
```

```powershell
# PowerShell — $ to read AND write, objects not strings
$rgName = "bicep-lab-rg"
$location = "eastus"
New-AzResourceGroup -Name $rgName -Location $location

# Capture a whole object, then read properties
$vm = Get-AzVM -ResourceGroupName $rgName -Name myVM
$vm.HardwareProfile.VmSize
```

The deepest difference: **Bash variables hold strings** and you parse output with `--query` (JMESPath); **PowerShell variables hold .NET objects** and you navigate properties directly, or filter with `Where-Object` and reshape with `Select-Object`.

> 📌 **Exam note:** The exam presents commands from both tools in the same question sets. Learn the verb mapping — `az group create`/`New-AzResourceGroup`, `az deployment group what-if`/`New-AzResourceGroupDeployment -WhatIf` — and you can answer whichever dialect appears.

## A syntax comparison you'll reuse

| Task | Azure CLI | Azure PowerShell |
|---|---|---|
| Sign in | `az login` | `Connect-AzAccount` |
| Create resource group | `az group create -n rg1 -l eastus` | `New-AzResourceGroup -Name rg1 -Location eastus` |
| List resource groups | `az group list -o table` | `Get-AzResourceGroup` |
| Deploy template | `az deployment group create -g rg1 -f main.bicep` | `New-AzResourceGroupDeployment -ResourceGroupName rg1 -TemplateFile main.bicep` |
| what-if | `az deployment group what-if ...` | `New-AzResourceGroupDeployment -WhatIf ...` |
| Tag a resource | `az tag create --resource-id <id> --tags env=prod` | `New-AzTag -ResourceId <id> -Tag @{env="prod"}` |
| Delete resource group | `az group delete -n rg1 --yes` | `Remove-AzResourceGroup -Name rg1 -Force` |

## Cloud Shell persistence and day-1 habits

Recall from lesson 2: Cloud Shell ships both tools pre-authenticated. Only the `clouddrive` mount (an Azure file share) persists; the container's other files reset per session. Two habits that pay off immediately:

1. **Always set an explicit context** when you have more than one subscription — wrong-subscription mistakes are the classic beginner accident.
2. **Preview destructive commands** — get used to `-o table`/`Format-Table` before a `delete`, and prefer what-if over trial-and-error on anything shared.

Day-1 command shortlist:

```bash
az account show                       # current subscription context
az config get defaults                # check configured defaults
az group list -o table                # what exists?
az resource list -o table             # every resource in the subscription
az vm list -d -o table                # VMs with power state
```

## Key takeaways

- Azure CLI (`az`, any shell, JSON-first) and Azure PowerShell (`Verb-AzNoun`, object pipeline) both drive the same ARM engine — learn one, read both.
- Install CLI via `winget`/`brew`/aka.ms script; install Azure PowerShell with `Install-Module -Name Az -Scope CurrentUser`; AzureRM is retired.
- `az login` / `Connect-AzAccount` authenticate through Microsoft Entra ID; `az account set` / `Set-AzContext` choose the active subscription — set it explicitly when you have several.
- Template deployment: `az deployment group create` ↔ `New-AzResourceGroupDeployment`, with `--parameters` / `-storageName` style parameter passing, and what-if variants in both.
- Bash holds string variables and queries output with `--query` (JMESPath); PowerShell holds objects and navigates properties directly — the fundamental philosophical difference.
- In Cloud Shell, only `clouddrive` persists between sessions; the tools themselves arrive pre-installed and pre-authenticated.

## Hands-on challenge

1. **Install or use Cloud Shell, then run a bilingual script:**
   - In Cloud Shell (Bash):
   ```bash
   rg="cli-challenge-rg"; loc="eastus"
   az group create -n $rg -l $loc
   az group list -o table | grep $rg
   ```
   - Now switch the Cloud Shell dropdown to **PowerShell** and run:
   ```powershell
   Get-AzResourceGroup -Name cli-challenge-rg
   Remove-AzResourceGroup -Name cli-challenge-rg -Force
   ```
   - You just managed the same environment with both tools — and cleaned up.
2. **Deploy and verify a template from the CLI:**
   - Reuse the `main.bicep` from the ARM lesson (or write a minimal storage account template) saved in `clouddrive`, then:
   ```bash
   az login   # no-op in Cloud Shell, required locally
   az group create -n deploy-lab-rg -l westeurope
   az deployment group create -g deploy-lab-rg -f main.bicep -p storageName=stclilab$RANDOM
   az deployment group list -g deploy-lab-rg -o table
   az group delete -n deploy-lab-rg --yes --no-wait
   ```
