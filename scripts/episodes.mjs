// Turns the Buzzsprout RSS feed into the data the site is built from.
import { XMLParser } from 'fast-xml-parser';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

export function decode(text) {
  return text.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (match, code) => {
    if (/^#x/i.test(code)) return String.fromCodePoint(parseInt(code.slice(2), 16));
    if (code[0] === '#') return String.fromCodePoint(Number(code.slice(1)));
    return ENTITIES[code] ?? match;
  });
}

export function episodeNumber(text) {
  if (/^\d+$/.test(text)) return Number(text);
  const values = { I: 1, V: 5, X: 10, L: 50 };
  const digits = [...text.toUpperCase()].map((letter) => values[letter]);
  return digits.reduce((sum, value, i) => sum + (value < (digits[i + 1] ?? 0) ? -value : value), 0);
}

/** Feed titles repeat the show name and mix "Episode 4" with "Episode IV". Split them into a label and a title. */
export function splitTitle(raw) {
  const full = raw.replace(/\s+/g, ' ').trim();
  const title = full.replace(/^The Salty Curmudgeons\b[\s:-]*/i, '') || full;

  const numbered = title.match(/^(?:Season (\d+) )?Episode (\d+|[IVXL]+)\b[\s:-]*(.*)$/i);
  if (numbered) {
    const number = episodeNumber(numbered[2]);
    return {
      label: `Season ${numbered[1] ?? 1}, episode ${number}`,
      title: numbered[3] || `Episode ${number}`,
    };
  }

  const pinch = title.match(/^(?:\w+ )?Pinch of Salt\b[\s:-]*(.+)$/i);
  if (pinch) return { label: 'Pinch of Salt', title: pinch[1] };

  const bonus = title.match(/^Bonus\b[\s:-]*(.+)$/i);
  if (bonus) return { label: 'Bonus', title: bonus[1] };

  return { label: 'Episode', title };
}

/** Plain-text paragraphs, without Buzzsprout's "Send a text" link and the show's sign-off. */
export function paragraphs(html) {
  return decode(
    html
      .replace(/<a\b[^>]*open_sms[^>]*>.*?<\/a>/gis, '')
      .replace(/<(?:\/p|\/li|\/h\d|br\s*\/?)>/gi, '\n')
      .replace(/<[^>]+>/g, ''),
  )
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line && !/^The Salty Curmudgeons\W*$/i.test(line));
}

export function slugify(text) {
  return text
    .normalize('NFKD')
    .toLowerCase()
    .replace(/['’\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function duration(value) {
  const seconds = String(value).split(':').reduce((total, part) => total * 60 + Number(part), 0);
  const minutes = Math.round(seconds / 60);
  if (!minutes) return '';
  const hours = Math.floor(minutes / 60);
  return [hours && `${hours} hr`, minutes % 60 && `${minutes % 60} min`].filter(Boolean).join(' ');
}

export function parseFeed(xml) {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '',
    parseTagValue: false,
    processEntities: false,
    isArray: (name) => name === 'item',
  });
  const items = parser.parse(xml)?.rss?.channel?.item ?? [];

  const episodes = items.map((item) => {
    const raw = decode(item.title ?? '');
    // Use the feed's own calendar date, so the day does not depend on the build machine's time zone.
    const date = String(item.pubDate).match(/(\d{1,2}) (\w{3})\w* (\d{4})/);
    const month = MONTHS.findIndex((name) => name.startsWith(date?.[2] ?? '?'));
    const audio = decode(item.enclosure?.url ?? '');
    if (!raw || !date || month < 0 || !audio.startsWith('https://')) {
      throw new Error(`Episode is missing a title, date, or audio link: "${raw}"`);
    }

    const { label, title } = splitTitle(raw);
    return {
      slug: slugify(title) || slugify(label),
      label,
      title,
      year: Number(date[3]),
      isoDate: `${date[3]}-${String(month + 1).padStart(2, '0')}-${date[1].padStart(2, '0')}`,
      date: `${MONTHS[month]} ${Number(date[1])}, ${date[3]}`,
      duration: duration(item['itunes:duration'] ?? 0),
      audio,
      notes: paragraphs(item.description ?? ''),
    };
  });

  if (!episodes.length) throw new Error('The feed has no episodes.');
  episodes.sort((a, b) => b.isoDate.localeCompare(a.isoDate));

  // Oldest first, so a new episode that reuses a title never changes an existing page's address.
  const slugs = new Set();
  for (const episode of [...episodes].reverse()) {
    const base = episode.slug;
    for (let n = 2; slugs.has(episode.slug); n++) episode.slug = `${base}-${n}`;
    slugs.add(episode.slug);
  }
  return episodes;
}
