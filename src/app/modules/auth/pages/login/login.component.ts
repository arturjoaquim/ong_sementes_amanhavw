import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { LucideAngularModule, LogIn } from 'lucide-angular';
import { ButtonDirective } from '../../../../shared/directives/button.directive';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, LucideAngularModule, ButtonDirective],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-[#F9F9FF] py-12 px-4 sm:px-6 lg:px-8">
      <div class="max-w-md w-full space-y-6 bg-white p-8 rounded-2xl border border-[#C1C6D6]">
        <div class="text-center">
          <div class="mx-auto h-12 w-12 bg-[#E6F4EA] text-[#1E8E3E] rounded-2xl flex items-center justify-center">
            <span class="material-symbols-outlined text-[26px]" aria-hidden="true">eco</span>
          </div>
          <h1 class="mt-4 font-display text-2xl font-semibold text-[#191C23]">
            ONG Manager
          </h1>
          <p class="mt-1 text-sm text-[#414754]">
            Sementes do Amanhã • Entre com suas credenciais
          </p>
        </div>

        <form class="mt-6 space-y-4" [formGroup]="loginForm" (ngSubmit)="onSubmit()">
          <div>
            <label for="username" class="block text-xs font-semibold uppercase tracking-wider text-[#414754] mb-1.5">
              Usuário
            </label>
            <input
              id="username"
              type="text"
              formControlName="username"
              class="block w-full px-3.5 py-2.5 border border-[#C1C6D6] rounded-xl bg-[#F2F3FD]/60 text-sm text-[#191C23] placeholder:text-[#727785] focus:outline-none focus:bg-white focus:border-[#1A73E8] focus:ring-2 focus:ring-[#1A73E8]/20 transition-colors"
              placeholder="Digite seu login"
              [class.border-[#BA1A1A]]="loginForm.get('username')?.invalid && loginForm.get('username')?.touched"
            />
          </div>

          <div>
            <label for="password" class="block text-xs font-semibold uppercase tracking-wider text-[#414754] mb-1.5">
              Senha
            </label>
            <input
              id="password"
              type="password"
              formControlName="password"
              class="block w-full px-3.5 py-2.5 border border-[#C1C6D6] rounded-xl bg-[#F2F3FD]/60 text-sm text-[#191C23] placeholder:text-[#727785] focus:outline-none focus:bg-white focus:border-[#1A73E8] focus:ring-2 focus:ring-[#1A73E8]/20 transition-colors"
              placeholder="Digite sua senha"
              [class.border-[#BA1A1A]]="loginForm.get('password')?.invalid && loginForm.get('password')?.touched"
            />
          </div>

          @if (errorMessage()) {
            <div class="text-[#93000A] text-sm text-center bg-[#FFDAD6] border border-[#FFB4AB] p-2.5 rounded-xl">
              {{ errorMessage() }}
            </div>
          }

          <div class="pt-2">
            <button
              appButton
              variant="default"
              type="submit"
              class="gsuite-btn-primary w-full py-2.5"
              [disabled]="loginForm.invalid || isLoading()"
            >
              @if (isLoading()) {
                <span>Entrando...</span>
              } @else {
                <span>Entrar</span>
              }
            </button>
          </div>

          <div class="text-center pt-1">
            <p class="text-xs text-[#414754]">
              Esqueceu a senha? Solicite uma nova ao administrador.
            </p>
          </div>
        </form>
      </div>
    </div>
  `
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  icons = { logIn: LogIn };
  isLoading = signal(false);
  errorMessage = signal('');

  loginForm = this.fb.group({
    username: ['', [Validators.required]],
    password: ['', [Validators.required]]
  });

  onSubmit() {
    if (this.loginForm.valid) {
      this.isLoading.set(true);
      this.errorMessage.set('');

      const { username, password } = this.loginForm.value;

      this.authService.login(username!, password!).subscribe({
        next: () => {
          this.router.navigate(['/dashboard']);
        },
        error: (err) => {
          this.isLoading.set(false);
          this.errorMessage.set('Falha no login. Verifique suas credenciais.');
          console.error('Login error:', err);
        },
        complete: () => {
          this.isLoading.set(false);
        }
      });
    } else {
      this.loginForm.markAllAsTouched();
    }
  }
}
