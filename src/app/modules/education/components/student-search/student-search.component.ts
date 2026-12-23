import { Component, inject, OnInit, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Filter, LucideAngularModule, Search } from 'lucide-angular';
import { debounceTime, distinctUntilChanged, map } from 'rxjs/operators';
import { BadgeComponent } from '../../../../shared/components/badge/badge.component';
import { StudentFilters } from '../../types/student-filters.type';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Dialog, DialogModule } from '@angular/cdk/dialog';
import { StudentFilterDialog } from '../student-filter-dialog/student-filter-dialog.component';
import { StudentService } from '../../services/student.service';
import { StudentPreview } from '../../types/student-preview.type';
import { ButtonDirective } from '../../../../shared/directives/button.directive';
import { ActivatedRoute, Router } from '@angular/router';
import { PagedResponse } from '../../../../shared/types/paged-response.type';

@Component({
  selector: 'app-student-search',
  templateUrl: './student-search.component.html',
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
export class StudentSearchComponent implements OnInit {
  searchCompleted = output<PagedResponse<StudentPreview>>();

  icons = {
    search: Search,
    filter: Filter,
  };

  dialog = inject(Dialog);
  studentService = inject(StudentService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  nameSearchFilter = new FormControl('');

  filters = signal<StudentFilters>({
    studentName: '',
    guardianName: '',
    status: '',
    minAge: undefined,
    maxAge: undefined,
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
          this.filters.update((filters) => ({
            ...filters,
            search: term,
            studentName: '',
          }));
          this.search(this.filters());
        }
      });
  }

  ngOnInit() {
    this.route.queryParams.subscribe((params) => {
      const studentName = params['studentName'] || '';
      const guardianName = params['guardianName'] || '';
      const status = params['status'] || '';
      const minAge = params['minAge'] ? Number(params['minAge']) : undefined;
      const maxAge = params['maxAge'] ? Number(params['maxAge']) : undefined;

      this.filters.set({
        studentName,
        guardianName,
        status,
        minAge,
        maxAge,
      });

      this.nameSearchFilter.setValue(studentName);
      this.search(this.filters(), false);
    });
  }

  openDialog() {
    const dialogRef = this.dialog.open<StudentFilters | undefined>(StudentFilterDialog, {
      data: { filters: this.filters() },
    });

    dialogRef.closed.subscribe((result: StudentFilters | undefined) => {
      if (result) {
        this.filters.set(result);
        this.nameSearchFilter.setValue(result.studentName || '');
        this.search(this.filters());
      }
    });
  }

  searchByName() {
    const term = (this.nameSearchFilter.value || '').trim();
    this.filters.update((filters) => ({
      ...filters,
      guardianName: '',
      status: '',
      minAge: undefined,
      maxAge: undefined,
      studentName: '',
      search: term,
    }));
    this.search(this.filters());
  }

  private updateQueryParams(filters: StudentFilters) {
    const queryParams: Record<string, string | number | null> = {};
    if (filters.search) queryParams['search'] = filters.search;
    if (filters.studentName) queryParams['studentName'] = filters.studentName;
    if (filters.guardianName) queryParams['guardianName'] = filters.guardianName;
    if (filters.status && filters.status !== 'all') queryParams['status'] = filters.status;
    if (filters.minAge !== undefined) queryParams['minAge'] = filters.minAge;
    if (filters.maxAge !== undefined) queryParams['maxAge'] = filters.maxAge;

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
    });
  }

  search(filters: StudentFilters = this.filters(), syncUrl = true, page = 0, size = 10) {
    if (syncUrl) {
      this.updateQueryParams(filters);
    }
    this.studentService
      .searchStudentsPreview(filters, page, size)
      .subscribe((result: PagedResponse<StudentPreview>) => {
        this.searchCompleted.emit(result);
      });
  }

  loadPage(page: number, size = 10) {
    this.search(this.filters(), false, page, size);
  }

  resetFilters() {
    this.nameSearchFilter.reset();
    this.filters.set({
      studentName: '',
      guardianName: '',
      status: '',
      minAge: undefined,
      maxAge: undefined,
    });
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {},
    });
    this.search(this.filters(), false);
  }

  get activeFilterCount() {
    const { studentName, ...otherFilters } = this.filters();
    const otherFiltersCount = Object.values(otherFilters).filter(
      (value) => value !== undefined && value !== '' && value !== 'all',
    ).length;
    return (studentName ? 1 : 0) + otherFiltersCount;
  }

  get studentName() {
    return this.filters().studentName;
  }

  get guardianName() {
    return this.filters().guardianName;
  }

  get status() {
    return this.filters().status;
  }

  get minAge() {
    return this.filters().minAge;
  }

  get maxAge() {
    return this.filters().maxAge;
  }
}
