import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MemoryCacheService } from './memory-cache.service';

export type SearchCategory = 'STUDENTS' | 'WORKSHOPS' | 'EMPLOYEES' | 'USERS';

export interface GlobalSearchItem {
  id: number;
  category: SearchCategory;
  title: string;
  subtitle: string;
  active: boolean;
}

export interface GlobalSearchResponse {
  students: GlobalSearchItem[];
  workshops: GlobalSearchItem[];
  employees: GlobalSearchItem[];
  users: GlobalSearchItem[];
}

@Injectable({ providedIn: 'root' })
export class GlobalSearchService {
  static readonly MIN_QUERY_LENGTH = 2;
  private static readonly CACHE_PREFIX = 'global-search:';
  private static readonly CACHE_TTL_MS = environment.cache.defaultTtlMs;

  private readonly http = inject(HttpClient);
  private readonly cache = inject(MemoryCacheService);
  private readonly apiUrl = `${environment.apiUrl}/search`;

  search(term: string, limit = 5, category?: SearchCategory): Observable<GlobalSearchResponse> {
    const normalized = term.trim();
    if (normalized.length < GlobalSearchService.MIN_QUERY_LENGTH) {
      return of({ students: [], workshops: [], employees: [], users: [] });
    }

    let params = new HttpParams()
      .set('q', normalized)
      .set('limit', limit.toString());
    if (category) {
      params = params.set('category', category);
    }

    const cacheKey = `${GlobalSearchService.CACHE_PREFIX}${params.toString()}`;
    return this.cache.getOrLoad(cacheKey, GlobalSearchService.CACHE_TTL_MS, () =>
      this.http.get<GlobalSearchResponse>(this.apiUrl, { params, withCredentials: true }),
    );
  }
}
