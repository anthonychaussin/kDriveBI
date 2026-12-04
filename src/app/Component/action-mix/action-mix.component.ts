import {AfterViewInit, Component, Input, OnChanges, SimpleChanges} from '@angular/core';
import {Chart, ChartConfiguration} from 'chart.js/auto';
import {NamedCount} from '../../Model/statistics';

@Component({
  standalone: false,
  selector: 'app-action-mix',
  templateUrl: './action-mix.component.html',
  styleUrl: './action-mix.component.scss'
})
export class ActionMixComponent implements AfterViewInit, OnChanges {
  @Input() mix: Record<string, number> = {};
  @Input() cohorts: NamedCount[] = [];
  @Input() readWriteRatio: number = 0;
  private chart: Chart | undefined;
  private viewReady = false;

  ngAfterViewInit(): void {
    this.viewReady = true;
    this.renderChart();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['mix'] && this.viewReady) {
      this.renderChart();
    }
  }

  get ratioLabel(): string {
    if (!Number.isFinite(this.readWriteRatio)) {
      return '∞';
    }
    return String(this.readWriteRatio);
  }

  private renderChart(): void {
    const entries = Object.entries(this.mix || {}).filter(([, v]) => v > 0);
    if (!entries.length) {
      return;
    }

    const palette = ['#0d8f7f', '#3a7ca5', '#c45a42', '#c47a1a', '#566b7d', '#6b8f71', '#8a6d5b'];
    const config: ChartConfiguration = {
      type: 'doughnut',
      data: {
        labels: entries.map(([label]) => label),
        datasets: [{
          data: entries.map(([, count]) => count),
          backgroundColor: entries.map((_, i) => palette[i % palette.length]),
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'right',
            labels: {boxWidth: 12, font: {family: 'Manrope', size: 12}}
          }
        }
      }
    };

    if (this.chart) {
      this.chart.destroy();
    }
    this.chart = new Chart('actionMixChart', config);
  }
}
