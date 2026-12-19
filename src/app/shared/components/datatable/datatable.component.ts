import { CommonModule } from '@angular/common';
import { Component, ContentChild, computed, input, output, TemplateRef } from '@angular/core';
import { DataTableColumn } from './datatable-column.interface';
import { TableModule, TablePageEvent } from 'primeng/table';
import { PaginationState } from '../../utils/pagination-state';

@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [CommonModule, TableModule],
  templateUrl: './datatable.component.html',
  styleUrls: ['./datatable.component.css'],
})
export class DataTableComponent<T = any> {
  items = input<T[]>([]);
  columns = input<DataTableColumn[]>([]);
  paginator = input<boolean>(true);
  rows = input<number>(10);
  rowsPerPageOptions = input<number[]>([5, 10, 20, 50]);
  lazy = input<boolean>(false);
  totalRecords = input<number>(0);
  first = input<number>(0);
  pagination = input<PaginationState<T> | null>(null);

  pageChange = output<{ page: number; size: number }>();

  protected readonly resolvedItems = computed(() => this.pagination()?.items() ?? this.items());
  protected readonly resolvedLazy = computed(() => (this.pagination() ? true : this.lazy()));
  protected readonly resolvedRows = computed(() => this.pagination()?.size() ?? this.rows());
  protected readonly resolvedFirst = computed(() => this.pagination()?.first() ?? this.first());
  protected readonly resolvedTotalRecords = computed(
    () => this.pagination()?.totalElements() ?? this.totalRecords(),
  );

  @ContentChild('commandsTemplate', { read: TemplateRef })
  commandsTemplateRef?: TemplateRef<any>;

  onPage(event: TablePageEvent): void {
    const size = event.rows ?? this.resolvedRows();
    const page = size > 0 ? Math.floor((event.first ?? 0) / size) : 0;
    this.pagination()?.loadPage(page, size);
    this.pageChange.emit({ page, size });
  }
}
