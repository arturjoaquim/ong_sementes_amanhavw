import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { of, throwError } from 'rxjs';
import { WorkshopEnrollmentDialogComponent } from './workshop-enrollment-dialog.component';
import { StudentService } from '../../services/student.service';
import { WorkshopService } from '../../services/workshop.service';
import { StudentPreview } from '../../types/student-preview.type';
import { PagedResponse } from '../../../../shared/types/paged-response.type';

function makeStudent(id: number, name: string): StudentPreview {
  return {
    id,
    avatar: '',
    name,
    guardian: 'Responsável',
    guardianPhone: '11999999999',
    status: 'active',
    attendance: 100,
    grade: '5º Ano',
    age: 10,
  };
}

function makePagedStudents(content: StudentPreview[]): PagedResponse<StudentPreview> {
  return {
    content,
    page: 0,
    size: 10,
    totalElements: content.length,
    totalPages: 1,
  };
}

describe('WorkshopEnrollmentDialogComponent', () => {
  let component: WorkshopEnrollmentDialogComponent;
  let fixture: ComponentFixture<WorkshopEnrollmentDialogComponent>;
  let mockStudentService: jasmine.SpyObj<StudentService>;
  let mockWorkshopService: jasmine.SpyObj<WorkshopService>;
  let mockDialogRef: jasmine.SpyObj<DialogRef<boolean>>;

  beforeEach(async () => {
    mockStudentService = jasmine.createSpyObj('StudentService', ['searchStudentsPreview']);
    mockWorkshopService = jasmine.createSpyObj('WorkshopService', ['enrollStudent']);
    mockDialogRef = jasmine.createSpyObj('DialogRef', ['close']);

    await TestBed.configureTestingModule({
      imports: [WorkshopEnrollmentDialogComponent],
      providers: [
        provideZonelessChangeDetection(),
        {
          provide: DIALOG_DATA,
          useValue: { workshopId: 10, enrolledStudentIds: [2] },
        },
        { provide: DialogRef, useValue: mockDialogRef },
        { provide: StudentService, useValue: mockStudentService },
        { provide: WorkshopService, useValue: mockWorkshopService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(WorkshopEnrollmentDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve criar o componente', () => {
    expect(component).toBeTruthy();
  });

  it('não deve buscar estudantes quando o termo tiver menos de 3 caracteres', fakeAsync(() => {
    const emitted: StudentPreview[][] = [];
    const sub = component.students$.subscribe((list) => emitted.push(list));

    component.studentInput$.next('An');
    tick(350);

    expect(mockStudentService.searchStudentsPreview).not.toHaveBeenCalled();
    expect(emitted[emitted.length - 1]).toEqual([]);
    sub.unsubscribe();
  }));

  it('deve buscar estudantes com debounce e filtrar alunos já matriculados', fakeAsync(() => {
    const student1 = makeStudent(1, 'Ana Clara');
    const student2 = makeStudent(2, 'Ana Beatriz');
    mockStudentService.searchStudentsPreview.and.returnValue(
      of(makePagedStudents([student1, student2]))
    );

    const emitted: StudentPreview[][] = [];
    const sub = component.students$.subscribe((list) => emitted.push(list));

    component.studentInput$.next('Ana');
    tick(300);

    expect(mockStudentService.searchStudentsPreview).toHaveBeenCalledWith(
      { studentName: 'Ana' },
      0,
      10
    );
    expect(emitted[emitted.length - 1]).toEqual([student1]);
    expect(component.isLoadingStudents()).toBeFalse();
    sub.unsubscribe();
  }));

  it('deve tratar erro na busca de estudantes e limpar loading', fakeAsync(() => {
    mockStudentService.searchStudentsPreview.and.returnValue(
      throwError(() => new Error('Network error'))
    );

    const emitted: StudentPreview[][] = [];
    const sub = component.students$.subscribe((list) => emitted.push(list));

    component.studentInput$.next('Carlos');
    tick(300);

    expect(component.searchError()).toBe('Erro ao buscar estudantes. Tente novamente.');
    expect(component.isLoadingStudents()).toBeFalse();
    expect(emitted[emitted.length - 1]).toEqual([]);
    sub.unsubscribe();
  }));

  it('deve matricular o estudante selecionado e fechar o diálogo com true', () => {
    const student = makeStudent(5, 'Lucas Silva');
    mockWorkshopService.enrollStudent.and.returnValue(of(void 0));

    component.selectedStudentControl.setValue(student);
    component.onSubmit();

    expect(mockWorkshopService.enrollStudent).toHaveBeenCalledWith(10, 5);
    expect(mockDialogRef.close).toHaveBeenCalledWith(true);
    expect(component.isSubmitting()).toBeFalse();
  });

  it('deve exibir mensagem de erro se a matrícula falhar', () => {
    const student = makeStudent(5, 'Lucas Silva');
    mockWorkshopService.enrollStudent.and.returnValue(
      throwError(() => ({ status: 400, error: { message: 'Aluno já matriculado na oficina.' } }))
    );

    component.selectedStudentControl.setValue(student);
    component.onSubmit();

    expect(component.submitError()).toBe('Aluno já matriculado na oficina.');
    expect(mockDialogRef.close).not.toHaveBeenCalled();
    expect(component.isSubmitting()).toBeFalse();

    fixture.detectChanges();
    const alertEl = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement | null;
    expect(alertEl?.textContent).toContain('Aluno já matriculado na oficina.');
    const submitBtn = fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement;
    expect(submitBtn.disabled).toBeFalse();
    expect(submitBtn.textContent?.trim()).toBe('Matricular');
  });

  it('deve fechar o diálogo com false ao cancelar', () => {
    component.cancel();
    expect(mockDialogRef.close).toHaveBeenCalledWith(false);
  });

  it('deve chamar enrollStudent ao clicar no botão Matricular no DOM sem submit nativo', () => {
    const student = makeStudent(7, 'Pedro Santos');
    mockWorkshopService.enrollStudent.and.returnValue(of(void 0));

    component.selectedStudentControl.setValue(student);
    fixture.detectChanges();

    const submitBtn = fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement;
    expect(submitBtn.disabled).toBeFalse();
    submitBtn.click();

    expect(mockWorkshopService.enrollStudent).toHaveBeenCalledWith(10, 7);
    expect(mockDialogRef.close).toHaveBeenCalledWith(true);
  });
});
