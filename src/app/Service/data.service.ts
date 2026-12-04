import {Injectable} from '@angular/core';
import {BehaviorSubject} from 'rxjs';
import moment from 'moment';
import {Activity} from '../Model/activity';
import {Statistics} from '../Model/statistics';

export interface ActivityFilters {
  dateFrom: string | null;
  dateTo: string | null;
  user: string | null;
  action: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class DataService {

  private allActivities: Activity[] = [];
  private filteredActivities: Activity[] = [];

  public activitiesObservable: BehaviorSubject<Activity[] | null> = new BehaviorSubject<Activity[] | null>([]);
  public statistics: Statistics = new Statistics();
  public allUsers: string[] = [];
  public allActions: string[] = [];
  public datasetMinDate = '';
  public datasetMaxDate = '';
  public filters: ActivityFilters = {
    dateFrom: null,
    dateTo: null,
    user: null,
    action: null
  };

  get totalLoaded(): number {
    return this.allActivities.length;
  }

  addActivities(data: Activity): void {
    data.convert();
    this.allActivities.push(data);
  }

  compute(): void {
    this.refreshDatasetBounds();
    this.filters = {
      dateFrom: this.datasetMinDate || null,
      dateTo: this.datasetMaxDate || null,
      user: null,
      action: null
    };
    this.applyFilters();
  }

  setFilters(partial: Partial<ActivityFilters>): void {
    this.filters = {...this.filters, ...partial};
    this.applyFilters();
  }

  resetFilters(): void {
    this.filters = {
      dateFrom: this.datasetMinDate || null,
      dateTo: this.datasetMaxDate || null,
      user: null,
      action: null
    };
    this.applyFilters();
  }

  cleanData(): void {
    this.allActivities = [];
    this.filteredActivities = [];
    this.allUsers = [];
    this.allActions = [];
    this.datasetMinDate = '';
    this.datasetMaxDate = '';
    this.filters = {dateFrom: null, dateTo: null, user: null, action: null};
    this.statistics = new Statistics();
    this.activitiesObservable.next(null);
    this.activitiesObservable.next([]);
  }

  private refreshDatasetBounds(): void {
    this.allUsers = [...new Set(this.allActivities.map(a => a.User).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, 'fr'));
    this.allActions = [...new Set(this.allActivities.map(a => a.Action).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, 'fr'));

    const dates = this.allActivities
      .map(a => moment(a.Date))
      .filter(m => m.isValid())
      .sort((a, b) => a.valueOf() - b.valueOf());

    if (dates.length) {
      this.datasetMinDate = dates[0].format('YYYY-MM-DD');
      this.datasetMaxDate = dates[dates.length - 1].format('YYYY-MM-DD');
    } else {
      this.datasetMinDate = '';
      this.datasetMaxDate = '';
    }
  }

  private applyFilters(): void {
    const from = this.filters.dateFrom ? moment(this.filters.dateFrom).startOf('day') : null;
    const to = this.filters.dateTo ? moment(this.filters.dateTo).endOf('day') : null;
    const user = this.filters.user;
    const action = this.filters.action;

    this.filteredActivities = this.allActivities.filter(activity => {
      const date = moment(activity.Date);
      if (!date.isValid()) {
        return false;
      }
      if (from && date.isBefore(from)) {
        return false;
      }
      if (to && date.isAfter(to)) {
        return false;
      }
      if (user && activity.User !== user) {
        return false;
      }
      if (action && activity.Action !== action) {
        return false;
      }
      return true;
    });

    this.statistics = new Statistics();
    this.statistics.UpdateData(this.filteredActivities).then(() => {
      this.activitiesObservable.next(this.filteredActivities);
    });
  }
}
