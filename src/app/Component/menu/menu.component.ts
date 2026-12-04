import {BreakpointObserver, Breakpoints} from '@angular/cdk/layout';
import {Component, ElementRef, inject, ViewChild} from '@angular/core';
import {map, Observable, shareReplay} from 'rxjs';
import {Activity, ActivityCsvRow} from '../../Model/activity';
import {DataService} from '../../Service/data.service';
import * as Papa from 'papaparse';

@Component({
  standalone: false,
  selector: 'app-menu',
  templateUrl: './menu.component.html',
  styleUrl: './menu.component.scss'
})
export class MenuComponent {
  @ViewChild('fileSelector') fileSelector!: ElementRef;
  private breakpointObserver = inject(BreakpointObserver);

  parseError = '';

  constructor(protected dataService: DataService) {
  }

  isHandset$: Observable<boolean> = this.breakpointObserver.observe(Breakpoints.Handset)
    .pipe(
      map(result => result.matches),
      shareReplay()
    );

  public importData() {
    this.cleanData();
    this.fileSelector.nativeElement.click();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.parseCsvSource(file, () => {
        input.value = '';
      });
    }
  }

  addData(): void {
    this.fileSelector.nativeElement.click();
  }

  cleanData(): void {
    this.dataService.cleanData();
    this.parseError = '';
  }

  private parseCsvSource(source: File | string, onDone?: () => void): void {
    Papa.parse<ActivityCsvRow>(source, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) => header.trim(),
      step: (results) => {
        if (results.errors?.length) {
          return;
        }
        this.dataService.addActivities(Activity.fromCsvRow(results.data));
      },
      complete: () => {
        this.dataService.compute();
        onDone?.();
      },
      error: () => {
        this.parseError = 'Échec du parsing CSV.';
        onDone?.();
      }
    });
  }
}
