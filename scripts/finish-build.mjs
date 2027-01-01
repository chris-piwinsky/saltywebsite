// Adds what GitHub Pages and search engines need to Angular's prerendered output.
import { rename, rm, readFile, writeFile } from 'node:fs/promises';

const OUT = new URL('../dist/web/browser/', import.meta.url);
const SITE = 'https://www.thesaltycurmudgeons.com';

// GitHub Pages shows /404.html for unknown addresses.
await rename(new URL('404/index.html', OUT), new URL('404.html', OUT));
await rm(new URL('404', OUT), { recursive: true });

const episodes = JSON.parse(await readFile(new URL('../src/app/episodes/episodes.json', import.meta.url), 'utf8'));
const paths = ['/', '/episodes/', '/about/', '/platforms/', ...episodes.map((e) => `/episodes/${e.slug}/`)];

// Stop the deploy if any page was not built.
await Promise.all(paths.map((path) => readFile(new URL(`.${path}index.html`, OUT))));

const urls = paths.map((path) => `  <url><loc>${SITE}${path}</loc></url>`).join('\n');
await writeFile(
  new URL('sitemap.xml', OUT),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
);
await writeFile(new URL('robots.txt', OUT), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`Checked ${paths.length} pages and wrote 404.html, sitemap.xml, and robots.txt.`);
