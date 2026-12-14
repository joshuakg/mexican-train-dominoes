// AdMob earnings for this app, read through the AdMob API. Carried over from
// tic-tac-toe-mobile; the same ~/.admob sign-in serves both, since they share
// one AdMob account.
//
//   npm run metrics:admob                    pull, then print the summary
//   node scripts/admob/admob.mjs summary     the summary from what is saved
//
// Pulls two network reports for the app's own ad units (found from the unit
// IDs in src/ads.js) into metrics/admob/ — gitignored, business data:
// daily rows by ad unit, format, platform and country since DAILY_FROM, and
// monthly totals since MONTHLY_FROM. Every run re-pulls the whole range,
// since AdMob keeps revising the last few days.
//
// Credentials stay outside the repo, in ~/.admob/:
//   client.json  the OAuth client (type "Desktop app") from Google Cloud →
//                Google Auth Platform → Clients
//   token.json   the refresh token saved after the first sign-in
// The OAuth app is deliberately left in Testing — no branding, no
// verification — so Google ends the sign-in after 7 days. When the saved one
// is refused, the script opens Google's sign-in page again: use a Google
// account that can see AdMob and is listed under Audience → Test users, and
// click Allow. The scope is read-only; nothing here can change AdMob.
import { createHash, randomBytes } from 'node:crypto';
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';

const CRED_DIR = `${homedir()}/.admob`;
const CLIENT_FILE = `${CRED_DIR}/client.json`;
const TOKEN_FILE = `${CRED_DIR}/token.json`;
const OUT = new URL('../../metrics/admob/', import.meta.url).pathname;
const ADS_JS = new URL('../../src/ads.js', import.meta.url).pathname;
const SCOPE = 'https://www.googleapis.com/auth/admob.readonly';
const API = 'https://admob.googleapis.com/v1';
const DAILY_FROM = '2026-12-01'; // the month the app was set up
const MONTHLY_FROM = '2026-12-01';

// ---------------------------------------------------------------- sign-in

function client() {
  if (!existsSync(CLIENT_FILE)) {
    throw new Error(`${CLIENT_FILE} not found — download the Desktop app client JSON from Google Cloud`);
  }
  const raw = JSON.parse(readFileSync(CLIENT_FILE, 'utf8'));
  const c = raw.installed;
  if (!c) throw new Error(`${CLIENT_FILE} is not a "Desktop app" client`);
  return c;
}

async function tokenRequest(c, params) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: c.client_id, client_secret: c.client_secret, ...params }),
  });
  return { ok: res.ok, json: await res.json() };
}

// Google's loopback flow for installed apps: a one-shot local server receives
// the redirect, PKCE ties the code to this run.
function browserSignIn(c) {
  const verifier = randomBytes(32).toString('base64url');
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  const state = randomBytes(16).toString('hex');
  let redirectUri;

  return new Promise((resolve, reject) => {
    const server = createServer((req, res) => {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (url.pathname !== '/') {
        res.writeHead(404).end();
        return;
      }
      const error = url.searchParams.get('error');
      const code = url.searchParams.get('code');
      const ok = !error && code && url.searchParams.get('state') === state;
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(ok ? 'Signed in to AdMob reporting. You can close this tab.' : `Sign-in failed: ${error || 'unexpected response'}`);
      server.close();
      if (ok) resolve({ code, verifier, redirectUri });
      else {
        reject(new Error(
          error === 'access_denied'
            ? 'sign-in refused — is this Google account listed under Google Auth Platform → Audience → Test users?'
            : `sign-in failed: ${error || 'state mismatch'}`,
        ));
      }
    });
    server.listen(0, '127.0.0.1', () => {
      redirectUri = `http://127.0.0.1:${server.address().port}`;
      const auth = new URL('https://accounts.google.com/o/oauth2/v2/auth');
      auth.search = new URLSearchParams({
        client_id: c.client_id,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: SCOPE,
        access_type: 'offline',
        prompt: 'consent',
        code_challenge: challenge,
        code_challenge_method: 'S256',
        state,
      });
      console.log('Opening Google sign-in in the browser. Choose the account that has AdMob, then Allow.');
      console.log(`If no tab opens, visit:\n${auth}\n`);
      execFile('open', [auth.toString()], () => {});
    });
    setTimeout(() => {
      server.close();
      reject(new Error('timed out waiting for the Google sign-in (5 minutes)'));
    }, 5 * 60 * 1000).unref();
  });
}

async function accessToken() {
  const c = client();
  if (existsSync(TOKEN_FILE)) {
    const { refresh_token } = JSON.parse(readFileSync(TOKEN_FILE, 'utf8'));
    const { ok, json } = await tokenRequest(c, { grant_type: 'refresh_token', refresh_token });
    if (ok) return json.access_token;
    if (json.error !== 'invalid_grant') {
      throw new Error(`token refresh failed: ${json.error} ${json.error_description || ''}`);
    }
    console.log('The saved sign-in has expired (Testing-mode apps get 7 days) — signing in again.');
  }
  const { code, verifier, redirectUri } = await browserSignIn(c);
  const { ok, json } = await tokenRequest(c, {
    grant_type: 'authorization_code',
    code,
    code_verifier: verifier,
    redirect_uri: redirectUri,
  });
  if (!ok || !json.refresh_token) {
    throw new Error(`token exchange failed: ${json.error || 'no refresh token returned'} ${json.error_description || ''}`);
  }
  mkdirSync(CRED_DIR, { recursive: true });
  writeFileSync(TOKEN_FILE, JSON.stringify({ refresh_token: json.refresh_token, saved: new Date().toISOString() }), { mode: 0o600 });
  return json.access_token;
}

// ---------------------------------------------------------------- API

async function api(tok, path, body) {
  const res = await fetch(API + path, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${tok}`, ...(body && { 'Content-Type': 'application/json' }) },
    body: body && JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) {
    let msg = text;
    try {
      const e = JSON.parse(text).error;
      msg = `${e.status}: ${e.message}`;
    } catch {}
    if (res.status === 403 && /has not been used|is disabled|SERVICE_DISABLED/i.test(msg)) {
      msg += '\n→ Turn on the AdMob API for the Google Cloud project: APIs & Services → Library → AdMob API → Enable.';
    }
    throw new Error(`${path} → HTTP ${res.status} ${msg}`);
  }
  return JSON.parse(text);
}

async function list(tok, path, key) {
  const out = [];
  let pageToken = '';
  do {
    const q = new URLSearchParams({ pageSize: '1000', ...(pageToken && { pageToken }) });
    const page = await api(tok, `${path}?${q}`);
    out.push(...(page[key] || []));
    pageToken = page.nextPageToken || '';
  } while (pageToken);
  return out;
}

async function report(tok, account, appIds, from, to, dimensions) {
  const d = (s) => {
    const [year, month, day] = s.split('-').map(Number);
    return { year, month, day };
  };
  const res = await api(tok, `/${account}/networkReport:generate`, {
    reportSpec: {
      dateRange: { startDate: d(from), endDate: d(to) },
      dimensions,
      metrics: ['AD_REQUESTS', 'MATCHED_REQUESTS', 'IMPRESSIONS', 'CLICKS', 'ESTIMATED_EARNINGS'],
      dimensionFilters: [{ dimension: 'APP', matchesAny: { values: appIds } }],
      localizationSettings: { currencyCode: 'USD', languageCode: 'en-US' },
    },
  });
  const rows = [];
  for (const part of res) {
    if (!part.row) continue;
    const dv = part.row.dimensionValues;
    const mv = part.row.metricValues;
    const r = {};
    for (const k of dimensions) r[k.toLowerCase()] = dv[k]?.value ?? null;
    if (r.date) r.date = `${r.date.slice(0, 4)}-${r.date.slice(4, 6)}-${r.date.slice(6)}`;
    if (r.month) r.month = `${r.month.slice(0, 4)}-${r.month.slice(4)}`;
    if (dv.AD_UNIT) r.ad_unit_name = dv.AD_UNIT.displayLabel;
    r.requests = Number(mv.AD_REQUESTS?.integerValue ?? 0);
    r.matched = Number(mv.MATCHED_REQUESTS?.integerValue ?? 0);
    r.impressions = Number(mv.IMPRESSIONS?.integerValue ?? 0);
    r.clicks = Number(mv.CLICKS?.integerValue ?? 0);
    r.earnings = Number(mv.ESTIMATED_EARNINGS?.microsValue ?? 0) / 1e6;
    rows.push(r);
  }
  return rows;
}

async function pull() {
  const tok = await accessToken();

  const unitIds = [...new Set(readFileSync(ADS_JS, 'utf8').match(/ca-app-pub-\d+\/\d+/g) || [])];
  if (!unitIds.length) throw new Error('src/ads.js has no ad unit IDs yet — see the note above them there');
  const pub = `pub-${unitIds[0].match(/ca-app-pub-(\d+)/)[1]}`;
  const { account = [] } = await api(tok, '/accounts');
  const acct = account.find((a) => a.publisherId === pub);
  if (!acct) {
    throw new Error(
      `this Google account sees ${account.map((a) => a.publisherId).join(', ') || 'no AdMob account'}, not ${pub}` +
        ` — delete ${TOKEN_FILE} and sign in with the account AdMob uses`,
    );
  }

  const units = await list(tok, `/${acct.name}/adUnits`, 'adUnits');
  const ours = units.filter((u) => unitIds.includes(u.adUnitId));
  if (!ours.length) throw new Error(`none of src/ads.js's ad units (${unitIds.join(', ')}) are in ${pub}`);
  const appIds = [...new Set(ours.map((u) => u.appId))];
  const apps = (await list(tok, `/${acct.name}/apps`, 'apps')).filter((a) => appIds.includes(a.appId));

  // "Today" in the account's reporting time zone — a later date is refused.
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: acct.reportingTimeZone || 'America/Los_Angeles' }).format(new Date());

  mkdirSync(OUT, { recursive: true });
  writeFileSync(`${OUT}inventory.json`, JSON.stringify({ account: acct, apps, adUnits: ours, pulled: today }, null, 2));

  const daily = await report(tok, acct.name, appIds, DAILY_FROM, today, ['DATE', 'APP', 'AD_UNIT', 'FORMAT', 'PLATFORM', 'COUNTRY']);
  writeFileSync(`${OUT}daily.json`, JSON.stringify(daily));

  let monthly = [];
  try {
    monthly = await report(tok, acct.name, appIds, MONTHLY_FROM, today, ['MONTH', 'APP', 'PLATFORM', 'FORMAT']);
  } catch (e) {
    console.warn(`monthly report skipped: ${e.message}`);
  }
  writeFileSync(`${OUT}monthly.json`, JSON.stringify(monthly));

  console.log(`${apps.length} apps, ${ours.length} ad units; saved ${daily.length} daily and ${monthly.length} monthly rows to metrics/admob/ (through ${today}, today partial)\n`);
}

// ---------------------------------------------------------------- summary

function summary() {
  if (!existsSync(`${OUT}daily.json`)) throw new Error('no data — run npm run metrics:admob first');
  const daily = JSON.parse(readFileSync(`${OUT}daily.json`, 'utf8'));
  const monthly = existsSync(`${OUT}monthly.json`) ? JSON.parse(readFileSync(`${OUT}monthly.json`, 'utf8')) : [];
  const { pulled } = JSON.parse(readFileSync(`${OUT}inventory.json`, 'utf8'));

  const usd = (n) => `$${n.toFixed(2)}`;
  const rpm = (e, i) => (i ? `$${((1000 * e) / i).toFixed(2)}` : '-');
  const pct = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : '-');
  const add = (acc, r) => {
    for (const k of ['requests', 'matched', 'impressions', 'clicks', 'earnings']) acc[k] = (acc[k] || 0) + r[k];
    return acc;
  };
  const group = (rows, key) => {
    const g = {};
    for (const r of rows) add((g[key(r)] ??= {}), r);
    return g;
  };
  const shift = (date, days) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 864e5).toISOString().slice(0, 10);

  // The pull's own date is a partial day; windows end the day before.
  const end = shift(pulled, -1);
  const inRange = (r, a, b) => r.date >= a && r.date <= b;
  const recent = daily.filter((r) => inRange(r, shift(end, -27), end));
  const prior = daily.filter((r) => inRange(r, shift(end, -55), shift(end, -28)));

  if (monthly.length) {
    console.log('earnings by year (USD, estimated)');
    const years = group(monthly, (r) => r.month.slice(0, 4));
    const byPlat = group(monthly, (r) => `${r.month.slice(0, 4)} ${r.platform}`);
    for (const y of Object.keys(years).sort()) {
      const x = years[y];
      if (!x.impressions) continue;
      const plats = ['iOS', 'Android'].map((p) => `${p} ${usd(byPlat[`${y} ${p}`]?.earnings || 0)}`).join('  ');
      console.log(`  ${y}  ${usd(x.earnings).padStart(9)}  ${String(x.impressions).padStart(7)} impressions  | ${plats}`);
    }
    console.log(`  total ${usd(monthly.reduce((n, r) => n + r.earnings, 0))}\n`);
  }

  console.log(`by platform and format: 28 days to ${end} | the 28 before`);
  console.log('                        earned  impr    RPM  match  show |  earned  impr    RPM');
  const gr = group(recent, (r) => `${r.platform} ${r.format}`);
  const gp = group(prior, (r) => `${r.platform} ${r.format}`);
  for (const k of [...new Set([...Object.keys(gr), ...Object.keys(gp)])].sort()) {
    const a = gr[k] || {}, b = gp[k] || {};
    console.log(
      `  ${k.padEnd(20)} ${usd(a.earnings || 0).padStart(7)} ${String(a.impressions || 0).padStart(5)} ${rpm(a.earnings, a.impressions).padStart(6)}` +
        `  ${pct(a.matched, a.requests).padStart(4)}  ${pct(a.impressions, a.matched).padStart(4)}` +
        ` | ${usd(b.earnings || 0).padStart(7)} ${String(b.impressions || 0).padStart(5)} ${rpm(b.earnings, b.impressions).padStart(6)}`,
    );
  }
  const tr = recent.reduce(add, {}), tp = prior.reduce(add, {});
  console.log(`  ${'total'.padEnd(20)} ${usd(tr.earnings || 0).padStart(7)} ${String(tr.impressions || 0).padStart(5)} ${rpm(tr.earnings, tr.impressions).padStart(6)}` +
    `              | ${usd(tp.earnings || 0).padStart(7)} ${String(tp.impressions || 0).padStart(5)} ${rpm(tp.earnings, tp.impressions).padStart(6)}`);
  console.log('  (RPM: earnings per 1,000 impressions; match: requests filled; show: filled ads actually shown)\n');

  console.log('last 14 days        earned  banner  interstitial  iOS / Android earned');
  const days = group(daily, (r) => r.date);
  const dayFmt = group(daily, (r) => `${r.date} ${r.format}`);
  const dayPlat = group(daily, (r) => `${r.date} ${r.platform}`);
  for (let i = 13; i >= -1; i--) {
    const d = shift(end, -i);
    const x = days[d] || {};
    const tag = d === pulled ? ' (partial)' : '';
    console.log(
      `  ${d}  ${usd(x.earnings || 0).padStart(7)}  ${String(dayFmt[`${d} banner`]?.impressions || 0).padStart(6)}` +
        `  ${String(dayFmt[`${d} interstitial`]?.impressions || 0).padStart(12)}` +
        `  ${usd(dayPlat[`${d} iOS`]?.earnings || 0)} / ${usd(dayPlat[`${d} Android`]?.earnings || 0)}${tag}`,
    );
  }

  console.log(`\ncountries, 28 days to ${end} (by earnings)`);
  const gc = group(recent, (r) => r.country);
  const gcf = group(recent, (r) => `${r.country} ${r.format}`);
  for (const [c, x] of Object.entries(gc).sort((a, b) => b[1].earnings - a[1].earnings).slice(0, 15)) {
    const b = gcf[`${c} banner`] || {}, i = gcf[`${c} interstitial`] || {};
    console.log(
      `  ${c.padEnd(3)} ${usd(x.earnings).padStart(7)}  ${String(x.impressions).padStart(5)} impr` +
        `  banner RPM ${rpm(b.earnings, b.impressions).padStart(6)}  interstitial ${String(i.impressions || 0).padStart(3)} at ${rpm(i.earnings, i.impressions)}`,
    );
  }
}

const cmd = process.argv[2] || 'pull';
if (cmd === 'pull') await pull();
else if (cmd !== 'summary') throw new Error(`unknown command ${cmd} — use pull or summary`);
summary();
