import assert from 'node:assert/strict';
import { test } from 'node:test';
import { episodeNumber, paragraphs, parseFeed, slugify, splitTitle } from './episodes.mjs';

const item = (title, extra = {}) => `<item>
  <title>${title}</title>
  <description><![CDATA[${extra.description ?? '<p>Notes</p>'}]]></description>
  <enclosure url="${extra.audio ?? 'https://www.buzzsprout.com/1.mp3'}" type="audio/mpeg" />
  <pubDate>${extra.date ?? 'Sat, 24 Jan 2026 23:30:00 -0600'}</pubDate>
  <itunes:duration>${extra.duration ?? 5062}</itunes:duration>
</item>`;
const feed = (...items) => `<rss><channel><title>Show</title>${items.join('')}</channel></rss>`;

test('splits the title styles used in the feed', () => {
  const cases = [
    ['The Salty Curmudgeons Season 5 Episode 1 - Gas Station Lines', 'Season 5, episode 1', 'Gas Station Lines'],
    ["Season 4 Episode 8 What the Younger Generation Can't Do", 'Season 4, episode 8', "What the Younger Generation Can't Do"],
    ["The Salty Curmudgeons Season 4 Episode IV - Who's Thumpin", 'Season 4, episode 4', "Who's Thumpin"],
    ['The Salty Curmudgeons Season 4 Episode I Playoffs??!', 'Season 4, episode 1', 'Playoffs??!'],
    ['The Salty Curmudgeons Episode VIII - The Joke Episode', 'Season 1, episode 8', 'The Joke Episode'],
    ['The Salty Curmudgeons Episode I', 'Season 1, episode 1', 'Episode 1'],
    ['Riptide Pinch of Salt - The Joys', 'Pinch of Salt', 'The Joys'],
    ["Bonus St. Jude's Episode With Cindy", 'Bonus', "St. Jude's Episode With Cindy"],
    ['Something New', 'Episode', 'Something New'],
  ];
  for (const [raw, label, title] of cases) assert.deepEqual(splitTitle(raw), { label, title }, raw);
});

test('reads Roman numerals', () => {
  assert.deepEqual(['I', 'IV', 'V', 'IX', 'XII', '10'].map(episodeNumber), [1, 4, 5, 9, 12, 10]);
});

test('cleans notes', () => {
  const html =
    '<p><a href="https://www.buzzsprout.com/twilio/text_messages/1/open_sms">Send a text</a></p>' +
    '<p>Bourbon &amp; beef.  Tune in!</p><p>The Salty Curmudgeons<br/><br/></p>';
  assert.deepEqual(paragraphs(html), ['Bourbon & beef. Tune in!']);
});

test('makes web addresses from titles', () => {
  assert.equal(slugify("Who's Trump Thumpin' Now?"), 'whos-trump-thumpin-now');
});

test('parses an episode and keeps the feed’s own date', () => {
  const [episode] = parseFeed(feed(item('Season 5 Episode 1 - Gas &amp; the Boys!')));
  assert.equal(episode.title, 'Gas & the Boys!');
  assert.equal(episode.slug, 'gas-the-boys');
  assert.equal(episode.date, 'January 24, 2026');
  assert.equal(episode.isoDate, '2026-01-24');
  assert.equal(episode.duration, '1 hr 24 min');
});

test('sorts newest first and keeps the address of the older episode when a title repeats', () => {
  const episodes = parseFeed(
    feed(
      item('Season 2 Episode 1 - The Coaching Carousel', { date: 'Wed, 17 Jan 2024 10:00:00 -0600' }),
      item('Season 4 Episode 2 - The Coaching Carousel', { date: 'Fri, 17 Jan 2025 10:00:00 -0600' }),
    ),
  );
  assert.deepEqual(episodes.map((e) => e.year), [2025, 2024]);
  assert.deepEqual(episodes.map((e) => e.slug), ['the-coaching-carousel-2', 'the-coaching-carousel']);
});

test('refuses an empty or broken feed', () => {
  assert.throws(() => parseFeed(feed()), /no episodes/);
  assert.throws(() => parseFeed('<html>Service unavailable</html>'), /no episodes/);
  assert.throws(() => parseFeed(feed(item('A', { audio: 'http://x/1.mp3' }))), /missing/);
});
