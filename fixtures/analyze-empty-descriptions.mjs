import fs from 'fs';
import Papa from 'papaparse';

const csvPath = process.argv[2];
if (!csvPath) {
  console.error('Usage: node fixtures/analyze-empty-descriptions.mjs <chemin-export.csv>');
  process.exit(1);
}
const text = fs.readFileSync(csvPath, 'utf8');
const rows = Papa.parse(text, {
  header: true,
  skipEmptyLines: true,
  transformHeader: (h) => h.trim(),
}).data;

const empty = rows.filter((r) => !r.Description || !String(r.Description).trim());
const nonEmpty = rows.filter((r) => r.Description && String(r.Description).trim());

function tally(list, keyFn) {
  const map = {};
  for (const row of list) {
    const key = keyFn(row) || '(vide)';
    map[key] = (map[key] || 0) + 1;
  }
  return Object.entries(map).sort((a, b) => b[1] - a[1]);
}

function uaFamily(ua) {
  const v = String(ua || '').toLowerCase();
  if (v.includes('kdrive') || v.includes('rclone') || v.includes('oauth2') || v.includes('superadmin') || v.includes('infomaniak')) {
    return 'Client kDrive / API';
  }
  if (v.includes('edg/')) return 'Edge';
  if (v.includes('chrome') && !v.includes('edg/')) return 'Chrome';
  if (v.includes('firefox')) return 'Firefox';
  if (v.includes('safari') && !v.includes('chrome')) return 'Safari';
  return 'Autre';
}

function monthKey(d) {
  return String(d || '').slice(0, 7) || '(invalide)';
}

const byAction = tally(empty, (r) => r.Action);
const byUser = tally(empty, (r) => r.User);
const byUaFamily = tally(empty, (r) => uaFamily(r['User Agent'] || r.UserAgent));
const byMonth = tally(empty, (r) => monthKey(r.Date));
const byIp = tally(empty, (r) => r.IP).slice(0, 10);
const byActionUser = tally(empty, (r) => `${r.Action} · ${r.User}`).slice(0, 15);
const byActionUa = tally(empty, (r) => `${r.Action} · ${uaFamily(r['User Agent'] || r.UserAgent)}`).slice(0, 15);

// Compare: for same Action, do non-empty rows have a typical Description pattern?
const actionExamples = {};
for (const action of byAction.slice(0, 12).map(([a]) => a)) {
  const withDesc = nonEmpty.filter((r) => r.Action === action).slice(0, 5).map((r) => r.Description);
  const without = empty.filter((r) => r.Action === action).length;
  const withCount = nonEmpty.filter((r) => r.Action === action).length;
  actionExamples[action] = {
    emptyCount: without,
    withDescCount: withCount,
    sampleDescriptions: withDesc,
  };
}

console.log(JSON.stringify({
  totalRows: rows.length,
  emptyCount: empty.length,
  emptyPct: Math.round((empty.length / rows.length) * 1000) / 10,
  byAction: byAction.slice(0, 20),
  byUser,
  byUaFamily,
  byMonth,
  topIps: byIp,
  topActionUser: byActionUser,
  topActionUa: byActionUa,
  actionExamples,
  firstDates: empty.slice(0, 3).map((r) => ({ Date: r.Date, Action: r.Action, User: r.User, UA: (r['User Agent'] || '').slice(0, 60) })),
}, null, 2));
