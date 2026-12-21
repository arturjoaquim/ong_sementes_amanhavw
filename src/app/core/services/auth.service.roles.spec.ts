import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService, User } from './auth.service';
import { ROLES } from '../constants/roles';
import { environment } from '../../../environments/environment';

describe('AuthService - Matriz completa de Roles', () => {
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

  function loginAs(roles: string[], id = 1): void {
    const user: User = {
      id,
      username: 'test-user',
      accessGroups: roles.map((name, idx) => ({ id: idx + 1, name })),
    };
    service.checkSession().subscribe();
    const req = httpMock.expectOne(`${environment.apiUrl}/auth/me`);
    req.flush(user);
  }

  it('deve validar todas as 25 roles/policies do catalogo ROLES de forma isolada', () => {
    const allRoles = Object.values(ROLES);
    expect(allRoles.length).toBe(25);

    for (const targetRole of allRoles) {
      // Reinicia o AuthService para cada role isolada
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [
          provideZonelessChangeDetection(),
          provideHttpClient(),
          provideHttpClientTesting(),
        ],
      });
      const isolatedService = TestBed.inject(AuthService);
      const isolatedHttp = TestBed.inject(HttpTestingController);

      isolatedService.checkSession().subscribe();
      isolatedHttp.expectOne(`${environment.apiUrl}/auth/me`).flush({
        id: 1,
        username: 'isolated',
        accessGroups: [{ id: 1, name: targetRole }],
      });

      expect(isolatedService.hasRole(targetRole)).toBeTrue();
      for (const otherRole of allRoles) {
        if (otherRole !== targetRole) {
          expect(isolatedService.hasRole(otherRole))
            .withContext(`Role ${targetRole} nao deveria conceder ${otherRole}`)
            .toBeFalse();
        }
      }
      isolatedHttp.verify();
    }
  });

  it('deve retornar a rota padrao correta para cada role primaria', () => {
    const cases: Array<{ role: string; expectedRoute: string }> = [
      { role: ROLES.VISUALIZAR_DASHBOARD, expectedRoute: '/dashboard' },
      { role: ROLES.VISUALIZAR_ALUNOS, expectedRoute: '/students' },
      { role: ROLES.VISUALIZAR_OFICINAS, expectedRoute: '/workshops' },
      { role: ROLES.VISUALIZAR_FUNCIONARIOS, expectedRoute: '/employees' },
      { role: ROLES.VISUALIZAR_RELATORIOS, expectedRoute: '/reports' },
      { role: ROLES.VISUALIZAR_USUARIOS, expectedRoute: '/users' },
    ];

    for (const testCase of cases) {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [
          provideZonelessChangeDetection(),
          provideHttpClient(),
          provideHttpClientTesting(),
        ],
      });
      const isolatedService = TestBed.inject(AuthService);
      const isolatedHttp = TestBed.inject(HttpTestingController);

      isolatedService.checkSession().subscribe();
      isolatedHttp.expectOne(`${environment.apiUrl}/auth/me`).flush({
        id: 1,
        username: 'user',
        accessGroups: [{ id: 1, name: testCase.role }],
      });

      expect(isolatedService.getDefaultRoute()).toBe(testCase.expectedRoute);
      isolatedHttp.verify();
    }
  });

  it('deve negar qualquer role quando usuario nao possui grupos de acesso', () => {
    loginAs([]);
    expect(service.isAdmin()).toBeFalse();
    expect(service.hasAnyRole(ROLES.VISUALIZAR_DASHBOARD, ROLES.ADMIN)).toBeFalse();
  });

  it('deve priorizar user.policies sobre o nome do grupo de acesso e exigir GERENCIAR_USUARIOS para isAdmin', () => {
    const user: User = {
      id: 10,
      username: 'gestor',
      accessGroups: [
        {
          id: 2,
          name: 'GESTOR',
          policies: [
            { id: 1, name: ROLES.VISUALIZAR_DASHBOARD },
            { id: 2, name: ROLES.GERENCIAR_USUARIOS },
          ],
        },
      ],
      policies: [ROLES.VISUALIZAR_DASHBOARD, ROLES.GERENCIAR_USUARIOS],
    };
    service.checkSession().subscribe();
    httpMock.expectOne(`${environment.apiUrl}/auth/me`).flush(user);

    expect(service.hasAnyRole(ROLES.VISUALIZAR_DASHBOARD)).toBeTrue();
    expect(service.hasAnyRole(ROLES.GERENCIAR_USUARIOS)).toBeTrue();
    expect(service.isAdmin()).toBeTrue();
    expect(service.hasAnyRole(ROLES.ADMIN)).toBeFalse();
  });
});
