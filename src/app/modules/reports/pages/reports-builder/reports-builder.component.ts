import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import {
  ArrowDownUp,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Filter,
  LucideAngularModule,
  Play,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Trash2,
} from 'lucide-angular';
import { ButtonDirective } from '../../../../shared/directives/button.directive';
import { CardComponent } from '../../../../shared/components/card/card.component';
import { PageLayoutComponent } from '../../../../shared/components/page-layout/page-layout.component';
import {
  DatasetMetadata,
  FilterValue,
  ReportPreviewResponse,
  ReportQueryRequest,
  SavedReportTemplate,
} from '../../models/report.model';
import { ReportService } from '../../services/report.service';
import { AuthService } from '../../../../core/services/auth.service';
import { ROLES } from '../../../../core/constants/roles';

@Component({
  selector: 'app-reports-builder',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NgSelectModule,
    LucideAngularModule,
    PageLayoutComponent,
    CardComponent,
    ButtonDirective,
  ],
  templateUrl: './reports-builder.component.html',
})
export class ReportsBuilderComponent implements OnInit {
  private authService = inject(AuthService);

  get canManageTemplates(): boolean {
    return this.authService.hasAnyRole(ROLES.GERENCIAR_MODELOS_RELATORIOS);
  }
  private readonly reportService = inject(ReportService);

  readonly icons = {
    fileText: FileText,
    play: Play,
    download: Download,
    rotateCcw: RotateCcw,
    save: Save,
    trash2: Trash2,
    bookmark: Bookmark,
    filter: Filter,
    sliders: SlidersHorizontal,
    arrowDownUp: ArrowDownUp,
    chevronLeft: ChevronLeft,
    chevronRight: ChevronRight,
  };

  datasets = signal<DatasetMetadata[]>([]);
  templates = signal<SavedReportTemplate[]>([]);
  selectedTemplateId = signal<number | null>(null);

  selectedDatasetKey = signal<string>('');
  selectedColumns = signal<string[]>([]);
  filters = signal<Record<string, string | string[] | undefined>>({});
  sortField = signal<string | null>(null);
  sortDirection = signal<'ASC' | 'DESC'>('ASC');
  page = signal<number>(0);
  readonly pageSize = 25;

  previewResult = signal<ReportPreviewResponse | null>(null);
  loadingMetadata = signal<boolean>(false);
  loadingPreview = signal<boolean>(false);
  exporting = signal<boolean>(false);
  savingTemplate = signal<boolean>(false);
  errorMessage = signal<string | null>(null);

  showAllFilters = signal<boolean>(false);
  showSaveDialog = signal<boolean>(false);
  templateName = signal<string>('');
  templateDescription = signal<string>('');

  toggleAllFilters(): void {
    this.showAllFilters.update((v) => !v);
  }
  templateShared = signal<boolean>(false);

  currentDataset = computed<DatasetMetadata | null>(() => {
    const key = this.selectedDatasetKey();
    return this.datasets().find((d) => d.key === key) ?? null;
  });

  selectedTemplate = computed<SavedReportTemplate | null>(() => {
    const id = this.selectedTemplateId();
    return this.templates().find((t) => t.id === id) ?? null;
  });

  ngOnInit(): void {
    this.loadInitialData();
  }

  loadInitialData(): void {
    this.loadingMetadata.set(true);
    this.reportService.getMetadata().subscribe({
      next: (res) => {
        this.datasets.set(res.datasets);
        if (res.datasets.length > 0 && !this.selectedDatasetKey()) {
          this.selectDataset(res.datasets[0].key);
        }
        this.loadingMetadata.set(false);
      },
      error: () => {
        this.errorMessage.set('Não foi possível carregar o catálogo de relatórios.');
        this.loadingMetadata.set(false);
      },
    });

    this.loadTemplates();
  }

  loadTemplates(): void {
    this.reportService.listTemplates().subscribe({
      next: (list) => this.templates.set(list),
      error: () => this.templates.set([]),
    });
  }

  selectDataset(datasetKey: string): void {
    const dataset = this.datasets().find((d) => d.key === datasetKey);
    this.selectedDatasetKey.set(datasetKey);
    this.selectedTemplateId.set(null);
    this.selectedColumns.set(dataset ? [...dataset.defaultColumns] : []);
    this.filters.set({});
    this.sortField.set(dataset?.columns[0]?.key ?? null);
    this.sortDirection.set('ASC');
    this.page.set(0);
    this.previewResult.set(null);
    this.errorMessage.set(null);
  }

  applyTemplate(templateId: number | null): void {
    this.selectedTemplateId.set(templateId);
    if (!templateId) return;

    const tpl = this.templates().find((t) => t.id === templateId);
    if (!tpl) return;

    this.selectedDatasetKey.set(tpl.datasetKey);
    this.selectedColumns.set([...tpl.columns]);
    const parsedFilters: Record<string, string | string[]> = {};
    for (const [k, v] of Object.entries(tpl.filters ?? {})) {
      if (Array.isArray(v)) {
        parsedFilters[k] = v.map(String);
      } else if (v !== null && v !== undefined) {
        parsedFilters[k] = String(v);
      }
    }
    this.filters.set(parsedFilters);
    this.sortField.set(tpl.sortField);
    this.sortDirection.set(tpl.sortDirection || 'ASC');
    this.page.set(0);
    this.runPreview();
  }

  toggleColumn(columnKey: string): void {
    const current = this.selectedColumns();
    if (current.includes(columnKey)) {
      if (current.length === 1) return; // mantém ao menos 1 coluna
      this.selectedColumns.set(current.filter((c) => c !== columnKey));
    } else {
      this.selectedColumns.set([...current, columnKey]);
    }
  }

  restoreDefaultColumns(): void {
    const dataset = this.currentDataset();
    if (dataset) {
      this.selectedColumns.set([...dataset.defaultColumns]);
    }
  }

  updateFilter(key: string, value: string | string[] | null): void {
    this.filters.update((prev) => ({
      ...prev,
      [key]: value ?? undefined,
    }));
  }

  clearFilters(): void {
    this.filters.set({});
    this.page.set(0);
  }

  toggleSort(columnKey: string, sortable: boolean): void {
    if (!sortable) return;
    if (this.sortField() === columnKey) {
      this.sortDirection.set(this.sortDirection() === 'ASC' ? 'DESC' : 'ASC');
    } else {
      this.sortField.set(columnKey);
      this.sortDirection.set('ASC');
    }
    this.page.set(0);
    this.runPreview();
  }

  goToPage(nextPage: number): void {
    const result = this.previewResult();
    if (!result || nextPage < 0 || nextPage >= result.totalPages) return;
    this.page.set(nextPage);
    this.runPreview();
  }

  runPreview(): void {
    if (!this.selectedDatasetKey() || this.selectedColumns().length === 0) return;
    this.loadingPreview.set(true);
    this.errorMessage.set(null);

    this.reportService.preview(this.buildRequest()).subscribe({
      next: (res) => {
        this.previewResult.set(res);
        this.loadingPreview.set(false);
      },
      error: () => {
        this.errorMessage.set('Erro ao gerar pré-visualização do relatório.');
        this.loadingPreview.set(false);
      },
    });
  }

  exportCsv(): void {
    if (!this.selectedDatasetKey() || this.selectedColumns().length === 0) return;
    this.exporting.set(true);
    this.errorMessage.set(null);

    this.reportService.exportCsv(this.buildRequest()).subscribe({
      next: (response) => {
        const blob = response.body;
        if (blob) {
          const filename =
            this.extractFilename(response.headers.get('Content-Disposition')) ??
            `relatorio-${this.selectedDatasetKey().toLowerCase()}.csv`;
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = filename;
          link.click();
          URL.revokeObjectURL(url);
        }
        this.exporting.set(false);
      },
      error: () => {
        this.errorMessage.set('Erro ao exportar arquivo CSV.');
        this.exporting.set(false);
      },
    });
  }

  openSaveTemplateDialog(): void {
    this.templateName.set('');
    this.templateDescription.set('');
    this.templateShared.set(false);
    this.showSaveDialog.set(true);
  }

  saveTemplate(): void {
    const name = this.templateName().trim();
    if (!name || !this.selectedDatasetKey()) return;

    this.savingTemplate.set(true);
    this.reportService
      .createTemplate({
        name,
        description: this.templateDescription().trim() || undefined,
        datasetKey: this.selectedDatasetKey(),
        columns: this.selectedColumns(),
        filters: this.cleanedFilters(),
        sortField: this.sortField(),
        sortDirection: this.sortDirection(),
        shared: this.templateShared(),
      })
      .subscribe({
        next: (created) => {
          this.templates.update((list) => [...list, created]);
          this.selectedTemplateId.set(created.id);
          this.showSaveDialog.set(false);
          this.savingTemplate.set(false);
        },
        error: () => {
          this.errorMessage.set('Erro ao salvar modelo de relatório.');
          this.savingTemplate.set(false);
        },
      });
  }

  deleteSelectedTemplate(): void {
    const tpl = this.selectedTemplate();
    if (!tpl || !tpl.owner) return;

    this.reportService.deleteTemplate(tpl.id).subscribe({
      next: () => {
        this.templates.update((list) => list.filter((t) => t.id !== tpl.id));
        this.selectedTemplateId.set(null);
      },
      error: () => {
        this.errorMessage.set('Erro ao excluir modelo de relatório.');
      },
    });
  }

  formatCell(value: unknown, type: string): string {
    if (value === null || value === undefined) return '—';
    if (type === 'BOOLEAN') return value === true || value === 'true' ? 'Sim' : 'Não';
    return String(value);
  }

  private buildRequest(): ReportQueryRequest {
    return {
      datasetKey: this.selectedDatasetKey(),
      columns: this.selectedColumns(),
      filters: this.cleanedFilters(),
      sortField: this.sortField(),
      sortDirection: this.sortDirection(),
      page: this.page(),
      size: this.pageSize,
    };
  }

  private cleanedFilters(): Record<string, FilterValue> {
    const out: Record<string, FilterValue> = {};
    for (const [k, v] of Object.entries(this.filters())) {
      if (Array.isArray(v)) {
        if (v.length > 0) {
          out[k] = v;
        }
      } else if (v !== null && v !== undefined && String(v).trim() !== '') {
        out[k] = String(v).trim();
      }
    }
    return out;
  }

  private extractFilename(contentDisposition: string | null): string | null {
    if (!contentDisposition) return null;
    const match = /filename="([^"]+)"/.exec(contentDisposition);
    return match ? match[1] : null;
  }
}
