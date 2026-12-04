import {AfterViewInit, Component, Input, OnChanges, SimpleChanges} from '@angular/core';
import {Chart, ChartConfiguration} from 'chart.js/auto';

@Component({
  standalone: false,
  selector: 'app-actions-by-month',
  templateUrl: './actions-by-month.component.html',
  styleUrl: './actions-by-month.component.scss'
})
export class ActionsByMonthComponent implements AfterViewInit, OnChanges {
  @Input() stats: Record<string, number> = {};
  private chart: Chart | undefined;
  private viewReady = false;

  ngAfterViewInit(): void {
    this.viewReady = true;
    this.renderChart();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['stats'] && this.viewReady) {
      this.renderChart();
    }
  }

  private renderChart(): void {
    const entries = Object.entries(this.stats || {}).sort((a, b) => a[0].localeCompare(b[0]));
    if (!entries.length) {
      return;
    }

    const config: ChartConfiguration<'line'> = {
      type: 'line',
      data: {
        labels: entries.map(([month]) => month),
        datasets: [{
          label: 'Actions / mois',
          data: entries.map(([, count]) => count),
          borderColor: '#3a7ca5',
          backgroundColor: 'rgba(58, 124, 165, 0.18)',
          fill: true,
          tension: 0.35,
          pointRadius: 3,
          pointBackgroundColor: '#06695e'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {display: false}
        },
        scales: {
          x: {grid: {display: false}},
          y: {
            beginAtZero: true,
            grid: {color: 'rgba(19, 32, 44, 0.06)'}
          }
        }
      }
    };

    if (this.chart) {
      this.chart.destroy();
    }
    this.chart = new Chart('actionsByMonthChart', config);
  }
}
