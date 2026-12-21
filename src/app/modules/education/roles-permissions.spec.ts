import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection, signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { MessageService } from 'primeng/api';
import { AuthService, User } from '../../core/services/auth.service';
import { ROLES } from '../../core/constants/roles';
import { StudentComponent } from './pages/student/student.component';
import { StudentDetailComponent } from './pages/student-detail/student-detail.component';
import { StudentGeneralDetailComponent } from './components/student-detail-dialog/student-general-detail.component';
import { StudentFamilyDetailComponent } from './components/student-detail-dialog/student-family-detail.component';
import { StudentHealthDetailComponent } from './components/student-detail-dialog/student-health-detail.component';
import { StudentAcademicDetailComponent } from './components/student-detail-dialog/student-academic-detail.component';
import { StudentSocialDetailComponent } from './components/student-detail-dialog/student-social-detail.component';
import { WorkshopSearchComponent } from './components/workshop-search/workshop-search.component';
import { WorkshopDetailComponent } from './pages/workshop-detail/workshop-detail.component';
import { EmployeeSearchComponent } from './components/employee-search/employee-search.component';
import { ReportsBuilderComponent } from '../reports/pages/reports-builder/reports-builder.component';
import { Student } from './types/student.type';

describe('Matriz de Permissoes por Role nos Componentes', () => {
  let grantedRoles: Set<string>;
  let currentUser: User;
  let authServiceMock: jasmine.SpyObj<AuthService>;

  function createMinimalStudent(): Student {
    return {
      id: 1,
      status: 'active',
      enrollmentDate: new Date('2025-01-01'),
      enrollmentOrigin: '1',
      accompaniedStatus: false,
      transportGuardianName: '',
      periodId: 1,
      attendance: 95,
      avatar: '',
      emergencyContact: {} as any,
      notes: [],
      personData: {
        id: 10,
        personTypeId: 1,
        personName: 'Aluno Teste',
        birthDate: new Date('2015-01-01'),
        sexId: 1,
        motherName: '',
        fatherName: '',
        naturalnessId: 1,
        raceId: 0,
        documents: [],
        contact: undefined,
        address: undefined,
        education: {
          id: 1,
          institution: 'Escola Estadual',
          educationStatusId: 1,
          periodId: 1,
        } as any,
      },
      guardianRelashionship: [],
      socialInteractions: [],
      socialActivities: [],
      dwellingCondition: null,
      healthData: null,
    };
  }

  beforeEach(async () => {
    grantedRoles = new Set<string>();
    currentUser = { id: 42, username: 'tester', accessGroups: [] };

    authServiceMock = jasmine.createSpyObj('AuthService', ['hasRole', 'hasAnyRole', 'getUser']);
    authServiceMock.hasRole.and.callFake((role: string) => grantedRoles.has(role));
    authServiceMock.hasAnyRole.and.callFake((...roles: string[]) =>
      roles.some((r) => grantedRoles.has(r)),
    );
    authServiceMock.getUser.and.callFake(() => currentUser);

    await TestBed.configureTestingModule({
      imports: [
        StudentComponent,
        StudentDetailComponent,
        StudentGeneralDetailComponent,
        StudentFamilyDetailComponent,
        StudentHealthDetailComponent,
        StudentAcademicDetailComponent,
        StudentSocialDetailComponent,
        WorkshopSearchComponent,
        WorkshopDetailComponent,
        EmployeeSearchComponent,
        ReportsBuilderComponent,
      ],
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        MessageService,
        { provide: AuthService, useValue: authServiceMock },
      ],
    }).compileComponents();
  });

  describe('Modulo de Estudantes e LGPD', () => {
    it('StudentComponent deve exigir CRIAR_ALUNOS para exibir botao de cadastro', () => {
      const fixture = TestBed.createComponent(StudentComponent);
      fixture.detectChanges();
      expect(fixture.componentInstance.canCreateStudent).toBeFalse();
      expect(fixture.nativeElement.textContent).not.toContain('Adicionar Estudante');

      grantedRoles = new Set([ROLES.CRIAR_ALUNOS]);
      const fixtureAllowed = TestBed.createComponent(StudentComponent);
      fixtureAllowed.detectChanges();
      expect(fixtureAllowed.componentInstance.canCreateStudent).toBeTrue();
      expect(fixtureAllowed.nativeElement.textContent).toContain('Adicionar Estudante');
    });

    it('StudentDetailComponent deve exibir abas Familia e Saude apenas para roles permitidas', () => {
      grantedRoles = new Set([ROLES.VISUALIZAR_ALUNOS]);
      const fixtureBasic = TestBed.createComponent(StudentDetailComponent);
      expect(fixtureBasic.componentInstance.tabs.map((t) => t.id)).toEqual(['general', 'academic']);

      grantedRoles = new Set([ROLES.VISUALIZAR_ALUNOS, ROLES.VISUALIZAR_DADOS_PESSOAIS_ALUNOS]);
      const fixturePersonal = TestBed.createComponent(StudentDetailComponent);
      expect(fixturePersonal.componentInstance.tabs.map((t) => t.id)).toEqual([
        'general',
        'family',
        'academic',
      ]);

      grantedRoles = new Set([ROLES.VISUALIZAR_ALUNOS, ROLES.GERENCIAR_SAUDE_ALUNOS]);
      const fixtureHealth = TestBed.createComponent(StudentDetailComponent);
      expect(fixtureHealth.componentInstance.tabs.map((t) => t.id)).toEqual([
        'general',
        'health',
        'academic',
      ]);

      grantedRoles = new Set([ROLES.VISUALIZAR_ALUNOS, ROLES.VISUALIZAR_DADOS_SENSIVEIS_ALUNOS]);
      const fixtureSensitive = TestBed.createComponent(StudentDetailComponent);
      expect(fixtureSensitive.componentInstance.tabs.map((t) => t.id)).toEqual([
        'general',
        'family',
        'health',
        'academic',
      ]);
    });

    it('StudentGeneralDetailComponent deve respeitar EDITAR_ALUNOS, VISUALIZAR_DADOS_PESSOAIS_ALUNOS e VISUALIZAR_DADOS_SENSIVEIS_ALUNOS', () => {
      const fixture = TestBed.createComponent(StudentGeneralDetailComponent);
      fixture.componentInstance.student = signal(createMinimalStudent());
      fixture.detectChanges();

      expect(fixture.componentInstance.canEditStudent).toBeFalse();
      expect(fixture.componentInstance.canViewPersonalData).toBeFalse();
      expect(fixture.componentInstance.canViewSensitiveData).toBeFalse();

      grantedRoles = new Set([
        ROLES.EDITAR_ALUNOS,
        ROLES.VISUALIZAR_DADOS_PESSOAIS_ALUNOS,
        ROLES.VISUALIZAR_DADOS_SENSIVEIS_ALUNOS,
      ]);
      expect(fixture.componentInstance.canEditStudent).toBeTrue();
      expect(fixture.componentInstance.canViewPersonalData).toBeTrue();
      expect(fixture.componentInstance.canViewSensitiveData).toBeTrue();
    });

    it('StudentFamilyDetailComponent deve ocultar dados sensiveis e botoes de edicao/adicao sem roles', () => {
      grantedRoles = new Set([ROLES.VISUALIZAR_DADOS_PESSOAIS_ALUNOS]);
      const fixture = TestBed.createComponent(StudentFamilyDetailComponent);
      fixture.componentInstance.student = signal(createMinimalStudent());
      fixture.detectChanges();

      const text = fixture.nativeElement.textContent;
      expect(text).not.toContain('Dados da Família');
      expect(text).not.toContain('Vivência Domiciliar');
      expect(text).not.toContain('Membros da Família');
      expect(text).not.toContain('Adicionar Responsável');
      expect(text).not.toContain('Adicionar Familiar');

      grantedRoles = new Set([ROLES.VISUALIZAR_DADOS_SENSIVEIS_ALUNOS, ROLES.GERENCIAR_RESPONSAVEIS]);
      const fixtureAllowed = TestBed.createComponent(StudentFamilyDetailComponent);
      fixtureAllowed.componentInstance.student = signal(createMinimalStudent());
      fixtureAllowed.detectChanges();

      const allowedText = fixtureAllowed.nativeElement.textContent;
      expect(allowedText).toContain('Dados da Família');
      expect(allowedText).toContain('Vivência Domiciliar');
      expect(allowedText).toContain('Membros da Família');
      expect(allowedText).toContain('Adicionar Responsável');
      expect(allowedText).toContain('Adicionar Familiar');
    });

    it('StudentHealthDetailComponent deve ocultar Dados de Saude e botoes sem GERENCIAR_SAUDE_ALUNOS / VISUALIZAR_DADOS_SENSIVEIS_ALUNOS', () => {
      grantedRoles = new Set([ROLES.VISUALIZAR_ALUNOS]);
      const fixture = TestBed.createComponent(StudentHealthDetailComponent);
      fixture.componentInstance.student = signal(createMinimalStudent());
      fixture.detectChanges();

      const text = fixture.nativeElement.textContent;
      expect(text).not.toContain('Dados de Saúde');
      expect(text).not.toContain('Adicionar Medicamento');
      expect(text).not.toContain('Adicionar Tratamento Médico');

      grantedRoles = new Set([ROLES.VISUALIZAR_DADOS_SENSIVEIS_ALUNOS, ROLES.GERENCIAR_SAUDE_ALUNOS]);
      const fixtureAllowed = TestBed.createComponent(StudentHealthDetailComponent);
      fixtureAllowed.componentInstance.student = signal(createMinimalStudent());
      fixtureAllowed.detectChanges();

      const allowedText = fixtureAllowed.nativeElement.textContent;
      expect(allowedText).toContain('Dados de Saúde');
      expect(allowedText).toContain('Adicionar Medicamento');
      expect(allowedText).toContain('Adicionar Tratamento Médico');
    });

    it('StudentAcademicDetailComponent e StudentSocialDetailComponent devem exigir EDITAR_ALUNOS', () => {
      const academicFixture = TestBed.createComponent(StudentAcademicDetailComponent);
      academicFixture.componentInstance.student = signal(createMinimalStudent());
      academicFixture.detectChanges();
      expect(academicFixture.componentInstance.canEditStudent).toBeFalse();

      const socialFixture = TestBed.createComponent(StudentSocialDetailComponent);
      socialFixture.componentInstance.student = signal(createMinimalStudent());
      socialFixture.detectChanges();
      expect(socialFixture.componentInstance.canEditStudent).toBeFalse();
      expect(socialFixture.nativeElement.textContent).not.toContain('Adicionar Atividade');

      grantedRoles = new Set([ROLES.EDITAR_ALUNOS]);
      expect(academicFixture.componentInstance.canEditStudent).toBeTrue();

      const socialAllowed = TestBed.createComponent(StudentSocialDetailComponent);
      socialAllowed.componentInstance.student = signal(createMinimalStudent());
      socialAllowed.detectChanges();
      expect(socialAllowed.nativeElement.textContent).toContain('Adicionar Atividade');
    });
  });

  describe('Modulo de Oficinas, Sessoes e Presencas', () => {
    it('WorkshopSearchComponent deve distinguir GERENCIAR_OFICINAS de CRIAR_E_EDITAR_SESSOES_PROPRIAS', () => {
      const fixture = TestBed.createComponent(WorkshopSearchComponent);

      grantedRoles = new Set([ROLES.VISUALIZAR_OFICINAS]);
      expect(fixture.componentInstance.canCreateWorkshop).toBeFalse();
      expect(fixture.componentInstance.canCreateSession).toBeFalse();

      grantedRoles = new Set([ROLES.VISUALIZAR_OFICINAS, ROLES.CRIAR_E_EDITAR_SESSOES_PROPRIAS]);
      expect(fixture.componentInstance.canCreateWorkshop).toBeFalse();
      expect(fixture.componentInstance.canCreateSession).toBeTrue();

      grantedRoles = new Set([ROLES.GERENCIAR_OFICINAS]);
      expect(fixture.componentInstance.canCreateWorkshop).toBeTrue();
      expect(fixture.componentInstance.canCreateSession).toBeTrue();
    });

    it('WorkshopDetailComponent deve aplicar autoria em CRIAR_E_EDITAR_SESSOES_PROPRIAS, REGISTRAR_PRESENCAS_SESSOES_PROPRIAS, INATIVAR_SESSOES, MATRICULAR_OFICINAS e REGISTRAR_PRESENCAS', () => {
      const fixture = TestBed.createComponent(WorkshopDetailComponent);
      const comp = fixture.componentInstance;

      const ownSession = {
        id: 1,
        description: 'Minha aula',
        attendanceListLink: '',
        responsibleEducatorId: 1,
        responsibleEducatorName: 'Prof',
        participantsCount: 0,
        presences: [],
        createdById: 42,
      };
      const otherSession = { ...ownSession, id: 2, createdById: 99 };

      grantedRoles = new Set([
        ROLES.CRIAR_E_EDITAR_SESSOES_PROPRIAS,
        ROLES.REGISTRAR_PRESENCAS_SESSOES_PROPRIAS,
      ]);
      expect(comp.canManageWorkshop).toBeFalse();
      expect(comp.canManageEnrollments).toBeFalse();
      expect(comp.canCreateSession).toBeTrue();
      expect(comp.canInactivateSession).toBeFalse();
      expect(comp.canRegisterPresence).toBeTrue();
      expect(comp.canRegisterSessionPresence(ownSession)).toBeTrue();
      expect(comp.canRegisterSessionPresence(otherSession)).toBeFalse();
      expect(comp.canEditSession(ownSession)).toBeTrue();
      expect(comp.canEditSession(otherSession)).toBeFalse();

      grantedRoles = new Set([ROLES.GERENCIAR_OFICINAS, ROLES.MATRICULAR_OFICINAS]);
      expect(comp.canEditSession(otherSession)).toBeTrue();
      expect(comp.canManageEnrollments).toBeTrue();

      grantedRoles = new Set([ROLES.INATIVAR_SESSOES, ROLES.REGISTRAR_PRESENCAS]);
      expect(comp.canInactivateSession).toBeTrue();
      expect(comp.canRegisterPresence).toBeTrue();
      expect(comp.canRegisterSessionPresence(otherSession)).toBeTrue();
    });
  });

  describe('Modulos de Funcionarios e Relatorios', () => {
    it('EmployeeSearchComponent deve exigir GERENCIAR_FUNCIONARIOS para criar funcionario', () => {
      const fixture = TestBed.createComponent(EmployeeSearchComponent);
      expect(fixture.componentInstance.canManageEmployees).toBeFalse();

      grantedRoles = new Set([ROLES.GERENCIAR_FUNCIONARIOS]);
      expect(fixture.componentInstance.canManageEmployees).toBeTrue();
    });

    it('ReportsBuilderComponent deve exigir GERENCIAR_MODELOS_RELATORIOS para gerenciar modelos', () => {
      const fixture = TestBed.createComponent(ReportsBuilderComponent);
      expect(fixture.componentInstance.canManageTemplates).toBeFalse();

      grantedRoles = new Set([ROLES.GERENCIAR_MODELOS_RELATORIOS]);
      expect(fixture.componentInstance.canManageTemplates).toBeTrue();
    });
  });
});
