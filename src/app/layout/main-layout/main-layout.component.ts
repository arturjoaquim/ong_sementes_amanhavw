import { Component, inject, signal } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { LucideAngularModule, LogOut } from 'lucide-angular';
import { SidebarComponent } from '../../shared/components/sidebar/sidebar.component';
import { ButtonDirective } from '../../shared/directives/button.directive';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToastModule } from 'primeng/toast';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [
    RouterOutlet,
    SidebarComponent,
    ButtonDirective,
    LucideAngularModule,
    ConfirmDialogModule,
    ToastModule,
  ],
  template: `
    <div class="min-h-screen bg-gray-50">
      <p-toast position="top-right" />
      <p-confirmDialog [style]="{ width: '450px' }" />
      <app-sidebar />

      <header
        class="fixed top-0 left-64 right-0 h-16 bg-white border-b border-gray-200 z-20 flex items-center justify-end px-6 gap-4"
      >
        @if (authService.getUser(); as user) {
          <span class="text-sm text-gray-600">
            {{ user.employeeName || user.username }}
          </span>
        }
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
      </header>

      <main class="ml-64 pt-16">
        <router-outlet />
      </main>
    </div>
  `,
})
export class MainLayoutComponent {
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly isLoggingOut = signal(false);
  readonly icons = { logOut: LogOut };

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
