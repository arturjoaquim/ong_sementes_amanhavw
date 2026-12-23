import { ChangeDetectorRef, Component, inject, OnInit, signal } from '@angular/core';
import {
  DialogComponent,
  DialogDescriptionComponent,
  DialogHeaderComponent,
  DialogTitleComponent,
} from '../../../../shared/components/dialog/dialog.component';
import { Dialog, DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import {
  FormArray,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Student } from '../../types/student.type';
import { CommonModule } from '@angular/common';
import { NgSelectModule } from '@ng-select/ng-select';
import { ButtonDirective } from '../../../../shared/directives/button.directive';
import { Tab } from '../../../../shared/types/tab.type';
import { FormField } from '../../../../shared/types/form-field.type';
import { DynamicFormDialogComponent } from '../../../../shared/components/dynamic-form-dialog/dynamic-form-dialog.component';
import {
  DocumentTypeMap,
  DwellingType,
  EducationStatus,
  EnrollmentOrigin,
  MaritalStatus,
  Period,
  RaceType,
  SchoolGrade,
  MedicalLocation, MedicalLocationMap,
} from '../../../../shared/utils/lookup.enums';
import { StudentService } from '../../services/student.service';
import { LookupService } from '../../../../shared/services/lookup.service';
import { LookupDTO } from '../../../../shared/types/lookup.dto';
import { LookupTypeEnum } from '../../../../shared/utils/lookup-type.enum';
import { GuardianService } from '../../services/guardian.service';
import { finalize } from 'rxjs/operators';
import {
  cpfValidator,
  formatCep,
  formatCpf,
  phoneValidator,
} from '../../../../shared/utils/brazilian-masks.util';
import { parseApiError } from '../../../../shared/utils/http-error.util';
import { NotificationService } from '../../../../shared/services/notification.service';

@Component({
  selector: 'app-student-form-dialog',
  templateUrl: './student-creation-dialog.component.html',
  standalone: true,
  imports: [
    CommonModule,
    DialogHeaderComponent,
    DialogComponent,
    DialogTitleComponent,
    DialogDescriptionComponent,
    ButtonDirective,
    FormsModule,
    ReactiveFormsModule,
    NgSelectModule,
  ],
})
export class StudentCreationDialogComponent implements OnInit {
  private readonly notification = inject(NotificationService);
  data = inject(DIALOG_DATA);
  dialogRef = inject<DialogRef<boolean | Student>>(DialogRef<boolean | Student>);
  private dialog = inject(Dialog);
  private cdr = inject(ChangeDetectorRef);
  private studentService = inject(StudentService);
  private guardianService = inject(GuardianService);

  raceTypeOptions!: RaceType[];
  studyLevelOptions!: SchoolGrade[];
  maritalStatusOptions!: MaritalStatus[];
  periodOptions!: Period[];
  educationStatusOptions!: EducationStatus[];
  enrollmentOriginOptions!: EnrollmentOrigin[];
  dwellingTypeOptions!: DwellingType[];
  ufOptions = signal<LookupDTO[]>([]);
  private readonly lookupService = inject(LookupService);

  tabs: Tab[] = [
    { id: 'personal', label: 'Dados Pessoais' },
    { id: 'subscribe', label: 'Dados da Inscrição' },
    { id: 'family', label: 'Família e Moradia' },
    { id: 'academic', label: 'Dados Acadêmicos' },
    { id: 'health', label: 'Dados de Saúde' },
  ];
  activeTab = 'personal';
  stepValidationErrors: string[] = [];
  apiErrorMessage = signal<string | null>(null);
  apiFieldErrorList = signal<string[]>([]);
  isSubmitting = signal(false);

  studentForm = new FormGroup({
    personData: new FormGroup({
      name: new FormControl('', [Validators.required]),
      birthDate: new FormControl('', [Validators.required]),
      sexId: new FormControl<number | null>(null, [Validators.required]),
      fatherName: new FormControl(''),
      motherName: new FormControl(''),
      raceId: new FormControl<number | null>(null, [Validators.required]),
      naturalnessId: new FormControl<number | null>(null),
      address: new FormGroup({
        street: new FormControl('', [Validators.required]),
        number: new FormControl('', [Validators.required]),
        complement: new FormControl(''),
        neighborhood: new FormControl('', [Validators.required]),
        city: new FormControl('', [Validators.required]),
        state: new FormControl<number | null>(null, [Validators.required]),
        zipCode: new FormControl('', [Validators.required]),
      }),
      documents: new FormArray([
        new FormGroup({
          documentTypeId: new FormControl(1),
          documentNumber: new FormControl('', [Validators.required, cpfValidator()]),
        }),
        new FormGroup({
          documentTypeId: new FormControl(2),
          documentNumber: new FormControl('', [Validators.required]),
        }),
      ]),
      education: new FormGroup({
        institutionName: new FormControl('', [Validators.required]),
        studyLevelId: new FormControl<number | null>(null, [Validators.required]),
        academicPeriodId: new FormControl<number | null>(null, [Validators.required]),
        educationStatusId: new FormControl<number | null>(null, [Validators.required]),
      }),
    }),
    enrollmentData: new FormGroup({
      enrollmentDate: new FormControl('', [Validators.required]),
      periodId: new FormControl<number | null>(null, [Validators.required]),
      enrollmentOrigin: new FormControl('', [Validators.required]),
      accompaniedStatus: new FormControl(true),
      transportGuardianName: new FormControl('', [Validators.required]),
    }),
    healthData: new FormGroup({
      ubsName: new FormControl(''),
      flagUseGlasses: new FormControl(false),
      medicalNotes: new FormArray<FormGroup>([]),
      medicalTreatments: new FormArray<FormGroup>([]),
    }),
    dwellingCondition: new FormGroup({
      parentsMaritalStatusId: new FormControl<number | null>(null),
      staysHomeAlone: new FormControl(false),
      hasSeparatedParentContact: new FormControl(false),
      description: new FormControl(''),
      family: new FormGroup({
        typeDwellingId: new FormControl<number | null>(null),
        crasName: new FormControl(''),
        familyMembers: new FormArray<FormGroup>([]),
      }),
    }),
    guardians: new FormArray<FormGroup>([], [Validators.required]),
  });

  ngOnInit(): void {
    this.lookupService.getLookupAsList(LookupTypeEnum.UF).subscribe({
      next: (ufs) => this.ufOptions.set(ufs),
      error: () => this.ufOptions.set([]),
    });

    this.raceTypeOptions = Object.values(RaceType).map((raceType) => ({
      id: raceType.id,
      descricao: raceType.descricao,
    }));

    this.studyLevelOptions = Object.values(SchoolGrade).map((schoolGrade) => ({
      id: schoolGrade.id,
      descricao: schoolGrade.descricao,
    }));

    this.periodOptions = Object.values(Period).map((period) => ({
      id: period.id,
      descricao: period.descricao,
    })) as Period[];

    this.educationStatusOptions = Object.values(EducationStatus).map((educationStatus) => ({
      id: educationStatus.id,
      descricao: educationStatus.descricao,
    })) as EducationStatus[];

    this.maritalStatusOptions = Object.values(MaritalStatus).map((parentsMaritalStatus) => ({
      id: parentsMaritalStatus.id,
      descricao: parentsMaritalStatus.descricao,
    })) as MaritalStatus[];

    this.enrollmentOriginOptions = Object.values(EnrollmentOrigin).map((enrollmentOrigin) => ({
      id: enrollmentOrigin.id,
      descricao: enrollmentOrigin.descricao,
    })) as EnrollmentOrigin[];

    this.dwellingTypeOptions = Object.values(DwellingType).map((dwellingType) => ({
      id: dwellingType.id,
      descricao: dwellingType.descricao,
    })) as DwellingType[];
  }

  get currentStepIndex(): number {
    return this.tabs.findIndex((t) => t.id === this.activeTab);
  }

  get isFirstStep(): boolean {
    return this.currentStepIndex <= 0;
  }

  get isLastStep(): boolean {
    return this.currentStepIndex === this.tabs.length - 1;
  }

  onTabChange(tabId: string): void {
    const targetIndex = this.tabs.findIndex((t) => t.id === tabId);
    if (targetIndex < 0) return;

    if (targetIndex <= this.currentStepIndex || this.validateStep(this.activeTab)) {
      this.stepValidationErrors = [];
      this.activeTab = tabId;
    }
  }

  previousStep(): void {
    if (!this.isFirstStep) {
      this.stepValidationErrors = [];
      this.activeTab = this.tabs[this.currentStepIndex - 1].id;
    }
  }

  nextStep(): void {
    if (this.validateStep(this.activeTab) && !this.isLastStep) {
      this.stepValidationErrors = [];
      this.activeTab = this.tabs[this.currentStepIndex + 1].id;
    }
  }

  onDocumentNumberInput(index: number, event: Event): void {
    const docGroup = (this.studentForm.get('personData.documents') as FormArray).at(index);
    if (docGroup.get('documentTypeId')?.value !== 1) return;

    const input = event.target as HTMLInputElement;
    const formatted = formatCpf(input.value);
    if (formatted !== input.value) {
      input.value = formatted;
    }
    docGroup.get('documentNumber')?.setValue(formatted, { emitEvent: false });
  }

  onZipCodeInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const formatted = formatCep(input.value);
    if (formatted !== input.value) {
      input.value = formatted;
    }
    this.studentForm.get('personData.address.zipCode')?.setValue(formatted, { emitEvent: false });
  }

  isControlInvalid(path: string): boolean {
    const control = this.studentForm.get(path);
    return Boolean(control && control.invalid && (control.touched || control.dirty));
  }

  isDocumentInvalid(index: number): boolean {
    const control = (this.studentForm.get('personData.documents') as FormArray)
      .at(index)
      ?.get('documentNumber');
    return Boolean(control && control.invalid && (control.touched || control.dirty));
  }

  getDocumentError(index: number): string {
    const docGroup = (this.studentForm.get('personData.documents') as FormArray).at(index);
    const errors = docGroup?.get('documentNumber')?.errors;
    if (!errors) return '';
    if (errors['required']) {
      return `${this.getDocumentTypeName(docGroup.get('documentTypeId')?.value)} é obrigatório.`;
    }
    if (errors['invalidCpf']) return 'CPF inválido.';
    return 'Documento inválido.';
  }

  private readonly stepControlPaths: Record<string, string[]> = {
    personal: [
      'personData.name',
      'personData.birthDate',
      'personData.sexId',
      'personData.raceId',
      'personData.address',
      'personData.documents',
    ],
    subscribe: ['enrollmentData'],
    family: ['guardians'],
    academic: ['personData.education'],
  };

  validateStep(stepId: string): boolean {
    const paths = this.stepControlPaths[stepId];
    if (!paths) return true;

    let hasInvalid = false;
    for (const path of paths) {
      const control = this.studentForm.get(path);
      if (!control) continue;
      control.markAllAsTouched();
      if (control.invalid) {
        hasInvalid = true;
      }
    }

    if (hasInvalid) {
      this.stepValidationErrors = ['Preencha ou corrija os campos destacados antes de continuar.'];
      return false;
    }

    this.stepValidationErrors = [];
    return true;
  }

  private validateAllSteps(): boolean {
    for (const tab of this.tabs) {
      if (!this.validateStep(tab.id)) {
        this.activeTab = tab.id;
        return false;
      }
    }
    return true;
  }

  onSubmit() {
    this.apiErrorMessage.set(null);
    this.apiFieldErrorList.set([]);

    if (this.isSubmitting()) {
      return;
    }

    if (!this.validateAllSteps() || !this.studentForm.valid) {
      return;
    }

    const formValue = this.studentForm.getRawValue();
    this.isSubmitting.set(true);

    const guardians = formValue.guardians.map((guardianForm: any) => ({
      guardian: this.guardianService.buildCreateGuardianDto(guardianForm),
      kinshipId: guardianForm.kinshipDegreeId,
    }));

    const createDto: any = {
              person: {
                  personName: formValue.personData.name,
                  birthDate: formValue.personData.birthDate,
                  sexId: formValue.personData.sexId,
                  fatherName: formValue.personData.fatherName,
                  motherName: formValue.personData.motherName,
                  raceId: formValue.personData.raceId,
                  naturalnessId: formValue.personData.naturalnessId,
                  address: {
                      street: formValue.personData.address.street,
                      streetNumber: formValue.personData.address.number,
                      complement: formValue.personData.address.complement,
                      neighborhood: formValue.personData.address.neighborhood,
                      city: formValue.personData.address.city,
                      ufId: formValue.personData.address.state,
                      cep: formValue.personData.address.zipCode
                  },
                  contact: {
                      telephone: '',
                      mobilePhone: '',
                      hasWhatsApp: false,
                      email: ''
                  },
                  documents: formValue.personData.documents.map((doc: any) => ({
                      documentTypeId: doc.documentTypeId,
                      number: doc.documentNumber
                  })),
                  education: {
                      institution: formValue.personData.education.institutionName,
                      periodId: formValue.personData.education.academicPeriodId,
                      educationLevelId: formValue.personData.education.studyLevelId,
                      educationStatusId: formValue.personData.education.educationStatusId
                  }
              },
              studentData: {
                  registrationOriginId: formValue.enrollmentData.enrollmentOrigin,
                  periodId: formValue.enrollmentData.periodId,
                  hasTransportAutonomy: formValue.enrollmentData.accompaniedStatus,
                  transportResponsibleName: formValue.enrollmentData.transportGuardianName
              },
              guardians,
              registrationDate: formValue.enrollmentData.enrollmentDate,

              // Mapeamento de HealthData
              healthData: {
                  ubsReference: formValue.healthData.ubsName,
                  wearsGlasses: formValue.healthData.flagUseGlasses,
                  infoExpirationDate: new Date(new Date().setFullYear(new Date().getFullYear() + 1)), // Default: 1 ano

                  // medicalNotes -> medications (StudentMedication)
                  medications: formValue.healthData.medicalNotes.map((n: any) => ({
                      medicationName: n.medicationName,
                      frequency: n.frequency,
                      dosage: n.dosage
                  })),

                  // medicalTreatments -> treatments (MedicalTreatment)
                  treatments: formValue.healthData.medicalTreatments.map((t: any) => ({
                      treatmentDescription: t.description,
                      observations: t.observations,
                      monitoringLocationId: t.monitoringLocationId
                  }))
              },

              // Mapeamento de DwellingCondition
              dwellingCondition: {
                  parentsMaritalStatusId: formValue.dwellingCondition.parentsMaritalStatusId,
                  keepsContactWithSpouse: formValue.dwellingCondition.hasSeparatedParentContact,
                  staysAloneAtHome: formValue.dwellingCondition.staysHomeAlone,
                  description: formValue.dwellingCondition.description,
                  family: {
                      domicileTypeId: formValue.dwellingCondition.family.typeDwellingId,
                      referenceCras: formValue.dwellingCondition.family.crasName,
                      members: formValue.dwellingCondition.family.familyMembers.map((m: any) => ({
                          name: m.name,
                          profession: m.profession,
                          monthlyIncome: m.income,
                          kinshipId: m.kinshipDegreeId
                      }))
                  }
              }
    };

    this.studentService.createStudent(createDto).pipe(
      finalize(() => {
        this.isSubmitting.set(false);
      })
    ).subscribe({
      next: () => {
          this.notification.success('Estudante criado com sucesso!');
          this.dialogRef.close(true);
      },
      error: (err) => {
          console.error('Erro ao criar estudante', err);
          const parsed = parseApiError(err);
          this.apiErrorMessage.set(parsed.message);
          this.apiFieldErrorList.set(
            parsed.fieldErrors
              ? Object.entries(parsed.fieldErrors).map(([field, msg]) => `${field}: ${msg}`)
              : []
          );
      }
    });
  }

  addGuardian(): void {
    const formConfig: FormField[] = [
      { name: 'name', label: 'Nome Completo', type: 'text', required: true },
      { name: 'birthDate', label: 'Data de Nascimento', type: 'date', required: true },
      {
        name: 'phone',
        label: 'Telefone',
        type: 'text',
        required: true,
        mask: 'phone',
        placeholder: '(00) 00000-0000',
        validators: [phoneValidator()],
      },
      { name: 'email', label: 'E-mail', type: 'text', required: false },
      {
        name: 'cpf',
        label: 'CPF',
        type: 'text',
        mask: 'cpf',
        placeholder: '000.000.000-00',
        validators: [cpfValidator()],
      },
      {
        name: 'kinshipDegreeId',
        label: 'Grau de Parentesco',
        type: 'select',
        required: true,
        options: [
          { value: 1, viewValue: 'Mãe' },
          { value: 2, viewValue: 'Pai' },
          { value: 3, viewValue: 'Irmão/Irmã' },
          { value: 4, viewValue: 'Avô/Avó' },
          { value: 5, viewValue: 'Tio/Tia' },
          { value: 6, viewValue: 'Outro' },
        ],
      },
    ];

    const dialogRef = this.dialog.open<any>(DynamicFormDialogComponent, {
      data: { title: 'Adicionar Responsável', formConfig, initialData: {} },
    });

    dialogRef.closed.subscribe((result) => {
      if (result) {
        setTimeout(() => {
          this.guardians.push(
            new FormGroup({
              name: new FormControl(result.name, Validators.required),
              birthDate: new FormControl(result.birthDate, Validators.required),
              phone: new FormControl(result.phone, Validators.required),
              email: new FormControl(result.email),
              cpf: new FormControl(result.cpf),
              kinshipDegreeId: new FormControl(result.kinshipDegreeId, Validators.required),
            }),
          );
          this.cdr.detectChanges();
        });
      }
    });
  }

  addMedicalNote(): void {
    const formConfig: FormField[] = [
      { name: 'medicationName', label: 'Nome do Medicamento', type: 'text', required: true },
      { name: 'frequency', label: 'Frequência', type: 'text', required: true },
      { name: 'dosage', label: 'Dosagem', type: 'text', required: true },
    ];

    const dialogRef = this.dialog.open<any>(DynamicFormDialogComponent, {
      data: { title: 'Adicionar Medicamento', formConfig },
    });

    dialogRef.closed.subscribe((result) => {
      if (result) {
        setTimeout(() => {
          this.medicalNotes.push(
            new FormGroup({
              medicationName: new FormControl(result.medicationName, Validators.required),
              frequency: new FormControl(result.frequency, Validators.required),
              dosage: new FormControl(result.dosage, Validators.required),
            }),
          );
          this.cdr.detectChanges();
        });
      }
    });
  }

  addMedicalTreatment(): void {
    const medicalLocationOptions = Object.values(MedicalLocation).map((loc) => ({
        value: loc.id,
        viewValue: loc.descricao,
    }));

    const formConfig: FormField[] = [
      {
        name: 'description',
        label: 'Descrição do Tratamento',
        type: 'text',
        required: true,
      },
      {
        name: 'observations',
        label: 'Observações',
        type: 'text',
      },
      {
        name: 'monitoringLocationId',
        label: 'Local de Acompanhamento',
        type: 'select',
        options: medicalLocationOptions,
      },
    ];

    const dialogRef = this.dialog.open<any>(DynamicFormDialogComponent, {
      data: { title: 'Adicionar Tratamento Médico', formConfig },
    });

    dialogRef.closed.subscribe((result) => {
      if (result) {
        setTimeout(() => {
          this.medicalTreatments.push(
            new FormGroup({
              description: new FormControl(result.description, Validators.required),
              observations: new FormControl(result.observations),
              monitoringLocationId: new FormControl(result.monitoringLocationId),
            }),
          );
          this.cdr.detectChanges();
        });
      }
    });
  }

  addFamilyMember(): void {
    const formConfig: FormField[] = [
      { name: 'name', label: 'Nome Completo', type: 'text', required: true },
      {
        name: 'kinshipDegreeId',
        label: 'Grau de Parentesco',
        type: 'select',
        required: true,
        options: [
          { value: 1, viewValue: 'Mãe' },
          { value: 2, viewValue: 'Pai' },
          { value: 3, viewValue: 'Irmão/Irmã' },
          { value: 4, viewValue: 'Avô/Avó' },
          { value: 5, viewValue: 'Tio/Tia' },
          { value: 6, viewValue: 'Outro' },
        ],
      },
      { name: 'profession', label: 'Profissão', type: 'text' },
      { name: 'income', label: 'Renda (R$)', type: 'text' },
    ];

    const dialogRef = this.dialog.open<any>(DynamicFormDialogComponent, {
      data: { title: 'Adicionar Membro da Família', formConfig },
    });

    dialogRef.closed.subscribe((result) => {
      if (result) {
        setTimeout(() => {
          this.familyMembers.push(
            new FormGroup({
              name: new FormControl(result.name, Validators.required),
              kinshipDegreeId: new FormControl(result.kinshipDegreeId, Validators.required),
              profession: new FormControl(result.profession),
              income: new FormControl(result.income),
            }),
          );
          this.cdr.detectChanges();
        });
      }
    });
  }

  getKinshipName(kinshipId: number): string {
    // Assumindo IDs: 1-Mãe, 2-Pai, 3-Irmão/Irmã, 4-Avó/Avô, 5-Tio/Tia
    switch (kinshipId) {
      case 1:
        return 'Mãe';
      case 2:
        return 'Pai';
      case 3:
        return 'Irmão/Irmã';
      case 4:
        return 'Avó/Avô';
      default:
        return 'Não informado';
    }
  }

  removeFamilyMember(index: number): void {
    this.familyMembers.removeAt(index);
  }

  removeMedicalNote(index: number): void {
    this.medicalNotes.removeAt(index);
  }

  removeMedicalTreatment(index: number): void {
    this.medicalTreatments.removeAt(index);
  }

  removeGuardian(index: number): void {
    this.guardians.removeAt(index);
  }

  get guardians(): FormArray {
    return this.studentForm.get('guardians') as FormArray;
  }

  get medicalNotes(): FormArray {
    return this.studentForm.get('healthData.medicalNotes') as FormArray;
  }

  get medicalTreatments(): FormArray {
    return this.studentForm.get('healthData.medicalTreatments') as FormArray;
  }

  get familyMembers(): FormArray {
    return this.studentForm.get('dwellingCondition.family.familyMembers') as FormArray;
  }

  cancel() {
    this.dialogRef.close();
  }

  getDocumentTypeName(id: number) {
    return DocumentTypeMap[id]?.descricao || 'Não informado';
  }

  getMedicalLocationName(medicalLocationId: number) {
    return MedicalLocationMap[medicalLocationId]?.descricao || 'Outro';
  }
}
