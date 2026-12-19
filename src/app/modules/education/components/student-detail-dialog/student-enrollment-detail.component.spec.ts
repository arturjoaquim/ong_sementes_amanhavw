import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { StudentEnrollmentDetailComponent } from './student-enrollment-detail.component';
import { StudentService } from '../../services/student.service';
import { Student } from '../../types/student.type';

describe('StudentEnrollmentDetailComponent', () => {
  let getStudentWorkshopsSpy: jasmine.Spy;
  let getStudentAttendedSessionsSpy: jasmine.Spy;

  const mockStudent = {
    id: 7,
    enrollmentDate: new Date('2026-02-01'),
    status: 'active',
    attendance: 92.5,
    periodId: 1,
    enrollmentOrigin: '1',
    accompaniedStatus: true,
    transportGuardianName: 'Maria Silva',
  } as Student;

  beforeEach(async () => {
    getStudentWorkshopsSpy = jasmine.createSpy('getStudentWorkshops').and.returnValue(
      of({
        content: [
          {
            workshopId: 1,
            workshopName: 'Informática',
            active: true,
            enrolledAt: '2026-02-10T09:00:00',
          },
        ],
        page: 0,
        size: 5,
        totalElements: 6,
        totalPages: 2,
      }),
    );

    getStudentAttendedSessionsSpy = jasmine
      .createSpy('getStudentAttendedSessions')
      .and.returnValue(
        of({
          content: [
            {
              sessionId: 10,
              workshopId: 1,
              workshopName: 'Informática',
              description: 'Aula 1',
              responsibleEducatorName: 'Prof. Carlos',
              sessionDate: '2026-03-01T14:00:00',
            },
          ],
          page: 0,
          size: 5,
          totalElements: 6,
          totalPages: 2,
        }),
      );

    await TestBed.configureTestingModule({
      imports: [StudentEnrollmentDetailComponent],
      providers: [
        provideZonelessChangeDetection(),
        {
          provide: StudentService,
          useValue: {
            getStudentWorkshops: getStudentWorkshopsSpy,
            getStudentAttendedSessions: getStudentAttendedSessionsSpy,
          },
        },
      ],
    }).compileComponents();
  });

  it('deve carregar oficinas matriculadas e sessões comparecidas paginadas no init', () => {
    const fixture = TestBed.createComponent(StudentEnrollmentDetailComponent);
    fixture.componentInstance.student = signal(mockStudent);
    fixture.detectChanges();

    expect(getStudentWorkshopsSpy).toHaveBeenCalledWith(7, 0, 5);
    expect(getStudentAttendedSessionsSpy).toHaveBeenCalledWith(7, 0, 5);
    expect(fixture.componentInstance.workshopsPagination.items().length).toBe(1);
    expect(fixture.componentInstance.sessionsPagination.items().length).toBe(1);
  });

  it('deve navegar para a próxima página de oficinas e sessões', () => {
    const fixture = TestBed.createComponent(StudentEnrollmentDetailComponent);
    fixture.componentInstance.student = signal(mockStudent);
    fixture.detectChanges();

    fixture.componentInstance.workshopsPagination.goTo(1);
    fixture.componentInstance.sessionsPagination.goTo(1);

    expect(getStudentWorkshopsSpy).toHaveBeenCalledWith(7, 1, 5);
    expect(getStudentAttendedSessionsSpy).toHaveBeenCalledWith(7, 1, 5);
  });
});
