import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Dialog, DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { of, throwError } from 'rxjs';
import { StudentCreationDialogComponent } from './student-creation-dialog.component';
import { StudentService } from '../../services/student.service';
import { GuardianService } from '../../services/guardian.service';
import { LookupService } from '../../../../shared/services/lookup.service';

describe('StudentCreationDialogComponent', () => {
  let component: StudentCreationDialogComponent;
  let fixture: ComponentFixture<StudentCreationDialogComponent>;
  let createStudentSpy: jasmine.Spy;

  beforeEach(async () => {
    createStudentSpy = jasmine.createSpy('createStudent').and.returnValue(of({}));
    await TestBed.configureTestingModule({
      imports: [StudentCreationDialogComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: DIALOG_DATA, useValue: {} },
        { provide: DialogRef, useValue: { close: jasmine.createSpy('close') } },
        { provide: Dialog, useValue: { open: jasmine.createSpy('open') } },
        {
          provide: StudentService,
          useValue: { createStudent: createStudentSpy },
        },
        {
          provide: GuardianService,
          useValue: { buildCreateGuardianDto: jasmine.createSpy('buildCreateGuardianDto') },
        },
        {
          provide: LookupService,
          useValue: {
            getLookupAsList: jasmine
              .createSpy('getLookupAsList')
              .and.returnValue(of([{ id: 25, name: 'São Paulo', description: 'SP' }])),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(StudentCreationDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve validar todos os campos obrigatórios da aba personal sem exigir dados acadêmicos', () => {
    expect(component.validateStep('personal')).toBeFalse();

    component.studentForm.get('personData')?.patchValue({
      name: 'João Silva',
      birthDate: '2015-05-10',
      sexId: 1,
      raceId: 1,
      address: {
        zipCode: '01001-000',
        street: 'Rua A',
        number: '100',
        complement: '',
        neighborhood: 'Centro',
        city: 'São Paulo',
        state: 25,
      },
      documents: [
        { documentTypeId: 1, documentNumber: '529.982.247-25' },
        { documentTypeId: 2, documentNumber: '12.345.678-9' },
      ],
    } as any);

    expect(component.validateStep('personal')).toBeTrue();
  });

  it('deve exigir origem, período e nome do acompanhante na aba subscribe', () => {
    expect(component.validateStep('subscribe')).toBeFalse();

    component.studentForm.get('enrollmentData')?.patchValue({
      enrollmentDate: '2026-02-01',
      periodId: 1,
      enrollmentOrigin: '1',
      accompaniedStatus: true,
      transportGuardianName: 'Maria Silva',
    });

    expect(component.validateStep('subscribe')).toBeTrue();
  });

  it('deve exigir instituição, ano letivo, período e status na aba academic', () => {
    expect(component.validateStep('academic')).toBeFalse();

    component.studentForm.get('personData.education')?.patchValue({
      institutionName: 'E.E. Modelo',
      studyLevelId: 5,
      academicPeriodId: 1,
      educationStatusId: 1,
    });

    expect(component.validateStep('academic')).toBeTrue();
  });

  it('deve reabilitar botão e exibir banner de erro no DOM quando createStudent falhar em modo zoneless', () => {
    component.studentForm.get('personData')?.patchValue({
      name: 'João Silva',
      birthDate: '2015-05-10',
      sexId: 1,
      raceId: 1,
      address: {
        zipCode: '01001-000',
        street: 'Rua A',
        number: '100',
        complement: '',
        neighborhood: 'Centro',
        city: 'São Paulo',
        state: 'São Paulo',
      },
      documents: [
        { documentTypeId: 1, documentNumber: '529.982.247-25' },
        { documentTypeId: 2, documentNumber: '12.345.678-9' },
      ],
      education: {
        institutionName: 'E.E. Modelo',
        studyLevelId: 5,
        academicPeriodId: 1,
        educationStatusId: 1,
      },
    } as any);
    component.studentForm.get('enrollmentData')?.patchValue({
      enrollmentDate: '2026-02-01',
      periodId: 1,
      enrollmentOrigin: '1',
      accompaniedStatus: true,
      transportGuardianName: 'Maria Silva',
    });

    createStudentSpy.and.returnValue(
      throwError(() => ({
        status: 409,
        error: { message: 'Conflito de dados: já existe um registro com os mesmos dados únicos.' },
      })),
    );

    component.onSubmit();

    expect(component.isSubmitting()).toBeFalse();
    expect(component.apiErrorMessage()).toContain('Conflito de dados');

    fixture.detectChanges();
    const alertEl = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement | null;
    expect(alertEl?.textContent).toContain('Conflito de dados');
    const submitBtn = fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement;
    expect(submitBtn.disabled).toBeFalse();
    expect(submitBtn.textContent?.trim()).toBe('Criar Estudante');
  });
});
