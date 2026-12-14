// App Store Analytics Reports: impressions, product page views, downloads by
// source and territory, sessions, installs/deletions, crashes.
//
//   npm run metrics:analytics            — download every new report segment
//   node scripts/asc/analytics.mjs status — list requests, reports, instance counts
//
// Reports only exist once report requests do, and making one (`request`)
// needs an Admin key — the regular key can only read them. Tic-tac-toe's were
// made on 2026-11-18 with a one-off Admin key: ONGOING (daily/weekly/monthly
// from then on) and ONE_TIME_SNAPSHOT (history). This app needs the same once
// it is live; until then there is nothing to download. Apple marks an ONGOING request
// stoppedDueToInactivity if nobody downloads its reports for a long time —
// `status` shows the flag. Data lands in metrics/analytics/ (gitignored).
//
// Each DAILY instance also carries the previous day's rows, so summing every
// file counts most days twice: keep each date from one file only.
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { getAll, post, requireAppId } from './asc.mjs';

const APP_ID = requireAppId();

const cmd = process.argv[2] || 'download';
const OUT = new URL('../../metrics/analytics/', import.meta.url).pathname;

async function requests() {
  const r = await getAll(`/v1/apps/${APP_ID}/analyticsReportRequests`);
  if (r.status !== 200) throw new Error(`list requests: ${r.status} ${JSON.stringify(r.error)}`);
  return r.data;
}

if (cmd === 'request') {
  const have = new Set((await requests()).map((q) => q.attributes.accessType));
  for (const accessType of ['ONGOING', 'ONE_TIME_SNAPSHOT']) {
    if (have.has(accessType)) { console.log(`${accessType}: already exists`); continue; }
    const r = await post('/v1/analyticsReportRequests', {
      data: {
        type: 'analyticsReportRequests',
        attributes: { accessType },
        relationships: { app: { data: { type: 'apps', id: APP_ID } } },
      },
    });
    console.log(`${accessType}: ${r.status}`, r.status === 201 ? r.json.data.id : JSON.stringify(r.json?.errors?.[0]));
  }
} else {
  for (const q of await requests()) {
    const a = q.attributes;
    console.log(`\n== ${a.accessType} (${q.id})${a.stoppedDueToInactivity ? '  STOPPED DUE TO INACTIVITY' : ''}`);
    const reports = await getAll(`/v1/analyticsReportRequests/${q.id}/reports?limit=200`);
    if (reports.status !== 200) { console.log('  reports:', reports.status, JSON.stringify(reports.error)); continue; }
    let empty = 0;
    for (const rep of reports.data) {
      const inst = await getAll(`/v1/analyticsReports/${rep.id}/instances?limit=200`);
      if (!inst.data.length) { empty++; continue; }
      const name = rep.attributes.name;
      if (cmd === 'status') { console.log(`  ${rep.attributes.category.padEnd(22)} ${name}: ${inst.data.length} instances`); continue; }
      let saved = 0;
      for (const i of inst.data) {
        const dir = `${OUT}${a.accessType}/${name.replace(/[^\w]+/g, '_')}/${i.attributes.granularity}`;
        mkdirSync(dir, { recursive: true });
        const segs = await getAll(`/v1/analyticsReportInstances/${i.id}/segments`);
        for (const [k, s] of segs.data.entries()) {
          const file = `${dir}/${i.attributes.processingDate}-${k}.tsv`;
          if (existsSync(file)) continue;
          const res = await fetch(s.attributes.url); // pre-signed URL, no auth header
          writeFileSync(file, gunzipSync(Buffer.from(await res.arrayBuffer())));
          saved++;
        }
      }
      console.log(`  ${name}: ${inst.data.length} instances, ${saved} new segments saved`);
    }
    console.log(`  (${empty} of ${reports.data.length} report types have no instances yet)`);
  }
}
