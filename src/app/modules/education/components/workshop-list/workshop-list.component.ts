import { Component, input, output } from '@angular/core';
import { Eye, LucideAngularModule, Users, Clock } from 'lucide-angular';
import { BadgeComponent } from '../../../../shared/components/badge/badge.component';
import { CardComponent } from '../../../../shared/components/card/card.component';
import { WorkshopPreview } from '../../types/workshop-preview.type';
import { CommonModule } from '@angular/common';
import { ButtonDirective } from '../../../../shared/directives/button.directive';
import { PaginationComponent } from '../../../../shared/components/pagination/pagination.component';

@Component({
  selector: 'app-workshop-list',
  templateUrl: './workshop-list.component.html',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, BadgeComponent, ButtonDirective, CardComponent, PaginationComponent],
})
export class WorkshopListComponent {
  icons = {
    users: Users,
    eye: Eye,
    clock: Clock,
  };

  workshops = input<WorkshopPreview[]>([]);
  page = input<number>(0);
  totalElements = input<number>(0);
  totalPages = input<number>(0);
  viewWorkshopDetail = output<WorkshopPreview>();
  pageChange = output<number>();

  viewDetails(workshop: WorkshopPreview) {
    this.viewWorkshopDetail.emit(workshop);
  }

  getStatusColor(active: boolean): string {
    return active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700';
  }
}
