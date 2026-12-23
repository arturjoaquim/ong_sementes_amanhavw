import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { LucideAngularModule, KeyRound, ArrowLeft } from 'lucide-angular';
import { AuthService } from '../../../../core/services/auth.service';
import { ButtonDirective } from '../../../../shared/directives/button.directive';

function passwordsMatchValidator(control: AbstractControl): ValidationErrors | null {
  const newPassword = control.get('newPassword')?.value;
  const confirmPassword = control.get('confirmPassword')?.value;
  if (newPassword && confirmPassword && newPassword !== confirmPassword) {
    return { passwordMismatch: true };
  }
  return null;
}

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, LucideAngularModule, ButtonDirective],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div class="max-w-md w-full space-y-6 bg-white p-8 rounded-xl shadow-lg">
        <div>
          <div class="mx-auto h-12 w-12 bg-green-100 rounded-full flex items-center justify-center">
            <lucide-icon [img]="icons.keyRound" class="h-6 w-6 text-green-600" />
          </div>
          <h2 class="mt-6 text-center text-2xl font-bold text-gray-900">
            Redefinir senha
          </h2>
          <p class="mt-2 text-center text-sm text-gray-600">
            Cadastre uma nova senha com no mínimo 8 caracteres, incluindo letras e números.
          </p>
        </div>

        @if (!token()) {
          <div class="text-red-600 text-sm bg-red-50 p-4 rounded-md text-center">
            Link de redefinição inválido ou ausente. Solicite um novo link de recuperação.
          </div>
        } @else {
          <form class="space-y-4" [formGroup]="form" (ngSubmit)="onSubmit()">
            <div>
              <label for="newPassword" class="block text-sm font-medium text-gray-700 mb-1">
                Nova senha
              </label>
              <input
                id="newPassword"
                type="password"
                formControlName="newPassword"
                class="block w-full px-3 py-2 border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm"
              />
            </div>

            <div>
              <label for="confirmPassword" class="block text-sm font-medium text-gray-700 mb-1">
                Confirmar nova senha
              </label>
              <input
                id="confirmPassword"
                type="password"
                formControlName="confirmPassword"
                class="block w-full px-3 py-2 border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm"
              />
              @if (form.hasError('passwordMismatch') && form.get('confirmPassword')?.touched) {
                <p class="text-xs text-red-600 mt-1">As senhas não coincidem.</p>
              }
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
              [disabled]="form.invalid || isLoading() || !!successMessage()"
            >
              {{ isLoading() ? 'Salvando...' : 'Salvar nova senha' }}
            </button>
          </form>
        }

        <div class="text-center pt-2">
          <a
            routerLink="/login"
            class="inline-flex items-center gap-1.5 text-sm text-green-700 hover:text-green-800 font-medium"
          >
            <lucide-icon [img]="icons.arrowLeft" [size]="16" />
            <span>Ir para o login</span>
          </a>
        </div>
      </div>
    </div>
  `,
})
export class ResetPasswordComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  readonly icons = { keyRound: KeyRound, arrowLeft: ArrowLeft };
  readonly token = signal('');
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  readonly form = this.fb.group(
    {
      newPassword: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: passwordsMatchValidator },
  );

  ngOnInit(): void {
    const queryToken = this.route.snapshot.queryParamMap.get('token') ?? '';
    this.token.set(queryToken.trim());
  }

  onSubmit(): void {
    if (this.form.invalid || !this.token() || this.isLoading()) {
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    const newPassword = this.form.value.newPassword ?? '';
    this.authService.resetPassword(this.token(), newPassword).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.successMessage.set('Senha redefinida com sucesso! Redirecionando para o login...');
        setTimeout(() => this.router.navigate(['/login']), 1500);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(
          err?.error?.message || 'Não foi possível redefinir a senha. Verifique se o link ainda é válido.',
        );
      },
    });
  }
}
