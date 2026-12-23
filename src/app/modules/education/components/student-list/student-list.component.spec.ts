import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StudentListComponent } from './student-list.component';
import { PaginationState } from '../../../../shared/utils/pagination-state';
import { StudentPreview } from '../../types/student-preview.type';

describe('StudentListComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StudentListComponent],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();
  });

  it('deve exibir status em português, botão Ver Detalhes e telefone formatado', () => {
    const fixture = TestBed.createComponent(StudentListComponent);
    const pagination = new PaginationState<StudentPreview>();
    pagination.setResult({
      content: [
        {
          id: 1,
          name: 'Isaac Oliveira',
          avatar: '',
          age: 12,
          grade: '6º Ano',
          guardian: 'Célia',
          guardianPhone: '75998815454',
          attendance: 95,
          status: 'active',
        },
      ],
      page: 0,
      size: 10,
      totalElements: 1,
      totalPages: 1,
    });

    fixture.componentRef.setInput('pagination', pagination);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Ativo');
    expect(text).toContain('Ver Detalhes');
    expect(text).toContain('(75) 99881-5454');
  });
});
