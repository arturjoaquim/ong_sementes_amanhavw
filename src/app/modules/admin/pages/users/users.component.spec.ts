import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { of } from 'rxjs';
import { MessageService } from 'primeng/api';
import { UsersComponent } from './users.component';
import { UserManagementService } from '../../services/user-management.service';
import { AccessGroupService } from '../../services/access-group.service';

describe('UsersComponent', () => {
  let component: UsersComponent;
  let fixture: ComponentFixture<UsersComponent>;
  let userServiceSpy: jasmine.SpyObj<UserManagementService>;
  let accessGroupServiceSpy: jasmine.SpyObj<AccessGroupService>;

  beforeEach(async () => {
    userServiceSpy = jasmine.createSpyObj('UserManagementService', ['getAll', 'create', 'update']);
    accessGroupServiceSpy = jasmine.createSpyObj('AccessGroupService', ['getAll']);

    userServiceSpy.getAll.and.returnValue(
      of({
        content: [
          {
            id: 1,
            username: 'admin',
            active: true,
            accessGroups: [{ id: 1, name: 'ADMIN', description: 'Administrador' }],
            employeeId: 10,
            employeeName: 'Ana Paula',
          },
        ],
        page: 0,
        size: 10,
        totalElements: 1,
        totalPages: 1,
      }),
    );
    accessGroupServiceSpy.getAll.and.returnValue(
      of({
        content: [
          { id: 1, name: 'ADMIN', description: 'Administrador' },
          { id: 2, name: 'ESTUDANTE_ESCRITA', description: 'Permite criar/editar estudantes' },
        ],
        page: 0,
        size: 10,
        totalElements: 2,
        totalPages: 1,
      }),
    );

    await TestBed.configureTestingModule({
      imports: [UsersComponent],
      providers: [
        provideZonelessChangeDetection(),
        MessageService,
        { provide: UserManagementService, useValue: userServiceSpy },
        { provide: AccessGroupService, useValue: accessGroupServiceSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(UsersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve criar o componente e carregar usuários e roles', () => {
    expect(component).toBeTruthy();
    expect(component.usersPagination.items().length).toBe(1);
    expect(component.rolesPagination.items().length).toBe(2);
    expect(component.availableRoles().length).toBe(2);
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
