import {Component, ElementRef, ViewChild} from '@angular/core';
import html2canvas from 'html2canvas';
import {jsPDF} from 'jspdf';
import {Activity} from '../../Model/activity';
import {Statistics} from '../../Model/statistics';
import {DataService} from '../../Service/data.service';

type DomRange = { top: number; bottom: number };
type SoftBreak = { y: number; major: boolean };

@Component({
  standalone: false,
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent {
  readonly Number = Number;
  activities: Activity[] = [];
  stats: Statistics = new Statistics();
  exportingPdf = false;
  @ViewChild('contentToConvert') contentToConvert: ElementRef | undefined;

  constructor(protected dataService: DataService) {
    dataService.activitiesObservable.subscribe(activities => {
      if (activities === null) {
        return;
      }
      this.activities = activities || [];
      this.stats = dataService.statistics;
    });
  }

  get hasData(): boolean {
    return this.dataService.totalLoaded > 0;
  }

  get hasFilteredRows(): boolean {
    return this.activities.length > 0;
  }

  get allUsers(): string[] {
    return this.dataService.allUsers;
  }

  get allActions(): string[] {
    return this.dataService.allActions;
  }

  get filters() {
    return this.dataService.filters;
  }

  get datasetMinDate(): string {
    return this.dataService.datasetMinDate;
  }

  get datasetMaxDate(): string {
    return this.dataService.datasetMaxDate;
  }

  get monthDeltaLabel(): string {
    const value = this.stats.monthDeltaPct;
    if (value > 0) {
      return `+${value}%`;
    }
    return `${value}%`;
  }

  get monthDeltaClass(): string {
    const value = this.stats.monthDeltaPct;
    if (value > 0) {
      return 'kpi__delta--up';
    }
    if (value < 0) {
      return 'kpi__delta--down';
    }
    return 'kpi__delta--flat';
  }

  onDateFromChange(value: string): void {
    this.dataService.setFilters({dateFrom: value || null});
  }

  onDateToChange(value: string): void {
    this.dataService.setFilters({dateTo: value || null});
  }

  onUserChange(value: string): void {
    this.dataService.setFilters({user: value || null});
  }

  onActionChange(value: string): void {
    this.dataService.setFilters({action: value || null});
  }

  resetFilters(): void {
    this.dataService.resetFilters();
  }

  public async convertToPDF(): Promise<void> {
    const root = this.contentToConvert?.nativeElement as HTMLElement | undefined;
    if (!root || this.exportingPdf) {
      return;
    }

    this.exportingPdf = true;
    root.classList.add('is-exporting-pdf');

    try {
      // dontPrint est display:none via .is-exporting-pdf — attendre le reflow
      // pour que mesures DOM et canvas html2canvas partagent les mêmes Y.
      await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 160)));

      const marginPt = 32;
      const scale = 2;
      const hardBlocks = this.collectHardBlocks(root);
      const softBreaks = this.collectSoftBreaks(root);

      const cssWidth = root.offsetWidth;
      const cssHeight = root.scrollHeight;

      const canvas = await html2canvas(root, {
        ignoreElements: element => element.classList.contains('dontPrint'),
        logging: false,
        scale,
        useCORS: true,
        backgroundColor: '#e7eef3',
        width: cssWidth,
        height: cssHeight,
        windowWidth: cssWidth,
        windowHeight: cssHeight
      });

      // Échelle Y dédiée : html2canvas peut arrondir largeur ≠ hauteur.
      const scaleY = canvas.height / Math.max(cssHeight, 1);

      const pdf = new jsPDF('p', 'pt', 'a4');
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const contentW = pageW - marginPt * 2;
      const contentH = pageH - marginPt * 2;
      const cssToPt = contentW / cssWidth;
      const pageHeightCss = contentH / cssToPt;

      const slices = this.buildPageSlices(cssHeight, pageHeightCss, hardBlocks, softBreaks);

      const pageBg = {r: 231, g: 238, b: 243}; // #e7eef3
      slices.forEach((slice, index) => {
        if (index > 0) {
          pdf.addPage('a4', 'p');
        }
        pdf.setFillColor(pageBg.r, pageBg.g, pageBg.b);
        pdf.rect(0, 0, pageW, pageH, 'F');

        const srcY = Math.floor(slice.y * scaleY);
        const srcH = Math.max(1, Math.min(Math.ceil(slice.h * scaleY), canvas.height - srcY));
        const pageCanvas = document.createElement('canvas');
        pageCanvas.width = canvas.width;
        pageCanvas.height = srcH;
        const ctx = pageCanvas.getContext('2d');
        if (!ctx) {
          return;
        }
        ctx.fillStyle = '#e7eef3';
        ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
        ctx.drawImage(
          canvas,
          0, srcY, canvas.width, srcH,
          0, 0, canvas.width, srcH
        );

        const img = pageCanvas.toDataURL('image/jpeg', 0.93);
        const drawH = slice.h * cssToPt;
        pdf.addImage(img, 'JPEG', marginPt, marginPt, contentW, drawH, undefined, 'FAST');
      });

      pdf.save('kDriveBi Activity Report.pdf');
    } finally {
      root.classList.remove('is-exporting-pdf');
      this.exportingPdf = false;
    }
  }

  private offsetTop(root: HTMLElement, node: HTMLElement): DomRange {
    const rootRect = root.getBoundingClientRect();
    const rect = node.getBoundingClientRect();
    return {
      top: rect.top - rootRect.top + root.scrollTop,
      bottom: rect.bottom - rootRect.top + root.scrollTop
    };
  }

  /**
   * Cartes / bandeaux à garder entiers si possible.
   * On ignore les .print-block imbriqués (soft breaks) pour ne pas
   * « pousser » qu’une sous-section et laisser la carte coupée.
   * Les panneaux côte à côte (même top) forment une seule bande.
   */
  private collectHardBlocks(root: HTMLElement): DomRange[] {
    const nodes = Array.from(
      root.querySelectorAll('.kpi-strip, .dashboard-header, .empty-state, .panel')
    )
      .filter(node => !(node as HTMLElement).closest('.dontPrint'))
      .map(node => this.offsetTop(root, node as HTMLElement))
      .filter(r => r.bottom > r.top + 2)
      .sort((a, b) => a.top - b.top || a.bottom - b.bottom);

    const rows: DomRange[] = [];
    for (const block of nodes) {
      const row = rows.find(r => Math.abs(r.top - block.top) < 40);
      if (row) {
        row.top = Math.min(row.top, block.top);
        row.bottom = Math.max(row.bottom, block.bottom);
      } else {
        rows.push({top: block.top, bottom: block.bottom});
      }
    }

    // Bandeaux horizontaux d’abord (plus larges) : décision au niveau ligne de grille.
    return rows.sort((a, b) => a.top - b.top || b.bottom - a.bottom);
  }

  /** Points de coupe : majeurs (sous-sections) puis mineurs (lignes de table). */
  private collectSoftBreaks(root: HTMLElement): SoftBreak[] {
    const majorBefore = [
      '.panel .print-block',
      '.panel .mini-grid',
      '.panel .path-table-wrap',
      '.panel .stat-row',
      '.panel .columns',
      '.panel .split',
      '.panel .chart-wrap',
      '.panel .cohorts',
      '.panel table',
      '.panel .mat-mdc-table'
    ].join(', ');

    const majorAfter = [
      '.panel .panel-hint',
      '.panel .mini-grid',
      '.panel .print-block',
      '.panel .chart-wrap',
      '.panel .cohorts',
      '.panel .stat-row',
      '.panel .columns'
    ].join(', ');

    const minorAfter = [
      '.panel .mat-mdc-row',
      '.panel .mat-mdc-header-row',
      '.panel tr.mat-mdc-row',
      '.panel tr.mat-mdc-header-row',
      '.panel table tr',
      '.panel ul li',
      '.kpi-strip .kpi'
    ].join(', ');

    const points: SoftBreak[] = [];
    const push = (y: number, major: boolean) => {
      if (Number.isFinite(y) && y > 0) {
        points.push({y, major});
      }
    };

    for (const node of Array.from(root.querySelectorAll(majorBefore))) {
      push(this.offsetTop(root, node as HTMLElement).top, true);
    }
    for (const node of Array.from(root.querySelectorAll(majorAfter))) {
      push(this.offsetTop(root, node as HTMLElement).bottom, true);
    }
    for (const node of Array.from(root.querySelectorAll(minorAfter))) {
      push(this.offsetTop(root, node as HTMLElement).bottom, false);
    }

    // Déduplique en gardant major si conflit au même y.
    const byY = new Map<number, SoftBreak>();
    for (const p of points) {
      const key = Math.round(p.y);
      const prev = byY.get(key);
      if (!prev || (!prev.major && p.major)) {
        byY.set(key, {y: p.y, major: p.major});
      }
    }
    return [...byY.values()].sort((a, b) => a.y - b.y);
  }

  /**
   * Découpe verticale en CSS px : évite de couper une carte qui tient en page ;
   * sinon coupe sur un point soft (sous-section, puis ligne de table).
   */
  private buildPageSlices(
    totalHeight: number,
    pageHeight: number,
    hardBlocks: DomRange[],
    softBreaks: SoftBreak[]
  ): Array<{ y: number; h: number }> {
    const slices: Array<{ y: number; h: number }> = [];
    let y = 0;
    const minFill = pageHeight * 0.28;
    let guard = 0;

    while (y < totalHeight - 1 && guard++ < 200) {
      let end = Math.min(y + pageHeight, totalHeight);

      if (end < totalHeight) {
        end = this.findSafeBreak(hardBlocks, softBreaks, y, end, minFill, pageHeight);
      }

      if (end <= y + 1) {
        end = Math.min(y + pageHeight, totalHeight);
      }

      slices.push({y, h: end - y});
      y = end;
    }

    return slices.length ? slices : [{y: 0, h: totalHeight}];
  }

  private lastSoftBreak(
    softBreaks: SoftBreak[],
    start: number,
    idealEnd: number,
    minFill: number,
    block: DomRange | undefined,
    majorOnly: boolean
  ): number | null {
    let best: number | null = null;
    for (const point of softBreaks) {
      if (majorOnly && !point.major) {
        continue;
      }
      if (point.y <= start + minFill || point.y > idealEnd) {
        continue;
      }
      if (block && (point.y <= block.top + 2 || point.y >= block.bottom - 2)) {
        continue;
      }
      best = point.y;
    }
    return best;
  }

  private findSafeBreak(
    hardBlocks: DomRange[],
    softBreaks: SoftBreak[],
    start: number,
    idealEnd: number,
    minFill: number,
    pageHeight: number
  ): number {
    const intersecting = hardBlocks
      .filter(block => block.top < idealEnd - 1 && block.bottom > idealEnd + 1)
      .sort((a, b) => (b.bottom - b.top) - (a.bottom - a.top)); // plus large d’abord (bandeau)

    for (const block of intersecting) {
      const blockHeight = block.bottom - block.top;
      const spaceBefore = block.top - start;
      const spaceForBlock = idealEnd - block.top;
      const fitsOnEmptyPage = blockHeight <= pageHeight * 0.98;
      const stubOnly = spaceForBlock < pageHeight * 0.34;
      const hasContentBefore = spaceBefore > 20;

      // Carte entière sur la page suivante si elle tient, ou si on n’aurait qu’un stub.
      if (hasContentBefore && (fitsOnEmptyPage || stubOnly)) {
        return block.top;
      }

      // Carte trop haute : préférer une coupe majeure (sous-section) puis mineure (ligne).
      const softMajor = this.lastSoftBreak(
        softBreaks,
        start,
        idealEnd,
        Math.min(minFill, pageHeight * 0.16),
        block,
        true
      );
      if (softMajor != null) {
        return softMajor;
      }

      const softMinor = this.lastSoftBreak(
        softBreaks,
        start,
        idealEnd,
        Math.min(minFill, pageHeight * 0.12),
        block,
        false
      );
      if (softMinor != null) {
        return softMinor;
      }

      // Aucun soft : mieux vaut démarrer la carte en haut de page suivante
      // que de laisser un chapeau / en-tête seul en bas.
      if (hasContentBefore && spaceForBlock < pageHeight * 0.55) {
        return block.top;
      }
    }

    // Pas de hard block coupé : s’aligner sur fin de carte, sinon soft.
    let best = this.lastSoftBreak(softBreaks, start, idealEnd, minFill, undefined, true)
      ?? this.lastSoftBreak(softBreaks, start, idealEnd, minFill, undefined, false)
      ?? idealEnd;
    for (const block of hardBlocks) {
      if (block.bottom > start + minFill && block.bottom <= idealEnd) {
        best = block.bottom;
      }
    }
    return best;
  }
}
