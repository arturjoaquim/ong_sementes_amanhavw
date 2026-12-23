import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LucideAngularModule, Mail, ArrowLeft } from 'lucide-angular';
import { AuthService } from '../../../../core/services/auth.service';
import { ButtonDirective } from '../../../../shared/directives/button.directive';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, LucideAngularModule, ButtonDirective],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div class="max-w-md w-full space-y-6 bg-white p-8 rounded-xl shadow-lg">
        <div>
          <div class="mx-auto h-12 w-12 bg-green-100 rounded-full flex items-center justify-center">
            <lucide-icon [img]="icons.mail" class="h-6 w-6 text-green-600" />
          </div>
          <h2 class="mt-6 text-center text-2xl font-bold text-gray-900">
            Recuperar senha
          </h2>
          <p class="mt-2 text-center text-sm text-gray-600">
            Informe seu usuário ou e-mail cadastrado para receber o link de redefinição.
          </p>
        </div>

        <form class="space-y-5" [formGroup]="form" (ngSubmit)="onSubmit()">
          <div>
            <label for="loginOrEmail" class="block text-sm font-medium text-gray-700 mb-1">
              Usuário ou e-mail
            </label>
            <input
              id="loginOrEmail"
              type="text"
              formControlName="loginOrEmail"
              placeholder="Ex.: educador ou nome@ong.org.br"
              class="block w-full px-3 py-2 border border-gray-300 rounded-md text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm"
            />
          </div>

          @if (errorMessage()) {
            <div class="text-red-600 text-sm bg-red-50 p-3 rounded-md">
              {{ errorMessage() }}
            </div>
          }

          @if (successMessage()) {
            <div class="text-green-700 text-sm bg-green-50 p-3 rounded-md">
              {{ successMessage() }}
            </div>
          }

          <button
            appButton
            variant="default"
            type="submit"
            class="w-full flex justify-center py-2 px-4 text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
            [disabled]="form.invalid || isLoading()"
          >
            {{ isLoading() ? 'Enviando...' : 'Enviar link de recuperação' }}
          </button>
        </form>

        <div class="text-center pt-2">
          <a
            routerLink="/login"
            class="inline-flex items-center gap-1.5 text-sm text-green-700 hover:text-green-800 font-medium"
          >
            <lucide-icon [img]="icons.arrowLeft" [size]="16" />
            <span>Voltar para o login</span>
          </a>
        </div>
      </div>
    </div>
  `,
})
export class ForgotPasswordComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);

  readonly icons = { mail: Mail, arrowLeft: ArrowLeft };
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  readonly form = this.fb.group({
    loginOrEmail: ['', [Validators.required]],
  });

  onSubmit(): void {
    if (this.form.invalid || this.isLoading()) {
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    const loginOrEmail = this.form.value.loginOrEmail?.trim() ?? '';
    this.authService.forgotPassword(loginOrEmail).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.successMessage.set(
          res?.message ||
            'Se existir uma conta ativa com os dados informados, enviaremos as instruções para redefinição de senha.',
        );
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(
          err?.error?.message || 'Não foi possível processar a solicitação. Tente novamente.',
        );
      },
    });
  }
}
