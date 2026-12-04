import {AfterViewInit, Component, Input, OnChanges, SimpleChanges} from '@angular/core';
import {Chart, ChartConfiguration} from 'chart.js/auto';
import {NamedCount} from '../../Model/statistics';

@Component({
  standalone: false,
  selector: 'app-network-insights',
  templateUrl: './network-insights.component.html',
  styleUrl: './network-insights.component.scss'
})
export class NetworkInsightsComponent implements AfterViewInit, OnChanges {
  @Input() locations: NamedCount[] = [];
  @Input() ips: NamedCount[] = [];
  @Input() rareIpCount = 0;
  @Input() externalIpCount = 0;
  @Input() clients: Record<string, number> = {};

  private locationChart: Chart | undefined;
  private clientChart: Chart | undefined;
  private viewReady = false;

  ngAfterViewInit(): void {
    this.viewReady = true;
    this.render();
  }

  ngOnChanges(): void {
    if (this.viewReady) {
      this.render();
    }
  }

  private render(): void {
    this.renderLocations();
    this.renderClients();
  }

  private renderLocations(): void {
    const entries = (this.locations || []).slice(0, 6);
    if (!entries.length) {
      return;
    }
    const config: ChartConfiguration<'bar'> = {
      type: 'bar',
      data: {
        labels: entries.map(e => this.short(e.label, 28)),
        datasets: [{
          data: entries.map(e => e.count),
          backgroundColor: 'rgba(58, 124, 165, 0.75)',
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
          y: {grid: {display: false}}
        }
      }
    };
    this.locationChart?.destroy();
    this.locationChart = new Chart('locationsChart', config);
  }

  private renderClients(): void {
    const entries = Object.entries(this.clients || {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    if (!entries.length) {
      return;
    }
    const palette = ['#0d8f7f', '#3a7ca5', '#c47a1a', '#c45a42', '#566b7d', '#6b8f71', '#8a6d5b'];
    const config: ChartConfiguration = {
      type: 'doughnut',
      data: {
        labels: entries.map(([l]) => l),
        datasets: [{
          data: entries.map(([, c]) => c),
          backgroundColor: entries.map((_, i) => palette[i % palette.length]),
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {legend: {position: 'right', labels: {boxWidth: 11, font: {size: 11}}}}
      }
    };
    this.clientChart?.destroy();
    this.clientChart = new Chart('clientsChart', config);
  }

  private short(value: string, max: number): string {
    return value.length > max ? `${value.slice(0, max - 1)}…` : value;
  }
}
