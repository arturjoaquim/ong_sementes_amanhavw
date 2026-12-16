import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ReportsBuilderComponent } from './reports-builder.component';
import { ReportService } from '../../services/report.service';

describe('ReportsBuilderComponent', () => {
  let component: ReportsBuilderComponent;
  let fixture: ComponentFixture<ReportsBuilderComponent>;
  let reportServiceSpy: jasmine.SpyObj<ReportService>;

  beforeEach(async () => {
    reportServiceSpy = jasmine.createSpyObj('ReportService', [
      'getMetadata',
      'listTemplates',
      'preview',
      'exportCsv',
      'createTemplate',
      'deleteTemplate',
    ]);

    reportServiceSpy.getMetadata.and.returnValue(
      of({
        datasets: [
          {
            key: 'STUDENTS',
            label: 'Estudantes',
            description: 'Alunos cadastrados',
            defaultColumns: ['id', 'nome'],
            columns: [
              { key: 'id', label: 'ID', type: 'NUMBER', sortable: true },
              { key: 'nome', label: 'Nome', type: 'STRING', sortable: true },
              { key: 'celular', label: 'Celular', type: 'STRING', sortable: false },
            ],
            filters: [{ key: 'nome', label: 'Nome contém', type: 'STRING', options: [] }],
          },
        ],
      }),
    );
    reportServiceSpy.listTemplates.and.returnValue(of([]));
    reportServiceSpy.preview.and.returnValue(
      of({
        datasetKey: 'STUDENTS',
        columns: [
          { key: 'id', label: 'ID', type: 'NUMBER', sortable: true },
          { key: 'nome', label: 'Nome', type: 'STRING', sortable: true },
        ],
        rows: [{ id: 1, nome: 'Maria' }],
        page: 0,
        size: 25,
        totalElements: 1,
        totalPages: 1,
      }),
    );

    await TestBed.configureTestingModule({
      imports: [ReportsBuilderComponent],
      providers: [{ provide: ReportService, useValue: reportServiceSpy }],
    }).compileComponents();

    fixture = TestBed.createComponent(ReportsBuilderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should select default dataset and columns on init', () => {
    expect(component.selectedDatasetKey()).toBe('STUDENTS');
    expect(component.selectedColumns()).toEqual(['id', 'nome']);
  });

  it('should keep at least one column selected when toggling', () => {
    component.toggleColumn('id');
    expect(component.selectedColumns()).toEqual(['nome']);
    component.toggleColumn('nome');
    expect(component.selectedColumns()).toEqual(['nome']);
  });

  it('should run preview and populate result rows', () => {
    component.runPreview();
    expect(reportServiceSpy.preview).toHaveBeenCalled();
    expect(component.previewResult()?.totalElements).toBe(1);
  });
});
