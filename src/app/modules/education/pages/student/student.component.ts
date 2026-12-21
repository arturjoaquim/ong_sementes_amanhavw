import { Component, inject, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { LucideAngularModule, UserPlus, Users } from 'lucide-angular';
import { StudentSearchComponent } from '../../components/student-search/student-search.component';
import { StudentListComponent } from '../../components/student-list/student-list.component';
import { Student } from '../../types/student.type';
import { Dialog } from '@angular/cdk/dialog';
import { StudentService } from '../../services/student.service';
import { StudentPreview } from '../../types/student-preview.type';
import { ButtonDirective } from '../../../../shared/directives/button.directive';
import { StudentCreationDialogComponent } from '../../components/student-creation-dialog/student-creation-dialog.component';
import { PageLayoutComponent } from '../../../../shared/components/page-layout/page-layout.component';
import { createPaginationState } from '../../../../shared/utils/pagination-state';
import { AuthService } from '../../../../core/services/auth.service';
import { ROLES } from '../../../../core/constants/roles';

@Component({
  selector: 'app-student',
  templateUrl: './student.component.html',
  imports: [
    LucideAngularModule,
    StudentSearchComponent,
    StudentListComponent,
    ButtonDirective,
    PageLayoutComponent,
  ],
  standalone: true,
})
export class StudentComponent {
  icons = {
    users: Users,
    userPlus: UserPlus,
  };

  dialog = inject(Dialog);
  router = inject(Router);
  studentService = inject(StudentService);
  private authService = inject(AuthService);

  get canCreateStudent(): boolean {
    return this.authService.hasAnyRole(ROLES.CRIAR_ALUNOS);
  }

  get canManageStudents(): boolean {
    return this.authService.hasAnyRole(
      ROLES.CRIAR_ALUNOS,
      ROLES.EDITAR_ALUNOS,
      ROLES.INATIVAR_ALUNOS,
    );
  }

  searchComponent = viewChild(StudentSearchComponent);
  readonly pagination = createPaginationState<StudentPreview>({
    onPageChange: (page, size) => this.searchComponent()?.loadPage(page, size),
  });

  showStudentDetails(studentPreview: StudentPreview) {
    this.router.navigate(['/students', studentPreview.id]);
  }

  handleCreateStudent(student: Student | undefined) {
    const dialogRef = this.dialog.open<boolean>(StudentCreationDialogComponent, {
      data: { student },
      width: '90vw',
      maxWidth: '800px',
    });

    dialogRef.closed.subscribe((result) => {
      if (result) {
        this.searchComponent()?.search();
      }
    });
  }
}
