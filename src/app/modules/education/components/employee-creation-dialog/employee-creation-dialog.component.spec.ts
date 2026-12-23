import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { DialogRef } from '@angular/cdk/dialog';
import { of, throwError } from 'rxjs';
import { EmployeeCreationDialogComponent } from './employee-creation-dialog.component';
import { EmployeeService } from '../../services/employee.service';
import { UserManagementService } from '../../../admin/services/user-management.service';
import { LookupService } from '../../../../shared/services/lookup.service';

describe('EmployeeCreationDialogComponent', () => {
  let component: EmployeeCreationDialogComponent;
  let fixture: ComponentFixture<EmployeeCreationDialogComponent>;
  let mockEmployeeService: jasmine.SpyObj<EmployeeService>;
  let mockUserService: jasmine.SpyObj<UserManagementService>;
  let mockDialogRef: jasmine.SpyObj<DialogRef<boolean>>;

  beforeEach(async () => {
    mockEmployeeService = jasmine.createSpyObj('EmployeeService', ['createEmployee']);
    mockUserService = jasmine.createSpyObj('UserManagementService', ['getAll']);
    mockDialogRef = jasmine.createSpyObj('DialogRef', ['close']);

    mockUserService.getAll.and.returnValue(
      of({
        content: [
          { id: 10, username: 'livre', active: true, accessGroups: [], employeeId: null },
          { id: 11, username: 'ocupado', active: true, accessGroups: [], employeeId: 5 },
          { id: 12, username: 'inativo', active: false, accessGroups: [], employeeId: null },
        ],
        page: 0,
        size: 100,
        totalElements: 3,
        totalPages: 1,
        last: true,
      }),
    );

    await TestBed.configureTestingModule({
      imports: [EmployeeCreationDialogComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: EmployeeService, useValue: mockEmployeeService },
        { provide: UserManagementService, useValue: mockUserService },
        {
          provide: LookupService,
          useValue: {
            getLookupAsList: jasmine
              .createSpy('getLookupAsList')
              .and.returnValue(of([{ id: 25, name: 'São Paulo', description: 'SP' }])),
          },
        },
        { provide: DialogRef, useValue: mockDialogRef },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(EmployeeCreationDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve filtrar apenas usuarios ativos sem vinculo com funcionario', () => {
    expect(component.usersOptions.map((u) => u.id)).toEqual([10]);
  });

  it('deve bloquear avanco de etapa quando campos obrigatorios estiverem vazios', () => {
    expect(component.activeTab).toBe('personal');
    component.nextStep();
    expect(component.activeTab).toBe('personal');
    expect(component.stepValidationErrors.length).toBeGreaterThan(0);
  });

  it('deve validar CPF invalido na etapa de documentos', () => {
    const docs = component.employeeForm.get('documents') as any;
    docs.at(0).get('documentNumber').setValue('111.111.111-11');
    docs.at(0).get('documentNumber').markAsTouched();
    expect(component.getDocumentError(0)).toBe('CPF inválido.');
  });

  it('deve exibir erro estruturado da API via parseApiError em vez de alert', () => {
    component.employeeForm.patchValue({
      personal: {
        name: 'Maria Silva',
        birthDate: '1990-05-10',
        positionId: 1,
        systemUserId: 10,
        sexId: 2,
        raceId: 1,
        naturalnessId: null,
        motherName: '',
        fatherName: '',
      },
      address: {
        zipCode: '01001-000',
        street: 'Praça da Sé',
        number: '10',
        complement: '',
        neighborhood: 'Sé',
        city: 'São Paulo',
        state: 25,
      },
      contact: {
        email: 'maria@ong.org',
        phone: '(11) 3333-4444',
        mobilePhone: '(11) 99999-8888',
        hasWhatsApp: true,
      },
      documents: [
        { documentTypeId: 1, documentNumber: '529.982.247-25' },
        { documentTypeId: 2, documentNumber: '123456789' },
      ],
    });

    mockEmployeeService.createEmployee.and.returnValue(
      throwError(() => ({ status: 409, error: { message: 'Usuário já vinculado.' } })),
    );

    component.onSubmit();

    expect(component.apiErrorMessage()).toBe('Usuário já vinculado.');
    expect(component.isSubmitting()).toBeFalse();
    expect(mockDialogRef.close).not.toHaveBeenCalled();

    fixture.detectChanges();
    const alertEl = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement | null;
    expect(alertEl?.textContent).toContain('Usuário já vinculado.');
    const submitBtn = fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement;
    expect(submitBtn.disabled).toBeFalse();
    expect(submitBtn.textContent?.trim()).toBe('Criar Funcionário');
  });
});
