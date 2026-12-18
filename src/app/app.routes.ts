import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./modules/auth/pages/login/login.component').then((m) => m.LoginComponent),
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
        loadComponent: () =>
          import('./modules/dashboard/pages/initial-dashboard/initial-dashboard.component').then(
            (m) => m.InitialDashboardComponent,
          ),
      },
      {
        path: 'students',
        loadComponent: () =>
          import('./modules/education/pages/student/student.component').then((m) => m.StudentComponent),
      },
      {
        path: 'students/:id',
        loadComponent: () =>
          import('./modules/education/pages/student-detail/student-detail.component').then((m) => m.StudentDetailComponent),
      },
      {
        path: 'workshops',
        loadComponent: () =>
          import('./modules/education/pages/workshop/workshop.component').then((m) => m.WorkshopComponent),
      },
      {
        path: 'workshops/:id',
        loadComponent: () =>
          import('./modules/education/pages/workshop-detail/workshop-detail.component').then((m) => m.WorkshopDetailComponent),
      },
      {
        path: 'employees',
        loadComponent: () =>
          import('./modules/education/pages/employee/employee.component').then((m) => m.EmployeeComponent),
      },
      {
        path: 'employees/:id',
        loadComponent: () =>
          import('./modules/education/pages/employee-detail/employee-detail.component').then((m) => m.EmployeeDetailComponent),
      },
      {
        path: 'users',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./modules/admin/pages/users/users.component').then((m) => m.UsersComponent),
      },
      {
        path: 'reports',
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
