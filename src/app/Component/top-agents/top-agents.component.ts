import {AfterViewInit, Component, Input, OnChanges, SimpleChanges} from '@angular/core';
import {Chart, ChartConfiguration} from 'chart.js/auto';

@Component({
  standalone: false,
  selector: 'app-top-agents',
  templateUrl: './top-agents.component.html',
  styleUrl: './top-agents.component.scss'
})
export class TopAgentsComponent implements AfterViewInit, OnChanges {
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
      .sort((a, b) => b[1] - a[1]);

    if (!entries.length) {
      return;
    }

    const palette = ['#0d8f7f', '#3a7ca5', '#c47a1a', '#c45a42', '#566b7d', '#6b8f71'];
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
            labels: {
              boxWidth: 12,
              font: {family: 'Manrope', size: 12}
            }
          }
        }
      }
    };

    if (this.chart) {
      this.chart.destroy();
    }
    this.chart = new Chart('topAgentsChart', config);
  }
}
