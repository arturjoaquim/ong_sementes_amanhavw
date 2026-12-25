import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { LucideAngularModule, ArrowLeft, Briefcase, Calendar, MapPin, Users, Clock, Link, Pencil, Trash2, Plus, UserPlus, UserMinus, CheckSquare, AlertCircle } from 'lucide-angular';
import { Dialog } from '@angular/cdk/dialog';
import { Workshop, WorkshopParticipant, WorkshopSession } from '../../types/workshop.type';
import { WorkshopService } from '../../services/workshop.service';
import { PageLayoutComponent } from '../../../../shared/components/page-layout/page-layout.component';
import { CardComponent } from '../../../../shared/components/card/card.component';
import { BadgeComponent } from '../../../../shared/components/badge/badge.component';
import { ButtonDirective } from '../../../../shared/directives/button.directive';
import { SectionHeaderComponent } from '../../components/student-detail-dialog/section-header.component';
import { DynamicFormDialogComponent } from '../../../../shared/components/dynamic-form-dialog/dynamic-form-dialog.component';
import { WorkshopSessionFormDialogComponent } from '../../components/workshop-session-form-dialog/workshop-session-form-dialog.component';
import { WorkshopPresenceDialogComponent } from '../../components/workshop-presence-dialog/workshop-presence-dialog.component';
import { WorkshopEnrollmentDialogComponent } from '../../components/workshop-enrollment-dialog/workshop-enrollment-dialog.component';
import { PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import { createPaginationState } from '../../../../shared/utils/pagination-state';
import { downloadSessionAttendanceList } from '../../utils/attendance-list.util';
import { AuthService } from '../../../../core/services/auth.service';
import { ROLES } from '../../../../core/constants/roles';
import { NotificationService } from '../../../../shared/services/notification.service';
import { ConfirmationService } from 'primeng/api';
import { confirmAction } from '../../../../shared/utils/confirm-action.util';

@Component({
  selector: 'app-workshop-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    LucideAngularModule,
    PageLayoutComponent,
    CardComponent,
    BadgeComponent,
    ButtonDirective,
    SectionHeaderComponent,
    PaginationComponent,
  ],
  templateUrl: './workshop-detail.component.html',
})
export class WorkshopDetailComponent implements OnInit {
  private readonly notification = inject(NotificationService);
  private readonly confirmationService = inject(ConfirmationService, { optional: true });
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private dialog = inject(Dialog);
  private workshopService = inject(WorkshopService);
  private authService = inject(AuthService);

  get canManageWorkshop(): boolean {
    return this.authService.hasAnyRole(ROLES.GERENCIAR_OFICINAS);
  }

  get canManageEnrollments(): boolean {
    return this.authService.hasAnyRole(ROLES.MATRICULAR_OFICINAS);
  }

  get canCreateSession(): boolean {
    return this.authService.hasAnyRole(ROLES.GERENCIAR_OFICINAS, ROLES.CRIAR_E_EDITAR_SESSOES_PROPRIAS);
  }

  get canInactivateSession(): boolean {
    return this.authService.hasAnyRole(ROLES.INATIVAR_SESSOES);
  }

  get canRegisterPresence(): boolean {
    return this.authService.hasAnyRole(
      ROLES.REGISTRAR_PRESENCAS,
      ROLES.REGISTRAR_PRESENCAS_SESSOES_PROPRIAS,
    );
  }

  canRegisterSessionPresence(session: WorkshopSession): boolean {
    if (this.authService.hasAnyRole(ROLES.REGISTRAR_PRESENCAS)) return true;
    if (!this.authService.hasAnyRole(ROLES.REGISTRAR_PRESENCAS_SESSOES_PROPRIAS)) return false;
    const currentUserId = this.authService.getUser()?.id;
    return currentUserId != null && session.createdById === currentUserId;
  }

  canEditSession(session: WorkshopSession): boolean {
    if (this.canManageWorkshop) return true;
    if (!this.authService.hasAnyRole(ROLES.CRIAR_E_EDITAR_SESSOES_PROPRIAS)) return false;
    const currentUserId = this.authService.getUser()?.id;
    return currentUserId != null && session.createdById === currentUserId;
  }

  workshop = signal<Workshop | null>(null);
  readonly sessionsPagination = createPaginationState<WorkshopSession>({
    pageSize: 5,
    fetcher: (page, size) =>
      this.workshopService.getWorkshopSessions(this.workshop()!.id, page, size),
  });
  readonly enrollmentsPagination = createPaginationState<WorkshopParticipant>({
    pageSize: 5,
    fetcher: (page, size) =>
      this.workshopService.getWorkshopEnrollments(this.workshop()!.id, page, size),
  });
  loading = signal<boolean>(true);
  errorMessage = signal<string | null>(null);

  icons = {
    arrowLeft: ArrowLeft,
    briefcase: Briefcase,
    calendar: Calendar,
    mapPin: MapPin,
    users: Users,
    clock: Clock,
    link: Link,
    pencil: Pencil,
    trash: Trash2,
    plus: Plus,
    userPlus: UserPlus,
    userMinus: UserMinus,
    checkSquare: CheckSquare,
    alertCircle: AlertCircle,
  };

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loadWorkshop(Number(id));
    } else {
      this.errorMessage.set('Identificador da oficina não informado.');
      this.loading.set(false);
    }
  }

  loadWorkshop(id: number): void {
    this.loading.set(true);
    this.workshopService.getWorkshopById(id).subscribe({
      next: (data) => {
        this.workshop.set(data);
        this.loading.set(false);
        this.sessionsPagination.loadPage(0);
        this.enrollmentsPagination.loadPage(0);
      },
      error: (err) => {
        console.error('Erro ao carregar detalhes da oficina', err);
        this.errorMessage.set('Não foi possível carregar os dados da oficina.');
        this.loading.set(false);
      },
    });
  }

  reloadWorkshop(): void {
    const current = this.workshop();
    if (current) {
      this.workshopService.getWorkshopById(current.id).subscribe((w) => {
        this.workshop.set(w);
      });
      this.sessionsPagination.reload();
      this.enrollmentsPagination.reload();
    }
  }

  back(): void {
    this.router.navigate(['/workshops']);
  }

  getStatusColor(active: boolean | undefined): string {
    return active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700';
  }

  editGeneralInfo(): void {
    const w = this.workshop();
    if (!w) return;

    const formConfig = [
      { name: 'name', label: 'Nome da Oficina', type: 'text', required: true },
      { name: 'enrollmentLimit', label: 'Limite de Participantes', type: 'text', required: true },
      {
        name: 'active',
        label: 'Ativa',
        type: 'select',
        options: [
          { value: true, viewValue: 'Sim' },
          { value: false, viewValue: 'Não' },
        ],
        required: true,
      },
    ];

    const dialogRef = this.dialog.open(DynamicFormDialogComponent, {
      data: {
        title: 'Editar Informações Gerais',
        formConfig,
        initialData: {
          name: w.name,
          enrollmentLimit: w.enrollmentLimit,
          active: w.active,
        },
      },
    });

    dialogRef.closed.subscribe((result: any) => {
      if (result) {
        const updatedWorkshop = { ...w, ...result };
        this.workshopService.updateWorkshop(updatedWorkshop).subscribe({
          next: () => {
            this.notification.success('Informações atualizadas com sucesso!');
            this.reloadWorkshop();
          },
          error: () => {
            this.notification.error('Erro ao atualizar informações.');
          },
        });
        this.workshop.set(updatedWorkshop);
      }
    });
  }

  addSession(): void {
    const w = this.workshop();
    if (!w) return;

    const dialogRef = this.dialog.open(WorkshopSessionFormDialogComponent, {
      data: { workshopId: w.id },
      width: '90vw',
      maxWidth: '500px',
    });

    dialogRef.closed.subscribe((result: any) => {
      if (result) {
        this.reloadWorkshop();
      }
    });
  }

  editSession(session: WorkshopSession): void {
    const w = this.workshop();
    if (!w) return;

    const dialogRef = this.dialog.open(WorkshopSessionFormDialogComponent, {
      data: { workshopId: w.id, session },
      width: '90vw',
      maxWidth: '500px',
    });

    dialogRef.closed.subscribe((result: any) => {
      if (result) {
        this.reloadWorkshop();
      }
    });
  }

  downloadAttendanceList(session: WorkshopSession): void {
    downloadSessionAttendanceList(this.workshopService, session, (msg) => this.notification.error(msg));
  }

  deleteSession(sessionId: number): void {
    confirmAction(this.confirmationService, {
      header: 'Inativar sessão',
      message: 'Tem certeza que deseja inativar esta sessão?',
      acceptLabel: 'Inativar',
      accept: () => {
        this.workshopService.inactivateSession(sessionId).subscribe({
          next: () => {
            this.sessionsPagination.loadPage(this.sessionsPagination.page());
          },
          error: () => {
            this.notification.error('Erro ao inativar sessão.');
          },
        });
      },
    });
  }

  addEnrollment(): void {
    const w = this.workshop();
    if (!w) return;

    const dialogRef = this.dialog.open<boolean>(WorkshopEnrollmentDialogComponent, {
      data: {
        workshopId: w.id,
        enrolledStudentIds: (w.enrolledStudents ?? []).map((s) => s.studentId),
      },
      width: '90vw',
      maxWidth: '500px',
    });

    dialogRef.closed.subscribe((enrolled) => {
      if (enrolled) {
        this.reloadWorkshop();
      }
    });
  }

  removeEnrollment(studentId: number): void {
    const w = this.workshop();
    if (!w) return;

    confirmAction(this.confirmationService, {
      header: 'Remover matrícula',
      message: 'Tem certeza que deseja remover a matrícula deste aluno?',
      acceptLabel: 'Remover',
      accept: () => {
        this.workshopService.unenrollStudent(w.id, studentId).subscribe({
          next: () => {
            this.notification.success('Matrícula removida com sucesso!');
            this.reloadWorkshop();
          },
          error: (err) => {
            console.error('Erro ao remover matrícula', err);
            this.notification.error('Erro ao remover matrícula.');
          },
        });
      },
    });
  }

  managePresences(session: WorkshopSession): void {
    const w = this.workshop();
    if (!w) return;

    const dialogRef = this.dialog.open<number[]>(WorkshopPresenceDialogComponent, {
      data: {
        session: session,
        enrolledStudents: w.enrolledStudents,
      },
      width: '90vw',
      maxWidth: '500px',
    });

    dialogRef.closed.subscribe((result: number[] | undefined) => {
      if (result) {
        this.workshopService.updateSessionPresences(session.id, result).subscribe({
          next: () => {
            this.notification.success('Presenças atualizadas com sucesso!');
            this.reloadWorkshop();
          },
          error: (err) => {
            console.error('Erro ao atualizar presenças', err);
            this.notification.error('Erro ao atualizar presenças.');
          },
        });
      }
    });
  }
}
