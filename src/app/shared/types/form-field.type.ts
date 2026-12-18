import { ValidatorFn } from '@angular/forms';

export interface FormField {
  name: string;
  label: string;
  type: 'text' | 'date' | 'select' | 'boolean' | 'textarea';
  required?: boolean;
  mask?: 'cpf' | 'phone' | 'cep';
  validators?: ValidatorFn[];
  options?: { value: any; viewValue: string }[];
  value?: any;
  placeholder?: string;
}
