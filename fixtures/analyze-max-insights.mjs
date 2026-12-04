import fs from 'fs';
import Papa from 'papaparse';

const csvPath = process.argv[2];
if (!csvPath) {
  console.error('Usage: node fixtures/analyze-max-insights.mjs <chemin-export.csv>');
  process.exit(1);
}
const rows = Papa.parse(fs.readFileSync(csvPath, 'utf8'), {
  header: true, skipEmptyLines: true, transformHeader: h => h.trim(),
}).data;

const pathRe = /(\/(?:users|shared|private|drive|home)[^\s"'<>]*)/i;
function extractPath(desc) {
  const d = String(desc || '');
  const m = d.match(pathRe) || d.match(/(\/[^\s"'<>]+)/);
  return m ? m[1].replace(/[.,;:]+$/, '') : null;
}
function ext(path) {
  const base = path.split('/').pop() || '';
  const i = base.lastIndexOf('.');
  return i > 0 ? base.slice(i + 1).toLowerCase() : '(sans ext)';
}
function folder(path) {
  const parts = path.split('/').filter(Boolean);
  return parts.length >= 2 ? `/${parts.slice(0, 2).join('/')}` : path;
}
function uaFamily(ua) {
  const v = String(ua || '').toLowerCase();
  if (v.includes('rclone')) return 'rclone';
  if (v.includes('oauth2') || v.includes('superadmin')) return 'API/OAuth';
  if (v.includes('kdrive') || v.includes('infomaniak')) return 'Desktop kDrive';
  if (v.includes('mobile') || v.includes('iphone') || v.includes('android')) return 'Mobile';
  if (v.includes('edg/')) return 'Edge';
  if (v.includes('chrome')) return 'Chrome';
  if (v.includes('firefox')) return 'Firefox';
  if (v.includes('safari')) return 'Safari';
  return 'Autre';
}

const locations = {}, ips = {}, exts = {}, folders = {};
const pathByAction = { read: {}, write: {}, share: {}, total: {} };
let weekend = 0, weekday = 0;
const usersFirst = {}, usersLast = {};

for (const r of rows) {
  const loc = r.Location || '(vide)';
  locations[loc] = (locations[loc] || 0) + 1;
  ips[r.IP || '(vide)'] = (ips[r.IP || '(vide)'] || 0) + 1;
  const m = new Date(r.Date);
  const day = m.getUTCDay();
  if (day === 0 || day === 6) weekend++; else weekday++;
  const u = r.User || '?';
  const t = m.getTime();
  if (!usersFirst[u] || t < usersFirst[u]) usersFirst[u] = t;
  if (!usersLast[u] || t > usersLast[u]) usersLast[u] = t;
  const p = extractPath(r.Description);
  if (p) {
    pathByAction.total[p] = (pathByAction.total[p] || 0) + 1;
    const f = folder(p);
    folders[f] = (folders[f] || 0) + 1;
    exts[ext(p)] = (exts[ext(p)] || 0) + 1;
    if (r.Action === 'file_access') pathByAction.read[p] = (pathByAction.read[p] || 0) + 1;
    if (['file_create','file_update','file_rename','file_move','file_move_out'].includes(r.Action))
      pathByAction.write[p] = (pathByAction.write[p] || 0) + 1;
    if (String(r.Action).includes('share') || String(r.Action).includes('share_link'))
      pathByAction.share[p] = (pathByAction.share[p] || 0) + 1;
  }
}
const top = (o, n=8) => Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,n);
const ua = {};
rows.forEach(r => { const f = uaFamily(r['User Agent']); ua[f]=(ua[f]||0)+1; });

console.log(JSON.stringify({
  locations: top(locations, 10),
  ips: top(ips, 8),
  rareIps: Object.entries(ips).filter(([,c])=>c===1).length,
  exts: top(exts, 12),
  folders: top(folders, 10),
  topRead: top(pathByAction.read, 5),
  topWrite: top(pathByAction.write, 5),
  topShare: top(pathByAction.share, 5),
  weekday, weekend,
  ua: top(ua, 10),
  users: Object.keys(usersFirst).length,
}, null, 2));
