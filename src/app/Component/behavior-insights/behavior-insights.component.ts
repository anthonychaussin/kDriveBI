import {Component, Input} from '@angular/core';
import {NamedCount} from '../../Model/statistics';

@Component({
  standalone: false,
  selector: 'app-behavior-insights',
  templateUrl: './behavior-insights.component.html',
  styleUrl: './behavior-insights.component.scss'
})
export class BehaviorInsightsComponent {
  @Input() weekdayCount = 0;
  @Input() weekendCount = 0;
  @Input() weekdaySharePct = 0;
  @Input() burstEventCount = 0;
  @Input() sessionCount = 0;
  @Input() avgActionsPerSession = 0;
  @Input() trashCount = 0;
  @Input() restoreCount = 0;
  @Input() shareCount = 0;
  @Input() aclCount = 0;
  @Input() newUsers: NamedCount[] = [];
  @Input() inactiveUsers: NamedCount[] = [];
  @Input() recurringUserCount = 0;
  @Input() multiUserPaths: NamedCount[] = [];
  @Input() collabPathCount = 0;
  @Input() topFilesRead: NamedCount[] = [];
  @Input() topFilesShared: NamedCount[] = [];
}
