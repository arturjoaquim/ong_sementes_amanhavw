import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { Router, UrlTree, provideRouter } from '@angular/router';
import { of, Observable } from 'rxjs';
import { adminGuard } from './admin.guard';
import { AuthService, User } from '../services/auth.service';

describe('adminGuard', () => {
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let router: Router;

  beforeEach(() => {
    authServiceSpy = jasmine.createSpyObj('AuthService', [
      'getUser',
      'isAdmin',
      'checkSession',
      'getDefaultRoute',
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

  it('deve permitir acesso quando o usuário logado é ADMIN', () => {
    const adminUser: User = { id: 1, username: 'admin', accessGroups: [{ id: 1, name: 'ADMIN' }] };
    authServiceSpy.getUser.and.returnValue(adminUser);
    authServiceSpy.isAdmin.and.returnValue(true);

    const result = TestBed.runInInjectionContext(() => adminGuard({} as any, {} as any));
    expect(result).toBeTrue();
  });

  it('deve redirecionar para a rota padrão quando o usuário logado não é ADMIN', () => {
    const regularUser: User = { id: 2, username: 'prof', accessGroups: [{ id: 2, name: 'VISUALIZAR_OFICINAS' }] };
    authServiceSpy.getUser.and.returnValue(regularUser);
    authServiceSpy.isAdmin.and.returnValue(false);
    authServiceSpy.getDefaultRoute.and.returnValue('/workshops');

    const result = TestBed.runInInjectionContext(() => adminGuard({} as any, {} as any));
    expect(result instanceof UrlTree).toBeTrue();
    expect(router.serializeUrl(result as UrlTree)).toBe('/workshops');
  });

  it('deve verificar sessão e redirecionar para /login quando não autenticado', (done) => {
    authServiceSpy.getUser.and.returnValue(null);
    authServiceSpy.checkSession.and.returnValue(of(null));

    const result$ = TestBed.runInInjectionContext(() => adminGuard({} as any, {} as any)) as Observable<boolean | UrlTree>;
    result$.subscribe((res) => {
      expect(res instanceof UrlTree).toBeTrue();
      expect(router.serializeUrl(res as UrlTree)).toBe('/login');
      done();
    });
  });
});
