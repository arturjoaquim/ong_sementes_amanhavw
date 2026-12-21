import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Dialog } from '@angular/cdk/dialog';
import { of } from 'rxjs';
import { InitialDashboardComponent } from './initial-dashboard.component';
import { DashboardService } from '../../services/dashboard.service';
import { WorkshopService } from '../../../education/services/workshop.service';
import { AuthService } from '../../../../core/services/auth.service';
import { ROLES } from '../../../../core/constants/roles';

describe('InitialDashboardComponent', () => {
  let hasAnyRoleSpy: jasmine.Spy;

  beforeEach(async () => {
    hasAnyRoleSpy = jasmine.createSpy('hasAnyRole').and.returnValue(false);

    await TestBed.configureTestingModule({
      imports: [InitialDashboardComponent],
      providers: [
        provideZonelessChangeDetection(),
        {
          provide: DashboardService,
          useValue: {
            getStats: () => of({ totalStudents: 10, totalWorkshops: 2, totalEmployees: 5 }),
            getRecentActivities: () => of([]),
            getDistribution: () => of({ activeStudentsPercentage: 80, fullWorkshopsPercentage: 50 }),
          },
        },
        { provide: WorkshopService, useValue: {} },
        { provide: Dialog, useValue: { open: jasmine.createSpy('open') } },
        { provide: AuthService, useValue: { hasAnyRole: hasAnyRoleSpy } },
      ],
    }).compileComponents();
  });

  it('deve ocultar Acesso Rápido quando usuário não possui CRIAR_ALUNOS nem GERENCIAR_OFICINAS', () => {
    const fixture = TestBed.createComponent(InitialDashboardComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('Acesso Rápido');
    expect(fixture.nativeElement.textContent).not.toContain('Novo Aluno');
    expect(fixture.nativeElement.textContent).not.toContain('Nova Oficina');
  });

  it('deve exibir Novo Aluno apenas quando possuir CRIAR_ALUNOS', () => {
    hasAnyRoleSpy.and.callFake((...roles: string[]) => roles.includes(ROLES.CRIAR_ALUNOS));
    const fixture = TestBed.createComponent(InitialDashboardComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Novo Aluno');
    expect(fixture.nativeElement.textContent).not.toContain('Nova Oficina');
  });
});
