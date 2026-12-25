import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { CreateUserDTO, SystemUser, UpdateUserDTO } from '../types/user-management.type';
import { PagedResponse } from '../../../shared/types/paged-response.type';
import { MemoryCacheService } from '../../../core/services/memory-cache.service';

@Injectable({
  providedIn: 'root',
})
export class UserManagementService {
  private static readonly CACHE_PREFIX = 'users:';
  private static readonly CACHE_TTL_MS = environment.cache.defaultTtlMs;

  private http = inject(HttpClient);
  private cache = inject(MemoryCacheService);
  private apiUrl = `${environment.apiUrl}/users`;

  getAll(page = 0, size = 10, search?: string): Observable<PagedResponse<SystemUser>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    const trimmed = search?.trim();
    if (trimmed && trimmed.length >= 2) {
      params = params.set('search', trimmed);
    }
    const cacheKey = `${UserManagementService.CACHE_PREFIX}${params.toString()}`;
    return this.cache.getOrLoad(cacheKey, UserManagementService.CACHE_TTL_MS, () =>
      this.http.get<PagedResponse<SystemUser>>(this.apiUrl, {
        params,
        withCredentials: true,
      }),
    );
  }

  getById(id: number): Observable<SystemUser> {
    return this.http.get<SystemUser>(`${this.apiUrl}/${id}`, { withCredentials: true });
  }

  create(dto: CreateUserDTO): Observable<SystemUser> {
    return this.http.post<SystemUser>(this.apiUrl, dto, { withCredentials: true }).pipe(
      tap(() => this.cache.invalidatePrefix(UserManagementService.CACHE_PREFIX)),
    );
  }

  update(id: number, dto: UpdateUserDTO): Observable<SystemUser> {
    return this.http.patch<SystemUser>(`${this.apiUrl}/${id}`, dto, { withCredentials: true }).pipe(
      tap(() => this.cache.invalidatePrefix(UserManagementService.CACHE_PREFIX)),
    );
  }

  resetPasswordByAdmin(id: number, email?: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(
      `${this.apiUrl}/${id}/reset-password`,
      email ? { email } : {},
      { withCredentials: true },
    );
  }
}
