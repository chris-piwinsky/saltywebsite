#!/bin/bash
# Read-only health check of the live podcast site. Usage: checkup.sh
set -uo pipefail

REPO=chris-piwinsky/saltywebsite
DOMAIN=thesaltycurmudgeons.com
SITE=https://www.$DOMAIN
FEED=https://feeds.buzzsprout.com/2258948.rss
MAX_DEPLOY_AGE_HOURS=36 # deploys run daily, and GitHub sometimes starts them late

TMP=$(mktemp -d)
trap 'rm -r "$TMP"' EXIT

fetch() { curl -sL -m 20 --retry 2 "$@"; }
# check <description> <actual> <expected>
check() { if [[ "$2" == "$3" ]]; then echo "OK     $1"; else echo "CHECK  $1: got '$2', expected '$3'"; fi; }

pages() {
  local path
  for path in / /episodes/ /about/ /platforms/; do
    check "page $path" "$(curl -s -m 20 -o /dev/null -w '%{http_code}' "$SITE$path")" 200
  done
  check "unknown page" "$(curl -s -m 20 -o /dev/null -w '%{http_code}' "$SITE/not-a-page")" 404
  check "bare domain redirects" "$(curl -s -m 20 -o /dev/null -w '%{redirect_url}' "https://$DOMAIN/")" "$SITE/"
}
dns() {
  check "DNS A record" "$(dig +short "$DOMAIN" A | sort | xargs)" "185.199.108.153 185.199.109.153 185.199.110.153 185.199.111.153"
  check "DNS www record" "$(dig +short "www.$DOMAIN" CNAME)" "chris-piwinsky.github.io."
}
episodes() {
  fetch "$FEED" >"$TMP/feed"
  fetch "$SITE/sitemap.xml" >"$TMP/sitemap"
  fetch "$SITE/" >"$TMP/home"
  local in_feed on_site audio
  in_feed=$(grep -c '<item>' "$TMP/feed")
  on_site=$(grep -oE '/episodes/[^/<]+/' "$TMP/sitemap" | wc -l | xargs)
  if ((in_feed == 0)); then echo "CHECK  could not read the podcast feed"; return; fi
  check "episodes on the site" "$on_site" "$in_feed"
  audio=$(grep -oE '<enclosure[^>]*url="[^"]+"' "$TMP/feed" | head -1 | sed -E 's/.*url="([^"]+)"/\1/')
  check "newest episode is on the home page" "$(grep -qF "$audio" "$TMP/home" && echo yes || echo no)" yes
  check "newest episode's audio" "$(curl -sL -m 20 -r 0-1 -A 'Mozilla/5.0' -o /dev/null -w '%{http_code} %{content_type}' "$audio")" "206 audio/mpeg"
}
runs() {
  local last age
  last=$(gh run list -R "$REPO" --workflow deploy.yml --status success --limit 1 --json createdAt --jq '.[0].createdAt | fromdate') || { echo "CHECK  could not read GitHub"; return; }
  age=$((($(date +%s) - last) / 3600))
  if ((age <= MAX_DEPLOY_AGE_HOURS)); then echo "OK     last good deploy ${age}h ago"; else echo "CHECK  last good deploy was ${age}h ago"; fi
  gh run list -R "$REPO" --branch main --limit 10 --json createdAt,workflowName,conclusion,databaseId \
    --jq '[.[] | select((.createdAt | fromdate) > (now - 172800) and (.conclusion | IN("failure", "timed_out", "startup_failure")))] | .[] | "CHECK  failed run: \(.workflowName) \(.createdAt) (\(.databaseId))"'
}
pulls() {
  gh pr list -R "$REPO" --json number,title --jq 'if length == 0 then "OK     no open pull requests" else .[] | "CHECK  open pull request #\(.number): \(.title)" end' ||
    echo "CHECK  could not read pull requests"
}

PARTS="pages dns episodes runs pulls"
for part in $PARTS; do "$part" >"$TMP/out-$part" 2>&1 & done
wait
for part in $PARTS; do cat "$TMP/out-$part"; done
