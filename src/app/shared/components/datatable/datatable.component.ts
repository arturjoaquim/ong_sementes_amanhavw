import { CommonModule } from '@angular/common';
import { Component, ContentChild, input, output, TemplateRef } from '@angular/core';
import { DataTableColumn } from './datatable-column.interface';
import { TableModule, TablePageEvent } from 'primeng/table';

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

  pageChange = output<{ page: number; size: number }>();

  @ContentChild('commandsTemplate', { read: TemplateRef })
  commandsTemplateRef?: TemplateRef<any>;

  onPage(event: TablePageEvent): void {
    const size = event.rows ?? this.rows();
    const page = size > 0 ? Math.floor((event.first ?? 0) / size) : 0;
    this.pageChange.emit({ page, size });
  }
}
