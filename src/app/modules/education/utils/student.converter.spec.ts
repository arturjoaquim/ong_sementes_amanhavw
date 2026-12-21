import { StudentConverter } from './student.converter';
import { StudentDetailsDTO } from '../types/dtos/student-details.dto';

describe('StudentConverter', () => {
  it('deve converter StudentDetailsDTO com campos nulos (perfil sem dados pessoais/sensiveis)', () => {
    const strippedDto = {
      id: 1,
      personData: {
        id: 2,
        personName: 'Isaac Oliveira',
        sexId: 1,
        birthDate: new Date('2015-01-01T00:00:00.000Z'),
        motherName: '',
        fatherName: '',
        naturalnessId: 1,
        raceId: 1,
        documents: [],
      },
      enrollmentDate: '2026-12-18T00:00:00.000Z',
      status: 'active',
      attendance: 100.0,
      periodId: 1,
      registrationOriginId: 2,
      accompaniedStatus: true,
      transportGuardianName: null,
      emergencyContact: null,
      notes: [],
      healthData: null,
      dwellingCondition: null,
      socialInteractions: [],
      guardianRelashionship: [],
      socialActivities: [],
    } as unknown as StudentDetailsDTO;

    const model = StudentConverter.toModel(strippedDto);

    expect(model.id).toBe(1);
    expect(model.personData.personName).toBe('Isaac Oliveira');
    expect(model.healthData).toBeNull();
    expect(model.dwellingCondition).toBeNull();
    expect(model.emergencyContact).toEqual({
      id: 0,
      email: '',
      telephone: '',
      mobilePhone: '',
      hasWhatsApp: false,
    });
  });
});
