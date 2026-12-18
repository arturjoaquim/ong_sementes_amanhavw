import { Component, inject, OnInit, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { LucideAngularModule, Briefcase } from 'lucide-angular';
import { WorkshopSearchComponent } from '../../components/workshop-search/workshop-search.component';
import { WorkshopListComponent } from '../../components/workshop-list/workshop-list.component';
import { Workshop } from '../../types/workshop.type';
import { Dialog } from '@angular/cdk/dialog';
import { WorkshopFormDialogComponent } from '../../components/workshop-form-dialog/workshop-form-dialog.component';
import { WorkshopService } from '../../services/workshop.service';
import { WorkshopPreview } from '../../types/workshop-preview.type';
import { WorkshopSessionFormDialogComponent } from '../../components/workshop-session-form-dialog/workshop-session-form-dialog.component';
import { PageLayoutComponent } from '../../../../shared/components/page-layout/page-layout.component';
import { PagedResponse } from '../../../../shared/types/paged-response.type';

@Component({
  selector: 'app-workshop',
  templateUrl: './workshop.component.html',
  imports: [
    LucideAngularModule,
    WorkshopSearchComponent,
    WorkshopListComponent,
    PageLayoutComponent,
  ],
  standalone: true,
})
export class WorkshopComponent implements OnInit {
  icons = {
    briefcase: Briefcase,
  };

  dialog = inject(Dialog);
  router = inject(Router);
  workshopService = inject(WorkshopService);

  searchComponent = viewChild(WorkshopSearchComponent);
  workshops = signal<WorkshopPreview[]>([]);
  page = signal<number>(0);
  totalElements = signal<number>(0);
  totalPages = signal<number>(0);

  ngOnInit() {
    this.loadWorkshops();
  }

  loadWorkshops() {
    if (this.searchComponent()) {
      this.searchComponent()?.search();
    } else {
      this.workshopService.getWorkshopsPreview().subscribe((res) => {
        this.showListResult(res);
      });
    }
  }

  showListResult(result: PagedResponse<WorkshopPreview>) {
    this.workshops.set(result.content);
    this.page.set(result.page);
    this.totalElements.set(result.totalElements);
    this.totalPages.set(result.totalPages);
  }

  onPageChange(nextPage: number) {
    this.searchComponent()?.loadPage(nextPage);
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
              alert('Oficina criada com sucesso!');
              this.loadWorkshops();
            },
            error: (err) => {
              console.error('Erro ao criar oficina', err);
              alert('Erro ao criar oficina.');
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
        alert('Sessão criada com sucesso!');
        this.loadWorkshops();
      }
    });
  }
}
