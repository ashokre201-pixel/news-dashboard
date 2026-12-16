// Finds stories that report the same event, so the page can show it once.
// Each member of a group gets the same "event" value. Nothing is removed.
//
// Rule based, so it runs on every refresh at no cost. Two headlines match when they
// share enough distinctive words (words that are rare in today's news count for more),
// or when they report the same kind of deal by the same company.
import { parseAmount } from './history.js';

export const SIMILAR = 0.36; // raise to group less, lower to group more
const MAX_DAYS_APART = 3;

const STOP = new Set(`a an the and or but of in on at to for from by with as is are was were be been it its this that these those
into over after amid ahead up out off new says said will can could may how why what when who which your you their his her our
has have had not no more most than about against all one two key things know explained explainer report reports exclusive news`.split(/\s+/));

function wordsOf(title) {
  const words = title.toLowerCase().replace(/[’']s\b/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').split(' ');
  // The first six letters are enough to match "acquires" with "acquisition".
  return new Set(words.filter((w) => w.length > 1 && !STOP.has(w)).map((w) => (/\d/.test(w) ? w : w.replace(/s$/, '').slice(0, 6))));
}

const companyOf = (s) => (s.ai?.company || '').toLowerCase().replace(/\b(inc|ltd|limited|pvt|private|llc|corp|corporation|plc)\b/g, '').replace(/[^a-z0-9]/g, '');

function similarity(a, b) {
  if (Math.abs(a.time - b.time) > MAX_DAYS_APART * 86400000) return 0;
  if (a.deal && b.deal) {
    // Two deals with different amounts, or by different companies, are different events.
    if (a.amount && b.amount && a.amount.currency === b.amount.currency && Math.abs(a.amount.value / b.amount.value - 1) > 0.15) return 0;
    if (a.company && b.company) {
      const [short, long] = a.company.length <= b.company.length ? [a.company, b.company] : [b.company, a.company];
      if (short === long || (short.length >= 5 && long.startsWith(short))) return a.deal === b.deal ? 1 : 0;
    }
  }
  let dot = 0, shared = 0;
  for (const [word, weight] of a.vector) {
    const other = b.vector.get(word);
    if (other) { dot += weight * other; shared++; }
  }
  return shared >= 2 ? dot : 0;
}

export function groupEvents(stories) {
  for (const story of stories) { delete story.event; delete story.grouped; }
  const visible = stories.filter((s) => !s.hidden);
  const words = visible.map((s) => wordsOf(s.title));
  const seen = new Map();
  for (const set of words) for (const w of set) seen.set(w, (seen.get(w) || 0) + 1);

  const items = visible.map((story, i) => {
    const weights = [...words[i]].map((w) => [w, Math.log(1 + visible.length / seen.get(w))]);
    const length = Math.hypot(...weights.map(([, x]) => x)) || 1;
    const deal = ['round', 'ma', 'fund'].includes(story.ai?.dealType) ? story.ai.dealType : '';
    return { story, deal, time: Date.parse(story.date), company: companyOf(story), amount: deal ? parseAmount(story.ai.amount) : null,
      vector: new Map(weights.map(([w, x]) => [w, x / length])) };
  });

  // A story joins the group it resembles most on average, which stops loosely
  // related stories from chaining together into one big group.
  const groups = [];
  for (const item of items) {
    let best = null, bestScore = SIMILAR;
    for (const group of groups) {
      const scores = group.map((other) => similarity(item, other));
      const score = (Math.max(...scores) + scores.reduce((sum, x) => sum + x, 0) / group.length) / 2;
      if (score >= bestScore) { best = group; bestScore = score; }
    }
    if (best) best.push(item); else groups.push([item]);
  }
  for (const group of groups) {
    if (group.length < 2) continue;
    for (const { story } of group) story.event = group[0].story.link;
  }
}
