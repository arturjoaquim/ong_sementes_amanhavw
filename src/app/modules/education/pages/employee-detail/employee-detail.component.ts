import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { LucideAngularModule, ArrowLeft, ChevronRight, Briefcase, User, MapPin, Phone, FileText, Mail, AlertCircle } from 'lucide-angular';
import { Dialog } from '@angular/cdk/dialog';
import { EmployeeResponseDTO } from '../../types/dtos/employee-response.dto';
import { EmployeeService } from '../../services/employee.service';
import { PersonDocumentService } from '../../services/person-document.service';
import { PersonDocumentDTO } from '../../../../shared/types/dtos/person-document.dto';
import { forkJoin, Observable, of } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { CardComponent } from '../../../../shared/components/card/card.component';
import { ButtonDirective } from '../../../../shared/directives/button.directive';
import { SectionHeaderComponent } from '../../components/student-detail-dialog/section-header.component';
import { DynamicFormDialogComponent, DynamicFormDialogData } from '../../../../shared/components/dynamic-form-dialog/dynamic-form-dialog.component';
import { UpdateEmployeeDTO } from '../../types/dtos/update-employee.dto';
import { DocumentTypeMap, PositionTypeMap } from '../../../../shared/utils/lookup.enums';
import { UserManagementService } from '../../../admin/services/user-management.service';
import { SystemUser } from '../../../admin/types/user-management.type';
import { AuthService } from '../../../../core/services/auth.service';
import { ROLES } from '../../../../core/constants/roles';
import { NotificationService } from '../../../../shared/services/notification.service';
import { LookupService } from '../../../../shared/services/lookup.service';
import { LookupDTO } from '../../../../shared/types/lookup.dto';
import { LookupTypeEnum } from '../../../../shared/utils/lookup-type.enum';
import { buildUfSelectOptions, formatUfSigla } from '../../../../shared/utils/uf-lookup.util';

@Component({
  selector: 'app-employee-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    LucideAngularModule,
    CardComponent,
    ButtonDirective,
    SectionHeaderComponent,
  ],
  templateUrl: './employee-detail.component.html',
})
export class EmployeeDetailComponent implements OnInit {
  private readonly notification = inject(NotificationService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private dialog = inject(Dialog);
  private employeeService = inject(EmployeeService);
  private personDocumentService = inject(PersonDocumentService);
  private userService = inject(UserManagementService);
  private authService = inject(AuthService);
  private lookupService = inject(LookupService);

  get canManageEmployees(): boolean {
    return this.authService.hasAnyRole(ROLES.GERENCIAR_FUNCIONARIOS);
  }

  employee = signal<EmployeeResponseDTO | null>(null);
  availableUsers = signal<SystemUser[]>([]);
  ufMap = signal<Record<number, LookupDTO>>({});
  loading = signal<boolean>(true);
  errorMessage = signal<string | null>(null);

  icons = {
    arrowLeft: ArrowLeft,
    chevronRight: ChevronRight,
    briefcase: Briefcase,
    user: User,
    mapPin: MapPin,
    phone: Phone,
    fileText: FileText,
    mail: Mail,
    alertCircle: AlertCircle,
  };

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loadEmployee(Number(id));
      this.loadUsers();
      this.lookupService.getLookupAsMap(LookupTypeEnum.UF).subscribe({
        next: (map) => this.ufMap.set(map),
        error: () => this.ufMap.set({}),
      });
    } else {
      this.errorMessage.set('Identificador do funcionário não informado.');
      this.loading.set(false);
    }
  }

  private loadUsers(): void {
    if (!this.authService.hasAnyRole(ROLES.VISUALIZAR_USUARIOS, ROLES.GERENCIAR_USUARIOS)) {
      return;
    }
    this.userService.getAll(0, 100).subscribe({
      next: (res) => this.availableUsers.set(res.content || []),
      error: () => this.availableUsers.set([]),
    });
  }

  get linkedUsername(): string {
    const emp = this.employee();
    if (!emp?.systemUserId) return 'Não vinculado';
    const match = this.availableUsers().find((u) => u.id === emp.systemUserId);
    return match ? match.username : `Usuário #${emp.systemUserId}`;
  }

  loadEmployee(id: number): void {
    this.loading.set(true);
    this.employeeService.getEmployeeById(id).subscribe({
      next: (data) => {
        this.employee.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Erro ao carregar detalhes do funcionário', err);
        this.errorMessage.set('Não foi possível carregar os dados do funcionário.');
        this.loading.set(false);
      },
    });
  }

  back(): void {
    this.router.navigate(['/employees']);
  }

  editData(section: string): void {
    const emp = this.employee();
    if (!emp) return;

    const userSelectOptions = this.availableUsers()
      .filter((u) => u.active && (!u.employeeId || u.id === emp.systemUserId))
      .map((u) => ({ value: u.id, viewValue: u.username }));

    const editFormDataCatalog: Record<string, DynamicFormDialogData> = {
      personal: {
        title: 'Editar Dados Pessoais',
        initialData: {
          ...emp.person,
          name: emp.person.personName,
          positionId: emp.positionId,
          systemUserId: emp.systemUserId,
        },
        formConfig: [
          { name: 'name', label: 'Nome Completo', type: 'text', required: true },
          { name: 'birthDate', label: 'Data de Nascimento', type: 'date', required: true },
          {
            name: 'positionId',
            label: 'Cargo',
            type: 'select',
            options: Object.values(PositionTypeMap).map((p) => ({
              value: p.id,
              viewValue: p.name,
            })),
            required: true,
          },
          ...(userSelectOptions.length > 0
            ? [
                {
                  name: 'systemUserId',
                  label: 'Usuário do Sistema',
                  type: 'select' as const,
                  options: userSelectOptions,
                  required: true,
                },
              ]
            : []),
          { name: 'motherName', label: 'Nome da Mãe', type: 'text' },
          { name: 'fatherName', label: 'Nome do Pai', type: 'text' },
        ],
      },
      address: {
        title: 'Editar Endereço',
        initialData: {
          ...emp.person.address,
          number: emp.person.address?.streetNumber,
          state: emp.person.address?.ufId,
          zipCode: emp.person.address?.cep,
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
      contact: {
        title: 'Editar Contato',
        initialData: {
          ...emp.person.contact,
          phone: emp.person.contact?.telephone,
        },
        formConfig: [
          { name: 'email', label: 'E-mail', type: 'text' },
          { name: 'phone', label: 'Telefone Fixo', type: 'text' },
          { name: 'mobilePhone', label: 'Celular', type: 'text' },
          {
            name: 'hasWhatsApp',
            label: 'Tem WhatsApp?',
            type: 'select',
            options: [
              { value: true, viewValue: 'Sim' },
              { value: false, viewValue: 'Não' },
            ],
          },
        ],
      },
      documents: {
        title: 'Editar Documentos',
        initialData: {
          cpf: this.getDocumentValue(1),
          rg: this.getDocumentValue(2),
          nis: this.getDocumentValue(4),
          birthCertificateNumber: this.getDocumentValue(3),
        },
        formConfig: [
          { name: 'cpf', label: 'CPF', type: 'text' },
          { name: 'rg', label: 'RG', type: 'text' },
          { name: 'nis', label: 'NIS', type: 'text' },
          { name: 'birthCertificateNumber', label: 'Nº da Certidão de Nasc.', type: 'text' },
        ],
      },
    };

    if (editFormDataCatalog[section]) {
      const dialogRef = this.dialog.open(DynamicFormDialogComponent, {
        data: editFormDataCatalog[section],
      });

      dialogRef.closed.subscribe((result: any) => {
        if (result) {
          if (section === 'documents') {
            this.updateDocuments(result);
            return;
          }

          let updateDto: UpdateEmployeeDTO = {};

          if (section === 'personal') {
            updateDto = {
              person: {
                personName: result.name,
                birthDate: new Date(result.birthDate),
                motherName: result.motherName,
                fatherName: result.fatherName,
              },
              positionId: result.positionId,
              ...(result.systemUserId != null ? { systemUserId: result.systemUserId } : {}),
            };
          } else if (section === 'address') {
            updateDto = {
              person: {
                address: {
                  street: result.street,
                  streetNumber: result.number,
                  complement: result.complement,
                  neighborhood: result.neighborhood,
                  city: result.city,
                  ufId: result.state != null ? Number(result.state) : null,
                  cep: result.zipCode,
                },
              },
            };
          } else if (section === 'contact') {
            updateDto = {
              person: {
                contact: {
                  email: result.email,
                  telephone: result.phone,
                  mobilePhone: result.mobilePhone,
                  hasWhatsApp: result.hasWhatsApp,
                },
              },
            };
          }

          this.employeeService.updateEmployee(emp.id, updateDto).subscribe({
            next: (updatedEmployee) => {
              this.employee.set(updatedEmployee);
              this.notification.success('Dados atualizados com sucesso!');
            },
            error: (err: any) => {
              console.error('Erro ao atualizar funcionário', err);
              this.notification.error('Erro ao atualizar dados.');
            },
          });
        }
      });
    }
  }

  get fullAddress(): string {
    const addr = this.employee()?.person?.address;
    if (!addr) return 'Endereço não informado';
    let address = `${addr.street}, ${addr.streetNumber}`;
    if (addr.complement) address += ` - ${addr.complement}`;
    address += ` - ${addr.neighborhood}`;
    const ufSigla = formatUfSigla(addr.ufId, this.ufMap());
    address += ufSigla ? ` - ${addr.city}/${ufSigla}` : ` - ${addr.city}`;
    address += ` - CEP: ${addr.cep}`;
    return address;
  }

  get contact(): any {
    return this.employee()?.person?.contact || {};
  }

  get documents(): any[] {
    return this.employee()?.person?.documents || [];
  }

  private getDocumentValue(typeId: number): string {
    return this.documents.find((d) => d.documentTypeId === typeId)?.number || '';
  }

  private updateDocuments(result: any): void {
    const emp = this.employee();
    const personId = emp?.person?.id;
    if (!emp || !personId) return;

    this.personDocumentService
      .getDocuments(personId)
      .pipe(
        switchMap((documents: PersonDocumentDTO[]) => {
          const observables: Observable<any>[] = [];
          this.handleDocumentUpdate(observables, personId, documents, 1, result.cpf);
          this.handleDocumentUpdate(observables, personId, documents, 2, result.rg);
          this.handleDocumentUpdate(observables, personId, documents, 4, result.nis);
          this.handleDocumentUpdate(observables, personId, documents, 3, result.birthCertificateNumber);
          return forkJoin(observables.length > 0 ? observables : [of(null)]);
        }),
      )
      .subscribe({
        next: () => {
          this.notification.success('Documentos atualizados com sucesso!');
          this.employeeService.getEmployeeById(emp.id).subscribe((updated) => this.employee.set(updated));
        },
        error: (err: any) => {
          console.error('Erro ao atualizar documentos', err);
          this.notification.error('Erro ao atualizar documentos.');
        },
      });
  }

  private handleDocumentUpdate(
    observables: Observable<any>[],
    personId: number,
    documents: PersonDocumentDTO[],
    typeId: number,
    newValue: string,
  ): void {
    const trimmed = newValue?.trim() || '';
    const existingDoc = documents.find((d) => d.documentTypeId === typeId);

    if (trimmed && !existingDoc) {
      observables.push(
        this.personDocumentService.createDocument(personId, {
          documentTypeId: typeId,
          number: trimmed,
        }),
      );
    } else if (trimmed && existingDoc && trimmed !== existingDoc.number) {
      observables.push(
        this.personDocumentService.updateDocument(personId, existingDoc.id, {
          documentTypeId: typeId,
          number: trimmed,
        }),
      );
    } else if (!trimmed && existingDoc) {
      observables.push(this.personDocumentService.deleteDocument(personId, existingDoc.id));
    }
  }

  getDocumentName(typeId: number): string {
    return DocumentTypeMap[typeId]?.descricao || 'Documento';
  }

  getPositionName(positionId: number | undefined): string {
    if (!positionId) return 'Não informado';
    return PositionTypeMap[positionId]?.name || 'Não informado';
  }
}
