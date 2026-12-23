import { Component, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged, map } from 'rxjs/operators';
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
import { ConfirmationService, MessageService } from 'primeng/api';
import { tap, catchError, EMPTY } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { ROLES } from '../../../../core/constants/roles';
import { PageLayoutComponent } from '../../../../shared/components/page-layout/page-layout.component';
import { TabsComponent } from '../../../../shared/components/tab/tabs.component';
import { CardComponent } from '../../../../shared/components/card/card.component';
import { BadgeComponent } from '../../../../shared/components/badge/badge.component';
import { PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import { ButtonDirective } from '../../../../shared/directives/button.directive';
import { Tab } from '../../../../shared/types/tab.type';
import { createPaginationState } from '../../../../shared/utils/pagination-state';
import { UserManagementService } from '../../services/user-management.service';
import { AccessGroupService } from '../../services/access-group.service';
import { AccessGroup, SystemUser } from '../../types/user-management.type';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    LucideAngularModule,
    PageLayoutComponent,
    TabsComponent,
    CardComponent,
    BadgeComponent,
    PaginationComponent,
    ButtonDirective,
  ],
  templateUrl: './users.component.html',
})
export class UsersComponent implements OnInit {
  private userService = inject(UserManagementService);
  private accessGroupService = inject(AccessGroupService);
  private messageService = inject(MessageService);
  private confirmationService = inject(ConfirmationService, { optional: true });
  private authService = inject(AuthService);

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
  userSearchControl = new FormControl('');
  private readonly userSearchTerm = signal('');

  constructor() {
    this.userSearchControl.valueChanges
      .pipe(
        map((v) => (v ?? '').trim()),
        debounceTime(350),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((term) => {
        if (term.length === 0 || term.length >= 2) {
          this.userSearchTerm.set(term);
          this.usersPagination.loadPage(0);
        }
      });
  }

  readonly usersPagination = createPaginationState<SystemUser>({
    fetcher: (page, size) =>
      this.userService.getAll(page, size, this.userSearchTerm()).pipe(
        tap(() => this.loading.set(false)),
        catchError(() => {
          this.loading.set(false);
          this.messageService.add({
            severity: 'error',
            summary: 'Erro',
            detail: 'Não foi possível carregar os usuários.',
          });
          return EMPTY;
        }),
      ),
  });
  readonly rolesPagination = createPaginationState<AccessGroup>({
    fetcher: (page, size) =>
      this.accessGroupService.getAll(page, size).pipe(
        catchError(() => {
          this.messageService.add({
            severity: 'error',
            summary: 'Erro',
            detail: 'Não foi possível carregar as roles.',
          });
          return EMPTY;
        }),
      ),
  });
  private readonly maxVisibleRoles = 3;

  availableRoles = signal<AccessGroup[]>([]);
  loading = signal<boolean>(false);
  expandedRolesUserIds = signal<Set<number>>(new Set<number>());

  // Modal Usuário
  userModalOpen = signal<boolean>(false);
  editingUser = signal<SystemUser | null>(null);
  userForm = {
    login: '',
    email: '',
    active: true,
    selectedGroupIds: new Set<number>(),
  };

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.loading.set(true);
    this.usersPagination.loadPage(0);
    this.rolesPagination.loadPage(0);

    this.accessGroupService.getAll(0, 100).subscribe({
      next: (data) => this.availableRoles.set(data.content),
      error: () => {
        this.messageService.add({
          severity: 'error',
          summary: 'Erro',
          detail: 'Não foi possível carregar as roles.',
        });
      },
    });
  }

  onTabChange(tabId: string): void {
    this.activeTab.set(tabId);
  }

  openCreateUserModal(): void {
    if (!this.canManageUsers) {
      return;
    }
    this.editingUser.set(null);
    this.userForm = {
      login: '',
      email: '',
      active: true,
      selectedGroupIds: new Set<number>(),
    };
    this.userModalOpen.set(true);
  }

  isSystemAccount(user: SystemUser): boolean {
    return user.username.trim().toUpperCase() === 'SYSTEM';
  }

  isCurrentUser(user: SystemUser): boolean {
    const current = this.authService.getUser();
    if (!current) return false;
    return current.id === user.id || current.username === user.username;
  }

  isRolesExpanded(userId: number): boolean {
    return this.expandedRolesUserIds().has(userId);
  }

  toggleRolesExpanded(userId: number): void {
    this.expandedRolesUserIds.update((current) => {
      const next = new Set(current);
      if (next.has(userId)) {
        next.delete(userId);
      } else {
        next.add(userId);
      }
      return next;
    });
  }

  getVisibleRoles(user: SystemUser): AccessGroup[] {
    const groups = user.accessGroups || [];
    if (this.isRolesExpanded(user.id)) {
      return groups;
    }
    const adminGroup = groups.find((g) => g.name.toUpperCase() === 'ADMIN');
    if (adminGroup) {
      return [adminGroup];
    }
    return groups.slice(0, this.maxVisibleRoles);
  }

  getRemainingRolesCount(user: SystemUser): number {
    const groups = user.accessGroups || [];
    if (this.isRolesExpanded(user.id)) {
      return 0;
    }
    if (groups.some((g) => g.name.toUpperCase() === 'ADMIN')) {
      return 0;
    }
    return Math.max(0, groups.length - this.maxVisibleRoles);
  }

  hasExpandableRoles(user: SystemUser): boolean {
    return this.getRemainingRolesCount(user) > 0 || this.isRolesExpanded(user.id);
  }

  private static readonly ROLE_LABELS: Record<string, string> = {
    ADMIN: 'Administrador',
    GESTOR: 'Gestor',
    COORDENADOR_PEDAGOGICO: 'Coordenador Pedagógico',
    PROFESSOR: 'Professor',
    ANALISTA_PLANEJAMENTO: 'Analista de Planejamento',
    SECRETARIA: 'Secretaria',
  };

  get canManageUsers(): boolean {
    return this.authService.hasAnyRole(ROLES.GERENCIAR_USUARIOS);
  }

  formatRoleLabel(roleName: string): string {
    const upper = roleName.toUpperCase();
    if (UsersComponent.ROLE_LABELS[upper]) {
      return UsersComponent.ROLE_LABELS[upper];
    }
    const lower = roleName.toLowerCase().replace(/_/g, ' ');
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  }

  openEditUserModal(user: SystemUser): void {
    if (!this.canManageUsers || this.isSystemAccount(user)) {
      return;
    }
    this.editingUser.set(user);
    this.userForm = {
      login: user.username,
      email: '',
      active: user.active,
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
      this.userService
        .update(editing.id, {
          active: this.userForm.active,
          groupIds,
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
    if (!this.canManageUsers || this.isSystemAccount(user) || this.isCurrentUser(user)) {
      return;
    }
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

  sendNewPassword(user: SystemUser): void {
    const executeReset = () => {
      this.userService.resetPasswordByAdmin(user.id).subscribe({
        next: (res) => {
          this.messageService.add({
            severity: 'success',
            summary: 'Sucesso',
            detail: res?.message || `Nova senha enviada por e-mail para ${user.username}.`,
          });
        },
        error: (err) => {
          this.messageService.add({
            severity: 'error',
            summary: 'Erro',
            detail: err?.error?.message || 'Não foi possível enviar a nova senha por e-mail.',
          });
        },
      });
    };

    if (this.confirmationService) {
      this.confirmationService.confirm({
        header: 'Enviar nova senha',
        message: `Gerar uma nova senha aleatória e enviar por e-mail para o usuário "${user.username}"?`,
        acceptLabel: 'Enviar',
        rejectLabel: 'Cancelar',
        accept: executeReset,
      });
      return;
    }

    executeReset();
  }
}
