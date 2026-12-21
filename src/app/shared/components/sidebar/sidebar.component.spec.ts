import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { SidebarComponent } from './sidebar.component';
import { AuthService } from '../../../core/services/auth.service';
import { ROLES } from '../../../core/constants/roles';

describe('SidebarComponent - Visibilidade de menus por Role', () => {
  let grantedRoles: Set<string>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    grantedRoles = new Set<string>();
    authServiceSpy = jasmine.createSpyObj('AuthService', ['hasAnyRole']);
    authServiceSpy.hasAnyRole.and.callFake((...roles: string[]) =>
      roles.some((r) => grantedRoles.has(r)),
    );

    await TestBed.configureTestingModule({
      imports: [SidebarComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: AuthService, useValue: authServiceSpy },
      ],
    }).compileComponents();
  });

  function createMenuIds(): string[] {
    const fixture: ComponentFixture<SidebarComponent> = TestBed.createComponent(SidebarComponent);
    fixture.detectChanges();
    return fixture.componentInstance.menuItems().map((item) => item.id);
  }

  it('deve exibir apenas Usuarios quando usuario tem somente VISUALIZAR_USUARIOS', () => {
    grantedRoles = new Set([ROLES.VISUALIZAR_USUARIOS]);
    expect(createMenuIds()).toEqual(['users']);
  });

  it('deve exibir apenas menus correspondentes a cada role de visualizacao', () => {
    grantedRoles = new Set([ROLES.VISUALIZAR_DASHBOARD]);
    expect(createMenuIds()).toEqual(['dashboard']);

    grantedRoles = new Set([ROLES.VISUALIZAR_ALUNOS]);
    expect(createMenuIds()).toEqual(['students']);

    grantedRoles = new Set([ROLES.VISUALIZAR_OFICINAS]);
    expect(createMenuIds()).toEqual(['workshops']);

    grantedRoles = new Set([ROLES.VISUALIZAR_FUNCIONARIOS]);
    expect(createMenuIds()).toEqual(['employees']);

    grantedRoles = new Set([ROLES.VISUALIZAR_RELATORIOS]);
    expect(createMenuIds()).toEqual(['reports']);
  });

  it('deve ocultar todos os menus quando usuario nao possui roles', () => {
    grantedRoles = new Set();
    expect(createMenuIds()).toEqual([]);
  });
});
