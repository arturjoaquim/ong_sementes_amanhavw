import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, finalize } from 'rxjs/operators';
import { LucideAngularModule, LogOut, Menu, KeyRound } from 'lucide-angular';
import { SidebarComponent } from '../../shared/components/sidebar/sidebar.component';
import { GlobalSearchBarComponent } from '../../shared/components/global-search-bar/global-search-bar.component';
import { ButtonDirective } from '../../shared/directives/button.directive';
import { AuthService } from '../../core/services/auth.service';
import { MemoryCacheService } from '../../core/services/memory-cache.service';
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
    GlobalSearchBarComponent,
    ButtonDirective,
    LucideAngularModule,
    ConfirmDialogModule,
    ToastModule,
  ],
  template: `
    <div class="min-h-screen bg-[#F9F9FF]">
      <p-toast
        position="top-right"
        [baseZIndex]="10000"
        styleClass="!z-[100]"
        [style]="{ marginTop: '4.5rem' }"
      />
      <p-confirmDialog [style]="{ width: '450px', maxWidth: '92vw' }" />

      @if (isMobileMenuOpen()) {
        <div
          class="fixed inset-0 bg-black/40 z-30 lg:hidden"
          aria-hidden="true"
          (click)="closeMobileMenu()"
        ></div>
      }

      <app-sidebar [isOpen]="isMobileMenuOpen()" (closeMenu)="closeMobileMenu()" />

      <header
        class="fixed top-0 left-0 lg:left-64 right-0 h-16 bg-[#F2F3FD] border-b border-[#C1C6D6] z-20 flex items-center justify-between px-4 sm:px-6 gap-4"
      >
        <div class="flex items-center gap-3 flex-1 min-w-0">
          <button
            type="button"
            class="lg:hidden p-2 rounded-full text-[#414754] hover:bg-[#E6E8F2] hover:text-[#191C23]"
            aria-label="Abrir menu"
            (click)="toggleMobileMenu()"
          >
            <lucide-icon [img]="icons.menu" [size]="20" />
          </button>
          <div class="hidden sm:block flex-1 max-w-xl">
            <app-global-search-bar />
          </div>
        </div>

        <div class="flex items-center gap-2 sm:gap-3 min-w-0">
          @if (authService.getUser(); as user) {
            <div class="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-[#C1C6D6] max-w-xs">
              <span class="w-6 h-6 rounded-full bg-[#E8F0FE] text-[#005BBF] text-xs font-semibold flex items-center justify-center shrink-0">
                {{ (user.employeeName || user.username).charAt(0).toUpperCase() }}
              </span>
              <span class="text-sm font-medium text-[#191C23] truncate">
                {{ user.employeeName || user.username }}
              </span>
            </div>
          }
          <button
            appButton
            type="button"
            variant="outline"
            size="sm"
            class="!rounded-full !border-[#C1C6D6] !bg-white !text-[#005BBF] hover:!bg-[#E8F0FE]"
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
            class="!rounded-full !border-[#C1C6D6] !bg-white !text-[#414754] hover:!bg-[#E6E8F2] hover:!text-[#191C23]"
            [disabled]="isLoggingOut()"
            (click)="onLogout()"
          >
            <lucide-icon [img]="icons.logOut" [size]="16" />
            <span>{{ isLoggingOut() ? 'Saindo...' : 'Sair' }}</span>
          </button>
        </div>
      </header>

      <main class="ml-0 lg:ml-64 pt-16 min-w-0">
        <div class="max-w-[1280px] mx-auto p-4 sm:p-6">
          <router-outlet />
        </div>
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
  private readonly memoryCache = inject(MemoryCacheService);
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
    this.memoryCache.clear();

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
