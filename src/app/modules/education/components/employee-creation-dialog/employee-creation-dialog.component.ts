import { Component, inject, OnInit, signal } from '@angular/core';
import {
  DialogComponent,
  DialogDescriptionComponent,
  DialogHeaderComponent,
  DialogTitleComponent,
} from '../../../../shared/components/dialog/dialog.component';
import { DialogRef } from '@angular/cdk/dialog';
import {
  FormArray,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ButtonDirective } from '../../../../shared/directives/button.directive';
import { EmployeeService } from '../../services/employee.service';
import { UserManagementService } from '../../../admin/services/user-management.service';
import { LookupService } from '../../../../shared/services/lookup.service';
import { LookupDTO } from '../../../../shared/types/lookup.dto';
import { LookupTypeEnum } from '../../../../shared/utils/lookup-type.enum';
import { SystemUser } from '../../../admin/types/user-management.type';
import { NgSelectComponent } from '@ng-select/ng-select';
import { CommonModule } from '@angular/common';
import { Tab } from '../../../../shared/types/tab.type';
import {
  DocumentTypeMap,
  NaturalnessType,
  NaturalnessTypeMap,
  PositionType,
  PositionTypeMap,
  RaceType,
  RaceTypeMap,
  Sex,
  SexMap,
} from '../../../../shared/utils/lookup.enums';
import { finalize } from 'rxjs/operators';
import {
  cpfValidator,
  formatCep,
  formatCpf,
  formatPhone,
  phoneValidator,
} from '../../../../shared/utils/brazilian-masks.util';
import { parseApiError } from '../../../../shared/utils/http-error.util';

@Component({
  selector: 'app-employee-creation-dialog',
  templateUrl: './employee-creation-dialog.component.html',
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
    NgSelectComponent,
  ],
})
export class EmployeeCreationDialogComponent implements OnInit {
  dialogRef = inject<DialogRef<boolean>>(DialogRef);
  private employeeService = inject(EmployeeService);
  private userService = inject(UserManagementService);

  positionsOptions!: PositionType[];
  sexOptions!: Sex[];
  raceOptions!: RaceType[];
  naturalnessOptions!: NaturalnessType[];
  usersOptions: SystemUser[] = [];
  ufOptions = signal<LookupDTO[]>([]);
  private readonly lookupService = inject(LookupService);

  tabs: Tab[] = [
    { id: 'personal', label: 'Dados Pessoais' },
    { id: 'address', label: 'Endereço' },
    { id: 'contact', label: 'Contato' },
    { id: 'documents', label: 'Documentos' },
  ];
  activeTab = 'personal';
  stepValidationErrors: string[] = [];
  apiErrorMessage = signal<string | null>(null);
  apiFieldErrorList = signal<string[]>([]);
  isSubmitting = signal(false);

  employeeForm = new FormGroup({
    personal: new FormGroup({
      name: new FormControl('', [Validators.required]),
      birthDate: new FormControl('', [Validators.required]),
      positionId: new FormControl<number | null>(null, [Validators.required]),
      systemUserId: new FormControl<number | null>(null, [Validators.required]),
      sexId: new FormControl<number | null>(null, [Validators.required]),
      raceId: new FormControl<number | null>(null, [Validators.required]),
      naturalnessId: new FormControl<number | null>(null),
      motherName: new FormControl(''),
      fatherName: new FormControl(''),
    }),
    address: new FormGroup({
      zipCode: new FormControl('', [Validators.required]),
      street: new FormControl('', [Validators.required]),
      number: new FormControl('', [Validators.required]),
      complement: new FormControl(''),
      neighborhood: new FormControl('', [Validators.required]),
      city: new FormControl('', [Validators.required]),
      state: new FormControl<number | null>(null, [Validators.required]),
    }),
    contact: new FormGroup({
      email: new FormControl('', [Validators.email]),
      phone: new FormControl('', [phoneValidator()]),
      mobilePhone: new FormControl('', [phoneValidator()]),
      hasWhatsApp: new FormControl(false),
    }),
    documents: new FormArray([
      new FormGroup({
        documentTypeId: new FormControl(1), // CPF
        documentNumber: new FormControl('', [Validators.required, cpfValidator()]),
      }),
      new FormGroup({
        documentTypeId: new FormControl(2), // RG
        documentNumber: new FormControl('', [Validators.required]),
      }),
    ]),
  });

  private readonly stepControlPaths: Record<string, string> = {
    personal: 'personal',
    address: 'address',
    contact: 'contact',
    documents: 'documents',
  };

  ngOnInit(): void {
    this.positionsOptions = Object.values(PositionTypeMap).map((position) => ({
      id: position.id,
      name: position.name,
    }));
    this.sexOptions = Object.values(SexMap);
    this.raceOptions = Object.values(RaceTypeMap);
    this.naturalnessOptions = Object.values(NaturalnessTypeMap);

    this.lookupService.getLookupAsList(LookupTypeEnum.UF).subscribe({
      next: (ufs) => this.ufOptions.set(ufs),
      error: () => this.ufOptions.set([]),
    });

    this.userService.getAll(0, 100).subscribe({
      next: (res) => {
        this.usersOptions = res.content.filter((u) => u.active && !u.employeeId);
      },
      error: () => {
        this.usersOptions = [];
      },
    });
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

    if (targetIndex > this.currentStepIndex) {
      for (let i = this.currentStepIndex; i < targetIndex; i++) {
        if (!this.validateStep(this.tabs[i].id)) {
          this.activeTab = this.tabs[i].id;
          return;
        }
      }
    }

    this.stepValidationErrors = [];
    this.activeTab = tabId;
  }

  nextStep(): void {
    if (!this.validateStep(this.activeTab)) {
      return;
    }
    const next = this.tabs[this.currentStepIndex + 1];
    if (next) {
      this.activeTab = next.id;
    }
  }

  previousStep(): void {
    this.stepValidationErrors = [];
    const prev = this.tabs[this.currentStepIndex - 1];
    if (prev) {
      this.activeTab = prev.id;
    }
  }

  validateStep(stepId: string): boolean {
    const path = this.stepControlPaths[stepId];
    const control = path ? this.employeeForm.get(path) : null;
    if (!control) return true;

    control.markAllAsTouched();
    if (control.invalid) {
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

  isInvalid(path: string): boolean {
    const control = this.employeeForm.get(path);
    return Boolean(control && control.invalid && (control.touched || control.dirty));
  }

  isDocumentInvalid(index: number): boolean {
    const control = (this.employeeForm.get('documents') as FormArray)
      .at(index)
      ?.get('documentNumber');
    return Boolean(control && control.invalid && (control.touched || control.dirty));
  }

  getDocumentError(index: number): string {
    const docGroup = (this.employeeForm.get('documents') as FormArray).at(index);
    const errors = docGroup?.get('documentNumber')?.errors;
    if (!errors) return '';
    if (errors['required']) {
      return `${this.getDocumentTypeName(docGroup.get('documentTypeId')?.value)} é obrigatório.`;
    }
    if (errors['invalidCpf']) return 'CPF inválido.';
    return 'Documento inválido.';
  }

  onCpfInput(event: Event, index: number): void {
    const docGroup = (this.employeeForm.get('documents') as FormArray).at(index);
    if (docGroup?.get('documentTypeId')?.value !== 1) return;
    const input = event.target as HTMLInputElement;
    const masked = formatCpf(input.value);
    input.value = masked;
    docGroup.get('documentNumber')?.setValue(masked, { emitEvent: false });
  }

  onCepInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const masked = formatCep(input.value);
    input.value = masked;
    this.employeeForm.get('address.zipCode')?.setValue(masked, { emitEvent: false });
  }

  onPhoneInput(event: Event, controlName: 'phone' | 'mobilePhone'): void {
    const input = event.target as HTMLInputElement;
    const masked = formatPhone(input.value);
    input.value = masked;
    this.employeeForm.get(`contact.${controlName}`)?.setValue(masked, { emitEvent: false });
  }

  onSubmit(): void {
    this.apiErrorMessage.set(null);
    this.apiFieldErrorList.set([]);

    if (this.isSubmitting()) {
      return;
    }

    if (!this.validateAllSteps() || !this.employeeForm.valid) {
      return;
    }

    const formValue = this.employeeForm.getRawValue();
    this.isSubmitting.set(true);

    const dto: any = {
      person: {
        personName: formValue.personal.name!,
        birthDate: new Date(formValue.personal.birthDate!),
        motherName: formValue.personal.motherName || '',
        fatherName: formValue.personal.fatherName || '',
        sexId: formValue.personal.sexId || null,
        raceId: formValue.personal.raceId || null,
        naturalnessId: formValue.personal.naturalnessId || null,
        address: {
          street: formValue.address.street || '',
          streetNumber: formValue.address.number || '',
          complement: formValue.address.complement || '',
          neighborhood: formValue.address.neighborhood || '',
          city: formValue.address.city || '',
          ufId: formValue.address.state ?? null,
          cep: formValue.address.zipCode || '',
        },
        contact: {
          email: formValue.contact.email || '',
          telephone: formValue.contact.phone || '',
          mobilePhone: formValue.contact.mobilePhone || '',
          hasWhatsApp: formValue.contact.hasWhatsApp || false,
        },
        education: null as any,
        documents: formValue.documents.map((doc: any) => ({
          id: 0,
          documentTypeId: doc.documentTypeId,
          number: doc.documentNumber,
          active: true,
        })),
      },
      positionId: formValue.personal.positionId!,
      systemUserId: formValue.personal.systemUserId!,
    };

    this.employeeService
      .createEmployee(dto)
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: () => {
          this.dialogRef.close(true);
        },
        error: (err) => {
          const parsed = parseApiError(err, 'Erro ao criar funcionário.');
          this.apiErrorMessage.set(parsed.message);
          this.apiFieldErrorList.set(parsed.fieldErrors ? Object.values(parsed.fieldErrors) : []);
        },
      });
  }

  cancel(): void {
    this.dialogRef.close(false);
  }

  getDocumentTypeName(typeId: number): string {
    return DocumentTypeMap[typeId]?.descricao || 'Documento';
  }
}
