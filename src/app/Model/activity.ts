import {ActionType} from '../Enums/action-type';

export type ActivityCsvRow = Record<string, unknown> & {
  Date?: string | Date;
  User?: string;
  IP?: string;
  Location?: string;
  Action?: string;
  Description?: string;
  UserAgent?: string;
  'User Agent'?: string;
};

export class Activity {
  Date: Date = new Date();
  User: string = '';
  IP: string = '';
  Location: string = '';
  UserAgent: string = '';
  Action: string = '';
  Description: string = '';

  ActionTypeEnum: ActionType | undefined;

  static fromCsvRow(row: ActivityCsvRow): Activity {
    const activity = new Activity();
    activity.Date = row.Date instanceof Date || typeof row.Date === 'string'
      ? (row.Date as Date | string) as Date
      : new Date();
    activity.User = String(row.User ?? '');
    activity.IP = String(row.IP ?? '');
    activity.Location = String(row.Location ?? '');
    activity.UserAgent = String(row.UserAgent ?? row['User Agent'] ?? '');
    activity.Action = String(row.Action ?? '');
    activity.Description = String(row.Description ?? '');
    activity.convert();
    return activity;
  }

  public convert() {
    try {
      this.ActionTypeEnum = (<any>ActionType)[this.Action];
      if (!(this.Date instanceof Date) || Number.isNaN(this.Date.getTime())) {
        this.Date = new Date(this.Date as unknown as string);
      }
    } catch (e) {
      console.log(e);
    }
  }
}
