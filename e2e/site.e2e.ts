import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const episodes = JSON.parse(readFileSync('src/app/episodes/episodes.json', 'utf8'));
const latest = episodes[0];
const pages = ['/', '/episodes/', `/episodes/${latest.slug}/`, '/about/', '/platforms/'];

for (const path of [...pages, '/not-a-page']) {
  test(`${path} loads cleanly, fits the screen, and is accessible`, async ({ page }) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (message) => {
      const expected404 = path === '/not-a-page' && message.text().includes('404');
      if (['error', 'warning'].includes(message.type()) && !expected404) problems.push(message.text());
    });

    await page.goto(path, { waitUntil: 'networkidle' });
    await expect(page.locator('h1')).toHaveCount(1);

    const broken = await page
      .locator('img:not([loading="lazy"])')
      .evaluateAll((images) => images.filter((image) => !(image as HTMLImageElement).naturalWidth).length);
    expect(broken).toBe(0);

    for (const width of [page.viewportSize()!.width, 320]) {
      await page.setViewportSize({ width, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      // Text can also be cut off inside a container that hides its overflow.
      const cutOff = await page
        .locator('h1, h2, p, a, audio')
        .evaluateAll((elements, edge) =>
          elements.filter((e) => e.getBoundingClientRect().right > edge + 1).map((e) => e.textContent!.trim()), width);
      expect(cutOff).toEqual([]);
    }

    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
    expect(problems).toEqual([]);
  });
}

test('every episode is listed and playable', async ({ page }) => {
  await page.goto('/episodes/');
  await expect(page.locator('app-episode-rows li')).toHaveCount(episodes.length);

  await page.getByRole('link', { name: latest.title }).click();
  await expect(page).toHaveURL(`/episodes/${latest.slug}/`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(latest.title);
  await expect(page.locator('audio')).toHaveAttribute('src', latest.audio);
  await expect(page).toHaveTitle(`${latest.title} | The Salty Curmudgeons`);

  await page.getByRole('link', { name: /Previous episode/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(episodes[1].title);
  await expect(page.locator('audio')).toHaveAttribute('src', episodes[1].audio);
});

test('the menu works', async ({ page }) => {
  await page.goto('/');
  const menu = page.getByRole('navigation', { name: 'Main' });
  await menu.getByRole('link', { name: 'The Curmudgeons' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Meet the curmudgeons');
  await menu.getByRole('link', { name: 'Listen' }).click();
  await expect(page.getByRole('link', { name: 'Apple Podcasts' })).toBeVisible();
});

test('unknown addresses return a 404 page that search engines skip', async ({ page }) => {
  for (const path of ['/nope', '/episodes/nope']) {
    const response = await page.goto(path);
    expect(response!.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page isn’t here');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('episodes and link previews are in the HTML, and old addresses still work', async ({ page }) => {
    for (const path of ['/about', '/episodes', '/platforms']) {
      expect((await page.goto(path))!.status()).toBe(200);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        `https://www.thesaltycurmudgeons.com${path}/`,
      );
    }
    await page.goto(`/episodes/${latest.slug}/`);
    await expect(page.locator('audio')).toHaveAttribute('src', latest.audio);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', new RegExp('Salty Curmudgeons'));
  });
});
