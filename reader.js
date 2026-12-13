// Downloads the feeds, cleans each story, sorts it into a category and removes duplicates.
import { FEEDS } from './feeds.js';

const MAX_AGE_DAYS = 5;
const MAX_PER_GROUP = 100; // per category + region

// A money word after a "raise" verb, or an explicit round name. "Raises concerns" does not match.
const FUNDING = new RegExp(
  [
    String.raw`\b(raises?|raised|secures?|secured|bags?|nabs?|lands?|closes?|closed|mops? up|picks? up|gets?)\b.{0,45}?(\$|₹|€|£|\bRs\.?\s?\d|\bINR\b|\b(mn|million|bn|billion|crore|cr)\b|\bfunding\b|\bround\b)`,
    String.raw`\b(series [a-k]\b|pre-?series|pre-?seed|seed (round|funding)|funding round|venture fund|vc fund|maiden fund)`,
    String.raw`\b(raising|in talks to raise)\b`,
    String.raw`\b(launch(es|ed)?|unveils?|floats?|announces?|marks?)\b.{0,50}?(\$|₹|\bRs\b|\b(mn|million|bn|billion|crore|cr)\b).{0,30}?\bfund\b`,
    String.raw`\bfund (II|III|IV|V|VI)\b`,
  ].join('|'),
  'i',
);

// Acquisitions and mergers.
export const MNA = /\b(acquires?|acquired|acquiring|to acquire|acquisition of|to buy|buys out|buyout|merger|merges? with|to merge|takeover)\b/i;
// A venture or investment firm raising its own fund.
const FUND_RAISE = /\b(closes?|closed|raises?|raised|launch(es|ed)?|unveils?|announces?)\b.{0,60}\bfund\b|\b(first|final) close\b/i;
const RETAIL_FUND = /mutual fund|index fund|\bETFs?\b|\bNFO\b/i;

export const isDeal = (title) =>
  !IPO.test(title) && !RETAIL_FUND.test(title) && (FUNDING.test(title) || MNA.test(title) || FUND_RAISE.test(title));

// First guesses for the other sections, also replaced by the AI's judgement.
export const FRONTIER = /\b(Anthropic|OpenAI|xAI|Mistral|DeepSeek|Perplexity|Cohere|Thinking Machines|Safe Superintelligence|Sarvam)\b/;
export const SAAS = /\bSaaS\b|\b(enterprise|business) software\b/i;
export const PHYSICAL = /\b(physical AI|robot(s|ics|axi)?|humanoids?|self-driving|autonomous (vehicles?|driving)|drones?)\b/i;

// Which of the six sections a story belongs to: a first guess until the AI judges it.
const VC_POLICY = /\b(SEBI|AIFs?|angel tax|foreign (direct )?investment|FDI|start-?ups?|venture|antitrust|data protection|AI (act|rules?|regulation|bill|law))\b/i;
const LISTED = /\b(shares|stock|IPOs?|earnings|quarterly results|Q[1-4] (results|earnings)|market cap|Nasdaq|Sensex|Nifty)\b/i;
export function deskOf({ title, category }) {
  if (category === 'macro') return VC_POLICY.test(title) ? 'vcpolicy' : 'global';
  if (LISTED.test(title)) return 'markets';
  if (category === 'funding') return MNA.test(title) || /\bfunds?\b|\b(first|final) close\b/i.test(title) ? 'ecosystem' : 'startup';
  return 'tech';
}

// Stock-market listings are not venture rounds.
const IPO = /\bIPOs?\b|public issue|price band/i;
const SOCIAL = /^(instagram|facebook|youtube|linkedin|x|tiktok|reddit)(\.com)?$/i;
const INDIA = /\bIndia(n)?\b|₹|\bRs\.?\s?\d|\bcrore\b|\bCr\b/;
// A first guess at cybersecurity stories, used until the AI has judged them.
export const CYBER = /\bcyber|\binfosec\b|\b(security (startup|company|firm|vendor|platform))\b|\b(ransomware|zero[- ]trust|SIEM|XDR|EDR|SASE|identity security|AI security|application security|cloud security|data security)\b|\b(CrowdStrike|Palo Alto Networks|Zscaler|Fortinet|SentinelOne|Okta|Check Point|Rapid7|Tenable|Wiz)\b/i;

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…' };

function decodeEntities(text) {
  return text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, code) => {
    if (code[0] !== '#') return ENTITIES[code.toLowerCase()] ?? match;
    const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
    return n <= 0x10ffff ? String.fromCodePoint(n) : match;
  });
}

// Remove CDATA wrappers, entities and HTML tags.
function clean(raw = '') {
  const unwrapped = raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  return decodeEntities(decodeEntities(unwrapped).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function tag(block, name) {
  const match = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'));
  return match ? match[1] : '';
}

function linkOf(block) {
  const rss = clean(tag(block, 'link'));
  if (rss) return rss;
  // Atom feeds keep the address in an attribute: <link rel="alternate" href="...">
  const atom = block.match(/<link\b(?![^>]*rel=["'](?:self|enclosure)["'])[^>]*href=["']([^"']+)["']/i);
  return atom ? decodeEntities(atom[1]) : '';
}

// The picture the publisher put in the feed, if any. Article pages are never opened.
function imageOf(block) {
  const body = decodeEntities(block.replace(/<!\[CDATA\[|\]\]>/g, ''));
  const tags = [
    ...(body.match(/<media:(content|thumbnail)\b[^>]*>/gi) ?? []),
    ...(body.match(/<enclosure\b[^>]*>/gi) ?? []),
    ...(body.match(/<img\b[^>]*>/gi) ?? []),
  ];
  for (const found of tags) {
    if (/type=["'](?!image)/i.test(found) || /\b(width|height)=["']1["']/i.test(found)) continue; // video, audio, tracking pixel
    const url = found.match(/\b(?:url|src)=["']([^"']+)["']/i)?.[1];
    if (url && /^https:\/\//i.test(url) && !/gravatar|feedburner|pixel|\.(mp3|mp4)\b/i.test(url)) return url;
  }
  return '';
}

// Drop tracking parameters from article addresses.
function untracked(link) {
  try {
    const url = new URL(link);
    const extra = [...url.searchParams.keys()].filter((k) => /^(utm_|fbclid$|gclid$|mc_cid$|mc_eid$)/i.test(k));
    if (!extra.length) return link;
    extra.forEach((k) => url.searchParams.delete(k));
    return url.href;
  } catch {
    return link;
  }
}

export function parseFeed(xml) {
  const blocks = xml.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/g) ?? [];
  return blocks.map((block) => ({
    title: clean(tag(block, 'title')),
    link: untracked(linkOf(block)),
    image: imageOf(block),
    summary: clean(tag(block, 'description') || tag(block, 'summary')),
    publisher: clean(tag(block, 'source')),
    date: Date.parse(clean(tag(block, 'pubDate') || tag(block, 'published') || tag(block, 'updated') || tag(block, 'dc:date'))),
  }));
}

// Established outlets, official bodies and press-release wires. Edit to taste.
// Anything else is still listed, but is kept out of the top stories.
const KNOWN = /^(the )?(reuters|techcrunch( ai| venture)?|financial times|ft\.com|bloomberg(\.com)?|economic times|et (tech|economy|retail|cfo|cio|telecom|enterprise ai)|vccircle|tech\.eu|digitimes|(live)?mint( tech| economy)?|inc42( media)?|entrackr|yourstory(\.com)?|crunchbase( news)?|pitchbook|information|axios(\.com)?|verge|cnbc( economy| tv18)?|federal reserve|rbi|wall street journal|wsj|new york times|forbes( india)?|fortune( india)?|business standard|businessline|hindu( businessline)?|moneycontrol(\.com)?|ndtv profit|venturebeat|siliconangle|cybersecurity dive|securityweek|sc media|dark reading|the record|tech in asia|pr newswire|business ?wire|globenewswire)\b/i;
export const isKnown = (source) => KNOWN.test(source.trim());

const keyOf = (feed) => [feed.name, feed.region, feed.topic].filter(Boolean).join(' ');

function toStory(item, feed) {
  const isGoogle = feed.name === 'Google News';
  // Google News appends " - Publisher" to every headline.
  const title = isGoogle && item.publisher ? item.title.replace(` - ${item.publisher}`, '') : item.title;
  if (!title || !/^https?:\/\//i.test(item.link) || !item.date) return null;

  const age = Date.now() - item.date;
  if (age > MAX_AGE_DAYS * 86400000 || age < -86400000) return null;
  if (feed.only && !feed.only.test(title)) return null;
  if (feed.skip && feed.skip.test(title)) return null;
  if (isGoogle && SOCIAL.test(item.publisher)) return null;

  const looksLikeFunding = isDeal(title);
  if (feed.fundingOnly && !looksLikeFunding) return null;
  const category = feed.type !== 'macro' && looksLikeFunding ? 'funding' : feed.type;

  // Google News descriptions only repeat the headline, so skip them.
  let summary = isGoogle || item.summary === title ? '' : item.summary;
  if (summary.length > 180) summary = summary.slice(0, 180).replace(/\s+\S*$/, '') + '…';

  // India stories picked up by a US source belong in the India view.
  const region = feed.region === 'US' && INDIA.test(title) ? 'IN' : feed.region;

  return {
    title,
    link: item.link,
    image: item.image,
    summary,
    source: isGoogle && item.publisher ? item.publisher : feed.name,
    known: isKnown(isGoogle && item.publisher ? item.publisher : feed.name),
    feed: keyOf(feed),
    region,
    category,
    desk: deskOf({ title, category }),
    cyber: feed.cyber === true || CYBER.test(title),
    frontier: FRONTIER.test(title),
    saas: feed.topic === 'SaaS' || SAAS.test(title),
    aiArea: PHYSICAL.test(title) ? 'Physical' : '',
    date: new Date(Math.min(item.date, Date.now())).toISOString(),
  };
}

const words = (title) => new Set(title.toLowerCase().replace(/[^a-z0-9$₹ ]+/g, ' ').split(/\s+/).filter((w) => w.length > 2));

// "$8M", "$8 Mn" and "$8 million" all become "$8m"; "Rs 105 Cr" becomes "₹105cr".
function amountOf(title) {
  const m = title.match(/(\$|₹|\bUSD|\bRs\.?)\s?([\d,.]+)\s?(million|mn|m|billion|bn|b|crore|cr)\b/i);
  if (!m) return null;
  const currency = /^(\$|usd)$/i.test(m[1]) ? '$' : '₹';
  const unit = /^c/i.test(m[3]) ? 'cr' : /^b/i.test(m[3]) ? 'b' : 'm';
  return currency + m[2].replace(/,/g, '') + unit;
}

// Words too common in funding headlines to identify a company.
const GENERIC = new Set('raises raised raise bags secures closes funding round series seed startup led from firm platform company million crore fund investment investors others with for the india indian backed tech'.split(' '));

// Two headlines are the same story if they share most of their words,
// or report the same amount and share a distinctive word (usually the company name).
export function dedupe(stories) {
  const kept = [];
  const seenLinks = new Set();
  for (const story of stories) {
    if (seenLinks.has(story.link)) continue;
    const a = words(story.title);
    const amount = story.category === 'funding' ? amountOf(story.title) : null;
    const duplicate = kept.some((other) => {
      const shared = [...a].filter((w) => other.tokens.has(w));
      const similar = shared.length / (a.size + other.tokens.size - shared.length || 1) >= 0.6;
      if (story.category !== 'funding') return similar && other.region === story.region;
      // Funding headlines follow a template, so also require a distinctive shared word.
      if (!shared.some((w) => !GENERIC.has(w) && !/\d/.test(w))) return false;
      // The same deal can arrive from an Indian and a US source, so a matching amount ignores region.
      return (amount !== null && amount === other.amount) || (similar && other.region === story.region);
    });
    if (duplicate) continue;
    seenLinks.add(story.link);
    kept.push({ story, tokens: a, amount, region: story.region });
  }
  return kept.map((k) => k.story);
}

async function readFeed(feed) {
  const response = await fetch(feed.url, {
    headers: { 'User-Agent': 'NewsDashboard/0.1 (RSS reader)' },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const items = parseFeed(await response.text());
  if (!items.length) throw new Error('no stories found');
  return items.map((item) => toStory(item, feed)).filter(Boolean);
}

// If a feed fails, its stories from the previous run are kept.
export async function collectNews(previous = []) {
  // Google News refuses bursts, so its searches start a little apart.
  let google = 0;
  const results = await Promise.allSettled(
    FEEDS.map(async (feed) => {
      if (feed.name === 'Google News') await new Promise((done) => setTimeout(done, 1500 * google++));
      return readFeed(feed);
    }),
  );
  const stories = [];
  const failed = [];
  results.forEach((result, i) => {
    const key = keyOf(FEEDS[i]);
    if (result.status === 'fulfilled') return stories.push(...result.value);
    failed.push(key);
    console.warn(`Feed failed: ${key}: ${result.reason.message}`);
    stories.push(...previous.filter((s) => s.feed === key && Date.now() - Date.parse(s.date) < MAX_AGE_DAYS * 86400000));
  });

  // Publishers' own feeds go first so their link wins over the Google News copy.
  const isGoogle = (s) => s.feed.startsWith('Google News');
  stories.sort((a, b) => b.known - a.known || isGoogle(a) - isGoogle(b) || b.date.localeCompare(a.date));
  const unique = dedupe(stories).sort((a, b) => b.date.localeCompare(a.date));

  const counts = {};
  const trimmed = unique.filter((s) => (counts[s.category + s.region] = (counts[s.category + s.region] ?? 0) + 1) <= MAX_PER_GROUP);

  return {
    updatedAt: new Date().toISOString(),
    allFailed: failed.length === FEEDS.length,
    failed,
    feedCount: FEEDS.length,
    stories: trimmed,
  };
}
