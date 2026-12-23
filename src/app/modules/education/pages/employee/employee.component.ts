import { Component, inject, OnInit, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { LucideAngularModule, Briefcase, Plus } from 'lucide-angular';
import { EmployeeSearchComponent } from '../../components/employee-search/employee-search.component';
import { EmployeeListComponent } from '../../components/employee-list/employee-list.component';
import { EmployeePreview } from '../../types/employee-preview.type';
import { EmployeeService } from '../../services/employee.service';
import { Dialog } from '@angular/cdk/dialog';
import { EmployeeCreationDialogComponent } from '../../components/employee-creation-dialog/employee-creation-dialog.component';
import { PageLayoutComponent } from '../../../../shared/components/page-layout/page-layout.component';
import { ButtonDirective } from '../../../../shared/directives/button.directive';
import { AuthService } from '../../../../core/services/auth.service';
import { ROLES } from '../../../../core/constants/roles';
import { createPaginationState } from '../../../../shared/utils/pagination-state';

@Component({
  selector: 'app-employee',
  templateUrl: './employee.component.html',
  imports: [
    LucideAngularModule,
    EmployeeSearchComponent,
    EmployeeListComponent,
    PageLayoutComponent,
    ButtonDirective,
  ],
  standalone: true,
})
export class EmployeeComponent implements OnInit {
  private readonly authService = inject(AuthService);
  icons = {
    briefcase: Briefcase,
    plus: Plus,
  };

  get canManageEmployees(): boolean {
    return this.authService.hasAnyRole(ROLES.GERENCIAR_FUNCIONARIOS);
  }

  private employeeService = inject(EmployeeService);
  private dialog = inject(Dialog);
  private router = inject(Router);

  searchComponent = viewChild(EmployeeSearchComponent);
  readonly pagination = createPaginationState<EmployeePreview>({
    onPageChange: (page, size) => this.searchComponent()?.loadPage(page, size),
  });

  ngOnInit() {
    this.loadEmployees();
  }

  loadEmployees() {
    if (this.searchComponent()) {
      this.searchComponent()?.search();
    } else {
      this.employeeService.getEmployeesPreview().subscribe((data) => {
        this.pagination.setResult(data);
      });
    }
  }

  openCreationDialog() {
    const dialogRef = this.dialog.open(EmployeeCreationDialogComponent, {
      width: '90vw',
      maxWidth: '800px',
    });

    dialogRef.closed.subscribe((result) => {
      if (result) {
        this.loadEmployees();
      }
    });
  }

  showEmployeeDetails(employeePreview: EmployeePreview) {
    this.router.navigate(['/employees', employeePreview.id]);
  }
}
