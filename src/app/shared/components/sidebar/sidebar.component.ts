import { Component, computed, inject, signal } from '@angular/core';
import {
  LayoutDashboard,
  Users,
  Calendar,
  Briefcase,
  FileText,
  Shield,
  LucideAngularModule,
} from 'lucide-angular';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  standalone: true,
  imports: [LucideAngularModule, RouterModule, CommonModule],
})
export class SidebarComponent {
  private authService = inject(AuthService);

  private readonly allMenuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, route: '/', adminOnly: false },
    { id: 'students', label: 'Alunos', icon: Users, route: '/students', adminOnly: false },
    { id: 'workshops', label: 'Oficinas', icon: Calendar, route: '/workshops', adminOnly: false },
    { id: 'employees', label: 'Funcionários', icon: Briefcase, route: '/employees', adminOnly: false },
    { id: 'users', label: 'Usuários', icon: Shield, route: '/users', adminOnly: true },
    { id: 'reports', label: 'Relatórios', icon: FileText, route: '/reports', adminOnly: false },
  ];

  readonly menuItems = computed(() =>
    this.allMenuItems.filter((item) => !item.adminOnly || this.authService.isAdmin()),
  );

  activePageId = signal('dashboard');

  onClickMenuItem(menuItemId: string): void {
    this.activePageId.set(menuItemId);
  }
}
