import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { of } from 'rxjs';
import { ConfirmationService, MessageService } from 'primeng/api';
import { UsersComponent } from './users.component';
import { UserManagementService } from '../../services/user-management.service';
import { AccessGroupService } from '../../services/access-group.service';
import { EmployeeService } from '../../../education/services/employee.service';

describe('UsersComponent', () => {
  let component: UsersComponent;
  let fixture: ComponentFixture<UsersComponent>;
  let userServiceSpy: jasmine.SpyObj<UserManagementService>;
  let accessGroupServiceSpy: jasmine.SpyObj<AccessGroupService>;
  let employeeServiceSpy: jasmine.SpyObj<EmployeeService>;

  beforeEach(async () => {
    userServiceSpy = jasmine.createSpyObj('UserManagementService', ['getAll', 'create', 'update']);
    accessGroupServiceSpy = jasmine.createSpyObj('AccessGroupService', ['getAll', 'create', 'update', 'delete']);
    employeeServiceSpy = jasmine.createSpyObj('EmployeeService', ['getEmployeesPreview']);

    userServiceSpy.getAll.and.returnValue(
      of([
        {
          id: 1,
          username: 'admin',
          active: true,
          accessGroups: [{ id: 1, name: 'ADMIN', description: 'Administrador' }],
          employeeId: 10,
          employeeName: 'Ana Paula',
        },
      ]),
    );
    accessGroupServiceSpy.getAll.and.returnValue(
      of([
        { id: 1, name: 'ADMIN', description: 'Administrador' },
        { id: 2, name: 'ESTUDANTE_ESCRITA', description: 'Permite criar/editar estudantes' },
      ]),
    );
    employeeServiceSpy.getEmployeesPreview.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [UsersComponent],
      providers: [
        provideZonelessChangeDetection(),
        MessageService,
        ConfirmationService,
        { provide: UserManagementService, useValue: userServiceSpy },
        { provide: AccessGroupService, useValue: accessGroupServiceSpy },
        { provide: EmployeeService, useValue: employeeServiceSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(UsersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve criar o componente e carregar usuários e roles', () => {
    expect(component).toBeTruthy();
    expect(component.users().length).toBe(1);
    expect(component.roles().length).toBe(2);
  });

  it('deve alternar entre as abas de usuários e roles', () => {
    component.onTabChange('roles');
    expect(component.activeTab()).toBe('roles');
  });

  it('deve marcar e desmarcar roles no formulário do usuário', () => {
    component.openCreateUserModal();
    component.toggleUserRole(2);
    expect(component.hasRoleSelected(2)).toBeTrue();
    component.toggleUserRole(2);
    expect(component.hasRoleSelected(2)).toBeFalse();
  });
});
