import {Component, Input} from '@angular/core';
import {HeatmapCell} from '../../Model/statistics';

@Component({
  standalone: false,
  selector: 'app-activity-heatmap',
  templateUrl: './activity-heatmap.component.html',
  styleUrl: './activity-heatmap.component.scss'
})
export class ActivityHeatmapComponent {
  @Input() cells: HeatmapCell[] = [];
  @Input() max = 0;

  readonly days = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
  readonly hours = Array.from({length: 24}, (_, i) => String(i).padStart(2, '0'));

  countAt(day: string, hour: string): number {
    return this.cells.find(c => c.day === day && c.hour === hour)?.count || 0;
  }

  intensity(count: number): number {
    if (!this.max || count <= 0) {
      return 0;
    }
    return Math.max(0.12, count / this.max);
  }
}
