import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { EmployeeDetailComponent } from './employee-detail.component';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { EmployeeService } from '../../services/employee.service';
import { PersonDocumentService } from '../../services/person-document.service';
import { UserManagementService } from '../../../admin/services/user-management.service';
import { AuthService } from '../../../../core/services/auth.service';
import { Dialog } from '@angular/cdk/dialog';
import { of } from 'rxjs';
import { EmployeeResponseDTO } from '../../types/dtos/employee-response.dto';

describe('EmployeeDetailComponent', () => {
  let component: EmployeeDetailComponent;
  let fixture: ComponentFixture<EmployeeDetailComponent>;
  let mockEmployeeService: jasmine.SpyObj<EmployeeService>;
  let mockPersonDocumentService: jasmine.SpyObj<PersonDocumentService>;
  let mockUserService: jasmine.SpyObj<UserManagementService>;
  let mockAuthService: jasmine.SpyObj<AuthService>;
  let mockDialog: jasmine.SpyObj<Dialog>;

  const dummyEmployee: EmployeeResponseDTO = {
    id: 5,
    positionId: 1,
    systemUserId: 2,
    person: {
      id: 50,
      personName: 'Mariana Souza',
      birthDate: new Date('1990-01-01'),
      motherName: 'Ana Souza',
      fatherName: 'José Souza',
      naturalnessId: 1,
      raceId: 1,
      sexId: 2,
      education: {
        educationLevelId: 4,
        institution: 'Universidade',
        periodId: 1,
        educationStatusId: 1,
      },
      address: {
        street: 'Rua das Flores',
        streetNumber: '123',
        complement: 'Apto 1',
        neighborhood: 'Centro',
        city: 'São Paulo',
        ufId: 25,
        cep: '01001-000',
      },
      contact: {
        email: 'mariana@email.com',
        telephone: '1133334444',
        mobilePhone: '11999998888',
        hasWhatsApp: true,
      },
      documents: [],
    },
  };

  beforeEach(async () => {
    mockEmployeeService = jasmine.createSpyObj('EmployeeService', ['getEmployeeById', 'updateEmployee']);
    mockEmployeeService.getEmployeeById.and.returnValue(of(dummyEmployee));
    mockEmployeeService.updateEmployee.and.returnValue(of({ ...dummyEmployee, systemUserId: 7 }));
    mockPersonDocumentService = jasmine.createSpyObj('PersonDocumentService', [
      'getDocuments',
      'createDocument',
      'updateDocument',
      'deleteDocument',
    ]);
    mockPersonDocumentService.getDocuments.and.returnValue(of([]));
    mockPersonDocumentService.createDocument.and.returnValue(of(undefined));
    mockUserService = jasmine.createSpyObj('UserManagementService', ['getAll']);
    mockUserService.getAll.and.returnValue(
      of({
        content: [
          { id: 2, username: 'mariana', active: true, accessGroups: [], employeeId: 5 },
          { id: 7, username: 'novo-usuario', active: true, accessGroups: [], employeeId: null },
          { id: 8, username: 'ocupado', active: true, accessGroups: [], employeeId: 99 },
        ],
        page: 0,
        size: 100,
        totalElements: 3,
        totalPages: 1,
        last: true,
      }),
    );
    mockAuthService = jasmine.createSpyObj('AuthService', ['hasAnyRole']);
    mockAuthService.hasAnyRole.and.returnValue(true);
    mockDialog = jasmine.createSpyObj('Dialog', ['open']);

    await TestBed.configureTestingModule({
      imports: [EmployeeDetailComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: {
                get: (key: string) => (key === 'id' ? '5' : null),
              },
            },
          },
        },
        { provide: EmployeeService, useValue: mockEmployeeService },
        { provide: PersonDocumentService, useValue: mockPersonDocumentService },
        { provide: UserManagementService, useValue: mockUserService },
        { provide: AuthService, useValue: mockAuthService },
        { provide: Dialog, useValue: mockDialog },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(EmployeeDetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve criar o componente', () => {
    expect(component).toBeTruthy();
  });

  it('deve carregar dados do funcionário da rota', () => {
    expect(mockEmployeeService.getEmployeeById).toHaveBeenCalledWith(5);
    expect(component.employee()?.person.personName).toBe('Mariana Souza');
    expect(component.linkedUsername).toBe('mariana');
    expect(component.fullAddress).toContain('Rua das Flores, 123');
  });

  it('deve permitir editar o vínculo com usuário do sistema nos dados pessoais', () => {
    spyOn(window, 'alert');
    mockDialog.open.and.returnValue({
      closed: of({
        name: 'Mariana Souza',
        birthDate: '1990-01-01',
        positionId: 1,
        systemUserId: 7,
        motherName: 'Ana Souza',
        fatherName: 'José Souza',
      }),
    } as any);

    component.editData('personal');

    expect(mockDialog.open).toHaveBeenCalled();
    const dialogData = mockDialog.open.calls.mostRecent().args[1]?.data as any;
    const userField = dialogData.formConfig.find((f: any) => f.name === 'systemUserId');
    expect(userField.options.map((o: any) => o.value)).toEqual([2, 7]);
    expect(mockEmployeeService.updateEmployee).toHaveBeenCalledWith(
      5,
      jasmine.objectContaining({ systemUserId: 7 }),
    );
  });

  it('deve permitir editar documentos do funcionário', () => {
    mockDialog.open.and.returnValue({
      closed: of({ cpf: '12345678900', rg: '', nis: '', birthCertificateNumber: '' }),
    } as any);

    component.editData('documents');

    expect(mockPersonDocumentService.getDocuments).toHaveBeenCalledWith(50);
    expect(mockPersonDocumentService.createDocument).toHaveBeenCalledWith(
      50,
      jasmine.objectContaining({ documentTypeId: 1, number: '12345678900' }),
    );
  });
});
