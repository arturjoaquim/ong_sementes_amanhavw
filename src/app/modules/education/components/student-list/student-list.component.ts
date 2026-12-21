import { Component, input, output } from '@angular/core';
import { Eye, LucideAngularModule, Phone } from 'lucide-angular';
import { BadgeComponent } from '../../../../shared/components/badge/badge.component';
import {
  AvatarComponent,
  AvatarFallbackComponent,
} from '../../../../shared/components/avatar/avatar.component';
import { StudentPreview } from '../../types/student-preview.type';
import { ButtonDirective } from '../../../../shared/directives/button.directive';
import { DecimalPipe } from '@angular/common';
import { PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import { PaginationState } from '../../../../shared/utils/pagination-state';
import { formatPhone } from '../../../../shared/utils/brazilian-masks.util';

@Component({
  selector: 'app-student-list',
  templateUrl: './student-list.component.html',
  standalone: true,
  imports: [
    LucideAngularModule,
    BadgeComponent,
    ButtonDirective,
    AvatarComponent,
    AvatarFallbackComponent,
    DecimalPipe,
    PaginationComponent,
  ],
})
export class StudentListComponent {
  icons = {
    phone: Phone,
    eye: Eye,
  };

  pagination = input.required<PaginationState<StudentPreview>>();
  viewStudentDetail = output<StudentPreview>();

  viewDetails(student: StudentPreview) {
    this.viewStudentDetail.emit(student);
  }

  getInitials = (name: string): string => {
    if (!name) return '';
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((n) => n[0]?.toUpperCase() || '')
      .join('');
  };

  getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-700';
      case 'inactive':
        return 'bg-gray-100 text-gray-700';
      case 'graduated':
        return 'bg-blue-100 text-blue-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  getStatusLabel = (status: string): string => {
    switch (status) {
      case 'active':
        return 'Ativo';
      case 'inactive':
        return 'Inativo';
      case 'graduated':
        return 'Graduado';
      default:
        return status;
    }
  };

  formatPhoneDisplay = (phone: string | null | undefined): string => {
    if (!phone) return 'Não informado';
    return formatPhone(phone) || phone;
  };

  getAttendanceColor = (attendance: number) => {
    if (attendance >= 90) return 'text-green-600';
    if (attendance >= 75) return 'text-orange-600';
    return 'text-red-600';
  };
}
