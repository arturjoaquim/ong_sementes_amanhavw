import { Component, OnInit, inject, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormField } from '../../types/form-field.type';
import { NgSelectModule } from '@ng-select/ng-select';
import { formatCep, formatCpf, formatPhone } from '../../utils/brazilian-masks.util';

@Component({
  selector: 'app-dynamic-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, NgSelectModule],
  template: `
    <form [formGroup]="form" (ngSubmit)="submitted.emit(this.form.value)" id="dynamic-form">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3">
        @for (field of formConfig(); track field.name) {
          <div class="flex flex-col">
            <label [for]="field.name" class="app-label text-sm font-medium text-gray-700 mb-1">
              {{ field.label }}
              @if (field.required) {
                <span class="text-red-500">*</span>
              }
            </label>

            @switch (field.type) {
              @case ('text') {
                <input
                  [id]="field.name"
                  type="text"
                  [formControlName]="field.name"
                  [placeholder]="field.placeholder ?? ''"
                  (input)="onMaskedInput(field, $event)"
                  class="app-input"
                  [class.!border-red-500]="isFieldInvalid(field.name)"
                />
              }
              @case ('date') {
                <input
                  [id]="field.name"
                  type="date"
                  [formControlName]="field.name"
                  class="form-input app-input"
                  [class.!border-red-500]="isFieldInvalid(field.name)"
                />
              }
              @case ('select') {
                <ng-select
                  [id]="field.name"
                  class="app-select"
                  [formControlName]="field.name"
                  bindLabel="viewValue"
                  bindValue="value"
                  [items]="field.options ?? []"
                  [searchable]="false"
                  [clearable]="false"
                >
                </ng-select>
              }
            }
            @if (isFieldInvalid(field.name)) {
              <span class="text-xs text-red-600 mt-1">{{ getFieldError(field.name) }}</span>
            }
          </div>
        }
      </div>
    </form>
  `,
})
export class DynamicFormComponent implements OnInit {
  formConfig = input.required<FormField[]>();
  initialData = input<any>({});
  submitted = output<any>();

  public form!: FormGroup;
  private fb = inject(FormBuilder);

  ngOnInit(): void {
    const controls: Record<string, any> = {};
    const data = this.initialData();
    for (const field of this.formConfig()) {
      const validators = [
        ...(field.required ? [Validators.required] : []),
        ...(field.validators ?? []),
      ];
      let value = data ? data[field.name] : '';

      if (field.type === 'date' && value instanceof Date) {
        value = this.formatDateForInput(value);
      }

      controls[field.name] = [value, validators];
    }
    this.form = this.fb.group(controls);
  }

  onMaskedInput(field: FormField, event: Event): void {
    if (!field.mask) return;
    const input = event.target as HTMLInputElement;
    let formatted = input.value;
    if (field.mask === 'cpf') formatted = formatCpf(input.value);
    else if (field.mask === 'phone') formatted = formatPhone(input.value);
    else if (field.mask === 'cep') formatted = formatCep(input.value);

    if (formatted !== input.value) {
      input.value = formatted;
    }
    this.form.get(field.name)?.setValue(formatted, { emitEvent: false });
  }

  isFieldInvalid(name: string): boolean {
    const control = this.form.get(name);
    return Boolean(control && control.invalid && (control.touched || control.dirty));
  }

  getFieldError(name: string): string {
    const errors = this.form.get(name)?.errors;
    if (!errors) return '';
    if (errors['required']) return 'Campo obrigatório.';
    if (errors['invalidCpf']) return 'CPF inválido.';
    if (errors['invalidPhone']) return 'Telefone inválido. Use (00) 0000-0000 ou (00) 00000-0000.';
    return 'Valor inválido.';
  }

  private formatDateForInput(date: Date): string {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
