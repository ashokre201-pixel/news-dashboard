# news dashboard


## Saved deals

Each run adds new funding rounds, M&A and new funds to `deals.json` on the
`deals-data` branch (see `history.js` and `save-deals.sh`). It holds only what the
feeds reported, so treat it as a sample, not a market record.

## Sections

Six, in reading order: Global policy, VC policy, Public markets, Tech, Venture
and Startups. Tech can be narrowed to Next-gen, Applied or Physical AI,
Frontier AI, Cyber or SaaS. The Markets page lists each company with its filings,
and the Watch list page follows companies you add on your phone. Venture has
deal Trends. The AI decides where each story goes; the rules are in `ai.js`,
a first guess without AI is `deskOf` in `reader.js`, and the sources are in
`feeds.js`.

## Public company filings

The Markets page lists recent SEC filings (10-K, 10-Q and main 8-K
announcements) for the companies in `companies.js`, each with a short AI summary.
The SEC asks automated readers to identify themselves, so add a GitHub secret
named `SEC_CONTACT` with a contact email. Without it, filings are skipped.
At most 6 new summaries are written per hourly run. Indian filings are not
covered yet.

## Cyber section and watch list

Tech → Cyber collects cybersecurity news and deals from every section, and its
Trends view groups cyber deals by sub-sector (a simple market map). The sub-sector
names are in `CYBER_AREAS` in `ai.js`.

Stories that name a company on the watch list get a ★ badge, and in a section they
are listed first. The repository is public, so the list is never stored here:
on GitHub it comes from the `WATCHLIST` secret, and on this Mac from
`watchlist.txt` (ignored by git). See `watchlist.example.txt` for the format.
Note that matched stories, with their badge, are visible to anyone who has the
site's link.

## Cyber companies page

The Cyber button lists every company in the cyber thesis: the public cyber names in
`companies.js`, plus each watch-list entry that has an area. Each company gets its own
news search over the last 30 days (M&A and funding headlines are tagged), any saved
deals with their investors, its SEC filings, and a short AI note on what to know.
"Download Excel" gives the same data as a spreadsheet with Companies, News, Deals and
Filings sheets (`cyber.xlsx`, built by `cyber.js` and `xlsx.js`).

To add a company, add a line with an area to the `WATCHLIST` secret, e.g.
`Island | Network & zero trust | Series E`. Searches repeat every 3 hours, at most 15
per run, and at most 8 AI notes are written per run. The company names are visible to
anyone with the site's link.

## 8 AM alerts

Phones that tap "Turn on" get a notification at 8 AM in their own timezone with the
top headline. A Cloudflare Worker (`alerts/`) keeps the registered phones and pings
them every morning; `public/sw.js` shows the alert, reading the headline from the
published news. `public/push.json` holds the worker's address and public key.
The same worker starts the news refresh at quarter to every hour, using a GitHub
token (Actions: read and write, this repo only) stored as the Cloudflare secret
`GITHUB_TOKEN`. When the token expires, make a new one and run
`npx wrangler secret put GITHUB_TOKEN` in `alerts/`.
Duplicate stories are grouped on every refresh by rules, with no AI: see `group.js`,
where `SIMILAR` sets how alike two headlines must be.
To change the worker, edit `alerts/worker.js` and run `npx wrangler deploy` in `alerts/`.
