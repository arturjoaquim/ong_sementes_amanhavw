import { provideZonelessChangeDetection } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { GlobalSearchService } from './global-search.service';

describe('GlobalSearchService', () => {
  let service: GlobalSearchService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(GlobalSearchService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('não deve disparar requisição HTTP quando o termo tiver menos de 2 caracteres', () => {
    service.search('a').subscribe((res) => {
      expect(res.students.length).toBe(0);
    });
    httpMock.expectNone(`${environment.apiUrl}/search`);
  });

  it('deve consultar GET /search e reutilizar cache em memória para termos repetidos', () => {
    const mockResponse = {
      students: [{ id: 1, category: 'STUDENTS' as const, title: 'Maria', subtitle: 'Resp', active: true }],
      workshops: [],
      employees: [],
      users: [],
    };

    service.search('maria', 5).subscribe((res) => {
      expect(res.students.length).toBe(1);
    });

    const req = httpMock.expectOne(
      (r) => r.url === `${environment.apiUrl}/search` && r.params.get('q') === 'maria',
    );
    req.flush(mockResponse);

    // Segunda chamada com o mesmo termo deve vir do MemoryCacheService
    service.search('maria', 5).subscribe((res) => {
      expect(res.students[0].title).toBe('Maria');
    });
    httpMock.expectNone(`${environment.apiUrl}/search`);
  });
});
