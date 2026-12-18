import { FormControl } from '@angular/forms';
import {
  cpfValidator,
  formatCep,
  formatCpf,
  formatPhone,
  isValidCpf,
  isValidPhone,
  phoneValidator,
} from './brazilian-masks.util';

describe('brazilian-masks.util', () => {
  it('deve formatar CPF progressivamente', () => {
    expect(formatCpf('123')).toBe('123');
    expect(formatCpf('123456')).toBe('123.456');
    expect(formatCpf('12345678901')).toBe('123.456.789-01');
  });

  it('deve validar CPF com dígitos verificadores corretos e rejeitar inválidos', () => {
    expect(isValidCpf('52998224725')).toBeTrue();
    expect(isValidCpf('529.982.247-25')).toBeTrue();
    expect(isValidCpf('111.111.111-11')).toBeFalse();
    expect(isValidCpf('529.982.247-00')).toBeFalse();
    expect(isValidCpf('123')).toBeFalse();
  });

  it('cpfValidator deve aceitar vazio e retornar invalidCpf para inválido', () => {
    const validator = cpfValidator();
    expect(validator(new FormControl(''))).toBeNull();
    expect(validator(new FormControl('529.982.247-25'))).toBeNull();
    expect(validator(new FormControl('123.456.789-00'))).toEqual({ invalidCpf: true });
  });

  it('deve formatar telefone fixo e celular automaticamente', () => {
    expect(formatPhone('1133334444')).toBe('(11) 3333-4444');
    expect(formatPhone('11988887777')).toBe('(11) 98888-7777');
    expect(isValidPhone('(11) 98888-7777')).toBeTrue();
    expect(isValidPhone('(11) 988')).toBeFalse();
  });

  it('phoneValidator deve aceitar vazio e validar 10/11 dígitos', () => {
    const validator = phoneValidator();
    expect(validator(new FormControl(''))).toBeNull();
    expect(validator(new FormControl('(11) 98888-7777'))).toBeNull();
    expect(validator(new FormControl('(11) 988'))).toEqual({ invalidPhone: true });
  });

  it('deve formatar CEP', () => {
    expect(formatCep('01310100')).toBe('01310-100');
  });
});
