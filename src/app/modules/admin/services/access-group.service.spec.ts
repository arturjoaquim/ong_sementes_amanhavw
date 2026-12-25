import { provideZonelessChangeDetection } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { AccessGroupService } from './access-group.service';

describe('AccessGroupService', () => {
  let service: AccessGroupService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(AccessGroupService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('deve reutilizar cache em memória ao consultar grupos de acesso repetidamente', () => {
    const mockPage = {
      content: [{ id: 1, name: 'ADMIN', description: 'Administrador', roles: [] }],
      totalElements: 1,
      totalPages: 1,
      size: 100,
      number: 0,
    };

    service.getAll(0, 100).subscribe((res) => {
      expect(res.content.length).toBe(1);
    });

    const req = httpMock.expectOne(
      (r) => r.url === `${environment.apiUrl}/access-groups` && r.params.get('size') === '100',
    );
    expect(req.request.method).toBe('GET');
    req.flush(mockPage);

    service.getAll(0, 100).subscribe((res) => {
      expect(res.content[0].name).toBe('ADMIN');
    });
    httpMock.expectNone(`${environment.apiUrl}/access-groups`);
  });
});
