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
