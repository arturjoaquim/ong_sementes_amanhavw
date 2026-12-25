import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ReportService } from './report.service';
import { environment } from '../../../../environments/environment';

describe('ReportService', () => {
  let service: ReportService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ReportService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should fetch report metadata with credentials', () => {
    service.getMetadata().subscribe((res) => {
      expect(res.datasets.length).toBe(1);
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/reports/metadata`);
    expect(req.request.method).toBe('GET');
    expect(req.request.withCredentials).toBeTrue();
    req.flush({ datasets: [{ key: 'STUDENTS', label: 'Estudantes', description: '', defaultColumns: [], columns: [], filters: [] }] });
  });

  it('should request CSV export as blob', () => {
    service
      .exportCsv({
        datasetKey: 'STUDENTS',
        columns: ['id', 'nome'],
        filters: {},
        sortField: 'nome',
        sortDirection: 'ASC',
        page: 0,
        size: 25,
      })
      .subscribe((res) => {
        expect(res.body).toBeTruthy();
      });

    const req = httpMock.expectOne(`${environment.apiUrl}/reports/export?format=csv`);
    expect(req.request.method).toBe('POST');
    expect(req.request.responseType).toBe('blob');
    expect(req.request.withCredentials).toBeTrue();
    req.flush(new Blob(['id;nome\r\n'], { type: 'text/csv' }));
  });

  it('should cache metadata and invalidate templates cache on create/delete', () => {
    service.getMetadata().subscribe();
    const metaReq = httpMock.expectOne(`${environment.apiUrl}/reports/metadata`);
    metaReq.flush({ datasets: [] });

    service.getMetadata().subscribe();
    httpMock.expectNone(`${environment.apiUrl}/reports/metadata`);

    service.listTemplates().subscribe();
    const listReq1 = httpMock.expectOne(`${environment.apiUrl}/reports/templates`);
    listReq1.flush([]);

    service.listTemplates().subscribe();
    httpMock.expectNone(`${environment.apiUrl}/reports/templates`);

    service
      .createTemplate({
        name: 'Teste',
        datasetKey: 'STUDENTS',
        columns: ['id'],
        filters: {},
        sortField: 'id',
        sortDirection: 'ASC',
        shared: false,
      })
      .subscribe();
    const createReq = httpMock.expectOne(`${environment.apiUrl}/reports/templates`);
    createReq.flush({ id: 1, name: 'Teste' });

    service.listTemplates().subscribe();
    const listReq2 = httpMock.expectOne(`${environment.apiUrl}/reports/templates`);
    listReq2.flush([{ id: 1, name: 'Teste' }]);

    service.deleteTemplate(1).subscribe();
    const deleteReq = httpMock.expectOne(`${environment.apiUrl}/reports/templates/1`);
    deleteReq.flush(null);

    service.listTemplates().subscribe();
    const listReq3 = httpMock.expectOne(`${environment.apiUrl}/reports/templates`);
    listReq3.flush([]);
  });
});
