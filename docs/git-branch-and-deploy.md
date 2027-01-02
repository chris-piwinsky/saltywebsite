# Git branching, PRs, and deploying

`main` is the live site. Every change goes through a branch and a pull request.

```mermaid
flowchart LR
  B["Branch"] --> PR["PR to main"]
  PR --> CI["CI: web-build-test"]
  CI -->|"fails"| B
  CI -->|"passes"| M["Squash and merge"]
  M --> Build
  Cron["Daily schedule"] --> Build
  Manual["Run workflow"] --> Build

  subgraph D["Deploy"]
    Build["build job<br/>feed, build, browser tests"] -->|"passes"| Publish["deploy job<br/>publish to Pages"]
  end

  Publish --> Live["Live site"]
  Build -.->|"fails"| Keep["Current site stays up"]
```

## Make a change
1. Start from an up-to-date `main`:
   ```bash
   git switch main
   git pull --prune
   git switch -c feat/my-change
   ```
   Use `feat/`, `fix/`, `docs/`, or `chore/`.
2. Make the change, then run the checks in the [README](../README.md#check-it).
3. Commit, push the branch, and open a pull request to `main`:
   ```bash
   git add -A
   git commit -m "Short description of the change"
   git push -u origin feat/my-change
   ```
4. When `web-build-test` and `terraform-validate` pass, **Squash and merge**, then delete the branch.

## What runs
| Workflow | When | What it does |
|---|---|---|
| **CI** (`ci.yml`) | Pull requests to `main` | Install, security audit, loader tests, build, browser tests. Also Terraform format and validation. |
| **Deploy** (`deploy.yml`) | Merge to `main`, daily at 11:23 UTC, or by hand | Install, loader tests, build with fresh episodes, browser tests, publish |
| **Deploy DNS** (`deploy-dns.yml`) | Merge to `main` that changes `infra/terraform`, or by hand | Plans and applies the [DNS records](dns.md) |
| **Dependabot** | Weekly, and monthly for Terraform | Opens pull requests for package, GitHub Actions, and Terraform provider updates |

Deploy repeats the tests because the daily run uses new episode data that no pull request has checked.

Only one deploy runs at a time. A running deploy is never cancelled.

## Deploy by hand
To publish a new episode right away: **Actions → Deploy → Run workflow** on `main`.

Then check that the episode is on https://www.thesaltycurmudgeons.com/episodes/ and plays.

## Roll back
1. On GitHub, open the pull request that caused the problem and choose **Revert**.
2. Merge the revert once CI passes. That deploys the previous version.

## When something goes wrong
| Problem | What to do |
|---|---|
| The build says it could not load the feed | Buzzsprout is unreachable. Run Deploy again later. |
| "Episode is missing a title, date, or audio link" | Fix that episode in Buzzsprout, then run Deploy again. |
| A new episode is missing | Check that it is public in Buzzsprout, then run Deploy. |
| Daily deploys have stopped | GitHub turns off scheduled runs after 60 days without activity in a public repo. Open **Actions → Deploy** and choose **Enable workflow**. |
| Deploy passed but the domain does not load | Check the Pages settings below, then [DNS](dns.md). |
| Dependabot's check fails at **Install** | The packages do not support each other yet. Close that pull request. |

## GitHub settings
- **Pages:** source is **GitHub Actions**, custom domain is `www.thesaltycurmudgeons.com`, and HTTPS is enforced.
- **Branch protection on `main`** (not set as of January 1, 2027): require a pull request and the `web-build-test` and `terraform-validate` checks.
- The site needs no secrets or variables. Deploy DNS uses the `production` environment: see [DNS setup](dns.md#one-time-setup).

## Upgrades
- **Angular:** use `npx ng update`, and move TypeScript at the same time. Dependabot skips TypeScript releases that could be outside Angular's supported range.
- **Node:** change `node-version` in both workflows, `@types/node`, and the README together.
