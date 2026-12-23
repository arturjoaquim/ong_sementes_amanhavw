import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { ConfirmationService, MessageService } from 'primeng/api';
import { of, throwError } from 'rxjs';
import { MainLayoutComponent } from './main-layout.component';
import { AuthService, User } from '../../core/services/auth.service';

describe('MainLayoutComponent', () => {
  let logoutSpy: jasmine.Spy;
  let changePasswordSpy: jasmine.Spy;
  let currentUserSignal: ReturnType<typeof signal<User | null>>;
  let router: Router;

  beforeEach(async () => {
    logoutSpy = jasmine.createSpy('logout').and.returnValue(of(void 0));
    changePasswordSpy = jasmine.createSpy('changePassword').and.returnValue(of({ message: 'ok' }));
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
            changePassword: changePasswordSpy,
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

    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('header button') as NodeListOf<HTMLButtonElement>,
    );
    const logoutButton = buttons.find((b) => b.textContent?.includes('Sair'))!;
    logoutButton.click();

    expect(logoutSpy).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('deve alternar o menu responsivo ao clicar no botão de menu', () => {
    const fixture = TestBed.createComponent(MainLayoutComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.isMobileMenuOpen()).toBeFalse();
    const menuButton = fixture.nativeElement.querySelector(
      'button[aria-label="Abrir menu"]',
    ) as HTMLButtonElement;
    menuButton.click();
    expect(fixture.componentInstance.isMobileMenuOpen()).toBeTrue();

    fixture.componentInstance.closeMobileMenu();
    expect(fixture.componentInstance.isMobileMenuOpen()).toBeFalse();
  });

  it('deve chamar AuthService.changePassword ao enviar alteração de senha válida', () => {
    const fixture = TestBed.createComponent(MainLayoutComponent);
    fixture.detectChanges();

    fixture.componentInstance.openChangePasswordModal();
    fixture.componentInstance.changePasswordForm.setValue({
      currentPassword: 'OldPassword1',
      newPassword: 'NewPassword2',
      confirmPassword: 'NewPassword2',
    });
    fixture.componentInstance.onSubmitChangePassword();

    expect(changePasswordSpy).toHaveBeenCalledWith('OldPassword1', 'NewPassword2');
  });

  it('deve configurar p-toast acima do header e com margem superior', () => {
    const fixture = TestBed.createComponent(MainLayoutComponent);
    fixture.detectChanges();

    const toastEl = fixture.nativeElement.querySelector('p-toast') as HTMLElement;
    expect(toastEl).toBeTruthy();
    expect(toastEl.classList.contains('!z-[100]')).toBeTrue();
    expect(toastEl.style.marginTop).toBe('4.5rem');
  });

  it('deve redirecionar para /login mesmo se o logout falhar no servidor', () => {
    logoutSpy.and.returnValue(throwError(() => new Error('401')));
    const fixture = TestBed.createComponent(MainLayoutComponent);
    fixture.detectChanges();

    fixture.componentInstance.onLogout();

    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });
});
