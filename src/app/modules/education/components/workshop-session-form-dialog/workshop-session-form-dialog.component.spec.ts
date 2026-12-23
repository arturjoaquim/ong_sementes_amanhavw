import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { of } from 'rxjs';
import { WorkshopSessionFormDialogComponent } from './workshop-session-form-dialog.component';
import { WorkshopService } from '../../services/workshop.service';
import { AuthService } from '../../../../core/services/auth.service';
import { EmployeeService } from '../../services/employee.service';
import { StudentService } from '../../services/student.service';
import { NotificationService } from '../../../../shared/services/notification.service';

describe('WorkshopSessionFormDialogComponent', () => {
  let fixture: ComponentFixture<WorkshopSessionFormDialogComponent>;
  let component: WorkshopSessionFormDialogComponent;
  let workshopServiceSpy: jasmine.SpyObj<WorkshopService>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let employeeServiceSpy: jasmine.SpyObj<EmployeeService>;
  let studentServiceSpy: jasmine.SpyObj<StudentService>;
  let notificationSpy: jasmine.SpyObj<NotificationService>;
  let dialogRefSpy: jasmine.SpyObj<DialogRef<boolean>>;

  beforeEach(async () => {
    workshopServiceSpy = jasmine.createSpyObj('WorkshopService', [
      'getWorkshopsPreview',
      'createSession',
      'updateSession',
      'uploadSessionAttendanceList',
    ]);
    workshopServiceSpy.getWorkshopsPreview.and.returnValue(
      of({
        content: [
          {
            id: 10,
            name: 'Oficina de Artes',
            type: 'ARTES',
            active: true,
            totalEnrolled: 5,
            capacity: 20,
            enrollmentLimit: 20,
            sessionsCount: 1,
          },
        ],
        page: 0,
        size: 100,
        totalElements: 1,
        totalPages: 1,
      }),
    );
    workshopServiceSpy.createSession.and.returnValue(
      of({
        id: 99,
        workshopId: 10,
        date: '2026-12-23',
        description: 'Aula 1',
        participantsCount: 0,
        attendanceListLink: '',
        responsibleEducatorId: 33,
        responsibleEducatorName: 'Carlos Silva',
        presences: [],
      }),
    );

    authServiceSpy = jasmine.createSpyObj('AuthService', ['getUser', 'hasRole']);
    authServiceSpy.getUser.and.returnValue({
      id: 7,
      username: 'prof.carlos',
      employeeId: 33,
      employeeName: 'Carlos Silva',
    });
    authServiceSpy.hasRole.and.returnValue(false);

    employeeServiceSpy = jasmine.createSpyObj('EmployeeService', ['getEmployeeByUserId']);
    studentServiceSpy = jasmine.createSpyObj('StudentService', ['searchStudentsPreview']);
    notificationSpy = jasmine.createSpyObj('NotificationService', ['success', 'error']);
    dialogRefSpy = jasmine.createSpyObj('DialogRef', ['close']);

    await TestBed.configureTestingModule({
      imports: [WorkshopSessionFormDialogComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: DIALOG_DATA, useValue: { workshopId: 10 } },
        { provide: DialogRef, useValue: dialogRefSpy },
        { provide: WorkshopService, useValue: workshopServiceSpy },
        { provide: AuthService, useValue: authServiceSpy },
        { provide: EmployeeService, useValue: employeeServiceSpy },
        { provide: StudentService, useValue: studentServiceSpy },
        { provide: NotificationService, useValue: notificationSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(WorkshopSessionFormDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve usar employeeId do usuário autenticado sem chamar EmployeeService para professor', () => {
    expect(component.currentEducatorId).toBe(33);
    expect(employeeServiceSpy.getEmployeeByUserId).not.toHaveBeenCalled();

    component.sessionForm.patchValue({ description: 'Aula inaugural' });
    component.onSubmit();

    expect(workshopServiceSpy.createSession).toHaveBeenCalledWith(
      jasmine.objectContaining({
        workshopId: 10,
        responsibleEducatorId: 33,
        description: 'Aula inaugural',
      }),
    );
    expect(notificationSpy.error).not.toHaveBeenCalled();
  });
});
