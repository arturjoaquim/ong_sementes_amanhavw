import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { CreateUserDTO, SystemUser, UpdateUserDTO } from '../types/user-management.type';
import { PagedResponse } from '../../../shared/types/paged-response.type';

@Injectable({
  providedIn: 'root',
})
export class UserManagementService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/users`;

  getAll(page = 0, size = 10): Observable<PagedResponse<SystemUser>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get<PagedResponse<SystemUser>>(this.apiUrl, {
      params,
      withCredentials: true,
    });
  }

  getById(id: number): Observable<SystemUser> {
    return this.http.get<SystemUser>(`${this.apiUrl}/${id}`, { withCredentials: true });
  }

  create(dto: CreateUserDTO): Observable<SystemUser> {
    return this.http.post<SystemUser>(this.apiUrl, dto, { withCredentials: true });
  }

  update(id: number, dto: UpdateUserDTO): Observable<SystemUser> {
    return this.http.patch<SystemUser>(`${this.apiUrl}/${id}`, dto, { withCredentials: true });
  }

  resetPasswordByAdmin(id: number, email?: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(
      `${this.apiUrl}/${id}/reset-password`,
      email ? { email } : {},
      { withCredentials: true },
    );
  }
}
