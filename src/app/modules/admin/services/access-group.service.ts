import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AccessGroup } from '../types/user-management.type';
import { PagedResponse } from '../../../shared/types/paged-response.type';
import { MemoryCacheService } from '../../../core/services/memory-cache.service';

@Injectable({
  providedIn: 'root',
})
export class AccessGroupService {
  private static readonly CACHE_PREFIX = 'access-groups:';
  private static readonly CACHE_TTL_MS = environment.cache.defaultTtlMs;

  private http = inject(HttpClient);
  private cache = inject(MemoryCacheService);
  private apiUrl = `${environment.apiUrl}/access-groups`;

  getAll(page = 0, size = 10): Observable<PagedResponse<AccessGroup>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    const cacheKey = `${AccessGroupService.CACHE_PREFIX}${params.toString()}`;
    return this.cache.getOrLoad(cacheKey, AccessGroupService.CACHE_TTL_MS, () =>
      this.http.get<PagedResponse<AccessGroup>>(this.apiUrl, {
        params,
        withCredentials: true,
      }),
    );
  }
}
