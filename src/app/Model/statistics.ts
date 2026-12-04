import moment from 'moment';
import {ActionType} from '../Enums/action-type';
import {Activity} from './activity';
import {
  extensionOf,
  extractPath,
  folderOf,
  isDeleteAction,
  isReadAction,
  isShareAction,
  isWriteAction
} from './path-utils';

export type HeatmapCell = { day: string; hour: string; count: number };
export type NamedCount = { label: string; count: number };
export type PathInsight = {
  path: string;
  total: number;
  reads: number;
  writes: number;
  creates: number;
  renames: number;
  shares: number;
  deletes: number;
  users: number;
  multiUser: boolean;
};

export class Statistics {
  activityNumber: number = 0;
  activitiesThisMonth: number = 0;
  activitiesThisYear: number = 0;
  activitesLastMonth: number = 0;
  activitiesLastYear: number = 0;
  users: string[] = [];
  actionsByType: Record<string, number> = {};
  actionsByTime: Record<string, number> = {};
  actionsByUser: Record<string, number> = {};
  actionsByDate: Record<string, number> = {};
  actionsRepetition: Record<string, number> = {};
  activityByUser: Record<string, Record<string, number>> = {};
  actionsByDay: Record<string, number> = {};
  actionsByMonth: Record<string, number> = {};
  actionsByYear: Record<string, number> = {};
  mostUserAgent: Record<string, number> = {};
  topUser: string = '';
  topActionType: string = '';
  topUserAgent: string = '';
  peakHour: string = '';
  avgPerDay: number = 0;
  activeDays: number = 0;
  uniqueDescriptions: number = 0;
  dateFrom: string = '';
  dateTo: string = '';
  monthDeltaPct: number = 0;
  agentsByFamily: Record<string, number> = {};
  referenceMonthLabel: string = '';
  referenceYearLabel: string = '';
  previousMonthLabel: string = '';
  previousYearLabel: string = '';

  /** Heatmap jour × heure */
  heatmap: HeatmapCell[] = [];
  heatmapMax: number = 0;

  /** Top chemins extraits des descriptions */
  topPaths: NamedCount[] = [];
  topFolders: NamedCount[] = [];
  topFoldersRead: NamedCount[] = [];
  topFoldersWrite: NamedCount[] = [];
  topFilesRead: NamedCount[] = [];
  topFilesWrite: NamedCount[] = [];
  topFilesShared: NamedCount[] = [];
  topExtensions: NamedCount[] = [];
  pathInsights: PathInsight[] = [];
  topFolder: string = '';
  topFolderCount: number = 0;

  /** Mix lecture / écriture / suppression / partage / autre */
  actionMix: Record<string, number> = {};
  readCount: number = 0;
  writeCount: number = 0;
  deleteCount: number = 0;
  shareCount: number = 0;
  aclCount: number = 0;
  restoreCount: number = 0;
  trashCount: number = 0;
  readWriteRatio: number = 0;

  /** Cohortes utilisateurs par volume */
  userCohorts: NamedCount[] = [];
  monthTrend: NamedCount[] = [];

  /** Géo / réseau / clients */
  topLocations: NamedCount[] = [];
  topIps: NamedCount[] = [];
  rareIpCount: number = 0;
  externalIpCount: number = 0;
  clientFamilies: Record<string, number> = {};

  /** Comportement temporel */
  weekdayCount: number = 0;
  weekendCount: number = 0;
  weekdaySharePct: number = 0;
  burstEventCount: number = 0;
  sessionCount: number = 0;
  avgActionsPerSession: number = 0;

  /** Users & collab */
  newUsers: NamedCount[] = [];
  inactiveUsers: NamedCount[] = [];
  recurringUserCount: number = 0;
  multiUserPaths: NamedCount[] = [];
  collabPathCount: number = 0;

  async UpdateData(activites: Activity[]): Promise<void> {
    this.activityNumber = activites.length;
    this.users = await this.extractUsers(activites);

    await Promise.all([
      this.getEvolution(activites),
      this.getActionsByDate(activites),
      this.getActivityByUser(activites),
      this.getActionsByUser(activites),
      this.getActionsByTime(activites),
      this.getActionsByType(activites),
      this.getActionsRepetition(activites),
      this.getActionsByDay(activites),
      this.getActionsByMonth(activites),
      this.getActionsByYear(activites),
      this.getMostUserAgent(activites),
      this.getHeatmap(activites),
      this.getPathStats(activites),
      this.getActionMix(activites),
      this.getUserCohorts(activites),
      this.getNetworkInsights(activites),
      this.getTemporalBehavior(activites),
      this.getUserLifecycle(activites),
      this.getCollaboration(activites),
    ]);
    await this.getDerivedKpis(activites);
  }

  private async extractUsers(activities: Activity[]): Promise<string[]> {
    await Promise.resolve();
    return [...new Set(activities.map(a => a.User).filter(Boolean))];
  }

  private async getDerivedKpis(activities: Activity[]): Promise<void> {
    await Promise.resolve();
    const userEntries = Object.entries(this.actionsByUser);
    this.topUser = userEntries.length
      ? userEntries.sort((a, b) => b[1] - a[1])[0][0]
      : '';

    const typeEntries = Object.entries(this.actionsByType);
    this.topActionType = typeEntries.length
      ? typeEntries.sort((a, b) => b[1] - a[1])[0][0]
      : '';

    const agentEntries = Object.entries(this.agentsByFamily);
    this.topUserAgent = agentEntries.length
      ? agentEntries.sort((a, b) => b[1] - a[1])[0][0]
      : '';

    const hourEntries = Object.entries(this.actionsByTime);
    this.peakHour = hourEntries.length
      ? `${hourEntries.sort((a, b) => b[1] - a[1])[0][0]}h`
      : '';

    this.activeDays = Object.keys(this.actionsByDate).length;
    this.avgPerDay = this.activeDays > 0
      ? Math.round((activities.length / this.activeDays) * 10) / 10
      : 0;

    this.uniqueDescriptions = Object.keys(this.actionsRepetition).length;

    if (this.activitesLastMonth === 0) {
      this.monthDeltaPct = this.activitiesThisMonth > 0 ? 100 : 0;
    } else {
      this.monthDeltaPct = Math.round(
        ((this.activitiesThisMonth - this.activitesLastMonth) / this.activitesLastMonth) * 100
      );
    }

    this.readWriteRatio = this.writeCount > 0
      ? Math.round((this.readCount / this.writeCount) * 100) / 100
      : this.readCount > 0 ? Infinity : 0;

    this.weekdaySharePct = (this.weekdayCount + this.weekendCount) > 0
      ? Math.round((this.weekdayCount / (this.weekdayCount + this.weekendCount)) * 1000) / 10
      : 0;

    this.monthTrend = Object.entries(this.actionsByMonth)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([label, count]) => ({label, count}));

    if (activities.length) {
      const sortedDates = activities
        .map(a => moment(a.Date))
        .filter(m => m.isValid())
        .sort((a, b) => a.valueOf() - b.valueOf());
      if (sortedDates.length) {
        this.dateFrom = sortedDates[0].format('DD/MM/YYYY');
        this.dateTo = sortedDates[sortedDates.length - 1].format('DD/MM/YYYY');
      }
    }
  }

  private async getActivityByUser(activities: Activity[]): Promise<void> {
    await Promise.resolve();
    this.activityByUser = activities
      .reduce((result: Record<string, Record<string, number>>, currentValue) => {
        const user = currentValue.User;
        const action = String(currentValue.ActionTypeEnum ?? currentValue.Action ?? 'Unknown');
        if (!result[user]) {
          result[user] = {};
        }
        if (!result[user][action]) {
          result[user][action] = 0;
        }
        result[user][action]++;
        return result;
      }, {});
  }

  private async getActionsByUser(activities: Activity[]): Promise<void> {
    await Promise.resolve();
    this.actionsByUser = activities
      .reduce((result: Record<string, number>, currentValue) => {
        const user = currentValue.User || 'Unknown';
        result[user] = (result[user] || 0) + 1;
        return result;
      }, {});
  }

  private async getActionsByDate(activities: Activity[]): Promise<void> {
    await Promise.resolve();
    this.actionsByDate = activities
      .reduce((result: Record<string, number>, currentValue) => {
        const key = moment(currentValue.Date).format('YYYY-MM-DD');
        result[key] = (result[key] || 0) + 1;
        return result;
      }, {});
  }

  private async getActionsByDay(activities: Activity[]): Promise<void> {
    await Promise.resolve();
    const order = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
    const enToFr: Record<string, string> = {
      Monday: 'Lundi', Tuesday: 'Mardi', Wednesday: 'Mercredi', Thursday: 'Jeudi',
      Friday: 'Vendredi', Saturday: 'Samedi', Sunday: 'Dimanche'
    };
    const counts: Record<string, number> = {
      Lundi: 0, Mardi: 0, Mercredi: 0, Jeudi: 0, Vendredi: 0, Samedi: 0, Dimanche: 0
    };
    activities.forEach(a => {
      const dayEn = moment(a.Date).locale('en').format('dddd');
      const day = enToFr[dayEn] || dayEn;
      counts[day] = (counts[day] || 0) + 1;
    });
    this.actionsByDay = order.reduce((acc: Record<string, number>, day) => {
      acc[day] = counts[day] || 0;
      return acc;
    }, {});
  }

  private async getActionsByMonth(activities: Activity[]): Promise<void> {
    await Promise.resolve();
    this.actionsByMonth = activities
      .reduce((result: Record<string, number>, currentValue) => {
        const key = moment(currentValue.Date).format('YYYY-MM');
        result[key] = (result[key] || 0) + 1;
        return result;
      }, {});
  }

  private async getActionsByYear(activities: Activity[]): Promise<void> {
    await Promise.resolve();
    this.actionsByYear = activities
      .reduce((result: Record<string, number>, currentValue) => {
        const key = moment(currentValue.Date).format('YYYY');
        result[key] = (result[key] || 0) + 1;
        return result;
      }, {});
  }

  private async getActionsByTime(activities: Activity[]): Promise<void> {
    this.actionsByTime = activities
      .slice()
      .sort((a, b) => moment(a.Date).format('HH:mm') < moment(b.Date).format('HH:mm') ? -1 : 1)
      .reduce((result: Record<string, number>, currentValue) => {
        const momentString = moment(currentValue.Date).format('HH');
        result[momentString] = (result[momentString] || 0) + 1;
        return result;
      }, {});
    await Promise.resolve();
  }

  private async getActionsByType(activities: Activity[]): Promise<void> {
    await Promise.resolve();
    this.actionsByType = activities
      .reduce((result: Record<string, number>, currentValue) => {
        const key = String(currentValue.ActionTypeEnum ?? currentValue.Action ?? 'Unknown');
        result[key] = (result[key] || 0) + 1;
        return result;
      }, {});
  }

  private async getActionsRepetition(activities: Activity[]): Promise<void> {
    await Promise.resolve();
    this.actionsRepetition = activities
      .filter(a => a.ActionTypeEnum !== ActionType.user_connected)
      .reduce((result: Record<string, number>, currentValue) => {
        const key = this.repetitionLabel(currentValue);
        result[key] = (result[key] || 0) + 1;
        return result;
      }, {});
  }

  /** Description réelle, sinon libellé métier dérivé de l’Action (exports kDrive sans chemin). */
  private repetitionLabel(activity: Activity): string {
    const raw = activity.Description;
    if (raw != null && String(raw).trim() !== '') {
      return String(raw).trim();
    }
    const actionLabel = String(activity.ActionTypeEnum ?? activity.Action ?? 'Action inconnue');
    return `${actionLabel} · sans chemin`;
  }

  private async getMostUserAgent(activities: Activity[]): Promise<void> {
    await Promise.resolve();
    this.mostUserAgent = {};
    this.agentsByFamily = {};
    activities
      .filter(a => a.UserAgent != null && a.UserAgent !== '')
      .forEach(currentValue => {
        const key = currentValue.UserAgent;
        this.mostUserAgent[key] = (this.mostUserAgent[key] || 0) + 1;
        const family = this.classifyUserAgent(key);
        this.agentsByFamily[family] = (this.agentsByFamily[family] || 0) + 1;
      });
  }

  private async getHeatmap(activities: Activity[]): Promise<void> {
    await Promise.resolve();
    const days = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
    const enToFr: Record<string, string> = {
      Monday: 'Lundi', Tuesday: 'Mardi', Wednesday: 'Mercredi', Thursday: 'Jeudi',
      Friday: 'Vendredi', Saturday: 'Samedi', Sunday: 'Dimanche'
    };
    const grid: Record<string, number> = {};
    activities.forEach(a => {
      const m = moment(a.Date);
      if (!m.isValid()) {
        return;
      }
      const day = enToFr[m.locale('en').format('dddd')] || m.format('dddd');
      const hour = m.format('HH');
      const key = `${day}|${hour}`;
      grid[key] = (grid[key] || 0) + 1;
    });

    this.heatmap = [];
    this.heatmapMax = 0;
    days.forEach(day => {
      for (let h = 0; h < 24; h++) {
        const hour = String(h).padStart(2, '0');
        const count = grid[`${day}|${hour}`] || 0;
        this.heatmapMax = Math.max(this.heatmapMax, count);
        this.heatmap.push({day, hour, count});
      }
    });
  }

  private async getPathStats(activities: Activity[]): Promise<void> {
    await Promise.resolve();
    const paths: Record<string, number> = {};
    const folders: Record<string, number> = {};
    const foldersRead: Record<string, number> = {};
    const foldersWrite: Record<string, number> = {};
    const filesRead: Record<string, number> = {};
    const filesWrite: Record<string, number> = {};
    const filesShared: Record<string, number> = {};
    const extensions: Record<string, number> = {};
    const pathMeta: Record<string, {
      total: number; reads: number; writes: number; creates: number; renames: number;
      shares: number; deletes: number; users: Set<string>;
    }> = {};

    activities.forEach(a => {
      const path = extractPath(a.Description);
      if (!path) {
        return;
      }
      const action = a.Action || '';
      const folder = folderOf(path);
      paths[path] = (paths[path] || 0) + 1;
      folders[folder] = (folders[folder] || 0) + 1;
      extensions[extensionOf(path)] = (extensions[extensionOf(path)] || 0) + 1;

      if (!pathMeta[path]) {
        pathMeta[path] = {
          total: 0, reads: 0, writes: 0, creates: 0, renames: 0,
          shares: 0, deletes: 0, users: new Set()
        };
      }
      const meta = pathMeta[path];
      meta.total++;
      if (a.User) {
        meta.users.add(a.User);
      }
      if (isReadAction(action)) {
        meta.reads++;
        filesRead[path] = (filesRead[path] || 0) + 1;
        foldersRead[folder] = (foldersRead[folder] || 0) + 1;
      }
      if (isWriteAction(action)) {
        meta.writes++;
        filesWrite[path] = (filesWrite[path] || 0) + 1;
        foldersWrite[folder] = (foldersWrite[folder] || 0) + 1;
      }
      if (action === 'file_create') {
        meta.creates++;
      }
      if (action === 'file_rename') {
        meta.renames++;
      }
      if (isShareAction(action)) {
        meta.shares++;
        filesShared[path] = (filesShared[path] || 0) + 1;
      }
      if (isDeleteAction(action)) {
        meta.deletes++;
      }
    });

    const toTop = (map: Record<string, number>, n: number): NamedCount[] =>
      Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, n).map(([label, count]) => ({label, count}));

    this.topPaths = toTop(paths, 12);
    this.topFolders = toTop(folders, 10);
    this.topFoldersRead = toTop(foldersRead, 8);
    this.topFoldersWrite = toTop(foldersWrite, 8);
    this.topFilesRead = toTop(filesRead, 10);
    this.topFilesWrite = toTop(filesWrite, 10);
    this.topFilesShared = toTop(filesShared, 8);
    this.topExtensions = toTop(extensions, 12).filter(e => e.label !== '(sans ext)' || e.count > 0);
    // Prefer meaningful extensions in chart: keep sans-ext but after real ones if huge
    this.topExtensions = [
      ...this.topExtensions.filter(e => e.label !== '(sans ext)'),
      ...this.topExtensions.filter(e => e.label === '(sans ext)')
    ].slice(0, 10);

    this.pathInsights = Object.entries(pathMeta)
      .map(([path, meta]) => ({
        path,
        total: meta.total,
        reads: meta.reads,
        writes: meta.writes,
        creates: meta.creates,
        renames: meta.renames,
        shares: meta.shares,
        deletes: meta.deletes,
        users: meta.users.size,
        multiUser: meta.users.size > 1
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 200);

    if (this.topFolders.length) {
      this.topFolder = this.topFolders[0].label;
      this.topFolderCount = this.topFolders[0].count;
    } else {
      this.topFolder = '';
      this.topFolderCount = 0;
    }
  }

  private async getActionMix(activities: Activity[]): Promise<void> {
    await Promise.resolve();
    const mix: Record<string, number> = {
      Lecture: 0,
      Écriture: 0,
      Suppression: 0,
      Partage: 0,
      Droits: 0,
      Auth: 0,
      Autre: 0
    };
    let restore = 0;
    let trash = 0;
    let acl = 0;

    activities.forEach(a => {
      const key = a.Action || '';
      const bucket = this.classifyActionBucket(key);
      mix[bucket] = (mix[bucket] || 0) + 1;
      if (key === 'file_restore' || key === 'user_restore') {
        restore++;
      }
      if (key === 'file_trash' || key === 'file_trash_inherited' || key === 'trash_empty') {
        trash++;
      }
      if (key.startsWith('acl_')) {
        acl++;
      }
    });

    this.actionMix = mix;
    this.readCount = mix['Lecture'] || 0;
    this.writeCount = mix['Écriture'] || 0;
    this.deleteCount = mix['Suppression'] || 0;
    this.shareCount = mix['Partage'] || 0;
    this.restoreCount = restore;
    this.trashCount = trash;
    this.aclCount = acl;
  }

  private async getNetworkInsights(activities: Activity[]): Promise<void> {
    await Promise.resolve();
    const locations: Record<string, number> = {};
    const ips: Record<string, number> = {};
    const clients: Record<string, number> = {};
    let external = 0;

    activities.forEach(a => {
      const loc = (a.Location || '').trim() || '(inconnu)';
      locations[loc] = (locations[loc] || 0) + 1;
      const ip = (a.IP || '').trim() || '(inconnu)';
      ips[ip] = (ips[ip] || 0) + 1;
      if (ip && !ip.startsWith('10.') && ip !== '127.0.0.1' && !ip.startsWith('192.168.') && !ip.startsWith('172.')) {
        external++;
      }
      const family = this.classifyClientFamily(a.UserAgent || '');
      clients[family] = (clients[family] || 0) + 1;
    });

    this.topLocations = Object.entries(locations).sort((a, b) => b[1] - a[1]).slice(0, 8)
      .map(([label, count]) => ({label, count}));
    this.topIps = Object.entries(ips).sort((a, b) => b[1] - a[1]).slice(0, 8)
      .map(([label, count]) => ({label, count}));
    this.rareIpCount = Object.values(ips).filter(c => c === 1).length;
    this.externalIpCount = external;
    this.clientFamilies = clients;
  }

  private async getTemporalBehavior(activities: Activity[]): Promise<void> {
    await Promise.resolve();
    let weekday = 0;
    let weekend = 0;
    const byUser: Record<string, number[]> = {};

    activities.forEach(a => {
      const m = moment(a.Date);
      if (!m.isValid()) {
        return;
      }
      const dow = m.day();
      if (dow === 0 || dow === 6) {
        weekend++;
      } else {
        weekday++;
      }
      const user = a.User || 'Unknown';
      if (!byUser[user]) {
        byUser[user] = [];
      }
      byUser[user].push(m.valueOf());
    });

    this.weekdayCount = weekday;
    this.weekendCount = weekend;

    let sessions = 0;
    let burst = 0;
    Object.values(byUser).forEach(times => {
      times.sort((a, b) => a - b);
      if (!times.length) {
        return;
      }
      sessions++;
      for (let i = 1; i < times.length; i++) {
        const gap = times[i] - times[i - 1];
        if (gap > 30 * 60 * 1000) {
          sessions++;
        }
        if (gap > 0 && gap <= 2000) {
          burst++;
        }
      }
    });

    this.sessionCount = sessions;
    this.burstEventCount = burst;
    this.avgActionsPerSession = sessions > 0
      ? Math.round((activities.length / sessions) * 10) / 10
      : 0;
  }

  private async getUserLifecycle(activities: Activity[]): Promise<void> {
    await Promise.resolve();
    const first: Record<string, number> = {};
    const last: Record<string, number> = {};
    const counts: Record<string, number> = {};

    activities.forEach(a => {
      const user = a.User;
      if (!user) {
        return;
      }
      const t = moment(a.Date).valueOf();
      if (!Number.isFinite(t)) {
        return;
      }
      counts[user] = (counts[user] || 0) + 1;
      if (!first[user] || t < first[user]) {
        first[user] = t;
      }
      if (!last[user] || t > last[user]) {
        last[user] = t;
      }
    });

    const end = Math.max(0, ...Object.values(last));
    const windowMs = 30 * 24 * 60 * 60 * 1000;
    const newUsers: NamedCount[] = [];
    const inactive: NamedCount[] = [];
    let recurring = 0;

    Object.keys(counts).forEach(user => {
      const isNew = end - first[user] <= windowMs;
      const isInactive = end - last[user] > windowMs;
      if (isNew) {
        newUsers.push({label: user, count: counts[user]});
      }
      if (isInactive) {
        inactive.push({label: user, count: counts[user]});
      }
      if (!isNew && !isInactive) {
        recurring++;
      }
    });

    this.newUsers = newUsers.sort((a, b) => b.count - a.count);
    this.inactiveUsers = inactive.sort((a, b) => b.count - a.count);
    this.recurringUserCount = recurring;
  }

  private async getCollaboration(activities: Activity[]): Promise<void> {
    await Promise.resolve();
    const pathUsers: Record<string, Set<string>> = {};
    activities.forEach(a => {
      const path = extractPath(a.Description);
      if (!path || !a.User) {
        return;
      }
      if (!pathUsers[path]) {
        pathUsers[path] = new Set();
      }
      pathUsers[path].add(a.User);
    });

    this.multiUserPaths = Object.entries(pathUsers)
      .filter(([, users]) => users.size > 1)
      .map(([path, users]) => ({label: path, count: users.size}))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
      .slice(0, 15);
    this.collabPathCount = this.multiUserPaths.length;
  }

  private classifyActionBucket(action: string): string {
    if (action === 'file_access') {
      return 'Lecture';
    }
    if (
      action === 'file_create' || action === 'file_update' || action === 'file_rename' ||
      action === 'file_move' || action === 'file_move_out' || action === 'file_update_mime_type' ||
      action === 'file_categorize' || action === 'file_restore'
    ) {
      return 'Écriture';
    }
    if (
      action === 'file_trash' || action === 'file_trash_inherited' ||
      action === 'file_delete' || action === 'trash_empty'
    ) {
      return 'Suppression';
    }
    if (
      action.startsWith('file_share') || action.startsWith('share_link') ||
      action.startsWith('collaborative_folder')
    ) {
      return 'Partage';
    }
    if (action.startsWith('acl_')) {
      return 'Droits';
    }
    if (action === 'user_connected') {
      return 'Auth';
    }
    return 'Autre';
  }

  private async getUserCohorts(activities: Activity[]): Promise<void> {
    await Promise.resolve();
    const counts = Object.entries(this.actionsByUser).sort((a, b) => b[1] - a[1]);
    if (!counts.length) {
      this.userCohorts = [];
      return;
    }
    const n = counts.length;
    const heavyCut = Math.max(1, Math.ceil(n * 0.2));
    const lightCut = Math.max(heavyCut, Math.floor(n * 0.7));
    let heavy = 0;
    let mid = 0;
    let light = 0;
    counts.forEach(([, count], index) => {
      if (index < heavyCut) {
        heavy += count;
      } else if (index < lightCut) {
        mid += count;
      } else {
        light += count;
      }
    });
    this.userCohorts = [
      {label: `Actifs forts (top ${heavyCut})`, count: heavy},
      {label: 'Intermédiaires', count: mid},
      {label: 'Occasionnels', count: light}
    ].filter(c => c.count > 0);
  }

  private formatMonthYear(value: moment.Moment): string {
    const months = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
    return `${months[value.month()]} ${value.year()}`;
  }

  private classifyUserAgent(ua: string): string {
    return this.classifyClientFamily(ua);
  }

  private classifyClientFamily(ua: string): string {
    const value = ua.toLowerCase();
    if (value.includes('rclone')) {
      return 'rclone / sync';
    }
    if (value.includes('oauth2client') || value.includes('superadmin')) {
      return 'API / OAuth';
    }
    if (value.includes('kdrive') || value.includes('infomaniak')) {
      return 'Desktop kDrive';
    }
    if (value.includes('mobile') || value.includes('android') || value.includes('iphone')) {
      return 'Mobile web';
    }
    if (value.includes('edg/')) {
      return 'Edge';
    }
    if (value.includes('chrome') && !value.includes('edg/')) {
      return 'Chrome';
    }
    if (value.includes('firefox')) {
      return 'Firefox';
    }
    if (value.includes('safari') && !value.includes('chrome')) {
      return 'Safari';
    }
    return 'Autre';
  }

  private async getEvolution(activities: Activity[]): Promise<void> {
    await Promise.resolve();
    const validDates = activities
      .map(a => moment(a.Date))
      .filter(m => m.isValid());

    if (!validDates.length) {
      this.activitiesThisYear = 0;
      this.activitiesLastYear = 0;
      this.activitiesThisMonth = 0;
      this.activitesLastMonth = 0;
      this.referenceMonthLabel = '';
      this.referenceYearLabel = '';
      this.previousMonthLabel = '';
      this.previousYearLabel = '';
      return;
    }

    const reference = moment.max(validDates);
    const referenceMonth = reference.clone().startOf('month');
    const previousMonth = referenceMonth.clone().subtract(1, 'month');
    const referenceYear = reference.year();
    const previousYear = referenceYear - 1;

    this.referenceMonthLabel = this.formatMonthYear(referenceMonth);
    this.previousMonthLabel = this.formatMonthYear(previousMonth);
    this.referenceYearLabel = String(referenceYear);
    this.previousYearLabel = String(previousYear);

    this.activitiesThisMonth = activities.filter(a =>
      moment(a.Date).isSame(referenceMonth, 'month')
    ).length;
    this.activitesLastMonth = activities.filter(a =>
      moment(a.Date).isSame(previousMonth, 'month')
    ).length;
    this.activitiesThisYear = activities.filter(a => moment(a.Date).year() === referenceYear).length;
    this.activitiesLastYear = activities.filter(a => moment(a.Date).year() === previousYear).length;
  }
}
