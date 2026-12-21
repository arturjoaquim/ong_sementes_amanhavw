import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { Router, UrlTree, provideRouter } from '@angular/router';
import { MessageService } from 'primeng/api';
import { of, Observable } from 'rxjs';
import { roleGuard } from './role.guard';
import { AuthService, User } from '../services/auth.service';
import { ROLES } from '../constants/roles';

describe('roleGuard', () => {
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let messageServiceSpy: jasmine.SpyObj<MessageService>;
  let router: Router;

  beforeEach(() => {
    authServiceSpy = jasmine.createSpyObj('AuthService', [
      'getUser',
      'hasAnyRole',
      'getDefaultRoute',
      'checkSession',
    ]);
    messageServiceSpy = jasmine.createSpyObj('MessageService', ['add']);

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: AuthService, useValue: authServiceSpy },
        { provide: MessageService, useValue: messageServiceSpy },
      ],
    });

    router = TestBed.inject(Router);
  });

  it('deve permitir acesso quando o usuario possui uma das roles exigidas', () => {
    const user: User = {
      id: 1,
      username: 'prof',
      accessGroups: [{ id: 2, name: ROLES.VISUALIZAR_OFICINAS }],
    };
    authServiceSpy.getUser.and.returnValue(user);
    authServiceSpy.hasAnyRole.and.returnValue(true);

    const guard = roleGuard(ROLES.VISUALIZAR_OFICINAS);
    const result = TestBed.runInInjectionContext(() => guard({} as any, {} as any));
    expect(result).toBeTrue();
    expect(authServiceSpy.hasAnyRole).toHaveBeenCalledWith(ROLES.VISUALIZAR_OFICINAS);
  });

  it('deve redirecionar para a rota padrao do usuario quando nao possui a role', () => {
    const user: User = {
      id: 2,
      username: 'prof',
      accessGroups: [{ id: 3, name: ROLES.VISUALIZAR_OFICINAS }],
    };
    authServiceSpy.getUser.and.returnValue(user);
    authServiceSpy.hasAnyRole.and.returnValue(false);
    authServiceSpy.getDefaultRoute.and.returnValue('/workshops');

    const guard = roleGuard(ROLES.VISUALIZAR_ALUNOS);
    const result = TestBed.runInInjectionContext(() => guard({} as any, {} as any));
    expect(result instanceof UrlTree).toBeTrue();
    expect(router.serializeUrl(result as UrlTree)).toBe('/workshops');
    expect(messageServiceSpy.add).toHaveBeenCalledWith(
      jasmine.objectContaining({ severity: 'warn', summary: 'Acesso negado' }),
    );
  });

  it('deve redirecionar para /login quando a sessao nao esta autenticada', (done) => {
    authServiceSpy.getUser.and.returnValue(null);
    authServiceSpy.checkSession.and.returnValue(of(null));

    const guard = roleGuard(ROLES.VISUALIZAR_DASHBOARD);
    const result$ = TestBed.runInInjectionContext(() =>
      guard({} as any, {} as any),
    ) as Observable<boolean | UrlTree>;

    result$.subscribe((res) => {
      expect(res instanceof UrlTree).toBeTrue();
      expect(router.serializeUrl(res as UrlTree)).toBe('/login');
      done();
    });
  });
});
