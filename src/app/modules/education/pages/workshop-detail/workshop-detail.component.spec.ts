import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { WorkshopDetailComponent } from './workshop-detail.component';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { WorkshopService } from '../../services/workshop.service';
import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { of } from 'rxjs';
import { Workshop } from '../../types/workshop.type';
import { WorkshopEnrollmentDialogComponent } from '../../components/workshop-enrollment-dialog/workshop-enrollment-dialog.component';

describe('WorkshopDetailComponent', () => {
  let component: WorkshopDetailComponent;
  let fixture: ComponentFixture<WorkshopDetailComponent>;
  let mockWorkshopService: jasmine.SpyObj<WorkshopService>;
  let mockDialog: jasmine.SpyObj<Dialog>;

  const dummyWorkshop: Workshop = {
    id: 10,
    name: 'Oficina de Robótica',
    enrollmentLimit: 20,
    active: true,
    enrolledStudents: [
      { id: 1, studentId: 99, studentName: 'Maria' },
    ],
    sessions: [],
  };

  beforeEach(async () => {
    mockWorkshopService = jasmine.createSpyObj('WorkshopService', [
      'getWorkshopById',
      'updateWorkshop',
      'getWorkshopSessions',
      'getWorkshopEnrollments',
    ]);
    mockWorkshopService.getWorkshopById.and.returnValue(of(dummyWorkshop));
    mockWorkshopService.getWorkshopSessions.and.returnValue(
      of({ content: [], page: 0, size: 5, totalElements: 0, totalPages: 0 })
    );
    mockWorkshopService.getWorkshopEnrollments.and.returnValue(
      of({ content: [], page: 0, size: 5, totalElements: 0, totalPages: 0 })
    );

    mockDialog = jasmine.createSpyObj('Dialog', ['open']);

    await TestBed.configureTestingModule({
      imports: [WorkshopDetailComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: {
                get: (key: string) => (key === 'id' ? '10' : null),
              },
            },
          },
        },
        { provide: WorkshopService, useValue: mockWorkshopService },
        { provide: Dialog, useValue: mockDialog },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(WorkshopDetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve criar o componente', () => {
    expect(component).toBeTruthy();
  });

  it('deve carregar dados da oficina da rota', () => {
    expect(mockWorkshopService.getWorkshopById).toHaveBeenCalledWith(10);
    expect(component.workshop()?.name).toBe('Oficina de Robótica');
  });

  it('deve abrir o diálogo de busca de estudante ao matricular e recarregar a oficina quando confirmado', () => {
    mockWorkshopService.getWorkshopById.calls.reset();
    mockDialog.open.and.returnValue({
      closed: of(true),
    } as unknown as DialogRef<unknown, unknown>);

    component.addEnrollment();

    expect(mockDialog.open).toHaveBeenCalledWith(WorkshopEnrollmentDialogComponent, {
      data: {
        workshopId: 10,
        enrolledStudentIds: [99],
      },
      width: '90vw',
      maxWidth: '500px',
    });
    expect(mockWorkshopService.getWorkshopById).toHaveBeenCalledWith(10);
  });

  it('não deve recarregar a oficina quando o diálogo de matrícula for cancelado', () => {
    mockWorkshopService.getWorkshopById.calls.reset();
    mockDialog.open.and.returnValue({
      closed: of(false),
    } as unknown as DialogRef<unknown, unknown>);

    component.addEnrollment();

    expect(mockWorkshopService.getWorkshopById).not.toHaveBeenCalled();
  });
});
