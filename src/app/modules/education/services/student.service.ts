import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { Student, StudentAttendedSession, StudentWorkshop } from '../types/student.type';
import { HttpClient, HttpParams } from '@angular/common/http';
import { StudentPreview } from '../types/student-preview.type';
import { StudentFilters } from '../types/student-filters.type';
import { StudentDetailsDTO } from '../types/dtos/student-details.dto';
import { StudentConverter } from '../utils/student.converter';
import { StudentPreviewDTO } from '../types/dtos/student-preview.dto';
import { StudentPreviewConverter } from '../utils/student-preview.converter';
import { CreateStudentDTO } from '../types/dtos/create-student.dto';
import { UpdateStudentDTO } from '../types/dtos/update-student.dto';
import { environment } from '../../../../environments/environment';
import { PagedResponse } from '../../../shared/types/paged-response.type';
import { MemoryCacheService } from '../../../core/services/memory-cache.service';

@Injectable({
  providedIn: 'root',
})
export class StudentService {
  private static readonly CACHE_PREFIX = 'students:';
  private static readonly CACHE_TTL_MS = environment.cache.defaultTtlMs;

  private http = inject(HttpClient);
  private cache = inject(MemoryCacheService);
  private apiUrl = `${environment.apiUrl}/students`; // URL direta

  /**
   * Busca os detalhes completos de um estudante pelo ID.
   * Retorna um Observable que emite o estudante encontrado.
   */
  getStudentDetailsById(id: number): Observable<Student> {
    return this.http.get<StudentDetailsDTO>(`${this.apiUrl}/${id}/details`).pipe(
      map((dto) => StudentConverter.toModel(dto))
    );
  }

  /**
   * Cria um novo estudante no backend.
   * Retorna um Observable que emite o estudante criado (ou void se o back não retornar).
   */
  createStudent(dto: CreateStudentDTO): Observable<void> {
    return this.http.post<void>(this.apiUrl, dto).pipe(
      tap(() => this.cache.invalidatePrefix(StudentService.CACHE_PREFIX)),
    );
  }

  /**
   * Atualiza um estudante existente no backend.
   * Retorna um Observable que emite o estudante atualizado (ou void).
   */
  updateStudent(student: Student): Observable<void> {
    const dto: UpdateStudentDTO = StudentConverter.toUpdateDTO(student);
    return this.http.patch<void>(`${this.apiUrl}/${student.id}`, dto).pipe(
      tap(() => this.cache.invalidatePrefix(StudentService.CACHE_PREFIX)),
    );
  }

  /**
   * Inativa um estudante do backend.
   * Retorna um Observable que completa quando a operação termina.
   */
  inactivateStudent(id: number): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/${id}/inactivate`, {}).pipe(
      tap(() => this.cache.invalidatePrefix(StudentService.CACHE_PREFIX)),
    );
  }

  /**
   * Busca estudantes no backend com base em filtros, paginação e ordenação.
   * Cada chamada a este método dispara uma nova requisição HTTP.
   * @param filters Objeto com os filtros a serem aplicados.
   * @returns Um Observable que emite um array de estudantes.
   */
  searchStudentsPreview(
    filters: StudentFilters,
    page = 0,
    size = 10,
  ): Observable<PagedResponse<StudentPreview>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    for (const [key, value] of Object.entries(filters)) {
      if (value) {
        params = params.set(key, value.toString());
      }
    }

    const cacheKey = `${StudentService.CACHE_PREFIX}${params.toString()}`;
    return this.cache.getOrLoad(cacheKey, StudentService.CACHE_TTL_MS, () =>
      this.http.get<PagedResponse<StudentPreviewDTO>>(`${this.apiUrl}/preview`, { params }).pipe(
        map((res) => ({
          ...res,
          content: res.content.map((dto) => StudentPreviewConverter.toModel(dto)),
        })),
      ),
    );
  }

  getStudentWorkshops(
    studentId: number,
    page = 0,
    size = 5,
  ): Observable<PagedResponse<StudentWorkshop>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get<PagedResponse<StudentWorkshop>>(
      `${this.apiUrl}/${studentId}/workshops`,
      { params },
    );
  }

  getStudentAttendedSessions(
    studentId: number,
    page = 0,
    size = 5,
  ): Observable<PagedResponse<StudentAttendedSession>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get<PagedResponse<StudentAttendedSession>>(
      `${this.apiUrl}/${studentId}/attended-sessions`,
      { params },
    );
  }
}
