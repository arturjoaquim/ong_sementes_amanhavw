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
});
