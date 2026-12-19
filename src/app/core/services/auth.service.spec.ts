import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService, User } from './auth.service';
import { ROLES } from '../constants/roles';
import { environment } from '../../../environments/environment';

describe('AuthService (Roles)', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  function setLoggedUser(user: User): void {
    service.checkSession().subscribe();
    const req = httpMock.expectOne(`${environment.apiUrl}/auth/me`);
    req.flush(user);
  }

  it('nao deve conceder acesso a roles de negocio apenas por ser ADMIN', () => {
    setLoggedUser({
      id: 1,
      username: 'admin',
      accessGroups: [{ id: 1, name: ROLES.ADMIN }],
    });

    expect(service.isAdmin()).toBeTrue();
    expect(service.hasRole(ROLES.ADMIN)).toBeTrue();
    expect(service.hasRole(ROLES.INATIVAR_SESSOES)).toBeFalse();
    expect(service.hasAnyRole(ROLES.VISUALIZAR_DADOS_SENSIVEIS_ALUNOS)).toBeFalse();
    expect(service.getDefaultRoute()).toBe('/users');
  });

  it('deve verificar roles especificas sem conceder privilegios extras', () => {
    setLoggedUser({
      id: 2,
      username: 'professor',
      accessGroups: [
        { id: 10, name: ROLES.VISUALIZAR_OFICINAS },
        { id: 11, name: ROLES.CRIAR_E_EDITAR_SESSOES_PROPRIAS },
      ],
    });

    expect(service.isAdmin()).toBeFalse();
    expect(service.hasRole(ROLES.CRIAR_E_EDITAR_SESSOES_PROPRIAS)).toBeTrue();
    expect(service.hasRole(ROLES.INATIVAR_SESSOES)).toBeFalse();
    expect(service.hasAnyRole(ROLES.GERENCIAR_OFICINAS, ROLES.CRIAR_E_EDITAR_SESSOES_PROPRIAS)).toBeTrue();
    expect(service.getDefaultRoute()).toBe('/workshops');
  });
});
