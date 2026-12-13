# news dashboard


## Saved deals

Each run adds new funding rounds, M&A and new funds to `deals.json` on the
`deals-data` branch (see `history.js` and `save-deals.sh`). It holds only what the
feeds reported, so treat it as a sample, not a market record.

## Sections

Global & Policy, Public cos, Frontier AI, AI & Tech (Next-gen, Applied,
Physical), Cyber, SaaS, and Funding & M&A. Frontier AI, Cyber and SaaS gather
stories from the other sections. The AI decides where each story goes; the
rules are in `ai.js` and the sources in `feeds.js`.

## Public company filings

The Public cos tab lists recent SEC filings (10-K, 10-Q and main 8-K
announcements) for the companies in `companies.js`, each with a short AI summary.
The SEC asks automated readers to identify themselves, so add a GitHub secret
named `SEC_CONTACT` with a contact email. Without it, filings are skipped.
At most 6 new summaries are written per hourly run. Indian filings are not
covered yet.

## Cyber section and watch list

The Cyber tab collects cybersecurity news and deals from every section, and its
Trends view groups cyber deals by sub-sector (a simple market map). The sub-sector
names are in `CYBER_AREAS` in `ai.js`.

Stories that name a company on the watch list get a ★ badge, and in Cyber they
are listed first. The repository is public, so the list is never stored here:
on GitHub it comes from the `WATCHLIST` secret, and on this Mac from
`watchlist.txt` (ignored by git). See `watchlist.example.txt` for the format.
Note that matched stories, with their badge, are visible to anyone who has the
site's link.
