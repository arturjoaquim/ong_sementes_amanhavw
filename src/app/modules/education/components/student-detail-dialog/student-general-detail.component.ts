import { Component, Input, OnInit, WritableSignal, inject, signal } from '@angular/core';
import {
  Calendar,
  FileText,
  GraduationCap,
  LucideIconData,
  MapPin,
  UserCircle,
  Users,
} from 'lucide-angular';
import { CommonModule } from '@angular/common';
import { CardComponent } from '../../../../shared/components/card/card.component';
import { DetailFieldComponent } from './detail-field.component';
import { Student } from '../../types/student.type';
import { SectionHeaderComponent } from './section-header.component';
import { Dialog } from '@angular/cdk/dialog';
import {
  DynamicFormDialogComponent,
  DynamicFormDialogData,
} from '../../../../shared/components/dynamic-form-dialog/dynamic-form-dialog.component';
import {
  EducationStatus,
  EducationStatusMap,
  EnrollmentOriginMap,
  Period,
  PeriodMap,
  SchoolGrade,
  SchoolGradeMap,
} from '../../../../shared/utils/lookup.enums';
import { StudentService } from '../../services/student.service';
import { PersonDocumentService } from '../../services/person-document.service';
import { forkJoin, of, Observable } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { PersonDocumentDTO } from '../../../../shared/types/dtos/person-document.dto';
import { AuthService } from '../../../../core/services/auth.service';
import { ROLES } from '../../../../core/constants/roles';
import { NotificationService } from '../../../../shared/services/notification.service';
import { LookupService } from '../../../../shared/services/lookup.service';
import { LookupDTO } from '../../../../shared/types/lookup.dto';
import { LookupTypeEnum } from '../../../../shared/utils/lookup-type.enum';
import { buildUfSelectOptions, formatUfSigla } from '../../../../shared/utils/uf-lookup.util';

@Component({
  selector: 'app-student-general-detail',
  standalone: true,
  imports: [CommonModule, CardComponent, DetailFieldComponent, SectionHeaderComponent],
  templateUrl: './student-general-detail.component.html',
})
export class StudentGeneralDetailComponent implements OnInit {
  private readonly notification = inject(NotificationService);
  private readonly lookupService = inject(LookupService);
  @Input({ required: true }) student!: WritableSignal<Student>;
  private dialog = inject(Dialog);
  private studentService = inject(StudentService);
  private personDocumentService = inject(PersonDocumentService);
  private authService = inject(AuthService);
  readonly ufMap = signal<Record<number, LookupDTO>>({});

  ngOnInit(): void {
    this.lookupService.getLookupAsMap(LookupTypeEnum.UF).subscribe({
      next: (map) => this.ufMap.set(map),
      error: () => this.ufMap.set({}),
    });
  }

  get canEditStudent(): boolean {
    return this.authService.hasAnyRole(ROLES.EDITAR_ALUNOS);
  }

  get canViewPersonalData(): boolean {
    return this.authService.hasAnyRole(ROLES.VISUALIZAR_DADOS_PESSOAIS_ALUNOS);
  }

  get canViewSensitiveData(): boolean {
    return this.authService.hasAnyRole(ROLES.VISUALIZAR_DADOS_SENSIVEIS_ALUNOS);
  }

  icons: Record<string, LucideIconData> = {
    graduationCap: GraduationCap,
    mapPin: MapPin,
    calendar: Calendar,
    users: Users,
    userCircle: UserCircle,
    fileText: FileText,
  };

  editData(section: string): void {
    const enrollmentOriginOptions = Object.values(EnrollmentOriginMap).map((origin) => ({
      value: origin.id,
      viewValue: origin.descricao,
    }));
    const schoolGradeOptions = Object.values(SchoolGrade).map((grade) => ({
      value: grade.id,
      viewValue: grade.descricao,
    }));
    const periodOptions = Object.values(Period).map((period) => ({
      value: period.id,
      viewValue: period.descricao,
    }));
    const educationStatusOptions = Object.values(EducationStatus).map((status) => ({
      value: status.id,
      viewValue: status.descricao,
    }));

    const editFormDataCatalog: Record<string, DynamicFormDialogData> = {
      personal: {
        title: 'Editar Dados Pessoais',
        initialData: {
            ...this.student().personData,
            name: this.student().personData.personName // Mapeia personName -> name
        },
        formConfig: [
          { name: 'name', label: 'Nome Completo', type: 'text', required: true },
          { name: 'birthDate', label: 'Data de Nascimento', type: 'date', required: true },
          {
            name: 'sexId',
            label: 'Gênero',
            type: 'select',
            options: [
              { value: 1, viewValue: 'Masculino' },
              { value: 2, viewValue: 'Feminino' },
            ],
            required: true,
          },
          {
            name: 'raceId',
            label: 'Raça/Cor',
            type: 'select',
            options: [
              { value: 1, viewValue: 'Branca' },
              { value: 2, viewValue: 'Parda' },
              { value: 3, viewValue: 'Amarela' },
              { value: 4, viewValue: 'Preta' },
              { value: 5, viewValue: 'Indígena' },
            ],
          },
          {
            name: 'naturalnessId',
            label: 'Naturalidade',
            type: 'select',
            options: [
              { value: 1, viewValue: 'São Paulo, SP' },
              { value: 2, viewValue: 'Salvador, BA' },
              { value: 3, viewValue: 'Curitiba, PR' },
            ],
          },
          { name: 'motherName', label: 'Nome da Mãe', type: 'text' },
          { name: 'fatherName', label: 'Nome do Pai', type: 'text' },
        ],
      },
      enrollment: {
        title: 'Editar Dados da Matrícula',
        initialData: {
            ...this.student(),
            enrollmentOrigin: Number(this.student().enrollmentOrigin) // Converte para número para o select
        },
        formConfig: [
          {
            name: 'periodId',
            label: 'Período',
            type: 'select',
            options: [
              { value: 1, viewValue: 'Manhã' },
              { value: 2, viewValue: 'Tarde' },
            ],
            required: true,
          },
          {
            name: 'enrollmentOrigin',
            label: 'Origem da Inscrição',
            type: 'select',
            options: enrollmentOriginOptions,
            required: true
          },
          { name: 'enrollmentDate', label: 'Data da Inscrição', type: 'date', required: true },
          {
            name: 'accompaniedStatus',
            label: 'Vem Acompanhado?',
            type: 'select',
            options: [
              { value: true, viewValue: 'Sim' },
              { value: false, viewValue: 'Não' },
            ],
          },
          { name: 'transportGuardianName', label: 'Nome do Acompanhante', type: 'text' },
        ],
      },
      address: {
        title: 'Editar Endereço',
        initialData: {
            ...this.student().personData.address,
            number: this.student().personData.address?.streetNumber, // Mapeia streetNumber -> number
            state: this.student().personData.address?.ufId, // Mapeia ufId -> state
            zipCode: this.student().personData.address?.cep // Mapeia cep -> zipCode
        },
        formConfig: [
          { name: 'street', label: 'Rua', type: 'text', required: true },
          { name: 'number', label: 'Número', type: 'text', required: true },
          { name: 'complement', label: 'Complemento', type: 'text' },
          { name: 'neighborhood', label: 'Bairro', type: 'text', required: true },
          { name: 'city', label: 'Cidade', type: 'text', required: true },
          {
            name: 'state',
            label: 'Estado (UF)',
            type: 'select',
            options: buildUfSelectOptions(this.ufMap()),
            required: true,
          },
          { name: 'zipCode', label: 'CEP', type: 'text', required: true },
        ],
      },
      documents: {
        title: 'Editar Documentos Civis',
        initialData: {
          cpf: this.cpf,
          rg: this.rg,
          nis: this.nisNumber === 'Não informado' ? '' : this.nisNumber,
          birthCertificateNumber: this.birthCertificate?.number,
          birthCertificateBook: this.birthCertificate?.book,
          birthCertificatePage: this.birthCertificate?.page,
        },
        formConfig: [
          { name: 'cpf', label: 'CPF', type: 'text' },
          { name: 'rg', label: 'RG', type: 'text' },
          { name: 'nis', label: 'NIS', type: 'text' },
          { name: 'birthCertificateNumber', label: 'Nº da Certidão de Nasc.', type: 'text' },
          { name: 'birthCertificateBook', label: 'Livro (Certidão)', type: 'text' },
          { name: 'birthCertificatePage', label: 'Folha (Certidão)', type: 'text' },
        ],
      },
      academic: {
        title: 'Editar Dados Escolares',
        initialData: this.education,
        formConfig: [
          { name: 'institution', label: 'Nome da Instituição', type: 'text', required: true },
          {
            name: 'educationLevelId',
            label: 'Ano letivo',
            type: 'select',
            required: true,
            options: schoolGradeOptions,
          },
          {
            name: 'periodId',
            label: 'Período',
            type: 'select',
            required: true,
            options: periodOptions,
          },
          {
            name: 'educationStatusId',
            label: 'Status',
            type: 'select',
            required: true,
            options: educationStatusOptions,
          },
        ],
      },
    };

    if (editFormDataCatalog[section]) {
      const dialogRef = this.dialog.open(DynamicFormDialogComponent, {
        data: editFormDataCatalog[section],
      });

      dialogRef.closed.subscribe((result) => {
        if (result) {
          console.log(`Dados salvos para a seção ${section}:`, result);

          if (section === 'documents') {
              this.updateDocuments(result);
              return;
          }

          this.student.update((currentStudent) => {
            let updatedStudent = currentStudent;
            switch (section) {
              case 'personal':
                const { name, ...restPersonal } = result as any;
                updatedStudent = {
                  ...currentStudent,
                  personData: {
                      ...currentStudent.personData,
                      personName: name, // Mapeia de volta name -> personName
                      ...restPersonal
                  },
                };
                break;
              case 'enrollment':
                updatedStudent = { ...currentStudent, ...result };
                break;
              case 'academic': {
                const academicResult = result as {
                  institution: string;
                  educationLevelId: number;
                  periodId: number;
                  educationStatusId: number;
                };
                updatedStudent = {
                  ...currentStudent,
                  personData: {
                    ...currentStudent.personData,
                    education: {
                      id: currentStudent.personData.education?.id || 0,
                      institution: academicResult.institution,
                      educationLevelId: academicResult.educationLevelId,
                      periodId: academicResult.periodId,
                      educationStatusId: academicResult.educationStatusId,
                    },
                  },
                };
                break;
              }
              case 'address':
                const { number, state, zipCode, ...restAddress } = result as any;
                updatedStudent = {
                  ...currentStudent,
                  personData: {
                    ...currentStudent.personData,
                    address: {
                        id: currentStudent.personData.address?.id || 0,
                        street: '',
                        streetNumber: number, // Mapeia de volta number -> streetNumber
                        complement: '',
                        neighborhood: '',
                        city: '',
                        ufId: state != null ? Number(state) : null, // Mapeia de volta state -> ufId
                        cep: zipCode, // Mapeia de volta zipCode -> cep
                        ...currentStudent.personData.address,
                        ...restAddress
                    },
                  },
                };
                break;
              default:
                return currentStudent;
            }

            // Chama o serviço para persistir a atualização
            this.studentService.updateStudent(updatedStudent).subscribe({
                next: () => {
                    console.log('Estudante atualizado com sucesso');
                    this.notification.success('Dados atualizados com sucesso!');
                },
                error: (err) => {
                    console.error('Erro ao atualizar estudante', err);
                    this.notification.error('Erro ao atualizar dados. Tente novamente.');
                    // Opcional: Reverter a atualização local em caso de erro
                }
            });

            return updatedStudent;
          });
        }
      });
    }
  }

  private updateDocuments(result: any) {
      const personId = this.student().personData.id;

      // Buscar documentos atuais
      this.personDocumentService.getDocuments(personId).pipe(
          switchMap((documents: PersonDocumentDTO[]) => {
              const observables: Observable<any>[] = [];

              // CPF (Tipo 1)
              this.handleDocumentUpdate(observables, personId, documents, 1, result.cpf);

              // RG (Tipo 2)
              this.handleDocumentUpdate(observables, personId, documents, 2, result.rg);

              // NIS (Tipo 4)
              this.handleDocumentUpdate(observables, personId, documents, 4, result.nis);

              // Certidão de Nascimento (Tipo 3)
              const certData = {
                  book: result.birthCertificateBook,
                  page: result.birthCertificatePage,
                  term: '' // Se tiver termo
              };
              this.handleDocumentUpdate(observables, personId, documents, 3, result.birthCertificateNumber, certData);

              return forkJoin(observables.length > 0 ? observables : [of(null)]);
          })
      ).subscribe({
          next: () => {
              this.notification.success('Documentos atualizados com sucesso!');
              // Recarregar estudante para atualizar a lista de documentos
              this.studentService.getStudentDetailsById(this.student().id).subscribe(s => this.student.set(s));
          },
          error: (err: any) => {
              console.error('Erro ao atualizar documentos', err);
              this.notification.error('Erro ao atualizar documentos.');
          }
      });
  }

  private handleDocumentUpdate(observables: Observable<any>[], personId: number, documents: PersonDocumentDTO[], typeId: number, newValue: string, extraData?: any) {
      const existingDoc = documents.find((d) => d.documentTypeId === typeId);

      if (newValue && !existingDoc) {
          // Criar
          observables.push(this.personDocumentService.createDocument(personId, {
              documentTypeId: typeId,
              number: newValue,
              extraData: extraData
          }));
      } else if (newValue && existingDoc && (newValue !== existingDoc.number || JSON.stringify(extraData) !== JSON.stringify(existingDoc.extraData))) {
          // Atualizar
          observables.push(this.personDocumentService.updateDocument(personId, existingDoc.id, {
              documentTypeId: typeId,
              number: newValue,
              extraData: extraData
          }));
      } else if (!newValue && existingDoc) {
          // Remover
          observables.push(this.personDocumentService.deleteDocument(personId, existingDoc.id));
      }
  }

  // --- Getters para Dados da Matrícula ---
  get period(): string {
    switch (this.student().periodId) {
      case 1:
        return 'Manhã';
      case 2:
        return 'Tarde';
      default:
        return 'Não informado';
    }
  }

  get enrollmentOriginDescription(): string {
    const originId = Number(this.student().enrollmentOrigin);
    if (isNaN(originId)) return this.student().enrollmentOrigin || 'Não informado';
    return EnrollmentOriginMap[originId]?.descricao || 'Não informado';
  }

  // --- Getters para Dados Pessoais ---
  get birthDate(): Date {
    return this.student().personData.birthDate;
  }

  get gender(): string {
    switch (this.student().personData.sexId) {
      case 1:
        return 'Masculino';
      case 2:
        return 'Feminino';
      default:
        return 'Não informado';
    }
  }

  get race(): string {
    switch (this.student().personData.raceId) {
      case 1:
        return 'Branca';
      case 2:
        return 'Parda';
      case 3:
        return 'Amarela';
      case 4:
        return 'Preta';
      case 5:
        return 'Indígena';
      default:
        return 'Não informada';
    }
  }

  get naturalness(): string {
    switch (this.student().personData.naturalnessId) {
      case 1:
        return 'São Paulo, SP';
      case 2:
        return 'Salvador, BA';
      case 3:
        return 'Curitiba, PR';
      default:
        return 'Não informada';
    }
  }

  get fatherName(): string {
    return this.student().personData.fatherName || 'Não informado';
  }

  get motherName(): string {
    return this.student().personData.motherName || 'Não informado';
  }

  // --- Getters para Documentos ---
  get cpf(): string | undefined {
    return this.student().personData.documents.find((doc) => doc.documentTypeId === 1)?.number;
  }

  get rg(): string | undefined {
    return this.student().personData.documents.find((doc) => doc.documentTypeId === 2)?.number;
  }

  get birthCertificate(): { number: string; book: string; page: string } | undefined {
    const cert = this.student().personData.documents.find((doc) => doc.documentTypeId === 3);
    if (!cert) return undefined;
    return {
      number: cert.number,
      book: cert.documentDetail ? cert.documentDetail['book'] || 'N/A' : 'N/A',
      page: cert.documentDetail ? cert.documentDetail['page'] || 'N/A' : 'N/A',
    };
  }

  get nisNumber(): string {
    return (
      this.student().personData.documents.find((doc) => doc.documentTypeId === 4)?.number ||
      'Não informado'
    );
  }

  // --- Getters para Endereço ---
  get fullStreet(): string {
    const addr = this.student().personData.address;
    if (!addr) return 'Não informado';
    let addressString = `${addr.street}, ${addr.streetNumber}`;
    if (addr.complement) {
      addressString += ` - ${addr.complement}`;
    }
    return addressString;
  }

  get neighborhood(): string {
    return this.student().personData.address?.neighborhood || 'Não informado';
  }

  get city(): string {
    return this.student().personData.address?.city || 'Não informado';
  }

  get state(): string {
    return formatUfSigla(this.student().personData.address?.ufId, this.ufMap()) || 'Não informado';
  }

  get zipCode(): string {
    return this.student().personData.address?.cep || 'Não informado';
  }

  // --- Getters para Dados Escolares ---
  get education() {
    return this.student().personData.education;
  }

  get studyLevel(): string {
    if (!this.education?.educationLevelId) return 'N/A';
    return SchoolGradeMap[this.education.educationLevelId]?.descricao || 'N/A';
  }

  get academicPeriod(): string {
    if (!this.education?.periodId) return 'N/A';
    return PeriodMap[this.education.periodId]?.descricao || 'N/A';
  }

  get educationStatus(): string {
    if (!this.education?.educationStatusId) return 'N/A';
    return EducationStatusMap[this.education.educationStatusId]?.descricao || 'N/A';
  }
}
