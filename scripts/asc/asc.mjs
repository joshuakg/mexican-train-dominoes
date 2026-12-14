// Minimal App Store Connect API client, shared by the other scripts here.
//
// Reads ASC_ISSUER_ID, ASC_KEY_ID, ASC_KEY_PATH and ASC_VENDOR_NUMBER from the
// environment (exported from ~/.zshrc; the .p8 lives in
// ~/.appstoreconnect/private_keys/, never in the repo). Deliberately not
// EXPO_ASC_*: those would switch `eas submit` from Apple ID login to the key.
//
// The key's roles (Finance, Marketing, Customer Support) read sales, reviews,
// versions and Analytics Reports. Creating an analytics report *request* needs
// Admin; tic-tac-toe's were created on 2026-11-18 with a one-off Admin key, and
// this app needs its own (README, "Metrics").
// Writing to the listing needs App Manager: release.mjs swaps in its own key
// (ASC_RELEASE_KEY_ID) before importing this file.
import { createPrivateKey, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const { ASC_ISSUER_ID, ASC_KEY_ID, ASC_KEY_PATH, ASC_VENDOR_NUMBER } = process.env;
for (const [k, v] of Object.entries({ ASC_ISSUER_ID, ASC_KEY_ID, ASC_KEY_PATH })) {
  if (!v) throw new Error(`${k} is not set`);
}
export const VENDOR = ASC_VENDOR_NUMBER;
// ACTION REQUIRED: the app's Apple ID (App Store Connect → App Information),
// once the App Store Connect app has been created. summary.mjs and ranks.mjs
// keep their own copies, since they run without the API key; set all three.
export const APP_ID = '';
export function requireAppId() {
  if (!APP_ID) {
    console.error('APP_ID is not set yet — see the note above it in scripts/asc/asc.mjs.');
    process.exit(1);
  }
  return APP_ID;
}
const BASE = 'https://api.appstoreconnect.apple.com';

const b64u = (b) => Buffer.from(b).toString('base64url');
let cached = { token: null, exp: 0 };
export function token() {
  const now = Math.floor(Date.now() / 1000);
  if (cached.token && cached.exp - now > 60) return cached.token;
  const exp = now + 15 * 60;
  const head = b64u(JSON.stringify({ alg: 'ES256', kid: ASC_KEY_ID, typ: 'JWT' }));
  const body = b64u(JSON.stringify({ iss: ASC_ISSUER_ID, iat: now, exp, aud: 'appstoreconnect-v1' }));
  const key = createPrivateKey(readFileSync(ASC_KEY_PATH));
  const sig = sign('sha256', Buffer.from(`${head}.${body}`), { key, dsaEncoding: 'ieee-p1363' });
  cached = { token: `${head}.${body}.${b64u(sig)}`, exp };
  return cached.token;
}

// Returns { status, json?, text?, buf? }
export async function get(pathOrUrl, { accept = 'application/json' } = {}) {
  const url = pathOrUrl.startsWith('http') ? pathOrUrl : BASE + pathOrUrl;
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token()}`, Accept: accept } });
    if (res.status === 429 && attempt < 5) {
      await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
      continue;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    const ct = res.headers.get('content-type') || '';
    if (ct.includes('json')) return { status: res.status, json: JSON.parse(buf.toString()) };
    return { status: res.status, buf };
  }
}

export const post = (path, body) => request('POST', path, body);

// Any write: POST, PATCH or DELETE. Returns { status, json }.
export async function request(method, path, body) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(BASE + path, {
      method,
      headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (res.status === 429 && attempt < 5) {
      await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
      continue;
    }
    const text = await res.text();
    let json = null;
    try { json = text ? JSON.parse(text) : null; } catch { json = { raw: text }; }
    return { status: res.status, json };
  }
}

// Follows links.next; returns all `data` items (and merged `included`).
export async function getAll(path) {
  const data = [], included = [];
  let next = path;
  while (next) {
    const r = await get(next);
    if (r.status !== 200) return { status: r.status, error: r.json, data, included };
    data.push(...r.json.data);
    if (r.json.included) included.push(...r.json.included);
    next = r.json.links?.next;
  }
  return { status: 200, data, included };
}

// Sales summary report as an array of row objects, [] if no sales that period,
// or throws with the API error.
export async function salesReport(frequency, reportDate, version = '1_1') {
  const q = new URLSearchParams({
    'filter[frequency]': frequency,
    'filter[reportType]': 'SALES',
    'filter[reportSubType]': 'SUMMARY',
    'filter[vendorNumber]': VENDOR,
    'filter[reportDate]': reportDate,
    'filter[version]': version,
  });
  const r = await get(`/v1/salesReports?${q}`, { accept: 'application/a-gzip' });
  if (r.status === 404) return [];
  if (r.status === 400 && version === '1_1' && /version/i.test(r.json?.errors?.[0]?.detail ?? '')) return salesReport(frequency, reportDate, '1_0');
  if (r.status !== 200) {
    const e = new Error(`salesReports ${frequency} ${reportDate}: ${r.status} ${JSON.stringify(r.json?.errors?.[0] ?? '')}`);
    e.status = r.status;
    throw e;
  }
  const tsv = gunzipSync(r.buf).toString('utf8').trim().split('\n');
  const cols = tsv[0].split('\t');
  return tsv.slice(1).map((line) => Object.fromEntries(line.split('\t').map((v, i) => [cols[i], v])));
}

// CLI for poking at the API: node scripts/asc/asc.mjs get /v1/apps/<APP_ID>
if (import.meta.url === `file://${process.argv[1]}`) {
  const [cmd, ...args] = process.argv.slice(2);
  if (cmd === 'get') {
    const r = await get(args[0]);
    console.log(r.status, JSON.stringify(r.json ?? `<${r.buf?.length} bytes>`, null, 2));
  } else if (cmd === 'sales') {
    const rows = await salesReport(args[0], args[1]);
    console.log(JSON.stringify(rows, null, 2));
  }
}
