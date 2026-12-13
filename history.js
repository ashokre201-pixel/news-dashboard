// Keeps a running list of deals, for monthly, quarterly and yearly trends.
// It records only what the feeds reported; it is not a complete market record.

const SAME_DEAL_DAYS = 30;

// "Rs 105 Cr" -> { currency: 'INR', value: 1050000000 }. Amounts are kept in their
// own currency; any conversion happens when they are shown.
export function parseAmount(words) {
  const m = String(words || '').match(/(US\$|\$|₹|€|£|\bUSD|\bEUR|\bGBP|\bRs\.?|\bINR)\s?(\d[\d,]*(?:\.\d+)?)\s?(billion|bn|million|mn|crore|cr|lakh|thousand|[bmk])?\b/i);
  if (!m) return null;
  const symbol = m[1].toLowerCase();
  const currency = /rs|inr|₹/.test(symbol) ? 'INR' : /€|eur/.test(symbol) ? 'EUR' : /£|gbp/.test(symbol) ? 'GBP' : 'USD';
  const unit = (m[3] || '').toLowerCase();
  const times = unit.startsWith('b') ? 1e9 : unit.startsWith('m') ? 1e6 : unit.startsWith('c') ? 1e7 : unit.startsWith('l') ? 1e5 : unit ? 1e3 : 1;
  return { currency, value: Math.round(Number(m[2].replace(/,/g, '')) * times) };
}

const nameKey = (name) =>
  name.toLowerCase().replace(/\b(inc|ltd|limited|pvt|private|llc|corp|corporation)\b/g, '').replace(/[^a-z0-9]/g, '');

// "PathnSitu" and "PathnSitu Biotechnologies" are the same company.
function sameCompany(a, b) {
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  return short === long || (short.length >= 6 && long.startsWith(short));
}

function toDeal(story) {
  const { ai } = story;
  if (story.hidden || !ai?.keep || !ai.sector || !ai.company || !['round', 'ma', 'fund'].includes(ai.dealType)) return null;
  const amount = parseAmount(ai.amount);
  return {
    date: story.date.slice(0, 10),
    type: ai.dealType,
    sector: ai.sector,
    area: ai.cyberArea || '', // cybersecurity sub-sector, for the market map
    region: story.region,
    company: ai.company,
    amount: ai.amount,
    currency: amount?.currency ?? null,
    value: amount?.value ?? null,
    stage: ai.stage,
    investors: ai.investors,
    title: story.title,
    source: story.source,
    known: story.known === true,
    link: story.link,
  };
}

const daysApart = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 86400000;

// Adds new deals. The same deal reported again only fills in blanks, or swaps in
// a link from an established source.
export function updateDeals(saved, stories) {
  const list = saved.map((deal) => ({ ...deal }));
  let added = 0;
  for (const story of stories) {
    const deal = toDeal(story);
    if (!deal) continue;
    const key = nameKey(deal.company);
    if (!key) continue;
    const match = list.find(
      (other) => other.type === deal.type && daysApart(other.date, deal.date) <= SAME_DEAL_DAYS && sameCompany(nameKey(other.company), key),
    );
    if (!match) {
      list.push(deal);
      added++;
      continue;
    }
    if (deal.date < match.date) match.date = deal.date;
    if (match.value === null && deal.value !== null) Object.assign(match, { amount: deal.amount, currency: deal.currency, value: deal.value });
    for (const field of ['stage', 'investors', 'area']) match[field] ||= deal[field];
    if (!match.known && deal.known) Object.assign(match, { title: deal.title, source: deal.source, link: deal.link, known: true });
  }
  list.sort((a, b) => b.date.localeCompare(a.date) || a.company.localeCompare(b.company));
  return { added, total: list.length, list };
}
