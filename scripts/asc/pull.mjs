// Pulls App Store sales, reviews and versions into metrics/ (gitignored).
//
//   npm run metrics:pull
//
// Incremental: one JSON file per day under metrics/sales/daily/, fetched once
// and kept. Apple serves daily reports for 365 days only, so running this at
// least every few months is what keeps the full history. Yearly reports are
// kept forever by Apple and fetched once per finished year. Rows cover every
// app in the vendor account (tic-tac-toe and Conversions too — a useful
// baseline); filter on "Apple Identifier" APP_ID (asc.mjs) for this one.
// Sales download without APP_ID; reviews and versions wait for it.
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { salesReport, getAll, APP_ID } from './asc.mjs';

const METRICS = new URL('../../metrics/', import.meta.url).pathname;
const DAILY = `${METRICS}sales/daily/`;
const YEARLY = `${METRICS}sales/yearly/`;
mkdirSync(DAILY, { recursive: true });
mkdirSync(YEARLY, { recursive: true });

async function pool(items, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < items.length) await fn(items[i++]);
  }));
}

const iso = (d) => d.toISOString().slice(0, 10);
const today = new Date(`${iso(new Date())}T00:00:00Z`);
const daysAgo = (n) => new Date(today.getTime() - n * 86400000);

// Daily: yesterday back 365 days. A 404 ("no sales") for a recent day may
// just mean the report isn't out yet, so empty days are only cached once
// they are at least three days old.
const days = [];
for (let n = 1; n <= 365; n++) {
  const d = iso(daysAgo(n));
  if (!existsSync(`${DAILY}${d}.json`)) days.push([d, n]);
}
let fetched = 0, errors = 0;
await pool(days, 8, async ([d, n]) => {
  try {
    const rows = await salesReport('DAILY', d);
    if (rows.length || n >= 3) writeFileSync(`${DAILY}${d}.json`, JSON.stringify(rows));
    fetched++;
  } catch (e) {
    errors++;
    if (errors <= 3) console.log(' ', e.message.slice(0, 200));
  }
});
console.log(`daily: ${fetched} days fetched, ${365 - days.length} already stored, ${errors} errors`);

// Yearly: every finished year since the app's first (2026).
for (let y = 2026; y < today.getUTCFullYear(); y++) {
  const file = `${YEARLY}${y}.json`;
  if (existsSync(file)) continue;
  try {
    writeFileSync(file, JSON.stringify(await salesReport('YEARLY', String(y))));
    console.log(`yearly: ${y} fetched`);
  } catch (e) {
    console.log(`yearly: ${y}`, e.message.slice(0, 200));
  }
}

// Reviews and versions: small, overwritten each run. They need the app's ID.
if (!APP_ID) {
  console.log('reviews, versions: skipped — APP_ID is not set in scripts/asc/asc.mjs yet');
  process.exit(0);
}
for (const [name, path] of [
  ['reviews', `/v1/apps/${APP_ID}/customerReviews?limit=200&sort=-createdDate`],
  ['versions', `/v1/apps/${APP_ID}/appStoreVersions?limit=200`],
]) {
  const r = await getAll(path);
  if (r.status === 200) writeFileSync(`${METRICS}${name}.json`, JSON.stringify(r.data, null, 1));
  console.log(`${name}: ${r.status === 200 ? r.data.length : `error ${r.status}`}`);
}
