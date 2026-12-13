import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  LucideAngularModule,
  Shield,
  UserPlus,
  Pencil,
  UserCheck,
  UserX,
  Briefcase,
  Mail,
  X,
} from 'lucide-angular';
import { MessageService } from 'primeng/api';
import { PageLayoutComponent } from '../../../../shared/components/page-layout/page-layout.component';
import { TabsComponent } from '../../../../shared/components/tab/tabs.component';
import { CardComponent } from '../../../../shared/components/card/card.component';
import { BadgeComponent } from '../../../../shared/components/badge/badge.component';
import { ButtonDirective } from '../../../../shared/directives/button.directive';
import { Tab } from '../../../../shared/types/tab.type';
import { UserManagementService } from '../../services/user-management.service';
import { AccessGroupService } from '../../services/access-group.service';
import { AccessGroup, SystemUser } from '../../types/user-management.type';
import { EmployeeService } from '../../../education/services/employee.service';
import { EmployeePreview } from '../../../education/types/employee-preview.type';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    LucideAngularModule,
    PageLayoutComponent,
    TabsComponent,
    CardComponent,
    BadgeComponent,
    ButtonDirective,
  ],
  templateUrl: './users.component.html',
})
export class UsersComponent implements OnInit {
  private userService = inject(UserManagementService);
  private accessGroupService = inject(AccessGroupService);
  private employeeService = inject(EmployeeService);
  private messageService = inject(MessageService);

  icons = {
    shield: Shield,
    userPlus: UserPlus,
    pencil: Pencil,
    userCheck: UserCheck,
    userX: UserX,
    briefcase: Briefcase,
    mail: Mail,
    x: X,
  };

  tabs: Tab[] = [
    { id: 'users', label: 'Usuários' },
    { id: 'roles', label: 'Roles (Permissões)' },
  ];
  activeTab = signal<string>('users');

  users = signal<SystemUser[]>([]);
  roles = signal<AccessGroup[]>([]);
  employees = signal<EmployeePreview[]>([]);
  loading = signal<boolean>(false);

  // Modal Usuário
  userModalOpen = signal<boolean>(false);
  editingUser = signal<SystemUser | null>(null);
  userForm = {
    login: '',
    email: '',
    active: true,
    employeeId: null as number | null,
    selectedGroupIds: new Set<number>(),
  };

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.loading.set(true);
    this.userService.getAll().subscribe({
      next: (data) => {
        this.users.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.messageService.add({
          severity: 'error',
          summary: 'Erro',
          detail: 'Não foi possível carregar os usuários.',
        });
      },
    });

    this.accessGroupService.getAll().subscribe({
      next: (data) => this.roles.set(data),
      error: () => {
        this.messageService.add({
          severity: 'error',
          summary: 'Erro',
          detail: 'Não foi possível carregar as roles.',
        });
      },
    });

    this.employeeService.getEmployeesPreview().subscribe({
      next: (data) => this.employees.set(data),
      error: () => {
        // Lista de funcionários é opcional para vínculo
      },
    });
  }

  onTabChange(tabId: string): void {
    this.activeTab.set(tabId);
  }

  openCreateUserModal(): void {
    this.editingUser.set(null);
    this.userForm = {
      login: '',
      email: '',
      active: true,
      employeeId: null,
      selectedGroupIds: new Set<number>(),
    };
    this.userModalOpen.set(true);
  }

  openEditUserModal(user: SystemUser): void {
    this.editingUser.set(user);
    this.userForm = {
      login: user.username,
      email: '',
      active: user.active,
      employeeId: user.employeeId ?? null,
      selectedGroupIds: new Set<number>((user.accessGroups || []).map((g) => g.id)),
    };
    this.userModalOpen.set(true);
  }

  closeUserModal(): void {
    this.userModalOpen.set(false);
  }

  toggleUserRole(roleId: number): void {
    if (this.userForm.selectedGroupIds.has(roleId)) {
      this.userForm.selectedGroupIds.delete(roleId);
    } else {
      this.userForm.selectedGroupIds.add(roleId);
    }
  }

  hasRoleSelected(roleId: number): boolean {
    return this.userForm.selectedGroupIds.has(roleId);
  }

  saveUser(): void {
    const editing = this.editingUser();
    const groupIds = Array.from(this.userForm.selectedGroupIds);

    if (!editing) {
      const login = this.userForm.login.trim();
      const email = this.userForm.email.trim();

      if (!login) {
        this.messageService.add({ severity: 'warn', summary: 'Atenção', detail: 'Informe o login do usuário.' });
        return;
      }
      if (!email || !email.includes('@')) {
        this.messageService.add({
          severity: 'warn',
          summary: 'Atenção',
          detail: 'Informe um e-mail válido para o envio da senha inicial.',
        });
        return;
      }

      this.userService
        .create({
          login,
          email,
          groupIds,
          employeeId: this.userForm.employeeId ? Number(this.userForm.employeeId) : null,
        })
        .subscribe({
          next: () => {
            this.messageService.add({
              severity: 'success',
              summary: 'Sucesso',
              detail: 'Usuário criado e senha inicial enviada para o e-mail informado.',
            });
            this.closeUserModal();
            this.loadAll();
          },
          error: (err) => {
            this.messageService.add({
              severity: 'error',
              summary: 'Erro',
              detail: err?.error?.message || 'Erro ao criar usuário.',
            });
          },
        });
    } else {
      const hadEmployee = editing.employeeId != null;
      const newEmployeeId = this.userForm.employeeId ? Number(this.userForm.employeeId) : null;

      this.userService
        .update(editing.id, {
          active: this.userForm.active,
          groupIds,
          employeeId: newEmployeeId,
          unlinkEmployee: hadEmployee && newEmployeeId === null,
        })
        .subscribe({
          next: () => {
            this.messageService.add({
              severity: 'success',
              summary: 'Sucesso',
              detail: 'Permissões e dados do usuário atualizados com sucesso.',
            });
            this.closeUserModal();
            this.loadAll();
          },
          error: (err) => {
            this.messageService.add({
              severity: 'error',
              summary: 'Erro',
              detail: err?.error?.message || 'Erro ao atualizar usuário.',
            });
          },
        });
    }
  }

  toggleUserActive(user: SystemUser): void {
    const nextState = !user.active;
    this.userService.update(user.id, { active: nextState }).subscribe({
      next: () => {
        this.messageService.add({
          severity: 'success',
          summary: 'Sucesso',
          detail: `Usuário ${nextState ? 'ativado' : 'desativado'} com sucesso.`,
        });
        this.loadAll();
      },
      error: (err) => {
        this.messageService.add({
          severity: 'error',
          summary: 'Erro',
          detail: err?.error?.message || 'Erro ao alterar status do usuário.',
        });
      },
    });
  }
}
