import {AfterViewInit, Component, Input, OnChanges, SimpleChanges, ViewChild} from '@angular/core';
import {MatPaginator} from '@angular/material/paginator';
import {MatSort} from '@angular/material/sort';
import {MatTableDataSource} from '@angular/material/table';

@Component({
  standalone: false,
  selector: 'app-reppeted-action',
  templateUrl: './reppeted-action.component.html',
  styleUrl: './reppeted-action.component.scss'
})
export class ReppetedActionComponent implements AfterViewInit, OnChanges {
  displayedColumns: string[] = ['Description', 'Count'];
  dataSource: MatTableDataSource<{ Description: string; Count: number }>;
  @Input() stats: Record<string, number> = {};
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;
  private viewReady = false;

  constructor() {
    this.dataSource = new MatTableDataSource<{ Description: string; Count: number }>([]);
  }

  ngAfterViewInit(): void {
    this.viewReady = true;
    this.refresh();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['stats'] && this.viewReady) {
      this.refresh();
    }
  }

  private refresh(): void {
    const rows = Object.entries(this.stats || {})
      .map(([Description, Count]) => ({
        Description: Description.trim() ? Description : 'Action · sans chemin',
        Count: Count as number
      }))
      .filter(s => s.Count > 1)
      .sort((a, b) => b.Count - a.Count);

    this.dataSource = new MatTableDataSource(rows);
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }
}
