# AGENTS.md

Public podcast site, https://www.thesaltycurmudgeons.com. Angular 22, prerendered to static HTML, on GitHub Pages. `README.md` has the commands and layout.

## Rules
- Make changes locally. Do not commit, create branches, push, or open PRs unless the user explicitly asks. Merging to `main` deploys.
- Keep it static and simple: no sign-in, API, database, or server unless the user asks.
- Every page must be prerendered and work without JavaScript. Add new pages to `app.routes.ts` and to the list in `scripts/finish-build.mjs`.
- Keep existing web addresses working: `/`, `/about`, `/episodes`, `/platforms`, and the episode pages.
- Do not load the feed in the browser. Buzzsprout's redirect breaks cross-origin requests, which left the old Episodes page empty.
- Do not edit `src/app/episodes/episodes.json`; the build generates it.
- `infra/terraform` changes live DNS when merged, and removing a record takes the site offline. Never run `terraform apply` or `terraform destroy` unless explicitly asked. Read `docs/dns.md` first.
- No secrets or browser captures (`*.har`) in git.

## Supporting the live site
For a problem on the live site, a failed deploy, or a health check, follow `.claude/skills/site-support/SKILL.md`. Start with `.claude/skills/site-support/checkup.sh`.

## Conventions
- Standalone components, `inject()`, signals, OnPush. Files are `name.component.ts` with `name.html` and `name.scss`; classes have no `Component` suffix.
- Use the CSS variables in `src/styles.scss`. Cobalt is the cover's background, red is for the polo shirts and actions.
- Every page sets its title and description through `Seo`.
- Host names are written Riptide, Blaze, and KillJoy.

## Before finishing
Run `npm test`, `npm run build`, and `npm run e2e`, in that order: the browser tests use the built site. For `infra/terraform`, run `terraform fmt -check`, `terraform init -backend=false`, and `terraform validate`. Report failures with their output.
