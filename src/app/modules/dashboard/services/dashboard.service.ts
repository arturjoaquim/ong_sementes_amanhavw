import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { DashboardStatsDTO } from '../types/dashboard-stats.dto';
import { RecentActivityDTO } from '../types/recent-activity.dto';
import { DashboardDistributionDTO } from '../types/dashboard-distribution.dto';
import { environment } from '../../../../environments/environment';
import { MemoryCacheService } from '../../../core/services/memory-cache.service';

@Injectable({
  providedIn: 'root',
})
export class DashboardService {
  private static readonly CACHE_PREFIX = 'dashboard:';
  private static readonly CACHE_TTL_MS = environment.cache.defaultTtlMs;

  private readonly http = inject(HttpClient);
  private readonly cache = inject(MemoryCacheService);
  private readonly apiUrl = `${environment.apiUrl}/dashboard`;

  getStats(): Observable<DashboardStatsDTO> {
    return this.cache.getOrLoad(`${DashboardService.CACHE_PREFIX}stats`, DashboardService.CACHE_TTL_MS, () =>
      this.http.get<DashboardStatsDTO>(`${this.apiUrl}/stats`),
    );
  }

  getRecentActivities(): Observable<RecentActivityDTO[]> {
    return this.cache.getOrLoad(`${DashboardService.CACHE_PREFIX}activities`, DashboardService.CACHE_TTL_MS, () =>
      this.http.get<RecentActivityDTO[]>(`${this.apiUrl}/activities`),
    );
  }

  getDistribution(): Observable<DashboardDistributionDTO> {
    return this.cache.getOrLoad(`${DashboardService.CACHE_PREFIX}distribution`, DashboardService.CACHE_TTL_MS, () =>
      this.http.get<DashboardDistributionDTO>(`${this.apiUrl}/distribution`),
    );
  }

  invalidateCache(): void {
    this.cache.invalidatePrefix(DashboardService.CACHE_PREFIX);
  }
}
