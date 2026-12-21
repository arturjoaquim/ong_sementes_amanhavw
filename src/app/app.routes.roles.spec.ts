import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { CanActivateFn, Router, UrlTree, provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { AuthService, User } from './core/services/auth.service';
import { ROLES } from './core/constants/roles';

describe('app.routes - Protecao de rotas por Role', () => {
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let router: Router;

  beforeEach(() => {
    authServiceSpy = jasmine.createSpyObj('AuthService', [
      'getUser',
      'hasAnyRole',
      'getDefaultRoute',
      'checkSession',
    ]);
    authServiceSpy.getDefaultRoute.and.returnValue('/dashboard');

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: AuthService, useValue: authServiceSpy },
      ],
    });
    router = TestBed.inject(Router);
  });

  const routeExpectations: Array<{ path: string; requiredRole: string }> = [
    { path: 'dashboard', requiredRole: ROLES.VISUALIZAR_DASHBOARD },
    { path: 'students', requiredRole: ROLES.VISUALIZAR_ALUNOS },
    { path: 'students/:id', requiredRole: ROLES.VISUALIZAR_ALUNOS },
    { path: 'workshops', requiredRole: ROLES.VISUALIZAR_OFICINAS },
    { path: 'workshops/:id', requiredRole: ROLES.VISUALIZAR_OFICINAS },
    { path: 'employees', requiredRole: ROLES.VISUALIZAR_FUNCIONARIOS },
    { path: 'employees/:id', requiredRole: ROLES.VISUALIZAR_FUNCIONARIOS },
    { path: 'users', requiredRole: ROLES.VISUALIZAR_USUARIOS },
    { path: 'reports', requiredRole: ROLES.VISUALIZAR_RELATORIOS },
  ];

  it('deve proteger todas as rotas autenticadas com roleGuard correspondente', () => {
    const layoutRoute = routes.find((r) => r.path === '' && r.children);
    expect(layoutRoute).toBeTruthy();

    for (const expected of routeExpectations) {
      const childRoute = layoutRoute!.children!.find((c) => c.path === expected.path);
      expect(childRoute).withContext(`Rota ${expected.path} nao encontrada`).toBeTruthy();
      expect(childRoute!.canActivate?.length).toBe(1);

      const guardFn = childRoute!.canActivate![0] as CanActivateFn;

      // Com a role exigida -> permite acesso
      const allowedUser: User = {
        id: 1,
        username: 'tester',
        accessGroups: [{ id: 1, name: expected.requiredRole }],
      };
      authServiceSpy.getUser.and.returnValue(allowedUser);
      authServiceSpy.hasAnyRole.and.callFake((...roles: string[]) =>
        roles.includes(expected.requiredRole),
      );

      const allowedResult = TestBed.runInInjectionContext(() => guardFn({} as any, {} as any));
      expect(allowedResult).withContext(`Rota ${expected.path} deveria permitir ${expected.requiredRole}`).toBeTrue();

      // Sem a role exigida -> redireciona para default route
      authServiceSpy.hasAnyRole.and.returnValue(false);
      authServiceSpy.getDefaultRoute.and.returnValue('/users');

      const deniedResult = TestBed.runInInjectionContext(() => guardFn({} as any, {} as any));
      expect(deniedResult instanceof UrlTree).toBeTrue();
      expect(router.serializeUrl(deniedResult as UrlTree)).toBe('/users');
    }
  });
});
