import {AfterViewInit, Component, Input, OnChanges, SimpleChanges} from '@angular/core';
import {Chart, ChartConfiguration} from 'chart.js/auto';
import {NamedCount} from '../../Model/statistics';

@Component({
  standalone: false,
  selector: 'app-top-paths',
  templateUrl: './top-paths.component.html',
  styleUrl: './top-paths.component.scss'
})
export class TopPathsComponent implements AfterViewInit, OnChanges {
  @Input() paths: NamedCount[] = [];
  @Input() folders: NamedCount[] = [];
  private chart: Chart | undefined;
  private viewReady = false;

  ngAfterViewInit(): void {
    this.viewReady = true;
    this.renderChart();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['paths'] || changes['folders']) && this.viewReady) {
      this.renderChart();
    }
  }

  private renderChart(): void {
    const entries = (this.paths || []).slice(0, 10);
    if (!entries.length) {
      if (this.chart) {
        this.chart.destroy();
        this.chart = undefined;
      }
      return;
    }

    const config: ChartConfiguration<'bar'> = {
      type: 'bar',
      data: {
        labels: entries.map(e => this.shorten(e.label)),
        datasets: [{
          label: 'Accès',
          data: entries.map(e => e.count),
          backgroundColor: 'rgba(58, 124, 165, 0.75)',
          borderColor: '#3a7ca5',
          borderWidth: 1,
          borderRadius: 6
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {legend: {display: false}},
        scales: {
          x: {beginAtZero: true, grid: {color: 'rgba(19, 32, 44, 0.06)'}},
          y: {grid: {display: false}, ticks: {font: {size: 11}}}
        }
      }
    };

    if (this.chart) {
      this.chart.destroy();
    }
    this.chart = new Chart('topPathsChart', config);
  }

  private shorten(path: string): string {
    if (path.length <= 42) {
      return path;
    }
    return `…${path.slice(-40)}`;
  }
}
