import {AfterViewInit, Component, Input, OnChanges, SimpleChanges} from '@angular/core';
import {Chart, ChartConfiguration} from 'chart.js/auto';

@Component({
  standalone: false,
  selector: 'app-activity-by-user',
  templateUrl: './activity-by-user.component.html',
  styleUrl: './activity-by-user.component.scss'
})
export class ActivityByUserComponent implements AfterViewInit, OnChanges {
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
    const entries = Object.entries(this.stats || {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12);

    if (!entries.length) {
      return;
    }

    const labels = entries.map(([user]) => user);
    const values = entries.map(([, count]) => count);
    const config: ChartConfiguration<'bar'> = {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Actions',
          data: values,
          backgroundColor: 'rgba(13, 143, 127, 0.75)',
          borderColor: '#06695e',
          borderWidth: 1,
          borderRadius: 6,
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {display: false},
          title: {display: false}
        },
        scales: {
          x: {
            beginAtZero: true,
            grid: {color: 'rgba(19, 32, 44, 0.06)'}
          },
          y: {
            grid: {display: false}
          }
        }
      }
    };

    if (this.chart) {
      this.chart.destroy();
    }
    this.chart = new Chart('activityByUserChart', config);
  }
}
