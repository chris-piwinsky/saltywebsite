// Downloads the podcast feed before a build. A failure stops the build, so a deploy never replaces
// the live site with one that has no episodes.
import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { parseFeed } from './episodes.mjs';

const FEED = 'https://feeds.buzzsprout.com/2258948.rss';
const OUTPUT = new URL('../src/app/episodes/episodes.json', import.meta.url);

if (process.argv.includes('--if-missing') && existsSync(OUTPUT)) process.exit(0);

async function download(attempts = 3) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(FEED, { signal: AbortSignal.timeout(20_000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.text();
    } catch (error) {
      if (attempt === attempts) throw new Error(`Could not load ${FEED}: ${error.message}`);
      await new Promise((resolve) => setTimeout(resolve, attempt * 3000));
    }
  }
}

const episodes = parseFeed(await download());
await writeFile(OUTPUT, JSON.stringify(episodes, null, 2) + '\n');
console.log(`Loaded ${episodes.length} episodes. Latest: ${episodes[0].title} (${episodes[0].date})`);
