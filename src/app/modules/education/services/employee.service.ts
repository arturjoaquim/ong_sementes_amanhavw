import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EmployeeResponseDTO } from '../types/dtos/employee-response.dto';
import { EmployeePreview } from '../types/employee-preview.type';
import { EmployeeFilters } from '../types/employee-filters.type';
import { CreateEmployeeDTO } from '../types/dtos/create-employee.dto';
import { UpdateEmployeeDTO } from '../types/dtos/update-employee.dto';
import { environment } from '../../../../environments/environment';
import { PagedResponse } from '../../../shared/types/paged-response.type';

@Injectable({
  providedIn: 'root',
})
export class EmployeeService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/employees`;

  getEmployeeByUserId(userId: number): Observable<EmployeeResponseDTO> {
    return this.http.get<EmployeeResponseDTO>(`${this.apiUrl}/user/${userId}`);
  }

  getEmployeesPreview(page = 0, size = 10): Observable<PagedResponse<EmployeePreview>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get<PagedResponse<EmployeePreview>>(`${this.apiUrl}/preview`, { params });
  }

  searchEmployees(
    filters: EmployeeFilters,
    page = 0,
    size = 10,
  ): Observable<PagedResponse<EmployeePreview>> {
    // Por enquanto, busca paginada e filtra no front se o back não suportar filtros no preview
    return this.getEmployeesPreview(page, size);
  }

  getEmployeeById(id: number): Observable<EmployeeResponseDTO> {
    return this.http.get<EmployeeResponseDTO>(`${this.apiUrl}/${id}`);
  }

  createEmployee(dto: CreateEmployeeDTO): Observable<any> {
    return this.http.post(this.apiUrl, dto);
  }

  updateEmployee(id: number, dto: UpdateEmployeeDTO): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${id}`, dto);
  }

  deleteEmployee(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
