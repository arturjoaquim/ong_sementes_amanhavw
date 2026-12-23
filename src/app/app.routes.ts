import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { ROLES } from './core/constants/roles';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./modules/auth/pages/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./modules/auth/pages/forgot-password/forgot-password.component').then(
        (m) => m.ForgotPasswordComponent,
      ),
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./modules/auth/pages/reset-password/reset-password.component').then(
        (m) => m.ResetPasswordComponent,
      ),
  },
  {
    path: '',
    loadComponent: () => import('./layout/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    canActivate: [authGuard], // O Guard protege o layout inteiro
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },
      {
        path: 'dashboard',
        canActivate: [roleGuard(ROLES.VISUALIZAR_DASHBOARD)],
        loadComponent: () =>
          import('./modules/dashboard/pages/initial-dashboard/initial-dashboard.component').then(
            (m) => m.InitialDashboardComponent,
          ),
      },
      {
        path: 'students',
        canActivate: [roleGuard(ROLES.VISUALIZAR_ALUNOS)],
        loadComponent: () =>
          import('./modules/education/pages/student/student.component').then((m) => m.StudentComponent),
      },
      {
        path: 'students/:id',
        canActivate: [roleGuard(ROLES.VISUALIZAR_ALUNOS)],
        loadComponent: () =>
          import('./modules/education/pages/student-detail/student-detail.component').then((m) => m.StudentDetailComponent),
      },
      {
        path: 'workshops',
        canActivate: [
          roleGuard(
            ROLES.VISUALIZAR_OFICINAS,
            ROLES.CRIAR_E_EDITAR_SESSOES_PROPRIAS,
            ROLES.REGISTRAR_PRESENCAS,
            ROLES.REGISTRAR_PRESENCAS_SESSOES_PROPRIAS,
          ),
        ],
        loadComponent: () =>
          import('./modules/education/pages/workshop/workshop.component').then((m) => m.WorkshopComponent),
      },
      {
        path: 'workshops/:id',
        canActivate: [
          roleGuard(
            ROLES.VISUALIZAR_OFICINAS,
            ROLES.CRIAR_E_EDITAR_SESSOES_PROPRIAS,
            ROLES.REGISTRAR_PRESENCAS,
            ROLES.REGISTRAR_PRESENCAS_SESSOES_PROPRIAS,
          ),
        ],
        loadComponent: () =>
          import('./modules/education/pages/workshop-detail/workshop-detail.component').then((m) => m.WorkshopDetailComponent),
      },
      {
        path: 'employees',
        canActivate: [roleGuard(ROLES.VISUALIZAR_FUNCIONARIOS)],
        loadComponent: () =>
          import('./modules/education/pages/employee/employee.component').then((m) => m.EmployeeComponent),
      },
      {
        path: 'employees/:id',
        canActivate: [roleGuard(ROLES.VISUALIZAR_FUNCIONARIOS)],
        loadComponent: () =>
          import('./modules/education/pages/employee-detail/employee-detail.component').then((m) => m.EmployeeDetailComponent),
      },
      {
        path: 'users',
        canActivate: [roleGuard(ROLES.VISUALIZAR_USUARIOS, ROLES.GERENCIAR_USUARIOS)],
        loadComponent: () =>
          import('./modules/admin/pages/users/users.component').then((m) => m.UsersComponent),
      },
      {
        path: 'reports',
        canActivate: [roleGuard(ROLES.VISUALIZAR_RELATORIOS)],
        loadComponent: () =>
          import('./modules/reports/pages/reports-builder/reports-builder.component').then((m) => m.ReportsBuilderComponent),
      },
    ]
  },
  // Rota coringa para redirecionar qualquer URL desconhecida para o login ou dashboard
  {
    path: '**',
    redirectTo: ''
  }
];
