import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AccessGroup, CreateAccessGroupDTO, UpdateAccessGroupDTO } from '../types/user-management.type';

@Injectable({
  providedIn: 'root',
})
export class AccessGroupService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/access-groups`;

  getAll(): Observable<AccessGroup[]> {
    return this.http.get<AccessGroup[]>(this.apiUrl, { withCredentials: true });
  }

  create(dto: CreateAccessGroupDTO): Observable<AccessGroup> {
    return this.http.post<AccessGroup>(this.apiUrl, dto, { withCredentials: true });
  }

  update(id: number, dto: UpdateAccessGroupDTO): Observable<AccessGroup> {
    return this.http.patch<AccessGroup>(`${this.apiUrl}/${id}`, dto, { withCredentials: true });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`, { withCredentials: true });
  }
}
