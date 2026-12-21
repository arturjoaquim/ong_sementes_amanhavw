import { CommonModule } from '@angular/common';
import { Component, Input, OnInit, Signal, inject } from '@angular/core';
import {
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Layers,
  MapPin,
  UserCheck,
} from 'lucide-angular';
import { CardComponent } from '../../../../shared/components/card/card.component';
import { BadgeComponent } from '../../../../shared/components/badge/badge.component';
import { ButtonDirective } from '../../../../shared/directives/button.directive';
import { PaginationState } from '../../../../shared/utils/pagination-state';
import { EnrollmentOriginMap, PeriodMap } from '../../../../shared/utils/lookup.enums';
import { StudentService } from '../../services/student.service';
import {
  Student,
  StudentAttendedSession,
  StudentWorkshop,
} from '../../types/student.type';
import { DetailFieldComponent } from './detail-field.component';
import { SectionHeaderComponent } from './section-header.component';

@Component({
  selector: 'app-student-enrollment-detail',
  standalone: true,
  imports: [
    CommonModule,
    CardComponent,
    BadgeComponent,
    ButtonDirective,
    SectionHeaderComponent,
    DetailFieldComponent,
  ],
  templateUrl: './student-enrollment-detail.component.html',
})
export class StudentEnrollmentDetailComponent implements OnInit {
  @Input({ required: true }) student!: Signal<Student>;

  private readonly studentService = inject(StudentService);

  readonly icons = {
    calendar: Calendar,
    clock: Clock,
    mapPin: MapPin,
    userCheck: UserCheck,
    clipboardList: ClipboardList,
    layers: Layers,
    checkCircle: CheckCircle2,
  };

  readonly workshopsPagination = new PaginationState<StudentWorkshop>({
    pageSize: 5,
    fetcher: (page, size) =>
      this.studentService.getStudentWorkshops(this.student().id, page, size),
  });

  readonly sessionsPagination = new PaginationState<StudentAttendedSession>({
    pageSize: 5,
    fetcher: (page, size) =>
      this.studentService.getStudentAttendedSessions(this.student().id, page, size),
  });

  ngOnInit(): void {
    this.workshopsPagination.loadPage(0);
    this.sessionsPagination.loadPage(0);
  }

  get periodLabel(): string {
    return PeriodMap[this.student().periodId]?.descricao ?? 'Não informado';
  }

  get enrollmentOriginLabel(): string {
    const raw = this.student().enrollmentOrigin;
    const numericOrigin = Number(raw);
    if (!Number.isNaN(numericOrigin) && EnrollmentOriginMap[numericOrigin]) {
      return EnrollmentOriginMap[numericOrigin].descricao;
    }
    return raw || 'Não informado';
  }

  get companionLabel(): string {
    const s = this.student();
    if (s.accompaniedStatus === false) {
      return 'Vai desacompanhado';
    }
    return s.transportGuardianName || 'Sim (nome não informado)';
  }
}
