# Git branching, PRs, and deploying

`main` is the live site. Every change goes through a branch and a pull request.

## Make a change
1. Start from an up-to-date `main`:
   ```bash
   git switch main
   git pull --prune
   git switch -c feat/my-change
   ```
2. Make the change, then run the checks in the [README](../README.md#check-it).
3. Commit, push the branch, and open a pull request to `main`.
4. Wait for the `web-build-test` check to pass, then **Squash and merge**.

## What happens after the merge
`deploy.yml` downloads the episodes, builds the site, tests it, and publishes it to GitHub Pages. It also runs every day, to pick up new episodes. To publish one sooner: **Actions → Deploy → Run workflow**.

If any step fails, nothing is published and the current site stays up.

## When something goes wrong
| Problem | What to do |
|---|---|
| The build says it could not load the feed | Buzzsprout is unreachable. Run Deploy again later. |
| "Episode is missing a title, date, or audio link" | Fix that episode in Buzzsprout, then run Deploy again. |
| A new episode is missing | Check that it is public in Buzzsprout, then run Deploy. |
| Daily deploys have stopped | GitHub turns off scheduled runs after 60 days without activity in a public repo. Open **Actions → Deploy** and choose **Enable workflow**. |
| A change broke the live site | Revert its pull request on GitHub and merge the revert. |

Changing an episode's title in Buzzsprout also changes its page address, so old links to that page stop working.

## GitHub settings
- **Pages:** source is **GitHub Actions**, custom domain is `www.thesaltycurmudgeons.com`, and HTTPS is enforced.
- **Branch protection on `main`:** require a pull request and the `web-build-test` check.
- No secrets are needed.
