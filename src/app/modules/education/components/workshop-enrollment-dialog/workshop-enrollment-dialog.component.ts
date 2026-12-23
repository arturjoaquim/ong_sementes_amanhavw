import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgSelectComponent } from '@ng-select/ng-select';
import { concat, Observable, of, Subject } from 'rxjs';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  finalize,
  map,
  switchMap,
} from 'rxjs/operators';
import {
  DialogComponent,
  DialogDescriptionComponent,
  DialogHeaderComponent,
  DialogTitleComponent,
} from '../../../../shared/components/dialog/dialog.component';
import { ButtonDirective } from '../../../../shared/directives/button.directive';
import { StudentService } from '../../services/student.service';
import { WorkshopService } from '../../services/workshop.service';
import { StudentPreview } from '../../types/student-preview.type';
import { extractApiErrorMessage } from '../../utils/attendance-list.util';

const MIN_STUDENT_SEARCH_LENGTH = 3;
const SEARCH_DEBOUNCE_MS = 300;
const STUDENT_SEARCH_PAGE_SIZE = 10;

export interface WorkshopEnrollmentDialogData {
  workshopId: number;
  enrolledStudentIds?: number[];
}

/**
 * Dialog for enrolling a student in a workshop using debounced typeahead search
 * instead of loading all students into a static select list.
 */
@Component({
  selector: 'app-workshop-enrollment-dialog',
  templateUrl: './workshop-enrollment-dialog.component.html',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    NgSelectComponent,
    DialogComponent,
    DialogHeaderComponent,
    DialogTitleComponent,
    DialogDescriptionComponent,
    ButtonDirective,
  ],
})
export class WorkshopEnrollmentDialogComponent implements OnInit {
  data = inject<WorkshopEnrollmentDialogData>(DIALOG_DATA);
  dialogRef = inject<DialogRef<boolean>>(DialogRef);
  private studentService = inject(StudentService);
  private workshopService = inject(WorkshopService);

  selectedStudentControl = new FormControl<StudentPreview | null>(null, [Validators.required]);
  enrollmentForm = new FormGroup({
    student: this.selectedStudentControl,
  });
  studentInput$ = new Subject<string>();
  students$!: Observable<StudentPreview[]>;

  isLoadingStudents = signal(false);
  isSubmitting = signal(false);
  searchError = signal<string | null>(null);
  submitError = signal<string | null>(null);

  private enrolledStudentIds = new Set<number>();

  ngOnInit(): void {
    this.enrolledStudentIds = new Set(this.data?.enrolledStudentIds ?? []);
    this.students$ = this.createStudentSearchStream();
  }

  onSubmit(): void {
    const selectedStudent = this.selectedStudentControl.value;
    if (this.isSubmitting() || !selectedStudent) {
      return;
    }

    this.isSubmitting.set(true);
    this.submitError.set(null);

    this.workshopService
      .enrollStudent(this.data.workshopId, selectedStudent.id)
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: () => {
          this.dialogRef.close(true);
        },
        error: (err) => {
          console.error('Erro ao matricular aluno', err);
          this.submitError.set(extractApiErrorMessage(err, 'Erro ao matricular aluno.'));
        },
      });
  }

  cancel(): void {
    this.dialogRef.close(false);
  }

  private createStudentSearchStream(): Observable<StudentPreview[]> {
    return concat(
      of([]),
      this.studentInput$.pipe(
        map((term) => term?.trim() ?? ''),
        distinctUntilChanged(),
        debounceTime(SEARCH_DEBOUNCE_MS),
        switchMap((term) => this.searchStudentsByName(term))
      )
    );
  }

  private searchStudentsByName(term: string): Observable<StudentPreview[]> {
    if (term.length < MIN_STUDENT_SEARCH_LENGTH) {
      this.isLoadingStudents.set(false);
      this.searchError.set(null);
      return of([]);
    }

    this.isLoadingStudents.set(true);
    this.searchError.set(null);

    return this.studentService
      .searchStudentsPreview({ studentName: term }, 0, STUDENT_SEARCH_PAGE_SIZE)
      .pipe(
        map((res) =>
          res.content.filter((student) => !this.enrolledStudentIds.has(student.id))
        ),
        catchError((err) => {
          console.error('Erro ao buscar estudantes', err);
          this.searchError.set('Erro ao buscar estudantes. Tente novamente.');
          return of([]);
        }),
        finalize(() => {
          this.isLoadingStudents.set(false);
        })
      );
  }
}
