import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AccessGroup } from '../types/user-management.type';

@Injectable({
  providedIn: 'root',
})
export class AccessGroupService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/access-groups`;

  getAll(): Observable<AccessGroup[]> {
    return this.http.get<AccessGroup[]>(this.apiUrl, { withCredentials: true });
  }
}
