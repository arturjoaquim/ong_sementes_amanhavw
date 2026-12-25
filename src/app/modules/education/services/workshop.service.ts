import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { Workshop, WorkshopParticipant, WorkshopSession } from '../types/workshop.type';
import { HttpClient, HttpParams } from '@angular/common/http';
import { PagedResponse } from '../../../shared/types/paged-response.type';
import { WorkshopPreviewDTO } from '../types/dtos/workshop-preview.dto';
import { CreateWorkshopDTO } from '../types/dtos/create-workshop.dto';
import { CreateWorkshopSessionDTO } from '../types/dtos/create-workshop-session.dto';
import { UpdateWorkshopSessionDTO } from '../types/dtos/update-workshop-session.dto';
import { UpdateWorkshopDTO } from '../types/dtos/update-workshop.dto';
import { environment } from '../../../../environments/environment';
import { MemoryCacheService } from '../../../core/services/memory-cache.service';

export interface AttendanceListDownloadResponse {
  url: string;
}

@Injectable({
  providedIn: 'root',
})
export class WorkshopService {
  private static readonly CACHE_PREFIX = 'workshops:';
  private static readonly CACHE_TTL_MS = environment.cache.defaultTtlMs;

  private http = inject(HttpClient);
  private cache = inject(MemoryCacheService);
  private apiUrl = `${environment.apiUrl}/workshops`;

  private workshopsSubject = new BehaviorSubject<Workshop[]>([]);
  public workshops$ = this.workshopsSubject.asObservable();

  getWorkshopsPreview(page = 0, size = 10, search?: string): Observable<PagedResponse<WorkshopPreviewDTO>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    const trimmed = search?.trim();
    if (trimmed && trimmed.length >= 2) {
      params = params.set('search', trimmed);
    }
    const cacheKey = `${WorkshopService.CACHE_PREFIX}${params.toString()}`;
    return this.cache.getOrLoad(cacheKey, WorkshopService.CACHE_TTL_MS, () =>
      this.http.get<PagedResponse<WorkshopPreviewDTO>>(`${this.apiUrl}/preview`, { params }),
    );
  }

  invalidateCache(): void {
    this.cache.invalidatePrefix(WorkshopService.CACHE_PREFIX);
  }

  getWorkshopSessions(
    workshopId: number,
    page = 0,
    size = 10,
  ): Observable<PagedResponse<WorkshopSession>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get<PagedResponse<WorkshopSession>>(`${this.apiUrl}/${workshopId}/sessions`, {
      params,
    });
  }

  getWorkshopEnrollments(
    workshopId: number,
    page = 0,
    size = 10,
  ): Observable<PagedResponse<WorkshopParticipant>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get<PagedResponse<WorkshopParticipant>>(
      `${this.apiUrl}/${workshopId}/enrollments`,
      { params },
    );
  }

  getWorkshopById(id: number): Observable<Workshop> {
    return this.http.get<Workshop>(`${this.apiUrl}/${id}`);
  }

  createWorkshop(workshop: Partial<Workshop>): Observable<Workshop> {
    const dto: CreateWorkshopDTO = {
        name: workshop.name!,
        enrollmentLimit: workshop.enrollmentLimit!,
        active: workshop.active!
    };
    return this.http.post<Workshop>(this.apiUrl, dto);
  }

  createSession(dto: CreateWorkshopSessionDTO): Observable<WorkshopSession> {
    return this.http.post<WorkshopSession>(`${this.apiUrl}/sessions`, dto);
  }

  updateSession(sessionId: number, dto: UpdateWorkshopSessionDTO): Observable<WorkshopSession> {
    return this.http.patch<WorkshopSession>(`${this.apiUrl}/sessions/${sessionId}`, dto);
  }

  uploadSessionAttendanceList(sessionId: number, file: File): Observable<WorkshopSession> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<WorkshopSession>(
      `${this.apiUrl}/sessions/${sessionId}/attendance-list`,
      formData
    );
  }

  downloadSessionAttendanceList(sessionId: number): Observable<AttendanceListDownloadResponse> {
    return this.http.get<AttendanceListDownloadResponse>(
      `${this.apiUrl}/sessions/${sessionId}/attendance-list`
    );
  }

  enrollStudent(workshopId: number, studentId: number): Observable<void> {
      return this.http.post<void>(`${this.apiUrl}/${workshopId}/enrollments`, { studentId });
  }

  unenrollStudent(workshopId: number, studentId: number): Observable<void> {
      return this.http.delete<void>(`${this.apiUrl}/${workshopId}/enrollments/${studentId}`);
  }

  updateSessionPresences(sessionId: number, studentIds: number[]): Observable<void> {
      return this.http.put<void>(`${this.apiUrl}/sessions/${sessionId}/presences`, { studentIds });
  }

  inactivateSession(sessionId: number): Observable<void> {
      return this.http.patch<void>(`${this.apiUrl}/sessions/${sessionId}/inactivate`, {});
  }

  // Métodos antigos mantidos para compatibilidade temporária ou refatoração futura
  getWorkshops(): Observable<Workshop[]> {
    return this.workshops$;
  }

  updateWorkshop(workshop: Partial<Workshop>): Observable<Workshop> {
    const dto: UpdateWorkshopDTO = {
      name: workshop.name!,
      enrollmentLimit: workshop.enrollmentLimit!,
      active: workshop.active!
    };
    return this.http.patch<Workshop>(`${this.apiUrl}/${workshop.id}`, dto);
  }

  deleteWorkshop(id: number): void {
    // Implementar chamada ao backend
  }

  searchWorkshops(filters: any): Workshop[] {
    // Implementar busca no backend
    return [];
  }
}
