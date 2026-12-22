import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { of } from 'rxjs';
import { MessageService } from 'primeng/api';
import { AuthService } from '../../../../core/services/auth.service';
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
        {
          provide: AuthService,
          useValue: { getUser: () => ({ id: 1, username: 'admin' }), hasAnyRole: () => true },
        },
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

  it('deve proteger conta SYSTEM, impedir auto-desativação e resumir roles', () => {
    const systemUser = { id: 0, username: 'SYSTEM', active: false, accessGroups: [] };
    expect(component.isSystemAccount(systemUser)).toBeTrue();
    component.openEditUserModal(systemUser);
    expect(component.userModalOpen()).toBeFalse();

    const currentUser = {
      id: 1,
      username: 'admin',
      active: true,
      accessGroups: [
        { id: 1, name: 'VISUALIZAR_ALUNOS', description: 'Visualizar alunos' },
        { id: 2, name: 'CRIAR_ALUNOS', description: 'Criar alunos' },
        { id: 3, name: 'EDITAR_ALUNOS', description: 'Editar alunos' },
        { id: 4, name: 'INATIVAR_ALUNOS', description: 'Inativar alunos' },
      ],
    };
    expect(component.isCurrentUser(currentUser)).toBeTrue();
    component.toggleUserActive(currentUser);
    expect(userServiceSpy.update).not.toHaveBeenCalled();

    expect(component.getVisibleRoles(currentUser).length).toBe(3);
    expect(component.getRemainingRolesCount(currentUser)).toBe(1);
    expect(component.formatRoleLabel('VISUALIZAR_ALUNOS')).toBe('Visualizar alunos');
    expect(component.formatRoleLabel('COORDENADOR_PEDAGOGICO')).toBe('Coordenador Pedagógico');
  });

  it('deve expandir e recolher todas as roles ao clicar em Ver mais e Ver menos', () => {
    const userWithManyRoles = {
      id: 42,
      username: 'maria.silva',
      active: true,
      accessGroups: [
        { id: 1, name: 'VISUALIZAR_ALUNOS', description: '' },
        { id: 2, name: 'CRIAR_ALUNOS', description: '' },
        { id: 3, name: 'EDITAR_ALUNOS', description: '' },
        { id: 4, name: 'INATIVAR_ALUNOS', description: '' },
      ],
    };

    userServiceSpy.getAll.and.returnValue(
      of({
        content: [userWithManyRoles],
        page: 0,
        size: 10,
        totalElements: 1,
        totalPages: 1,
      }),
    );

    component.loadAll();
    fixture.detectChanges();

    const rowTextBefore = fixture.nativeElement.textContent as string;
    expect(rowTextBefore).toContain('+1 Ver mais');
    expect(rowTextBefore).not.toContain('Inativar alunos');

    const toggleButton = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((btn) => btn.textContent?.includes('Ver mais'));

    expect(toggleButton).toBeTruthy();
    toggleButton!.click();
    fixture.detectChanges();

    const rowTextExpanded = fixture.nativeElement.textContent as string;
    expect(rowTextExpanded).toContain('Inativar alunos');
    expect(rowTextExpanded).toContain('Ver menos');
    expect(component.isRolesExpanded(42)).toBeTrue();

    const collapseButton = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((btn) => btn.textContent?.includes('Ver menos'));

    expect(collapseButton).toBeTruthy();
    collapseButton!.click();
    fixture.detectChanges();

    expect(component.isRolesExpanded(42)).toBeFalse();
    expect(fixture.nativeElement.textContent).toContain('+1 Ver mais');
    expect(fixture.nativeElement.textContent).not.toContain('Inativar alunos');
  });
});
