// Star ratings and search positions from Apple's public iTunes endpoints — no
// key needed. The Search API approximates App Store search, not exactly.
//
//   npm run metrics:ranks
//
// Prints a table and saves a dated snapshot to metrics/ranks/ (gitignored),
// so a release's before/after can be compared.
import { mkdirSync, writeFileSync } from 'node:fs';

// The app's numeric Apple ID, as in asc.mjs (which needs the API key, so it
// isn't imported here). Until it is set there is nothing to look up.
const APP_ID = 6847671293; // a number here, unlike asc.mjs's string
if (!APP_ID) {
  console.error('APP_ID is not set yet — see scripts/asc/asc.mjs.');
  process.exit(1);
}
const OUT = new URL('../../metrics/ranks/', import.meta.url).pathname;
const RATING_COUNTRIES = ['us', 'gb', 'ca', 'au', 'in', 'de', 'jp'];
// A first guess at the searches to watch, from the term the niche research
// used and Apple's own suggestions for it (ROADMAP.md, 2026-12-14). Replace
// with the listing's targets once the keyword research in
// docs/store-listing.md is done.
const SEARCHES = [
  ['us', 'mexican train dominoes'], ['us', 'mexican train'], ['us', 'mexican train dominoes free'],
  ['us', 'mexican train dominoes classic'], ['us', 'train dominoes'], ['us', 'dominoes'],
  ['ca', 'mexican train dominoes'], ['gb', 'mexican train dominoes'],
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'metrics-script' } });
  return res.json();
}

const snapshot = { date: new Date().toISOString().slice(0, 10), ratings: {}, search: [] };

console.log('ratings');
for (const c of RATING_COUNTRIES) {
  const [x] = (await get(`https://itunes.apple.com/lookup?id=${APP_ID}&country=${c}`)).results;
  snapshot.ratings[c] = x ? { average: x.averageUserRating, count: x.userRatingCount, version: x.version } : null;
  console.log(`  ${c}: ${x ? `${x.userRatingCount} ratings, ${x.averageUserRating?.toFixed?.(2) ?? '-'} avg` : 'not available'}`);
  await sleep(500);
}

console.log('search position');
for (const [c, term] of SEARCHES) {
  const q = new URLSearchParams({ term, country: c, entity: 'software', limit: '200' });
  const { results } = await get(`https://itunes.apple.com/search?${q}`);
  const i = results.findIndex((x) => x.trackId === APP_ID);
  snapshot.search.push({ country: c, term, position: i < 0 ? null : i + 1, of: results.length });
  console.log(`  ${c} ${JSON.stringify(term)}: ${i < 0 ? `not in top ${results.length}` : `#${i + 1}`}`);
  await sleep(600);
}

mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}${snapshot.date}.json`, JSON.stringify(snapshot, null, 1));
