import fs from 'fs';
import Papa from 'papaparse';

const csvPath = process.argv[2];
if (!csvPath) {
  console.error('Usage: node fixtures/validate-csv.mjs <chemin-export.csv>');
  process.exit(1);
}
const text = fs.readFileSync(csvPath, 'utf8');
const parsed = Papa.parse(text, {
  header: true,
  skipEmptyLines: true,
  transformHeader: (h) => h.trim(),
});
const rows = parsed.data;

function ua(row) {
  return row.UserAgent || row['User Agent'] || '';
}

function family(v) {
  const value = String(v).toLowerCase();
  if (value.includes('kdrive') || value.includes('infomaniak') || value.includes('oauth2client')) {
    return 'Client kDrive';
  }
  if (value.includes('edg/')) return 'Edge';
  if (value.includes('chrome') && !value.includes('edg/')) return 'Chrome';
  if (value.includes('firefox')) return 'Firefox';
  if (value.includes('safari') && !value.includes('chrome')) return 'Safari';
  if (value.includes('mobile') || value.includes('android') || value.includes('iphone')) return 'Mobile';
  return 'Autre';
}

const users = new Set(rows.map((r) => r.User).filter(Boolean));
const agents = {};
const actions = {};
let withUa = 0;
rows.forEach((r) => {
  const u = ua(r);
  if (u) {
    withUa++;
    const f = family(u);
    agents[f] = (agents[f] || 0) + 1;
  }
  actions[r.Action] = (actions[r.Action] || 0) + 1;
});

console.log(JSON.stringify({
  fields: parsed.meta.fields,
  rows: rows.length,
  users: users.size,
  withUa,
  topAgents: Object.entries(agents).sort((a, b) => b[1] - a[1]).slice(0, 6),
  topActions: Object.entries(actions).sort((a, b) => b[1] - a[1]).slice(0, 8),
  sampleMappedUa: ua(rows[0]).slice(0, 80),
}, null, 2));
