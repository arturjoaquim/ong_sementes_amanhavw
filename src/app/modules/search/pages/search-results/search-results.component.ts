import { CommonModule, Location } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  GlobalSearchItem,
  GlobalSearchResponse,
  GlobalSearchService,
  SearchCategory,
} from '../../../../core/services/global-search.service';

@Component({
  selector: 'app-search-results',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#C1C6D6]">
        <div>
          <div class="flex items-center gap-1.5 text-xs text-[#414754] mb-1">
            <span>Início</span>
            <span class="material-symbols-outlined text-[14px]" aria-hidden="true">chevron_right</span>
            <span class="font-medium text-[#191C23]">Pesquisa Global</span>
          </div>
          <h1 class="font-display text-2xl font-semibold text-[#191C23]">Resultados da Pesquisa</h1>
          <p class="text-sm text-[#414754] mt-1">
            Exibindo {{ totalCount() }} resultado(s) correspondentes a "{{ query() }}" em toda a plataforma.
          </p>
        </div>

        <button type="button" (click)="goBack()" class="gsuite-btn-secondary self-start sm:self-auto">
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span>
          <span>Voltar</span>
        </button>
      </div>

      <!-- Category Tabs -->
      <div class="flex flex-wrap items-center gap-2 border-b border-[#C1C6D6] pb-3">
        @for (tab of tabs(); track tab.id) {
          <button
            type="button"
            (click)="activeCategory.set(tab.id)"
            [class]="
              activeCategory() === tab.id
                ? 'inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-semibold bg-[#E8F0FE] text-[#005BBF]'
                : 'inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-[#414754] hover:bg-[#ECEDF7]'
            "
          >
            <span>{{ tab.label }}</span>
            <span class="px-2 py-0.5 text-xs rounded-full bg-white/80 tabular-nums">{{ tab.count }}</span>
          </button>
        }
      </div>

      @if (isLoading()) {
        <div class="gsuite-card p-8 text-center text-sm text-[#414754]">
          Buscando resultados na plataforma...
        </div>
      } @else if (totalCount() === 0) {
        <div class="gsuite-card p-8 text-center text-sm text-[#414754]">
          Nenhum registro encontrado para "{{ query() }}".
        </div>
      } @else {
        <div class="space-y-6">
          @if (showSection('EMPLOYEES') && results().employees.length > 0) {
            <section class="gsuite-card overflow-hidden">
              <div class="flex items-center justify-between px-5 py-3 bg-[#F2F3FD] border-b border-[#C1C6D6]">
                <div class="flex items-center gap-2">
                  <span class="material-symbols-outlined text-[18px] text-[#005BBF]" aria-hidden="true">work_outline</span>
                  <h2 class="font-display text-base font-semibold text-[#191C23]">Funcionários</h2>
                </div>
                <span class="text-xs text-[#414754] tabular-nums">{{ results().employees.length }} resultado(s)</span>
              </div>
              <div class="divide-y divide-[#ECEDF7]">
                @for (item of results().employees; track item.id) {
                  <div class="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-[#F9F9FF]">
                    <div class="min-w-0">
                      <p class="text-sm font-semibold text-[#191C23] truncate">{{ item.title }}</p>
                      <p class="text-xs text-[#414754] truncate">{{ item.subtitle }}</p>
                    </div>
                    <button type="button" (click)="openItem(item)" class="gsuite-btn-secondary shrink-0 text-xs">
                      Ver perfil
                    </button>
                  </div>
                }
              </div>
            </section>
          }

          @if (showSection('USERS') && results().users.length > 0) {
            <section class="gsuite-card overflow-hidden">
              <div class="flex items-center justify-between px-5 py-3 bg-[#F2F3FD] border-b border-[#C1C6D6]">
                <div class="flex items-center gap-2">
                  <span class="material-symbols-outlined text-[18px] text-[#681DA8]" aria-hidden="true">shield_person</span>
                  <h2 class="font-display text-base font-semibold text-[#191C23]">Usuários e Permissões</h2>
                </div>
                <span class="text-xs text-[#414754] tabular-nums">{{ results().users.length }} resultado(s)</span>
              </div>
              <div class="divide-y divide-[#ECEDF7]">
                @for (item of results().users; track item.id) {
                  <div class="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-[#F9F9FF]">
                    <div class="min-w-0">
                      <div class="flex items-center gap-2">
                        <p class="text-sm font-semibold text-[#191C23] font-mono truncate">{{ item.title }}</p>
                        <span [class]="item.active ? 'gsuite-badge-active' : 'gsuite-badge-inactive'">
                          {{ item.active ? 'Ativo' : 'Inativo' }}
                        </span>
                      </div>
                      <p class="text-xs text-[#414754] truncate">{{ item.subtitle }}</p>
                    </div>
                    <button type="button" (click)="openItem(item)" class="gsuite-btn-secondary shrink-0 text-xs">
                      Gerenciar acesso
                    </button>
                  </div>
                }
              </div>
            </section>
          }

          @if (showSection('WORKSHOPS') && results().workshops.length > 0) {
            <section class="gsuite-card overflow-hidden">
              <div class="flex items-center justify-between px-5 py-3 bg-[#F2F3FD] border-b border-[#C1C6D6]">
                <div class="flex items-center gap-2">
                  <span class="material-symbols-outlined text-[18px] text-[#005BBF]" aria-hidden="true">calendar_today</span>
                  <h2 class="font-display text-base font-semibold text-[#191C23]">Oficinas</h2>
                </div>
                <span class="text-xs text-[#414754] tabular-nums">{{ results().workshops.length }} resultado(s)</span>
              </div>
              <div class="divide-y divide-[#ECEDF7]">
                @for (item of results().workshops; track item.id) {
                  <div class="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-[#F9F9FF]">
                    <div class="min-w-0">
                      <div class="flex items-center gap-2">
                        <p class="text-sm font-semibold text-[#191C23] truncate">{{ item.title }}</p>
                        <span [class]="item.active ? 'gsuite-badge-active' : 'gsuite-badge-inactive'">
                          {{ item.active ? 'Ativa' : 'Inativa' }}
                        </span>
                      </div>
                      <p class="text-xs text-[#414754] truncate">{{ item.subtitle }}</p>
                    </div>
                    <button type="button" (click)="openItem(item)" class="gsuite-btn-secondary shrink-0 text-xs">
                      Abrir oficina
                    </button>
                  </div>
                }
              </div>
            </section>
          }

          @if (showSection('STUDENTS') && results().students.length > 0) {
            <section class="gsuite-card overflow-hidden">
              <div class="flex items-center justify-between px-5 py-3 bg-[#F2F3FD] border-b border-[#C1C6D6]">
                <div class="flex items-center gap-2">
                  <span class="material-symbols-outlined text-[18px] text-[#1E8E3E]" aria-hidden="true">group</span>
                  <h2 class="font-display text-base font-semibold text-[#191C23]">Estudantes</h2>
                </div>
                <span class="text-xs text-[#414754] tabular-nums">{{ results().students.length }} resultado(s)</span>
              </div>
              <div class="divide-y divide-[#ECEDF7]">
                @for (item of results().students; track item.id) {
                  <div class="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-[#F9F9FF]">
                    <div class="min-w-0">
                      <div class="flex items-center gap-2">
                        <p class="text-sm font-semibold text-[#191C23] truncate">{{ item.title }}</p>
                        <span [class]="item.active ? 'gsuite-badge-active' : 'gsuite-badge-inactive'">
                          {{ item.active ? 'Ativo' : 'Inativo' }}
                        </span>
                      </div>
                      <p class="text-xs text-[#414754] truncate">Resp.: {{ item.subtitle || 'Não informado' }}</p>
                    </div>
                    <button type="button" (click)="openItem(item)" class="gsuite-btn-secondary shrink-0 text-xs">
                      Abrir ficha
                    </button>
                  </div>
                }
              </div>
            </section>
          }
        </div>
      }
    </div>
  `,
})
export class SearchResultsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly searchService = inject(GlobalSearchService);

  readonly query = signal('');
  readonly isLoading = signal(false);
  readonly activeCategory = signal<'ALL' | SearchCategory>('ALL');
  readonly results = signal<GlobalSearchResponse>({
    students: [],
    workshops: [],
    employees: [],
    users: [],
  });

  readonly totalCount = computed(() => {
    const r = this.results();
    return r.students.length + r.workshops.length + r.employees.length + r.users.length;
  });

  readonly tabs = computed(() => {
    const r = this.results();
    return [
      { id: 'ALL' as const, label: 'Todos', count: this.totalCount() },
      { id: 'EMPLOYEES' as const, label: 'Funcionários', count: r.employees.length },
      { id: 'USERS' as const, label: 'Usuários', count: r.users.length },
      { id: 'WORKSHOPS' as const, label: 'Oficinas', count: r.workshops.length },
      { id: 'STUDENTS' as const, label: 'Estudantes', count: r.students.length },
    ];
  });

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      const q = (params['q'] ?? '').trim();
      this.query.set(q);
      if (q.length < GlobalSearchService.MIN_QUERY_LENGTH) {
        this.results.set({ students: [], workshops: [], employees: [], users: [] });
        return;
      }
      this.isLoading.set(true);
      this.searchService.search(q, 20).subscribe({
        next: (res) => {
          this.results.set(res);
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
        },
      });
    });
  }

  showSection(category: SearchCategory): boolean {
    return this.activeCategory() === 'ALL' || this.activeCategory() === category;
  }

  openItem(item: GlobalSearchItem): void {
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

  goBack(): void {
    this.location.back();
  }
}
