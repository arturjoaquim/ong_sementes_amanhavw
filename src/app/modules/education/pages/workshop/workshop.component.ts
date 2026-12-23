import { Component, inject, OnInit, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { LucideAngularModule, Briefcase, Plus, CalendarPlus } from 'lucide-angular';
import { WorkshopSearchComponent } from '../../components/workshop-search/workshop-search.component';
import { WorkshopListComponent } from '../../components/workshop-list/workshop-list.component';
import { Workshop } from '../../types/workshop.type';
import { Dialog } from '@angular/cdk/dialog';
import { WorkshopFormDialogComponent } from '../../components/workshop-form-dialog/workshop-form-dialog.component';
import { WorkshopService } from '../../services/workshop.service';
import { WorkshopPreview } from '../../types/workshop-preview.type';
import { WorkshopSessionFormDialogComponent } from '../../components/workshop-session-form-dialog/workshop-session-form-dialog.component';
import { PageLayoutComponent } from '../../../../shared/components/page-layout/page-layout.component';
import { ButtonDirective } from '../../../../shared/directives/button.directive';
import { AuthService } from '../../../../core/services/auth.service';
import { ROLES } from '../../../../core/constants/roles';
import { createPaginationState } from '../../../../shared/utils/pagination-state';
import { NotificationService } from '../../../../shared/services/notification.service';

@Component({
  selector: 'app-workshop',
  templateUrl: './workshop.component.html',
  imports: [
    LucideAngularModule,
    WorkshopSearchComponent,
    WorkshopListComponent,
    PageLayoutComponent,
    ButtonDirective,
  ],
  standalone: true,
})
export class WorkshopComponent implements OnInit {
  private readonly notification = inject(NotificationService);
  private readonly authService = inject(AuthService);
  icons = {
    briefcase: Briefcase,
    plus: Plus,
    calendarPlus: CalendarPlus,
  };

  get canCreateWorkshop(): boolean {
    return this.authService.hasAnyRole(ROLES.GERENCIAR_OFICINAS);
  }

  get canCreateSession(): boolean {
    return this.authService.hasAnyRole(
      ROLES.GERENCIAR_OFICINAS,
      ROLES.CRIAR_E_EDITAR_SESSOES_PROPRIAS,
    );
  }

  dialog = inject(Dialog);
  router = inject(Router);
  workshopService = inject(WorkshopService);

  searchComponent = viewChild(WorkshopSearchComponent);
  readonly pagination = createPaginationState<WorkshopPreview>({
    onPageChange: (page, size) => this.searchComponent()?.loadPage(page, size),
  });

  ngOnInit() {
    this.loadWorkshops();
  }

  loadWorkshops() {
    if (this.searchComponent()) {
      this.searchComponent()?.search();
    } else {
      this.workshopService.getWorkshopsPreview().subscribe((res) => {
        this.pagination.setResult(res);
      });
    }
  }

  showWorkshopDetails(workshopPreview: WorkshopPreview) {
    this.router.navigate(['/workshops', workshopPreview.id]);
  }

  handleCreateWorkshop(workshop?: Workshop) {
    const dialogRef = this.dialog.open<Workshop>(WorkshopFormDialogComponent, {
      data: { workshop },
      width: '90vw',
      maxWidth: '800px',
    });

    dialogRef.closed.subscribe((result) => {
      if (result) {
        if (workshop) {
          this.workshopService.updateWorkshop(result);
        } else {
          this.workshopService.createWorkshop(result).subscribe({
            next: () => {
              this.notification.success('Oficina criada com sucesso!');
              this.loadWorkshops();
            },
            error: (err) => {
              console.error('Erro ao criar oficina', err);
              this.notification.error('Erro ao criar oficina.');
            },
          });
        }
      }
    });
  }

  handleCreateSession() {
    const dialogRef = this.dialog.open(WorkshopSessionFormDialogComponent, {
      width: '90vw',
      maxWidth: '500px',
    });

    dialogRef.closed.subscribe((result) => {
      if (result) {
        this.notification.success('Sessão criada com sucesso!');
        this.loadWorkshops();
      }
    });
  }
}
