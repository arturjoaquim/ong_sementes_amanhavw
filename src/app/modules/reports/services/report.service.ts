import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpResponse } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { MemoryCacheService } from '../../../core/services/memory-cache.service';
import {
  ReportMetadataResponse,
  ReportPreviewResponse,
  ReportQueryRequest,
  SaveReportTemplateRequest,
  SavedReportTemplate,
} from '../models/report.model';

@Injectable({
  providedIn: 'root',
})
export class ReportService {
  private static readonly CACHE_PREFIX = 'reports:';
  private static readonly CACHE_TTL_MS = environment.cache.defaultTtlMs;

  private readonly http = inject(HttpClient);
  private readonly cache = inject(MemoryCacheService);
  private readonly apiUrl = `${environment.apiUrl}/reports`;

  getMetadata(): Observable<ReportMetadataResponse> {
    return this.cache.getOrLoad(`${ReportService.CACHE_PREFIX}metadata`, ReportService.CACHE_TTL_MS, () =>
      this.http.get<ReportMetadataResponse>(`${this.apiUrl}/metadata`, {
        withCredentials: true,
      }),
    );
  }

  preview(request: ReportQueryRequest): Observable<ReportPreviewResponse> {
    return this.http.post<ReportPreviewResponse>(`${this.apiUrl}/preview`, request, {
      withCredentials: true,
    });
  }

  exportCsv(request: ReportQueryRequest): Observable<HttpResponse<Blob>> {
    return this.http.post(`${this.apiUrl}/export?format=csv`, request, {
      withCredentials: true,
      observe: 'response',
      responseType: 'blob',
    });
  }

  listTemplates(): Observable<SavedReportTemplate[]> {
    return this.cache.getOrLoad(`${ReportService.CACHE_PREFIX}templates`, ReportService.CACHE_TTL_MS, () =>
      this.http.get<SavedReportTemplate[]>(`${this.apiUrl}/templates`, {
        withCredentials: true,
      }),
    );
  }

  createTemplate(request: SaveReportTemplateRequest): Observable<SavedReportTemplate> {
    return this.http.post<SavedReportTemplate>(`${this.apiUrl}/templates`, request, {
      withCredentials: true,
    }).pipe(
      tap(() => this.cache.invalidatePrefix(`${ReportService.CACHE_PREFIX}templates`)),
    );
  }

  deleteTemplate(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/templates/${id}`, {
      withCredentials: true,
    }).pipe(
      tap(() => this.cache.invalidatePrefix(`${ReportService.CACHE_PREFIX}templates`)),
    );
  }
}
