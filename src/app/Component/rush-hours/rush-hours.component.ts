import {AfterViewInit, Component, Input, OnChanges, SimpleChanges} from '@angular/core';
import {Chart, ChartConfiguration} from 'chart.js/auto';

@Component({
  standalone: false,
  selector: 'app-rush-hours',
  templateUrl: './rush-hours.component.html',
  styleUrl: './rush-hours.component.scss'
})
export class RushHoursComponent implements AfterViewInit, OnChanges {
  @Input('stats') stats: Record<string, number> = {};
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
    const hours = Array.from({length: 24}, (_, i) => String(i).padStart(2, '0'));
    const values = hours.map(h => this.stats?.[h] || 0);
    if (!Object.keys(this.stats || {}).length) {
      return;
    }

    const config: ChartConfiguration<'line'> = {
      type: 'line',
      data: {
        labels: hours.map(h => `${h}h`),
        datasets: [{
          label: 'Actions / heure',
          data: values,
          fill: true,
          borderColor: '#0d8f7f',
          backgroundColor: 'rgba(13, 143, 127, 0.16)',
          tension: 0.4,
          pointRadius: 2,
          pointBackgroundColor: '#06695e'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {legend: {display: false}},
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
    this.chart = new Chart('rushHoursChart', config);
  }
}
