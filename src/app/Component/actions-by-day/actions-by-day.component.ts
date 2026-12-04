import {AfterViewInit, Component, Input, OnChanges, SimpleChanges} from '@angular/core';
import {Chart, ChartConfiguration} from 'chart.js/auto';

@Component({
  standalone: false,
  selector: 'app-actions-by-day',
  templateUrl: './actions-by-day.component.html',
  styleUrl: './actions-by-day.component.scss'
})
export class ActionsByDayComponent implements AfterViewInit, OnChanges {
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
    const labels = Object.keys(this.stats || {});
    const values = Object.values(this.stats || {});
    if (!labels.length) {
      return;
    }

    const config: ChartConfiguration<'bar'> = {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Actions',
          data: values,
          backgroundColor: 'rgba(196, 122, 26, 0.72)',
          borderColor: '#c47a1a',
          borderWidth: 1,
          borderRadius: 6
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
    this.chart = new Chart('actionsByDayChart', config);
  }
}
