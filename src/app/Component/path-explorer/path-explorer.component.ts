import {AfterViewInit, Component, Input, OnChanges, SimpleChanges, ViewChild} from '@angular/core';
import {MatPaginator} from '@angular/material/paginator';
import {MatSort} from '@angular/material/sort';
import {MatTableDataSource} from '@angular/material/table';
import {NamedCount, PathInsight} from '../../Model/statistics';

@Component({
  standalone: false,
  selector: 'app-path-explorer',
  templateUrl: './path-explorer.component.html',
  styleUrl: './path-explorer.component.scss'
})
export class PathExplorerComponent implements AfterViewInit, OnChanges {
  @Input() insights: PathInsight[] = [];
  @Input() foldersRead: NamedCount[] = [];
  @Input() foldersWrite: NamedCount[] = [];
  @Input() topFolder = '';
  @Input() topFolderCount = 0;
  @Input() extensions: NamedCount[] = [];

  displayedColumns = ['path', 'total', 'reads', 'writes', 'shares', 'users'];
  dataSource = new MatTableDataSource<PathInsight>([]);
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;
  private viewReady = false;

  ngAfterViewInit(): void {
    this.viewReady = true;
    this.refresh();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['insights'] && this.viewReady) {
      this.refresh();
    }
  }

  applyFilter(event: KeyboardEvent): void {
    const value = (event.target as HTMLInputElement).value.trim().toLowerCase();
    this.dataSource.filter = value;
    this.dataSource.paginator?.firstPage();
  }

  private refresh(): void {
    this.dataSource = new MatTableDataSource(this.insights || []);
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.dataSource.filterPredicate = (row, filter) =>
      row.path.toLowerCase().includes(filter);
  }
}
