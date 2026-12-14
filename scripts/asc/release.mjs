// Fills in a release's App Store Connect version from the docs and the
// screenshots folder, instead of an hour of pasting.
//
//   node scripts/asc/release.mjs 1.0.0            dry run: what would change
//   node scripts/asc/release.mjs 1.0.0 --apply    make the changes
//   ... --only text,screenshots,review,build      limit either to some parts
//
// What it sets, for every listing language:
//   - name, subtitle, keywords, description,  from docs/store-listing.md
//     promotional text, the three URLs
//   - the categories                          from docs/store-listing.md
//   - What's New (not on a first version)     from docs/releases/<version>.md
//   - App Review notes                        from docs/store-listing.md
//   - screenshots                             from screenshots/<device>/<lang>/
//   - the build, once EAS has uploaded one with this version number
//
// It creates the version if it doesn't exist yet. It never submits for
// review: that stays a click in App Store Connect. Running it twice is safe;
// anything already matching is left alone.
//
// Still by hand in App Store Connect: the privacy labels, the age rating,
// App Review's contact details, pricing and availability.
//
// Copied from tic-tac-toe-mobile (2026-12-07). The parts that differ are the
// constants below, the fields a first listing needs, and the screenshot
// order, which here is the file names' order.
//
// Needs an App Manager key, separate from the read-only metrics key:
// ASC_RELEASE_KEY_ID (and optionally ASC_RELEASE_KEY_PATH; the default is
// ~/.appstoreconnect/private_keys/AuthKey_<id>.p8), with ASC_ISSUER_ID as for
// the metrics scripts.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

// ---- What goes where ------------------------------------------------------

// Heading in the docs -> App Store Connect locale. English (U.S.) only at
// launch. A new listing language needs a line here and in SCREENSHOT_LANG,
// and its copy under "## App Store — other languages" in store-listing.md
// (tic-tac-toe's layout: a bold heading, indented Name/Subtitle/Keywords
// fields, a blockquoted description).
const LOCALES = {
  'English (U.S.)': 'en-US',
};

// Locale -> subfolder of screenshots/<device>/. '' is the device folder
// itself (English); null means no screenshots of its own, so the listing
// borrows English (U.S.)'s.
const SCREENSHOT_LANG = {
  'en-US': '',
};

// The slots this listing uses (see the size table in scripts/screenshots.sh),
// and the folder each is captured into. Any other set found on a
// localization is deleted, so every device falls back to these. If a set was
// captured on another simulator of the same size, change `dir`.
const SCREENSHOT_SETS = [
  { type: 'APP_IPHONE_67', dir: 'iPhone-17-Pro-Max', width: 1320, height: 2868 },
  { type: 'APP_IPAD_PRO_3GEN_129', dir: 'iPad-Pro-13-inch-M5', width: 2064, height: 2752 },
];

// Listing order is the file names' order: scripts/screenshots.sh numbers the
// scenes as they should appear (search results show the first three). Only
// files named NN-<scene>.png are uploaded.
const SCREENSHOT_FILE = /^\d\d-.+\.png$/;

const LIMITS = {
  name: 30, subtitle: 30, keywords: 100, description: 4000, promotionalText: 170,
  whatsNew: 4000, reviewNotes: 4000,
};

// Fields of the version's localization, and of the app's (which outlive a
// version). What's New is added to the first list when it applies.
const VERSION_FIELDS = ['keywords', 'description', 'promotionalText', 'supportUrl', 'marketingUrl'];
const INFO_FIELDS = ['name', 'subtitle', 'privacyPolicyUrl'];

// ---- Reading the docs -----------------------------------------------------

const CJK = /[　-ヿ㐀-鿿＀-￯]/;

// A markdown blockquote, hard-wrapped for the repo, back to the text as it is
// pasted into a store field: one line per paragraph or bullet.
function unwrap(quoteLines) {
  const paras = [[]];
  for (const raw of quoteLines) {
    const line = raw.replace(/^>\s?/, '');
    if (!line.trim()) { paras.push([]); continue; }
    const para = paras[paras.length - 1];
    if (!para.length || line.startsWith('•')) { para.push(line.trim()); continue; }
    const prev = para[para.length - 1];
    const next = line.trim();
    // Japanese has no spaces between words; everything else here does.
    const glue = CJK.test(prev.slice(-1)) && CJK.test(next[0]) ? '' : ' ';
    para[para.length - 1] = prev + glue + next;
  }
  return paras.filter((p) => p.length).map((p) => p.join('\n')).join('\n\n');
}

// The first blockquote at or after line i, unwrapped.
function quoteAfter(lines, i) {
  while (i < lines.length && !lines[i].startsWith('>')) i++;
  const start = i;
  while (i < lines.length && lines[i].startsWith('>')) i++;
  return start === i ? null : unwrap(lines.slice(start, i));
}

// The first indented (code-block) line at or after line i.
function indentedAfter(lines, i) {
  while (i < lines.length && !/^ {4}\S/.test(lines[i])) i++;
  return i < lines.length ? lines[i].trim() : null;
}

function section(lines, headingRe) {
  const start = lines.findIndex((l) => headingRe.test(l));
  if (start < 0) return null;
  let end = lines.findIndex((l, i) => i > start && /^## /.test(l));
  if (end < 0) end = lines.length;
  return lines.slice(start + 1, end);
}

function readStoreListing() {
  const lines = readFileSync(join(ROOT, 'docs/store-listing.md'), 'utf8').split('\n');
  const out = {};
  let reviewNotes = null;

  const en = section(lines, /^## App Store — English \(U\.S\.\) \(primary\)/);
  if (!en) throw new Error('docs/store-listing.md: no "## App Store — English (U.S.) (primary)" section');
  const at = (label) => {
    const i = en.findIndex((l) => l.startsWith(`**${label}**`));
    if (i < 0) throw new Error(`docs/store-listing.md: no **${label}** under English (primary)`);
    return i + 1;
  };
  out['en-US'] = {
    name: indentedAfter(en, at('Name')),
    subtitle: indentedAfter(en, at('Subtitle')),
    keywords: indentedAfter(en, at('Keywords')),
    description: quoteAfter(en, at('Description')),
    promotionalText: quoteAfter(en, at('Promotional text')),
  };
  reviewNotes = quoteAfter(en, at('App Review notes'));

  // The URLs table: "| Privacy Policy URL (…) | https://… |". One set, used
  // for every listing language.
  const url = (label) => en.slice(at('URLs')).find((l) => l.startsWith(`| ${label} URL`))?.match(/https?:\/\/[^\s|]+/)?.[0] ?? null;
  const urls = { privacyPolicyUrl: url('Privacy Policy'), supportUrl: url('Support'), marketingUrl: url('Marketing') };
  Object.assign(out['en-US'], urls);

  // "Primary:   Games (Puzzle, Board)" and "Secondary: Entertainment", as
  // App Store Connect's category IDs: GAMES, GAMES_PUZZLE, ENTERTAINMENT.
  const catId = (...names) => names.map((n) => n.trim().toUpperCase().replace(/\W+/g, '_')).join('_');
  const catLines = en.slice(at('Category'), at('Category') + 6);
  const primary = catLines.find((l) => /^ {4}Primary:/.test(l))?.match(/Primary:\s*([^(]+?)\s*(?:\((.+)\))?\s*$/);
  const secondary = catLines.find((l) => /^ {4}Secondary:/.test(l))?.match(/Secondary:\s*(.+?)\s*$/);
  const subs = primary?.[2]?.split(',') ?? [];
  const categories = {
    primaryCategory: primary ? catId(primary[1]) : null,
    primarySubcategoryOne: subs[0] ? catId(primary[1], subs[0]) : null,
    primarySubcategoryTwo: subs[1] ? catId(primary[1], subs[1]) : null,
    secondaryCategory: secondary ? catId(secondary[1]) : null,
  };

  // Absent until the listing gains a second language.
  const others = section(lines, /^## App Store — other languages/) ?? [];
  const heads = [];
  others.forEach((l, i) => {
    const m = l.match(/^\*\*([^*]+)\*\*/);
    if (m && LOCALES[m[1]]) heads.push({ locale: LOCALES[m[1]], i });
  });
  heads.forEach(({ locale, i }, n) => {
    const body = others.slice(i + 1, heads[n + 1]?.i ?? others.length);
    const field = (label) => body.find((l) => new RegExp(`^ {4}${label}:`).test(l))?.replace(/^ {4}\w+:\s*/, '').trim() ?? null;
    out[locale] = {
      name: field('Name'),
      subtitle: field('Subtitle'),
      keywords: field('Keywords'),
      description: quoteAfter(body, 0),
      promotionalText: out['en-US'].promotionalText,
      ...urls,
    };
  });
  return { listings: out, reviewNotes, categories };
}

function readWhatsNew(version) {
  const path = join(ROOT, 'docs/releases', `${version}.md`);
  if (!existsSync(path)) throw new Error(`no release doc at docs/releases/${version}.md`);
  const lines = readFileSync(path, 'utf8').split('\n');
  const sec = section(lines, /^## What's New/);
  if (!sec) throw new Error(`docs/releases/${version}.md: no "## What's New" section`);
  const out = {};
  sec.forEach((l, i) => {
    const m = l.match(/^### (.+)$/);
    if (!m) return;
    const names = m[1].split(/\s+and\s+|,\s*/).map((s) => s.trim()).filter((s) => LOCALES[s]);
    if (!names.length) return;
    let end = sec.findIndex((x, j) => j > i && /^### /.test(x));
    if (end < 0) end = sec.length;
    const text = quoteAfter(sec.slice(i + 1, end), 0);
    for (const n of names) out[LOCALES[n]] = text;
  });
  return out;
}

function validate(listings, whatsNew, reviewNotes, categories) {
  const problems = [];
  for (const locale of Object.values(LOCALES)) {
    const l = { ...listings[locale], whatsNew: whatsNew[locale] };
    for (const f of [...INFO_FIELDS, ...VERSION_FIELDS, 'whatsNew']) {
      if (!l[f]) problems.push(`${locale}: no ${f} found in the docs`);
      else if ([...l[f]].length > (LIMITS[f] ?? Infinity)) problems.push(`${locale}: ${f} is ${[...l[f]].length} characters, limit ${LIMITS[f]}`);
    }
    if (l.keywords && /,\s/.test(l.keywords)) problems.push(`${locale}: keywords have a space after a comma`);
  }
  if (!categories.primaryCategory) problems.push('no "Primary:" category found in docs/store-listing.md');
  if (!reviewNotes) problems.push('no App Review notes found in docs/store-listing.md');
  else if (reviewNotes.length > LIMITS.reviewNotes) problems.push(`App Review notes are ${reviewNotes.length} characters, limit ${LIMITS.reviewNotes}`);
  return problems;
}

// ---- Local screenshots ----------------------------------------------------

function pngSize(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

// [{ fileName, path, md5, size }] in listing order, or null when this locale
// has no screenshots of its own.
function localShots(set, locale, problems) {
  const sub = SCREENSHOT_LANG[locale];
  if (sub == null) return null;
  const dir = join(ROOT, 'screenshots', set.dir, sub);
  const shots = [];
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => SCREENSHOT_FILE.test(f)).sort() : [];
  for (const fileName of files) {
    const path = join(dir, fileName);
    const buf = readFileSync(path);
    const dim = pngSize(buf);
    if (!dim || dim.width !== set.width || dim.height !== set.height) {
      problems.push(`${path}: ${dim ? `${dim.width} x ${dim.height}` : 'not a PNG'}, the ${set.type} slot needs ${set.width} x ${set.height}`);
    }
    shots.push({ fileName, path, md5: createHash('md5').update(buf).digest('hex'), size: buf.length });
  }
  if (!shots.length) problems.push(`${dir}: no screenshots found`);
  if (shots.length > 10) problems.push(`${dir}: ${shots.length} screenshots, the limit is 10`);
  return shots;
}

// ---- Main -----------------------------------------------------------------

const args = process.argv.slice(2);
const version = args.find((a) => /^\d+\.\d+\.\d+$/.test(a));
const APPLY = args.includes('--apply');
const onlyArg = args[args.indexOf('--only') + 1];
const ONLY = args.includes('--only') ? new Set((onlyArg ?? '').split(',')) : null;
const PARTS = ['text', 'review', 'screenshots', 'build'];
const wants = (part) => !ONLY || ONLY.has(part);
if (!version || (ONLY && [...ONLY].some((p) => !PARTS.includes(p)))) {
  console.error(`usage: node scripts/asc/release.mjs <version> [--apply] [--only ${PARTS.join(',')}]`);
  process.exit(1);
}

const keyId = process.env.ASC_RELEASE_KEY_ID;
if (!keyId) {
  console.error('ASC_RELEASE_KEY_ID is not set. It names the App Manager key this script writes with;\nthe metrics key (ASC_KEY_ID) cannot create versions.');
  process.exit(1);
}
process.env.ASC_KEY_ID = keyId;
process.env.ASC_KEY_PATH = process.env.ASC_RELEASE_KEY_PATH ?? join(homedir(), '.appstoreconnect/private_keys', `AuthKey_${keyId}.p8`);
const { get, getAll, request, requireAppId } = await import('./asc.mjs');
const APP_ID = requireAppId();

const { listings, reviewNotes, categories } = readStoreListing();
const whatsNew = readWhatsNew(version);
const problems = validate(listings, whatsNew, reviewNotes, categories);
const shotsFor = {}; // `${locale} ${type}` -> shots | null
if (wants('screenshots')) {
  for (const locale of Object.values(LOCALES)) {
    for (const set of SCREENSHOT_SETS) shotsFor[`${locale} ${set.type}`] = localShots(set, locale, problems);
  }
}
if (problems.length) {
  console.error('Fix these first:\n' + problems.map((p) => `  - ${p}`).join('\n'));
  process.exit(1);
}

let changes = 0;
let failures = 0;
const say = (s = '') => console.log(s);
const errText = (r) => r.json?.errors?.map((e) => e.detail || e.title).join('; ') ?? `HTTP ${r.status}`;

// Describes one change and, with --apply, makes it. Returns the response.
async function change(label, method, path, body) {
  changes++;
  if (!APPLY) { say(`  ${label}`); return null; }
  const r = await request(method, path, body);
  if (r.status >= 300) { failures++; say(`  FAILED  ${label}\n          ${errText(r)}`); return null; }
  say(`  done    ${label}`);
  return r;
}

function showDiff(field, live, local) {
  if (!local.includes('\n') && !(live ?? '').includes('\n')) return `${field}: ${JSON.stringify(live ?? '')} -> ${JSON.stringify(local)}`;
  const a = (live ?? '').split('\n'), b = local.split('\n');
  const out = [`${field}:`];
  for (const l of a) if (l && !b.includes(l)) out.push(`      - ${l}`);
  for (const l of b) if (l && !a.includes(l)) out.push(`      + ${l}`);
  if (out.length === 1) out.push('      (line breaks only)');
  return out.join('\n');
}
const same = (live, local) => (live ?? '').replace(/\r\n/g, '\n').trim() === local.trim();

// -- The version

const EDITABLE = ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED', 'INVALID_BINARY'];
const versions = await getAll(`/v1/apps/${APP_ID}/appStoreVersions?filter[platform]=IOS&limit=20`);
if (versions.status !== 200) throw new Error(`listing versions: ${JSON.stringify(versions.error)}`);
let target = versions.data.find((v) => v.attributes.versionString === version);
const stateOf = (v) => v.attributes.appVersionState ?? v.attributes.appStoreState;
// Until the version exists, compare against the newest one: a new version
// starts as a copy of it, minus What's New.
let compareTo = target;
let inherited = false;
// The App Store shows no What's New for an app's first version, and the API
// refuses the field there.
const firstVersion = versions.data.every((v) => v.attributes.versionString === version);

say(`${APPLY ? 'Applying' : 'Dry run for'} ${version}${ONLY ? ` (only ${[...ONLY].join(', ')})` : ''}\n`);
say('Version');
if (target) {
  if (!EDITABLE.includes(stateOf(target))) {
    console.error(`  ${version} exists but is ${stateOf(target)}, which can't be edited.`);
    process.exit(1);
  }
  say(`  ${version} exists (${stateOf(target)})`);
} else {
  const open = versions.data.find((v) => EDITABLE.includes(stateOf(v)));
  if (open) {
    console.error(`  ${open.attributes.versionString} is already open (${stateOf(open)}). Finish or rename it before starting ${version}.`);
    process.exit(1);
  }
  const r = await change(`create version ${version}`, 'POST', '/v1/appStoreVersions', {
    data: {
      type: 'appStoreVersions',
      attributes: { platform: 'IOS', versionString: version },
      relationships: { app: { data: { type: 'apps', id: APP_ID } } },
    },
  });
  if (r) { target = r.json.data; compareTo = target; }
  else if (APPLY) process.exit(1);
  else {
    compareTo = versions.data[0];
    inherited = true;
    say(`  (compared below against ${compareTo.attributes.versionString}, which the new version starts as a copy of)`);
  }
}

// -- Text: name and subtitle (app info), then the version's own fields

const vLocs = await getAll(`/v1/appStoreVersions/${compareTo.id}/appStoreVersionLocalizations?limit=50`);
const vLocBy = Object.fromEntries(vLocs.data.map((l) => [l.attributes.locale, l]));

if (wants('text')) {
  const infos = await getAll(`/v1/apps/${APP_ID}/appInfos?limit=10`);
  const infoState = (i) => i.attributes.state ?? i.attributes.appStoreState;
  const info = infos.data.find((i) => !/READY_FOR_(SALE|DISTRIBUTION)/.test(infoState(i))) ?? infos.data[0];
  const iLocs = await getAll(`/v1/appInfos/${info.id}/appInfoLocalizations?limit=50`);
  const iLocBy = Object.fromEntries(iLocs.data.map((l) => [l.attributes.locale, l]));

  for (const locale of Object.values(LOCALES)) {
    const want = listings[locale];
    const lines = [];

    const il = iLocBy[locale];
    const infoAttrs = {};
    for (const f of INFO_FIELDS) {
      if (!same(il?.attributes[f], want[f])) { infoAttrs[f] = want[f]; lines.push(showDiff(f, il?.attributes[f], want[f])); }
    }
    const vl = vLocBy[locale];
    const verAttrs = {};
    const versionFields = VERSION_FIELDS.map((f) => [f, want[f]]);
    if (!firstVersion) versionFields.push(['whatsNew', whatsNew[locale]]);
    for (const [f, text] of versionFields) {
      // A new version never inherits What's New.
      const live = f === 'whatsNew' && inherited ? null : vl?.attributes[f];
      if (!same(live, text)) { verAttrs[f] = text; lines.push(showDiff(f, live, text)); }
    }
    if (!lines.length) continue;
    say(`\n${locale}`);

    // The app's fields one at a time: a name another app holds is refused,
    // and that shouldn't take the subtitle down with it.
    for (const f of Object.keys(infoAttrs)) {
      const label = lines.find((l) => l.startsWith(`${f}:`));
      if (il) {
        await change(label, 'PATCH', `/v1/appInfoLocalizations/${il.id}`, {
          data: { type: 'appInfoLocalizations', id: il.id, attributes: { [f]: infoAttrs[f] } },
        });
      } else {
        await change(`new listing language, ${label}`, 'POST', '/v1/appInfoLocalizations', {
          data: {
            type: 'appInfoLocalizations',
            attributes: { locale, ...infoAttrs },
            relationships: { appInfo: { data: { type: 'appInfos', id: info.id } } },
          },
        });
        break;
      }
    }
    if (Object.keys(verAttrs).length) {
      const label = lines.filter((l) => Object.keys(verAttrs).some((f) => l.startsWith(`${f}:`))).join('\n  ');
      if (vl && !inherited) {
        await change(label, 'PATCH', `/v1/appStoreVersionLocalizations/${vl.id}`, {
          data: { type: 'appStoreVersionLocalizations', id: vl.id, attributes: verAttrs },
        });
      } else if (vl) {
        changes++;
        say(`  ${label}`);
      } else {
        const r = await change(`new localization, ${label}`, 'POST', '/v1/appStoreVersionLocalizations', {
          data: {
            type: 'appStoreVersionLocalizations',
            attributes: { locale, ...verAttrs },
            relationships: { appStoreVersion: { data: { type: 'appStoreVersions', id: compareTo.id } } },
          },
        });
        if (r) vLocBy[locale] = r.json.data;
      }
    }
  }

  // Categories belong to the app, not to a language. Only the ones the doc
  // names are set; nothing is cleared.
  const cats = await get(`/v1/appInfos/${info.id}?include=primaryCategory,primarySubcategoryOne,primarySubcategoryTwo,secondaryCategory`);
  const liveCat = (rel) => cats.json?.data?.relationships?.[rel]?.data?.id ?? null;
  const catChanges = Object.entries(categories).filter(([rel, id]) => id && liveCat(rel) !== id);
  if (catChanges.length) {
    say('\nCategories');
    await change(catChanges.map(([rel, id]) => `${rel}: ${liveCat(rel) ?? '(none)'} -> ${id}`).join('\n  '), 'PATCH', `/v1/appInfos/${info.id}`, {
      data: {
        type: 'appInfos',
        id: info.id,
        relationships: Object.fromEntries(catChanges.map(([rel, id]) => [rel, { data: { type: 'appCategories', id } }])),
      },
    });
  }
}

// -- App Review notes

if (wants('review')) {
  const rd = await get(`/v1/appStoreVersions/${compareTo.id}/appStoreReviewDetail`);
  const detail = rd.status === 200 ? rd.json.data : null;
  if (!same(detail?.attributes.notes, reviewNotes)) {
    say('\nApp Review notes');
    const label = showDiff('notes', detail?.attributes.notes, reviewNotes);
    if (inherited) { changes++; say(`  ${label}`); }
    else if (detail) {
      await change(label, 'PATCH', `/v1/appStoreReviewDetails/${detail.id}`, {
        data: { type: 'appStoreReviewDetails', id: detail.id, attributes: { notes: reviewNotes } },
      });
    } else {
      await change(label, 'POST', '/v1/appStoreReviewDetails', {
        data: {
          type: 'appStoreReviewDetails',
          attributes: { notes: reviewNotes },
          relationships: { appStoreVersion: { data: { type: 'appStoreVersions', id: compareTo.id } } },
        },
      });
    }
  }
}

// -- Screenshots

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Apple's screenshot endpoints throw passing 5xx errors, most of all in the
// minutes after a version is created, while it is still copying the previous
// version's sets. DELETE and PATCH are safe to repeat; a POST is not (it may
// have gone through), so those are retried a whole set at a time instead.
async function steady(method, path, body) {
  for (let attempt = 0; ; attempt++) {
    const r = await request(method, path, body);
    if (r.status < 500 || attempt >= 4) return r;
    await sleep(3000 * (attempt + 1));
  }
}

// The live sets of one localization: [{ id, type, shots: [appScreenshot] }]
async function liveSetsOf(vlId) {
  for (let attempt = 0; ; attempt++) {
    const sets = await getAll(`/v1/appStoreVersionLocalizations/${vlId}/appScreenshotSets?include=appScreenshots&limit=50`);
    if (sets.status === 200) {
      return sets.data.map((s) => ({
        id: s.id,
        type: s.attributes.screenshotDisplayType,
        shots: s.relationships.appScreenshots.data.map((ref) => sets.included.find((x) => x.id === ref.id)).filter(Boolean),
      }));
    }
    if (attempt >= 4) throw new Error(`reading the screenshot sets: HTTP ${sets.status}`);
    await sleep(3000 * (attempt + 1));
  }
}

const sumsOf = (set) => (set?.shots ?? []).map((s) => s.attributes.sourceFileChecksum);
const matches = (set, local) => {
  const sums = sumsOf(set);
  return sums.length === local.length && local.every((s, i) => s.md5 === sums[i]);
};

async function upload(setId, shot) {
  const made = await request('POST', '/v1/appScreenshots', {
    data: {
      type: 'appScreenshots',
      attributes: { fileName: shot.fileName, fileSize: shot.size },
      relationships: { appScreenshotSet: { data: { type: 'appScreenshotSets', id: setId } } },
    },
  });
  if (made.status >= 300) throw new Error(`reserving ${shot.fileName}: ${errText(made)}`);
  const buf = readFileSync(shot.path);
  for (const op of made.json.data.attributes.uploadOperations) {
    const res = await fetch(op.url, {
      method: op.method,
      headers: Object.fromEntries(op.requestHeaders.map((h) => [h.name, h.value])),
      body: buf.subarray(op.offset, op.offset + op.length),
    });
    if (!res.ok) throw new Error(`uploading ${shot.fileName}: HTTP ${res.status}`);
  }
  const id = made.json.data.id;
  const done = await steady('PATCH', `/v1/appScreenshots/${id}`, {
    data: { type: 'appScreenshots', id, attributes: { uploaded: true, sourceFileChecksum: shot.md5 } },
  });
  if (done.status >= 300) throw new Error(`committing ${shot.fileName}: ${errText(done)}`);
  return id;
}

// Empties the set (creating it if need be) and uploads `local` in order.
// Starts from what is live now, so it can simply be run again after a
// failure part-way through.
async function replaceSet(vlId, cfg, local) {
  let set = (await liveSetsOf(vlId)).find((s) => s.type === cfg.type);
  if (set && matches(set, local)) return;
  for (const s of set?.shots ?? []) {
    const r = await steady('DELETE', `/v1/appScreenshots/${s.id}`);
    if (r.status >= 300 && r.status !== 404) throw new Error(`deleting ${s.attributes.fileName}: ${errText(r)}`);
  }
  if (!set) {
    const r = await request('POST', '/v1/appScreenshotSets', {
      data: {
        type: 'appScreenshotSets',
        attributes: { screenshotDisplayType: cfg.type },
        relationships: { appStoreVersionLocalization: { data: { type: 'appStoreVersionLocalizations', id: vlId } } },
      },
    });
    if (r.status >= 300) throw new Error(`creating the set: ${errText(r)}`);
    set = { id: r.json.data.id };
  }
  for (const shot of local) await upload(set.id, shot);
  // Uploads land in the order they were made. Check rather than assume, and
  // only reorder if Apple's list has the same screenshots in another order.
  await sleep(2000);
  const after = (await liveSetsOf(vlId)).find((s) => s.type === cfg.type);
  if (matches(after, local)) return;
  const byMd5 = Object.fromEntries((after?.shots ?? []).map((s) => [s.attributes.sourceFileChecksum, s.id]));
  if ((after?.shots.length ?? 0) !== local.length || !local.every((s) => byMd5[s.md5])) {
    throw new Error(`the set holds ${after?.shots.length ?? 0} screenshots after uploading ${local.length}`);
  }
  const r = await steady('PATCH', `/v1/appScreenshotSets/${set.id}/relationships/appScreenshots`, {
    data: local.map((s) => ({ type: 'appScreenshots', id: byMd5[s.md5] })),
  });
  if (r.status >= 300) throw new Error(`ordering: ${errText(r)}`);
}

if (wants('screenshots')) {
  say('\nScreenshots');
  const before = changes;
  for (const locale of Object.values(LOCALES)) {
    const vl = vLocBy[locale];
    if (!vl) { say(`  ${locale}: no localization on the version yet; run again after the text is applied`); continue; }
    const liveSets = await liveSetsOf(vl.id);

    for (const live of liveSets) {
      const cfg = SCREENSHOT_SETS.find((s) => s.type === live.type);
      if (cfg && shotsFor[`${locale} ${cfg.type}`]) continue;
      const label = `${locale} ${live.type}: delete the set (${live.shots.length} old screenshots; not a slot this listing uses)`;
      if (inherited) { changes++; say(`  ${label}`); } else await change(label, 'DELETE', `/v1/appScreenshotSets/${live.id}`);
    }

    for (const cfg of SCREENSHOT_SETS) {
      const local = shotsFor[`${locale} ${cfg.type}`];
      if (!local) continue;
      const live = liveSets.find((s) => s.type === cfg.type);
      if (matches(live, local)) continue;
      const liveSums = sumsOf(live);
      const kept = local.filter((s) => liveSums.includes(s.md5)).length;
      const label = `${locale} ${cfg.type}: replace ${liveSums.length} with ${local.length} from screenshots/${cfg.dir}/${SCREENSHOT_LANG[locale]}` +
        (kept ? ` (${kept} unchanged images, new order)` : '');
      changes++;
      if (!APPLY || inherited) { say(`  ${label}`); continue; }
      let error;
      for (let attempt = 0; attempt < 3; attempt++) {
        if (attempt) await sleep(10000 * attempt);
        try { await replaceSet(vl.id, cfg, local); error = null; break; } catch (e) { error = e; }
      }
      if (error) { failures++; say(`  FAILED  ${label}\n          ${error.message}`); }
      else say(`  done    ${label}`);
    }
  }
  if (changes === before) say('  all sets match');
}

// -- Build

if (wants('build')) {
  say('\nBuild');
  const q = new URLSearchParams({
    'filter[app]': APP_ID,
    'filter[preReleaseVersion.version]': version,
    'filter[preReleaseVersion.platform]': 'IOS',
    'filter[processingState]': 'VALID',
    'filter[expired]': 'false',
    sort: '-uploadedDate',
    limit: '1',
  });
  const builds = await get(`/v1/builds?${q}`);
  const build = builds.json?.data?.[0];
  if (!build) say(`  no processed ${version} build in App Store Connect yet; run again after \`npm run build:submit\``);
  else {
    const cur = inherited ? null : (await get(`/v1/appStoreVersions/${compareTo.id}/build`)).json?.data;
    if (cur?.id === build.id) say(`  build ${build.attributes.version} is attached`);
    else {
      const label = `attach build ${build.attributes.version} (uploaded ${build.attributes.uploadedDate.slice(0, 10)})`;
      if (inherited) { changes++; say(`  ${label}`); }
      else await change(label, 'PATCH', `/v1/appStoreVersions/${compareTo.id}/relationships/build`, { data: { type: 'builds', id: build.id } });
    }
  }
}

say();
if (!changes) say('Nothing to change: App Store Connect matches the docs.');
else if (!APPLY) say(`${changes} change${changes === 1 ? '' : 's'} to make. Run again with --apply to make them.`);
else say(`${changes - failures} of ${changes} changes made${failures ? `, ${failures} FAILED (see above)` : ''}. Submitting for review is still a click in App Store Connect.`);
process.exit(failures ? 1 : 0);
