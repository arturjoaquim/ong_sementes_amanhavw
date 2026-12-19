import { Component, input, output } from '@angular/core';
import { Eye, LucideAngularModule, User, Mail, Phone } from 'lucide-angular';
import { CardComponent } from '../../../../shared/components/card/card.component';
import { EmployeePreview } from '../../types/employee-preview.type';
import { CommonModule } from '@angular/common';
import { ButtonDirective } from '../../../../shared/directives/button.directive';
import { BadgeComponent } from '../../../../shared/components/badge/badge.component';
import { PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import { PositionTypeMap } from '../../../../shared/utils/lookup.enums';
import { PaginationState } from '../../../../shared/utils/pagination-state';

@Component({
  selector: 'app-employee-list',
  templateUrl: './employee-list.component.html',
  standalone: true,
  imports: [
    CommonModule,
    LucideAngularModule,
    ButtonDirective,
    CardComponent,
    BadgeComponent,
    PaginationComponent,
  ],
})
export class EmployeeListComponent {
  icons = {
    user: User,
    eye: Eye,
    mail: Mail,
    phone: Phone,
  };

  pagination = input.required<PaginationState<EmployeePreview>>();
  viewEmployeeDetail = output<EmployeePreview>();

  viewDetails(employee: EmployeePreview) {
    this.viewEmployeeDetail.emit(employee);
  }

  getPositionName(positionId: number): string {
    return PositionTypeMap[positionId]?.name || 'Não informado';
  }
}
