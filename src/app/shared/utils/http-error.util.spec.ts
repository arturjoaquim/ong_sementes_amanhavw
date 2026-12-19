import { parseApiError } from './http-error.util';

describe('http-error.util', () => {
  it('deve retornar mensagem em português e fieldErrors para status de negócio (400, 404, 409, 422)', () => {
    const err422 = {
      status: 422,
      error: {
        status: 422,
        message: 'O estudante deve possuir pelo menos um responsável legal.',
        fieldErrors: { guardians: 'Obrigatório' },
      },
    };

    const parsed = parseApiError(err422);
    expect(parsed.isBusinessError).toBeTrue();
    expect(parsed.message).toBe('O estudante deve possuir pelo menos um responsável legal.');
    expect(parsed.fieldErrors).toEqual({ guardians: 'Obrigatório' });
  });

  it('deve retornar mensagem genérica para erro 500 sem vazar detalhes técnicos', () => {
    const err500 = {
      status: 500,
      error: {
        status: 500,
        message: 'NullPointerException in SQL',
      },
    };

    const parsed = parseApiError(err500);
    expect(parsed.isBusinessError).toBeFalse();
    expect(parsed.message).toBe('Ocorreu um erro inesperado no servidor. Tente novamente mais tarde.');
    expect(parsed.fieldErrors).toBeNull();
  });

  it('deve retornar mensagem de conexão para status 0', () => {
    const parsed = parseApiError({ status: 0 });
    expect(parsed.isBusinessError).toBeFalse();
    expect(parsed.message).toContain('Não foi possível conectar ao servidor');
  });
});
