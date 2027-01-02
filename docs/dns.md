# DNS and infrastructure

Terraform in `infra/terraform` manages the two Route 53 records that point the domain at GitHub Pages:

| Record | Type | Points to |
|---|---|---|
| `thesaltycurmudgeons.com` | A | GitHub Pages' four IP addresses |
| `www.thesaltycurmudgeons.com` | CNAME | `chris-piwinsky.github.io` |

The hosted zone and the domain registration are not managed here.

This used to be the separate `saltyinfra` repo. The AWS role and the Terraform Cloud workspace still have that name, because renaming them would mean rebuilding them for no benefit.

## Deploy topology

```mermaid
flowchart LR
  subgraph GitHub["GitHub (saltywebsite repo)"]
    Main["main branch"]
    Deploy["Deploy DNS workflow<br/>production environment"]
  end

  subgraph TFC["Terraform Cloud"]
    State[("Workspace saltyinfra<br/>state only")]
  end

  subgraph AWS
    OIDC["GitHub OIDC provider"]
    Role["Role<br/>github-actions-saltyinfra"]
    Zone["Route 53 zone<br/>thesaltycurmudgeons.com"]
  end

  Main -->|"merge that changes<br/>infra/terraform"| Deploy
  Deploy <-->|"TF_API_TOKEN:<br/>read and save state"| State
  Deploy -->|"1. identity token"| OIDC
  OIDC -->|"2. short-lived credentials"| Role
  Role -->|"3. create or update<br/>two records"| Zone
```

Terraform runs on the GitHub Actions machine. Terraform Cloud only stores the state, so its workspace must use **Local** execution.

## Deploy sequence

```mermaid
sequenceDiagram
  autonumber
  participant GH as GitHub Actions
  participant AWS as AWS IAM / STS
  participant TFC as Terraform Cloud
  participant R53 as Route 53

  GH->>AWS: Identity token for saltywebsite, production environment
  AWS->>AWS: Check the role's trust policy
  AWS-->>GH: Short-lived credentials
  GH->>TFC: terraform init, read state
  GH->>R53: Read the live records
  GH->>GH: terraform plan, saved to a file
  GH->>R53: terraform apply, only what the saved plan contains
  GH->>TFC: Save state
```

## Change a record
Merging a change in `infra/terraform` applies it to live DNS. CI checks only the format and syntax, so **preview the plan before merging**. It reads live DNS and changes nothing:

```bash
cd infra/terraform
terraform login                              # once per machine
terraform init
AWS_PROFILE=<your profile> terraform plan
```

Needs Terraform 1.17.3, and a profile that can read this hosted zone. Put the plan's summary line in the pull request. Do the same for Dependabot's provider updates, which should say **No changes**.

After merging, check the **Deploy DNS** run and then https://www.thesaltycurmudgeons.com.

To undo a change, revert the pull request and merge the revert. Records have a 300-second TTL, so most visitors see the correction within about five minutes. If a deploy cannot fix it, correct the record by hand in the Route 53 console, then make the code match.

## Removing or replacing a record
Some changes, such as turning the `www` CNAME into another record type, need the old record deleted first. The deploy role cannot do that on purpose. An administrator does it from a Mac:
1. Remove `prevent_destroy` from that record on a branch, and make the change.
2. Run `terraform plan -out=tfplan` with an administrator profile and read it closely.
3. Run `terraform apply tfplan`.
4. Put `prevent_destroy` back, confirm the plan says **No changes**, and merge.

Expect a short outage while the record is missing.

## Access and safeguards
| Who | Can | Cannot |
|---|---|---|
| Deploy role | Read the zone. Create or update the two records. | Delete records, write record types other than A and CNAME, touch other names or zones, or use any other AWS service |
| CI on pull requests | Run format and validation checks | Reach AWS or Terraform Cloud |
| The site's Deploy workflow | Publish to GitHub Pages | Reach AWS or Terraform Cloud |

- The role trusts this repo's `production` environment, not a branch. **The environment must allow only `main`**, or a workflow on another branch could use the role.
- Removing either record takes the site offline. `prevent_destroy` makes Terraform refuse, and the role is not allowed to delete records.
- This repo is public, so its deploy logs are too. Do not add secret values to the Terraform code or its outputs.
- **If the GitHub Pages site is ever shut down, remove these records first.** DNS that points at an unclaimed Pages site could let someone else publish on this domain.

## Decisions
| Decision | Why |
|---|---|
| Same repo as the site, separate workflow | The records exist only for this site, but the daily episode deploy should never touch DNS. |
| State in Terraform Cloud | Every run needs to know what earlier runs created. `photoalbum` uses the same service. |
| GitHub OIDC instead of AWS keys | There is no long-lived key to leak or rotate. |
| One environment | There is one live domain and nothing to stage. |
| The hosted zone is looked up, not managed | A Terraform mistake cannot delete the whole zone. |

## When something goes wrong
| Problem | What to do |
|---|---|
| Fails at **Configure AWS credentials** | Check the `AWS_DEPLOY_ROLE_ARN` secret, and that the role's trust policy in AWS matches `docs/iam/trust-policy.json`. |
| Fails at **Terraform init** | `TF_API_TOKEN` is missing, wrong, or expired. Create a new one. |
| `AccessDenied` from Route 53 | The role's policy differs from `docs/iam/deploy.json`, the change needs a delete, or it uses a record type other than A or CNAME. |
| `Instance cannot be destroyed` | `prevent_destroy` is working. See [Removing or replacing a record](#removing-or-replacing-a-record). |
| The state is locked | Make sure no other run is active, then run `terraform force-unlock <lock ID>`. |
| Terraform wants to create records that already exist | The state is missing. Stop, and see [Rebuilding lost state](#rebuilding-lost-state). |

## One-time setup
**Terraform Cloud**
1. In the organization `chrispiwinsky-training`, create a **CLI-driven** workspace named `saltyinfra`.
2. Under **Settings → General**, set **Execution Mode** to **Local**. Leave remote state sharing off.
3. Create an API token at https://app.terraform.io/app/settings/tokens. It is shown only once. Note when it expires: DNS deploys stop working then.

**AWS**
1. Make sure IAM has the identity provider `token.actions.githubusercontent.com` with the audience `sts.amazonaws.com`. All repos in the account share it.
2. Create the role `github-actions-saltyinfra` with [`iam/trust-policy.json`](iam/trust-policy.json) as its trust policy and [`iam/deploy.json`](iam/deploy.json) as its only permissions policy. Replace `<ACCOUNT_ID>` and `<HOSTED_ZONE_ID>` first, and do not commit the filled-in versions.

The files are the record of what the role should allow. When one changes, an administrator must also update the role in AWS.

**GitHub**
1. Create the environment `production`. Under **Deployment branches and tags**, allow only `main`.
2. Add the environment secrets `AWS_DEPLOY_ROLE_ARN` (the role's ARN, from its page in IAM) and `TF_API_TOKEN` (the Terraform Cloud token).

## Rebuilding lost state
The records stay live without the state, so **import them instead of creating them**. Add a temporary `infra/terraform/imports.tf`:

```hcl
import {
  to = aws_route53_record.apex
  id = "${data.aws_route53_zone.selected.zone_id}_${local.domain_name}_A"
}

import {
  to = aws_route53_record.www
  id = "${data.aws_route53_zone.selected.zone_id}_www.${local.domain_name}_CNAME"
}
```

Run `terraform plan` and check that it says `2 to import, 0 to add, 0 to change, 0 to destroy` before applying. Delete the file afterwards.
