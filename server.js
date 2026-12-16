// Serves the dashboard and refreshes the news every hour.
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { collectNews } from './reader.js';
import { loadWatchlist, markWatched } from './watch.js';
import { collectFilings } from './filings.js';
import { collectCyber, cyberSheets } from './cyber.js';
import { workbook } from './xlsx.js';

const PORT = Number(process.env.PORT) || 4173;
// 127.0.0.1 = this Mac only. Use HOST=0.0.0.0 to open it from a phone on the same Wi-Fi.
const HOST = process.env.HOST || '127.0.0.1';
const HOUR = 60 * 60 * 1000;
const COOLDOWN = 60 * 1000; // shortest gap between manual refreshes

const page = new URL('./public/index.html', import.meta.url);
const dataDir = new URL('./data/', import.meta.url);
const dataFile = new URL('news.json', dataDir);

let news = { updatedAt: null, failed: [], feedCount: 0, stories: [] };
try {
  news = JSON.parse(await readFile(dataFile, 'utf8'));
} catch {
  // First run: nothing saved yet.
}

let filings = {};
let cyber = {};
let running = null;
let lastRun = 0;

function refresh() {
  running ??= (async () => {
    lastRun = Date.now();
    const next = await collectNews(news.stories);
    // With no connection at all, keep the old timestamp so the page does not claim to be fresh.
    if (next.allFailed) next.updatedAt = news.updatedAt;
    markWatched(next.stories, await loadWatchlist()); // read each time, so edits show on the next refresh
    news = next;
    await mkdir(dataDir, { recursive: true });
    await writeFile(dataFile, JSON.stringify(news));
    console.log(`${new Date().toLocaleTimeString()}  ${news.stories.length} stories, ${news.failed.length} feeds failed`);
  })().finally(() => (running = null));
  return running;
}

function send(res, status, type, body) {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(body);
}
const sendJson = (res, data) => send(res, 200, 'application/json; charset=utf-8', JSON.stringify(data));

createServer(async (req, res) => {
  try {
    const path = req.url.split('?')[0];
    if (req.method === 'GET' && path === '/') return send(res, 200, 'text/html; charset=utf-8', await readFile(page));
    if (req.method === 'GET' && path === '/api/news') {
      if (!news.updatedAt) await refresh();
      return sendJson(res, news);
    }
    if (req.method === 'GET' && path === '/api/deals') {
      // Saved deals are collected on GitHub; locally this is empty unless the file is copied here.
      const saved = await readFile(new URL('./history/deals.json', import.meta.url), 'utf8').catch(() => '[]');
      return send(res, 200, 'application/json; charset=utf-8', saved);
    }
    if (req.method === 'GET' && path === '/api/filings') {
      // Collected here only when SEC_CONTACT is set; summaries are written on GitHub.
      filings = await collectFilings(filings, { contact: process.env.SEC_CONTACT });
      return sendJson(res, filings);
    }
    if (req.method === 'GET' && (path === '/api/cyber' || path === '/api/cyber.xlsx')) {
      // Company news is searched here; AI notes are written on GitHub.
      const deals = JSON.parse(await readFile(new URL('./history/deals.json', import.meta.url), 'utf8').catch(() => '[]'));
      cyber = await collectCyber(cyber, { watchlist: await loadWatchlist(), deals, filings: filings.filings ?? [] });
      if (path === '/api/cyber') return sendJson(res, cyber);
      return send(res, 200, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', workbook(cyberSheets(cyber)));
    }
    if (req.method === 'POST' && path === '/api/refresh') {
      const skipped = !running && Date.now() - lastRun < COOLDOWN;
      if (!skipped) await refresh();
      return sendJson(res, { ...news, skipped });
    }
    send(res, 404, 'text/plain', 'Not found');
  } catch (error) {
    console.error(error);
    send(res, 500, 'text/plain', 'Something went wrong');
  }
}).listen(PORT, HOST, () => {
  console.log(`News dashboard: http://localhost:${PORT}`);
  refresh().catch(console.error);
});

// Check every minute, so a refresh missed while the Mac slept runs soon after it wakes.
setInterval(() => {
  if (Date.now() - lastRun >= HOUR) refresh().catch(console.error);
}, 60 * 1000);
