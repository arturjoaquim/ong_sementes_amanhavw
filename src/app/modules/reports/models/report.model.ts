export type ColumnType = 'STRING' | 'NUMBER' | 'DATE' | 'BOOLEAN';
export type FilterType = 'STRING' | 'NUMBER' | 'DATE' | 'BOOLEAN' | 'SELECT' | 'MULTI_SELECT';
export type FilterValue = string | boolean | string[] | null;

export interface ColumnMetadata {
  key: string;
  label: string;
  type: ColumnType;
  sortable: boolean;
}

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterMetadata {
  key: string;
  label: string;
  type: FilterType;
  options: FilterOption[];
}

export interface DatasetMetadata {
  key: string;
  label: string;
  description: string;
  defaultColumns: string[];
  columns: ColumnMetadata[];
  filters: FilterMetadata[];
}

export interface ReportMetadataResponse {
  datasets: DatasetMetadata[];
}

export interface ReportQueryRequest {
  datasetKey: string;
  columns: string[];
  filters: Record<string, FilterValue>;
  sortField: string | null;
  sortDirection: 'ASC' | 'DESC';
  page: number;
  size: number;
}

export interface ReportPreviewResponse {
  datasetKey: string;
  columns: ColumnMetadata[];
  rows: Record<string, unknown>[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface SaveReportTemplateRequest {
  name: string;
  description?: string;
  datasetKey: string;
  columns: string[];
  filters: Record<string, FilterValue>;
  sortField: string | null;
  sortDirection: 'ASC' | 'DESC';
  shared: boolean;
}

export interface SavedReportTemplate {
  id: number;
  name: string;
  description?: string;
  datasetKey: string;
  columns: string[];
  filters: Record<string, FilterValue>;
  sortField: string | null;
  sortDirection: 'ASC' | 'DESC';
  shared: boolean;
  owner: boolean;
}
