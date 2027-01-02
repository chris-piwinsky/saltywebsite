# Architecture

## Overview
- **Site:** Angular 22. Every page is prerendered to HTML during the build, then becomes interactive in the browser.
- **Content:** Episodes come from the Buzzsprout RSS feed at build time. Everything else is in this repo.
- **Hosting:** GitHub Pages, published by GitHub Actions.
- **DNS:** Route 53, managed by Terraform in `infra/terraform`. See [DNS and infrastructure](dns.md).
- **Audio:** streamed by the visitor's browser from Buzzsprout. The site never stores or proxies it, so plays still count in Buzzsprout's statistics.

## Topology

```mermaid
flowchart TB
  Visitor["Visitor's browser"]

  subgraph AWS["AWS"]
    DNS["Route 53<br/>thesaltycurmudgeons.com"]
  end

  subgraph GitHub["GitHub (saltywebsite repo)"]
    Actions["Actions<br/>CI and Deploy"]
    Pages["GitHub Pages<br/>static files + HTTPS certificate"]
  end

  subgraph Buzzsprout
    Feed["RSS feed"]
    Audio[("Episode audio")]
  end

  Visitor -->|"1. look up the domain"| DNS
  Visitor -->|"2. HTTPS"| Pages
  Visitor -->|"3. stream when played"| Audio
  DNS -.->|"A and CNAME records"| Pages
  Actions -->|"publishes the built site"| Pages
  Feed -->|"read during each build"| Actions
```

## How a visit works

```mermaid
sequenceDiagram
  autonumber
  actor Visitor
  participant DNS as Route 53
  participant Pages as GitHub Pages
  participant Buzz as Buzzsprout

  Visitor->>DNS: www.thesaltycurmudgeons.com
  DNS-->>Visitor: GitHub Pages address
  Visitor->>Pages: GET /episodes/the-pet-peeves/
  Pages-->>Visitor: Finished HTML with title, notes, and player
  Visitor->>Pages: GET CSS, JavaScript, images, fonts
  Note over Visitor: The page is readable before any JavaScript runs
  Visitor->>Buzz: Press play
  Buzz-->>Visitor: Redirect to the audio file, then the stream
```

- The bare domain `thesaltycurmudgeons.com` and plain HTTP both redirect to `https://www.thesaltycurmudgeons.com`.
- An address without the final slash, such as `/about`, redirects to `/about/`.
- An unknown address returns `404.html` with a real 404 status.

## How an episode gets on the site

```mermaid
sequenceDiagram
  autonumber
  participant Host as Podcast host
  participant Buzz as Buzzsprout
  participant Deploy as Deploy workflow
  participant Pages as GitHub Pages

  Host->>Buzz: Publish episode
  Note over Deploy: Daily schedule, a merge, or a manual run
  Deploy->>Buzz: Download RSS feed (up to 3 tries)
  Buzz-->>Deploy: All episodes
  Deploy->>Deploy: Check and clean titles, dates, notes
  Deploy->>Deploy: Build one page per episode, sitemap, 404
  Deploy->>Deploy: Run browser tests on the built site
  alt Everything passes
    Deploy->>Pages: Publish
  else Any step fails
    Note over Deploy,Pages: Nothing is published. The current site stays up.
  end
```

`scripts/episodes.mjs` also tidies the feed's titles:

| Feed title | On the site |
|---|---|
| `The Salty Curmudgeons Season 4 Episode IV - Who's Trump Thumpin Now?` | **Who's Trump Thumpin Now?** Season 4, episode 4 |
| `Riptide Pinch of Salt - The Joys & Benefits of Being Fun Sized` | **The Joys & Benefits of Being Fun Sized** Pinch of Salt |
| `Bonus St. Jude's Episode With Cindy & Adelin Bruce` | **St. Jude's Episode With Cindy & Adelin Bruce** Bonus |

## Pages
| Address | Source | Notes |
|---|---|---|
| `/` | `pages/home` | Latest episode with a player, and five recent ones |
| `/episodes/` | `pages/episode-list` | Every episode, by year |
| `/episodes/<title>/` | `pages/episode` | One per episode, with player and notes |
| `/about/` | `pages/about` | The three hosts |
| `/platforms/` | `pages/listen` | Podcast app links. Keeps the old site's address. |
| `404.html` | `pages/not-found` | Hidden from search engines |

The build also writes `sitemap.xml` and `robots.txt`, and stops if any page is missing.

## Design decisions
| Decision | Why |
|---|---|
| Prerender every page | Search engines and link previews see real content, and pages work without JavaScript. |
| Load the feed at build time, not in the browser | Buzzsprout redirects the feed in a way browsers block. That left the previous site's Episodes page empty. |
| Stop the deploy when the feed is empty or broken | An old episode list is better than none. |
| GitHub Pages instead of S3 and CloudFront | It covers hosting, HTTPS, and deploys with nothing to run. |
| The browser's own audio player | It is accessible, familiar on phones, and needs no code. |
| Number repeated titles from the oldest | When a title repeats, the newer episode's address gets `-2`, so existing links do not change. |

## Security
- The site has no secrets, accounts, forms, or analytics, and sets no cookies. Buzzsprout serves the audio under its own policies.
- Deploys use GitHub's short-lived tokens. Only the deploy job can publish to Pages.
- CI fails on known high or critical vulnerabilities, and Dependabot proposes updates weekly.
- Episode notes are reduced to plain text, so HTML in the feed cannot run on the site.

## Limits
- GitHub Pages cannot set custom response headers, such as a content security policy. Moving to CloudFront, as in `photoalbum`, would be the way to get them.
- A new episode can take up to a day to appear unless someone runs **Deploy**.
- Renaming an episode in Buzzsprout changes its page address, and the old address returns 404.
- Links inside episode notes appear as plain text.
