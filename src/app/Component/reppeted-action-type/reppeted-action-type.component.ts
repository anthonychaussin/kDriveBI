import {AfterViewInit, Component, Input, OnChanges, SimpleChanges} from '@angular/core';
import {Chart, ChartConfiguration} from 'chart.js/auto';

@Component({
  standalone: false,
  selector: 'app-reppeted-action-type',
  templateUrl: './reppeted-action-type.component.html',
  styleUrl: './reppeted-action-type.component.scss'
})
export class ReppetedActionTypeComponent implements AfterViewInit, OnChanges {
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
    const statistics = Object.entries(this.stats || {})
      .filter(([, count]) => (count as number) > 0)
      .sort((a, b) => (b[1] as number) - (a[1] as number))
      .slice(0, 15);

    if (!statistics.length) {
      return;
    }

    const config: ChartConfiguration<'bar'> = {
      type: 'bar',
      data: {
        labels: statistics.map(([label]) => label),
        datasets: [{
          label: 'Occurrences',
          data: statistics.map(([, count]) => count as number),
          backgroundColor: 'rgba(58, 124, 165, 0.72)',
          borderColor: '#3a7ca5',
          borderWidth: 1,
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {legend: {display: false}},
        scales: {
          x: {
            ticks: {maxRotation: 45, minRotation: 0, autoSkip: true},
            grid: {display: false}
          },
          y: {
            type: 'linear',
            min: 0,
            grid: {color: 'rgba(19, 32, 44, 0.06)'}
          }
        }
      }
    };

    if (this.chart) {
      this.chart.destroy();
    }
    this.chart = new Chart('distributionActionChart', config);
  }
}
