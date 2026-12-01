---
title: "Azure Resource Manager (ARM) and Bicep: Deploying as Code"
description: "How ARM works, idempotent deployments, JSON templates vs Bicep, what-if, deployment stacks, and template anatomy."
order: 4
duration: 20
objectives:
  - "Explain what Azure Resource Manager does and what a deployment is"
  - "Define idempotency and why ARM templates are declarative"
  - "Compare JSON ARM templates with Bicep"
  - "Use what-if and deployment stacks to manage changes safely"
  - "Read and deploy a simple Bicep template with tags"
examTopics:
  - "Prerequisite knowledge"
---

## What is Azure Resource Manager?

**Azure Resource Manager (ARM)** is the deployment and management layer for every Azure resource. When you click "Create" in the portal, run `az group create` in the CLI, or call a REST API directly, you are all talking to the same ARM service. ARM takes your request and turns it into the actual work — creating VMs, networks, disks — on the fabric beneath.

Key ARM concepts:

| Concept | Meaning |
|---|---|
| **Resource provider** | The service exposing a resource type, e.g. `Microsoft.Compute` (VMs), `Microsoft.Storage`, `Microsoft.Network` |
| **Template** | A JSON (or Bicep) file describing resources to create |
| **Deployment** | A single ARM operation that applies a template to a scope |
| **Declarative model** | You describe *the desired end state*, not the steps to get there |
| **Idempotency** | Applying the same template twice yields the same result — no duplicates |

**Declarative vs imperative** is the big idea. An imperative script says *do this, then that* ("create VM, then disk, then attach"). A declarative template says *this is what should exist* — and ARM figures out what to create, what to leave alone, and what to update. This is what makes templates **idempotent**: run the same template ten times and Azure converges to the described state; a second run typically does nothing. Imperative scripts, by contrast, fail or duplicate things on re-run.

> 💡 **Tip:** "Idempotent" simply means safe to repeat. If a deployment is idempotent, re-running it after a failure fixes the gap instead of creating a second copy — that's why Infrastructure as Code (IaC) pipelines can just be re-triggered.

## Templates: JSON vs Bicep

An **ARM template** is a JSON document with fixed sections (`parameters`, `variables`, `resources`, `outputs`). **Bicep** is Microsoft's newer, friendlier language that compiles *to* an ARM template — same engine, dramatically cleaner syntax, type checking, and modules. Microsoft's position: use Bicep for new work.

| | **ARM JSON** | **Bicep** |
|---|---|---|
| Language | JSON | Purpose-built DSL (Domain-Specific Language) |
| Readability | Verbose, deeply nested | Clean, minimal, readable |
| Compiles to | Itself (the engine's native format) | An ARM JSON template |
| Modularity | Nested/linked templates (clunky) | First-class `module` keyword |
| Tooling | Any JSON tooling | VS Code Bicep extension, `bicep build`/`decompile` |

The same storage account in both syntaxes:

```json
{
  "$schema": "https://schema.management.azure.com/schemas/2019-04-01/deploymentTemplate.json#",
  "contentVersion": "1.0.0.0",
  "resources": [
    {
      "type": "Microsoft.Storage/storageAccounts",
      "apiVersion": "2023-05-01",
      "name": "stdemosa001",
      "location": "[resourceGroup().location]",
      "sku": { "name": "Standard_LRS" },
      "kind": "StorageV2",
      "tags": { "env": "learn" }
    }
  ]
}
```

```bicep
resource storageAccount 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: 'stdemosa001'
  location: resourceGroup().location
  sku: {
    name: 'Standard_LRS'
  }
  kind: 'StorageV2'
  tags: {
    env: 'learn'
  }
}
```

Notice the template applies **tags on deploy** — declaring `env: learn` in the template means every deployment of it creates or updates the tag automatically, keeping your cost reporting consistent.

Anatomy, briefly: **`parameters`** are inputs (e.g. a storage account name passed at deploy time), **`variables`** are internal computations, **`resources`** is the heart — the list of resources to manage — and **`outputs`** return values (like a connection string) to the caller.

## what-if: preview before you commit

**`what-if`** answers "what would this deployment *change*?" without changing anything. ARM compares the template against current live resources and reports four actions:

- **+ Create** — resource doesn't exist yet,
- **~ Modify** — resource exists and properties would change,
- **- Delete** — resource exists but is not in the template (with incremental mode, it stays; this appears mainly with `--mode Complete`),
- **= Ignore** — exists and won't change.

```azurecli
az deployment group what-if \
  --resource-group rg-demo \
  --template-file main.bicep
```

```powershell
New-AzResourceGroupDeployment -WhatIf `
  -ResourceGroupName rg-demo `
  -TemplateFile main.bicep
```

> ⚠️ **Watch out:** There are two deployment modes. **Incremental** (the default) leaves existing resources not in the template untouched. **Complete** deletes resources in the resource group that the template doesn't mention. Running a narrow template with Complete mode on a shared group is how people accidentally wipe half their environment — always check the mode, and always run what-if first.

## Deployment stacks in a nutshell

**Deployment stacks** (GA since 2023) take ARM one step further: they deploy a template *and remember it*, treating the set of resources as one managed unit. With a stack you can:

- **Delete the whole stack** and all resources it manages in one command — perfect for dev/test environments,
- **Deny unauthorized changes** to managed resources with built-in `denyWriteAndDelete` locks,
- **Track** which resources belong to which logical deployment over time.

Basic usage:

```azurecli
az stack group create \
  --name stack-demo \
  --resource-group rg-demo \
  --template-file main.bicep \
  --deny-settings-mode denyWriteAndDelete \
  --yes
```

For AZ-104 you need the *concept*: a stack is a managed unit of ARM-deployed resources with locking and bulk lifecycle.

## Deploying with CLI and PowerShell

```azurecli
az deployment group create \
  --resource-group rg-demo \
  --template-file main.bicep \
  --parameters storageName=stdemosa001
```

```powershell
New-AzResourceGroupDeployment `
  -ResourceGroupName rg-demo `
  -TemplateFile main.bicep `
  -storageName stdemosa001
```

Both create a *deployment object* you can inspect later (search **Deployments** in the portal on the resource group) — including a full error log if a resource failed, which is far friendlier than a click-through wizard.

> 📌 **Exam note:** AZ-104 expects you to deploy and manage resources with templates and Bicep (a core domain is "Manage Azure identities and governance" plus general resource management). Know: incremental vs Complete mode, what-if, and that Bicep compiles to ARM JSON — it is not a separate engine.

## Key takeaways

- **ARM is the single management layer** behind portal, CLI, PowerShell, and REST — everything becomes a declarative request to the same engine.
- Templates are **declarative and idempotent**: describe the desired state, and repeated deployments converge instead of duplicating.
- **Bicep is the modern authoring language** — clean syntax and modules that compile to ARM JSON; JSON templates remain the engine's native format.
- Template anatomy: `parameters` (inputs), `variables` (internals), `resources` (the desired state), `outputs` (return values); tags can be declared in the template so every deployment reapplies them.
- **what-if previews** creates/modifies/deletes before you deploy — run it before anything risky, and know **Incremental** (default, additive) vs **Complete** (deletes unmanaged resources) modes.
- **Deployment stacks** group ARM-deployed resources into a managed unit with deny-locks and one-command cleanup.
- Deploy with `az deployment group create` or `New-AzResourceGroupDeployment`; each run produces an inspectable **deployment object** with full logs.

## Hands-on challenge

1. **Deploy your first Bicep template from Cloud Shell:**
   - In Cloud Shell (Bash), create the file:
   ```bash
   code main.bicep
   ```
   - Paste:
   ```bicep
   @description('Storage account name (globally unique, lowercase)')
   param storageName string

   resource stg 'Microsoft.Storage/storageAccounts@2023-05-01' = {
     name: storageName
     location: resourceGroup().location
     sku: { name: 'Standard_LRS' }
     kind: 'StorageV2'
     tags: { env: 'learn', managedBy: 'bicep' }
   }

   output blobEndpoint string = stg.properties.primaryEndpoints.blob
   ```
   - Save (Ctrl+S) and deploy twice to prove idempotency:
   ```bash
   az group create --name bicep-lab-rg --location eastus
   az deployment group create -g bicep-lab-rg -f main.bicep -p storageName=stdemosa$(shuf -i 1000-9999 -n 1)
   az deployment group create -g bicep-lab-rg -f main.bicep -p storageName=<same-name-as-above>
   ```
   - The second run should do nothing new (idempotent). Then preview a delete-style change with what-if, and clean up:
   ```bash
   az deployment group what-if -g bicep-lab-rg -f main.bicep -p storageName=<same-name-as-above>
   az group delete -n bicep-lab-rg --yes --no-wait
   ```
2. **Inspect the deployment in the portal:** open resource group **bicep-lab-rg** (before deleting it) → **Deployments** → open the latest run and read its inputs and outputs, including the `blobEndpoint` output your template declared.
