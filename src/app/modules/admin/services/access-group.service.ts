import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AccessGroup } from '../types/user-management.type';
import { PagedResponse } from '../../../shared/types/paged-response.type';

@Injectable({
  providedIn: 'root',
})
export class AccessGroupService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/access-groups`;

  getAll(page = 0, size = 10): Observable<PagedResponse<AccessGroup>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get<PagedResponse<AccessGroup>>(this.apiUrl, {
      params,
      withCredentials: true,
    });
  }
}
