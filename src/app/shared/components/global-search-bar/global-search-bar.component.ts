import { Component, ElementRef, HostListener, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { catchError, debounceTime, distinctUntilChanged, filter, map, of, switchMap, tap } from 'rxjs';
import {
  GlobalSearchItem,
  GlobalSearchResponse,
  GlobalSearchService,
} from '../../../core/services/global-search.service';

@Component({
  selector: 'app-global-search-bar',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="relative w-full" #container>
      <div
        class="flex items-center gap-2.5 h-10 px-4 rounded-full bg-white border border-[#C1C6D6] focus-within:border-[#1A73E8] focus-within:ring-2 focus-within:ring-[#1A73E8]/20 transition-all"
      >
        <span class="material-symbols-outlined text-[18px] text-[#414754]" aria-hidden="true">search</span>
        <input
          #searchInput
          type="text"
          [formControl]="searchControl"
          (focus)="onFocus()"
          (keydown.enter)="openFullResults()"
          placeholder="Pesquisar na plataforma"
          aria-label="Pesquisar na plataforma"
          class="w-full border-0 bg-transparent text-sm text-[#191C23] placeholder:text-[#727785] focus:outline-none"
        />
        @if (searchControl.value) {
          <button
            type="button"
            (click)="clear()"
            aria-label="Limpar pesquisa"
            class="text-[#727785] hover:text-[#191C23] flex items-center"
          >
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
          </button>
        } @else {
          <kbd class="hidden md:inline-flex items-center px-1.5 py-0.5 text-[11px] font-mono text-[#727785] bg-[#F2F3FD] border border-[#C1C6D6] rounded">
            /
          </kbd>
        }
      </div>

      @if (isOpen() && hasQuery()) {
        <div
          class="absolute left-0 right-0 mt-2 bg-white rounded-2xl border border-[#C1C6D6] shadow-lg overflow-hidden z-50"
        >
          <div class="flex items-center justify-between px-4 py-2 bg-[#F2F3FD] border-b border-[#C1C6D6]">
            <span class="text-xs font-semibold text-[#414754]">Acesso rápido</span>
            <span class="text-[11px] text-[#727785]">Enter para ver todos</span>
          </div>

          @if (isLoading()) {
            <div class="px-4 py-4 text-sm text-[#414754]">Pesquisando...</div>
          } @else if (flatItems().length === 0) {
            <div class="px-4 py-4 text-sm text-[#414754]">
              Nenhum resultado para "{{ searchControl.value?.trim() }}".
            </div>
          } @else {
            <div class="divide-y divide-[#ECEDF7] max-h-80 overflow-y-auto">
              @for (item of flatItems(); track item.category + '-' + item.id) {
                <button
                  type="button"
                  (click)="navigateToItem(item)"
                  class="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-[#E8F0FE]/60 transition-colors"
                >
                  <div class="flex items-center gap-3 min-w-0">
                    <span class="material-symbols-outlined text-[18px] text-[#005BBF]" aria-hidden="true">
                      {{ getCategoryIcon(item.category) }}
                    </span>
                    <div class="min-w-0">
                      <p class="text-sm font-medium text-[#191C23] truncate">{{ item.title }}</p>
                      @if (item.subtitle) {
                        <p class="text-xs text-[#414754] truncate">{{ item.subtitle }}</p>
                      }
                    </div>
                  </div>
                  <span class="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#F2F3FD] text-[#414754] shrink-0">
                    {{ getCategoryLabel(item.category) }}
                  </span>
                </button>
              }
            </div>
          }

          <button
            type="button"
            (click)="openFullResults()"
            class="w-full flex items-center justify-between px-4 py-2.5 bg-[#F9F9FF] border-t border-[#C1C6D6] text-xs font-semibold text-[#005BBF] hover:bg-[#E8F0FE] transition-colors"
          >
            <span>Ver todos os resultados na pesquisa global</span>
            <span class="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span>
          </button>
        </div>
      }
    </div>
  `,
})
export class GlobalSearchBarComponent {
  private readonly searchService = inject(GlobalSearchService);
  private readonly router = inject(Router);

  readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');
  readonly container = viewChild<ElementRef<HTMLElement>>('container');

  readonly searchControl = new FormControl('');
  readonly isOpen = signal(false);
  readonly isLoading = signal(false);
  readonly results = signal<GlobalSearchResponse>({
    students: [],
    workshops: [],
    employees: [],
    users: [],
  });

  constructor() {
    this.searchControl.valueChanges
      .pipe(
        map((v) => (v ?? '').trim()),
        tap((term) => {
          if (term.length < GlobalSearchService.MIN_QUERY_LENGTH) {
            this.isLoading.set(false);
            this.results.set({ students: [], workshops: [], employees: [], users: [] });
          } else {
            this.isOpen.set(true);
            this.isLoading.set(true);
          }
        }),
        debounceTime(350),
        distinctUntilChanged(),
        filter((term) => term.length >= GlobalSearchService.MIN_QUERY_LENGTH),
        switchMap((term) =>
          this.searchService.search(term, 4).pipe(
            catchError(() => of({ students: [], workshops: [], employees: [], users: [] })),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((res) => {
        this.isLoading.set(false);
        this.results.set(res);
      });
  }

  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (event.key === '/' && !this.isInputFocused(event.target)) {
      event.preventDefault();
      this.searchInput()?.nativeElement.focus();
    } else if (event.key === 'Escape') {
      this.isOpen.set(false);
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const el = this.container()?.nativeElement;
    if (el && !el.contains(event.target as Node)) {
      this.isOpen.set(false);
    }
  }

  hasQuery(): boolean {
    return (this.searchControl.value ?? '').trim().length >= GlobalSearchService.MIN_QUERY_LENGTH;
  }

  flatItems(): GlobalSearchItem[] {
    const r = this.results();
    return [...r.students, ...r.workshops, ...r.employees, ...r.users].slice(0, 8);
  }

  onFocus(): void {
    if (this.hasQuery()) {
      this.isOpen.set(true);
    }
  }

  clear(): void {
    this.searchControl.setValue('');
    this.isOpen.set(false);
  }

  openFullResults(): void {
    const q = (this.searchControl.value ?? '').trim();
    if (q.length < GlobalSearchService.MIN_QUERY_LENGTH) return;
    this.isOpen.set(false);
    this.router.navigate(['/search'], { queryParams: { q } });
  }

  navigateToItem(item: GlobalSearchItem): void {
    this.isOpen.set(false);
    switch (item.category) {
      case 'STUDENTS':
        this.router.navigate(['/students', item.id]);
        break;
      case 'WORKSHOPS':
        this.router.navigate(['/workshops', item.id]);
        break;
      case 'EMPLOYEES':
        this.router.navigate(['/employees', item.id]);
        break;
      case 'USERS':
        this.router.navigate(['/users']);
        break;
    }
  }

  getCategoryIcon(category: GlobalSearchItem['category']): string {
    switch (category) {
      case 'STUDENTS':
        return 'group';
      case 'WORKSHOPS':
        return 'calendar_today';
      case 'EMPLOYEES':
        return 'work_outline';
      case 'USERS':
        return 'shield_person';
    }
  }

  getCategoryLabel(category: GlobalSearchItem['category']): string {
    switch (category) {
      case 'STUDENTS':
        return 'Aluno';
      case 'WORKSHOPS':
        return 'Oficina';
      case 'EMPLOYEES':
        return 'Equipe';
      case 'USERS':
        return 'Usuário';
    }
  }

  private isInputFocused(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    const tag = target.tagName.toLowerCase();
    return tag === 'input' || tag === 'textarea' || target.isContentEditable;
  }
}
