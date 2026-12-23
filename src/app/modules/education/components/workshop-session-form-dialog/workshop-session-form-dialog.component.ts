import { Component, inject, OnInit, signal } from '@angular/core';
import {
  DialogComponent,
  DialogDescriptionComponent,
  DialogHeaderComponent,
  DialogTitleComponent,
} from '../../../../shared/components/dialog/dialog.component';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonDirective } from '../../../../shared/directives/button.directive';
import { WorkshopService } from '../../services/workshop.service';
import { CreateWorkshopSessionDTO } from '../../types/dtos/create-workshop-session.dto';
import { UpdateWorkshopSessionDTO } from '../../types/dtos/update-workshop-session.dto';
import { WorkshopPreview } from '../../types/workshop-preview.type';
import { WorkshopSession } from '../../types/workshop.type';
import { AuthService } from '../../../../core/services/auth.service';
import { ROLES } from '../../../../core/constants/roles';
import { EmployeeService } from '../../services/employee.service';
import { NgSelectComponent } from '@ng-select/ng-select';
import { CommonModule } from '@angular/common';
import { StudentService } from '../../services/student.service';
import { Observable, Subject, of, concat } from 'rxjs';
import { catchError, debounceTime, distinctUntilChanged, finalize, map, switchMap, tap } from 'rxjs/operators';
import { StudentPreview } from '../../types/student-preview.type';
import { Download, FileText, LucideAngularModule, Trash2, Upload, X } from 'lucide-angular';
import { downloadSessionAttendanceList, extractApiErrorMessage } from '../../utils/attendance-list.util';
import { NotificationService } from '../../../../shared/services/notification.service';

const MAX_ATTENDANCE_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
const ALLOWED_ATTENDANCE_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const ALLOWED_ATTENDANCE_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png'];

type SelectedStudent = Pick<StudentPreview, 'id' | 'name'>;

@Component({
  selector: 'app-workshop-session-form-dialog',
  templateUrl: './workshop-session-form-dialog.component.html',
  standalone: true,
  imports: [
    CommonModule,
    DialogHeaderComponent,
    DialogComponent,
    DialogTitleComponent,
    DialogDescriptionComponent,
    ButtonDirective,
    FormsModule,
    ReactiveFormsModule,
    NgSelectComponent,
    LucideAngularModule,
  ],
})
export class WorkshopSessionFormDialogComponent implements OnInit {
  private readonly notification = inject(NotificationService);
  data = inject<{ workshopId?: number; session?: WorkshopSession }>(DIALOG_DATA);
  dialogRef = inject<DialogRef<boolean>>(DialogRef);
  private workshopService = inject(WorkshopService);
  private authService = inject(AuthService);
  private employeeService = inject(EmployeeService);
  private studentService = inject(StudentService);

  icons = {
    trash: Trash2,
    upload: Upload,
    fileText: FileText,
    download: Download,
    x: X,
  };

  sessionForm = new FormGroup({
    workshopId: new FormControl<number | null>(null, [Validators.required]),
    description: new FormControl('', [Validators.required]),
    participants: new FormControl<number[]>([]),
  });

  workshops: WorkshopPreview[] = [];
  currentEducatorId: number | null = null;

  students$!: Observable<StudentPreview[]>;
  studentInput$ = new Subject<string>();
  loadingStudents = signal(false);

  selectedStudents: SelectedStudent[] = [];
  selectedStudentControl = new FormControl(null);

  selectedFile: File | null = null;
  fileError = signal<string | null>(null);
  isSubmitting = signal(false);

  get isEditMode(): boolean {
    return Boolean(this.data?.session);
  }

  ngOnInit() {
    // Carregar oficinas para o select
    this.workshopService.getWorkshopsPreview(0, 100).subscribe((data) => {
      this.workshops = data.content;
      if (this.data?.workshopId) {
        this.sessionForm.patchValue({ workshopId: this.data.workshopId });
        this.sessionForm.get('workshopId')?.disable();
      }
    });

    if (this.data?.session) {
      this.sessionForm.patchValue({
        description: this.data.session.description,
      });

      if (this.data.session.presences?.length) {
        this.selectedStudents = this.data.session.presences.map((presence) => ({
          id: presence.studentId,
          name: presence.studentName,
        }));
        this.updateParticipantsControl();
      }
    }

    // Buscar ID do educador logado (necessário na criação)
    const user = this.authService.getUser();
    if (user) {
      if (user.employeeId != null) {
        this.currentEducatorId = user.employeeId;
      } else if (this.authService.hasRole(ROLES.VISUALIZAR_FUNCIONARIOS)) {
        this.employeeService.getEmployeeByUserId(user.id).subscribe({
          next: (employee) => {
            this.currentEducatorId = employee.id;
          },
          error: (err) => {
            console.error('Erro ao buscar funcionário', err);
          },
        });
      }
    }

    this.loadStudents();

    this.selectedStudentControl.valueChanges.subscribe((student: any) => {
      if (student) {
        this.addStudent(student as StudentPreview);
        this.selectedStudentControl.setValue(null, { emitEvent: false });
      }
    });
  }

  private loadStudents() {
    this.students$ = concat(
      of([]),
      this.studentInput$.pipe(
        distinctUntilChanged(),
        debounceTime(300),
        tap(() => this.loadingStudents.set(true)),
        switchMap((term) => {
          if (!term || term.length < 3) {
            this.loadingStudents.set(false);
            return of([]);
          }
          return this.studentService.searchStudentsPreview({ studentName: term }, 0, 10).pipe(
            map((res) => res.content),
            catchError(() => of([])),
            tap(() => this.loadingStudents.set(false))
          );
        })
      )
    );
  }

  addStudent(student: SelectedStudent) {
    if (!this.selectedStudents.find((s) => s.id === student.id)) {
      this.selectedStudents.push(student);
      this.updateParticipantsControl();
    }
  }

  removeStudent(studentId: number) {
    this.selectedStudents = this.selectedStudents.filter((s) => s.id !== studentId);
    this.updateParticipantsControl();
  }

  private updateParticipantsControl() {
    const ids = this.selectedStudents.map((s) => s.id);
    this.sessionForm.get('participants')?.setValue(ids);
  }

  onFileSelected(event: Event, fileInput: HTMLInputElement) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;

    if (!file) {
      return;
    }

    const lowerName = file.name.toLowerCase();
    const hasAllowedExtension = ALLOWED_ATTENDANCE_EXTENSIONS.some((ext) =>
      lowerName.endsWith(ext)
    );
    const hasAllowedMimeType = file.type
      ? ALLOWED_ATTENDANCE_MIME_TYPES.includes(file.type)
      : true;

    if (!hasAllowedExtension || !hasAllowedMimeType) {
      this.fileError.set('Formato inválido. Selecione um arquivo PDF, JPEG ou PNG.');
      this.selectedFile = null;
      fileInput.value = '';
      return;
    }

    if (file.size > MAX_ATTENDANCE_FILE_SIZE_BYTES) {
      this.fileError.set('O arquivo excede o tamanho máximo permitido de 10MB.');
      this.selectedFile = null;
      fileInput.value = '';
      return;
    }

    this.fileError.set(null);
    this.selectedFile = file;
  }

  removeSelectedFile(fileInput?: HTMLInputElement) {
    this.selectedFile = null;
    this.fileError.set(null);
    if (fileInput) {
      fileInput.value = '';
    }
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024) {
      return `${bytes} B`;
    }
    const kb = bytes / 1024;
    if (kb < 1024) {
      return `${kb.toFixed(1)} KB`;
    }
    return `${(kb / 1024).toFixed(2)} MB`;
  }

  downloadExistingAttendanceList() {
    if (this.data?.session) {
      downloadSessionAttendanceList(this.workshopService, this.data.session, (msg) => this.notification.error(msg));
    }
  }

  onSubmit() {
    if (this.isSubmitting() || !this.sessionForm.valid) {
      return;
    }

    const formValue = this.sessionForm.getRawValue();

    if (this.isEditMode && this.data.session) {
      const sessionId = this.data.session.id;
      const updateDto: UpdateWorkshopSessionDTO = {
        description: formValue.description!,
        studentIds: formValue.participants || [],
      };

      this.isSubmitting.set(true);
      this.workshopService
        .updateSession(sessionId, updateDto)
        .pipe(
          switchMap((updated) =>
            this.selectedFile
              ? this.workshopService.uploadSessionAttendanceList(sessionId, this.selectedFile)
              : of(updated)
          ),
          finalize(() => this.isSubmitting.set(false))
        )
        .subscribe({
          next: () => {
            this.dialogRef.close(true);
          },
          error: (err) => {
            console.error('Erro ao atualizar sessão', err);
            this.notification.error(extractApiErrorMessage(err, 'Erro ao atualizar sessão.'));
          },
        });
      return;
    }

    if (!this.currentEducatorId) {
      this.notification.error('Não foi possível identificar o educador logado.');
      return;
    }

    const createDto: CreateWorkshopSessionDTO = {
      workshopId: formValue.workshopId!,
      description: formValue.description!,
      responsibleEducatorId: this.currentEducatorId,
      studentIds: formValue.participants || [],
    };

    this.isSubmitting.set(true);
    this.workshopService
      .createSession(createDto)
      .pipe(
        switchMap((created) =>
          this.selectedFile
            ? this.workshopService.uploadSessionAttendanceList(created.id, this.selectedFile)
            : of(created)
        ),
        finalize(() => this.isSubmitting.set(false))
      )
      .subscribe({
        next: () => {
          this.dialogRef.close(true);
        },
        error: (err) => {
          console.error('Erro ao criar sessão', err);
          this.notification.error(extractApiErrorMessage(err, 'Erro ao criar sessão.'));
        },
      });
  }

  cancel() {
    this.dialogRef.close(false);
  }
}
