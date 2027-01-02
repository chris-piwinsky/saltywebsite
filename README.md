# The Salty Curmudgeons website

The public site for the podcast: **https://www.thesaltycurmudgeons.com**

An Angular site whose pages are all built ahead of time as plain HTML and hosted on GitHub Pages. There is no server, database, or sign-in. Publishing an episode on Buzzsprout is enough to get it on the site: a daily deploy picks it up.

```mermaid
flowchart LR
  Host["Podcast hosts"] -->|"publish an episode"| Buzz["Buzzsprout<br/>RSS feed + audio"]
  Dev["Code change"] -->|"merge to main"| Deploy["GitHub Actions<br/>Deploy"]
  Buzz -->|"feed, once a day<br/>and on every merge"| Deploy
  Deploy -->|"tested HTML, CSS, JS"| Pages["GitHub Pages"]
  Visitor["Visitor"] -->|"HTTPS"| Pages
  Visitor -->|"plays audio"| Buzz
```

## Documentation
| Doc | What it covers |
|---|---|
| [Architecture](docs/architecture.md) | Hosting topology, how a page and an episode get to a visitor, design decisions, security, and limits |
| [Git branching and deploy](docs/git-branch-and-deploy.md) | Branch → PR → CI → merge → Deploy, the daily deploy, rollback, troubleshooting, and GitHub settings |
| [DNS and infrastructure](docs/dns.md) | The domain's records, Terraform, AWS access, and setup |
| [Agent rules](AGENTS.md) | Conventions for people and coding agents |

## Structure
```text
src/app/pages/      Home, episode list, episode, The Curmudgeons, Listen, 404
src/app/episodes/   Episode data service and the episode rows
src/app/shared/     Links, and page titles and descriptions
src/styles.scss     Colors, type, and shared styles
scripts/            Loads the feed, and finishes the build (404, sitemap, robots)
infra/terraform/    The domain's DNS records
e2e/                Browser and accessibility tests on the built site
public/             Images and icons, published as they are
art/                Original artwork, not published
```

## Common content changes
| To change | Edit |
|---|---|
| Episode title, notes, or audio | The episode in Buzzsprout, then run **Deploy** or wait a day |
| Podcast app or social links | `src/app/shared/links.ts` |
| Host bios | `src/app/pages/about.html` |
| Home page headline and intro | `src/app/pages/home.html` |
| Menu and footer | `src/app/app.html` |
| Colors and type | `src/styles.scss` |

## Run it locally
Needs Node 26 (24 also works).

```bash
npm ci
npm start          # http://localhost:4200
```

`npm start` downloads the episodes only the first time. Run `npm run episodes` to refresh them.

## Check it
Run these in order. The browser tests use the built site.

```bash
npm test                          # episode loader
npm run build                     # fresh episodes, and the finished site in dist/web/browser
npx playwright install chromium   # first time only
npm run e2e                       # browser and accessibility tests, desktop and phone
```

## Deploy
Merging a pull request to `main` deploys the site. Changes in `infra/terraform` also update live DNS, so [preview the plan](docs/dns.md#change-a-record) first. To deploy by hand: **Actions → Deploy → Run workflow**. See [Git branching and deploy](docs/git-branch-and-deploy.md).
