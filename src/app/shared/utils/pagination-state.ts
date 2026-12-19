import { Signal, computed, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { PagedResponse } from '../types/paged-response.type';

export interface PaginationSource {
  readonly page: Signal<number>;
  readonly totalElements: Signal<number>;
  readonly totalPages: Signal<number>;
  goTo(nextPage: number): void;
}

export interface PaginationOptions<T> {
  pageSize?: number;
  fetcher?: (page: number, size: number) => Observable<PagedResponse<T>>;
  onPageChange?: (page: number, size: number) => void;
}

const DEFAULT_PAGE_SIZE = 10;

export class PaginationState<T> implements PaginationSource {
  private readonly defaultSize: number;
  private readonly fetcher?: (page: number, size: number) => Observable<PagedResponse<T>>;
  private readonly onPageChange?: (page: number, size: number) => void;
  private readonly state = signal<PagedResponse<T>>({
    content: [],
    page: 0,
    size: DEFAULT_PAGE_SIZE,
    totalElements: 0,
    totalPages: 0,
  });

  readonly items = computed(() => this.state().content);
  readonly page = computed(() => this.state().page);
  readonly size = computed(() => this.state().size);
  readonly totalElements = computed(() => this.state().totalElements);
  readonly totalPages = computed(() => this.state().totalPages);
  readonly first = computed(() => this.state().page * this.state().size);

  constructor(options: PaginationOptions<T> = {}) {
    this.defaultSize = options.pageSize ?? DEFAULT_PAGE_SIZE;
    this.fetcher = options.fetcher;
    this.onPageChange = options.onPageChange;
    this.state.update((current) => ({ ...current, size: this.defaultSize }));
  }

  setResult(result: PagedResponse<T>): void {
    this.state.set(result);
  }

  loadPage(page: number, size: number = this.size()): void {
    const safePage = Math.max(0, page);
    if (this.fetcher) {
      this.fetcher(safePage, size).subscribe((res) => this.setResult(res));
      return;
    }
    this.onPageChange?.(safePage, size);
  }

  goTo(nextPage: number): void {
    if (nextPage < 0 || nextPage >= this.totalPages()) {
      return;
    }
    this.loadPage(nextPage);
  }

  reload(): void {
    this.loadPage(this.page());
  }

  reset(): void {
    this.state.set({
      content: [],
      page: 0,
      size: this.defaultSize,
      totalElements: 0,
      totalPages: 0,
    });
  }
}

export function createPaginationState<T>(options: PaginationOptions<T> = {}): PaginationState<T> {
  return new PaginationState<T>(options);
}
