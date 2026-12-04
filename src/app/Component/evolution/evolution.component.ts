import {Component, Input, OnChanges, SimpleChanges} from '@angular/core';
import {Statistics} from '../../Model/statistics';

@Component({
  standalone: false,
  selector: 'app-evolution',
  templateUrl: './evolution.component.html',
  styleUrl: './evolution.component.scss'
})
export class EvolutionComponent implements OnChanges {
  @Input() stats: Statistics | null = null;

  monthDelta = 0;
  yearDelta = 0;
  monthLabel = '—';
  yearLabel = '—';

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['stats'] && this.stats) {
      this.monthDelta = this.pctChange(this.stats.activitiesThisMonth, this.stats.activitesLastMonth);
      this.yearDelta = this.pctChange(this.stats.activitiesThisYear, this.stats.activitiesLastYear);
      this.monthLabel = this.formatDelta(this.monthDelta);
      this.yearLabel = this.formatDelta(this.yearDelta);
    }
  }

  private pctChange(current: number, previous: number): number {
    if (previous === 0) {
      return current > 0 ? 100 : 0;
    }
    return Math.round(((current - previous) / previous) * 100);
  }

  private formatDelta(value: number): string {
    if (value > 0) {
      return `+${value}%`;
    }
    if (value < 0) {
      return `${value}%`;
    }
    return '0%';
  }

  deltaClass(value: number): string {
    if (value > 0) {
      return 'kpi__delta--up';
    }
    if (value < 0) {
      return 'kpi__delta--down';
    }
    return 'kpi__delta--flat';
  }
}
