import { Component, inject, OnInit, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Filter, LucideAngularModule, Search, Plus } from 'lucide-angular';
import { debounceTime, distinctUntilChanged, map } from 'rxjs/operators';
import { BadgeComponent } from '../../../../shared/components/badge/badge.component';
import { EmployeeFilters } from '../../types/employee-filters.type';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Dialog, DialogModule } from '@angular/cdk/dialog';
import { EmployeeService } from '../../services/employee.service';
import { EmployeePreview } from '../../types/employee-preview.type';
import { ButtonDirective } from '../../../../shared/directives/button.directive';
import { EmployeeFilterDialogComponent } from '../employee-filter-dialog/employee-filter-dialog.component';
import { ActivatedRoute, Router } from '@angular/router';
import { PagedResponse } from '../../../../shared/types/paged-response.type';
import { AuthService } from '../../../../core/services/auth.service';
import { ROLES } from '../../../../core/constants/roles';

@Component({
  selector: 'app-employee-search',
  templateUrl: './employee-search.component.html',
  imports: [
    LucideAngularModule,
    BadgeComponent,
    ButtonDirective,
    FormsModule,
    ReactiveFormsModule,
    DialogModule,
  ],
  standalone: true,
})
export class EmployeeSearchComponent implements OnInit {
  searchCompleted = output<PagedResponse<EmployeePreview>>();
  createEmployee = output<void>();

  icons = {
    search: Search,
    plus: Plus,
    filter: Filter,
  };

  dialog = inject(Dialog);
  employeeService = inject(EmployeeService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private authService = inject(AuthService);

  get canManageEmployees(): boolean {
    return this.authService.hasAnyRole(ROLES.GERENCIAR_FUNCIONARIOS);
  }

  nameSearchFilter = new FormControl('');

  filters = signal<EmployeeFilters>({
    nameSearch: '',
    positionId: 'all',
  });

  constructor() {
    this.nameSearchFilter.valueChanges
      .pipe(
        map((v) => (v ?? '').trim()),
        debounceTime(350),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((term) => {
        if (term.length === 0 || term.length >= 2) {
          this.filters.update((filters) => ({ ...filters, nameSearch: term }));
          this.search(this.filters());
        }
      });
  }

  ngOnInit() {
    this.route.queryParams.subscribe((params) => {
      const nameSearch = params['nameSearch'] || '';
      const positionId = params['positionId'] ? (isNaN(Number(params['positionId'])) ? params['positionId'] : Number(params['positionId'])) : 'all';

      this.filters.set({
        nameSearch,
        positionId,
      });

      this.nameSearchFilter.setValue(nameSearch);
      this.search(this.filters(), false);
    });
  }

  onAddEmployee() {
    this.createEmployee.emit();
  }

  openDialog() {
    const dialogRef = this.dialog.open<EmployeeFilters | undefined>(EmployeeFilterDialogComponent, {
      data: { filters: this.filters() },
    });

    dialogRef.closed.subscribe((result) => {
      if (result) {
        this.filters.set(result);
        this.nameSearchFilter.setValue(result.nameSearch || '');
        this.search(this.filters());
      }
    });
  }

  searchByName() {
    this.filters.update((filters) => ({
      ...filters,
      positionId: 'all',
      nameSearch: this.nameSearchFilter.value || '',
    }));
    this.search(this.filters());
  }

  private updateQueryParams(filters: EmployeeFilters) {
    const queryParams: Record<string, string | number | null> = {};
    if (filters.nameSearch) queryParams['nameSearch'] = filters.nameSearch;
    if (filters.positionId && filters.positionId !== 'all') queryParams['positionId'] = filters.positionId;

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
    });
  }

  search(filters: EmployeeFilters = this.filters(), syncUrl = true, page = 0, size = 10) {
    if (syncUrl) {
      this.updateQueryParams(filters);
    }
    this.employeeService.searchEmployees(filters, page, size).subscribe((result) => {
      this.searchCompleted.emit(result);
    });
  }

  loadPage(page: number, size = 10) {
    this.search(this.filters(), false, page, size);
  }

  resetFilters() {
    this.nameSearchFilter.reset();
    this.filters.set({
      nameSearch: '',
      positionId: 'all',
    });
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {},
    });
    this.search(this.filters(), false);
  }

  get activeFilterCount() {
    const { nameSearch, ...otherFilters } = this.filters();
    const otherFiltersCount = Object.values(otherFilters).filter(
      (value) => value && value !== 'all',
    ).length;
    return (nameSearch ? 1 : 0) + otherFiltersCount;
  }
}
