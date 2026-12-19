import { StudentPreviewConverter } from './student-preview.converter';
import { StudentPreviewDTO } from '../types/dtos/student-preview.dto';
import { SchoolGradeMap } from '../../../shared/utils/lookup.enums';

describe('StudentPreviewConverter', () => {
  it('should not leak student name to external Dicebear API', () => {
    const dto: StudentPreviewDTO = {
      id: 1,
      studentName: 'Ana Clara Souza',
      status: 'active',
      attendance: 95,
      educationLevelId: 2,
      guardianName: 'Maria Souza',
      guardianPhone: '11999998888',
      age: 9,
    };

    const model = StudentPreviewConverter.toModel(dto);

    expect(model.name).toBe('Ana Clara Souza');
    expect(model.grade).toBe('1º Ano - Fundamental');
    expect(model.avatar).not.toContain('api.dicebear.com');
    expect(model.avatar).not.toContain('Ana Clara Souza');
  });

  it('should map SchoolGradeMap IDs to PostgreSQL lookup.niveis_ensino IDs', () => {
    expect(SchoolGradeMap[1].descricao).toBe('Educação Infantil');
    expect(SchoolGradeMap[2].descricao).toBe('1º Ano - Fundamental');
    expect(SchoolGradeMap[5].descricao).toBe('4º Ano - Fundamental');
    expect(SchoolGradeMap[10].descricao).toBe('9º Ano - Fundamental');
    expect(SchoolGradeMap[11].descricao).toBe('Ensino Médio');
    expect(SchoolGradeMap[12].descricao).toBe('Ensino Superior');
    expect(SchoolGradeMap[13].descricao).toBe('1º Ano - Ensino Médio');
    expect(SchoolGradeMap[14].descricao).toBe('2º Ano - Ensino Médio');
    expect(SchoolGradeMap[15].descricao).toBe('3º Ano - Ensino Médio');

    const baseDto: StudentPreviewDTO = {
      id: 2,
      studentName: 'Lucas Pereira',
      status: 'active',
      attendance: 90,
      educationLevelId: 5,
      guardianName: 'João Pereira',
      guardianPhone: '11999997777',
      age: 10,
    };

    expect(StudentPreviewConverter.toModel({ ...baseDto, educationLevelId: 5 }).grade).toBe(
      '4º Ano - Fundamental',
    );
    expect(StudentPreviewConverter.toModel({ ...baseDto, educationLevelId: 14 }).grade).toBe(
      '2º Ano - Ensino Médio',
    );
  });
});
