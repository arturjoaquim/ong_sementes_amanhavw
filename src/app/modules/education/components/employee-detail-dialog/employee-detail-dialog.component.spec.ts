import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Dialog, DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { EmployeeDetailDialogComponent } from './employee-detail-dialog.component';
import { EmployeeService } from '../../services/employee.service';
import { AuthService } from '../../../../core/services/auth.service';
import { ROLES } from '../../../../core/constants/roles';
import { EmployeeResponseDTO } from '../../types/dtos/employee-response.dto';

describe('EmployeeDetailDialogComponent', () => {
  const mockEmployee = {
    id: 1,
    positionId: 1,
    person: {
      personName: 'Carlos Souza',
      birthDate: '1990-01-01',
      address: {
        street: 'Rua A',
        streetNumber: '10',
        neighborhood: 'Centro',
        city: 'São Paulo',
        uf: 'SP',
        cep: '01001-000',
      },
      contact: {
        email: 'carlos@ong.org',
        mobilePhone: '(11) 99999-9999',
      },
      documents: [],
    },
  } as unknown as EmployeeResponseDTO;

  let hasAnyRoleSpy: jasmine.Spy;
  let dialogOpenSpy: jasmine.Spy;

  beforeEach(async () => {
    hasAnyRoleSpy = jasmine.createSpy('hasAnyRole').and.returnValue(false);
    dialogOpenSpy = jasmine.createSpy('open');

    await TestBed.configureTestingModule({
      imports: [EmployeeDetailDialogComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: DIALOG_DATA, useValue: { employee: mockEmployee } },
        { provide: DialogRef, useValue: { close: jasmine.createSpy('close') } },
        { provide: Dialog, useValue: { open: dialogOpenSpy } },
        { provide: EmployeeService, useValue: {} },
        { provide: AuthService, useValue: { hasAnyRole: hasAnyRoleSpy } },
      ],
    }).compileComponents();
  });

  it('deve ocultar botões de edição e bloquear editData sem permissão GERENCIAR_FUNCIONARIOS', () => {
    const fixture = TestBed.createComponent(EmployeeDetailDialogComponent);
    fixture.detectChanges();

    expect(hasAnyRoleSpy).toHaveBeenCalledWith(ROLES.GERENCIAR_FUNCIONARIOS);
    expect(fixture.nativeElement.textContent).not.toContain('Editar');

    fixture.componentInstance.editData('personal');
    expect(dialogOpenSpy).not.toHaveBeenCalled();
  });

  it('deve exibir botões de edição quando usuário possui GERENCIAR_FUNCIONARIOS', () => {
    hasAnyRoleSpy.and.returnValue(true);
    const fixture = TestBed.createComponent(EmployeeDetailDialogComponent);
    fixture.detectChanges();

    const editButtons = Array.from(
      fixture.nativeElement.querySelectorAll('app-section-header button') as NodeListOf<HTMLButtonElement>,
    );
    expect(editButtons.length).toBe(3);

    fixture.componentInstance.editData('personal');
    expect(dialogOpenSpy).toHaveBeenCalledTimes(1);
  });
});
