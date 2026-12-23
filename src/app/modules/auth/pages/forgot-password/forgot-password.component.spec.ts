import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ForgotPasswordComponent } from './forgot-password.component';
import { AuthService } from '../../../../core/services/auth.service';

describe('ForgotPasswordComponent', () => {
  let forgotPasswordSpy: jasmine.Spy;

  beforeEach(async () => {
    forgotPasswordSpy = jasmine
      .createSpy('forgotPassword')
      .and.returnValue(of({ message: 'Se existir uma conta ativa, enviaremos instruções.' }));

    await TestBed.configureTestingModule({
      imports: [ForgotPasswordComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: AuthService, useValue: { forgotPassword: forgotPasswordSpy } },
      ],
    }).compileComponents();
  });

  it('deve enviar solicitação de recuperação e exibir mensagem genérica', () => {
    const fixture = TestBed.createComponent(ForgotPasswordComponent);
    fixture.detectChanges();

    fixture.componentInstance.form.setValue({ loginOrEmail: 'educador@ong.org.br' });
    fixture.componentInstance.onSubmit();
    fixture.detectChanges();

    expect(forgotPasswordSpy).toHaveBeenCalledWith('educador@ong.org.br');
    expect(fixture.componentInstance.successMessage()).toContain('Se existir uma conta ativa');
  });
});
