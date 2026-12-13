import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { CreateUserDTO, SystemUser, UpdateUserDTO } from '../types/user-management.type';

@Injectable({
  providedIn: 'root',
})
export class UserManagementService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/users`;

  getAll(): Observable<SystemUser[]> {
    return this.http.get<SystemUser[]>(this.apiUrl, { withCredentials: true });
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
}
