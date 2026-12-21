import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { ConfirmationService, MessageService } from 'primeng/api';
import { of, throwError } from 'rxjs';
import { MainLayoutComponent } from './main-layout.component';
import { AuthService, User } from '../../core/services/auth.service';

describe('MainLayoutComponent', () => {
  let logoutSpy: jasmine.Spy;
  let currentUserSignal: ReturnType<typeof signal<User | null>>;
  let router: Router;

  beforeEach(async () => {
    logoutSpy = jasmine.createSpy('logout').and.returnValue(of(void 0));
    currentUserSignal = signal<User | null>({
      id: 1,
      username: 'admin',
      employeeName: 'Ana Maria',
    });

    await TestBed.configureTestingModule({
      imports: [MainLayoutComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        MessageService,
        ConfirmationService,
        {
          provide: AuthService,
          useValue: {
            getUser: () => currentUserSignal(),
            logout: logoutSpy,
            hasAnyRole: () => true,
            hasRole: () => true,
          },
        },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    spyOn(router, 'navigate');
  });

  it('deve exibir o nome do usuário e o botão fixo de Sair no topo', () => {
    const fixture = TestBed.createComponent(MainLayoutComponent);
    fixture.detectChanges();

    const header = fixture.nativeElement.querySelector('header') as HTMLElement;
    expect(header).toBeTruthy();
    expect(header.classList.contains('fixed')).toBeTrue();
    expect(header.textContent).toContain('Ana Maria');
    expect(header.textContent).toContain('Sair');
  });

  it('deve chamar AuthService.logout e redirecionar para /login ao clicar em Sair', () => {
    const fixture = TestBed.createComponent(MainLayoutComponent);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('header button') as HTMLButtonElement;
    button.click();

    expect(logoutSpy).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('deve redirecionar para /login mesmo se o logout falhar no servidor', () => {
    logoutSpy.and.returnValue(throwError(() => new Error('401')));
    const fixture = TestBed.createComponent(MainLayoutComponent);
    fixture.detectChanges();

    fixture.componentInstance.onLogout();

    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });
});
