import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ResetPasswordComponent } from './reset-password.component';
import { AuthService } from '../../../../core/services/auth.service';

describe('ResetPasswordComponent', () => {
  let resetPasswordSpy: jasmine.Spy;

  beforeEach(async () => {
    resetPasswordSpy = jasmine
      .createSpy('resetPassword')
      .and.returnValue(of({ message: 'Senha redefinida com sucesso.' }));

    await TestBed.configureTestingModule({
      imports: [ResetPasswordComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap({ token: 'tok-123' }) } },
        },
        { provide: AuthService, useValue: { resetPassword: resetPasswordSpy } },
      ],
    }).compileComponents();
  });

  it('deve ler token da query e enviar nova senha para AuthService.resetPassword', () => {
    const fixture = TestBed.createComponent(ResetPasswordComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.token()).toBe('tok-123');
    fixture.componentInstance.form.setValue({
      newPassword: 'NovaSenha123',
      confirmPassword: 'NovaSenha123',
    });
    fixture.componentInstance.onSubmit();

    expect(resetPasswordSpy).toHaveBeenCalledWith('tok-123', 'NovaSenha123');
    expect(fixture.componentInstance.successMessage()).toContain('Senha redefinida com sucesso');
  });
});
