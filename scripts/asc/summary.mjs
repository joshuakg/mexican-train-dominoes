// Weekly first downloads / updates / redownloads for this app, from the
// daily sales files pull.mjs saves, plus top countries for the last four
// weeks against the four before. Release days show up as update spikes.
//
//   npm run metrics:summary [weeks]     (default 16)
import { readdirSync, readFileSync } from 'node:fs';

// Kept in step with APP_ID in asc.mjs, which can't be imported here: it
// needs the API key, and this script only reads saved files.
const APP_ID = '6847671293'; // a string, as the sales rows have it
if (!APP_ID) {
  console.error('APP_ID is not set yet — see scripts/asc/asc.mjs.');
  process.exit(1);
}
const DAILY = new URL('../../metrics/sales/daily/', import.meta.url).pathname;
const WEEKS = Number(process.argv[2]) || 16;
const KIND = { 1: 'dl', '1F': 'dl', '1T': 'dl', 3: 're', '3F': 're', '3T': 're', 7: 'up', '7F': 'up', '7T': 'up' };

const days = readdirSync(DAILY).filter((f) => f.endsWith('.json')).sort();
if (!days.length) throw new Error('no data — run npm run metrics:pull first');
const last = new Date(`${days.at(-1).slice(0, 10)}T00:00:00Z`);
const ageDays = (d) => Math.round((last - new Date(`${d}T00:00:00Z`)) / 86400000);

const weeks = Array.from({ length: WEEKS }, () => ({ dl: 0, up: 0, re: 0, versions: {} }));
const recent = {}, prior = {};
for (const f of days) {
  const d = f.slice(0, 10), age = ageDays(d), w = Math.floor(age / 7);
  for (const r of JSON.parse(readFileSync(DAILY + f, 'utf8'))) {
    if (r['Apple Identifier'] !== APP_ID) continue;
    const k = KIND[r['Product Type Identifier'].trim()], units = Number(r.Units);
    if (!k) continue;
    if (w < WEEKS) {
      weeks[w][k] += units;
      if (k === 'up') weeks[w].versions[r.Version] = (weeks[w].versions[r.Version] || 0) + units;
    }
    if (k === 'dl' && age < 28) recent[r['Country Code']] = (recent[r['Country Code']] || 0) + units;
    else if (k === 'dl' && age < 56) prior[r['Country Code']] = (prior[r['Country Code']] || 0) + units;
  }
}

console.log(`week ending   first dl/day  updates  redl  | updates by version   (data through ${days.at(-1).slice(0, 10)})`);
for (let w = WEEKS - 1; w >= 0; w--) {
  const end = new Date(last.getTime() - w * 7 * 86400000).toISOString().slice(0, 10);
  const x = weeks[w];
  const v = Object.entries(x.versions).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, n]) => `${k}:${n}`).join(' ');
  console.log(`${end}   ${(x.dl / 7).toFixed(1).padStart(10)}  ${String(x.up).padStart(7)}  ${String(x.re).padStart(4)}  | ${v}`);
}

const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
console.log(`\nfirst downloads by country: last 28 days (${sum(recent)}) vs the 28 before (${sum(prior)})`);
for (const c of [...new Set([...Object.keys(recent), ...Object.keys(prior)])]
  .sort((a, b) => (recent[b] || 0) - (recent[a] || 0)).slice(0, 12)) {
  console.log(`  ${c}: ${String(recent[c] || 0).padStart(4)}  vs ${String(prior[c] || 0).padStart(4)}`);
}
