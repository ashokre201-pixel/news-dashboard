// Used by GitHub: collects the news once and writes the finished site into site/.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { collectNews } from './reader.js';
import { enrich, DEFAULT_MODEL } from './ai.js';
import { updateDeals } from './history.js';
import { groupEvents, groupingDue } from './group.js';
import { loadWatchlist, markWatched } from './watch.js';
import { collectFilings } from './filings.js';
import { collectCyber, cyberSheets } from './cyber.js';
import { workbook } from './xlsx.js';

const { SITE_URL, OPENROUTER_API_KEY, OPENROUTER_MODEL, GITHUB_REPOSITORY, SEC_CONTACT } = process.env;
const site = new URL('./site/', import.meta.url);

// The last published news, so each story is only sent to the AI once.
async function loadPrevious(name, empty) {
  try {
    if (!SITE_URL) return JSON.parse(await readFile(new URL(name, site), 'utf8'));
    const response = await fetch(`${SITE_URL.replace(/\/$/, '')}/${name}?t=${Date.now()}`, { signal: AbortSignal.timeout(15000) });
    if (response.ok) return await response.json();
  } catch {
    // First run: nothing published yet.
  }
  return empty;
}

const previous = await loadPrevious('news.json', { updatedAt: null, stories: [] });
const news = await collectNews(previous.stories);
// Stop here so the site that is already published stays up.
if (news.allFailed) throw new Error('Every news source failed. Keeping the previous site.');

news.aiError = (await enrich(news.stories, previous.stories, { apiKey: OPENROUTER_API_KEY, model: OPENROUTER_MODEL || DEFAULT_MODEL })) !== '';
news.aiOn = Boolean(OPENROUTER_API_KEY);
news.groupedAt = previous.groupedAt ?? null;
await groupEvents(news.stories, previous.stories, {
  apiKey: OPENROUTER_API_KEY,
  model: OPENROUTER_MODEL || DEFAULT_MODEL,
  due: groupingDue(news.groupedAt, Date.now()),
  onGrouped: () => { news.groupedAt = new Date().toISOString(); },
});
const watchlist = await loadWatchlist();
console.log(`Watch list: ${watchlist.length} companies, ${markWatched(news.stories, watchlist)} stories name one`);
console.log(`Repeat coverage: ${news.stories.filter((s) => s.event).length} stories share an event`);

const filings = await collectFilings(await loadPrevious('filings.json', {}), {
  contact: SEC_CONTACT,
  apiKey: OPENROUTER_API_KEY,
  model: OPENROUTER_MODEL || DEFAULT_MODEL,
});
console.log(filings.needsSetup ? 'Filings: skipped, SEC_CONTACT is not set' : `Filings: ${filings.filings.length}, ${filings.filings.filter((f) => f.summary).length} summarised`);

// Add new deals to the running list. It is only missing before the very first save;
// a damaged file stops the run rather than being overwritten.
const historyFile = new URL('./history/deals.json', import.meta.url);
let deals = [];
try {
  deals = JSON.parse(await readFile(historyFile, 'utf8'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
const { added, total, list } = updateDeals(deals, news.stories);
await mkdir(new URL('./history/', import.meta.url), { recursive: true });
await writeFile(historyFile, JSON.stringify(list, null, 1));
console.log(`Saved deals: ${added} new, ${total} in total`);

// The Cyber companies page and its Excel download.
const cyber = await collectCyber(await loadPrevious('cyber.json', {}), {
  watchlist,
  deals: list,
  filings: filings.filings,
  apiKey: OPENROUTER_API_KEY,
  model: OPENROUTER_MODEL || DEFAULT_MODEL,
});
console.log(`Cyber companies: ${cyber.companies.length}, ${cyber.searched} searched, ${cyber.failed} searches failed`);

// Tell the page it is running as a static site.
const html = await readFile(new URL('./public/index.html', import.meta.url), 'utf8');
const config = JSON.stringify({ repo: GITHUB_REPOSITORY || '' }).replace(/</g, '\\u003c');
const marker = '<!-- config -->';
if (!html.includes(marker)) throw new Error('Config marker missing from public/index.html');

await mkdir(site, { recursive: true });
await writeFile(new URL('index.html', site), html.replace(marker, () => `<script>window.STATIC = ${config};</script>`));
for (const name of ['sw.js', 'manifest.webmanifest', 'push.json']) {
  await writeFile(new URL(name, site), await readFile(new URL(`./public/${name}`, import.meta.url)));
}
await writeFile(new URL('news.json', site), JSON.stringify(news));
await writeFile(new URL('deals.json', site), JSON.stringify(list));
await writeFile(new URL('filings.json', site), JSON.stringify(filings));
await writeFile(new URL('cyber.json', site), JSON.stringify(cyber));
await writeFile(new URL('cyber.xlsx', site), workbook(cyberSheets(cyber)));

const labelled = news.stories.filter((s) => s.ai).length;
console.log(`${news.stories.length} stories, ${news.failed.length} feeds failed, AI ${news.aiOn ? `labelled ${labelled}` : 'off (no key)'}`);
