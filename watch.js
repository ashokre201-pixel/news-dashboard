// The watch list: companies the team follows. Stories that name one get a badge.
//
// The list is never stored in this repository, because the repository is public.
// On GitHub it comes from the WATCHLIST secret; on this Mac from watchlist.txt
// (ignored by git). Both use the format in watchlist.example.txt.
import { readFile } from 'node:fs/promises';

export async function loadWatchlist() {
  const text = process.env.WATCHLIST ?? (await readFile(new URL('./watchlist.txt', import.meta.url), 'utf8').catch(() => ''));
  return parseWatchlist(text);
}

// One company per line: "Name / Other name | area | stage | note". Only the name is required.
export function parseWatchlist(text) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => {
      const [names, area = '', stage = ''] = line.split('|').map((part) => part.trim());
      return { names: names.split('/').map((n) => n.trim()).filter(Boolean), area, stage };
    })
    .filter((entry) => entry.names.length);
}

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Names match as whole words, with the capitals as written, so "Island" does not
// match "island". The AI's company field is checked as well as the headline.
export function markWatched(stories, list) {
  const patterns = list.map((entry) => ({
    entry,
    pattern: new RegExp(`(^|[^A-Za-z0-9])(${entry.names.map(escape).join('|')})($|[^A-Za-z0-9])`),
  }));
  let count = 0;
  for (const story of stories) {
    delete story.watch;
    const text = [story.title, story.summary, story.ai?.company].filter(Boolean).join(' \n ');
    const hit = patterns.find(({ pattern }) => pattern.test(text));
    if (!hit) continue;
    story.watch = hit.entry.names[0];
    if (hit.entry.stage) story.watchStage = hit.entry.stage;
    // A company on the list with a cyber area brings its stories into the Cyber section.
    if (hit.entry.area) {
      story.cyber = true;
      story.area ||= hit.entry.area;
    }
    if (!story.hidden) count++;
  }
  return count;
}
