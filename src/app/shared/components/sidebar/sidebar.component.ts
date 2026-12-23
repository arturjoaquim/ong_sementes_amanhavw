import { Component, computed, inject, input, output } from '@angular/core';
import {
  LayoutDashboard,
  Users,
  Calendar,
  Briefcase,
  FileText,
  Shield,
  X,
  LucideAngularModule,
} from 'lucide-angular';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';
import { ROLES } from '../../../core/constants/roles';

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  standalone: true,
  imports: [LucideAngularModule, RouterModule, CommonModule],
})
export class SidebarComponent {
  private authService = inject(AuthService);

  readonly isOpen = input<boolean>(false);
  readonly closeMenu = output<void>();
  readonly closeIcon = X;

  private readonly allMenuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, route: '/dashboard', requiredRoles: [ROLES.VISUALIZAR_DASHBOARD] },
    { id: 'students', label: 'Alunos', icon: Users, route: '/students', requiredRoles: [ROLES.VISUALIZAR_ALUNOS] },
    {
      id: 'workshops',
      label: 'Oficinas',
      icon: Calendar,
      route: '/workshops',
      requiredRoles: [
        ROLES.VISUALIZAR_OFICINAS,
        ROLES.CRIAR_E_EDITAR_SESSOES_PROPRIAS,
        ROLES.REGISTRAR_PRESENCAS,
        ROLES.REGISTRAR_PRESENCAS_SESSOES_PROPRIAS,
      ],
    },
    { id: 'employees', label: 'Funcionários', icon: Briefcase, route: '/employees', requiredRoles: [ROLES.VISUALIZAR_FUNCIONARIOS] },
    { id: 'users', label: 'Usuários', icon: Shield, route: '/users', requiredRoles: [ROLES.VISUALIZAR_USUARIOS, ROLES.GERENCIAR_USUARIOS] },
    { id: 'reports', label: 'Relatórios', icon: FileText, route: '/reports', requiredRoles: [ROLES.VISUALIZAR_RELATORIOS] },
  ];

  readonly menuItems = computed(() =>
    this.allMenuItems.filter((item) => this.authService.hasAnyRole(...item.requiredRoles)),
  );
}
