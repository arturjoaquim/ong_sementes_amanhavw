import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { EmployeeResponseDTO } from '../types/dtos/employee-response.dto';
import { EmployeePreview } from '../types/employee-preview.type';
import { EmployeeFilters } from '../types/employee-filters.type';
import { CreateEmployeeDTO } from '../types/dtos/create-employee.dto';
import { UpdateEmployeeDTO } from '../types/dtos/update-employee.dto';
import { environment } from '../../../../environments/environment';
import { PagedResponse } from '../../../shared/types/paged-response.type';
import { MemoryCacheService } from '../../../core/services/memory-cache.service';

@Injectable({
  providedIn: 'root',
})
export class EmployeeService {
  private static readonly CACHE_PREFIX = 'employees:';
  private static readonly CACHE_TTL_MS = environment.cache.defaultTtlMs;

  private http = inject(HttpClient);
  private cache = inject(MemoryCacheService);
  private apiUrl = `${environment.apiUrl}/employees`;

  getEmployeeByUserId(userId: number): Observable<EmployeeResponseDTO> {
    return this.http.get<EmployeeResponseDTO>(`${this.apiUrl}/user/${userId}`);
  }

  getEmployeesPreview(page = 0, size = 10, search?: string): Observable<PagedResponse<EmployeePreview>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    const trimmed = search?.trim();
    if (trimmed && trimmed.length >= 2) {
      params = params.set('search', trimmed);
    }
    const cacheKey = `${EmployeeService.CACHE_PREFIX}${params.toString()}`;
    return this.cache.getOrLoad(cacheKey, EmployeeService.CACHE_TTL_MS, () =>
      this.http.get<PagedResponse<EmployeePreview>>(`${this.apiUrl}/preview`, { params }),
    );
  }

  searchEmployees(
    filters: EmployeeFilters,
    page = 0,
    size = 10,
  ): Observable<PagedResponse<EmployeePreview>> {
    return this.getEmployeesPreview(page, size, filters.nameSearch);
  }

  getEmployeeById(id: number): Observable<EmployeeResponseDTO> {
    return this.http.get<EmployeeResponseDTO>(`${this.apiUrl}/${id}`);
  }

  createEmployee(dto: CreateEmployeeDTO): Observable<any> {
    return this.http.post(this.apiUrl, dto).pipe(
      tap(() => this.cache.invalidatePrefix(EmployeeService.CACHE_PREFIX)),
    );
  }

  updateEmployee(id: number, dto: UpdateEmployeeDTO): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${id}`, dto).pipe(
      tap(() => this.cache.invalidatePrefix(EmployeeService.CACHE_PREFIX)),
    );
  }

  deleteEmployee(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
      tap(() => this.cache.invalidatePrefix(EmployeeService.CACHE_PREFIX)),
    );
  }
}
