import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, finalize } from 'rxjs/operators';
import { LucideAngularModule, LogOut, Menu, KeyRound } from 'lucide-angular';
import { SidebarComponent } from '../../shared/components/sidebar/sidebar.component';
import { ButtonDirective } from '../../shared/directives/button.directive';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../shared/services/notification.service';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToastModule } from 'primeng/toast';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [
    RouterOutlet,
    ReactiveFormsModule,
    SidebarComponent,
    ButtonDirective,
    LucideAngularModule,
    ConfirmDialogModule,
    ToastModule,
  ],
  template: `
    <div class="min-h-screen bg-gray-50">
      <p-toast
        position="top-right"
        [baseZIndex]="10000"
        styleClass="!z-[100]"
        [style]="{ marginTop: '4.5rem' }"
      />
      <p-confirmDialog [style]="{ width: '450px' }" />

      @if (isMobileMenuOpen()) {
        <div
          class="fixed inset-0 bg-black/40 z-30 lg:hidden"
          aria-hidden="true"
          (click)="closeMobileMenu()"
        ></div>
      }

      <app-sidebar [isOpen]="isMobileMenuOpen()" (closeMenu)="closeMobileMenu()" />

      <header
        class="fixed top-0 left-0 lg:left-64 right-0 h-16 bg-white border-b border-gray-200 z-20 flex items-center justify-between lg:justify-end px-4 sm:px-6 gap-4"
      >
        <button
          type="button"
          class="lg:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100 hover:text-gray-900"
          aria-label="Abrir menu"
          (click)="toggleMobileMenu()"
        >
          <lucide-icon [img]="icons.menu" [size]="20" />
        </button>

        <div class="flex items-center gap-3 sm:gap-4 min-w-0">
          @if (authService.getUser(); as user) {
            <span class="text-sm text-gray-600 truncate max-w-[140px] sm:max-w-xs">
              {{ user.employeeName || user.username }}
            </span>
          }
          <button
            appButton
            type="button"
            variant="outline"
            size="sm"
            (click)="openChangePasswordModal()"
          >
            <lucide-icon [img]="icons.keyRound" [size]="16" />
            <span class="hidden sm:inline">Alterar senha</span>
          </button>
          <button
            appButton
            type="button"
            variant="outline"
            size="sm"
            [disabled]="isLoggingOut()"
            (click)="onLogout()"
          >
            <lucide-icon [img]="icons.logOut" [size]="16" />
            <span>{{ isLoggingOut() ? 'Saindo...' : 'Sair' }}</span>
          </button>
        </div>
      </header>

      <main class="ml-0 lg:ml-64 pt-16 min-w-0">
        <router-outlet />
      </main>

      @if (isChangePasswordOpen()) {
        <div class="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div class="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
            <h3 class="text-lg font-semibold text-gray-900">Alterar senha</h3>
            <form [formGroup]="changePasswordForm" (ngSubmit)="onSubmitChangePassword()" class="space-y-4">
              <div>
                <label for="currentPassword" class="block text-sm font-medium text-gray-700 mb-1">
                  Senha atual
                </label>
                <input
                  id="currentPassword"
                  type="password"
                  formControlName="currentPassword"
                  class="block w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                />
              </div>
              <div>
                <label for="modalNewPassword" class="block text-sm font-medium text-gray-700 mb-1">
                  Nova senha (mín. 8 caracteres, letra e número)
                </label>
                <input
                  id="modalNewPassword"
                  type="password"
                  formControlName="newPassword"
                  class="block w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                />
              </div>
              <div>
                <label for="modalConfirmPassword" class="block text-sm font-medium text-gray-700 mb-1">
                  Confirmar nova senha
                </label>
                <input
                  id="modalConfirmPassword"
                  type="password"
                  formControlName="confirmPassword"
                  class="block w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                />
              </div>

              @if (changePasswordError()) {
                <div class="text-red-600 text-sm bg-red-50 p-2.5 rounded">
                  {{ changePasswordError() }}
                </div>
              }

              <div class="flex justify-end gap-2 pt-2">
                <button
                  appButton
                  type="button"
                  variant="outline"
                  size="sm"
                  (click)="closeChangePasswordModal()"
                >
                  Cancelar
                </button>
                <button
                  appButton
                  type="submit"
                  variant="default"
                  size="sm"
                  [disabled]="changePasswordForm.invalid || isChangingPassword()"
                >
                  {{ isChangingPassword() ? 'Salvando...' : 'Salvar' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
})
export class MainLayoutComponent {
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly notification = inject(NotificationService);

  readonly isLoggingOut = signal(false);
  readonly isMobileMenuOpen = signal(false);
  readonly isChangePasswordOpen = signal(false);
  readonly isChangingPassword = signal(false);
  readonly changePasswordError = signal('');
  readonly icons = { logOut: LogOut, menu: Menu, keyRound: KeyRound };

  readonly changePasswordForm = this.fb.group({
    currentPassword: ['', [Validators.required]],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', [Validators.required]],
  });

  constructor() {
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.closeMobileMenu());
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen.update((open) => !open);
  }

  closeMobileMenu(): void {
    this.isMobileMenuOpen.set(false);
  }

  openChangePasswordModal(): void {
    this.changePasswordForm.reset();
    this.changePasswordError.set('');
    this.isChangePasswordOpen.set(true);
  }

  closeChangePasswordModal(): void {
    this.isChangePasswordOpen.set(false);
  }

  onSubmitChangePassword(): void {
    if (this.changePasswordForm.invalid || this.isChangingPassword()) {
      return;
    }
    const { currentPassword, newPassword, confirmPassword } = this.changePasswordForm.value;
    if (newPassword !== confirmPassword) {
      this.changePasswordError.set('A confirmação da nova senha não coincide.');
      return;
    }

    this.isChangingPassword.set(true);
    this.changePasswordError.set('');

    this.authService
      .changePassword(currentPassword ?? '', newPassword ?? '')
      .pipe(finalize(() => this.isChangingPassword.set(false)))
      .subscribe({
        next: () => {
          this.closeChangePasswordModal();
          this.notification.success('Senha alterada com sucesso!');
        },
        error: (err) => {
          this.changePasswordError.set(
            err?.error?.message || 'Não foi possível alterar a senha. Verifique a senha atual.',
          );
        },
      });
  }

  onLogout(): void {
    if (this.isLoggingOut()) return;
    this.isLoggingOut.set(true);

    this.authService
      .logout()
      .pipe(
        finalize(() => {
          this.isLoggingOut.set(false);
          this.router.navigate(['/login']);
        }),
      )
      .subscribe({
        error: () => {
          // Session may already be invalid on the server; finalize still redirects to /login.
        },
      });
  }
}
