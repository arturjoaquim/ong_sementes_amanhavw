import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { PagedResponse } from '../../../shared/types/paged-response.type';
import { FamilyMember } from '../types/student-family.type';
import { KinshipDegreeMap } from '../../../shared/utils/lookup.enums';

interface FamilyMemberDTO {
  id: number;
  name: string;
  profession: string;
  monthlyIncome: number;
  kinshipId: number;
}

@Injectable({
  providedIn: 'root',
})
export class FamilyMemberService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/families`;

  getMembers(familyId: number, page = 0, size = 5): Observable<PagedResponse<FamilyMember>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http
      .get<PagedResponse<FamilyMemberDTO>>(`${this.apiUrl}/${familyId}/members`, { params })
      .pipe(
        map((res) => ({
          ...res,
          content: res.content.map((m) => ({
            id: m.id.toString(),
            name: m.name,
            relationship: KinshipDegreeMap[m.kinshipId]?.descricao || 'Não informado',
            profession: m.profession,
            income: (m.monthlyIncome ?? 0).toString(),
            kinshipDegreeId: m.kinshipId,
            familyId,
          })),
        })),
      );
  }

  addMember(familyId: number, memberData: any): Observable<void> {
    const dto = {
      name: memberData.name,
      profession: memberData.profession,
      monthlyIncome: memberData.income,
      kinshipId: memberData.kinshipDegreeId,
    };
    return this.http.post<void>(`${this.apiUrl}/${familyId}/members`, dto);
  }

  updateMember(familyId: number, memberId: number, memberData: any): Observable<void> {
    const dto = {
      name: memberData.name,
      profession: memberData.profession,
      monthlyIncome: memberData.income,
      kinshipId: memberData.kinshipDegreeId,
    };
    return this.http.patch<void>(`${this.apiUrl}/${familyId}/members/${memberId}`, dto);
  }

  removeMember(familyId: number, memberId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${familyId}/members/${memberId}`);
  }
}
