# The Salty Curmudgeons website

The public site for the podcast: https://www.thesaltycurmudgeons.com

It is an Angular site. Every page is built ahead of time as plain HTML and hosted on GitHub Pages. Episodes come from the [Buzzsprout feed](https://feeds.buzzsprout.com/2258948.rss) at build time, so publishing an episode on Buzzsprout is all it takes: the daily deploy adds it to the site.

## Run it locally
Needs Node 26 (24 also works).

```bash
npm ci
npm start          # http://localhost:4200
```

`npm start` downloads the episodes only the first time. Run `npm run episodes` to refresh them.

## Check it
```bash
npm test                          # episode loader
npm run build                     # fresh episodes and the finished site in dist/web/browser
npx playwright install chromium   # first time only
npm run e2e                       # browser and accessibility tests on the finished site
```

## Where things are
| Path | What it holds |
|---|---|
| `src/app/pages/` | Home, episode list, episode, The Curmudgeons, Listen, and 404 pages |
| `src/app/shared/links.ts` | Podcast app and social links |
| `src/styles.scss` | Colors, type, and shared styles |
| `scripts/episodes.mjs` | Turns the feed into episode data |
| `public/images/` | Optimized images used by the site |
| `art/` | Original artwork, not published |

## Deploy
Merging to `main` deploys. See [docs/git-branch-and-deploy.md](docs/git-branch-and-deploy.md). The domain's DNS is in the separate `saltyinfra` repo.
